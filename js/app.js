// Main Application Controller for Erik's Travel Atlas

import { TravelMap, FALLBACK_SVG, UNVISITED_FALLBACK_SVG } from './map.js';
import { DetailController } from './detail.js';
import { TripBuilder } from './tripBuilder.js';

const SECTION_META = {
  all: {
    eyebrow: 'Personal Travel Archive',
    title: "Everywhere We've Wandered",
    description:
      'An interactive atlas of destinations across the globe, across the United States, and close to home in Wisconsin — organized by year with photos, movies, and stories from each stop.',
    regionLabel: 'Regions',
  },
  international: {
    eyebrow: 'International Travel',
    title: 'Passports & Distant Horizons',
    description:
      'Overseas adventures across continents — historic cities, coastal rail journeys, mountain passes, and cultural discoveries.',
    regionLabel: 'Countries',
  },
  us: {
    eyebrow: 'United States Travel',
    title: 'Coast to Coast Across the US',
    description:
      'National parks, iconic road trips, rugged coastlines, and memorable American cities explored over the years.',
    regionLabel: 'States',
  },
  'national-parks': {
    eyebrow: 'US National Parks',
    title: "America's National Parks",
    description:
      'Tracking all 63 US National Parks — gold markers show parks visited over the years, and red markers indicate parks not yet visited.',
    regionLabel: 'States',
  },
  wisconsin: {
    eyebrow: 'Wisconsin Travel',
    title: 'Home State: Exploring Wisconsin',
    description:
      'From the sea caves of the Apostle Islands and Door County bluffs to the Driftless valleys, state parks, and lakefront favorites.',
    regionLabel: 'WI Regions',
  },
  'wisconsin-parks': {
    eyebrow: 'Wisconsin State Parks',
    title: 'Wisconsin State Parks & Forests',
    description:
      'Tracking Wisconsin State Parks & State Forests across the state — emerald markers show parks visited over the years, and red markers indicate parks not yet visited.',
    regionLabel: 'WI Regions',
  },
};

const SCOPE_LABELS = {
  international: 'International',
  us: 'United States',
  'national-parks': 'National Park',
  wisconsin: 'Wisconsin',
  'wisconsin-parks': 'WI State Park',
};

const state = {
  allDestinations: [],
  section: 'all',
  year: 'all',
  tag: 'all',
  search: '',
  viewMode: 'grid', // 'grid' | 'timeline'
};

let mapController;
let detailController;
let tripBuilder;

async function loadData() {
  const sources = [
    { section: 'international', path: 'data/international.json' },
    { section: 'us', path: 'data/us.json' },
    { section: 'national-parks', path: 'data/national-parks.json' },
    { section: 'wisconsin', path: 'data/wisconsin.json' },
    { section: 'wisconsin-parks', path: 'data/wisconsin-parks.json' },
  ];

  const results = await Promise.all(
    sources.map(async ({ section, path }) => {
      const res = await fetch(path);
      if (!res.ok) throw new Error(`Failed to load ${path}`);
      const items = await res.json();
      return items.map((item) => ({ ...item, section }));
    })
  );

  // Sort visited first, newest year first, then alphabetically
  state.allDestinations = results
    .flat()
    .sort((a, b) => {
      const av = a.visited === false ? 0 : 1;
      const bv = b.visited === false ? 0 : 1;
      if (av !== bv) return bv - av;
      return (b.year || 0) - (a.year || 0) || a.name.localeCompare(b.name);
    });
}

function getSectionDestinations() {
  if (state.section === 'all') {
    return state.allDestinations.filter(
      (d) => d.section !== 'national-parks' && d.section !== 'wisconsin-parks'
    );
  }
  return state.allDestinations.filter((d) => d.section === state.section);
}

