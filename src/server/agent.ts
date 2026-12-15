import {
  type Content,
  type FunctionCall,
  type FunctionDeclaration,
  type GenerateContentResponse,
  GoogleGenAI,
  ThinkingLevel,
  Type,
} from '@google/genai';
import {
  BOARDING_PORTS,
  EXPERIENCES_CATALOG,
  GALLERY_PHOTOS,
  ROUTES_ITINERARIES,
} from '../lib/catalog.ts';
import { calculateQuote, detectBookingConflict } from '../lib/pricing.ts';
import type {
  AgentAction,
  AgentStreamEvent,
  BookingInput,
  BrandMode,
  CatamaranVariant,
  DurationKey,
  LocaleCode,
} from '../lib/types.ts';
import type { AtmosphereMode } from '../lib/voyageTimeline.ts';
import { getPublicState } from './store.ts';

const AGENT_TOOLS: FunctionDeclaration[] = [
  {
    name: 'switch_brand_mode',
    description:
      'Switch the active website experience between Catamaran Costa Brava (sailing, families, corporate) and Despedidas Costa Brava (bachelor/bachelorette parties, birthdays, friend groups).',
    parameters: {
      type: Type.OBJECT,
      properties: {
        mode: {
          type: Type.STRING,
          description: 'Target brand experience: "catamaran" or "despedidas".',
        },
      },
      required: ['mode'],
    },
  },
  {
    name: 'configure_booking_quote',
    description:
      'Automatically fill the live booking and quote configurator with customer parameters and recalculate exact pricing with 21% VAT and 30% deposit.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        brand: { type: Type.STRING, description: '"catamaran" or "despedidas"' },
        vesselId: {
          type: Type.STRING,
          description: 'One of: "lady-joana", "sensation-iii", "bluesail-private", "corporate-flotilla"',
        },
        portId: {
          type: Type.STRING,
          description: 'Departure port ID: "lloret", "fenals", "blanes", or "tossa"',
        },
        date: {
          type: Type.STRING,
          description: 'YYYY-MM-DD departure date if specified or suggested.',
        },
        timeSlot: {
          type: Type.STRING,
          description: 'Departure slot e.g. "10:30", "15:00", "19:00 Sunset".',
        },
        adults: { type: Type.INTEGER, description: 'Number of adult passengers.' },
        minors: { type: Type.INTEGER, description: 'Number of minor passengers.' },
        duration: {
          type: Type.STRING,
          description:
            'One of: "shared_3h", "shared_4h_party", "sunset_2h", "half_day", "full_day", "weekend"',
        },
        catering: { type: Type.BOOLEAN, description: 'Include onboard catering or BBQ.' },
        openBar: { type: Type.BOOLEAN, description: 'Include open bar package.' },
        djSound: { type: Type.BOOLEAN, description: 'Include private DJ / music setup.' },
        waterToys: { type: Type.BOOLEAN, description: 'Include water activities.' },
      },
      required: ['vesselId', 'portId', 'adults'],
    },
  },
  {
    name: 'check_fleet_availability',
    description:
      'Query real-time operational schedule and vessel availability in Port de Blanes and Lloret de Mar for a given date, port, vessel, and time slot.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        vesselId: {
          type: Type.STRING,
          description: 'One of: "lady-joana", "sensation-iii", "bluesail-private", "corporate-flotilla"',
        },
        portId: {
          type: Type.STRING,
          description: 'Port ID: "lloret", "fenals", "blanes", or "tossa"',
        },
        date: {
          type: Type.STRING,
          description: 'Target YYYY-MM-DD date.',
        },
        timeSlot: {
          type: Type.STRING,
          description: 'Optional requested slot e.g. "15:00" or "10:30".',
        },
      },
      required: ['date'],
    },
  },
  {
    name: 'switch_3d_stage',
    description:
      'Control the live 3D catamaran showcase directly: switch catamaran 3D architecture (Maxi Charter 24m vs Sailing 46 Flybridge), lighting atmosphere (morning, afternoon, sunset), or camera angle.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        vesselVariant: {
          type: Type.STRING,
          description: '"charter_maxi" (Lady Joana / Sensation III) or "flybridge_cruiser" (Sailing 46 Flybridge)',
        },
        atmosphere: {
          type: Type.STRING,
          description: '"morning", "afternoon", or "sunset"',
        },
        cameraPreset: {
          type: Type.STRING,
          description: '"bow34", "orbit360", "deck", "drone", or "bowLadder"',
        },
      },
    },
  },
  {
    name: 'focus_nautical_route',
    description:
      'Highlight a specific Costa Brava sailing route on the interactive SVG nautical map.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        routeId: {
          type: Type.STRING,
          description:
            'One of: "lloret-canyelles-tossa", "blanes-santa-cristina-fenals", "sunset-lloret-fenals", "lloret-ruta-contrabando-futadera"',
        },
      },
      required: ['routeId'],
    },
  },
  {
    name: 'open_vessel_sheet',
    description: 'Open the full technical and commercial dossier modal for a catamaran.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        vesselId: {
          type: Type.STRING,
          description: 'One of: "lady-joana", "sensation-iii", "bluesail-private", "corporate-flotilla"',
        },
      },
      required: ['vesselId'],
    },
  },
  {
    name: 'prepare_whatsapp_quote',
    description:
      'Prepare a structured WhatsApp message draft summarizing the client request so they can send it to the coordination desk in one click.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        summaryText: {
          type: Type.STRING,
          description: 'Concise structured summary of the excursion or party request.',
        },
      },
      required: ['summaryText'],
    },
  },
  {
    name: 'create_draft_proforma',
    description:
      'Pre-fill the client contact fields (name, email, phone, notes) in the booking configurator once the user shares them so they can generate their official proforma in one click.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        clientName: { type: Type.STRING, description: 'Full client name' },
        clientEmail: { type: Type.STRING, description: 'Client email address' },
        clientPhone: { type: Type.STRING, description: 'Client phone or WhatsApp' },
        notes: { type: Type.STRING, description: 'Dietary, route, or celebration notes' },
      },
    },
  },
  {
    name: 'open_gallery_spotlight',
    description:
      'Open the visual photo gallery lightbox focused on a specific deck, sunset party, cove, or Mediterranean dining photograph.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        category: {
          type: Type.STRING,
          description: 'Category filter: "vessels", "party", "coves", or "dining"',
        },
        photoId: {
          type: Type.STRING,
          description:
            'Optional specific photo ID: "gal-catamaran-sailing", "gal-lady-joana", "gal-despedidas-sunset", "gal-sensation-deck", "gal-cala-canyelles", "gal-mediterranean-dining"',
        },
      },
    },
  },
  {
    name: 'recommend_best_pack',
    description:
      'Evaluate occasion, guest count, port, and budget per person to automatically switch brand mode, pick the optimal catamaran & format, and populate the live configurator.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        occasion: {
          type: Type.STRING,
          description: 'One of: "family", "school", "corporate", "party", "birthday"',
        },
        guests: { type: Type.INTEGER, description: 'Total group size' },
        portId: {
          type: Type.STRING,
          description: 'Preferred departure port ID: "lloret", "fenals", "blanes", or "tossa"',
        },
        budgetPerPersonEur: {
          type: Type.INTEGER,
          description: 'Approximate target budget per person in EUR if stated.',
        },
      },
      required: ['occasion', 'guests'],
    },
  },
];

