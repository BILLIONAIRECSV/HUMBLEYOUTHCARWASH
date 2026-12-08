import test from"node:test";import a from"node:assert";import{slots,occupied}from"../lib/slots.mjs";
const cfg={step:30,leadMinutes:0,hours:{1:{open:"08:00",close:"12:00"}},blocks:[]},now={date:"2000-01-01",min:0},D="2030-01-07";
test("lists slots inside hours",()=>a.deepEqual(slots(cfg,D,60,new Set(),now),["08:00","08:30","09:00","09:30","10:00","10:30","11:00"]));
test("closed day empty",()=>a.deepEqual(slots(cfg,"2030-01-08",60,new Set(),now),[]));
test("booking removes overlapping slots",()=>{const o=occupied([{status:"confirmed",date:D,time:"09:00",units:2,step:30}]);const s=slots(cfg,D,60,o,now);a.ok(!s.includes("09:00")&&!s.includes("08:30")&&!s.includes("09:30")&&s.includes("08:00")&&s.includes("10:00"))});
test("cancelled booking frees slot",()=>a.ok(slots(cfg,D,60,occupied([{status:"cancelled",date:D,time:"09:00",units:2,step:30}]),now).includes("09:00")));
test("block removes time",()=>a.ok(!slots({...cfg,blocks:[{date:D,from:"10:00",to:"11:00"}]},D,60,new Set(),now).includes("10:00")));
test("past slots hidden",()=>a.deepEqual(slots(cfg,D,60,new Set(),{date:D,min:600}),["10:30","11:00"]));
