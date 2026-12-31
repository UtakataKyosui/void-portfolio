// Brush pressure outlines in the SVG are adapted from KanjiVG, © Ulrich Apel,
// under CC BY-SA 3.0 (https://kanjivg.tagaini.net/).
export function buildTimeline(lengths) {
  const stampStart=100, secondStampStart=stampStart+420, thirdStampStart=secondStampStart+420;
  let cursor=thirdStampStart+420;
  const strokes=lengths.map((length,index)=>{
    const duration=Math.max(190,Math.min(570,100+Math.max(0,length)*6));
    const item={index,start:cursor,end:cursor+duration,duration};
    cursor=item.end+(index===7?160:65);
    return item;
  });
  const sideStart=cursor+120;
  return {strokes,stampStart,secondStampStart,thirdStampStart,sideStart,end:sideStart+550};
}
export function frameAt(timeline,elapsed) {
  const levels=timeline.strokes.map(s=>Math.max(0,Math.min(1,(elapsed-s.start)/s.duration)));
  const active=timeline.strokes.find(s=>elapsed>=s.start&&elapsed<s.end)?.index??-1;
  return {levels,active,stamp1:Math.max(0,Math.min(1,(elapsed-timeline.stampStart)/290)),stamp2:Math.max(0,Math.min(1,(elapsed-timeline.secondStampStart)/290)),stamp3:Math.max(0,Math.min(1,(elapsed-timeline.thirdStampStart)/290)),side:Math.max(0,Math.min(1,(elapsed-timeline.sideStart)/380)),done:elapsed>=timeline.end};
}
export function mountGoshuin(doc,win) {
  const art=doc.getElementById("goshuin-art"),section=doc.getElementById("goshuin"),replay=doc.getElementById("goshuin-replay"),download=doc.getElementById("goshuin-download"),status=doc.getElementById("goshuin-status");
  if(!art||!section||!replay||!download||!status)return;
  const traces=[...art.querySelectorAll("[data-ink-trace]")],shapes=[...art.querySelectorAll("[data-ink-shape]")],brush=doc.getElementById("goshuin-brush"),seals=[doc.getElementById("goshuin-seal-main"),doc.getElementById("goshuin-seal-zodiac"),doc.getElementById("goshuin-seal-name")];
  if(!traces.length||traces.length!==shapes.length||!brush||seals.some(x=>!x))return;
  const lengths=traces.map(p=>p.getTotalLength()),timeline=buildTimeline(lengths);
  const sides=doc.getElementById("goshuin-side-inscriptions");
  const reduced=win.matchMedia("(prefers-reduced-motion: reduce)");
  let frame=null,observer=null,hasPlayed=false;
  function setStamp(node,progress){
    node.setAttribute("opacity",progress===0?"0":String(Math.min(1,progress*4)));
    const inner=node.querySelector("[data-seal-inner]");
    if(inner)inner.setAttribute("transform","scale("+(1+(1-progress)*.19)+")");
  }
  function render(elapsed) {
    const f=frameAt(timeline,elapsed);
    for(let i=0;i<traces.length;i++){
      const p=f.levels[i];
      shapes[i].setAttribute("visibility",p===0?"hidden":"visible");
      traces[i].setAttribute("stroke-dashoffset",String(1-p));
    }
    if(f.active>=0){
      const i=f.active,path=traces[i],length=lengths[i],position=length*f.levels[i];
      const point=path.getPointAtLength(position);
      const prev=path.getPointAtLength(Math.max(0,position-1)),next=path.getPointAtLength(Math.min(length,position+1));
      const angle=Math.max(-15,Math.min(31,18+(next.x-prev.x)*3));
      const tx=Number(path.dataset.tx),ty=Number(path.dataset.ty),scale=Number(path.dataset.scale);
      brush.setAttribute("transform","translate("+(tx+point.x*scale)+" "+(ty+point.y*scale)+") rotate("+angle+")");
      brush.setAttribute("visibility","visible");
    }else brush.setAttribute("visibility","hidden");
    setStamp(seals[0],f.stamp1);setStamp(seals[1],f.stamp2);setStamp(seals[2],f.stamp3);
    sides?.setAttribute("opacity",String(f.side));
    if(!f.done&&elapsed>=timeline.strokes[0].start&&status.textContent!=="朱印の上に「泡沫」を墨書きしています。")status.textContent="朱印の上に「泡沫」を墨書きしています。";
    if(f.done){replay.firstChild.textContent="もう一度描く ";status.textContent="記念印が完成しました。";}
    return f.done;
  }
  function stop(){if(frame!==null)win.cancelAnimationFrame(frame);frame=null;}
  function play(){
    hasPlayed=true;observer?.disconnect();stop();
    if(reduced.matches){render(timeline.end);return;}
    status.textContent="和紙に朱印を捺しています。";
    replay.firstChild.textContent="もう一度描く ";
    const start=win.performance.now();render(0);
    const tick=now=>{if(render(now-start))frame=null;else frame=win.requestAnimationFrame(tick);};
    frame=win.requestAnimationFrame(tick);
  }
  replay.addEventListener("click",play);
  reduced.addEventListener?.("change",()=>{if(reduced.matches&&frame!==null){stop();render(timeline.end);}});
  // The finished SVG is the no-JS and reduced-motion fallback. Animate once at
  // the point where the commemorative card enters the visitor's viewport.
  if(!reduced.matches&&"IntersectionObserver" in win){
    observer=new win.IntersectionObserver(entries=>{if(!hasPlayed&&entries.some(x=>x.isIntersecting))play();},{threshold:.22});
    observer.observe(art);
  }
  download.addEventListener("click",async()=>{
    download.disabled=true;status.textContent="記念印の画像を準備しています。";
    try{
      const image=new win.Image();
      image.src="./media/goshuin-traditional-2027.svg";
      await image.decode();
      const canvas=doc.createElement("canvas");
      canvas.width=1140;canvas.height=1560;
      const ctx=canvas.getContext("2d");if(!ctx)throw Error("canvas unavailable");
      ctx.drawImage(image,0,0,canvas.width,canvas.height);
      const blob=await new Promise(resolve=>canvas.toBlob(resolve,"image/png"));
      if(!blob)throw Error("PNG unavailable");
      const url=win.URL.createObjectURL(blob),link=doc.createElement("a");
      link.href=url;link.download="utakata-goshuin-2027.png";doc.body.append(link);link.click();link.remove();
      win.setTimeout(()=>win.URL.revokeObjectURL(url),15000);
      status.textContent="PNGの保存を開始しました。";
    }catch{status.textContent="PNGを保存できない場合は、SVGで保存してください。";}
    finally{download.disabled=false;}
  });
}
if(typeof document!=="undefined"&&typeof window!=="undefined")mountGoshuin(document,window);
