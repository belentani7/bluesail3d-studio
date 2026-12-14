import React, { useState } from 'react';
import { Check, Eye, GitCompareArrows, X } from 'lucide-react';
import { BOARDING_PORTS } from '../lib/catalog';
import { formatLocalizedCurrency, UI_TEXT } from '../lib/i18n';
import type { BrandMode, LocaleCode, SiteSettings, Vessel } from '../lib/types';

interface FleetSectionProps {
  brand: BrandMode;
  locale: LocaleCode;
  vessels: Vessel[];
  settings: SiteSettings;
  currentGuests: number;
  selectedDossierVesselId: string | null;
  onOpenDossier: (vesselId: string | null) => void;
  onSelectVesselForBooking: (vesselId: string) => void;
}

type CardViewMode = 'exterior' | 'deck' | 'blueprint';

export const FleetSection: React.FC<FleetSectionProps> = ({
  brand,
  locale,
  vessels,
  settings,
  currentGuests,
  selectedDossierVesselId,
  onOpenDossier,
  onSelectVesselForBooking,
}) => {
  const [filter, setFilter] = useState<'all' | Vessel['category']>('all');
  const [cardView, setCardView] = useState<Record<string, CardViewMode>>({});
  const [compareIds, setCompareIds] = useState<string[]>(['lady-joana', 'sensation-iii']);
  const [showComparePanel, setShowComparePanel] = useState(false);
  const [activeZone, setActiveZone] = useState<'bow' | 'bar' | 'salon' | 'aft'>('bow');
  const [dossierDurationTab, setDossierDurationTab] = useState<'shared' | 'half' | 'full'>('half');
  const t = UI_TEXT[locale];
  const isDespedidas = brand === 'despedidas';

  const visibleVessels =
    filter === 'all' ? vessels : vessels.filter((v) => v.category === filter);

  const dossierVessel = vessels.find((v) => v.id === selectedDossierVesselId) || null;
  const comparedVessels = vessels.filter((v) => compareIds.includes(v.id));

  const toggleCompare = (vesselId: string) => {
    setCompareIds((prev) => {
      if (prev.includes(vesselId)) {
        return prev.filter((id) => id !== vesselId);
      }
      const next = prev.length >= 3 ? [...prev.slice(1), vesselId] : [...prev, vesselId];
      if (next.length >= 2) setShowComparePanel(true);
      return next;
    });
  };

  const setVesselView = (vesselId: string, mode: CardViewMode) => {
    setCardView((prev) => ({ ...prev, [vesselId]: mode }));
  };

  return (
    <section
      id="flota"
      className={`scroll-mt-16 py-16 lg:py-24 ${isDespedidas ? 'bg-[#FFF8EE]' : 'bg-[#F7F5EF]'}`}
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Header Row */}
        <div className="mb-10 flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <div>
            <p
              className={`text-xs font-medium tracking-wide ${
                isDespedidas ? 'text-[#006CFF]' : 'text-[#087D91]'
              }`}
            >
              {t.fleetEyebrow}
            </p>
            <h2 className="mt-1 font-serif text-3xl font-bold text-[#10232D] sm:text-4xl">
              {t.fleetTitle}
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Interactive Category Filter Segmented Bar */}
            <div
              role="tablist"
              aria-label={t.fleetFilterAria}
              className="inline-flex flex-wrap gap-1 rounded-lg bg-black/5 p-1"
            >
              {(
                [
                  { id: 'all', label: t.filterAll },
                  { id: 'shared', label: t.filterShared },
                  { id: 'private', label: t.filterPrivate },
                  { id: 'party', label: t.filterParty },
                  { id: 'corporate', label: t.filterCorp },
                ] as const
              ).map((tab) => {
                const active = filter === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setFilter(tab.id)}
                    className={`min-h-[40px] rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                      active
                        ? 'bg-white text-[#10232D] shadow-sm'
                        : 'text-[#10232D]/70 hover:text-[#10232D]'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            {comparedVessels.length >= 2 && (
              <button
                type="button"
                aria-expanded={showComparePanel}
                onClick={() => setShowComparePanel((prev) => !prev)}
                className={`min-h-[40px] inline-flex items-center gap-2 rounded-lg border px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  showComparePanel
                    ? 'border-[#061C2B] bg-[#061C2B] text-white'
                    : 'border-[#10232D]/20 bg-white text-[#10232D] hover:border-[#10232D]'
                }`}
              >
                <GitCompareArrows className="h-3.5 w-3.5" />
                <span>
                  {t.btnCompare} ({comparedVessels.length})
                </span>
              </button>
            )}
          </div>
        </div>

        {/* Interactive Side-by-Side Fleet Comparison Matrix */}
        {showComparePanel && comparedVessels.length >= 2 && (
          <div className="mb-8 overflow-hidden rounded-xl border border-[#10232D]/15 bg-white p-6">
            <div className="mb-4 flex items-center justify-between gap-4">
              <div>
                <p className="text-xs font-medium text-[#087D91]">{t.compareEyebrow}</p>
                <h3 className="font-serif text-2xl font-bold text-[#10232D]">
                  {t.compareTitle} ({comparedVessels.length})
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowComparePanel(false)}
                className="min-h-[38px] rounded-lg border border-[#10232D]/15 px-3 py-1.5 text-xs font-semibold text-[#10232D] hover:bg-black/5 cursor-pointer"
              >
                {t.compareHide}
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs font-mono tabular-nums">
                <thead>
                  <tr className="border-b border-[#10232D]/12 text-[#10232D]/60">
                    <th className="py-2.5 pr-4 font-sans font-semibold">{t.specHeader}</th>
                    {comparedVessels.map((v) => (
                      <th key={v.id} className="py-2.5 px-3 font-serif text-base font-bold text-[#10232D]">
                        {v.name}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#10232D]/10 text-[#10232D]/85">
                  <tr>
                    <td className="py-2.5 pr-4 font-sans text-[#10232D]/65">{t.specDimensions}</td>
                    {comparedVessels.map((v) => (
                      <td key={v.id} className="py-2.5 px-3">
                        {v.loa} × {v.beam}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-2.5 pr-4 font-sans text-[#10232D]/65">{t.specCapacity}</td>
                    {comparedVessels.map((v) => (
                      <td key={v.id} className="py-2.5 px-3 font-semibold">
                        {v.maxGuests} {t.paxUnit}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-2.5 pr-4 font-sans text-[#10232D]/65">{t.specSharedAdult}</td>
                    {comparedVessels.map((v) => (
                      <td key={v.id} className="py-2.5 px-3">
                        {v.category === 'private'
                          ? t.onlyPrivate
                          : formatLocalizedCurrency(
                              v.id === 'lady-joana' || v.id === 'sensation-iii'
                                ? settings.sharedAdultFare
                                : v.sharedTicketPrice,
                              locale
                            )}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-2.5 pr-4 font-sans text-[#10232D]/65">{t.specPrivate4h}</td>
                    {comparedVessels.map((v) => (
                      <td key={v.id} className="py-2.5 px-3 font-semibold text-[#087D91]">
                        {formatLocalizedCurrency(v.privateHalfDayPrice, locale)}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-2.5 pr-4 font-sans text-[#10232D]/65">{t.specPrivate8h}</td>
                    {comparedVessels.map((v) => (
                      <td key={v.id} className="py-2.5 px-3 font-semibold">
                        {formatLocalizedCurrency(v.privateFullDayPrice, locale)}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3 pr-4 font-sans text-[#10232D]/65">{t.specQuickAction}</td>
                    {comparedVessels.map((v) => (
                      <td key={v.id} className="py-3 px-3">
                        <button
                          type="button"
                          disabled={v.status !== 'available'}
                          onClick={() => onSelectVesselForBooking(v.id)}
                          className="min-h-[36px] rounded-lg bg-[#061C2B] px-3 py-1.5 font-sans text-xs font-semibold text-white hover:bg-[#087D91] disabled:bg-neutral-300 cursor-pointer"
                        >
                          {v.status === 'available' ? t.btnReserveVessel : t.statusMaintenance}
                        </button>
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Fleet Grid */}
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
          {visibleVessels.map((vessel) => {
            const viewMode = cardView[vessel.id] || 'exterior';
            const imageSrc = viewMode === 'deck' ? vessel.deckImg : vessel.exteriorImg;
            const isAvail = vessel.status === 'available';
            const isCompared = compareIds.includes(vessel.id);
            const fitsGroup = currentGuests <= vessel.maxGuests;
            const portNames = vessel.homePorts
              .map((pid) => BOARDING_PORTS.find((p) => p.id === pid)?.name || pid)
              .join(', ');
            const displayTicket =
              vessel.id === 'lady-joana' || vessel.id === 'sensation-iii'
                ? settings.sharedAdultFare
                : vessel.sharedTicketPrice;

            return (
              <article
                key={vessel.id}
                data-gsap-card
                className="group flex flex-col overflow-hidden rounded-xl border border-[#10232D]/12 bg-white transition-all duration-200 hover:-translate-y-0.5 hover:border-[#10232D]/30"
              >
                <div className="relative h-64 sm:h-72 bg-[#061C2B] overflow-hidden">
                  {viewMode === 'blueprint' ? (
                    <div className="flex h-full w-full flex-col justify-between bg-[#061C2B] p-5 text-white">
                      <div className="flex items-center justify-between text-xs font-mono text-[#49C9C4]">
                        <span>
                          {t.navalSchemeLabel} · {vessel.name.toUpperCase()}
                        </span>
                        <span>
                          {vessel.loa} × {vessel.beam}
                        </span>
                      </div>
                      <svg viewBox="0 0 520 150" className="h-36 w-full" aria-hidden="true">
                        <path
                          d="M 40 28 Q 180 12 465 24 L 485 45 L 40 45 Z"
                          fill="#0E344A"
                          stroke="#49C9C4"
                          strokeOpacity="0.55"
                        />
                        <path
                          d="M 40 122 Q 180 138 465 126 L 485 105 L 40 105 Z"
                          fill="#0E344A"
                          stroke="#49C9C4"
                          strokeOpacity="0.55"
                        />
                        <rect
                          x="335"
                          y="36"
                          width="125"
                          height="78"
                          rx="10"
                          fill="#102F42"
                          stroke="#49C9C4"
                          strokeDasharray="4 4"
                        />
                        <rect
                          x="145"
                          y="34"
                          width="182"
                          height="82"
                          rx="6"
                          fill="#14384E"
                          stroke="#D8C8AB"
                          strokeOpacity="0.6"
                        />
                        <rect
                          x="220"
                          y="52"
                          width="64"
                          height="46"
                          rx="4"
                          fill={isDespedidas ? '#FF674D' : '#087D91'}
                        />
                        <rect
                          x="48"
                          y="42"
                          width="88"
                          height="66"
                          rx="6"
                          fill="#0B283A"
                          stroke="#64E7D7"
                          strokeOpacity="0.6"
                        />
                        <text x="358" y="79" fill="#fff" fontSize="10" fontWeight="600">
                          {t.bpBowNets}
                        </text>
                        <text x="230" y="79" fill="#fff" fontSize="10" fontWeight="700">
                          {t.bpBarDj}
                        </text>
                        <text x="60" y="79" fill="#fff" fontSize="10" fontWeight="600">
                          {t.bpAftWc}
                        </text>
                      </svg>
                      <div className="h-4" />
                    </div>
                  ) : (
                    <img
                      src={imageSrc}
                      alt={`${vessel.name} — ${viewMode === 'deck' ? t.viewDeck : t.viewExterior}`}
                      loading="lazy"
                      decoding="async"
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                    />
                  )}
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />

                  {/* 3-Angle Interactive Switcher + Compare Checkbox */}
                  <div className="absolute left-4 right-4 top-4 flex flex-wrap items-center justify-between gap-2">
                    <div
                      role="group"
                      aria-label={`${t.btnToggleView}: ${vessel.name}`}
                      className="inline-flex rounded-lg bg-black/75 p-1 border border-white/15"
                    >
                      {(
                        [
                          { id: 'exterior', label: t.viewExterior },
                          { id: 'deck', label: t.viewDeck },
                          { id: 'blueprint', label: t.viewBlueprint },
                        ] as const
                      ).map((v) => (
                        <button
                          key={v.id}
                          type="button"
                          onClick={() => setVesselView(vessel.id, v.id)}
                          className={`min-h-[30px] rounded px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                            viewMode === v.id
                              ? 'bg-white text-[#10232D]'
                              : 'text-white/80 hover:text-white'
                          }`}
                        >
                          {v.label}
                        </button>
                      ))}
                    </div>

                    <button
                      type="button"
                      aria-pressed={isCompared}
                      onClick={() => toggleCompare(vessel.id)}
                      className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors cursor-pointer ${
                        isCompared
                          ? 'bg-[#49C9C4] text-[#061C2B]'
                          : 'bg-black/75 text-white border border-white/15 hover:bg-black'
                      }`}
                    >
                      {isCompared ? <Check className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                      <span>{isCompared ? t.btnComparing : t.btnCompare}</span>
                    </button>
                  </div>

                  <div className="absolute bottom-4 left-5 right-5 flex items-end justify-between gap-4 text-white">
                    <div>
                      <p className="text-xs text-white/80">
                        {isAvail ? t.statusAvailable : t.statusMaintenance} · {portNames}
                      </p>
                      <h3 className="font-serif text-2xl font-bold leading-tight">{vessel.name}</h3>
                    </div>
                    <div className="text-right font-mono tabular-nums shrink-0 whitespace-nowrap">
                      <span className="block text-xs text-white/75">{t.labelFrom}</span>
                      <span className="text-lg font-bold">
                        {vessel.category === 'private'
                          ? formatLocalizedCurrency(vessel.privateHalfDayPrice, locale)
                          : `${formatLocalizedCurrency(displayTicket, locale)} / ${t.paxUnit}`}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex flex-1 flex-col justify-between p-6">
                  <div>
                    {/* Unboxed Clean Tabular Specs */}
                    <div className="mb-4 flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-[#10232D]/10 pb-3 text-xs font-mono tabular-nums text-[#10232D]/80">
                      <span>{t.labelLoa} {vessel.loa}</span>
                      <span aria-hidden="true">·</span>
                      <span>{t.labelBeam} {vessel.beam}</span>
                      <span aria-hidden="true">·</span>
                      <span>
                        {t.labelMaxPax} {vessel.maxGuests} {t.paxUnit}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{t.labelYear} {vessel.year}</span>
                      <span aria-hidden="true">·</span>
                      <span className={fitsGroup ? 'text-[#087D91] font-semibold' : 'text-[#FF674D] font-semibold'}>
                        {fitsGroup
                          ? `${t.fitsGroupPrefix} ${currentGuests} ${t.paxUnit}`
                          : `${t.maxGroupPrefix} ${vessel.maxGuests} ${t.paxUnit}`}
                      </span>
                    </div>

                    <p className="mb-4 text-sm leading-relaxed text-[#10232D]/85">
                      {vessel.description[locale]}
                    </p>

                    <p className="mb-5 text-xs text-[#10232D]/60">
                      {vessel.includedSummary[locale].join(' · ')}
                      {vessel.isIllustrativeMedia ? ` · ${t.illustrativeNotice}` : ''}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 pt-2">
                    <button
                      type="button"
                      onClick={() => onOpenDossier(vessel.id)}
                      className="min-h-[44px] flex-1 rounded-lg border border-[#10232D]/20 px-4 py-2 text-xs font-semibold text-[#10232D] hover:border-[#10232D] transition-colors whitespace-nowrap cursor-pointer"
                    >
                      {t.btnDossier}
                    </button>
                    <button
                      type="button"
                      disabled={!isAvail}
                      onClick={() => onSelectVesselForBooking(vessel.id)}
                      className={`min-h-[44px] flex-1 rounded-lg px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                        isAvail
                          ? isDespedidas
                            ? 'bg-[#006CFF] text-white hover:bg-[#0058d6] cursor-pointer'
                            : 'bg-[#061C2B] text-white hover:bg-[#087D91] cursor-pointer'
                          : 'bg-neutral-200 text-neutral-500 cursor-not-allowed'
                      }`}
                    >
                      {isAvail ? t.btnReserveVessel : t.statusMaintenance}
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>

      {/* Full Technical & Commercial Dossier Modal */}
      {dossierVessel && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="dossier-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) onOpenDossier(null);
          }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
        >
          <div className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-xl border border-[#10232D]/15 bg-white text-[#10232D] shadow-2xl">
            <div className="relative h-64 bg-[#061C2B]">
              <img
                src={dossierVessel.exteriorImg}
                alt={dossierVessel.name}
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />
              <button
                type="button"
                aria-label={t.closeDossierAria}
                onClick={() => onOpenDossier(null)}
                className="absolute right-4 top-4 inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg bg-black/70 text-white hover:bg-black cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
              <div className="absolute bottom-4 left-6 right-6 text-white">
                <p className="text-xs text-white/80">
                  {dossierVessel.homePorts
                    .map((pid) => BOARDING_PORTS.find((p) => p.id === pid)?.name || pid)
                    .join(' · ')}
                </p>
                <h3 id="dossier-title" className="font-serif text-3xl font-bold">
                  {dossierVessel.name}
                </h3>
              </div>
            </div>

            <div className="space-y-6 p-6 sm:p-8">
              <div className="grid grid-cols-2 gap-4 border-b border-[#10232D]/10 pb-5 sm:grid-cols-4 font-mono tabular-nums text-xs">
                <div>
                  <span className="block text-[#10232D]/60">{t.labelLoa}</span>
                  <strong className="text-sm">{dossierVessel.loa}</strong>
                </div>
                <div>
                  <span className="block text-[#10232D]/60">{t.labelBeam}</span>
                  <strong className="text-sm">{dossierVessel.beam}</strong>
                </div>
                <div>
                  <span className="block text-[#10232D]/60">{t.labelMaxPax}</span>
                  <strong className="text-sm">
                    {dossierVessel.maxGuests} {t.paxUnit}
                  </strong>
                </div>
                <div>
                  <span className="block text-[#10232D]/60">{t.labelState}</span>
                  <strong className="text-sm">
                    {dossierVessel.status === 'available' ? t.statusAvailable : t.statusMaintenance}
                  </strong>
                </div>
              </div>

              <p className="text-sm leading-relaxed text-[#10232D]/85">
                {dossierVessel.description[locale]}
              </p>

              {/* Interactive SVG Catamaran Deck Blueprint with Live Zone Motion */}
              <div className="rounded-xl border border-[#10232D]/12 bg-[#061C2B] p-4 text-white">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono text-xs text-[#49C9C4]">
                    {t.blueprintTitle} · {dossierVessel.name.toUpperCase()}
                  </span>
                  <div className="flex flex-wrap gap-1.5 text-xs">
                    {(
                      [
                        { id: 'bow', label: t.zoneBow },
                        { id: 'bar', label: t.zoneBar },
                        { id: 'salon', label: t.zoneSalon },
                        { id: 'aft', label: t.zoneAft },
                      ] as const
                    ).map((z) => (
                      <button
                        key={z.id}
                        type="button"
                        onClick={() => setActiveZone(z.id)}
                        className={`rounded px-2.5 py-1 text-xs font-medium cursor-pointer transition-colors ${
                          activeZone === z.id
                            ? 'bg-[#49C9C4] text-[#061C2B]'
                            : 'bg-white/10 text-white/80 hover:bg-white/20'
                        }`}
                      >
                        {z.label}
                      </button>
                    ))}
                  </div>
                </div>

                <svg
                  viewBox="0 0 520 150"
                  role="img"
                  aria-label={`${t.blueprintTitle} — ${dossierVessel.name}`}
                  className="h-auto w-full"
                >
                  {/* Twin Catamaran Hulls */}
                  <path
                    d="M 40 28 Q 180 12 465 24 L 485 45 L 40 45 Z"
                    fill="#0E344A"
                    stroke="#49C9C4"
                    strokeOpacity="0.45"
                  />
                  <path
                    d="M 40 122 Q 180 138 465 126 L 485 105 L 40 105 Z"
                    fill="#0E344A"
                    stroke="#49C9C4"
                    strokeOpacity="0.45"
                  />
                  {/* Bow Trampolines */}
                  <rect
                    x="335"
                    y="36"
                    width="125"
                    height="78"
                    rx="10"
                    fill={activeZone === 'bow' ? '#49C9C4' : '#102F42'}
                    fillOpacity={activeZone === 'bow' ? 0.35 : 0.7}
                    stroke="#49C9C4"
                    strokeDasharray="4 4"
                    className="cursor-pointer"
                    onClick={() => setActiveZone('bow')}
                  />
                  {/* Central Main Deck */}
                  <rect
                    x="145"
                    y="34"
                    width="182"
                    height="82"
                    rx="6"
                    fill={activeZone === 'salon' ? '#D8C8AB' : '#14384E'}
                    fillOpacity={activeZone === 'salon' ? 0.32 : 0.85}
                    stroke="#D8C8AB"
                    strokeOpacity="0.5"
                    className="cursor-pointer"
                    onClick={() => setActiveZone('salon')}
                  />
                  {/* Bar & Helm / DJ Station */}
                  <rect
                    x="220"
                    y="52"
                    width="64"
                    height="46"
                    rx="4"
                    fill={activeZone === 'bar' ? '#FF674D' : '#087D91'}
                    fillOpacity={activeZone === 'bar' ? 0.85 : 0.8}
                    stroke="#ffffff"
                    strokeOpacity="0.6"
                    className="cursor-pointer"
                    onClick={() => setActiveZone('bar')}
                  />
                  {/* Aft Swim Platform */}
                  <rect
                    x="48"
                    y="42"
                    width="88"
                    height="66"
                    rx="6"
                    fill={activeZone === 'aft' ? '#64E7D7' : '#0B283A'}
                    fillOpacity={activeZone === 'aft' ? 0.35 : 0.85}
                    stroke="#64E7D7"
                    strokeOpacity="0.6"
                    className="cursor-pointer"
                    onClick={() => setActiveZone('aft')}
                  />

                  {/* Dynamic visual cue per active zone */}
                  {activeZone === 'bar' && (
                    <circle
                      cx="252"
                      cy="75"
                      r="34"
                      fill="none"
                      stroke="#FFB44F"
                      strokeWidth="1.5"
                      strokeDasharray="5 4"
                      opacity="0.75"
                    />
                  )}
                  {activeZone === 'aft' && (
                    <circle
                      cx="34"
                      cy="75"
                      r="20"
                      fill="none"
                      stroke="#64E7D7"
                      strokeWidth="1.5"
                      strokeDasharray="4 3"
                      opacity="0.75"
                    />
                  )}

                  <text x="358" y="79" fill="#ffffff" fontSize="10" fontWeight="600">
                    {t.bpBowNets}
                  </text>
                  <text x="230" y="79" fill="#ffffff" fontSize="10" fontWeight="700">
                    {t.bpBarDj}
                  </text>
                  <text x="155" y="49" fill="#D8C8AB" fontSize="9.5" fontWeight="600">
                    {t.bpMainDeck}
                  </text>
                  <text x="60" y="79" fill="#ffffff" fontSize="10" fontWeight="600">
                    {t.bpAftWc}
                  </text>
                </svg>

                <p className="mt-2 text-xs text-white/80">
                  {activeZone === 'bow' && t.zoneBowDesc}
                  {activeZone === 'bar' && t.zoneBarDesc}
                  {activeZone === 'salon' && t.zoneSalonDesc}
                  {activeZone === 'aft' && t.zoneAftDesc}
                </p>
              </div>

              {/* Interactive Pricing Tier Simulator inside Dossier */}
              <div className="rounded-lg border border-[#10232D]/12 bg-[#F7F5EF] p-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap gap-1.5">
                    {(
                      [
                        { id: 'shared', label: t.tierShared3h },
                        { id: 'half', label: t.tierPrivate4h },
                        { id: 'full', label: t.tierFull8h },
                      ] as const
                    ).map((tab) => (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setDossierDurationTab(tab.id)}
                        className={`rounded-md px-3 py-1.5 text-xs font-semibold cursor-pointer transition-colors ${
                          dossierDurationTab === tab.id
                            ? 'bg-[#061C2B] text-white'
                            : 'bg-white text-[#10232D] border border-[#10232D]/15'
                        }`}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>
                  <div className="font-mono text-sm font-bold tabular-nums text-[#087D91]">
                    {dossierDurationTab === 'shared'
                      ? dossierVessel.category === 'private'
                        ? t.onlyPrivate
                        : `${formatLocalizedCurrency(settings.sharedAdultFare, locale)} ${t.perAdultUnit}`
                      : dossierDurationTab === 'half'
                      ? `${formatLocalizedCurrency(dossierVessel.privateHalfDayPrice, locale)} (${t.upToPax} ${dossierVessel.maxGuests} ${t.paxUnit})`
                      : `${formatLocalizedCurrency(dossierVessel.privateFullDayPrice, locale)} (${t.upToPax} ${dossierVessel.maxGuests} ${t.paxUnit})`}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
                <div>
                  <h4 className="mb-2 text-xs font-semibold uppercase tracking-wide text-[#10232D]/70">
                    {t.includedServicesTitle}
                  </h4>
                  <ul className="space-y-1.5 text-sm text-[#10232D]/85">
                    {dossierVessel.includedSummary[locale].map((item) => (
                      <li key={item}>· {item}</li>
                    ))}
                  </ul>
                </div>

                <div>
                  <h4 className="mb-2 text-xs font-semibold uppercase tracking-wide text-[#10232D]/70">
                    {t.accessibilityTitle}
                  </h4>
                  <p className="text-sm leading-relaxed text-[#10232D]/80">
                    {dossierVessel.accessibilityNote[locale]}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[#10232D]/10 pt-5">
                <div className="font-mono text-xs tabular-nums text-[#10232D]/75">
                  {t.sharedLabel}: {formatLocalizedCurrency(settings.sharedAdultFare, locale)} ·{' '}
                  {t.private4hLabel}:{' '}
                  {formatLocalizedCurrency(dossierVessel.privateHalfDayPrice, locale)} · 8h:{' '}
                  {formatLocalizedCurrency(dossierVessel.privateFullDayPrice, locale)}
                </div>
                <button
                  type="button"
                  disabled={dossierVessel.status !== 'available'}
                  onClick={() => {
                    const id = dossierVessel.id;
                    onOpenDossier(null);
                    onSelectVesselForBooking(id);
                  }}
                  className="min-h-[44px] rounded-lg bg-[#061C2B] px-5 py-2 text-sm font-semibold text-white hover:bg-[#087D91] disabled:bg-neutral-300 cursor-pointer"
                >
                  {t.btnReserveVessel}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
