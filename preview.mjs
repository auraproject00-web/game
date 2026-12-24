// Local HTTP adapter for Node 24. Production uses the Worker and D1.
import { createServer } from 'node:http';
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import worker from './dist/server/index.js';
const db = new DatabaseSync(':memory:');
db.exec(readFileSync('arena.sql','utf8'));
export const DB={
  prepare(q){
    const statement=db.prepare(q);
    return {bind(...args){
      return {all(){return {results:statement.all(...args)}},first(){return statement.get(...args)}};
    }};
  },
  batch(steps){
    db.exec('BEGIN');
    try { const result=steps.map(s=>s.all());db.exec('COMMIT');return result; }
    catch(e){db.exec('ROLLBACK');throw e;}
  }
};
if(process.argv.includes('--serve')){
  const ix=process.argv.indexOf('--port');
  const port=Number(ix>0?process.argv[ix+1]:process.env.PORT||4173);
  createServer(async (req,res)=>{
    const origin='http://'+req.headers.host;
    const request=new Request(new URL(req.url,origin),{method:req.method,headers:req.headers,body:req.method==='POST'?req:undefined,duplex:'half'});
    const reply=await worker.fetch(request,{DB});
    res.writeHead(reply.status,Object.fromEntries(reply.headers));res.end(Buffer.from(await reply.arrayBuffer()));
  }).listen(port,'127.0.0.1');
}
