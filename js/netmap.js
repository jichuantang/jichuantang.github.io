/* Plots academic affiliations on the home page and highlights the map
   location for the card in use. Uses the same projection as
   img/world-dots.svg:  x = ((lon - LON0) mod 360) * K,  y = (LAT0 - lat) * K
   Without JavaScript the cards below the map still list every institution. */
(function () {
  'use strict';

  var root = document.getElementById('netmap');
  if (!root || !document.createElementNS) return;

  var NS = 'http://www.w3.org/2000/svg';
  var K = 3, LON0 = -169, LAT0 = 78, W = 360 * K;
  var svg = root.querySelector('.netmap-svg');
  var places = Array.prototype.slice.call(root.querySelectorAll('.netmap-place'));
  var hubEl = root.querySelector('.netmap-place.is-hub');
  if (!svg || !hubEl) return;

  // Sizes in CSS pixels, converted to map units on resize so dots, lines and
  // labels keep the same on-screen size on phones and wide screens.
  var PX = { hub: 6.5, node: 5, ring: 1.6, arc: 1.6, font: 11.5, gap: 9, halo: 3 };
  var sized = [];

  function project(el) {
    var lat = parseFloat(el.getAttribute('data-lat'));
    var lon = parseFloat(el.getAttribute('data-lon'));
    return [((((lon - LON0) % 360) + 360) % 360) * K, (LAT0 - lat) * K];
  }
  function make(tag, attrs, parent) {
    var n = document.createElementNS(NS, tag);
    for (var k in attrs) n.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(n);
    return n;
  }
  function r1(v) { return Math.round(v * 10) / 10; }

  var arcLayer = make('g', { 'class': 'netmap-arcs' }, svg);
  var nodeLayer = make('g', { 'class': 'netmap-nodes' }, svg);
  var cityLayer = make('g', { 'class': 'netmap-cities' }, svg);
  var hub = project(hubEl);
  var bottom = svg.viewBox.baseVal.height;

  function addCity(place, p, direction) {
    var name = place.getAttribute('data-city');
    if (!name) return null;
    var t = make('text', { x: r1(p[0]), y: r1(p[1]), 'class': 'netmap-city',
      'text-anchor': direction < 0 ? 'end' : 'start', 'dominant-baseline': 'central' }, cityLayer);
    t.textContent = name;
    return t;
  }

  function addArc(p) {
    var cx = (hub[0] + p[0]) / 2;
    var cy = Math.max(0, (hub[1] + p[1]) / 2 - Math.abs(p[0] - hub[0]) * 0.2);
    var d = 'M' + r1(hub[0]) + ' ' + r1(hub[1]) + 'Q' + r1(cx) + ' ' + r1(cy) + ' ' + r1(p[0]) + ' ' + r1(p[1]);
    var arc = make('path', { d: d, 'class': 'netmap-arc' }, arcLayer);
    sized.push([arc, 'stroke-width', PX.arc]);
    return arc;
  }

  var parts = places.map(function (place) {
    var p = project(place);
    var isHub = place === hubEl;
    var direction = place.getAttribute('data-city-side') === 'left' ? -1 : 1;
    var node = make('g', { 'class': isHub ? 'netmap-node is-hub' : 'netmap-node' }, nodeLayer);
    var dot = make('circle', { cx: r1(p[0]), cy: r1(p[1]), 'class': 'netmap-dot' }, node);
    sized.push([dot, 'r', isHub ? PX.hub : PX.node], [dot, 'stroke-width', PX.ring]);
    bottom = Math.max(bottom, p[1] + 36);
    return {
      place: place, node: node, arc: isHub ? null : addArc(p),
      city: addCity(place, p, direction), position: p, direction: direction
    };
  });
  // Include any future locations farther south than the default crop.
  svg.viewBox.baseVal.height = bottom;

  function resize() {
    var w = svg.getBoundingClientRect().width;
    if (!w) return;
    var u = W / w; // map units per CSS pixel
    sized.forEach(function (s) { s[0].setAttribute(s[1], Math.round(s[2] * u * 100) / 100); });
    parts.forEach(function (part) {
      if (!part.city) return;
      part.city.setAttribute('x', r1(part.position[0] + part.direction * PX.gap * u));
      part.city.setAttribute('font-size', r1(PX.font * u));
      part.city.setAttribute('stroke-width', r1(PX.halo * u));
    });
  }
  resize();
  if (window.ResizeObserver) new ResizeObserver(resize).observe(svg);
  else window.addEventListener('resize', resize);

  function highlight(active) {
    parts.forEach(function (part) {
      var enabled = part === active;
      part.place.classList.toggle('is-active', enabled);
      part.node.classList.toggle('is-active', enabled);
      if (part.city) part.city.classList.toggle('is-active', enabled);
      if (part.arc) part.arc.classList.toggle('is-active', enabled);
    });
  }

  var hovered = null, focused = null;
  parts.forEach(function (part) {
    part.place.addEventListener('mouseenter', function () { hovered = part; highlight(part); });
    part.place.addEventListener('mouseleave', function () { hovered = null; highlight(focused); });
    part.place.addEventListener('focusin', function () { focused = part; highlight(part); });
    part.place.addEventListener('focusout', function (event) {
      if (part.place.contains(event.relatedTarget)) return;
      focused = null;
      highlight(hovered);
    });
  });
})();
