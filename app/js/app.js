import { parseRoster, ROLE_ORDER, ruleFor, splitKeywords } from './parser.js';
import { makeTranslator } from './translate.js';
import { DISPOSITIONS, missionFor, missionInfo, dispName } from './missions.js';

// ---------- Idioma ----------
const LKEY = 'cogitator.lang';
let lang = localStorage.getItem(LKEY) || 'es';
const dicts = {};
async function loadDict(l) {
  if (l === 'en' || dicts[l]) return;
  try { dicts[l] = await fetch(`i18n/${l}.json`).then(r => r.json()); } catch { dicts[l] = { names: {}, texts: {} }; }
}

const UI = {
  es: {
    myLists: 'Mis listas', import: '＋ Importar lista', importBtn: 'Importar lista', units: 'unidades', del: 'Borrar', sure: '¿Seguro?',
    emptyTitle: 'Aún no hay listas',
    emptyHelp: 'En <b>New Recruit</b> abre tu lista → <b>Export</b> → <b>JSON</b> y guárdala en Archivos.<br>Después pulsa <b>Importar lista</b> y selecciónala.',
    foot: 'Los datos se guardan solo en este dispositivo.',
    tabArmy: 'Ejército', tabRules: 'Reglas', tabGame: 'Partida', back: '‹ Unidades', armySummary: 'Resumen del ejército',
    models: 'miniaturas', leadsShort: 'lidera a', wlTag: 'SG',
    'role.characters': 'Personajes', 'role.battleline': 'Línea de batalla', 'role.transports': 'Transportes asignados',
    'role.other': 'Otras unidades', 'role.fortifications': 'Fortificaciones',
    size: 'Tamaño', disposition: 'Disposición', unitsTitle: 'Unidades', warlord: 'Señor de la guerra',
    detachment: 'Destacamento', dp: 'PD', noRules: 'Sin reglas incluidas en el export.',
    enhancements: 'Mejoras', enhancement: 'Mejora', leaders: 'Líderes asignados', imported: 'Importada',
    base: 'Peana', ranged: '⌖ Armas a distancia', melee: '⚔ Armas cuerpo a cuerpo',
    wHead: ['Alc.', 'A', 'HP', 'HA', 'F', 'FP', 'D'], sHead: ['M', 'R', 'SV', 'H', 'L', 'CO', 'INV'],
    wounds: 'Heridas', damaged: 'DAÑADO', destroyed: 'DESTRUIDA', alive: 'Miniaturas vivas',
    tapHint: '· toca una miniatura para quitarle una herida', reset: 'Restablecer', minus: 'Quitar herida', plus: 'Curar herida',
    leads: '↳ Lidera a', ledBy: '⚑ Liderada por', abilities: 'Habilidades', coreFaction: 'Básicas y facción', orders: 'Órdenes',
    wargear: 'Habilidades de equipo', transport: 'Transporte', composition: 'Composición', keywords: 'Palabras clave', faction: 'Facción',
    search: 'Buscar regla…', listRules: 'Reglas de la lista', round: 'Ronda', cp: 'Puntos de mando', vpMe: 'PV propios', vpOpp: 'PV rival',
    armyState: (a, b) => `Estado del ejército · ${a}/${b} unidades en juego`, minShort: 'min.', wShort: 'H',
    primary: 'Misión primaria', myDisp: 'Tu disposición', oppDisp: 'Disposición del rival', pickOpp: 'Elige la disposición del rival para ver tu misión.',
    youPlay: 'Tú juegas', oppPlays: 'El rival juega', matrix: 'Tus misiones posibles', vsOpp: 'Rival →',
    fromDet: 'de tus destacamentos', capNote: 'VP según las cartas publicadas en gdmissions.app; textos resumidos. Ante la duda, manda la carta.', actLabel: 'Acción',
    newGame: 'Nueva partida', confirmNew: 'Pulsa otra vez para reiniciar', gameReset: 'Partida reiniciada',
    deleted: 'Lista borrada', importedToast: 'Lista importada', noDesc: 'Sin descripción.', close: 'Cerrar',
    missing: n => `${n} elementos sin traducir (se muestran en inglés)`,
    missingHelp: 'Pásale esta lista a Claude para ampliar el diccionario:',
    badJson: 'El archivo no es un JSON válido. En New Recruit exporta la lista como JSON.',
    noSpace: 'No queda espacio para guardar más listas. Borra alguna.', readErr: 'No se pudo leer la lista: ',
  },
  en: {
    myLists: 'My lists', import: '＋ Import list', importBtn: 'Import list', units: 'units', del: 'Delete', sure: 'Sure?',
    emptyTitle: 'No lists yet',
    emptyHelp: 'In <b>New Recruit</b> open your list → <b>Export</b> → <b>JSON</b> and save it to Files.<br>Then tap <b>Import list</b> and pick it.',
    foot: 'Data is stored only on this device.',
    tabArmy: 'Army', tabRules: 'Rules', tabGame: 'Game', back: '‹ Units', armySummary: 'Army overview',
    models: 'models', leadsShort: 'leads', wlTag: 'WL',
    'role.characters': 'Characters', 'role.battleline': 'Battleline', 'role.transports': 'Dedicated transports',
    'role.other': 'Other units', 'role.fortifications': 'Fortifications',
    size: 'Battle size', disposition: 'Force disposition', unitsTitle: 'Units', warlord: 'Warlord',
    detachment: 'Detachment', dp: 'DP', noRules: 'No rules included in the export.',
    enhancements: 'Enhancements', enhancement: 'Enhancement', leaders: 'Attached leaders', imported: 'Imported',
    base: 'Base', ranged: '⌖ Ranged weapons', melee: '⚔ Melee weapons',
    wHead: ['Range', 'A', 'BS', 'WS', 'S', 'AP', 'D'], sHead: ['M', 'T', 'SV', 'W', 'LD', 'OC', 'INV'],
    wounds: 'Wounds', damaged: 'DAMAGED', destroyed: 'DESTROYED', alive: 'Models alive',
    tapHint: '· tap a model to remove a wound', reset: 'Reset', minus: 'Remove wound', plus: 'Heal wound',
    leads: '↳ Leads', ledBy: '⚑ Led by', abilities: 'Abilities', coreFaction: 'Core & faction', orders: 'Orders',
    wargear: 'Wargear abilities', transport: 'Transport', composition: 'Composition', keywords: 'Keywords', faction: 'Faction',
    search: 'Search rules…', listRules: 'List rules', round: 'Round', cp: 'Command points', vpMe: 'My VP', vpOpp: 'Opponent VP',
    armyState: (a, b) => `Army status · ${a}/${b} units in play`, minShort: 'mdl.', wShort: 'W',
    primary: 'Primary mission', myDisp: 'Your disposition', oppDisp: "Opponent's disposition", pickOpp: "Pick the opponent's disposition to see your mission.",
    youPlay: 'You play', oppPlays: 'Opponent plays', matrix: 'Your possible missions', vsOpp: 'Opponent →',
    fromDet: 'from your detachments', capNote: 'VP from the cards published on gdmissions.app; texts summarised. When in doubt, the card wins.', actLabel: 'Action',
    newGame: 'New game', confirmNew: 'Tap again to reset', gameReset: 'Game reset',
    deleted: 'List deleted', importedToast: 'List imported', noDesc: 'No description.', close: 'Close',
    missing: n => `${n} untranslated items`, missingHelp: '',
    badJson: 'The file is not valid JSON. Export the list from New Recruit as JSON.',
    noSpace: 'No space left to store more lists. Delete one.', readErr: 'Could not read the list: ',
  },
};
const t = (k, ...a) => { const v = UI[lang][k] ?? UI.es[k] ?? k; return typeof v === 'function' ? v(...a) : v; };

