import {
  SiteSettings,
  VisualizationSettings,
  ApproachPageContent,
  ContactPageContent,
  BlogPost,
  InquirySubmission,
} from '@/types/project';

export const DEFAULT_SITE_SETTINGS: SiteSettings = {
  practiceName: 'Dovetail Architecture',
  tagline: 'Architecture rooted in place, crafted with clarity.',
  leadStatement:
    'Dovetail Architecture — Himalayan architecture practice led by Ar. Karan Sharma. Conservation, adaptive reuse, interiors and landscape across the Western Himalayas.',
  logoUrl: '/logo.png',
  primaryEmail: 'Studio@dovetailarchitecture.in',
  primaryPhone: '+91 80914 88858',
  mainStudioTitle: 'Palampur (Main Studio)',
  mainStudioAddress: 'First Floor, Main Bazaar, Palampur, Himachal Pradesh 176061',
  footerTagline: 'Architecture rooted in place, crafted with clarity.',
  copyrightText: 'Dovetail Architecture. All rights reserved.',
  showVisitorCounter: true,
  coordinates: { lat: 32.1196, lng: 76.5399, alt: '1,312 m ASL' },
  seoDefaultTitle: 'Dovetail Architecture — Himalayan Practice',
  seoDefaultDescription:
    'Dovetail Architecture — Himalayan architecture practice led by Ar. Karan Sharma. Conservation, adaptive reuse, interiors and landscape across the Western Himalayas.',
  seoKeywords:
    'Himalayan Architecture, Ar. Karan Sharma, Architectural Conservation, Palampur, Leh Ladakh, Adaptive Reuse, Sustainable Vernacular Architecture',
  socialLinks: {
    instagram: 'https://instagram.com',
    linkedin: 'https://linkedin.com',
    youtube: '',
  },
};

export const DEFAULT_VISUALIZATION_SETTINGS: VisualizationSettings = {
  mapStyle: 'contour-light',
  terrainExaggeration: 1.25,
  defaultPitch: 46,
  defaultBearing: 0,
  turntableEnabled: true,
  turntableSpeed: 7.2,
  contourDensity: 2,
  animationSpeed: 'cinematic',
  accentColor: '#111111',
  bgColor: '#faf9f5',
  fontDisplay: 'serif',
};

export const DEFAULT_APPROACH_CONTENT: ApproachPageContent = {
  heroEyebrow: 'PRACTICE PHILOSOPHY & METHODOLOGY',
  heroTitle: 'Place.\nTime.\nContinuity.',
  heroSubtitle:
    'Dovetail Architecture was founded on a singular premise: building in the high mountains demands listening before intervening. Our projects emerge directly from local geology, microclimates, ancestral craftsmanship, and contemporary spatial needs.',
  methodologyText:
    'Our studio operates at the intersection of archival conservation and contemporary Himalayan craft. We document vernacular kath-kuni and slate-timber systems, collaborating with local artisans to build structures that age gracefully with the mountain.',
  pillars: [
    {
      id: 'p1',
      indexLabel: '01 / PLACE',
      title: 'Topography & Climate',
      tagline: 'Responding to Slope and Sun',
      description:
        'In mountainous regions, the landscape is never neutral ground. Every parcel carries its own sun angles, wind funnels, snow-loading dynamics, and water flow channels.',
      quote:
        'We do not impose forms onto mountain terrain; we excavate and arrange volumes that let the mountain complete the architecture.',
      secondaryDescription:
        'Rather than cut-and-fill grading that compromises fragile slopes, our structures step down natural contours using terracing, pin foundations, and thermal mass strategies.',
    },
    {
      id: 'p2',
      indexLabel: '02 / TIME',
      title: 'Material Memory',
      tagline: 'Conservation · Craft · Weathering',
      description:
        'Centuries of Himalayan building traditions—such as Kath-Kuni timber-laced stone in Himachal and Rammed Earth / Mud-brick in Ladakh—have weathered seismic shocks and severe winters.',
      secondaryDescription:
        'We celebrate local stone, untreated deodar wood, river gravel, and breathable lime plasters. These materials age gracefully, patina with seasonal snowfalls, and can be recycled back into the earth.',
    },
    {
      id: 'p3',
      indexLabel: '03 / CONTINUITY',
      title: 'Adaptive Reuse',
      tagline: 'Preserving Heritage through Contemporary Life',
      description:
        'Conservation is not about freezing buildings as museum relics; it is about keeping cultural heritage functional, secure, and inhabited.',
      secondaryDescription:
        'From royal palaces in Ladakh to colonial tea bungalows in Kangra, our interventions stabilize historical structures, introduce invisible structural reinforcements, and configure them for modern hospitality, education, or dwelling.',
    },
  ],
  publications: [
    {
      id: 'pub-1',
      label: 'FIELD PUBLICATION 01',
      title: 'Seismic Resilience in Kath-Kuni Structures',
      summary:
        'Empirical documentation of interlocking timber corner joints and dry-rubble infill under earthquake shear stress in the Beas and Parvati valleys.',
    },
    {
      id: 'pub-2',
      label: 'FIELD PUBLICATION 02',
      title: 'Thermal Envelopes in Trans-Himalayan Mud Fabric',
      summary:
        'Passive solar gain and nocturnal re-radiation measurements across high-altitude domestic dwellings in Leh and Zanskar.',
    },
    {
      id: 'pub-3',
      label: 'FIELD PUBLICATION 03',
      title: 'Water Management & Riparian Public Edges',
      summary:
        'Landscape methodologies for rehabilitating ancient stone ghats and temple irrigation streams against cloudburst discharge events.',
    },
  ],
};

