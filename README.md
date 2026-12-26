<div align="center">

<br />

```text
╔══════════════════════════════════════════════════════════════════════════════╗
║                                                                              ║
║   ██████╗  ██████╗ ██╗   ██╗███████╗████████╗ █████╗ ██╗██╗                  ║
║   ██╔══██╗██╔═══██╗██║   ██║██╔════╝╚══██╔══╝██╔══██╗██║██║                  ║
║   ██║  ██║██║   ██║██║   ██║█████╗     ██║   ███████║██║██║                  ║
║   ██║  ██║██║   ██║╚██╗ ██╔╝██╔══╝     ██║   ██╔══██║██║██║                  ║
║   ██████╔╝╚██████╔╝ ╚████╔╝ ███████╗   ██║   ██║  ██║██║███████╗            ║
║   ╚═════╝  ╚═════╝   ╚═══╝  ╚══════╝   ╚═╝   ╚═╝  ╚═╝╚═╝╚══════╝            ║
║                                                                              ║
║                 A R C H I T E C T U R E   ·   H I M A L A Y A S              ║
╚══════════════════════════════════════════════════════════════════════════════╝
```

### *Architecture rooted in place, crafted with clarity.*

An interactive 3D topographic portfolio, architectural journal, and full-stack Studio CMS for **Dovetail Architecture** — led by **Ar. Karan Sharma (M.Arch CEPT)** across Himachal Pradesh, Ladakh, and the Western Himalayas.

<br />

