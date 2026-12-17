#!/usr/bin/env python3
"""
Radar Ilmu Saham -> moomoo PAPER TRADING (akaun simulasi sahaja).

Skrip ini membaca cadangan terkini Radar (picks.json di GitHub), membeli dalam
akaun SIMULASI moomoo melalui moomoo OpenAPI (OpenD), dan menjual mengikut
peraturan yang SAMA dengan backtest dalam aplikasi:

  SWING : stop = masuk - 1.5 x ATR14, sasaran = masuk + 2 x ATR14, atau keluar selepas 20 sesi.
  BTST  : (B_RSI2 / B_IBS) keluar bila harga tutup > SMA5, atau selepas 5 sesi.
          (B_STR) keluar sesi berikutnya bila sampai masuk + 0.5 x ATR14, jika tidak pada tutup.

Keselamatan:
  * Persekitaran dagangan DIKUNCI kepada TrdEnv.SIMULATE. Tiada pilihan duit sebenar.
  * Risiko setiap dagangan, saiz maksimum posisi, bilangan posisi dan had rugi harian dihadkan.
  * Untuk pembelajaran sahaja - bukan nasihat pelaburan.

Cara guna (lihat README.md):
  python moomoo_paper.py plan            # tunjuk apa yang akan dibuat (tiada order, tak perlu OpenD)
  python moomoo_paper.py run             # satu kitaran: urus posisi + beli cadangan baharu
  python moomoo_paper.py run --loop      # ulang setiap 5 minit sepanjang sesi pasaran
  python moomoo_paper.py status          # posisi terbuka dalam jurnal
  python moomoo_paper.py report          # prestasi vs backtest
"""
from __future__ import annotations

import argparse
import csv
import json
import math
import os
import sys
import time
import urllib.request
from datetime import datetime, timezone

PICKS_URL = "https://raw.githubusercontent.com/hhktbk82z5-sys/radar-ilmu-saham/main/src/data/snapshot/picks.json"
HERE = os.path.dirname(os.path.abspath(__file__))
STATE = os.path.join(HERE, "paper_state.json")
JOURNAL = os.path.join(HERE, "paper_journal.csv")

# ----- Tetapan risiko (boleh ubah melalui argumen) -----
DEFAULTS = dict(
    risk_pct=1.0,         # % ekuiti yang sanggup rugi setiap dagangan (jarak ke stop)
    max_pos_pct=10.0,     # saiz maksimum satu posisi, % ekuiti
    max_positions=8,      # bilangan posisi terbuka maksimum
    max_new=4,            # pembelian baharu maksimum setiap hari
    daily_loss_pct=2.0,   # henti beli baharu jika ekuiti jatuh >= ini % sejak awal hari
    max_age_h=30,         # abaikan picks.json yang lebih lama daripada ini (jam)
)
CLOSE_WINDOW_MIN = 20     # keluar "pada tutup" dinilai dalam 20 minit terakhir sesi
OPEN_DELAY_MIN = 10       # tunggu 10 minit selepas buka sebelum beli
DEAD = ("CANCELLED_ALL", "CANCELLED_PART", "FAILED", "SUBMIT_FAILED", "DELETED", "DISABLED", "FILL_CANCELLED", "TIMEOUT")
UA = {"User-Agent": "Mozilla/5.0 (radar-paper-trader)"}


def log(msg: str) -> None:
    print(f"[{datetime.now().strftime('%Y-%m-%d %H:%M:%S')}] {msg}", flush=True)


# ---------------------------------------------------------------- data
def http_json(url: str, timeout: int = 30):
    req = urllib.request.Request(url, headers=UA)
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return json.loads(r.read().decode())


def yahoo(sym: str, rng: str = "6mo"):
    """Lilin harian + maklumat sesi daripada Yahoo Finance."""
    url = f"https://query1.finance.yahoo.com/v8/finance/chart/{sym}?range={rng}&interval=1d"
    res = http_json(url)["chart"]["result"][0]
    q = res["indicators"]["quote"][0]
    rows = []
    for i, t in enumerate(res.get("timestamp") or []):
        o, h, l, c = q["open"][i], q["high"][i], q["low"][i], q["close"][i]
        if None in (o, h, l, c):
            continue
        rows.append(dict(t=t, o=o, h=h, l=l, c=c))
    meta = res["meta"]
    return rows, meta


