import { parseRoster, ROLE_ORDER, ruleFor, splitKeywords } from './parser.js';
import { makeTranslator } from './translate.js';
import { DISPOSITIONS, missionFor, missionInfo, dispName, SECONDARIES, FIXABLE, secondaryInfo } from './missions.js';
import { stratagemsFor, hasDetachmentStratagems } from './stratagems.js';
import { simulateUnit, weaponAbilities, TARGETS } from './calc.js';
import * as cloud from './sync.js';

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
    emptyHelp: 'En <b>New Recruit</b> abre tu lista → <b>Export</b> → <b>JSON</b> y guárdala en Archivos.<br>Después pulsa <b>Importar lista</b> y selecciónala, o cópiala y pulsa <b>Pegar JSON</b>.',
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
    fromDet: 'de tus destacamentos', capNote: 'VP según las cartas de gdmissions.app; textos resumidos.', actLabel: 'Acción',
    fixedOk: 'Fija/Táctica', markActive: 'Marcar activa', activeLbl: 'Activa', activeNow: 'Tus secundarias activas',
    secHint: 'Marca con ☆ las cartas que tengas activas para tenerlas aquí arriba.', allCards: n => `Las ${n} cartas`, fixedList: 'Cartas que pueden jugarse como fijas',
    tacticalNote: 'Tácticas: al inicio de tu fase de Mando robas hasta tener 2; al cumplirlas se descartan. Al final de tu turno puedes descartar activas por +1 PM. Una vez por partida puedes pagar 1 PM para cambiar una.',
    fixedNote: 'Fijas: eliges 2 al empezar y están activas toda la partida (máx. 20 VP por carta). Solo estas 4 cartas tienen versión fija.',
    gTurn: 'Turno', gMission: 'Misión', 'done.move': 'Movido', 'done.shoot': 'Disparado', 'done.charge': 'Cargado', 'done.fight': 'Combatido',
    'left.move': (a, b) => `Quedan por mover: ${a} de ${b}`, 'left.shoot': (a, b) => `Quedan por disparar: ${a} de ${b}`,
    'left.charge': (a, b) => `Quedan por cargar: ${a} de ${b}`, 'left.fight': (a, b) => `Quedan por combatir: ${a} de ${b}`,
    allDone: 'Todas las unidades han actuado en esta fase.', doneList: 'Ya han actuado', newTurn: 'Nuevo turno (borrar marcas)', turnReset: 'Marcas borradas',
    turnNote: 'Toca el botón de la izquierda para marcar la unidad (y su líder unido). Toca el nombre para abrir su ficha. En Disparo solo salen unidades con armas a distancia; en Combate, con armas cuerpo a cuerpo.',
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
    attacker: 'Atacante', target: 'Objetivo', cModels: 'Miniaturas', cModelsT: 'Miniaturas', cFnp: 'NPD',
    cLead: 'Con líder unido', cWeapons: 'Armas (toca ✓ para incluir)', cNoWeapons: 'Esta unidad no tiene armas de este tipo.', rAttacks: 'Ataques', rDmgSolo: 'daño solo', cHalf: 'A media distancia', cStationary: 'Sin mover (Pesada)', cCharged: 'Ha cargado (Lanza)', cCover: 'Objetivo en cobertura',
    cHitMod: 'Mod. impactar', cWoundMod: 'Mod. herir', cRrHit: 'Repetir impactos', cRrWound: 'Repetir heridas',
    'rr.none': 'No', 'rr.ones': 'Los 1', 'rr.all': 'Fallos', cIsKw: k => `Objetivo es ${k}`,
    expected: 'Resultado medio', rHits: 'Impactos', rWounds: 'Heridas', rUnsaved: 'Sin salvar', rDmg: 'Daño', rKills: 'Bajas', rWipe: 'Aniquilar',
    auto: 'auto', noSave: 'sin salv.',
    calcNote: 'Media de 4000 simulaciones de toda la unidad contra el mismo objetivo (el daño sobrante se pierde, así que el total puede ser menor que la suma por arma; la cifra de cada arma es disparando sola). Los perfiles alternativos (p. ej. sobrecarga) y las pistolas empiezan desactivados. Reglas de 11ª: 1 siempre falla, críticos con 6, modificadores máx. ±1, la cobertura empeora la HP en 1, el daño sobrante se pierde. Detecta Fuego rápido, Área, Impactos sostenidos, Letales, Heridas devastadoras, Anti-X, Torrente, Acoplada, Lanza, Pesada, Fusión e Ignora cobertura.',
    newGame: 'Nueva partida', confirmNew: 'Pulsa otra vez para reiniciar', gameReset: 'Partida reiniciada',
    acct: '☁️ Sincronizar', acctOn: '☁️ Cuenta', acctTitle: 'Sincronizar listas',
    acctHelp: 'Inicia sesión con la misma cuenta en cada dispositivo y tus listas serán las mismas en todos. Sin sesión, la app funciona igual, pero solo con las listas de este dispositivo.',
    email: 'Correo', password: 'Contraseña', login: 'Entrar', signup: 'Crear cuenta', forgot: 'He olvidado la contraseña',
    needEmail: 'Escribe tu correo', needEmailPw: 'Escribe el correo y una contraseña de al menos 6 caracteres', resetSent: 'Te he enviado un correo para cambiar la contraseña',
    loggedIn: 'Sesión iniciada', logout: 'Cerrar sesión', loggedOut: 'Sesión cerrada. Las listas siguen en este dispositivo.', syncNow: 'Sincronizar ahora',
    loggedAs: e => `Sesión iniciada como <b>${e}</b>`, lastSync: d => `Última sincronización: ${d}`, never: 'nunca', syncing: 'Sincronizando…',
    syncDone: s => (s.pulled || s.pushed || s.removed) ? `Sincronizado: ${s.pulled} bajadas, ${s.pushed} subidas, ${s.removed} borradas` : 'Todo al día',
    syncErr: 'No se pudo sincronizar: ', footSync: e => `Listas sincronizadas con tu cuenta (${e}).`,
    'e.EMAIL_EXISTS': 'Ya existe una cuenta con ese correo. Pulsa Entrar.', 'e.INVALID_LOGIN_CREDENTIALS': 'Correo o contraseña incorrectos', 'e.INVALID_PASSWORD': 'Correo o contraseña incorrectos',
    'e.EMAIL_NOT_FOUND': 'Correo o contraseña incorrectos', 'e.WEAK_PASSWORD': 'La contraseña debe tener al menos 6 caracteres', 'e.INVALID_EMAIL': 'Correo no válido',
    'e.TOO_MANY_ATTEMPTS_TRY_LATER': 'Demasiados intentos; espera un poco', 'e.NETWORK': 'sin conexión', 'e.ADMIN_ONLY_OPERATION': 'El registro de cuentas nuevas está desactivado',
    'e.OPERATION_NOT_ALLOWED': 'El acceso con correo no está activado en Firebase', 'e.PASSWORD_LOGIN_DISABLED': 'El acceso con correo no está activado en Firebase', 'e.PERMISSION_DENIED': 'permiso denegado (revisa las reglas de Firestore)',
    'e.USER_DISABLED': 'Cuenta desactivada', 'e.TOKEN_EXPIRED': 'la sesión ha caducado; vuelve a entrar', 'e.INVALID_REFRESH_TOKEN': 'la sesión ha caducado; vuelve a entrar', 'e.UNAUTHENTICATED': 'la sesión ha caducado; vuelve a entrar',
    paste: '📋 Pegar JSON', pasteTitle: 'Pegar lista', pasteHelp: 'Copia el JSON de tu lista (desde New Recruit o desde el archivo exportado), mantén pulsado en la caja y elige «Pegar».', pasteEmpty: 'No hay nada que importar', deleted: 'Lista borrada', importedToast: 'Lista importada', noDesc: 'Sin descripción.', close: 'Cerrar',
    missing: n => `${n} elementos sin traducir (se muestran en inglés)`,
    missingHelp: 'Pásale esta lista a Claude para ampliar el diccionario:',
    badJson: 'El archivo no es un JSON válido. En New Recruit exporta la lista como JSON.',
    noSpace: 'No queda espacio para guardar más listas. Borra alguna.', readErr: 'No se pudo leer la lista: ',
  },
  en: {
    myLists: 'My lists', import: '＋ Import list', importBtn: 'Import list', units: 'units', del: 'Delete', sure: 'Sure?',
    emptyTitle: 'No lists yet',
    emptyHelp: 'In <b>New Recruit</b> open your list → <b>Export</b> → <b>JSON</b> and save it to Files.<br>Then tap <b>Import list</b> and pick it, or copy it and tap <b>Paste JSON</b>.',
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
    fromDet: 'from your detachments', capNote: 'VP from the gdmissions.app cards; texts summarised.', actLabel: 'Action',
    fixedOk: 'Fixed/Tactical', markActive: 'Mark active', activeLbl: 'Active', activeNow: 'Your active secondaries',
    secHint: 'Tap ☆ on the cards you have active to pin them here.', allCards: n => `All ${n} cards`, fixedList: 'Cards that can be played as fixed',
    tacticalNote: 'Tactical: at the start of your Command phase draw up to 2; achieved cards are discarded. At the end of your turn you can discard active cards for +1 CP. Once per battle you can pay 1 CP to swap one.',
    fixedNote: 'Fixed: pick 2 at the start; they stay active all game (max 20 VP per card). Only these 4 cards have a fixed version.',
    gTurn: 'Turn', gMission: 'Mission', 'done.move': 'Moved', 'done.shoot': 'Shot', 'done.charge': 'Charged', 'done.fight': 'Fought',
    'left.move': (a, b) => `Left to move: ${a} of ${b}`, 'left.shoot': (a, b) => `Left to shoot: ${a} of ${b}`,
    'left.charge': (a, b) => `Left to charge: ${a} of ${b}`, 'left.fight': (a, b) => `Left to fight: ${a} of ${b}`,
    allDone: 'Every unit has acted this phase.', doneList: 'Already acted', newTurn: 'New turn (clear marks)', turnReset: 'Marks cleared',
    turnNote: 'Tap the left button to mark the unit (and its attached leader). Tap the name to open its datasheet. Shooting lists only units with ranged weapons; Fight, only units with melee weapons.',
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
    attacker: 'Attacker', target: 'Target', cModels: 'Models', cModelsT: 'Models', cFnp: 'FNP',
    cLead: 'With attached leader', cWeapons: 'Weapons (tap ✓ to include)', cNoWeapons: 'This unit has no weapons of this kind.', rAttacks: 'Attacks', rDmgSolo: 'dmg alone', cHalf: 'Half range', cStationary: 'Stationary (Heavy)', cCharged: 'Charged (Lance)', cCover: 'Target in cover',
    cHitMod: 'Hit mod.', cWoundMod: 'Wound mod.', cRrHit: 'Re-roll hits', cRrWound: 'Re-roll wounds',
    'rr.none': 'No', 'rr.ones': '1s', 'rr.all': 'Fails', cIsKw: k => `Target is ${k}`,
    expected: 'Average result', rHits: 'Hits', rWounds: 'Wounds', rUnsaved: 'Unsaved', rDmg: 'Damage', rKills: 'Kills', rWipe: 'Wipe',
    auto: 'auto', noSave: 'no save',
    calcNote: 'Average of 4000 simulations of the whole unit against one target (excess damage is lost, so the total can be below the sum of the per-weapon figures, which are for each weapon firing alone). Alternative profiles (e.g. supercharge) and pistols start unticked. 11th ed. rules: 1s always fail, crits on 6, modifiers capped at ±1, cover worsens BS by 1, excess damage is lost. Detects Rapid Fire, Blast, Sustained Hits, Lethal Hits, Devastating Wounds, Anti-X, Torrent, Twin-linked, Lance, Heavy, Melta and Ignores Cover.',
    newGame: 'New game', confirmNew: 'Tap again to reset', gameReset: 'Game reset',
    acct: '☁️ Sync', acctOn: '☁️ Account', acctTitle: 'Sync lists',
    acctHelp: 'Sign in with the same account on each device and your lists will be the same on all of them. Without signing in, the app works the same but only with this device\'s lists.',
    email: 'Email', password: 'Password', login: 'Sign in', signup: 'Create account', forgot: 'Forgot password',
    needEmail: 'Enter your email', needEmailPw: 'Enter your email and a password of at least 6 characters', resetSent: 'Password reset email sent',
    loggedIn: 'Signed in', logout: 'Sign out', loggedOut: 'Signed out. Lists stay on this device.', syncNow: 'Sync now',
    loggedAs: e => `Signed in as <b>${e}</b>`, lastSync: d => `Last sync: ${d}`, never: 'never', syncing: 'Syncing…',
    syncDone: s => (s.pulled || s.pushed || s.removed) ? `Synced: ${s.pulled} down, ${s.pushed} up, ${s.removed} deleted` : 'All up to date',
    syncErr: 'Could not sync: ', footSync: e => `Lists synced with your account (${e}).`,
    'e.EMAIL_EXISTS': 'An account with that email already exists. Tap Sign in.', 'e.INVALID_LOGIN_CREDENTIALS': 'Wrong email or password', 'e.INVALID_PASSWORD': 'Wrong email or password',
    'e.EMAIL_NOT_FOUND': 'Wrong email or password', 'e.WEAK_PASSWORD': 'Password must be at least 6 characters', 'e.INVALID_EMAIL': 'Invalid email',
    'e.TOO_MANY_ATTEMPTS_TRY_LATER': 'Too many attempts; wait a bit', 'e.NETWORK': 'offline', 'e.ADMIN_ONLY_OPERATION': 'New account sign-up is disabled',
    'e.OPERATION_NOT_ALLOWED': 'Email sign-in is not enabled in Firebase', 'e.PASSWORD_LOGIN_DISABLED': 'Email sign-in is not enabled in Firebase', 'e.PERMISSION_DENIED': 'permission denied (check the Firestore rules)',
    'e.USER_DISABLED': 'Account disabled', 'e.TOKEN_EXPIRED': 'session expired; sign in again', 'e.INVALID_REFRESH_TOKEN': 'session expired; sign in again', 'e.UNAUTHENTICATED': 'session expired; sign in again',
    paste: '📋 Paste JSON', pasteTitle: 'Paste list', pasteHelp: 'Copy your list JSON (from New Recruit or the exported file), long-press the box and choose “Paste”.', pasteEmpty: 'Nothing to import', deleted: 'List deleted', importedToast: 'List imported', noDesc: 'No description.', close: 'Close',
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
  const id = listId(r.id, r.name);
  const list = loadIndex().filter(e => e.id !== id);
  list.unshift({ id, raw: text, importedAt: Date.now() });
  try { saveIndex(list); } catch { throw new Error(t('noSpace')); }
  dropCache(id);
  scheduleSync();
  return id;
}

