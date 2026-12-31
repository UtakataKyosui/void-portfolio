// Authentic Yuji Boku outlines, SIL OFL 1.1. KanjiVG is the stroke-order reference.
const BOOK_KEY="utakata:newyear:2027:goshuin:received";
export function createBookState(storage) {
  let received=false;
  try{received=storage.getItem(BOOK_KEY)==="yes";}catch{/* private mode */}
  return {received:()=>received,complete(){received=true;try{storage.setItem(BOOK_KEY,"yes");}catch{/* still usable */}}};
}
export function buildTimeline(lengths) {
  const stampStart=100,contact=420,stampEnd=800,patternDuration=130;
  let cursor=stampEnd+190;
  const strokes=lengths.map((length,index)=>{
    const duration=Math.max(190,Math.min(580,100+Math.max(0,length)*6));
    const item={index,start:cursor,end:cursor+duration,duration};cursor=item.end+(index===7?140:60);return item;
  });
  const sideStart=cursor+90;
  return {strokes,stampStart,contact,stampEnd,patternDuration,sideStart,end:sideStart+450};
}
export function frameAt(timeline,elapsed) {
  const levels=timeline.strokes.map(s=>Math.max(0,Math.min(1,(elapsed-s.start)/s.duration)));
  const active=timeline.strokes.find(s=>elapsed>=s.start&&elapsed<s.end)?.index??-1;
  const tool=elapsed>=timeline.stampStart&&elapsed<timeline.stampEnd;
  const approach=Math.max(0,Math.min(1,(elapsed-timeline.stampStart)/(timeline.contact-timeline.stampStart)));
  const lift=Math.max(0,Math.min(1,(elapsed-timeline.contact)/(timeline.stampEnd-timeline.contact)));
  return {levels,active,tool,toolY:-46*(1-approach)-80*lift,toolScale:1+.08*(1-approach)+.06*lift,toolOpacity:Math.max(0,Math.min(1,approach*5,(1-lift)*3)),pattern:Math.max(0,Math.min(1,(elapsed-timeline.contact)/timeline.patternDuration)),side:Math.max(0,Math.min(1,(elapsed-timeline.sideStart)/350)),done:elapsed>=timeline.end};
}
export function mountGoshuin(doc,win) {
  const ids=["goshuin-art","goshuin","goshuin-replay","goshuin-download","goshuin-status","goshuin-book","goshuin-page-action","goshuin-svg-download","goshuin-credit","goshuin-stamp-tool","goshuin-brush","goshuin-pattern","goshuin-side-inscriptions"];
  const e=Object.fromEntries(ids.map(id=>[id,doc.getElementById(id)]));
  if(Object.values(e).some(x=>!x))return;
  const art=e["goshuin-art"],replay=e["goshuin-replay"],download=e["goshuin-download"],status=e["goshuin-status"],book=e["goshuin-book"],action=e["goshuin-page-action"],svgLink=e["goshuin-svg-download"],credit=e["goshuin-credit"],tool=e["goshuin-stamp-tool"],brush=e["goshuin-brush"],pattern=e["goshuin-pattern"],sides=e["goshuin-side-inscriptions"];
  const traces=[...art.querySelectorAll("[data-ink-trace]")],complete=[...art.querySelectorAll("[data-ink-complete]")];
  if(traces.length!==16||complete.length!==2)return;
  const inner=pattern.querySelector("[data-seal-inner]"),lengths=traces.map(p=>p.getTotalLength()),timeline=buildTimeline(lengths);
  const reduced=win.matchMedia("(prefers-reduced-motion: reduce)");
  const state=createBookState({getItem:key=>win.sessionStorage.getItem(key),setItem:(key,value)=>win.sessionStorage.setItem(key,value)});
  let frame=null,writing=false;
  function render(elapsed) {
    const f=frameAt(timeline,elapsed);
    pattern.setAttribute("opacity",String(Math.min(1,f.pattern*3.5)));
    inner?.setAttribute("transform","translate(190 254) scale("+(1+(1-f.pattern)*.04)+") translate(-190 -254)");
    tool.setAttribute("visibility",f.tool?"visible":"hidden");
    tool.setAttribute("opacity",String(f.toolOpacity));
    tool.setAttribute("transform","translate(190 "+(254+f.toolY)+") scale("+f.toolScale+")");
    for(let i=0;i<traces.length;i++){const p=f.levels[i];traces[i].setAttribute("visibility",p===0?"hidden":"visible");traces[i].setAttribute("stroke-dashoffset",String(1-p));}
    for(let i=0;i<complete.length;i++)complete[i].setAttribute("visibility",f.levels[(i+1)*8-1]===1?"visible":"hidden");
    if(f.active>=0){
      const i=f.active,path=traces[i],length=lengths[i],position=length*f.levels[i];
      const point=path.getPointAtLength(position),prev=path.getPointAtLength(Math.max(0,position-1)),next=path.getPointAtLength(Math.min(length,position+1));
      const angle=Math.max(-15,Math.min(31,18+(next.x-prev.x)*3));
      const tx=Number(path.dataset.tx),ty=Number(path.dataset.ty),scale=Number(path.dataset.scale);
      brush.setAttribute("transform","translate("+(tx+point.x*scale)+" "+(ty+point.y*scale)+") rotate("+angle+")");brush.setAttribute("visibility","visible");
    }else brush.setAttribute("visibility","hidden");
    sides.setAttribute("opacity",String(f.side));credit.setAttribute("opacity",String(f.side));
    if(writing&&!f.done&&elapsed>=timeline.strokes[0].start&&status.textContent!=="朱色の紋様の上に「泡沫」を墨書きしています。")status.textContent="朱色の紋様の上に「泡沫」を墨書きしています。";
    return f.done;
  }
  function received(){state.complete();writing=false;frame=null;action.hidden=true;book.classList.remove("is-writing");book.classList.add("is-received");replay.disabled=false;replay.firstChild.textContent="もう一度書いてもらう ";download.disabled=false;svgLink.hidden=false;status.textContent="御朱印帳に記念印が書き上がりました。";}
  function finish(){render(timeline.end);received();}
  function stop(){if(frame!==null)win.cancelAnimationFrame(frame);frame=null;}
  function play(fromPage=false){
    if(writing)return;
    writing=true;stop();action.hidden=true;book.classList.remove("is-received");book.classList.add("is-writing");
    replay.disabled=true;download.disabled=true;svgLink.hidden=true;status.textContent="御朱印帳のページに朱紋を捺しています。";
    if(fromPage){book.setAttribute("tabindex","-1");book.focus({preventScroll:true});}
    const rect=book.getBoundingClientRect();if(rect.top<0||rect.bottom>win.innerHeight)book.scrollIntoView({block:"center",behavior:"instant"});
    if(reduced.matches){finish();return;}
    const start=win.performance.now();render(0);
    const tick=now=>{if(render(now-start))received();else frame=win.requestAnimationFrame(tick);};
    frame=win.requestAnimationFrame(tick);
  }
  replay.addEventListener("click",()=>play(false));action.addEventListener("click",()=>play(true));
  reduced.addEventListener?.("change",()=>{if(reduced.matches&&writing){stop();finish();}});
  if(state.received()){render(timeline.end);received();status.textContent="いただいた記念印を保存できます。";}
  else{render(-1);action.hidden=false;replay.disabled=false;download.disabled=true;svgLink.hidden=true;status.textContent="空白のページを押して記念印をいただけます。";}
  download.addEventListener("click",async()=>{
    if(writing||!state.received())return;
    download.disabled=true;status.textContent="記念印の画像を準備しています。";
    try{const image=new win.Image();image.src="./media/goshuin-hana-date-2027.svg";await image.decode();const canvas=doc.createElement("canvas");canvas.width=1140;canvas.height=1560;const ctx=canvas.getContext("2d");if(!ctx)throw Error("canvas unavailable");ctx.drawImage(image,0,0,canvas.width,canvas.height);const blob=await new Promise(resolve=>canvas.toBlob(resolve,"image/png"));if(!blob)throw Error("PNG unavailable");const url=win.URL.createObjectURL(blob),link=doc.createElement("a");link.href=url;link.download="utakata-goshuin-2027.png";doc.body.append(link);link.click();link.remove();win.setTimeout(()=>win.URL.revokeObjectURL(url),15000);status.textContent="PNGの保存を開始しました。";}
    catch{status.textContent="PNGを保存できない場合は、SVGで保存してください。";}finally{download.disabled=false;}
  });
}
if(typeof document!=="undefined"&&typeof window!=="undefined")mountGoshuin(document,window);
