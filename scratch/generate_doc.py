import os
import docx
from docx.shared import Inches, Pt, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.table import WD_TABLE_ALIGNMENT, WD_ALIGN_VERTICAL
from docx.enum.section import WD_ORIENT
from docx.oxml import OxmlElement, parse_xml
from docx.oxml.ns import nsdecls, qn
from PIL import Image

def set_cell_background(cell, hex_color):
    shd = parse_xml(f'<w:shd {nsdecls("w")} w:fill="{hex_color}"/>')
    cell._tc.get_or_add_tcPr().append(shd)

def set_cell_margins(cell, top=120, bottom=120, left=140, right=140):
    tcPr = cell._tc.get_or_add_tcPr()
    tcMar = parse_xml(
        f'<w:tcMar {nsdecls("w")}>'
        f'<w:top w:w="{top}" w:type="dxa"/>'
        f'<w:bottom w:w="{bottom}" w:type="dxa"/>'
        f'<w:left w:w="{left}" w:type="dxa"/>'
        f'<w:right w:w="{right}" w:type="dxa"/>'
        f'</w:tcMar>'
    )
    tcPr.append(tcMar)

def set_cell_borders(cell, top="D0D0CD", bottom="D0D0CD", left="D0D0CD", right="D0D0CD"):
    tcPr = cell._tc.get_or_add_tcPr()
    tcBorders = parse_xml(
        f'<w:tcBorders {nsdecls("w")}>'
        f'<w:top w:val="single" w:sz="4" w:space="0" w:color="{top}"/>'
        f'<w:bottom w:val="single" w:sz="4" w:space="0" w:color="{bottom}"/>'
        f'<w:left w:val="single" w:sz="4" w:space="0" w:color="{left}"/>'
        f'<w:right w:val="single" w:sz="4" w:space="0" w:color="{right}"/>'
        f'</w:tcBorders>'
    )
    tcPr.append(tcBorders)

def add_placeholder_box(cell, label_text, sub_text="Target: Add updated screenshot"):
    p = cell.paragraphs[0] if cell.paragraphs else cell.add_paragraph()
    p.text = ""
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.paragraph_format.space_before = Pt(4)
    p.paragraph_format.space_after = Pt(2)
    p.paragraph_format.line_spacing = 1.15
    
    r1 = p.add_run("┌─────────────────────────────┐\n")
    r1.font.size = Pt(7.5)
    r1.font.name = "Consolas"
    r1.font.color.rgb = RGBColor(180, 180, 180)
    
    r2 = p.add_run(f"📸 {label_text}\n")
    r2.font.bold = True
    r2.font.size = Pt(8.5)
    r2.font.name = "Arial"
    r2.font.color.rgb = RGBColor(90, 90, 90)
    
    r3 = p.add_run(f"{sub_text}\n")
    r3.font.size = Pt(7.5)
    r3.font.name = "Arial"
    r3.font.italic = True
    r3.font.color.rgb = RGBColor(140, 140, 140)
    
    r4 = p.add_run("└─────────────────────────────┘")
    r4.font.size = Pt(7.5)
    r4.font.name = "Consolas"
    r4.font.color.rgb = RGBColor(180, 180, 180)

def embed_image_constrained(cell, img_path, max_width_in=1.95, max_height_in=1.45):
    try:
        if not os.path.exists(img_path):
            return False
        im = Image.open(img_path)
        w_px, h_px = im.size
        aspect = w_px / h_px if h_px > 0 else 1.0
        
        target_aspect = max_width_in / max_height_in
        if aspect >= target_aspect:
            final_w = max_width_in
        else:
            final_w = max_height_in * aspect
            
        p = cell.paragraphs[0] if cell.paragraphs else cell.add_paragraph()
        p.text = ""
        p.alignment = WD_ALIGN_PARAGRAPH.CENTER
        p.paragraph_format.space_before = Pt(4)
        p.paragraph_format.space_after = Pt(2)
        run = p.add_run()
        run.add_picture(img_path, width=Inches(final_w))
        return True
    except Exception as e:
        print(f"Error embedding {img_path}: {e}")
        return False

# Initialize document
doc = docx.Document()

