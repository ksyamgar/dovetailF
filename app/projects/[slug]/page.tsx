import React from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import { getAllProjects, getProjectBySlug } from '@/lib/data/projects';
import { getGlobalProjectLayout } from '@/lib/data/site';
import { ProjectDetailHero } from '@/components/projects/ProjectDetailHero';
import { ProjectGallery } from '@/components/projects/ProjectGallery';
import { BeforeAfterSlider } from '@/components/projects/BeforeAfterSlider';
import { ContentBlocksRenderer } from '@/components/projects/ContentBlocksRenderer';
import { PdfDocumentViewer } from '@/components/ui/PdfDocumentViewer';
import { ArchitectureViewer } from '@/components/viewer/ArchitectureViewer';
import { ProjectSectionKey } from '@/types/project';

export const revalidate = 30;

interface ProjectDetailPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateStaticParams() {
  const projects = await getAllProjects();
  return projects.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: ProjectDetailPageProps): Promise<Metadata> {
  const { slug } = await params;
  const project = await getProjectBySlug(slug);
  if (!project) return { title: 'Project Not Found' };

  const title = project.seo?.metaTitle || `${project.name} — Dovetail Architecture`;
  const description = project.seo?.metaDescription || project.lead;
  const shareImage =
    project.seo?.autoThumbnail === false && project.seo?.ogImage
      ? project.seo.ogImage
      : project.heroImage;

  return {
    title,
    description,
    keywords: project.seo?.keywords ? project.seo.keywords.split(',').map((k) => k.trim()) : undefined,
    openGraph: {
      title,
      description,
      images: shareImage ? [shareImage] : undefined,
    },
  };
}

