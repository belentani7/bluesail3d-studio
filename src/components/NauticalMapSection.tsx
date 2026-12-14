import React, { useEffect, useRef, useState } from 'react';
import { Compass, ExternalLink, MapPin, Pause, Play, Radar, RotateCcw } from 'lucide-react';
import { BOARDING_PORTS, ROUTES_ITINERARIES } from '../lib/catalog';
import { UI_TEXT } from '../lib/i18n';
import { getCoastalRadiusKm } from '../lib/voyageTimeline';
import type { BrandMode, LocaleCode } from '../lib/types';

interface NauticalMapSectionProps {
  brand: BrandMode;
  locale: LocaleCode;
  activeRouteId: string;
  onSelectRoute: (routeId: string) => void;
  onApplyRoute: (routeId: string, portId: string, vesselId: string) => void;
}

export const NauticalMapSection: React.FC<NauticalMapSectionProps> = ({
  brand,
  locale,
  activeRouteId,
  onSelectRoute,
  onApplyRoute,
}) => {
  const t = UI_TEXT[locale];
  const isDespedidas = brand === 'despedidas';
  const activeRoute =
    ROUTES_ITINERARIES.find((r) => r.id === activeRouteId) || ROUTES_ITINERARIES[0];

  const [isPlaying, setIsPlaying] = useState(true);
  const [speedMultiplier, setSpeedMultiplier] = useState<1 | 2>(1);
  const [showAllRoutes, setShowAllRoutes] = useState(true);
  const [showRadiusRings, setShowRadiusRings] = useState(true);
  const [progressPct, setProgressPct] = useState(0);
  const [focusedPortId, setFocusedPortId] = useState<string>(activeRoute.fromPortId);

  const sectionRef = useRef<HTMLElement | null>(null);
  const pathRef = useRef<SVGPathElement | null>(null);
  const vesselGroupRef = useRef<SVGGElement | null>(null);
  const progressRef = useRef(0);
  const scrubInputRef = useRef<HTMLInputElement | null>(null);
  const progressLabelRef = useRef<HTMLSpanElement | null>(null);

  const syncProgressReadout = (fraction: number) => {
    const pct = Math.max(0, Math.min(100, Math.round(fraction * 100)));
    const nm = ((activeRoute.nauticalMiles * pct) / 100).toFixed(1);
    if (scrubInputRef.current) {
      scrubInputRef.current.value = String(pct);
    }
    if (progressLabelRef.current) {
      progressLabelRef.current.textContent = `${pct}% · ${nm} NM`;
    }
  };

  useEffect(() => {
    setFocusedPortId(activeRoute.fromPortId);
    progressRef.current = 0;
    setProgressPct(0);
    syncProgressReadout(0);
  }, [activeRoute.id, activeRoute.fromPortId]);

  const positionVesselAt = (fraction: number) => {
    const pathEl = pathRef.current;
    const vesselEl = vesselGroupRef.current;
    if (!pathEl || !vesselEl) return;

    const length = pathEl.getTotalLength();
    if (length <= 0) return;

    const clamped = Math.max(0, Math.min(1, fraction));
    const dist = clamped * length;
    const pt = pathEl.getPointAtLength(dist);
    const ahead = pathEl.getPointAtLength(Math.min(length, dist + 3));
    const behind = pathEl.getPointAtLength(Math.max(0, dist - 3));
    const angleDeg = (Math.atan2(ahead.y - behind.y, ahead.x - behind.x) * 180) / Math.PI;

    vesselEl.setAttribute(
      'transform',
      `translate(${pt.x.toFixed(1)}, ${pt.y.toFixed(1)}) rotate(${angleDeg.toFixed(1)})`
    );
  };

  useEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    positionVesselAt(progressRef.current);
    syncProgressReadout(progressRef.current);
    if (!isPlaying || prefersReduced) return;

    let raf = 0;
    let lastTime = performance.now();
    let lastUiSync = 0;
    let isMapVisible = false;

    const observer = new IntersectionObserver(
      (entries) => {
        isMapVisible = entries[0]?.isIntersecting ?? false;
        if (isMapVisible) {
          lastTime = performance.now();
        }
      },
      { threshold: 0.02 }
    );
    if (sectionRef.current) observer.observe(sectionRef.current);

    const step = (now: number) => {
      raf = window.requestAnimationFrame(step);
      if (!isMapVisible) return;
      const dt = Math.max(0, Math.min(0.08, (now - lastTime) / 1000));
      lastTime = now;
      const cycleSeconds = speedMultiplier === 2 ? 4.5 : 8.5;
      progressRef.current = (progressRef.current + dt / cycleSeconds) % 1;
      positionVesselAt(progressRef.current);
      if (now - lastUiSync > 90) {
        lastUiSync = now;
        syncProgressReadout(progressRef.current);
      }
    };

    raf = window.requestAnimationFrame(step);
    return () => {
      window.cancelAnimationFrame(raf);
      observer.disconnect();
    };
  }, [activeRoute.id, activeRoute.nauticalMiles, isPlaying, speedMultiplier]);

  const handleScrub = (pct: number) => {
    setIsPlaying(false);
    const clampedPct = Math.max(0, Math.min(100, pct));
    const frac = clampedPct / 100;
    progressRef.current = frac;
    setProgressPct(clampedPct);
    positionVesselAt(frac);
    syncProgressReadout(frac);
  };

  const handleSelectPortOnMap = (portId: string) => {
    setFocusedPortId(portId);
    const matchingRoute = ROUTES_ITINERARIES.find((r) => r.fromPortId === portId);
    if (matchingRoute) {
      onSelectRoute(matchingRoute.id);
    }
  };

  const originPort =
    BOARDING_PORTS.find((p) => p.id === focusedPortId) || BOARDING_PORTS[0];

  return (
    <section
      ref={sectionRef}
      id="cartografia"
      className={`scroll-mt-16 py-16 lg:py-24 text-white ${
        isDespedidas ? 'bg-[#071824]' : 'bg-[#061C2B]'
      }`}
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-10 flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
          <div className="max-w-2xl">
            <p className={`text-xs font-medium ${isDespedidas ? 'text-[#64E7D7]' : 'text-[#49C9C4]'}`}>
              {t.mapEyebrow}
            </p>
            <h2 className="mt-1 font-serif text-3xl font-bold sm:text-4xl">{t.mapTitle}</h2>
            <p className="mt-2 text-sm text-white/75">{t.mapDisclaimer}</p>
          </div>

          {/* Interactive Chart Overlay Toggles */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              aria-pressed={showAllRoutes}
              onClick={() => setShowAllRoutes((prev) => !prev)}
              className={`min-h-[38px] inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                showAllRoutes
                  ? 'border-[#49C9C4] bg-[#49C9C4]/15 text-white'
                  : 'border-white/20 bg-white/5 text-white/75'
              }`}
            >
              <Compass className="h-3.5 w-3.5 text-[#49C9C4]" />
              <span>{t.mapAllRoutes}</span>
            </button>

            <button
              type="button"
              aria-pressed={showRadiusRings}
              onClick={() => setShowRadiusRings((prev) => !prev)}
              className={`min-h-[38px] inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                showRadiusRings
                  ? 'border-[#FFB44F] bg-[#FFB44F]/15 text-white'
                  : 'border-white/20 bg-white/5 text-white/75'
              }`}
            >
              <Radar className="h-3.5 w-3.5 text-[#FFB44F]" />
              <span>{t.mapNauticalRadius}</span>
            </button>
          </div>
        </div>

        {/* Route Selector Tabs */}
        <div className="mb-8 grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-4">
          {ROUTES_ITINERARIES.map((route) => {
            const active = route.id === activeRoute.id;
            return (
              <button
                key={route.id}
                type="button"
                onClick={() => onSelectRoute(route.id)}
                className={`min-h-[60px] rounded-xl border p-4 text-left transition-all duration-150 cursor-pointer ${
                  active
                    ? isDespedidas
                      ? 'border-[#FF674D] bg-white/12'
                      : 'border-[#49C9C4] bg-white/12'
                    : 'border-white/15 bg-white/5 hover:border-white/35'
                }`}
              >
                <div className="mb-1 flex items-center justify-between font-mono text-xs tabular-nums text-white/75">
                  <span>
                    {route.nauticalMiles} NM ({getCoastalRadiusKm(route.nauticalMiles)} km)
                  </span>
                  <span>{route.durationHours}</span>
                </div>
                <span className="block text-sm font-semibold text-white">
                  {route.name[locale]}
                </span>
              </button>
            );
          })}
        </div>

        {/* Cartography Split: SVG Maritime Chart (7 cols) + Active Route & Boarding Piers (5 cols) */}
        <div className="grid grid-cols-1 items-stretch gap-8 lg:grid-cols-12">
          <div className="lg:col-span-7 flex flex-col justify-between gap-4 rounded-xl border border-white/15 bg-[#04121C] p-5 sm:p-6">
            <svg
              viewBox="0 0 480 300"
              role="img"
              aria-label={t.mapSvgAria}
              className="h-auto w-full select-none"
            >
              <defs>
                <linearGradient id="seaGrad" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#072538" />
                  <stop offset="100%" stopColor="#04121C" />
                </linearGradient>
                <radialGradient id="portHalo" cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stopColor="#49C9C4" stopOpacity="0.32" />
                  <stop offset="100%" stopColor="#49C9C4" stopOpacity="0" />
                </radialGradient>
              </defs>

              <rect width="480" height="300" rx="8" fill="url(#seaGrad)" />

              {/* Latitude / Longitude Grid */}
              <g stroke="#ffffff" strokeOpacity="0.06" strokeWidth="1">
                <line x1="0" y1="75" x2="480" y2="75" />
                <line x1="0" y1="150" x2="480" y2="150" />
                <line x1="0" y1="225" x2="480" y2="225" />
                <line x1="120" y1="0" x2="120" y2="300" />
                <line x1="240" y1="0" x2="240" y2="300" />
                <line x1="360" y1="0" x2="360" y2="300" />
              </g>

              {/* Concentric Nautical Range Rings ("Radio Náutico") */}
              {showRadiusRings && (
                <g>
                  <circle cx={originPort.svgX} cy={originPort.svgY} r="96" fill="url(#portHalo)" />
                  <circle
                    cx={originPort.svgX}
                    cy={originPort.svgY}
                    r="44"
                    fill="none"
                    stroke="#49C9C4"
                    strokeOpacity="0.28"
                    strokeDasharray="3 4"
                  />
                  <circle
                    cx={originPort.svgX}
                    cy={originPort.svgY}
                    r="88"
                    fill="none"
                    stroke="#49C9C4"
                    strokeOpacity="0.2"
                    strokeDasharray="4 6"
                  />
                  <circle
                    cx={originPort.svgX}
                    cy={originPort.svgY}
                    r="134"
                    fill="none"
                    stroke="#FFB44F"
                    strokeOpacity="0.16"
                    strokeDasharray="2 6"
                  />
                  <text
                    x={originPort.svgX + 46}
                    y={originPort.svgY + 34}
                    fill="#49C9C4"
                    fillOpacity="0.7"
                    fontSize="8.5"
                    fontFamily="monospace"
                  >
                    2 NM
                  </text>
                  <text
                    x={originPort.svgX + 86}
                    y={originPort.svgY + 56}
                    fill="#FFB44F"
                    fillOpacity="0.7"
                    fontSize="8.5"
                    fontFamily="monospace"
                  >
                    6 NM
                  </text>
                </g>
              )}

              {/* Costa Brava Coastline Polygon */}
              <path
                d="M 0 0 L 480 0 L 480 44 L 415 62 L 378 96 L 348 110 L 325 124 L 285 138 L 255 156 L 222 174 L 205 190 L 175 206 L 132 232 L 75 256 L 0 268 Z"
                fill="#142C38"
                stroke="#49C9C4"
                strokeOpacity="0.45"
                strokeWidth="1.5"
              />

              {/* Secondary Background Routes when toggled */}
              {showAllRoutes &&
                ROUTES_ITINERARIES.filter((r) => r.id !== activeRoute.id).map((r) => (
                  <path
                    key={r.id}
                    d={r.svgPathD}
                    fill="none"
                    stroke="#ffffff"
                    strokeOpacity="0.18"
                    strokeWidth="1.5"
                    strokeDasharray="4 4"
                    className="cursor-pointer hover:stroke-opacity-60"
                    onClick={() => onSelectRoute(r.id)}
                  />
                ))}

              {/* Active Sailing Trajectory */}
              <path
                ref={pathRef}
                d={activeRoute.svgPathD}
                fill="none"
                stroke={isDespedidas ? '#FFB44F' : '#49C9C4'}
                strokeWidth="2.8"
                strokeDasharray="7 5"
              />

              {/* Rotating Twin-Hull Catamaran Icon gliding along route */}
              <g ref={vesselGroupRef} transform={`translate(${originPort.svgX}, ${originPort.svgY})`}>
                {/* Wake ripple behind catamaran */}
                <path
                  d="M -18 -4 L -6 -2 M -18 4 L -6 2"
                  stroke="#64E7D7"
                  strokeOpacity="0.75"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                />
                {/* Twin catamaran hulls + sail triangle */}
                <rect x="-7" y="-6" width="14" height="3.2" rx="1.5" fill="#ffffff" />
                <rect x="-7" y="2.8" width="14" height="3.2" rx="1.5" fill="#ffffff" />
                <rect x="-4" y="-3" width="8" height="6" fill={isDespedidas ? '#FF674D' : '#D8C8AB'} />
                <polygon points="-1,-7 8,0 -1,7" fill="#ffffff" fillOpacity="0.92" />
              </g>

              {/* Clickable Port Markers */}
              {BOARDING_PORTS.map((port) => {
                const isOrigin = port.id === focusedPortId;
                return (
                  <g
                    key={port.id}
                    role="button"
                    tabIndex={0}
                    aria-label={port.name}
                    onClick={() => handleSelectPortOnMap(port.id)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        handleSelectPortOnMap(port.id);
                      }
                    }}
                    className="cursor-pointer"
                  >
                    <circle
                      cx={port.svgX}
                      cy={port.svgY}
                      r={isOrigin ? 12 : 9}
                      fill="transparent"
                    />
                    <circle
                      cx={port.svgX}
                      cy={port.svgY}
                      r={isOrigin ? 6.5 : 4.5}
                      fill={isOrigin ? '#FF674D' : '#ffffff'}
                      stroke="#04121C"
                      strokeWidth="1.5"
                    />
                    <text
                      x={port.svgX - 8}
                      y={port.svgY - 12}
                      fill={isOrigin ? '#FFB44F' : '#F7F5EF'}
                      fontSize="11"
                      fontWeight={isOrigin ? '700' : '600'}
                    >
                      {port.name}
                    </text>
                  </g>
                );
              })}

              {/* Compass Rose */}
              <g transform="translate(432, 250)" stroke="#D8C8AB" strokeOpacity="0.65" fill="none">
                <circle cx="0" cy="0" r="18" strokeWidth="1" />
                <line x1="0" y1="-22" x2="0" y2="22" strokeWidth="1" />
                <line x1="-22" y1="0" x2="22" y2="0" strokeWidth="1" />
                <text x="-3.5" y="-25" fill="#D8C8AB" fontSize="9" stroke="none">
                  N
                </text>
              </g>
            </svg>

            {/* Interactive Playback & Waypoint Scrub Bar */}
            <div className="space-y-3 rounded-lg border border-white/10 bg-white/5 p-3.5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    aria-label={isPlaying ? t.mapPauseAria : t.mapPlayAria}
                    onClick={() => setIsPlaying((prev) => !prev)}
                    className="inline-flex min-h-[34px] items-center gap-1.5 rounded-md bg-white/12 px-3 py-1 text-xs font-semibold text-white hover:bg-white/20 cursor-pointer"
                  >
                    {isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                    <span>{isPlaying ? t.mapPause : t.mapPlay}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setSpeedMultiplier((s) => (s === 1 ? 2 : 1))}
                    className="min-h-[34px] rounded-md border border-white/15 px-2.5 py-1 font-mono text-xs text-white/85 hover:border-[#49C9C4] cursor-pointer"
                  >
                    {speedMultiplier}×
                  </button>

                  <button
                    type="button"
                    aria-label={t.mapResetAria}
                    onClick={() => {
                      progressRef.current = 0;
                      setProgressPct(0);
                      positionVesselAt(0);
                      syncProgressReadout(0);
                      setIsPlaying(true);
                    }}
                    className="inline-flex min-h-[34px] min-w-[34px] items-center justify-center rounded-md border border-white/15 text-white/75 hover:text-white cursor-pointer"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                  </button>
                </div>

                <div className="flex-1 min-w-[140px]">
                  <label htmlFor="route-scrub" className="sr-only">
                    {t.mapProgressAria}
                  </label>
                  <input
                    ref={scrubInputRef}
                    id="route-scrub"
                    type="range"
                    min={0}
                    max={100}
                    defaultValue={progressPct}
                    onChange={(e) => handleScrub(Number(e.target.value))}
                    className="w-full accent-[#49C9C4] cursor-pointer"
                  />
                </div>

                <span
                  ref={progressLabelRef}
                  className="font-mono text-xs tabular-nums text-[#64E7D7]"
                >
                  {progressPct}% · {((activeRoute.nauticalMiles * progressPct) / 100).toFixed(1)} NM
                </span>
              </div>

              {/* Clickable Waypoints */}
              <div className="flex flex-wrap items-center gap-2 border-t border-white/10 pt-2.5">
                {activeRoute.waypoints.map((wp, idx) => {
                  const wpPct = Math.round((idx / Math.max(1, activeRoute.waypoints.length - 1)) * 100);
                  return (
                    <button
                      key={wp}
                      type="button"
                      onClick={() => handleScrub(wpPct)}
                      className="rounded px-2 py-1 text-xs text-white/80 hover:bg-white/12 hover:text-white cursor-pointer transition-colors"
                    >
                      {idx + 1}. {wp}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 border-t border-white/10 pt-3 text-xs font-mono tabular-nums text-white/80 sm:grid-cols-3">
              <div>
                <span className="block text-white/50">{t.mapActivePort}</span>
                <span>{originPort.name}</span>
              </div>
              <div>
                <span className="block text-white/50">{t.mapDistanceRadius}</span>
                <span>
                  {activeRoute.nauticalMiles} NM · {getCoastalRadiusKm(activeRoute.nauticalMiles)} km
                </span>
              </div>
              <div>
                <span className="block text-white/50">{t.mapOperatingZone}</span>
                <span>{t.mapZoneValue}</span>
              </div>
            </div>
          </div>

          {/* Right Panel: Route Details & Interactive Boarding Ports */}
          <div className="lg:col-span-5 flex flex-col justify-between rounded-xl border border-white/15 bg-white/5 p-6">
            <div>
              <h3 className="font-serif text-2xl font-bold text-white">
                {activeRoute.name[locale]}
              </h3>
              <p className="mt-3 text-sm leading-relaxed text-white/80">
                {activeRoute.description[locale]}
              </p>

              <div className="mt-6 space-y-3 border-t border-white/10 pt-5">
                {BOARDING_PORTS.map((port) => {
                  const selected = port.id === focusedPortId;
                  return (
                    <div
                      key={port.id}
                      className={`flex items-start justify-between gap-3 rounded-lg p-2.5 transition-colors ${
                        selected ? 'bg-white/10 border border-[#49C9C4]/45' : 'border border-transparent'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => handleSelectPortOnMap(port.id)}
                        className="text-left cursor-pointer flex-1"
                      >
                        <div className="flex items-center gap-1.5 text-sm font-semibold text-white">
                          <MapPin className={`h-3.5 w-3.5 ${selected ? 'text-[#FF674D]' : 'text-[#49C9C4]'}`} />
                          <span>{port.name}</span>
                        </div>
                        <p className="mt-0.5 text-xs text-white/70">
                          {port.locality} · {port.schedules.join(' / ')}
                        </p>
                        <p className="mt-0.5 text-xs text-white/60">{port.parkingNote[locale]}</p>
                      </button>
                      <a
                        href={port.mapsUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-[36px] shrink-0 items-center gap-1 rounded border border-white/20 px-2.5 py-1 text-xs text-white/85 hover:border-[#49C9C4]"
                      >
                        <span>{t.mapMapsBtn}</span>
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    </div>
                  );
                })}
              </div>
            </div>

            <button
              type="button"
              onClick={() =>
                onApplyRoute(
                  activeRoute.id,
                  focusedPortId,
                  activeRoute.recommendedVesselId
                )
              }
              className={`mt-6 min-h-[44px] w-full rounded-lg px-5 py-2.5 text-sm font-semibold transition-colors cursor-pointer ${
                isDespedidas
                  ? 'bg-[#FF674D] text-white hover:bg-[#ff5235]'
                  : 'bg-[#D8C8AB] text-[#061C2B] hover:bg-[#e5d8c0]'
              }`}
            >
              {t.ctaConfigure} ({originPort.name})
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};
