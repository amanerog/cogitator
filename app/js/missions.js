// Misiones primarias de 11ª edición: la disposición de fuerzas de cada jugador
// decide qué carta juega cada uno (matriz 5×5). Resúmenes propios y orientativos:
// los VP exactos están en la carta.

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

const R2 = { es: 'Desde la ronda 2, al final de tu fase de Mando: VP por cada objetivo no propio que controles.', en: 'From round 2, end of your Command phase: VP per non-home objective you control.' };

// [nombre ES, puntos ES[], puntos EN[]]
export const MISSIONS = {
  'Battlefield Dominance': ['Dominio del campo de batalla',
    ['Rondas 1-2: VP al final del turno si controlas más objetivos que el rival.', 'Desde la ronda 2, al final de tu fase de Mando (ronda 5: final del turno): VP por objetivo controlado, con extra por cada objetivo no propio si además mantienes el tuyo.'],
    ['Rounds 1-2: VP at end of turn for controlling more objectives than the opponent.', 'From round 2, end of your Command phase (round 5: end of turn): VP per objective, bonus per non-home objective while you also hold your home one.']],
  'Immovable Object': ['Objeto inamovible',
    ['Al final de cada uno de tus turnos: VP por controlar objetivos centrales.', 'Rondas 2-4, final de tu fase de Mando (ronda 5: final del turno): muchos VP por cada objetivo no propio.'],
    ['End of each of your turns: VP for controlling central objectives.', 'Rounds 2-4, end of your Command phase (round 5: end of turn): big VP per non-home objective.']],
  'Determined Acquisition': ['Adquisición decidida',
    ['Final del turno: VP por cada objetivo que conquistes ese turno (no lo controlabas al empezarlo).', 'Desde la ronda 2, fase de Mando: VP por objetivo controlado, con extra si está en territorio enemigo.'],
    ['End of turn: VP per objective taken that turn (not controlled at its start).', 'From round 2, Command phase: VP per objective, bonus if in enemy territory.']],
  'Purge and Secure': ['Purgar y asegurar',
    ['Final del turno: VP (una vez) si una unidad tuya en un objetivo destruye a un enemigo, o si destruyes una unidad enemiga que empezó el turno en un objetivo.', R2.es, 'Además, al final del turno: VP por objetivos no propios recién conquistados.'],
    ['End of turn: VP (once) if a unit of yours on an objective destroys an enemy, or you destroy an enemy unit that started the turn on one.', R2.en, 'Also at end of turn: VP for newly seized non-home objectives.']],
  'Inescapable Dominion': ['Dominio ineludible',
    ['Final de tu turno: VP si controlas 3+ objetivos.', 'Desde la ronda 2, fase de Mando: VP por controlar 2+ objetivos y otros VP por tener más que el rival.', 'Fin de la partida: VP si controlas el objetivo propio del rival.'],
    ['End of your turn: VP for holding 3+ objectives.', 'From round 2, Command phase: VP for holding 2+ objectives and more for holding the majority.', "End of battle: VP for holding the opponent's home objective."]],
  'Unstoppable Force': ['Fuerza imparable',
    ['Final del turno: VP por destruir unidades enemigas.', R2.es, 'Final del turno: VP por conquistar objetivos no propios que no controlabas.', 'Fin de la partida: VP por controlar un objetivo central.'],
    ['End of turn: VP for destroying enemy units.', R2.en, "End of turn: VP for seizing non-home objectives you didn't control.", 'End of battle: VP for holding a central objective.']],
  Meatgrinder: ['Picadora de carne',
    ['Final del turno: VP por destruir unidades enemigas.', R2.es, 'Final del turno: VP si destruyes más unidades este turno de las que perdiste el anterior, y por controlar el objetivo propio del rival.'],
    ['End of turn: VP for destroying enemy units.', R2.en, "End of turn: VP for out-killing the opponent (kills this turn > losses last turn) and for holding their home objective."]],
  Punishment: ['Castigo',
    ['Inicio de tu turno: condena 1-3 unidades enemigas que estén en objetivos o que destruyeran una unidad tuya el turno anterior (si no hay, una cualquiera).', 'Final de cualquier turno: VP por cada unidad condenada que abandone el campo de batalla.', 'Desde la ronda 2, fase de Mando: VP por objetivos no propios y por tener mayoría.', 'Fin de la partida: muchos VP por el objetivo propio del rival.'],
    ['Start of your turn: condemn 1-3 enemy units on objectives or that killed one of yours last turn (else any one).', 'End of either turn: VP per condemned unit that leaves the battlefield.', 'From round 2, Command phase: VP for non-home objectives and for the majority.', "End of battle: big VP for the opponent's home objective."]],
  Consecrate: ['Consagrar',
    ['Una unidad tuya que destruya a un enemigo pasa a ser de consagración; al final de tu turno puede consagrar un objetivo no propio en alcance (marcador de operación).', 'Final del turno: VP por objetivos consagrados (escala 1-2 / 3+).', 'Desde la ronda 2, fase de Mando: VP por objetivos no propios y por mayoría.', 'Fin de la partida: VP si el objetivo propio del rival está consagrado.'],
    ['A unit of yours that destroys an enemy becomes a consecration unit; at end of your turn it may consecrate a non-home objective in range (operation marker).', 'End of turn: VP for consecrated objectives (tiers 1-2 / 3+).', 'From round 2, Command phase: VP for non-home objectives and for the majority.', "End of battle: VP if the opponent's home objective is consecrated."]],
  "Destroyer's Wrath": ['Ira del destructor',
    ['Final del turno: VP por destruir unidades enemigas.', 'Desde la ronda 2, fase de Mando: VP por objetivos no propios y bastantes por tener mayoría.', 'Final del turno: VP si destruyes más unidades este turno de las que perdiste el anterior.'],
    ['End of turn: VP for destroying enemy units.', 'From round 2, Command phase: VP for non-home objectives and good VP for the majority.', 'End of turn: VP for out-killing the opponent (kills this turn > losses last turn).']],
  'Death Trap': ['Trampa mortal',
    ['Acción Trampa explosiva (fase de Disparo, inmediata, sin límite): una unidad en un objetivo no propio o en una zona de terreno fuera de tu despliegue la mina (marcador de operación).', 'VP por cada zona minada ese turno, con extra si es un objetivo; VP por destruir enemigos que empezaron el turno en terreno minado.', R2.es],
    ['Booby Trap action (Shooting phase, immediate, unlimited): a unit on a non-home objective or in a terrain area outside your deployment zone traps it (operation marker).', 'VP per area trapped that turn, bonus if it is an objective; VP for killing enemies that started the turn in trapped terrain.', R2.en]],
  'Delaying Action': ['Acción dilatoria',
    ['Final de tu turno: VP por cada unidad enemiga destruida.', R2.es, 'Final del turno: VP por controlar a la vez un objetivo central y uno de expansión.'],
    ['End of your turn: VP per enemy unit destroyed.', R2.en, 'End of turn: VP for holding a central and an expansion objective at once.']],
  Outmanoeuvre: ['Superar en maniobra',
    ['Final de cualquiera de tus turnos: muchos VP si controlas el objetivo propio del rival.', 'VP por objetivo no propio, cada vez más: final de tu primer turno, fase de Mando en rondas 2-3, y final del turno desde la ronda 4 (el máximo).'],
    ["End of any of your turns: big VP for holding the opponent's home objective.", 'Escalating VP per non-home objective: end of your first turn, Command phase in rounds 2-3, end of turn from round 4 (highest).']],
  'Smoke and Mirrors': ['Humo y espejos',
    ['Acción Señuelo (fase de Disparo, una por objetivo): en un objetivo no propio; se completa al final del turno si lo controlas (marcador de operación).', 'Final de tu turno: VP por objetivo con señuelo, con extra en territorio enemigo.', R2.es, 'Fin de la partida: muchos VP si pusiste señuelo en 4+ objetivos.'],
    ['Decoy action (Shooting phase, one per objective): on a non-home objective; completes at end of turn if you control it (operation marker).', 'End of your turn: VP per decoyed objective, bonus in enemy territory.', R2.en, 'End of battle: big VP for 4+ decoyed objectives.']],
  'Locate and Deny': ['Localizar y negar',
    ['Inicio: pon un marcador de operación en 5 zonas de terreno fuera de tu despliegue. El rival los retira con su Barrido de sensores.', 'Tu Barrido de sensores (fase de Disparo, 1/turno, en un objetivo central que controles al final del turno) retira un marcador suyo.', 'Final del turno: VP por destruir enemigos que empezaron el turno en objetivos; VP si te queda un único marcador con una unidad tuya sola en su terreno (y otra vez al final de la partida).', R2.es],
    ['Start: place an operation marker in 5 terrain areas outside your deployment zone. The opponent removes them with Sensor Sweep.', 'Your Sensor Sweep (Shooting phase, 1/turn, on a central objective you control at end of turn) removes one of theirs.', 'End of turn: VP for killing enemies that started on objectives; VP if exactly one of your markers remains with a unit of yours alone in its area (again at end of battle).', R2.en]],
  'Reconnaissance Sweep': ['Barrido de reconocimiento',
    ['Final del turno: VP si tienes 3 unidades por completo en 3 cuartos distintos (ninguna a 6" del centro); más si son 4 en 4 cuartos (solo puntúa el mejor).', 'VP por cada unidad enemiga destruida.', R2.es],
    ['End of turn: VP for 3 units wholly within 3 different quarters (none within 6" of centre); more for 4 in 4 (best tier only).', 'VP per enemy unit destroyed.', R2.en]],
  Triangulation: ['Triangulación',
    ['Acción Triangular (fase de Disparo desde la ronda 2, 1/turno): en un objetivo no propio que controles al final del turno (marcador de operación).', 'Final del turno: VP según objetivos triangulados (1 / 2 / 3+).', R2.es, 'Fin de la partida: muchos VP por controlar 4+ objetivos.'],
    ['Triangulate action (Shooting phase from round 2, 1/turn): on a non-home objective you control at end of turn (operation marker).', 'End of turn: VP by triangulated objectives (1 / 2 / 3+).', R2.en, 'End of battle: big VP for holding 4+ objectives.']],
  'Surveil the Foe': ['Vigilar al enemigo',
    ['Al acabar un movimiento en un objetivo con marcadores del rival, se retiran.', 'Acción Vigilar (fase de Disparo, inmediata, sin límite): vigila una unidad enemiga visible a 18".', 'Final del turno: VP por unidades vigiladas (salvo que todas estén protegidas por marcadores) y si no quedan marcadores del rival.', 'Desde la ronda 2, fase de Mando: VP por objetivos no propios y por mayoría.'],
    ["Ending a move on an objective with the opponent's markers removes them.", 'Surveil action (Shooting phase, immediate, unlimited): surveil a visible enemy unit within 18".', "End of turn: VP for surveilled units (unless all are shielded by markers) and if none of the opponent's markers remain.", 'From round 2, Command phase: VP for non-home objectives and for the majority.']],
  'Gather Intel': ['Reunir información',
    ['Ronda 1: bastantes VP por controlar un objetivo central al final del turno.', 'Acción Extraer información (fase de Disparo desde la ronda 2, una por objetivo): en un objetivo no propio sin marcador tuyo que controles al final del turno; muchos VP cada una.', R2.es, 'Fin de la partida: VP por tener 3+ marcadores y por tener uno en el objetivo propio del rival.'],
    ['Round 1: good VP for holding a central objective at end of turn.', 'Extract Intelligence action (Shooting phase from round 2, one per objective): on a non-home objective without your marker that you control at end of turn; big VP each.', R2.en, "End of battle: VP for 3+ of your markers and for one on the opponent's home objective."]],
  'Search and Scour': ['Rastrear y batir',
    ['Final del turno: VP por objetivos centrales y por destruir enemigos que empezaron el turno en una zona de terreno.', R2.es, 'Fin de la partida: VP si no hay unidades enemigas por completo en tu territorio.'],
    ['End of turn: VP for central objectives and for killing enemies that started the turn in a terrain area.', R2.en, 'End of battle: VP if no enemy units are wholly within your territory.']],
  'Secure Asset': ['Asegurar activo',
    ['Acción Asegurar activo (fase de Disparo, 1/turno): en un objetivo no propio que controles al final del turno; da VP.', 'Final del turno: VP por destruir enemigos que empezaron el turno en objetivos centrales.', 'Desde la ronda 2, fase de Mando: VP por objetivos no propios y otros por controlar 3+.'],
    ['Secure Asset action (Shooting phase, 1/turn): on a non-home objective you control at end of turn; scores VP.', 'End of turn: VP for killing enemies that started the turn on central objectives.', 'From round 2, Command phase: VP for non-home objectives and more for holding 3+.']],
  'Vital Link': ['Enlace vital',
    ['Acción Mantener control (fase de Disparo, 1/turno): en un objetivo central que controles al final del turno (marcador de operación).', 'Final del turno: VP por objetivos centrales, más un extra por cada marcador tuyo en un central controlado.', 'Desde la ronda 2, fase de Mando: VP por objetivos no propios, con extra si uno es central.', 'Fin de la partida: muchos VP por el objetivo propio del rival.'],
    ['Maintain Control action (Shooting phase, 1/turn): on a central objective you control at end of turn (operation marker).', 'End of turn: VP for central objectives, plus a bonus per marker of yours on a controlled central.', 'From round 2, Command phase: VP for non-home objectives, bonus if one is central.', "End of battle: big VP for the opponent's home objective."]],
  'Extract Relic': ['Extraer reliquia',
    ['Acción Barrido de sensores (fase de Disparo, 1/turno, en un central que controles al final del turno): retira un marcador del rival y da VP.', 'Final del turno: VP por destruir enemigos que empezaron el turno en objetivos; VP si al rival le queda un único marcador con una unidad tuya sola en su terreno (y otra vez al final de la partida).', R2.es],
    ["Sensor Sweep action (Shooting phase, 1/turn, on a central you control at end of turn): removes one of the opponent's markers and scores VP.", 'End of turn: VP for killing enemies that started on objectives; VP if the opponent has exactly one marker left with a unit of yours alone in its area (again at end of battle).', R2.en]],
  'Vanguard Operation': ['Operación de vanguardia',
    ['Acción Operación de vanguardia (fase de Disparo, 1/turno): en una zona de terreno del territorio enemigo; se completa si al final del turno no hay enemigos en ella. Da VP.', 'Final del turno: algunos VP por destruir unidades enemigas.', R2.es, 'Fin de la partida: muchos VP por el objetivo propio del rival.'],
    ['Vanguard Operation action (Shooting phase, 1/turn): in a terrain area in enemy territory; completes if no enemies are in it at end of turn. Scores VP.', 'End of turn: some VP for destroying enemy units.', R2.en, "End of battle: big VP for the opponent's home objective."]],
  Sabotage: ['Sabotaje',
    ['Acción Sabotaje (fase de Disparo, una por objetivo): en un objetivo no propio que esa unidad controle al final del turno.', 'Final de tu turno: VP por cada saboteador, con extra si está en territorio enemigo.', R2.es],
    ['Sabotage action (Shooting phase, one per objective): on a non-home objective that unit controls at end of turn.', 'End of your turn: VP per saboteur, bonus in enemy territory.', R2.en]],
};

export function missionInfo(key, lang) {
  const m = MISSIONS[key];
  if (!m) return null;
  return { key, name: lang === 'es' ? m[0] : key, points: lang === 'es' ? m[1] : m[2] };
}
export const dispName = (d, lang) => DISP_NAME[lang]?.[d] || d;
