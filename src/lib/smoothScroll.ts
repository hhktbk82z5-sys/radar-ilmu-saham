import Lenis from "lenis";

/** One shared Lenis instance (inertia scrolling, like award-style sites). */
let lenis: Lenis | null = null;

export function startSmoothScroll(): () => void {
  if (typeof window === "undefined" || lenis) return () => undefined;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return () => undefined;
  lenis = new Lenis({
    duration: 1.15,
    easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
    smoothWheel: true,
    // Let drawers, modals and inner scroll panes scroll natively.
    prevent: (node) => !!node.closest("dialog, [data-lenis-prevent], .scroll-thin"),
  });
  document.documentElement.classList.add("lenis");
  let raf = 0;
  const loop = (t: number) => {
    lenis?.raf(t);
    raf = requestAnimationFrame(loop);
  };
  raf = requestAnimationFrame(loop);
  // Freeze the page under any open modal / drawer.
  const mo = new MutationObserver(() => setSmoothScrollPaused(!!document.querySelector("dialog[open]")));
  mo.observe(document.body, { subtree: true, attributes: true, attributeFilter: ["open"] });
  return () => {
    mo.disconnect();
    cancelAnimationFrame(raf);
    lenis?.destroy();
    lenis = null;
    document.documentElement.classList.remove("lenis");
  };
}

/** Scroll to an element or offset, smoothly when Lenis runs, natively otherwise. */
export function scrollToTarget(target: HTMLElement | number, opts: { immediate?: boolean } = {}) {
  if (lenis) {
    lenis.scrollTo(target, { offset: typeof target === "number" ? 0 : -72, immediate: opts.immediate, force: true, duration: 1.2 });
    return;
  }
  if (typeof target === "number") window.scrollTo({ top: target, behavior: opts.immediate ? "auto" : "smooth" });
  else target.scrollIntoView({ block: "start", behavior: opts.immediate ? "auto" : "smooth" });
}

/** Pause inertia while a modal is open so the page underneath stays put. */
export function setSmoothScrollPaused(paused: boolean) {
  if (!lenis) return;
  if (paused) lenis.stop();
  else lenis.start();
}