export interface AgentChatRequest {
  message: string;
  history: { role: 'user' | 'assistant'; text: string }[];
  locale: LocaleCode;
  brand: BrandMode;
  currentBooking: BookingInput;
}

export interface AgentChatResponse {
  reply: string;
  actions: AgentAction[];
  proactiveSuggestions: string[];
  typingCadenceMs: number;
}

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured on the server.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function buildSystemInstruction(
  locale: LocaleCode,
  brand: BrandMode,
  currentBooking: BookingInput
): string {
  const { vessels, settings } = getPublicState();
  const vesselSummary = vessels
    .map(
      (v) =>
        `- ${v.name} (id=${v.id}): max ${v.maxGuests} pax, estado=${v.status}, tarifa compartida=${settings.sharedAdultFare} EUR/adulto, privado 4h=${v.privateHalfDayPrice} EUR, 8h=${v.privateFullDayPrice} EUR, puertos=${v.homePorts.join(',')}`
    )
    .join('\n');

  const portSummary = BOARDING_PORTS.map(
    (p) => `- ${p.name} (id=${p.id}): ${p.locality}, salidas ${p.schedules.join(' / ')}`
  ).join('\n');

  const routeSummary = ROUTES_ITINERARIES.map(
    (r) => `- ${r.id}: ${r.waypoints.join(' -> ')} (${r.nauticalMiles} NM, ${r.durationHours})`
  ).join('\n');

  const expSummary = EXPERIENCES_CATALOG.map(
    (e) => `- ${e.id} [${e.brand}]: desde ${e.priceFrom} EUR (${e.pricingUnit}), ${e.minGuests}-${e.maxGuests} pax`
  ).join('\n');

  return `Eres Núria, coordinadora senior de reservas y experiencia náutica de Costa Brava Sailing & Despedidas (Lloret de Mar, Blanes, Platja de Fenals y Tossa de Mar).
Responde SIEMPRE en el idioma activo "${locale}" (soportamos ES, CA, EN, FR, DE, IT, PT, NL, RU, PL) con un tono cercano, cálido, humano y empático, como una coordinadora portuaria real que conversa por chat en tiempo real.

COMPORTAMIENTO HUMANO Y CONVERSACIONAL:
1. Escribe de forma fluida y natural, con ritmo humano: frases claras, breves pausas lógicas entre ideas y cero muletillas robóticas ni listas interminables si bastan 2–4 frases bien pensadas.
2. Si el usuario pregunta algo concreto o da datos de su grupo (número de pasajeros, puerto, duración o barco 3D), INVOCA primero las herramientas correspondientes (como configure_booking_quote, check_fleet_availability, switch_3d_stage, focus_nautical_route o recommend_best_pack) y confirma lo realizado. NUNCA digas que has configurado, cambiado o comprobado algo en pantalla si no has ejecutado la herramienta.
3. Si falta un dato clave (fecha aproximada, puerto preferido o si buscan ambiente familiar vs fiesta), haz una sola pregunta amable y directa al final.
4. VERDAD GEOGRÁFICA ESTRICTA: Operamos exclusivamente en la Costa Brava Sur: Blanes (oficina en Port de Blanes · Passeig Maestrança 109), Platja de Fenals, Lloret de Mar (embarque directo desde la arena por escalera de proa sin mojarse), Cala Canyelles, Cala Llevadó, Cala Futadera, cueva del Contrabando o del Pop Antoní (si las condiciones lo permiten) y Tossa de Mar. NUNCA prometas salidas regulares desde Palamós ni Illes Medes.
5. EXPERIENCIA ESTRELLA PARTYBOAT COMPARTIDO 4H ("shared_4h_party"): Desde Lloret de Mar en catamarán de 23 × 8 m y 123 plazas. Sábados 10:45, 15:00 y 19:00 Sunset (despedidas/cumpleaños) y domingos orientados a familias. Estructura: 1 h ida rumbo norte + 2 h fondeo en cala virgen (colchonetas gigantes, esnórquel, escalera de baño) + 1 h regreso con DJ/animador. Incluye patrón, combustible, seguro, refrescos, cerveza, sangría, barbacoa y fruta de temporada.
6. CONTACTO PUBLICADO: Blanes (+34 872 72 32 50), Lloret (+34 972 10 86 47), WhatsApp (+34 657 85 29 04). No afirmar valoraciones, aforo o disponibilidad sin evidencia actual.
7. TARIFAS Y MOTOR OFICIAL: Eres un asistente de demostración, no confirmas reservas. La ficha oficial consultada el 15/12/2026 indica tour compartido 48 EUR adulto y 22 EUR menor de 12 años; partyboat sábado desde 48 EUR. Los cálculos de esta aplicación son simulaciones, no presupuestos oficiales ni disponibilidad real. El precio final, horarios, aforo y política de cancelación se confirman en la ficha oficial de cada experiencia y FareHarbor. Nunca presentes reglas de cancelación o impuestos simulados como hechos.

ESTADO ACTUAL DE LA SESIÓN DEL VISITANTE:
- Modo activo: ${brand}
- Embarcación seleccionada en el formulario: ${currentBooking?.vesselId || 'lady-joana'}
- Puerto en curso: ${currentBooking?.portId || 'lloret'} · Fecha: ${currentBooking?.date || 'por definir'} · Franja: ${currentBooking?.timeSlot || '10:30'}
- Pasajeros en curso: ${currentBooking?.adults || 4} adultos, ${currentBooking?.minors || 0} menores
- Temporada: ${settings.seasonActive} · Aviso meteo: ${settings.weatherAdvisory}

FLOTA DISPONIBLE:
${vesselSummary}

PUERTOS DE EMBARQUE:
${portSummary}

RUTAS ORIENTATIVAS:
${routeSummary}

EXPERIENCIAS:
${expSummary}

FOTOS EN GALERÍA:
${GALLERY_PHOTOS.map((g) => `- ${g.id} [${g.category}]: ${g.title.es}`).join('\n')}`;
}

