import type { BoardingPort, BookingInput, BrandMode, DurationKey, LocaleCode } from './types.ts';

export type AtmosphereMode = 'morning' | 'afternoon' | 'sunset';

export interface VoyagePreset {
  id: string;
  brand: BrandMode;
  atmosphere: AtmosphereMode;
  portId: string;
  vesselId: string;
  duration: DurationKey;
  adults: number;
  minors: number;
  extras: BookingInput['extras'];
  label: Record<LocaleCode, string>;
  subtitle: Record<LocaleCode, string>;
}

export interface TimelineStop {
  offsetLabel: string;
  clockLabel: string;
  title: string;
  detail: string;
}

export const VOYAGE_PRESETS: VoyagePreset[] = [
  {
    id: 'preset-family-coves',
    brand: 'catamaran',
    atmosphere: 'morning',
    portId: 'lloret',
    vesselId: 'lady-joana',
    duration: 'shared_3h',
    adults: 4,
    minors: 2,
    extras: {
      catering: true,
      openBar: false,
      djSound: false,
      waterToys: false,
      transfer: false,
    },
    label: {
      es: 'Familia & Calas (6 pax)',
      ca: 'Família & Cales (6 pax)',
      en: 'Family & Coves (6 pax)',
      fr: 'Famille & Criques (6 pax)',
      de: 'Familie & Buchten (6 Pax)',
      it: 'Famiglia & Cale (6 pax)',
      pt: 'Família & Enseadas (6 pax)',
      nl: 'Gezin & Baaien (6 pax)',
      ru: 'Семья и бухты (6 чел.)',
      pl: 'Rodzina i Zatoki (6 os.)',
    },
    subtitle: {
      es: 'Lloret → Cala Canyelles · 3 h · Pica-pica',
      ca: 'Lloret → Cala Canyelles · 3 h · Pica-pica',
      en: 'Lloret → Cala Canyelles · 3h · Snacks',
      fr: 'Lloret → Cala Canyelles · 3 h · Tapas',
      de: 'Lloret → Cala Canyelles · 3 Std. · Snacks',
      it: 'Lloret → Cala Canyelles · 3 h · Snack',
      pt: 'Lloret → Cala Canyelles · 3 h · Petiscos',
      nl: 'Lloret → Cala Canyelles · 3 u · Hapjes',
      ru: 'Льорет → Кала-Каньельес · 3 ч',
      pl: 'Lloret → Cala Canyelles · 3 godz.',
    },
  },
  {
    id: 'preset-sunset-party',
    brand: 'despedidas',
    atmosphere: 'sunset',
    portId: 'lloret',
    vesselId: 'sensation-iii',
    duration: 'shared_4h_party',
    adults: 14,
    minors: 0,
    extras: {
      catering: true,
      openBar: true,
      djSound: true,
      waterToys: false,
      transfer: false,
    },
    label: {
      es: 'Partyboat Compartido 4 h (14 pax)',
      ca: 'Partyboat Compartit 4 h (14 pax)',
      en: 'Shared 4h Party Catamaran (14 pax)',
      fr: 'Partyboat Partagé 4 h (14 pax)',
      de: 'Shared 4h Partyboat (14 Pax)',
      it: 'Partyboat Condiviso 4 h (14 pax)',
      pt: 'Partyboat Compartilhado 4 h (14 pax)',
      nl: 'Gedeelde Partyboat 4 u (14 pax)',
      ru: 'Partyboat 4 часа (14 чел.)',
      pl: 'Partyboat 4 godz. (14 os.)',
    },
    subtitle: {
      es: '1 h ida + 2 h cala BBQ + 1 h DJ · 15:00 / 19:00',
      ca: '1 h anada + 2 h cala BBQ + 1 h DJ · 15:00 / 19:00',
      en: '1h sail + 2h cove BBQ + 1h DJ · 15:00 / 19:00',
      fr: '1 h aller + 2 h BBQ crique + 1 h DJ',
      de: '1 Std. Hin + 2 Std. Bucht BBQ + 1 Std. DJ',
      it: '1 h andata + 2 h cala BBQ + 1 h DJ',
      pt: '1 h ida + 2 h enseada BBQ + 1 h DJ',
      nl: '1 u heen + 2 u baai BBQ + 1 u DJ',
      ru: '1 ч путь + 2 ч бухта BBQ + 1 ч DJ',
      pl: '1 godz. rejs + 2 godz. zatoka BBQ + 1 godz. DJ',
    },
  },
  {
    id: 'preset-private-sail',
    brand: 'catamaran',
    atmosphere: 'afternoon',
    portId: 'blanes',
    vesselId: 'bluesail-private',
    duration: 'half_day',
    adults: 10,
    minors: 0,
    extras: {
      catering: true,
      openBar: false,
      djSound: false,
      waterToys: true,
      transfer: false,
    },
    label: {
      es: 'Vela Privada + SUP (10 pax)',
      ca: 'Vela Privada + SUP (10 pax)',
      en: 'Private Sail + SUP (10 pax)',
      fr: 'Voile Privée + Paddle (10 pax)',
      de: 'Privatsegeln + SUP (10 Pax)',
      it: 'Vela Privata + SUP (10 pax)',
      pt: 'Vela Privada + SUP (10 pax)',
      nl: 'Privé Zeilen + SUP (10 pax)',
      ru: 'Приватный парус + SUP (10 чел.)',
      pl: 'Prywatny Rejs + SUP (10 os.)',
    },
    subtitle: {
      es: 'Blanes → Santa Cristina · 4 h exclusivos',
      ca: 'Blanes → Santa Cristina · 4 h exclusives',
      en: 'Blanes → Santa Cristina · 4h exclusive',
      fr: 'Blanes → Santa Cristina · 4 h exclusives',
      de: 'Blanes → Santa Cristina · 4 Std. exklusiv',
      it: 'Blanes → Santa Cristina · 4 h esclusive',
      pt: 'Blanes → Santa Cristina · 4 h exclusivas',
      nl: 'Blanes → Santa Cristina · 4 u exclusief',
      ru: 'Бланес → Санта-Кристина · 4 ч',
      pl: 'Blanes → Santa Cristina · 4 godz.',
    },
  },
  {
    id: 'preset-school-mice',
    brand: 'catamaran',
    atmosphere: 'morning',
    portId: 'tossa',
    vesselId: 'corporate-flotilla',
    duration: 'full_day',
    adults: 45,
    minors: 0,
    extras: {
      catering: true,
      openBar: false,
      djSound: false,
      waterToys: true,
      transfer: true,
    },
    label: {
      es: 'Empresas & Colegios (45 pax)',
      ca: 'Empreses & Escoles (45 pax)',
      en: 'Corporate & Schools (45 pax)',
      fr: 'Entreprises & Écoles (45 pax)',
      de: 'Firmen & Schulen (45 Pax)',
      it: 'Aziende & Scuole (45 pax)',
      pt: 'Empresas & Escolas (45 pax)',
      nl: 'Bedrijven & Scholen (45 pax)',
      ru: 'Корпоратив / Школа (45 чел.)',
      pl: 'Firmy i Szkoły (45 os.)',
    },
    subtitle: {
      es: 'Día completo · Catering + Transfer',
      ca: 'Dia complet · Càtering + Transfer',
      en: 'Full day · Catering + Transfer',
      fr: 'Journée · Traiteur + Transfert',
      de: 'Ganztag · Catering + Transfer',
      it: 'Intera giornata · Catering + Transfer',
      pt: 'Dia inteiro · Catering + Transfer',
      nl: 'Hele dag · Catering + Transfer',
      ru: 'Полный день · Кейтеринг + Трансфер',
      pl: 'Cały dzień · Catering + Transfer',
    },
  },
];

