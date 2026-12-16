import { Project, BlogPost } from '@/types/project';
import { INITIAL_PROJECTS } from '@/lib/data/projects';
import { DEFAULT_BLOG_POSTS } from '@/lib/cms/defaults';

export {
  DEFAULT_SITE_SETTINGS,
  DEFAULT_VISUALIZATION_SETTINGS,
  DEFAULT_APPROACH_CONTENT,
  DEFAULT_CONTACT_CONTENT,
  DEFAULT_BLOG_POSTS,
  DEFAULT_INQUIRIES,
} from '@/lib/cms/defaults';

const STORAGE_KEYS = {
  projects: 'dovetail_cms_projects_v2',
  blogs: 'dovetail_cms_blogs_v2',
  settings: 'dovetail_cms_settings_v2',
  viz: 'dovetail_cms_viz_v2',
  approach: 'dovetail_cms_approach_v2',
  contact: 'dovetail_cms_contact_v2',
  inquiries: 'dovetail_cms_inquiries_v2',
};

export function loadCmsState<T>(key: keyof typeof STORAGE_KEYS, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = localStorage.getItem(STORAGE_KEYS[key]);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function saveCmsState<T>(key: keyof typeof STORAGE_KEYS, value: T): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(STORAGE_KEYS[key], JSON.stringify(value));
  } catch {
    // ignore quota errors
  }
}

export function getInitialProjects(): Project[] {
  return loadCmsState<Project[]>('projects', INITIAL_PROJECTS);
}

export function getInitialBlogPosts(): BlogPost[] {
  return loadCmsState<BlogPost[]>('blogs', DEFAULT_BLOG_POSTS);
}
