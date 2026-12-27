// Interactive Leaflet Map Controller for Erik's Travel Atlas

const BASEMAPS = {
  atlas: {
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}',
    attribution: 'Tiles &copy; Esri &mdash; Source: Esri, DeLorme, NAVTEQ, TomTom, Intermap, USGS, FAO, NPS',
    maxZoom: 19,
  },
  osm: {
    url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    maxZoom: 19,
  },
  satellite: {
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    attribution: 'Tiles &copy; Esri &mdash; Source: Esri, Maxar, Earthstar Geographics',
    maxZoom: 18,
  },
};

// Default camera presets for each section when no filtered markers override them
const SECTION_VIEWS = {
  all: { center: [28, -20], zoom: 2 },
  international: { center: [24, 15], zoom: 2 },
  us: { center: [39.5, -98.35], zoom: 4 },
  'national-parks': { center: [39.5, -98.35], zoom: 4 },
  wisconsin: { center: [44.65, -89.65], zoom: 7 },
  'wisconsin-parks': { center: [44.65, -89.65], zoom: 7 },
};

const FALLBACK_SVG =
  'data:image/svg+xml;charset=UTF-8,' +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 500">
      <defs>
        <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#2c4a52"/>
          <stop offset="100%" stop-color="#1c242b"/>
        </linearGradient>
      </defs>
      <rect width="800" height="500" fill="url(#g)"/>
      <circle cx="400" cy="230" r="46" fill="none" stroke="#faf8f4" stroke-opacity="0.35" stroke-width="3"/>
      <text x="400" y="315" fill="#faf8f4" fill-opacity="0.7" font-family="sans-serif" font-size="22" text-anchor="middle">Travel Destination</text>
    </svg>`
  );

export class TravelMap {
  constructor(elementId, { onOpenDestination, onPickCoordinates }) {
    this.elementId = elementId;
    this.onOpenDestination = onOpenDestination;
    this.onPickCoordinates = onPickCoordinates;

    this.map = L.map(elementId, {
      center: SECTION_VIEWS.all.center,
      zoom: SECTION_VIEWS.all.zoom,
      minZoom: 2,
      worldCopyJump: true,
      scrollWheelZoom: true,
    });

    this.tileLayers = {};
    Object.entries(BASEMAPS).forEach(([key, cfg]) => {
      this.tileLayers[key] = L.tileLayer(cfg.url, {
        attribution: cfg.attribution,
        maxZoom: cfg.maxZoom,
      });
    });

    this.activeLayerKey = 'atlas';
    this.tileLayers.atlas.addTo(this.map);

    this.markersLayer = L.layerGroup().addTo(this.map);
    this.markerById = new Map();
    this.currentSection = 'all';
    this.currentDestinations = [];
    this.isPickingCoords = false;

    this.map.on('click', (e) => {
      if (!this.isPickingCoords) return;
      const lat = Number(e.latlng.lat.toFixed(4));
      const lng = Number(e.latlng.lng.toFixed(4));
      this.setPickingMode(false);
      if (this.onPickCoordinates) {
        this.onPickCoordinates(lat, lng);
      }
    });
  }

  setBasemap(layerKey) {
    if (!this.tileLayers[layerKey] || layerKey === this.activeLayerKey) return;
    this.map.removeLayer(this.tileLayers[this.activeLayerKey]);
    this.tileLayers[layerKey].addTo(this.map);
    this.activeLayerKey = layerKey;
  }

  setPickingMode(active) {
    this.isPickingCoords = active;
    const shell = document.querySelector('.map-shell');
    const banner = document.getElementById('map-picker-banner');
    if (shell) shell.classList.toggle('picking-coords', active);
    if (banner) banner.classList.toggle('hidden', !active);
  }

  renderDestinations(destinations, section, { fit = true } = {}) {
    this.currentSection = section;
    this.currentDestinations = destinations;
    this.markersLayer.clearLayers();
    this.markerById.clear();

    destinations.forEach((dest) => {
      const icon = L.divIcon({
        className: 'atlas-pin-wrapper',
        html: `<div class="atlas-pin pin-${dest.section}" data-pin-id="${dest.id}"><span class="atlas-pin-inner"></span></div>`,
        iconSize: [28, 28],
        iconAnchor: [14, 28],
        popupAnchor: [0, -28],
      });

      const marker = L.marker([dest.coordinates.lat, dest.coordinates.lng], {
        icon,
        title: `${dest.name} (${dest.year})`,
      });

      marker.bindPopup(() => this._buildPopupElement(dest), {
        maxWidth: 270,
        closeButton: true,
      });

      marker.addTo(this.markersLayer);
      this.markerById.set(dest.id, marker);
    });

    const countEl = document.getElementById('map-visible-count');
    if (countEl) {
      countEl.textContent = `${destinations.length} ${destinations.length === 1 ? 'pin' : 'pins'}`;
    }

    this._updateLegend(section);

    if (fit) {
      this.fitToVisible();
    }
  }

  fitToVisible() {
    if (this.currentDestinations.length === 0) {
      const view = SECTION_VIEWS[this.currentSection] || SECTION_VIEWS.all;
      this.map.flyTo(view.center, view.zoom, { duration: 0.7 });
      return;
    }

    if (this.currentDestinations.length === 1) {
      const d = this.currentDestinations[0];
      const targetZoom = d.section === 'wisconsin' ? 9 : 6;
      this.map.flyTo([d.coordinates.lat, d.coordinates.lng], targetZoom, { duration: 0.7 });
      return;
    }

    const bounds = L.latLngBounds(
      this.currentDestinations.map((d) => [d.coordinates.lat, d.coordinates.lng])
    );

    const maxZoom =
      this.currentSection === 'wisconsin' || this.currentSection === 'wisconsin-parks'
        ? 8
        : this.currentSection === 'us' || this.currentSection === 'national-parks'
          ? 5
          : 4;

    this.map.flyToBounds(bounds, {
      padding: [48, 48],
      maxZoom,
      duration: 0.75,
    });
  }

  focusDestination(dest) {
    const marker = this.markerById.get(dest.id);
    const zoom = dest.section === 'wisconsin' ? 9 : 6;
    this.map.flyTo([dest.coordinates.lat, dest.coordinates.lng], zoom, { duration: 0.8 });
    if (marker) {
      setTimeout(() => marker.openPopup(), 450);
    }
  }

  highlightMarker(destId, highlighted) {
    const pinEl = document.querySelector(`[data-pin-id="${destId}"]`);
    if (pinEl) {
      pinEl.classList.toggle('is-highlighted', highlighted);
    }
  }

  _updateLegend(section) {
    const items = document.querySelectorAll('.map-legend .legend-item');
    items.forEach((item) => {
      const scope = item.dataset.scope;
      const show =
        section === 'all'
          ? scope !== 'national-parks' && scope !== 'wisconsin-parks'
          : section === scope;
      item.style.display = show ? 'inline-flex' : 'none';
    });
  }

  _buildPopupElement(dest) {
    const wrap = document.createElement('div');
    wrap.className = 'popup-card';

    const photoCount = dest.photos?.length || 0;
    const movieCount = dest.movies?.length || 0;

    wrap.innerHTML = `
      <div class="popup-img-wrap">
        <img src="${dest.coverImage || FALLBACK_SVG}" alt="${dest.name}" />
        <span class="popup-year">${dest.year}</span>
      </div>
      <div class="popup-body">
        <div class="popup-region">${dest.region}</div>
        <h3 class="popup-title">${dest.name}</h3>
        <p class="popup-summary">${dest.summary}</p>
        <div class="popup-footer">
          <span class="popup-counts">${photoCount} photos · ${movieCount} ${movieCount === 1 ? 'movie' : 'movies'}</span>
          <button type="button" class="popup-open-btn">Explore &rarr;</button>
        </div>
      </div>
    `;

    const img = wrap.querySelector('img');
    img.addEventListener('error', () => {
      img.src = FALLBACK_SVG;
    });

    wrap.querySelector('.popup-open-btn').addEventListener('click', () => {
      this.map.closePopup();
      if (this.onOpenDestination) {
        this.onOpenDestination(dest);
      }
    });

    return wrap;
  }
}

export { FALLBACK_SVG };
