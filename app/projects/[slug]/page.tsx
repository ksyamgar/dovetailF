import React from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import { getAllProjects, getProjectBySlug } from '@/lib/data/projects';
import { ProjectDetailHero } from '@/components/projects/ProjectDetailHero';
import { ProjectGallery } from '@/components/projects/ProjectGallery';
import { ContentBlocksRenderer } from '@/components/projects/ContentBlocksRenderer';
import { PdfDocumentViewer } from '@/components/ui/PdfDocumentViewer';
import { ArchitectureViewer } from '@/components/viewer/ArchitectureViewer';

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
  const project = await getProjectBySlug(slug);

  if (!project) {
    notFound();
  }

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
      {/* Back Navigation */}
      <nav className="project-detail-nav">
        <Link href="/projects" className="project-detail-back-link">
          <span className="back-arrow">&larr;</span> BACK TO ALL PROJECTS
        </Link>
      </nav>

      {/* Header Info */}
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

      {/* Hero Section */}
      <ProjectDetailHero project={project} />

      {/* Two Column Layout: Specifications + Quote (Left) & Summary (Right) */}
      <div className="project-text-grid">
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
        </aside>

        <div className="project-narrative-col">
          <div className="project-narrative-body">{project.description}</div>
          <ContentBlocksRenderer blocks={project.contentBlocks} />
        </div>
      </div>

      {/* Interactive 3D Architectural Viewer if model3dUrl is configured */}
      {project.model3dUrl && (
        <section style={{ margin: '48px 0' }}>
          <h2 className="project-specs-heading" style={{ marginBottom: '16px' }}>
            INTERACTIVE 3D ARCHITECTURAL MODEL
          </h2>
          <ArchitectureViewer modelUrl={project.model3dUrl} projectName={project.name} />
        </section>
      )}

      {/* Embedded Project PDF Reader (Portrait or Landscape, Configurable Download) */}
      {project.pdf?.url && (
        <PdfDocumentViewer pdf={project.pdf} fallbackTitle={`${project.name} — Project Dossier`} />
      )}

      {/* Project Gallery & Field Documentation */}
      <ProjectGallery images={project.images} projectName={project.name} />
    </div>
  );
}
