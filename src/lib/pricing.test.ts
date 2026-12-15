import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BOARDING_PORTS,
  DEFAULT_SITE_SETTINGS,
  EXPERIENCES_CATALOG,
  GALLERY_PHOTOS,
  INITIAL_VESSELS,
  ROUTES_ITINERARIES,
  VERIFIED_GUEST_REVIEWS,
} from './catalog.ts';
import {
  buildWhatsAppHandoffUrl,
  calculateQuote,
  detectBookingConflict,
  filterComparatorExperiences,
} from './pricing.ts';
import type { BookingInput, BookingRecord } from './types.ts';
import { LOCALE_OPTIONS, UI_TEXT } from './i18n.ts';

const sampleInput: BookingInput = {
  brand: 'catamaran',
  bookingKind: 'request',
  serviceId: 'cat-shared-coast',
  vesselId: 'lady-joana',
  portId: 'lloret',
  date: '2026-07-18',
  timeSlot: '10:30',
  duration: 'shared_3h',
  adults: 4,
  minors: 2,
  extras: {
    catering: false,
    openBar: false,
    djSound: false,
    waterToys: false,
    transfer: false,
  },
  clientName: 'Marta Soler',
  clientEmail: 'marta@example.com',
  clientPhone: '+34 611 223 344',
  notes: '',
};

test('calculates shared excursion fare for adults and minors with 21% VAT and 30% deposit', () => {
  const vessel = INITIAL_VESSELS.find((v) => v.id === 'lady-joana')!;
  const quote = calculateQuote(sampleInput, vessel, DEFAULT_SITE_SETTINGS);

  // 4 * 48 + 2 * 22 = 236 subtotal (simulation)
  assert.equal(quote.totalGuests, 6);
  assert.equal(quote.isPerPerson, true);
  assert.equal(quote.baseAmount, 236);
  assert.equal(quote.vatAmount, 49.56);
  assert.equal(quote.totalEstimate, 285.56);
  assert.equal(quote.depositAmount, 85.67);
  assert.equal(quote.capacityExceeded, false);
});

test('calculates private charter with extras and port fee accurately', () => {
  const vessel = INITIAL_VESSELS.find((v) => v.id === 'bluesail-private')!;
  const quote = calculateQuote(
    {
      ...sampleInput,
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
    },
    vessel,
    DEFAULT_SITE_SETTINGS
  );

  // Base 1250 + catering (10 * 24 = 240) + waterToys 290 + portFee 120 = 1900
  assert.equal(quote.isPerPerson, false);
  assert.equal(quote.baseAmount, 1250);
  assert.equal(quote.extrasAmount, 530);
  assert.equal(quote.portAndSafetyFee, 120);
  assert.equal(quote.subtotal, 1900);
  assert.equal(quote.vatAmount, 399);
  assert.equal(quote.totalEstimate, 2299);
});

test('flags capacityExceeded when total guests exceed vessel maxGuests', () => {
  const vessel = INITIAL_VESSELS.find((v) => v.id === 'bluesail-private')!;
  const quote = calculateQuote(
    { ...sampleInput, vesselId: 'bluesail-private', adults: 15, minors: 0 },
    vessel,
    DEFAULT_SITE_SETTINGS
  );
  assert.equal(quote.capacityExceeded, true);
});

test('detectBookingConflict ignores inquiries and cancelled bookings but catches active slots', () => {
  const records: BookingRecord[] = [
    {
      ...sampleInput,
      id: 'CB-1',
      vesselName: 'Lady Joana',
      portName: 'Lloret de Mar',
      totalGuests: 6,
      totalEstimate: 326.7,
      depositAmount: 98.01,
      status: 'confirmed',
      createdAt: '2026-07-01T10:00:00Z',
    },
    {
      ...sampleInput,
      id: 'CB-2',
      bookingKind: 'inquiry',
      timeSlot: '14:30',
      vesselName: 'Lady Joana',
      portName: 'Lloret de Mar',
      totalGuests: 6,
      totalEstimate: 326.7,
      depositAmount: 98.01,
      status: 'pending_review',
      createdAt: '2026-07-01T11:00:00Z',
    },
  ];

  assert.ok(detectBookingConflict(records, 'lady-joana', '2026-07-18', '10:30'));
  assert.equal(detectBookingConflict(records, 'lady-joana', '2026-07-18', '14:30'), undefined);
});

test('filterComparatorExperiences matches group size and per-person budget', () => {
  const despedidas = EXPERIENCES_CATALOG.filter((e) => e.brand === 'despedidas');
  const affordable = filterComparatorExperiences(despedidas, 12, 75);
  assert.ok(affordable.some((e) => e.id === 'desp-party-shared'));
  assert.ok(!affordable.some((e) => e.id === 'desp-private-vip'));
});

test('buildWhatsAppHandoffUrl formats structured booking message cleanly', () => {
  const vessel = INITIAL_VESSELS[0];
  const port = BOARDING_PORTS[0];
  const quote = calculateQuote(sampleInput, vessel, DEFAULT_SITE_SETTINGS);
  const url = buildWhatsAppHandoffUrl(sampleInput, vessel, port, quote, DEFAULT_SITE_SETTINGS);
  assert.ok(url.startsWith('https://wa.me/34657852904?text='));
  assert.ok(decodeURIComponent(url).includes('Lady Joana'));
  assert.ok(decodeURIComponent(url).includes('Lloret de Mar'));
});

import {
  buildVoyageTimeline,
  computePerGuestShare,
  getCoastalRadiusKm,
  VOYAGE_PRESETS,
} from './voyageTimeline.ts';

