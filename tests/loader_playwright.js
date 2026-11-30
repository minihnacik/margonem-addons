const { chromium } = require('playwright'); const fs = require('fs');
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext(); const pg = await ctx.newPage();
  const errs = []; pg.on('pageerror', e => errs.push(String(e)));
  const bundle = fs.readFileSync(__dirname + '/../dist/margonem-addons.user.js', 'utf8');
  const loader = fs.readFileSync(__dirname + '/../dist/loader.user.js', 'utf8');
  let online = true;
  await pg.route('https://raw.githubusercontent.com/**', r => online ? r.fulfill({ status: 200, contentType: 'text/plain', headers: { 'access-control-allow-origin': '*' }, body: bundle }) : r.abort());
  await pg.route('https://game.test/**', r => r.fulfill({ status: 200, contentType: 'text/html', body: '<body style="background:#223"></body>' }));
  const ENGINE = () => { window.Engine = { hero: { d: { x: 5, y: 5, lvl: 300, id: 1 } }, map: { d: { id: 1, name: 'Ithan' }, size: { x: 64, y: 64 }, col: { check: () => 0 }, gateways: { getList: () => [] } }, npcs: { getDrawableList: () => ({}) }, items: { test: () => ({ items: {} }) } }; };
  await pg.goto('https://game.test/'); await pg.evaluate(ENGINE);
  await pg.addScriptTag({ content: loader }); await pg.waitForTimeout(1500);
  console.log('online  :', JSON.stringify(await pg.evaluate(() => window.MargoPanel && MargoPanel.modules().map(m => m.id))));
  online = false; await pg.reload(); await pg.evaluate(ENGINE);
  await pg.addScriptTag({ content: loader }); await pg.waitForTimeout(1500);
  console.log('offline (kopia):', JSON.stringify(await pg.evaluate(() => window.MargoPanel && MargoPanel.modules().map(m => m.id))), 'bledy', JSON.stringify(errs));
  await b.close();
})();