export const DEFAULT_CONTACT_CONTENT: ContactPageContent = {
  heroEyebrow: 'DOVETAIL ARCHITECTURE · GET IN TOUCH',
  heroTitle: "Let's Begin\na Conversation",
  heroSubtitle:
    'Whether you have a site in the mountains, a heritage structure to restore, or simply want to understand what we do — we welcome every enquiry with care.',
  officeHours: 'Monday – Saturday · 10:00 AM – 6:30 PM IST',
  timezone: 'IST · UTC +5:30',
  regionLabel: 'Western Himalayas',
  studios: [
    {
      id: 's1',
      name: 'Palampur (Main Studio)',
      address: 'First Floor, Main Bazaar, Palampur, Kangra District, Himachal Pradesh 176061, India',
      phone: '+91 80914 88858',
      email: 'Studio@dovetailarchitecture.in',
      lat: 32.1196,
      lng: 76.5399,
    },
  ],
};

export const DEFAULT_BLOG_POSTS: BlogPost[] = [
  {
    id: 'blog-kath-kuni',
    slug: 'seismic-resilience-in-kath-kuni-structures',
    title: 'Seismic Resilience in Kath-Kuni Structures',
    category: 'Research & Field Notes',
    author: 'Ar. Karan Sharma',
    publishedAt: '2026-10-15T09:00:00Z',
    excerpt:
      'Empirical documentation of interlocking deodar timber corner joints and dry-rubble masonry under seismic shear stress across the Beas and Kangra valleys.',
    coverImage: '/projects/shey-palace/west-facade-of-the-palace.webp',
    readTime: '6 min read',
    publishStatus: 'published',
    featured: true,
    contentBlocks: [
      {
        id: 'b1',
        type: 'heading',
        text: 'Timber-Laced Stone as Elastic Dissipation',
      },
      {
        id: 'b2',
        type: 'paragraph',
        text: 'Across Himachal Pradesh, alternating courses of dressed stone and deodar wood beams form composite walls without rigid cement mortar. During seismic excitation, friction along dry-stone joints absorbs kinetic energy while corner dovetail joinery prevents catastrophic delamination.',
      },
      {
        id: 'b3',
        type: 'quote',
        text: 'Vernacular Himalayan masonry survives not through rigidity, but through calibrated flexibility.',
      },
    ],
    seo: {
      metaTitle: 'Seismic Resilience in Kath-Kuni Structures — Dovetail Journal',
      metaDescription:
        'Field documentation of interlocking timber joinery and dry-stone Himalayan architecture.',
      autoThumbnail: true,
    },
  },
];

export const DEFAULT_INQUIRIES: InquirySubmission[] = [
  {
    id: 'inq-1',
    fullName: 'Aarav Mehta',
    email: 'aarav.mehta@example.com',
    phone: '+91 98111 22334',
    location: 'Bir Billing, H.P.',
    serviceType: 'Hospitality / Eco-Retreat',
    message:
      'Looking to design a 10-key boutique retreat on a terraced pine ridge overlooking the valley. Seeking full architectural + landscape scope.',
    status: 'unread',
    isImportant: true,
    createdAt: '2026-12-14T09:30:00Z',
  },
];
