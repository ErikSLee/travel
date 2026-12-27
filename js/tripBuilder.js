// Interactive Trip JSON Builder (with Map Coordinate Picker)

function slugify(str) {
  return String(str || 'new-destination')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function isAdminMode() {
  const host = window.location.hostname;
  if (host === 'localhost' || host === '127.0.0.1') return true;
  const params = new URLSearchParams(window.location.search);
  return params.get('admin') === '1';
}

export class TripBuilder {
  constructor({ onRequestMapPick, onCancelMapPick }) {
    this.onRequestMapPick = onRequestMapPick;
    this.onCancelMapPick = onCancelMapPick;
    this.isAdmin = isAdminMode();

    this.modal = document.getElementById('builder-modal');
    this.openBtn = document.getElementById('open-builder-btn');
    this.closeBtn = document.getElementById('close-builder-btn');
    this.pickBtn = document.getElementById('pick-coords-btn');
    this.cancelPickBtn = document.getElementById('cancel-pick-btn');
    this.copyBtn = document.getElementById('copy-json-btn');
    this.outputEl = document.getElementById('builder-json-output');
    this.targetFileEl = document.getElementById('builder-target-file');

    if (this.openBtn) {
      this.openBtn.classList.toggle('hidden', !this.isAdmin);
    }

    this.fields = {
      section: document.getElementById('b-section'),
      year: document.getElementById('b-year'),
      name: document.getElementById('b-name'),
      region: document.getElementById('b-region'),
      lat: document.getElementById('b-lat'),
      lng: document.getElementById('b-lng'),
      dates: document.getElementById('b-dates'),
      tags: document.getElementById('b-tags'),
      summary: document.getElementById('b-summary'),
      story: document.getElementById('b-story'),
    };

    this._bindEvents();
    this.updatePreview();
  }

  _bindEvents() {
    this.openBtn.addEventListener('click', () => this.open());
    this.closeBtn.addEventListener('click', () => this.close());
    this.modal.addEventListener('click', (e) => {
      if (e.target === this.modal) this.close();
    });

    Object.values(this.fields).forEach((el) => {
      el.addEventListener('input', () => this.updatePreview());
      el.addEventListener('change', () => this.updatePreview());
    });

    this.pickBtn.addEventListener('click', () => {
      this.modal.classList.add('hidden');
      document.body.style.overflow = '';
      if (this.onRequestMapPick) this.onRequestMapPick();
    });

    this.cancelPickBtn.addEventListener('click', () => {
      if (this.onCancelMapPick) this.onCancelMapPick();
      this.open();
    });

    this.copyBtn.addEventListener('click', async () => {
      const text = this.outputEl.textContent;
      try {
        await navigator.clipboard.writeText(text);
        this.copyBtn.textContent = 'Copied!';
        setTimeout(() => {
          this.copyBtn.textContent = 'Copy JSON';
        }, 1800);
      } catch {
        this.copyBtn.textContent = 'Select & Copy';
      }
    });
  }

  open(defaultSection) {
    if (!this.isAdmin) return;
    if (defaultSection && ['international', 'us', 'national-parks', 'wisconsin', 'wisconsin-parks'].includes(defaultSection)) {
      this.fields.section.value = defaultSection;
    }
    this.updatePreview();
    this.modal.classList.remove('hidden');
    document.body.style.overflow = 'hidden';
  }

  close() {
    this.modal.classList.add('hidden');
    document.body.style.overflow = '';
  }

  applyPickedCoordinates(lat, lng) {
    this.fields.lat.value = lat;
    this.fields.lng.value = lng;
    this.open();
  }

  updatePreview() {
    const section = this.fields.section.value;
    const year = Number(this.fields.year.value) || new Date().getFullYear();
    const name = this.fields.name.value.trim() || 'New Destination';
    const region = this.fields.region.value.trim() || 'Region';
    const id = `${slugify(name)}-${year}`;
    const lat = Number(this.fields.lat.value) || 43.0731;
    const lng = Number(this.fields.lng.value) || -89.4012;
    const dates = this.fields.dates.value.trim() || `${year}`;
    const tags = this.fields.tags.value
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);
    const summary = this.fields.summary.value.trim() || 'A memorable stop along the journey.';
    const storyText =
      this.fields.story.value.trim() || 'Write your experience and favorite moments here.';

    const entry = {
      id,
      name,
      region,
      year,
      dates,
      duration: '4 days',
      travelStyle: 'Adventure',
      coordinates: { lat, lng },
      coverImage: `media/${section}/${id}/photos/cover.jpg`,
      summary,
      story: storyText.split(/\n+/).filter(Boolean),
      highlights: ['Highlight 1', 'Highlight 2'],
      favoriteSpots: [
        { name: 'Favorite Spot', type: 'Place', note: 'Why it stood out.' },
      ],
      tags: tags.length ? tags : ['Travel'],
      photos: [
        {
          src: `media/${section}/${id}/photos/photo-01.jpg`,
          caption: `${name} view`,
          date: dates,
        },
      ],
      movies: [
        {
          title: `${name} Highlight Reel`,
          type: 'local',
          src: `media/${section}/${id}/movies/highlight.mp4`,
          poster: `media/${section}/${id}/photos/cover.jpg`,
          duration: '1:30',
          description: 'Short clip from the trip.',
        },
      ],
    };

    this.targetFileEl.innerHTML = `Paste into <code>data/${section}.json</code>`;
    this.outputEl.textContent = JSON.stringify(entry, null, 2);
  }
}