async function setLang(l) {
  if (l === lang) return;
  await loadDict(l);
  lang = l;
  localStorage.setItem(LKEY, l);
  document.documentElement.lang = l;
  render();
}
const langSwitch = () => `
  <div class="lang" role="group" aria-label="Idioma / Language">
    <button class="${lang === 'es' ? 'on' : ''}" data-lang="es">ES</button>
    <button class="${lang === 'en' ? 'on' : ''}" data-lang="en">EN</button>
  </div>`;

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
  const stack = [];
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
  let el = $('.toast');
  if (!el) { el = document.createElement('div'); el.className = 'toast'; document.body.append(el); }
  el.textContent = msg; el.classList.add('show');
  clearTimeout(toast._t); toast._t = setTimeout(() => el.classList.remove('show'), ms);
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
  const ck = id + '|' + lang;
  if (cache.has(ck)) return cache.get(ck);
  const entry = loadIndex().find(e => e.id === id);
  if (!entry) return null;
  let r = parseRoster(JSON.parse(entry.raw));
  if (lang !== 'en' && dicts[lang]) r = makeTranslator(dicts[lang]).roster(r);
  r.id = id;
  r.importedAt = entry.importedAt;
  cache.set(ck, r);
  return r;
}
const dropCache = id => { for (const k of [...cache.keys()]) if (k.startsWith(id + '|')) cache.delete(k); };