// New Recruit mantiene el mismo id al duplicar una lista, así que el nombre también forma parte
// de la clave: misma lista y mismo nombre = se sustituye; nombre distinto = lista aparte.
function listId(nrId, name) {
  let h = 5381;
  for (const c of String(name || '')) h = ((h * 33) ^ c.codePointAt(0)) >>> 0;
  return `${nrId}~${h.toString(36)}`;
}
// Listas guardadas con la clave antigua (solo el id de New Recruit): se renombran a la nueva.
function migrateIds() {
  const list = loadIndex();
  if (!list.some(e => !e.id.includes('~'))) return;
  const tb = loadTombs();
  const out = [];
  for (const e of list) {
    if (e.id.includes('~')) { out.push(e); continue; }
    let name = '';
    try { name = JSON.parse(e.raw).roster?.name || ''; } catch { /* se deja igual */ }
    const id = listId(e.id, name);
    const game = localStorage.getItem(GKEY + e.id);
    if (game && !localStorage.getItem(GKEY + id)) localStorage.setItem(GKEY + id, game);
    localStorage.removeItem(GKEY + e.id);
    tb[e.id] = Date.now();
    if (!out.some(x => x.id === id) && !list.some(x => x.id === id)) out.push({ ...e, id, importedAt: Date.now() });
  }
  saveIndex(out); saveTombs(tb); cache.clear();
}

