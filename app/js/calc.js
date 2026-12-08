// Calculadora de ataques (secuencia de ataque de 11ª), por simulación Monte Carlo.
// Usa el perfil en inglés del arma (habilidades sin traducir) para detectar reglas.

const d6 = () => 1 + Math.floor(Math.random() * 6);

// "D6+3", "2D3", "3", "D3" -> función que tira el valor
export function dice(expr) {
  const s = String(expr || '0').replace(/\s/g, '').toUpperCase();
  const m = s.match(/^(\d*)D(\d+)(?:\+(\d+))?$/);
  if (m) {
    const n = +(m[1] || 1); const f = +m[2]; const add = +(m[3] || 0);
    return () => { let t = add; for (let i = 0; i < n; i++) t += 1 + Math.floor(Math.random() * f); return t; };
  }
  const v = parseInt(s, 10) || 0;
  return () => v;
}
export const diceAvg = expr => {
  const s = String(expr || '0').replace(/\s/g, '').toUpperCase();
  const m = s.match(/^(\d*)D(\d+)(?:\+(\d+))?$/);
  return m ? +(m[1] || 1) * (+m[2] + 1) / 2 + +(m[3] || 0) : parseInt(s, 10) || 0;
};

// Habilidades del arma a partir de su lista de palabras clave (en inglés)
export function weaponAbilities(kw) {
  const list = String(kw || '').split(',').map(x => x.trim()).filter(x => x && !/^(none|-)$/i.test(x));
  const a = { rapid: 0, blast: 0, sustained: '', lethal: false, dev: false, torrent: false, twin: false, lance: false, heavy: false, ignoresCover: false, melta: 0, anti: [], list };
  for (const k of list) {
    let m;
    if ((m = k.match(/^Rapid Fire\s+(\S+)/i))) a.rapid = m[1];
    else if ((m = k.match(/^Blast(?:\s+(\d+))?$/i))) a.blast = +(m[1] || 1);
    else if ((m = k.match(/^Sustained Hits\s+(\S+)/i))) a.sustained = m[1];
    else if (/^Lethal Hits/i.test(k)) a.lethal = true;
    else if (/^Devastating Wounds/i.test(k)) a.dev = true;
    else if (/^Torrent/i.test(k)) a.torrent = true;
    else if (/^Twin[- ]linked/i.test(k)) a.twin = true;
    else if (/^Lance/i.test(k)) a.lance = true;
    else if (/^Heavy/i.test(k)) a.heavy = true;
    else if (/^Ignores Cover/i.test(k)) a.ignoresCover = true;
    else if ((m = k.match(/^Melta\s+(\S+)/i))) a.melta = m[1];
    else if ((m = k.match(/^Anti-(.+?)\s+(\d)\+$/i))) a.anti.push({ kw: m[1], on: +m[2] });
  }
  return a;
}

export function woundNeed(S, T) {
  if (S >= 2 * T) return 2;
  if (S > T) return 3;
  if (S === T) return 4;
  if (2 * S <= T) return 6;
  return 5;
}
const clamp1 = v => Math.max(-1, Math.min(1, v));