export default async function ProjectDetailPage({ params }: ProjectDetailPageProps) {
  const { slug } = await params;
  const [project, globalLayout] = await Promise.all([
    getProjectBySlug(slug),
    getGlobalProjectLayout(),
  ]);

  if (!project) {
    notFound();
  }

  const effectiveAsideOrder =
    project.layoutConfig?.asideOrder !== undefined
      ? project.layoutConfig.asideOrder
      : globalLayout.asideOrder || ['before_after'];

  const effectiveNarrativeOrder =
    project.layoutConfig?.narrativeOrder !== undefined
      ? project.layoutConfig.narrativeOrder
      : globalLayout.narrativeOrder || [];

  const usedInColumns = new Set([...effectiveAsideOrder, ...effectiveNarrativeOrder]);

  const rawSectionOrder =
    project.layoutConfig?.sectionOrder && project.layoutConfig.sectionOrder.length > 0
      ? project.layoutConfig.sectionOrder
      : globalLayout.sectionOrder && globalLayout.sectionOrder.length > 0
      ? globalLayout.sectionOrder
      : (['hero', 'specs_narrative', 'model_3d', 'pdf', 'gallery'] as ProjectSectionKey[]);

  const effectiveSectionOrder = rawSectionOrder.filter((k) => !usedInColumns.has(k));

  const effectiveCategoryOrder =
    project.layoutConfig?.galleryCategoryOrder && project.layoutConfig.galleryCategoryOrder.length > 0
      ? project.layoutConfig.galleryCategoryOrder
      : globalLayout.galleryCategoryOrder;

  const effectiveGalleryStyle =
    project.layoutConfig?.galleryStyle || globalLayout.galleryStyle || 'justified';

  const effectiveGroupingMode =
    project.layoutConfig?.galleryGroupingMode || globalLayout.galleryGroupingMode || 'by_category';

  const effectiveGalleryGroups =
    project.layoutConfig?.galleryGroups && project.layoutConfig.galleryGroups.length > 0
      ? project.layoutConfig.galleryGroups
      : globalLayout.galleryGroups;

  const renderModule = (key: ProjectSectionKey, compact: boolean) => {
    if (key === 'before_after') {
      return project.beforeAfter?.beforeUrl && project.beforeAfter?.afterUrl ? (
        <BeforeAfterSlider
          key={`ba-${compact}`}
          comparison={project.beforeAfter}
          projectName={project.name}
          compact={compact}
        />
      ) : null;
    }

    if (key === 'model_3d') {
      return project.model3dUrl ? (
        <section key={`3d-${compact}`} style={{ margin: compact ? '28px 0 0' : '48px 0' }}>
          <h2 className="project-specs-heading" style={{ marginBottom: '14px' }}>
            INTERACTIVE 3D ARCHITECTURAL MODEL
          </h2>
          <ArchitectureViewer modelUrl={project.model3dUrl} projectName={project.name} />
        </section>
      ) : null;
    }

    if (key === 'pdf') {
      return project.pdf?.url ? (
        <PdfDocumentViewer key={`pdf-${compact}`} pdf={project.pdf} fallbackTitle={`${project.name} — Project Dossier`} />
      ) : null;
    }

    if (key === 'gallery') {
      return (
        <ProjectGallery
          key={`gal-${compact}`}
          images={project.images}
          mediaItems={project.mediaItems}
          projectName={project.name}
          categoryOrder={effectiveCategoryOrder}
          galleryStyle={effectiveGalleryStyle}
          groupingMode={effectiveGroupingMode}
          galleryGroups={effectiveGalleryGroups}
        />
      );
    }

    return null;
  };

  const projectJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'CreativeWork',
    name: project.name,
    description: project.seo?.metaDescription || project.lead,
    image: project.heroImage,
    dateCreated: project.year,
    locationCreated: {
      '@type': 'Place',
      name: project.location,
      geo: {
        '@type': 'GeoCoordinates',
        latitude: project.lat,
        longitude: project.lng,
      },
    },
    creator: {
      '@type': 'ArchitectureFirm',
      name: 'Dovetail Architecture',
    },
  };

  return (
    <div className="project-detail-container">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(projectJsonLd) }}
      />
      <nav className="project-detail-nav">
        <Link href="/projects" className="project-detail-back-link">
          <span className="back-arrow">&larr;</span> BACK TO ALL PROJECTS
        </Link>
      </nav>

      <header className="project-detail-header">
        <div className="project-detail-meta-pill">
          <span className="project-meta-category" style={{ color: project.color }}>
            ● {project.category.toUpperCase()}
          </span>
          <span className="project-meta-sep">|</span>
          <span className="project-meta-year">{project.year}</span>
        </div>

        <h1 className="project-detail-title">{project.name}</h1>
        <p className="project-detail-subtitle">
          {project.type} — {project.location}
        </p>
      </header>

      {effectiveSectionOrder.map((sectionKey) => {
        if (sectionKey === 'hero') {
          return <ProjectDetailHero key="hero" project={project} />;
        }

        if (sectionKey === 'specs_narrative') {
          return (
            <div key="specs_narrative" className="project-text-grid">
              <aside className="project-specs-aside">
                <h2 className="project-specs-heading">ARCHITECTURAL SPECIFICATIONS</h2>

                <div className="project-specs-list">
                  <div className="project-spec-item">
                    <span className="project-spec-label">LOCATION</span>
                    <span className="project-spec-value">{project.location}</span>
                  </div>
                  <div className="project-spec-item">
                    <span className="project-spec-label">COORDINATES</span>
                    <span className="project-spec-value">
                      {project.lat.toFixed(4)}° N, {project.lng.toFixed(4)}° E
                    </span>
                  </div>
                  <div className="project-spec-item">
                    <span className="project-spec-label">ALTITUDE</span>
                    <span className="project-spec-value">{project.alt}</span>
                  </div>
                  {project.siteArea && (
                    <div className="project-spec-item">
                      <span className="project-spec-label">SITE AREA</span>
                      <span className="project-spec-value">{project.siteArea}</span>
                    </div>
                  )}
                  {project.structure && (
                    <div className="project-spec-item">
                      <span className="project-spec-label">STRUCTURAL SYSTEM</span>
                      <span className="project-spec-value">{project.structure}</span>
                    </div>
                  )}
                </div>

                {project.lead && (
                  <div className="project-specs-quote">
                    <blockquote className="project-quote-text">&ldquo;{project.lead}&rdquo;</blockquote>
                  </div>
                )}

                {effectiveAsideOrder.map((asideKey) => renderModule(asideKey, true))}
              </aside>

              <div className="project-narrative-col">
                <div className="project-narrative-body">{project.description}</div>
                <ContentBlocksRenderer blocks={project.contentBlocks} />
                {effectiveNarrativeOrder.map((narKey) => renderModule(narKey, true))}
              </div>
            </div>
          );
        }

        return renderModule(sectionKey, false);
      })}
    </div>
  );
}
