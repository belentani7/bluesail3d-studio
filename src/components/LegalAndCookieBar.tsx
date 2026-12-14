import React, { useEffect, useState } from 'react';
import { Cookie, X } from 'lucide-react';
import { BOARDING_PORTS } from '../lib/catalog';
import { UI_TEXT } from '../lib/i18n';
import type { BrandMode, LocaleCode, SiteSettings } from '../lib/types';

interface LegalAndCookieBarProps {
  brand: BrandMode;
  locale: LocaleCode;
  settings: SiteSettings;
  onBannerVisibleChange?: (visible: boolean) => void;
}

type LegalTopic = 'aviso' | 'privacidad' | 'cookies' | 'seguridad' | 'normas' | null;

const CONSENT_STORAGE_KEY = 'cb_cookie_consent_v1';

export const LegalAndCookieBar: React.FC<LegalAndCookieBarProps> = ({
  brand,
  locale,
  settings,
  onBannerVisibleChange,
}) => {
  const t = UI_TEXT[locale];
  const isDespedidas = brand === 'despedidas';

  const [consentSaved, setConsentSaved] = useState(true);
  const [analyticsAllowed, setAnalyticsAllowed] = useState(false);
  const [prefsOpen, setPrefsOpen] = useState(false);
  const [legalTopic, setLegalTopic] = useState<LegalTopic>(null);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(CONSENT_STORAGE_KEY);
      if (!saved) {
        setConsentSaved(false);
        onBannerVisibleChange?.(true);
      } else {
        const parsed = JSON.parse(saved);
        setAnalyticsAllowed(Boolean(parsed.analytics));
        onBannerVisibleChange?.(false);
      }
    } catch {
      setConsentSaved(false);
      onBannerVisibleChange?.(true);
    }
  }, [onBannerVisibleChange]);

  useEffect(() => {
    if (!prefsOpen && !legalTopic) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setPrefsOpen(false);
        setLegalTopic(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [prefsOpen, legalTopic]);

  const persistConsent = (analytics: boolean) => {
    setAnalyticsAllowed(analytics);
    setConsentSaved(true);
    setPrefsOpen(false);
    onBannerVisibleChange?.(false);
    try {
      window.localStorage.setItem(
        CONSENT_STORAGE_KEY,
        JSON.stringify({ necessary: true, analytics, updatedAt: new Date().toISOString() })
      );
    } catch {
      // Ignore storage quota issues
    }
  };

  return (
    <>
      <footer
        className={`border-t border-white/10 py-14 text-white ${
          isDespedidas ? 'bg-[#05111A]' : 'bg-[#04121C]'
        }`}
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-10 md:grid-cols-3">
            <div>
              <h2 className="font-serif text-xl font-bold text-white">
                {isDespedidas ? t.brandDespedidas : t.brandCatamaran}
              </h2>
              <p className="mt-2.5 text-xs leading-relaxed text-white/75">{t.footerOpsDesc}</p>
              <p className="mt-2 text-xs text-white/60">
                {settings.seasonActive} · {settings.bookingProviderName}
              </p>
              <div className="mt-3 space-y-1 text-xs font-mono text-white/75">
                <p className="text-[#49C9C4]">{t.footerPhonesLabel}</p>
                <p className="flex flex-wrap gap-x-2">
                  <span>
                    Blanes:{' '}
                    <a
                      href={`tel:${settings.officePhoneBlanes.replace(/\s+/g, '')}`}
                      className="hover:text-[#49C9C4] hover:underline"
                    >
                      {settings.officePhoneBlanes}
                    </a>
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>
                    Lloret:{' '}
                    <a
                      href={`tel:${settings.officePhoneLloret.replace(/\s+/g, '')}`}
                      className="hover:text-[#49C9C4] hover:underline"
                    >
                      {settings.officePhoneLloret}
                    </a>
                  </span>
                </p>
                <p className="flex flex-wrap gap-x-2">
                  <span>
                    WhatsApp:{' '}
                    <a
                      href={`https://wa.me/${settings.whatsappNumber.replace(/\D/g, '')}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="hover:text-[#49C9C4] hover:underline"
                    >
                      {settings.whatsappNumber}
                    </a>
                  </span>
                  <span aria-hidden="true">·</span>
                  <a
                    href={`mailto:${settings.contactEmail}`}
                    className="hover:text-[#49C9C4] hover:underline"
                  >
                    {settings.contactEmail}
                  </a>
                </p>
              </div>
            </div>

            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-white/60">
                {t.verifiedPortsTitle}
              </h3>
              <p className="mt-2.5 text-xs text-white/70">{settings.officeAddress}</p>
              <ul className="mt-2.5 space-y-1.5 text-xs text-white/80">
                {BOARDING_PORTS.map((port) => (
                  <li key={port.id}>
                    {port.name} · <span className="text-white/60">{port.coordinates}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-white/60">
                {t.legalBarTitle}
              </h3>
              <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-xs text-white/80">
                <li>
                  <button
                    type="button"
                    onClick={() => setLegalTopic('aviso')}
                    className="hover:underline cursor-pointer"
                  >
                    {t.legalNoticeBtn}
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => setLegalTopic('privacidad')}
                    className="hover:underline cursor-pointer"
                  >
                    {t.legalPrivacyBtn}
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => setLegalTopic('cookies')}
                    className="hover:underline cursor-pointer"
                  >
                    {t.legalCookiesBtn}
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => setLegalTopic('seguridad')}
                    className="hover:underline cursor-pointer"
                  >
                    {t.legalSafetyBtn}
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => setLegalTopic('normas')}
                    className="hover:underline cursor-pointer"
                  >
                    {t.legalRulesBtn}
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => setPrefsOpen(true)}
                    className="inline-flex items-center gap-1 text-[#49C9C4] hover:underline cursor-pointer"
                  >
                    <Cookie className="h-3.5 w-3.5" />
                    <span>{t.manageCookiesBtn}</span>
                  </button>
                </li>
              </ul>
            </div>
          </div>

          <div className="mt-10 flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-6 text-xs text-white/55">
            <span>
              © {new Date().getFullYear()} catamaran-costabrava.com · despedidascostabrava.com
            </span>
            <span>{t.regionTag} · Girona</span>
          </div>
        </div>
      </footer>

      {/* Compact Non-Blocking RGPD/LOPDGDD Cookie Bar */}
      {!consentSaved && (
        <div
          role="region"
          aria-label={t.cookieRegionAria}
          className="no-print fixed bottom-0 left-0 right-0 z-40 border-t border-white/15 bg-[#04121C]/95 px-4 py-2 sm:py-3 text-white backdrop-blur-md"
        >
          <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-2 sm:flex-row sm:items-center sm:gap-3">
            <p className="text-[11px] sm:text-xs leading-snug text-white/85">{t.cookieText}</p>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => persistConsent(false)}
                className="min-h-[36px] rounded-lg border border-white/30 bg-white/10 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-white/20 cursor-pointer"
              >
                {t.cookieReject}
              </button>
              <button
                type="button"
                onClick={() => persistConsent(true)}
                className="min-h-[36px] rounded-lg bg-[#D8C8AB] px-3.5 py-1.5 text-xs font-semibold text-[#061C2B] hover:bg-[#e5d8c0] cursor-pointer"
              >
                {t.cookieAccept}
              </button>
              <button
                type="button"
                onClick={() => setPrefsOpen(true)}
                className="min-h-[36px] px-2.5 py-1.5 text-xs font-medium text-[#49C9C4] hover:underline cursor-pointer"
              >
                {t.cookiePrefs}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Cookie Preferences Modal */}
      {prefsOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="cookie-modal-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setPrefsOpen(false);
          }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
        >
          <div className="w-full max-w-lg rounded-xl border border-[#10232D]/15 bg-white p-6 text-[#10232D] shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#10232D]/10 pb-3">
              <h3 id="cookie-modal-title" className="font-serif text-xl font-bold">
                {t.cookiePrefsTitle}
              </h3>
              <button
                type="button"
                aria-label={t.proformaClose}
                onClick={() => setPrefsOpen(false)}
                className="inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-lg hover:bg-black/5 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 space-y-4 text-sm">
              <div className="flex items-start justify-between gap-4 rounded-lg bg-[#F7F5EF] p-3">
                <div>
                  <p className="font-semibold">{t.cookieEssentialTitle}</p>
                  <p className="text-xs text-[#10232D]/70">{t.cookieEssentialDesc}</p>
                </div>
                <span className="font-mono text-xs font-semibold text-[#087D91]">
                  {t.cookieAlwaysActive}
                </span>
              </div>

              <label className="flex items-start justify-between gap-4 rounded-lg border border-[#10232D]/15 p-3 cursor-pointer">
                <div>
                  <p className="font-semibold">{t.cookieAnalyticsTitle}</p>
                  <p className="text-xs text-[#10232D]/70">{t.cookieAnalyticsDesc}</p>
                </div>
                <input
                  type="checkbox"
                  checked={analyticsAllowed}
                  onChange={(e) => setAnalyticsAllowed(e.target.checked)}
                  className="mt-1 h-4 w-4 accent-[#087D91]"
                />
              </label>
            </div>

            <div className="mt-6 flex flex-wrap justify-end gap-2">
              <button
                type="button"
                onClick={() => persistConsent(false)}
                className="min-h-[40px] rounded-lg border border-[#10232D]/20 px-4 py-2 text-xs font-semibold cursor-pointer"
              >
                {t.cookieReject}
              </button>
              <button
                type="button"
                onClick={() => persistConsent(analyticsAllowed)}
                className="min-h-[40px] rounded-lg bg-[#061C2B] px-4 py-2 text-xs font-semibold text-white cursor-pointer"
              >
                {t.cookieSaveBtn}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Legal & Maritime Policy Modal */}
      {legalTopic && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="legal-modal-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setLegalTopic(null);
          }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
        >
          <div className="max-h-[85vh] w-full max-w-xl overflow-y-auto rounded-xl border border-[#10232D]/15 bg-white p-6 text-[#10232D] shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#10232D]/10 pb-3">
              <h3 id="legal-modal-title" className="font-serif text-2xl font-bold">
                {legalTopic === 'aviso' && t.legalNoticeBtn}
                {legalTopic === 'privacidad' && t.legalPrivacyBtn}
                {legalTopic === 'cookies' && t.legalCookiesBtn}
                {legalTopic === 'seguridad' && t.legalSafetyBtn}
                {legalTopic === 'normas' && t.legalRulesBtn}
              </h3>
              <button
                type="button"
                aria-label={t.proformaClose}
                onClick={() => setLegalTopic(null)}
                className="inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-lg hover:bg-black/5 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 space-y-3 text-sm leading-relaxed text-[#10232D]/85">
              {legalTopic === 'aviso' && (
                <>
                  <p>{t.legalAvisoBody1}</p>
                  <p>{t.legalAvisoBody2}</p>
                </>
              )}
              {legalTopic === 'privacidad' && (
                <>
                  <p>{t.legalPrivBody1}</p>
                  <p>{t.legalPrivBody2}</p>
                </>
              )}
              {legalTopic === 'cookies' && <p>{t.legalCookiesBody}</p>}
              {legalTopic === 'seguridad' && (
                <>
                  <p>{t.legalSafetyBody1}</p>
                  <p>{t.legalSafetyBody2}</p>
                </>
              )}
              {legalTopic === 'normas' && <p>{t.legalRulesBody}</p>}
            </div>
          </div>
        </div>
      )}
    </>
  );
};