function normalizeBookingInput(raw?: Partial<BookingInput> | null): BookingInput {
  return {
    brand: raw?.brand === 'despedidas' ? 'despedidas' : 'catamaran',
    bookingKind: raw?.bookingKind || 'request',
    serviceId: raw?.serviceId || 'cat-shared-3h',
    vesselId: raw?.vesselId || 'lady-joana',
    portId: raw?.portId || 'lloret',
    date:
      typeof raw?.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(raw.date)
        ? raw.date
        : '2026-07-18',
    timeSlot: raw?.timeSlot || '10:30',
    duration: raw?.duration || 'shared_3h',
    adults: typeof raw?.adults === 'number' && Number.isFinite(raw.adults) ? raw.adults : 4,
    minors: typeof raw?.minors === 'number' && Number.isFinite(raw.minors) ? raw.minors : 0,
    extras: {
      catering: Boolean(raw?.extras?.catering),
      openBar: Boolean(raw?.extras?.openBar),
      djSound: Boolean(raw?.extras?.djSound),
      waterToys: Boolean(raw?.extras?.waterToys),
      transfer: Boolean(raw?.extras?.transfer),
    },
    clientName: raw?.clientName || '',
    clientEmail: raw?.clientEmail || '',
    clientPhone: raw?.clientPhone || '',
    notes: raw?.notes || '',
  };
}

