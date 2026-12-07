// Traduce una lista ya parseada usando el diccionario (i18n/<lang>.json).
// Los nombres se traducen por piezas para cubrir combinaciones como
// "Tanith Ghost w/ Bragg's autocannon" o "Plasma gun - supercharge (Tempestor Prime)".

const PARAM = /^(.*?\S)(\s+(?:\d+\+?|D\d+(?:\+\d+)?|\d+"|X\+?|X"))$/;
const NUMERIC = /^[\d"\s.+\-–DdXx/]*(mm)?$/;
const PROPER = /^(Death|Lord|Ibram|Tempestor|Taurox|Shadowsword|Rogal|Sentinel|Gaunt|Konstantin|Sol|Kasrkin)\b/;
// "Soldado de choque con Rifle de plasma" -> "... con rifle de plasma"
const lowerFirst = v => (/^[A-ZÁÉÍÓÚÑ][a-záéíóúñ]/.test(v) && !PROPER.test(v) ? v[0].toLowerCase() + v.slice(1) : v);

export function makeTranslator(dict) {
  const names = dict.names || {};
  const texts = dict.texts || {};
  const lower = new Map(Object.entries(names).map(([k, v]) => [k.toLowerCase(), v]));
  const missingNames = new Set();
  const missingTexts = new Set();
  const look = s => names[s] ?? lower.get(s.toLowerCase());

  function name(s) {
    if (s == null) return s;
    const t = String(s).trim();
    if (!t || NUMERIC.test(t)) return s;
    const v = look(t);
    if (v != null) return v;
    let m;
    if ((m = t.match(/^Damaged:\s*(.+?)\s+Wounds Remaining$/i))) return `Dañado: ${m[1]} heridas restantes`;
    if ((m = t.match(/^Anti-(.+?)\s+(\d\+)$/i))) return `Anti-${name(m[1])} ${m[2]}`;
    if ((m = t.match(/^(.*\S)\s*\((.+)\)$/))) return `${name(m[1])} (${name(m[2])})`;
    if (t.includes(' w/ ')) return t.split(' w/ ').map((x, i) => (i ? lowerFirst(name(x)) : name(x))).join(' con ');
    if (t.includes(' and ')) return t.split(' and ').map((x, i) => (i ? lowerFirst(name(x)) : name(x))).join(' y ');
    if (t.includes(' - ')) return t.split(' - ').map(name).join(' - ');
    if ((m = t.match(/^(\d+)\s+(.+)$/))) return `${m[1]} ${name(m[2])}`;
    if ((m = t.match(PARAM)) && look(m[1]) != null) return look(m[1]) + m[2];
    missingNames.add(t);
    return s;
  }

  function text(s) {
    if (!s) return s;
    const v = texts[s] ?? texts[s.trim()];
    if (v != null) return v;
    missingTexts.add(s);
    return s;
  }

  const list = s => (s || '').split(',').map(x => x.trim()).filter(Boolean).map(name).join(', ');

  function roster(src) {
    missingNames.clear();
    missingTexts.clear();
    const R = structuredClone(src);
    R.battleSize = list(R.battleSize);
    R.disposition = list(R.disposition);
    R.detachments = R.detachments.map(d => ({ ...d, name: name(d.name), rules: d.rules.map(r => ({ name: name(r.name), text: text(r.text) })) }));
    R.other = R.other.map(o => ({ name: name(o.name), value: list(o.value) }));
    R.glossary = Object.fromEntries(Object.entries(R.glossary).map(([k, v]) => [name(k), text(v)]));
    const weapon = w => ({
      ...w,
      name: name(w.name),
      stats: {
        ...w.stats,
        Keywords: list(w.stats.Keywords === 'None' ? '' : w.stats.Keywords),
        Range: name(w.stats.Range),
      },
    });
    const ability = a => ({ name: name(a.name), text: text(a.text) });
    for (const u of R.units) {
      const suffix = u.label.slice(u.name.length);
      u.name = name(u.name);
      u.label = u.name + suffix;
      u.keywords = u.keywords.map(name);
      u.factionKeywords = u.factionKeywords.map(name);
      u.profiles = u.profiles.map(p => ({ ...p, name: name(p.name), stats: { ...p.stats, Base: name(p.stats.Base) } }));
      u.models = u.models.map(m => ({ ...m, name: name(m.name) }));
      u.ranged = u.ranged.map(weapon);
      u.melee = u.melee.map(weapon);
      u.abilities = u.abilities.map(ability);
      u.wargear = u.wargear.map(ability);
      u.rules = u.rules.map(name);
      u.orders = u.orders.map(text);
      u.transport = u.transport.map(text);
      u.composition = text(u.composition);
      u.enhancements = u.enhancements.map(e => ({ ...e, name: name(e.name), text: text(e.text) }));
    }
    R.missing = { names: [...missingNames], texts: [...missingTexts] };
    return R;
  }

  return { name, text, roster };
}
