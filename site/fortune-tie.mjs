const KEY = "utakata:newyear:2027:omikuji:tied";
export function isTieTarget(x, y) {
  return Number.isFinite(x) && Number.isFinite(y) && x >= 24 && x <= 296 && y >= 24 && y <= 144;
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
    isReady() { return index !== null && !tied; },
    isTied() { return tied; },
  };
}
export function getScrollVelocity(y,height) {
  const edge = Math.min(90,height*.16);
  if(y<edge) return -Math.min(18,Math.ceil((edge-y)/edge*18));
  if(y>height-edge) return Math.min(18,Math.ceil((y-height+edge)/edge*18));
  return 0;
}
export function mountFortuneTie(doc, win) {
  const ids=["fortune-paper","fortune-grab","fortune-grab-label","tie-scene","tie-button","tie-instructions","tie-status","tie-drag-ghost","tie-drag-rank"];
  const e=Object.fromEntries(ids.map(id=>[id,doc.getElementById(id)]));
  if(Object.values(e).some(x=>!x)) return {show(){},clear(){}};
  const paper=e["fortune-paper"], grip=e["fortune-grab"], scene=e["tie-scene"], button=e["tie-button"], ghost=e["tie-drag-ghost"];
  const label=e["fortune-grab-label"], instruction=e["tie-instructions"], status=e["tie-status"];
  const motion=win.matchMedia("(prefers-reduced-motion: reduce)");
  const state=createTieState({
    getItem:key=>win.sessionStorage.getItem(key),
    setItem:(key,value)=>win.sessionStorage.setItem(key,value),
    removeItem:key=>win.sessionStorage.removeItem(key),
  });
  let gesture=null, frame=null, timer=null, tying=false;
  function dropTarget(x,y) {
    const rect=scene.getBoundingClientRect();
    if(rect.width<=0||rect.height<=0)return false;
    return isTieTarget((x-rect.left)/rect.width*320,(y-rect.top)/rect.height*160);
  }
  function updateTarget() {
    if(!gesture?.active)return;
    ghost.style.transform="translate3d("+gesture.x+"px,"+gesture.y+"px,0)";
    scene.classList.toggle("is-over-target",dropTarget(gesture.x,gesture.y));
  }
  function autoscroll() {
    if(!gesture?.active){frame=null;return;}
    const velocity=getScrollVelocity(gesture.y,win.innerHeight);
    if(velocity)win.scrollBy({top:velocity,behavior:"instant"});
    updateTarget();
    frame=win.requestAnimationFrame(autoscroll);
  }
  function cancelDrag() {
    const captured=gesture;
    gesture=null;
    if(frame!==null){win.cancelAnimationFrame(frame);frame=null;}
    ghost.hidden=true;
    paper.classList.remove("is-being-tied");
    scene.classList.remove("is-dragging","is-over-target");
    if(captured&&paper.hasPointerCapture(captured.id))paper.releasePointerCapture(captured.id);
  }
  function render(tied,animate=false) {
    const ready=state.isReady();
    scene.classList.toggle("is-tied",tied);
    scene.classList.toggle("from-action",tied&&animate);
    paper.classList.toggle("can-tie",ready);
    paper.classList.toggle("has-tied",tied);
    button.setAttribute("aria-disabled",String(!ready));
    button.textContent=tied?"結びました":"おみくじを結ぶ";
    label.textContent=tied?"このおみくじは結びました":"⠿ 紙をつかんで結び所へ";
    instruction.textContent=tied?"この先の幸せを願って、おみくじを結びました。":ready?"結果の紙をつかんで、この縄のところへ運んでください。":"おみくじを引いたら、結果の紙をここへ運べます。";
    status.textContent=tied?"結んだおみくじは、このページに残ります。":"";
  }
  function resetVisual() {
    if(timer!==null)win.clearTimeout(timer);
    timer=null;tying=false;
    cancelDrag();scene.classList.remove("is-tying","from-action","is-tied");
  }
  function finish() {
    timer=null;tying=false;scene.classList.remove("is-tying");
    render(true,!motion.matches);
  }
  function tie() {
    if(tying||!state.tie())return;
    tying=true;
    cancelDrag();
    paper.classList.remove("can-tie");
    button.setAttribute("aria-disabled","true");
    button.textContent="結んでいます…";
    status.textContent="";
    scene.classList.add("is-tying");
    if(motion.matches)finish();else timer=win.setTimeout(finish,820);
  }
  paper.addEventListener("pointerdown",event=>{
    if(!state.isReady()||tying||gesture||!event.isPrimary||(event.pointerType==="mouse"&&event.button!==0))return;
    // Mouse: the entire result sheet is grabbable. On touch, the large title
    // area is the handle, leaving the long fortune body available for scrolling.
    if(event.pointerType!=="mouse"&&!grip.contains(event.target))return;
    if(event.target.closest?.("button,a,input,textarea,select"))return;
    gesture={id:event.pointerId,startX:event.clientX,startY:event.clientY,x:event.clientX,y:event.clientY,active:false};
    try { paper.setPointerCapture(event.pointerId); } catch { /* document tracking still works */ }
    event.preventDefault();
  });
  // Track the active pointer at document level as well as requesting capture.
  // This remains reliable when the pointer leaves the sheet or capture is not delivered.
  doc.addEventListener("pointermove",event=>{
    if(!gesture||event.pointerId!==gesture.id)return;
    gesture.x=event.clientX;gesture.y=event.clientY;
    if(!gesture.active&&Math.hypot(gesture.x-gesture.startX,gesture.y-gesture.startY)>=6) {
      gesture.active=true;
      ghost.hidden=false;paper.classList.add("is-being-tied");scene.classList.add("is-dragging");
      frame=win.requestAnimationFrame(autoscroll);
    }
    updateTarget();
  },true);
  doc.addEventListener("pointerup",event=>{
    if(!gesture||event.pointerId!==gesture.id)return;
    const shouldTie=gesture.active&&dropTarget(event.clientX,event.clientY);
    cancelDrag();
    if(shouldTie)tie();
  },true);
  doc.addEventListener("pointercancel",event=>{if(gesture?.id===event.pointerId)cancelDrag();},true);
  paper.addEventListener("lostpointercapture",event=>{if(gesture?.id===event.pointerId)cancelDrag();});
  doc.addEventListener("keydown",event=>{if(event.key==="Escape"&&gesture)cancelDrag();});
  button.addEventListener("click",()=>{if(state.isReady()&&!tying)tie();});
  render(false);
  return {
    show(index,rank){resetVisual();e["tie-drag-rank"].textContent=rank;render(state.show(index));},
    clear(){resetVisual();state.clear();render(false);},
  };
}
