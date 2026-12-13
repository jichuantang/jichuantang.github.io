// Image buttons and direct diagram links share one native modal on each page.
(function () {
  'use strict';

  const triggers = document.querySelectorAll('main .image-trigger, main a[href^="img/"]');
  if (!triggers.length) return;

  const viewer = document.createElement('dialog');
  viewer.className = 'image-viewer';
  viewer.setAttribute('aria-label', 'Image preview');
  viewer.innerHTML = `
    <span class="viewer-count" aria-live="polite"></span>
    <button type="button" class="viewer-close" aria-label="Close preview" autofocus>
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14M19 5 5 19"/></svg>
    </button>
    <button type="button" class="viewer-zoom" aria-label="Zoom in">
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <circle cx="10" cy="10" r="7"/><path d="m15 15 6 6M7 10h6"/><path class="plus" d="M10 7v6"/>
      </svg>
    </button>
    <button type="button" class="viewer-prev" aria-label="Previous image">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 5-7 7 7 7"/></svg>
    </button>
    <div class="viewer-stage"><img alt=""></div>
    <button type="button" class="viewer-next" aria-label="Next image">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 5 7 7-7 7"/></svg>
    </button>
    <div class="viewer-caption" aria-live="polite"></div>`;
  document.body.append(viewer);

  const stage = viewer.querySelector('.viewer-stage');
  const photo = stage.querySelector('img');
  const caption = viewer.querySelector('.viewer-caption');
  const count = viewer.querySelector('.viewer-count');
  const zoom = viewer.querySelector('.viewer-zoom');
  const previous = viewer.querySelector('.viewer-prev');
  const next = viewer.querySelector('.viewer-next');
  let group, index;

  function fit() {
    viewer.classList.remove('is-zoomed');
    photo.style.width = '';
    zoom.setAttribute('aria-label', 'Zoom in');
  }

  // Zoom into the selected part of a poster. Native scrolling handles panning.
  function toggleZoom(event) {
    if (viewer.classList.contains('is-zoomed')) return fit();
    if (!photo.naturalWidth) return;
    const rect = photo.getBoundingClientRect();
    const x = event.target === photo ? (event.clientX - rect.left) / rect.width : 0.5;
    const y = event.target === photo ? (event.clientY - rect.top) / rect.height : 0.5;
    viewer.classList.add('is-zoomed');
    zoom.setAttribute('aria-label', 'Zoom out');
    photo.style.width = Math.max(photo.naturalWidth, rect.width * 2) + 'px';
    stage.scrollLeft = photo.width * x - stage.clientWidth / 2;
    stage.scrollTop = photo.height * y - stage.clientHeight / 2;
  }

  function show(position) {
    index = (position + group.length) % group.length;
    const item = group[index];
    const thumb = item.querySelector('img');
    const label = item.closest('figure')?.querySelector('figcaption');
    fit();
    photo.alt = thumb ? thumb.alt : item.textContent.trim();
    photo.src = thumb ? thumb.src : item.href;
    caption.textContent = label ? label.textContent.trim() : '';
    previous.hidden = next.hidden = group.length === 1;
    count.textContent = group.length > 1 ? (index + 1) + ' / ' + group.length : '';
  }

  triggers.forEach(trigger => {
    trigger.setAttribute('aria-haspopup', 'dialog');
    trigger.addEventListener('click', event => {
      if (trigger.href && (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey)) return;
      event.preventDefault();
      const section = trigger.closest('.priority-cards, .news-cards, .publications, .gallery-grid, .news-list, #projects');
      group = section && !trigger.href ? Array.from(section.querySelectorAll('.image-trigger')) : [trigger];
      show(group.indexOf(trigger));
      viewer.showModal();
    });
  });

  photo.addEventListener('load', () => {
    photo.style.setProperty('--ratio', photo.naturalWidth / photo.naturalHeight);
    photo.style.setProperty('--preferred', Math.min(photo.naturalWidth * 2, Math.max(800, photo.naturalWidth)) + 'px');
  });
  photo.addEventListener('click', toggleZoom);
  zoom.addEventListener('click', toggleZoom);
  previous.addEventListener('click', () => show(index - 1));
  next.addEventListener('click', () => show(index + 1));
  viewer.querySelector('.viewer-close').addEventListener('click', () => viewer.close());
  viewer.addEventListener('click', event => {
    if (event.target === viewer || event.target === stage) viewer.close();
  });
  viewer.addEventListener('keydown', event => {
    if (group.length < 2 || viewer.classList.contains('is-zoomed')) return;
    if (event.key === 'ArrowLeft') show(index - 1);
    if (event.key === 'ArrowRight') show(index + 1);
  });
  // Escape and focus restoration are provided by showModal().
  viewer.addEventListener('close', () => {
    photo.removeAttribute('src');
    fit();
  });
})();
