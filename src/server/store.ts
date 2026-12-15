import fs from 'node:fs';
import path from 'node:path';
import {
  BOARDING_PORTS,
  DEFAULT_SITE_SETTINGS,
  INITIAL_VESSELS,
} from '../lib/catalog.ts';
import { calculateQuote, detectBookingConflict } from '../lib/pricing.ts';
import type {
  BookingInput,
  BookingRecord,
  SiteSettings,
  Vessel,
  VesselStatus,
} from '../lib/types.ts';

interface PersistedData {
  vessels: Record<string, VesselStatus>;
  settings: SiteSettings;
  bookings: BookingRecord[];
}

const DATA_DIR = path.resolve(process.cwd(), '.data');
const STORE_PATH = path.join(DATA_DIR, 'store.json');

function createSeedData(): PersistedData {
  const future1 = new Date();
  future1.setDate(future1.getDate() + 6);
  const future2 = new Date();
  future2.setDate(future2.getDate() + 11);

  return {
    vessels: {
      'lady-joana': 'available',
      'sensation-iii': 'available',
      'bluesail-private': 'available',
      'corporate-flotilla': 'available',
    },
    settings: { ...DEFAULT_SITE_SETTINGS },
    bookings: [
      {
        id: 'CB-2026-4108',
        brand: 'catamaran',
        bookingKind: 'confirmed',
        serviceId: 'cat-shared-coast',
        vesselId: 'lady-joana',
        vesselName: 'Lady Joana',
        portId: 'lloret',
        portName: 'Lloret de Mar',
        date: future1.toISOString().slice(0, 10),
        timeSlot: '10:30',
        duration: 'shared_3h',
        adults: 4,
        minors: 2,
        totalGuests: 6,
        extras: {
          catering: true,
          openBar: false,
          djSound: false,
          waterToys: false,
          transfer: false,
        },
        clientName: 'Jordi Puigdomènech',
        clientEmail: 'jordi.puig@exemple.cat',
        clientPhone: '+34 615 440 210',
        notes: 'Excursión familiar con salida desde Lloret hacia Tossa de Mar.',
        totalEstimate: 486.42,
        depositAmount: 145.93,
        status: 'confirmed',
        createdAt: new Date().toISOString(),
      },
      {
        id: 'DC-2026-7824',
        brand: 'despedidas',
        bookingKind: 'request',
        serviceId: 'desp-party-shared',
        vesselId: 'sensation-iii',
        vesselName: 'Sensation III',
        portId: 'lloret',
        portName: 'Lloret de Mar',
        date: future2.toISOString().slice(0, 10),
        timeSlot: '18:00 Sunset',
        duration: 'sunset_2h',
        adults: 14,
        minors: 0,
        totalGuests: 14,
        extras: {
          catering: false,
          openBar: true,
          djSound: true,
          waterToys: false,
          transfer: false,
        },
        clientName: 'Laura Navarro',
        clientEmail: 'laura.navarro@ejemplo.es',
        clientPhone: '+34 678 901 234',
        notes: 'Grupo despedida de soltera · Solicitud Sunset con barra libre.',
        totalEstimate: 1236.62,
        depositAmount: 370.99,
        status: 'pending_review',
        createdAt: new Date().toISOString(),
      },
    ],
  };
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const ISO_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const VALID_DURATIONS = new Set([
  'shared_3h',
  'shared_4h_party',
  'half_day',
  'full_day',
  'sunset_2h',
  'weekend',
]);
const VALID_BOOKING_KINDS = new Set(['inquiry', 'request', 'confirmed']);
const VALID_BOOKING_STATUSES = new Set(['pending_review', 'confirmed', 'cancelled']);

function isSafeHttpUrl(raw: string): boolean {
  try {
    const parsed = new URL(raw.trim());
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function readStore(): PersistedData {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (!fs.existsSync(STORE_PATH)) {
      const seed = createSeedData();
      fs.writeFileSync(STORE_PATH, JSON.stringify(seed, null, 2), 'utf8');
      return seed;
    }
    const raw = fs.readFileSync(STORE_PATH, 'utf8');
    const parsed = JSON.parse(raw) as PersistedData;
    const rawSettings = parsed.settings || ({} as Partial<SiteSettings>);
    let migrated = false;

    const mergedSettings: SiteSettings = {
      ...DEFAULT_SITE_SETTINGS,
      ...rawSettings,
    };

    if (!rawSettings.whatsappNumber || (rawSettings.whatsappNumber === '+34600000000' || rawSettings.whatsappNumber === '+34644022889')) {
      mergedSettings.whatsappNumber = DEFAULT_SITE_SETTINGS.whatsappNumber;
      migrated = true;
    }
    if (
      !rawSettings.officialBookingEngineUrl ||
      rawSettings.officialBookingEngineUrl === 'https://fareharbor.com/'
    ) {
      mergedSettings.officialBookingEngineUrl = DEFAULT_SITE_SETTINGS.officialBookingEngineUrl;
      migrated = true;
    }
    if (
      !rawSettings.historicalReferenceNote ||
      rawSettings.historicalReferenceNote.includes('referencia histórica anterior: 48 €, editable desde el panel de gestión')
    ) {
      mergedSettings.historicalReferenceNote = DEFAULT_SITE_SETTINGS.historicalReferenceNote;
      migrated = true;
    }
    if (
      !rawSettings.officePhoneBlanes ||
      !rawSettings.officePhoneLloret ||
      !rawSettings.contactEmail ||
      !rawSettings.officeAddress ||
      typeof rawSettings.googleReviewsRating !== 'string' ||
      !rawSettings.googleReviewsUrl
    ) {
      migrated = true;
    }

    const result: PersistedData = {
      vessels: parsed.vessels || {},
      settings: mergedSettings,
      bookings: Array.isArray(parsed.bookings) ? parsed.bookings : [],
    };

    if (migrated) {
      writeStore(result);
    }

    return result;
  } catch {
    return createSeedData();
  }
}

function writeStore(data: PersistedData): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  fs.writeFileSync(STORE_PATH, JSON.stringify(data, null, 2), 'utf8');
}

export function getPublicState(): {
  vessels: Vessel[];
  settings: SiteSettings;
  bookings: BookingRecord[];
} {
  const data = readStore();
  const vessels = INITIAL_VESSELS.map((v) => ({
    ...v,
    status: data.vessels[v.id] || v.status,
  }));
  return {
    vessels,
    settings: data.settings,
    bookings: data.bookings,
  };
}

export function createBookingRecord(input: BookingInput): {
  ok: true;
  booking: BookingRecord;
} | {
  ok: false;
  error: string;
  statusCode: number;
} {
  if (input.brand !== 'catamaran' && input.brand !== 'despedidas') {
    return { ok: false, error: 'Modalidad de marca inválida.', statusCode: 400 };
  }
  if (!VALID_BOOKING_KINDS.has(input.bookingKind)) {
    return { ok: false, error: 'Tipo de reserva inválido.', statusCode: 400 };
  }
  if (!VALID_DURATIONS.has(input.duration)) {
    return { ok: false, error: 'Duración seleccionada inválida.', statusCode: 400 };
  }

  const clientName = typeof input.clientName === 'string' ? input.clientName.trim().slice(0, 120) : '';
  const clientEmail = typeof input.clientEmail === 'string' ? input.clientEmail.trim().slice(0, 160) : '';
  const clientPhone = typeof input.clientPhone === 'string' ? input.clientPhone.trim().slice(0, 40) : '';
  const notes = typeof input.notes === 'string' ? input.notes.trim().slice(0, 1000) : '';
  const dateStr = typeof input.date === 'string' ? input.date.trim() : '';
  const timeSlotStr = typeof input.timeSlot === 'string' ? input.timeSlot.trim().slice(0, 60) : '';
  const serviceId = typeof input.serviceId === 'string' ? input.serviceId.trim().slice(0, 80) : '';

  if (!clientName || !clientEmail || !clientPhone) {
    return {
      ok: false,
      error: 'Nombre completo, correo electrónico y teléfono son obligatorios.',
      statusCode: 400,
    };
  }
  if (!EMAIL_REGEX.test(clientEmail)) {
    return { ok: false, error: 'Correo electrónico inválido.', statusCode: 400 };
  }
  if (clientPhone.length < 6) {
    return { ok: false, error: 'Teléfono de contacto inválido.', statusCode: 400 };
  }
  if (!ISO_DATE_REGEX.test(dateStr) || !timeSlotStr) {
    return { ok: false, error: 'Fecha o franja horaria inválida.', statusCode: 400 };
  }

  if (
    typeof input.adults !== 'number' ||
    !Number.isInteger(input.adults) ||
    input.adults < 1 ||
    input.adults > 300 ||
    typeof input.minors !== 'number' ||
    !Number.isInteger(input.minors) ||
    input.minors < 0 ||
    input.minors > 300
  ) {
    return { ok: false, error: 'Número de adultos o menores inválido.', statusCode: 400 };
  }

  const sanitizedExtras = {
    catering: Boolean(input.extras?.catering),
    openBar: Boolean(input.extras?.openBar),
    djSound: Boolean(input.extras?.djSound),
    waterToys: Boolean(input.extras?.waterToys),
    transfer: Boolean(input.extras?.transfer),
  };

  const sanitizedInput: BookingInput = {
    brand: input.brand,
    bookingKind: input.bookingKind,
    serviceId,
    vesselId: input.vesselId,
    portId: input.portId,
    date: dateStr,
    timeSlot: timeSlotStr,
    duration: input.duration,
    adults: input.adults,
    minors: input.minors,
    extras: sanitizedExtras,
    clientName,
    clientEmail,
    clientPhone,
    notes,
  };

  const data = readStore();
  const vesselBase = INITIAL_VESSELS.find((v) => v.id === sanitizedInput.vesselId);
  if (!vesselBase) {
    return { ok: false, error: 'Embarcación no encontrada.', statusCode: 400 };
  }
  const vesselStatus = data.vessels[vesselBase.id] || vesselBase.status;
  if (vesselStatus !== 'available') {
    return {
      ok: false,
      error: `${vesselBase.name} está temporalmente en mantenimiento. Selecciona otra embarcación disponible.`,
      statusCode: 409,
    };
  }

  const port = BOARDING_PORTS.find((p) => p.id === sanitizedInput.portId);
  if (!port) {
    return { ok: false, error: 'Puerto de embarque inválido.', statusCode: 400 };
  }

  if (
    vesselBase.category === 'private' &&
    (sanitizedInput.duration === 'shared_3h' ||
      sanitizedInput.duration === 'shared_4h_party' ||
      sanitizedInput.duration === 'sunset_2h')
  ) {
    sanitizedInput.duration = 'half_day';
  }

  const quote = calculateQuote(sanitizedInput, { ...vesselBase, status: vesselStatus }, data.settings);
  if (quote.capacityExceeded) {
    return {
      ok: false,
      error: `La capacidad máxima de ${vesselBase.name} es de ${vesselBase.maxGuests} pasajeros.`,
      statusCode: 400,
    };
  }

  if (sanitizedInput.bookingKind !== 'inquiry') {
    const conflict = detectBookingConflict(
      data.bookings,
      sanitizedInput.vesselId,
      sanitizedInput.date,
      sanitizedInput.timeSlot
    );
    if (conflict) {
      return {
        ok: false,
        error: `Conflicto de horario: ${vesselBase.name} ya tiene una reserva (${conflict.id}) el ${sanitizedInput.date} a las ${sanitizedInput.timeSlot}.`,
        statusCode: 409,
      };
    }
  }

  const prefix = sanitizedInput.brand === 'despedidas' ? 'DC' : 'CB';
  const ref = `${prefix}-2026-${Math.floor(1000 + Math.random() * 9000)}`;
  const record: BookingRecord = {
    ...sanitizedInput,
    id: ref,
    vesselName: vesselBase.name,
    portName: port.name,
    totalGuests: quote.totalGuests,
    totalEstimate: quote.totalEstimate,
    depositAmount: quote.depositAmount,
    status: sanitizedInput.bookingKind === 'confirmed' ? 'confirmed' : 'pending_review',
    createdAt: new Date().toISOString(),
  };

  data.bookings.unshift(record);
  writeStore(data);
  return { ok: true, booking: record };
}

export function updateBookingStatus(
  id: string,
  patch: { status?: BookingRecord['status']; adults?: number }
): BookingRecord | null {
  const data = readStore();
  const idx = data.bookings.findIndex((b) => b.id === id);
  if (idx === -1) return null;

  const target = data.bookings[idx];
  if (patch.status && VALID_BOOKING_STATUSES.has(patch.status)) {
    target.status = patch.status;
  }
  if (typeof patch.adults === 'number' && Number.isInteger(patch.adults) && patch.adults >= 1) {
    const vessel = INITIAL_VESSELS.find((v) => v.id === target.vesselId) || INITIAL_VESSELS[0];
    const boundedAdults = Math.min(Math.max(1, vessel.maxGuests - target.minors), Math.max(1, patch.adults));
    target.adults = boundedAdults;
    const quote = calculateQuote(target, vessel, data.settings);
    target.totalGuests = quote.totalGuests;
    target.totalEstimate = quote.totalEstimate;
    target.depositAmount = quote.depositAmount;
  }
  data.bookings[idx] = target;
  writeStore(data);
  return target;
}

export function toggleVesselStatus(id: string, status: VesselStatus): VesselStatus | null {
  const exists = INITIAL_VESSELS.some((v) => v.id === id);
  if (!exists) return null;
  const data = readStore();
  data.vessels[id] = status;
  writeStore(data);
  return status;
}

export function updateSiteSettings(patch: Partial<SiteSettings>): SiteSettings {
  const data = readStore();
  const next: SiteSettings = {
    ...data.settings,
    ...(typeof patch.sharedAdultFare === 'number' &&
    Number.isFinite(patch.sharedAdultFare) &&
    patch.sharedAdultFare >= 1 &&
    patch.sharedAdultFare <= 5000
      ? { sharedAdultFare: Math.round(patch.sharedAdultFare * 100) / 100 }
      : {}),
    ...(typeof patch.sharedMinorFare === 'number' &&
    Number.isFinite(patch.sharedMinorFare) &&
    patch.sharedMinorFare >= 1 &&
    patch.sharedMinorFare <= 5000
      ? { sharedMinorFare: Math.round(patch.sharedMinorFare * 100) / 100 }
      : {}),
    ...(typeof patch.whatsappNumber === 'string' && patch.whatsappNumber.trim()
      ? { whatsappNumber: patch.whatsappNumber.trim().slice(0, 40) }
      : {}),
    ...(typeof patch.officePhoneBlanes === 'string' && patch.officePhoneBlanes.trim()
      ? { officePhoneBlanes: patch.officePhoneBlanes.trim().slice(0, 40) }
      : {}),
    ...(typeof patch.officePhoneLloret === 'string' && patch.officePhoneLloret.trim()
      ? { officePhoneLloret: patch.officePhoneLloret.trim().slice(0, 40) }
      : {}),
    ...(typeof patch.contactEmail === 'string' && EMAIL_REGEX.test(patch.contactEmail.trim())
      ? { contactEmail: patch.contactEmail.trim().slice(0, 160) }
      : {}),
    ...(typeof patch.officeAddress === 'string' && patch.officeAddress.trim()
      ? { officeAddress: patch.officeAddress.trim().slice(0, 240) }
      : {}),
    ...(typeof patch.googleReviewsRating === 'string' && patch.googleReviewsRating.trim()
      ? { googleReviewsRating: patch.googleReviewsRating.trim().slice(0, 30) }
      : {}),
    ...(typeof patch.googleReviewsUrl === 'string' && isSafeHttpUrl(patch.googleReviewsUrl)
      ? { googleReviewsUrl: patch.googleReviewsUrl.trim().slice(0, 300) }
      : {}),
    ...(typeof patch.officialBookingEngineUrl === 'string' &&
    isSafeHttpUrl(patch.officialBookingEngineUrl)
      ? { officialBookingEngineUrl: patch.officialBookingEngineUrl.trim().slice(0, 300) }
      : {}),
    ...(typeof patch.bookingProviderName === 'string' && patch.bookingProviderName.trim()
      ? { bookingProviderName: patch.bookingProviderName.trim().slice(0, 100) }
      : {}),
    ...(typeof patch.weatherAdvisory === 'string' && patch.weatherAdvisory.trim()
      ? { weatherAdvisory: patch.weatherAdvisory.trim().slice(0, 400) }
      : {}),
    ...(typeof patch.historicalReferenceNote === 'string' && patch.historicalReferenceNote.trim()
      ? { historicalReferenceNote: patch.historicalReferenceNote.trim().slice(0, 400) }
      : {}),
    ...(typeof patch.seasonActive === 'string' && patch.seasonActive.trim()
      ? { seasonActive: patch.seasonActive.trim().slice(0, 80) }
      : {}),
  };
  data.settings = next;
  writeStore(data);
  return next;
}