def atr14(rows) -> float | None:
    if len(rows) < 15:
        return None
    trs = []
    for i, x in enumerate(rows):
        if i == 0:
            trs.append(x["h"] - x["l"])
        else:
            p = rows[i - 1]["c"]
            trs.append(max(x["h"] - x["l"], abs(x["h"] - p), abs(x["l"] - p)))
    return sum(trs[-14:]) / 14


def sma(vals, n):
    return sum(vals[-n:]) / n if len(vals) >= n else None


def session(market: str):
    """(buka?, minit sejak buka, minit hingga tutup) berdasarkan indeks pasaran."""
    sym = "SPY" if market == "US" else "^KLSE"
    _, meta = yahoo(sym, "5d")
    reg = meta.get("currentTradingPeriod", {}).get("regular", {})
    now = time.time()
    s, e = reg.get("start", 0), reg.get("end", 0)
    is_open = s <= now < e
    return is_open, (now - s) / 60, (e - now) / 60


# ---------------------------------------------------------------- ticks & lots
def tick(price: float, market: str) -> float:
    if market == "US":
        return 0.01
    # Bursa Malaysia
    return 0.005 if price < 1 else 0.01 if price < 10 else 0.02 if price < 100 else 0.10


def round_tick(price: float, market: str, up: bool) -> float:
    t = tick(price, market)
    n = price / t
    n = math.ceil(n - 1e-9) if up else math.floor(n + 1e-9)
    return round(n * t, 4)


def lot(market: str) -> int:
    return 1 if market == "US" else 100


def mm_code(pick: dict, market: str) -> str:
    return f"US.{pick['ticker']}" if market == "US" else f"MY.{pick['code']}"


# ---------------------------------------------------------------- state & journal
def load_state():
    if os.path.exists(STATE):
        with open(STATE) as f:
            return json.load(f)
    return {"positions": {}, "days": {}}


def save_state(st):
    tmp = STATE + ".tmp"
    with open(tmp, "w") as f:
        json.dump(st, f, indent=1)
    os.replace(tmp, STATE)


def journal(row: dict):
    new = not os.path.exists(JOURNAL)
    cols = ["tarikh_keluar", "kod", "gaya", "strategi", "masuk", "keluar", "kuantiti", "pulangan_pct", "sebab", "tarikh_masuk", "bt_purata_pct"]
    with open(JOURNAL, "a", newline="") as f:
        w = csv.DictWriter(f, fieldnames=cols)
        if new:
            w.writeheader()
        w.writerow({k: row.get(k, "") for k in cols})


def today() -> str:
    return datetime.now(timezone.utc).strftime("%Y-%m-%d")


# ---------------------------------------------------------------- picks
def load_picks(market: str, styles: list[str], max_age_h: float):
    p = http_json(PICKS_URL, 60)
    age = (time.time() - datetime.fromisoformat(p["capturedAt"].replace("Z", "+00:00")).timestamp()) / 3600
    block = p.get("us", {}) if market == "US" else p.get("styles", {})
    out = []
    for style in styles:
        sr = block.get(style)
        if not sr:
            continue
        agg = sr.get("agg") or {}
        for pk in sr.get("picks", []):
            pk = dict(pk, _style=style, _variant=(pk.get("by") or [sr.get("variant")])[0], _bt=(pk.get("bt") or {}).get("avgRet"))
            out.append(pk)
    out.sort(key=lambda x: x.get("rank", 0), reverse=True)
    return out, p["capturedAt"], age


