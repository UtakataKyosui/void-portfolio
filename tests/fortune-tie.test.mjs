import {test} from "node:test";
import assert from "node:assert/strict";
import {isTieTarget,createTieState,getScrollVelocity,mountFortuneTie,knotPosition} from "../site/fortune-tie.mjs";

test("drop region is the rack, not the adjacent page",()=>{
  assert.equal(isTieTarget(160,72),true);
  assert.equal(isTieTarget(30,130),true);
  assert.equal(isTieTarget(10,121),false);
  assert.equal(isTieTarget(160,150),false);
  assert.equal(isTieTarget(NaN,72),false);
});
test("one tie per drawn fortune, persisted until a fresh draw",()=>{
  const map=new Map(), storage={getItem:k=>map.get(k),setItem:(k,v)=>map.set(k,v),removeItem:k=>map.delete(k)};
  const a=createTieState(storage);
  assert.equal(a.tie(),false);assert.equal(a.isReady(),false);
  assert.equal(a.show(5),false);assert.equal(a.isReady(),true);
  assert.equal(a.tie(),true);assert.equal(a.tie(),false);
  const b=createTieState(storage);assert.equal(b.show(5),true);assert.equal(b.isReady(),false);
  assert.equal(b.count(),1);
  b.clear();assert.equal(b.count(),1);assert.equal(b.show(5),false);assert.equal(b.tie(),true);assert.equal(b.count(),2);assert.equal(b.show(0),false);
  const c=createTieState(storage);assert.equal(c.count(),2);assert.equal(c.show(5),true);
});
test("blocked storage does not prevent tying",()=>{
  const a=createTieState(new Proxy({}, {get(){throw Error("blocked");}}));
  assert.equal(a.show(3),false);assert.equal(a.tie(),true);assert.equal(a.isTied(),true);
  a.clear();assert.equal(a.isTied(),false);
});
test("edge scrolling is bounded and stops through the central viewport",()=>{
  assert.equal(getScrollVelocity(0,800),-18);assert.equal(getScrollVelocity(800,800),18);
  assert.equal(getScrollVelocity(400,800),0);assert.ok(getScrollVelocity(50,800)<0);
});
function fixture() {
  const ids=["fortune-paper","fortune-grab","fortune-grab-label","tie-scene","tie-button","tie-instructions","tie-status","tie-drag-ghost","tie-drag-rank","tie-knots","tie-knot-template","tie-history-count","tie-incoming"];
  const elements=Object.fromEntries(ids.map(id=>{
    const classes=new Set(), attrs={}, events={};let capture=null;
    return [id,{textContent:"",attrs,events,classes,style:{},hidden:false,
      classList:{add(...a){a.forEach(x=>classes.add(x))},remove(...a){a.forEach(x=>classes.delete(x))},toggle(k,v){v?classes.add(k):classes.delete(k)}},
      setAttribute(k,v){attrs[k]=v},addEventListener(k,f){events[k]=f},
      cloneNode(){return {attrs:{},removeAttribute(k){delete this.attrs[k]},setAttribute(k,v){this.attrs[k]=v}}},replaceChildren(...nodes){this.children=nodes;},
      setPointerCapture(id){capture=id},hasPointerCapture(id){return capture===id},releasePointerCapture(){capture=null},
      getBoundingClientRect(){return {left:20,top:100,width:320,height:160}},contains(target){return target===this}
    }];
  }));
  let next=0;const frames=new Map(), map=new Map();
  const docEvents={};const doc={getElementById:id=>elements[id],addEventListener(k,fn){docEvents[k]=fn;}};
  const win={innerHeight:800,matchMedia:()=>({matches:true}),sessionStorage:{getItem:k=>map.get(k),setItem:(k,v)=>map.set(k,v),removeItem:k=>map.delete(k)},requestAnimationFrame(f){frames.set(++next,f);return next},cancelAnimationFrame(id){frames.delete(id)},scrollBy(){}};
  const controller=mountFortuneTie(doc,win);
  const paper=elements["fortune-paper"], grip=elements["fortune-grab"], scene=elements["tie-scene"], button=elements["tie-button"], ghost=elements["tie-drag-ghost"];
  const pointer=(type,x,y,device="mouse",target=paper)=>(paper.events[type]||docEvents[type])({clientX:x,clientY:y,isPrimary:true,pointerType:device,pointerId:1,button:0,target,preventDefault(){}});
  return {controller,paper,grip,scene,button,ghost,pointer,frames,elements};
}
test("actual paper drags to rack; outside, click and cancellation do not tie",()=>{
  const f=fixture();assert.equal(f.button.attrs["aria-disabled"],"true");
  f.controller.show(5,"凶");assert.equal(f.paper.classes.has("can-tie"),true);
  f.pointer("pointerdown",500,200);f.pointer("pointerup",500,200);assert.equal(f.scene.classes.has("is-tied"),false);
  f.pointer("pointerdown",500,200);f.pointer("pointermove",400,450);assert.equal(f.ghost.hidden,false);
  f.pointer("pointerup",400,450);assert.equal(f.scene.classes.has("is-tied"),false);assert.equal(f.ghost.hidden,true);
  f.pointer("pointerdown",500,200);f.pointer("pointermove",180,170);f.pointer("pointercancel",180,170);assert.equal(f.scene.classes.has("is-tied"),false);
  f.pointer("pointerdown",500,200);f.pointer("pointermove",180,170);assert.equal(f.scene.classes.has("is-over-target"),true);
  f.pointer("pointerup",180,170);assert.equal(f.scene.classes.has("is-tied"),true);assert.equal(f.ghost.hidden,true);
  assert.equal(f.button.attrs["aria-disabled"],"true");assert.equal(f.frames.size,0);
  f.controller.show(5,"凶");assert.equal(f.scene.classes.has("is-tied"),true);
});
test("touch can drag the large grip, but can scroll the rest of the paper",()=>{
  const f=fixture();f.controller.show(2,"中吉");
  f.pointer("pointerdown",180,350,"touch",f.paper);f.pointer("pointermove",180,170,"touch");assert.equal(f.ghost.hidden,true);
  f.pointer("pointerdown",180,350,"touch",f.grip);f.pointer("pointermove",180,170,"touch",f.grip);assert.equal(f.ghost.hidden,false);
  f.pointer("pointerup",180,170,"touch",f.grip);assert.equal(f.scene.classes.has("is-tied"),true);
});
test("button works without drag and redraw clears its state",()=>{
  const f=fixture();f.controller.show(0,"大吉");f.button.events.click();assert.equal(f.scene.classes.has("is-tied"),true);
  assert.equal(f.elements["tie-knots"].children.length,1);
  f.controller.clear();f.controller.show(0,"大吉");assert.equal(f.scene.classes.has("is-tied"),false);assert.equal(f.button.attrs["aria-disabled"],"false");
  assert.equal(f.elements["tie-knots"].children.length,1);
  f.button.events.click();assert.equal(f.elements["tie-knots"].children.length,2);
  assert.match(f.elements["tie-history-count"].textContent,/2枚/);
});

test("old tied fortune migrates, count stays on redraw, visible slots are finite",()=>{
  const map=new Map([["utakata:newyear:2027:omikuji:tied","4"]]);
  const s=createTieState({getItem:k=>map.get(k),setItem:(k,v)=>map.set(k,v),removeItem:k=>map.delete(k)});
  assert.equal(s.count(),1);assert.equal(s.show(4),true);s.clear();assert.equal(s.count(),1);assert.equal(s.show(4),false);assert.equal(s.tie(),true);assert.equal(s.count(),2);assert.equal(knotPosition(14),null);
});
