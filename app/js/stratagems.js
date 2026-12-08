// Estratagemas: básicas de 11ª (reglamento) + las de cada destacamento.
// Textos resumidos con palabras propias. phase: cmd | move | shoot | charge | fight | any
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

export const DETACHMENT = {
  'Steel Hammer': [
    S(['Motor de la ira', 'Engine of Wrath'], 1, 'fight', 'any', 'Epic Deed',
      ['Fase de Combate. Unidad TITÁNICA del Astra Militarum que no haya combatido.', 'Elige un enemigo trabado: hasta el final de la fase sus armas cuerpo a cuerpo tienen +6 A, mejoran 2 su FP y solo pueden atacar a esa unidad.'],
      ['Fight phase. An ASTRA MILITARUM TITANIC unit that has not fought.', 'Pick an engaged enemy: until end of phase its melee weapons get +6 A, AP improved by 2, and can only target that unit.']),
    S(['Llegada imponente', 'Imposing Arrival'], 1, 'move', 'me', 'Strategic Ploy',
      ['Paso de refuerzos de tu fase de Movimiento, ronda 2+. Unidad TITÁNICA en reservas.', 'Despliégala por completo a 8" de un borde del campo y a más de 6" de enemigos.'],
      ['Reinforcements step of your Movement phase, round 2+. A TITANIC unit in Reserves.', 'Set it up wholly within 8" of a battlefield edge and more than 6" from enemies.']),
    S(['Mole adamantina', 'Adamantine Behemoth'], 1, 'move', 'me', 'Strategic Ploy',
      ['Tu fase de Movimiento o de Carga. Unidad VEHÍCULO del Astra Militarum que no haya movido/cargado.', 'Hasta el final de la fase, sus movimientos normales, de avance y de carga pueden atravesar elementos de escenografía.'],
      ['Your Movement or Charge phase. An ASTRA MILITARUM VEHICLE unit that has not moved/charged.', 'Until end of phase its Normal, Advance and Charge moves can pass through terrain features.']),
    S(['Andanada demoledora', 'Shattering Salvo'], 1, 'shoot', 'me', 'Strategic Ploy',
      ['Tu fase de Disparo, después de que dispare una unidad TITÁNICA del Astra Militarum.', 'Una unidad enemiga impactada no puede tener cobertura hasta el final de la fase.'],
      ['Your Shooting phase, after an ASTRA MILITARUM TITANIC unit has shot.', 'One enemy unit it hit cannot have the benefit of cover until end of phase.']),
    S(['Potencia de fuego aplastante', 'Withering Firepower'], 1, 'shoot', 'me', 'Strategic Ploy',
      ['Tu fase de Disparo, después de que dispare un VEHÍCULO del Astra Militarum.', 'Una unidad enemiga impactada hace un chequeo de desmoralización con −1.'],
      ['Your Shooting phase, after an ASTRA MILITARUM VEHICLE unit has shot.', 'One enemy unit it hit takes a Battle-shock test at −1.']),
    S(['Precisión bajo presión', 'Accuracy Under Pressure'], 2, 'shoot', 'me', 'Battle Tactic',
      ['Tu fase de Disparo. Unidad del Astra Militarum que no haya disparado.', 'Hasta el final de la fase, puede repetir las tiradas para impactar.'],
      ['Your Shooting phase. An ASTRA MILITARUM unit that has not shot.', 'Until end of phase it can re-roll hit rolls.']),
  ],
  'Bridgehead Strike': [
    S(['¡Sobre mi posición!', 'On My Position'], 1, 'charge', 'opp', 'Detachment',
      ['Final de la fase de Carga rival. Unidad REGIMIENTO tuya trabada.', 'Tira 1D6 por cada unidad enemiga trabada con ella: con 2+ sufre D6 heridas mortales. Después tu unidad sufre 3D3 heridas mortales.'],
      ["End of your opponent's Charge phase. An engaged REGIMENT unit of yours.", 'Roll a D6 per engaged enemy unit: on 2+ it suffers D6 mortal wounds. Then your unit suffers 3D3 mortal wounds.']),
    S(['Sobrecarga', 'Firing Hot'], 2, 'shoot', 'me', 'Detachment',
      ['Tu fase de Disparo, al elegir para disparar una unidad MILITARUM TEMPESTUS/KASRKIN.', 'Sus armas hot-shot que disparen a un enemigo a 12" tienen +1 F y +1 FP.'],
      ['Your Shooting phase, when a MILITARUM TEMPESTUS/KASRKIN unit is selected to shoot.', 'Its hot-shot weapons targeting an enemy within 12" get +1 S and +1 AP.']),
    S(['Servodesignadores', 'Servo-designators'], 1, 'shoot', 'me', 'Detachment',
      ['Tu fase de Disparo, después de que dispare una unidad MILITARUM TEMPESTUS.', 'Elige un enemigo impactado: los ataques a distancia de tus unidades MILITARUM TEMPESTUS contra él tienen [IGNORA COBERTURA].'],
      ['Your Shooting phase, after a MILITARUM TEMPESTUS unit has shot.', 'Pick an enemy it hit: your MILITARUM TEMPESTUS units ranged attacks against it have [IGNORES COVER].']),
  ],
};

export function stratagemsFor(detachmentKeys) {
  const list = CORE.map(s => ({ ...s, source: 'core' }));
  for (const k of detachmentKeys) for (const s of DETACHMENT[k] || []) list.push({ ...s, source: k });
  return list;
}
export const hasDetachmentStratagems = k => !!DETACHMENT[k];