# ---------------------------------------------------------------- moomoo
class Broker:
    """Pembalut nipis moomoo OpenAPI, DIKUNCI kepada akaun simulasi."""

    def __init__(self, market: str, host: str, port: int):
        try:
            import moomoo as mm
        except ImportError:
            sys.exit("Pasang dahulu: pip install moomoo-api")
        self.mm = mm
        self.market = market
        self.env = mm.TrdEnv.SIMULATE  # DIKUNCI: jangan tukar kepada REAL
        trd_mkt = mm.TrdMarket.US if market == "US" else mm.TrdMarket.MY
        self.ctx = mm.OpenSecTradeContext(filter_trdmarket=trd_mkt, host=host, port=port, security_firm=mm.SecurityFirm.FUTUMY)
        ret, df = self.ctx.get_acc_list()
        if ret != mm.RET_OK:
            sys.exit(f"Gagal baca akaun moomoo: {df}")
        sim = df[(df["trd_env"] == "SIMULATE") & (df["sim_acc_type"].isin(["STOCK", "STOCK_AND_OPTION"]))]
        if sim.empty:
            sim = df[df["trd_env"] == "SIMULATE"]
        if sim.empty:
            sys.exit("Tiada akaun simulasi ditemui. Buka moomoo > Paper Trading untuk mengaktifkannya.")
        self.acc_id = int(sim.iloc[0]["acc_id"])
        self.ccy = mm.Currency.USD if market == "US" else mm.Currency.MYR
        log(f"Akaun SIMULASI {self.acc_id} ({market}) disambung.")

    def close(self):
        self.ctx.close()

    def funds(self):
        ret, df = self.ctx.accinfo_query(trd_env=self.env, acc_id=self.acc_id, currency=self.ccy, refresh_cache=True)
        if ret != self.mm.RET_OK:
            raise RuntimeError(df)
        r = df.iloc[0]
        return float(r["total_assets"]), float(r["power"])

    def positions(self) -> dict:
        ret, df = self.ctx.position_list_query(trd_env=self.env, acc_id=self.acc_id, refresh_cache=True)
        if ret != self.mm.RET_OK:
            raise RuntimeError(df)
        return {r["code"]: (float(r["qty"]), float(r["cost_price"] or 0)) for _, r in df.iterrows() if float(r["qty"]) > 0}

    def order(self, order_id: str):
        ret, df = self.ctx.order_list_query(order_id=order_id, trd_env=self.env, acc_id=self.acc_id, refresh_cache=True)
        if ret != self.mm.RET_OK or df.empty:
            return None
        r = df.iloc[0]
        return dict(status=str(r["order_status"]), qty=float(r["dealt_qty"]), price=float(r["dealt_avg_price"] or 0))

    def cancel(self, order_id: str):
        self.ctx.modify_order(self.mm.ModifyOrderOp.CANCEL, order_id, 0, 0, trd_env=self.env, acc_id=self.acc_id)

    def place(self, code: str, side: str, qty: int, price: float, remark: str) -> str | None:
        mm = self.mm
        ret, df = self.ctx.place_order(
            price=price, qty=qty, code=code,
            trd_side=mm.TrdSide.BUY if side == "BUY" else mm.TrdSide.SELL,
            order_type=mm.OrderType.NORMAL, trd_env=self.env, acc_id=self.acc_id,
            time_in_force=mm.TimeInForce.DAY, remark=remark[:60],
        )
        if ret != mm.RET_OK:
            log(f"  ! order {side} {code} gagal: {df}")
            return None
        return str(df.iloc[0]["order_id"])


class DryBroker:
    """Untuk 'plan': tiada sambungan, ekuiti andaian."""

    def __init__(self, market, equity=100_000.0):
        self.market, self.eq = market, equity

    def funds(self):
        return self.eq, self.eq

    def positions(self):
        return {}

    def order(self, _):
        return None

    def cancel(self, _):
        pass

    def place(self, code, side, qty, price, remark):
        log(f"  [PLAN] {side} {qty} {code} @ {price}  ({remark})")
        return None

    def close(self):
        pass