[![Next.js](https://img.shields.io/badge/Next.js-15.x-1A1A1A?style=for-the-badge&logo=next.js&logoColor=white)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-19.0-1A1A1A?style=for-the-badge&logo=react&logoColor=61DAFB)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.x-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Supabase](https://img.shields.io/badge/Supabase-PostgreSQL-2D6A4F?style=for-the-badge&logo=supabase&logoColor=white)](https://supabase.com/)
[![Cloudinary](https://img.shields.io/badge/Cloudinary-Media_CDN-3448C5?style=for-the-badge&logo=cloudinary&logoColor=white)](https://cloudinary.com/)
[![MapLibre](https://img.shields.io/badge/MapLibre-3D_Terrain-43A047?style=for-the-badge&logo=mapbox&logoColor=white)](https://maplibre.org/)

<br />

[**Explore Architecture**](#-architecture--data-flow) · [**Public Experience**](#-public-experience) · [**Studio CMS**](#-studio-cms-portal-admin) · [**Design System**](#-design-system--typology-palette) · [**Setup Guide**](#-getting-started)

<br />

</div>

---

> *"We do not impose forms onto mountain terrain; we excavate and arrange volumes that let the mountain complete the architecture."*  
> — **Dovetail Architecture** · Practice Philosophy

---

## ✦ Public Experience

| Route | Module | Key Capabilities |
| :--- | :--- | :--- |
| `/` | **3D Topographic Atlas** | Interactive **MapLibre GL + MapTiler** 3D Himalayan terrain (`800m–3,500m`), contour overlays, dynamic typology dot markers, smooth camera fly-to & turntable orbit, plus live project preview drawer. |
| `/projects` | **Portfolio Showcase & Archive** | Motion-reel hero slideshow with synchronized thumbnail strip, category filter pills, and **3 view modes** (`Large Cards`, `Architectural Grid`, `List Table`) with resilient image fallback. |
| `/projects/[slug]` | **Project Monograph** | Dynamic section ordering (Global & Per-Project), parallax hero, interactive **Before / After Slider**, **3D `.glb/.gltf` Model Viewer**, **Portrait/Landscape PDF Dossier Reader**, and categorized gallery plates (`Hero`, `Real`, `3D Render`, `Drawing/Plan`, `3D Snapshot`, `Old Site`, `Diagram`). |
| `/approach` | **Practice Methodology** | Three-pillar architectural philosophy (`Place · Time · Continuity`), pull quotes, studio imagery, and linked **Field Publications**. |
| `/blog` & `/blog/[slug]` | **Studio Journal** | Research essays, block-based long-form articles, embedded PDF monograph viewer (toggleable download permission), and rich OpenGraph SEO metadata. |
| `/contact` | **Auto-Drafting Brief Engine** | Multi-branch enquiry studio (`Project Commission`, `General Message`, `Careers`, `Craft & Engineering`, `Press & Lectures`) with one-click presets, real-time brief generation, and direct database + email dispatch. |

---

## ◈ Studio CMS Portal (`/admin`)

A custom editorial Content Management System built in the studio's own paper-and-ink aesthetic — protected by **salted password authentication** and optional **6-digit Email 2FA**, with non-technical labels, interactive `?` hover guidance, `react-toastify` alerts, and custom `ConfirmDialog` safeguards.

<details>
<summary><strong>Explore All 9 CMS Modules (Click to Expand)</strong></summary>

1. **Dashboard & Analytics**
   - Live KPIs: Unique Visitors, Total Views, Today's Views, Published Projects, Journal Posts, Unread Inquiries, and Hosted Media Files.
   - 14-day traffic bar chart, Most Visited Pages ranking, **Website Capacity & Monthly Usage Limits** (Media Hosting, Database Records, AI Daily Runs), and prioritized **Site Health Checklist**.
2. **Projects Portfolio & Global Layout Builder**
   - Grid & sortable List views with live page-view counts and totals row.
   - Full-width **Project Editor** (`Overview & Location`, `Publish & Status`, `Media, PDF & 3D`, `Content Blocks`, `Layout & Sequence`, `SEO & Share`).
   - Drag-and-drop gallery plate reordering, **PICK DB** selector, **CLEAN BROKEN PLATES** scanner, and **Global Project Layout & Sequence Builder** (reorder sections, aside/narrative columns, and gallery category grouping).
3. **Studio Journal / Blog**
   - Rich block editor (`Heading`, `Sub-Heading`, `Paragraph`, `Bullet/Numbered List`, `Image`, `Quote`), PDF reader settings, and DB cover picker.
4. **AI Social Media Studio & Search Reach**
   - Generates platform-ready kits for **Instagram**, **LinkedIn**, **X/Twitter**, **Pinterest**, and **Facebook** with live mockups, image downloads, and cached AI generations.
   - Bulk & per-page **Google Search SEO** generator (`metaTitle`, `metaDescription`, `keywords`, JSON-LD).
5. **Pages (`/approach` & `/contact`)**
   - Edit hero copy, pillars, studio office locations, and import Journal posts directly into **Field Publications**.
6. **Visualization & 3D Map**
   - Customize Map Style (`Contour Light`, `Contour Dark`, `Satellite`, `Minimal Mono`), terrain exaggeration, camera pitch/bearing, turntable orbit speed, typography, and theme colors.
7. **Messages & Inquiries**
   - Filter by `Unread`, `Priority ★`, or `Archived`, generate **AI Reply Suggestions** by tone (`Warm`, `Formal`, `Site Visit`), and **send emails directly from the CMS** via Resend.
8. **Storage & Media Library**
   - Live hosting & database quota bars, sortable/filterable Media & Plate Library (List & Grid), inline caption/category editing, duplicate detector & cleaner, and automatic reference cleanup on delete.
9. **Settings & Security**
   - Practice identity, logo upload, footer visitor counter toggle, JSON backup export, **Resend Email** setup, and **Admin Password + Email 2FA** controls.

</details>

---

## ⬡ Architecture & Data Flow

```mermaid
flowchart LR
    U["Visitor & Admin Browser"] -->|"3D Map, Portfolio, Journal, CMS"| NX["Next.js 15 App Router + API"]
    NX -->|"Projects, Blogs, Inquiries, Analytics, Config"| SB[("Supabase PostgreSQL")]
    NX -->|"Auto-WebP Images, Video, PDF, .GLB"| CL[("Cloudinary Media CDN")]
    NX -->|"SEO, Social Kits & Reply Drafts"| OR["OpenRouter AI (Fallback Chain)"]
    NX -->|"Direct Replies & 2FA OTP"| RS["Resend Email API"]
    U -->|"3D Topographic Tiles & Contours"| MT["MapLibre GL + MapTiler"]
```

---

## ▣ Design System & Typology Palette

Dovetail's visual language pairs warm Himalayan paper (`#FAF9F6`) with crisp `1px` architectural hairlines, `0px` sharp corners, editorial serif headlines, and technical monospace metadata.

| Token / Category | Hex | Usage |
| :--- | :---: | :--- |
| **Paper Canvas** | `#FAF9F6` | Primary background across public pages, CMS cards, toasts & modals |
| **Charcoal Ink** | `#1A1A1A` | Primary typography, active controls, hairline accents |
| **Conservation** | `#43A047` | Heritage & adaptive reuse map pins & badges |
| **Residential** | `#FBC02D` | Mountain homes & private residences |
| **Hospitality** | `#E53935` | Eco-resorts, wellness retreats & mountain lodges |
| **Interiors** | `#8E24AA` | Spatial interiors, cafés & craft studios |
| **Planning** | `#FB8C00` | Master planning & urban/riparian interventions |
| **Public** | `#2D6A4F` | Civic, cultural & community spaces |

---

## ⚙ Technology Stack

- **Framework & Runtime:** Next.js `15.x` (App Router), React `19`, TypeScript `5`, Zod validation
- **Cartography & 3D:** MapLibre GL (`3D Terrain + Contours`), MapTiler API, Three.js / `.glb` Interactive Architecture Viewer
- **Database & Auth:** Supabase (`@supabase/supabase-js`), custom scrypt password hashing + HTTP-only session & 2FA OTP
- **Media Pipeline:** Cloudinary signed uploads (auto `.webp` conversion, structured project/blog folders, CDN invalidation on delete)
- **AI & Communications:** OpenRouter API (multi-model fallback + DB response caching), Resend Email API
- **UI & Feedback:** Vanilla CSS architectural grid system, `react-toastify`, custom `ConfirmDialog`, `ResilientImg`, `InfoHint`

---

## 🚀 Getting Started

### Prerequisites
- **Node.js** `18+` (`20 LTS` recommended)
- **npm** or **yarn**

### 1. Clone & Install

```bash
git clone https://github.com/ksyamgar/dovetailF.git
cd dovetailF
npm install
```

### 2. Configure Environment Variables

Copy `.env.local.example` to `.env.local` and fill in your credentials:

```bash
cp .env.local.example .env.local
```

| Variable | Purpose |
| :--- | :--- |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase public anonymous key |
| `SUPABASE_SERVICE_ROLE_KEY` | Server-side Supabase key for CMS writes & analytics |
| `NEXT_PUBLIC_MAPTILER_KEY` | MapTiler terrain & topographic map key |
| `NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME` | Cloudinary cloud name for media CDN |
| `CLOUDINARY_API_KEY` / `CLOUDINARY_API_SECRET` | Signed media upload, auto-WebP conversion & deletion |
| `RESEND_API_KEY` / `CONTACT_NOTIFICATION_EMAIL` | Direct CMS email replies, inquiry alerts & 2FA codes |
| `OPENROUTER_API_KEY` / `OPENROUTER_MODEL` | AI SEO, Social Media Studio & reply suggestions |

### 3. Run Locally

```bash
npm run dev
```

Open **[http://localhost:3123](http://localhost:3123)** for the public site or **[http://localhost:3123/admin](http://localhost:3123/admin)** for the Studio CMS.

### Available Scripts

| Command | Description |
| :--- | :--- |
| `npm run dev` | Starts Next.js development server on port `3123` |
| `npm run build` | Builds optimized production bundle |
| `npm run start` | Runs production server on port `3123` |
| `npm run lint` | Runs Next.js / ESLint checks |
| `npx tsc --noEmit` | Type-checks the TypeScript codebase |

---

## 🗂 Project Structure

```text
├── app/
│   ├── page.tsx                  # 3D Topographic Map homepage
│   ├── projects/                 # Portfolio archive & dynamic [slug] project pages
│   ├── approach/                 # Practice philosophy & field publications
│   ├── blog/                     # Studio Journal & article monographs
│   ├── contact/                  # Auto-drafting enquiry & studio map page
│   ├── admin/                    # Protected Studio CMS Portal
│   └── api/                      # CMS, Auth/2FA, Cloudinary, AI, Email & Analytics APIs
├── components/
│   ├── admin/                    # 9 CMS tabs, ProjectEditorDrawer, LayoutBuilder, InfoHint
│   ├── map/                      # MapLibre 3D terrain & interactive pin markers
│   ├── projects/                 # Slideshow, Cards, Gallery, BeforeAfterSlider, ContentBlocks
│   ├── contact/                  # Preset-driven auto-drafting inquiry form
│   ├── viewer/                   # Interactive 3D .glb/.gltf model viewer
│   └── ui/                       # ResilientImg, PdfDocumentViewer, ToastProvider, ConfirmDialog
├── lib/
│   ├── cloudinary/               # Signed upload, WebP conversion & asset cleanup
│   ├── supabase/                 # Server & client database helpers
│   ├── data/                     # Projects, blog & site config loaders + seed data
│   └── ui/                       # Toastify notify wrapper & ConfirmDialog promise API
└── styles/
    └── globals.css               # Architectural grid, typography & Toastify editorial theme
```

---

## 🏔 Studio Locations

| Studio | Region | Elevation |
| :--- | :--- | :---: |
| **Palampur (Main Studio / HQ)** | Kangra Valley, Himachal Pradesh, India | `1,312 m ASL` |
| **Ladakh Field Studio** | Leh, Ladakh, India | `3,500 m ASL` |
| **Chandigarh Studio** | Chandigarh, India | `321 m ASL` |
| **Kathmandu Base** | Kathmandu, Nepal | `1,400 m ASL` |

---

<div align="center">

<sub>**Proprietary & Confidential** · © 2026 Dovetail Architecture · Built for Himalayan Architecture & Spatial Storytelling</sub>

</div>
