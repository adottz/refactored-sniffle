// Makes a made-up bet history (60 bets built from the app's own graded lines) and two scrolling screen recordings of it, for bets_run.js.
//   node app/tests/bets_gen.js      needs app/pro/data.json and ffmpeg; writes truth.json, slow.webm and fast.webm to /tmp/pickcheck-tests
const {chromium} = require('playwright'), fs = require('fs'), path = require('path'), {execFileSync} = require('child_process');
const OUT = '/tmp/pickcheck-tests'; fs.mkdirSync(OUT, {recursive: true});
const lines = JSON.parse(fs.readFileSync(path.resolve(__dirname, '../pro/data.json'))).record.results.lines.filter(x => x[0] === 'nba');
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const NAMES = {pts: 'Points', reb: 'Rebounds', ast: 'Assists'}, bets = [];
for (let i = 0; i < 60; i++) {
  const n = [1, 1, 2, 3, 5][Math.floor(rnd() * 5)], day = lines[Math.floor(rnd() * lines.length)][1], pool = lines.filter(x => x[1] === day), legs = [];
  while (legs.length < Math.min(n, new Set(pool.map(x => x[2])).size)) {
    const x = pool[Math.floor(rnd() * pool.length)]; if (legs.some(l => l.p === x[2])) continue;
    const over = rnd() < .6; legs.push({p: x[2], s: x[3], sd: over ? 'over' : 'under', l: x[4], sp: 'nba', r: x[9] === x[4] ? 'push' : (x[9] > x[4]) === over ? 'won' : 'lost'});
  }
  bets.push({id: null, date: day, time: null, book: 'FanDuel', mark: '+' + (110 + Math.floor(rnd() * 900)), n: legs.length, res: i < 2 ? 'open' : legs.some(l => l.r === 'lost') ? 'lost' : 'won', cut: false, legs});
}
bets.sort((a, b) => b.date < a.date ? -1 : 1); fs.writeFileSync(OUT + '/truth.json', JSON.stringify(bets));
// every bet carries a small black-and-white code on its left edge, so the stand-in reader in bets_run.js can tell which bets a still shows
const html = dark => `<style>body{margin:0;font:15px -apple-system,Arial;background:${dark ? '#101216' : '#f2f3f5'};color:${dark ? '#eee' : '#111'}}header,footer{position:fixed;left:0;right:0;height:96px;background:${dark ? '#191c22' : '#fff'};z-index:2;padding:50px 16px 0;box-sizing:border-box;font-weight:700}header{top:0}footer{bottom:0;height:80px;padding-top:20px}main{padding:110px 12px 100px}.b{background:${dark ? '#1c2027' : '#fff'};border-radius:12px;padding:12px 12px 12px 46px;margin:0 0 12px;position:relative}.c{position:absolute;left:8px;top:10px;width:24px}.c i{display:block;height:7px;width:24px}small{color:#888;display:block}.w{color:#1a9b57}.l{color:#d33}</style><header>Settled bets</header><footer>Home &nbsp; Bets &nbsp; Feed</footer><main>${bets.map((b, i) => `<div class=b style="min-height:86px"><div class=c><i style="background:#f0f"></i>${[...Array(7)].map((_, k) => `<i style="background:${(i >> k) & 1 ? '#000' : '#fff'}"></i>`).join('')}<i style="background:#0ff"></i></div><b>${b.n > 1 ? b.n + ' leg parlay' : 'Single'} ${b.mark}</b> <b class=${b.res === 'won' ? 'w' : 'l'}>${b.res.toUpperCase()}</b><small>${b.date} · FanDuel</small>${b.legs.map(l => `<div style="padding:5px 0">${l.r === 'won' ? '✓' : '✗'} ${l.p}<small>${l.sd} ${l.l} ${NAMES[l.s]}</small></div>`).join('')}</div>`).join('')}</main>`;
(async () => {
  const br = await chromium.launch();
  for (const [name, speed, dark] of [['slow', 40, true], ['fast', 150, false]]) {
    const p = await br.newPage({viewport: {width: 390, height: 844}, deviceScaleFactor: 2}), dir = `${OUT}/${name}`; await p.setContent(html(dark));
    const H = await p.evaluate(() => document.documentElement.scrollHeight - 844);
    fs.rmSync(dir, {recursive: true, force: true}); fs.mkdirSync(dir); let y = 0, k = 0;
    while (true) { await p.evaluate(v => scrollTo(0, v), y); await p.screenshot({path: `${dir}/${String(k++).padStart(4, '0')}.jpg`, type: 'jpeg', quality: 90}); if (y >= H) break; y = Math.min(H, y + speed * (k % 9 < 6 ? 1.3 : .2)); }
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', '10', '-i', `${dir}/%04d.jpg`, '-c:v', 'libvpx', '-deadline', 'realtime', '-cpu-used', '8', '-b:v', '4M', '-pix_fmt', 'yuv420p', `${OUT}/${name}.webm`]);
    fs.rmSync(dir, {recursive: true, force: true}); console.log(name, k, 'frames,', k / 10, 's, scroll', speed * 10, 'px/s');
  }
  await br.close();
})();
