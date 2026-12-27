// Destination Detail Modal, Photo Lightbox & Video Theater Player

import { FALLBACK_SVG, UNVISITED_FALLBACK_SVG } from './map.js';

const SCOPE_LABELS = {
  international: 'International',
  us: 'United States',
  'national-parks': 'National Park',
  wisconsin: 'Wisconsin',
  'wisconsin-parks': 'WI State Park',
};

function getYouTubeEmbedUrl(urlOrId) {
  if (!urlOrId) return null;
  if (/^[a-zA-Z0-9_-]{11}$/.test(urlOrId)) {
    return `https://www.youtube.com/embed/${urlOrId}?autoplay=1&rel=0`;
  }
  try {
    const u = new URL(urlOrId);
    if (u.hostname.includes('youtu.be')) {
      return `https://www.youtube.com/embed/${u.pathname.slice(1)}?autoplay=1&rel=0`;
    }
    const v = u.searchParams.get('v');
    if (v) return `https://www.youtube.com/embed/${v}?autoplay=1&rel=0`;
    if (u.pathname.includes('/embed/')) return `${urlOrId}?autoplay=1&rel=0`;
  } catch {
    return null;
  }
  return null;
}

function getVimeoEmbedUrl(urlOrId) {
  if (!urlOrId) return null;
  if (/^\d+$/.test(urlOrId)) {
    return `https://player.vimeo.com/video/${urlOrId}?autoplay=1`;
  }
  const match = String(urlOrId).match(/vimeo\.com\/(?:video\/)?(\d+)/);
  return match ? `https://player.vimeo.com/video/${match[1]}?autoplay=1` : null;
}

export class DetailController {
  constructor({ onLocateOnMap, onClose }) {
    this.onLocateOnMap = onLocateOnMap;
    this.onClose = onClose;

    this.currentDest = null;
    this.lightboxPhotos = [];
    this.lightboxIndex = 0;

    // Modal elements
    this.modal = document.getElementById('destination-modal');
    this.closeBtn = document.getElementById('close-detail-btn');
    this.mapJumpBtn = document.getElementById('detail-map-jump');
    this.tabs = document.querySelectorAll('.detail-tab');
    this.panes = document.querySelectorAll('.tab-pane');

    // Lightbox elements
    this.lightbox = document.getElementById('photo-lightbox');
    this.lightboxImg = document.getElementById('lightbox-img');
    this.lightboxCaption = document.getElementById('lightbox-caption-text');
    this.lightboxMeta = document.getElementById('lightbox-meta');

    // Video modal elements
    this.videoModal = document.getElementById('video-modal');
    this.videoTitle = document.getElementById('video-modal-title');
    this.videoDesc = document.getElementById('video-modal-desc');
    this.videoStage = document.getElementById('video-stage');

    this._bindEvents();
  }

  _bindEvents() {
    this.closeBtn.addEventListener('click', () => this.close());
    this.modal.addEventListener('click', (e) => {
      if (e.target === this.modal) this.close();
    });

    this.mapJumpBtn.addEventListener('click', () => {
      if (!this.currentDest) return;
      const dest = this.currentDest;
      this.close();
      if (this.onLocateOnMap) this.onLocateOnMap(dest);
    });

    this.tabs.forEach((tab) => {
      tab.addEventListener('click', () => this.switchTab(tab.dataset.tab));
    });

    // Lightbox controls
    document.getElementById('lightbox-close').addEventListener('click', () => this.closeLightbox());
    document.getElementById('lightbox-prev').addEventListener('click', () => this.stepLightbox(-1));
    document.getElementById('lightbox-next').addEventListener('click', () => this.stepLightbox(1));
    this.lightbox.addEventListener('click', (e) => {
      if (e.target === this.lightbox) this.closeLightbox();
    });

    // Video modal controls
    document.getElementById('close-video-btn').addEventListener('click', () => this.closeVideo());
    this.videoModal.addEventListener('click', (e) => {
      if (e.target === this.videoModal) this.closeVideo();
    });

    // Keyboard navigation
    document.addEventListener('keydown', (e) => {
      if (!this.lightbox.classList.contains('hidden')) {
        if (e.key === 'Escape') this.closeLightbox();
        if (e.key === 'ArrowLeft') this.stepLightbox(-1);
        if (e.key === 'ArrowRight') this.stepLightbox(1);
        return;
      }
      if (!this.videoModal.classList.contains('hidden')) {
        if (e.key === 'Escape') this.closeVideo();
        return;
      }
      if (!this.modal.classList.contains('hidden') && e.key === 'Escape') {
        this.close();
      }
    });
  }