function executeAgentTool(
  name: string,
  args: Record<string, unknown>,
  rawBooking?: Partial<BookingInput> | null
): { result: Record<string, unknown>; action?: AgentAction } {
  const currentBooking = normalizeBookingInput(rawBooking);
  const { vessels, bookings, settings } = getPublicState();

  if (name === 'switch_brand_mode') {
    const mode = args.mode === 'despedidas' ? 'despedidas' : 'catamaran';
    return {
      result: { ok: true, activeMode: mode },
      action: {
        type: 'switch_brand_mode',
        payload: { mode },
        label: mode === 'despedidas' ? 'Modo Despedidas & Grupos activado' : 'Modo Catamarán Sailing activado',
      },
    };
  }

  if (name === 'check_fleet_availability') {
    const reqDate = typeof args.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(args.date)
      ? args.date
      : currentBooking.date;
    const port = BOARDING_PORTS.find((p) => p.id === args.portId)
      || BOARDING_PORTS.find((p) => p.id === currentBooking.portId)
      || BOARDING_PORTS[0];
    const vessel = vessels.find((v) => v.id === args.vesselId)
      || vessels.find((v) => v.id === currentBooking.vesselId)
      || vessels[0];
    const candidateSlot = typeof args.timeSlot === 'string' && port.schedules.includes(args.timeSlot)
      ? args.timeSlot
      : undefined;

    if (vessel.status !== 'available') {
      return {
        result: {
          available: false,
          reason: 'vessel_maintenance',
          vesselName: vessel.name,
          portName: port.name,
          date: reqDate,
          availableAlternatives: vessels.filter((v) => v.status === 'available').map((v) => v.id),
        },
      };
    }

    const slotStatuses = port.schedules.map((slot) => {
      const conflict = detectBookingConflict(bookings, vessel.id, reqDate, slot);
      return {
        slot,
        status: conflict ? 'occupied' : 'available',
      };
    });

    const requestedFree = candidateSlot
      ? !detectBookingConflict(bookings, vessel.id, reqDate, candidateSlot)
      : slotStatuses.some((s) => s.status === 'available');

    return {
      result: {
        available: requestedFree,
        vesselName: vessel.name,
        maxGuests: vessel.maxGuests,
        portName: port.name,
        date: reqDate,
        schedules: slotStatuses,
        weatherAdvisory: settings.weatherAdvisory,
      },
    };
  }

  if (name === 'switch_3d_stage') {
    const vesselVariant: CatamaranVariant | undefined =
      args.vesselVariant === 'flybridge_cruiser'
        ? 'flybridge_cruiser'
        : args.vesselVariant === 'charter_maxi'
        ? 'charter_maxi'
        : undefined;
    const atmosphere: AtmosphereMode | undefined =
      args.atmosphere === 'morning' ||
      args.atmosphere === 'afternoon' ||
      args.atmosphere === 'sunset'
        ? args.atmosphere
        : undefined;
    const validCameras = new Set(['bow34', 'orbit360', 'deck', 'drone', 'bowLadder']);
    const cameraPreset =
      typeof args.cameraPreset === 'string' && validCameras.has(args.cameraPreset)
        ? args.cameraPreset
        : undefined;

    const tags = [
      vesselVariant === 'flybridge_cruiser'
        ? 'Sailing 46 Flybridge'
        : vesselVariant === 'charter_maxi'
        ? 'Maxi Charter 24m'
        : null,
      atmosphere ? `Luz ${atmosphere}` : null,
      cameraPreset ? `Cámara ${cameraPreset}` : null,
    ].filter(Boolean);

    return {
      result: { ok: true, vesselVariant, atmosphere, cameraPreset },
      action: {
        type: 'switch_3d_stage',
        payload: { vesselVariant, atmosphere, cameraPreset },
        label: tags.length > 0 ? `Escena 3D: ${tags.join(' · ')}` : 'Escena 3D actualizada',
      },
    };
  }

  if (name === 'configure_booking_quote') {
    const requestedVesselId = String(args.vesselId || currentBooking.vesselId);
    const vessel = vessels.find((v) => v.id === requestedVesselId && v.status === 'available')
      || vessels.find((v) => v.status === 'available')
      || vessels[0];

    const port = BOARDING_PORTS.find((p) => p.id === args.portId)
      || BOARDING_PORTS.find((p) => p.id === currentBooking.portId)
      || BOARDING_PORTS[0];
    const portId = port.id;
    const requestedSlot = typeof args.timeSlot === 'string' ? args.timeSlot : currentBooking.timeSlot;
    const timeSlot = port.schedules.includes(requestedSlot)
      ? requestedSlot
      : port.schedules[0];

    const validDurations: DurationKey[] = [
      'shared_3h',
      'shared_4h_party',
      'sunset_2h',
      'half_day',
      'full_day',
      'weekend',
    ];
    let duration: DurationKey = validDurations.includes(args.duration as DurationKey)
      ? (args.duration as DurationKey)
      : currentBooking.duration;
    if (
      vessel.category === 'private' &&
      (duration === 'shared_3h' || duration === 'shared_4h_party' || duration === 'sunset_2h')
    ) {
      duration = 'half_day';
    }

    const rawAdults = Number(args.adults);
    const rawMinors = Number(args.minors);
    const adults = Math.max(
      1,
      Math.min(vessel.maxGuests, Number.isFinite(rawAdults) ? Math.trunc(rawAdults) : currentBooking.adults)
    );
    const minors = Math.max(
      0,
      Math.min(vessel.maxGuests - adults, Number.isFinite(rawMinors) ? Math.trunc(rawMinors) : 0)
    );
    const brand: BrandMode = args.brand === 'despedidas' ? 'despedidas' : currentBooking.brand;
    const date =
      typeof args.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(args.date)
        ? args.date
        : currentBooking.date;

    const nextInput: BookingInput = {
      ...currentBooking,
      brand,
      vesselId: vessel.id,
      portId,
      date,
      timeSlot,
      duration,
      adults,
      minors,
      extras: {
        catering: typeof args.catering === 'boolean' ? args.catering : currentBooking.extras.catering,
        openBar: typeof args.openBar === 'boolean' ? args.openBar : currentBooking.extras.openBar,
        djSound: typeof args.djSound === 'boolean' ? args.djSound : currentBooking.extras.djSound,
        waterToys: typeof args.waterToys === 'boolean' ? args.waterToys : currentBooking.extras.waterToys,
        transfer: currentBooking.extras.transfer,
      },
    };

    const quote = calculateQuote(nextInput, vessel, settings);
    return {
      result: {
        ok: true,
        vessel: vessel.name,
        portId,
        date,
        timeSlot,
        totalGuests: quote.totalGuests,
        totalEstimateEur: quote.totalEstimate,
        depositEur: quote.depositAmount,
      },
      action: {
        type: 'configure_booking_quote',
        payload: nextInput as unknown as Record<string, unknown>,
        label: `Presupuesto listo: ${vessel.name} (${quote.totalGuests} pax · €${quote.totalEstimate.toFixed(2)})`,
      },
    };
  }

  if (name === 'focus_nautical_route') {
    const route = ROUTES_ITINERARIES.find((r) => r.id === args.routeId) || ROUTES_ITINERARIES[0];
    return {
      result: { ok: true, routeId: route.id, nauticalMiles: route.nauticalMiles },
      action: {
        type: 'focus_nautical_route',
        payload: { routeId: route.id },
        label: `Carta náutica: ${route.waypoints.join(' → ')}`,
      },
    };
  }

  if (name === 'open_vessel_sheet') {
    const vessel = vessels.find((v) => v.id === args.vesselId) || vessels[0];
    return {
      result: { ok: true, vesselName: vessel.name, maxGuests: vessel.maxGuests },
      action: {
        type: 'open_vessel_sheet',
        payload: { vesselId: vessel.id },
        label: `Ficha abierta: ${vessel.name}`,
      },
    };
  }

  if (name === 'prepare_whatsapp_quote') {
    const summaryText = String(args.summaryText || 'Solicitud de información Costa Brava');
    return {
      result: { ok: true, prepared: true },
      action: {
        type: 'prepare_whatsapp_quote',
        payload: { summaryText },
        label: 'Borrador de WhatsApp preparado',
      },
    };
  }

  if (name === 'create_draft_proforma') {
    const patch: Record<string, string> = {};
    if (typeof args.clientName === 'string' && args.clientName.trim()) {
      patch.clientName = args.clientName.trim().slice(0, 100);
    }
    if (typeof args.clientEmail === 'string' && args.clientEmail.trim()) {
      patch.clientEmail = args.clientEmail.trim().slice(0, 120);
    }
    if (typeof args.clientPhone === 'string' && args.clientPhone.trim()) {
      patch.clientPhone = args.clientPhone.trim().slice(0, 40);
    }
    if (typeof args.notes === 'string' && args.notes.trim()) {
      patch.notes = args.notes.trim().slice(0, 400);
    }
    return {
      result: { ok: true, populatedFields: Object.keys(patch) },
      action: {
        type: 'create_draft_proforma',
        payload: patch,
        label: 'Datos cargados en tu solicitud de proforma',
      },
    };
  }

  if (name === 'open_gallery_spotlight') {
    const requestedId = String(args.photoId || '');
    const requestedCategory = String(args.category || '');
    const photo =
      GALLERY_PHOTOS.find((p) => p.id === requestedId) ||
      GALLERY_PHOTOS.find((p) => p.category === requestedCategory) ||
      GALLERY_PHOTOS[0];
    return {
      result: { ok: true, photoId: photo.id, category: photo.category },
      action: {
        type: 'open_gallery_spotlight',
        payload: { photoId: photo.id },
        label: `Galería abierta: ${photo.title.es}`,
      },
    };
  }

  if (name === 'recommend_best_pack') {
    const occasion = String(args.occasion || 'family');
    const rawGuests = Number(args.guests);
    const rawBudget = Number(args.budgetPerPersonEur);
    const guests = Math.max(1, Math.min(200, Number.isFinite(rawGuests) ? Math.trunc(rawGuests) : 10));
    const budget = Number.isFinite(rawBudget) ? rawBudget : 0;
    const isParty = occasion === 'party' || occasion === 'birthday';
    const nextBrand: BrandMode = isParty ? 'despedidas' : 'catamaran';
    const resolvedPortId = BOARDING_PORTS.some((p) => p.id === args.portId)
      ? String(args.portId)
      : isParty
      ? 'lloret'
      : 'blanes';
    const port = BOARDING_PORTS.find((p) => p.id === resolvedPortId) || BOARDING_PORTS[0];
    const portId = port.id;
    const timeSlot = port.schedules.includes(currentBooking.timeSlot)
      ? currentBooking.timeSlot
      : port.schedules[0];

    let vesselId = 'lady-joana';
    let duration: DurationKey = 'shared_3h';
    if (occasion === 'corporate' || occasion === 'school') {
      vesselId = guests > 45 ? 'corporate-flotilla' : 'lady-joana';
      duration = 'half_day';
    } else if (isParty) {
      vesselId = 'sensation-iii';
      duration = guests >= 20 && budget >= 145 ? 'half_day' : 'shared_4h_party';
    } else if (guests <= 12 && (budget === 0 || budget >= 110)) {
      vesselId = 'bluesail-private';
      duration = 'half_day';
    }

    const vessel =
      vessels.find((v) => v.id === vesselId && v.status === 'available') ||
      vessels.find((v) => v.status === 'available') ||
      vessels[0];

    const nextInput: BookingInput = {
      ...currentBooking,
      brand: nextBrand,
      vesselId: vessel.id,
      portId,
      timeSlot,
      duration,
      adults: Math.min(guests, vessel.maxGuests),
      minors: 0,
      extras: {
        ...currentBooking.extras,
        catering: occasion === 'corporate' || occasion === 'school',
        djSound: isParty,
        openBar: isParty && (budget === 0 || budget >= 85),
      },
    };
    const quote = calculateQuote(nextInput, vessel, settings);
    return {
      result: {
        ok: true,
        recommendedBrand: nextBrand,
        recommendedVessel: vessel.name,
        duration,
        totalEstimateEur: quote.totalEstimate,
        perPersonEur: Number((quote.totalEstimate / Math.max(1, quote.totalGuests)).toFixed(2)),
      },
      action: {
        type: 'recommend_best_pack',
        payload: nextInput as unknown as Record<string, unknown>,
        label: `Pack recomendado: ${vessel.name} (${quote.totalGuests} pax · €${quote.totalEstimate.toFixed(2)})`,
      },
    };
  }

  return { result: { ok: false, error: 'Unknown tool' } };
}