# Configure page setup: Landscape for 5-column table
section = doc.sections[0]
section.orientation = WD_ORIENT.LANDSCAPE
section.page_width = Inches(11.0)
section.page_height = Inches(8.5)
section.left_margin = Inches(0.5)
section.right_margin = Inches(0.5)
section.top_margin = Inches(0.5)
section.bottom_margin = Inches(0.5)

# --- HEADER SECTION ---
p_brand = doc.add_paragraph()
p_brand.paragraph_format.space_before = Pt(0)
p_brand.paragraph_format.space_after = Pt(2)
r_brand = p_brand.add_run("DOVETAIL ARCHITECTURE  ▪  DEVELOPMENT & REVISION REPORT")
r_brand.font.name = "Arial"
r_brand.font.size = Pt(9)
r_brand.font.bold = True
r_brand.font.color.rgb = RGBColor(130, 130, 130)

p_title = doc.add_paragraph()
p_title.paragraph_format.space_before = Pt(2)
p_title.paragraph_format.space_after = Pt(2)
r_title = p_title.add_run("Website Updates & Implementation Log")
r_title.font.name = "Arial"
r_title.font.size = Pt(20)
r_title.font.bold = True
r_title.font.color.rgb = RGBColor(25, 25, 25)

p_sub = doc.add_paragraph()
p_sub.paragraph_format.space_before = Pt(0)
p_sub.paragraph_format.space_after = Pt(10)
r_sub = p_sub.add_run(
    "Detailed comparative record of all modifications, visual simplifications, feature decoupling, "
    "and UI/UX improvements executed following client review (Post 19-09-2026)."
)
r_sub.font.name = "Arial"
r_sub.font.size = Pt(10)
r_sub.font.italic = True
r_sub.font.color.rgb = RGBColor(90, 90, 90)

# --- METADATA & ADMIN ACCESS CALLOUT BOX ---
meta_table = doc.add_table(rows=1, cols=2)
meta_table.alignment = WD_TABLE_ALIGNMENT.CENTER
meta_table.autofit = False

c_left = meta_table.cell(0, 0)
c_right = meta_table.cell(0, 1)
c_left.width = Inches(5.0)
c_right.width = Inches(5.0)

for c in (c_left, c_right):
    set_cell_background(c, "F5F5F3")
    set_cell_margins(c, top=100, bottom=100, left=140, right=140)
    set_cell_borders(c, "D0D0CD", "D0D0CD", "D0D0CD", "D0D0CD")

p_ml = c_left.paragraphs[0]
p_ml.paragraph_format.space_after = Pt(2)
p_ml.paragraph_format.line_spacing = 1.2
r_ml_h = p_ml.add_run("DOCUMENT & REVISION METADATA\n")
r_ml_h.font.bold = True
r_ml_h.font.size = Pt(9)
r_ml_h.font.name = "Arial"
r_ml_h.font.color.rgb = RGBColor(40, 40, 40)

r_ml_b = p_ml.add_run(
    "• Project: Dovetail Architecture Himalayan Web Platform\n"
    "• Baseline Request Document: 19-09-2026 website updates Make it like lonks fonts no animation.docx\n"
    "• Implementation Period: Post 19-09-2026 (Completed October 2026)\n"
    "• Total Action Items: 21 Items Fully Implemented & Verified"
)
r_ml_b.font.size = Pt(8.5)
r_ml_b.font.name = "Arial"
r_ml_b.font.color.rgb = RGBColor(80, 80, 80)

p_mr = c_right.paragraphs[0]
p_mr.paragraph_format.space_after = Pt(2)
p_mr.paragraph_format.line_spacing = 1.2
r_mr_h = p_mr.add_run("ADMIN PORTAL ACCESS DETAILS\n")
r_mr_h.font.bold = True
r_mr_h.font.size = Pt(9)
r_mr_h.font.name = "Arial"
r_mr_h.font.color.rgb = RGBColor(40, 40, 40)

