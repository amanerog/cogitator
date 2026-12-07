import { parseRoster, roleOf, ROLE_ORDER, ruleFor, splitKeywords } from './parser.js';

// ---------- Utilidades ----------
const $ = sel => document.querySelector(sel);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const attr = esc;

// Markdown mínimo usado por New Recruit: listas con "-", **negrita**, ^^palabra clave^^, *cursiva*.
function inline(s) {
  return esc(s)
    .replace(/\^\^(.+?)\^\^/g, '<span class="kwi">$1</span>')
    .replace(/\*\*(.+?)\*\*/g, '<b>$1</b>')
    .replace(/(^|[^*])\*(?!\s)(.+?)\*/g, '$1<i>$2</i>');
}
function md(text) {
  const lines = String(text || '').replace(/\r/g, '').split('\n');
  let html = '';
  const stack = []; // niveles de indentación de listas abiertas
  const closeTo = lvl => { while (stack.length && stack[stack.length - 1] > lvl) { html += '</li></ul>'; stack.pop(); } };
  for (const raw of lines) {
    const m = raw.match(/^(\s*)[-•]\s+(.*)$/);
    if (m) {
      const lvl = m[1].length;
      if (!stack.length || lvl > stack[stack.length - 1]) { html += '<ul><li>'; stack.push(lvl); }
      else { closeTo(lvl); html += '</li><li>'; }
      html += inline(m[2]);
    } else if (raw.trim() === '') {
      closeTo(-1);
    } else {
      closeTo(-1);
      html += `<p>${inline(raw)}</p>`;
    }
  }
  closeTo(-1);
  return html;
}

function toast(msg, ms = 3200) {
  let t = $('.toast');
  if (!t) { t = document.createElement('div'); t.className = 'toast'; document.body.append(t); }
  t.textContent = msg; t.classList.add('show');
  clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.remove('show'), ms);
}

// ---------- Almacenamiento ----------
const KEY = 'cogitator.rosters';
const GKEY = 'cogitator.game.';
const cache = new Map();

function loadIndex() {
  try { return JSON.parse(localStorage.getItem(KEY) || '[]'); } catch { return []; }
}
function saveIndex(list) { localStorage.setItem(KEY, JSON.stringify(list)); }

function getRoster(id) {
  if (cache.has(id)) return cache.get(id);
  const entry = loadIndex().find(e => e.id === id);
  if (!entry) return null;
  const r = parseRoster(JSON.parse(entry.raw));
  r.id = id;
  r.importedAt = entry.importedAt;
  cache.set(id, r);
  return r;
}

function importText(text) {
  let json;
  try { json = JSON.parse(text); } catch { throw new Error('El archivo no es un JSON válido. En New Recruit exporta la lista como JSON.'); }
  const r = parseRoster(json);
  const list = loadIndex().filter(e => e.id !== r.id);
  list.unshift({ id: r.id, raw: text, importedAt: Date.now() });
  try { saveIndex(list); } catch { throw new Error('No queda espacio para guardar más listas. Borra alguna.'); }
  cache.delete(r.id);
  return r.id;
}

function deleteRoster(id) {
  saveIndex(loadIndex().filter(e => e.id !== id));
  localStorage.removeItem(GKEY + id);
  cache.delete(id);
}

// ---------- Estado de partida ----------
function getGame(rid) {
  try { return JSON.parse(localStorage.getItem(GKEY + rid)) || newGame(); } catch { return newGame(); }
}
function newGame() { return { round: 1, cp: 0, vpMe: 0, vpOpp: 0, wounds: {} }; }
function saveGame(rid, g) { localStorage.setItem(GKEY + rid, JSON.stringify(g)); }

function maxWounds(u) { return u.models.flatMap(m => Array(m.count).fill({ name: m.name, max: m.wounds })); }
function woundsOf(g, u) {
  const max = maxWounds(u);
  const cur = g.wounds[u.id];
  return max.map((m, i) => ({ ...m, cur: cur && cur[i] != null ? cur[i] : m.max }));
}
function health(g, u) {
  const w = woundsOf(g, u);
  const max = w.reduce((a, m) => a + m.max, 0);
  const cur = w.reduce((a, m) => a + m.cur, 0);
  return { max, cur, alive: w.filter(m => m.cur > 0).length, total: w.length };
}