function deleteRoster(id) {
  removeLocal(id);
  const tb = loadTombs(); tb[id] = Date.now(); saveTombs(tb);
  scheduleSync();
}
function removeLocal(id) {
  saveIndex(loadIndex().filter(e => e.id !== id));
  localStorage.removeItem(GKEY + id);
  dropCache(id);
}

// ---------- Sincronización entre dispositivos (js/sync.js) ----------
const TKEY = 'cogitator.tombs'; // listas borradas aquí, pendientes de avisar a la nube
function loadTombs() { try { return JSON.parse(localStorage.getItem(TKEY) || '{}'); } catch { return {}; } }
const saveTombs = tb => localStorage.setItem(TKEY, JSON.stringify(tb));
const store = {
  list: () => loadIndex().map(e => ({ id: e.id, updated: e.importedAt || 0 })),
  tombs: loadTombs,
  raw: id => loadIndex().find(e => e.id === id)?.raw,
  put(id, raw, updated) {
    const list = loadIndex().filter(e => e.id !== id);
    list.push({ id, raw, importedAt: updated });
    list.sort((a, b) => b.importedAt - a.importedAt);
    saveIndex(list);
    dropCache(id);
  },
  remove: id => removeLocal(id),
  clearTomb(id) { const tb = loadTombs(); delete tb[id]; saveTombs(tb); },
};
const errMsg = e => { const k = 'e.' + (e?.code || ''); return UI[lang][k] ?? UI.es[k] ?? (e?.message || String(e)); };
async function runSync(manual = false) {
  if (!cloud.account()) return;
  if (manual) toast(t('syncing'), 10000);
  try {
    const s = await cloud.sync(store);
    if (s?.pulled && loadIndex().some(e => !e.id.includes('~'))) { migrateIds(); scheduleSync(); }
    if (s && (s.pulled || s.removed)) render();
    if (s && (manual || s.pulled || s.removed)) toast(t('syncDone', s));
  } catch (e) {
    if (manual || e.code !== 'NETWORK') toast(t('syncErr') + errMsg(e), 6000);
    if (!cloud.account()) render();
  }
  if (!$('#sheet').hidden && $('#sheet-body .acct')) showAccount();
}
let syncTimer;
function scheduleSync() { clearTimeout(syncTimer); syncTimer = setTimeout(() => runSync(), 1500); }