function getFilteredDestinations() {
  const q = state.search.trim().toLowerCase();
  return getSectionDestinations().filter((d) => {
    if (state.year === 'visited') {
      if (d.visited === false) return false;
    } else if (state.year === 'unvisited') {
      if (d.visited !== false) return false;
    } else if (state.year !== 'all') {
      const years = d.yearsVisited?.length ? d.yearsVisited : d.year ? [d.year] : [];
      if (!years.includes(Number(state.year))) return false;
    }
    if (state.tag !== 'all' && !(d.tags || []).includes(state.tag)) {
      return false;
    }
    if (q) {
      const haystack = [
        d.name,
        d.region,
        d.summary,
        ...(d.tags || []),
        ...(Array.isArray(d.story) ? d.story : [d.story || '']),
      ]
        .join(' ')
        .toLowerCase();
      if (!haystack.includes(q)) return false;
    }
    return true;
  });
}

function renderHeroAndStats() {
  const meta = SECTION_META[state.section];
  const hero = document.getElementById('section-hero');
  hero.dataset.theme = state.section;

  document.getElementById('hero-eyebrow').textContent = meta.eyebrow;
  document.getElementById('hero-title').textContent = meta.title;
  document.getElementById('hero-description').textContent = meta.description;
  document.getElementById('stat-regions-label').textContent = meta.regionLabel;

  const sectionItems = getSectionDestinations();
  const visitedItems = sectionItems.filter((d) => d.visited !== false);
  const hasUnvisited = visitedItems.length < sectionItems.length;
  const uniqueRegions = new Set(visitedItems.map((d) => d.region));
  const totalPhotos = sectionItems.reduce((sum, d) => sum + (d.photos?.length || 0), 0);
  const totalMovies = sectionItems.reduce((sum, d) => sum + (d.movies?.length || 0), 0);

  document.getElementById('stat-destinations').textContent = hasUnvisited
    ? `${visitedItems.length} / ${sectionItems.length}`
    : sectionItems.length;
  document.getElementById('stat-regions').textContent = uniqueRegions.size;
  document.getElementById('stat-photos').textContent = totalPhotos;
  document.getElementById('stat-movies').textContent = totalMovies;
}

function renderFilterOptions() {
  const sectionItems = getSectionDestinations();

  // Years
  const yearSet = new Set();
  sectionItems.forEach((d) => {
    const years = d.yearsVisited?.length ? d.yearsVisited : d.year ? [d.year] : [];
    years.forEach((y) => yearSet.add(y));
  });
  const years = Array.from(yearSet).sort((a, b) => b - a);
  const hasUnvisited = sectionItems.some((d) => d.visited === false);

  if (
    state.year !== 'all' &&
    state.year !== 'visited' &&
    state.year !== 'unvisited' &&
    !years.includes(Number(state.year))
  ) {
    state.year = 'all';
  }

  const pillsEl = document.getElementById('year-pills');
  pillsEl.innerHTML = '';

  const allPill = document.createElement('button');
  allPill.type = 'button';
  allPill.className = `year-pill ${state.year === 'all' ? 'active' : ''}`;
  allPill.textContent = hasUnvisited ? `All (${sectionItems.length})` : 'All Years';
  allPill.addEventListener('click', () => {
    state.year = 'all';
    renderAll({ fitMap: true });
  });
  pillsEl.appendChild(allPill);

  if (hasUnvisited) {
    const visitedCount = sectionItems.filter((d) => d.visited !== false).length;
    const unvisitedCount = sectionItems.length - visitedCount;
    [
      ['visited', `Visited (${visitedCount})`],
      ['unvisited', `Not Visited (${unvisitedCount})`],
    ].forEach(([key, label]) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `year-pill ${state.year === key ? 'active' : ''}`;
      btn.textContent = label;
      btn.addEventListener('click', () => {
        state.year = key;
        renderAll({ fitMap: true });
      });
      pillsEl.appendChild(btn);
    });
  }

  years.forEach((y) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `year-pill ${String(state.year) === String(y) ? 'active' : ''}`;
    btn.textContent = String(y);
    btn.addEventListener('click', () => {
      state.year = String(y);
      renderAll({ fitMap: true });
    });
    pillsEl.appendChild(btn);
  });

  // Tags
  const tagSet = new Set();
  sectionItems.forEach((d) => (d.tags || []).forEach((t) => tagSet.add(t)));
  const tags = Array.from(tagSet).sort();

  const tagSelect = document.getElementById('tag-select');
  if (state.tag !== 'all' && !tags.includes(state.tag)) {
    state.tag = 'all';
  }
  tagSelect.innerHTML =
    '<option value="all">All Tags</option>' +
    tags
      .map(
        (t) =>
          `<option value="${t}" ${state.tag === t ? 'selected' : ''}>${t}</option>`
      )
      .join('');

  // Region quick-chips
  const regionCounts = new Map();
  sectionItems.forEach((d) => {
    regionCounts.set(d.region, (regionCounts.get(d.region) || 0) + 1);
  });
  const chipsEl = document.getElementById('region-chips');
  chipsEl.innerHTML = '';
  Array.from(regionCounts.entries())
    .sort((a, b) => a[0].localeCompare(b[0]))
    .forEach(([region, count]) => {
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className = 'region-chip';
      chip.textContent = count > 1 ? `${region} (${count})` : region;
      chip.addEventListener('click', () => {
        const searchInput = document.getElementById('search-input');
        state.search = state.search.toLowerCase() === region.toLowerCase() ? '' : region;
        searchInput.value = state.search;
        renderAll({ fitMap: true });
      });
      chipsEl.appendChild(chip);
    });
}

