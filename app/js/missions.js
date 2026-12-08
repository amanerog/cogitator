// Misiones primarias de 11ª edición: la disposición de fuerzas de cada jugador
// decide qué carta juega cada uno (matriz 5×5). VP tomados de las cartas (gdmissions.app),
// textos resumidos con palabras propias.

export const DISPOSITIONS = ['Take and Hold', 'Purge the Foe', 'Disruption', 'Reconnaissance', 'Priority Assets'];

export const DISP_NAME = {
  es: {
    'Take and Hold': 'Tomar y mantener', 'Purge the Foe': 'Purgad al enemigo', Disruption: 'Disrupción',
    Reconnaissance: 'Reconocimiento', 'Priority Assets': 'Activos prioritarios',
  },
};

// MATRIX[mía][rival] = misión que juego yo.
const M = {
  'Take and Hold': ['Battlefield Dominance', 'Immovable Object', 'Determined Acquisition', 'Purge and Secure', 'Inescapable Dominion'],
  'Purge the Foe': ['Unstoppable Force', 'Meatgrinder', 'Punishment', 'Consecrate', "Destroyer's Wrath"],
  Disruption: ['Death Trap', 'Delaying Action', 'Outmanoeuvre', 'Smoke and Mirrors', 'Locate and Deny'],
  Reconnaissance: ['Reconnaissance Sweep', 'Triangulation', 'Surveil the Foe', 'Gather Intel', 'Search and Scour'],
  'Priority Assets': ['Secure Asset', 'Vital Link', 'Extract Relic', 'Vanguard Operation', 'Sabotage'],
};
export const missionFor = (mine, opp) => M[mine]?.[DISPOSITIONS.indexOf(opp)] || null;

// Cuándo puntúa cada bloque de la carta.
const WHEN = {
  ANY: ['Cualquier ronda · final de tu turno', 'Any round · end of your turn'],
  ANYT: ['Cualquier ronda · final de cualquier turno', 'Any round · end of a turn'],
  CMD: ['Ronda 2+ · final de tu fase de Mando (ronda 5: final de tu turno)', 'Round 2+ · end of your Command phase (round 5: end of your turn)'],
  R2: ['Ronda 2+ · final de tu turno', 'Round 2+ · end of your turn'],
  R1: ['Ronda 1 · final de tu turno', 'Round 1 · end of your turn'],
  R12: ['Rondas 1-2 · final de tu turno', 'Rounds 1-2 · end of your turn'],
  R24: ['Rondas 2-4 · final de tu fase de Mando', 'Rounds 2-4 · end of your Command phase'],
  R23: ['Rondas 2-3 · final de tu fase de Mando', 'Rounds 2-3 · end of your Command phase'],
  R4: ['Ronda 4+ · final de tu turno', 'Round 4+ · end of your turn'],
  R5: ['Ronda 5 · final de tu turno', 'Round 5 · end of your turn'],
  END: ['Fin de la partida', 'End of battle'],
};
// [VP, texto ES, texto EN]
const HOLD = ['4', 'Controlas 1+ objetivos (sin contar tu objetivo propio).', 'You control 1+ objectives (excluding your home objective).'];
const MORE = v => [v, 'Controlas más objetivos que el rival.', 'You control more objectives than your opponent.'];
const KILL = v => [v, 'Se destruyeron 1+ unidades enemigas este turno.', 'One or more enemy units were destroyed this turn.'];
const OUTKILL = v => [v, 'Destruiste más unidades enemigas este turno de las que perdiste en el turno anterior.', 'More enemy units destroyed this turn than friendly units lost the previous turn.'];
const OPPHOME = v => [v, 'Controlas el objetivo propio del rival.', "You control your opponent's home objective."];
const SEIZE = ['3', 'Controlas 1+ objetivos (no propios) que no controlabas al empezar el turno.', "You control 1+ non-home objectives you didn't control at the start of the turn."];
const LAST = v => [v, 'Solo queda 1 marcador en juego, hay una unidad tuya en su zona de terreno y ningún enemigo.', 'Only one marker remains, a unit of yours is in its terrain area and no enemy is.'];

