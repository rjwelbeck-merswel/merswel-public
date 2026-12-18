# Approved city depth split

Master: `/merswel-photographic-city-dry.png` (1913×822). The prior approved curved-road master stays at `/merswel-distinct-fronts.png`. The gold skyline graphic is rebuilt from the same in-page SVG. Each visible source pixel belongs to one registered plate; the layer viewer verifies pixel-exact reassembly of the photographic base before enabling review. PNG export keeps the whole frame and transparency, so players stack at 0,0 without hand alignment.

Road guide: horizontal from x=0 through x=1912 at y=713. Asphalt is isolated from y=673 to y=766. The Build access remains on the Street plate.

Parking access: curved Build-side entry around x=692 next to the planted island. No city animation.

Review order: sky, skyline, storefronts, street, canal, foreground, projection surfaces. The masks are initial visible-pixel boundaries, not clean fills behind occluders. For next motion: first clean the foreground tree edges and fill what is hidden behind them; then model a water surface from the isolated canal rather than putting a moving gradient on the city. The store, street, and water stay separated. The public draft has no city motion; the existing UI controls are unchanged.

## Three working groups

**Background:** sky and city skyline, including the projections mounted at skyline depth. **Middle ground:** the storefront block, its raised pedestrian walkway, plaza, parked cars, corner storefront, rooftop wordmark, and façade projections. **Foreground:** the road and driveway, near trees/leaves, rocks and grass, and the canal sliver. Each group exports as its own registered PNG. Open Individual layers for the component plates.
