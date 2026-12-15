import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  ExternalLink,
  FileText,
  MessageCircle,
  Printer,
  X,
} from 'lucide-react';
import { BOARDING_PORTS } from '../lib/catalog';
import { formatLocalizedCurrency, UI_TEXT } from '../lib/i18n';
import {
  buildWhatsAppHandoffUrl,
  calculateQuote,
  detectBookingConflict,
} from '../lib/pricing';
import { buildVoyageTimeline, computePerGuestShare } from '../lib/voyageTimeline';
import type {
  BookingInput,
  BookingKind,
  BookingRecord,
  BrandMode,
  DurationKey,
  LocaleCode,
  SiteSettings,
  Vessel,
} from '../lib/types';

interface BookingConfiguratorProps {
  brand: BrandMode;
  locale: LocaleCode;
  vessels: Vessel[];
  bookings: BookingRecord[];
  previewMode?: boolean;
  settings: SiteSettings;
  input: BookingInput;
  onChange: (patch: Partial<BookingInput>) => void;
  onCreatedBooking: (booking: BookingRecord) => void;
  onOpenProforma: (booking: BookingRecord) => void;
}

export const ProformaModal: React.FC<{
  booking: BookingRecord | null;
  locale: LocaleCode;
  settings: SiteSettings;
  onClose: () => void;
}> = ({ booking, locale, settings, onClose }) => {
  if (!booking) return null;
  const t = UI_TEXT[locale];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="proforma-heading"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
    >
      <div
        id="printable-proforma"
        className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-xl border border-[#10232D]/15 bg-white p-6 sm:p-8 text-[#10232D] shadow-2xl"
      >
        <div className="flex items-start justify-between gap-4 border-b border-[#10232D]/15 pb-4">
          <div>
            <p className="text-xs font-mono uppercase tracking-wider text-[#087D91]">
              {t.proformaHeader} · {booking.id}
            </p>
            <h3 id="proforma-heading" className="mt-1 font-serif text-2xl font-bold">
              {booking.brand === 'despedidas' ? t.proformaDespTitle : t.proformaCatTitle}
            </h3>
          </div>
          <button
            type="button"
            aria-label={t.proformaClose}
            onClick={onClose}
            className="no-print inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg border border-[#10232D]/15 text-[#10232D] hover:bg-black/5 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 text-sm">
          <div>
            <p className="text-xs text-[#10232D]/60">{t.proformaVesselPort}</p>
            <p className="font-semibold">{booking.vesselName}</p>
            <p className="text-xs text-[#10232D]/75">{booking.portName}</p>
          </div>
          <div>
            <p className="text-xs text-[#10232D]/60">{t.proformaDatePax}</p>
            <p className="font-semibold font-mono tabular-nums">
              {booking.date} · {booking.timeSlot}
            </p>
            <p className="text-xs text-[#10232D]/75">
              {booking.adults} {t.qsAdults.toLowerCase()}, {booking.minors} {t.qsMinors.toLowerCase()} (
              {booking.totalGuests} {t.paxUnit})
            </p>
          </div>
          <div>
            <p className="text-xs text-[#10232D]/60">{t.proformaHolder}</p>
            <p className="font-semibold">{booking.clientName}</p>
            <p className="text-xs text-[#10232D]/75">
              {booking.clientEmail} · {booking.clientPhone}
            </p>
          </div>
          <div>
            <p className="text-xs text-[#10232D]/60">{t.proformaKindStatus}</p>
            <p className="font-semibold uppercase text-xs font-mono">
              {booking.bookingKind} · {booking.status}
            </p>
            <p className="text-xs text-[#10232D]/75">
              {t.proformaProvider}: {settings.bookingProviderName}
            </p>
          </div>
        </div>

        <div className="mt-5 rounded-lg bg-[#F7F5EF] p-4 font-mono text-xs tabular-nums">
          <div className="flex justify-between py-1">
            <span>{t.proformaTotalLabel}</span>
            <strong className="text-base">
              {formatLocalizedCurrency(booking.totalEstimate, locale)}
            </strong>
          </div>
          <div className="flex justify-between border-t border-[#10232D]/10 pt-2 text-[#087D91]">
            <span>{t.proformaDepositLabel}</span>
            <strong>{formatLocalizedCurrency(booking.depositAmount, locale)}</strong>
          </div>
        </div>

        {booking.notes && (
          <p className="mt-4 text-xs leading-relaxed text-[#10232D]/80">
            <strong>{t.proformaNotesLabel}</strong> {booking.notes}
          </p>
        )}

        <p className="mt-4 text-xs leading-relaxed text-[#10232D]/60">
          {settings.weatherAdvisory} {settings.historicalReferenceNote}
        </p>

        <div className="no-print mt-6 flex flex-wrap items-center justify-end gap-3 border-t border-[#10232D]/10 pt-4">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#061C2B] px-4 py-2 text-xs font-semibold text-white hover:bg-[#087D91] cursor-pointer"
          >
            <Printer className="h-4 w-4" />
            <span>{t.proformaPrint}</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] rounded-lg border border-[#10232D]/20 px-4 py-2 text-xs font-semibold text-[#10232D] cursor-pointer"
          >
            {t.proformaClose}
          </button>
        </div>
      </div>
    </div>
  );
};

