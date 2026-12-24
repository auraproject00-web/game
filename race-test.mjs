import assert from 'node:assert/strict';
import {DB} from './preview.mjs';
import {readFileSync} from 'node:fs';
import worker from './dist/server/index.js';
const source=readFileSync('dist/server/index.js','utf8');
const {raceDay,raceWorld,verifyRace,playStep} = Function(source.slice(source.indexOf('\nconst LOGIC_H'),source.indexOf('export default {'))+';return {raceDay,raceWorld,verifyRace,playStep}')();
const day=raceDay();
const api=async (request='',body,expect=200) => {
  const res=await worker.fetch(new Request('https://demo.test/api/arena'+request,body?{method:'POST',body:JSON.stringify(body),headers:{'Content-Type':'application/json'}}:{}),{DB});
  const response=await res.json();assert.equal(res.status,expect,JSON.stringify(response));return response;
};
function play(day,offset=0){
  const w=raceWorld(day);let tape='';
  while(!w.dead&&tape.length<7200){
    const idx=(tape.length+offset)%101;
    const ch=!offset?'0':idx===0?'3':idx<34?'2':idx>85?'4':'0';
    tape+=ch;playStep(w,ch);
  }
  const row={day,name:'Ninja',runner:'a'.repeat(32),score:w.score,meters:Math.floor(w.player.x/10),tape};
  assert.deepEqual(verifyRace(day,tape),{score:row.score,meters:row.meters});
  return row;
}
assert.equal(raceDay(Date.parse('2026-12-24T17:00:00Z')),'2026-12-25');
assert.equal(raceDay(Date.parse('2026-12-24T16:59:59Z')),'2026-12-24');
for(let i=0;i<36;i++)play(raceDay(Date.now()-86400000*i),i);
const runs=Array.from({length:60},(_,i)=>play(day,i)).sort((a,b)=>a.score-b.score);
const r=runs[0],best=runs.at(-1);console.log('score range',r.score,best.score);
assert.deepEqual((await api()).rows,[]);
await api('',{...r,day:'2000-09-12'},409);
await api('',{...r,score:50000},422);
await api('',{...r,tape:r.tape.slice(1)},422);
await api('',{...r,tape:r.tape+'0'},422);
await api('',{...r,tape:'0'.repeat(7201)},422);
await api('',{...r,name:'<img>'},400);
const submitted=await api('',r);
assert.equal(submitted.runner,undefined);
assert.equal((await api('',best)).code,submitted.code);
assert.equal((await api('',r)).score,best.score);
const replay=await api('/'+submitted.code);
assert.equal(replay.score,best.score);assert.equal(replay.runner,undefined);
assert.deepEqual(verifyRace(day,replay.tape),{score:best.score,meters:best.meters});
assert.equal((await api()).rows.length,1);
for(let i=0;i<12;i++)await api('',{...runs[i],runner:i.toString(16).repeat(32)});
const board=await api();assert.equal(board.rows.length,10);assert.equal(board.rows[0].score,best.score);
assert.equal(board.rows[0].tape,undefined);
await api('/'+('0'.repeat(16)),null,404);
console.log('OK: race day, 36 courses, bad inputs, score checks, replay, challenge, leaderboard');
