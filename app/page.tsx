import React from 'react';
import { getAllProjects } from '@/lib/data/projects';
import { getVisualizationSettings } from '@/lib/data/site';
import { HomePageClient } from '@/components/home/HomePageClient';

export const revalidate = 30;

export default async function HomePage() {
  const [projects, viz] = await Promise.all([
    getAllProjects(),
    getVisualizationSettings(),
  ]);

  return <HomePageClient projects={projects} viz={viz} />;
}