# ---------------------------------------------------------------- engine
def exit_reason(pos: dict, rows, mins_to_close: float):
    """Pulangkan (sebab, harga rujukan) jika patut keluar sekarang, ikut peraturan backtest."""
    last = rows[-1]["c"]
    held = sum(1 for r in rows if r["t"] > pos["opened_ts"])  # sesi sejak masuk (termasuk hari ini jika sudah buka)
    near_close = mins_to_close <= CLOSE_WINDOW_MIN
    if pos["style"] == "SWING":
        if last <= pos["stop"]:
            return "stop -1.5xATR", last
        if last >= pos["target"]:
            return "sasaran +2xATR", last
        if held >= 20 and near_close:
            return "had 20 sesi", last
        return None
    if pos["variant"] == "B_STR":
        if last <= pos["entry"] - 3 * pos["atr"]:
            return "stop kecemasan -3xATR", last
        if held >= 1 and last >= pos["target"]:
            return "sasaran +0.5xATR", last
        if held >= 1 and near_close:
            return "tutup sesi berikutnya", last
        return None
    if last <= pos["entry"] - 3 * pos["atr"]:
        return "stop kecemasan -3xATR", last  # tiada dalam backtest; pelindung modal sahaja
    # B_RSI2 / B_IBS - keluar Connors
    s5 = sma([r["c"] for r in rows], 5)
    if held >= 1 and near_close and s5 and last > s5:
        return "tutup > SMA5", last
    if held >= 5 and near_close:
        return "had 5 sesi", last
    return None


def manage(br, st, market, mins_to_close, act: bool):
    held = br.positions()
    for code, pos in list(st["positions"].items()):
        # 1) beli tertunda -> sahkan isian
        if pos["status"] == "pending_buy":
            o = br.order(pos["order_id"]) if pos.get("order_id") else None
            q, cost = held.get(code, (0, 0))
            if q > 0:
                entry = cost or (o and o["price"]) or pos["entry"]
                a = pos["atr"]
                pos.update(status="open", qty=q, entry=entry,
                           stop=round(entry - 1.5 * a, 4) if pos["style"] == "SWING" else pos["stop"],
                           target=round(entry + (2 if pos["style"] == "SWING" else 0.5) * a, 4))
                log(f"  ✓ {code} diisi {q:g} @ {entry:.4f}  stop {pos['stop']:.4f}  sasaran {pos['target']:.4f}")
            elif pos["day"] != today() or (o and o["status"] in DEAD):
                log(f"  - {code} tidak diisi, dibuang daripada jurnal.")
                if o and act:
                    br.cancel(pos["order_id"])
                del st["positions"][code]
            continue
        # 2) jual tertunda -> rekod dagangan bila habis
        if pos["status"] == "pending_sell":
            q, _ = held.get(code, (0, 0))
            o = br.order(pos["order_id"]) if pos.get("order_id") else None
            if q <= 0:
                px = (o and o["price"]) or pos["exit_ref"]
                ret = (px / pos["entry"] - 1) * 100
                journal(dict(tarikh_keluar=today(), kod=code, gaya=pos["style"], strategi=pos["variant"], masuk=round(pos["entry"], 4),
                             keluar=round(px, 4), kuantiti=pos["qty"], pulangan_pct=round(ret, 2), sebab=pos["reason"],
                             tarikh_masuk=pos["day"], bt_purata_pct=pos.get("bt")))
                log(f"  ✓ {code} ditutup @ {px:.4f}  ({ret:+.2f}%)  sebab: {pos['reason']}")
                del st["positions"][code]
            elif o and o["status"] in DEAD:
                pos["status"] = "open"  # cuba lagi kitaran seterusnya
            continue
        # 3) posisi terbuka -> semak syarat keluar
        try:
            rows, _ = yahoo(pos["yahoo"], "3mo")
        except Exception as e:  # noqa: BLE001
            log(f"  ! data {code} gagal: {e}")
            continue
        hit = exit_reason(pos, rows, mins_to_close)
        if not hit:
            log(f"  · {code} dipegang: harga {rows[-1]['c']:.4f}  stop {pos['stop']:.4f}  sasaran {pos['target']:.4f}")
            continue
        reason, ref = hit
        q, _ = held.get(code, (pos["qty"], 0))
        px = round_tick(ref * 0.995, market, up=False)  # had boleh-isi (marketable limit)
        log(f"  → JUAL {code}: {reason}")
        oid = br.place(code, "SELL", int(q), px, f"Radar keluar: {reason}") if act else None
        if oid:
            pos.update(status="pending_sell", order_id=oid, reason=reason, exit_ref=ref)


