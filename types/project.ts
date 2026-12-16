export type ProjectCategory =
  | 'Conservation'
  | 'Residential'
  | 'Interiors'
  | 'Planning'
  | 'Hospitality'
  | 'Public';

export type PublishStatus = 'published' | 'draft' | 'scheduled' | 'hold' | 'private' | 'unlisted';

export type MediaCategory =
  | 'hero'
  | 'real'
  | 'render'
  | 'drawing'
  | '3d_model'
  | 'old_site'
  | 'diagram';

export interface PdfAttachment {
  url: string;
  title?: string;
  orientation: 'portrait' | 'landscape';
  allowDownload: boolean;
}

export interface BeforeAfterComparison {
  beforeUrl: string;
  afterUrl: string;
  beforeLabel?: string;
  afterLabel?: string;
  title?: string;
  caption?: string;
}

export type ProjectSectionKey =
  | 'hero'
  | 'specs_narrative'
  | 'before_after'
  | 'model_3d'
  | 'pdf'
  | 'gallery';

export type ProjectModuleSlot = 'main' | 'specs_aside' | 'narrative_col';

export type GalleryLayoutStyle = 'justified' | 'grid-3' | 'grid-2' | 'boxes-compact';

export type GalleryGroupingMode = 'by_category' | 'merged_all' | 'custom_groups';

export interface GalleryCategoryGroup {
  id: string;
  title: string;
  categories: MediaCategory[];
}

export interface ProjectLayoutConfig {
  sectionOrder?: ProjectSectionKey[];
  asideOrder?: ProjectSectionKey[];
  narrativeOrder?: ProjectSectionKey[];
  galleryCategoryOrder?: MediaCategory[];
  galleryStyle?: GalleryLayoutStyle;
  galleryGroupingMode?: GalleryGroupingMode;
  galleryGroups?: GalleryCategoryGroup[];
}

export interface ProjectMediaItem {
  id: string;
  url: string;
  caption?: string;
  category: MediaCategory;
  sortOrder?: number;
}

export type ContentBlockType =
  | 'heading'
  | 'subheading'
  | 'paragraph'
  | 'normal'
  | 'bullet_list'
  | 'numbered_list'
  | 'image'
  | 'chart'
  | 'timeline'
  | 'quote';

export interface ContentBlock {
  id: string;
  type: ContentBlockType;
  text?: string;
  items?: string[];
  mediaUrl?: string;
  caption?: string;
  chartTitle?: string;
  chartData?: { label: string; value: number; unit?: string }[];
  timelineItems?: { date: string; title: string; description: string }[];
}

export interface ProjectSEO {
  metaTitle?: string;
  metaDescription?: string;
  ogImage?: string;
  autoThumbnail?: boolean;
  keywords?: string;
}

export interface Project {
  id: string;
  slug: string;
  name: string;
  type: string;
  category: ProjectCategory;
  color: string;
  year: string;
  location: string;
  city?: string;
  state?: string;
  country?: string;
  lat: number;
  lng: number;
  alt: string;
  siteArea?: string;
  structure?: string;
  lead: string;
  description: string;
  heroImage: string;
  images: string[];
  mediaItems?: ProjectMediaItem[];
  contentBlocks?: ContentBlock[];
  beforeAfter?: BeforeAfterComparison;
  layoutConfig?: ProjectLayoutConfig;
  pdf?: PdfAttachment;
  model3dUrl?: string;
  videoUrl?: string;
  videoPoster?: string;
  videoType?: 'mp4' | 'youtube' | 'vimeo';
  externalLink?: { label: string; url: string };
  featured?: boolean;
  published?: boolean;
  publishStatus?: PublishStatus;
  scheduledAt?: string;
  seo?: ProjectSEO;
  sortOrder?: number;
}

export interface BlogPost {
  id: string;
  slug: string;
  title: string;
  category: string;
  author: string;
  publishedAt: string;
  excerpt: string;
  coverImage: string;
  contentBlocks: ContentBlock[];
  pdf?: PdfAttachment;
  publishStatus: PublishStatus;
  scheduledAt?: string;
  seo?: ProjectSEO;
  readTime?: string;
  featured?: boolean;
}

export interface InquirySubmission {
  id?: string;
  fullName: string;
  email: string;
  phone?: string;
  location?: string;
  serviceType?: string;
  message: string;
  status?: 'unread' | 'read' | 'archived';
  isImportant?: boolean;
  createdAt?: string;
}

export interface SiteSettings {
  practiceName: string;
  tagline: string;
  leadStatement: string;
  logoUrl?: string;
  primaryEmail: string;
  primaryPhone: string;
  mainStudioTitle?: string;
  mainStudioAddress: string;
  footerTagline?: string;
  copyrightText?: string;
  showVisitorCounter?: boolean;
  coordinates: {
    lat: number;
    lng: number;
    alt: string;
  };
  seoDefaultTitle?: string;
  seoDefaultDescription?: string;
  seoKeywords?: string;
  socialLinks?: {
    instagram?: string;
    linkedin?: string;
    youtube?: string;
  };
}

export interface VisualizationSettings {
  mapStyle: 'contour-light' | 'contour-dark' | 'satellite' | 'minimal-mono';
  terrainExaggeration: number;
  defaultPitch: number;
  defaultBearing: number;
  turntableEnabled: boolean;
  turntableSpeed: number;
  contourDensity: 1 | 2 | 3;
  animationSpeed: 'none' | 'subtle' | 'cinematic';
  accentColor: string;
  bgColor: string;
  fontDisplay: 'serif' | 'sans';
}

export interface ApproachPillar {
  id: string;
  indexLabel?: string;
  title: string;
  tagline?: string;
  description: string;
  quote?: string;
  secondaryDescription?: string;
  image?: string;
}

export interface ResearchPublication {
  id: string;
  label: string;
  title: string;
  summary: string;
}

export interface ApproachPageContent {
  heroEyebrow: string;
  heroTitle: string;
  heroSubtitle: string;
  pillars: ApproachPillar[];
  methodologyText: string;
  publications?: ResearchPublication[];
}

export interface ContactPageContent {
  heroEyebrow: string;
  heroTitle: string;
  heroSubtitle: string;
  officeHours: string;
  timezone?: string;
  regionLabel?: string;
  studios: {
    id: string;
    name: string;
    address: string;
    phone: string;
    email: string;
    lat: number;
    lng: number;
  }[];
}

export interface AnalyticsSummary {
  totalViews: number;
  uniqueVisitors: number;
  todayViews: number;
  topPages: { path: string; views: number }[];
  dailySeries: { date: string; views: number; visitors: number }[];
}