function importText(text) {
  let json;
  try { json = JSON.parse(text); } catch { throw new Error(t('badJson')); }
  const r = parseRoster(json);
  const list = loadIndex().filter(e => e.id !== r.id);
  list.unshift({ id: r.id, raw: text, importedAt: Date.now() });
  try { saveIndex(list); } catch { throw new Error(t('noSpace')); }
  dropCache(r.id);
  return r.id;
}

function deleteRoster(id) {
  saveIndex(loadIndex().filter(e => e.id !== id));
  localStorage.removeItem(GKEY + id);
  dropCache(id);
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
  try { return getRoster(id); } catch (e) { toast(t('readErr') + e.message); return null; }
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
          <div class="rc-meta">${esc(det)}${det ? ' · ' : ''}${r.units.length} ${t('units')}</div>
        </div>
        <div class="rc-pts">${r.points}<small>${r.limit ? '/' + r.limit : ''} pts</small></div>
        <button class="rc-del" data-del="${attr(e.id)}">${t('del')}</button>
      </div>`;
  }).join('');
  return `
    <div class="home">
      <header class="home-head">
        <div>
          <div class="brand">COGITATOR</div>
          <h1>${t('myLists')}</h1>
        </div>
        <div class="home-actions">
          ${langSwitch()}
          <button class="btn primary" data-act="import">${t('import')}</button>
        </div>
      </header>
      ${list.length ? `<div class="roster-grid">${cards}</div>` : `
        <div class="empty">
          <div class="empty-icon">⚜</div>
          <h2>${t('emptyTitle')}</h2>
          <p>${t('emptyHelp')}</p>
          <button class="btn primary" data-act="import">${t('importBtn')}</button>
        </div>`}
      <footer class="home-foot">${t('foot')}</footer>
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
          <button class="icon-btn" data-nav="#/" aria-label="${attr(t('myLists'))}">‹</button>
          <div class="side-title">
            <div class="st-name">${esc(R.name)}</div>
            <div class="st-meta">${R.points}${R.limit ? ' / ' + R.limit : ''} pts · ${R.units.length} ${t('units')}</div>
          </div>
          ${langSwitch()}
        </div>
        <nav class="tabs">
          <button class="${tab === 'units' ? 'on' : ''}" data-nav="#/r/${attr(R.id)}/army">${t('tabArmy')}</button>
          <button class="${tab === 'rules' ? 'on' : ''}" data-nav="#/r/${attr(R.id)}/rules">${t('tabRules')}</button>
          <button class="${tab === 'game' ? 'on' : ''}" data-nav="#/r/${attr(R.id)}/game">${t('tabGame')}</button>
        </nav>
        <div class="side-scroll">${unitList(R, rt, g)}</div>
      </aside>
      <main class="main">
        <div class="main-top">
          <button class="icon-btn back" data-nav="#/r/${attr(R.id)}">${t('back')}</button>
        </div>
        ${mainHtml}
      </main>
    </div>`;
}

function unitList(R, rt, g) {
  const byId = Object.fromEntries(R.units.map(u => [u.id, u]));
  const groups = {};
  for (const u of R.units) (groups[u.role] ||= []).push(u);
  const army = `
    <div class="ul-item army ${rt.sub === 'army' || rt.sub === '' ? 'sel-wide' : ''}" data-nav="#/r/${attr(R.id)}/army">
      <div class="ul-name">${t('armySummary')}</div>
      <div class="ul-meta">${esc(R.detachments.map(d => d.name).join(' · ') || R.factions.join(', '))}</div>
    </div>`;
  return army + ROLE_ORDER.filter(k => groups[k]).map(k => `
    <div class="ul-group">${esc(t('role.' + k))} <span>${groups[k].length}</span></div>
    ${groups[k].map(u => {
      const h = health(g, u);
      const leads = u.leads.map(id => byId[id]?.label).filter(Boolean);
      return `
      <div class="ul-item ${rt.uid === u.id ? 'sel' : ''} ${h.cur === 0 ? 'dead' : ''}" data-nav="#/r/${attr(R.id)}/u/${attr(u.id)}">
        <div class="ul-row">
          <div class="ul-name">${esc(u.label)}${u.warlord ? ` <span class="tag gold">${t('wlTag')}</span>` : ''}</div>
          <div class="ul-pts">${u.pts}</div>
        </div>
        <div class="ul-meta">
          ${u.modelCount > 1 ? `${u.modelCount} ${t('models')}` : ''}
          ${u.enhancements.length ? `<span class="tag">${esc(u.enhancements.map(e => e.name).join(', '))}</span>` : ''}
          ${leads.length ? `<span class="lead">↳ ${t('leadsShort')} ${esc(leads.join(', '))}</span>` : ''}
        </div>
        ${h.cur < h.max ? `<div class="hbar"><i style="width:${(100 * h.cur / h.max).toFixed(1)}%"></i></div>` : ''}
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
  const miss = R.missing ? R.missing.names.length + R.missing.texts.length : 0;
  return `
    <div class="page">
      <header class="army-head">
        <div class="ds-faction">${esc(R.factions.join(' · '))}</div>
        <h1>${esc(R.name)}</h1>
        <div class="pts-line"><b>${R.points}</b>${R.limit ? ` / ${R.limit}` : ''} pts</div>
        ${R.limit ? `<div class="pbar"><i style="width:${pct}%"></i></div>` : ''}
        <div class="facts">
          ${R.battleSize ? `<div><span>${t('size')}</span>${esc(R.battleSize)}</div>` : ''}
          ${R.disposition ? `<div><span>${t('disposition')}</span>${esc(R.disposition)}</div>` : ''}
          <div><span>${t('unitsTitle')}</span>${R.units.length} · ${models} ${t('models')}</div>
          ${warlord ? `<div><span>${t('warlord')}</span><a data-nav="#/r/${attr(R.id)}/u/${attr(warlord.id)}">${esc(warlord.label)}</a></div>` : ''}
          ${R.other.map(o => `<div><span>${esc(o.name)}</span>${esc(o.value)}</div>`).join('')}
        </div>
      </header>

      ${R.detachments.map(d => `
        <section class="card">
          <div class="card-kicker">${t('detachment')}${d.cost ? ` · ${d.cost} ${t('dp')}` : ''}${d.disposition ? ` · ${esc(dispName(d.disposition, lang))}` : ''}</div>
          <h2>${esc(d.name)}</h2>
          ${d.rules.map(r => `<div class="ability"><h4>${esc(r.name)}</h4><div class="rich">${md(r.text)}</div></div>`).join('') || `<p class="muted">${t('noRules')}</p>`}
        </section>`).join('')}

      ${enh.length ? `
        <section class="card">
          <div class="card-kicker">${t('enhancements')}</div>
          ${enh.map(e => `
            <div class="ability">
              <h4>${esc(e.name)} <span class="muted">· ${e.pts} pts · <a data-nav="#/r/${attr(R.id)}/u/${attr(e.unit.id)}">${esc(e.unit.label)}</a></span></h4>
              ${e.text ? `<div class="rich">${md(e.text)}</div>` : ''}
            </div>`).join('')}
        </section>` : ''}

      ${leaders.length ? `
        <section class="card">
          <div class="card-kicker">${t('leaders')}</div>
          ${leaders.map(u => `
            <div class="attach">
              <a data-nav="#/r/${attr(R.id)}/u/${attr(u.id)}">${esc(u.label)}</a>
              <span class="arrow">→</span>
              ${u.leads.map(id => byId[id] ? `<a data-nav="#/r/${attr(R.id)}/u/${attr(id)}">${esc(byId[id].label)}</a>` : '?').join(', ')}
            </div>`).join('')}
        </section>` : ''}

      ${miss ? `
        <details class="missing">
          <summary>${t('missing', miss)}</summary>
          <p class="muted small">${t('missingHelp')}</p>
          <ul>${R.missing.names.map(n => `<li>${esc(n)}</li>`).join('')}${R.missing.texts.map(x => `<li>${esc(x.slice(0, 120))}${x.length > 120 ? '…' : ''}</li>`).join('')}</ul>
        </details>` : ''}

      <p class="muted small center">${t('imported')} ${new Date(R.importedAt).toLocaleString(lang === 'es' ? 'es-ES' : 'en-GB')} · ${esc(R.gameSystem)}</p>
    </div>`;
}

function ruleChip(R, name, label = name) {
  const rn = ruleFor(R.glossary, name);
  return rn ? `<button class="chip" data-rule="${attr(rn)}" data-label="${attr(label)}">${esc(label)}</button>`
    : `<span class="chip plain">${esc(label)}</span>`;
}

function statBlock(p, showName) {
  const s = p.stats;
  const keys = ['M', 'T', 'SV', 'W', 'LD', 'OC'];
  const head = t('sHead');
  const get = k => s[k] ?? s[k.toUpperCase()] ?? s[k[0] + k.slice(1).toLowerCase()] ?? '–';
  const inv = s.InSv && s.InSv !== 'None' && s.InSv !== '-' ? s.InSv : '';
  return `
    <div class="statline">
      ${showName ? `<div class="stat-name">${esc(p.name)}${p.count > 1 ? ` <span class="muted">×${p.count}</span>` : ''}</div>` : ''}
      <div class="stats">
        ${keys.map((k, i) => `<div class="stat"><span>${head[i]}</span><b>${esc(get(k))}</b></div>`).join('')}
        ${inv ? `<div class="stat inv"><span>${head[6]}</span><b>${esc(inv)}</b></div>` : ''}
      </div>
      ${s.Base ? `<div class="base">${t('base')}: ${esc(s.Base)}</div>` : ''}
    </div>`;
}

function weaponTable(R, list, melee) {
  if (!list.length) return '';
  const skill = melee ? 'WS' : 'BS';
  const h = t('wHead');
  return `
    <section class="card weapons ${melee ? 'melee' : 'ranged'}">
      <table>
        <thead><tr>
          <th class="wname">${melee ? t('melee') : t('ranged')}</th>
          <th>${h[0]}</th><th>${h[1]}</th><th>${melee ? h[3] : h[2]}</th><th>${h[4]}</th><th>${h[5]}</th><th>${h[6]}</th>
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
        <div class="tr-label">${t('wounds')}${dmg ? ` · <b>${t('damaged')}</b>` : ''}${m.cur === 0 ? ` · <b>${t('destroyed')}</b>` : ''}</div>
        <div class="stepper">
          <button data-wound="${attr(u.id)}" data-i="0" data-d="-1" aria-label="${attr(t('minus'))}">−</button>
          <div class="val">${m.cur}<small>/${m.max}</small></div>
          <button data-wound="${attr(u.id)}" data-i="0" data-d="1" aria-label="${attr(t('plus'))}">＋</button>
        </div>
      </div>`;
  }
  return `
    <div class="tracker multi">
      <div class="tr-label">
        ${t('alive')}: <b>${h.alive}/${h.total}</b>
        <span class="muted">${t('tapHint')}</span>
        ${h.cur < h.max ? `<button class="link" data-reset="${attr(u.id)}">${t('reset')}</button>` : ''}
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
        <div class="ds-faction">${esc(u.factionKeywords.join(' · ') || u.faction)} · ${esc(t('role.' + u.role))}</div>
        <div class="ds-title">
          <h1>${esc(u.label)}</h1>
          <div class="ds-pts">${u.pts}<small>pts</small></div>
        </div>
        <div class="badges">
          ${u.warlord ? `<span class="badge gold">♛ ${t('warlord')}</span>` : ''}
          ${u.enhancements.map(e => `<span class="badge">✦ ${esc(e.name)} (+${e.pts})</span>`).join('')}
          ${u.leads.length ? `<span class="badge">${t('leads')} ${u.leads.map(link).join(', ')}</span>` : ''}
          ${u.ledBy.length ? `<span class="badge">${t('ledBy')} ${u.ledBy.map(link).join(', ')}</span>` : ''}
        </div>
        ${u.profiles.map(p => statBlock(p, multiProfile)).join('')}
        ${tracker(R, u, g)}
      </header>

      ${weaponTable(R, u.ranged, false)}
      ${weaponTable(R, u.melee, true)}

      <section class="card">
        <div class="card-kicker">${t('abilities')}</div>
        ${u.rules.length ? `<div class="chips"><span class="chips-label">${t('coreFaction')}</span>${u.rules.map(n => ruleChip(R, n)).join('')}</div>` : ''}
        ${u.abilities.map(a => `<div class="ability"><h4>${esc(a.name)}</h4><div class="rich">${md(a.text)}</div></div>`).join('')}
        ${u.orders.map(o => `<div class="ability"><h4>${t('orders')}</h4><div class="rich">${md(o)}</div></div>`).join('')}
      </section>

      ${u.enhancements.length ? `
      <section class="card accent">
        <div class="card-kicker">${t('enhancement')}</div>
        ${u.enhancements.map(e => `<div class="ability"><h4>${esc(e.name)} <span class="muted">· ${e.pts} pts</span></h4>${e.text ? `<div class="rich">${md(e.text)}</div>` : ''}</div>`).join('')}
      </section>` : ''}

      ${u.wargear.length ? `
      <section class="card">
        <div class="card-kicker">${t('wargear')}</div>
        ${u.wargear.map(a => `<div class="ability"><h4>${esc(a.name)}</h4><div class="rich">${md(a.text)}</div></div>`).join('')}
      </section>` : ''}

      ${u.transport.length ? `
      <section class="card">
        <div class="card-kicker">${t('transport')}</div>
        ${u.transport.map(x => `<div class="rich">${md(x)}</div>`).join('')}
      </section>` : ''}

      <section class="card">
        <div class="card-kicker">${t('composition')}</div>
        <ul class="comp">${u.models.map(m => `<li><b>${m.count}×</b> ${esc(m.name)}</li>`).join('')}</ul>
        ${u.composition ? `<div class="rich small muted">${md(u.composition)}</div>` : ''}
      </section>

      <section class="keywords">
        <div><span>${t('keywords')}</span>${esc(u.keywords.join(', '))}</div>
        ${u.factionKeywords.length ? `<div><span>${t('faction')}</span>${esc(u.factionKeywords.join(', '))}</div>` : ''}
      </section>
    </div>`;
}

function rulesView(R) {
  const det = R.detachments.flatMap(d => d.rules.map(r => ({ ...r, src: d.name })));
  const detNames = new Set(det.map(r => r.name));
  const core = Object.keys(R.glossary).filter(n => !detNames.has(n)).sort((a, b) => a.localeCompare(b, lang));
  return `
    <div class="page">
      <h1 class="page-title">${t('tabRules')}</h1>
      <input class="search" type="search" placeholder="${attr(t('search'))}" data-search autocomplete="off">
      ${det.length ? `<div class="card-kicker sec">${t('detachment')}</div>` : ''}
      ${det.map(r => ruleItem(r.name, r.text, r.src)).join('')}
      <div class="card-kicker sec">${t('listRules')}</div>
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
      <h1 class="page-title">${t('tabGame')}</h1>
      <div class="game-grid">
        ${step('round', t('round'), 1)}
        ${step('cp', t('cp'))}
        ${step('vpMe', t('vpMe'))}
        ${step('vpOpp', t('vpOpp'))}
      </div>
      ${primaryBlock(R, g)}
      <div class="card-kicker sec">${t('armyState', alive, R.units.length)}</div>
      <div class="glist">
        ${R.units.map((u, i) => {
          const h = tot[i];
          return `
          <div class="gunit ${h.cur === 0 ? 'dead' : ''}" data-nav="#/r/${attr(R.id)}/u/${attr(u.id)}">
            <div class="gu-name">${esc(u.label)}</div>
            <div class="gu-meta">${h.total > 1 ? `${h.alive}/${h.total} ${t('minShort')} · ` : ''}${h.cur}/${h.max} ${t('wShort')}</div>
            <div class="hbar"><i style="width:${(100 * h.cur / h.max).toFixed(1)}%"></i></div>
          </div>`;
        }).join('')}
      </div>
      <div class="center"><button class="btn danger" data-act="newgame">${t('newGame')}</button></div>
    </div>`;
}

// ---------- Misión primaria ----------
function myDispositions(R) {
  const own = [...new Set([R.dispositionKey, ...R.detachments.map(d => d.disposition)])].filter(d => DISPOSITIONS.includes(d));
  return own.length ? own : DISPOSITIONS;
}
function primaryBlock(R, g) {
  const mine = myDispositions(R);
  const me = mine.includes(g.myDisp) ? g.myDisp : (mine.includes(R.dispositionKey) ? R.dispositionKey : mine[0]);
  const opp = DISPOSITIONS.includes(g.oppDisp) ? g.oppDisp : null;
  const chips = (who, list, cur) => list.map(d => `<button class="chip-btn ${d === cur ? 'on' : ''}" data-disp="${who}" data-v="${attr(d)}">${esc(dispName(d, lang))}</button>`).join('');
  const card = (key, label, open) => {
    const m = missionInfo(key, lang);
    return `<details class="mission" ${open ? 'open' : ''}>
      <summary><span class="card-kicker">${label}</span><b>${esc(m.name)}</b>${lang !== 'en' ? `<small>${esc(key)}</small>` : ''}</summary>
      ${m.pre ? `<p class="m-pre">${esc(m.pre)}</p>` : ''}
      ${m.blocks.map(b => `<div class="m-when">${esc(b.when)}</div>${b.rows.map(r => `<div class="m-row"><span class="vp">${esc(r.vp)}<small>VP</small></span><span>${esc(r.text)}</span></div>`).join('')}`).join('')}
      ${m.action ? `<div class="m-act"><b>${t('actLabel')}: ${esc(m.action.name)}</b><span>${esc(m.action.text)}</span></div>` : ''}
    </details>`;
  };
  return `
    <div class="card-kicker sec">${t('primary')}</div>
    <div class="card primary">
      <div class="disp-row"><span>${t('myDisp')}${mine !== DISPOSITIONS ? ` <small>(${t('fromDet')})</small>` : ''}</span><div class="chips">${chips('me', mine, me)}</div></div>
      <div class="disp-row"><span>${t('oppDisp')}</span><div class="chips">${chips('opp', DISPOSITIONS, opp)}</div></div>
      ${opp ? card(missionFor(me, opp), t('youPlay'), true) + card(missionFor(opp, me), t('oppPlays'), false) : `<p class="muted">${t('pickOpp')}</p>`}
      <details class="mission">
        <summary><span class="card-kicker">${t('matrix')}</span></summary>
        <div class="mx-wrap"><table class="mx">
          <tr><th>${t('vsOpp')}</th>${DISPOSITIONS.map(d => `<th class="${d === opp ? 'on' : ''}">${esc(dispName(d, lang))}</th>`).join('')}</tr>
          ${mine.map(m => `<tr><th class="${m === me ? 'on' : ''}">${esc(dispName(m, lang))}</th>${DISPOSITIONS.map(d => `<td class="${m === me && d === opp ? 'on' : ''}" data-disp="pair" data-me="${attr(m)}" data-v="${attr(d)}">${esc(missionInfo(missionFor(m, d), lang).name)}</td>`).join('')}</tr>`).join('')}
        </table></div>
      </details>
      <p class="note">${t('capNote')}</p>
    </div>`;
}

// ---------- Hoja de reglas ----------
function openRule(R, name, label) {
  $('#sheet-title').textContent = label || name;
  $('#sheet-body').innerHTML = md(R.glossary[name] || t('noDesc'));
  $('#sheet .icon-btn')?.setAttribute('aria-label', t('close'));
  $('#sheet').hidden = false;
}
function closeSheet() { $('#sheet').hidden = true; }

// ---------- Eventos ----------
let pendingDelete = null;
let pendingNewGame = false;

document.addEventListener('click', e => {
  const el = e.target.closest('[data-close],[data-rule],[data-wound],[data-reset],[data-g],[data-disp],[data-del],[data-act],[data-lang],[data-nav]');
  if (!el) return;
  const rt = route();

  if (el.dataset.close !== undefined) return closeSheet();

  if (el.dataset.lang) { e.stopPropagation(); return setLang(el.dataset.lang); }

  if (el.dataset.rule) {
    e.stopPropagation();
    return openRule(getRoster(rt.rid), el.dataset.rule, el.dataset.label);
  }

  if (el.dataset.wound) {
    const R = getRoster(rt.rid); const g = getGame(R.id);
    const u = R.units.find(x => x.id === el.dataset.wound);
    const w = woundsOf(g, u).map(m => m.cur);
    const i = +el.dataset.i; const d = +el.dataset.d; const max = maxWounds(u)[i].max;
    // En unidades de varias miniaturas, tocar una ya eliminada la devuelve a la vida.
    w[i] = d < 0 && w[i] === 0 && w.length > 1 ? max : Math.max(0, Math.min(max, w[i] + d));
    g.wounds[u.id] = w; saveGame(R.id, g); render();
    if (navigator.vibrate) navigator.vibrate(10);
    return;
  }

  if (el.dataset.reset) {
    const R = getRoster(rt.rid); const g = getGame(R.id);
    delete g.wounds[el.dataset.reset]; saveGame(R.id, g); return render();
  }

  if (el.dataset.g) {
    const R = getRoster(rt.rid); const g = getGame(R.id);
    const min = el.dataset.min != null ? +el.dataset.min : 0;
    g[el.dataset.g] = Math.max(min, (g[el.dataset.g] || 0) + +el.dataset.d);
    saveGame(R.id, g); return render();
  }

  if (el.dataset.disp) {
    const R = getRoster(rt.rid); const g = getGame(R.id);
    if (el.dataset.disp === 'me') g.myDisp = el.dataset.v;
    else if (el.dataset.disp === 'opp') g.oppDisp = g.oppDisp === el.dataset.v ? null : el.dataset.v;
    else { g.myDisp = el.dataset.me; g.oppDisp = el.dataset.v; }
    saveGame(R.id, g); return render();
  }

  if (el.dataset.del) {
    e.stopPropagation();
    if (pendingDelete === el.dataset.del) { deleteRoster(el.dataset.del); pendingDelete = null; toast(t('deleted')); return render(); }
    pendingDelete = el.dataset.del;
    el.textContent = t('sure'); el.classList.add('armed');
    setTimeout(() => { if (pendingDelete === el.dataset.del) { pendingDelete = null; render(); } }, 3000);
    return;
  }

  if (el.dataset.act === 'import') return $('#file').click();

  if (el.dataset.act === 'newgame') {
    if (!pendingNewGame) {
      pendingNewGame = true; el.textContent = t('confirmNew');
      setTimeout(() => { pendingNewGame = false; if (route().sub === 'game') render(); }, 3000);
      return;
    }
    pendingNewGame = false;
    saveGame(rt.rid, newGame()); toast(t('gameReset')); return render();
  }

  if (el.dataset.nav) {
    if (location.hash === el.dataset.nav) return;
    go(el.dataset.nav);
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
    toast(t('importedToast'));
    go('#/r/' + encodeURIComponent(id) + '/army');
  } catch (err) {
    toast(err.message, 5000);
  }
});

window.addEventListener('hashchange', () => { closeSheet(); render(); });

document.documentElement.lang = lang;
await loadDict(lang);
render();

if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
