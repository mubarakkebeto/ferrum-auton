(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  var reduced = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var report = null, entries = null;

  fetch('/data/agent-report.json', { cache: 'no-store' }).then(function (r) {
    if (!r.ok) throw new Error(r.status);
    return r.json();
  }).then(function (d) { report = d; render(); }).catch(function () {
    $('verdict').textContent = 'unavailable';
    $('loaderr').hidden = false;
  });

  function render() {
    var s = report.summary;
    var v = $('verdict');
    v.textContent = s.verdict;
    v.className = 'pill ' + (s.verdict.indexOf('NO-GO') === 0 ? 'bad' : 'ok');
    $('headline').textContent = s.headline;
    gauge(report.analyst.readiness);
    areas(report.analyst.by_area);
    actions(report.analyst.actions);
    s.notes.forEach(function (n) { var p = el('p', null, '• ' + n); p.style.marginTop = '6px'; $('notes').appendChild(p); });
    controls(report.analyst.controls);
    lab(report.compliance.model, report.compliance.metrics);
    art(report.artist.candidates);
    pending(report.pending_approval, report.artist.candidates);
    entries = JSON.parse(JSON.stringify(report.audit.entries));
    log(entries);
    $('head').textContent = 'head: ' + report.audit.head;
    if (report.onchain_anchor) $('head').textContent += '  |  ' + report.onchain_anchor.call + ' (' + report.onchain_anchor.status + ')';
    $('verify').addEventListener('click', verify);
    $('tamper').addEventListener('click', function () {
      var i = Math.min(3, entries.length - 1);
      entries[i].data = { tampered: true };
      log(entries);
      verify();
    });
  }

  function gauge(value) {
    var c = $('gauge'), g = c.getContext('2d'), W = c.width, cx = W / 2, r = W * 0.38;
    var a0 = Math.PI * 0.75, span = Math.PI * 1.5;
    var col = value >= 85 ? '#40c8b4' : value >= 60 ? '#e8b34b' : '#ff5c5c';
    var t0 = performance.now();
    function frame(now) {
      var k = reduced ? 1 : Math.min(1, (now - t0) / 900), e = 1 - Math.pow(1 - k, 3);
      g.clearRect(0, 0, W, W);
      g.lineWidth = W * 0.07; g.lineCap = 'round';
      g.strokeStyle = '#232d3a'; g.beginPath(); g.arc(cx, cx, r, a0, a0 + span); g.stroke();
      g.strokeStyle = col; g.beginPath(); g.arc(cx, cx, r, a0, a0 + span * (value / 100) * e); g.stroke();
      g.fillStyle = '#e8edf3'; g.textAlign = 'center';
      g.font = '700 ' + W * 0.17 + 'px sans-serif'; g.fillText(Math.round(value * e) + '%', cx, cx + W * 0.04);
      g.fillStyle = '#93a1b3'; g.font = W * 0.055 + 'px sans-serif'; g.fillText('control readiness', cx, cx + W * 0.13);
      if (k < 1) requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }

  function areas(by) {
    var box = $('areas'); box.style.marginTop = '12px';
    Object.keys(by).forEach(function (k) {
      var row = el('div', 'area'), bar = el('div', 'bar'), i = el('i', by[k] >= 85 ? 'ok' : by[k] < 50 ? 'bad' : '');
      bar.appendChild(i);
      row.appendChild(el('span', null, k)); row.appendChild(bar); row.appendChild(el('span', null, by[k] + '%'));
      box.appendChild(row);
      requestAnimationFrame(function () { requestAnimationFrame(function () { i.style.width = by[k] + '%'; }); });
    });
  }

  function actions(list) {
    var ol = $('actions');
    list.forEach(function (a) {
      var li = el('li'), d = el('div');
      d.appendChild(el('strong', null, a.title));
      d.appendChild(el('div', 'meta', a.evidence));
      li.appendChild(d);
      li.appendChild(el('span', 'meta', 'impact ' + a.impact + ' / effort ' + a.effort));
      ol.appendChild(li);
    });
    if (!list.length) ol.appendChild(el('li', null, 'No open actions.'));
  }

  function controls(list) {
    var tb = $('controls');
    list.forEach(function (c) {
      var tr = el('tr');
      [c.title, c.area, String(c.impact)].forEach(function (t) { tr.appendChild(el('td', null, t)); });
      tr.appendChild(el('td', c.met ? 'met' : 'unmet', c.met ? 'Met' : 'Open'));
      tr.appendChild(el('td', 'meta', c.evidence));
      tb.appendChild(tr);
    });
  }

  // ---- in-browser neural network (same weights as the Python agent) ----
  function forward(m, x) {
    var a = x;
    for (var l = 0; l < m.W.length; l++) {
      var W = m.W[l], b = m.b[l], out = [];
      for (var j = 0; j < b.length; j++) {
        var z = b[j];
        for (var i = 0; i < a.length; i++) z += a[i] * W[i][j];
        out.push(l === m.W.length - 1 ? 1 / (1 + Math.exp(-z)) : Math.tanh(z));
      }
      a = out;
    }
    return a[0];
  }

  var LABEL = {
    jurisdiction_risk: 'Jurisdiction risk tier', doc_completeness: 'Document completeness',
    account_age: 'Account age', velocity_anomaly: 'Velocity anomaly',
    source_of_funds_verified: 'Source of funds verified', counterparty_risk: 'Counterparty risk'
  };

  function lab(m, metrics) {
    var box = $('lab'), vals = m.baseline.slice(), outs = {};
    var sanc = false;
    m.features.forEach(function (f, i) {
      var lab = el('label'), out = el('output', null, '');
      lab.appendChild(document.createTextNode(LABEL[f] || f)); lab.appendChild(out);
      var inp = document.createElement('input');
      inp.type = 'range'; inp.min = 0; inp.max = 1; inp.step = f === 'source_of_funds_verified' ? 1 : 0.01;
      inp.value = vals[i] = f === 'source_of_funds_verified' ? 1 : Math.round(m.baseline[i] * 100) / 100;
      inp.setAttribute('aria-label', LABEL[f] || f);
      inp.addEventListener('input', function () { vals[i] = parseFloat(inp.value); out.textContent = inp.value; update(); });
      out.textContent = inp.value; outs[f] = out;
      box.appendChild(lab); box.appendChild(inp);
    });
    var cl = el('label', 'check'), cb = document.createElement('input');
    cb.type = 'checkbox'; cb.addEventListener('change', function () { sanc = cb.checked; update(); });
    cl.appendChild(cb); cl.appendChild(document.createTextNode('Sanctions-list match (hard rule)'));
    box.appendChild(cl);
    $('metrics').textContent = 'Held-out synthetic test set: AUC ' + metrics.auc + ', accuracy ' +
      Math.round(metrics.accuracy * 100) + '% vs ' + Math.round(metrics.majority_baseline * 100) +
      '% for always guessing the majority; ' + metrics.auto_approved_pct + '% auto-approved at ' +
      Math.round(metrics.approved_precision * 100) + '% precision. False-approve rate ' +
      (metrics.false_approve_rate * 100).toFixed(1) + '% (95% CI ' + (metrics.false_approve_ci95[0] * 100).toFixed(1) +
      '-' + (metrics.false_approve_ci95[1] * 100).toFixed(1) + '%), Brier ' + metrics.brier + ', calibration error ' +
      metrics.ece + '. Labels come from the same rule that makes the features, so this checks the pipeline, not real-world skill.';

    function update() {
      var p = forward(m, vals);
      var dec = sanc ? 'reject' : p < m.approve_below ? 'approve' : 'review';
      var d = $('decision');
      d.textContent = sanc ? 'REJECT: sanctions rule' : dec === 'approve' ? 'AUTO-APPROVE' : 'HUMAN REVIEW';
      d.className = 'pill ' + (dec === 'approve' ? 'ok' : dec === 'reject' ? 'bad' : 'wait');
      $('risk').textContent = p.toFixed(3);
      var why = $('why'); why.textContent = '';
      m.features.forEach(function (f, i) {
        var alt = vals.slice(); alt[i] = m.baseline[i];
        var delta = p - forward(m, alt);
        var row = el('div', 'why'), bar = el('div', 'bar'), fill = el('i', delta > 0 ? 'bad' : 'ok');
        var w = Math.min(50, Math.abs(delta) * 100);
        fill.style.width = w + '%'; fill.style.left = delta >= 0 ? '50%' : (50 - w) + '%';
        bar.appendChild(fill);
        row.appendChild(el('span', null, LABEL[f] || f)); row.appendChild(bar);
        row.appendChild(el('span', 'meta', (delta >= 0 ? '+' : '') + delta.toFixed(2)));
        why.appendChild(row);
      });
    }
    update();
  }

  function art(list) {
    var box = $('art');
    list.forEach(function (c) {
      var card = el('div', 'card art'), img = document.createElement('img');
      img.src = c.preview; img.alt = 'Generated ' + c.layer + ' artwork ' + c.slug; img.loading = 'lazy';
      card.appendChild(img); card.appendChild(el('h3', null, c.slug));
      card.appendChild(el('div', 'meta', c.layer + ' · aesthetic score ' + c.score));
      Object.keys(c.components).forEach(function (k) {
        var row = el('div', 'area'), bar = el('div', 'bar'), i = el('i', '');
        i.style.width = Math.round(c.components[k] * 100) + '%'; bar.appendChild(i);
        row.appendChild(el('span', null, k)); row.appendChild(bar); row.appendChild(el('span', null, Math.round(c.components[k] * 100)));
        card.appendChild(row);
      });
      box.appendChild(card);
    });
  }

  function pending(list, cands) {
    var box = $('pending');
    box.appendChild(el('strong', null, 'Awaiting human approval'));
    if (!list.length) { box.appendChild(el('p', 'note', 'Nothing pending.')); return; }
    list.forEach(function (p) {
      var c = cands.filter(function (x) { return x.slug === p.args.slug; })[0];
      box.appendChild(el('p', 'note', p.agent + ' asked to run ' + p.tool + ' for ' + p.args.slug + '. Refused by default: it needs the owner key, and the deployed contract does not have register_art yet.'));
      if (c) box.appendChild(el('div', 'code', 'registerArt(' + c.art_id + ', ' + c.content_hash + ')'));
    });
  }

  function log(list) {
    var tb = $('log'); tb.textContent = '';
    list.forEach(function (e) {
      var tr = el('tr');
      tr.appendChild(el('td', null, String(e.i))); tr.appendChild(el('td', null, e.agent));
      tr.appendChild(el('td', null, e.action));
      var det = e.data && (e.data.tool || (e.data.steps && e.data.steps.join(', ')) || e.data.verdict || e.data.requested_registration || (e.data.tampered ? 'TAMPERED' : '')) || '';
      tr.appendChild(el('td', 'meta', String(det)));
      tr.appendChild(el('td', 'meta', e.hash.slice(0, 12) + '…'));
      tb.appendChild(tr);
    });
  }

  // ---- audit chain verification: must match tools/agents/core.py exactly ----
  function canon(v) {
    if (v === null) return 'null';
    if (Array.isArray(v)) return '[' + v.map(canon).join(',') + ']';
    if (typeof v === 'object') return '{' + Object.keys(v).sort().map(function (k) { return canon(String(k)) + ':' + canon(v[k]); }).join(',') + '}';
    if (typeof v === 'string') return JSON.stringify(v).replace(/[\u007f-\uffff]/g, function (c) { return '\\u' + ('0000' + c.charCodeAt(0).toString(16)).slice(-4); });
    return String(v);
  }
  function sha256(s) {
    return crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)).then(function (b) {
      return Array.prototype.map.call(new Uint8Array(b), function (x) { return ('0' + x.toString(16)).slice(-2); }).join('');
    });
  }
  function verify() {
    var pill = $('chain'), prev = new Array(65).join('0'), p = Promise.resolve(-1);
    entries.forEach(function (e, i) {
      p = p.then(function (bad) {
        if (bad !== -1) return bad;
        var body = { i: e.i, ts: e.ts, agent: e.agent, action: e.action, data: e.data };
        return sha256(prev + canon(body)).then(function (h) {
          if (e.i !== i || e.prev !== prev || e.hash !== h) return i;
          prev = e.hash; return -1;
        });
      });
    });
    p.then(function (bad) {
      var last = entries[entries.length - 1];
      var anchored = last && last.hash === report.audit.head && entries.length === report.audit.entries.length;
      var ok = bad === -1 && anchored;
      pill.textContent = ok ? 'VALID · ' + entries.length + ' entries chain to the head' :
        bad === -1 ? 'BROKEN: log length or head does not match the published head' : 'BROKEN at entry ' + bad;
      pill.className = 'pill ' + (ok ? 'ok' : 'bad');
    }).catch(function () { pill.textContent = 'needs HTTPS or localhost (WebCrypto)'; pill.className = 'pill wait'; });
  }
})();