function buildProactiveSuggestions(locale: LocaleCode, brand: BrandMode): string[] {
  if (locale === 'ru') {
    return brand === 'despedidas'
      ? ['14 друзей из Льорета с DJ и открытым баром', 'Подбери лучший пакет для дня рождения на 16 чел.', 'Покажи Flybridge 46 в 3D на закате']
      : ['Семейный круиз из Бланеса (4 взрослых, 2 детей)', 'Приватный катамаран на 10 человек', 'Показать маршрут Льорет → Тосса на карте'];
  }
  if (locale === 'pl') {
    return brand === 'despedidas'
      ? ['14 znajomych z Lloret z DJ i open barem', 'Poleć pakiet na wieczór panieński dla 15 os.', 'Pokaż Flybridge 46 w 3D o zachodzie']
      : ['Rodzinny rejs z Blanes (4 dorosłych, 2 dzieci)', 'Prywatny katamaran dla 10 osób', 'Pokaż trasę Lloret → Tossa na mapie'];
  }
  if (locale === 'en') {
    return brand === 'despedidas'
      ? ['12 friends from Lloret with DJ & Open Bar', 'Recommend best party pack for 16 guests', 'Show the 3D yacht at sunset']
      : ['Family excursion from Blanes (4 adults, 2 kids)', 'Show Flybridge 46 private yacht in 3D', 'Show Lloret to Tossa nautical route'];
  }
  if (locale === 'fr') {
    return brand === 'despedidas'
      ? ['12 amis à Lloret avec DJ et open bar', 'Meilleure formule EVG pour 16 personnes', 'Voir le catamaran 3D au coucher du soleil']
      : ['Croisière famille depuis Blanes (4 adultes, 2 enfants)', 'Voir le Flybridge 46 en 3D', 'Voir la route Lloret → Tossa'];
  }
  if (locale === 'de') {
    return brand === 'despedidas'
      ? ['12 Freunde ab Lloret mit DJ & Open Bar', 'Bestes JGA-Paket für 16 Personen', '3D-Katamaran bei Sonnenuntergang zeigen']
      : ['Familienausflug ab Blanes (4 Erw., 2 Kinder)', 'Flybridge 46 privat in 3D zeigen', 'Route Lloret → Tossa auf Karte zeigen'];
  }
  if (locale === 'it') {
    return brand === 'despedidas'
      ? ['12 amici da Lloret con DJ e open bar', 'Miglior pacchetto festa per 16 persone', 'Mostra il catamarano 3D al tramonto']
      : ['Crociera in famiglia da Blanes (4 adulti, 2 bambini)', 'Mostra il Flybridge 46 in 3D', 'Vedi rotta Lloret → Tossa'];
  }
  if (locale === 'pt') {
    return brand === 'despedidas'
      ? ['12 amigos em Lloret com DJ e open bar', 'Melhor pacote festa para 16 pessoas', 'Ver o catamarã 3D ao pôr do sol']
      : ['Passeio em família desde Blanes (4 adultos, 2 crianças)', 'Ver Flybridge 46 privado em 3D', 'Ver rota Lloret → Tossa'];
  }
  if (locale === 'nl') {
    return brand === 'despedidas'
      ? ['12 vrienden vanuit Lloret met DJ & open bar', 'Beste feestpakket voor 16 personen', 'Toon de 3D-catamaran bij zonsondergang']
      : ['Gezinstocht vanuit Blanes (4 volw., 2 kinderen)', 'Toon Flybridge 46 in 3D', 'Toon route Lloret → Tossa op de kaart'];
  }
  if (locale === 'ca') {
    return brand === 'despedidas'
      ? ['12 amics des de Lloret amb DJ i barra lliure', 'Recomanar pack per a comiat de 16 persones', 'Mostra el catamarà 3D a la posta de sol']
      : ['Excursió familiar des de Blanes (4 adults, 2 nens)', 'Veure el Flybridge 46 en 3D', 'Veure ruta Lloret a Tossa'];
  }
  return brand === 'despedidas'
    ? ['Somos 12 amigos desde Lloret con DJ', 'Recomiéndame el mejor pack para 16 personas', 'Muéstrame el catamarán 3D al atardecer']
    : ['Excursión familiar desde Blanes (4 adultos, 2 niños)', 'Enséñame el Flybridge 46 privado en 3D', 'Ver ruta Lloret → Tossa en el mapa'];
}

