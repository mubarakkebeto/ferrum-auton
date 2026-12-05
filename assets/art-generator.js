(function () {
  "use strict";
  // Deterministic PRNG (mulberry32) seeded from a string hash (xmur3)
  function xmur3(str) {
    var h = 1779033703 ^ str.length;
    for (var i = 0; i < str.length; i++) {
      h = Math.imul(h ^ str.charCodeAt(i), 3432918353);
      h = (h << 13) | (h >>> 19);
    }
    return function () {
      h = Math.imul(h ^ (h >>> 16), 2246822507);
      h = Math.imul(h ^ (h >>> 13), 3266489909);
      return (h ^= h >>> 16) >>> 0;
    };
  }
  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  var PALETTES = {
    sovereign: { bg: "#0b0e13", a: "#e8b34b", b: "#93a1b3", c: "#588cff", d: "#40c8b4" },
    deepsea:   { bg: "#04121e", a: "#40c8b4", b: "#7fb2d9", c: "#2e6fd8", d: "#bfe9ff" },
    ember:     { bg: "#160b06", a: "#ff9a3c", b: "#e8b34b", c: "#ff5a3c", d: "#ffd9a0" },
    violet:    { bg: "#0e0718", a: "#b78cff", b: "#7a5cff", c: "#ff7ad9", d: "#d9c8ff" },
    mono:      { bg: "#0a0a0a", a: "#f2f2f2", b: "#9a9a9a", c: "#5a5a5a", d: "#d9d9d9" }
  };
  var SIZES = { square: [2048, 2048], phone: [1290, 2796], desktop: [2560, 1440] };

  var canvas = document.getElementById("art");
  var ctx = canvas.getContext("2d");

  function hexA(hex, alpha) {
    var n = parseInt(hex.slice(1), 16);
    return "rgba(" + ((n >> 16) & 255) + "," + ((n >> 8) & 255) + "," + (n & 255) + "," + alpha + ")";
  }

  function auroraBase(w, h, pal, glow, rnd) {
    ctx.fillStyle = pal.bg; ctx.fillRect(0, 0, w, h);
    var spots = [[0.25, 0.2, pal.a], [0.8, 0.15, pal.c], [0.55, 0.75, pal.d], [0.15, 0.8, pal.b]];
    spots.forEach(function (s) {
      var r = Math.max(w, h) * (0.45 + rnd() * 0.25);
      var g = ctx.createRadialGradient(s[0] * w, s[1] * h, 0, s[0] * w, s[1] * h, r);
      g.addColorStop(0, hexA(s[2], 0.10 + glow * 0.0035));
      g.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    });
  }

  function grain(w, h, amount, rnd) {
    if (!amount) return;
    var n = Math.floor(w * h * amount / 900);
    ctx.fillStyle = "rgba(255,255,255,0.05)";
    for (var i = 0; i < n; i++) ctx.fillRect(rnd() * w, rnd() * h, 1.3, 1.3);
    ctx.fillStyle = "rgba(0,0,0,0.10)";
    for (var j = 0; j < n; j++) ctx.fillRect(rnd() * w, rnd() * h, 1.3, 1.3);
  }

  function inscription(w, h, text, pal) {
    if (!text) return;
    ctx.save();
    ctx.font = "italic " + Math.round(w * 0.028) + "px Georgia, serif";
    ctx.textAlign = "center";
    ctx.fillStyle = hexA(pal.a, 0.92);
    ctx.shadowColor = "rgba(0,0,0,0.8)"; ctx.shadowBlur = 12;
    ctx.fillText('"' + text + '"', w / 2, h * 0.93);
    ctx.restore();
  }

  var ENGINES = {
    constellation: function (w, h, pal, density, glow, rnd) {
      auroraBase(w, h, pal, glow, rnd);
      var pts = [], i, j;
      for (i = 0; i < density * 2.2; i++) pts.push({ x: rnd() * w, y: rnd() * h, g: rnd() < 0.28, r: 1 + rnd() * 2.6 });
      var maxd = w * 0.16;
      ctx.lineWidth = 1;
      for (i = 0; i < pts.length; i++) for (j = i + 1; j < pts.length; j++) {
        var dx = pts[i].x - pts[j].x, dy = pts[i].y - pts[j].y, d = Math.sqrt(dx * dx + dy * dy);
        if (d < maxd) { ctx.strokeStyle = hexA(pal.b, 0.16 * (1 - d / maxd)); ctx.beginPath(); ctx.moveTo(pts[i].x, pts[i].y); ctx.lineTo(pts[j].x, pts[j].y); ctx.stroke(); }
      }
      pts.forEach(function (p) {
        ctx.fillStyle = hexA(p.g ? pal.a : pal.b, 0.12);
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r * 3.2, 0, 7); ctx.fill();
        ctx.fillStyle = hexA(p.g ? pal.a : pal.b, 0.95);
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill();
      });
    },
    aurora: function (w, h, pal, density, glow, rnd) {
      auroraBase(w, h, pal, glow + 20, rnd);
      var lines = 6 + Math.floor(density / 8);
      for (var k = 0; k < lines; k++) {
        var baseY = h * (0.15 + k * 0.7 / lines), amp = 14 + rnd() * 40, freq = 1 + rnd() * 2, ph = rnd() * 7;
        ctx.strokeStyle = hexA(k % 2 ? pal.d : pal.a, 0.5); ctx.lineWidth = 2; ctx.beginPath();
        for (var x = 0; x <= w; x += 6) {
          var y = baseY + amp * Math.sin(freq * 6.283 * x / w + ph);
          x === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
    },
    lattice: function (w, h, pal, density, glow, rnd) {
      auroraBase(w, h, pal, glow, rnd);
      var cols = 6 + Math.floor(density / 10), rows = Math.max(4, Math.floor(cols * h / w));
      var nodes = {}, r, c;
      for (r = 0; r < rows; r++) for (c = 0; c < cols; c++)
        nodes[r + "," + c] = { x: (c + 0.5) * w / cols + (rnd() - 0.5) * 28, y: (r + 0.5) * h / rows + (rnd() - 0.5) * 28 };
      ctx.lineWidth = 1;
      Object.keys(nodes).forEach(function (key) {
        var p = key.split(",").map(Number), n = nodes[key];
        [[0, 1], [1, 0], [1, 1]].forEach(function (d) {
          var m = nodes[(p[0] + d[0]) + "," + (p[1] + d[1])];
          if (m) { ctx.strokeStyle = hexA(pal.c, 0.25); ctx.beginPath(); ctx.moveTo(n.x, n.y); ctx.lineTo(m.x, m.y); ctx.stroke(); }
        });
      });
      Object.keys(nodes).forEach(function (key) {
        var n = nodes[key], s = 5 + rnd() * 7;
        ctx.strokeStyle = hexA(rnd() < 0.22 ? pal.a : pal.c, 0.85); ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(n.x, n.y - s); ctx.lineTo(n.x + s, n.y); ctx.lineTo(n.x, n.y + s); ctx.lineTo(n.x - s, n.y); ctx.closePath(); ctx.stroke();
      });
    },
    merkle: function (w, h, pal, density, glow, rnd) {
      auroraBase(w, h, pal, glow, rnd);
      var depth = 5 + Math.floor(density / 30), levels = [], lvl, i;
      for (lvl = 0; lvl < depth; lvl++) {
        var n = Math.pow(2, lvl), ys = h * (0.14 + lvl * 0.72 / depth), arr = [];
        for (i = 0; i < n; i++) arr.push({ x: (i + 0.5) * w / n, y: ys });
        levels.push(arr);
      }
      ctx.lineWidth = 1;
      for (lvl = 0; lvl < depth - 1; lvl++) levels[lvl].forEach(function (p, idx) {
        [2 * idx, 2 * idx + 1].forEach(function (ch) {
          var c = levels[lvl + 1][ch];
          ctx.strokeStyle = hexA(pal.d, 0.28); ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(c.x, c.y); ctx.stroke();
        });
      });
      levels.forEach(function (arr, l) {
        arr.forEach(function (p) {
          var r = Math.max(3, 16 - l * 2);
          ctx.strokeStyle = hexA(l === 0 ? pal.a : pal.d, 0.9); ctx.lineWidth = 2;
          ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, 7); ctx.stroke();
        });
      });
    },
    rings: function (w, h, pal, density, glow, rnd) {
      auroraBase(w, h, pal, glow, rnd);
      var cx = w / 2, cy = h * 0.46, count = 8 + Math.floor(density / 6);
      for (var i = 0; i < count; i++) {
        var r = (i + 1) * Math.min(w, h) * 0.045, start = rnd() * 7;
        ctx.strokeStyle = hexA(i % 3 === 0 ? pal.a : pal.b, Math.max(0.12, 0.75 - i * 0.04));
        ctx.lineWidth = 3; ctx.beginPath();
        ctx.arc(cx, cy, r, start, start + 2.4 + rnd() * 3.2); ctx.stroke();
      }
      ctx.fillStyle = pal.a; ctx.beginPath(); ctx.arc(cx, cy, 10, 0, 7); ctx.fill();
    },
    shards: function (w, h, pal, density, glow, rnd) {
      auroraBase(w, h, pal, glow, rnd);
      var n = Math.floor(density * 0.8);
      for (var i = 0; i < n; i++) {
        var x = rnd() * w, y = rnd() * h, s = 14 + rnd() * 80, ang = rnd() * 6.283;
        var col = rnd() < 0.3 ? pal.a : (rnd() < 0.5 ? pal.b : pal.c);
        ctx.strokeStyle = hexA(col, 0.25 + rnd() * 0.45); ctx.lineWidth = 2; ctx.beginPath();
        for (var k = 0; k < 3; k++) {
          var px = x + s * Math.cos(ang + k * 2.1), py = y + s * Math.sin(ang + k * 2.1);
          k === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
        }
        ctx.closePath(); ctx.stroke();
      }
    }
  };

  function settings() {
    return {
      engine: document.getElementById("engine").value,
      seed: document.getElementById("seed").value || "ferrum",
      palette: document.getElementById("palette").value,
      density: +document.getElementById("density").value,
      glow: +document.getElementById("glow").value,
      grainAmt: +document.getElementById("grain").value,
      quote: document.getElementById("quote").value,
      size: document.getElementById("size").value
    };
  }

  function render(targetW, targetH) {
    var s = settings(), pal = PALETTES[s.palette];
    canvas.width = targetW; canvas.height = targetH;
    var rnd = mulberry32(xmur3(s.seed + "|" + s.engine + "|" + s.palette)());
    ENGINES[s.engine](targetW, targetH, pal, s.density, s.glow, rnd);
    grain(targetW, targetH, s.grainAmt, rnd);
    inscription(targetW, targetH, s.quote, pal);
    document.getElementById("seedline").textContent =
      "Seed: " + s.seed + " · Engine: " + s.engine + " · Palette: " + s.palette +
      " · Density: " + s.density + " · Glow: " + s.glow + " · Grain: " + s.grainAmt;
  }

  function preview() {
    var s = settings(), sz = SIZES[s.size], scale = 1024 / Math.max(sz[0], sz[1]);
    render(Math.round(sz[0] * scale), Math.round(sz[1] * scale));
  }

  ["density", "glow", "grain"].forEach(function (id) {
    document.getElementById(id).addEventListener("input", function (e) {
      document.getElementById(id + "-val").textContent = e.target.value;
    });
  });
  ["engine", "palette", "quote", "size"].forEach(function (id) {
    document.getElementById(id).addEventListener("change", preview);
  });
  document.getElementById("seed").addEventListener("change", preview);
  document.getElementById("forge").addEventListener("click", preview);
  document.getElementById("random-seed").addEventListener("click", function () {
    document.getElementById("seed").value = "ferrum-" + Math.random().toString(36).slice(2, 8);
    preview();
  });
  document.getElementById("download").addEventListener("click", function () {
    var a = document.createElement("a");
    var s = settings();
    a.download = "ferrum-" + s.engine + "-" + s.seed + "-preview.png";
    a.href = canvas.toDataURL("image/png");
    a.click();
  });

  preview();
})();
