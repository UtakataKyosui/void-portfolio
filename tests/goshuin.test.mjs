import {test} from "node:test";
import assert from "node:assert/strict";
import {buildTimeline,frameAt,createBookState} from "../site/goshuin.mjs";
test("the stamp descends and then leaves the impression before the sixteen brush strokes",()=>{
 const t=buildTimeline(Array(16).fill(45));assert.equal(t.strokes.length,16);assert.equal(t.strokes.every((s,i)=>i===0||s.start>t.strokes[i-1].end),true);assert.ok(t.strokes[0].start>t.stampEnd);assert.deepEqual(frameAt(t,0).levels,Array(16).fill(0));assert.equal(frameAt(t,0).pattern,0);
 const pressing=frameAt(t,t.stampStart+150);assert.equal(pressing.tool,true);assert.equal(pressing.pattern,0);
 const stamped=frameAt(t,t.contact+t.patternDuration);assert.equal(stamped.pattern,1);assert.deepEqual(stamped.levels,Array(16).fill(0));
 const f=frameAt(t,t.strokes[7].start+t.strokes[7].duration/2);assert.equal(f.active,7);assert.equal(f.tool,false);assert.deepEqual(f.levels.slice(0,7),Array(7).fill(1));assert.equal(f.levels[7],.5);assert.equal(f.levels[8],0);
 const end=frameAt(t,t.end);assert.equal(end.done,true);assert.equal(end.pattern,1);assert.equal(end.side,1);assert.deepEqual(end.levels,Array(16).fill(1));
});
test("stroke duration bounded",()=>{const t=buildTimeline([0,15,300]);assert.equal(t.strokes[0].duration,190);assert.equal(t.strokes[2].duration,580);});
test("book begins blank and restores the received impression on reload",()=>{const m=new Map(),storage={getItem:k=>m.get(k),setItem:(k,v)=>m.set(k,v)};const book=createBookState(storage);assert.equal(book.received(),false);book.complete();assert.equal(book.received(),true);assert.equal(createBookState(storage).received(),true);});
test("book works when browser storage is unavailable",()=>{const book=createBookState(new Proxy({},{get(){throw Error("blocked")}}));assert.equal(book.received(),false);book.complete();assert.equal(book.received(),true);});
