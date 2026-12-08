import fs from "fs";
const snap = JSON.parse(fs.readFileSync(new URL("../../src/data/snapshot/shariah.json", import.meta.url),"utf8"));
const rows = snap.rows.filter(r=>r[5]==="MYX" && r[3] && r[9]>=0.2).map(r=>({sym:r[3],tk:r[1],val:r[9]*r[13]})).sort((a,b)=>b.val-a.val).slice(0,+process.argv[2]||80);
async function get(sym, interval, range){
  for (const h of ["query1","query2"]) { try {
    const r = await fetch(`https://${h}.finance.yahoo.com/v8/finance/chart/${sym}?interval=${interval}&range=${range}`,{headers:{"User-Agent":"Mozilla/5.0"}});
    if(!r.ok) continue; const j=await r.json(); const x=j.chart.result[0]; const q=x.indicators.quote[0];
    return x.timestamp.map((t,i)=>[t,q.open[i],q.high[i],q.low[i],q.close[i],q.volume[i]]).filter(a=>a.slice(1,5).every(Number.isFinite));
  } catch(e){} } return [];
}
const out={};
for (const [k,iv,rg] of [["d","1d","5y"],["h","60m","2y"],["m15","15m","60d"],["m5","5m","60d"]]) {
  out[k]={};
  for (let i=0;i<rows.length;i+=8){ await Promise.all(rows.slice(i,i+8).map(async r=>{out[k][r.tk]=await get(r.sym,iv,rg);})); }
  console.log(k, Object.values(out[k]).filter(a=>a.length).length, Object.values(out[k])[0]?.length);
}
fs.writeFileSync(new URL("./data.json", import.meta.url), JSON.stringify(out));
