import React from 'react';
import type { Metadata } from 'next';
import { getAllProjects } from '@/lib/data/projects';
import { getPageSeo } from '@/lib/data/site';
import { ProjectsClient } from '@/components/projects/ProjectsClient';

export const revalidate = 30;

export async function generateMetadata(): Promise<Metadata> {
  const seo = await getPageSeo('projects');
  return {
    title: seo?.metaTitle || 'Selected Works — Dovetail Architecture',
    description:
      seo?.metaDescription ||
      'Exploration of Himalayan conservation, residential, interior and public architecture projects by Dovetail Architecture.',
    keywords: seo?.keywords ? seo.keywords.split(',').map((k) => k.trim()) : undefined,
  };
}

export default async function ProjectsPage() {
  const projects = await getAllProjects();

  return <ProjectsClient initialProjects={projects} />;
}
