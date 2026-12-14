import React, { useEffect, useState } from 'react';
import { Check, Code2, Copy, Download, FileText, Plus, Save, Search, Wrench, X } from 'lucide-react';
import { AUDIT_BENCHMARK_ITEMS } from '../lib/catalog';
import { formatLocalizedCurrency } from '../lib/i18n';
import type {
  BookingRecord,
  LocaleCode,
  SiteSettings,
  Vessel,
  VesselStatus,
} from '../lib/types';

interface OperationsPortalModalProps {
  open: boolean;
  locale: LocaleCode;
  vessels: Vessel[];
  bookings: BookingRecord[];
  settings: SiteSettings;
  onClose: () => void;
  onRefreshState: () => Promise<void>;
  onOpenProforma: (booking: BookingRecord) => void;
}

export const OperationsPortalModal: React.FC<OperationsPortalModalProps> = ({
  open,
  locale,
  vessels,
  bookings,
  settings,
  onClose,
  onRefreshState,
  onOpenProforma,
}) => {
  const [tab, setTab] = useState<'bookings' | 'fleet' | 'audit'>('bookings');
  const [query, setQuery] = useState('');
  const [draftSettings, setDraftSettings] = useState<SiteSettings>(settings);
  const [savingMsg, setSavingMsg] = useState<string | null>(null);
  const [isBusy, setIsBusy] = useState(false);
  const [embedProvider, setEmbedProvider] = useState<'fareharbor' | 'helisocode'>('fareharbor');
  const [embedAccount, setEmbedAccount] = useState('catamaranlloret');
  const [embedItemId, setEmbedItemId] = useState('935351');
  const [copiedEmbed, setCopiedEmbed] = useState(false);

  useEffect(() => {
    if (open) {
      setDraftSettings(settings);
      setSavingMsg(null);
    }
  }, [open, settings]);

  if (!open) return null;

  const filteredBookings = bookings.filter((b) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (
      b.id.toLowerCase().includes(q) ||
      b.clientName.toLowerCase().includes(q) ||
      b.clientEmail.toLowerCase().includes(q) ||
      b.vesselName.toLowerCase().includes(q)
    );
  });

  const handleToggleVessel = async (vesselId: string, current: VesselStatus) => {
    if (isBusy) return;
    const nextStatus: VesselStatus = current === 'available' ? 'maintenance' : 'available';
    setSavingMsg(null);
    setIsBusy(true);
    try {
      const res = await fetch(`/api/fleet/${vesselId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: nextStatus }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setSavingMsg(data.error || 'No se pudo actualizar el estado de la embarcación.');
        return;
      }
      await onRefreshState();
      setSavingMsg(`Estado de ${vesselId} actualizado a ${nextStatus}.`);
    } catch {
      setSavingMsg('Error de red al actualizar la disponibilidad de la flota.');
    } finally {
      setIsBusy(false);
    }
  };

  const handleBookingPatch = async (
    id: string,
    patch: { status?: BookingRecord['status']; adults?: number }
  ) => {
    if (isBusy) return;
    setSavingMsg(null);
    setIsBusy(true);
    try {
      const res = await fetch(`/api/bookings/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(patch),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setSavingMsg(data.error || 'No se pudo actualizar la reserva.');
        return;
      }
      await onRefreshState();
    } catch {
      setSavingMsg('Error de red al actualizar la reserva.');
    } finally {
      setIsBusy(false);
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isBusy) return;
    setSavingMsg(null);
    setIsBusy(true);
    try {
      const res = await fetch('/api/settings', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(draftSettings),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setSavingMsg(data.error || 'No se pudo guardar la configuración.');
        return;
      }
      await onRefreshState();
      setSavingMsg('Tarifas y parámetros CMS guardados en vivo.');
    } catch {
      setSavingMsg('Error de red al guardar la configuración.');
    } finally {
      setIsBusy(false);
    }
  };

  const escapeCsvCell = (raw: string | number): string => {
    let value = String(raw ?? '');
    // Neutralize spreadsheet formula triggers (=, +, -, @, tab, CR)
    if (/^[=+\-@\t\r]/.test(value)) {
      value = `'${value}`;
    }
    return `"${value.replace(/"/g, '""')}"`;
  };

  const handleExportCsv = () => {
    const headers = [
      'ID',
      'Marca',
      'Tipo',
      'Estado',
      'Embarcacion',
      'Puerto',
      'Fecha',
      'Franja',
      'Pasajeros',
      'TotalEUR',
      'Cliente',
      'Email',
    ];
    const rows = bookings.map((b) => [
      b.id,
      b.brand,
      b.bookingKind,
      b.status,
      b.vesselName,
      b.portName,
      b.date,
      b.timeSlot,
      String(b.totalGuests),
      b.totalEstimate.toFixed(2),
      b.clientName,
      b.clientEmail,
    ]);
    const csv = [
      headers.map(escapeCsvCell).join(','),
      ...rows.map((r) => r.map(escapeCsvCell).join(',')),
    ].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `reservas-costabrava-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const safeEmbedAccount = embedAccount.replace(/[^a-zA-Z0-9_-]/g, '') || 'catamaranlloret';
  const safeEmbedItemId = embedItemId.replace(/[^a-zA-Z0-9_-]/g, '') || '935351';

  const generatedEmbedCode =
    embedProvider === 'fareharbor'
      ? `<!-- FareHarbor Lightframe Embed (Costa Brava 2026) -->\n<a href="https://fareharbor.com/embeds/book/${safeEmbedAccount}/items/${safeEmbedItemId}/?full-items=yes&flow=no"\n   onclick="return !(window.FH && FH.open({ shortname: '${safeEmbedAccount}', fallback: 'simple', fullItems: 'yes', view: { item: '${safeEmbedItemId}' } }));"\n   class="btn-reservar-oficial">Reservar Ahora</a>\n<script src="https://fareharbor.com/embeds/api/v1/?autolightframe=yes" async></script>`
      : `<!-- Helisocode.io Motor de Reservas Embed -->\n<button type="button" data-helisocode-item="${safeEmbedItemId}" data-helisocode-org="${safeEmbedAccount}" class="btn-reservar-oficial">\n  Reservar Excursión\n</button>\n<script src="https://helisocode.io/embed/widget.js" data-org="${safeEmbedAccount}" async></script>`;

  const handleCopyEmbed = async () => {
    try {
      await navigator.clipboard.writeText(generatedEmbedCode);
      setCopiedEmbed(true);
      window.setTimeout(() => setCopiedEmbed(false), 2500);
    } catch {
      // Fallback ignored in headless environments
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="ops-title"
      aria-busy={isBusy}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
    >
      <div className="max-h-[90vh] w-full max-w-5xl overflow-y-auto rounded-xl border border-[#10232D]/15 bg-white text-[#10232D] shadow-2xl">
        {/* Header */}
        <div className="sticky top-0 z-10 flex items-center justify-between gap-4 border-b border-[#10232D]/10 bg-white px-6 py-4">
          <div>
            <p className="text-xs font-mono uppercase tracking-wider text-[#087D91]">
              Operaciones Portuarias & CMS Comercial
            </p>
            <h2 id="ops-title" className="font-serif text-2xl font-bold">
              Portal de Reservas, Flota, Auditoría y Embed
            </h2>
          </div>

          <button
            type="button"
            aria-label="Cerrar panel de gestión"
            onClick={onClose}
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-[#10232D]/15 text-[#10232D] hover:bg-black/5 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#10232D]/10 bg-[#F7F5EF] px-6 py-3">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setTab('bookings')}
              className={`min-h-[40px] rounded-lg px-4 py-1.5 text-xs font-semibold cursor-pointer ${
                tab === 'bookings' ? 'bg-[#061C2B] text-white' : 'bg-white text-[#10232D]'
              }`}
            >
              Mis Reservas y Solicitudes ({bookings.length})
            </button>
            <button
              type="button"
              onClick={() => {
                setDraftSettings(settings);
                setTab('fleet');
              }}
              className={`min-h-[40px] rounded-lg px-4 py-1.5 text-xs font-semibold cursor-pointer ${
                tab === 'fleet' ? 'bg-[#061C2B] text-white' : 'bg-white text-[#10232D]'
              }`}
            >
              Gestión de Flota y CMS
            </button>
            <button
              type="button"
              onClick={() => setTab('audit')}
              className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-lg px-4 py-1.5 text-xs font-semibold cursor-pointer ${
                tab === 'audit' ? 'bg-[#061C2B] text-white' : 'bg-white text-[#10232D]'
              }`}
            >
              <Code2 className="h-3.5 w-3.5" />
              <span>Auditoría & Embed</span>
            </button>
          </div>

          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[#10232D]/20 bg-white px-3 py-1.5 text-xs font-semibold text-[#10232D] hover:bg-black/5 cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Exportar CSV</span>
          </button>
        </div>

        <div className="p-6">
          {savingMsg && (
            <div className="mb-4 rounded-lg border border-[#087D91]/30 bg-[#087D91]/10 px-4 py-2.5 text-xs font-medium text-[#061C2B]">
              {savingMsg}
            </div>
          )}

          {tab === 'bookings' && (
            <div className="space-y-4">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#10232D]/50" />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Buscar por código (ej. CB-2026-4108), titular, email o catamarán..."
                  className="min-h-[44px] w-full rounded-lg border border-[#10232D]/20 pl-10 pr-4 text-sm focus:border-[#087D91] focus:outline-none"
                />
              </div>

              {filteredBookings.length === 0 ? (
                <p className="py-8 text-center text-sm text-[#10232D]/70">
                  No se encontraron reservas que coincidan con tu búsqueda.
                </p>
              ) : (
                <div className="space-y-3">
                  {filteredBookings.map((b) => (
                    <div
                      key={b.id}
                      className="flex flex-col justify-between gap-4 rounded-xl border border-[#10232D]/12 bg-[#F7F5EF]/50 p-4 sm:flex-row sm:items-center"
                    >
                      <div>
                        <div className="flex flex-wrap items-center gap-2 text-xs font-mono">
                          <strong className="text-sm text-[#061C2B]">{b.id}</strong>
                          <span className="text-[#10232D]/60">· {b.status}</span>
                          <span className="text-[#10232D]/60">
                            · {b.date} ({b.timeSlot})
                          </span>
                        </div>
                        <p className="mt-1 text-sm font-semibold">
                          {b.vesselName} — {b.portName} ({b.totalGuests} pax)
                        </p>
                        <p className="text-xs text-[#10232D]/75">
                          {b.clientName} · {b.clientEmail} ·{' '}
                          <strong className="font-mono tabular-nums">
                            {formatLocalizedCurrency(b.totalEstimate, locale)}
                          </strong>
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onOpenProforma(b)}
                          className="inline-flex min-h-[38px] items-center gap-1 rounded-lg border border-[#10232D]/20 bg-white px-3 py-1.5 text-xs font-semibold hover:bg-black/5 cursor-pointer"
                        >
                          <FileText className="h-3.5 w-3.5" />
                          <span>Proforma</span>
                        </button>

                        {b.status !== 'cancelled' && (
                          <>
                            {b.status === 'pending_review' && (
                              <button
                                type="button"
                                onClick={() =>
                                  handleBookingPatch(b.id, { status: 'confirmed' })
                                }
                                className="inline-flex min-h-[38px] items-center gap-1 rounded-lg bg-[#087D91] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#066373] cursor-pointer"
                              >
                                <Check className="h-3.5 w-3.5" />
                                <span>Confirmar</span>
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() =>
                                handleBookingPatch(b.id, { adults: b.adults + 1 })
                              }
                              className="inline-flex min-h-[38px] items-center gap-1 rounded-lg border border-[#10232D]/20 bg-white px-3 py-1.5 text-xs font-semibold hover:bg-black/5 cursor-pointer"
                            >
                              <Plus className="h-3.5 w-3.5" />
                              <span>+1 Adulto</span>
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                handleBookingPatch(b.id, { status: 'cancelled' })
                              }
                              className="min-h-[38px] rounded-lg border border-[#FF674D]/40 bg-white px-3 py-1.5 text-xs font-semibold text-[#FF674D] hover:bg-[#FF674D]/10 cursor-pointer"
                            >
                              Cancelar
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {tab === 'fleet' && (
            <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
              {/* Fleet Availability Toggles */}
              <div>
                <h3 className="mb-3 font-serif text-xl font-bold">
                  Disponibilidad de Flota en Vivo
                </h3>
                <div className="space-y-3">
                  {vessels.map((v) => {
                    const isAvail = v.status === 'available';
                    return (
                      <div
                        key={v.id}
                        className="flex items-center justify-between gap-3 rounded-xl border border-[#10232D]/12 bg-[#F7F5EF]/60 p-4"
                      >
                        <div>
                          <p className="text-sm font-semibold">{v.name}</p>
                          <p className="font-mono text-xs text-[#10232D]/70">
                            {v.maxGuests} pax · Estado: {v.status}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleToggleVessel(v.id, v.status)}
                          className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold cursor-pointer ${
                            isAvail
                              ? 'border border-[#FF674D]/50 bg-white text-[#FF674D] hover:bg-[#FF674D]/10'
                              : 'bg-[#087D91] text-white hover:bg-[#066373]'
                          }`}
                        >
                          <Wrench className="h-3.5 w-3.5" />
                          <span>
                            {isAvail ? 'Poner en mantenimiento' : 'Activar operativo'}
                          </span>
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Commercial CMS Editor */}
              <form onSubmit={handleSaveSettings} className="space-y-4">
                <h3 className="font-serif text-xl font-bold">
                  CMS Tarifas, WhatsApp y Motor Oficial
                </h3>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="cms-adult" className="mb-1 block text-xs font-medium">
                      Tarifa Compartida Adulto (€)
                    </label>
                    <input
                      id="cms-adult"
                      type="number"
                      min={20}
                      max={250}
                      value={draftSettings.sharedAdultFare}
                      onChange={(e) =>
                        setDraftSettings({
                          ...draftSettings,
                          sharedAdultFare: Number(e.target.value) || 50,
                        })
                      }
                      className="min-h-[42px] w-full rounded-lg border border-[#10232D]/20 px-3 text-sm font-mono tabular-nums"
                    />
                  </div>
                  <div>
                    <label htmlFor="cms-minor" className="mb-1 block text-xs font-medium">
                      Tarifa Compartida Menor (€)
                    </label>
                    <input
                      id="cms-minor"
                      type="number"
                      min={10}
                      max={200}
                      value={draftSettings.sharedMinorFare}
                      onChange={(e) =>
                        setDraftSettings({
                          ...draftSettings,
                          sharedMinorFare: Number(e.target.value) || 35,
                        })
                      }
                      className="min-h-[42px] w-full rounded-lg border border-[#10232D]/20 px-3 text-sm font-mono tabular-nums"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="cms-wa" className="mb-1 block text-xs font-medium">
                    Teléfono WhatsApp Coordinación
                  </label>
                  <input
                    id="cms-wa"
                    type="text"
                    value={draftSettings.whatsappNumber}
                    onChange={(e) =>
                      setDraftSettings({ ...draftSettings, whatsappNumber: e.target.value })
                    }
                    className="min-h-[42px] w-full rounded-lg border border-[#10232D]/20 px-3 text-sm font-mono"
                  />
                </div>

                <div>
                  <label htmlFor="cms-engine" className="mb-1 block text-xs font-medium">
                    URL Motor de Reservas ({draftSettings.bookingProviderName})
                  </label>
                  <input
                    id="cms-engine"
                    type="url"
                    value={draftSettings.officialBookingEngineUrl}
                    onChange={(e) =>
                      setDraftSettings({
                        ...draftSettings,
                        officialBookingEngineUrl: e.target.value,
                      })
                    }
                    className="min-h-[42px] w-full rounded-lg border border-[#10232D]/20 px-3 text-sm font-mono"
                  />
                </div>

                <div>
                  <label htmlFor="cms-advisory" className="mb-1 block text-xs font-medium">
                    Aviso Meteorológico / Portuario
                  </label>
                  <textarea
                    id="cms-advisory"
                    rows={2}
                    value={draftSettings.weatherAdvisory}
                    onChange={(e) =>
                      setDraftSettings({ ...draftSettings, weatherAdvisory: e.target.value })
                    }
                    className="w-full rounded-lg border border-[#10232D]/20 p-3 text-xs"
                  />
                </div>

                <button
                  type="submit"
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#061C2B] px-5 py-2 text-xs font-semibold text-white hover:bg-[#087D91] cursor-pointer"
                >
                  <Save className="h-4 w-4" />
                  <span>Guardar Configuración en Vivo</span>
                </button>
              </form>
            </div>
          )}

          {tab === 'audit' && (
            <div className="space-y-8">
              {/* Comparative Audit Matrix */}
              <div>
                <h3 className="font-serif text-xl font-bold text-[#10232D]">
                  Auditoría Técnica & Comparativa Competitiva (Refit 2026)
                </h3>
                <p className="mt-1 text-xs text-[#10232D]/70">
                  Comparativa frente a las webs anteriores en PHP/WordPress y propuestas genéricas de agencia.
                </p>

                <div className="mt-4 overflow-hidden rounded-xl border border-[#10232D]/12">
                  <table className="w-full border-collapse text-left text-xs">
                    <thead>
                      <tr className="border-b border-[#10232D]/12 bg-[#F7F5EF] font-semibold text-[#10232D]">
                        <th className="p-3.5">Área Evaluada</th>
                        <th className="p-3.5 text-[#10232D]/70">Web Legada (PHP / WP)</th>
                        <th className="p-3.5 text-[#087D91]">Nueva Plataforma Web 3D Interactiva</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#10232D]/10">
                      {AUDIT_BENCHMARK_ITEMS.map((row) => (
                        <tr key={row.area} className="align-top">
                          <td className="p-3.5 font-semibold text-[#10232D]">{row.area}</td>
                          <td className="p-3.5 text-[#10232D]/65">{row.legacyStatus}</td>
                          <td className="p-3.5 font-medium text-[#061C2B]">{row.upgradeStatus}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* FareHarbor / Helisocode Embed Snippet Generator */}
              <div className="rounded-xl border border-[#10232D]/12 bg-[#F7F5EF]/70 p-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="font-serif text-lg font-bold text-[#10232D]">
                      Generador de Snippet Embed (FareHarbor / Helisocode)
                    </h3>
                    <p className="text-xs text-[#10232D]/70">
                      Sustituye el antiguo motor Mr Plan incrustando el botón de reserva directa con el nuevo proveedor.
                    </p>
                  </div>

                  <div className="inline-flex rounded-lg border border-[#10232D]/15 bg-white p-1">
                    <button
                      type="button"
                      onClick={() => setEmbedProvider('fareharbor')}
                      className={`min-h-[34px] rounded-md px-3 text-xs font-semibold cursor-pointer ${
                        embedProvider === 'fareharbor'
                          ? 'bg-[#061C2B] text-white'
                          : 'text-[#10232D]/75'
                      }`}
                    >
                      FareHarbor
                    </button>
                    <button
                      type="button"
                      onClick={() => setEmbedProvider('helisocode')}
                      className={`min-h-[34px] rounded-md px-3 text-xs font-semibold cursor-pointer ${
                        embedProvider === 'helisocode'
                          ? 'bg-[#061C2B] text-white'
                          : 'text-[#10232D]/75'
                      }`}
                    >
                      Helisocode.io
                    </button>
                  </div>
                </div>

                <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label htmlFor="emb-acc" className="mb-1 block text-xs font-medium">
                      Shortname / Organización ({embedProvider})
                    </label>
                    <input
                      id="emb-acc"
                      type="text"
                      value={embedAccount}
                      onChange={(e) => setEmbedAccount(e.target.value)}
                      className="min-h-[40px] w-full rounded-lg border border-[#10232D]/20 bg-white px-3 text-xs font-mono"
                    />
                  </div>
                  <div>
                    <label htmlFor="emb-item" className="mb-1 block text-xs font-medium">
                      ID de Producto / Excursión
                    </label>
                    <input
                      id="emb-item"
                      type="text"
                      value={embedItemId}
                      onChange={(e) => setEmbedItemId(e.target.value)}
                      className="min-h-[40px] w-full rounded-lg border border-[#10232D]/20 bg-white px-3 text-xs font-mono"
                    />
                  </div>
                </div>

                <div className="mt-4 overflow-x-auto rounded-lg bg-[#061C2B] p-4 font-mono text-xs text-[#64E7D7]">
                  <pre className="whitespace-pre-wrap break-all">{generatedEmbedCode}</pre>
                </div>

                <div className="mt-3 flex justify-end">
                  <button
                    type="button"
                    onClick={handleCopyEmbed}
                    className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-[#061C2B] px-4 py-2 text-xs font-semibold text-white hover:bg-[#087D91] cursor-pointer"
                  >
                    {copiedEmbed ? <Check className="h-4 w-4 text-[#49C9C4]" /> : <Copy className="h-4 w-4" />}
                    <span>{copiedEmbed ? 'Snippet copiado' : 'Copiar código HTML + Script'}</span>
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

