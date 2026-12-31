// Real browser smoke test of the user-visible paper-to-rack drag.
import {spawn} from "node:child_process";
import {createServer} from "node:http";
import {mkdtemp,readFile,rm,access} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join,resolve,extname} from "node:path";
import assert from "node:assert/strict";
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const chrome=process.env.CHROME_BIN||"/usr/bin/google-chrome";
await access(chrome);
const root=resolve("site"),profile=await mkdtemp(join(tmpdir(),"newyear-chrome-"));
const mime={".html":"text/html; charset=utf-8",".css":"text/css",".js":"text/javascript",".mjs":"text/javascript",".svg":"image/svg+xml",".woff":"font/woff",".wav":"audio/wav",".png":"image/png",".jpg":"image/jpeg",".mp4":"video/mp4"};
const server=createServer(async(req,res)=>{
  const url=new URL(req.url,"http://127.0.0.1").pathname;
  const path=resolve(root,"."+ (url==="/"?"/index.html":url));
  if(!path.startsWith(root+"/")){res.writeHead(403).end();return;}
  try{const bytes=await readFile(path);res.writeHead(200,{"content-type":mime[extname(path)]||"application/octet-stream","cache-control":"no-store"});res.end(bytes);}
  catch{res.writeHead(404).end();}
});
await new Promise(r=>server.listen(0,"127.0.0.1",r));
const base="http://127.0.0.1:"+server.address().port+"/";
const child=spawn(chrome,["--headless=new","--no-sandbox","--disable-dev-shm-usage","--no-first-run","--remote-debugging-port=0","--user-data-dir="+profile,"about:blank"],{stdio:"ignore"});
let ws;
try{
  let port;
  for(let i=0;i<250;i++){try{port=(await readFile(join(profile,"DevToolsActivePort"),"utf8")).split("\n")[0];break;}catch{await sleep(100);}}
  assert.ok(port,"Chrome DevTools did not start");
  const tabs=await (await fetch("http://127.0.0.1:"+port+"/json/list")).json();
  ws=new WebSocket(tabs.find(t=>t.type==="page").webSocketDebuggerUrl);
  await new Promise((r,j)=>{ws.addEventListener("open",r,{once:true});ws.addEventListener("error",j,{once:true});});
  let seq=0; const pending=new Map(), errors=[];
  ws.addEventListener("message",ev=>{const m=JSON.parse(ev.data);if(m.id){const p=pending.get(m.id);pending.delete(m.id);if(m.error)p.reject(Error(m.error.message));else p.resolve(m.result);}else if(m.method==="Runtime.exceptionThrown"){errors.push(m.params.exceptionDetails.text);}});
  const send=(method,params={})=>new Promise((resolve,reject)=>{const id=++seq;pending.set(id,{resolve,reject});ws.send(JSON.stringify({id,method,params}));});
  const ev=async expression=>{const x=await send("Runtime.evaluate",{expression,returnByValue:true,awaitPromise:true});if(x.exceptionDetails)throw Error(x.exceptionDetails.text);return x.result.value;};
  const until=async(fn)=>{for(let i=0;i<300;i++){if(await fn())return;await sleep(50);}throw Error("condition timed out");};
  await send("Runtime.enable");
  await send("Page.enable");
  await send("Emulation.setEmulatedMedia",{features:[{name:"prefers-reduced-motion",value:"reduce"}]});
  await send("Emulation.setDeviceMetricsOverride",{width:1440,height:1020,deviceScaleFactor:1,mobile:false});
  await send("Page.navigate",{url:base});
  await until(()=>ev("document.readyState==='complete' && !!document.getElementById('tie-drag-ghost')"));
  const captionGap=()=>ev(`(()=>{const svg=document.querySelector(".landscape svg"),label=document.querySelector(".vertical-caption");const r=svg.getBoundingClientRect();const right=r.left+r.width*(741/820);return {gap:label.getBoundingClientRect().left-right,onscreen:label.getBoundingClientRect().right<=innerWidth};})()`);
  let gap=await captionGap();assert.ok(gap.gap>=12&&gap.onscreen,JSON.stringify(gap));
  const draw=async()=>{
    await ev(`(async()=>{const b=document.getElementById('draw-button');const s=document.getElementById('sound-toggle');if(s.getAttribute('aria-pressed')==='true')s.click();if(!document.getElementById('fortune-result').hidden){b.click();}for(let i=0;i<4;i++)b.click();})()`);
    await until(()=>ev("!document.getElementById('fortune-result').hidden && document.getElementById('tie-button').getAttribute('aria-disabled')==='false'"));
    await sleep(150);
  };
  const coordinates=()=>ev(`(()=>{const paper=document.getElementById('fortune-grab'),rack=document.getElementById('tie-scene');const a=paper.getBoundingClientRect(),b=rack.getBoundingClientRect();return {start:{x:a.left+a.width/2,y:a.top+Math.min(45,a.height/2)},end:{x:b.left+b.width/2,y:b.top+b.height*.45},width:innerWidth,height:innerHeight};})()`);
  const visible=p=>assert.ok(p.start.x>=0&&p.start.x<p.width&&p.start.y>=0&&p.start.y<p.height&&p.end.x>=0&&p.end.x<p.width&&p.end.y>=0&&p.end.y<p.height,JSON.stringify(p));
  await draw();
  assert.equal(await ev("document.getElementById('fortune-controls').contains(document.getElementById('tie-scene'))"),true);
  assert.equal(await ev("document.getElementById('fortune-paper').contains(document.getElementById('tie-scene'))"),false);
  await ev("scrollTo(0,scrollY+document.getElementById('fortune-paper').getBoundingClientRect().top-30)");
  await sleep(100);
  let p=await coordinates();visible(p);
  console.log("Desktop coordinates",p,await ev(`document.elementFromPoint(${p.start.x},${p.start.y})?.outerHTML.slice(0,150)`));
  await ev(`window.__tieEvents=[];for(const name of ["pointerdown","pointermove","pointerup","gotpointercapture","lostpointercapture","pointercancel"])document.addEventListener(name,e=>__tieEvents.push({name,target:e.target.id||e.target.tagName,x:e.clientX,y:e.clientY,primary:e.isPrimary,buttons:e.buttons}),true)`);
  await send("Input.dispatchMouseEvent",{type:"mouseMoved",...p.start,button:"none",buttons:0});
  await send("Input.dispatchMouseEvent",{type:"mousePressed",...p.start,button:"left",buttons:1,clickCount:1});
  for(let i=1;i<=8;i++){await send("Input.dispatchMouseEvent",{type:"mouseMoved",x:p.start.x+(p.end.x-p.start.x)*i/8,y:p.start.y+(p.end.y-p.start.y)*i/8,button:"none",buttons:1});}
  console.log("Desktop drag", await ev(`({events:__tieEvents,ghost:document.getElementById("tie-drag-ghost").hidden,paper:document.getElementById("fortune-paper").className,rack:document.getElementById("tie-scene").className.baseVal,scrollY})`));
  p=await coordinates();visible(p);
  await send("Input.dispatchMouseEvent",{type:"mouseMoved",...p.end,button:"none",buttons:1});
  await until(()=>ev("!document.getElementById('tie-drag-ghost').hidden && document.getElementById('tie-scene').classList.contains('is-over-target')"));
  await send("Input.dispatchMouseEvent",{type:"mouseReleased",...p.end,button:"left",buttons:0,clickCount:1});
  await until(()=>ev("document.getElementById('tie-scene').classList.contains('is-tied')"));
  assert.equal(await ev("document.querySelectorAll('#tie-knots .fortune-knot').length"),1);
  console.log("Desktop: direct paper drag to rack passed.");
  // The same path using real touch input in a 390px viewport.
  await send("Emulation.setDeviceMetricsOverride",{width:390,height:844,deviceScaleFactor:1,mobile:true});
  await send("Emulation.setTouchEmulationEnabled",{enabled:true,maxTouchPoints:1});
  await until(()=>ev("Math.abs(innerWidth-390)<2"));await sleep(220);
  gap=await captionGap();assert.ok(gap.gap>=8&&gap.onscreen,JSON.stringify(gap));
  await draw();
  assert.equal(await ev("document.querySelectorAll('#tie-knots .fortune-knot').length"),1);
  await ev("scrollTo(0,scrollY+document.getElementById('tie-scene').getBoundingClientRect().top-22)");
  await sleep(150);
  p=await coordinates();visible(p);
  await send("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:[p.start]});
  await send("Input.dispatchTouchEvent",{type:"touchMove",touchPoints:[p.end]});
  await until(()=>ev("!document.getElementById('tie-drag-ghost').hidden && document.getElementById('tie-scene').classList.contains('is-over-target')"));
  await send("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]});
  await until(()=>ev("document.getElementById('tie-scene').classList.contains('is-tied')"));
  assert.equal(await ev("document.querySelectorAll('#tie-knots .fortune-knot').length"),2);
  const previousOrigin=await ev("performance.timeOrigin");
  await send("Page.reload",{});
  await until(()=>ev("document.readyState==='complete' && performance.timeOrigin!=="+previousOrigin+" && document.querySelectorAll('#tie-knots .fortune-knot').length===2"));
  assert.equal(await ev("document.documentElement.scrollWidth<=innerWidth"),true);
  assert.deepEqual(errors,[]);
  console.log("Mobile: direct touch drag to rack passed.");
  // The visitor must explicitly choose the blank page of the open goshuin book.
  assert.equal(await ev("document.getElementById('goshuin-page-action').hidden"),false);
  assert.equal(await ev("document.getElementById('goshuin-pattern').getAttribute('opacity')"),"0");
  assert.equal(await ev("Array.from(document.querySelectorAll('[data-ink-trace]')).every((p,i)=>p.getAttribute('clip-path')==='url(#awa-stroke-clip-'+(i+1)+')' && !!document.getElementById('awa-stroke-clip-'+(i+1)))"),true);
  assert.equal(await ev("document.getElementById('goshuin-download').disabled"),true);
  await send("Emulation.setEmulatedMedia",{features:[{name:"prefers-reduced-motion",value:"no-preference"}]});
  await ev("document.getElementById('goshuin-page-action').scrollIntoView({block:'center',behavior:'instant'})");
  await sleep(160);
  const pagePoint=await ev("(()=>{const r=document.getElementById('goshuin-page-action').getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2}})()");
  await send("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:[pagePoint]});
  await send("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]});
  await until(()=>ev("document.getElementById('goshuin-stamp-tool').getAttribute('visibility')==='visible'"));
  await until(()=>ev("document.getElementById('goshuin-pattern').getAttribute('opacity')==='1' && document.getElementById('goshuin-brush').getAttribute('visibility')==='hidden' && document.querySelectorAll('[data-ink-trace][visibility=hidden]').length===16"));
  await until(()=>ev("document.getElementById('goshuin-brush').getAttribute('visibility')==='visible' && document.getElementById('goshuin-pattern').getAttribute('opacity')==='1'"));
  assert.equal(await ev("!!(document.getElementById('goshuin-pattern').compareDocumentPosition(document.getElementById('goshuin-black-ink')) & Node.DOCUMENT_POSITION_FOLLOWING)"),true);
  await until(()=>ev("document.getElementById('goshuin-status').textContent==='御朱印帳に記念印が書き上がりました。'"));
  assert.equal(await ev("document.querySelectorAll('[data-ink-trace][stroke-dashoffset=\"0\"]').length"),16);
  assert.equal(await ev("document.querySelectorAll('[data-ink-complete][visibility=visible]').length"),2);
  assert.equal(await ev("document.getElementById('goshuin-side-inscriptions').textContent"),"令和九年一月一日");
  assert.equal(await ev("Array.from(document.querySelectorAll('#goshuin-side-inscriptions text')).every(t=>t.getAttribute('x')==='348')"),true);
  assert.equal(await ev("document.getElementById('goshuin-pattern').getAttribute('opacity')"),"1");
  assert.equal(await ev("document.getElementById('goshuin-page-action').hidden"),true);
  await send("Emulation.setEmulatedMedia",{features:[{name:"prefers-reduced-motion",value:"reduce"}]});
  await ev("document.getElementById('goshuin-replay').click()");
  assert.equal(await ev("document.getElementById('goshuin-status').textContent"),"御朱印帳に記念印が書き上がりました。");
  await send("Page.setDownloadBehavior",{behavior:"allow",downloadPath:profile});
  await ev("document.getElementById('goshuin-download').click()");
  await until(()=>ev("document.getElementById('goshuin-status').textContent==='PNGの保存を開始しました。'"));
  let png;
  for(let i=0;i<100;i++){try{png=await readFile(join(profile,"utakata-goshuin-2027.png"));break;}catch{await sleep(100);}}
  assert.ok(png,"PNG download missing");
  assert.equal(png.readUInt32BE(16),1140);assert.equal(png.readUInt32BE(20),1560);
  const bookOrigin=await ev("performance.timeOrigin");
  await send("Page.reload",{});
  await until(()=>ev("document.readyState==='complete' && performance.timeOrigin!=="+bookOrigin+" && document.getElementById('goshuin-pattern').getAttribute('opacity')==='1' && !document.getElementById('goshuin-download').disabled"));
  assert.equal(await ev("document.getElementById('goshuin-page-action').hidden"),true);
  assert.deepEqual(errors,[]);
  console.log("Goshuin book: blank page, touch-to-stamp, 16 brush strokes, PNG download and reload restoration passed.");
} finally {
  ws?.close();child.kill("SIGTERM");server.closeAllConnections();server.close();await sleep(250);await rm(profile,{recursive:true,force:true});
}