/*
 w: { A, skill, S, AP, D, abil }   skill = 2..6 (BS/WS), null si Torrent
 o: { models, target:{T,Sv,Inv,W,N,FNP}, hitMod, woundMod, cover, half, charged, stationary,
      rrHit:'none'|'ones'|'all', rrWound:'none'|'ones'|'all', anti:{kw:true}, critHit:6, lethalOff }
*/
export function simulate(w, o, iters = 6000) {
  const A = dice(w.A); const D = dice(w.D);
  const meltaAdd = o.half && w.abil.melta ? dice(w.abil.melta) : () => 0;
  const sus = w.abil.sustained ? dice(w.abil.sustained) : null;
  const rapid = o.half && w.abil.rapid ? dice(w.abil.rapid) : null;
  const t = o.target;
  const need = Math.min(7, (w.skill || 7) + (o.cover && !w.abil.ignoresCover ? 1 : 0));
  const hitMod = clamp1(o.hitMod + (w.abil.heavy && o.stationary ? 1 : 0));
  const woundMod = clamp1(o.woundMod + (w.abil.lance && o.charged ? 1 : 0));
  const wNeed = woundNeed(w.S, t.T);
  let critW = 6;
  for (const an of w.abil.anti) if (o.anti?.[an.kw]) critW = Math.min(critW, an.on);
  const rrWound = w.abil.twin ? 'all' : o.rrWound;
  const save = Math.max(2, t.Sv - w.AP); // tirada necesaria con FP (1 siempre falla)
  const useInv = t.Inv && t.Inv < save;
  const saveNeed = useInv ? t.Inv : save;
  const critHit = o.critHit || 6;

  const tot = { hits: 0, wounds: 0, unsaved: 0, dmg: 0, kills: 0, wipe: 0 };
  for (let it = 0; it < iters; it++) {
    // Dados de ataque
    let n = 0;
    for (let m = 0; m < o.models; m++) {
      n += A();
      if (rapid) n += rapid();
      if (w.abil.blast) n += w.abil.blast * Math.floor(t.N / 5);
    }
    // Impactar
    let hits = 0; let auto = 0;
    for (let i = 0; i < n; i++) {
      if (w.abil.torrent) { hits++; continue; }
      const roll = () => { const r = d6(); return { r, ok: r !== 1 && (r >= critHit || r + hitMod >= need), crit: r >= critHit }; };
      let h = roll();
      if (!h.ok && (o.rrHit === 'all' || (o.rrHit === 'ones' && h.r === 1))) h = roll();
      if (!h.ok) continue;
      if (h.crit && w.abil.lethal && !o.lethalOff) auto++; else hits++;
      if (h.crit && sus) hits += sus();
    }
    // Herir
    let wounds = auto; let devs = 0;
    for (let i = 0; i < hits; i++) {
      const roll = () => { const r = d6(); const crit = r >= critW; return { r, crit, ok: r !== 1 && (crit || r + woundMod >= wNeed) }; };
      let h = roll();
      if (!h.ok && (rrWound === 'all' || (rrWound === 'ones' && h.r === 1))) h = roll();
      if (!h.ok) continue;
      if (h.crit && w.abil.dev) devs++; else wounds++;
    }
    // Salvar e infligir daño (miniatura a miniatura; el daño sobrante se pierde)
    let models = t.N; let cur = t.W; let dmg = 0; let kills = 0; let unsaved = 0;
    const lose = amount => {
      let lost = 0;
      for (let k = 0; k < amount; k++) if (!(t.FNP && d6() >= t.FNP)) lost++;
      const done = Math.min(lost, cur);
      cur -= done; dmg += done;
      if (cur <= 0) { kills++; models--; cur = t.W; }
    };
    for (let i = 0; i < wounds && models > 0; i++) {
      const r = d6();
      if (r !== 1 && r >= saveNeed) continue;
      unsaved++;
      lose(D() + meltaAdd());
    }
    // Heridas devastadoras: mortales tras el daño normal, como máximo 1 miniatura por crítico
    for (let i = 0; i < devs && models > 0; i++) { unsaved++; lose(D() + meltaAdd()); }
    tot.hits += hits + auto; tot.wounds += wounds + devs; tot.unsaved += unsaved; tot.dmg += dmg; tot.kills += kills;
    if (models <= 0) tot.wipe++;
  }
  const f = v => v / iters;
  return { hits: f(tot.hits), wounds: f(tot.wounds), unsaved: f(tot.unsaved), dmg: f(tot.dmg), kills: f(tot.kills), wipe: f(tot.wipe), need, wNeed, saveNeed, useInv };
}

export const TARGETS = [
  { id: 'guard', es: 'Infantería ligera', en: 'Light infantry', T: 3, Sv: 5, Inv: 0, W: 1, N: 10, kw: ['Infantry'] },
  { id: 'marine', es: 'Infantería de élite', en: 'Elite infantry', T: 4, Sv: 3, Inv: 0, W: 2, N: 5, kw: ['Infantry'] },
  { id: 'termi', es: 'Infantería pesada', en: 'Heavy infantry', T: 5, Sv: 2, Inv: 4, W: 3, N: 5, kw: ['Infantry'] },
  { id: 'char', es: 'Personaje', en: 'Character', T: 4, Sv: 3, Inv: 4, W: 5, N: 1, kw: ['Infantry', 'Character'] },
  { id: 'tank', es: 'Tanque', en: 'Battle tank', T: 10, Sv: 3, Inv: 0, W: 13, N: 1, kw: ['Vehicle'] },
  { id: 'monster', es: 'Monstruo grande', en: 'Big monster', T: 11, Sv: 2, Inv: 4, W: 16, N: 1, kw: ['Monster'] },
  { id: 'titan', es: 'Titánico', en: 'Titanic', T: 12, Sv: 3, Inv: 5, W: 22, N: 1, kw: ['Vehicle', 'Titanic'] },
];