function parseSlotMinutes(timeSlot: string): number {
  const match = timeSlot.match(/(\d{1,2}):(\d{2})/);
  if (!match) return 10 * 60 + 30;
  return Number(match[1]) * 60 + Number(match[2]);
}

function formatClock(totalMinutes: number): string {
  const normalized = ((totalMinutes % 1440) + 1440) % 1440;
  const h = Math.floor(normalized / 60);
  const m = normalized % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function getDurationTotalMinutes(duration: DurationKey): number {
  switch (duration) {
    case 'sunset_2h':
      return 120;
    case 'shared_3h':
      return 180;
    case 'shared_4h_party':
    case 'half_day':
      return 240;
    case 'full_day':
      return 480;
    case 'weekend':
      return 360;
  }
}

const TIMELINE_COPY: Record<
  LocaleCode,
  {
    boardingTitle: (port: string) => string;
    p4hBoardingDetail: string;
    p4hCruiseTitle: string;
    p4hCruiseDetail: string;
    p4hCoveTitle: string;
    p4hCoveDetail: string;
    p4hReturnTitle: string;
    p4hReturnDetail: string;
    p4hDisembarkTitle: (port: string) => string;
    p4hTransferOn: string;
    p4hTransferOff: string;
    stdCheckinTitle: (port: string) => string;
    stdCheckinDetail: string;
    stdSailTitle: string;
    stdSailDj: string;
    stdSailCalm: string;
    stdCoveTitle: string;
    stdSwim: string;
    stdSupSnorkel: string;
    stdCatering: string;
    stdOpenBar: string;
    stdReturnTitle: string;
    stdReturnSunset: string;
    stdReturnDay: string;
    stdArrivalTitle: (port: string) => string;
    stdArrivalTransfer: string;
    stdArrivalNormal: string;
  }
> = {
  es: {
    boardingTitle: (p) => `Embarque en ${p}`,
    p4hBoardingDetail: 'Acceso directo desde la arena por escalera de proa (sin mojarse) o pantalán.',
    p4hCruiseTitle: '1 h de navegación rumbo norte (Lloret → calas hacia Tossa)',
    p4hCruiseDetail: 'Música DJ en directo, animación y barra de bebidas (refrescos, cerveza y sangría).',
    p4hCoveTitle: '2 h fondeados en cala virgen (baño, colchonetas y barbacoa)',
    p4hCoveDetail: 'Colchonetas gigantes, material de esnórquel, barbacoa (hamburguesas, pollo marinado, ensalada de pasta) y fruta.',
    p4hReturnTitle: '1 h de navegación de regreso con sesión DJ',
    p4hReturnDetail: 'Vuelta costera frente a Cala Llevadó y Cala Canyelles con música, baile y puesta de sol.',
    p4hDisembarkTitle: (p) => `Desembarque en ${p}`,
    p4hTransferOn: 'Llegada a playa/muelle y enlace con transfer coordinado del grupo.',
    p4hTransferOff: 'Llegada a punto de origen tras 4 horas de travesía.',
    stdCheckinTitle: (p) => `Check-in en ${p}`,
    stdCheckinDetail: 'Validación de lista y embarque asistido.',
    stdSailTitle: 'Zarpe y navegación costera',
    stdSailDj: 'Izado de velas, sesión musical a bordo y recorrido frente a acantilados.',
    stdSailCalm: 'Izado de velas y travesía panorámica entre calas de la Costa Brava.',
    stdCoveTitle: 'Fondeo en cala resguardada',
    stdSwim: 'Parada de baño con escalera en popa',
    stdSupSnorkel: 'SUP y esnórquel desplegados',
    stdCatering: 'Servicio de barbacoa / catering a bordo',
    stdOpenBar: 'Barra libre activa',
    stdReturnTitle: 'Rumbo de regreso a puerto',
    stdReturnSunset: 'Navegación al atardecer con vistas iluminadas de la bahía.',
    stdReturnDay: 'Vuelta costera tranquila y desembarque en muelle de origen.',
    stdArrivalTitle: (p) => `Llegada a ${p}`,
    stdArrivalTransfer: 'Desembarque y enlace con transfer coordinado del grupo.',
    stdArrivalNormal: 'Fin de travesía y desembarque en muelle.',
  },
  ca: {
    boardingTitle: (p) => `Embarcament a ${p}`,
    p4hBoardingDetail: 'Accés directe des de la sorra per escala de proa (sense mullar-se) o pantalà.',
    p4hCruiseTitle: '1 h de navegació rumb nord (Lloret → cales cap a Tossa)',
    p4hCruiseDetail: 'Música DJ en directe, animació i barra de begudes (refrescos, cervesa i sangria).',
    p4hCoveTitle: '2 h fondejats en cala verge (bany, matalassos i barbacoa)',
    p4hCoveDetail: 'Matalassos gegants, esnòrquel, barbacoa (hamburgueses, pollastre marinat, amanida de pasta) i fruita.',
    p4hReturnTitle: '1 h de navegació de tornada amb sessió DJ',
    p4hReturnDetail: 'Tornada costanera davant Cala Llevadó i Cala Canyelles amb música i posta de sol.',
    p4hDisembarkTitle: (p) => `Desembarcament a ${p}`,
    p4hTransferOn: 'Arribada a platja/moll i enllaç amb transfer coordinat del grup.',
    p4hTransferOff: 'Arribada al punt d’origen després de 4 hores de travessia.',
    stdCheckinTitle: (p) => `Check-in a ${p}`,
    stdCheckinDetail: 'Validació de llista i embarcament assistit.',
    stdSailTitle: 'Salpada i navegació costanera',
    stdSailDj: 'Hissada de veles, sessió musical a bord i recorregut davant penya-segats.',
    stdSailCalm: 'Hissada de veles i travessia panoràmica entre cales de la Costa Brava.',
    stdCoveTitle: 'Fondeig en cala arrecerada',
    stdSwim: 'Parada de bany amb escala a popa',
    stdSupSnorkel: 'SUP i esnòrquel desplegats',
    stdCatering: 'Servei de barbacoa / càtering a bord',
    stdOpenBar: 'Barra lliure activa',
    stdReturnTitle: 'Rumb de retorn a port',
    stdReturnSunset: 'Navegació al capvespre amb vistes il·luminades de la badia.',
    stdReturnDay: 'Tornada costanera tranquil·la i desembarcament al moll d’origen.',
    stdArrivalTitle: (p) => `Arribada a ${p}`,
    stdArrivalTransfer: 'Desembarcament i enllaç amb transfer coordinat del grup.',
    stdArrivalNormal: 'Fi de travessia i desembarcament al moll.',
  },
  en: {
    boardingTitle: (p) => `Boarding at ${p}`,
    p4hBoardingDetail: 'Dry beach boarding directly from the sand via the bow ladder or harbor pier.',
    p4hCruiseTitle: '1h coastal sail north (Lloret → coves toward Tossa)',
    p4hCruiseDetail: 'Live DJ music, host entertainment, and drinks bar (soft drinks, beer & sangria).',
    p4hCoveTitle: '2h anchored in virgin cove (swim, giant mats & BBQ)',
    p4hCoveDetail: 'Giant floating mats, snorkel gear, freshly grilled BBQ (beef burgers, marinated chicken, pasta salad) & seasonal fruit.',
    p4hReturnTitle: '1h return cruise with live DJ session',
    p4hReturnDetail: 'Coastal sail past Cala Llevadó & Cala Canyelles with music, dancing, and sunset views.',
    p4hDisembarkTitle: (p) => `Disembark at ${p}`,
    p4hTransferOn: 'Arrival at beach/pier and transfer connection for your group.',
    p4hTransferOff: 'Return to departure pier after a full 4-hour voyage.',
    stdCheckinTitle: (p) => `Check-in at ${p}`,
    stdCheckinDetail: 'Guest manifest check and assisted boarding.',
    stdSailTitle: 'Departure & coastal sailing',
    stdSailDj: 'Hoisting sails, onboard music set, and scenic cliff cruising.',
    stdSailCalm: 'Hoisting sails and calm panoramic passage along Costa Brava coves.',
    stdCoveTitle: 'Anchored in sheltered cove',
    stdSwim: 'Swim stop via aft stainless ladder',
    stdSupSnorkel: 'SUP boards & snorkel gear deployed',
    stdCatering: 'BBQ / Mediterranean catering service onboard',
    stdOpenBar: 'Open bar active',
    stdReturnTitle: 'Return heading to harbor',
    stdReturnSunset: 'Golden-hour sunset sailing overlooking the illuminated bay.',
    stdReturnDay: 'Relaxed coastal return and disembarkation at origin pier.',
    stdArrivalTitle: (p) => `Arrival at ${p}`,
    stdArrivalTransfer: 'Disembarkation and coordinated group transfer.',
    stdArrivalNormal: 'End of voyage and pier disembarkation.',
  },
  fr: {
    boardingTitle: (p) => `Embarquement à ${p}`,
    p4hBoardingDetail: 'Embarquement au sec depuis la plage par échelle d’étrave ou ponton.',
    p4hCruiseTitle: '1 h de navigation cap nord (Lloret → criques vers Tossa)',
    p4hCruiseDetail: 'DJ en direct, animation et bar de boissons (softs, bière, sangria).',
    p4hCoveTitle: '2 h au mouillage en crique vierge (baignade, tapis XXL & BBQ)',
    p4hCoveDetail: 'Tapis géants, snorkeling, barbecue (burgers, poulet mariné, salade de pâtes) et fruits frais.',
    p4hReturnTitle: '1 h de retour côtier avec session DJ',
    p4hReturnDetail: 'Passage devant Cala Llevadó et Cala Canyelles avec musique et coucher de soleil.',
    p4hDisembarkTitle: (p) => `Débarquement à ${p}`,
    p4hTransferOn: 'Arrivée et correspondance avec votre transfert de groupe.',
    p4hTransferOff: 'Retour au point de départ après 4 h de croisière.',
    stdCheckinTitle: (p) => `Check-in à ${p}`,
    stdCheckinDetail: 'Contrôle des passagers et embarquement assisté.',
    stdSailTitle: 'Appareillage & navigation côtière',
    stdSailDj: 'Hissage des voiles, musique à bord et vue sur les falaises.',
    stdSailCalm: 'Navigation panoramique à la voile entre les criques.',
    stdCoveTitle: 'Mouillage en crique abritée',
    stdSwim: 'Pause baignade par l’échelle arrière',
    stdSupSnorkel: 'Paddle SUP & snorkeling déployés',
    stdCatering: 'Service barbecue / traiteur à bord',
    stdOpenBar: 'Open bar actif',
    stdReturnTitle: 'Cap retour vers le port',
    stdReturnSunset: 'Navigation au coucher du soleil sur la baie illuminée.',
    stdReturnDay: 'Retour côtier paisible et débarquement au quai.',
    stdArrivalTitle: (p) => `Arrivée à ${p}`,
    stdArrivalTransfer: 'Débarquement et transfert coordonné du groupe.',
    stdArrivalNormal: 'Fin de traversée et débarquement.',
  },
  de: {
    boardingTitle: (p) => `Einstieg in ${p}`,
    p4hBoardingDetail: 'Trockenes Strand-Boarding über die Bugleiter oder Hafensteg.',
    p4hCruiseTitle: '1 Std. Segeltörn Nordkurs (Lloret → Buchten Richtung Tossa)',
    p4hCruiseDetail: 'Live-DJ, Animation und Bordbar (Softdrinks, Bier & Sangria).',
    p4hCoveTitle: '2 Std. Ankerstopp in Naturbucht (Baden, Matten & BBQ)',
    p4hCoveDetail: 'Riesen-Badematten, Schnorchelsets, BBQ-Grill (Burger, mariniertes Hähnchen, Nudelsalat) & Obst.',
    p4hReturnTitle: '1 Std. Rückfahrt mit DJ-Session',
    p4hReturnDetail: 'Küstenfahrt vorbei an Cala Llevadó & Cala Canyelles mit Musik und Sonnenuntergang.',
    p4hDisembarkTitle: (p) => `Ankunft in ${p}`,
    p4hTransferOn: 'Ankunft am Strand/Steg und koordinierter Gruppentransfer.',
    p4hTransferOff: 'Rückkehr zum Ausgangspunkt nach 4 Stunden Fahrt.',
    stdCheckinTitle: (p) => `Check-in in ${p}`,
    stdCheckinDetail: 'Teilnehmer-Check und assistiertes Boarding.',
    stdSailTitle: 'Ablegen & Küstensegeln',
    stdSailDj: 'Segel setzen, Musikprogramm und Fahrt entlang der Klippen.',
    stdSailCalm: 'Segel setzen und ruhige Panoramafahrt durch die Buchten.',
    stdCoveTitle: 'Ankerstopp in geschützter Bucht',
    stdSwim: 'Badestopp über die Heck-Badeleiter',
    stdSupSnorkel: 'SUP-Boards & Schnorchel im Einsatz',
    stdCatering: 'BBQ / Bord-Catering serviert',
    stdOpenBar: 'Open Bar geöffnet',
    stdReturnTitle: 'Rückkurs zum Hafen',
    stdReturnSunset: 'Sonnenuntergangsfahrt vor der beleuchteten Bucht.',
    stdReturnDay: 'Entspannte Rückfahrt und Anlegen am Starthafen.',
    stdArrivalTitle: (p) => `Ankunft in ${p}`,
    stdArrivalTransfer: 'Ausstieg und koordinierter Gruppentransfer.',
    stdArrivalNormal: 'Ende des Törns und Ausstieg am Steg.',
  },
  it: {
    boardingTitle: (p) => `Imbarco a ${p}`,
    p4hBoardingDetail: 'Imbarco all’asciutto dalla spiaggia con scaletta di prua o pontile.',
    p4hCruiseTitle: '1 h di navigazione verso nord (Lloret → calette verso Tossa)',
    p4hCruiseDetail: 'DJ dal vivo, animazione e bar bevande (bibite, birra e sangria).',
    p4hCoveTitle: '2 h all’ancora in cala vergine (bagno, materassini & BBQ)',
    p4hCoveDetail: 'Materassini giganti, snorkeling, barbecue (hamburger, pollo marinato, insalata di pasta) e frutta.',
    p4hReturnTitle: '1 h di rientro costiero con DJ set',
    p4hReturnDetail: 'Rientro davanti a Cala Llevadó e Cala Canyelles con musica e tramonto.',
    p4hDisembarkTitle: (p) => `Sbarco a ${p}`,
    p4hTransferOn: 'Arrivo e collegamento con il transfer di gruppo.',
    p4hTransferOff: 'Rientro al punto di partenza dopo 4 ore di navigazione.',
    stdCheckinTitle: (p) => `Check-in a ${p}`,
    stdCheckinDetail: 'Verifica lista ospiti e imbarco assistito.',
    stdSailTitle: 'Partenza e navigazione costiera',
    stdSailDj: 'Vele issate, musica a bordo e rotta lungo le scogliere.',
    stdSailCalm: 'Vele issate e traversata panoramica tra le calette.',
    stdCoveTitle: 'Ancoraggio in cala riparata',
    stdSwim: 'Sosta bagno con scaletta a poppa',
    stdSupSnorkel: 'SUP e snorkeling disponibili',
    stdCatering: 'Servizio barbecue / catering a bordo',
    stdOpenBar: 'Open bar attivo',
    stdReturnTitle: 'Rotta di rientro in porto',
    stdReturnSunset: 'Navigazione al tramonto sulla baia illuminata.',
    stdReturnDay: 'Rientro costiero tranquillo al pontile di origine.',
    stdArrivalTitle: (p) => `Arrivo a ${p}`,
    stdArrivalTransfer: 'Sbarco e transfer coordinato del gruppo.',
    stdArrivalNormal: 'Fine escursione e sbarco.',
  },
  pt: {
    boardingTitle: (p) => `Embarque em ${p}`,
    p4hBoardingDetail: 'Embarque seco direto da areia pela escada de proa ou píer.',
    p4hCruiseTitle: '1 h navegando rumo norte (Lloret → enseadas até Tossa)',
    p4hCruiseDetail: 'DJ ao vivo, animação e bar de bebidas (refrigerantes, cerveja e sangria).',
    p4hCoveTitle: '2 h ancorados em enseada preservada (banho, colchões e BBQ)',
    p4hCoveDetail: 'Colchões gigantes, snorkel, churrasco (hambúrgueres, frango marinado, salada de massa) e frutas.',
    p4hReturnTitle: '1 h de retorno costeiro com set de DJ',
    p4hReturnDetail: 'Regresso por Cala Llevadó e Cala Canyelles com música e pôr do sol.',
    p4hDisembarkTitle: (p) => `Desembarque em ${p}`,
    p4hTransferOn: 'Chegada e conexão com o transfer do grupo.',
    p4hTransferOff: 'Retorno ao ponto de partida após 4 horas de passeio.',
    stdCheckinTitle: (p) => `Check-in em ${p}`,
    stdCheckinDetail: 'Conferência de lista e embarque assistido.',
    stdSailTitle: 'Saída e navegação costeira',
    stdSailDj: 'Velas içadas, música a bordo e vistas das falésias.',
    stdSailCalm: 'Velas içadas e travessia panorâmica entre enseadas.',
    stdCoveTitle: 'Fundeio em enseada abrigada',
    stdSwim: 'Parada para banho com escada na popa',
    stdSupSnorkel: 'SUP e snorkel disponíveis',
    stdCatering: 'Serviço de churrasco / catering a bordo',
    stdOpenBar: 'Open bar ativo',
    stdReturnTitle: 'Rumo de volta ao porto',
    stdReturnSunset: 'Navegação ao entardecer com vista iluminada da baía.',
    stdReturnDay: 'Retorno costeiro tranquilo até o cais de origem.',
    stdArrivalTitle: (p) => `Chegada a ${p}`,
    stdArrivalTransfer: 'Desembarque e transfer coordenado do grupo.',
    stdArrivalNormal: 'Fim do passeio e desembarque.',
  },
  nl: {
    boardingTitle: (p) => `Inschepen in ${p}`,
    p4hBoardingDetail: 'Droog vanaf het strand aan boord via de boegladder of steiger.',
    p4hCruiseTitle: '1 u noordwaarts zeilen (Lloret → baaien richting Tossa)',
    p4hCruiseDetail: 'Live DJ, entertainment en drankbar (frisdrank, bier & sangria).',
    p4hCoveTitle: '2 u voor anker in ongerepte baai (zwemmen, matten & BBQ)',
    p4hCoveDetail: 'Reuzenmatten, snorkelsets, BBQ-grill (burgers, gemarineerde kip, pastasalade) & fruit.',
    p4hReturnTitle: '1 u retourvaart met DJ-sessie',
    p4hReturnDetail: 'Kustvaart langs Cala Llevadó & Cala Canyelles met muziek en zonsondergang.',
    p4hDisembarkTitle: (p) => `Ontschepen in ${p}`,
    p4hTransferOn: 'Aankomst op strand/steiger en aansluiting op groepstransfer.',
    p4hTransferOff: 'Terugkeer naar vertrekpunt na 4 uur varen.',
    stdCheckinTitle: (p) => `Check-in in ${p}`,
    stdCheckinDetail: 'Controle gastenlijst en begeleid aan boord gaan.',
    stdSailTitle: 'Vertrek & kustzeilen',
    stdSailDj: 'Zeilen hijsen, muziek aan boord en tocht langs de kliffen.',
    stdSailCalm: 'Zeilen hijsen en rustige panoramavaart langs baaien.',
    stdCoveTitle: 'Ankeren in beschutte baai',
    stdSwim: 'Zwemstop met achtertrap',
    stdSupSnorkel: 'SUP-boards & snorkelsets klaar',
    stdCatering: 'BBQ / catering aan boord geserveerd',
    stdOpenBar: 'Open bar geopend',
    stdReturnTitle: 'Koers terug naar haven',
    stdReturnSunset: 'Zonsondergangsvaart langs de verlichte baai.',
    stdReturnDay: 'Ontspannen terugvaart naar de vertreksteiger.',
    stdArrivalTitle: (p) => `Aankomst in ${p}`,
    stdArrivalTransfer: 'Ontschepen en gecoördineerde groepstransfer.',
    stdArrivalNormal: 'Einde van de tocht aan de steiger.',
  },
  ru: {
    boardingTitle: (p) => `Посадка: ${p}`,
    p4hBoardingDetail: 'Сухая посадка прямо с песка по носовому трапу или с причала.',
    p4hCruiseTitle: '1 ч переход на север (Льорет → бухты к Тоссе)',
    p4hCruiseDetail: 'Живой DJ-сет, анимация и бар (напитки, пиво и сангрия).',
    p4hCoveTitle: '2 ч стоянка в дикой бухте (купание, маты и BBQ)',
    p4hCoveDetail: 'Гигантские матрасы, снорклинг, барбекю (бургеры, маринованная курица, салат) и фрукты.',
    p4hReturnTitle: '1 ч обратный рейс с DJ-сетом',
    p4hReturnDetail: 'Обратный ход мимо Кала-Льевадо и Кала-Каньельес с музыкой и закатом.',
    p4hDisembarkTitle: (p) => `Высадка: ${p}`,
    p4hTransferOn: 'Прибытие и встреча с групповым трансфером.',
    p4hTransferOff: 'Возвращение в точку старта после 4 часов круиза.',
    stdCheckinTitle: (p) => `Сбор гостей: ${p}`,
    stdCheckinDetail: 'Проверка списка и сопровождаемая посадка на борт.',
    stdSailTitle: 'Отправление и ход вдоль скал',
    stdSailDj: 'Подъём парусов, музыкальная программа и панорама берега.',
    stdSailCalm: 'Подъём парусов и спокойный панорамный переход между бухтами.',
    stdCoveTitle: 'Якорная стоянка в уютной бухте',
    stdSwim: 'Купание с кормовым трапом',
    stdSupSnorkel: 'Доски SUP и маски для снорклинга готовы',
    stdCatering: 'Барбекю / кейтеринг на борту',
    stdOpenBar: 'Открытый бар работает',
    stdReturnTitle: 'Курс обратно в порт',
    stdReturnSunset: 'Закатный переход на фоне огней бухты.',
    stdReturnDay: 'Спокойное возвращение к причалу отправления.',
    stdArrivalTitle: (p) => `Прибытие: ${p}`,
    stdArrivalTransfer: 'Высадка и организованный трансфер группы.',
    stdArrivalNormal: 'Завершение морской прогулки на причале.',
  },
  pl: {
    boardingTitle: (p) => `Zaokrętowanie: ${p}`,
    p4hBoardingDetail: 'Wejście na sucho prosto z plaży po trapie dziobowym lub z pomostu.',
    p4hCruiseTitle: '1 godz. rejsu na północ (Lloret → zatoki ku Tossie)',
    p4hCruiseDetail: 'Muzyka DJ na żywo, animacje oraz bar napojów (napoje, piwo i sangria).',
    p4hCoveTitle: '2 godz. postoju w dzikiej zatoce (kąpiel, materace i BBQ)',
    p4hCoveDetail: 'Gigantyczne materace, snorkeling, grill BBQ (burgery, marynowany kurczak, sałatka) i owoce.',
    p4hReturnTitle: '1 godz. rejsu powrotnego z DJ-em',
    p4hReturnDetail: 'Powrót wzdłuż Cala Llevadó i Cala Canyelles przy muzyce i zachodzie słońca.',
    p4hDisembarkTitle: (p) => `Wyokrętowanie: ${p}`,
    p4hTransferOn: 'Powrót na brzeg i transfer grupowy.',
    p4hTransferOff: 'Powrót do portu startowego po 4-godzinnym rejsie.',
    stdCheckinTitle: (p) => `Odprawa: ${p}`,
    stdCheckinDetail: 'Weryfikacja listy gości i asystowane wejście na pokład.',
    stdSailTitle: 'Wypłynięcie i żegluga przybrzeżna',
    stdSailDj: 'Stawianie żagli, muzyka na pokładzie i widok na klify.',
    stdSailCalm: 'Stawianie żagli i spokojny rejs widokowy między zatokami.',
    stdCoveTitle: 'Kotwiczenie w osłoniętej zatoce',
    stdSwim: 'Przystanek na kąpiel z rufową drabinką',
    stdSupSnorkel: 'Deski SUP i snorkeling gotowe do użycia',
    stdCatering: 'Serwis grilla BBQ / cateringu na pokładzie',
    stdOpenBar: 'Open bar otwarty',
    stdReturnTitle: 'Kurs powrotny do portu',
    stdReturnSunset: 'Rejs o zachodzie słońca z widokiem na oświetloną zatokę.',
    stdReturnDay: 'Spokojny powrót do nabrzeża startowego.',
    stdArrivalTitle: (p) => `Powrót do: ${p}`,
    stdArrivalTransfer: 'Zejście na ląd i skoordynowany transfer grupy.',
    stdArrivalNormal: 'Zakończenie rejsu przy nabrzeżu.',
  },
};

export function buildVoyageTimeline(
  port: BoardingPort,
  timeSlot: string,
  duration: DurationKey,
  extras: BookingInput['extras'],
  locale: LocaleCode = 'es'
): TimelineStop[] {
  const startMin = parseSlotMinutes(timeSlot);
  const totalMin = getDurationTotalMinutes(duration);
  const c = TIMELINE_COPY[locale] || TIMELINE_COPY.es;

  if (duration === 'shared_4h_party') {
    return [
      {
        offsetLabel: '-20 min',
        clockLabel: formatClock(startMin - 20),
        title: c.boardingTitle(port.name),
        detail: `${port.pierLabel}. ${c.p4hBoardingDetail}`,
      },
      {
        offsetLabel: '00:00',
        clockLabel: formatClock(startMin),
        title: c.p4hCruiseTitle,
        detail: c.p4hCruiseDetail,
      },
      {
        offsetLabel: '+60 min',
        clockLabel: formatClock(startMin + 60),
        title: c.p4hCoveTitle,
        detail: c.p4hCoveDetail,
      },
      {
        offsetLabel: '+180 min',
        clockLabel: formatClock(startMin + 180),
        title: c.p4hReturnTitle,
        detail: c.p4hReturnDetail,
      },
      {
        offsetLabel: '+240 min',
        clockLabel: formatClock(startMin + 240),
        title: c.p4hDisembarkTitle(port.name),
        detail: extras.transfer ? c.p4hTransferOn : c.p4hTransferOff,
      },
    ];
  }

  const swimStart = Math.round(totalMin * 0.35);
  const returnStart = Math.round(totalMin * 0.72);

  return [
    {
      offsetLabel: '-20 min',
      clockLabel: formatClock(startMin - 20),
      title: c.stdCheckinTitle(port.name),
      detail: `${port.pierLabel}. ${c.stdCheckinDetail}`,
    },
    {
      offsetLabel: '00:00',
      clockLabel: formatClock(startMin),
      title: c.stdSailTitle,
      detail: extras.djSound ? c.stdSailDj : c.stdSailCalm,
    },
    {
      offsetLabel: `+${swimStart} min`,
      clockLabel: formatClock(startMin + swimStart),
      title: c.stdCoveTitle,
      detail: [
        c.stdSwim,
        extras.waterToys ? c.stdSupSnorkel : null,
        extras.catering ? c.stdCatering : null,
        extras.openBar ? c.stdOpenBar : null,
      ]
        .filter(Boolean)
        .join(' · '),
    },
    {
      offsetLabel: `+${returnStart} min`,
      clockLabel: formatClock(startMin + returnStart),
      title: c.stdReturnTitle,
      detail: duration === 'sunset_2h' ? c.stdReturnSunset : c.stdReturnDay,
    },
    {
      offsetLabel: `+${totalMin} min`,
      clockLabel: formatClock(startMin + totalMin),
      title: c.stdArrivalTitle(port.name),
      detail: extras.transfer ? c.stdArrivalTransfer : c.stdArrivalNormal,
    },
  ];
}

export function computePerGuestShare(totalEstimate: number, totalGuests: number): number {
  const safeGuests = Math.max(1, Math.floor(totalGuests || 1));
  return Number((totalEstimate / safeGuests).toFixed(2));
}

export function getCoastalRadiusKm(nauticalMiles: number): number {
  return Number((nauticalMiles * 1.852).toFixed(1));
}
