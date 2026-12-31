import {test} from "node:test";
import assert from "node:assert/strict";
import {isTieTarget, createTieState, mountFortuneTie} from "../site/fortune-tie.mjs";
test("only a drop near the visible rope ties the paper",()=>{
  assert.equal(isTieTarget(210,72),true);
  assert.equal(isTieTarget(140,85),true);
  assert.equal(isTieTarget(62,121),false);
  assert.equal(isTieTarget(210,110),false);
  assert.equal(isTieTarget(NaN,72),false);
});
test("a fortune can be tied only once after drawing and persists until a fresh draw",()=>{
  const map = new Map(), storage={getItem:k=>map.get(k),setItem:(k,v)=>map.set(k,v),removeItem:k=>map.delete(k)};
  const a=createTieState(storage);
  assert.equal(a.tie(),false);
  assert.equal(a.show(5),false);
  assert.equal(a.tie(),true);
  assert.equal(a.tie(),false);
  const b=createTieState(storage);
  assert.equal(b.show(5),true);
  assert.equal(b.isTied(),true);
  b.clear();
  assert.equal(b.show(5),false);
  assert.equal(b.tie(),true);
  assert.equal(b.show(0),false);
});
test("storage restrictions do not prevent tying",()=>{
  const storage=new Proxy({}, {get(){throw Error("blocked");}});
  const a=createTieState(storage);
  assert.equal(a.show(3),false);
  assert.equal(a.tie(),true);
  assert.equal(a.isTied(),true);
  a.clear();
  assert.equal(a.isTied(),false);
});
function fixture() {
  const ids=["tie-scene","tie-slip","tie-button","tie-instructions","tie-status"];
  const elements=Object.fromEntries(ids.map(id=>{
    const classes=new Set(), attrs={}, events={};let capture=null;
    return [id,{textContent:"",attrs,events,classes,
      classList:{add(...a){a.forEach(x=>classes.add(x))},remove(...a){a.forEach(x=>classes.delete(x))},toggle(k,v){v?classes.add(k):classes.delete(k)}},
      setAttribute(k,v){attrs[k]=v},
      addEventListener(k,f){events[k]=f},
      setPointerCapture(id){capture=id},hasPointerCapture(id){return capture===id},releasePointerCapture(){capture=null},
      getScreenCTM(){return {inverse(){return {}}}},
      createSVGPoint(){return {x:0,y:0,matrixTransform(){return {x:this.x,y:this.y}}}}
    }];
  }));
  const map=new Map(), doc={getElementById:id=>elements[id]}, win={matchMedia:()=>({matches:true}),sessionStorage:{getItem:k=>map.get(k),setItem:(k,v)=>map.set(k,v),removeItem:k=>map.delete(k)}};
  const controller=mountFortuneTie(doc,win);
  const slip=elements["tie-slip"], scene=elements["tie-scene"], button=elements["tie-button"];
  const pointer=(type,x,y)=>slip.events[type]({clientX:x,clientY:y,isPrimary:true,pointerType:"touch",pointerId:1,preventDefault(){}});
  return {controller,slip,scene,button,pointer};
}
test("drag outside or cancel leaves fortune unchanged; drop on rope ties",()=>{
  const f=fixture();
  f.controller.show(5);
  f.pointer("pointerdown",62,121); f.pointer("pointermove",105,140); f.pointer("pointerup",105,140);
  assert.equal(f.scene.classes.has("is-tied"),false);
  f.pointer("pointerdown",62,121); f.pointer("pointermove",210,72); f.pointer("pointercancel",210,72);
  assert.equal(f.scene.classes.has("is-tied"),false);
  f.pointer("pointerdown",62,121); f.pointer("pointermove",210,72); f.pointer("pointerup",210,72);
  assert.equal(f.scene.classes.has("is-tied"),true);
  assert.equal(f.button.attrs["aria-disabled"],"true");
  assert.equal(f.button.textContent,"結びました");
  f.controller.show(5);
  assert.equal(f.scene.classes.has("is-tied"),true);
});
test("button is keyboard/tap alternative, redraw clears it",()=>{
  const f=fixture();
  f.controller.show(0);
  f.button.events.click();
  assert.equal(f.scene.classes.has("is-tied"),true);
  f.controller.clear(); f.controller.show(0);
  assert.equal(f.scene.classes.has("is-tied"),false);
  assert.equal(f.button.attrs["aria-disabled"],"false");
});
