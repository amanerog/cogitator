// Estratagemas: básicas de 11ª (reglamento) + las de cada destacamento (en js/strat/<facción>.js).
// Textos resumidos con palabras propias. phase: cmd | move | shoot | charge | fight | any (o una lista de fases)
// turn: 'me' (tu turno), 'opp' (turno rival), 'any'.

const S = (name, cp, phase, turn, type, es, en) => ({ name, cp, phase, turn, type, es, en });

export const CORE = [
  S(['Repetición de mando', 'Command Re-roll'], 1, 'any', 'any', 'core',
    ['Cualquier fase, justo después de una tirada de avance, carga, daño, peligro, impactar, salvar, herir o número de ataques de una unidad tuya.', 'Repites esa tirada (si son varios dados, solo uno; la carga, entera).'],
    ['Any phase, just after an advance, charge, damage, hazard, hit, save, wound or attacks-number roll for a unit of yours.', 'Re-roll it (one die if several; charge rolls in full).']),
  S(['Desafío épico', 'Epic Challenge'], 1, 'fight', 'any', 'core',
    ['Fase de Combate, cuando una unidad PERSONAJE tuya es elegida para combatir.', 'Una miniatura PERSONAJE de la unidad: sus armas cuerpo a cuerpo ganan [PRECISIÓN] hasta el final de la fase.'],
    ['Fight phase, when a CHARACTER unit of yours is selected to fight.', 'One CHARACTER model in it: its melee weapons gain [PRECISION] until end of phase.']),
  S(['Valentía demencial', 'Insane Bravery'], 1, 'cmd', 'me', 'core',
    ['Paso de desmoralización de tu fase de Mando, antes de un chequeo de una unidad tuya.', 'El chequeo se supera automáticamente. Una vez por partida.'],
    ['Battle-shock step of your Command phase, before a battle-shock roll for a unit of yours.', 'It passes automatically. Once per battle.']),
  S(['Impacto demoledor', 'Crushing Impact'], 1, 'charge', 'me', 'core',
    ['Tu fase de Carga, cuando una unidad MONSTRUO/VEHÍCULO tuya acaba un movimiento de carga.', 'Elige una unidad enemiga trabada y una miniatura tuya trabada con ella. Tira tantos D6 como su R: cada 1 = 1 herida mortal para ti; cada 5+ = 1 herida mortal al enemigo (máx. 6).'],
    ['Your Charge phase, when a MONSTER/VEHICLE unit of yours ends a charge move.', 'Pick an engaged enemy unit and one of your models engaged with it. Roll D6 equal to its T: each 1 = 1 mortal wound to you; each 5+ = 1 mortal wound to them (max 6).']),
  S(['Explosivos', 'Explosives'], 1, 'shoot', 'me', 'core',
    ['Tu fase de Disparo. Unidad EXPLOSIVOS/GRANADAS no trabada, que puede disparar y no avanzó.', 'Una miniatura elige un enemigo no trabado a 8" y visible: tira 6D6, cada 4+ = 1 herida mortal.'],
    ['Your Shooting phase. Unengaged EXPLOSIVES/GRENADES unit eligible to shoot that did not advance.', 'One model picks a visible unengaged enemy within 8": roll 6D6, each 4+ = 1 mortal wound.']),
  S(['Entrada rápida', 'Rapid Ingress'], 1, 'move', 'opp', 'core',
    ['Final de la fase de Movimiento rival. Unidad tuya en reservas estratégicas (no AERONAVE).', 'Hace un movimiento de entrada. No en la ronda 1.'],
    ["End of your opponent's Movement phase. A unit of yours in strategic reserves (not AIRCRAFT).", 'It makes an ingress move. Not in round 1.']),
  S(['Fuego de supresión', 'Fire Overwatch'], 1, 'move', 'opp', 'core',
    ['Final de la fase de Movimiento rival. Unidad tuya no trabada (no TITÁNICA).', 'Dispara con disparo rápido: un solo enemigo visible a 24"; solo impacta con 6 sin modificar (no son críticos) y no se repiten impactos.'],
    ["End of your opponent's Movement phase. An unengaged unit of yours (not TITANIC).", 'It snap-shoots: one visible enemy within 24"; hits only on unmodified 6s (not critical), no hit re-rolls.']),
  S(['Cortina de humo', 'Smokescreen'], 1, 'shoot', 'opp', 'core',
    ['Inicio de la fase de Disparo rival. Unidad HUMO tuya.', 'Hasta el final de la fase, ella y las unidades que tape tienen cobertura contra los ataques.'],
    ["Start of your opponent's Shooting phase. A SMOKE unit of yours.", 'Until end of phase it, and units it hides, have the benefit of cover.']),
  S(['Intervención heroica', 'Heroic Intervention'], 1, 'charge', 'opp', 'core',
    ['Final de la fase de Carga rival. Unidad tuya no trabada a 12" de enemigos (VEHÍCULO solo si es PERSONAJE/ANDADOR).', 'Declara una carga. Antes de tirar, elige modo: solo contra unidades que cargaron esta fase, o carga limitada a 6 contra cualquier enemigo a 6".'],
    ["End of your opponent's Charge phase. An unengaged unit of yours within 12\" of enemies (VEHICLE only if CHARACTER/WALKER).", 'It charges. Before rolling pick a mode: only units that charged this phase, or roll capped at 6 against any enemy within 6".']),
  S(['Contraofensiva', 'Counteroffensive'], 2, 'fight', 'opp', 'core',
    ['Paso de combate de la fase de Combate rival, después de que una unidad enemiga resuelva sus ataques.', 'Una unidad tuya que pueda combatir gana Combate primero y es la siguiente que eliges.'],
    ["Fight step of your opponent's Fight phase, after an enemy unit resolved its attacks.", 'A unit of yours eligible to fight gains Fights First and must be the next one you select.']),
];

import AM from './strat/astra-militarum.js';
import AEL from './strat/aeldari.js';
import LOV from './strat/leagues-of-votann.js';

export const DETACHMENT = { ...AM, ...AEL, ...LOV };

// Los nombres de New Recruit y de Wahapedia pueden variar en mayúsculas, acentos o apóstrofos.
const norm = k => String(k || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’`]/g, "'").toLowerCase().trim();
const BY_NORM = new Map(Object.entries(DETACHMENT).map(([k, v]) => [norm(k), v]));
const detachmentList = k => DETACHMENT[k] || BY_NORM.get(norm(k));

export function stratagemsFor(detachmentKeys) {
  const list = CORE.map(s => ({ ...s, source: 'core' }));
  for (const k of detachmentKeys) for (const s of detachmentList(k) || []) list.push({ ...s, source: k });
  return list;
}
export const hasDetachmentStratagems = k => !!detachmentList(k);