def enter(br, st, picks, market, cfg, act: bool):
    equity, power = br.funds()
    day = st["days"].setdefault(today(), {"start_equity": equity, "bought": []})
    if equity <= day["start_equity"] * (1 - cfg.daily_loss_pct / 100):
        log(f"Had rugi harian {cfg.daily_loss_pct}% dicapai - tiada pembelian baharu hari ini.")
        return
    slots = cfg.max_positions - len(st["positions"])
    room = cfg.max_new - len(day["bought"])
    if slots <= 0 or room <= 0:
        log(f"Tiada slot (posisi {len(st['positions'])}/{cfg.max_positions}, beli hari ini {len(day['bought'])}/{cfg.max_new}).")
        return
    n = 0
    for pk in picks:
        if n >= min(slots, room):
            break
        code = mm_code(pk, market)
        if code in st["positions"] or code in day["bought"]:
            continue
        try:
            rows, meta = yahoo(pk["yahoo"], "3mo")
        except Exception as e:  # noqa: BLE001
            log(f"  ! data {code} gagal: {e}")
            continue
        a = atr14(rows)
        price = meta.get("regularMarketPrice") or rows[-1]["c"]
        if not a or not price:
            continue
        style, plan = pk["_style"], pk.get("plan") or {}
        stop = price - 1.5 * a if style == "SWING" else (plan.get("stop") or price - 1.5 * a)
        per_share = max(price - stop, tick(price, market))
        qty = min(equity * cfg.risk_pct / 100 / per_share, equity * cfg.max_pos_pct / 100 / price, power * 0.95 / price)
        qty = int(qty // lot(market)) * lot(market)
        if qty <= 0:
            log(f"  - {code} dilangkau: modal tidak cukup untuk 1 lot.")
            continue
        limit = round_tick(price * 1.003, market, up=True)
        bt = pk.get("_bt")
        log(f"  → BELI {code} {pk['name'][:28]} | {style} {pk['_variant']} | rank {pk.get('rank', 0):.0f} | "
            f"{qty} @ ≤{limit} | ATR {a:.3f} | backtest purata {bt:+.2f}%" if bt is not None else
            f"  → BELI {code} | {style} {pk['_variant']} | {qty} @ ≤{limit}")
        oid = br.place(code, "BUY", qty, limit, f"Radar {style} {pk['_variant']}")
        if act and oid:
            st["positions"][code] = dict(status="pending_buy", order_id=oid, style=style, variant=pk["_variant"], yahoo=pk["yahoo"],
                                         entry=price, atr=a, stop=round(stop, 4), target=0, qty=qty, day=today(),
                                         opened_ts=int(time.time()), bt=round(bt, 2) if bt is not None else "")
            day["bought"].append(code)
            power -= qty * limit
        n += 1
    if n == 0:
        log("Tiada pembelian baharu yang layak.")


def cycle(cfg, act: bool):
    market = cfg.market
    st = load_state()
    picks, cap, age = load_picks(market, cfg.styles, cfg.max_age_h)
    log(f"Cadangan {market} {','.join(cfg.styles)}: {len(picks)} kaunter (snapshot {cap}, {age:.1f} jam lalu)")
    is_open, since_open, to_close = session(market)
    if act and not is_open:
        log("Pasaran tutup - tiada tindakan.")
        return st
    br = Broker(market, cfg.host, cfg.port) if act else DryBroker(market)
    try:
        log("Urus posisi:")
        manage(br, st, market, to_close if is_open else 0, act)
        if age > cfg.max_age_h:
            log(f"Snapshot terlalu lama (> {cfg.max_age_h} jam) - tiada pembelian baharu.")
        elif act and since_open < OPEN_DELAY_MIN:
            log(f"Tunggu {OPEN_DELAY_MIN} minit selepas buka sebelum membeli.")
        elif act and to_close <= CLOSE_WINDOW_MIN:
            log("Terlalu hampir tutup - pembelian ditangguh ke sesi seterusnya.")
        else:
            log("Beli baharu:")
            enter(br, st, picks, market, cfg, act)
    finally:
        br.close()
    if act:
        save_state(st)
    return st


def cmd_status():
    st = load_state()
    if not st["positions"]:
        print("Tiada posisi dalam jurnal.")
    for code, p in st["positions"].items():
        print(f"{code:12} {p['status']:12} {p['style']:5} {p['variant']:8} qty {p['qty']:>6}  masuk {p['entry']:.4f}  "
              f"stop {p['stop']:.4f}  sasaran {p.get('target', 0):.4f}  sejak {p['day']}")


def cmd_report():
    if not os.path.exists(JOURNAL):
        print("Belum ada dagangan ditutup.")
        return
    rows = list(csv.DictReader(open(JOURNAL)))
    by: dict[str, list] = {}
    for r in rows:
        by.setdefault(f"{r['gaya']} {r['strategi']}", []).append(r)
    print(f"{'Strategi':18} {'Bil':>4} {'Menang':>7} {'Purata':>8} {'Backtest':>9}")
    for k, rs in sorted(by.items()):
        rets = [float(r["pulangan_pct"]) for r in rs]
        bts = [float(r["bt_purata_pct"]) for r in rs if r["bt_purata_pct"]]
        wr = sum(1 for x in rets if x > 0) / len(rets) * 100
        bt = f"{sum(bts) / len(bts):+.2f}%" if bts else "-"
        print(f"{k:18} {len(rs):>4} {wr:>6.0f}% {sum(rets) / len(rets):>+7.2f}% {bt:>9}")
    all_r = [float(r["pulangan_pct"]) for r in rows]
    print(f"\nJumlah {len(all_r)} dagangan · menang {sum(1 for x in all_r if x > 0) / len(all_r) * 100:.0f}% · "
          f"purata {sum(all_r) / len(all_r):+.2f}% (sebelum kos broker)")
    if len(all_r) < 30:
        print("Nota: kurang 30 dagangan - terlalu awal untuk menilai strategi.")


def main():
    ap = argparse.ArgumentParser(description="Radar Ilmu Saham -> moomoo paper trading (simulasi sahaja)")
    ap.add_argument("cmd", choices=["plan", "run", "status", "report"])
    ap.add_argument("--market", default="US", choices=["US", "MY"], help="US (lalai) atau MY (Bursa - eksperimen)")
    ap.add_argument("--styles", default="SWING,BTST", help="cth. SWING atau SWING,BTST")
    ap.add_argument("--host", default="127.0.0.1")
    ap.add_argument("--port", type=int, default=11111)
    ap.add_argument("--loop", action="store_true", help="ulang setiap --every minit")
    ap.add_argument("--every", type=int, default=5)
    for k, v in DEFAULTS.items():
        ap.add_argument(f"--{k.replace('_', '-')}", type=type(v), default=v)
    cfg = ap.parse_args()
    cfg.styles = [s.strip().upper() for s in cfg.styles.split(",") if s.strip()]
    if cfg.market == "US" and "INTRADAY" in cfg.styles:
        cfg.styles.remove("INTRADAY")

    if cfg.cmd == "status":
        return cmd_status()
    if cfg.cmd == "report":
        return cmd_report()
    if cfg.cmd == "plan":
        cycle(cfg, act=False)
        return
    while True:
        try:
            cycle(cfg, act=True)
        except Exception as e:  # noqa: BLE001
            log(f"Ralat kitaran: {e}")
        if not cfg.loop:
            break
        time.sleep(cfg.every * 60)


if __name__ == "__main__":
    main()
