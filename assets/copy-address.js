(function () {
  // Copy contract address
  var copyBtn = document.getElementById('copy-address');
  if (copyBtn) copyBtn.addEventListener('click', function () {
    var addr = '0x0333EED69781855eCd9F6831e54e48CFcA7Ad9A0';
    if (navigator.clipboard) navigator.clipboard.writeText(addr).then(function () {
      copyBtn.textContent = 'Copied';
      setTimeout(function () { copyBtn.textContent = 'Copy'; }, 1500);
    });
  });

  // Live on-chain status from Arbitrum Sepolia public RPC
  var el = document.getElementById('live-status');
  var RPC = 'https://sepolia-rollup.arbitrum.io/rpc';
  var ADDR = '0x0333EED69781855eCd9F6831e54e48CFcA7Ad9A0';
  function rpc(method, params) {
    return fetch(RPC, { method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: method, params: params }) })
      .then(function (r) { return r.json(); }).then(function (j) { return j.result; });
  }
  if (el) {
    Promise.all([rpc('eth_blockNumber', []), rpc('eth_getCode', [ADDR, 'latest'])])
      .then(function (res) {
        var block = parseInt(res[0], 16).toLocaleString('en-US');
        var hasCode = res[1] && res[1].length > 2;
        el.textContent = hasCode
          ? 'On-chain now: contract bytecode present (' + ((res[1].length - 2) / 2).toLocaleString('en-US') + ' bytes) · Arbitrum Sepolia block ' + block + ' · checked ' + new Date().toLocaleTimeString() + '.'
          : 'On-chain now: no bytecode found at this address (block ' + block + ').';
      })
      .catch(function () { el.textContent = 'Live check unavailable right now — verify on Arbiscan below.'; });
  }

  // Course filter
  var buttons = document.querySelectorAll('.filterbtn');
  buttons.forEach(function (b) {
    b.addEventListener('click', function () {
      buttons.forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
      var f = b.getAttribute('data-filter');
      document.querySelectorAll('[data-group]').forEach(function (g) {
        g.style.display = (f === 'all' || g.getAttribute('data-group') === f) ? '' : 'none';
      });
    });
  });

  // Scroll reveal
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { threshold: 0.08 });
    document.querySelectorAll('.reveal').forEach(function (n) { io.observe(n); });
  } else {
    document.querySelectorAll('.reveal').forEach(function (n) { n.classList.add('in'); });
  }
})();
