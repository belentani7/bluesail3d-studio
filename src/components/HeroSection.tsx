import React, { Suspense, lazy, useEffect, useRef, useState } from 'react';
import {
  Camera,
  Compass,
  Maximize2,
  Minimize2,
  Minus,
  MoreHorizontal,
  Plus,
  Radio,
  Ship,
  Sparkles,
  Sun,
  Sunset,
  Waves,
  X,
} from 'lucide-react';
import { BOARDING_PORTS, GENERATED_MEDIA } from '../lib/catalog';
import { LOCALE_OPTIONS, UI_TEXT } from '../lib/i18n';
import { boatAudioEngine, RADIO_STATIONS, type RadioStationId } from '../lib/audioEngine';
import { VOYAGE_PRESETS, type AtmosphereMode, type VoyagePreset } from '../lib/voyageTimeline';
import type {
  BookingInput,
  BrandMode,
  CatamaranVariant,
  GpuQualityMode,
  LocaleCode,
  SiteSettings,
  Vessel,
} from '../lib/types';
import type { CameraPresetId, SeaStateId } from './Real3DCatamaranCanvas';

const LazyCatamaranCanvas = lazy(() =>
  import('./Real3DCatamaranCanvas').then((m) => ({ default: m.Real3DCatamaranCanvas }))
);

interface HeroSectionProps {
  brand: BrandMode;
  locale: LocaleCode;
  gpuQuality: GpuQualityMode;
  atmosphere: AtmosphereMode;
  vesselVariant: CatamaranVariant;
  cameraPreset: CameraPresetId;
  vessels: Vessel[];
  settings: SiteSettings;
  bookingInput: BookingInput;
  onChangeBrand: (mode: BrandMode) => void;
  onChangeLocale: (loc: LocaleCode) => void;
  onChangeGpuQuality: (q: GpuQualityMode) => void;
  onChangeAtmosphere: (mode: AtmosphereMode) => void;
  onChangeVesselVariant: (variant: CatamaranVariant) => void;
  onChangeCameraPreset: (preset: CameraPresetId) => void;
  onWebglCapability: (supported: boolean) => void;
  onQuickSearchChange: (patch: Partial<BookingInput>) => void;
  onQuickSearchSubmit: () => void;
  onApplyPreset: (preset: VoyagePreset) => void;
  onOpenAiConcierge: () => void;
  showAiConcierge?: boolean;
}

