// Depth effect: pointer-driven 3D tilt on cards. Skipped for reduced-motion
// users and touch devices (no hover). Scroll reveal lives in index.html.
(function () {
  var reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  if (reduced || !fine) return;

  document.querySelectorAll('.card').forEach(function (card) {
    card.addEventListener('pointermove', function (e) {
      var r = card.getBoundingClientRect();
      var x = (e.clientX - r.left) / r.width - 0.5;
      var y = (e.clientY - r.top) / r.height - 0.5;
      card.style.transform = 'perspective(900px) rotateX(' + (-y * 6).toFixed(2) +
        'deg) rotateY(' + (x * 8).toFixed(2) + 'deg) translateZ(0)';
    });
    card.addEventListener('pointerleave', function () { card.style.transform = ''; });
  });
})();
