// 2027-01-01 00:00 JST = 2026-12-31 15:00 UTC, regardless of the visitor's timezone.
export const NEW_YEAR_MS = Date.parse("2027-01-01T00:00:00+09:00");

export function getCountdown(nowMs) {
  const remainingMs = Math.max(0, NEW_YEAR_MS - nowMs);
  const seconds = Math.ceil(remainingMs / 1000);
  return {
    remainingMs,
    hours: Math.floor(seconds / 3600),
    minutes: Math.floor(seconds / 60) % 60,
    seconds: seconds % 60,
    finished: remainingMs === 0,
  };
}

// Recompute from the absolute clock on every tick; never decrement a counter.
export function mountCountdown(doc, win, now = Date.now) {
  const elements = Object.fromEntries([
    "top", "newyear-countdown", "newyear-greeting", "newyear-announcement",
    "hero-era", "hero-date", "hero-bottom-date", "countdown-clock",
    "countdown-hours", "countdown-minutes", "countdown-seconds",
  ].map(id => [id, doc.getElementById(id)]));
  if (Object.values(elements).some(element => !element)) return () => {};
  let timeout = null;
  let wasCounting = false;
  let finished = false;
  const motion = win.matchMedia("(prefers-reduced-motion: reduce)");
  const format = number => String(number).padStart(2, "0");
  function stop() {
    if (timeout !== null) win.clearTimeout(timeout);
    timeout = null;
  }
  function cleanup() {
    stop();
    doc.removeEventListener("visibilitychange", refresh);
    win.removeEventListener("pageshow", refresh);
  }
  function refresh() {
    if (finished) return;
    stop();
    const state = getCountdown(now());
    if (state.finished) {
      finished = true;
      elements["newyear-countdown"].hidden = true;
      elements["newyear-greeting"].hidden = false;
      elements.top.setAttribute("aria-labelledby", "hero-title");
      elements["hero-era"].textContent = "令和九年";
      elements["hero-date"].textContent = "2027.01.01";
      elements["hero-bottom-date"].textContent = "元旦 / 2027";
      if (wasCounting) {
        elements["newyear-greeting"].classList.add("just-arrived");
        elements["newyear-announcement"].textContent = "2027年になりました。あけましておめでとうございます！";
      }
      cleanup();
      return;
    }
    elements["newyear-greeting"].hidden = true;
    elements["newyear-countdown"].hidden = false;
    elements.top.setAttribute("aria-labelledby", "countdown-heading");
    elements["hero-era"].textContent = "大晦日";
    elements["hero-date"].textContent = "2026.12.31";
    elements["hero-bottom-date"].textContent = "大晦日 / 2026";
    for (const part of ["hours", "minutes", "seconds"]) {
      const number = elements["countdown-" + part];
      const value = format(state[part]);
      if (number.textContent !== value) {
        number.textContent = value;
        if (wasCounting && !motion.matches && typeof number.animate === "function") {
          number.animate([{transform:"rotateX(-18deg)", opacity:.8},{transform:"rotateX(0deg)", opacity:1}],{duration:180,easing:"ease-out"});
        }
      }
    }
    elements["countdown-clock"].setAttribute("aria-label", "2027年まであと" + state.hours + "時間" + state.minutes + "分" + state.seconds + "秒");
    wasCounting = true;
    // Schedule the next displayed second boundary, including exact zero.
    timeout = win.setTimeout(refresh, (state.remainingMs % 1000 || 1000) + 1);
  }
  doc.addEventListener("visibilitychange", refresh);
  win.addEventListener("pageshow", refresh);
  refresh();
  return cleanup;
}

if (typeof document !== "undefined" && typeof window !== "undefined") {
  mountCountdown(document, window);
}
