#!/usr/bin/env node
// Buduje pliki do instalacji w Tampermonkey:
//   dist/margonem-addons.user.js  – panel dodatków + wszystkie moduły (zalecane)
//   dist/herohunt.user.js         – HeroHunt samodzielnie (własne okno)
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
const manifest = JSON.parse(fs.readFileSync(path.join(root, 'manifest.json'), 'utf8'));
const RAW = manifest.raw;                                  // https://raw.githubusercontent.com/<user>/<repo>/main/
const read = f => fs.readFileSync(path.join(root, f), 'utf8');
const header = (name, ns, version, desc, file) => `// ==UserScript==
// @name         ${name}
// @namespace    ${ns}
// @version      ${version}
// @description  ${desc}
// @match        https://*.margonem.pl/*
// @match        https://*.margonem.com/*
// @run-at       document-idle
// @grant        none
// @updateURL    ${RAW}dist/${file}
// @downloadURL  ${RAW}dist/${file}
// ==/UserScript==
`;
fs.mkdirSync(path.join(root, 'dist'), { recursive: true });
const wrap = (id, code) => `\n/* ===== moduł: ${id} ===== */\ntry {\n${code}\n} catch (err) { console.error('[MargoPanel] moduł ${id}', err); }\n`;
let bundle = header('Margonem Addons (panel)', 'margonem.addons', manifest.version, 'Panel dodatków do Margonem: ' + manifest.modules.map(m => m.name).join(', '), 'margonem-addons.user.js');
bundle += '\n' + read('core/panel.js') + '\n';
manifest.modules.forEach(m => { bundle += wrap(m.id, read(m.file)); });
fs.writeFileSync(path.join(root, 'dist/margonem-addons.user.js'), bundle);
manifest.modules.filter(m => m.standalone).forEach(m => {
  fs.writeFileSync(path.join(root, 'dist/' + m.standalone), header(m.name + ' (samodzielny)', 'hhx.margonem', m.version, m.description, m.standalone) + '\n' + read(m.file));
});
console.log('zbudowano:', fs.readdirSync(path.join(root, 'dist')).map(f => f + ' ' + Math.round(fs.statSync(path.join(root, 'dist', f)).size / 1024) + ' KB').join(', '));
