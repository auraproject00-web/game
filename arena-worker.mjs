// Cloudflare Worker. build.mjs prepends the game HTML and shared simulation.
function json(data, status = 200) {
  return Response.json(data, {status, headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
}
const fields = 'code, day, name, score, meters';
async function api(request, db, url) {
  if (!db) return json({error:'Papan skor belum terhubung.'},503);
  const now = Date.now(), day = raceDay(now), since = raceDay(now-6*86400000);
  if (request.method === 'GET' && url.pathname === '/api/arena') {
    const rows = await db.prepare('SELECT '+fields+' FROM arena_runs WHERE day=? ORDER BY score DESC, meters DESC, ts, code LIMIT 10').bind(day).all();
    return json({day, rows:rows.results});
  }
  if (request.method === 'GET' && /^\/api\/arena\/[0-9a-f]{16}$/.test(url.pathname)) {
    const row = await db.prepare('SELECT '+fields+', tape FROM arena_runs WHERE code=? AND day>=?').bind(url.pathname.slice(-16),since).first();
    return row ? json(row) : json({error:'Tantangan tidak ditemukan atau sudah kedaluwarsa.'},404);
  }
  if (request.method !== 'POST' || url.pathname !== '/api/arena') return json({error:'Rute tidak tersedia.'},404);
  if (request.headers.get('Origin') && request.headers.get('Origin') !== url.origin) return json({error:'Asal permintaan berbeda.'},403);
  if (!/^application\/json\b/i.test(request.headers.get('Content-Type') || '') || Number(request.headers.get('Content-Length')) > 8500)
    return json({error:'Format kiriman salah.'},400);
  let data;
  try {
    const reader = request.body.getReader(), decoder = new TextDecoder();
    let bytes = 0, raw = '';
    for (;;) {
      const {done,value} = await reader.read();
      if (done) break;
      if ((bytes += value.byteLength) > 8500) { await reader.cancel(); return json({error:'Rekaman terlalu besar.'},413); }
      raw += decoder.decode(value,{stream:true});
    }
    data = JSON.parse(raw + decoder.decode());
  } catch { return json({error:'Data tidak terbaca.'},400); }
  const {runner,name,tape} = data || {};
  if (data?.day !== day) return json({error:'Arena sudah berganti. Mainkan lintasan hari ini.'},409);
  if (typeof runner !== 'string' || !/^[0-9a-f]{32}$/.test(runner) || typeof name !== 'string' || !/^[A-Za-z0-9][A-Za-z0-9 _-]{0,13}$/.test(name))
    return json({error:'Nama atau ID pemain tidak valid.'},400);
  const result = verifyRace(day, tape);
  if (!result || result.score !== data.score || result.meters !== data.meters)
    return json({error:'Rekaman tidak cocok. Coba ulang dari awal.'},422);
  const code = crypto.randomUUID().replaceAll('-','').slice(0,16);
  // One best per browser per race. Preserve the challenge URL on improvement.
  const key = [day,runner];
  const [,best] = await db.batch([
    db.prepare(`INSERT INTO arena_runs(code,day,runner,name,score,meters,tape,ts) VALUES(?,?,?,?,?,?,?,?)
      ON CONFLICT(day,runner) DO UPDATE SET name=excluded.name, score=excluded.score, meters=excluded.meters,
      tape=excluded.tape, ts=excluded.ts WHERE excluded.score>arena_runs.score OR
      (excluded.score=arena_runs.score AND excluded.meters>arena_runs.meters)`).bind(code,...key,name,result.score,result.meters,tape,now),
    db.prepare('SELECT '+fields+' FROM arena_runs WHERE day=? AND runner=?').bind(...key),
    db.prepare('DELETE FROM arena_runs WHERE day<?').bind(since)
  ]);
  return json(best.results[0]);
}
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === '/' || url.pathname === '/index.html') {
      return new Response(request.method === 'HEAD' ? null : GAME_HTML, {headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-cache'}});
    }
    try { return await api(request, env.DB, url); }
    catch { return json({error:'Arena belum bisa diakses. Coba lagi nanti.'},503); }
  }
};
