import type { DialogueScript } from '../engine/types';

/**
 * Textos personalizables para la pantalla de título y el mensaje final del paquete de regalo.
 */
export const GAME_TEXTS = {
  titleBadge: 'EDICIÓN CUMPLEAÑOS · ❄️',
  titleHeading: 'MOLTES FELICITATS MARC!',
  titleSubtitle:
    'Hoy ha nevado sobre los lugares a los que sueles ir. Explóralos a ver qué te parece...',
  titleButton: 'EMPEZAR',
  titlePrompt: 'Pulsa ESPACIO o ENTER para empezar',

  endingBadge: '¡4/4 MISIONES COMPLETADAS!',
  endingHeading: '¡FELIZ CUMPLEAÑOS, MARC! 🎂',
  giftCardTitle: 'De Tania para Marc ♥',
  giftCardBody:
    '¡Enhorabuenaaa! Te has ganado a pulso un regalo de cumpleaños. Encuéntralo, te espera fuera de la pantalla.',
  endingButton: 'VOLVER A JUGAR',
};

export const DIALOGUES: Record<string, DialogueScript> = {
  // =========================================================
  // EXTERIOR (overworld) — Tania (npc_novia), Carteles y Flavor Text
  // =========================================================
  tania_intro: {
    id: 'tania_intro',
    lines: [
      {
        speaker: 'TANIA ♥',
        text: '¡Feliz cumpleaños, Marc! Mira qué bonito ha amanecido todo nevadito hoy ❄️',
      },
      {
        speaker: 'TANIA ♥',
        text: 'He preparado 4 misiones por la zona para ponerte a prueba.',
      },
      {
        speaker: 'TANIA ♥',
        text: 'Puedes consultar tu progreso y pistas en la Mochila (tecla I) y cambiar de skin cuando quieras (tecla C). ¡A jugar!',
      },
    ],
    setFlagsOnComplete: ['talked_tania'],
  },

  tania_ready_chest: {
    id: 'tania_ready_chest',
    lines: [
      {
        speaker: 'TANIA ♥',
        text: '¡4/4 misiones completadas, Marc! También puedes abrir el cofre dorado del jardín si quieres volver a ver la sorpresa',
      },
    ],
  },

  tania_after_gift: {
    id: 'tania_after_gift',
    lines: [
      {
        speaker: 'TANIA ♥',
        text: '¡Feliz cumpleaños otra vez! Puedes seguir paseando bajo la nieve y visitando a Mel, Mató, Bonic y a todos cuando quieras jejeje',
      },
    ],
  },

  casa_sign: {
    id: 'casa_sign',
    lines: [
      {
        speaker: 'SU CASA',
        text: 'Hogar dulce hogar. Entra para saludar a Laia y a Mel.',
      },
    ],
  },

  abuela_sign: {
    id: 'abuela_sign',
    lines: [
      {
        speaker: 'CASA DE LA IAIA',
        text: 'Fa olor de galetes acabades de fer... Aquí viuen la Iaia i en Bonic.',
      },
    ],
  },

  enginyeria_sign: {
    id: 'enginyeria_sign',
    lines: [
      {
        speaker: 'CARTEL GRIS',
        text: 'ESCOLA D\'ENGINYERIA — Ladrillo visto, antenas y café de máquina. Antoni Morell está dentro en el laboratorio de telecos.',
      },
    ],
  },

  saf_sign: {
    id: 'saf_sign',
    lines: [
      {
        speaker: 'SAF',
        text: 'SAF (Servei d\'Activitat Física) — Gimnasio y pistas. Aitana te espera dentro con un reto de barra olímpica.',
      },
    ],
  },

  campus_sign: {
    id: 'campus_sign',
    lines: [
      {
        speaker: 'MAPA',
        text: 'NO: Su Casa · SO: Casa de la Iaia · Norte: Escola d\'Enginyeria junto al SAF · SE: Estanque y Jardín.',
      },
    ],
  },

  flavor_bench: {
    id: 'flavor_bench',
    lines: [
      {
        text: 'Un banco cubierto de nieve. Ideal para sentarse... si llevas pantalones térmicos.',
      },
    ],
  },

  flavor_snowman: {
    id: 'flavor_snowman',
    lines: [
      {
        text: 'Un muñeco de nieve con sombrero y bufanda. Parece que te guiña un ojo deseándote feliz cumpleaños.',
      },
    ],
  },

  flavor_fountain: {
    id: 'flavor_fountain',
    lines: [
      {
        text: 'La fuente de la plaza está casi helada por el frío de diciembre. El agua refleja las luces de los pinos.',
      },
    ],
  },

  flavor_mailbox_casa: {
    id: 'flavor_mailbox_casa',
    lines: [
      {
        text: 'El buzón de casa está lleno de postales de «¡Per molts anys, Marc!»... y una factura de comida para gatos.',
      },
    ],
  },

  flavor_mailbox_iaia: {
    id: 'flavor_mailbox_iaia',
    lines: [
      {
        text: 'El buzón de la Iaia tiene una pegatina de un gatito gris y blanco. Claramente Bonic manda aquí.',
      },
    ],
  },

  flavor_bikerack: {
    id: 'flavor_bikerack',
    lines: [
      {
        text: 'El aparcabicis entre la Escola d\'Enginyeria y el SAF. Hay una bici roja aparcada llena de nieve.',
      },
    ],
  },

  isa_birthday: {
    id: 'isa_birthday',
    lines: [
      {
        speaker: 'ISA',
        text: '¡Feliz cumpleaños, Marc!',
      },
      {
        speaker: 'ISA',
        text: 'Espero que pases un día increíble y disfrutes muchísimo de todas las sorpresas que te esperan hoy.',
      },
    ],
  },

  gary_quote_1: {
    id: 'gary_quote_1',
    lines: [
      {
        speaker: 'GARY JUNKINS',
        text: '¿Quién es el mensajero del mensajero de Dios?',
      },
    ],
  },

  gary_quote_2: {
    id: 'gary_quote_2',
    lines: [
      {
        speaker: 'GARY JUNKINS',
        text: '¡Yo soy el mensajero del mensajero de Dios!',
      },
    ],
  },

  // =========================================================
  // MISIÓN 1: SU CASA — Rescate de Mató (Laia, Mel y Mató)
  // =========================================================
  hermana_ask_mato: {
    id: 'hermana_ask_mato',
    lines: [
      {
        speaker: 'LAIA',
        text: '¡Marc, menos mal que llegas! ¡Mató se ha vuelto a escapar a la nieve!',
      },
      {
        speaker: 'LAIA',
        text: 'Lo he visto cruzar el puente del estanque, hacia el sureste. Toma sus premios favoritos para atraerlo y tráelo de vuelta con Mel.',
      },
      {
        text: 'Has guardado «Premios de Mató» en tu Mochila (tecla I).',
      },
    ],
    setFlagsOnComplete: ['has_mato_treats'],
    actionOnComplete: 'give_mato_treats',
  },

  hermana_reminder_mato: {
    id: 'hermana_reminder_mato',
    lines: [
      {
        speaker: 'LAIA',
        text: '¿Has encontrado ya a Mató? Seguro que anda cotilleando por el prado nevado del sureste, cruzando el puente.',
      },
    ],
  },

  hermana_mato_back: {
    id: 'hermana_mato_back',
    lines: [
      {
        speaker: 'LAIA',
        text: '¡Qué alivio ver a Mató otra vez calentito aquí con Mel! Gracias por rescatarlo, Marc.',
      },
    ],
  },

  cat_mel_missing_mato: {
    id: 'cat_mel_missing_mato',
    lines: [
      {
        speaker: 'MEL',
        text: 'Miau.',
      },
    ],
  },

  cat_mel_happy: {
    id: 'cat_mel_happy',
    lines: [
      {
        speaker: 'MEL',
        text: '¡Prrr~ ♪ Miau!',
      },
    ],
  },

  mato_escaped_no_treats: {
    id: 'mato_escaped_no_treats',
    lines: [
      {
        speaker: 'MATÓ',
        text: '¡Miau! (Mató salta por la nieve y no se deja coger todavía...)',
      },
      {
        text: 'Seguro que Laia dentro de Su Casa tiene sus premios favoritos para convencerlo.',
      },
    ],
  },

  mato_escaped_catch: {
    id: 'mato_escaped_catch',
    lines: [
      {
        speaker: 'MATÓ',
        text: '¡Miau! (Mató huele los premios que llevas en la mochila y se acerca)',
        choices: [
          {
            label: 'Ofrecerle sus premios',
            nextDialogueId: 'mato_rescued_success',
            action: 'rescue_mato',
          },
          {
            label: 'Hacer «pspsps» bajito y darle el premio',
            nextDialogueId: 'mato_rescued_success',
            action: 'rescue_mato',
          },
        ],
      },
    ],
  },

  mato_rescued_success: {
    id: 'mato_rescued_success',
    lines: [
      {
        speaker: 'MATÓ',
        text: '¡Prrr~ ♪ Miau! (Mató se come feliz el premio y corre de vuelta a su casa.)',
      },
      {
        text: '¡Misión de Casa completada! Mató ya está en casa (puedes visitarlo).',
      },
    ],
  },

  mato_home_happy: {
    id: 'mato_home_happy',
    lines: [
      {
        speaker: 'MATÓ',
        text: '¡Miau~ ♪ Prrr!',
      },
    ],
  },

  flavor_casa_bed: {
    id: 'flavor_casa_bed',
    lines: [
      {
        text: 'Una cama mullida con sospechosas huellas de patitas siamesas en la almohada.',
      },
    ],
  },

  casa_bookshelf: {
    id: 'casa_bookshelf',
    lines: [
      {
        text: 'Estantería llena de libros, apuntes y algún juguete con cascabel escondido detrás.',
      },
    ],
  },

  casa_table: {
    id: 'casa_table',
    lines: [
      {
        text: 'Una taza de café humeante. El combustible oficial de cualquier ingeniero.',
      },
    ],
  },

  flavor_casa_sofa: {
    id: 'flavor_casa_sofa',
    lines: [
      {
        text: 'El sofá favorito de Mel y Mató para echar siestas sincronizadas de 4 horas.',
      },
    ],
  },

  // =========================================================
  // MISIÓN 2: CASA DE LA IAIA — Recado de Flores (Iaia y Bonic)
  // =========================================================
  abuela_ask_flowers: {
    id: 'abuela_ask_flowers',
    lines: [
      {
        speaker: 'IAIA',
        text: 'Hola, rei! Per molts anys, Marc! Quina alegria veure\'t per aquí! Has menjat bé avui?',
      },
      {
        speaker: 'IAIA',
        text: 'Em faries un petit encàrrec? A la plaça central hi ha un ram de flors precioses malgrat la neu. Si me\'l portes, alegrarà tota la casa!',
      },
    ],
    setFlagsOnComplete: ['abuela_quest_started'],
  },

  abuela_flowers_pickup: {
    id: 'abuela_flowers_pickup',
    lines: [
      {
        text: '¡Has recogido el «Ramo de Flores Frescas»! Huelen de maravilla. Llévaselas a la Iaia.',
      },
    ],
  },

  abuela_deliver_flowers: {
    id: 'abuela_deliver_flowers',
    lines: [
      {
        speaker: 'IAIA',
        text: 'Oh, quin ram més bonic! Moltes gràcies!',
      },
      {
        speaker: 'IAIA',
        text: 'Té el segell de la iaia i una abraçada gegant. Que passis un dia d\'aniversari meravellós!',
      },
      {
        text: '¡Misión de la Casa de la Iaia completada!',
      },
    ],
    actionOnComplete: 'deliver_abuela_flowers',
  },

  abuela_done: {
    id: 'abuela_done',
    lines: [
      {
        speaker: 'IAIA',
        text: 'Mira que maca ha quedat la taula amb les teves flors! En Bonic no para d\'ensumar-les.',
      },
    ],
  },

  cat_bonic_abuela: {
    id: 'cat_bonic_abuela',
    lines: [
      {
        speaker: 'BONIC',
        text: 'Miauu~ ♪',
      },
    ],
  },

  cat_bonic_happy: {
    id: 'cat_bonic_happy',
    lines: [
      {
        speaker: 'BONIC',
        text: 'Miau~ ♪',
      },
    ],
  },

  flavor_abuela_tea: {
    id: 'flavor_abuela_tea',
    lines: [
      {
        text: 'Un plat de galetes casolanes de la Iaia. Misteriosament, mai no s\'acaba del tot.',
      },
    ],
  },

  flavor_abuela_armchair: {
    id: 'flavor_abuela_armchair',
    lines: [
      {
        text: 'La butaca més còmoda de tot l\'univers 16-bit. Nivell de confort: 9999.',
      },
    ],
  },

  flavor_abuela_books: {
    id: 'flavor_abuela_books',
    lines: [
      {
        text: 'Àlbums de fotos familiars i receptes secretes de la Iaia escrites a mà.',
      },
    ],
  },

  // =========================================================
  // MISIÓN 3: SAF — Reto Barra Olímpica (Aitana, sin retrato / bafarada)
  // =========================================================
  aitana_saf_ask: {
    id: 'aitana_saf_ask',
    lines: [
      {
        speaker: 'AITANA',
        text: '¡Ey, Marc! ¡Feliz cumple!',
      },
      {
        speaker: 'AITANA',
        text: 'Te he montado un reto de 3 series en la barra olímpica de la derecha: la barra pesa 20 kg y cada disco cuenta por DOS (uno a cada lado). ¡Clava los 3 pesos sin pasarte del límite de discos!',
      },
    ],
    setFlagsOnComplete: ['saf_quest_started'],
  },

  saf_rack_open: {
    id: 'saf_rack_open',
    lines: [
      {
        text: 'Barra olímpica de 20 kg lista y discos preparados. ¡Vamos a por las 3 series de Aitana!',
      },
    ],
    actionOnComplete: 'open_dumbbell_puzzle',
  },

  saf_rack_already_ordered: {
    id: 'saf_rack_already_ordered',
    lines: [
      {
        text: 'Las 3 series del SAF ya están superadas con matrícula. ¡Brazos de acero!',
      },
    ],
  },

  aitana_saf_validate: {
    id: 'aitana_saf_validate',
    lines: [
      {
        speaker: 'AITANA',
        text: '¡BRUTAL, Marc! Has clavado los 65 kg, 92.5 kg y 107.5 kg a la perfección. ¡Te has ganado el sello del SAF!',
      },
      {
        text: '¡Misión del SAF completada!',
      },
    ],
  },

  aitana_saf_done: {
    id: 'aitana_saf_done',
    lines: [
      {
        speaker: 'AITANA',
        text: '¡Menudo récord de cumpleaños has marcado hoy en el SAF! A disfrutar del resto del día.',
      },
    ],
  },

  saf_reception: {
    id: 'saf_reception',
    lines: [
      {
        speaker: 'RECEPCIÓN SAF',
        text: '«Recuerda traer toalla y recoger los discos... o Aitana te pondrá 50 burpees.»',
      },
    ],
  },

  saf_dumbbells: {
    id: 'saf_dumbbells',
    lines: [
      {
        text: 'Mancuernas de 40 kg. Mejor las admiramos desde una distancia prudencial.',
      },
    ],
  },

  flavor_saf_bench: {
    id: 'flavor_saf_bench',
    lines: [
      {
        text: 'Un banco de press banca reluciente. Solo con mirarlo ya notas las agujetas de mañana.',
      },
    ],
  },

  // =========================================================
  // EXTERIOR ESCOLA D'ENGINYERIA — Alexandra y Tommi (bafarada)
  // =========================================================
  alexandra_outside_intro: {
    id: 'alexandra_outside_intro',
    lines: [
      {
        speaker: 'ALEXANDRA',
        text: '¡Feliz cumple, Marc! Qué frío hace hoy delante de la Escola d\'Enginyeria, ¿eh?',
      },
      {
        speaker: 'ALEXANDRA',
        text: 'Por cierto, Antoni Morell te estaba buscando dentro del laboratorio: dice que se ha caído el enlace de telecos y necesita a su mejor estudiante.',
      },
    ],
  },

  alexandra_outside_done: {
    id: 'alexandra_outside_done',
    lines: [
      {
        speaker: 'ALEXANDRA',
        text: '¡Nos ha contado Antoni Morell que has arreglado el enlace a la primera! ¡A celebrar tu cumple por todo lo alto!',
      },
    ],
  },

  tommi_outside_intro: {
    id: 'tommi_outside_intro',
    lines: [
      {
        speaker: 'TOMMI',
        text: '¡Per molts anys, Marc! Menuda nevada ha caído en el campus hoy.',
      },
      {
        speaker: 'TOMMI',
        text: 'Si entras a ayudar a Antoni Morell en el lab, no te olvides de mirar bien la pizarra y el ordenador de la izquierda. ¡A ver si no se te ha oxidado el binario!',
      },
    ],
    setFlagsOnComplete: ['clue_eng_b'],
    actionOnComplete: 'add_clue_eng_b',
  },

  tommi_outside_done: {
    id: 'tommi_outside_done',
    lines: [
      {
        speaker: 'TOMMI',
        text: '¡2437 MHz clavados! Matrícula de honor con Antoni Morell. ¡Feliz cumple, crack!',
      },
    ],
  },

  // =========================================================
  // MISIÓN 4: ESCOLA D'ENGINYERIA — Antoni Morell (bafarada)
  // =========================================================
  antoni_telecom_intro: {
    id: 'antoni_telecom_intro',
    lines: [
      {
        speaker: 'ANTONI MORELL',
        text: '¡Hombre, Marc! ¡Per molts anys! Qué bien que te pases por el laboratorio de la Escola d\'Enginyeria.',
      },
      {
        speaker: 'ANTONI MORELL',
        text: 'Tenemos un problema serio: se ha caído el enlace Wi-Fi del laboratorio y hay que sintonizar manualmente la consola de arriba a la derecha. Lo haría yo pero estoy fundio...',
      },
      {
        speaker: 'ANTONI MORELL',
        text: 'Recuerda lo básico de 802.11 en 2.4 GHz: el Canal 1 está en 2412 MHz y cada canal sube +5 MHz. Consulta el canal activo en la pizarra y verifica el offset en el ordenador.',
      },
    ],
    setFlagsOnComplete: ['eng_quest_started', 'clue_eng_a'],
    actionOnComplete: 'add_clue_eng_a',
  },

  telecom_console_open: {
    id: 'telecom_console_open',
    lines: [
      {
        text: 'Consola de Telecomunicaciones: «SEÑAL PERDIDA. Introduzca frecuencia portadora exacta (MHz)».',
      },
    ],
    actionOnComplete: 'open_telecom_puzzle',
  },

  telecom_console_already_fixed: {
    id: 'telecom_console_already_fixed',
    lines: [
      {
        speaker: 'CONSOLA TELECOS',
        text: 'ESTADO: ENLACE ESTABLECIDO · 2437 MHz (Canal 6) · SNR 44 dB. ¡Todo en verde!',
      },
    ],
  },

  antoni_telecom_validate: {
    id: 'antoni_telecom_validate',
    lines: [
      {
        speaker: 'ANTONI MORELL',
        text: '¡Excelente trabajo, Marc! Canal 6 (0b0110) → 2412 + 5×5 = 2437 MHz. Espectro limpio y sin interferencias. ¡Matrícula de honor!',
      },
      {
        text: '¡Misión de la Escola d\'Enginyeria completada!',
      },
    ],
  },

  antoni_telecom_done: {
    id: 'antoni_telecom_done',
    lines: [
      {
        speaker: 'ANTONI MORELL',
        text: 'El enlace aguanta perfecto a 2437 MHz. ¡Disfruta mucho del día de tu cumpleaños, Marc!',
      },
    ],
  },

  enginyeria_blackboard: {
    id: 'enginyeria_blackboard',
    lines: [
      {
        speaker: 'PIZARRA DEL LAB',
        text: 'Entre transformadas de Fourier y un esquema de antena hay un recuadro: «CANAL ACTIVO = 0b0110».',
      },
    ],
  },

  enginyeria_pc: {
    id: 'enginyeria_pc',
    lines: [
      {
        speaker: 'ORDENADOR DEL LAB',
        text: 'RF_LOG: Offset = +0 MHz · f(n) = 2412 + 5·(n - 1) MHz · Estado: ESPERANDO SINTONIZACIÓN.',
      },
    ],
  },

  flavor_eng_desk: {
    id: 'flavor_eng_desk',
    lines: [
      {
        text: 'Un pupitre con fórmulas de Señales y Sistemas grabadas con lápiz... y un dibujito de un gato siamés.',
      },
    ],
  },

  // =========================================================
  // COFRE / GRAN FINAL
  // =========================================================
  all_missions_celebration: {
    id: 'all_missions_celebration',
    lines: [
      {
        speaker: '¡ENHORABUENA, MARC!',
        text: '¡Has completado las 4 misiones (Su Casa, Casa de la Iaia, SAF y Escola d\'Enginyeria)!',
      },
      {
        speaker: '¡SORPRESA!',
        text: 'Un paquete muy especial acaba de aparecer para ti...',
      },
    ],
    actionOnComplete: 'trigger_finale',
  },

  gift_chest_open: {
    id: 'gift_chest_open',
    lines: [
      {
        text: '¡Las 4 misiones brillan al unísono! El cofre dorado se abre de par en par...',
      },
    ],
  },

  gift_chest_empty: {
    id: 'gift_chest_empty',
    lines: [
      {
        text: '¿Quieres volver a ver la animación de tu paquete de regalo? ¡Allá va ♥!',
      },
    ],
  },
};
