-- Dovetail Architecture Database Schema for Supabase (PostgreSQL + PostGIS)
-- Run this in Supabase SQL Editor to create/update all tables & columns.

CREATE EXTENSION IF NOT EXISTS postgis;

-- 1. Project Categories
CREATE TABLE IF NOT EXISTS project_categories (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  color TEXT NOT NULL,
  sort_order INT DEFAULT 0
);

INSERT INTO project_categories (id, name, color, sort_order) VALUES
  ('conservation', 'Conservation', '#43A047', 1),
  ('residential', 'Residential', '#FBC02D', 2),
  ('hospitality', 'Hospitality', '#E53935', 3),
  ('interiors', 'Interiors', '#8E24AA', 4),
  ('planning', 'Planning', '#FB8C00', 5),
  ('public', 'Public', '#2d6a4f', 6)
ON CONFLICT (id) DO NOTHING;

-- 2. Projects Table
CREATE TABLE IF NOT EXISTS projects (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  slug TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  type TEXT NOT NULL,
  category_id TEXT REFERENCES project_categories(id),
  category TEXT DEFAULT 'Conservation',
  color TEXT DEFAULT '#43A047',
  year TEXT NOT NULL,
  location TEXT NOT NULL,
  city TEXT,
  state TEXT,
  country TEXT DEFAULT 'India',
  lat DOUBLE PRECISION NOT NULL,
  lng DOUBLE PRECISION NOT NULL,
  geom GEOMETRY(Point, 4326),
  alt TEXT,
  site_area TEXT,
  structure TEXT,
  lead TEXT NOT NULL,
  description TEXT NOT NULL,
  hero_image TEXT NOT NULL,
  images JSONB DEFAULT '[]'::jsonb,
  media_items JSONB DEFAULT '[]'::jsonb,
  content_blocks JSONB DEFAULT '[]'::jsonb,
  pdf JSONB DEFAULT NULL,
  model_3d_url TEXT,
  video_url TEXT,
  video_poster TEXT,
  video_type TEXT DEFAULT 'mp4',
  external_link JSONB DEFAULT NULL,
  featured BOOLEAN DEFAULT FALSE,
  published BOOLEAN DEFAULT TRUE,
  publish_status TEXT DEFAULT 'published',
  scheduled_at TIMESTAMPTZ,
  seo JSONB DEFAULT '{}'::jsonb,
  sort_order INT DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Safe migrations if projects table already existed
ALTER TABLE projects ADD COLUMN IF NOT EXISTS category TEXT DEFAULT 'Conservation';
ALTER TABLE projects ADD COLUMN IF NOT EXISTS images JSONB DEFAULT '[]'::jsonb;
ALTER TABLE projects ADD COLUMN IF NOT EXISTS media_items JSONB DEFAULT '[]'::jsonb;
ALTER TABLE projects ADD COLUMN IF NOT EXISTS content_blocks JSONB DEFAULT '[]'::jsonb;
ALTER TABLE projects ADD COLUMN IF NOT EXISTS before_after JSONB DEFAULT NULL;
ALTER TABLE projects ADD COLUMN IF NOT EXISTS layout_config JSONB DEFAULT NULL;
ALTER TABLE projects ADD COLUMN IF NOT EXISTS pdf JSONB DEFAULT NULL;
ALTER TABLE projects ADD COLUMN IF NOT EXISTS video_url TEXT;
ALTER TABLE projects ADD COLUMN IF NOT EXISTS video_poster TEXT;
ALTER TABLE projects ADD COLUMN IF NOT EXISTS video_type TEXT DEFAULT 'mp4';
ALTER TABLE projects ADD COLUMN IF NOT EXISTS external_link JSONB DEFAULT NULL;
ALTER TABLE projects ADD COLUMN IF NOT EXISTS publish_status TEXT DEFAULT 'published';
ALTER TABLE projects ADD COLUMN IF NOT EXISTS scheduled_at TIMESTAMPTZ;
ALTER TABLE projects ADD COLUMN IF NOT EXISTS seo JSONB DEFAULT '{}'::jsonb;

CREATE INDEX IF NOT EXISTS idx_projects_geom ON projects USING GIST (geom);

-- 3. Blog / Field Journal Posts
CREATE TABLE IF NOT EXISTS blog_posts (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  slug TEXT UNIQUE NOT NULL,
  title TEXT NOT NULL,
  category TEXT DEFAULT 'Field Notes',
  author TEXT DEFAULT 'Ar. Karan Sharma',
  published_at TIMESTAMPTZ DEFAULT NOW(),
  excerpt TEXT NOT NULL DEFAULT '',
  cover_image TEXT DEFAULT '',
  content_blocks JSONB DEFAULT '[]'::jsonb,
  pdf JSONB DEFAULT NULL,
  publish_status TEXT DEFAULT 'published',
  scheduled_at TIMESTAMPTZ,
  seo JSONB DEFAULT '{}'::jsonb,
  read_time TEXT DEFAULT '4 min read',
  featured BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. Inquiries Table
CREATE TABLE IF NOT EXISTS inquiries (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  full_name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT,
  location TEXT,
  service_type TEXT,
  message TEXT NOT NULL,
  status TEXT DEFAULT 'unread',
  is_important BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 5. Site Settings, Visualization, Approach & Contact Pages Config
CREATE TABLE IF NOT EXISTS site_config (
  id TEXT PRIMARY KEY,
  data JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 6. Page Views / Visitor Analytics
CREATE TABLE IF NOT EXISTS page_views (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  path TEXT NOT NULL,
  session_id TEXT NOT NULL,
  referrer TEXT,
  user_agent TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_page_views_created_at ON page_views (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_page_views_path ON page_views (path);

-- 7. Cloudinary Media Asset Registry
CREATE TABLE IF NOT EXISTS media_assets (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  public_id TEXT UNIQUE NOT NULL,
  secure_url TEXT NOT NULL,
  resource_type TEXT DEFAULT 'image',
  format TEXT,
  folder TEXT,
  bytes BIGINT DEFAULT 0,
  width INT,
  height INT,
  original_path TEXT,
  caption TEXT DEFAULT '',
  plate_category TEXT DEFAULT 'real',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE media_assets ADD COLUMN IF NOT EXISTS caption TEXT DEFAULT '';
ALTER TABLE media_assets ADD COLUMN IF NOT EXISTS plate_category TEXT DEFAULT 'real';

-- Row Level Security (RLS)
ALTER TABLE projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE project_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE blog_posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE inquiries ENABLE ROW LEVEL SECURITY;
ALTER TABLE site_config ENABLE ROW LEVEL SECURITY;
ALTER TABLE page_views ENABLE ROW LEVEL SECURITY;
ALTER TABLE media_assets ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow public read access to published projects" ON projects;
CREATE POLICY "Allow public read access to published projects"
  ON projects FOR SELECT
  USING (published = true OR publish_status = 'published' OR publish_status = 'unlisted');

DROP POLICY IF EXISTS "Allow public read access to categories" ON project_categories;
CREATE POLICY "Allow public read access to categories"
  ON project_categories FOR SELECT TO PUBLIC USING (true);

DROP POLICY IF EXISTS "Allow public read access to published blog posts" ON blog_posts;
CREATE POLICY "Allow public read access to published blog posts"
  ON blog_posts FOR SELECT
  USING (publish_status = 'published' OR publish_status = 'unlisted');

DROP POLICY IF EXISTS "Allow public to insert inquiries" ON inquiries;
CREATE POLICY "Allow public to insert inquiries"
  ON inquiries FOR INSERT TO PUBLIC WITH CHECK (true);

DROP POLICY IF EXISTS "Allow public read access to site_config" ON site_config;
CREATE POLICY "Allow public read access to site_config"
  ON site_config FOR SELECT TO PUBLIC USING (true);

DROP POLICY IF EXISTS "Allow public insert page_views" ON page_views;
CREATE POLICY "Allow public insert page_views"
  ON page_views FOR INSERT TO PUBLIC WITH CHECK (true);

DROP POLICY IF EXISTS "Allow public read page_views" ON page_views;
CREATE POLICY "Allow public read page_views"
  ON page_views FOR SELECT TO PUBLIC USING (true);

DROP POLICY IF EXISTS "Allow public read media_assets" ON media_assets;
CREATE POLICY "Allow public read media_assets"
  ON media_assets FOR SELECT TO PUBLIC USING (true);

-- 8. Cached AI Generations (OpenRouter SEO, Social Media Kits, Inquiry Replies)
CREATE TABLE IF NOT EXISTS ai_generations (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  cache_key TEXT UNIQUE NOT NULL,
  kind TEXT NOT NULL,
  target_slug TEXT,
  model TEXT,
  tokens_used INT DEFAULT 0,
  payload JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE ai_generations ENABLE ROW LEVEL SECURITY;

-- Grant schema & table privileges so service_role (and public RLS-filtered reads/inserts) work cleanly
GRANT USAGE ON SCHEMA public TO postgres, anon, authenticated, service_role;
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO postgres, service_role;
GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public TO postgres, service_role;
GRANT SELECT ON ALL TABLES IN SCHEMA public TO anon, authenticated;
GRANT INSERT ON public.inquiries TO anon, authenticated;
GRANT INSERT ON public.page_views TO anon, authenticated;

-- Refresh PostgREST schema cache so new columns are immediately available via API
NOTIFY pgrst, 'reload schema';
