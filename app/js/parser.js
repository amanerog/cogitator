// Parser del export JSON de New Recruit (formato roster de BattleScribe en JSON).
// Convierte el árbol de "selections" en un modelo plano y cómodo de pintar.

const PTS = 'pts';

const costOf = (s, name = PTS) =>
  (s.costs || []).filter(c => c.name === name).reduce((a, c) => a + (Number(c.value) || 0), 0);

const totalCost = (s, name = PTS) =>
  costOf(s, name) + (s.selections || []).reduce((a, c) => a + totalCost(c, name), 0);

const chars = p => Object.fromEntries((p.characteristics || []).map(c => [c.name, (c.$text ?? '').toString().trim()]));

const hasUnitProfile = s =>
  (s.profiles || []).some(p => p.typeName === 'Unit') || (s.selections || []).some(hasUnitProfile);

function collectRules(s, glossary) {
  for (const r of s.rules || []) {
    if (r.name && r.description && !glossary[r.name]) glossary[r.name] = r.description;
  }
  for (const c of s.selections || []) collectRules(c, glossary);
}

function parseConfig(sel, cfg) {
  const kids = sel.selections || [];
  switch (sel.name) {
    case 'Battle Size':
      cfg.battleSize = kids.map(k => k.name).join(', ');
      break;
    case 'Detachment':
      for (const k of kids) {
        cfg.detachments.push({
          key: k.name,
          name: k.name,
          cost: costOf(k, 'Detachment Points'),
          // En 11ª cada destacamento trae su disposición de fuerzas como categoría.
          disposition: (k.categories || []).map(c => c.name).find(n => n !== 'Configuration') || '',
          rules: (k.rules || []).map(r => ({ name: r.name, text: r.description || '' })),
        });
      }
      break;
    case 'Force Disposition':
      cfg.disposition = kids.map(k => k.name).join(', ');
      cfg.dispositionKey = kids[0]?.name || '';
      break;
    case 'Show/Hide Options':
      break;
    default:
      if (kids.length) cfg.other.push({ name: sel.name, value: kids.map(k => k.name).join(', ') });
  }
}

function addCounted(list, key, item, n) {
  const found = list.find(x => x.key === key);
  if (found) found.count += n;
  else list.push({ ...item, key, count: n });
}

function parseUnit(sel, factionName) {
  const u = {
    id: sel.id,
    name: sel.name,
    faction: factionName,
    pts: totalCost(sel),
    keywords: [],
    factionKeywords: [],
    profiles: [],      // perfiles de miniatura (M, T, Sv...)
    models: [],        // composición: {name, count, wounds}
    ranged: [],
    melee: [],
    abilities: [],     // habilidades de la ficha
    wargear: [],       // habilidades de equipo
    rules: [],         // reglas básicas / de facción a nivel unidad
    orders: [],
    transport: [],
    composition: null,
    enhancements: [],
    warlord: false,
    leads: (sel.associations || []).filter(a => a.name === 'Leading').map(a => a.to),
    ledBy: [],
    damaged: null,
  };

  for (const c of sel.categories || []) {
    if (c.name.startsWith('Faction: ')) u.factionKeywords.push(c.name.slice(9));
    else u.keywords.push(c.name);
  }

  const seenRule = new Set();

  const walk = (s, modelName, depth) => {
    const n = s.number || 1;
    // Los hijos de una selección ya traen el número total (p.ej. 6 soldados -> 6 rifles).
    if (s.type === 'model') {
      const up = (s.profiles || []).find(p => p.typeName === 'Unit');
      u.models.push({ name: s.name, count: n, wounds: up ? parseInt(chars(up).W, 10) || 1 : null });
      modelName = s.name;
    }
    let enhNode = false;
    if (s.type === 'upgrade' && depth > 0) {
      const pts = costOf(s);
      const isEnh = costOf(s, 'Enhancements') > 0;
      if (s.name === 'Warlord') u.warlord = true;
      else if (isEnh || pts > 0) {
        enhNode = true;
        const ab = (s.profiles || []).find(p => p.typeName === 'Abilities');
        u.enhancements.push({ name: s.name, pts, text: ab ? chars(ab).Description || '' : '' });
      }
    }

    for (const p of s.profiles || []) {
      const ch = chars(p);
      const key = p.name + '|' + JSON.stringify(ch);
      switch (p.typeName) {
        case 'Unit':
          addCounted(u.profiles, key, { name: p.name, stats: ch }, n);
          break;
        case 'Ranged Weapons':
          addCounted(u.ranged, key, { name: p.name.replace(/^➤\s*/, ''), sub: p.name.startsWith('➤'), stats: ch }, n);
          break;
        case 'Melee Weapons':
          addCounted(u.melee, key, { name: p.name.replace(/^➤\s*/, ''), sub: p.name.startsWith('➤'), stats: ch }, n);
          break;
        case 'Abilities': {
          const text = ch.Description || Object.values(ch).join('\n');
          if (p.name === 'Unit Composition') { u.composition = text; break; }
          if (enhNode) break;
          const target = s === sel || s.type === 'model' ? u.abilities : u.wargear;
          if (!target.some(a => a.name === p.name)) target.push({ name: p.name, text });
          const m = p.name.match(/Damaged:\s*(\d+)\s*-\s*(\d+)/i);
          if (m) u.damaged = { from: +m[1], to: +m[2] };
          break;
        }
        case 'Orders':
          u.orders.push(Object.values(ch).join('\n'));
          break;
        case 'Transport':
          u.transport.push(Object.values(ch).join('\n'));
          break;
        default:
          u.abilities.push({ name: `${p.name} (${p.typeName})`, text: Object.entries(ch).map(([k, v]) => `**${k}:** ${v}`).join('\n') });
      }
    }

    // Reglas a nivel de unidad/miniatura (no de arma): Lone Operative, Leader, Voice of Command...
    if (s === sel || s.type === 'model') {
      for (const r of s.rules || []) {
        if (!seenRule.has(r.name)) { seenRule.add(r.name); u.rules.push(r.name); }
      }
    }
    for (const c of s.selections || []) walk(c, modelName, depth + 1);
  };
  walk(sel, null, 0);

  // Una unidad de una sola miniatura (type: model) cuenta como 1.
  if (!u.models.length) u.models.push({ name: sel.name, count: 1, wounds: u.profiles[0] ? parseInt(u.profiles[0].stats.W, 10) || 1 : 1 });
  u.role = roleOf(u);
  u.modelCount = u.models.reduce((a, m) => a + m.count, 0);
  // Completa heridas de miniaturas sin perfil propio con el primer perfil disponible.
  for (const m of u.models) if (m.wounds == null) m.wounds = u.profiles[0] ? parseInt(u.profiles[0].stats.W, 10) || 1 : 1;
  return u;
}