export const BookingConfigurator: React.FC<BookingConfiguratorProps> = ({
  brand,
  locale,
  vessels,
  bookings,
  previewMode = false,
  settings,
  input,
  onChange,
  onCreatedBooking,
  onOpenProforma,
}) => {
  const t = UI_TEXT[locale];
  const isDespedidas = brand === 'despedidas';
  const [submitting, setSubmitting] = useState(false);
  const [sidebarTab, setSidebarTab] = useState<'quote' | 'timeline'>('quote');
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const selectedVessel =
    vessels.find((v) => v.id === input.vesselId) ||
    vessels.find((v) => v.status === 'available') ||
    vessels[0];
  const selectedPort =
    BOARDING_PORTS.find((p) => p.id === input.portId) || BOARDING_PORTS[0];

  const quote = calculateQuote(input, selectedVessel, settings);
  const perGuestCost = computePerGuestShare(quote.totalEstimate, quote.totalGuests);
  const timelineStops = buildVoyageTimeline(
    selectedPort,
    input.timeSlot,
    input.duration,
    input.extras,
    locale
  );

  const conflict =
    input.bookingKind === 'inquiry'
      ? undefined
      : detectBookingConflict(bookings, selectedVessel.id, input.date, input.timeSlot);

  const whatsappUrl = buildWhatsAppHandoffUrl(
    input,
    selectedVessel,
    selectedPort,
    quote,
    settings
  );

  const handlePortChange = (portId: string) => {
    const port = BOARDING_PORTS.find((p) => p.id === portId) || BOARDING_PORTS[0];
    const nextSlot = port.schedules.includes(input.timeSlot)
      ? input.timeSlot
      : port.schedules[0];
    onChange({ portId, timeSlot: nextSlot });
  };

  const applyNoteTag = (tag: string) => {
    const existing = input.notes.trim();
    if (existing.includes(tag)) return;
    onChange({ notes: existing ? `${existing} · ${tag}` : tag });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    if (selectedVessel.status !== 'available') {
      setFeedback({
        type: 'err',
        text: `${selectedVessel.name} — ${t.errMaintenance}`,
      });
      return;
    }

    setSubmitting(true);
    if (import.meta.env.PROD || previewMode) {
      window.open(whatsappUrl, '_blank', 'noopener,noreferrer');
      setFeedback({
        type: 'ok',
        text: previewCopy[locale],
      });
      setSubmitting(false);
      return;
    }
    try {
      const res = await fetch('/api/bookings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...input, brand }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: 'err', text: data.error || t.errNetwork });
        return;
      }
      onCreatedBooking(data.booking);
      setFeedback({
        type: 'ok',
        text: `${t.okBookingPrefix} ${data.booking.id}.`,
      });
      onOpenProforma(data.booking);
    } catch {
      setFeedback({
        type: 'err',
        text: t.errNetwork,
      });
    } finally {
      setSubmitting(false);
    }
  };

  const durationOptions: { key: DurationKey; label: string }[] = [
    { key: 'shared_3h', label: t.durShared3h },
    { key: 'shared_4h_party', label: t.durShared4h },
    { key: 'sunset_2h', label: t.durSunset2h },
    { key: 'half_day', label: t.durHalfDay },
    { key: 'full_day', label: t.durFullDay },
    { key: 'weekend', label: t.durWeekend },
  ];

  const kindOptions: { key: BookingKind; label: string; note: string }[] = [
    {
      key: 'inquiry',
      label: t.kindInquiry,
      note: t.kindInquiryNote,
    },
    {
      key: 'request',
      label: t.kindRequest,
      note: t.kindRequestNote,
    },
    {
      key: 'confirmed',
      label: t.kindOfficial,
      note: `${t.kindOfficialNote} (${settings.bookingProviderName})`,
    },
  ];

  return (
    <section
      id="reservas"
      className={`scroll-mt-16 py-16 lg:py-24 ${isDespedidas ? 'bg-[#071824] text-white' : 'bg-[#061C2B] text-white'}`}
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-10 max-w-3xl">
          <p className={`text-xs font-medium ${isDespedidas ? 'text-[#64E7D7]' : 'text-[#49C9C4]'}`}>
            {t.bookEyebrow}
          </p>
          <h2 className="mt-1 font-serif text-3xl font-bold sm:text-4xl">{t.bookTitle}</h2>
          <p className="mt-2 text-sm text-white/75">{t.bookSubtitle}</p>
        </div>

        {/* The public preview has no booking backend; local Express keeps its existing modes. */}
        {previewMode ? (
          <p className="mb-8 max-w-3xl rounded-xl border border-white/15 bg-white/5 p-4 text-sm leading-relaxed text-white/80">
            {previewNotice[locale]}
          </p>
        ) : <div className="mb-8 grid grid-cols-1 gap-3 md:grid-cols-3">
          {kindOptions.map((opt) => {
            const active = input.bookingKind === opt.key;
            return (
              <button
                key={opt.key}
                type="button"
                onClick={() => onChange({ bookingKind: opt.key })}
                className={`rounded-xl border p-4 text-left transition-colors cursor-pointer ${
                  active
                    ? isDespedidas
                      ? 'border-[#FF674D] bg-white/12'
                      : 'border-[#49C9C4] bg-white/12'
                    : 'border-white/15 bg-white/5 hover:border-white/35'
                }`}
              >
                <span className="block text-sm font-semibold text-white">{opt.label}</span>
                <span className="mt-1 block text-xs text-white/70">{opt.note}</span>
              </button>
            );
          })}
        </div>}

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Left: Structured Configurator Form (7 cols) */}
          <form
            onSubmit={handleSubmit}
            className="lg:col-span-7 space-y-6 rounded-xl border border-white/15 bg-white/5 p-6 sm:p-8"
          >
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="bk-vessel" className="mb-1.5 block text-xs font-medium text-white/80">
                  {t.qsVessel}
                </label>
                <select
                  id="bk-vessel"
                  value={selectedVessel.id}
                  onChange={(e) => onChange({ vesselId: e.target.value })}
                  className="min-h-[44px] w-full rounded-lg border border-white/20 bg-[#04121C] px-3 text-sm text-white focus:border-[#49C9C4] focus:outline-none"
                >
                  {vessels.map((v) => (
                    <option key={v.id} value={v.id} disabled={v.status !== 'available'}>
                      {v.name} ({v.maxGuests} pax)
                      {v.status !== 'available' ? ` — ${t.statusMaintenance}` : ''}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="bk-port" className="mb-1.5 block text-xs font-medium text-white/80">
                  {t.qsPort}
                </label>
                <select
                  id="bk-port"
                  value={selectedPort.id}
                  onChange={(e) => handlePortChange(e.target.value)}
                  className="min-h-[44px] w-full rounded-lg border border-white/20 bg-[#04121C] px-3 text-sm text-white focus:border-[#49C9C4] focus:outline-none"
                >
                  {BOARDING_PORTS.map((port) => (
                    <option key={port.id} value={port.id}>
                      {port.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="bk-date" className="mb-1.5 block text-xs font-medium text-white/80">
                  {t.qsDate}
                </label>
                <input
                  id="bk-date"
                  type="date"
                  required
                  value={input.date}
                  onChange={(e) => onChange({ date: e.target.value })}
                  className="min-h-[44px] w-full rounded-lg border border-white/20 bg-[#04121C] px-3 text-sm text-white focus:border-[#49C9C4] focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="bk-slot" className="mb-1.5 block text-xs font-medium text-white/80">
                  {t.fieldTimeSlot} ({selectedPort.name})
                </label>
                <select
                  id="bk-slot"
                  value={input.timeSlot}
                  onChange={(e) => onChange({ timeSlot: e.target.value })}
                  className="min-h-[44px] w-full rounded-lg border border-white/20 bg-[#04121C] px-3 text-sm text-white focus:border-[#49C9C4] focus:outline-none"
                >
                  {selectedPort.schedules.map((slot) => (
                    <option key={slot} value={slot}>
                      {slot}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="bk-duration" className="mb-1.5 block text-xs font-medium text-white/80">
                  {t.fieldDuration}
                </label>
                <select
                  id="bk-duration"
                  value={input.duration}
                  onChange={(e) => onChange({ duration: e.target.value as DurationKey })}
                  className="min-h-[44px] w-full rounded-lg border border-white/20 bg-[#04121C] px-3 text-sm text-white focus:border-[#49C9C4] focus:outline-none"
                >
                  {durationOptions.map((d) => {
                    const isSharedOption =
                      d.key === 'shared_3h' ||
                      d.key === 'shared_4h_party' ||
                      d.key === 'sunset_2h';
                    const disabled = selectedVessel.category === 'private' && isSharedOption;
                    return (
                      <option key={d.key} value={d.key} disabled={disabled}>
                        {d.label}
                        {disabled ? ` (${t.onlyPrivate})` : ''}
                      </option>
                    );
                  })}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="bk-adults" className="mb-1.5 block text-xs font-medium text-white/80">
                    {t.qsAdults}
                  </label>
                  <input
                    id="bk-adults"
                    type="number"
                    min={1}
                    max={selectedVessel.maxGuests}
                    value={input.adults}
                    onChange={(e) =>
                      onChange({ adults: Math.max(1, parseInt(e.target.value, 10) || 1) })
                    }
                    className="min-h-[44px] w-full rounded-lg border border-white/20 bg-[#04121C] px-3 text-sm font-mono tabular-nums text-white focus:border-[#49C9C4] focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="bk-minors" className="mb-1.5 block text-xs font-medium text-white/80">
                    {t.qsMinors}
                  </label>
                  <input
                    id="bk-minors"
                    type="number"
                    min={0}
                    max={selectedVessel.maxGuests}
                    value={input.minors}
                    onChange={(e) =>
                      onChange({ minors: Math.max(0, parseInt(e.target.value, 10) || 0) })
                    }
                    className="min-h-[44px] w-full rounded-lg border border-white/20 bg-[#04121C] px-3 text-sm font-mono tabular-nums text-white focus:border-[#49C9C4] focus:outline-none"
                  />
                </div>
              </div>
            </div>

            {/* Modular Extras */}
            <div>
              <p className="mb-2.5 text-xs font-medium text-white/80">{t.fieldExtras}</p>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {(
                  [
                    { key: 'catering', label: t.extCatering },
                    { key: 'openBar', label: t.extOpenBar },
                    { key: 'djSound', label: t.extDjSound },
                    { key: 'waterToys', label: t.extWaterToys },
                    { key: 'transfer', label: t.extTransfer },
                  ] as const
                ).map((item) => (
                  <label
                    key={item.key}
                    className="flex min-h-[42px] items-center gap-2.5 rounded-lg border border-white/15 bg-black/25 px-3 py-2 text-xs text-white/90 cursor-pointer hover:border-white/35"
                  >
                    <input
                      type="checkbox"
                      checked={input.extras[item.key]}
                      onChange={(e) =>
                        onChange({
                          extras: { ...input.extras, [item.key]: e.target.checked },
                        })
                      }
                      className="accent-[#49C9C4]"
                    />
                    <span>{item.label}</span>
                  </label>
                ))}
              </div>

              {/* Quick Customization Preferences */}
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <span className="text-xs text-white/60">{t.addPrefLabel}</span>
                {[t.prefGlutenVeg, t.prefAlcoholFree, t.prefCelebration, t.prefPmr].map((tag) => (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => applyNoteTag(tag)}
                    className="rounded border border-white/20 bg-black/25 px-2.5 py-1 text-xs text-white/80 hover:border-[#49C9C4] hover:text-white cursor-pointer"
                  >
                    + {tag}
                  </button>
                ))}
              </div>
            </div>

            {/* Client Contact Details */}
            <div className="grid grid-cols-1 gap-4 border-t border-white/10 pt-5 sm:grid-cols-3">
              <div>
                <label htmlFor="bk-name" className="mb-1.5 block text-xs font-medium text-white/80">
                  {t.fieldName}
                </label>
                <input
                  id="bk-name"
                  type="text"
                  required
                  placeholder={t.namePlaceholder}
                  value={input.clientName}
                  onChange={(e) => onChange({ clientName: e.target.value })}
                  className="min-h-[44px] w-full rounded-lg border border-white/20 bg-[#04121C] px-3 text-sm text-white placeholder:text-white/40 focus:border-[#49C9C4] focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="bk-email" className="mb-1.5 block text-xs font-medium text-white/80">
                  {t.fieldEmail}
                </label>
                <input
                  id="bk-email"
                  type="email"
                  required
                  placeholder="nombre@correo.com"
                  value={input.clientEmail}
                  onChange={(e) => onChange({ clientEmail: e.target.value })}
                  className="min-h-[44px] w-full rounded-lg border border-white/20 bg-[#04121C] px-3 text-sm text-white placeholder:text-white/40 focus:border-[#49C9C4] focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="bk-phone" className="mb-1.5 block text-xs font-medium text-white/80">
                  {t.fieldPhone}
                </label>
                <input
                  id="bk-phone"
                  type="tel"
                  required
                  placeholder={t.phonePlaceholder}
                  value={input.clientPhone}
                  onChange={(e) => onChange({ clientPhone: e.target.value })}
                  className="min-h-[44px] w-full rounded-lg border border-white/20 bg-[#04121C] px-3 text-sm text-white placeholder:text-white/40 focus:border-[#49C9C4] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label htmlFor="bk-notes" className="mb-1.5 block text-xs font-medium text-white/80">
                {t.fieldNotes}
              </label>
              <textarea
                id="bk-notes"
                rows={2}
                placeholder={t.notesPlaceholder}
                value={input.notes}
                onChange={(e) => onChange({ notes: e.target.value })}
                className="w-full rounded-lg border border-white/20 bg-[#04121C] p-3 text-sm text-white placeholder:text-white/40 focus:border-[#49C9C4] focus:outline-none"
              />
            </div>

            {feedback && (
              <div
                role="status"
                className={`flex items-start gap-2.5 rounded-lg border p-3.5 text-xs ${
                  feedback.type === 'ok'
                    ? 'border-[#49C9C4]/40 bg-[#49C9C4]/15 text-white'
                    : 'border-[#FF674D]/50 bg-[#FF674D]/15 text-white'
                }`}
              >
                {feedback.type === 'ok' ? (
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-[#49C9C4]" />
                ) : (
                  <AlertTriangle className="h-4 w-4 shrink-0 text-[#FF674D]" />
                )}
                <span>{feedback.text}</span>
              </div>
            )}

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="submit"
                disabled={submitting || !!conflict || quote.capacityExceeded || selectedVessel.status !== 'available'}
                className={`min-h-[46px] flex-1 inline-flex items-center justify-center gap-2 rounded-lg px-5 py-2.5 text-sm font-semibold transition-colors disabled:opacity-50 cursor-pointer ${
                  isDespedidas
                    ? 'bg-[#FF674D] text-white hover:bg-[#ff5235]'
                    : 'bg-[#D8C8AB] text-[#061C2B] hover:bg-[#e5d8c0]'
                }`}
              >
                {previewMode ? <MessageCircle className="h-4 w-4" /> : <FileText className="h-4 w-4" />}
                <span>{submitting ? t.submittingLabel : previewMode ? t.btnWhatsApp : t.btnSubmitBooking}</span>
              </button>

              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[46px] inline-flex items-center justify-center gap-2 rounded-lg border border-white/25 bg-black/30 px-4 py-2.5 text-xs font-semibold text-white hover:border-[#49C9C4]"
              >
                <MessageCircle className="h-4 w-4 text-[#49C9C4]" />
                <span>{t.btnWhatsApp}</span>
              </a>
            </div>
          </form>

          {/* Right: Real-Time Transparent Pricing & Live Voyage Timeline (5 cols) */}
          <aside className="lg:col-span-5 flex flex-col justify-between rounded-xl border border-white/15 bg-[#04121C] p-6 sm:p-8">
            <div aria-live="polite">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-mono uppercase tracking-wider text-[#49C9C4]">
                  {selectedVessel.name} · {selectedPort.name}
                </p>

                {/* Switcher: Quote Breakdown vs Hour-by-Hour Timeline */}
                <div className="inline-flex rounded-lg bg-white/10 p-1">
                  <button
                    type="button"
                    onClick={() => setSidebarTab('quote')}
                    className={`rounded px-2.5 py-1 text-xs font-semibold transition-colors cursor-pointer ${
                      sidebarTab === 'quote'
                        ? 'bg-[#49C9C4] text-[#04121C]'
                        : 'text-white/75 hover:text-white'
                    }`}
                  >
                    {t.tabQuote}
                  </button>
                  <button
                    type="button"
                    onClick={() => setSidebarTab('timeline')}
                    className={`inline-flex items-center gap-1 rounded px-2.5 py-1 text-xs font-semibold transition-colors cursor-pointer ${
                      sidebarTab === 'timeline'
                        ? 'bg-[#49C9C4] text-[#04121C]'
                        : 'text-white/75 hover:text-white'
                    }`}
                  >
                    <Clock className="h-3 w-3" />
                    <span>{t.tabTimeline}</span>
                  </button>
                </div>
              </div>

              <h3 className="mt-2 font-serif text-2xl font-bold text-white">
                {sidebarTab === 'quote' ? t.quoteTitle : `${t.itineraryTitle} (${input.timeSlot})`}
              </h3>

              {(conflict || quote.capacityExceeded || selectedVessel.status !== 'available') && (
                <div
                  role="alert"
                  className="mt-4 rounded-lg border border-[#FF674D]/60 bg-[#FF674D]/15 p-3 text-xs text-white"
                >
                  {selectedVessel.status !== 'available'
                    ? `${selectedVessel.name} — ${t.errMaintenance}`
                    : conflict
                    ? `${t.errConflict} (${selectedVessel.name} · ${conflict.id} · ${input.date} ${input.timeSlot})`
                    : `${t.errCapacity} (${selectedVessel.maxGuests} ${t.paxUnit})`}
                </div>
              )}

              {sidebarTab === 'quote' ? (
                <>
                  <dl className="mt-6 space-y-3 border-t border-white/10 pt-5 text-sm font-mono tabular-nums">
                    <div className="flex justify-between text-white/80">
                      <dt>
                        {quote.isPerPerson
                          ? `${t.lineSharedSeats} (${input.adults} + ${input.minors})`
                          : `${t.linePrivateCharter} (${input.duration})`}
                      </dt>
                      <dd>{formatLocalizedCurrency(quote.baseAmount, locale)}</dd>
                    </div>

                    {quote.extrasAmount > 0 && (
                      <div className="flex justify-between text-white/80">
                        <dt>{t.lineExtras}</dt>
                        <dd>{formatLocalizedCurrency(quote.extrasAmount, locale)}</dd>
                      </div>
                    )}

                    {quote.portAndSafetyFee > 0 && (
                      <div className="flex justify-between text-white/80">
                        <dt>{t.linePortFees}</dt>
                        <dd>{formatLocalizedCurrency(quote.portAndSafetyFee, locale)}</dd>
                      </div>
                    )}

                    <div className="flex justify-between border-t border-white/10 pt-3 text-white/80">
                      <dt>{t.quoteVat}</dt>
                      <dd>{formatLocalizedCurrency(quote.vatAmount, locale)}</dd>
                    </div>

                    <div className="flex justify-between border-t border-white/15 pt-4 text-lg font-bold text-white">
                      <dt>{t.quoteTotal}</dt>
                      <dd>{formatLocalizedCurrency(quote.totalEstimate, locale)}</dd>
                    </div>

                    <div className="flex justify-between text-xs text-[#D8C8AB]">
                      <dt>
                        {t.linePerGuest} ({quote.totalGuests} {t.paxUnit})
                      </dt>
                      <dd>
                        {formatLocalizedCurrency(perGuestCost, locale)} {t.perPersonUnit}
                      </dd>
                    </div>

                    <div className="flex justify-between text-xs text-[#64E7D7]">
                      <dt>{t.quoteDeposit}</dt>
                      <dd>{formatLocalizedCurrency(quote.depositAmount, locale)}</dd>
                    </div>
                  </dl>

                  <p className="mt-5 text-xs leading-relaxed text-white/65">
                    {quote.historicalRateNote}
                  </p>
                </>
              ) : (
                <ol className="mt-6 space-y-4 border-t border-white/10 pt-5">
                  {timelineStops.map((stop) => (
                    <li key={stop.offsetLabel} className="flex items-start gap-3">
                      <span className="mt-0.5 w-14 shrink-0 font-mono text-xs font-bold tabular-nums text-[#49C9C4]">
                        {stop.clockLabel}
                      </span>
                      <div className="border-b border-white/10 pb-3 flex-1">
                        <p className="text-sm font-semibold text-white">{stop.title}</p>
                        <p className="mt-0.5 text-xs leading-relaxed text-white/70">{stop.detail}</p>
                      </div>
                    </li>
                  ))}
                </ol>
              )}
            </div>

            <div className="mt-8 space-y-3 border-t border-white/10 pt-5">
              <p className="text-xs text-white/75">
                {t.officialPrompt} ({settings.bookingProviderName})
              </p>
              <a
                href={settings.officialBookingEngineUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[44px] w-full inline-flex items-center justify-center gap-2 rounded-lg border border-[#49C9C4]/50 bg-[#49C9C4]/10 px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#49C9C4]/20"
              >
                <span>{t.btnOfficialEngine}</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>
          </aside>
        </div>
      </div>
    </section>
  );
};

const previewCopy: Record<LocaleCode, string> = {
  es: 'Consulta preparada para WhatsApp. El equipo confirmará la disponibilidad.',
  ca: 'Consulta preparada per a WhatsApp. L’equip confirmarà la disponibilitat.',
  en: 'Inquiry prepared for WhatsApp. The team will confirm availability.',
  fr: 'Demande préparée pour WhatsApp. L’équipe confirmera les disponibilités.',
  de: 'Anfrage für WhatsApp vorbereitet. Das Team bestätigt die Verfügbarkeit.',
  it: 'Richiesta pronta per WhatsApp. Il team confermerà la disponibilità.',
  pt: 'Consulta preparada para o WhatsApp. A equipa confirmará a disponibilidade.',
  nl: 'Aanvraag voorbereid voor WhatsApp. Het team bevestigt de beschikbaarheid.',
  ru: 'Запрос подготовлен для WhatsApp. Команда подтвердит наличие мест.',
  pl: 'Zapytanie przygotowane do WhatsApp. Zespół potwierdzi dostępność.',
};

const previewNotice: Record<LocaleCode, string> = {
  es: 'Configura tu consulta y continúa por WhatsApp. Esta vista no comprueba disponibilidad ni registra reservas; el equipo confirmará los detalles.',
  ca: 'Configura la consulta i continua per WhatsApp. Aquesta vista no comprova disponibilitat ni registra reserves; l’equip confirmarà els detalls.',
  en: 'Set up your inquiry and continue on WhatsApp. This preview does not check availability or record bookings; the team will confirm the details.',
  fr: 'Préparez votre demande puis continuez sur WhatsApp. Cet aperçu ne vérifie pas les disponibilités et n’enregistre aucune réservation ; l’équipe confirmera les détails.',
  de: 'Stellen Sie Ihre Anfrage zusammen und fahren Sie über WhatsApp fort. Diese Vorschau prüft keine Verfügbarkeit und erfasst keine Buchungen; das Team bestätigt die Details.',
  it: 'Prepara la richiesta e continua su WhatsApp. Questa anteprima non verifica la disponibilità né registra prenotazioni; il team confermerà i dettagli.',
  pt: 'Prepare a consulta e continue pelo WhatsApp. Esta pré-visualização não verifica disponibilidade nem regista reservas; a equipa confirmará os detalhes.',
  nl: 'Stel uw aanvraag samen en ga verder via WhatsApp. Deze preview controleert geen beschikbaarheid en registreert geen boekingen; het team bevestigt de details.',
  ru: 'Подготовьте запрос и продолжите в WhatsApp. Эта версия не проверяет наличие мест и не регистрирует бронирования; команда подтвердит детали.',
  pl: 'Przygotuj zapytanie i kontynuuj przez WhatsApp. Ta wersja nie sprawdza dostępności ani nie zapisuje rezerwacji; zespół potwierdzi szczegóły.',
};