function createDestinationCard(dest) {
  const isUnvisited = dest.visited === false;
  const card = document.createElement('article');
  card.className = `dest-card ${isUnvisited ? 'is-unvisited' : ''}`;
  card.tabIndex = 0;
  card.setAttribute('role', 'button');
  card.setAttribute('aria-label', `Open ${dest.name}`);

  const photoCount = dest.photos?.length || 0;
  const movieCount = dest.movies?.length || 0;
  const scopeClass = isUnvisited ? 'scope-unvisited' : `scope-${dest.section}`;
  const scopeText = isUnvisited ? 'Not Visited' : SCOPE_LABELS[dest.section];
  const yearText = isUnvisited ? 'Unvisited' : dest.year || 'Visited';
  const fallbackImg = isUnvisited ? UNVISITED_FALLBACK_SVG : FALLBACK_SVG;

  card.innerHTML = `
    <div class="dest-card-media">
      <img src="${dest.coverImage || fallbackImg}" alt="${dest.name}" loading="lazy" />
      <div class="dest-card-badges">
        <span class="scope-badge ${scopeClass}">${scopeText}</span>
        <span class="year-badge">${yearText}</span>
      </div>
    </div>
    <div class="dest-card-body">
      <div class="dest-card-region">${dest.region}</div>
      <h3 class="dest-card-title">${dest.name}</h3>
      <p class="dest-card-summary">${dest.summary}</p>
      <div class="dest-card-footer">
        ${
          isUnvisited
            ? `<span class="unvisited-status-pill">Not Visited Yet</span>`
            : `<div class="media-pills">
          <span class="media-pill" title="Photos">
            <svg viewBox="0 0 20 20" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.8">
              <rect x="2.5" y="4" width="15" height="12" rx="2" />
              <circle cx="7.5" cy="8.5" r="1.4" />
              <path d="M3.5 14l4-4 3 3 2.5-2.5 3.5 3.5" stroke-linejoin="round" />
            </svg>
            ${photoCount}
          </span>
          <span class="media-pill" title="Movies">
            <svg viewBox="0 0 20 20" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.8">
              <rect x="2.5" y="4.5" width="11" height="11" rx="2" />
              <path d="M13.5 8.5l4-2.5v8l-4-2.5z" stroke-linejoin="round" />
            </svg>
            ${movieCount}
          </span>
        </div>`
        }
        <span class="card-cta">${isUnvisited ? 'View Park' : 'Explore'} &rarr;</span>
      </div>
    </div>
  `;

  const img = card.querySelector('img');
  img.addEventListener('error', () => {
    img.src = fallbackImg;
  });

  card.addEventListener('mouseenter', () => mapController.highlightMarker(dest.id, true));
  card.addEventListener('mouseleave', () => mapController.highlightMarker(dest.id, false));
  card.addEventListener('click', () => openDestination(dest));
  card.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      openDestination(dest);
    }
  });

  return card;
}

