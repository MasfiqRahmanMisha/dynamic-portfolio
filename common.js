// index.html আর admin.html দুটোতেই লাগে
(function () {
  function el(tag, props) {
    var e = document.createElement(tag);
    props = props || {};
    Object.keys(props).forEach(function (k) {
      var v = props[k];
      if (v === null || v === undefined || v === false) return;
      if (k === 'class') e.className = v;
      else if (k === 'text') e.textContent = v;
      else if (k.slice(0, 2) === 'on') e.addEventListener(k.slice(2), v);
      else e.setAttribute(k, v === true ? '' : v);
    });
    for (var i = 2; i < arguments.length; i++) {
      [].concat(arguments[i]).forEach(function (c) {
        if (c === null || c === undefined || c === false) return;
        e.append(c.nodeType ? c : document.createTextNode(String(c)));
      });
    }
    return e;
  }
  window.U = {
    el: el,
    isWeb: function (u) { return /^https?:\/\//i.test(u || ''); },
    isHref: function (u) { return /^(https?:\/\/|mailto:)/i.test(u || ''); },
    // relative path (images/a.png) বা https link চলবে; javascript: ইত্যাদি চলবে না
    isPath: function (u) { return !!u && !/^\s*(javascript|data|vbscript):/i.test(u); },
    firstName: function (n) { return String(n || '').trim().split(/\s+/)[0] || ''; },
    fmtDate: function (t) { return new Date(t).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }); },
    uid: function () { return Date.now().toString(36) + Math.random().toString(36).slice(2, 8); }
  };
})();

// বাড়তি helper
(function () {
  var U = window.U;
  U.fmtSize = function (b) {
    b = Number(b);
    if (!b || b < 0) return '';
    if (b < 1024) return b + ' B';
    if (b < 1048576) return (b / 1024).toFixed(0) + ' KB';
    if (b < 1073741824) return (b / 1048576).toFixed(b < 10485760 ? 1 : 0) + ' MB';
    return (b / 1073741824).toFixed(1) + ' GB';
  };
  // link বা path থেকে ফাইলের নাম
  U.baseName = function (u) {
    if (/^idb:/.test(u || '')) return '';
    try { return decodeURIComponent(String(u).split('?')[0].split('/').pop() || ''); } catch (e) { return String(u).split('/').pop() || ''; }
  };
  // আপলোড করা ফাইল (demo-র idb বা Supabase Storage-এর sb:) চেনার জন্য
  U.isUploaded = function (u) { return /^(idb|sb):/.test(u || ''); };
})();
