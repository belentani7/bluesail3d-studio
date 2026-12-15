/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
  BOARDING_PORTS,
  DEFAULT_SITE_SETTINGS,
  INITIAL_VESSELS,
  ROUTES_ITINERARIES,
} from './lib/catalog';
import { LOCALE_OPTIONS, UI_TEXT } from './lib/i18n';
import type { AtmosphereMode, VoyagePreset } from './lib/voyageTimeline';
import type {
  AgentAction,
  BookingInput,
  BookingRecord,
  BrandMode,
  CatamaranVariant,
  GpuQualityMode,
  LocaleCode,
  SiteSettings,
  Vessel,
} from './lib/types';
import { TopBar } from './components/TopBar';
import { HeroSection } from './components/HeroSection';
import type { CameraPresetId } from './components/Real3DCatamaranCanvas';
import { FleetSection } from './components/FleetSection';
import { GallerySection } from './components/GallerySection';
import { NauticalMapSection } from './components/NauticalMapSection';
import { ExperiencesAndComparator } from './components/ExperiencesAndComparator';
import { BookingConfigurator, ProformaModal } from './components/BookingConfigurator';
import { LegalAndCookieBar } from './components/LegalAndCookieBar';

const LazyOperationsPortalModal = import.meta.env.PROD ? null : lazy(() =>
  import('./components/OperationsPortalModal').then((m) => ({
    default: m.OperationsPortalModal,
  }))
);

const LazyAiConciergeDrawer = import.meta.env.PROD ? null : lazy(() =>
  import('./components/AiConciergeDrawer').then((m) => ({
    default: m.AiConciergeDrawer,
  }))
);

gsap.registerPlugin(ScrollTrigger);

const VALID_LOCALE_CODES = new Set<LocaleCode>(LOCALE_OPTIONS.map((o) => o.code));

function resolveInitialLocale(): LocaleCode {
  try {
    const params = new URLSearchParams(window.location.search);
    const paramLang = params.get('lang') as LocaleCode | null;
    if (paramLang && VALID_LOCALE_CODES.has(paramLang)) {
      return paramLang;
    }
    const saved = window.localStorage.getItem('cb_locale_v1') as LocaleCode | null;
    if (saved && VALID_LOCALE_CODES.has(saved)) {
      return saved;
    }
  } catch {
    // Fallback to default Spanish
  }
  return 'es';
}

function getDefaultDate(): string {
  const d = new Date();
  d.setDate(d.getDate() + 5);
  return d.toISOString().slice(0, 10);
}

interface ErrorBoundaryState {
  hasError: boolean;
}

class AppErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="mx-auto my-12 max-w-lg rounded-xl border border-[#10232D]/15 bg-white p-8 text-center text-[#10232D] shadow-lg">
          <h2 className="font-serif text-2xl font-bold text-[#061C2B]">
            Costa Brava Sailing
          </h2>
          <p className="mt-2 text-sm text-[#10232D]/75">
            Se produjo una incidencia puntual al renderizar este módulo.
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-5 min-h-[42px] rounded-lg bg-[#061C2B] px-5 py-2 text-xs font-semibold text-white hover:bg-[#087D91] cursor-pointer"
          >
            Recargar vista
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

export default function App() {
  const publicPreview = import.meta.env.PROD;
  const [brand, setBrand] = useState<BrandMode>('catamaran');
  const [locale, setLocale] = useState<LocaleCode>(resolveInitialLocale);
  const [gpuQuality, setGpuQuality] = useState<GpuQualityMode>('auto');
  const [atmosphere, setAtmosphere] = useState<AtmosphereMode>('afternoon');
  const [cameraPreset, setCameraPreset] = useState<CameraPresetId>('bow34');
  const [vessels, setVessels] = useState<Vessel[]>(INITIAL_VESSELS);
  const [settings, setSettings] = useState<SiteSettings>(DEFAULT_SITE_SETTINGS);
  const [bookings, setBookings] = useState<BookingRecord[]>([]);

  const [activeRouteId, setActiveRouteId] = useState<string>(ROUTES_ITINERARIES[0].id);
  const [dossierVesselId, setDossierVesselId] = useState<string | null>(null);
  const [activeGalleryPhotoId, setActiveGalleryPhotoId] = useState<string | null>(null);
  const [opsOpen, setOpsOpen] = useState(false);
  const [aiOpen, setAiOpen] = useState(false);
  const [proformaBooking, setProformaBooking] = useState<BookingRecord | null>(null);
  const [cookieBannerVisible, setCookieBannerVisible] = useState(false);
  const [webglActive, setWebglActive] = useState(false);

  const [bookingInput, setBookingInput] = useState<BookingInput>({
    brand: 'catamaran',
    bookingKind: publicPreview ? 'inquiry' : 'request',
    serviceId: 'cat-shared-coast',
    vesselId: 'lady-joana',
    portId: 'lloret',
    date: getDefaultDate(),
    timeSlot: BOARDING_PORTS[0].schedules[0],
    duration: 'shared_3h',
    adults: 4,
    minors: 0,
    extras: {
      catering: false,
      openBar: false,
      djSound: false,
      waterToys: false,
      transfer: false,
    },
    clientName: '',
    clientEmail: '',
    clientPhone: '',
    notes: '',
  });

  const mainContentRef = useRef<HTMLElement | null>(null);

  const fetchServerState = useCallback(async () => {
    try {
      const res = await fetch('/api/state');
      if (!res.ok) return;
      const data = await res.json();
      if (Array.isArray(data.vessels)) setVessels(data.vessels);
      if (data.settings) setSettings(data.settings);
      if (Array.isArray(data.bookings)) setBookings(data.bookings);
    } catch {
      // Keep initial fallback catalog if offline
    }
  }, []);

  useEffect(() => {
    fetchServerState();
  }, [fetchServerState]);

  useEffect(() => {
    document.documentElement.lang = locale;
    const dict = UI_TEXT[locale];
    document.title = dict.docTitle;
    const descMeta = document.querySelector('meta[name="description"]');
    if (descMeta) {
      descMeta.setAttribute('content', dict.docDescription);
    }
    const ogTitle = document.querySelector('meta[property="og:title"]');
    if (ogTitle) {
      ogTitle.setAttribute('content', dict.docTitle);
    }
    const ogDesc = document.querySelector('meta[property="og:description"]');
    if (ogDesc) {
      ogDesc.setAttribute('content', dict.docDescription);
    }
    try {
      window.localStorage.setItem('cb_locale_v1', locale);
    } catch {
      // Ignore storage quota issues
    }
  }, [locale]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setDossierVesselId(null);
        setActiveGalleryPhotoId(null);
        setOpsOpen(false);
        setProformaBooking(null);
        setAiOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced || !mainContentRef.current) return;

    const ctx = gsap.context(() => {
      const cards = gsap.utils.toArray<HTMLElement>('[data-gsap-card]');
      cards.forEach((card, i) => {
        gsap.fromTo(
          card,
          { opacity: 0.92, y: 18 },
          {
            opacity: 1,
            y: 0,
            duration: 0.55,
            delay: Math.min(0.18, (i % 3) * 0.06),
            ease: 'power2.out',
            clearProps: 'transform,opacity',
            scrollTrigger: {
              trigger: card,
              start: 'top 92%',
              once: true,
            },
          }
        );
      });
    }, mainContentRef);

    return () => ctx.revert();
  }, [brand]);

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleBrandChange = (nextBrand: BrandMode) => {
    if (nextBrand === brand) return;
    setBrand(nextBrand);
    setAtmosphere(nextBrand === 'despedidas' ? 'sunset' : 'afternoon');
    setBookingInput((prev) => {
      const nextPort = BOARDING_PORTS.find((p) => p.id === prev.portId) || BOARDING_PORTS[0];
      const preferredDespSlot =
        nextPort.schedules.find((s) => s.includes('19:00')) ||
        nextPort.schedules.find((s) => s.toLowerCase().includes('sunset')) ||
        nextPort.schedules[0];
      return {
        ...prev,
        brand: nextBrand,
        vesselId:
          nextBrand === 'despedidas' && prev.vesselId === 'bluesail-private'
            ? 'sensation-iii'
            : prev.vesselId,
        serviceId: nextBrand === 'despedidas' ? 'desp-party-shared' : 'cat-shared-coast',
        duration: nextBrand === 'despedidas' ? 'shared_4h_party' : 'shared_3h',
        timeSlot: nextBrand === 'despedidas' ? preferredDespSlot : nextPort.schedules[0],
        extras:
          nextBrand === 'despedidas'
            ? { ...prev.extras, djSound: true, catering: true, openBar: true }
            : { ...prev.extras },
      };
    });

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!prefersReduced && mainContentRef.current) {
      gsap.fromTo(
        mainContentRef.current,
        { opacity: 0.88, y: 6 },
        { opacity: 1, y: 0, duration: 0.36, ease: 'power2.out', clearProps: 'transform,opacity' }
      );
    }
  };

  const updateBookingInput = (patch: Partial<BookingInput>) => {
    setBookingInput((prev) => {
      const nextPortId = patch.portId ?? prev.portId;
      const port = BOARDING_PORTS.find((p) => p.id === nextPortId) || BOARDING_PORTS[0];
      const candidateSlot = patch.timeSlot ?? prev.timeSlot;
      const resolvedSlot = port.schedules.includes(candidateSlot)
        ? candidateSlot
        : port.schedules[0];

      const nextVesselId = patch.vesselId ?? prev.vesselId;
      const targetVessel = vessels.find((v) => v.id === nextVesselId);
      let nextDuration = patch.duration ?? prev.duration;
      let nextServiceId = patch.serviceId ?? prev.serviceId;

      if (
        targetVessel?.category === 'private' &&
        (nextDuration === 'shared_3h' ||
          nextDuration === 'shared_4h_party' ||
          nextDuration === 'sunset_2h')
      ) {
        nextDuration = 'half_day';
        nextServiceId = 'cat-private-charter';
      }

      return {
        ...prev,
        ...patch,
        vesselId: nextVesselId,
        serviceId: nextServiceId,
        duration: nextDuration,
        timeSlot: resolvedSlot,
        extras: patch.extras ? { ...prev.extras, ...patch.extras } : prev.extras,
      };
    });
  };

  const handleAtmosphereChange = (mode: AtmosphereMode) => {
    setAtmosphere(mode);
    const port = BOARDING_PORTS.find((p) => p.id === bookingInput.portId) || BOARDING_PORTS[0];
    const slot =
      mode === 'sunset'
        ? port.schedules.find((s) => s.includes('19:00')) ||
          port.schedules.find((s) => s.toLowerCase().includes('sunset')) ||
          port.schedules[port.schedules.length - 1]
        : mode === 'morning'
        ? port.schedules[0]
        : port.schedules.find((s) => s.includes('15:00') || s.includes('14:')) ||
          port.schedules[1] ||
          port.schedules[0];
    updateBookingInput({ timeSlot: slot });
  };

  const handleApplyPreset = (preset: VoyagePreset) => {
    setBrand(preset.brand);
    setAtmosphere(preset.atmosphere);
    const port = BOARDING_PORTS.find((p) => p.id === preset.portId) || BOARDING_PORTS[0];
    const slot =
      preset.duration === 'shared_4h_party'
        ? port.schedules.find((s) => s.includes('19:00')) ||
          port.schedules.find((s) => s.includes('15:00')) ||
          port.schedules[0]
        : preset.atmosphere === 'sunset'
        ? port.schedules.find((s) => s.toLowerCase().includes('sunset')) || port.schedules[0]
        : preset.atmosphere === 'afternoon'
        ? port.schedules.find((s) => s.includes('14:') || s.includes('15:')) ||
          port.schedules[1] ||
          port.schedules[0]
        : port.schedules[0];

    updateBookingInput({
      brand: preset.brand,
      serviceId: preset.brand === 'despedidas' ? 'desp-party-shared' : 'cat-shared-coast',
      portId: preset.portId,
      vesselId: preset.vesselId,
      duration: preset.duration,
      timeSlot: slot,
      adults: preset.adults,
      minors: preset.minors,
      extras: preset.extras,
    });
    scrollToSection('reservas');
  };

  const handleExecuteAgentActions = (actions: AgentAction[]) => {
    for (const act of actions) {
      if (act.type === 'switch_brand_mode') {
        const mode = act.payload.mode === 'despedidas' ? 'despedidas' : 'catamaran';
        setBrand(mode);
        setAtmosphere(mode === 'despedidas' ? 'sunset' : 'afternoon');
        setBookingInput((prev) => ({ ...prev, brand: mode }));
      } else if (act.type === 'configure_booking_quote' || act.type === 'recommend_best_pack') {
        const nextPayload = act.payload as unknown as Partial<BookingInput>;
        if (nextPayload.brand === 'despedidas' || nextPayload.brand === 'catamaran') {
          setBrand(nextPayload.brand);
        }
        updateBookingInput(nextPayload);
        scrollToSection('reservas');
      } else if (act.type === 'focus_nautical_route') {
        const routeId = String(act.payload.routeId || ROUTES_ITINERARIES[0].id);
        setActiveRouteId(routeId);
        scrollToSection('cartografia');
      } else if (act.type === 'open_vessel_sheet') {
        const vesselId = String(act.payload.vesselId || '');
        if (vesselId) setDossierVesselId(vesselId);
      } else if (act.type === 'open_gallery_spotlight') {
        const photoId = String(act.payload.photoId || '');
        if (photoId) {
          setActiveGalleryPhotoId(photoId);
          scrollToSection('galeria');
        }
      } else if (act.type === 'prepare_whatsapp_quote') {
        const summaryText = String(act.payload.summaryText || '');
        if (summaryText) {
          setBookingInput((prev) => ({ ...prev, notes: summaryText }));
          scrollToSection('reservas');
        }
      } else if (act.type === 'switch_3d_stage') {
        const nextVariant = act.payload.vesselVariant;
        if (nextVariant === 'flybridge_cruiser' || nextVariant === 'charter_maxi') {
          handleSelectVesselVariant(nextVariant);
        }
        const nextAtmos = act.payload.atmosphere;
        if (nextAtmos === 'morning' || nextAtmos === 'afternoon' || nextAtmos === 'sunset') {
          handleAtmosphereChange(nextAtmos);
        }
        const nextCam = act.payload.cameraPreset;
        if (
          nextCam === 'bow34' ||
          nextCam === 'orbit360' ||
          nextCam === 'deck' ||
          nextCam === 'drone' ||
          nextCam === 'bowLadder'
        ) {
          setCameraPreset(nextCam);
        }
        if (window.scrollY > 360) {
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
      } else if (act.type === 'create_draft_proforma') {
        const patch: Partial<BookingInput> = {};
        if (typeof act.payload.clientName === 'string' && act.payload.clientName) {
          patch.clientName = act.payload.clientName;
        }
        if (typeof act.payload.clientEmail === 'string' && act.payload.clientEmail) {
          patch.clientEmail = act.payload.clientEmail;
        }
        if (typeof act.payload.clientPhone === 'string' && act.payload.clientPhone) {
          patch.clientPhone = act.payload.clientPhone;
        }
        if (typeof act.payload.notes === 'string' && act.payload.notes) {
          patch.notes = act.payload.notes;
        }
        if (Object.keys(patch).length > 0) {
          updateBookingInput(patch);
          scrollToSection('reservas');
        }
      }
    }
  };

  const activeVesselVariant: CatamaranVariant =
    bookingInput.vesselId === 'bluesail-private' ? 'flybridge_cruiser' : 'charter_maxi';

  const handleSelectVesselVariant = (variant: CatamaranVariant) => {
    const nextVesselId =
      variant === 'flybridge_cruiser'
        ? 'bluesail-private'
        : brand === 'despedidas'
        ? 'sensation-iii'
        : 'lady-joana';
    const restoreShared =
      variant === 'charter_maxi' &&
      bookingInput.vesselId === 'bluesail-private' &&
      bookingInput.duration === 'half_day' &&
      bookingInput.serviceId === 'cat-private-charter';
    updateBookingInput({
      vesselId: nextVesselId,
      ...(restoreShared
        ? {
            duration: brand === 'despedidas' ? 'shared_4h_party' : 'shared_3h',
            serviceId: brand === 'despedidas' ? 'desp-party-shared' : 'cat-shared-coast',
          }
        : {}),
    });
  };

  return (
    <div className="min-h-screen flex flex-col">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-lg focus:bg-[#49C9C4] focus:px-4 focus:py-2 focus:text-xs focus:font-bold focus:text-[#061C2B] focus:shadow-xl"
      >
        {UI_TEXT[locale].skipToContent}
      </a>

      <TopBar
        brand={brand}
        locale={locale}
        webglActive={webglActive}
        showOperations={!publicPreview}
        onOpenOps={() => setOpsOpen(true)}
        onScrollToBooking={() => scrollToSection('reservas')}
      />

      <main id="main-content" ref={mainContentRef} className="flex-1">
        <AppErrorBoundary>
          <HeroSection
            brand={brand}
            locale={locale}
            gpuQuality={gpuQuality}
            atmosphere={atmosphere}
            vesselVariant={activeVesselVariant}
            cameraPreset={cameraPreset}
            vessels={vessels}
            settings={settings}
            bookingInput={bookingInput}
            onChangeBrand={handleBrandChange}
            onChangeLocale={setLocale}
            onChangeGpuQuality={setGpuQuality}
            onChangeAtmosphere={handleAtmosphereChange}
            onChangeVesselVariant={handleSelectVesselVariant}
            onChangeCameraPreset={setCameraPreset}
            onWebglCapability={setWebglActive}
            onQuickSearchChange={updateBookingInput}
            onQuickSearchSubmit={() => scrollToSection('reservas')}
            onApplyPreset={handleApplyPreset}
            onOpenAiConcierge={() => setAiOpen(true)}
            showAiConcierge={!publicPreview}
          />

          <section aria-labelledby="official-blue-sail" className="mx-auto my-8 max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="rounded-2xl border border-[#087D91]/25 bg-[#F7F5EF] p-6 text-[#10232D] sm:p-9">
              <p className="text-xs font-semibold uppercase tracking-widest text-[#087D91]">Blue Sail Costa Brava · Client reference / Referencia del cliente</p>
              <h2 id="official-blue-sail" className="mt-2 font-serif text-3xl font-bold">La Ruta del Contrabando</h2>
              <p className="mt-3 max-w-3xl">Excursión privada de 3 horas desde el Port de Blanes, rumbo a Tossa de Mar. Private 3-hour boat trip from Blanes towards Tossa de Mar.</p>
              <p className="mt-3 text-sm">Santa Cristina · Fenals · Cala Canyelles · Cala Llevadó · Porto Pi. Recorrido sujeto al estado del mar / Route subject to sea conditions.</p>
              <p className="mt-3 text-sm font-medium">Demostración: precios, flota, disponibilidad y reservas simuladas no constituyen una oferta confirmada. / Demo: simulated prices, fleet, availability and bookings are not confirmed offers.</p>
              <p className="mt-3 text-sm">Tour compartido: referencia publicada de 48 € adulto / 22 € menor de 12 años. Partyboat del sábado: desde 48 €. Confirmar temporada 2027, precio final y condiciones en la ficha oficial.</p>
              <div className="mt-5 flex flex-wrap gap-3">
                <a className="rounded-lg border border-[#087D91] px-5 py-3 font-semibold" href="https://bluesailcostabrava.com/lloret/catamaran/tour-compartido/">Tour compartido / Shared tour</a>
                <a className="rounded-lg border border-[#087D91] px-5 py-3 font-semibold" href="https://bluesailcostabrava.com/lloret/fiesta-barco/catamaran-compartido/">Partyboat</a>
                <a className="rounded-lg bg-[#061C2B] px-5 py-3 font-semibold text-white focus-visible:outline-2 focus-visible:outline-offset-4" href="https://bluesailcostabrava.com/blanes/excursiones-en-barco/la-ruta-del-contrabando/">Ficha oficial / Official trip</a>
                <a className="rounded-lg border border-[#087D91] px-5 py-3 font-semibold" href="https://wa.me/34657852904">WhatsApp oficial</a>
                <a className="rounded-lg border border-[#087D91] px-5 py-3 font-semibold" href="https://bluesailcostabrava.com/">Web oficial / Official site</a>
              </div>
            </div>
          </section>

          <FleetSection
            brand={brand}
            locale={locale}
            vessels={vessels}
            settings={settings}
            currentGuests={bookingInput.adults + bookingInput.minors}
            selectedDossierVesselId={dossierVesselId}
            onOpenDossier={setDossierVesselId}
            onSelectVesselForBooking={(vesselId) => {
              updateBookingInput({ vesselId });
              scrollToSection('reservas');
            }}
          />

          <GallerySection
            brand={brand}
            locale={locale}
            activePhotoId={activeGalleryPhotoId}
            onSelectPhotoId={setActiveGalleryPhotoId}
            onOpenVesselDossier={(vesselId) => setDossierVesselId(vesselId)}
            onReserveFromPhoto={(vesselId, photoBrand) => {
              if (photoBrand === 'despedidas' || photoBrand === 'catamaran') {
                setBrand(photoBrand);
              }
              updateBookingInput({
                vesselId,
                brand: photoBrand === 'both' ? brand : photoBrand,
              });
              scrollToSection('reservas');
            }}
          />

          <NauticalMapSection
            brand={brand}
            locale={locale}
            activeRouteId={activeRouteId}
            onSelectRoute={setActiveRouteId}
            onApplyRoute={(_routeId, portId, vesselId) => {
              const port = BOARDING_PORTS.find((p) => p.id === portId) || BOARDING_PORTS[0];
              updateBookingInput({
                portId,
                timeSlot: port.schedules[0],
                vesselId,
              });
              scrollToSection('reservas');
            }}
          />

          <ExperiencesAndComparator
            brand={brand}
            locale={locale}
            settings={settings}
            onSwitchBrand={handleBrandChange}
            onSelectExperience={(patch) => {
              updateBookingInput(patch);
              scrollToSection('reservas');
            }}
          />

          <BookingConfigurator
            brand={brand}
            locale={locale}
            vessels={vessels}
            bookings={bookings}
            previewMode={publicPreview}
            settings={settings}
            input={bookingInput}
            onChange={updateBookingInput}
            onCreatedBooking={(newBooking) => {
              setBookings((prev) => [newBooking, ...prev]);
            }}
            onOpenProforma={setProformaBooking}
          />
        </AppErrorBoundary>
      </main>

      <LegalAndCookieBar
        brand={brand}
        locale={locale}
        settings={settings}
        onBannerVisibleChange={setCookieBannerVisible}
      />

      <AppErrorBoundary>
        <Suspense fallback={null}>
          {LazyOperationsPortalModal && !publicPreview && <LazyOperationsPortalModal
            open={opsOpen}
            locale={locale}
            vessels={vessels}
            bookings={bookings}
            settings={settings}
            onClose={() => setOpsOpen(false)}
            onRefreshState={fetchServerState}
            onOpenProforma={(b) => {
              setOpsOpen(false);
              setProformaBooking(b);
            }}
          />}
        </Suspense>
      </AppErrorBoundary>

      <ProformaModal
        booking={proformaBooking}
        locale={locale}
        settings={settings}
        onClose={() => setProformaBooking(null)}
      />

      <AppErrorBoundary>
        <Suspense fallback={null}>
          {LazyAiConciergeDrawer && !publicPreview && <LazyAiConciergeDrawer
            open={aiOpen}
            brand={brand}
            locale={locale}
            currentBooking={bookingInput}
            cookieBannerVisible={cookieBannerVisible}
            onOpenChange={setAiOpen}
            onExecuteActions={handleExecuteAgentActions}
          />}
        </Suspense>
      </AppErrorBoundary>
    </div>
  );
}
