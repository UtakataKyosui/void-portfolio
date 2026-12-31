// Actual calligraphic outlines: Yuji Boku, Yuji Project Authors (SIL OFL 1.1).
// Manually fitted stroke-reveal guides; stroke order reference: KanjiVG, CC BY-SA 3.0.
export function buildTimeline(lengths) {
  const patternStart=100,patternDuration=400;
  let cursor=patternStart+patternDuration+220;
  const strokes=lengths.map((length,index)=>{
    const duration=Math.max(190,Math.min(580,100+Math.max(0,length)*6));
    const item={index,start:cursor,end:cursor+duration,duration};
    cursor=item.end+(index===7?140:60);
    return item;
  });
  const sideStart=cursor+90;
  return {strokes,patternStart,patternDuration,sideStart,end:sideStart+450};
}
export function frameAt(timeline,elapsed) {
  const levels=timeline.strokes.map(s=>Math.max(0,Math.min(1,(elapsed-s.start)/s.duration)));
  const active=timeline.strokes.find(s=>elapsed>=s.start&&elapsed<s.end)?.index??-1;
  return {levels,active,pattern:Math.max(0,Math.min(1,(elapsed-timeline.patternStart)/timeline.patternDuration)),side:Math.max(0,Math.min(1,(elapsed-timeline.sideStart)/350)),done:elapsed>=timeline.end};
}
export function mountGoshuin(doc,win) {
  const art=doc.getElementById("goshuin-art"),section=doc.getElementById("goshuin"),replay=doc.getElementById("goshuin-replay"),download=doc.getElementById("goshuin-download"),status=doc.getElementById("goshuin-status");
  if(!art||!section||!replay||!download||!status)return;
  const traces=[...art.querySelectorAll("[data-ink-trace]")],complete=[...art.querySelectorAll("[data-ink-complete]")],brush=doc.getElementById("goshuin-brush"),pattern=doc.getElementById("goshuin-pattern"),sides=doc.getElementById("goshuin-side-inscriptions");
  if(traces.length!==16||complete.length!==2||!brush||!pattern||!sides)return;
  const inner=pattern.querySelector("[data-seal-inner]");
  const lengths=traces.map(p=>p.getTotalLength()),timeline=buildTimeline(lengths);
  const reduced=win.matchMedia("(prefers-reduced-motion: reduce)");
  let frame=null,observer=null,hasPlayed=false;
  function render(elapsed){
    const f=frameAt(timeline,elapsed);
    pattern.setAttribute("opacity",String(Math.min(1,f.pattern*3.5)));
    inner?.setAttribute("transform","translate(190 254) scale("+(1+(1-f.pattern)*.10)+") translate(-190 -254)");
    for(let i=0;i<traces.length;i++){
      const p=f.levels[i];
      traces[i].setAttribute("visibility",p===0?"hidden":"visible");
      traces[i].setAttribute("stroke-dashoffset",String(1-p));
    }
    // The fitted guides cover over 99.9% of both authentic glyph outlines.
    // A full white mask at the end reveals any remaining tiny edge pixels.
    for(let i=0;i<complete.length;i++)complete[i].setAttribute("visibility",f.levels[(i+1)*8-1]===1?"visible":"hidden");
    if(f.active>=0){
      const i=f.active,path=traces[i],length=lengths[i],position=length*f.levels[i];
      const point=path.getPointAtLength(position),prev=path.getPointAtLength(Math.max(0,position-1)),next=path.getPointAtLength(Math.min(length,position+1));
      const angle=Math.max(-15,Math.min(31,18+(next.x-prev.x)*3));
      const tx=Number(path.dataset.tx),ty=Number(path.dataset.ty),scale=Number(path.dataset.scale);
      brush.setAttribute("transform","translate("+(tx+point.x*scale)+" "+(ty+point.y*scale)+") rotate("+angle+")");
      brush.setAttribute("visibility","visible");
    }else brush.setAttribute("visibility","hidden");
    sides.setAttribute("opacity",String(f.side));
    if(!f.done&&elapsed>=timeline.strokes[0].start&&status.textContent!=="朱色の紋様の上に「泡沫」を墨書きしています。")status.textContent="朱色の紋様の上に「泡沫」を墨書きしています。";
    if(f.done){replay.firstChild.textContent="もう一度描く ";status.textContent="記念印が完成しました。";}
    return f.done;
  }
  function stop(){if(frame!==null)win.cancelAnimationFrame(frame);frame=null;}
  function play(){
    hasPlayed=true;observer?.disconnect();stop();
    if(reduced.matches){render(timeline.end);return;}
    status.textContent="朱色の紋様を捺しています。";
    replay.firstChild.textContent="もう一度描く ";
    const start=win.performance.now();render(0);
    const tick=now=>{if(render(now-start))frame=null;else frame=win.requestAnimationFrame(tick);};
    frame=win.requestAnimationFrame(tick);
  }
  replay.addEventListener("click",play);
  reduced.addEventListener?.("change",()=>{if(reduced.matches&&frame!==null){stop();render(timeline.end);}});
  if(!reduced.matches&&"IntersectionObserver" in win){
    observer=new win.IntersectionObserver(entries=>{if(!hasPlayed&&entries.some(x=>x.isIntersecting))play();},{threshold:.22});observer.observe(art);
  }
  download.addEventListener("click",async()=>{
    download.disabled=true;status.textContent="記念印の画像を準備しています。";
    try{
      const image=new win.Image();
      image.src="./media/goshuin-hana-date-2027.svg";
      await image.decode();
      const canvas=doc.createElement("canvas");canvas.width=1140;canvas.height=1560;
      const ctx=canvas.getContext("2d");if(!ctx)throw Error("canvas unavailable");
      ctx.drawImage(image,0,0,canvas.width,canvas.height);
      const blob=await new Promise(resolve=>canvas.toBlob(resolve,"image/png"));if(!blob)throw Error("PNG unavailable");
      const url=win.URL.createObjectURL(blob),link=doc.createElement("a");link.href=url;link.download="utakata-goshuin-2027.png";doc.body.append(link);link.click();link.remove();
      win.setTimeout(()=>win.URL.revokeObjectURL(url),15000);status.textContent="PNGの保存を開始しました。";
    }catch{status.textContent="PNGを保存できない場合は、SVGで保存してください。";}
    finally{download.disabled=false;}
  });
}
if(typeof document!=="undefined"&&typeof window!=="undefined")mountGoshuin(document,window);
