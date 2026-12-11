/* Academic network map (home page).
   Plots the institutions listed in #netmap on the dotted world map, labels
   their cities, and draws arcs from the hub. Uses the same projection as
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
  var PX = { hub: 6.5, node: 5, ring: 1.6, arc: 1.6, pulse: 2.6, font: 11.5, gap: 9, halo: 3 };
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

  var defs = make('defs', {}, svg);
  var arcLayer = make('g', { 'class': 'netmap-arcs' }, svg);
  var pulseLayer = make('g', { 'class': 'netmap-pulses' }, svg);
  var nodeLayer = make('g', { 'class': 'netmap-nodes' }, svg);
  var cityLayer = make('g', { 'class': 'netmap-cities' }, svg);
  var hub = project(hubEl);

  // Nest the arcs: the northernmost destination gets the highest bow.
  var targets = places.filter(function (p) { return p !== hubEl; })
    .map(function (p) { return { el: p, xy: project(p) }; })
    .sort(function (a, b) { return a.xy[1] - b.xy[1]; });
  var parts = []; // per place: node group, arc, city label

  function addCity(place, p) {
    var name = place.getAttribute('data-city');
    if (!name) return null;
    var left = place.getAttribute('data-city-side') === 'left';
    var t = make('text', { x: r1(p[0]), y: r1(p[1]), 'class': 'netmap-city',
      'text-anchor': left ? 'end' : 'start', 'dominant-baseline': 'central' }, cityLayer);
    t.textContent = name;
    t._p = p; t._dir = left ? -1 : 1;
    return t;
  }

  var hubGroup = make('g', { 'class': 'netmap-node is-hub' }, nodeLayer);
  var ping = make('circle', { cx: r1(hub[0]), cy: r1(hub[1]), 'class': 'netmap-ping' }, hubGroup);
  var hubDot = make('circle', { cx: r1(hub[0]), cy: r1(hub[1]), 'class': 'netmap-dot' }, hubGroup);
  sized.push([ping, 'r', PX.hub], [hubDot, 'r', PX.hub], [hubDot, 'stroke-width', PX.ring]);
  parts[places.indexOf(hubEl)] = { node: hubGroup, arc: null, city: addCity(hubEl, hub) };

  targets.forEach(function (t, rank) {
    var p = t.xy, i = places.indexOf(t.el), id = 'netmap-arc-' + i;
    var dx = p[0] - hub[0], dy = p[1] - hub[1];
    var len = Math.sqrt(dx * dx + dy * dy) || 1;
    var nx = dy / len, ny = -dx / len;
    if (ny > 0) { nx = -nx; ny = -ny; }          // bow toward the north
    var bend = Math.max(0.1, 0.32 - 0.06 * rank);
    var cx = (hub[0] + p[0]) / 2 + nx * len * bend;
    var cy = (hub[1] + p[1]) / 2 + ny * len * bend;
    var d = 'M' + r1(hub[0]) + ' ' + r1(hub[1]) + 'Q' + r1(cx) + ' ' + r1(cy) + ' ' + r1(p[0]) + ' ' + r1(p[1]);

    var grad = make('linearGradient', { id: id + '-g', gradientUnits: 'userSpaceOnUse',
      x1: r1(hub[0]), y1: r1(hub[1]), x2: r1(p[0]), y2: r1(p[1]) }, defs);
    make('stop', { offset: '0', 'class': 'netmap-stop-a' }, grad);
    make('stop', { offset: '1', 'class': 'netmap-stop-b' }, grad);
    var arc = make('path', { id: id, d: d, pathLength: '1', 'class': 'netmap-arc',
      stroke: 'url(#' + id + '-g)', style: '--i:' + rank }, arcLayer);
    sized.push([arc, 'stroke-width', PX.arc]);

    // A small dot that travels along the arc, staggered per destination.
    var dot = make('circle', { r: '2', 'class': 'netmap-pulse', opacity: '0' }, pulseLayer);
    var begin = (0.6 + rank * 0.9) + 's';
    var motion = make('animateMotion', { dur: '3.4s', begin: begin, repeatCount: 'indefinite',
      calcMode: 'spline', keyTimes: '0;1', keySplines: '0.45 0 0.35 1', keyPoints: '0;1' }, dot);
    var mp = make('mpath', { href: '#' + id }, motion);
    mp.setAttributeNS('http://www.w3.org/1999/xlink', 'xlink:href', '#' + id);
    make('animate', { attributeName: 'opacity', values: '0;1;1;0', keyTimes: '0;0.12;0.82;1',
      dur: '3.4s', begin: begin, repeatCount: 'indefinite' }, dot);
    sized.push([dot, 'r', PX.pulse]);

    var g = make('g', { 'class': 'netmap-node' }, nodeLayer);
    var c = make('circle', { cx: r1(p[0]), cy: r1(p[1]), 'class': 'netmap-dot' }, g);
    sized.push([c, 'r', PX.node], [c, 'stroke-width', PX.ring]);
    parts[i] = { node: g, arc: arc, city: addCity(t.el, p) };
  });

  var cities = parts.map(function (x) { return x && x.city; }).filter(Boolean);

  function resize() {
    var w = svg.getBoundingClientRect().width;
    if (!w) return;
    var u = W / w; // map units per CSS pixel
    sized.forEach(function (s) { s[0].setAttribute(s[1], Math.round(s[2] * u * 100) / 100); });
    cities.forEach(function (t) {
      t.setAttribute('x', r1(t._p[0] + t._dir * PX.gap * u));
      t.setAttribute('font-size', r1(PX.font * u));
      t.setAttribute('stroke-width', r1(PX.halo * u));
    });
  }
  resize();
  if (window.ResizeObserver) new ResizeObserver(resize).observe(svg);
  else window.addEventListener('resize', resize);

  // Hovering or focusing a card highlights its place on the map.
  function clear() {
    root.classList.remove('has-active');
    Array.prototype.forEach.call(root.querySelectorAll('.is-active'), function (n) { n.classList.remove('is-active'); });
  }
  places.forEach(function (place, i) {
    var part = parts[i];
    if (!part) return;
    function on() {
      clear();
      root.classList.add('has-active');
      place.classList.add('is-active');
      part.node.classList.add('is-active');
      if (part.city) part.city.classList.add('is-active');
      if (part.arc) part.arc.classList.add('is-active');
      else parts.forEach(function (x) { if (x && x.arc) x.arc.classList.add('is-active'); });
    }
    place.addEventListener('mouseenter', on);
    place.addEventListener('mouseleave', clear);
    place.addEventListener('focusin', on);
    place.addEventListener('focusout', clear);
  });

  root.classList.add('is-plotted');

  // Draw the arcs in when the map scrolls into view (skipped for reduced motion).
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!reduce && 'IntersectionObserver' in window) {
    root.classList.add('is-animated');
    var io = new IntersectionObserver(function (entries) {
      if (entries[0].isIntersecting) { root.classList.add('is-visible'); io.disconnect(); }
    }, { threshold: 0.35 });
    io.observe(root);
  }
})();
