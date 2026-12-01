# Bundled course geometry

The offline catalogue contains Kloof Country Club, Wanderers Golf Club, Royal Johannesburg East, Eagle Canyon, Pretoria Country Club and Mount Edgecombe - The Lakes. The application precaches every pack listed by layout ID during installation.

The packs are derived from real course exports and use OpenStreetMap contributor data under the ODbL. See https://www.openstreetmap.org/copyright. The source checksums are recorded in each pack. Geographical matching checks are not a field survey. Tee distances and stroke indexes are only included where supported by appropriate sources.

For additional approved layouts, use reviewed, layout-specific OpenStreetMap element files with mapping/build-packs.js. Preserve source provenance and leave unresolved mappings out of the bundled catalogue.

## Bulk export

Courses > Export all maps downloads one fairway-all-course-maps.json file with saved course geometry, original extracts where present, and bundled packs. The file excludes the golfer profile, rounds, shots and GPS survey readings. Partial maps are included.