  open(dest, initialTab = 'experiences') {
    this.currentDest = dest;

    const isUnvisited = dest.visited === false;
    const fallbackImg = isUnvisited ? UNVISITED_FALLBACK_SVG : FALLBACK_SVG;

    // Cover & header
    const coverImg = document.getElementById('detail-cover-img');
    coverImg.src = dest.coverImage || fallbackImg;
    coverImg.alt = dest.name;
    coverImg.onerror = () => {
      coverImg.src = fallbackImg;
    };

    const scopeBadge = document.getElementById('detail-scope-badge');
    scopeBadge.textContent = isUnvisited
      ? 'Not Visited'
      : SCOPE_LABELS[dest.section] || dest.section;
    scopeBadge.className = `scope-badge ${isUnvisited ? 'scope-unvisited' : `scope-${dest.section}`}`;

    const yearsText = isUnvisited
      ? 'Unvisited'
      : dest.yearsVisited && dest.yearsVisited.length > 1
        ? dest.yearsVisited.join(', ')
        : dest.year
          ? String(dest.year)
          : 'Visited';
    document.getElementById('detail-year-badge').textContent = yearsText;

    document.getElementById('detail-title').textContent = dest.name;
    document.getElementById('detail-location').textContent = dest.region;
    document.getElementById('detail-coords').textContent =
      `${dest.coordinates.lat.toFixed(4)}°, ${dest.coordinates.lng.toFixed(4)}°`;

    const gmapsLink = document.getElementById('detail-gmaps-link');
    if (gmapsLink) {
      gmapsLink.href = `https://www.google.com/maps/search/?api=1&query=${dest.coordinates.lat},${dest.coordinates.lng}`;
      gmapsLink.setAttribute('aria-label', `Open ${dest.name} in Google Maps`);
    }

    const officialLink = document.getElementById('detail-official-link');
    if (officialLink) {
      if (dest.officialUrl) {
        officialLink.href = dest.officialUrl;
        officialLink.textContent =
          dest.section === 'national-parks'
            ? 'Official NPS Site \u2197'
            : dest.section === 'wisconsin-parks'
              ? 'Official WI DNR Site \u2197'
              : 'Official Website \u2197';
        officialLink.setAttribute('aria-label', `Open official website for ${dest.name}`);
        officialLink.classList.remove('hidden');
      } else {
        officialLink.href = '#';
        officialLink.classList.add('hidden');
      }
    }

    // Tab counts
    const photos = dest.photos || [];
    const movies = dest.movies || [];
    document.getElementById('detail-photos-count').textContent = photos.length;
    document.getElementById('detail-movies-count').textContent = movies.length;

    // Render Experiences
    this._renderExperiences(dest);
    // Render Photos
    this._renderPhotos(photos, dest.name);
    // Render Movies
    this._renderMovies(movies, dest);

    this.switchTab(initialTab);
    this.modal.classList.remove('hidden');
    document.body.style.overflow = 'hidden';
    this.modal.querySelector('.detail-panel').scrollTop = 0;
  }

  close() {
    this.modal.classList.add('hidden');
    document.body.style.overflow = '';
    this.currentDest = null;
    if (this.onClose) this.onClose();
  }

  switchTab(tabName) {
    this.tabs.forEach((t) => {
      const isActive = t.dataset.tab === tabName;
      t.classList.toggle('active', isActive);
      t.setAttribute('aria-selected', String(isActive));
    });
    this.panes.forEach((p) => {
      p.classList.toggle('active', p.id === `tab-${tabName}`);
    });
  }

