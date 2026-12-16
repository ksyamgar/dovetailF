'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import Image from 'next/image';
import {
  ProjectMediaItem,
  MediaCategory,
  GalleryLayoutStyle,
  GalleryGroupingMode,
  GalleryCategoryGroup,
} from '@/types/project';

interface ProjectGalleryProps {
  images: string[];
  mediaItems?: ProjectMediaItem[];
  projectName: string;
  categoryOrder?: MediaCategory[];
  galleryStyle?: GalleryLayoutStyle;
  groupingMode?: GalleryGroupingMode;
  galleryGroups?: GalleryCategoryGroup[];
}

const CATEGORY_LABELS: Record<MediaCategory, string> = {
  hero: 'Hero Image',
  real: 'Real / Built Photo',
  render: '3D Render',
  drawing: 'Architectural Drawing / Plan',
  '3d_model': '3D Model Snapshot',
  old_site: 'Old Site / Archive Photo',
  diagram: 'Diagram / Analysis',
};

const CATEGORY_ORDER: MediaCategory[] = [
  'hero',
  'real',
  'render',
  'drawing',
  '3d_model',
  'old_site',
  'diagram',
];

export const ProjectGallery: React.FC<ProjectGalleryProps> = ({
  images,
  mediaItems,
  projectName,
  categoryOrder,
  galleryStyle = 'justified',
  groupingMode = 'by_category',
  galleryGroups = [],
}) => {
  const [selectedCategory, setSelectedCategory] = useState<'ALL' | MediaCategory>('ALL');
  const [aspectRatios, setAspectRatios] = useState<Record<string, number>>({});
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  const allFrames = useMemo<ProjectMediaItem[]>(() => {
    if (mediaItems && mediaItems.length > 0) {
      return mediaItems.filter((m) => Boolean(m.url));
    }
    return (images || []).map((url, idx) => ({
      id: `img-${idx}`,
      url,
      caption: '',
      category: idx === 0 ? 'hero' : 'real',
    }));
  }, [images, mediaItems]);

  const categoryCounts = useMemo(() => {
    const counts: Partial<Record<MediaCategory, number>> = {};
    for (const f of allFrames) {
      const cat = f.category || 'real';
      counts[cat] = (counts[cat] || 0) + 1;
    }
    return counts;
  }, [allFrames]);

  const effectiveCategoryOrder = useMemo(() => {
    const base = categoryOrder && categoryOrder.length > 0 ? categoryOrder : CATEGORY_ORDER;
    return Array.from(new Set([...base, ...CATEGORY_ORDER]));
  }, [categoryOrder]);

  const availableCategories = useMemo(
    () => effectiveCategoryOrder.filter((cat) => (categoryCounts[cat] || 0) > 0),
    [effectiveCategoryOrder, categoryCounts]
  );

  const visibleFrames = useMemo(() => {
    if (selectedCategory === 'ALL') return allFrames;
    return allFrames.filter((f) => (f.category || 'real') === selectedCategory);
  }, [allFrames, selectedCategory]);

  const handleImageLoad = (key: string, width: number, height: number) => {
    if (width && height) {
      const ratio = width / height;
      setAspectRatios((prev) => (prev[key] === ratio ? prev : { ...prev, [key]: ratio }));
    }
  };

  const openLightbox = (index: number) => setLightboxIndex(index);
  const closeLightbox = () => setLightboxIndex(null);

  const nextImage = useCallback(() => {
    if (lightboxIndex === null || visibleFrames.length === 0) return;
    setLightboxIndex((prev) => (prev! + 1) % visibleFrames.length);
  }, [lightboxIndex, visibleFrames.length]);

  const prevImage = useCallback(() => {
    if (lightboxIndex === null || visibleFrames.length === 0) return;
    setLightboxIndex((prev) => (prev! - 1 + visibleFrames.length) % visibleFrames.length);
  }, [lightboxIndex, visibleFrames.length]);

  useEffect(() => {
    if (lightboxIndex === null) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeLightbox();
      if (e.key === 'ArrowRight') nextImage();
      if (e.key === 'ArrowLeft') prevImage();
    };

    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [lightboxIndex, nextImage, prevImage]);

  if (allFrames.length === 0) return null;

  const activeLightboxFrame = lightboxIndex !== null ? visibleFrames[lightboxIndex] : null;

  return (
    <section className="project-gallery-section">
      <div className="project-gallery-header-row">
        <h2 className="project-gallery-heading">
          PROJECT GALLERY &amp; FIELD DOCUMENTATION
        </h2>
        <span className="project-gallery-count">
          {visibleFrames.length} ARCHIVAL FRAMES
        </span>
      </div>

      {/* Category Filter Pills */}
      {availableCategories.length > 0 && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginBottom: '24px' }}>
          <button
            type="button"
            onClick={() => {
              setSelectedCategory('ALL');
              setLightboxIndex(null);
            }}
            style={{
              padding: '7px 14px',
              fontFamily: 'var(--mono)',
              fontSize: '10px',
              letterSpacing: '0.1em',
              textTransform: 'uppercase',
              border: '1px solid var(--line)',
              background: selectedCategory === 'ALL' ? '#111' : '#fff',
              color: selectedCategory === 'ALL' ? '#fff' : 'var(--fg)',
              cursor: 'pointer',
            }}
          >
            ALL ({allFrames.length})
          </button>
          {availableCategories.map((cat) => {
            const active = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => {
                  setSelectedCategory(active ? 'ALL' : cat);
                  setLightboxIndex(null);
                }}
                style={{
                  padding: '7px 14px',
                  fontFamily: 'var(--mono)',
                  fontSize: '10px',
                  letterSpacing: '0.1em',
                  textTransform: 'uppercase',
                  border: '1px solid var(--line)',
                  background: active ? '#111' : '#fff',
                  color: active ? '#fff' : 'var(--fg)',
                  cursor: 'pointer',
                }}
              >
                {CATEGORY_LABELS[cat]} ({categoryCounts[cat]})
              </button>
            );
          })}
        </div>
      )}

      {/* Categorized / Merged Gallery Sections */}
      {(() => {
        const sections: { key: string; title?: string; frames: ProjectMediaItem[] }[] = [];

        if (selectedCategory !== 'ALL') {
          sections.push({
            key: selectedCategory,
            title: CATEGORY_LABELS[selectedCategory],
            frames: visibleFrames,
          });
        } else if (groupingMode === 'merged_all') {
          // Order frames according to effectiveCategoryOrder in one unified gallery
          const ordered = effectiveCategoryOrder.flatMap((c) =>
            visibleFrames.filter((f) => (f.category || 'real') === c)
          );
          sections.push({
            key: 'merged-all',
            frames: ordered,
          });
        } else if (groupingMode === 'custom_groups' && galleryGroups.length > 0) {
          const assignedCats = new Set<MediaCategory>();
          for (const grp of galleryGroups) {
            const grpFrames = grp.categories.flatMap((c) => {
              assignedCats.add(c);
              return visibleFrames.filter((f) => (f.category || 'real') === c);
            });
            if (grpFrames.length > 0) {
              sections.push({ key: grp.id, title: grp.title, frames: grpFrames });
            }
          }
          const leftover = visibleFrames.filter((f) => !assignedCats.has(f.category || 'real'));
          if (leftover.length > 0) {
            sections.push({ key: 'other-docs', title: 'Additional Documentation', frames: leftover });
          }
        } else {
          for (const cat of availableCategories) {
            const catFrames = visibleFrames.filter((f) => (f.category || 'real') === cat);
            if (catFrames.length > 0) {
              sections.push({ key: cat, title: CATEGORY_LABELS[cat], frames: catFrames });
            }
          }
        }

        return sections.map((sec) => {
          const catFrames = sec.frames;
          if (catFrames.length === 0) return null;

          return (
            <div key={sec.key} style={{ marginBottom: '44px' }}>
              {sec.title && (
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'baseline',
                    borderBottom: '1px solid var(--line)',
                    paddingBottom: '10px',
                    marginBottom: '18px',
                  }}
                >
                  <h3 style={{ fontFamily: 'var(--serif)', fontSize: '24px', fontWeight: 400, margin: 0 }}>
                    {sec.title}
                  </h3>
                  <span style={{ fontFamily: 'var(--mono)', fontSize: '10px', letterSpacing: '0.12em', color: 'var(--muted)' }}>
                    {catFrames.length} {catFrames.length === 1 ? 'PLATE' : 'PLATES'}
                  </span>
                </div>
              )}

              {galleryStyle === 'justified' ? (
                <div className="project-gallery-justified-wrap">
                  {catFrames.map((frame, localIdx) => {
                    const globalIdx = visibleFrames.indexOf(frame);
                    const ratio = aspectRatios[frame.url] || 1.4;
                    const targetHeight = 280;
                    const flexBasis = Math.round(ratio * targetHeight);
                    const flexGrow = Math.round(ratio * 100);
                    const frameCatLabel = CATEGORY_LABELS[frame.category || 'real'];

                    return (
                      <div
                        key={`${frame.id}-${localIdx}`}
                        className="project-gallery-item"
                        style={{
                          flexGrow: flexGrow,
                          flexBasis: `${flexBasis}px`,
                          aspectRatio: `${ratio}`,
                        }}
                        onClick={() => openLightbox(globalIdx >= 0 ? globalIdx : 0)}
                        role="button"
                        tabIndex={0}
                        aria-label={`View ${frameCatLabel} ${localIdx + 1} of ${projectName}`}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            openLightbox(globalIdx >= 0 ? globalIdx : 0);
                          }
                        }}
                      >
                        <Image
                          src={frame.url}
                          alt={frame.caption || `${projectName} — ${frameCatLabel} ${localIdx + 1}`}
                          width={800}
                          height={550}
                          loading="lazy"
                          className="project-gallery-img"
                          onLoadingComplete={(e) => {
                            handleImageLoad(frame.url, e.naturalWidth, e.naturalHeight);
                          }}
                        />

                        <div className="project-gallery-item-overlay">
                          <span className="gallery-item-index">
                            {String(localIdx + 1).padStart(2, '0')} · {frameCatLabel.toUpperCase()}
                          </span>
                          <span className="gallery-item-expand-btn">
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                              <polyline points="15 3 21 3 21 9" />
                              <polyline points="9 21 3 21 3 15" />
                              <line x1="21" y1="3" x2="14" y2="10" />
                              <line x1="3" y1="21" x2="10" y2="14" />
                            </svg>
                          </span>
                        </div>
                      </div>
                    );
                  })}

                  <div className="project-gallery-last-row-spacer" aria-hidden="true" />
                </div>
              ) : (
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns:
                      galleryStyle === 'grid-2'
                        ? 'repeat(auto-fill, minmax(420px, 1fr))'
                        : galleryStyle === 'boxes-compact'
                        ? 'repeat(auto-fill, minmax(220px, 1fr))'
                        : 'repeat(auto-fill, minmax(300px, 1fr))',
                    gap: '16px',
                  }}
                >
                  {catFrames.map((frame, localIdx) => {
                    const globalIdx = visibleFrames.indexOf(frame);
                    const frameCatLabel = CATEGORY_LABELS[frame.category || 'real'];
                    return (
                      <div
                        key={`${frame.id}-${localIdx}`}
                        className="project-gallery-item"
                        style={{
                          aspectRatio: galleryStyle === 'grid-2' ? '16 / 10' : '4 / 3',
                          width: '100%',
                          flex: 'none',
                        }}
                        onClick={() => openLightbox(globalIdx >= 0 ? globalIdx : 0)}
                        role="button"
                        tabIndex={0}
                        aria-label={`View ${frameCatLabel} ${localIdx + 1} of ${projectName}`}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            openLightbox(globalIdx >= 0 ? globalIdx : 0);
                          }
                        }}
                      >
                        <Image
                          src={frame.url}
                          alt={frame.caption || `${projectName} — ${frameCatLabel} ${localIdx + 1}`}
                          width={800}
                          height={550}
                          loading="lazy"
                          className="project-gallery-img"
                        />
                        <div className="project-gallery-item-overlay">
                          <span className="gallery-item-index">
                            {String(localIdx + 1).padStart(2, '0')} · {frameCatLabel.toUpperCase()}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        });
      })()}

      {/* Fullscreen Lightbox Slideshow Modal */}
      {lightboxIndex !== null && activeLightboxFrame && (
        <div
          className="gallery-lightbox-backdrop"
          onClick={closeLightbox}
          role="dialog"
          aria-modal="true"
        >
          <div className="gallery-lightbox-panel" onClick={(e) => e.stopPropagation()}>
            {/* Top Bar */}
            <div className="gallery-lightbox-topbar">
              <div className="gallery-lightbox-meta">
                <span className="gallery-lightbox-name">{projectName}</span>
                <span className="gallery-lightbox-sep">/</span>
                <span className="gallery-lightbox-num">
                  {CATEGORY_LABELS[activeLightboxFrame.category || 'real'].toUpperCase()} · FRAME{' '}
                  {String(lightboxIndex + 1).padStart(2, '0')} OF {String(visibleFrames.length).padStart(2, '0')}
                </span>
              </div>

              <button
                type="button"
                className="gallery-lightbox-close"
                onClick={closeLightbox}
                aria-label="Close image viewer"
              >
                <span>CLOSE [ESC]</span>
                <span className="close-x">✕</span>
              </button>
            </div>

            {/* Main Stage with Prev / Next Buttons */}
            <div className="gallery-lightbox-stage">
              {visibleFrames.length > 1 && (
                <button
                  type="button"
                  className="gallery-lightbox-nav gallery-lightbox-prev"
                  onClick={prevImage}
                  aria-label="Previous image"
                >
                  &#8592;
                </button>
              )}

              <div className="gallery-lightbox-img-wrap">
                <Image
                  src={activeLightboxFrame.url}
                  alt={activeLightboxFrame.caption || `${projectName} documentation ${lightboxIndex + 1}`}
                  width={1920}
                  height={1200}
                  className="gallery-lightbox-main-img"
                  priority
                />
                {activeLightboxFrame.caption && (
                  <p style={{ fontFamily: 'var(--mono)', fontSize: '11px', color: '#ddd', textAlign: 'center', marginTop: '10px' }}>
                    {activeLightboxFrame.caption}
                  </p>
                )}
              </div>

              {visibleFrames.length > 1 && (
                <button
                  type="button"
                  className="gallery-lightbox-nav gallery-lightbox-next"
                  onClick={nextImage}
                  aria-label="Next image"
                >
                  &#8594;
                </button>
              )}
            </div>

            {/* Bottom Bar: Thumbnails Strip */}
            {visibleFrames.length > 1 && (
              <div className="gallery-lightbox-footer">
                <div className="gallery-lightbox-thumbs">
                  {visibleFrames.map((tFrame, idx) => (
                    <button
                      key={`${tFrame.id}-${idx}`}
                      type="button"
                      className={`gallery-lightbox-thumb ${idx === lightboxIndex ? 'is-active' : ''}`}
                      onClick={() => setLightboxIndex(idx)}
                      aria-label={`Jump to photo ${idx + 1}`}
                    >
                      <Image
                        src={tFrame.url}
                        alt={`Thumb ${idx + 1}`}
                        width={60}
                        height={40}
                        className="thumb-img"
                      />
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
};
