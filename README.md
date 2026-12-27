# Erik's Travel Atlas

An interactive personal travel journal and cartographic atlas showcasing destinations over the years — organized into **International**, **United States**, and **Wisconsin** sections, with interactive maps, photo galleries, movie reels, and trip experiences.

## Features

- **Three Dedicated Travel Sections + Overview**:
  - **All Travels** — World overview combining every destination with color-coded map pins.
  - **International Travel** — Focused on overseas trips with country stats and world map bounds.
  - **United States Travel** — Focused on US trips with state tracking and US map bounds.
  - **Wisconsin Travel** — Focused on home-state journeys across Lake Superior, Door County, the Driftless Area, State Parks, and the Lakefront.
- **Interactive Maps (Leaflet)**:
  - Switch between **Atlas** (Esri World Street Map), **OSM** (OpenStreetMap), and **Satellite** (Esri World Imagery) basemaps — zero API key required.
  - Hovering destination cards highlights pins on the map; clicking pins opens quick previews; clicking **Locate on Map** flies straight to the destination.
- **Organized Media & Experiences per Location**:
  - **Experiences Tab**: Narrative stories, trip metadata, highlights, and favorite spots.
  - **Photos Tab**: Responsive gallery with a full-screen keyboard-navigable **Lightbox**.
  - **Movies Tab**: Video theater supporting local `.mp4` / `.webm` clips as well as **YouTube** and **Vimeo** embeds.
- **Filter Across the Years**:
  - Filter by year, search by keyword, filter by tag or region, and toggle between **Cards Grid** and **Chronological Timeline** views.
- **Built-in `+ Add Trip` JSON Helper**:
  - Click **+ Add Trip** in the header and use **Pick on Map** to grab exact coordinates and generate ready-to-paste JSON.

## Project Structure

```text
travel/
├── index.html
├── styles/
│   └── main.css
├── js/
│   ├── app.js           # State, section routing, filters, grid & timeline views
│   ├── map.js           # Leaflet map controller, custom pins, basemap switcher
│   ├── detail.js        # Destination detail modal, photo lightbox & video player
│   └── tripBuilder.js   # Interactive "+ Add Trip" JSON generator
├── data/
│   ├── international.json
│   ├── us.json
│   └── wisconsin.json
└── media/
    ├── international/
    ├── us/
    └── wisconsin/
```

## Adding Your Own Destinations, Photos & Movies

1. **Add Media Files** (optional, or use hosted/YouTube/Vimeo links):
   Create a folder matching your destination `id`, for example:
   ```text
   media/wisconsin/door-county-2026/photos/cover.jpg
   media/wisconsin/door-county-2026/photos/sunset.jpg
   media/wisconsin/door-county-2026/movies/kayak-clip.mp4
   ```
2. **Add the Destination JSON**:
   Open `data/international.json`, `data/us.json`, or `data/wisconsin.json` and append an entry (you can generate one with the in-app **+ Add Trip** button):
   ```json
   {
     "id": "door-county-2026",
     "name": "Door County Peninsula",
     "region": "Northeast Wisconsin",
     "year": 2026,
     "dates": "October 2026",
     "duration": "3 days",
     "travelStyle": "Autumn Road Trip",
     "coordinates": { "lat": 45.1283, "lng": -87.2439 },
     "coverImage": "media/wisconsin/door-county-2026/photos/cover.jpg",
     "summary": "One-sentence summary of the trip.",
     "story": [
       "First paragraph of your experience.",
       "Second paragraph of your experience."
     ],
     "highlights": ["Eagle Tower overlook", "Cave Point waves"],
     "favoriteSpots": [
       { "name": "Cave Point County Park", "type": "Coastline", "note": "Limestone ledges on Lake Michigan." }
     ],
     "tags": ["Great Lakes", "Autumn"],
     "photos": [
       {
         "src": "media/wisconsin/door-county-2026/photos/sunset.jpg",
         "caption": "Sunset over Green Bay",
         "date": "Oct 12, 2026"
       }
     ],
     "movies": [
       {
         "title": "Kayaking Cave Point",
         "type": "local",
         "src": "media/wisconsin/door-county-2026/movies/kayak-clip.mp4",
         "poster": "media/wisconsin/door-county-2026/photos/cover.jpg",
         "duration": "1:45",
         "description": "Paddling along the limestone bluffs."
       },
       {
         "title": "Full Trip Recap",
         "type": "youtube",
         "src": "https://www.youtube.com/watch?v=YOUR_VIDEO_ID",
         "poster": "media/wisconsin/door-county-2026/photos/cover.jpg",
         "duration": "6:20",
         "description": "Highlights hosted on YouTube."
       }
     ]
   }
   ```

## Running Locally

Because the site loads JSON files via `fetch`, serve it with any static server:

```bash
python3 -m http.server 8000
```

Then open [http://localhost:8000](http://localhost:8000).

## Deploying to GitHub Pages

A GitHub Actions workflow is included at `.github/workflows/pages.yml`. In your repository settings on GitHub, go to **Settings → Pages → Source** and select **GitHub Actions** to publish automatically at `https://erikslee.github.io/travel/`.
