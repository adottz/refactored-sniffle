// End-to-end test of "You vs the app" (app/shared/bets.js) on the recordings from bets_gen.js: cut the video, read it, check, save, load
// the same video again (nothing new), undo. Claude and the db are stand-ins, so it's free and touches nothing real.
//   node app/tests/bets_run.js slow          expect 58 of 58 exact
//   node app/tests/bets_run.js fast          about 49 of 58 whole, the cut ones flagged
//   node app/tests/bets_run.js slow fail     one read fails on purpose, then "Read the rest" (about 90 s)
const {chromium} = require('playwright'), fs = require('fs'), path = require('path'), serve = require('./serve.js');
const DIR = '/tmp/pickcheck-tests', vid = process.argv[2] || 'slow', FAIL = process.argv[3] === 'fail', truth = JSON.parse(fs.readFileSync(DIR + '/truth.json'));
const settled = truth.filter(x => x.res !== 'open'), key = b => b.date + b.mark + b.legs.map(l => l.p + l.s + l.sd + l.l).sort().join();
(async () => {
  const s = await serve(path.resolve(__dirname, '..')), b = await chromium.launch(), p = await b.newPage({viewport: {width: 390, height: 844}}), errs = [];
  p.on('pageerror', e => errs.push(e.message)); p.on('console', m => m.type() === 'error' && errs.push(m.text().slice(0, 200)));
  await p.addInitScript(([truth, fail]) => {
    const store = {}, subs = {}; window.__store = store; window.__fail = fail;
    const snap = c => ({metadata: {fromCache: false}, docs: Object.entries(store[c] || {}).map(([id, d]) => ({id, exists: true, metadata: {fromCache: false}, data: () => d}))});
    const fire = c => (subs[c] || []).forEach(f => setTimeout(() => f(snap(c)), 0));
    const col = c => ({get: async () => snap(c), onSnapshot: f => { (subs[c] = subs[c] || []).push(f); setTimeout(() => f(snap(c)), 20); return () => {}; },
      where: (k, o, v) => ({get: async () => ({docs: snap(c).docs.filter(d => d.data()[k] === v)})}),
      doc: id => ({get: async () => ({exists: !!(store[c] || {})[id], metadata: {fromCache: false}, data: () => (store[c] || {})[id]}), set: async d => { (store[c] = store[c] || {})[id] = JSON.parse(JSON.stringify(d)); fire(c); }, delete: async () => { delete (store[c] || {})[id]; fire(c); }})});
    // stand-in for Claude: finds each bet's code on the still and answers with the legs that are really visible on it
    const read = async blob => {
      const im = await createImageBitmap(blob), k = im.width / 390, cv = new OffscreenCanvas(im.width, im.height), x = cv.getContext('2d'); x.drawImage(im, 0, 0);
      const d = x.getImageData(Math.round(32 * k), 0, 1, im.height).data, at = y => { const i = Math.round(y) * 4; return [d[i], d[i + 1], d[i + 2]]; }, out = [];
      for (let y = 96 * k; y < (844 - 80 - 60) * k; y++) { const c = at(y); if (c[0] > 200 && c[1] < 90 && c[2] > 200) { let y1 = y; while (at(y1)[1] < 90 && at(y1)[0] > 200) y1++; let v = 0;
        for (let j = 0; j < 7; j++) if (at(y + (7 * (j + 1) + 3.5) * k)[0] < 128) v |= 1 << j; const e = at(y + (7 * 8 + 3.5) * k); if (e[0] < 90 && e[1] > 180 && truth[v]) out.push([v, y / k]); y = y1 + 40 * k; } }
      return out;
    };
    let n = 0; const sample = async () => ({text: '', sources: []});
    sample.json = async (pr, o) => { const c = ++n, seen = new Map();
      for (const im of o.images) for (const [v, y] of await read(im)) { const t = truth[v], vis = Math.max(1, Math.min(t.legs.length, Math.floor((764 - y - 50) / 50))), cut = vis < t.legs.length, cur = seen.get(v);
        if (!cur || cur.cut && !cut || cur.legs.length < vis) seen.set(v, {...t, legs: t.legs.slice(0, vis), cut, date: c % 3 === 0 && cut ? null : t.date}); }
      await new Promise(r => setTimeout(r, 60 * (c % 3))); if (window.__fail && c === 2) { window.__fail = false; throw {code: 'rate_limited'}; } return {bets: [...seen.values()]}; };
    sample.limits = async () => ({tools: {maxCount: 20}, webSearch: true, images: {maxCount: 10, mediaTypes: ['image/jpeg']}});
    const caps = {db: {collection: col}, user: {isOwner: async () => true, can: async () => true}, sample}; window.claude = {use: async n => caps[n] || null};
  }, [truth, FAIL]);
  const load = async () => { await p.setInputFiles('#bfile', `${DIR}/${vid}.webm`); await p.waitForSelector('[data-bi=read]', {timeout: 55000}); await p.click('[data-bi=read]'); await p.waitForSelector('.bchk', {timeout: 30000}); };
  await p.goto(`http://127.0.0.1:${s.port}/pro/index.html#bets`); await p.waitForSelector('#bfile', {state: 'attached'}); await p.waitForTimeout(500); await load();
  if (FAIL) { console.log('after a failed read:', await p.innerText('#bimp .note')); await p.click('text=Read the rest'); await p.waitForTimeout(3000); }
  const found = await p.innerText('#bimp'); console.log(found.slice(0, 200).replace(/\n+/g, ' | ')); console.log('warned that the scroll jumped:', /scroll jumped/.test(found));
  await p.locator('.brow').first().click(); await p.click('[data-bi=ok]'); await p.click('[data-bi=save]'); await p.waitForSelector('.bvh'); await p.waitForTimeout(700);
  const saved = await p.evaluate(() => Object.values(window.__store.bets).flatMap(d => d.bets)), T = new Set(settled.map(key)), S = saved.map(key), exact = S.filter(k => T.has(k)).length;
  console.log(`saved ${S.length}, unique ${new Set(S).size}, exact ${exact} of ${T.size}; page width ${await p.evaluate(() => document.documentElement.scrollWidth)}`); await p.screenshot({path: `${DIR}/${vid}.png`, fullPage: true});
  let again = 0;
  if (vid === 'slow') { await load(); const t = await p.innerText('#bimp'); again = /No new bets/.test(t) ? 0 : 1; console.log('same video again:', t.replace(/\n+/g, ' | ').slice(0, 90)); await p.click('[data-bi=reset]'); }
  await p.locator('summary:has-text("Your uploads")').click(); await p.click('[data-bundo]'); await p.click('[data-bundo]'); await p.waitForTimeout(500);
  const empty = await p.locator('.bvh').count() === 0; console.log('undo leaves nothing:', empty, '| errors:', errs.length, [...new Set(errs)].slice(0, 4).join(' | '));
  await b.close(); s.close(); process.exit(errs.length || again || !empty || (vid === 'slow' && exact !== T.size) ? 1 : 0);
})().catch(e => { console.log('FAIL', e.message.slice(0, 400)); process.exit(1); });