export const HeroSection: React.FC<HeroSectionProps> = ({
  brand,
  locale,
  gpuQuality,
  atmosphere,
  vesselVariant,
  cameraPreset,
  vessels,
  bookingInput,
  onChangeBrand,
  onChangeLocale,
  onChangeGpuQuality,
  onChangeAtmosphere,
  onChangeVesselVariant,
  onChangeCameraPreset,
  onWebglCapability,
  onQuickSearchChange,
  onQuickSearchSubmit,
  onApplyPreset,
  onOpenAiConcierge,
  showAiConcierge = true,
}) => {
  const t = UI_TEXT[locale];
  const isDespedidas = brand === 'despedidas';
  const [radioStation, setRadioStation] = useState<RadioStationId>('off');
  const [advancedOpen, setAdvancedOpen] = useState<boolean>(false);
  const advancedWrapRef = useRef<HTMLDivElement | null>(null);

  // Interactive 3D Studio State
  const [seaState, setSeaState] = useState<SeaStateId>('sailing');
  const [zenMode, setZenMode] = useState<boolean>(false);
  const [zoomSignal, setZoomSignal] = useState<number>(0);

  const availableVessels = vessels.filter((v) => v.status === 'available');
  const fallbackPosterImg =
    isDespedidas || atmosphere === 'sunset'
      ? GENERATED_MEDIA.heroDespedidas
      : GENERATED_MEDIA.heroCatamaran;

  const handleRadioSelect = (stationId: RadioStationId) => {
    setRadioStation(stationId);
    boatAudioEngine.setStation(stationId);
  };

  useEffect(() => {
    if (!advancedOpen) return;
    const onPointerDown = (e: PointerEvent) => {
      if (
        advancedWrapRef.current &&
        !advancedWrapRef.current.contains(e.target as Node)
      ) {
        setAdvancedOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setAdvancedOpen(false);
      }
    };
    window.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [advancedOpen]);

  return (
    <section
      id="top"
      data-brand={brand}
      data-atmosphere={atmosphere}
      data-vessel-variant={vesselVariant}
      className={`relative min-h-screen pt-16 flex flex-col justify-between overflow-hidden text-white ${
        isDespedidas ? 'bg-[#071824]' : 'bg-[#061C2B]'
      }`}
    >
      {/* Immediate High-Priority Editorial Poster spanning full Hero & behind fixed TopBar */}
      <img
        src={fallbackPosterImg}
        alt={t.heroImgAlt}
        loading="eager"
        fetchPriority="high"
        decoding="async"
        className="pointer-events-none absolute inset-0 z-0 h-full w-full select-none object-cover object-center"
      />

      {/* Flagship Interactive 3D WebGL Catamaran Stage (renders seamlessly behind TopBar) */}
      <Suspense fallback={null}>
        <LazyCatamaranCanvas
          brand={brand}
          vesselVariant={vesselVariant}
          locale={locale}
          atmosphere={atmosphere}
          seaState={seaState}
          cameraPreset={cameraPreset}
          gpuQuality={gpuQuality}
          zenMode={zenMode}
          zoomStepSignal={zoomSignal}
          onWebglCapability={onWebglCapability}
        />
      </Suspense>

      {/* Directional Legibility Scrim */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 z-10 transition-opacity duration-300 ${
          zenMode
            ? 'opacity-15'
            : 'bg-gradient-to-r from-[#04121C]/86 via-[#04121C]/44 to-[#04121C]/8'
        }`}
      />

      {/* Minimal Top HUD Row (Experience + 3D Catamaran Type + Language Select + "..." Advanced Menu) */}
      <div className="relative z-30 mx-auto w-full max-w-7xl px-4 pt-3 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          {/* Primary Compact Switchers */}
          <div className="flex flex-wrap items-center gap-2">
            {/* Experience Mode Switch */}
            <div
              role="group"
              aria-label={t.modeSwitchLabel}
              className="inline-flex items-center rounded-lg border border-white/20 bg-[#04121C]/88 p-1 shadow-md"
            >
              <button
                type="button"
                onClick={() => onChangeBrand('catamaran')}
                className={`min-h-[34px] rounded-md px-3 py-1 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  !isDespedidas
                    ? 'bg-[#F7F5EF] text-[#061C2B]'
                    : 'text-white/80 hover:text-white'
                }`}
              >
                {t.modeCatamaran}
              </button>
              <button
                type="button"
                onClick={() => onChangeBrand('despedidas')}
                className={`min-h-[34px] rounded-md px-3 py-1 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isDespedidas
                    ? 'bg-[#FF674D] text-white'
                    : 'text-white/80 hover:text-white'
                }`}
              >
                {t.modeDespedidas}
              </button>
            </div>

            {/* 3D Catamaran Architecture Switcher (Preserves Maxi 24m + Adds Sailing 46 Flybridge) */}
            <div
              role="group"
              aria-label={t.vesselTypeAria}
              className="inline-flex items-center rounded-lg border border-white/20 bg-[#04121C]/88 p-1 shadow-md"
            >
              <span className="hidden sm:inline-flex items-center pl-2 pr-1 text-[#49C9C4]">
                <Ship className="h-3.5 w-3.5" />
              </span>
              <button
                type="button"
                data-testid="variant-charter-maxi"
                aria-pressed={vesselVariant === 'charter_maxi'}
                onClick={() => onChangeVesselVariant('charter_maxi')}
                className={`min-h-[34px] rounded-md px-2.5 py-1 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  vesselVariant === 'charter_maxi'
                    ? 'bg-[#49C9C4] text-[#061C2B]'
                    : 'text-white/80 hover:text-white'
                }`}
              >
                {t.vesselMaxiLabel}
              </button>
              <button
                type="button"
                data-testid="variant-flybridge-cruiser"
                aria-pressed={vesselVariant === 'flybridge_cruiser'}
                onClick={() => onChangeVesselVariant('flybridge_cruiser')}
                className={`min-h-[34px] rounded-md px-2.5 py-1 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  vesselVariant === 'flybridge_cruiser'
                    ? 'bg-[#D8C8AB] text-[#061C2B]'
                    : 'text-white/80 hover:text-white'
                }`}
              >
                {t.vesselFlybridgeLabel}
              </button>
            </div>
          </div>

          {/* Right Compact Controls: Language Selector + "..." Advanced 3D Studio Popover */}
          <div ref={advancedWrapRef} className="relative flex items-center gap-2">
            {/* Compact 10-Language Selector */}
            <label className="inline-flex items-center">
              <span className="sr-only">{t.languageSelectAria}</span>
              <select
                aria-label={t.languageSelectAria}
                data-testid="hero-locale-select"
                value={locale}
                onChange={(e) => onChangeLocale(e.target.value as LocaleCode)}
                className="min-h-[38px] rounded-lg border border-white/20 bg-[#04121C]/90 px-2.5 text-xs font-mono font-semibold text-white shadow-md focus:border-[#49C9C4] focus:outline-none cursor-pointer"
              >
                {LOCALE_OPTIONS.map((opt) => (
                  <option key={opt.code} value={opt.code}>
                    {opt.label} · {opt.nativeName}
                  </option>
                ))}
              </select>
            </label>

            {/* Zen Exit Shortcut when Zen 3D Mode is active */}
            {zenMode && (
              <button
                type="button"
                onClick={() => setZenMode(false)}
                className="min-h-[38px] inline-flex items-center gap-1.5 rounded-lg bg-[#FFB44F] px-3 py-1.5 text-xs font-semibold text-[#071824] shadow-lg cursor-pointer hover:bg-[#ffc36e]"
              >
                <Minimize2 className="h-3.5 w-3.5" />
                <span>{t.zenExit}</span>
              </button>
            )}

            {/* Single "..." Advanced Controls Button */}
            <button
              type="button"
              data-testid="hero-more-controls-btn"
              aria-expanded={advancedOpen}
              aria-controls="hero-advanced-3d-popover"
              aria-label={t.moreControlsBtn}
              title={t.moreControlsBtn}
              onClick={() => setAdvancedOpen((prev) => !prev)}
              className={`min-h-[38px] min-w-[44px] inline-flex items-center justify-center gap-1.5 rounded-lg border px-3 text-xs font-semibold shadow-md transition-colors cursor-pointer ${
                advancedOpen
                  ? 'border-[#49C9C4] bg-[#087D91] text-white'
                  : 'border-white/25 bg-[#04121C]/90 text-white hover:border-[#49C9C4] hover:bg-[#061C2B]'
              }`}
            >
              <MoreHorizontal className="h-4 w-4" />
            </button>

            {/* Advanced 3D Studio, Light, Camera, Sea State & Marine Radio Popover */}
            {advancedOpen && (
              <div
                id="hero-advanced-3d-popover"
                role="region"
                aria-label={t.advancedControlsTitle}
                className="absolute right-0 top-[calc(100%+8px)] z-50 w-[min(92vw,370px)] rounded-xl border border-white/20 bg-[#04121C]/96 p-4 shadow-2xl space-y-4"
              >
                <div className="flex items-center justify-between border-b border-white/10 pb-2.5">
                  <span className="text-xs font-semibold uppercase tracking-wider text-[#64E7D7]">
                    {t.advancedControlsTitle}
                  </span>
                  <button
                    type="button"
                    aria-label={t.closeGalleryAria}
                    onClick={() => setAdvancedOpen(false)}
                    className="inline-flex h-7 w-7 items-center justify-center rounded-md text-white/70 hover:bg-white/10 hover:text-white cursor-pointer"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                {/* Atmosphere Light */}
                <div>
                  <span className="mb-1.5 block text-xs font-medium text-white/75">
                    {t.atmosGroupAria}
                  </span>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(
                      [
                        { id: 'morning', label: t.atmosMorning, Icon: Sun },
                        { id: 'afternoon', label: t.atmosAfternoon, Icon: Waves },
                        { id: 'sunset', label: t.atmosSunset, Icon: Sunset },
                      ] as const
                    ).map(({ id, label, Icon }) => {
                      const active = atmosphere === id;
                      return (
                        <button
                          key={id}
                          type="button"
                          onClick={() => onChangeAtmosphere(id)}
                          className={`min-h-[34px] inline-flex items-center justify-center gap-1 rounded-md px-2 py-1 text-xs font-medium transition-colors cursor-pointer ${
                            active
                              ? 'bg-[#49C9C4] text-[#061C2B] font-semibold'
                              : 'bg-white/10 text-white/80 hover:bg-white/15 hover:text-white'
                          }`}
                        >
                          <Icon className="h-3.5 w-3.5 shrink-0" />
                          <span className="truncate">{label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* 3D Camera Angles */}
                <div>
                  <span className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-white/75">
                    <Camera className="h-3.5 w-3.5 text-[#49C9C4]" />
                    <span>{t.studioLabel}</span>
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {(
                      [
                        { id: 'bow34', label: t.camBow34 },
                        { id: 'orbit360', label: t.camOrbit360 },
                        { id: 'deck', label: t.camDeck },
                        { id: 'drone', label: t.camDrone },
                        { id: 'bowLadder', label: t.camBowLadder },
                      ] as const
                    ).map((preset) => {
                      const active = cameraPreset === preset.id;
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          aria-pressed={active}
                          onClick={() => onChangeCameraPreset(preset.id)}
                          className={`min-h-[32px] rounded-md px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                            active
                              ? 'bg-[#49C9C4] text-[#061C2B] font-bold'
                              : 'bg-white/10 text-white/80 hover:bg-white/20 hover:text-white'
                          }`}
                        >
                          {preset.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Sea State */}
                <div>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(
                      [
                        { id: 'calm', label: t.seaCalm },
                        { id: 'sailing', label: t.seaSailing },
                        { id: 'party', label: t.seaParty },
                      ] as const
                    ).map((s) => {
                      const active = seaState === s.id;
                      return (
                        <button
                          key={s.id}
                          type="button"
                          aria-pressed={active}
                          onClick={() => setSeaState(s.id)}
                          className={`min-h-[32px] rounded-md px-2 py-1 text-xs font-medium transition-colors cursor-pointer ${
                            active
                              ? 'bg-[#FF674D] text-white font-semibold'
                              : 'bg-white/10 text-white/80 hover:bg-white/15 hover:text-white'
                          }`}
                        >
                          {s.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Marine Radio FM */}
                <div>
                  <span className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-white/75">
                    <Radio className="h-3.5 w-3.5 text-[#64E7D7]" />
                    <span>{t.radioGroupAria}</span>
                  </span>
                  <div className="grid grid-cols-2 gap-1.5">
                    {RADIO_STATIONS.map((station) => {
                      const active = radioStation === station.id;
                      return (
                        <button
                          key={station.id}
                          type="button"
                          aria-pressed={active}
                          onClick={() => handleRadioSelect(station.id)}
                          className={`min-h-[32px] inline-flex items-center justify-center gap-1.5 rounded-md px-2 py-1 text-xs font-medium transition-colors cursor-pointer ${
                            active
                              ? station.id === 'off'
                                ? 'bg-white/25 text-white'
                                : 'bg-[#FF674D] text-white font-semibold'
                              : 'bg-white/10 text-white/80 hover:bg-white/15 hover:text-white'
                          }`}
                        >
                          <span>{station.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Zoom, GPU Quality & Zen 3D Row */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-3">
                  <div className="inline-flex items-center rounded-md border border-white/15 bg-black/50 p-0.5">
                    <button
                      type="button"
                      aria-label={t.zoomOutAria}
                      onClick={() => setZoomSignal((prev) => prev - 1)}
                      className="min-h-[30px] min-w-[30px] inline-flex items-center justify-center rounded text-white/80 hover:bg-white/20 hover:text-white cursor-pointer"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      aria-label={t.zoomInAria}
                      onClick={() => setZoomSignal((prev) => prev + 1)}
                      className="min-h-[30px] min-w-[30px] inline-flex items-center justify-center rounded text-white/80 hover:bg-white/20 hover:text-white cursor-pointer"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <select
                    aria-label={t.gpuLabel}
                    value={gpuQuality}
                    onChange={(e) => onChangeGpuQuality(e.target.value as GpuQualityMode)}
                    className="min-h-[32px] rounded-md border border-white/15 bg-black/50 px-2 text-xs font-mono text-white focus:border-[#49C9C4] focus:outline-none"
                  >
                    <option value="auto">{t.gpuAuto}</option>
                    <option value="high">{t.gpuHigh}</option>
                    <option value="eco">{t.gpuEco}</option>
                  </select>

                  <button
                    type="button"
                    aria-pressed={zenMode}
                    onClick={() => {
                      setZenMode((prev) => !prev);
                      setAdvancedOpen(false);
                    }}
                    className={`min-h-[32px] inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-semibold transition-colors cursor-pointer ${
                      zenMode
                        ? 'bg-[#FFB44F] text-[#071824]'
                        : 'bg-white/15 text-white hover:bg-white/25'
                    }`}
                  >
                    {zenMode ? (
                      <Minimize2 className="h-3.5 w-3.5" />
                    ) : (
                      <Maximize2 className="h-3.5 w-3.5" />
                    )}
                    <span>{zenMode ? t.zenExit : t.zenEnter}</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Middle Editorial Content Zone — Unobstructed 3D Ocean & Catamaran Showcase */}
      <div className="relative z-20 mx-auto w-full max-w-7xl px-4 py-10 sm:px-6 lg:px-8 flex-1 flex flex-col justify-center">
        <div
          className={`max-w-2xl transition-all duration-300 ${
            zenMode ? 'opacity-0 pointer-events-none translate-y-4' : 'opacity-100'
          }`}
        >
          <p
            className={`mb-3 text-xs sm:text-sm font-medium tracking-wide ${
              isDespedidas || atmosphere === 'sunset' ? 'text-[#FFB44F]' : 'text-[#D8C8AB]'
            }`}
          >
            {isDespedidas ? t.heroKickerDesp : t.heroKickerCat}
          </p>

          <h1 className="font-serif text-[clamp(2.2rem,4.3vw,3.75rem)] font-bold leading-[1.08] text-white mb-5 drop-shadow-lg">
            {isDespedidas ? t.heroTitleDesp : t.heroTitleCat}
          </h1>

          <p className="max-w-xl text-base sm:text-lg leading-relaxed text-white/90 mb-8 drop-shadow-md">
            {isDespedidas ? t.heroSubDesp : t.heroSubCat}
          </p>

          {/* Clean Focal CTAs */}
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={onQuickSearchSubmit}
              className={`min-h-[48px] inline-flex items-center gap-2 rounded-lg px-6 py-3 text-sm font-semibold transition-transform duration-150 hover:-translate-y-0.5 whitespace-nowrap shrink-0 cursor-pointer shadow-lg ${
                isDespedidas
                  ? 'bg-[#FF674D] text-white hover:bg-[#ff5235]'
                  : 'bg-[#D8C8AB] text-[#061C2B] hover:bg-[#e5d8c0]'
              }`}
            >
              <span>{isDespedidas ? t.heroPrimaryDesp : t.heroPrimaryCat}</span>
              <Compass className="h-4 w-4" />
            </button>

            <a
              href="#flota"
              className="min-h-[48px] inline-flex items-center justify-center rounded-lg border border-white/30 bg-[#04121C]/85 px-6 py-3 text-sm font-semibold text-white hover:bg-[#04121C] transition-colors whitespace-nowrap shrink-0"
            >
              {t.heroSecondary}
            </a>

            {showAiConcierge && <button
              type="button"
              onClick={onOpenAiConcierge}
              className="min-h-[48px] inline-flex items-center gap-2 rounded-lg border border-[#49C9C4]/50 bg-[#04121C]/90 px-5 py-3 text-sm font-medium text-white hover:border-[#49C9C4] hover:bg-[#061C2B] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Sparkles className="h-4 w-4 text-[#49C9C4]" />
              <span>{t.aiLauncher}</span>
            </button>}
          </div>
        </div>
      </div>

      {/* Bottom Quick Availability Strip & Scenario Presets */}
      <div
        className={`relative z-20 mx-auto w-full max-w-7xl px-4 pb-8 sm:px-6 lg:px-8 transition-opacity duration-300 ${
          zenMode ? 'opacity-0 pointer-events-none' : 'opacity-100'
        }`}
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            onQuickSearchSubmit();
          }}
          className="grid grid-cols-1 gap-3 rounded-xl border border-white/20 bg-[#061C2B]/94 p-4 shadow-2xl sm:grid-cols-2 lg:grid-cols-5 lg:items-end"
        >
          <div>
            <label htmlFor="qs-port" className="mb-1.5 block text-xs font-medium text-white/80">
              {t.qsPort}
            </label>
            <select
              id="qs-port"
              value={bookingInput.portId}
              onChange={(e) => onQuickSearchChange({ portId: e.target.value })}
              className="min-h-[44px] w-full rounded-lg border border-white/25 bg-[#04121C] px-3 text-sm text-white focus:border-[#49C9C4] focus:outline-none"
            >
              {BOARDING_PORTS.map((port) => (
                <option key={port.id} value={port.id}>
                  {port.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="qs-date" className="mb-1.5 block text-xs font-medium text-white/80">
              {t.qsDate}
            </label>
            <input
              id="qs-date"
              type="date"
              value={bookingInput.date}
              onChange={(e) => onQuickSearchChange({ date: e.target.value })}
              className="min-h-[44px] w-full rounded-lg border border-white/25 bg-[#04121C] px-3 text-sm text-white focus:border-[#49C9C4] focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="qs-adults" className="mb-1.5 block text-xs font-medium text-white/80">
              {t.qsAdults}
            </label>
            <input
              id="qs-adults"
              type="number"
              min={1}
              max={240}
              value={bookingInput.adults}
              onChange={(e) =>
                onQuickSearchChange({ adults: Math.max(1, parseInt(e.target.value, 10) || 1) })
              }
              className="min-h-[44px] w-full rounded-lg border border-white/25 bg-[#04121C] px-3 text-sm font-mono tabular-nums text-white focus:border-[#49C9C4] focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="qs-vessel" className="mb-1.5 block text-xs font-medium text-white/80">
              {t.qsVessel}
            </label>
            <select
              id="qs-vessel"
              value={bookingInput.vesselId}
              onChange={(e) => onQuickSearchChange({ vesselId: e.target.value })}
              className="min-h-[44px] w-full rounded-lg border border-white/25 bg-[#04121C] px-3 text-sm text-white focus:border-[#49C9C4] focus:outline-none"
            >
              {availableVessels.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.name} ({v.maxGuests} {t.paxUnit})
                </option>
              ))}
            </select>
          </div>

          <button
            type="submit"
            className={`min-h-[44px] w-full rounded-lg px-4 py-2 text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer shadow-md ${
              isDespedidas
                ? 'bg-[#FF674D] text-white hover:bg-[#ff5235]'
                : 'bg-[#087D91] text-white hover:bg-[#066373]'
            }`}
          >
            {t.qsSubmit}
          </button>
        </form>

        {/* 1-Click Scenario Presets */}
        <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
          {VOYAGE_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => onApplyPreset(preset)}
              className="group flex flex-col justify-between rounded-lg border border-white/15 bg-[#04121C]/88 px-3.5 py-2.5 text-left transition-all duration-150 hover:-translate-y-0.5 hover:border-[#49C9C4] hover:bg-[#04121C] cursor-pointer"
            >
              <span className="flex items-center justify-between gap-2 text-xs font-semibold text-white">
                <span>{preset.label[locale]}</span>
                <Sparkles className="h-3.5 w-3.5 shrink-0 text-[#49C9C4] opacity-75 group-hover:opacity-100" />
              </span>
              <span className="mt-0.5 text-xs text-white/70">{preset.subtitle[locale]}</span>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
};