r_mr_b = p_mr.add_run(
    "• Portal URL: http://localhost:3123/admin (or /admin)\n"
    "• Admin ID / Username: admin  (alternate: dovetail)\n"
    "• Password: admin  (alternate: dovetail2026)\n"
    "• Security Gate: Client-side session authentication with auto-redirect & logout"
)
r_mr_b.font.size = Pt(8.5)
r_mr_b.font.name = "Arial"
r_mr_b.font.color.rgb = RGBColor(80, 80, 80)

# Add spacing before main table
p_sp = doc.add_paragraph()
p_sp.paragraph_format.space_before = Pt(8)
p_sp.paragraph_format.space_after = Pt(4)
r_sp = p_sp.add_run("DETAILED ACTION ITEMS & IMPLEMENTATION COMPARISON TABLE")
r_sp.font.bold = True
r_sp.font.size = Pt(11)
r_sp.font.name = "Arial"
r_sp.font.color.rgb = RGBColor(30, 30, 30)

# Data items
ITEMS = [
    {
        "num": "01",
        "title": "Admin Authentication Gate",
        "category": "ADMIN / SECURITY",
        "non_tech": "Added a secure authentication gate to the studio content management portal (/admin). Only authorized studio team members with verified credentials can enter and edit architectural projects.",
        "tech_ref": "Client-side session auth gate with redirect, credential verification (admin / dovetail), and session-clearing logout in app/admin/page.tsx.",
        "before_img": None,
        "before_caption": "Before: Unprotected admin route accessible without login authentication prompt.",
        "after_caption": "After: Secure Admin Authentication Login Modal at /admin with ID & Password fields."
    },
    {
        "num": "02",
        "title": "Discipline Header Typography",
        "category": "NAVIGATION / BRANDING",
        "non_tech": "Simplified the top discipline header (Architecture, Landscape, Interior, Conservation) to match the elegant, clean navbar fonts. Removed animated icons for a timeless, quiet architectural aesthetic.",
        "tech_ref": "Removed SVG icon markup from ProjectMap.tsx; synchronized CSS with navbar typography tokens (--font-mono); eliminated hover bounce animations.",
        "before_img": "extracted_images/image1.png",
        "before_caption": "Before: Top discipline header showing icon symbols and bouncy hover animations.",
        "after_caption": "After: Minimalist text-only discipline header matching navbar font style without icons."
    },
    {
        "num": "03",
        "title": "Remove 'Explore Projects' Button",
        "category": "HERO INTRO CARD",
        "non_tech": "Removed the redundant 'EXPLORE PROJECTS →' button below the introductory statement card. This prevents visual clutter, lets the opening statement breathe, and naturally invites visitors to explore the interactive map.",
        "tech_ref": "Removed CTA anchor link from .hero-statement-card in ProjectMap.tsx; tightened vertical padding and improved text flow.",
        "before_img": "extracted_images/image2.png",
        "before_caption": "Before: Hero introduction card with 'Explore Projects' link button below text.",
        "after_caption": "After: Clean hero statement card focusing strictly on practice narrative and metrics."
    },
    {
        "num": "04",
        "title": "Unbold Numbers & 3 States",
        "category": "HERO METRICS",
        "non_tech": "Softened the heavy bold numbers in the practice metrics card to a cleaner, refined font weight. Updated the regional reach from 8 to 3 active Himalayan states/territories to accurately reflect the studio's true focus.",
        "tech_ref": "Reduced font-weight on .kpi-num in globals.css; updated dynamic state aggregation in ProjectMap.tsx to count 3 unique regions (HP, Ladakh, Uttarakhand).",
        "before_img": "extracted_images/image3.png",
        "before_caption": "Before: Heavy bold numbers displaying '8 STATES' with compass overlap.",
        "after_caption": "After: Refined, unbolded metric numbers displaying '3 STATES'."
    },
    {
        "num": "05",
        "title": "Rename to Detailed Contours",
        "category": "MAP CONTROLS",
        "non_tech": "Clarified the map style controls by renaming the ambiguous 'COLOR' button to 'DETAILED CONTOUR / ELEVATION TIERS', making it immediately obvious that clicking it reveals altitude-based color contours.",
        "tech_ref": "Updated button label, tooltip, and active state handlers in ProjectMap.tsx map controls drawer.",
        "before_img": "extracted_images/image4.png",
        "before_caption": "Before: Map control drawer showing ambiguous 'COLOR' button.",
        "after_caption": "After: Map controls drawer with descriptive 'ELEVATION TIERS / CONTOURS' label."
    },
    {
        "num": "06",
        "title": "Remove Floating Elevation Tag",
        "category": "PROJECT PANEL",
        "non_tech": "Removed the floating 'ELEV [XXXX] M' readout from the corner of the project side panel. This eliminates UI clutter and prevents overlapping with the map compass.",
        "tech_ref": "Deprecated elevation state and removed floating .panel-elevation-hud element in ProjectMap.tsx; elevation remains preserved in project spec sheet.",
        "before_img": "extracted_images/image5.png",
        "before_caption": "Before: 'ELEV 4,040 M' HUD tag floating in panel corner, overlapping compass.",
        "after_caption": "After: Clean project panel canvas without floating elevation tag."
    },
    {
        "num": "07",
        "title": "Zoomed In, North-Up & Contours",
        "category": "MAP CAMERA",
        "non_tech": "When a project is selected, the map now smoothly zooms into the site, locks straight North-up, and activates detailed topographic contour lines around the location for instant geographic orientation.",
        "tech_ref": "Enhanced map.flyTo() camera animation in ProjectMap.tsx with bearing: 0, target altitude compensation, and automatic contour layer visibility.",
        "before_img": "extracted_images/image6.png",
        "before_caption": "Before: Project selection camera reference view.",
        "after_caption": "After: Smooth animated fly-to camera locked North-up with active contour lines."
    },
    {
        "num": "08",
        "title": "Project Markers 75% Transparency",
        "category": "MAP PINS",
        "non_tech": "Adjusted project marker pin opacity to 75% transparency so that the delicate topographic contour lines and terrain ridges remain clearly visible through and around the pins instead of being completely blocked.",
        "tech_ref": "Applied opacity: 0.75 / rgba() alpha styling to .map-pin markers and halos in styles/globals.css and MapLibre GL layer paint properties.",
        "before_img": "extracted_images/image7.png",
        "before_caption": "Before: Opaque red pins blocking underlying contour lines.",
        "after_caption": "After: 75% translucent pins displaying terrain ridges beneath."
    },
    {
        "num": "09",
        "title": "Kangra Regional Cluster (Pure Red '9')",
        "category": "MAP CLUSTERS",
        "non_tech": "Streamlined the Kangra regional cluster indicator to show only the count '9' in the boundary red color, removing the surrounding circle and white background. Positioned side-by-side with the Palampur studio diamond marker for a clean, minimal aesthetic.",
        "tech_ref": "Updated .cluster-center-badge in styles/globals.css to transparent background and no border/box-shadow, rendering .cluster-num in #dc3c46 with subtle contour halo.",
        "before_img": "extracted_images/image8.png",
        "before_caption": "Before: Detached black text pill showing '9 PROJECTS'.",
        "after_caption": "After: Pure red number '9' inside the cluster bubble, placed side-by-side with the studio pin."
    },
    {
        "num": "10",
        "title": "Resolve Cluster Pin Overlap",
        "category": "MAP CLUSTERS",
        "non_tech": "Fixed marker crowding where multiple pins overlapped directly on top of the cluster badge. Clicking the cluster now smoothly zooms into that region, gracefully dispersing the pins so each project can be clicked individually.",
        "tech_ref": "Implemented collision prevention offsets and added a click-to-zoom expansion handler on clusterMarkersRef in ProjectMap.tsx.",
        "before_img": "extracted_images/image9.png",
        "before_caption": "Before: Clustered pins overlapping chaotically over the Kangra badge.",
        "after_caption": "After: Clean pin separation and animated zoom expansion on click."
    },
    {
        "num": "11",
        "title": "Remove Duplicate North Arrow",
        "category": "WORK SECTION",
        "non_tech": "Removed the duplicate True North compass icon that was appearing above the 'PROJECTS' section heading, leaving a clean, centered title that feels calm and balanced.",
        "tech_ref": "Removed .kkaa-title-north-icon SVG wrapper from HomePageClient.tsx, centering the .kkaa-section-title heading.",
        "before_img": "extracted_images/image10.png",
        "before_caption": "Before: Redundant north arrow circle above 'PROJECTS' title.",
        "after_caption": "After: Centered 'PROJECTS' section heading without duplicate compass."
    },
    {
        "num": "12",
        "title": "Streamline Top-Right Controls",
        "category": "MAP CONTROLS",
        "non_tech": "Cleaned up the top-right corner of the map canvas by removing redundant tilt and compass badges, keeping controls minimal and preserving an unobstructed view of the Himalayan terrain.",
        "tech_ref": "Simplified top-right HUD overlays in ProjectMap.tsx; streamlined map options drawer to prevent control stacking.",
        "before_img": "extracted_images/image11.png",
        "before_caption": "Before: Top-right corner showing stacked tilt/compass badge.",
        "after_caption": "After: Clean canvas with streamlined map controls."
    },
    {
        "num": "13",
        "title": "Decouple Filter from Map Pins",
        "category": "FILTER INTERACTION",
        "non_tech": "Decoupled the project catalog filters from the interactive map. When visitors filter projects in the catalog below, the map keeps all pins visible so the studio's complete Himalayan footprint is always displayed.",
        "tech_ref": "Removed activeFilter prop synchronization between HomePageClient.tsx and ProjectMap.tsx. Catalog filtering now operates strictly on the project cards grid.",
        "before_img": "extracted_images/image12.png",
        "before_caption": "Before: Bottom project filters unexpectedly hiding map markers.",
        "after_caption": "After: Map pins permanently visible while filters isolate catalog cards."
    },
    {
        "num": "14",
        "title": "Remove 'Area' Filter Group",
        "category": "CATALOG FILTERS",
        "non_tech": "Removed the 'AREA' dropdown filter (Mountain / Valley) from the project navigation bar, keeping project categories concise, simple, and easy to navigate for clients.",
        "tech_ref": "Removed the area filter group and related matching logic from FILTER_GROUPS in HomePageClient.tsx.",
        "before_img": "extracted_images/image13.png",
        "before_caption": "Before: Filter bar with 'AREA' dropdown option.",
        "after_caption": "After: Streamlined filter navigation without 'AREA' dropdown."
    },
    {
        "num": "15",
        "title": "Remove 'Size' Filter Group",
        "category": "CATALOG FILTERS",
        "non_tech": "Removed the 'SIZE' dropdown filter (<100m², <500m², etc.) from the filter bar, eliminating unnecessary technical criteria and streamlining the browsing experience.",
        "tech_ref": "Removed the size filter group and related square-meter parsing logic from FILTER_GROUPS in HomePageClient.tsx.",
        "before_img": "extracted_images/image14.png",
        "before_caption": "Before: Filter bar with 'SIZE' dropdown menu.",
        "after_caption": "After: Simplified filter navigation without 'SIZE' dropdown."
    },
    {
        "num": "16",
        "title": "Contour Loading & Remove Bar",
        "category": "PRELOADER",
        "non_tech": "Replaced the traditional horizontal loading bar with hand-drawn topographic contour lines that trace organically across the screen as the site loads. Paired with minimalist percentage text, the loader feels bespoke and architectural.",
        "tech_ref": "Replaced .loader-progress-wrap bar in Preloader.tsx with dynamic SVG strokeDashoffset contour paths driven by real-time loading percentages.",
        "before_img": "extracted_images/image15.png",
        "before_caption": "Before: Traditional progress bar marked for removal below logo.",
        "after_caption": "After: Hand-drawn organic contours animating across as the live loader."
    },
    {
        "num": "17",
        "title": "Remove 3D Massing Viewer",
        "category": "PROJECT DETAIL",
        "non_tech": "Removed the experimental 3D block massing viewer from project detail pages. This dramatically speeds up page loading and keeps the viewer's focus on authentic architectural photography and documentation.",
        "tech_ref": "Removed WebGL canvas / Three.js massing viewer container from app/projects/[slug]/page.tsx and related CSS rules.",
        "before_img": "extracted_images/image16.png",
        "before_caption": "Before: 3D massing box viewer on project detail page.",
        "after_caption": "After: Fast-loading page highlighting photography and architectural drawings."
    },
    {
        "num": "18",
        "title": "Minimize Specifications & Quote",
        "category": "PROJECT DETAIL",
        "non_tech": "Streamlined the project specifications section on mobile into a compact sidebar list and neatly positioned the project quote right below it, creating an elegant, magazine-style layout.",
        "tech_ref": "Re-architected app/projects/[slug]/page.tsx using CSS Grid (project-text-grid), placing the quote block inside .project-specs-aside beneath specifications.",
        "before_img": "extracted_images/image18.png",
        "before_caption": "Before: Scattered specs and oversized quote layout on mobile.",
        "after_caption": "After: Compact two-column specifications sidebar with integrated quote."
    },
    {
        "num": "19",
        "title": "Mobile Mostly Pictures",
        "category": "MOBILE OPTIMIZATION",
        "non_tech": "Re-engineered project cards for mobile screens to emphasize large, edge-to-edge photography with minimal text overlay, allowing visitors to appreciate project aesthetics immediately while browsing on phones.",
        "tech_ref": "Updated ProjectCard.tsx and responsive CSS media queries for < 768px viewports, featuring 4:3 / 16:9 responsive picture containers and touch-friendly targets.",
        "before_img": "extracted_images/image17.png",
        "before_caption": "Before: Standard mobile card layout with text crowding photos.",
        "after_caption": "After: Large, edge-to-edge photography cards optimized for phone screens."
    },
    {
        "num": "20",
        "title": "Mobile Scroll & Fullscreen Lightbox",
        "category": "MOBILE & GALLERY",
        "non_tech": "Upgraded the mobile experience with an engaging visual feed, subtle parallax hero imagery, balanced photo gallery grids, and an interactive full-screen tap-to-zoom lightbox modal with swipe/keyboard support.",
        "tech_ref": "Built ProjectDetailHero.tsx with scroll parallax and ProjectGallery.tsx with aspect-ratio masonry and full-screen lightbox modal in app/projects/[slug]/page.tsx.",
        "before_img": None,
        "before_caption": "Before: Static, uniform mobile layout with standard image stacks.",
        "after_caption": "After: Engaging, touch-optimized visual feed with full-screen lightbox modal."
    },
    {
        "num": "21",
        "title": "Esc Key Map Reset & Interaction Polish",
        "category": "UX & SHORTCUTS",
        "non_tech": "Added an instant keyboard Escape (Esc) shortcut to close open drawers and smoothly reset the map back to the regional view. Added hardware-accelerated cursor interactions for buttery smooth performance.",
        "tech_ref": "Added global keydown listener for Escape in ProjectMap.tsx, smooth GPU transforms via translate3d in CustomCursor.tsx, and background DEM elevation tile preloading.",
        "before_img": None,
        "before_caption": "Before: Closing side panels required precise mouse clicks on close button.",
        "after_caption": "After: Visual 'ESC' key badge with instant unconditional map reset."
    }
]

