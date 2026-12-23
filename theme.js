/* Light / Dark theme.
   এই ফাইলটা <head>-এ আগে লোড হয় যাতে পেজ আঁকার আগেই থিম বসে যায় (ফ্ল্যাশ হয় না)। */
(function () {
    var KEY = 'pf3.theme';
    var root = document.documentElement;
    var mq = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;

    function stored() { try { var v = localStorage.getItem(KEY); return v === 'dark' || v === 'light' ? v : null; } catch (e) { return null; } }
    function system() { return mq && mq.matches ? 'dark' : 'light'; }
    function current() { return root.getAttribute('data-theme') === 'dark' ? 'dark' : 'light'; }

    function paint() {
        var t = current();
        var m = document.querySelector('meta[name="theme-color"]');
        if (m) m.setAttribute('content', t === 'dark' ? '#0b1020' : '#ffffff');
        var label = t === 'dark' ? 'Switch to light mode' : 'Switch to dark mode';
        var btns = document.querySelectorAll('[data-theme-toggle]');
        for (var i = 0; i < btns.length; i++) {
            btns[i].setAttribute('aria-label', label);
            btns[i].setAttribute('title', label);
            btns[i].setAttribute('aria-pressed', t === 'dark' ? 'true' : 'false');
        }
    }

    function apply(t) { root.setAttribute('data-theme', t); paint(); }

    function set(t, save) {
        root.classList.add('theme-fade');
        apply(t);
        if (save) { try { localStorage.setItem(KEY, t); } catch (e) {} }
        setTimeout(function () { root.classList.remove('theme-fade'); }, 350);
    }

    apply(stored() || system());

    // ইউজার নিজে বেছে না নিলে সিস্টেম থিম অনুসরণ করবে
    if (mq) {
        var onSys = function () { if (!stored()) apply(system()); };
        if (mq.addEventListener) mq.addEventListener('change', onSys); else if (mq.addListener) mq.addListener(onSys);
    }

    var SUN = '<svg class="ico-sun" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>';
    var MOON = '<svg class="ico-moon" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>';

    function makeButton() {
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'theme-toggle';
        b.setAttribute('data-theme-toggle', '');
        b.innerHTML = SUN + MOON;
        b.addEventListener('click', function () { set(current() === 'dark' ? 'light' : 'dark', true); });
        return b;
    }

    window.Theme = { get: current, set: function (t) { set(t, true); }, button: function () { var b = makeButton(); paint(); return b; }, refresh: paint };

    document.addEventListener('DOMContentLoaded', function () {
        var slots = document.querySelectorAll('[data-theme-slot]');
        for (var i = 0; i < slots.length; i++) slots[i].appendChild(makeButton());
        paint();
    });
})();
