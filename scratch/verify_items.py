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

def set_cell_margins(cell, top=100, bottom=100, left=140, right=140):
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

def set_cell_borders(cell, top="CCCCCC", bottom="CCCCCC", left="CCCCCC", right="CCCCCC"):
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

def add_placeholder_box(cell, label_text, sub_text, bg_color="F5F5F3", border_color="CCCCCC"):
    p = cell.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.paragraph_format.space_before = Pt(4)
    p.paragraph_format.space_after = Pt(4)
    p.paragraph_format.line_spacing = 1.15
    
    run1 = p.add_run(f"┌────────────────────────────┐\n")
    run1.font.size = Pt(7.5)
    run1.font.name = "Consolas"
    run1.font.color.rgb = RGBColor(160, 160, 160)
    
    run2 = p.add_run(f"📸 {label_text}\n")
    run2.font.bold = True
    run2.font.size = Pt(8.5)
    run2.font.name = "Arial"
    run2.font.color.rgb = RGBColor(90, 90, 90)
    
    run3 = p.add_run(f"{sub_text}\n")
    run3.font.size = Pt(7.5)
    run3.font.name = "Arial"
    run3.font.italic = True
    run3.font.color.rgb = RGBColor(130, 130, 130)
    
    run4 = p.add_run(f"└────────────────────────────┘")
    run4.font.size = Pt(7.5)
    run4.font.name = "Consolas"
    run4.font.color.rgb = RGBColor(160, 160, 160)

def embed_image_constrained(cell, img_path, max_width_in=1.95, max_height_in=1.45):
    try:
        im = Image.open(img_path)
        w_px, h_px = im.size
        aspect = w_px / h_px if h_px > 0 else 1.0
        
        target_aspect = max_width_in / max_height_in
        if aspect >= target_aspect:
            final_w = max_width_in
            final_h = max_width_in / aspect
        else:
            final_h = max_height_in
            final_w = max_height_in * aspect
            
        p = cell.add_paragraph()
        p.alignment = WD_ALIGN_PARAGRAPH.CENTER
        p.paragraph_format.space_before = Pt(3)
        p.paragraph_format.space_after = Pt(2)
        run = p.add_run()
        run.add_picture(img_path, width=Inches(final_w))
        return True
    except Exception as e:
        print(f"Error embedding {img_path}: {e}")
        return False

# Load data items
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
        "title": "Kangra Regional Cluster (9 Projects)",
        "category": "MAP CLUSTERS",
        "non_tech": "Refined the regional project cluster indicator showing '9 PROJ' in Himachal Pradesh. Styled the badge into a sleek, minimalist pill that sits harmoniously on the contour map without overwhelming neighboring landmarks.",
        "tech_ref": "Styled .cluster-badge-pill in ProjectMap.tsx with compact padding, subtle frosted backdrop blur, and high-contrast typography.",
        "before_img": "extracted_images/image8.png",
        "before_caption": "Before: Kangra project cluster indicator showing '9 PROJ'.",
        "after_caption": "After: Clean, unified regional cluster badge with subtle glow."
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

print(f"Total items defined: {len(ITEMS)}")

# Verify word count for each item
for item in ITEMS:
    total_words = len(item["non_tech"].split()) + len(item["tech_ref"].split())
    if total_words > 100:
        print(f"WARNING: Item {item['num']} exceeds 100 words ({total_words} words)")
    else:
        print(f"Item {item['num']}: {total_words} words (OK)")
