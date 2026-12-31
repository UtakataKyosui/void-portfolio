const KEY = "utakata:newyear:2027:omikuji:tied";
const START_X = 62, START_Y = 121, KNOT_X = 210, KNOT_Y = 72;
export function isTieTarget(x, y) {
  return Number.isFinite(x) && Number.isFinite(y) && x >= 137 && x <= 286 && Math.abs(y - KNOT_Y) <= 24;
}

export function createTieState(storage) {
  let index = null, tied = false;
  return {
    show(nextIndex) {
      index = nextIndex;
      try { tied = storage.getItem(KEY) === String(index); } catch { tied = false; }
      return tied;
    },
    clear() {
      index = null; tied = false;
      try { storage.removeItem(KEY); } catch { /* private mode */ }
    },
    tie() {
      if (index === null || tied) return false;
      tied = true;
      try { storage.setItem(KEY, String(index)); } catch { /* works without storage */ }
      return true;
    },
    isTied() { return tied; },
  };
}

export function mountFortuneTie(doc, win) {
  const scene = doc.getElementById("tie-scene");
  const slip = doc.getElementById("tie-slip");
  const button = doc.getElementById("tie-button");
  const instruction = doc.getElementById("tie-instructions");
  const status = doc.getElementById("tie-status");
  if (!scene || !slip || !button || !instruction || !status) return {show(){},clear(){}};
  const initialInstruction = instruction.textContent;
  const motion = win.matchMedia("(prefers-reduced-motion: reduce)");
  const state = createTieState({
    getItem: key => win.sessionStorage.getItem(key),
    setItem: (key,value) => win.sessionStorage.setItem(key,value),
    removeItem: key => win.sessionStorage.removeItem(key),
  });
  let drag = null, timer = null, tying = false;
  function moveSlip(dx, dy) { slip.setAttribute("transform", "translate(" + dx + " " + dy + ")"); }
  function cancelDrag() {
    const captured = drag;
    drag = null;
    scene.classList.remove("is-dragging","is-over-target");
    if (captured && slip.hasPointerCapture(captured.id)) slip.releasePointerCapture(captured.id);
    moveSlip(0,0);
  }
  function render(tied, animate = false) {
    scene.classList.toggle("is-tied", tied);
    scene.classList.toggle("from-action", tied && animate);
    button.setAttribute("aria-disabled", String(tied));
    button.textContent = tied ? "結びました" : "おみくじを結ぶ";
    instruction.textContent = tied ? "この先の幸せを願って、おみくじを結びました。" : initialInstruction;
    status.textContent = tied ? "結んだおみくじは、このページに残ります。" : "";
  }
  function resetVisual() {
    if (timer !== null) win.clearTimeout(timer);
    timer = null; tying = false;
    cancelDrag();
    scene.classList.remove("is-tying","from-button","from-action","is-tied");
  }
  function finish() {
    timer = null; tying = false;
    scene.classList.remove("is-tying","from-button");
    render(true, !motion.matches);
  }
  function tie(fromButton) {
    if (tying || !state.tie()) return;
    tying = true;
    button.setAttribute("aria-disabled","true");
    button.textContent = "結んでいます…";
    status.textContent = "";
    scene.classList.remove("is-dragging","is-over-target");
    scene.classList.add("is-tying");
    if (fromButton) { moveSlip(0,0); scene.classList.add("from-button"); }
    else moveSlip(KNOT_X-START_X,KNOT_Y-START_Y);
    if (motion.matches) finish();
    else timer = win.setTimeout(finish, 860);
  }
  function svgPoint(event) {
    const matrix = scene.getScreenCTM();
    if (!matrix) return null;
    const point = scene.createSVGPoint();
    point.x = event.clientX; point.y = event.clientY;
    return point.matrixTransform(matrix.inverse());
  }
  function position(event) {
    const point = svgPoint(event);
    if (!point || !drag) return null;
    return {x:Math.max(20, Math.min(300, START_X+point.x-drag.x)),y:Math.max(22,Math.min(140,START_Y+point.y-drag.y))};
  }
  slip.addEventListener("pointerdown", event=>{
    if (state.isTied() || tying || drag || !event.isPrimary || (event.pointerType==="mouse" && event.button!==0)) return;
    const point = svgPoint(event);
    if (!point) return;
    drag = {id:event.pointerId,x:point.x,y:point.y};
    slip.setPointerCapture(event.pointerId);
    scene.classList.add("is-dragging");
    event.preventDefault();
  });
  slip.addEventListener("pointermove", event=>{
    if (!drag || event.pointerId!==drag.id) return;
    const p = position(event);
    if (!p) return;
    moveSlip(p.x-START_X,p.y-START_Y);
    scene.classList.toggle("is-over-target",isTieTarget(p.x,p.y));
  });
  slip.addEventListener("pointerup", event=>{
    if (!drag || event.pointerId!==drag.id) return;
    const p = position(event);
    const target = p && isTieTarget(p.x,p.y);
    cancelDrag();
    if (target) tie(false);
  });
  slip.addEventListener("pointercancel", event=>{if(drag?.id===event.pointerId)cancelDrag();});
  slip.addEventListener("lostpointercapture", event=>{if(drag?.id===event.pointerId)cancelDrag();});
  button.addEventListener("click", ()=>{if(tying || state.isTied())return;cancelDrag();tie(true);});
  return {
    show(index) { resetVisual(); render(state.show(index)); },
    clear() { resetVisual(); state.clear(); render(false); },
  };
}