  _renderExperiences(dest) {
    const isUnvisited = dest.visited === false;
    const isWiPark = dest.section === 'wisconsin-parks';
    const parkCategory = isWiPark ? 'Wisconsin State Park' : 'US National Park';
    const mapName = isWiPark ? 'Wisconsin State Parks map' : 'National Parks map';
    const metaStrip = document.getElementById('detail-meta-strip');
    const metaItems = isUnvisited
      ? [
          { label: 'Status', value: 'Not Visited Yet' },
          { label: isWiPark ? 'Wisconsin Region' : 'State / Territory', value: dest.region },
          { label: 'Category', value: parkCategory },
        ]
      : [
          { label: 'When', value: dest.dates || String(dest.year) },
          { label: 'Duration', value: dest.duration || 'Multi-day trip' },
          { label: 'Travel Style', value: dest.travelStyle || 'Exploration' },
        ];
    if (!isUnvisited && dest.companions) {
      metaItems.push({ label: 'With', value: dest.companions });
    }

    metaStrip.innerHTML = metaItems
      .map(
        (m) => `
      <div class="meta-item">
        <span class="meta-item-label">${m.label}</span>
        <span class="meta-item-value ${isUnvisited && m.label === 'Status' ? 'is-unvisited-text' : ''}">${m.value}</span>
      </div>`
      )
      .join('');

    const storyEl = document.getElementById('detail-story');
    const paragraphs = Array.isArray(dest.story) ? dest.story : [dest.story || dest.summary];
    const noticeHtml = isUnvisited
      ? `<div class="unvisited-notice"><strong>Not Visited Yet:</strong> I have not visited ${dest.name} yet. It is marked in red on the ${mapName}.</div>`
      : '';
    storyEl.innerHTML = noticeHtml + paragraphs.map((p) => `<p>${p}</p>`).join('');

    const highlightsEl = document.getElementById('detail-highlights');
    const highlights = dest.highlights || [];
    highlightsEl.innerHTML = highlights.length
      ? highlights.map((h) => `<li>${h}</li>`).join('')
      : '<li>Add your favorite memories to the highlights array in JSON.</li>';

    const spotsEl = document.getElementById('detail-spots');
    const spots = dest.favoriteSpots || [];
    spotsEl.innerHTML = spots.length
      ? spots
          .map(
            (s) => `
        <div class="spot-item">
          <div>
            <span class="spot-name">${s.name}</span>
            ${s.type ? `<span class="spot-type">${s.type}</span>` : ''}
          </div>
          <p class="spot-note">${s.note}</p>
        </div>`
          )
          .join('')
      : '<p class="spot-note">No favorite spots recorded yet.</p>';

    const tagsEl = document.getElementById('detail-tags');
    tagsEl.innerHTML = (dest.tags || [])
      .map((tag) => `<span class="detail-tag">#${tag}</span>`)
      .join('');
  }

  _renderPhotos(photos, destName) {
    const grid = document.getElementById('detail-photos-grid');
    if (!photos.length) {
      grid.innerHTML = `<div class="media-empty">No photos added for ${destName} yet. Drop images in <code>media/${this.currentDest.section}/${this.currentDest.id}/photos/</code> and list them in JSON.</div>`;
      return;
    }

    grid.innerHTML = '';
    photos.forEach((photo, idx) => {
      const fig = document.createElement('figure');
      fig.className = 'photo-card';
      fig.innerHTML = `
        <img src="${photo.src}" alt="${photo.caption || destName}" loading="lazy" />
        <figcaption>
          ${photo.caption || destName}
          ${photo.date ? `<span class="photo-card-date">${photo.date}</span>` : ''}
        </figcaption>
      `;
      const img = fig.querySelector('img');
      img.addEventListener('error', () => {
        img.src = FALLBACK_SVG;
      });
      fig.addEventListener('click', () => this.openLightbox(photos, idx));
      grid.appendChild(fig);
    });
  }

