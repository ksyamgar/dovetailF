import math

def project(lng, lat, zoom):
    tile_size = 512
    n = 2.0 ** zoom
    x = (lng + 180.0) / 360.0 * tile_size * n
    lat_rad = math.radians(lat)
    y = (1.0 - math.asinh(math.tan(lat_rad)) / math.pi) / 2.0 * tile_size * n
    return x, y

office_lng = 76.5399
office_lat = 32.1196

# If cluster center is at 76.41, 32.12:
for c_lng in [76.40, 76.41, 76.42]:
    print(f"\n--- Testing clusterLng = {c_lng} ---")
    for z in [6.5, 7.0, 7.5, 8.0]:
        ox, oy = project(office_lng, office_lat, z)
        cx, cy = project(c_lng, 32.12, z)
        dx = ox - cx
        dy = oy - cy
        print(f"  Zoom {z}: dx = {dx:.1f}px (studio to the right), dy = {dy:.1f}px")
