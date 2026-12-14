// Public catalog state for Vercel (serverless). Mirrors getPublicState() in src/server/store.ts
// with seed defaults: no bookings, no personal data. Regenerate from src/lib/catalog.ts if the catalog changes.
const PUBLIC_STATE = {
  "vessels": [
    {
      "id": "lady-joana",
      "name": "Lady Joana",
      "brandFit": [
        "catamaran",
        "despedidas"
      ],
      "category": "shared",
      "year": 2022,
      "loa": "24.0 m",
      "beam": "10.5 m",
      "maxGuests": 140,
      "cabins": 2,
      "homePorts": [
        "lloret",
        "blanes",
        "tossa"
      ],
      "sharedTicketPrice": 50,
      "privateHalfDayPrice": 2450,
      "privateFullDayPrice": 3900,
      "status": "available",
      "exteriorImg": "/src/assets/images/fleet_lady_joana_1796985352834.jpg",
      "deckImg": "/src/assets/images/onboard_mediterranean_dining_1796985353713.jpg",
      "isIllustrativeMedia": true,
      "accessibilityNote": {
        "es": "Cubierta principal amplia con pasarela de embarque asistida; consultar acceso PMR según muelle.",
        "ca": "Coberta principal àmplia amb passarel·la assistida; consultar accés PMR segons moll.",
        "en": "Wide main deck with assisted boarding ramp; PMR access varies by beach or harbor pier.",
        "fr": "Pont principal spacieux avec rampe assistée ; accès PMR selon le quai.",
        "de": "Breites Hauptdeck mit Einstiegsrampe; Barrierefreiheit je nach Anleger anfragen.",
        "it": "Ponte principale ampio con rampa assistita; accessibilità da confermare per pontile.",
        "pt": "Convés principal amplo com rampa assistida; confirmar acessibilidade por cais.",
        "nl": "Ruim hoofddek met instaploopplank; toegankelijkheid per steiger op aanvraag.",
        "ru": "Широкая главная палуба с трапом; условия для маломобильных гостей уточняются по причалу.",
        "pl": "Szeroki pokład główny z trapem; dostępność dla osób z ograniczoną mobilnością zależy od portu."
      },
      "includedSummary": {
        "es": [
          "Tripulación titulada",
          "Fondeo en cala y baño",
          "Colchonetas / zona solárium",
          "Música a bordo"
        ],
        "ca": [
          "Tripulació titulada",
          "Fondeig en cala i bany",
          "Matalassos / solàrium",
          "Música a bord"
        ],
        "en": [
          "Certified crew",
          "Cove anchoring & swim stop",
          "Sundeck cushions",
          "Onboard sound system"
        ],
        "fr": [
          "Équipage diplômé",
          "Mouillage en crique et baignade",
          "Bains de soleil",
          "Système audio à bord"
        ],
        "de": [
          "Zertifizierte Crew",
          "Bucht-Ankerstopp & Baden",
          "Sonnendeck",
          "Bordsoundanlage"
        ],
        "it": [
          "Equipaggio qualificato",
          "Sosta in cala e bagno",
          "Prendisole",
          "Impianto audio a bordo"
        ],
        "pt": [
          "Tripulação certificada",
          "Parada em enseada para banho",
          "Solário",
          "Som a bordo"
        ],
        "nl": [
          "Gecertificeerde bemanning",
          "Ankeren in baai & zwemmen",
          "Zonnedek",
          "Geluidssysteem aan boord"
        ],
        "ru": [
          "Лицензированный экипаж",
          "Стоянка в бухте и купание",
          "Матрасы для загара",
          "Музыка на борту"
        ],
        "pl": [
          "Licencjonowana załoga",
          "Postój w zatoce i kąpiel",
          "Strefa słoneczna",
          "Nagłośnienie na pokładzie"
        ]
      },
      "description": {
        "es": "Catamarán de gran eslora para travesías costeras entre Blanes, Lloret y Tossa de Mar. Amplias redes de proa, barra central y cubierta despejada para grupos, familias y celebraciones.",
        "ca": "Catamarà de gran eslora per a travessies costaneres entre Blanes, Lloret i Tossa de Mar. Àmplies xarxes de proa, barra central i coberta per a grups i famílies.",
        "en": "High-capacity coastal catamaran operating between Blanes, Lloret de Mar, and Tossa de Mar. Expansive bow nets, central bar, and open deck for families and groups.",
        "fr": "Catamaran de grande capacité naviguant entre Blanes, Lloret de Mar et Tossa de Mar. Grands filets avant, bar central et pont ouvert.",
        "de": "Großraum-Katamaran für Küstentörns zwischen Blanes, Lloret de Mar und Tossa de Mar mit Bugnetzen, zentraler Bar und offenem Sonnendeck.",
        "it": "Catamarano ad alta capacità operativo tra Blanes, Lloret de Mar e Tossa de Mar, con ampie reti a prua, bar centrale e ponte aperto.",
        "pt": "Catamarã de grande porte operando entre Blanes, Lloret de Mar e Tossa de Mar, com amplas redes de proa, bar central e convés aberto.",
        "nl": "Ruime kustcatamaran tussen Blanes, Lloret de Mar en Tossa de Mar met boegnetten, centrale bar en open dek.",
        "ru": "Крупный прибрежный катамаран для маршрутов между Бланесом, Льоретом и Тоссой-де-Мар с носовыми сетками, баром и просторной палубой.",
        "pl": "Duży katamaran przybrzeżny kursujący między Blanes, Lloret de Mar i Tossą de Mar z siatkami dziobowymi, barem i przestronnym pokładem."
      }
    },
    {
      "id": "sensation-iii",
      "name": "Sensation III",
      "brandFit": [
        "catamaran",
        "despedidas"
      ],
      "category": "party",
      "year": 2023,
      "loa": "23.0 m",
      "beam": "8.0 m",
      "maxGuests": 123,
      "cabins": 2,
      "homePorts": [
        "lloret",
        "fenals",
        "blanes"
      ],
      "sharedTicketPrice": 50,
      "privateHalfDayPrice": 2250,
      "privateFullDayPrice": 3600,
      "status": "available",
      "exteriorImg": "/src/assets/images/fleet_sensation_deck_1796985350757.jpg",
      "deckImg": "/src/assets/images/hero_despedidas_sunset_1796985349889.jpg",
      "isIllustrativeMedia": true,
      "accessibilityNote": {
        "es": "Embarque seco en playa por escalera de proa; cubierta amplia con asientos para 123 plazas y aseos en popa.",
        "ca": "Embarcament en platja per escala de proa; coberta àmplia amb seients per a 123 places i lavabos.",
        "en": "Dry beach boarding via bow ladder; 123-seat open deck with shade awning and aft restrooms.",
        "fr": "Embarquement sur la plage par échelle d’étrave ; pont 123 places avec taud et sanitaires.",
        "de": "Strandeinstieg über Bugleiter; 123 Sitzplätze, Sonnensegel und Bordtoiletten.",
        "it": "Imbarco in spiaggia con scaletta di prua; ponte da 123 posti con tendalino e servizi.",
        "pt": "Embarque na praia por escada de proa; convés para 123 passageiros com toldo.",
        "nl": "Strandinstap via boegladder; 123 zitplaatsen, zonneluifel en toiletten.",
        "ru": "Посадка с пляжа по носовому трапу; палуба на 123 места с тентом и туалетами.",
        "pl": "Wejście z plaży po trapie dziobowym; pokład dla 123 osób z zadaszeniem i toaletami."
      },
      "includedSummary": {
        "es": [
          "23 × 8 m · 123 plazas",
          "DJ, animador y barbacoa",
          "Esnórquel y colchonetas gigantes",
          "Toldo, neveras y escalera proa"
        ],
        "ca": [
          "23 × 8 m · 123 places",
          "DJ, animador i barbacoa",
          "Esnòrquel i matalassos gegants",
          "Tendall, neveres i escala proa"
        ],
        "en": [
          "23 × 8 m · 123 guests",
          "DJ, host & BBQ grill",
          "Snorkel gear & giant mats",
          "Awning, coolers & bow ladder"
        ],
        "fr": [
          "23 × 8 m · 123 places",
          "DJ, animateur et barbecue",
          "Snorkeling et tapis géants",
          "Taud, glacières et échelle"
        ],
        "de": [
          "23 × 8 m · 123 Plätze",
          "DJ, Animateur & BBQ-Grill",
          "Schnorchel & Riesenmatten",
          "Sonnensegel & Bugleiter"
        ],
        "it": [
          "23 × 8 m · 123 posti",
          "DJ, animazione e barbecue",
          "Snorkeling e materassini XXL",
          "Tendalino, frigo e scaletta"
        ],
        "pt": [
          "23 × 8 m · 123 lugares",
          "DJ, animador e churrasco",
          "Snorkel e colchões gigantes",
          "Toldo, geleiras e escada"
        ],
        "nl": [
          "23 × 8 m · 123 plaatsen",
          "DJ, entertainer & BBQ",
          "Snorkelsets & reuzenmatten",
          "Luifel, koelers & boegladder"
        ],
        "ru": [
          "23 × 8 м · 123 места",
          "DJ, аниматор и барбекю",
          "Снорклинг и гигантские маты",
          "Тент, холодильники и носовой трап"
        ],
        "pl": [
          "23 × 8 m · 123 miejsca",
          "DJ, animator i grill BBQ",
          "Snorkeling i gigantyczne materace",
          "Zadaszenie, lodówki i trap"
        ]
      },
      "description": {
        "es": "Catamarán insignia de 23 m de eslora y 8 m de manga (123 plazas) con toldo, solárium en proa, neveras, asientos para todo el pasaje, escalera de baño, esnórquel, colchonetas gigantes y escalera de proa en playa.",
        "ca": "Catamarà insígnia de 23 m d’eslora i 8 m de mànega (123 places) amb tendall, solàrium en proa, neveres, escala de bany, esnòrquel, matalassos gegants i escala de proa.",
        "en": "Flagship 23 m × 8 m party & excursion catamaran (123 capacity) fitted with shade awning, bow solarium, coolers, full seating, swim ladder, snorkel sets, giant floating mats, and beach bow ladder.",
        "fr": "Catamaran amiral de 23 m × 8 m (123 places) équipé de taud, solarium avant, glacières, assises complètes, échelle de bain, snorkeling et tapis géants.",
        "de": "Flaggschiff-Katamaran (23 × 8 m, 123 Plätze) mit Sonnensegel, Bug-Solarium, Kühlboxen, Sitzplätzen für alle Gäste, Badeleiter, Schnorchelsets und Riesen-Badematten.",
        "it": "Catamarano ammiraglio 23 × 8 m (123 posti) con tendalino, solarium di prua, frigo, posti a sedere per tutti, scaletta bagno, snorkeling e materassini giganti.",
        "pt": "Catamarã principal de 23 × 8 m (123 lugares) com toldo, solário de proa, geleiras, assentos para todos, escada de banho, snorkel e colchões gigantes.",
        "nl": "Vlaggenschip-catamaran van 23 × 8 m (123 plaatsen) met luifel, boegzonnedek, koelers, zitplaatsen voor iedereen, zwemtrap, snorkelsets en reuzenmatten.",
        "ru": "Флагманский катамаран 23 × 8 м на 123 места: тент от солнца, носовой солярий, холодильники, сиденья для всех, трап для купания, снорклинг и гигантские матрасы.",
        "pl": "Flagowy katamaran 23 × 8 m (123 miejsca) z zadaszeniem, solarium dziobowym, lodówkami, miejscami siedzącymi, drabinką kąpielową, sprzętem do snorkelingu i gigantycznymi materacami."
      }
    },
    {
      "id": "bluesail-private",
      "name": "Catamarán Privado Sailing 46",
      "brandFit": [
        "catamaran"
      ],
      "category": "private",
      "year": 2024,
      "loa": "14.2 m",
      "beam": "7.6 m",
      "maxGuests": 12,
      "cabins": 4,
      "homePorts": [
        "blanes",
        "lloret",
        "tossa"
      ],
      "sharedTicketPrice": 115,
      "privateHalfDayPrice": 1250,
      "privateFullDayPrice": 2150,
      "status": "available",
      "exteriorImg": "/src/assets/images/hero_catamaran_sailing_1796985351785.jpg",
      "deckImg": "/src/assets/images/onboard_mediterranean_dining_1796985353713.jpg",
      "isIllustrativeMedia": true,
      "accessibilityNote": {
        "es": "Acceso desde pantalán de puerto en Blanes; escalera de baño plegable en popa.",
        "ca": "Accés des de pantalà de port a Blanes; escala de bany plegable a popa.",
        "en": "Harbor pier boarding from Blanes; folding stainless swim ladder aft.",
        "fr": "Accès depuis le ponton au port de Blanes ; échelle de bain à l’arrière.",
        "de": "Zustieg über Hafensteg in Blanes; ausklappbare Badeleiter am Heck.",
        "it": "Accesso dal pontile del porto di Blanes; scaletta bagno a poppa.",
        "pt": "Embarque pelo píer do porto de Blanes; escada de banho na popa.",
        "nl": "Aan boord via havensteiger in Blanes; uitklapbare zwemtrap achterop.",
        "ru": "Посадка с причала в порту Бланеса; удобная лестница для спуска в воду на корме.",
        "pl": "Wejście z pomostu portowego w Blanes; składana drabinka kąpielowa na rufie."
      },
      "includedSummary": {
        "es": [
          "Patrón privado incluido",
          "Paddle surf y snorkel",
          "Nevera y menaje",
          "Combustible litoral"
        ],
        "ca": [
          "Patró privat inclòs",
          "Paddle surf i snorkel",
          "Nevera i parament",
          "Combustible litoral"
        ],
        "en": [
          "Private skipper included",
          "SUP & snorkel gear",
          "Chilled cooler & tableware",
          "Coastal fuel"
        ],
        "fr": [
          "Skipper privé inclus",
          "Paddle et snorkeling",
          "Glacière et vaisselle",
          "Carburant côtier"
        ],
        "de": [
          "Privater Skipper inkl.",
          "SUP & Schnorchelset",
          "Kühlbox & Geschirr",
          "Küstentreibstoff"
        ],
        "it": [
          "Skipper privato incluso",
          "SUP e snorkeling",
          "Frigo e stoviglie",
          "Carburante costiero"
        ],
        "pt": [
          "Capitão privado incluído",
          "SUP e snorkel",
          "Geladeira e louça",
          "Combustível costeiro"
        ],
        "nl": [
          "Privéschipper inbegrepen",
          "SUP & snorkelsets",
          "Koelbox & servies",
          "Kustbrandstof"
        ],
        "ru": [
          "Личный капитан включён",
          "Сапборды и маски для снорклинга",
          "Холодильник и посуда",
          "Прибрежное топливо"
        ],
        "pl": [
          "Prywatny skiper w cenie",
          "Deski SUP i zestawy do snorkelingu",
          "Lodówka i zastawa",
          "Paliwo przybrzeżne"
        ]
      },
      "description": {
        "es": "Velero catamarán privado para grupos reducidos de hasta 12 personas: familias, aniversarios íntimos o incentivos ejecutivos desde Blanes y Lloret.",
        "ca": "Veler catamarà privat per a grups reduïts de fins a 12 persones: famílies, aniversaris íntims o incentius executius.",
        "en": "Private sailing catamaran tailored for intimate groups up to 12 guests: families, milestone celebrations, or executive incentives.",
        "fr": "Catamaran à voile privé pour petits groupes jusqu’à 12 personnes : familles, anniversaires ou séminaires.",
        "de": "Privater Segelkatamaran für kleine Gruppen bis 12 Gäste: Familien, Jubiläen oder Executive-Incentives.",
        "it": "Catamarano a vela privato per piccoli gruppi fino a 12 ospiti: famiglie, ricorrenze o incentive aziendali.",
        "pt": "Catamarã à vela privado para grupos de até 12 pessoas: famílias, aniversários ou eventos corporativos.",
        "nl": "Privé-zeilcatamaran voor groepen tot 12 gasten: families, vieringen of zakelijke uitjes.",
        "ru": "Частный парусный катамаран для камерных компаний до 12 гостей: семей, юбилеев или деловых встреч.",
        "pl": "Prywatny katamaran żaglowy dla małych grup do 12 osób: rodzin, rocznic lub wyjazdów firmowych."
      }
    },
    {
      "id": "corporate-flotilla",
      "name": "Costa Brava Event Fleet",
      "brandFit": [
        "catamaran",
        "despedidas"
      ],
      "category": "corporate",
      "year": 2024,
      "loa": "24.0 m × 2",
      "beam": "10.5 m",
      "maxGuests": 240,
      "cabins": 4,
      "homePorts": [
        "lloret",
        "blanes",
        "tossa"
      ],
      "sharedTicketPrice": 55,
      "privateHalfDayPrice": 3800,
      "privateFullDayPrice": 6200,
      "status": "available",
      "exteriorImg": "/src/assets/images/cove_cala_canyelles_1796985350676.jpg",
      "deckImg": "/src/assets/images/onboard_mediterranean_dining_1796985353713.jpg",
      "isIllustrativeMedia": true,
      "accessibilityNote": {
        "es": "Coordinación logística de embarque simultáneo para colegios, agencias y grandes grupos.",
        "ca": "Coordinació logística d’embarcament simultani per a escoles, agències i grans grups.",
        "en": "Coordinated simultaneous boarding logistics for schools, agencies, and large corporate groups.",
        "fr": "Logistique d’embarquement simultané pour écoles, agences et grands groupes.",
        "de": "Koordiniertes Gruppen-Boarding für Schulen, Agenturen und Firmenevents.",
        "it": "Logistica di imbarco coordinata per scuole, agenzie e grandi gruppi aziendali.",
        "pt": "Logística coordenada de embarque para escolas, agências e grandes grupos.",
        "nl": "Gecoördineerde groepsinscheping voor scholen, bureaus en bedrijfsevenementen.",
        "ru": "Координированная одновременная посадка для школ, агентств и корпоративных групп.",
        "pl": "Skoordynowana logistyka jednoczesnego wejścia dla szkół, agencji i dużych firm."
      },
      "includedSummary": {
        "es": [
          "Coordinador de evento",
          "Catering y bebidas a medida",
          "Megafonía y micrófono",
          "Seguro RC ampliado"
        ],
        "ca": [
          "Coordinador d’esdeveniment",
          "Càtering i begudes a mida",
          "Megafonia i micròfon",
          "Assegurança RC ampliada"
        ],
        "en": [
          "Dedicated event coordinator",
          "Custom catering & bar",
          "PA & wireless mic",
          "Extended liability cover"
        ],
        "fr": [
          "Coordinateur dédié",
          "Traiteur et bar sur mesure",
          "Sono et micro sans fil",
          "Assurance RC étendue"
        ],
        "de": [
          "Event-Koordinator",
          "Individuelles Catering",
          "PA & Funkmikrofon",
          "Erweiterte Haftpflicht"
        ],
        "it": [
          "Coordinatore evento",
          "Catering e bar su misura",
          "Impianto voce e microfono",
          "Copertura RC estesa"
        ],
        "pt": [
          "Coordenador dedicado",
          "Catering e bar sob medida",
          "Som e microfone",
          "Seguro RC ampliado"
        ],
        "nl": [
          "Eventcoördinator",
          "Maatwerk catering & bar",
          "Omroepinstallatie",
          "Uitgebreide dekking"
        ],
        "ru": [
          "Координатор мероприятия",
          "Индивидуальный кейтеринг и бар",
          "Громкая связь и микрофон",
          "Расширенная страховка"
        ],
        "pl": [
          "Dedykowany koordynator",
          "Catering i bar na zamówienie",
          "Nagłośnienie i mikrofon",
          "Rozszerzone ubezpieczenie"
        ]
      },
      "description": {
        "es": "Operativa conjunta de catamaranes para colegios, team building corporativo, congresos y macro-despedidas entre Blanes, Lloret y Tossa de Mar.",
        "ca": "Operativa conjunta de catamarans per a escoles, team building corporatiu, congressos i grans celebracions.",
        "en": "Coordinated catamaran charter capacity for schools, corporate team building, MICE events, and large group celebrations.",
        "fr": "Capacité coordonnée de catamarans pour écoles, team building d’entreprise et grands événements.",
        "de": "Kombinierte Katamaran-Kapazität für Schulausflüge, Corporate Team Building und Großgruppen.",
        "it": "Operatività combinata di catamarani per scuole, team building aziendale e grandi gruppi.",
        "pt": "Operação combinada de catamarãs para escolas, eventos corporativos e grandes celebrações.",
        "nl": "Gecombineerde catamarancapaciteit voor scholen, teambuilding en grote groepen.",
        "ru": "Совместная вместимость флота для школьных экскурсий, тимбилдинга, конгрессов и крупных праздников.",
        "pl": "Połączona flota katamaranów dla wycieczek szkolnych, wyjazdów integracyjnych MICE i dużych uroczystości."
      }
    }
  ],
  "settings": {
    "sharedAdultFare": 50,
    "sharedMinorFare": 35,
    "historicalReferenceNote": "Tarifa orientativa 2026: 50 € adulto (referencia estacional estándar anterior: 48 € adulto / 22 € menores <12 años, editable desde Gestión).",
    "whatsappNumber": "+34644022889",
    "officePhoneBlanes": "+34 872 72 32 50",
    "officePhoneLloret": "+34 972 10 86 47",
    "contactEmail": "info@bluesailcostabrava.com",
    "officeAddress": "Port de Blanes · Passeig Maestrança 109, Local 1, 17300 Blanes, Girona",
    "googleReviewsRating": "5.0 / 5",
    "googleReviewsUrl": "https://maps.google.com/?q=Blue+Sail+Costa+Brava+Port+de+Blanes",
    "officialBookingEngineUrl": "https://fareharbor.com/embeds/book/catamaranlloret/?full-items=yes&flow=935351",
    "bookingProviderName": "FareHarbor / Helisocode",
    "weatherAdvisory": "Navegación activa entre Blanes, Lloret de Mar y Tossa de Mar. Todas las rutas están sujetas a condiciones meteorológicas y criterio del capitán.",
    "seasonActive": "Temporada Costa Brava 2026"
  }
};
export default function handler(req, res) {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Cache-Control', 'no-store');
  if (!['GET', 'HEAD'].includes(req.method)) { res.setHeader('Allow', 'GET, HEAD'); return res.status(405).json({ error: 'method_not_allowed' }); }
  if (req.method === 'HEAD') return res.status(200).end();
  return res.status(200).json(PUBLIC_STATE);
}