function showAccount() {
  const a = cloud.account();
  $('#sheet-title').textContent = t('acctTitle');
  $('#sheet-body').innerHTML = a ? `
    <div class="acct">
      <p>${t('loggedAs', esc(a.email))}</p>
      <p class="muted">${esc(t('lastSync', a.lastSync ? new Date(a.lastSync).toLocaleString(lang) : t('never')))}</p>
      <div class="acct-actions">
        <button type="button" class="btn primary" data-act="syncnow">${t('syncNow')}</button>
        <button type="button" class="btn" data-act="logout">${t('logout')}</button>
      </div>
    </div>` : `
    <form class="acct acct-form" data-form="login">
      <p class="muted">${t('acctHelp')}</p>
      <label>${t('email')}<input id="acct-email" type="email" autocomplete="username" autocapitalize="off" autocorrect="off" spellcheck="false"></label>
      <label>${t('password')}<input id="acct-pw" type="password" autocomplete="current-password"></label>
      <div class="acct-actions">
        <button type="submit" class="btn primary">${t('login')}</button>
        <button type="button" class="btn" data-act="signup">${t('signup')}</button>
      </div>
      <button type="button" class="linkish" data-act="forgot">${t('forgot')}</button>
    </form>`;
  $('#sheet .icon-btn')?.setAttribute('aria-label', t('close'));
  $('#sheet').hidden = false;
}
async function authAction(create) {
  const email = $('#acct-email')?.value.trim(); const pw = $('#acct-pw')?.value || '';
  if (!email || pw.length < 6) return toast(t('needEmailPw'));
  const btns = [...document.querySelectorAll('.acct-form button')];
  btns.forEach(b => { b.disabled = true; });
  try {
    await cloud.signIn(email, pw, create);
    closeSheet(); render(); toast(t('loggedIn'));
    runSync(true);
  } catch (e) {
    toast(errMsg(e), 6000);
    btns.forEach(b => { b.disabled = false; });
  }
}
async function forgotPassword() {
  const email = $('#acct-email')?.value.trim();
  if (!email) return toast(t('needEmail'));
  try { await cloud.resetPassword(email); toast(t('resetSent'), 5000); } catch (e) { toast(errMsg(e), 6000); }
}

// ---------- Estado de partida ----------
function getGame(rid) {
  let g;
  try { g = JSON.parse(localStorage.getItem(GKEY + rid)) || newGame(); } catch { g = newGame(); }
  return g;
}
function newGame(old = {}) { return { acted: {}, phase: old.phase || 'shoot', myDisp: old.myDisp, oppDisp: old.oppDisp, secMode: old.secMode }; }
function saveGame(rid, g) { localStorage.setItem(GKEY + rid, JSON.stringify(g)); }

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
          <button class="btn${cloud.account() ? ' synced' : ''}" data-act="account">${t(cloud.account() ? 'acctOn' : 'acct')}</button>
          <button class="btn" data-act="paste">${t('paste')}</button>
          <button class="btn primary" data-act="import">${t('import')}</button>
        </div>
      </header>
      ${list.length ? `<div class="roster-grid">${cards}</div>` : `
        <div class="empty">
          <div class="empty-icon">⚜</div>
          <h2>${t('emptyTitle')}</h2>
          <p>${t('emptyHelp')}</p>
          <div class="empty-actions">
            <button class="btn primary" data-act="import">${t('importBtn')}</button>
            <button class="btn" data-act="paste">${t('paste')}</button>
          </div>
        </div>`}
      <footer class="home-foot">${cloud.account() ? esc(t('footSync', cloud.account().email)) : t('foot')}</footer>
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
      const did = PHASES.filter(ph => acted(g, ph, u.id));
      const leads = u.leads.map(id => byId[id]?.label).filter(Boolean);
      return `
      <div class="ul-item ${rt.uid === u.id ? 'sel' : ''} ${did.includes(g.phase || 'shoot') ? 'acted' : ''}" data-nav="#/r/${attr(R.id)}/u/${attr(u.id)}">
        <div class="ul-row">
          <div class="ul-name">${esc(u.label)}${u.warlord ? ` <span class="tag gold">${t('wlTag')}</span>` : ''}</div>
          <div class="ul-pts">${did.length ? `<span class="ul-did">${did.map(ph => PH_ICON[ph]).join('')}</span>` : u.pts}</div>
        </div>
        <div class="ul-meta">
          ${u.modelCount > 1 ? `${u.modelCount} ${t('models')}` : ''}
          ${u.enhancements.length ? `<span class="tag">${esc(u.enhancements.map(e => e.name).join(', '))}</span>` : ''}
          ${leads.length ? `<span class="lead">↳ ${t('leadsShort')} ${esc(leads.join(', '))}</span>` : ''}
        </div>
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
        ${actChips(R, u, g)}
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

// ---------- Turno ----------
const PHASES = ['move', 'shoot', 'charge', 'fight'];
const PH_ICON = { move: '➜', shoot: '⌖', charge: '»', fight: '⚔' };
const acted = (g, ph, uid) => (g.acted?.[ph] || []).includes(uid);
// Una unidad y los líderes unidos a ella actúan juntos
function groupOf(R, u) {
  const ids = new Set([u.id, ...u.leads, ...u.ledBy]);
  for (const id of [...ids]) { const x = R.units.find(y => y.id === id); if (x) [...x.leads, ...x.ledBy].forEach(i => ids.add(i)); }
  return [...ids];
}
function canAct(u, ph) {
  if (ph === 'shoot') return u.ranged.length > 0;
  if (ph === 'fight') return u.melee.length > 0;
  return true;
}
function actChips(R, u, g) {
  return `<div class="act-row">${PHASES.map(ph => `<button class="act ${acted(g, ph, u.id) ? 'on' : ''}" data-act-ph="${ph}" data-uid="${attr(u.id)}">${PH_ICON[ph]} ${t('done.' + ph)}</button>`).join('')}</div>`;
}

function gameView(R, g, sub) {
  const base = `#/r/${attr(R.id)}/game`;
  const tabs = [['', t('gTurn')], ['strat', t('gStrat')], ['mission', t('gMission')], ['calc', t('gCalc')]];
  const nav = `<nav class="seg">${tabs.map(([k, l]) => `<button class="${(sub || '') === k ? 'on' : ''}" data-nav="${base}${k ? '/' + k : ''}">${l}</button>`).join('')}</nav>`;
  let body;
  if (sub === 'strat') body = stratView(R, g);
  else if (sub === 'calc') body = calcView(R);
  else if (sub === 'mission') body = `<div class="card-kicker sec">${t('primary')}</div>` + primaryBlock(R, g) + secondaryRef(g);
  else body = turnView(R, g);
  return `<div class="page"><h1 class="page-title">${t('tabGame')}</h1>${nav}${body}</div>`;
}