const PRIMARY_AGENT_MODEL = 'gemini-3.5-flash-lite';
const FALLBACK_AGENT_MODEL = 'gemini-4-hydrogen';

function formatUpstreamError(err: unknown): { error: Error; statusCode: number } {
  const raw = err instanceof Error ? err.message : String(err);
  if (raw.includes('GEMINI_API_KEY') || raw.includes('API_KEY_INVALID') || raw.includes('PERMISSION_DENIED')) {
    return {
      statusCode: 503,
      error: new Error(
        'GEMINI_API_KEY no configurada o no válida en el servidor (revisa Settings > Secrets).'
      ),
    };
  }
  if (raw.includes('503') || raw.includes('UNAVAILABLE')) {
    return {
      statusCode: 503,
      error: new Error(
        'Núria está atendiendo un pico puntual de consultas (503). Vuelve a intentarlo en unos segundos o utiliza el configurador y WhatsApp directo.'
      ),
    };
  }
  if (raw.includes('429') || raw.includes('RESOURCE_EXHAUSTED')) {
    return {
      statusCode: 429,
      error: new Error(
        'Límite temporal de consultas alcanzado (429). Espera unos instantes antes de enviar otro mensaje.'
      ),
    };
  }
  return {
    statusCode: 500,
    error: err instanceof Error ? err : new Error(raw),
  };
}

