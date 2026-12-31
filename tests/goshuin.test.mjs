import {test} from "node:test";
import assert from "node:assert/strict";
import {buildTimeline,frameAt} from "../site/goshuin.mjs";
test("the vermilion ornament is stamped before sixteen brush strokes",()=>{
  const t=buildTimeline(Array(16).fill(45));assert.equal(t.strokes.length,16);
  assert.equal(t.strokes.every((s,i)=>i===0||s.start>t.strokes[i-1].end),true);
  assert.ok(t.strokes[0].start>t.patternStart+t.patternDuration);
  assert.deepEqual(frameAt(t,0).levels,Array(16).fill(0));assert.equal(frameAt(t,0).pattern,0);
  const stamped=frameAt(t,t.patternStart+t.patternDuration);
  assert.equal(stamped.pattern,1);assert.deepEqual(stamped.levels,Array(16).fill(0));
  const f=frameAt(t,t.strokes[7].start+t.strokes[7].duration/2);
  assert.equal(f.active,7);assert.deepEqual(f.levels.slice(0,7),Array(7).fill(1));
  assert.equal(f.levels[7],.5);assert.equal(f.levels[8],0);assert.equal(f.pattern,1);
  const finish=frameAt(t,t.end);assert.equal(finish.done,true);assert.equal(finish.active,-1);assert.equal(finish.pattern,1);assert.equal(finish.side,1);assert.deepEqual(finish.levels,Array(16).fill(1));
});
test("stroke duration is bounded so short dots and long sweeps stay legible",()=>{
 const t=buildTimeline([0,15,300]);assert.equal(t.strokes[0].duration,190);assert.equal(t.strokes[2].duration,580);
});