function turnView(R, g) {
  const ph = PHASES.includes(g.phase) ? g.phase : 'shoot';
  const units = R.units.filter(u => canAct(u, ph));
  // Un líder unido aparece dentro de su unidad, no por separado
  const shown = units.filter(u => !u.leads.some(id => units.find(x => x.id === id)));
  const pending = shown.filter(u => !acted(g, ph, u.id));
  const done = shown.filter(u => acted(g, ph, u.id));
  const byId = Object.fromEntries(R.units.map(u => [u.id, u]));
  const weapons = u => {
    const ids = groupOf(R, u).map(id => byId[id]).filter(Boolean);
    const list = ph === 'fight' ? ids.flatMap(x => x.melee) : ph === 'shoot' ? ids.flatMap(x => x.ranged) : [];
    const names = [...new Set(list.map(w => w.name.replace(/\s*\(.*\)$/, '')))];
    return names.length ? `<div class="tu-w">${esc(names.join(' · '))}</div>` : '';
  };
  const card = u => {
    const leaders = u.ledBy.map(id => byId[id]?.label).filter(Boolean);
    const st = u.profiles[0]?.stats || {};
    const get = k => st[k] ?? st[k[0] + k.slice(1).toLowerCase()] ?? '-';
    const inv = st.InSv && st.InSv !== 'None' && st.InSv !== '-' ? ` · ${t('sHead')[6]} ${esc(st.InSv)}` : '';
    const on = acted(g, ph, u.id);
    return `<div class="tunit ${on ? 'done' : ''}">
      <button class="tu-check" data-act-ph="${ph}" data-uid="${attr(u.id)}" aria-label="${attr(t('done.' + ph))}">${on ? '✓' : PH_ICON[ph]}</button>
      <div class="tu-body" data-nav="#/r/${attr(R.id)}/u/${attr(u.id)}">
        <div class="tu-name">${esc(u.label)}${leaders.length ? ` <span class="muted">+ ${esc(leaders.join(', '))}</span>` : ''}</div>
        <div class="tu-stats">M ${esc(get('M'))} · ${t('sHead')[1]} ${esc(get('T'))} · ${t('sHead')[2]} ${esc(get('SV'))}${inv} · ${t('sHead')[3]} ${esc(get('W'))} · ${t('sHead')[5]} ${esc(get('OC'))}</div>
        ${weapons(u)}
      </div>
    </div>`;
  };
  return `
    <div class="chips phase-pick">${PHASES.map(p => `<button class="chip-btn ${p === ph ? 'on' : ''}" data-phase="${p}">${PH_ICON[p]} ${t('ph.' + p)}</button>`).join('')}</div>
    <div class="card-kicker sec">${t('left.' + ph, pending.length, shown.length)}</div>
    <div class="tlist">${pending.map(card).join('') || `<p class="muted">${t('allDone')}</p>`}</div>
    ${done.length ? `<div class="card-kicker sec">${t('doneList')}</div><div class="tlist">${done.map(card).join('')}</div>` : ''}
    <div class="center"><button class="btn danger" data-act="newturn">${t('newTurn')}</button></div>
    <p class="note">${t('turnNote')}</p>`;
}

