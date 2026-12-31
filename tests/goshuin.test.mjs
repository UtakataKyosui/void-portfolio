import {test} from "node:test";
import assert from "node:assert/strict";
import {buildTimeline,frameAt} from "../site/goshuin.mjs";
test("all three seals are pressed before the sixteen brush strokes",()=>{
  const t=buildTimeline(Array(16).fill(45));
  assert.equal(t.strokes.length,16);
  assert.equal(t.strokes.every((s,i)=>i===0||s.start>t.strokes[i-1].end),true);
  assert.ok(t.secondStampStart>t.stampStart+290);assert.ok(t.thirdStampStart>t.secondStampStart+290);
  assert.ok(t.strokes[0].start>t.thirdStampStart+290);
  assert.deepEqual(frameAt(t,0).levels,Array(16).fill(0));
  const stamped=frameAt(t,t.thirdStampStart+300);
  assert.deepEqual([stamped.stamp1,stamped.stamp2,stamped.stamp3],[1,1,1]);
  assert.deepEqual(stamped.levels,Array(16).fill(0));
  const f=frameAt(t,t.strokes[7].start+t.strokes[7].duration/2);
  assert.equal(f.active,7);assert.deepEqual(f.levels.slice(0,7),Array(7).fill(1));
  assert.equal(f.levels[7],.5);assert.equal(f.levels[8],0);assert.equal(f.stamp1,1);
  const finish=frameAt(t,t.end);assert.equal(finish.done,true);assert.equal(finish.active,-1);assert.equal(finish.stamp1,1);assert.equal(finish.stamp2,1);assert.equal(finish.stamp3,1);assert.equal(finish.side,1);assert.deepEqual(finish.levels,Array(16).fill(1));
});
test("stroke duration is bounded so short dots and long sweeps stay legible",()=>{
  const t=buildTimeline([0,15,300]);
  assert.equal(t.strokes[0].duration,190);assert.equal(t.strokes[2].duration,570);
});
