/* Academic affiliations, in reverse chronological order. All dates, places
   and links are in the HTML. The map is a visual enhancement only. */
(function () {
  'use strict';

  const root = document.getElementById('netmap');
  if (!root) return;
  const svg = root.querySelector('.netmap-svg');
  const places = Array.from(root.querySelectorAll('.netmap-place'));
  if (!svg || !places.length) return;

  function draw(tag, parent, attrs) {
    const el = document.createElementNS('http://www.w3.org/2000/svg', tag);
    for (const key in attrs) el.setAttribute(key, attrs[key]);
    parent.appendChild(el);
    return el;
  }

  // world-dots.svg starts at 169° W, 78° N, with three units per degree.
  // Use the next copy of the Americas to show the shorter Pacific crossing.
  const arcs = draw('g', svg, {});
  const parts = places.map(place => {
    const lon = Number(place.dataset.lon);
    const x = (lon + (lon < 0 ? 360 : 0) + 169) * 3;
    const y = (78 - Number(place.dataset.lat)) * 3;
    const current = place.classList.contains('is-hub');
    const node = draw('g', svg, { class: 'netmap-node' + (current ? ' is-hub' : '') });
    const ring = draw('circle', node, { class: 'netmap-ring', cx: x, cy: y });
    const dot = draw('circle', node, { class: 'netmap-dot', cx: x, cy: y });
    const label = draw('text', node, {
      class: 'netmap-city', 'text-anchor': 'end', 'dominant-baseline': 'central'
    });
    label.textContent = place.dataset.city;
    return { place, current, x, y, node, ring, dot, label };
  });

  const hub = parts.find(part => part.current);
  if (!hub) return;
  const prior = parts.filter(part => part !== hub);
  prior.forEach(part => {
    const mid = (part.x + hub.x) / 2;
    part.arc = draw('path', arcs, {
      class: 'netmap-arc', d: 'M' + part.x + ' ' + part.y + ' Q' + mid + ' -25 ' + hub.x + ' ' + hub.y
    });
  });

  // Keep dots at exact coordinates. Space the neighboring labels independently.
  const northToSouth = prior.slice().sort((a, b) => a.y - b.y);
  const west = Math.min(...parts.map(part => part.x));
  function resize() {
    const width = svg.getBoundingClientRect().width;
    if (!width) return;
    const box = svg.viewBox.baseVal;
    const unit = box.width / width;
    const font = width < 390 ? 12 : 13;
    const gap = (font + 5) * unit;
    // Allow room for the westernmost label and the gold marker at the right.
    box.x = Math.min(660, Math.max(hub.x - box.width + 14 * unit, west - 84 * unit));
    const rows = northToSouth.map(part => part.y);
    for (let i = 1; i < rows.length; i++) {
      rows[i] = Math.max(rows[i], rows[i - 1] + gap);
    }
    const shift = Math.max(0, ...rows.map((row, i) => row - northToSouth[i].y)) / 2;
    northToSouth.forEach((part, i) => {
      part.label.setAttribute('x', part.x - 9 * unit);
      part.label.setAttribute('y', rows[i] - shift);
    });
    hub.label.setAttribute('x', Math.min(hub.x + 42 * unit, box.x + box.width - 6 * unit));
    hub.label.setAttribute('y', hub.y + 19 * unit);
    parts.forEach(part => {
      const radius = part.current ? 6 : Math.min(4.5, width / 82);
      part.dot.setAttribute('r', radius * unit);
      part.ring.setAttribute('r', (radius + 4) * unit);
      part.label.setAttribute('font-size', font * unit);
    });
  }
  resize();
  if (window.ResizeObserver) new ResizeObserver(resize).observe(svg);
  else window.addEventListener('resize', resize);

  // Show the most recent transition at rest, and a single connection on hover or focus.
  let hovered, focused;
  function highlight() {
    const active = hovered || focused;
    const origin = active && active !== hub ? active : prior[0];
    parts.forEach(part => {
      part.place.classList.toggle('is-active', part === active);
      part.node.classList.toggle('is-active', part === active);
      if (part.arc) part.arc.classList.toggle('is-active', part === origin);
    });
  }
  parts.forEach(part => {
    part.place.addEventListener('mouseenter', () => { hovered = part; highlight(); });
    part.place.addEventListener('mouseleave', () => { hovered = null; highlight(); });
    part.place.addEventListener('focusin', () => { focused = part; highlight(); });
    part.place.addEventListener('focusout', () => { focused = null; highlight(); });
  });
  highlight();
})();
