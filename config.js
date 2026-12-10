window.LEGEND_CONFIG = {
  heroName: "Litay",
  horseName: "Epona",
  logoSrc: null,
  companionCode: "EPONA",
  storageKey: "legend-of-litai",
  schemaVersion: 1,
  arrivalRadiusMeters: 80,
  puzzleReward: 30,
  hintPenalty: 15,
  forestReward: 10,
  forestCode: "DEKU",
  cipherKey: "MIDNA",

  audio: {
    intro: { src: "audio/intro.mp3", start: 0, end: null, loop: false, volume: 0.9 },
    slate: { src: "audio/slate.mp3", start: 0, end: null, loop: true, volume: 0.55 },
    puzzle: { src: "audio/puzzle.mp3", start: 0, end: null, loop: true, volume: 0.6 },
    shrine: null,
    forest: { src: "audio/forest.mp3", start: 0, end: null, loop: true, volume: 0.6 },
    final: { src: "audio/final.mp3", start: 0, end: null, loop: true, volume: 0.9 }
  },

  notes: {
    a: { label: "A", freq: 293.66 },
    down: { label: "▼", freq: 349.23 },
    right: { label: "▶", freq: 440.0 },
    left: { label: "◀", freq: 493.88 },
    up: { label: "▲", freq: 587.33 }
  },
  melody: ["up", "right", "a", "left", "down", "up"],

  introLogoAt: 53,
  awakenDelay: 9,
  introVideo: { src: "assets/video/intro.mp4", opacity: 0.35, fadeIn: 1.5, loop: false },
  intro: [
    "Hace mucho tiempo, en la tierra de León...",
    "...nació una heroína.",
    "Hoy, en el día de su nacimiento, un tesoro fue sellado.",
    "Su poder se dividió en tres fragmentos sagrados.",
    "Valor.   Sabiduría.   Poder.",
    "Solo quien los reúna podrá romper el sello.",
    "Tu leyenda comienza hoy."
  ],
  awakenLine: "Despierta, {hero}.",

  bootLines: [
    "Tableta Sheikah: sincronizando con la heroína...",
    "Fragmentos de la Trifuerza detectados: 0 de 3",
    "Mapa de León: cubierto por la niebla",
    "Sistema listo."
  ],

  mainQuest: {
    title: "La Trifuerza dividida",
    summary: "Reúne los tres fragmentos para romper el sello y descubrir tu regalo."
  },

  briefing: [
    "Tres santuarios de León guardan los fragmentos de la Trifuerza.",
    "Cada santuario se esconde detrás de un acertijo. Descífralo para saber a dónde ir.",
    "Tú decides el rumbo. Tu compañero será tu fiel {horse}: conoce los caminos, pero no puede decirte a dónde ir. Él solo te lleva.",
    "Cuando llegues, la Piedra Sheikah lo sabrá y el guardián te enviará un pergamino a tu correo con su prueba. Supérala y responde sus preguntas para obtener el fragmento.",
    "Cada prueba superada te da rupias. Una rupia vale un peso, y puedes gastarlas con el Mercader.",
    "Solo cuando reúnas la Trifuerza completa sabrás qué guarda el sello."
  ],

  texts: {
    travelHelp: "Cuando sepas a dónde ir, díselo a {horse}, tu compañero. La piedra vibrará más fuerte mientras más te acerques.",
    wrong: "El guardián guarda silencio. Inténtalo de nuevo.",
    scrollWait: "El guardián sintió tu llegada y te envió un pergamino sellado a tu correo. Ábrelo y supera su prueba.",
    scrollNoMail: "El guardián sintió tu llegada y dejó un pergamino sellado frente a ti. Ábrelo y supera su prueba.",
    scrollMissing: "¿No llegó el pergamino? Revisa la carpeta de spam o ábrelo aquí.",
    codePrompt: "Al superar la prueba, el pergamino te revelará la palabra del sello. Escríbela aquí.",
    finalReady: "Los tres fragmentos brillan en tu tableta. Es momento de reunirlos.",
    finalLines: [
      "Has reunido la Trifuerza.",
      "El sello se rompe...",
      "Los tres fragmentos guardaban tres tomos sagrados."
    ],
    completeTitle: "La leyenda ha sido escrita",
    delivery: "Los tomos viajan desde tierras lejanas. La Enciclopedia llega el sábado 12 de diciembre; Hyrule Historia y Arte y Artefactos llegan el martes 22 de diciembre."
  },

  puzzles: {
    light: {
      title: "El Sello de Luz",
      page: "sello-luz",
      code: "FARORE",
      intro: "La puerta del santuario está sellada. Toca las piedras para girarlas y guía la luz hasta los tres triángulos. Solo cuando los tres brillen al mismo tiempo, el sello se romperá.",
      grid: [
        [6, 6, 9, 10, 12],
        [6, 13, 7, 9, 5],
        [9, 5, 6, 6, 10],
        [5, 3, 14, 9, 9],
        [7, 3, 5, 10, 1]
      ],
      hintCells: [[1, 1], [2, 1], [3, 2], [2, 3]]
    },
    song: {
      title: "La Piedra Aullante",
      page: "piedra-aullante",
      code: "NAYRU",
      saved: "Cuando pronuncies la palabra, la canción quedará guardada en el Diario de tu tableta.",
      intro: "Una piedra antigua guarda una canción. Escúchala, mira qué notas se iluminan y repítela en la ocarina. Cada vez será más larga. Guárdala bien en tu memoria: la volverás a necesitar.",
      rounds: [3, 4, 6]
    },
    cipher: {
      title: "El Mensaje del Crepúsculo",
      page: "mensaje-crepusculo",
      intro: "Un mensaje fue cifrado con un nombre. Escribe ese nombre como llave para descifrarlo.",
      clue: "La llave es el nombre de quien viajó en tu sombra: la princesa que no era de este mundo.",
      hint: "En el Crepúsculo, ella iba montada sobre tu lomo de lobo.",
      plain: "EL BOSQUE PERDIDO VIVE EN ESTA MISMA TIERRA. CAMBIA EL FINAL DE LA DIRECCION DE ESTE PERGAMINO POR /BOSQUE.",
      codePrompt: "Cuando salgas del bosque, conocerás el nombre del gran guardián. Escríbelo aquí."
    }
  },

  temples: [
    {
      id: "t1",
      name: "Santuario de las Pampas",
      fragment: "valor",
      fragmentName: "Fragmento del Valor",
      color: "#47c46b",
      puzzle: "light",
      coords: { lat: 21.1579015, lng: -101.6967459 },
      riddle: "Hubo un tiempo en que tu compañero no podía respirar el aire de Hyrule. Cuando por fin sanó, su primera aventura fue contigo: un banquete digno de reyes, en una gran plaza, servido por los guardianes de la bestia de las pampas. Regresa al lugar donde celebraron que él volvió a respirar.",
      proofIntro: "Los guardianes de la bestia de las pampas solo entregan el fragmento a quien recuerda el banquete.",
      proof: [
        { id: "dish", type: "text", prompt: "¿Qué platillo eligió la heroína aquel día?", accept: ["rib", "ribay", "ribai", "ribeye"], hint: "Tu compañero pidió el pez del río. Tú elegiste un corte de la bestia.", reward: 50 },
        { id: "drink", type: "text", prompt: "¿Y con qué elixir lo acompañó?", accept: ["rusa"], hint: "Tu compañero bebió agua de quina. El tuyo llevaba limón, sal, chile y burbujas.", reward: 50 }
      ]
    },
    {
      id: "t2",
      name: "Santuario del Elixir Verde",
      fragment: "sabiduria",
      fragmentName: "Fragmento de la Sabiduría",
      color: "#4a8df0",
      puzzle: "song",
      coords: { lat: 21.1133405, lng: -101.6347508 },
      riddle: "En un rincón que ningún mapa de Hyrule ha registrado, la heroína descubrió su elixir sagrado: hilos verdes bañados en limón y fuego, coronados con nieve de queso. Regresa al lugar donde lo probaste por primera vez.",
      proofIntro: "Este santuario no aparece en ningún mapa, pero tiene un guardián. Pide tu ofrenda favorita y responde.",
      proof: [
        { id: "elixir", type: "text", prompt: "Solo quien nombra el elixir recibe el fragmento. ¿Cuál es el ingrediente principal de tu ofrenda favorita?", accept: ["pepin"], hint: "Es verde, se corta como espagueti y no lleva piña ni cebolla.", reward: 100 }
      ]
    },
    {
      id: "t3",
      name: "Santuario del Árbol Guardián",
      fragment: "poder",
      fragmentName: "Fragmento del Poder",
      color: "#e0563f",
      puzzle: "cipher",
      coords: { lat: 21.117348, lng: -101.629754 },
      riddle: "Tu último santuario no está en tierras lejanas. Búscalo donde un guardián frondoso vigila en silencio, ahí donde la heroína y su compañero descansan y miran pasar el tiempo.",
      proofIntro: "Párate en el rincón desde donde se ve al guardián frondoso.",
      proof: [
        { id: "stone", type: "text", prompt: "¿De qué piedra está hecho el muro que protege el santuario?", accept: ["cantera"], hint: "Es la piedra labrada típica de las construcciones del Bajío.", reward: 50 },
        { id: "guardian", type: "photo", prompt: "Captura la imagen del guardián frondoso desde el santuario.", reward: 50 }
      ]
    }
  ],

  pages: {
    reveal: "La palabra del sello es",
    revealHelp: "Regresa a tu tableta Sheikah y pronúnciala para que el guardián te reciba.",
    back: "Volver a la tableta",
    forestDiary: "¿No recuerdas la canción? Búscala en el Diario de tu tableta Sheikah.",
    forestFallback: "¿No puedes cambiar la dirección? Toca aquí para entrar al bosque."
  },

  mail: {
    scroll: {
      subject: "Un pergamino del {temple}",
      eyebrow: "Pergamino sellado",
      lines: [
        "{hero}, el guardián del {temple} ha sentido tu llegada.",
        "Antes de entregarte el fragmento, deberás superar su prueba: {puzzle}.",
        "Rompe el sello y sigue lo que el pergamino te diga."
      ],
      button: "Romper el sello",
      footer: "Si el pergamino no abre aquí, ábrelo en Safari."
    },
    forest: {
      subject: "El nombre del gran guardián",
      eyebrow: "El Bosque Perdido",
      lines: [
        "Encontraste la salida del Bosque Perdido.",
        "Al final del camino, un árbol inmenso despertó y te susurró su nombre:"
      ],
      after: "Regresa a tu tableta y pronúncialo."
    },
    letterSubject: "Una carta para la heroína",
    alerts: {
      arrive: "📍 {hero} llegó al {temple}",
      fragment: "🔺 {hero} obtuvo el {fragment}",
      side: "📷 Misión cumplida: {quest}",
      final: "🏆 {hero} reunió la Trifuerza"
    }
  },

  sideQuests: [
    { id: "coffee", type: "photo", title: "La poción del viajero", text: "Toda heroína necesita energía. Consigue un café con tu compañero y captura la poción como prueba.", reward: 25 },
    { id: "beer", type: "photo", title: "La taberna de la plaza", text: "Ya que andan por la gran plaza, hagan una parada en la taberna como la otra vez y brinden con una cerveza. Captura el brindis como prueba.", reward: 25 },
    { id: "together", type: "photo", title: "El recuerdo de la aventura", text: "Las leyendas se escriben, pero también se retratan. Tómense una foto juntos durante el día.", reward: 20 },
    { id: "oracle", type: "oracle", title: "Las preguntas del Oráculo", text: "El Oráculo pondrá a prueba lo que sabes del Crepúsculo. Solo tienes un intento por pregunta.", reward: 30 }
  ],

  oracle: [
    { q: "En Twilight Princess, ¿en qué animal se transforma Link dentro del Crepúsculo?", options: ["Zorro", "Lobo", "Halcón", "Perro"], answer: 1, reward: 10 },
    { q: "¿Cómo se llama la aldea donde vive Link al inicio de Twilight Princess?", options: ["Kakariko", "Hatelia", "Ordon", "Kokiri"], answer: 2, reward: 10 },
    { q: "¿Quién usurpó el trono del Crepúsculo y maldijo a Midna?", options: ["Ganondorf", "Zant", "Ghirahim", "Vaati"], answer: 1, reward: 10 }
  ],

  shop: [
    { id: "miniso", custom: true, name: "Tesoro de Miniso", text: "Canjea las rupias que quieras en Miniso. Una rupia vale un peso." },
    { id: "takis", name: "Takis de fuego", price: 30, text: "Botín picante para el santuario final." },
    { id: "snack", name: "Botana misteriosa", price: 30, text: "Tu compañero elige. Confía en él." }
  ],

  books: [
    { fragment: "valor", fragmentName: "Fragmento del Valor", title: "Hyrule Historia", text: "La historia y la cronología de Hyrule.", color: "#47c46b", cover: "assets/images/hyrule-historia.webp" },
    { fragment: "sabiduria", fragmentName: "Fragmento de la Sabiduría", title: "Enciclopedia", text: "Todo lo que existe en Hyrule, objeto por objeto.", color: "#4a8df0", cover: "assets/images/enciclopedia.webp" },
    { fragment: "poder", fragmentName: "Fragmento del Poder", title: "Arte y Artefactos", text: "Treinta años de arte de la leyenda.", color: "#e0563f", cover: "assets/images/arte-y-artefactos.webp" }
  ],
  collectionName: "The Legend of Zelda: Goddess Collection",

  letter: {
    title: "Para la heroína",
    paragraphs: [
      "Estar contigo es la mejor aventura que haya vivido. Cada día a tu lado me hace ver la suerte que tengo por contar con alguien como tú en mi vida día a día. Te has vuelto parte de mi ser y por quien quiero crecer y ser mejor. Eres el amor de mi vida y las palabras no son suficientes para poder expresar todo mi amor por ti. Amo tu personalidad, tus ideas, tu rostro, tu cuerpo, amo despertar cada mañana con la seguridad de que estás a mi lado. Todos los días me despierto agradeciéndole a Dios por la oportunidad de poder formar parte de tu vida, porque en serio no puedo parar de amarte, nadie puede detener lo que siento por ti ni lo que sentiré, porque esto es único.",
      "Desde el primer momento que te vi sabía que eras alguien especial, alguien que formaría una parte importantísima de mi vida, ¡y míranos! Juntos festejando una vez más tu cumpleaños número 25. Realmente es indescriptible la sensación que tuve y que sigo teniendo al verte por primera vez, fuiste alguien tan familiar para mí desde el primer momento, quise conocer más de Litay, saber más de ti, perderme entre tus encantos y no salir jamás. Amo sentir esto porque sé que no es algo que se descarte como si nada, amo sentir amor, amo amarte.",
      "Quiero y deseo seguir pasando más cumpleaños a tu lado, más reuniones familiares, más atardeceres juntos, más vacaciones, más conciertos, más viajes, más estadías en cama, más enfermedades cuidándonos, más vistas al cielo, más vistas a lo natural y quiero sobre todo pasar mi vida junto a ti. Tú eres lo que verdaderamente quiero y no me arrepiento. Es tan maravilloso haber sentido desde el primer momento esto y seguirlo sintiendo cada vez más y más, amo sentirlo en cada parte de mi cuerpo y saber que lo comparto contigo, con la mujer más maravillosa del mundo. Te amo mi amor, y deseo seguir pasando más experiencias a tu lado.",
      "Eres el amor de mi vida, y eso jamás lo olvides mi amor."
    ],
    signature: "Tu compañero de aventuras para toda la vida"
  }
};
