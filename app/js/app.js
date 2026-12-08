import { parseRoster, ROLE_ORDER, ruleFor, splitKeywords } from './parser.js';
import { makeTranslator } from './translate.js';
import { DISPOSITIONS, missionFor, missionInfo, dispName, blockOpen, parseVP, rowVP, CAPS, SECONDARIES, FIXABLE, secondaryInfo } from './missions.js';
import { stratagemsFor, hasDetachmentStratagems } from './stratagems.js';
import { simulate, weaponAbilities, TARGETS } from './calc.js';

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
    fromDet: 'de tus destacamentos', capNote: 'Toca las casillas de la ronda actual para puntuar. VP según las cartas de gdmissions.app; textos resumidos.', actLabel: 'Acción',
    gScore: 'Marcador', gStrat: 'Estratagemas', gCalc: 'Calculadora', total: 'Total', priShort: 'Primaria', secShort: 'Secundaria',
    painted: 'Ejército pintado', adjust: 'Ajuste manual', capsNote: 'Topes: 15 VP por ronda y 45 por partida en primaria y en secundaria. * = por encima del tope.',
    secondary: 'Misiones secundarias', secPick: '¿Juegas secundarias tácticas (robas 2 cartas cada fase de Mando) o fijas (eliges 2 para toda la partida)?',
    tactical: 'Tácticas', fixed: 'Fijas', pickFixed: 'Elige tus 2 secundarias fijas:', change: 'cambiar',
    drawRandom: '🂠 Robar carta al azar', drawPick: 'o añade la que has robado…', deckLeft: n => `${n} en el mazo`,
    tacticalHelp: 'Al inicio de tu fase de Mando roba hasta tener 2. Al final de tu turno puedes descartar activas para ganar 1 PM. Una vez por partida, al final de tu fase de Mando, puedes pagar 1 PM para cambiar una.',
    whenDrawn: 'Al robarla', max: 'máx.', achieved: '✓ Conseguida', discardCp: 'Descartar (+1 PM)', swapCp: 'Cambiar (−1 PM)',
    drew: n => `Robada: ${n}`, discarded: 'Descartada: +1 PM', noCp: 'No tienes PM suficientes',
    myTurn: 'Mi turno', oppTurn: 'Turno rival', 'ph.all': 'Todas', 'ph.cmd': 'Mando', 'ph.move': 'Movimiento', 'ph.shoot': 'Disparo', 'ph.charge': 'Carga', 'ph.fight': 'Combate', 'ph.any': 'Cualquier fase',
    cpShort: 'PM', coreStrat: 'Básica', use: 'Usar', when: 'Cuándo', effect: 'Efecto', noStrat: 'No hay estratagemas para este filtro.',
    stratLog: 'Usadas en esta partida', used: (n, c) => `${n}: −${c} PM`,
    noDetStrat: d => `Aún no tengo las estratagemas de: ${d}. Pídeselas a Claude.`,
    stratNote: 'Resumen de las estratagemas básicas (reglamento de 11ª) y de tus destacamentos (Wahapedia). Ante la duda, manda el texto oficial.',
    attacker: 'Atacante', target: 'Objetivo', cModels: 'Miniaturas con el arma', cModelsT: 'Miniaturas', cFnp: 'NPD',
    cHalf: 'A media distancia', cStationary: 'Sin mover (Pesada)', cCharged: 'Ha cargado (Lanza)', cCover: 'Objetivo en cobertura',
    cHitMod: 'Mod. impactar', cWoundMod: 'Mod. herir', cRrHit: 'Repetir impactos', cRrWound: 'Repetir heridas',
    'rr.none': 'No', 'rr.ones': 'Los 1', 'rr.all': 'Fallos', cIsKw: k => `Objetivo es ${k}`,
    expected: 'Resultado medio', rHits: 'Impactos', rWounds: 'Heridas', rUnsaved: 'Sin salvar', rDmg: 'Daño', rKills: 'Bajas', rWipe: 'Aniquilar',
    auto: 'auto', noSave: 'sin salv.',
    calcNote: 'Media de 6000 simulaciones con las reglas de 11ª: 1 siempre falla, críticos con 6, modificadores máx. ±1, la cobertura empeora la HP en 1, el daño sobrante se pierde. Detecta Fuego rápido, Área, Impactos sostenidos, Letales, Heridas devastadoras, Anti-X, Torrente, Acoplada, Lanza, Pesada, Fusión e Ignora cobertura.',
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
    fromDet: 'from your detachments', capNote: 'Tap the boxes for the current round to score. VP from the gdmissions.app cards; texts summarised.', actLabel: 'Action',
    gScore: 'Scoreboard', gStrat: 'Stratagems', gCalc: 'Calculator', total: 'Total', priShort: 'Primary', secShort: 'Secondary',
    painted: 'Painted army', adjust: 'Manual adjustment', capsNote: 'Caps: 15 VP per round and 45 per game for primary and for secondary. * = over the cap.',
    secondary: 'Secondary missions', secPick: 'Tactical secondaries (draw 2 cards each Command phase) or fixed (pick 2 for the whole game)?',
    tactical: 'Tactical', fixed: 'Fixed', pickFixed: 'Pick your 2 fixed secondaries:', change: 'change',
    drawRandom: '🂠 Draw random card', drawPick: 'or add the card you drew…', deckLeft: n => `${n} left in deck`,
    tacticalHelp: 'At the start of your Command phase draw up to 2. At the end of your turn you can discard active cards to gain 1 CP. Once per battle, at the end of your Command phase, you can pay 1 CP to swap one.',
    whenDrawn: 'When drawn', max: 'max', achieved: '✓ Achieved', discardCp: 'Discard (+1 CP)', swapCp: 'Swap (−1 CP)',
    drew: n => `Drew: ${n}`, discarded: 'Discarded: +1 CP', noCp: 'Not enough CP',
    myTurn: 'My turn', oppTurn: "Opponent's turn", 'ph.all': 'All', 'ph.cmd': 'Command', 'ph.move': 'Movement', 'ph.shoot': 'Shooting', 'ph.charge': 'Charge', 'ph.fight': 'Fight', 'ph.any': 'Any phase',
    cpShort: 'CP', coreStrat: 'Core', use: 'Use', when: 'When', effect: 'Effect', noStrat: 'No stratagems for this filter.',
    stratLog: 'Used this game', used: (n, c) => `${n}: −${c} CP`,
    noDetStrat: d => `Stratagems not loaded yet for: ${d}.`,
    stratNote: 'Summary of the core stratagems (11th ed. rules) and your detachments (Wahapedia). When in doubt, the official text wins.',
    attacker: 'Attacker', target: 'Target', cModels: 'Models with the weapon', cModelsT: 'Models', cFnp: 'FNP',
    cHalf: 'Half range', cStationary: 'Stationary (Heavy)', cCharged: 'Charged (Lance)', cCover: 'Target in cover',
    cHitMod: 'Hit mod.', cWoundMod: 'Wound mod.', cRrHit: 'Re-roll hits', cRrWound: 'Re-roll wounds',
    'rr.none': 'No', 'rr.ones': '1s', 'rr.all': 'Fails', cIsKw: k => `Target is ${k}`,
    expected: 'Average result', rHits: 'Hits', rWounds: 'Wounds', rUnsaved: 'Unsaved', rDmg: 'Damage', rKills: 'Kills', rWipe: 'Wipe',
    auto: 'auto', noSave: 'no save',
    calcNote: 'Average of 6000 simulations with 11th ed. rules: 1s always fail, crits on 6, modifiers capped at ±1, cover worsens BS by 1, excess damage is lost. Detects Rapid Fire, Blast, Sustained Hits, Lethal Hits, Devastating Wounds, Anti-X, Torrent, Twin-linked, Lance, Heavy, Melta and Ignores Cover.',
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