// Acciones: [nombre ES, nombre EN, texto ES, texto EN]
const SWEEP = ['Barrido de sensores', 'Sensor Sweep',
  'Fase de Disparo, 1/turno. Unidad en alcance de un objetivo central; se completa al final del turno si lo controla. Retira un marcador de operación rival. No se puede empezar si solo queda 1.',
  'Shooting phase, once per turn. Unit in range of a central objective; completes at end of turn if it controls it. Removes one enemy operation marker. Not allowed if only one remains.'];

// nombre ES, [[cuándo, [[VP, es, en]...]]...], extras {pre:[es,en], act:[...]}
export const MISSIONS = {
  'Battlefield Dominance': ['Dominio del campo de batalla', [
    ['R12', [MORE('2')]],
    ['CMD', [['3 c/u', 'Por cada objetivo que controles.', 'Per objective you control.'], ['+2 c/u', 'Por cada uno de esos (no propio) si además controlas tu objetivo propio.', 'Per one of those (non-home) if you control your home objective.']]],
  ]],
  'Immovable Object': ['Objeto inamovible', [
    ['ANY', [['3', 'Controlas 1+ objetivos centrales.', 'You control 1+ central objectives.']]],
    ['R24', [['5 c/u', 'Por cada objetivo no propio que controles.', 'Per non-home objective you control.']]],
    ['R5', [['5 c/u', 'Por cada objetivo no propio que controles.', 'Per non-home objective you control.']]],
  ]],
  'Determined Acquisition': ['Adquisición decidida', [
    ['ANY', [['2 c/u', 'Por cada objetivo no propio que controles y no controlabas al empezar el turno.', "Per non-home objective you control that you didn't at the start of the turn."]]],
    ['CMD', [['3 c/u', 'Por cada objetivo que controles.', 'Per objective you control.'], ['+3 c/u', 'Por cada uno de esos en territorio rival.', "Per one of those in your opponent's territory."]]],
  ]],
  'Purge and Secure': ['Purgar y asegurar', [
    ['ANY', [['3', 'Una unidad tuya en alcance de un objetivo destruyó 1+ unidades enemigas, o destruiste 1+ enemigos que empezaron el turno en alcance de un objetivo (solo una de las dos).', 'A unit of yours in range of an objective destroyed an enemy unit, OR you destroyed enemy units that started the turn in range of an objective (only one).']]],
    ['CMD', [['4 c/u', 'Por cada objetivo no propio que controles.', 'Per non-home objective you control.']]],
    ['R2', [SEIZE]],
  ]],
  'Inescapable Dominion': ['Dominio ineludible', [
    ['ANY', [['4', 'Controlas 3+ objetivos.', 'You control 3+ objectives.']]],
    ['CMD', [['5', 'Controlas 2+ objetivos.', 'You control 2+ objectives.'], MORE('4')]],
    ['END', [OPPHOME('5')]],
  ]],
  'Unstoppable Force': ['Fuerza imparable', [
    ['ANY', [KILL('3')]],
    ['CMD', [['4 c/u', 'Por cada objetivo no propio que controles.', 'Per non-home objective you control.']]],
    ['R2', [SEIZE]],
    ['END', [['5', 'Controlas 1+ objetivos centrales.', 'You control 1+ central objectives.']]],
  ]],
  Meatgrinder: ['Picadora de carne', [
    ['ANY', [KILL('3')]],
    ['CMD', [HOLD]],
    ['R2', [OUTKILL('5'), OPPHOME('5')]],
  ]],
  Punishment: ['Castigo', [
    ['ANYT', [['5', 'Una o más unidades enemigas condenadas abandonaron el campo de batalla este turno.', 'One or more condemned enemy units left the battlefield this turn.']]],
    ['CMD', [HOLD, MORE('5')]],
    ['END', [OPPHOME('8')]],
  ], { pre: ['Inicio de tu turno: elige 1-3 unidades enemigas que estén en alcance de objetivos y/o que destruyeran una unidad tuya el turno anterior (si no hay, una cualquiera). Quedan condenadas hasta el inicio de tu siguiente turno.', 'Start of your turn: pick 1-3 enemy units in range of objectives and/or that destroyed a unit of yours last turn (if none, any one). They are condemned until the start of your next turn.'] }],
  Consecrate: ['Consagrar', [
    ['ANY', [['3 / 6', '1-2 objetivos consagrados / 3 o más.', '1-2 objectives consecrated / 3 or more.']]],
    ['CMD', [HOLD, MORE('4')]],
    ['END', [['5', 'El objetivo propio del rival está consagrado.', "Your opponent's home objective is consecrated."]]],
  ], { pre: ['Cada unidad tuya que destruya una unidad pasa a ser de consagración. Al final del turno, cada una puede consagrar un objetivo no propio (sin consagrar) en su alcance: pon un marcador de operación y deja de serlo.', 'Each unit of yours that destroys a unit becomes a consecration unit. At end of turn each may consecrate an unconsecrated non-home objective in range: place an operation marker, and it stops being one.'] }],
  "Destroyer's Wrath": ['Ira del destructor', [
    ['ANY', [KILL('3')]],
    ['CMD', [HOLD, MORE('6')]],
    ['R2', [OUTKILL('4')]],
  ]],
  'Death Trap': ['Trampa mortal', [
    ['ANY', [['2 c/u', 'Por cada zona de terreno minada este turno.', 'Per terrain area trapped this turn.'], ['+3 c/u', 'Por cada una de esas que sea un objetivo.', 'Per one of those that is an objective.'], ['3', 'Destruiste 1+ unidades enemigas que empezaron el turno en una zona minada.', 'Enemy units that started the turn in a trapped area were destroyed.']]],
    ['CMD', [HOLD]],
  ], { act: ['Trampa explosiva', 'Booby Trap', 'Fase de Disparo, sin límite (cada unidad en una zona distinta), inmediata. Unidad en alcance de un objetivo no propio o en una zona de terreno fuera de tu despliegue sin minar: queda minada (marcador de operación).', 'Shooting phase, unlimited (each unit in a different area), immediate. Unit in range of a non-home objective or in an untrapped terrain area outside your deployment zone: it becomes trapped (operation marker).'] }],
  'Delaying Action': ['Acción dilatoria', [
    ['ANY', [['2 c/u', 'Por cada unidad enemiga destruida este turno.', 'Per enemy unit destroyed this turn.']]],
    ['CMD', [HOLD]],
    ['R2', [['3', 'Controlas 1+ objetivos centrales y 1+ de expansión.', 'You control 1+ central and 1+ expansion objectives.']]],
  ]],
  Outmanoeuvre: ['Superar en maniobra', [
    ['ANY', [OPPHOME('10')]],
    ['R1', [['4 c/u', 'Por cada objetivo no propio que controles.', 'Per non-home objective you control.']]],
    ['R23', [['5 c/u', 'Por cada objetivo no propio que controles.', 'Per non-home objective you control.']]],
    ['R4', [['6 c/u', 'Por cada objetivo no propio que controles.', 'Per non-home objective you control.']]],
  ]],
  'Smoke and Mirrors': ['Humo y espejos', [
    ['ANY', [['2 c/u', 'Por cada objetivo con señuelo.', 'Per decoyed objective.'], ['+2 c/u', 'Por cada uno de esos en territorio rival.', "Per one of those in your opponent's territory."]]],
    ['CMD', [HOLD]],
    ['END', [['10', '4+ objetivos con señuelo.', '4+ objectives decoyed.']]],
  ], { act: ['Señuelo', 'Decoy', 'Fase de Disparo, sin límite (cada unidad en un objetivo distinto). Unidad en alcance de un objetivo no propio sin señuelo; se completa al final del turno si lo controla: pon un marcador de operación.', 'Shooting phase, unlimited (each unit on a different objective). Unit in range of an undecoyed non-home objective; completes at end of turn if it controls it: place an operation marker.'] }],
  'Locate and Deny': ['Localizar y negar', [
    ['ANY', [['4', 'Destruiste 1+ unidades enemigas que empezaron el turno en alcance de objetivos.', 'Enemy units that started the turn in range of objectives were destroyed.'], LAST('4')]],
    ['CMD', [HOLD]],
    ['END', [LAST('5')]],
  ], { pre: ['Inicio de la partida: pon un marcador de operación en 5 zonas de terreno fuera de tu despliegue (en todas si hay menos). El rival intentará retirarlos con su Barrido de sensores.', 'Start of battle: place an operation marker in 5 terrain areas outside your deployment zone (all of them if fewer). The opponent will try to remove them with Sensor Sweep.'], act: SWEEP }],
  'Reconnaissance Sweep': ['Barrido de reconocimiento', [
    ['ANY', [['3 / 6', '3+ unidades tuyas por completo en 3 cuartos distintos / 4+ en los 4 cuartos (ninguna a 6" del centro).', '3+ units wholly within 3 different quarters / 4+ in 4 quarters (none within 6" of the centre).'], ['1 c/u', 'Por cada unidad enemiga destruida este turno.', 'Per enemy unit destroyed this turn.']]],
    ['CMD', [['3', 'Controlas 1+ objetivos (sin contar tu objetivo propio).', 'You control 1+ objectives (excluding your home objective).']]],
  ]],
  Triangulation: ['Triangulación', [
    ['CMD', [HOLD]],
    ['R2', [['3 / 6 / 10', '1 / 2 / 3+ objetivos triangulados.', '1 / 2 / 3+ objectives triangulated.']]],
    ['END', [['10', 'Controlas 4+ objetivos.', 'You control 4+ objectives.']]],
  ], { act: ['Triangular', 'Triangulate', 'Fase de Disparo desde la ronda 2, 1/turno. Unidad en alcance de un objetivo no propio; se completa al final del turno si lo controla: pon un marcador de operación.', 'Shooting phase from round 2, once per turn. Unit in range of a non-home objective; completes at end of turn if it controls it: place an operation marker.'] }],
  'Surveil the Foe': ['Vigilar al enemigo', [
    ['ANY', [['4', 'Vigilaste 1+ unidades enemigas este turno (no cuenta si todas están en objetivos con marcadores del rival).', "You surveilled 1+ enemy units this turn (not if all are on objectives with the opponent's markers)."]]],
    ['CMD', [HOLD, MORE('4')]],
    ['R2', [['5', 'No queda ningún marcador de operación del rival en juego.', "None of your opponent's operation markers are on the battlefield."]]],
  ], { pre: ['Cada vez que una unidad tuya acaba un movimiento en alcance de un objetivo con marcadores del rival, se retiran.', "Each time a unit of yours ends a move in range of an objective with the opponent's markers, remove them."], act: ['Vigilar al enemigo', 'Surveil the Foe', 'Fase de Disparo, sin límite, inmediata. Elige una unidad enemiga visible a 18" no vigilada este turno: queda vigilada hasta el final del turno.', 'Shooting phase, unlimited, immediate. Pick a visible enemy unit within 18" not yet surveilled: it is surveilled until end of turn.'] }],
  'Gather Intel': ['Reunir información', [
    ['R1', [['6', 'Controlas 1+ objetivos centrales.', 'You control 1+ central objectives.']]],
    ['CMD', [HOLD]],
    ['R2', [['7 c/u', 'Por cada unidad que completó Extraer información este turno.', 'Per unit that completed Extract Intelligence this turn.']]],
    ['END', [['5', 'Tienes 3+ marcadores de operación en juego.', '3+ of your operation markers on the battlefield.'], ['5', 'Tienes un marcador en alcance del objetivo propio del rival.', "One of your markers is in range of the opponent's home objective."]]],
  ], { act: ['Extraer información', 'Extract Intelligence', 'Fase de Disparo desde la ronda 2, sin límite (cada unidad en un objetivo distinto). Unidad en alcance de un objetivo no propio sin marcador tuyo; se completa al final del turno si lo controla: pon un marcador de operación.', 'Shooting phase from round 2, unlimited (each unit on a different objective). Unit in range of a non-home objective without your marker; completes at end of turn if it controls it: place an operation marker.'] }],
  'Search and Scour': ['Rastrear y batir', [
    ['ANY', [['3', 'Controlas 1+ objetivos centrales.', 'You control 1+ central objectives.'], ['2', 'Destruiste 1+ unidades enemigas que empezaron el turno en una zona de terreno.', 'Enemy units that started the turn in a terrain area were destroyed.']]],
    ['CMD', [['4 c/u', 'Por cada objetivo no propio que controles.', 'Per non-home objective you control.']]],
    ['END', [['5', 'No hay unidades enemigas por completo en tu territorio.', 'No enemy units are wholly within your territory.']]],
  ]],
  'Secure Asset': ['Asegurar activo', [
    ['ANY', [['4', 'Una unidad tuya aseguró el activo este turno.', 'A unit of yours secured the asset this turn.'], ['2', 'Destruiste 1+ unidades enemigas que empezaron el turno en alcance de objetivos centrales.', 'Enemy units that started the turn in range of central objectives were destroyed.']]],
    ['CMD', [HOLD, ['4', 'Controlas 3+ objetivos.', 'You control 3+ objectives.']]],
  ], { act: ['Asegurar activo', 'Secure Asset', 'Fase de Disparo, 1/turno. Unidad en alcance de un objetivo no propio; se completa al final del turno si lo controla.', 'Shooting phase, once per turn. Unit in range of a non-home objective; completes at end of turn if it controls it.'] }],
  'Vital Link': ['Enlace vital', [
    ['ANY', [['2', 'Controlas 1+ objetivos centrales.', 'You control 1+ central objectives.'], ['+1 c/u', 'Por cada marcador de operación tuyo en alcance de esos objetivos.', 'Per operation marker of yours in range of those objectives.']]],
    ['CMD', [HOLD, ['+4', 'Si uno de esos objetivos es central.', 'If one of those is a central objective.']]],
    ['END', [OPPHOME('10')]],
  ], { act: ['Mantener control', 'Maintain Control', 'Fase de Disparo, 1/turno. Unidad en alcance de un objetivo central; se completa al final del turno si lo controla: pon un marcador de operación.', 'Shooting phase, once per turn. Unit in range of a central objective; completes at end of turn if it controls it: place an operation marker.'] }],
  'Extract Relic': ['Extraer reliquia', [
    ['ANY', [['4', 'Una unidad tuya hizo un Barrido de sensores este turno.', 'A unit of yours performed a sensor sweep this turn.'], ['3', 'Destruiste 1+ unidades enemigas que empezaron el turno en alcance de objetivos.', 'Enemy units that started the turn in range of objectives were destroyed.'], ['4', 'Al rival solo le queda 1 marcador, con una unidad tuya en su zona de terreno y ningún enemigo.', 'Opponent has only one marker left, a unit of yours is in its terrain area and no enemy is.']]],
    ['CMD', [HOLD]],
    ['END', [['5', 'Al rival solo le queda 1 marcador, con una unidad tuya en su zona de terreno y ningún enemigo.', 'Opponent has only one marker left, a unit of yours is in its terrain area and no enemy is.']]],
  ], { act: SWEEP }],
  'Vanguard Operation': ['Operación de vanguardia', [
    ['ANY', [['4', 'Una unidad tuya hizo una operación de vanguardia este turno.', 'A unit of yours performed a vanguard operation this turn.'], KILL('2')]],
    ['CMD', [HOLD]],
    ['END', [OPPHOME('10')]],
  ], { act: ['Operación de vanguardia', 'Vanguard Operation', 'Fase de Disparo, 1/turno. Unidad dentro de una zona de terreno en territorio rival; se completa al final del turno si no hay enemigos en esa zona.', "Shooting phase, once per turn. Unit within a terrain area in the opponent's territory; completes at end of turn if no enemies are in it."] }],
  Sabotage: ['Sabotaje', [
    ['ANY', [['3 c/u', 'Por cada unidad tuya que cometió sabotaje este turno.', 'Per unit of yours that committed sabotage this turn.'], ['+2 c/u', 'Por cada una de esas en alcance de un objetivo en territorio rival.', "Per one of those in range of an objective in the opponent's territory."]]],
    ['CMD', [HOLD]],
  ], { act: ['Sabotaje', 'Sabotage', 'Fase de Disparo, sin límite (cada unidad en un objetivo distinto). Unidad en alcance de un objetivo no propio; se completa al final del turno si lo controla.', 'Shooting phase, unlimited (each unit on a different objective). Unit in range of a non-home objective; completes at end of turn if it controls it.'] }],
};

export function missionInfo(key, lang) {
  const m = MISSIONS[key];
  if (!m) return null;
  const i = lang === 'es' ? 0 : 1;
  const x = m[2] || {};
  return {
    key,
    name: i ? key : m[0],
    pre: x.pre?.[i] || '',
    blocks: m[1].map(([w, rows]) => ({ when: WHEN[w][i], rows: rows.map(r => ({ vp: i ? r[0].replace('c/u', 'each') : r[0], text: r[1 + i] })) })),
    action: x.act ? { name: x.act[i], text: x.act[2 + i] } : null,
  };
}
export const dispName = (d, lang) => DISP_NAME[lang]?.[d] || d;
