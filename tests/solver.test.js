import assert from 'node:assert/strict';
import test from 'node:test';
import {solve} from '../solver.js';

test('one affix needs no undo and fills its two-temper cap',()=>{
 const r=solve(1);assert.equal(r.cap,2);assert.equal(r.cost,2.25);assert.equal(r.undos,0);
});
test('six-affix full temper has known attempt and undo costs',()=>{
 const r=solve(6);assert.equal(r.cap,10);assert.equal(r.attempts,127.5);assert.equal(r.undos,50);
 assert.equal(r.temperCost,127.5);assert.equal(r.undoCost,150);assert.equal(r.cost,277.5);
});
test('undo strategy satisfies the independent per-stage first-step equation',()=>{
 for(const lines of [1,2,3,6,11,64])for(const cap of [2,4,6,8,10]){
  const r=solve(lines,cap);let remaining=0;
  for(let n=cap-1;n>=0;n--){
   const success=4/(4+n),hit=success/lines,miss=1-success,other=success-hit;
   // E = 1 + miss*E + other*(3+E) + hit*next.
   const current=(1+3*other+hit*remaining)/hit;
   assert.ok(Math.abs(current-remaining-r.stages[n].attempts-3*r.stages[n].undos)<1e-8);
   remaining=current;
  }
  assert.ok(Math.abs(remaining-r.cost)<1e-8);
 }
});
test('cap may use original rolls rather than grouped selection count',()=>{
 assert.equal(solve(1,6).cost,9.75);assert.equal(solve(2,4).cost,23);
});
test('rejects invalid affix counts and caps',()=>{
 for(const n of [0,-1,1.5,65,NaN])assert.throws(()=>solve(n),RangeError);
 for(const cap of [0,-1,1.5,11,NaN])assert.throws(()=>solve(3,cap),RangeError);
});