// ---------- Misión primaria (consulta) ----------
function myMission(R, g) {
  const mine = myDispositions(R);
  const me = mine.includes(g.myDisp) ? g.myDisp : (mine.includes(R.dispositionKey) ? R.dispositionKey : mine[0]);
  const opp = DISPOSITIONS.includes(g.oppDisp) ? g.oppDisp : null;
  return { mine, me, opp };
}
function myDispositions(R) {
  const own = [...new Set([R.dispositionKey, ...R.detachments.map(d => d.disposition)])].filter(d => DISPOSITIONS.includes(d));
  return own.length ? own : DISPOSITIONS;
}
function primaryBlock(R, g) {
  const { mine, me, opp } = myMission(R, g);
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


// ---------- Misiones secundarias (consulta) ----------
function secondaryRef(g) {
  const mode = g.secMode === 'F' ? 'F' : 'T';
  const active = (g.secActive || []).filter(k => SECONDARIES[k] && (mode === 'T' || FIXABLE.includes(k)));
  const keys = Object.keys(SECONDARIES).sort((a, b) => secondaryInfo(a, lang, mode).name.localeCompare(secondaryInfo(b, lang, mode).name, lang));
  const card = (k, open) => {
    const s = secondaryInfo(k, lang, mode);
    const on = active.includes(k);
    return `<details class="mission sec-ref ${on ? 'active' : ''}" ${open ? 'open' : ''}>
      <summary>
        <b>${esc(s.name)}</b>${lang !== 'en' ? `<small>${esc(k)}</small>` : ''}${FIXABLE.includes(k) ? `<span class="tag">${t('fixedOk')}</span>` : ''}
        <button class="pin ${on ? 'on' : ''}" data-secpin="${attr(k)}">${on ? '★ ' + t('activeLbl') : '☆ ' + t('markActive')}</button>
      </summary>
      ${s.drawn ? `<p class="m-pre"><b>${t('whenDrawn')}:</b> ${esc(s.drawn)}</p>` : ''}
      ${s.pre ? `<p class="m-pre">${esc(s.pre)}</p>` : ''}
      ${s.blocks.map(b => `<div class="m-when">${esc(b.when)}${b.max ? ` · ${t('max')} ${b.max} VP` : ''}</div>${b.rows.map(r => `<div class="m-row"><span class="vp">${esc(r.vp)}<small>VP</small></span><span>${esc(r.text)}</span></div>`).join('')}`).join('')}
      ${s.action ? `<div class="m-act"><b>${t('actLabel')}: ${esc(s.action.name)}</b><span>${esc(s.action.text)}</span></div>` : ''}
    </details>`;
  };
  return `
    <div class="card-kicker sec">${t('secondary')}</div>
    <div class="card primary">
      <div class="chips">
        <button class="chip-btn ${mode === 'T' ? 'on' : ''}" data-secmode="T">${t('tactical')}</button>
        <button class="chip-btn ${mode === 'F' ? 'on' : ''}" data-secmode="F">${t('fixed')}</button>
      </div>
      ${active.length ? `<div class="card-kicker">${t('activeNow')}</div>${active.map(k => card(k, true)).join('')}` : `<p class="muted">${t('secHint')}</p>`}
      <div class="card-kicker sec-all">${mode === 'F' ? t('fixedList') : t('allCards', keys.length)}</div>
      ${(mode === 'F' ? FIXABLE : keys).filter(k => !active.includes(k)).map(k => card(k, false)).join('')}
      <p class="note">${mode === 'F' ? t('fixedNote') : t('tacticalNote')}</p>
    </div>`;
}

// ---------- Estratagemas ----------
let stratPhase = 'all';
let stratTurn = 'me';
function stratView(R, g) {
  const keys = R.detachments.map(d => d.key || d.name);
  const all = stratagemsFor(keys);
  const phases = ['all', 'cmd', 'move', 'shoot', 'charge', 'fight'];
  const phs = s => [].concat(s.phase); // una estratagema puede valer en varias fases
  const list = all.filter(s => (stratPhase === 'all' || phs(s).includes(stratPhase) || phs(s).includes('any')) && (s.turn === 'any' || s.turn === stratTurn));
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
            <div class="strat-src">${s.source === 'core' ? t('coreStrat') : esc(detName(s.source))} · ${phs(s).map(p => t('ph.' + p)).join(' / ')}${s.turn !== 'any' ? ' · ' + (s.turn === 'me' ? t('myTurn') : t('oppTurn')) : ''}</div></div>
        </div>
        <p><b>${t('when')}:</b> ${esc(txt[0])}</p>
        <p><b>${t('effect')}:</b> ${esc(txt[1])}</p>
      </div>`;
    }).join('') || `<p class="muted">${t('noStrat')}</p>`}
    ${missing.length ? `<p class="note">${t('noDetStrat', missing.map(detName).join(', '))}</p>` : ''}
    <p class="note">${t('stratNote')}</p>`;
}

// ---------- Calculadora (por unidad) ----------
const calc = { uid: '', mode: 'shoot', lead: true, sel: null, focus: '', preset: 'marine', T: 4, Sv: 3, Inv: 0, W: 2, N: 5, FNP: 0, hitMod: 0, woundMod: 0, cover: false, half: false, charged: false, stationary: false, rrHit: 'none', rrWound: 'none', anti: {} };
const baseName = n => n.split(' - ')[0].replace(/\s*\(.*\)$/, '').trim();
// Armas de la unidad (y de su líder unido) para el modo elegido; índices alineados con el roster en inglés
function calcEntries(R, E, u) {
  const ids = calc.lead ? groupOf(R, u) : [u.id];
  const out = [];
  for (const id of ids) {
    const ui = R.units.findIndex(x => x.id === id); if (ui < 0) continue;
    const list = calc.mode === 'fight' ? 'melee' : 'ranged';
    R.units[ui][list].forEach((w, i) => out.push({ key: `${id}|${i}`, unit: R.units[ui], w, we: E.units[ui][list][i] }));
  }
  return out;
}
function defaultSel(entries) {
  const sel = {}; const seen = new Set();
  const isPistol = e => /Pistol|Close-Quarters/i.test(e.we.stats.Keywords || '');
  const hasNonPistol = id => entries.some(e => e.unit.id === id && !isPistol(e));
  for (const e of entries) {
    const g = e.unit.id + '|' + baseName(e.we.name);
    const pistol = calc.mode === 'shoot' && isPistol(e) && hasNonPistol(e.unit.id);
    const alt = seen.has(g); seen.add(g);
    sel[e.key] = { on: !pistol && !alt, n: e.w.count || 1 };
  }
  if (calc.focus && sel[calc.focus]) { for (const k in sel) sel[k].on = false; sel[calc.focus].on = true; }
  return sel;
}
function calcView(R) {
  const E = getRoster(R.id, 'en');
  const units = R.units.filter(u => u.ranged.length || u.melee.length).filter(u => !u.leads.length || !calc.lead);
  const all = R.units.filter(u => u.ranged.length || u.melee.length);
  if (!all.find(u => u.id === calc.uid)) calc.uid = units[0]?.id || all[0]?.id || '';
  const u = R.units.find(x => x.id === calc.uid);
  if (!u) return `<p class="muted">—</p>`;
  const entries = calcEntries(R, E, u);
  if (!calc.sel || !entries.every(e => calc.sel[e.key])) { calc.sel = defaultSel(entries); calc.focus = ''; }
  const active = entries.filter(e => calc.sel[e.key].on);
  const abilAll = active.map(e => weaponAbilities(e.we.stats.Keywords));
  const weapons = active.map((e, i) => ({
    A: e.we.stats.A, skill: parseInt(e.we.stats[calc.mode === 'fight' ? 'WS' : 'BS'], 10) || null,
    S: parseInt(e.we.stats.S, 10) || 0, AP: parseInt(e.we.stats.AP, 10) || 0, D: e.we.stats.D,
    abil: abilAll[i], models: calc.sel[e.key].n,
  }));
  const opts = { ...calc, target: { T: calc.T, Sv: calc.Sv, Inv: calc.Inv, W: calc.W, N: calc.N, FNP: calc.FNP } };
  if (calc.mode === 'fight') { opts.cover = false; opts.half = false; opts.stationary = false; }
  const r = simulateUnit(weapons, opts);
  // Cifra por arma: esa arma sola contra el objetivo intacto (en conjunto, el orden y el daño sobrante la falsearían)
  const solo = weapons.map(w => simulateUnit([w], opts, 2000));
  const any = k => abilAll.some(a => a[k] && (!Array.isArray(a[k]) || a[k].length));
  const antiKws = [...new Set(abilAll.flatMap(a => a.anti.map(x => x.kw)))];
  const num = (k, label, min, max, fmt = v => v) => `
    <div class="cstep"><span>${label}</span><div class="stepper sm">
      <button data-c="${k}" data-d="-1" data-min="${min}" data-max="${max}">−</button><div class="val">${fmt(calc[k])}</div><button data-c="${k}" data-d="1" data-min="${min}" data-max="${max}">＋</button>
    </div></div>`;
  const tog = (k, label, show = true) => show ? `<button class="chip-btn ${calc[k] ? 'on' : ''}" data-ct="${k}">${label}</button>` : '';
  const rr = (k, label) => `<div class="cstep"><span>${label}</span><div class="chips">${['none', 'ones', 'all'].map(v => `<button class="chip-btn ${calc[k] === v ? 'on' : ''}" data-cr="${k}" data-v="${v}">${t('rr.' + v)}</button>`).join('')}</div></div>`;
  const plus = v => (v && v < 7 ? v + '+' : '—');
  const pct = v => Math.round(v * 100) + '%';
  const f1 = v => (Math.round(v * 10) / 10).toLocaleString(lang);
  const skillH = calc.mode === 'fight' ? t('wHead')[3] : t('wHead')[2];
  const multiUnit = new Set(entries.map(e => e.unit.id)).size > 1;
  let ai = 0;
  const rows = entries.map(e => {
    const s = calc.sel[e.key]; const p = s.on ? solo[ai++] : null;
    const st = e.w.stats;
    return `<div class="cw ${s.on ? 'on' : ''}">
      <button class="cw-tog" data-cw="${attr(e.key)}">${s.on ? '✓' : ''}</button>
      <div class="cw-body">
        <div class="cw-name">${esc(e.w.name)}${multiUnit ? ` <span class="muted">· ${esc(e.unit.label)}</span>` : ''}</div>
        <div class="cw-stats">A ${esc(st.A)} · ${skillH} ${esc(st[calc.mode === 'fight' ? 'WS' : 'BS'])} · ${t('wHead')[4]} ${esc(st.S)} · ${t('wHead')[5]} ${esc(st.AP)} · D ${esc(st.D)}${st.Keywords && st.Keywords !== 'None' ? ` · <span class="muted">${esc(st.Keywords)}</span>` : ''}</div>
      </div>
      <div class="stepper sm"><button data-cn="${attr(e.key)}" data-d="-1">−</button><div class="val">${s.n}</div><button data-cn="${attr(e.key)}" data-d="1">＋</button></div>
      <div class="cw-res">${p ? `<b>${f1(p.dmg)}</b><small>${t('rDmgSolo')}</small>` : ''}</div>
    </div>`;
  }).join('');
  return `
    <div class="card calc">
      <div class="card-kicker">${t('attacker')}</div>
      <select data-cs="uid">${all.map(x => `<option value="${attr(x.id)}" ${x.id === calc.uid ? 'selected' : ''}>${esc(x.label)}${x.ledBy.length && calc.lead ? ' + ' + esc(x.ledBy.map(id => R.units.find(y => y.id === id)?.label).join(', ')) : ''}</option>`).join('')}</select>
      <div class="chips">
        <button class="chip-btn ${calc.mode === 'shoot' ? 'on' : ''}" data-cm="shoot">⌖ ${t('ph.shoot')}</button>
        <button class="chip-btn ${calc.mode === 'fight' ? 'on' : ''}" data-cm="fight">⚔ ${t('ph.fight')}</button>
        ${u.ledBy.length || u.leads.length ? tog('lead', t('cLead')) : ''}
      </div>
      <div class="cw-head"><span>${t('cWeapons')}</span><span>${t('cModels')}</span></div>
      <div class="cw-list">${rows || `<p class="muted">${t('cNoWeapons')}</p>`}</div>
      <div class="chips">
        ${tog('half', t('cHalf'), calc.mode === 'shoot' && (any('rapid') || any('melta')))}
        ${tog('stationary', t('cStationary'), calc.mode === 'shoot' && any('heavy'))}
        ${tog('charged', t('cCharged'), any('lance'))}
        ${tog('cover', t('cCover'), calc.mode === 'shoot')}
      </div>
      ${num('hitMod', t('cHitMod'), -1, 1, v => (v > 0 ? '+' + v : v))}
      ${num('woundMod', t('cWoundMod'), -1, 1, v => (v > 0 ? '+' + v : v))}
      ${rr('rrHit', t('cRrHit'))}
      ${rr('rrWound', t('cRrWound'))}
    </div>
    <div class="card calc">
      <div class="card-kicker">${t('target')}</div>
      <div class="chips">${TARGETS.map(p => `<button class="chip-btn ${calc.preset === p.id ? 'on' : ''}" data-cp="${p.id}">${esc(p[lang === 'es' ? 'es' : 'en'])}</button>`).join('')}</div>
      <div class="cgrid">
        ${num('T', t('sHead')[1], 1, 20)}${num('Sv', t('sHead')[2], 2, 7, plus)}${num('Inv', t('sHead')[6], 0, 6, plus)}
        ${num('W', t('sHead')[3], 1, 40)}${num('N', t('cModelsT'), 1, 40)}${num('FNP', t('cFnp'), 0, 6, plus)}
      </div>
      ${antiKws.length ? `<div class="chips">${antiKws.map(kw => `<button class="chip-btn ${calc.anti[kw] ? 'on' : ''}" data-ca="${attr(kw)}">${t('cIsKw', kw)}</button>`).join('')}</div>` : ''}
    </div>
    <div class="card calc res">
      <div class="card-kicker">${t('expected')} · ${esc(u.label)}</div>
      <div class="res-grid">
        <div><span>${t('rAttacks')}</span><b>${f1(r.attacks)}</b></div>
        <div><span>${t('rHits')}</span><b>${f1(r.hits)}</b></div>
        <div><span>${t('rWounds')}</span><b>${f1(r.wounds)}</b></div>
        <div><span>${t('rUnsaved')}</span><b>${f1(r.unsaved)}</b></div>
        <div><span>${t('rDmg')}</span><b>${f1(r.dmg)}</b></div>
        <div><span>${t('rKills')}</span><b>${f1(r.kills)}</b><small>/ ${calc.N} · ${t('rWipe')} ${pct(r.wipe)}</small></div>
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

document.addEventListener('click', e => {
  const el = e.target.closest('[data-close],[data-rule],[data-act-ph],[data-phase],[data-disp],[data-sf],[data-secpin],[data-secmode],[data-c],[data-ct],[data-cr],[data-cp],[data-ca],[data-cw],[data-cn],[data-cm],[data-calc],[data-del],[data-act],[data-lang],[data-nav]');
  if (!el) return;
  const rt = route();

  if (el.dataset.close !== undefined) return closeSheet();

  if (el.dataset.lang) { e.stopPropagation(); return setLang(el.dataset.lang); }

  if (el.dataset.rule) {
    e.stopPropagation();
    return openRule(getRoster(rt.rid), el.dataset.rule, el.dataset.label);
  }

  if (el.dataset.actPh) {
    e.stopPropagation();
    const R = getRoster(rt.rid); const g = getGame(R.id); const ph = el.dataset.actPh;
    const u = R.units.find(x => x.id === el.dataset.uid);
    g.acted ||= {}; const set = new Set(g.acted[ph] || []);
    const on = !set.has(u.id);
    for (const id of groupOf(R, u)) on ? set.add(id) : set.delete(id);
    g.acted[ph] = [...set];
    if (navigator.vibrate) navigator.vibrate(10);
    saveGame(R.id, g); return render();
  }

  if (el.dataset.phase) {
    const R = getRoster(rt.rid); const g = getGame(R.id); g.phase = el.dataset.phase; saveGame(R.id, g); return render();
  }

  if (el.dataset.secpin || el.dataset.secmode) {
    e.preventDefault(); e.stopPropagation();
    const g = getGame(rt.rid);
    if (el.dataset.secmode) g.secMode = el.dataset.secmode;
    else { const k = el.dataset.secpin; const a = new Set(g.secActive || []); a.has(k) ? a.delete(k) : a.add(k); g.secActive = [...a]; }
    saveGame(rt.rid, g); return render();
  }

  if (el.dataset.sf) {
    if (el.dataset.sf === 'turn') stratTurn = el.dataset.v; else stratPhase = el.dataset.v;
    return render();
  }

  if (el.dataset.c) {
    const k = el.dataset.c; const min = +el.dataset.min; const max = +el.dataset.max;
    let v = calc[k] + +el.dataset.d;
    if (k === 'Inv' || k === 'FNP') { if (v === 1) v = el.dataset.d > 0 ? 2 : 0; }
    calc[k] = Math.max(min, Math.min(max, v));
    if (['T', 'Sv', 'Inv', 'W', 'N', 'FNP'].includes(k)) calc.preset = '';
    return render();
  }
  if (el.dataset.ct) { calc[el.dataset.ct] = !calc[el.dataset.ct]; if (el.dataset.ct === 'lead') calc.sel = null; return render(); }
  if (el.dataset.cr) { calc[el.dataset.cr] = el.dataset.v; return render(); }
  if (el.dataset.ca) { calc.anti[el.dataset.ca] = !calc.anti[el.dataset.ca]; return render(); }
  if (el.dataset.cp) {
    const p = TARGETS.find(x => x.id === el.dataset.cp);
    Object.assign(calc, { preset: p.id, T: p.T, Sv: p.Sv, Inv: p.Inv, W: p.W, N: p.N, FNP: 0 });
    calc.anti = Object.fromEntries(p.kw.map(k => [k, true]));
    return render();
  }
  if (el.dataset.cw) { calc.sel[el.dataset.cw].on = !calc.sel[el.dataset.cw].on; return render(); }
  if (el.dataset.cn) { const x = calc.sel[el.dataset.cn]; x.n = Math.max(1, x.n + +el.dataset.d); x.on = true; return render(); }
  if (el.dataset.cm) { calc.mode = el.dataset.cm; calc.sel = null; return render(); }
  if (el.dataset.calc) {
    e.stopPropagation();
    // Desde una ficha: esa unidad, en el modo del arma, con solo esa arma marcada
    const [uid, wi] = el.dataset.calc.split('|');
    const R = getRoster(rt.rid); const u = R.units.find(x => x.id === uid);
    const owner = calc.lead && u.leads.length ? R.units.find(x => x.id === u.leads[0]) || u : u;
    Object.assign(calc, { uid: owner.id, mode: wi[0] === 'm' ? 'fight' : 'shoot', sel: null, focus: `${uid}|${wi.slice(1)}` });
    return go(`#/r/${encodeURIComponent(rt.rid)}/game/calc`);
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
  if (el.dataset.act === 'paste') return pasteFromClipboard();
  if (el.dataset.act === 'pasteimport') return importPasted($('#paste-box').value);
  if (el.dataset.act === 'account') return showAccount();
  if (el.dataset.act === 'signup') return authAction(true);
  if (el.dataset.act === 'forgot') return forgotPassword();
  if (el.dataset.act === 'syncnow') return runSync(true);
  if (el.dataset.act === 'logout') { cloud.signOut(); closeSheet(); render(); return toast(t('loggedOut')); }

  if (el.dataset.act === 'newturn') {
    const g = getGame(rt.rid); g.acted = {}; saveGame(rt.rid, g); toast(t('turnReset')); return render();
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
    calc.sel = null;
    return render();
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
document.addEventListener('submit', e => {
  if (e.target.matches('[data-form="login"]')) { e.preventDefault(); authAction(false); }
});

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

// Importar pegando el JSON: primero se intenta leer el portapapeles; si no se puede, caja de texto
function importPasted(text) {
  if (!text || !text.trim()) return toast(t('pasteEmpty'));
  try {
    const id = importText(text.trim());
    closeSheet();
    toast(t('importedToast'));
    go('#/r/' + encodeURIComponent(id) + '/army');
  } catch (err) {
    toast(err.message, 5000);
  }
}
async function pasteFromClipboard() {
  let text = '';
  try { text = await navigator.clipboard.readText(); } catch { /* sin permiso o no soportado */ }
  if (text && /^\s*[{[]/.test(text)) return importPasted(text);
  $('#sheet-title').textContent = t('pasteTitle');
  $('#sheet-body').innerHTML = `
    <p class="muted">${t('pasteHelp')}</p>
    <textarea id="paste-box" class="paste-box" placeholder='{"roster": …}' autocapitalize="off" autocorrect="off" spellcheck="false"></textarea>
    <div class="center"><button class="btn primary" data-act="pasteimport">${t('importBtn')}</button></div>`;
  $('#sheet .icon-btn')?.setAttribute('aria-label', t('close'));
  $('#sheet').hidden = false;
  setTimeout(() => $('#paste-box')?.focus(), 50);
}

window.addEventListener('hashchange', () => { closeSheet(); render(); });

document.documentElement.lang = lang;
await loadDict(lang);
migrateIds();
render();
runSync();
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') runSync(); });
window.addEventListener('online', () => runSync());

if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