export function roleOf(u) {
  const k = new Set(u.keywords);
  if (k.has('Epic Hero') || k.has('Character')) return 'characters';
  if (k.has('Battleline')) return 'battleline';
  if (k.has('Dedicated Transport')) return 'transports';
  if (k.has('Fortification')) return 'fortifications';
  return 'other';
}
export const ROLE_ORDER = ['characters', 'battleline', 'transports', 'other', 'fortifications'];

export function parseRoster(json) {
  const r = json && json.roster;
  if (!r || !Array.isArray(r.forces)) {
    throw new Error('El archivo no parece un export JSON de New Recruit (falta "roster.forces").');
  }
  const glossary = {};
  const cfg = { battleSize: '', disposition: '', dispositionKey: '', detachments: [], other: [] };
  const units = [];
  const factions = [];

  const visitForce = f => {
    if (f.catalogueName && !factions.includes(f.catalogueName)) factions.push(f.catalogueName);
    for (const s of f.selections || []) {
      collectRules(s, glossary);
      if (s.type === 'upgrade' && !hasUnitProfile(s)) parseConfig(s, cfg);
      else units.push(parseUnit(s, f.catalogueName));
    }
    for (const sub of f.forces || []) visitForce(sub);
  };
  r.forces.forEach(visitForce);

  // Líderes: marcar en el guardaespaldas quién lo lidera.
  const byId = Object.fromEntries(units.map(u => [u.id, u]));
  for (const u of units) for (const t of u.leads) if (byId[t]) byId[t].ledBy.push(u.id);

  // Etiquetas para unidades repetidas (Taurox #1, Taurox #2).
  const counts = {};
  for (const u of units) counts[u.name] = (counts[u.name] || 0) + 1;
  const idx = {};
  for (const u of units) {
    u.label = counts[u.name] > 1 ? `${u.name} #${(idx[u.name] = (idx[u.name] || 0) + 1)}` : u.name;
  }

  const pts = (r.costs || []).find(c => c.name === PTS);
  const limit = (r.costLimits || []).find(c => c.name === PTS);
  return {
    id: r.id || String(Date.now()),
    name: r.name || 'Lista sin nombre',
    gameSystem: r.gameSystemName || '',
    generatedBy: r.generatedBy || '',
    factions,
    points: pts ? pts.value : units.reduce((a, u) => a + u.pts, 0),
    limit: limit ? limit.value : null,
    ...cfg,
    units,
    glossary,
  };
}

// Busca la regla que corresponde a una palabra clave de arma ("Rapid Fire 3" -> "Rapid Fire").
export function ruleFor(glossary, kw) {
  kw = (kw || '').trim();
  if (!kw || /^(none|-)$/i.test(kw)) return null;
  if (glossary[kw]) return kw;
  const low = kw.toLowerCase();
  let best = null;
  for (const name of Object.keys(glossary)) {
    if (low.startsWith(name.toLowerCase()) && (!best || name.length > best.length)) best = name;
  }
  return best;
}

export const splitKeywords = s => (s || '').split(',').map(x => x.trim()).filter(x => x && !/^(none|-)$/i.test(x));
