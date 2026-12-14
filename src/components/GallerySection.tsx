import React, { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Expand, Pause, Play, Ship, X } from 'lucide-react';
import { GALLERY_PHOTOS } from '../lib/catalog';
import { UI_TEXT } from '../lib/i18n';
import type { BrandMode, GalleryPhoto, LocaleCode } from '../lib/types';

interface GallerySectionProps {
  brand: BrandMode;
  locale: LocaleCode;
  activePhotoId: string | null;
  onSelectPhotoId: (photoId: string | null) => void;
  onOpenVesselDossier: (vesselId: string) => void;
  onReserveFromPhoto: (vesselId: string, photoBrand: BrandMode | 'both') => void;
}

export const GallerySection: React.FC<GallerySectionProps> = ({
  brand,
  locale,
  activePhotoId,
  onSelectPhotoId,
  onOpenVesselDossier,
  onReserveFromPhoto,
}) => {
  const [filter, setFilter] = useState<'all' | GalleryPhoto['category']>('all');
  const [slideshowPlaying, setSlideshowPlaying] = useState(false);
  const t = UI_TEXT[locale];
  const isDespedidas = brand === 'despedidas';

  const visiblePhotos =
    filter === 'all'
      ? GALLERY_PHOTOS
      : GALLERY_PHOTOS.filter((p) => p.category === filter);

  const activeIdx = activePhotoId
    ? GALLERY_PHOTOS.findIndex((p) => p.id === activePhotoId)
    : -1;
  const activePhoto = activeIdx >= 0 ? GALLERY_PHOTOS[activeIdx] : null;

  useEffect(() => {
    if (!activePhoto) {
      setSlideshowPlaying(false);
      return;
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') {
        const next = GALLERY_PHOTOS[(activeIdx + 1) % GALLERY_PHOTOS.length];
        onSelectPhotoId(next.id);
      } else if (e.key === 'ArrowLeft') {
        const prev =
          GALLERY_PHOTOS[(activeIdx - 1 + GALLERY_PHOTOS.length) % GALLERY_PHOTOS.length];
        onSelectPhotoId(prev.id);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activePhoto, activeIdx, onSelectPhotoId]);

  useEffect(() => {
    if (!activePhoto || !slideshowPlaying) return;
    const timer = window.setInterval(() => {
      const next = GALLERY_PHOTOS[(activeIdx + 1) % GALLERY_PHOTOS.length];
      onSelectPhotoId(next.id);
    }, 3600);
    return () => window.clearInterval(timer);
  }, [activePhoto, activeIdx, slideshowPlaying, onSelectPhotoId]);

  return (
    <section
      id="galeria"
      className={`scroll-mt-16 py-16 lg:py-24 ${isDespedidas ? 'bg-[#081C2A] text-white' : 'bg-[#F7F5EF] text-[#10232D]'}`}
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-10 flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <div>
            <p
              className={`text-xs font-medium tracking-wide ${
                isDespedidas ? 'text-[#64E7D7]' : 'text-[#087D91]'
              }`}
            >
              {t.galleryEyebrow}
            </p>
            <h2 className="mt-1 font-serif text-3xl font-bold sm:text-4xl">
              {t.galleryTitle}
            </h2>
          </div>

          <div
            role="tablist"
            aria-label={t.galleryTitle}
            className={`inline-flex flex-wrap gap-1 rounded-lg p-1 ${
              isDespedidas ? 'bg-white/10' : 'bg-black/5'
            }`}
          >
            {(
              [
                { id: 'all', label: t.galleryFilterAll },
                { id: 'vessels', label: t.galleryFilterVessels },
                { id: 'party', label: t.galleryFilterParty },
                { id: 'coves', label: t.galleryFilterCoves },
                { id: 'dining', label: t.galleryFilterDining },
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
                  className={`min-h-[38px] rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                    active
                      ? isDespedidas
                        ? 'bg-[#FF674D] text-white'
                        : 'bg-white text-[#10232D] shadow-sm'
                      : isDespedidas
                      ? 'text-white/75 hover:text-white'
                      : 'text-[#10232D]/70 hover:text-[#10232D]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Asymmetric Editorial Photo Mosaic */}
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {visiblePhotos.map((photo, idx) => {
            const isLead = idx === 0 && visiblePhotos.length >= 4;
            return (
              <figure
                key={photo.id}
                data-gsap-card
                className={`group relative overflow-hidden rounded-xl border ${
                  isDespedidas ? 'border-white/15 bg-[#04121C]' : 'border-[#10232D]/12 bg-white'
                } ${isLead ? 'sm:col-span-2 lg:col-span-2' : ''}`}
              >
                <div className={`relative ${isLead ? 'h-72 sm:h-88' : 'h-64 sm:h-72'} overflow-hidden`}>
                  <img
                    src={photo.src}
                    alt={photo.title[locale]}
                    loading="lazy"
                    decoding="async"
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />

                  <button
                    type="button"
                    aria-label={`${photo.title[locale]} — ${t.zoomImageAria}`}
                    onClick={() => onSelectPhotoId(photo.id)}
                    className="absolute right-4 top-4 inline-flex min-h-[38px] min-w-[38px] items-center justify-center rounded-lg bg-black/65 text-white hover:bg-black cursor-pointer"
                  >
                    <Expand className="h-4 w-4" />
                  </button>

                  <figcaption className="absolute bottom-4 left-5 right-5 text-white">
                    <h3 className="font-serif text-xl font-bold leading-snug">
                      {photo.title[locale]}
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-white/80">
                      {photo.caption[locale]}
                    </p>
                  </figcaption>
                </div>
              </figure>
            );
          })}
        </div>
      </div>

      {/* Fullscreen Keyboard-Accessible Lightbox with Slideshow & Filmstrip */}
      {activePhoto && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="lightbox-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) onSelectPhotoId(null);
          }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-sm"
        >
          <div className="relative w-full max-w-4xl overflow-hidden rounded-xl border border-white/15 bg-[#061C2B] text-white shadow-2xl">
            <div className="relative h-[48vh] min-h-[260px] overflow-hidden bg-black">
              <img
                src={activePhoto.src}
                alt={activePhoto.title[locale]}
                referrerPolicy="no-referrer"
                className={`h-full w-full object-cover ${
                  slideshowPlaying ? 'animate-[kenBurnsSlow_7s_ease-in-out_infinite]' : ''
                }`}
              />
              <div className="absolute right-4 top-4 flex items-center gap-2">
                <button
                  type="button"
                  aria-label={slideshowPlaying ? t.slideshowPause : t.slideshowPlay}
                  onClick={() => setSlideshowPlaying((p) => !p)}
                  className="inline-flex min-h-[42px] items-center gap-1.5 rounded-lg bg-black/75 px-3 text-xs font-semibold text-white hover:bg-black cursor-pointer"
                >
                  {slideshowPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                  <span>{slideshowPlaying ? t.slideshowPause : t.slideshowPlay}</span>
                </button>
                <button
                  type="button"
                  aria-label={t.closeGalleryAria}
                  onClick={() => onSelectPhotoId(null)}
                  className="inline-flex min-h-[42px] min-w-[42px] items-center justify-center rounded-lg bg-black/75 text-white hover:bg-black cursor-pointer"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <button
                type="button"
                aria-label={t.prevPhotoAria}
                onClick={() =>
                  onSelectPhotoId(
                    GALLERY_PHOTOS[(activeIdx - 1 + GALLERY_PHOTOS.length) % GALLERY_PHOTOS.length]
                      .id
                  )
                }
                className="absolute left-3 top-1/2 -translate-y-1/2 inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full bg-black/65 text-white hover:bg-black cursor-pointer"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
              <button
                type="button"
                aria-label={t.nextPhotoAria}
                onClick={() =>
                  onSelectPhotoId(
                    GALLERY_PHOTOS[(activeIdx + 1) % GALLERY_PHOTOS.length].id
                  )
                }
                className="absolute right-3 top-1/2 -translate-y-1/2 inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full bg-black/65 text-white hover:bg-black cursor-pointer"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
            </div>

            {/* Filmstrip Selector */}
            <div className="flex gap-2 overflow-x-auto border-b border-white/10 bg-[#04121C] px-4 py-2.5">
              {GALLERY_PHOTOS.map((thumb) => {
                const isSelected = thumb.id === activePhoto.id;
                return (
                  <button
                    key={thumb.id}
                    type="button"
                    aria-label={thumb.title[locale]}
                    onClick={() => onSelectPhotoId(thumb.id)}
                    className={`relative h-12 w-20 shrink-0 overflow-hidden rounded border transition-opacity cursor-pointer ${
                      isSelected
                        ? 'border-[#49C9C4] opacity-100'
                        : 'border-white/15 opacity-55 hover:opacity-90'
                    }`}
                  >
                    <img
                      src={thumb.src}
                      alt=""
                      loading="lazy"
                      decoding="async"
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover"
                    />
                  </button>
                );
              })}
            </div>

            <div className="flex flex-col justify-between gap-4 p-6 sm:flex-row sm:items-center">
              <div>
                <p className="font-mono text-xs text-[#49C9C4]">
                  {activeIdx + 1} / {GALLERY_PHOTOS.length} · {t.regionTag}
                </p>
                <h3 id="lightbox-title" className="mt-1 font-serif text-2xl font-bold">
                  {activePhoto.title[locale]}
                </h3>
                <p className="mt-1 text-sm text-white/80">{activePhoto.caption[locale]}</p>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    const vId = activePhoto.vesselId;
                    onSelectPhotoId(null);
                    onOpenVesselDossier(vId);
                  }}
                  className="min-h-[44px] inline-flex items-center gap-1.5 rounded-lg border border-white/25 px-4 py-2.5 text-xs font-semibold text-white hover:border-[#49C9C4] cursor-pointer"
                >
                  <Ship className="h-3.5 w-3.5 text-[#49C9C4]" />
                  <span>{t.btnDossier}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const vId = activePhoto.vesselId;
                    const b = activePhoto.brand;
                    onSelectPhotoId(null);
                    onReserveFromPhoto(vId, b);
                  }}
                  className="min-h-[44px] rounded-lg bg-[#D8C8AB] px-5 py-2.5 text-xs font-semibold text-[#061C2B] hover:bg-[#e5d8c0] cursor-pointer"
                >
                  {t.ctaConfigure}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