function getRoster(id, l = lang) {
  const ck = id + '|' + l;
  if (cache.has(ck)) return cache.get(ck);
  const entry = loadIndex().find(e => e.id === id);
  if (!entry) return null;
  let r = parseRoster(JSON.parse(entry.raw));
  if (l !== 'en' && dicts[l]) r = makeTranslator(dicts[l]).roster(r);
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
  let g;
  try { g = JSON.parse(localStorage.getItem(GKEY + rid)) || newGame(); } catch { g = newGame(); }
  if (g.vpMe != null && g.vpAdj == null) { g.vpAdj = g.vpMe; delete g.vpMe; } // partidas de la versión anterior
  return g;
}
function newGame(old = {}) { return { round: 1, cp: 0, vpAdj: 0, vpOpp: 0, wounds: {}, myDisp: old.myDisp, painted: old.painted }; }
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
  else if (rt.sub === 'game') mainHtml = gameView(R, g, rt.uid);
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

function weaponTable(R, list, melee, u) {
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
          ${list.map((w, wi) => {
            const kws = splitKeywords(w.stats.Keywords);
            return `
            <tr class="${w.sub ? 'sub' : ''}">
              <td class="wname">
                <div>${w.count > 1 ? `<span class="cnt">${w.count}×</span>` : ''}${w.sub ? '<span class="sub-mark">➤</span>' : ''}${esc(w.name)}<button class="calc-link" data-calc="${attr(u.id)}|${melee ? 'm' : 'r'}${wi}" aria-label="${attr(t('gCalc'))}">🎲</button></div>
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

      ${weaponTable(R, u.ranged, false, u)}
      ${weaponTable(R, u.melee, true, u)}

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

// ---------- Partida ----------
function gameView(R, g, sub) {
  const base = `#/r/${attr(R.id)}/game`;
  const nav = `
    <nav class="seg">
      <button class="${!sub ? 'on' : ''}" data-nav="${base}">${t('gScore')}</button>
      <button class="${sub === 'strat' ? 'on' : ''}" data-nav="${base}/strat">${t('gStrat')}</button>
      <button class="${sub === 'calc' ? 'on' : ''}" data-nav="${base}/calc">${t('gCalc')}</button>
    </nav>`;
  const head = `
    <div class="game-grid">
      ${stepTile('round', t('round'), g.round, 1)}
      ${stepTile('cp', t('cp'), g.cp)}
      ${stepTile('vpAdj', t('vpMe'), vpTotal(R, g).total)}
      ${stepTile('vpOpp', t('vpOpp'), g.vpOpp)}
    </div>`;
  let body;
  if (sub === 'strat') body = stratView(R, g);
  else if (sub === 'calc') body = calcView(R);
  else body = scoreView(R, g);
  return `<div class="page"><h1 class="page-title">${t('tabGame')}</h1>${nav}${sub === 'calc' ? '' : head}${body}</div>`;
}
function stepTile(key, label, val, min = 0) {
  return `
    <div class="gstat">
      <div class="gs-label">${label}</div>
      <div class="stepper">
        <button data-g="${key}" data-d="-1" data-min="${key === 'vpAdj' ? -999 : min}">−</button>
        <div class="val">${val}</div>
        <button data-g="${key}" data-d="1">＋</button>
      </div>
    </div>`;
}

// --- Puntuación ---
function myMission(R, g) {
  const mine = myDispositions(R);
  const me = mine.includes(g.myDisp) ? g.myDisp : (mine.includes(R.dispositionKey) ? R.dispositionKey : mine[0]);
  const opp = DISPOSITIONS.includes(g.oppDisp) ? g.oppDisp : null;
  return { mine, me, opp, key: opp ? missionFor(me, opp) : null };
}
function primaryByRound(R, g) {
  const { key } = myMission(R, g);
  const out = [0, 0, 0, 0, 0, 0];
  if (!key) return out;
  const m = missionInfo(key, 'en');
  for (const [r, vals] of Object.entries(g.pri || {})) {
    let s = 0;
    m.blocks.forEach((b, bi) => b.rows.forEach((row, ri) => { s += rowVP(row.raw, vals[`${bi}.${ri}`]); }));
    out[r] = s;
  }
  return out;
}
function secondaryByRound(g) {
  const out = [0, 0, 0, 0, 0, 0];
  const perCard = {};
  for (const e of g.sec || []) {
    let v = e.vp;
    if (g.secMode === 'F') { const used = perCard[e.k] || 0; v = Math.max(0, Math.min(v, CAPS.fixedCard - used)); perCard[e.k] = used + v; }
    out[e.r] += v;
  }
  return out;
}
function vpTotal(R, g) {
  const pr = primaryByRound(R, g); const sr = secondaryByRound(g);
  const capR = a => a.map(v => Math.min(CAPS.round, v));
  const pri = Math.min(CAPS.total, capR(pr).reduce((a, b) => a + b, 0));
  const sec = Math.min(CAPS.total, capR(sr).reduce((a, b) => a + b, 0));
  const painted = g.painted ? CAPS.painted : 0;
  return { pr, sr, pri, sec, painted, total: pri + sec + painted + (g.vpAdj || 0) };
}

function scoreView(R, g) {
  const v = vpTotal(R, g);
  const tot = R.units.map(u => health(g, u));
  const alive = tot.filter(h => h.cur > 0).length;
  return `
    <div class="card score">
      <table class="sc">
        <tr><th></th>${[1, 2, 3, 4, 5].map(r => `<th class="${r === g.round ? 'on' : ''}">${r}</th>`).join('')}<th>${t('total')}</th></tr>
        <tr><th>${t('priShort')}</th>${[1, 2, 3, 4, 5].map(r => `<td class="${r === g.round ? 'on' : ''}">${Math.min(CAPS.round, v.pr[r])}${v.pr[r] > CAPS.round ? '*' : ''}</td>`).join('')}<td><b>${v.pri}</b></td></tr>
        <tr><th>${t('secShort')}</th>${[1, 2, 3, 4, 5].map(r => `<td class="${r === g.round ? 'on' : ''}">${Math.min(CAPS.round, v.sr[r])}${v.sr[r] > CAPS.round ? '*' : ''}</td>`).join('')}<td><b>${v.sec}</b></td></tr>
      </table>
      <div class="sc-foot">
        <button class="chip-btn ${g.painted ? 'on' : ''}" data-act="painted">${t('painted')} +10</button>
        ${g.vpAdj ? `<span class="muted">${t('adjust')}: ${g.vpAdj > 0 ? '+' : ''}${g.vpAdj}</span>` : ''}
        <span class="muted">${t('capsNote')}</span>
      </div>
    </div>
    ${primaryBlock(R, g)}
    ${secondaryBlock(g)}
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
    <div class="center"><button class="btn danger" data-act="newgame">${t('newGame')}</button></div>`;
}

// Fila puntuable: contador (c/u), opciones (3 / 6) o casilla
function scoreRow(row, val, attrs, open) {
  const p = parseVP(row.raw);
  let ctl;
  if (!open) ctl = `<span class="vp">${esc(row.vp)}<small>VP</small></span>`;
  else if (p.each) ctl = `<span class="vp ctl ${val ? 'on' : ''}"><button ${attrs} data-d="-1">−</button><b>${val || 0}</b><button ${attrs} data-d="1">＋</button><small>${esc(row.vp)} · ${rowVP(row.raw, val)} VP</small></span>`;
  else if (p.opts.length > 1) ctl = `<span class="vp opts">${p.opts.map((o, i) => `<button class="${val === i + 1 ? 'on' : ''}" ${attrs} data-set="${i + 1}">${o}</button>`).join('')}<small>VP</small></span>`;
  else ctl = `<button class="vp tog ${val ? 'on' : ''}" ${attrs} data-set="1">${esc(row.vp)}<small>${val ? '✓ VP' : 'VP'}</small></button>`;
  return `<div class="m-row ${open ? '' : 'off'}">${ctl}<span>${esc(row.text)}</span></div>`;
}

// ---------- Misión primaria ----------
function myDispositions(R) {
  const own = [...new Set([R.dispositionKey, ...R.detachments.map(d => d.disposition)])].filter(d => DISPOSITIONS.includes(d));
  return own.length ? own : DISPOSITIONS;
}
function primaryBlock(R, g) {
  const { mine, me, opp } = myMission(R, g);
  const chips = (who, list, cur) => list.map(d => `<button class="chip-btn ${d === cur ? 'on' : ''}" data-disp="${who}" data-v="${attr(d)}">${esc(dispName(d, lang))}</button>`).join('');
  const vals = (g.pri || {})[g.round] || {};
  const card = (key, label, open, scoring) => {
    const m = missionInfo(key, lang);
    return `<details class="mission" ${open ? 'open' : ''}>
      <summary><span class="card-kicker">${label}${scoring ? ` · ${t('round')} ${g.round}` : ''}</span><b>${esc(m.name)}</b>${lang !== 'en' ? `<small>${esc(key)}</small>` : ''}</summary>
      ${m.pre ? `<p class="m-pre">${esc(m.pre)}</p>` : ''}
      ${m.blocks.map((b, bi) => {
        const isOpen = scoring && blockOpen(b.w, g.round);
        return `<div class="m-when ${scoring && !isOpen ? 'off' : ''}">${esc(b.when)}</div>${b.rows.map((r, ri) => scoring
          ? scoreRow(r, vals[`${bi}.${ri}`], `data-ps="${bi}.${ri}"`, isOpen)
          : `<div class="m-row"><span class="vp">${esc(r.vp)}<small>VP</small></span><span>${esc(r.text)}</span></div>`).join('')}`;
      }).join('')}
      ${m.action ? `<div class="m-act"><b>${t('actLabel')}: ${esc(m.action.name)}</b><span>${esc(m.action.text)}</span></div>` : ''}
    </details>`;
  };
  return `
    <div class="card-kicker sec">${t('primary')}</div>
    <div class="card primary">
      <div class="disp-row"><span>${t('myDisp')}${mine !== DISPOSITIONS ? ` <small>(${t('fromDet')})</small>` : ''}</span><div class="chips">${chips('me', mine, me)}</div></div>
      <div class="disp-row"><span>${t('oppDisp')}</span><div class="chips">${chips('opp', DISPOSITIONS, opp)}</div></div>
      ${opp ? card(missionFor(me, opp), t('youPlay'), true, true) + card(missionFor(opp, me), t('oppPlays'), false, false) : `<p class="muted">${t('pickOpp')}</p>`}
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

// ---------- Misiones secundarias ----------
function secondaryBlock(g) {
  const mode = g.secMode;
  let body;
  if (!mode) {
    body = `<p class="muted">${t('secPick')}</p>
      <div class="chips"><button class="chip-btn" data-sec="mode" data-v="T">${t('tactical')}</button><button class="chip-btn" data-sec="mode" data-v="F">${t('fixed')}</button></div>`;
  } else if (mode === 'F' && (g.fixed || []).length < 2) {
    body = `<p class="muted">${t('pickFixed')}</p>
      <div class="chips">${FIXABLE.map(k => `<button class="chip-btn ${(g.fixed || []).includes(k) ? 'on' : ''}" data-sec="fix" data-v="${attr(k)}">${esc(secondaryInfo(k, lang, 'F').name)}</button>`).join('')}</div>`;
  } else {
    const cards = mode === 'F' ? g.fixed : (g.active || []);
    const remaining = Object.keys(SECONDARIES).filter(k => !(g.active || []).includes(k) && !(g.used || []).includes(k));
    body = cards.map(k => secCard(g, k, mode)).join('');
    if (mode === 'T') {
      body += `<div class="sec-draw">
        ${(g.active || []).length < 2 && remaining.length ? `<button class="btn" data-sec="draw">${t('drawRandom')}</button>` : ''}
        ${remaining.length ? `<select data-secpick><option value="">${t('drawPick')}</option>${remaining.map(k => `<option value="${attr(k)}">${esc(secondaryInfo(k, lang, 'T').name)}</option>`).join('')}</select>` : ''}
        <span class="muted">${t('deckLeft', remaining.length)}</span>
      </div>
      <p class="note">${t('tacticalHelp')}</p>`;
    }
  }
  return `
    <div class="card-kicker sec">${t('secondary')}${mode ? ` · ${mode === 'F' ? t('fixed') : t('tactical')} <button class="link" data-sec="reset">${t('change')}</button>` : ''}</div>
    <div class="card primary">${body}</div>`;
}
function secCard(g, k, mode) {
  const s = secondaryInfo(k, lang, mode);
  const mine = (g.sec || []).map((e, i) => ({ ...e, i })).filter(e => e.k === k);
  const got = mine.reduce((a, e) => a + e.vp, 0);
  return `<div class="mission sec-card">
    <div class="sec-head"><b>${esc(s.name)}</b>${lang !== 'en' ? `<small>${esc(k)}</small>` : ''}${got ? `<span class="sec-got">${got}${mode === 'F' ? ` / ${CAPS.fixedCard}` : ''} VP</span>` : ''}</div>
    ${s.drawn ? `<p class="m-pre"><b>${t('whenDrawn')}:</b> ${esc(s.drawn)}</p>` : ''}
    ${s.pre ? `<p class="m-pre">${esc(s.pre)}</p>` : ''}
    ${s.blocks.map((b, bi) => {
      const open = blockOpen(b.w, g.round);
      return `<div class="m-when ${open ? '' : 'off'}">${esc(b.when)}${b.max ? ` · ${t('max')} ${b.max} VP` : ''}</div>
        ${b.rows.map((r, ri) => {
          const p = parseVP(r.raw);
          const btns = open ? p.opts.map(o => `<button data-sec="score" data-k="${attr(k)}" data-vp="${o}">+${o}</button>`).join('') : '';
          return `<div class="m-row ${open ? '' : 'off'}"><span class="vp">${esc(r.vp)}<small>VP</small></span><span class="grow">${esc(r.text)}</span><span class="sec-btns">${btns}</span></div>`;
        }).join('')}`;
    }).join('')}
    ${s.action ? `<div class="m-act"><b>${t('actLabel')}: ${esc(s.action.name)}</b><span>${esc(s.action.text)}</span></div>` : ''}
    ${mine.length ? `<div class="sec-log">${mine.map(e => `<button class="chip-btn" data-sec="undo" data-i="${e.i}">R${e.r} · ${e.vp} VP ✕</button>`).join('')}</div>` : ''}
    ${mode === 'T' ? `<div class="sec-actions">
      <button class="btn" data-sec="done" data-k="${attr(k)}">${t('achieved')}</button>
      <button class="btn ghost" data-sec="discard" data-k="${attr(k)}">${t('discardCp')}</button>
      ${!g.swapUsed ? `<button class="btn ghost" data-sec="swap" data-k="${attr(k)}">${t('swapCp')}</button>` : ''}
    </div>` : ''}
  </div>`;
}

// ---------- Estratagemas ----------
let stratPhase = 'all';
let stratTurn = 'me';
function stratView(R, g) {
  const keys = R.detachments.map(d => d.key || d.name);
  const all = stratagemsFor(keys);
  const phases = ['all', 'cmd', 'move', 'shoot', 'charge', 'fight'];
  const list = all.filter(s => (stratPhase === 'all' || s.phase === stratPhase || s.phase === 'any') && (s.turn === 'any' || s.turn === stratTurn));
  const missing = keys.filter(k => !hasDetachmentStratagems(k));
  const detName = k => R.detachments.find(d => (d.key || d.name) === k)?.name || k;
  const i = lang === 'es' ? 0 : 1;
  return `
    <div class="chips strat-filter">
      <button class="chip-btn ${stratTurn === 'me' ? 'on' : ''}" data-sf="turn" data-v="me">${t('myTurn')}</button>
      <button class="chip-btn ${stratTurn === 'opp' ? 'on' : ''}" data-sf="turn" data-v="opp">${t('oppTurn')}</button>
    </div>
    <div class="chips strat-filter">${phases.map(p => `<button class="chip-btn ${stratPhase === p ? 'on' : ''}" data-sf="phase" data-v="${p}">${t('ph.' + p)}</button>`).join('')}</div>
    ${list.map(s => {
      const txt = s[lang === 'es' ? 'es' : 'en'];
      return `<div class="card strat">
        <div class="strat-head">
          <span class="cp-badge">${s.cp} ${t('cpShort')}</span>
          <div class="grow"><b>${esc(s.name[i])}</b>${lang !== 'en' ? ` <small class="muted">${esc(s.name[1])}</small>` : ''}
            <div class="strat-src">${s.source === 'core' ? t('coreStrat') : esc(detName(s.source))} · ${t('ph.' + s.phase)}${s.turn !== 'any' ? ' · ' + (s.turn === 'me' ? t('myTurn') : t('oppTurn')) : ''}</div></div>
          <button class="btn" data-strat="${s.cp}" data-name="${attr(s.name[i])}" ${g.cp < s.cp ? 'disabled' : ''}>${t('use')}</button>
        </div>
        <p><b>${t('when')}:</b> ${esc(txt[0])}</p>
        <p><b>${t('effect')}:</b> ${esc(txt[1])}</p>
      </div>`;
    }).join('') || `<p class="muted">${t('noStrat')}</p>`}
    ${(g.stratLog || []).length ? `<div class="card-kicker sec">${t('stratLog')}</div><div class="card"><div class="sec-log">${g.stratLog.slice().reverse().map(e => `<span class="chip-btn">R${e.r} · ${esc(e.n)} (−${e.cp})</span>`).join('')}</div></div>` : ''}
    ${missing.length ? `<p class="note">${t('noDetStrat', missing.map(detName).join(', '))}</p>` : ''}
    <p class="note">${t('stratNote')}</p>`;
}

// ---------- Calculadora ----------
const calc = { uid: '', wi: 'r0', models: 0, preset: 'marine', T: 4, Sv: 3, Inv: 0, W: 2, N: 5, FNP: 0, hitMod: 0, woundMod: 0, cover: false, half: false, charged: false, stationary: false, rrHit: 'none', rrWound: 'none', anti: {} };
let calcResult = null;
function calcWeapons(u) {
  return [...u.ranged.map((w, i) => ({ w, id: 'r' + i, melee: false })), ...u.melee.map((w, i) => ({ w, id: 'm' + i, melee: true }))];
}
function calcView(R) {
  const E = getRoster(R.id, 'en');
  const units = R.units.filter(u => u.ranged.length || u.melee.length);
  if (!units.find(u => u.id === calc.uid)) calc.uid = units[0]?.id || '';
  const ui = R.units.findIndex(u => u.id === calc.uid);
  const u = R.units[ui]; const ue = E.units[ui];
  if (!u) return `<p class="muted">—</p>`;
  const ws = calcWeapons(u); const wse = calcWeapons(ue);
  let wi = ws.findIndex(x => x.id === calc.wi); if (wi < 0) { wi = 0; calc.wi = ws[0].id; }
  const W = ws[wi]; const WE = wse[wi];
  if (!calc.models) calc.models = W.w.count || 1;
  const abil = weaponAbilities(WE.w.stats.Keywords);
  const skill = parseInt(WE.w.stats[W.melee ? 'WS' : 'BS'], 10) || null;
  const weapon = { A: WE.w.stats.A, skill, S: parseInt(WE.w.stats.S, 10) || 0, AP: parseInt(WE.w.stats.AP, 10) || 0, D: WE.w.stats.D, abil };
  const opts = { ...calc, target: { T: calc.T, Sv: calc.Sv, Inv: calc.Inv, W: calc.W, N: calc.N, FNP: calc.FNP } };
  if (W.melee) { opts.cover = false; opts.half = false; opts.stationary = false; }
  calcResult = simulate(weapon, opts);
  const r = calcResult;
  const num = (k, label, min, max, fmt = v => v) => `
    <div class="cstep"><span>${label}</span><div class="stepper sm">
      <button data-c="${k}" data-d="-1" data-min="${min}" data-max="${max}">−</button><div class="val">${fmt(calc[k])}</div><button data-c="${k}" data-d="1" data-min="${min}" data-max="${max}">＋</button>
    </div></div>`;
  const tog = (k, label, show = true) => show ? `<button class="chip-btn ${calc[k] ? 'on' : ''}" data-ct="${k}">${label}</button>` : '';
  const rr = (k, label) => `<div class="cstep"><span>${label}</span><div class="chips">${['none', 'ones', 'all'].map(v => `<button class="chip-btn ${calc[k] === v ? 'on' : ''}" data-cr="${k}" data-v="${v}">${t('rr.' + v)}</button>`).join('')}</div></div>`;
  const plus = v => (v ? v + '+' : '—');
  const pct = v => Math.round(v * 100) + '%';
  const f1 = v => (Math.round(v * 10) / 10).toLocaleString(lang);
  return `
    <div class="card calc">
      <div class="card-kicker">${t('attacker')}</div>
      <select data-cs="uid">${units.map(x => `<option value="${attr(x.id)}" ${x.id === calc.uid ? 'selected' : ''}>${esc(x.label)}</option>`).join('')}</select>
      <select data-cs="wi">${ws.map(x => `<option value="${x.id}" ${x.id === calc.wi ? 'selected' : ''}>${x.melee ? '⚔' : '⌖'} ${esc(x.w.name)}${x.w.count > 1 ? ` (${x.w.count}×)` : ''}</option>`).join('')}</select>
      <div class="wline">A ${esc(W.w.stats.A)} · ${W.melee ? t('wHead')[3] : t('wHead')[2]} ${esc(W.w.stats[W.melee ? 'WS' : 'BS'])} · ${t('wHead')[4]} ${esc(W.w.stats.S)} · ${t('wHead')[5]} ${esc(W.w.stats.AP)} · D ${esc(W.w.stats.D)}${W.w.stats.Keywords ? ` · <span class="muted">${esc(W.w.stats.Keywords)}</span>` : ''}</div>
      ${num('models', t('cModels'), 1, 99)}
      <div class="chips">
        ${tog('half', t('cHalf'), !W.melee && (abil.rapid || abil.melta))}
        ${tog('stationary', t('cStationary'), !W.melee && abil.heavy)}
        ${tog('charged', t('cCharged'), abil.lance)}
        ${tog('cover', t('cCover'), !W.melee)}
      </div>
      ${num('hitMod', t('cHitMod'), -1, 1, v => (v > 0 ? '+' + v : v))}
      ${num('woundMod', t('cWoundMod'), -1, 1, v => (v > 0 ? '+' + v : v))}
      ${rr('rrHit', t('cRrHit'))}
      ${abil.twin ? '' : rr('rrWound', t('cRrWound'))}
    </div>
    <div class="card calc">
      <div class="card-kicker">${t('target')}</div>
      <div class="chips">${TARGETS.map(p => `<button class="chip-btn ${calc.preset === p.id ? 'on' : ''}" data-cp="${p.id}">${esc(p[lang === 'es' ? 'es' : 'en'])}</button>`).join('')}</div>
      <div class="cgrid">
        ${num('T', t('sHead')[1], 1, 20)}${num('Sv', t('sHead')[2], 2, 7, plus)}${num('Inv', t('sHead')[6], 0, 6, plus)}
        ${num('W', t('sHead')[3], 1, 40)}${num('N', t('cModelsT'), 1, 40)}${num('FNP', t('cFnp'), 0, 6, plus)}
      </div>
      ${abil.anti.length ? `<div class="chips">${abil.anti.map(a => `<button class="chip-btn ${calc.anti[a.kw] ? 'on' : ''}" data-ca="${attr(a.kw)}">${t('cIsKw', a.kw)}</button>`).join('')}</div>` : ''}
    </div>
    <div class="card calc res">
      <div class="card-kicker">${t('expected')}</div>
      <div class="res-grid">
        <div><span>${t('rHits')}</span><b>${f1(r.hits)}</b><small>${abil.torrent ? t('auto') : plus(r.need)}</small></div>
        <div><span>${t('rWounds')}</span><b>${f1(r.wounds)}</b><small>${plus(r.wNeed)}</small></div>
        <div><span>${t('rUnsaved')}</span><b>${f1(r.unsaved)}</b><small>${r.saveNeed > 6 ? t('noSave') : plus(r.saveNeed) + (r.useInv ? ' INV' : '')}</small></div>
        <div><span>${t('rDmg')}</span><b>${f1(r.dmg)}</b></div>
        <div><span>${t('rKills')}</span><b>${f1(r.kills)}</b><small>/ ${calc.N}</small></div>
        <div><span>${t('rWipe')}</span><b>${pct(r.wipe)}</b></div>
      </div>
      <p class="note">${t('calcNote')}</p>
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
let pendingSecReset = false;

document.addEventListener('click', e => {
  const el = e.target.closest('[data-close],[data-rule],[data-wound],[data-reset],[data-g],[data-disp],[data-ps],[data-sec],[data-sf],[data-strat],[data-c],[data-ct],[data-cr],[data-cp],[data-ca],[data-calc],[data-del],[data-act],[data-lang],[data-nav]');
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

  if (el.dataset.ps) {
    const R = getRoster(rt.rid); const g = getGame(R.id);
    g.pri ||= {}; const cur = (g.pri[g.round] ||= {}); const k = el.dataset.ps;
    if (el.dataset.d) cur[k] = Math.max(0, (cur[k] || 0) + +el.dataset.d);
    else cur[k] = cur[k] === +el.dataset.set ? 0 : +el.dataset.set;
    saveGame(R.id, g); return render();
  }

  if (el.dataset.sec) {
    const R = getRoster(rt.rid); const g = getGame(R.id);
    const a = el.dataset.sec; const k = el.dataset.k;
    g.active ||= []; g.used ||= []; g.sec ||= []; g.fixed ||= [];
    const drop = () => { g.active = g.active.filter(x => x !== k); g.used.push(k); };
    const draw = () => {
      const rest = Object.keys(SECONDARIES).filter(x => !g.active.includes(x) && !g.used.includes(x));
      if (rest.length) { const c = rest[Math.floor(Math.random() * rest.length)]; g.active.push(c); toast(t('drew', secondaryInfo(c, lang, 'T').name)); }
    };
    if (a === 'mode') { g.secMode = el.dataset.v; g.fixed = []; }
    else if (a === 'reset') { if (!g.sec.length || pendingSecReset) { pendingSecReset = false; g.secMode = null; g.fixed = []; g.active = []; g.used = []; g.sec = []; g.swapUsed = false; } else { pendingSecReset = true; el.textContent = t('confirmNew'); setTimeout(() => { pendingSecReset = false; }, 3000); return; } }
    else if (a === 'fix') { g.fixed = g.fixed.includes(el.dataset.v) ? g.fixed.filter(x => x !== el.dataset.v) : [...g.fixed, el.dataset.v].slice(-2); }
    else if (a === 'draw') draw();
    else if (a === 'score') { g.sec.push({ r: g.round, k, vp: +el.dataset.vp }); if (navigator.vibrate) navigator.vibrate(10); }
    else if (a === 'undo') g.sec.splice(+el.dataset.i, 1);
    else if (a === 'done') drop();
    else if (a === 'discard') { drop(); g.cp += 1; toast(t('discarded')); }
    else if (a === 'swap') { if (g.cp < 1) return toast(t('noCp')); drop(); g.cp -= 1; g.swapUsed = true; draw(); }
    saveGame(R.id, g); return render();
  }

  if (el.dataset.sf) {
    if (el.dataset.sf === 'turn') stratTurn = el.dataset.v; else stratPhase = el.dataset.v;
    return render();
  }

  if (el.dataset.strat) {
    const R = getRoster(rt.rid); const g = getGame(R.id); const c = +el.dataset.strat;
    if (g.cp < c) return toast(t('noCp'));
    g.cp -= c; (g.stratLog ||= []).push({ r: g.round, n: el.dataset.name, cp: c }); g.stratLog = g.stratLog.slice(-30);
    saveGame(R.id, g); toast(t('used', el.dataset.name, c)); return render();
  }

  if (el.dataset.c) {
    const k = el.dataset.c; const min = +el.dataset.min; const max = +el.dataset.max;
    let v = calc[k] + +el.dataset.d;
    if (k === 'Inv' || k === 'FNP') { if (v === 1) v = el.dataset.d > 0 ? 2 : 0; }
    calc[k] = Math.max(min, Math.min(max, v));
    if (['T', 'Sv', 'Inv', 'W', 'N', 'FNP'].includes(k)) calc.preset = '';
    return render();
  }
  if (el.dataset.ct) { calc[el.dataset.ct] = !calc[el.dataset.ct]; return render(); }
  if (el.dataset.cr) { calc[el.dataset.cr] = el.dataset.v; return render(); }
  if (el.dataset.ca) { calc.anti[el.dataset.ca] = !calc.anti[el.dataset.ca]; return render(); }
  if (el.dataset.cp) {
    const p = TARGETS.find(x => x.id === el.dataset.cp);
    Object.assign(calc, { preset: p.id, T: p.T, Sv: p.Sv, Inv: p.Inv, W: p.W, N: p.N, FNP: 0 });
    calc.anti = Object.fromEntries(p.kw.map(k => [k, true]));
    return render();
  }
  if (el.dataset.calc) {
    e.stopPropagation();
    const [uid, wi] = el.dataset.calc.split('|');
    Object.assign(calc, { uid, wi, models: 0 });
    return go(`#/r/${encodeURIComponent(rt.rid)}/game/calc`);
  }

  if (el.dataset.act === 'painted') {
    const R = getRoster(rt.rid); const g = getGame(R.id); g.painted = !g.painted; saveGame(R.id, g); return render();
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
    saveGame(rt.rid, newGame(getGame(rt.rid))); toast(t('gameReset')); return render();
  }

  if (el.dataset.nav) {
    if (location.hash === el.dataset.nav) return;
    go(el.dataset.nav);
  }
});

document.addEventListener('change', e => {
  const el = e.target;
  if (el.matches('[data-cs]')) {
    calc[el.dataset.cs] = el.value;
    if (el.dataset.cs === 'uid') calc.wi = '';
    calc.models = 0;
    return render();
  }
  if (el.matches('[data-secpick]') && el.value) {
    const rt = route(); const R = getRoster(rt.rid); const g = getGame(R.id);
    (g.active ||= []).push(el.value);
    saveGame(R.id, g); return render();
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