test('all 10 locales contain complete UI dictionary keys and catalog translations', () => {
  assert.equal(LOCALE_OPTIONS.length, 10);
  const baseKeys = Object.keys(UI_TEXT.es);
  for (const opt of LOCALE_OPTIONS) {
    const dict = UI_TEXT[opt.code];
    assert.ok(dict, `Missing locale dictionary "${opt.code}"`);
    for (const key of baseKeys) {
      assert.ok(
        typeof dict[key] === 'string' && dict[key].length > 0,
        `Missing translation key "${key}" in locale "${opt.code}"`
      );
    }
    for (const port of BOARDING_PORTS) {
      assert.ok(port.parkingNote[opt.code]?.length > 0);
    }
    for (const vessel of INITIAL_VESSELS) {
      assert.ok(vessel.description[opt.code]?.length > 0);
      assert.ok(vessel.accessibilityNote[opt.code]?.length > 0);
    }
    for (const photo of GALLERY_PHOTOS) {
      assert.ok(photo.title[opt.code]?.length > 0);
    }
    for (const exp of EXPERIENCES_CATALOG) {
      assert.ok(exp.categoryLabel[opt.code]?.length > 0);
      assert.ok(exp.title[opt.code]?.length > 0);
    }
    for (const route of ROUTES_ITINERARIES) {
      assert.ok(route.name[opt.code]?.length > 0);
      assert.ok(route.description[opt.code]?.length > 0);
    }
    for (const rev of VERIFIED_GUEST_REVIEWS) {
      assert.ok(rev.tripTag[opt.code]?.length > 0);
      assert.ok(rev.quote[opt.code]?.length > 0);
    }
  }

  // Ensure Catalan and English do not silently leak Spanish key UI titles
  assert.notEqual(UI_TEXT.ca.fleetTitle, UI_TEXT.es.fleetTitle);
  assert.notEqual(UI_TEXT.ca.reviewsTitle, UI_TEXT.es.reviewsTitle);
  assert.notEqual(UI_TEXT.en.fleetTitle, UI_TEXT.es.fleetTitle);
  assert.equal(VERIFIED_GUEST_REVIEWS.length >= 3, true);
});

test('buildVoyageTimeline generates accurate check-in, swim anchorage, and return clocks', () => {
  const port = BOARDING_PORTS[0]; // Lloret de Mar
  const stops = buildVoyageTimeline(port, '18:00 Sunset', 'sunset_2h', {
    catering: false,
    openBar: true,
    djSound: true,
    waterToys: true,
    transfer: false,
  });
  assert.equal(stops.length, 5);
  assert.equal(stops[0].clockLabel, '17:40');
  assert.equal(stops[1].clockLabel, '18:00');
  assert.equal(stops[4].clockLabel, '20:00');
  assert.ok(stops[2].detail.includes('SUP'));
  assert.ok(stops[2].detail.includes('Barra libre'));

  const party4hStops = buildVoyageTimeline(port, '15:00', 'shared_4h_party', {
    catering: true,
    openBar: true,
    djSound: true,
    waterToys: false,
    transfer: false,
  });
  assert.equal(party4hStops.length, 5);
  assert.equal(party4hStops[0].clockLabel, '14:40');
  assert.equal(party4hStops[1].clockLabel, '15:00');
  assert.equal(party4hStops[2].clockLabel, '16:00');
  assert.equal(party4hStops[3].clockLabel, '18:00');
  assert.equal(party4hStops[4].clockLabel, '19:00');
  assert.ok(party4hStops[2].detail.includes('esnórquel'));
});

test('shared_4h_party calculates per-person rate properly', () => {
  const vessel = INITIAL_VESSELS.find((v) => v.id === 'sensation-iii')!;
  const quote = calculateQuote(
    {
      ...sampleInput,
      brand: 'despedidas',
      vesselId: 'sensation-iii',
      duration: 'shared_4h_party',
      adults: 10,
      minors: 0,
    },
    vessel,
    DEFAULT_SITE_SETTINGS
  );
  assert.equal(quote.isPerPerson, true);
  assert.equal(quote.baseAmount, 480);
});

test('computePerGuestShare and getCoastalRadiusKm compute exact values and localized timelines work', () => {
  assert.equal(computePerGuestShare(1200, 12), 100);
  assert.equal(computePerGuestShare(999, 0), 999);
  assert.equal(getCoastalRadiusKm(7.4), 13.7);
  assert.ok(VOYAGE_PRESETS.length >= 4);

  const caStops = buildVoyageTimeline(
    BOARDING_PORTS[0],
    '15:00',
    'shared_4h_party',
    {
      catering: true,
      openBar: true,
      djSound: true,
      waterToys: false,
      transfer: false,
    },
    'ca'
  );
  assert.equal(caStops.length, 5);
  assert.ok(caStops[0].title.includes('Embarcament'));
});

test('private-only vessels never calculate per-seat pricing even with shared duration', () => {
  const vessel = INITIAL_VESSELS.find((v) => v.id === 'bluesail-private')!;
  const quote = calculateQuote(
    { ...sampleInput, vesselId: 'bluesail-private', duration: 'shared_3h', adults: 4, minors: 0 },
    vessel,
    DEFAULT_SITE_SETTINGS
  );
  assert.equal(quote.isPerPerson, false);
  assert.equal(quote.baseAmount, vessel.privateHalfDayPrice);
  assert.equal(quote.portAndSafetyFee, 120);
});

