/* MargoPanel – panel dodatków do Margonem.
 * Jedno okno z zakładkami; każdy dodatek to moduł rejestrowany przez MargoPanel.register({...}).
 *
 *   MargoPanel.register({
 *     id: 'herohunt', name: 'HeroHunt', version: '4.5', description: '…',
 *     ui: true,                         // false = moduł bez zakładki
 *     init(api) { … }                   // api.container (div zakładki), api.storage, api.engine(), api.toast(), api.log()
 *   });
 *
 * Włączanie/wyłączanie modułów: zakładka „Dodatki” (zmiana działa po odświeżeniu gry).
 */
(() => {
  'use strict';
  if (window.MargoPanel) return;
  const LS_UI = 'mp_ui_v1', LS_STATE = 'mp_state_v1', Z = 100000;
  const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) || d; } catch (e) { return d; } };
  const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  const el = (tag, text, onClick, css) => { const n = document.createElement(tag); if (text != null) n.textContent = text; if (onClick) n.addEventListener('click', onClick); if (css) n.style.cssText = css; return n; };

  const ui = Object.assign({ x: 60, y: 60, w: 260, h: 0, open: false, tab: 'mods', bx: null, by: null }, read(LS_UI, {}));
  const state = Object.assign({ enabled: {} }, read(LS_STATE, {}));
  const saveUI = () => write(LS_UI, ui), saveState = () => write(LS_STATE, state);
  const modules = [];                                   // { def, container, tabBtn, started }
  let box = null, tabsEl = null, bodyEl = null, modsEl = null, widget = null;

  function makeDraggable(node, handle, onEnd) {
    let sx, sy, ox, oy, down = false, moved = false;
    handle.style.touchAction = 'none';
    handle.addEventListener('pointerdown', ev => {
      if (ev.target.closest && ev.target.closest('button,input,select,textarea,label,a')) return;
      down = true; moved = false; sx = ev.clientX; sy = ev.clientY; const r = node.getBoundingClientRect(); ox = r.left; oy = r.top;
      try { handle.setPointerCapture(ev.pointerId); } catch (e) {}
      ev.preventDefault();
    });
    handle.addEventListener('pointermove', ev => {
      if (!down) return;
      if (!moved && Math.hypot(ev.clientX - sx, ev.clientY - sy) < 4) return;
      moved = true;
      const w = node.offsetWidth, h = node.offsetHeight;
      node.style.left = Math.min(Math.max(0, ox + ev.clientX - sx), window.innerWidth - Math.min(w, 60)) + 'px';
      node.style.top = Math.min(Math.max(0, oy + ev.clientY - sy), window.innerHeight - Math.min(h, 30)) + 'px';
      node.style.right = 'auto'; node.style.bottom = 'auto';
    });
    const end = () => { if (!down) return; down = false; const r = node.getBoundingClientRect(); onEnd(r.left, r.top, moved); };
    handle.addEventListener('pointerup', end); handle.addEventListener('pointercancel', end);
  }

  function showTab(id) {
    ui.tab = id; saveUI();
    tabsEl.childNodes.forEach(b => { const on = b.dataset.tab === id; b.style.background = on ? '#17604a' : 'transparent'; b.style.fontWeight = on ? 'bold' : 'normal'; });
    modsEl.style.display = id === 'mods' ? 'block' : 'none';
    modules.forEach(m => { if (m.container) m.container.style.display = m.def.id === id ? 'block' : 'none'; });
  }
  function applyUI() {
    if (!box) return;
    box.style.display = ui.open ? 'flex' : 'none';
    box.style.left = Math.max(0, Math.min(ui.x, window.innerWidth - 80)) + 'px';
    box.style.top = Math.max(0, Math.min(ui.y, window.innerHeight - 40)) + 'px';
    box.style.width = Math.max(220, Math.min(ui.w || 260, window.innerWidth - 10)) + 'px';
    if (ui.h) { box.style.height = Math.max(120, Math.min(ui.h, window.innerHeight - 10)) + 'px'; box.style.maxHeight = 'none'; } else { box.style.height = ''; box.style.maxHeight = '60vh'; }
    if (widget) widget.style.outline = ui.open ? '2px solid #6fd' : '';
  }
  function renderMods() {
    modsEl.textContent = '';
    modsEl.appendChild(el('div', 'Dodatki (zmiana działa po odświeżeniu gry):', null, 'opacity:.7;margin:2px 0 6px'));
    modules.forEach(m => {
      const row = el('label', null, null, 'display:flex;gap:6px;align-items:flex-start;padding:4px 2px;border-bottom:1px solid #fff2;cursor:pointer');
      const cb = document.createElement('input'); cb.type = 'checkbox'; cb.checked = isEnabled(m.def);
      cb.addEventListener('change', () => { state.enabled[m.def.id] = cb.checked; saveState(); });
      const txt = el('div'); txt.appendChild(el('b', m.def.name + ' ' + (m.def.version || '')));
      if (m.def.description) txt.appendChild(el('div', m.def.description, null, 'opacity:.7'));
      row.append(cb, txt); modsEl.appendChild(row);
    });
    if (!modules.length) modsEl.appendChild(el('div', 'Brak zarejestrowanych dodatków.'));
    modsEl.appendChild(el('div', 'MargoPanel ' + MargoPanel.version, null, 'margin-top:8px;opacity:.5'));
  }
  const isEnabled = def => state.enabled[def.id] !== false;     // domyślnie włączone

  function build() {
    if (box) return;
    const st = document.createElement('style');
    st.textContent = '.mp-box button{font:11px sans-serif;padding:1px 6px;cursor:pointer}.mp-box{font:11px sans-serif}';
    document.head.appendChild(st);
    box = el('div', null, null, 'position:fixed;z-index:' + (Z - 1) + ';width:260px;max-height:60vh;display:none;flex-direction:column;background:rgba(10,16,20,.94);color:#ddd;border:1px solid #3a9;border-radius:6px;box-shadow:0 2px 8px #0008');
    box.className = 'mp-box';
    const head = el('div', null, null, 'display:flex;align-items:center;justify-content:space-between;padding:3px 6px;cursor:move;background:#17604a;border-radius:5px 5px 0 0;user-select:none');
    head.appendChild(el('b', 'Dodatki'));
    const closeBtn = el('button', '✕', () => { ui.open = false; saveUI(); applyUI(); }, 'padding:0 6px');
    closeBtn.title = 'Schowaj (przycisk MP otwiera okno ponownie)'; head.appendChild(closeBtn);
    tabsEl = el('div', null, null, 'display:flex;flex-wrap:wrap;border-bottom:1px solid #fff3');
    bodyEl = el('div', null, null, 'padding:6px;overflow:auto;flex:1 1 auto;min-height:0');
    modsEl = el('div'); bodyEl.appendChild(modsEl);
    box.append(head, tabsEl, bodyEl); document.body.appendChild(box);
    makeDraggable(box, head, (x, y) => { ui.x = x; ui.y = y; saveUI(); });
    const grip = el('div', null, null, 'position:absolute;right:0;bottom:0;width:16px;height:16px;cursor:nwse-resize;touch-action:none;background:linear-gradient(135deg,transparent 55%,#3a9 55%,#3a9 63%,transparent 63%,transparent 75%,#3a9 75%,#3a9 83%,transparent 83%)');
    grip.title = 'Przeciągnij, aby zmienić rozmiar okna'; box.appendChild(grip);
    let rs = null;
    grip.addEventListener('pointerdown', ev => { const r = box.getBoundingClientRect(); rs = { x: ev.clientX, y: ev.clientY, w: r.width, h: r.height }; try { grip.setPointerCapture(ev.pointerId); } catch (e) {} ev.preventDefault(); ev.stopPropagation(); });
    grip.addEventListener('pointermove', ev => { if (!rs) return; ui.w = Math.round(Math.max(220, rs.w + ev.clientX - rs.x)); ui.h = Math.round(Math.max(120, rs.h + ev.clientY - rs.y)); applyUI(); });
    const rend = () => { if (rs) { rs = null; saveUI(); } }; grip.addEventListener('pointerup', rend); grip.addEventListener('pointercancel', rend);
    addTab('mods', 'Dodatki');
    modules.forEach(attach);
    renderMods(); showTab(ui.tab === 'mods' || modules.some(m => m.def.id === ui.tab) ? ui.tab : 'mods');
    ensureWidget(); setInterval(ensureWidget, 2000);
    window.addEventListener('resize', applyUI); applyUI();
  }
  function addTab(id, label) {
    const b = el('button', label, () => showTab(id), 'border:0;border-bottom:2px solid transparent;color:#ddd;padding:3px 8px;background:transparent');
    b.dataset.tab = id; tabsEl.appendChild(b); return b;
  }
  function ensureWidget() {
    if (widget && document.body.contains(widget)) return;
    const w = el('div', 'MP', null, 'position:fixed;width:40px;height:40px;box-sizing:border-box;display:flex;align-items:center;justify-content:center;cursor:pointer;user-select:none;background:#17604a;border:1px solid #3a9;border-radius:8px;color:#fff;font:bold 13px sans-serif;z-index:' + Z + ';box-shadow:0 2px 6px #0008;' +
      (ui.bx != null ? 'left:' + Math.max(0, Math.min(ui.bx, window.innerWidth - 40)) + 'px;top:' + Math.max(0, Math.min(ui.by, window.innerHeight - 40)) + 'px;' : 'right:12px;bottom:140px;'));
    w.id = 'mp-widget'; w.title = 'Panel dodatków. Przeciągnij, by przesunąć.';
    document.body.appendChild(w);
    makeDraggable(w, w, (x, y, moved) => { if (moved) { ui.bx = x; ui.by = y; saveUI(); return; } ui.open = !ui.open; saveUI(); applyUI(); });
    widget = w; applyUI();
  }
  function attach(m) {                                  // zakładka + kontener + start modułu
    if (m.tabBtn || m.def.ui === false || !isEnabled(m.def)) return;
    m.tabBtn = addTab(m.def.id, m.def.name);
    m.container = el('div', null, null, 'display:none'); bodyEl.appendChild(m.container);
  }
  function start(m) {
    if (m.started || !isEnabled(m.def)) return; m.started = true;
    const id = m.def.id;
    const api = {
      id, container: m.container || document.createElement('div'),
      drag: makeDraggable,                                   // przeciąganie okien: api.drag(węzeł, uchwyt, (x, y, przesunięto) => …)
      engine: () => window.Engine,
      storage: { get: (k, d) => read('mp:' + id + ':' + k, d), set: (k, v) => write('mp:' + id + ':' + k, v) },
      toast: msg => { const t = el('div', msg, null, 'position:fixed;left:50%;top:16px;transform:translateX(-50%);background:#17604aee;color:#fff;padding:6px 12px;border-radius:6px;font:12px sans-serif;z-index:' + (Z + 1)); document.body.appendChild(t); setTimeout(() => t.remove(), 3000); },
      log: (...a) => console.log('[' + id + ']', ...a),
      show: () => { ui.open = true; showTab(id); applyUI(); }
    };
    try { m.def.init(api); } catch (err) { console.error('[MargoPanel] błąd modułu ' + id, err); }
    if (tabsEl) showTab(ui.tab === 'mods' || modules.some(x => x.def.id === ui.tab) ? ui.tab : 'mods');   // moduł mógł nadpisać styl kontenera – przywróć widoczność zakładek
  }

  const MargoPanel = window.MargoPanel = {
    version: '0.1.0',
    register(def) {
      if (!def || !def.id || typeof def.init !== 'function') throw new Error('MargoPanel.register: wymagane id i init()');
      if (modules.some(m => m.def.id === def.id)) return;
      const m = { def, started: false }; modules.push(m);
      const go = () => { build(); attach(m); start(m); renderMods(); };
      if (document.body) go(); else document.addEventListener('DOMContentLoaded', go);
    },
    modules: () => modules.map(m => ({ id: m.def.id, name: m.def.name, version: m.def.version, enabled: isEnabled(m.def), started: m.started })),
    open: id => { ui.open = true; if (id) showTab(id); applyUI(); }
  };
})();
