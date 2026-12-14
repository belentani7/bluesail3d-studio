import type {
  BoardingPort,
  BookingInput,
  BookingRecord,
  ExperienceItem,
  QuoteBreakdown,
  SiteSettings,
  Vessel,
} from './types.ts';

export function calculateQuote(
  input: BookingInput,
  vessel: Vessel,
  settings: SiteSettings
): QuoteBreakdown {
  const adults = Math.max(1, Math.floor(input.adults || 1));
  const minors = Math.max(0, Math.floor(input.minors || 0));
  const totalGuests = adults + minors;
  const capacityExceeded = totalGuests > vessel.maxGuests;

  const isShared =
    vessel.category !== 'private' &&
    (input.duration === 'shared_3h' ||
      input.duration === 'shared_4h_party' ||
      input.duration === 'sunset_2h');

  let baseAmount = 0;
  let unitRate = vessel.privateHalfDayPrice;
  let isPerPerson = false;

  if (isShared) {
    isPerPerson = true;
    const adultRate =
      vessel.id === 'lady-joana' || vessel.id === 'sensation-iii'
        ? settings.sharedAdultFare
        : vessel.sharedTicketPrice;
    const minorRate =
      vessel.id === 'lady-joana' || vessel.id === 'sensation-iii'
        ? settings.sharedMinorFare
        : Math.round(vessel.sharedTicketPrice * 0.7);
    const sunsetMultiplier = input.duration === 'sunset_2h' ? 0.9 : 1;
    unitRate = Math.round(adultRate * sunsetMultiplier);
    baseAmount = Math.round((adults * adultRate + minors * minorRate) * sunsetMultiplier);
  } else if (
    input.duration === 'half_day' ||
    (vessel.category === 'private' &&
      (input.duration === 'shared_3h' ||
        input.duration === 'shared_4h_party' ||
        input.duration === 'sunset_2h'))
  ) {
    unitRate = vessel.privateHalfDayPrice;
    baseAmount = vessel.privateHalfDayPrice;
  } else if (input.duration === 'full_day') {
    unitRate = vessel.privateFullDayPrice;
    baseAmount = vessel.privateFullDayPrice;
  } else {
    // Weekend multi-activity package
    unitRate = Math.round(vessel.privateFullDayPrice * 1.65);
    baseAmount = unitRate;
  }

  let extrasAmount = 0;
  if (input.extras.catering) {
    extrasAmount += isShared ? totalGuests * 22 : Math.max(240, totalGuests * 24);
  }
  if (input.extras.openBar) {
    extrasAmount += totalGuests * 28;
  }
  if (input.extras.djSound) {
    extrasAmount += isShared ? 0 : 320;
  }
  if (input.extras.waterToys) {
    extrasAmount += 290;
  }
  if (input.extras.transfer) {
    extrasAmount += 180;
  }

  const portAndSafetyFee = isShared ? 0 : 120;
  const subtotal = baseAmount + extrasAmount + portAndSafetyFee;
  const vatAmount = Number((subtotal * 0.21).toFixed(2));
  const totalEstimate = Number((subtotal + vatAmount).toFixed(2));
  const depositAmount = Number((totalEstimate * 0.3).toFixed(2));

  return {
    vessel,
    totalGuests,
    isPerPerson,
    unitRate,
    baseAmount,
    extrasAmount,
    portAndSafetyFee,
    subtotal,
    vatAmount,
    totalEstimate,
    depositAmount,
    capacityExceeded,
    historicalRateNote: settings.historicalReferenceNote,
  };
}

export function detectBookingConflict(
  bookings: BookingRecord[],
  vesselId: string,
  date: string,
  timeSlot: string
): BookingRecord | undefined {
  return bookings.find(
    (b) =>
      b.status !== 'cancelled' &&
      b.vesselId === vesselId &&
      b.date === date &&
      b.timeSlot === timeSlot &&
      b.bookingKind !== 'inquiry'
  );
}

export function filterComparatorExperiences(
  experiences: ExperienceItem[],
  participants: number,
  maxBudgetPerPerson: number
): ExperienceItem[] {
  return experiences.filter((exp) => {
    const fitsSize = participants >= exp.minGuests && participants <= exp.maxGuests;
    const perPerson =
      exp.pricingUnit === 'person'
        ? exp.priceFrom
        : Math.ceil(exp.priceFrom / Math.max(1, participants));
    return fitsSize && perPerson <= maxBudgetPerPerson;
  });
}

export function buildWhatsAppHandoffUrl(
  input: BookingInput,
  vessel: Vessel,
  port: BoardingPort,
  quote: QuoteBreakdown,
  settings: SiteSettings
): string {
  const digits = settings.whatsappNumber.replace(/[^0-9]/g, '') || '34644022889';
  const kindLabel =
    input.bookingKind === 'inquiry'
      ? 'CONSULTA ORIENTATIVA'
      : input.bookingKind === 'confirmed'
      ? 'RESERVA MOTOR OFICIAL'
      : 'SOLICITUD DE RESERVA';

  const activeExtras: string[] = [];
  if (input.extras.catering) activeExtras.push('Catering / Barbacoa');
  if (input.extras.openBar) activeExtras.push('Barra Libre');
  if (input.extras.djSound) activeExtras.push('DJ & Sonido');
  if (input.extras.waterToys) activeExtras.push('Actividades Acuáticas');
  if (input.extras.transfer) activeExtras.push('Transfer Grupo');

  const lines = [
    `Hola equipo Costa Brava (${kindLabel}):`,
    `- Experiencia: ${input.brand === 'despedidas' ? 'Despedidas / Grupos' : 'Catamarán Costa Brava'}`,
    `- Embarcación: ${vessel.name}`,
    `- Puerto de embarque: ${port.name}`,
    `- Fecha y franja: ${input.date} (${input.timeSlot})`,
    `- Personas: ${input.adults} adultos, ${input.minors} menores (${quote.totalGuests} total)`,
    `- Extras: ${activeExtras.length ? activeExtras.join(', ') : 'Sin extras'}`,
    `- Estimación orientativa (IVA incl.): €${quote.totalEstimate.toFixed(2)}`,
    input.clientName ? `- Titular: ${input.clientName} (${input.clientPhone})` : '',
    input.notes ? `- Notas: ${input.notes}` : '',
  ].filter(Boolean);

  return `https://wa.me/${digits}?text=${encodeURIComponent(lines.join('\n'))}`;
}