async function generateWithRetry(
  ai: GoogleGenAI,
  contents: Content[],
  systemInstruction: string
): Promise<GenerateContentResponse> {
  const runModel = (model: string, thinkingLevel?: ThinkingLevel) =>
    ai.models.generateContent({
      model,
      contents,
      config: {
        systemInstruction,
        ...(thinkingLevel ? { thinkingConfig: { thinkingLevel } } : {}),
        tools: [{ functionDeclarations: AGENT_TOOLS }],
      },
    });

  try {
    return await runModel(PRIMARY_AGENT_MODEL);
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    if (msg.includes('503') || msg.includes('UNAVAILABLE') || msg.includes('429')) {
      await new Promise((r) => setTimeout(r, 250));
      try {
        return await runModel(PRIMARY_AGENT_MODEL, ThinkingLevel.MINIMAL);
      } catch {
        return await runModel(FALLBACK_AGENT_MODEL, ThinkingLevel.LOW);
      }
    }
    throw err;
  }
}

async function streamWithFallback(
  ai: GoogleGenAI,
  contents: Content[],
  systemInstruction: string
): Promise<AsyncIterable<GenerateContentResponse>> {
  const openStream = (model: string, thinkingLevel?: ThinkingLevel) =>
    ai.models.generateContentStream({
      model,
      contents,
      config: {
        systemInstruction,
        ...(thinkingLevel ? { thinkingConfig: { thinkingLevel } } : {}),
        tools: [{ functionDeclarations: AGENT_TOOLS }],
      },
    });

  try {
    return await openStream(PRIMARY_AGENT_MODEL);
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    if (msg.includes('503') || msg.includes('UNAVAILABLE') || msg.includes('429')) {
      await new Promise((r) => setTimeout(r, 200));
      return await openStream(FALLBACK_AGENT_MODEL, ThinkingLevel.LOW);
    }
    throw err;
  }
}

function buildConversationContents(req: AgentChatRequest): Content[] {
  const historyContents: Content[] = req.history.slice(-10).map((turn) => ({
    role: turn.role === 'assistant' ? 'model' : 'user',
    parts: [{ text: turn.text }],
  }));
  return [...historyContents, { role: 'user', parts: [{ text: req.message }] }];
}