function renderDestinations(filtered) {
  const container = document.getElementById('destinations-container');
  const emptyState = document.getElementById('empty-state');
  container.innerHTML = '';

  if (!filtered.length) {
    emptyState.classList.remove('hidden');
    return;
  }
  emptyState.classList.add('hidden');

  if (state.viewMode === 'grid') {
    container.className = 'destinations-grid';
    filtered.forEach((dest) => container.appendChild(createDestinationCard(dest)));
    return;
  }

  // Chronological Timeline View
  container.className = 'destinations-timeline';
  const grouped = new Map();
  filtered.forEach((dest) => {
    const key = dest.visited === false ? -1 : dest.year || 0;
    if (!grouped.has(key)) grouped.set(key, []);
    grouped.get(key).push(dest);
  });

  Array.from(grouped.entries())
    .sort((a, b) => b[0] - a[0])
    .forEach(([yearKey, items]) => {
      const isUnvisitedGroup = yearKey === -1;
      const yearLabel = isUnvisitedGroup
        ? 'Not Visited'
        : yearKey === 0
          ? 'Visited'
          : String(yearKey);
      const countLabel = isUnvisitedGroup
        ? `${items.length} unvisited`
        : `${items.length} ${items.length === 1 ? 'trip' : 'trips'}`;
      const group = document.createElement('div');
      group.className = 'timeline-year-group';
      group.innerHTML = `
        <div class="timeline-year-marker">
          <span class="timeline-year-num ${isUnvisitedGroup ? 'is-unvisited-heading' : ''}">${yearLabel}</span>
          <span class="timeline-year-count">${countLabel}</span>
        </div>
        <div class="timeline-items"></div>
      `;

      const listEl = group.querySelector('.timeline-items');
      items.forEach((dest) => {
        const isUnvisited = dest.visited === false;
        const fallbackImg = isUnvisited ? UNVISITED_FALLBACK_SVG : FALLBACK_SVG;
        const card = document.createElement('article');
        card.className = `timeline-card ${isUnvisited ? 'is-unvisited' : ''}`;
        const photoCount = dest.photos?.length || 0;
        const movieCount = dest.movies?.length || 0;
        card.innerHTML = `
          <div class="timeline-card-media">
            <img src="${dest.coverImage || fallbackImg}" alt="${dest.name}" loading="lazy" />
          </div>
          <div class="timeline-card-body">
            <div>
              <div class="timeline-card-top">
                <span class="scope-badge ${isUnvisited ? 'scope-unvisited' : `scope-${dest.section}`}">${isUnvisited ? 'Not Visited' : SCOPE_LABELS[dest.section]}</span>
                <span class="timeline-dates">${isUnvisited ? 'Not visited yet' : dest.dates || dest.year}</span>
              </div>
              <h3 class="dest-card-title">${dest.name}</h3>
              <div class="dest-card-region">${dest.region}</div>
              <p class="dest-card-summary">${dest.summary}</p>
            </div>
            <div class="dest-card-footer">
              ${
                isUnvisited
                  ? `<span class="unvisited-status-pill">Not Visited Yet</span>`
                  : `<div class="media-pills">
                <span class="media-pill">${photoCount} photos</span>
                <span class="media-pill">${movieCount} ${movieCount === 1 ? 'movie' : 'movies'}</span>
              </div>`
              }
              <span class="card-cta">${isUnvisited ? 'View Park' : 'Open Story'} &rarr;</span>
            </div>
          </div>
        `;
        const img = card.querySelector('img');
        img.addEventListener('error', () => {
          img.src = fallbackImg;
        });
        card.addEventListener('mouseenter', () => mapController.highlightMarker(dest.id, true));
        card.addEventListener('mouseleave', () => mapController.highlightMarker(dest.id, false));
        card.addEventListener('click', () => openDestination(dest));
        listEl.appendChild(card);
      });

      container.appendChild(group);
    });
}

