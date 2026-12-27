// Opens every page of the apps at phone size and reports script errors, sideways overflow, NaN/undefined text and near-empty pages.
//   node app/tests/sweep.js                 the pages in app/ with the data files beside them (gitignored: download the live ones first)
//   node app/tests/sweep.js --shots <dir>   also saves each app's front page as a picture
// Run it after any change to a page or to app/shared/, before updating a live app. Exit code 1 when something is wrong.
const {chromium} = require('playwright'), fs = require('fs'), path = require('path'), serve = require('./serve.js');
const ROOT = path.resolve(__dirname, '..'), i = process.argv.indexOf('--shots'), SHOTS = i > 0 && process.argv[i + 1];
(async () => {
  const s = await serve(ROOT), b = await chromium.launch(); let wrong = 0;
  for (const app of ['pro', 'nfl', 'soccer']) {
    if (!fs.existsSync(path.join(ROOT, app, 'data.json'))) { console.log(`${app}: skipped, no data.json beside the page`); continue; }
    const p = await b.newPage({viewport: {width: 390, height: 844}}), errs = [], bad = [];
    p.on('pageerror', e => errs.push('page error: ' + e.message));
    p.on('console', m => m.type() === 'error' && errs.push('console: ' + m.text().slice(0, 160)));
    await p.goto(`http://127.0.0.1:${s.port}/${app}/index.html`); await p.waitForTimeout(4000);
    if (SHOTS) { fs.mkdirSync(SHOTS, {recursive: true}); await p.screenshot({path: path.join(SHOTS, app + '.png')}); }
    const routes = await p.evaluate(() => [...new Set([...document.querySelectorAll('a[href^="#"]')].map(a => a.getAttribute('href')))].slice(0, 45));
    for (const h of routes) {
      await p.evaluate(x => { location.hash = x; }, h); await p.waitForTimeout(350);
      const o = await p.evaluate(() => ({chars: document.body.innerText.length, width: document.documentElement.scrollWidth, nan: /\bNaN\b|\bundefined\b/.test(document.body.innerText)}));
      if (o.chars < 300 || o.width > 392 || o.nan) bad.push([h, o]);
    }
    console.log(`${app}: ${routes.length} pages, ${bad.length} bad, ${errs.length} errors`, bad.length ? JSON.stringify(bad.slice(0, 8)) : '', [...new Set(errs)].slice(0, 6).join(' | '));
    wrong += bad.length + errs.length + (routes.length ? 0 : 1); await p.close();
  }
  await b.close(); s.close(); process.exit(wrong ? 1 : 0);
})();