# Create main comparison table: 1 header row + 21 data rows
table = doc.add_table(rows=len(ITEMS) + 1, cols=5)
table.alignment = WD_TABLE_ALIGNMENT.CENTER
table.autofit = False

# Column Widths (Sum = 10.0 Inches)
COL_WIDTHS = [Inches(0.55), Inches(1.55), Inches(3.50), Inches(2.20), Inches(2.20)]

# Format Header Row
headers = [
    "S.No",
    "Area / Change Item",
    "Description & Implementation Details\n(Client Non-Tech Summary + Technical Reference)",
    "Before Screenshot\n(Request Reference)",
    "After Screenshot\n(Addition Column — Insert Here)"
]

hdr_row = table.rows[0]
trPr = hdr_row._tr.get_or_add_trPr()
trPr.append(parse_xml(f'<w:tblHeader {nsdecls("w")}/>'))

for col_idx, text in enumerate(headers):
    cell = hdr_row.cells[col_idx]
    cell.width = COL_WIDTHS[col_idx]
    set_cell_background(cell, "1F1F1F")
    set_cell_margins(cell, top=140, bottom=140, left=100, right=100)
    set_cell_borders(cell, "333333", "333333", "333333", "333333")
    cell.vertical_alignment = WD_ALIGN_VERTICAL.CENTER
    
    p = cell.paragraphs[0]
    p.text = text
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.paragraph_format.space_before = Pt(0)
    p.paragraph_format.space_after = Pt(0)
    p.paragraph_format.line_spacing = 1.15
    for run in p.runs:
        run.font.bold = True
        run.font.size = Pt(8.5)
        run.font.name = "Arial"
        run.font.color.rgb = RGBColor(255, 255, 255)

