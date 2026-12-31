import { test } from "node:test";
import assert from "node:assert/strict";
import { NEW_YEAR_MS, getCountdown, mountCountdown } from "../site/countdown.mjs";

test("New Year is midnight JST, not midnight UTC or the browser timezone", () => {
  assert.equal(NEW_YEAR_MS, Date.parse("2026-12-31T15:00:00Z"));
  const state = getCountdown(Date.parse("2026-12-31T22:29:34+09:00"));
  assert.deepEqual([state.hours,state.minutes,state.seconds,state.finished],[1,30,26,false]);
});
test("each boundary rounds up, precisely zero is finished, never negative", () => {
  assert.equal(getCountdown(NEW_YEAR_MS - 3600001).hours,1);
  assert.equal(getCountdown(NEW_YEAR_MS - 60001).seconds,1);
  assert.equal(getCountdown(NEW_YEAR_MS - 1).seconds,1);
  assert.equal(getCountdown(NEW_YEAR_MS - 1).finished,false);
  assert.deepEqual(getCountdown(NEW_YEAR_MS),{remainingMs:0,hours:0,minutes:0,seconds:0,finished:true});
  assert.equal(getCountdown(NEW_YEAR_MS+86400000).finished,true);
});
function fixture(now) {
  const ids = ["top","newyear-countdown","newyear-greeting","newyear-announcement","hero-era","hero-date","hero-bottom-date","countdown-clock","countdown-hours","countdown-minutes","countdown-seconds"];
  const elements = Object.fromEntries(ids.map(id=>[id,{hidden:id==="newyear-countdown",textContent:"",attributes:{},setAttribute(k,v){this.attributes[k]=v;},classList:{added:[],add(x){this.added.push(x);}}}]));
  const events = new Map();
  const timers = new Map();
  let next=0;
  const eventTarget={addEventListener(k,f){events.set(k,f)},removeEventListener(k){events.delete(k)}};
  const doc={...eventTarget,getElementById:id=>elements[id]};
  const win={...eventTarget,matchMedia:()=>({matches:true}),setTimeout(f,d){timers.set(++next,{f,d});return next;},clearTimeout(id){timers.delete(id)}};
  let time=now;
  mountCountdown(doc,win,()=>time);
  return {elements,events,timers,setTime(t){time=t}};
}
test("countdown switches to greeting at midnight without reload or autoplay",()=>{
  const f=fixture(NEW_YEAR_MS-1500);
  const e=f.elements;
  assert.equal(e["newyear-countdown"].hidden,false);
  assert.equal(e["newyear-greeting"].hidden,true);
  assert.equal(e["countdown-seconds"].textContent,"02");
  assert.equal(e.top.attributes["aria-labelledby"],"countdown-heading");
  const first=[...f.timers.values()][0];
  assert.equal(first.d,501);
  f.setTime(NEW_YEAR_MS-999); first.f();
  assert.equal(e["countdown-seconds"].textContent,"01");
  f.setTime(NEW_YEAR_MS);
  [...f.timers.values()][0].f();
  assert.equal(e["newyear-countdown"].hidden,true);
  assert.equal(e["newyear-greeting"].hidden,false);
  assert.equal(e.top.attributes["aria-labelledby"],"hero-title");
  assert.equal(e["hero-date"].textContent,"2027.01.01");
  assert.match(e["newyear-announcement"].textContent,/あけまして/);
  assert.equal(f.timers.size,0);
  assert.equal(f.events.size,0);
});
test("opening after midnight skips countdown; background tab catches up on visibility return",()=>{
  let f=fixture(NEW_YEAR_MS+90000);
  assert.equal(f.elements["newyear-countdown"].hidden,true);
  assert.equal(f.timers.size,0);
  assert.equal(f.elements["newyear-announcement"].textContent,"");
  f=fixture(NEW_YEAR_MS-120000);
  f.setTime(NEW_YEAR_MS+600000);f.events.get("visibilitychange")();
  assert.equal(f.elements["newyear-greeting"].hidden,false);
  assert.equal(f.timers.size,0);
});