// ---------- Router ----------
function route() {
  const parts = location.hash.replace(/^#\/?/, '').split('/').map(decodeURIComponent);
  if (parts[0] === 'r' && parts[1]) return { view: 'roster', rid: parts[1], sub: parts[2] || '', uid: parts[3] || '' };
  return { view: 'home' };
}
const go = h => { location.hash = h; };

let lastKey = '';
function render() {
  const r = route();
  const main = $('.main');
  const key = location.hash;
  const scroll = main && key === lastKey ? main.scrollTop : 0;
  const sideScroll = $('.side-scroll')?.scrollTop || 0;
  const app = $('#app');
  if (r.view === 'home') app.innerHTML = homeView();
  else {
    const roster = safeRoster(r.rid);
    if (!roster) { go('#/'); return; }
    app.innerHTML = rosterView(roster, r);
  }
  const m2 = $('.main');
  if (m2) m2.scrollTop = scroll;
  const s2 = $('.side-scroll');
  if (s2) s2.scrollTop = sideScroll;
  lastKey = key;
}
function safeRoster(id) {
  try { return getRoster(id); } catch (e) { toast('No se pudo leer la lista: ' + e.message); return null; }
}

// ---------- Vistas ----------
function homeView() {
  const list = loadIndex();
  const cards = list.map(e => {
    let r; try { r = getRoster(e.id); } catch { return ''; }
    const det = r.detachments.map(d => d.name).join(' · ');
    return `
      <div class="roster-card" data-nav="#/r/${attr(e.id)}">
        <div class="rc-main">
          <div class="rc-faction">${esc(r.factions.join(' · ').replace(/^Imperium - |^Chaos - |^Xenos - /, ''))}</div>
          <div class="rc-name">${esc(r.name)}</div>
          <div class="rc-meta">${esc(det)}${det ? ' · ' : ''}${r.units.length} unidades</div>
        </div>
        <div class="rc-pts">${r.points}<small>${r.limit ? '/' + r.limit : ''} pts</small></div>
        <button class="rc-del" data-del="${attr(e.id)}" aria-label="Borrar lista">Borrar</button>
      </div>`;
  }).join('');
  return `
    <div class="home">
      <header class="home-head">
        <div>
          <div class="brand">COGITATOR</div>
          <h1>Mis listas</h1>
        </div>
        <button class="btn primary" data-act="import">＋ Importar lista</button>
      </header>
      ${list.length ? `<div class="roster-grid">${cards}</div>` : `
        <div class="empty">
          <div class="empty-icon">⚜</div>
          <h2>Aún no hay listas</h2>
          <p>En <b>New Recruit</b> abre tu lista → <b>Export</b> → <b>JSON</b> y guárdala en Archivos.<br>Después pulsa <b>Importar lista</b> y selecciónala.</p>
          <button class="btn primary" data-act="import">Importar lista</button>
        </div>`}
      <footer class="home-foot">Los datos se guardan solo en este dispositivo.</footer>
    </div>`;
}

function rosterView(R, rt) {
  const g = getGame(R.id);
  const tab = rt.sub === 'rules' ? 'rules' : rt.sub === 'game' ? 'game' : 'units';
  let mainHtml;
  if (rt.sub === 'u') {
    const u = R.units.find(x => x.id === rt.uid);
    mainHtml = u ? datasheet(R, u, g) : armyView(R);
  } else if (rt.sub === 'rules') mainHtml = rulesView(R);
  else if (rt.sub === 'game') mainHtml = gameView(R, g);
  else mainHtml = armyView(R);

  const showMain = rt.sub !== '';
  return `
    <div class="layout ${showMain ? 'show-main' : ''}">
      <aside class="side">
        <div class="side-top">
          <button class="icon-btn" data-nav="#/" aria-label="Mis listas">‹</button>
          <div class="side-title">
            <div class="st-name">${esc(R.name)}</div>
            <div class="st-meta">${R.points}${R.limit ? ' / ' + R.limit : ''} pts · ${R.units.length} unidades</div>
          </div>
        </div>
        <nav class="tabs">
          <button class="${tab === 'units' ? 'on' : ''}" data-nav="#/r/${attr(R.id)}/army">Ejército</button>
          <button class="${tab === 'rules' ? 'on' : ''}" data-nav="#/r/${attr(R.id)}/rules">Reglas</button>
          <button class="${tab === 'game' ? 'on' : ''}" data-nav="#/r/${attr(R.id)}/game">Partida</button>
        </nav>
        <div class="side-scroll">${unitList(R, rt, g)}</div>
      </aside>
      <main class="main">
        <div class="main-top">
          <button class="icon-btn back" data-nav="#/r/${attr(R.id)}" aria-label="Volver">‹ Unidades</button>
        </div>
        ${mainHtml}
      </main>
    </div>`;
}

function unitList(R, rt, g) {
  const byId = Object.fromEntries(R.units.map(u => [u.id, u]));
  const groups = {};
  for (const u of R.units) (groups[roleOf(u)] ||= []).push(u);
  const army = `
    <div class="ul-item army ${rt.sub === 'army' || rt.sub === '' ? 'sel-wide' : ''}" data-nav="#/r/${attr(R.id)}/army">
      <div class="ul-name">Resumen del ejército</div>
      <div class="ul-meta">${esc(R.detachments.map(d => d.name).join(' · ') || R.factions.join(', '))}</div>
    </div>`;
  return army + ROLE_ORDER.filter(k => groups[k]).map(k => `
    <div class="ul-group">${esc(k)} <span>${groups[k].length}</span></div>
    ${groups[k].map(u => {
      const h = health(g, u);
      const dead = h.cur === 0;
      const hurt = h.cur < h.max;
      const leads = u.leads.map(id => byId[id]?.label).filter(Boolean);
      return `
      <div class="ul-item ${rt.uid === u.id ? 'sel' : ''} ${dead ? 'dead' : ''}" data-nav="#/r/${attr(R.id)}/u/${attr(u.id)}">
        <div class="ul-row">
          <div class="ul-name">${esc(u.label)}${u.warlord ? ' <span class="tag gold">SG</span>' : ''}</div>
          <div class="ul-pts">${u.pts}</div>
        </div>
        <div class="ul-meta">
          ${u.modelCount > 1 ? `${u.modelCount} miniaturas` : ''}
          ${u.enhancements.length ? `<span class="tag">${esc(u.enhancements.map(e => e.name).join(', '))}</span>` : ''}
          ${leads.length ? `<span class="lead">↳ lidera a ${esc(leads.join(', '))}</span>` : ''}
        </div>
        ${hurt ? `<div class="hbar"><i style="width:${(100 * h.cur / h.max).toFixed(1)}%"></i></div>` : ''}
      </div>`;
    }).join('')}`).join('');
}

function armyView(R) {
  const byId = Object.fromEntries(R.units.map(u => [u.id, u]));
  const warlord = R.units.find(u => u.warlord);
  const enh = R.units.flatMap(u => u.enhancements.map(e => ({ ...e, unit: u })));
  const leaders = R.units.filter(u => u.leads.length);
  const models = R.units.reduce((a, u) => a + u.modelCount, 0);
  const pct = R.limit ? Math.min(100, 100 * R.points / R.limit) : 100;
  return `
    <div class="page">
      <header class="army-head">
        <div class="ds-faction">${esc(R.factions.join(' · '))}</div>
        <h1>${esc(R.name)}</h1>
        <div class="pts-line"><b>${R.points}</b>${R.limit ? ` / ${R.limit}` : ''} pts</div>
        ${R.limit ? `<div class="pbar"><i style="width:${pct}%"></i></div>` : ''}
        <div class="facts">
          ${R.battleSize ? `<div><span>Tamaño</span>${esc(R.battleSize)}</div>` : ''}
          ${R.disposition ? `<div><span>Disposición</span>${esc(R.disposition)}</div>` : ''}
          <div><span>Unidades</span>${R.units.length} · ${models} miniaturas</div>
          ${warlord ? `<div><span>Señor de la guerra</span><a data-nav="#/r/${attr(R.id)}/u/${attr(warlord.id)}">${esc(warlord.label)}</a></div>` : ''}
          ${R.other.map(o => `<div><span>${esc(o.name)}</span>${esc(o.value)}</div>`).join('')}
        </div>
      </header>

      ${R.detachments.map(d => `
        <section class="card">
          <div class="card-kicker">Destacamento${d.cost ? ` · ${d.cost} PD` : ''}</div>
          <h2>${esc(d.name)}</h2>
          ${d.rules.map(r => `<div class="ability"><h4>${esc(r.name)}</h4><div class="rich">${md(r.text)}</div></div>`).join('') || '<p class="muted">Sin reglas incluidas en el export.</p>'}
        </section>`).join('')}

      ${enh.length ? `
        <section class="card">
          <div class="card-kicker">Mejoras</div>
          ${enh.map(e => `
            <div class="ability">
              <h4>${esc(e.name)} <span class="muted">· ${e.pts} pts · <a data-nav="#/r/${attr(R.id)}/u/${attr(e.unit.id)}">${esc(e.unit.label)}</a></span></h4>
              ${e.text ? `<div class="rich">${md(e.text)}</div>` : ''}
            </div>`).join('')}
        </section>` : ''}

      ${leaders.length ? `
        <section class="card">
          <div class="card-kicker">Líderes asignados</div>
          ${leaders.map(u => `
            <div class="attach">
              <a data-nav="#/r/${attr(R.id)}/u/${attr(u.id)}">${esc(u.label)}</a>
              <span class="arrow">→</span>
              ${u.leads.map(id => byId[id] ? `<a data-nav="#/r/${attr(R.id)}/u/${attr(id)}">${esc(byId[id].label)}</a>` : '?').join(', ')}
            </div>`).join('')}
        </section>` : ''}

      <p class="muted small center">Importada ${new Date(R.importedAt).toLocaleString('es-ES')} · ${esc(R.gameSystem)}</p>
    </div>`;
}

function ruleChip(R, name, label = name) {
  const rn = ruleFor(R.glossary, name);
  return rn ? `<button class="chip" data-rule="${attr(rn)}" data-label="${attr(label)}">${esc(label)}</button>`
    : `<span class="chip plain">${esc(label)}</span>`;
}

function statBlock(p, showName) {
  const s = p.stats;
  const order = [['M', 'M'], ['T', 'T'], ['SV', 'Sv'], ['W', 'W'], ['LD', 'LD'], ['OC', 'OC']];
  const get = k => s[k] ?? s[k.toUpperCase()] ?? s[k.toLowerCase()] ?? '–';
  const inv = s.InSv && s.InSv !== 'None' && s.InSv !== '-' ? s.InSv : '';
  return `
    <div class="statline">
      ${showName ? `<div class="stat-name">${esc(p.name)}${p.count > 1 ? ` <span class="muted">×${p.count}</span>` : ''}</div>` : ''}
      <div class="stats">
        ${order.map(([lbl, k]) => `<div class="stat"><span>${lbl}</span><b>${esc(get(k))}</b></div>`).join('')}
        ${inv ? `<div class="stat inv"><span>INV</span><b>${esc(inv)}</b></div>` : ''}
      </div>
      ${s.Base ? `<div class="base">Peana: ${esc(s.Base)}</div>` : ''}
    </div>`;
}

function weaponTable(R, list, melee) {
  if (!list.length) return '';
  const skill = melee ? 'WS' : 'BS';
  return `
    <section class="card weapons ${melee ? 'melee' : 'ranged'}">
      <table>
        <thead><tr>
          <th class="wname">${melee ? '⚔ Armas cuerpo a cuerpo' : '⌖ Armas a distancia'}</th>
          <th>Range</th><th>A</th><th>${skill}</th><th>S</th><th>AP</th><th>D</th>
        </tr></thead>
        <tbody>
          ${list.map(w => {
            const kws = splitKeywords(w.stats.Keywords);
            return `
            <tr class="${w.sub ? 'sub' : ''}">
              <td class="wname">
                <div>${w.count > 1 ? `<span class="cnt">${w.count}×</span>` : ''}${w.sub ? '<span class="sub-mark">➤</span>' : ''}${esc(w.name)}</div>
                ${kws.length ? `<div class="wkw">${kws.map(k => ruleChip(R, k)).join('')}</div>` : ''}
              </td>
              <td>${esc(w.stats.Range)}</td><td>${esc(w.stats.A)}</td><td>${esc(w.stats[skill])}</td>
              <td>${esc(w.stats.S)}</td><td>${esc(w.stats.AP)}</td><td>${esc(w.stats.D)}</td>
            </tr>`;
          }).join('')}
        </tbody>
      </table>
    </section>`;
}

function tracker(R, u, g) {
  const w = woundsOf(g, u);
  const h = health(g, u);
  if (w.length === 1) {
    const m = w[0];
    const dmg = u.damaged && m.cur > 0 && m.cur >= u.damaged.from && m.cur <= u.damaged.to;
    return `
      <div class="tracker single ${m.cur === 0 ? 'dead' : ''} ${dmg ? 'damaged' : ''}">
        <div class="tr-label">Heridas${dmg ? ' · <b>DAÑADO</b>' : ''}${m.cur === 0 ? ' · <b>DESTRUIDA</b>' : ''}</div>
        <div class="stepper">
          <button data-wound="${attr(u.id)}" data-i="0" data-d="-1" aria-label="Quitar herida">−</button>
          <div class="val">${m.cur}<small>/${m.max}</small></div>
          <button data-wound="${attr(u.id)}" data-i="0" data-d="1" aria-label="Curar herida">＋</button>
        </div>
      </div>`;
  }
  return `
    <div class="tracker multi">
      <div class="tr-label">
        Miniaturas vivas: <b>${h.alive}/${h.total}</b>
        <span class="muted">· toca una miniatura para quitarle una herida</span>
        ${h.cur < h.max ? `<button class="link" data-reset="${attr(u.id)}">Restablecer</button>` : ''}
      </div>
      <div class="tokens">
        ${w.map((m, i) => `
          <button class="token ${m.cur === 0 ? 'dead' : m.cur < m.max ? 'hurt' : ''}" data-wound="${attr(u.id)}" data-i="${i}" data-d="-1" title="${attr(m.name)}">
            ${m.max > 1 ? `<b>${m.cur}</b>` : m.cur === 0 ? '✕' : ''}
          </button>`).join('')}
      </div>
    </div>`;
}

function datasheet(R, u, g) {
  const byId = Object.fromEntries(R.units.map(x => [x.id, x]));
  const link = id => byId[id] ? `<a data-nav="#/r/${attr(R.id)}/u/${attr(id)}">${esc(byId[id].label)}</a>` : '';
  const multiProfile = u.profiles.length > 1;
  return `
    <div class="page datasheet">
      <header class="ds-head">
        <div class="ds-faction">${esc(u.factionKeywords.join(' · ') || u.faction)} · ${esc(roleOf(u))}</div>
        <div class="ds-title">
          <h1>${esc(u.label)}</h1>
          <div class="ds-pts">${u.pts}<small>pts</small></div>
        </div>
        <div class="badges">
          ${u.warlord ? '<span class="badge gold">♛ Señor de la guerra</span>' : ''}
          ${u.enhancements.map(e => `<span class="badge">✦ ${esc(e.name)} (+${e.pts})</span>`).join('')}
          ${u.leads.length ? `<span class="badge">↳ Lidera a ${u.leads.map(link).join(', ')}</span>` : ''}
          ${u.ledBy.length ? `<span class="badge">⚑ Liderada por ${u.ledBy.map(link).join(', ')}</span>` : ''}
        </div>
        ${u.profiles.map(p => statBlock(p, multiProfile)).join('')}
        ${tracker(R, u, g)}
      </header>

      ${weaponTable(R, u.ranged, false)}
      ${weaponTable(R, u.melee, true)}

      <div class="cols">
        <section class="card">
          <div class="card-kicker">Habilidades</div>
          ${u.rules.length ? `<div class="chips"><span class="chips-label">Básicas y facción</span>${u.rules.map(n => ruleChip(R, n)).join('')}</div>` : ''}
          ${u.abilities.map(a => `<div class="ability"><h4>${esc(a.name)}</h4><div class="rich">${md(a.text)}</div></div>`).join('')}
          ${u.orders.map(o => `<div class="ability"><h4>Órdenes</h4><div class="rich">${md(o)}</div></div>`).join('')}
        </section>

        ${u.enhancements.length ? `
        <section class="card accent">
          <div class="card-kicker">Mejora</div>
          ${u.enhancements.map(e => `<div class="ability"><h4>${esc(e.name)} <span class="muted">· ${e.pts} pts</span></h4>${e.text ? `<div class="rich">${md(e.text)}</div>` : ''}</div>`).join('')}
        </section>` : ''}

        ${u.wargear.length ? `
        <section class="card">
          <div class="card-kicker">Habilidades de equipo</div>
          ${u.wargear.map(a => `<div class="ability"><h4>${esc(a.name)}</h4><div class="rich">${md(a.text)}</div></div>`).join('')}
        </section>` : ''}

        ${u.transport.length ? `
        <section class="card">
          <div class="card-kicker">Transporte</div>
          ${u.transport.map(t => `<div class="rich">${md(t)}</div>`).join('')}
        </section>` : ''}

        <section class="card">
          <div class="card-kicker">Composición</div>
          <ul class="comp">${u.models.map(m => `<li><b>${m.count}×</b> ${esc(m.name)}</li>`).join('')}</ul>
          ${u.composition ? `<div class="rich small muted">${md(u.composition)}</div>` : ''}
        </section>
      </div>

      <section class="keywords">
        <div><span>Palabras clave</span>${esc(u.keywords.join(', '))}</div>
        ${u.factionKeywords.length ? `<div><span>Facción</span>${esc(u.factionKeywords.join(', '))}</div>` : ''}
      </section>
    </div>`;
}

function rulesView(R) {
  const det = R.detachments.flatMap(d => d.rules.map(r => ({ ...r, src: d.name })));
  const detNames = new Set(det.map(r => r.name));
  const core = Object.keys(R.glossary).filter(n => !detNames.has(n)).sort((a, b) => a.localeCompare(b));
  return `
    <div class="page">
      <h1 class="page-title">Reglas</h1>
      <input class="search" type="search" placeholder="Buscar regla…" data-search autocomplete="off">
      ${det.length ? `<div class="card-kicker sec">Destacamento</div>` : ''}
      ${det.map(r => ruleItem(r.name, r.text, r.src)).join('')}
      <div class="card-kicker sec">Reglas de la lista</div>
      ${core.map(n => ruleItem(n, R.glossary[n])).join('')}
    </div>`;
}
function ruleItem(name, text, src) {
  return `
    <details class="rule" data-name="${attr(name.toLowerCase())}">
      <summary>${esc(name)}${src ? ` <span class="muted">· ${esc(src)}</span>` : ''}</summary>
      <div class="rich">${md(text)}</div>
    </details>`;
}

function gameView(R, g) {
  const step = (key, label, min = 0) => `
    <div class="gstat">
      <div class="gs-label">${label}</div>
      <div class="stepper">
        <button data-g="${key}" data-d="-1" data-min="${min}">−</button>
        <div class="val">${g[key]}</div>
        <button data-g="${key}" data-d="1">＋</button>
      </div>
    </div>`;
  const tot = R.units.map(u => health(g, u));
  const alive = tot.filter(h => h.cur > 0).length;
  return `
    <div class="page">
      <h1 class="page-title">Partida</h1>
      <div class="game-grid">
        ${step('round', 'Ronda', 1)}
        ${step('cp', 'Puntos de mando')}
        ${step('vpMe', 'PV propios')}
        ${step('vpOpp', 'PV rival')}
      </div>
      <div class="card-kicker sec">Estado del ejército · ${alive}/${R.units.length} unidades en juego</div>
      <div class="glist">
        ${R.units.map((u, i) => {
          const h = tot[i];
          return `
          <div class="gunit ${h.cur === 0 ? 'dead' : ''}" data-nav="#/r/${attr(R.id)}/u/${attr(u.id)}">
            <div class="gu-name">${esc(u.label)}</div>
            <div class="gu-meta">${h.total > 1 ? `${h.alive}/${h.total} min. · ` : ''}${h.cur}/${h.max} H</div>
            <div class="hbar"><i style="width:${(100 * h.cur / h.max).toFixed(1)}%"></i></div>
          </div>`;
        }).join('')}
      </div>
      <div class="center"><button class="btn danger" data-act="newgame">Nueva partida</button></div>
    </div>`;
}

// ---------- Hoja de reglas ----------
function openRule(R, name, label) {
  $('#sheet-title').textContent = label && label !== name ? `${label}` : name;
  $('#sheet-body').innerHTML = md(R.glossary[name] || 'Sin descripción.');
  $('#sheet').hidden = false;
}
function closeSheet() { $('#sheet').hidden = true; }

// ---------- Eventos ----------
let pendingDelete = null;
let pendingNewGame = false;

document.addEventListener('click', e => {
  const t = e.target.closest('[data-close],[data-rule],[data-wound],[data-reset],[data-g],[data-del],[data-act],[data-nav]');
  if (!t) return;
  const rt = route();

  if (t.dataset.close !== undefined) return closeSheet();

  if (t.dataset.rule) {
    e.stopPropagation();
    return openRule(getRoster(rt.rid), t.dataset.rule, t.dataset.label);
  }

  if (t.dataset.wound) {
    const R = getRoster(rt.rid); const g = getGame(R.id);
    const u = R.units.find(x => x.id === t.dataset.wound);
    const w = woundsOf(g, u).map(m => m.cur);
    const i = +t.dataset.i; const d = +t.dataset.d; const max = maxWounds(u)[i].max;
    // En miniaturas múltiples, tocar una ya eliminada la devuelve a la vida.
    w[i] = d < 0 && w[i] === 0 && w.length > 1 ? max : Math.max(0, Math.min(max, w[i] + d));
    g.wounds[u.id] = w; saveGame(R.id, g); render();
    if (navigator.vibrate) navigator.vibrate(10);
    return;
  }

  if (t.dataset.reset) {
    const R = getRoster(rt.rid); const g = getGame(R.id);
    delete g.wounds[t.dataset.reset]; saveGame(R.id, g); return render();
  }

  if (t.dataset.g) {
    const R = getRoster(rt.rid); const g = getGame(R.id);
    const min = t.dataset.min != null ? +t.dataset.min : 0;
    g[t.dataset.g] = Math.max(min, (g[t.dataset.g] || 0) + +t.dataset.d);
    saveGame(R.id, g); return render();
  }

  if (t.dataset.del) {
    e.stopPropagation();
    if (pendingDelete === t.dataset.del) { deleteRoster(t.dataset.del); pendingDelete = null; toast('Lista borrada'); return render(); }
    pendingDelete = t.dataset.del;
    t.textContent = '¿Seguro?'; t.classList.add('armed');
    setTimeout(() => { if (pendingDelete === t.dataset.del) { pendingDelete = null; render(); } }, 3000);
    return;
  }

  if (t.dataset.act === 'import') return $('#file').click();

  if (t.dataset.act === 'newgame') {
    if (!pendingNewGame) {
      pendingNewGame = true; t.textContent = 'Pulsa otra vez para reiniciar';
      setTimeout(() => { pendingNewGame = false; if (route().sub === 'game') render(); }, 3000);
      return;
    }
    pendingNewGame = false;
    saveGame(rt.rid, newGame()); toast('Partida reiniciada'); return render();
  }

  if (t.dataset.nav) {
    if (location.hash === t.dataset.nav) return;
    go(t.dataset.nav);
  }
});

document.addEventListener('input', e => {
  if (e.target.matches('[data-search]')) {
    const q = e.target.value.trim().toLowerCase();
    document.querySelectorAll('.rule').forEach(d => {
      const hit = !q || d.dataset.name.includes(q) || d.textContent.toLowerCase().includes(q);
      d.hidden = !hit;
      if (q && hit && d.dataset.name.includes(q)) d.open = true;
    });
  }
});

document.addEventListener('keydown', e => { if (e.key === 'Escape') closeSheet(); });

$('#file').addEventListener('change', async e => {
  const f = e.target.files[0];
  e.target.value = '';
  if (!f) return;
  try {
    const id = importText(await f.text());
    toast('Lista importada');
    go('#/r/' + encodeURIComponent(id) + '/army');
  } catch (err) {
    toast(err.message, 5000);
  }
});

window.addEventListener('hashchange', () => { closeSheet(); render(); });
render();

if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