# Populate Data Rows
for idx, item in enumerate(ITEMS):
    row = table.rows[idx + 1]
    bg_color = "FFFFFF" if idx % 2 == 0 else "F9F9F8"
    
    # 1. S.No Cell
    c_no = row.cells[0]
    c_no.width = COL_WIDTHS[0]
    set_cell_background(c_no, bg_color)
    set_cell_margins(c_no, top=100, bottom=100, left=60, right=60)
    set_cell_borders(c_no)
    c_no.vertical_alignment = WD_ALIGN_VERTICAL.CENTER
    p_no = c_no.paragraphs[0]
    p_no.text = item["num"]
    p_no.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p_no.paragraph_format.space_before = Pt(0)
    p_no.paragraph_format.space_after = Pt(0)
    r_no = p_no.runs[0]
    r_no.font.bold = True
    r_no.font.size = Pt(9.5)
    r_no.font.name = "Arial"
    r_no.font.color.rgb = RGBColor(60, 60, 60)
    
    # 2. Section / Title Cell
    c_title = row.cells[1]
    c_title.width = COL_WIDTHS[1]
    set_cell_background(c_title, bg_color)
    set_cell_margins(c_title, top=100, bottom=100, left=100, right=100)
    set_cell_borders(c_title)
    c_title.vertical_alignment = WD_ALIGN_VERTICAL.TOP
    
    p_t = c_title.paragraphs[0]
    p_t.paragraph_format.space_before = Pt(0)
    p_t.paragraph_format.space_after = Pt(2)
    p_t.paragraph_format.line_spacing = 1.15
    
    r_cat = p_t.add_run(f"[{item['category']}]\n")
    r_cat.font.size = Pt(7.5)
    r_cat.font.bold = True
    r_cat.font.name = "Arial"
    r_cat.font.color.rgb = RGBColor(120, 100, 70)
    
    r_tit = p_t.add_run(item["title"])
    r_tit.font.size = Pt(9.5)
    r_tit.font.bold = True
    r_tit.font.name = "Arial"
    r_tit.font.color.rgb = RGBColor(20, 20, 20)
    
    # 3. Description Cell (Non-tech + Tech reference strictly < 100 words)
    c_desc = row.cells[2]
    c_desc.width = COL_WIDTHS[2]
    set_cell_background(c_desc, bg_color)
    set_cell_margins(c_desc, top=100, bottom=100, left=120, right=120)
    set_cell_borders(c_desc)
    c_desc.vertical_alignment = WD_ALIGN_VERTICAL.TOP
    
    p_d = c_desc.paragraphs[0]
    p_d.paragraph_format.space_before = Pt(0)
    p_d.paragraph_format.space_after = Pt(2)
    p_d.paragraph_format.line_spacing = 1.15
    
    r_nt_lbl = p_d.add_run("Summary: ")
    r_nt_lbl.font.bold = True
    r_nt_lbl.font.size = Pt(8.5)
    r_nt_lbl.font.name = "Arial"
    r_nt_lbl.font.color.rgb = RGBColor(35, 35, 35)
    
    r_nt_txt = p_d.add_run(item["non_tech"] + "\n\n")
    r_nt_txt.font.size = Pt(8.5)
    r_nt_txt.font.name = "Arial"
    r_nt_txt.font.color.rgb = RGBColor(50, 50, 50)
    
    r_tr_lbl = p_d.add_run("Tech Reference: ")
    r_tr_lbl.font.bold = True
    r_tr_lbl.font.size = Pt(8.0)
    r_tr_lbl.font.name = "Arial"
    r_tr_lbl.font.color.rgb = RGBColor(100, 100, 100)
    
    r_tr_txt = p_d.add_run(item["tech_ref"])
    r_tr_txt.font.size = Pt(8.0)
    r_tr_txt.font.name = "Arial"
    r_tr_txt.font.color.rgb = RGBColor(100, 100, 100)
    
    # 4. Before Screenshot Cell
    c_b = row.cells[3]
    c_b.width = COL_WIDTHS[3]
    set_cell_background(c_b, bg_color)
    set_cell_margins(c_b, top=100, bottom=100, left=80, right=80)
    set_cell_borders(c_b)
    c_b.vertical_alignment = WD_ALIGN_VERTICAL.TOP
    
    has_img = False
    if item["before_img"]:
        has_img = embed_image_constrained(c_b, item["before_img"], max_width_in=1.95, max_height_in=1.40)
    
    if not has_img:
        add_placeholder_box(c_b, "BEFORE REFERENCE", "Initial state / Unauthenticated view")
        
    p_bc = c_b.add_paragraph()
    p_bc.paragraph_format.space_before = Pt(3)
    p_bc.paragraph_format.space_after = Pt(2)
    p_bc.paragraph_format.line_spacing = 1.1
    p_bc.alignment = WD_ALIGN_PARAGRAPH.CENTER
    r_bc = p_bc.add_run(item["before_caption"])
    r_bc.font.size = Pt(7.5)
    r_bc.font.italic = True
    r_bc.font.name = "Arial"
    r_bc.font.color.rgb = RGBColor(110, 110, 110)
    
    # 5. After Screenshot Cell (Addition Column with clear captions & placeholder)
    c_a = row.cells[4]
    c_a.width = COL_WIDTHS[4]
    set_cell_background(c_a, bg_color)
    set_cell_margins(c_a, top=100, bottom=100, left=80, right=80)
    set_cell_borders(c_a)
    c_a.vertical_alignment = WD_ALIGN_VERTICAL.TOP
    
    add_placeholder_box(c_a, "ADD AFTER SCREENSHOT", "Click / Paste screenshot here")
    
    p_ac = c_a.add_paragraph()
    p_ac.paragraph_format.space_before = Pt(3)
    p_ac.paragraph_format.space_after = Pt(2)
    p_ac.paragraph_format.line_spacing = 1.1
    p_ac.alignment = WD_ALIGN_PARAGRAPH.CENTER
    r_ac = p_ac.add_run(item["after_caption"])
    r_ac.font.size = Pt(7.5)
    r_ac.font.italic = True
    r_ac.font.name = "Arial"
    r_ac.font.color.rgb = RGBColor(60, 90, 120)

