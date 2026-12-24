// Run node build.mjs in the repo root. Bind DB to a D1 database with arena.sql applied.
import {readFileSync,writeFileSync,mkdirSync,existsSync,copyFileSync} from 'node:fs';
const html = readFileSync('index.html','utf8');
function section(from,to) {
  const a=html.indexOf(from), b=html.indexOf(to,a+1);
  if (a<0 || b<0) throw Error('Missing simulation block '+from);
  return html.slice(a,b);
}
const core=[
  section('const LOGIC_H =','const Store ='),
  section('const ZONE_LEN =','// ---------------- Music'),
  section('const Daily =','// Dojo:'),
  section('class Player {','// ---------------- ParticleSystem'),
  section('// Arena v1.', '// End Arena core')
].join('\n');
mkdirSync('dist/server',{recursive:true});
if(existsSync('.openai/hosting.json')) {
  mkdirSync('dist/.openai',{recursive:true});
  copyFileSync('.openai/hosting.json','dist/.openai/hosting.json');
}
writeFileSync('dist/server/index.js', 'const GAME_HTML = '+JSON.stringify(html)+';\n'+core+'\n'+readFileSync('arena-worker.mjs','utf8'));