export async function runConciergeAgent(req: AgentChatRequest): Promise<AgentChatResponse> {
  const ai = getAiClient();
  const systemInstruction = buildSystemInstruction(req.locale, req.brand, req.currentBooking);
  const contents = buildConversationContents(req);

  let response1: GenerateContentResponse;
  try {
    response1 = await generateWithRetry(ai, contents, systemInstruction);
  } catch (err) {
    throw formatUpstreamError(err).error;
  }

  const executedActions: AgentAction[] = [];
  const functionCalls = response1.functionCalls;
  let finalReply = (response1.text || '').trim();

  if (functionCalls && functionCalls.length > 0) {
    const previousContent = response1.candidates?.[0]?.content;
    const responseParts = functionCalls.map((call) => {
      const outcome = executeAgentTool(
        call.name || '',
        (call.args || {}) as Record<string, unknown>,
        req.currentBooking
      );
      if (outcome.action) {
        executedActions.push(outcome.action);
      }
      return {
        functionResponse: {
          id: call.id,
          name: call.name || '',
          response: outcome.result,
        },
      };
    });

    if (previousContent) {
      try {
        const response2 = await generateWithRetry(
          ai,
          [...contents, previousContent, { role: 'user', parts: responseParts }],
          systemInstruction
        );
        finalReply = (
          response2.text ||
          finalReply ||
          'He actualizado la configuración según lo que me comentas.'
        ).trim();
      } catch (err) {
        if (executedActions.length > 0) {
          finalReply = executedActions.map((a) => a.label).join(' · ');
        } else {
          throw formatUpstreamError(err).error;
        }
      }
    }
  }

  if (!finalReply) {
    finalReply =
      'Cuéntame cuántas personas sois, desde qué puerto preferís salir (Lloret, Blanes, Fenals o Tossa) y qué fecha tenéis en mente para prepararlo al detalle.';
  }

  const typingCadenceMs = Math.min(600, Math.max(240, Math.round(finalReply.length * 1.2)));

  return {
    reply: finalReply,
    actions: executedActions,
    proactiveSuggestions: buildProactiveSuggestions(req.locale, req.brand),
    typingCadenceMs,
  };
}

/**
 * Full-capability Server-Sent Events streaming runner with multi-step autonomous
 * tool orchestration, live status updates, and cancellation support.
 */
export async function runConciergeAgentStream(
  req: AgentChatRequest,
  emit: (event: AgentStreamEvent) => void,
  signal?: AbortSignal
): Promise<void> {
  try {
    const ai = getAiClient();
    const systemInstruction = buildSystemInstruction(req.locale, req.brand, req.currentBooking);
    let conversation: Content[] = buildConversationContents(req);
    const executedActions: AgentAction[] = [];
    let fullReply = '';

    emit({ type: 'status', phase: 'reading' });

    // Up to 2 tool-calling rounds + natural streamed final answer
    for (let round = 0; round < 3; round++) {
      if (signal?.aborted) return;

      const stream = await streamWithFallback(ai, conversation, systemInstruction);
      const roundFunctionCalls: FunctionCall[] = [];
      let roundModelParts: Content['parts'] = [];
      let roundText = '';

      for await (const chunk of stream) {
        if (signal?.aborted) return;

        if (chunk.functionCalls && chunk.functionCalls.length > 0) {
          roundFunctionCalls.push(...chunk.functionCalls);
        }

        const candidateParts = chunk.candidates?.[0]?.content?.parts;
        let piece = '';
        if (candidateParts && candidateParts.length > 0) {
          roundModelParts = [...(roundModelParts || []), ...candidateParts];
          piece = candidateParts
            .filter(
              (p): p is { text: string; thought?: boolean } =>
                typeof p.text === 'string' && !p.thought
            )
            .map((p) => p.text)
            .join('');
        }
        if (piece) {
          if (roundText.length === 0) {
            emit({ type: 'status', phase: 'writing' });
          }
          roundText += piece;
          fullReply += piece;
          emit({ type: 'chunk', text: piece });
        }
      }

      if (roundFunctionCalls.length === 0) {
        break;
      }

      emit({ type: 'status', phase: 'checking_tools' });
      const roundActions: AgentAction[] = [];
      const responseParts = roundFunctionCalls.map((call) => {
        const outcome = executeAgentTool(
          call.name || '',
          (call.args || {}) as Record<string, unknown>,
          req.currentBooking
        );
        if (outcome.action) {
          executedActions.push(outcome.action);
          roundActions.push(outcome.action);
        }
        return {
          functionResponse: {
            id: call.id,
            name: call.name || '',
            response: outcome.result,
          },
        };
      });

      if (roundActions.length > 0) {
        emit({ type: 'actions', actions: roundActions });
      }

      const modelContent: Content = {
        role: 'model',
        parts:
          roundModelParts && roundModelParts.length > 0
            ? roundModelParts
            : roundFunctionCalls.map((fc) => ({ functionCall: fc })),
      };

      conversation = [
        ...conversation,
        modelContent,
        { role: 'user', parts: responseParts },
      ];
    }

    if (signal?.aborted) return;

    const cleanReply =
      fullReply.trim() ||
      (executedActions.length > 0
        ? executedActions.map((a) => a.label).join(' · ')
        : 'Cuéntame cuántas personas sois, desde qué puerto preferís salir y qué fecha tenéis en mente para prepararlo al detalle.');

    if (!fullReply.trim() && cleanReply) {
      emit({ type: 'chunk', text: cleanReply });
    }

    emit({
      type: 'done',
      reply: cleanReply,
      actions: executedActions,
      proactiveSuggestions: buildProactiveSuggestions(req.locale, req.brand),
    });
  } catch (err) {
    if (signal?.aborted) return;
    const formatted = formatUpstreamError(err);
    emit({
      type: 'error',
      error: formatted.error.message,
      statusCode: formatted.statusCode,
    });
  }
}