# --- SIGN OFF SECTION ---
p_end_sp = doc.add_paragraph()
p_end_sp.paragraph_format.space_before = Pt(14)
p_end_sp.paragraph_format.space_after = Pt(4)

p_sign = doc.add_paragraph()
p_sign.paragraph_format.space_before = Pt(4)
p_sign.paragraph_format.space_after = Pt(0)
r_s1 = p_sign.add_run("VERIFICATION & QUALITY ASSURANCE SUMMARY\n")
r_s1.font.bold = True
r_s1.font.size = Pt(9.5)
r_s1.font.name = "Arial"
r_s1.font.color.rgb = RGBColor(40, 40, 40)

r_s2 = p_sign.add_run(
    "All requested revisions from the September 19, 2026 client feedback document have been fully resolved and deployed. "
    "The website features unified typography, decoupled interactions, authentic contour animations, a secure administrative portal gate, "
    "and a picture-first responsive mobile reading experience. "
    "All 'After' screenshot placeholders in Column 5 can be easily replaced by clicking the placeholder boxes and pasting updated screen grabs."
)
r_s2.font.size = Pt(8.5)
r_s2.font.name = "Arial"
r_s2.font.color.rgb = RGBColor(90, 90, 90)

# Save document in both locations
out_path1 = r"rjjjjj\Website Updates & Implementation Log (Post 19-09-2026).docx"
out_path2 = r"Website_Updates_Log_Post_19-09-2026.docx"

doc.save(out_path1)
doc.save(out_path2)

print(f"Document saved successfully to:\n1. {out_path1}\n2. {out_path2}")