function renderAll({ fitMap = false } = {}) {
  document.querySelectorAll('.nav-tab').forEach((tab) => {
    tab.classList.toggle('active', tab.dataset.section === state.section);
  });

  renderHeroAndStats();
  renderFilterOptions();
  const filtered = getFilteredDestinations();
  renderDestinations(filtered);
  mapController.renderDestinations(filtered, state.section, { fit: fitMap });
}

function openDestination(dest) {
  window.history.replaceState(null, '', `#destination/${dest.id}`);
  detailController.open(dest);
}

function setSection(section, { updateHash = true } = {}) {
  if (!SECTION_META[section]) section = 'all';
  state.section = section;
  state.year = 'all';
  state.tag = 'all';
  state.search = '';
  document.getElementById('search-input').value = '';
  if (updateHash) {
    window.history.replaceState(null, '', `#${section}`);
  }
  renderAll({ fitMap: true });
}

function handleInitialHash() {
  const hash = window.location.hash.replace(/^#/, '');
  if (!hash) {
    renderAll({ fitMap: true });
    return;
  }
  if (hash.startsWith('destination/')) {
    const id = hash.slice('destination/'.length);
    const match = state.allDestinations.find((d) => d.id === id);
    if (match) {
      state.section = match.section;
      renderAll({ fitMap: true });
      detailController.open(match);
      return;
    }
  }
  if (SECTION_META[hash]) {
    setSection(hash, { updateHash: false });
    return;
  }
  renderAll({ fitMap: true });
}

function bindUI() {
  // Section nav tabs
  document.querySelectorAll('.nav-tab').forEach((tab) => {
    tab.addEventListener('click', () => setSection(tab.dataset.section));
  });

  document.getElementById('brand-link').addEventListener('click', (e) => {
    e.preventDefault();
    setSection('all');
  });

  // Basemap switcher
  document.querySelectorAll('.basemap-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.basemap-btn').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      mapController.setBasemap(btn.dataset.layer);
    });
  });

  document.getElementById('reset-map-btn').addEventListener('click', () => {
    mapController.fitToVisible();
  });

  // Search & Tag filters
  document.getElementById('search-input').addEventListener('input', (e) => {
    state.search = e.target.value;
    renderAll({ fitMap: false });
  });

  document.getElementById('tag-select').addEventListener('change', (e) => {
    state.tag = e.target.value;
    renderAll({ fitMap: true });
  });

  // Grid vs Timeline toggle
  document.querySelectorAll('.view-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.view-btn').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      state.viewMode = btn.dataset.view;
      renderDestinations(getFilteredDestinations());
    });
  });

  // Clear filters
  document.getElementById('clear-filters-btn').addEventListener('click', () => {
    state.year = 'all';
    state.tag = 'all';
    state.search = '';
    document.getElementById('search-input').value = '';
    renderAll({ fitMap: true });
  });
}

async function init() {
  mapController = new TravelMap('travel-map', {
    onOpenDestination: (dest) => openDestination(dest),
    onPickCoordinates: (lat, lng) => tripBuilder.applyPickedCoordinates(lat, lng),
  });

  detailController = new DetailController({
    onLocateOnMap: (dest) => {
      document.querySelector('.map-section').scrollIntoView({ behavior: 'smooth' });
      mapController.focusDestination(dest);
    },
    onClose: () => {
      window.history.replaceState(null, '', `#${state.section}`);
    },
  });

  tripBuilder = new TripBuilder({
    onRequestMapPick: () => {
      document.querySelector('.map-section').scrollIntoView({ behavior: 'smooth' });
      mapController.setPickingMode(true);
    },
    onCancelMapPick: () => {
      mapController.setPickingMode(false);
    },
  });

  bindUI();

  try {
    await loadData();
    handleInitialHash();
  } catch (err) {
    console.error(err);
    document.getElementById('destinations-container').innerHTML = `
      <div class="empty-state">
        <p class="empty-title">Could not load travel data.</p>
        <p class="empty-sub">If opening locally, run a quick local server (<code>python3 -m http.server 8000</code>) so browser fetch can read <code>data/*.json</code>.</p>
      </div>`;
  }
}

init();
