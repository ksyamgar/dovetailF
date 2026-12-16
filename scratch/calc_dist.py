import math

def project(lng, lat, zoom):
    # Web Mercator projection in pixels
    tile_size = 512
    n = 2.0 ** zoom
    x = (lng + 180.0) / 360.0 * tile_size * n
    lat_rad = math.radians(lat)
    y = (1.0 - math.asinh(math.tan(lat_rad)) / math.pi) / 2.0 * tile_size * n
    return x, y

office_lng = 76.5399
office_lat = 32.1196

# Current clusterLng and clusterLat:
# minLng = 76.3218, centerLng = 76.5204 -> clusterLng = (minLng + centerLng)/2 = 76.4211
# centerLat = 32.1335 -> clusterLat = 32.1335
cluster_lng_curr = (76.3218 + 76.5204) / 2
cluster_lat_curr = 32.1335

for z in [6.5, 7.0, 7.5, 8.0, 8.5, 9.0]:
    ox, oy = project(office_lng, office_lat, z)
    cx, cy = project(cluster_lng_curr, cluster_lat_curr, z)
    dx = ox - cx
    dy = oy - cy
    dist = math.hypot(dx, dy)
    print(f"Zoom {z}: cluster=({cx:.1f}, {cy:.1f}), office=({ox:.1f}, {oy:.1f}) -> dx={dx:.1f}px (office is east), dy={dy:.1f}px (office is south), dist={dist:.1f}px")