  _renderMovies(movies, dest) {
    const grid = document.getElementById('detail-movies-grid');
    if (!movies.length) {
      grid.innerHTML = `<div class="media-empty">No movies added for ${dest.name} yet. Add local <code>.mp4</code> clips or YouTube/Vimeo links in JSON.</div>`;
      return;
    }

    grid.innerHTML = '';
    movies.forEach((movie) => {
      const card = document.createElement('article');
      card.className = 'movie-card';
      const sourceLabel =
        movie.type === 'youtube' ? 'YouTube' : movie.type === 'vimeo' ? 'Vimeo' : 'Movie Clip';

      card.innerHTML = `
        <div class="movie-thumb">
          <img src="${movie.poster || dest.coverImage || FALLBACK_SVG}" alt="${movie.title}" loading="lazy" />
          <span class="movie-source-badge">${sourceLabel}</span>
          ${movie.duration ? `<span class="movie-duration">${movie.duration}</span>` : ''}
          <div class="movie-play-badge">
            <span class="movie-play-circle" aria-hidden="true">
              <svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor">
                <polygon points="8,5 19,12 8,19" />
              </svg>
            </span>
          </div>
        </div>
        <div class="movie-body">
          <h4 class="movie-title">${movie.title}</h4>
          <p class="movie-desc">${movie.description || ''}</p>
        </div>
      `;

      const img = card.querySelector('img');
      img.addEventListener('error', () => {
        img.src = FALLBACK_SVG;
      });
      card.addEventListener('click', () => this.openVideo(movie));
      grid.appendChild(card);
    });
  }

  openLightbox(photos, startIndex) {
    this.lightboxPhotos = photos;
    this.lightboxIndex = startIndex;
    this._updateLightbox();
    this.lightbox.classList.remove('hidden');
  }

  stepLightbox(delta) {
    if (!this.lightboxPhotos.length) return;
    this.lightboxIndex =
      (this.lightboxIndex + delta + this.lightboxPhotos.length) % this.lightboxPhotos.length;
    this._updateLightbox();
  }

  _updateLightbox() {
    const photo = this.lightboxPhotos[this.lightboxIndex];
    this.lightboxImg.src = photo.src;
    this.lightboxImg.alt = photo.caption || '';
    this.lightboxCaption.textContent = photo.caption || '';
    const datePart = photo.date ? `${photo.date} · ` : '';
    this.lightboxMeta.textContent = `${datePart}${this.lightboxIndex + 1} of ${this.lightboxPhotos.length}`;
  }

  closeLightbox() {
    this.lightbox.classList.add('hidden');
  }

  openVideo(movie) {
    this.videoTitle.textContent = movie.title;
    this.videoDesc.textContent = movie.description || '';
    this.videoStage.innerHTML = '';

    if (movie.type === 'youtube') {
      const embed = getYouTubeEmbedUrl(movie.src);
      if (embed) {
        this.videoStage.innerHTML = `<iframe src="${embed}" title="${movie.title}" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe>`;
      }
    } else if (movie.type === 'vimeo') {
      const embed = getVimeoEmbedUrl(movie.src);
      if (embed) {
        this.videoStage.innerHTML = `<iframe src="${embed}" title="${movie.title}" allow="autoplay; fullscreen; picture-in-picture" allowfullscreen></iframe>`;
      }
    } else if (movie.type === 'local' || movie.type === 'mp4') {
      const video = document.createElement('video');
      video.controls = true;
      video.playsInline = true;
      video.preload = 'metadata';
      if (movie.poster) video.poster = movie.poster;
      const source = document.createElement('source');
      source.src = movie.src;
      source.type = movie.src.endsWith('.webm') ? 'video/webm' : 'video/mp4';
      video.appendChild(source);
      this.videoStage.appendChild(video);
      video.play().catch(() => {
        // Autoplay may be blocked by browser policy; user can click play on controls
      });
    }

    if (!this.videoStage.children.length) {
      this.videoStage.innerHTML = `
        <div class="video-placeholder-note">
          <strong>Ready for your travel movie!</strong>
          <p>Replace this sample entry's <code>src</code> with a local file path like <code>media/${this.currentDest?.section || 'us'}/${this.currentDest?.id || 'trip'}/movies/clip.mp4</code>, or set <code>"type": "youtube"</code> with a YouTube link.</p>
        </div>`;
    }

    this.videoModal.classList.remove('hidden');
  }

  closeVideo() {
    this.videoModal.classList.add('hidden');
    this.videoStage.innerHTML = '';
  }
}
