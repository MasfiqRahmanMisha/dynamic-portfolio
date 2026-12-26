(function () {
    'use strict';

    var U = window.U, el = U.el, store = window.store;
    var $ = function (s) { return document.querySelector(s); };

    var profile = window.SEED.profile;
    var projects = [];
    var filter = '';      // খালি = কোনো category বাছা নেই, pinned দেখায়
    var expanded = false;
    var PAGE = 4;

    /* ---------- MOBILE MENU + SMOOTH SCROLL ---------- */

    var hamburger = $('#hamburger');
    var navMenu = $('#navMenu');

    hamburger.addEventListener('click', function () {
        var open = navMenu.classList.toggle('active');
        hamburger.setAttribute('aria-expanded', String(open));
    });

    document.querySelectorAll('a[href^="#"]').forEach(function (a) {
        a.addEventListener('click', function (e) {
            var id = a.getAttribute('href');
            var target = id.length > 1 ? document.querySelector(id) : null;
            if (!target) return;
            e.preventDefault();
            navMenu.classList.remove('active');
            hamburger.setAttribute('aria-expanded', 'false');
            target.scrollIntoView({ behavior: 'smooth' });
        });
    });

    /* ---------- PROFILE ---------- */

    var SOCIALS = [
        ['fab fa-github', 'Github', 'github'],
        ['fab fa-facebook-f', 'Facebook', 'facebook'],
        ['fab fa-instagram', 'Instagram', 'instagram'],
        ['fab fa-linkedin-in', 'LinkedIn', 'linkedin'],
        ['fas fa-envelope', 'Gmail', 'email'],
        ['fab fa-whatsapp', 'WhatsApp', 'whatsapp'],
        ['fab fa-x-twitter', 'X', 'x']
    ];

    function socialList(p) {
        return SOCIALS.map(function (s) {
            var url = s[2] === 'email' ? (p.email ? 'mailto:' + p.email : '') : p[s[2]];
            return { icon: s[0], label: s[1], key: s[2], url: url };
        }).filter(function (s) { return U.isHref(s.url); });
    }

    function renderCode(p) {
        var out = $('#codeCard');
        var k = function (t) { return el('span', { class: 'tk', text: t }); };
        var s = function (t) { return el('span', { class: 'ts', text: t }); };
        var n = function (t) { return el('span', { class: 'tp', text: t }); };
        out.replaceChildren(
            k('const'), ' developer = {\n',
            '  ', n('name'), ': ', s('"' + p.name + '"'), ',\n',
            '  ', n('role'), ': ', s('"' + p.title + '"'), ',\n',
            '  ', n('stack'), ': [', s('"HTML"'), ', ', s('"CSS"'), ', ', s('"JS"'), '],\n',
            '  ', n('available'), ': ', k('true'), ',\n',
            '};'
        );
    }

    /* ---------- SEO (title, description, social tags, JSON-LD) ---------- */

    function setMeta(sel, attr, val) {
        var m = document.querySelector(sel);
        if (m && val) m.setAttribute(attr, val);
    }

    function renderSeo(p) {
        var title = p.name + (p.title ? ' | ' + p.title : '');
        var desc = (p.intro || p.about || '').replace(/\s+/g, ' ').trim();
        if (desc.length > 160) desc = desc.slice(0, 157).replace(/\s+\S*$/, '') + '...';
        document.title = title;
        setMeta('meta[name="description"]', 'content', desc);
        setMeta('meta[name="author"]', 'content', p.name);
        setMeta('meta[property="og:title"]', 'content', title);
        setMeta('meta[name="twitter:title"]', 'content', title);
        setMeta('meta[property="og:description"]', 'content', desc);
        setMeta('meta[name="twitter:description"]', 'content', desc);
        setMeta('meta[property="og:site_name"]', 'content', p.name);

        // ডোমেইন: সাইট যেখানে চলছে সেখান থেকেই নেওয়া হয় (শুধু http/https হলে)
        var base = null;
        if (/^https?:$/.test(location.protocol)) base = location.origin + location.pathname.replace(/[^\/]*$/, '');
        if (base) {
            var link = document.querySelector('link[rel="canonical"]');
            if (link) link.setAttribute('href', base);
            setMeta('meta[property="og:url"]', 'content', base);
        }

        var ld = document.getElementById('ldPerson');
        if (ld) {
            var data = {
                '@context': 'https://schema.org', '@type': 'Person',
                name: p.name, jobTitle: p.title, description: desc,
                address: { '@type': 'PostalAddress', addressLocality: 'Dhaka', addressCountry: 'BD' },
                sameAs: socialList(p).map(function (x) { return x.url; }).filter(function (u) { return /^https?:\/\//.test(u); })
            };
            if (base) data.url = base;
            ld.textContent = JSON.stringify(data);
        }
    }

    function renderProfile(p) {
        profile = p;
        renderSeo(p);
        $('#logo').replaceChildren(U.firstName(p.name), el('span', { text: '.' }));
        $('#name').textContent = p.name;
        $('#heroTitle').textContent = p.title;
        $('#heroIntro').textContent = p.intro;
        $('#aboutText').textContent = p.about;
        $('#footerText').replaceChildren(p.intro, el('br'), p.location);
        renderCode(p);

        var cv = $('#cvBtn');
        if (U.isPath(p.cvUrl)) { cv.href = p.cvUrl; cv.hidden = false; } else { cv.hidden = true; }

        var list = socialList(p);
        $('#socialLinks').replaceChildren.apply($('#socialLinks'), list.map(function (s) {
            return el('a', { href: s.url, target: s.key === 'email' ? null : '_blank', rel: 'noopener noreferrer', class: 'profile-link-card ' + s.key },
                el('i', { class: s.icon, 'aria-hidden': 'true' }), el('span', { text: s.label }));
        }));
        var foot = list.filter(function (s) { return s.key !== 'email' && s.key !== 'facebook'; });
        $('#footerSocial').replaceChildren.apply($('#footerSocial'), foot.map(function (s) {
            return el('a', { href: s.url, target: '_blank', rel: 'noopener noreferrer', 'aria-label': s.label },
                el('i', { class: s.icon, 'aria-hidden': 'true' }));
        }));
        $('#contactForm').setAttribute('action', 'https://formsubmit.co/' + encodeURIComponent(p.email));
    }

    /* ---------- PROJECTS ---------- */

    var CATS = { full: 'Full Project', app: 'App UI', design: 'Normal Design', frontend: "System's Front End" };
    var ICON = { full: 'fas fa-layer-group', frontend: 'fas fa-code', app: 'fas fa-mobile-alt', design: 'fas fa-palette' };

    // idb: (demo mode-এ আপলোড করা ফাইল) হলে আগে blob URL বানাতে হয়
    function setSrc(img, url) {
        store.resolveUrl(url).then(function (u) { img.src = u; }).catch(function () { img.dispatchEvent(new Event('error')); });
    }

    function placeholder(p) {
        return el('div', { class: 'project-image' }, el('i', { class: ICON[p.category] || 'fas fa-folder', 'aria-hidden': 'true' }));
    }

    function visual(p) {
        if (!U.isPath(p.imageUrl)) return placeholder(p);
        var img = el('img', { alt: p.title, loading: 'lazy' });
        img.addEventListener('error', function () { img.replaceWith(placeholder(p)); });
        setSrc(img, p.imageUrl);
        return img;
    }

    function hasDetails(p) {
        return !!(p.description || (p.screenshots && p.screenshots.length) || p.apkUrl);
    }

    function apkMeta(p) {
        return [p.apkVersion && 'v' + String(p.apkVersion).replace(/^v/i, ''), p.apkSize].filter(Boolean).join(' | ');
    }

    function apkAnchor(p, cls, inner) {
        var a = el('a', { class: cls, rel: 'noopener', download: String(p.title).replace(/[^\w.-]+/g, '_') + '.apk' }, inner);
        store.resolveUrl(p.apkUrl, { download: String(p.title).replace(/[^\w.-]+/g, '_') + '.apk' }).then(function (u) { a.href = u; });
        return a;
    }

    function linkRow(p) {
        return el('div', { class: 'project-links' },
            U.isWeb(p.codeUrl) && el('a', { class: 'project-link', href: p.codeUrl, target: '_blank', rel: 'noopener noreferrer' }, el('i', { class: 'fab fa-github' }), ' View Code'),
            U.isWeb(p.link) && el('a', { class: 'project-link live', href: p.link, target: '_blank', rel: 'noopener noreferrer' }, el('i', { class: 'fas fa-external-link-alt' }), ' ' + (p.linkLabel || 'Live Demo')));
    }

    function toolChips(p) {
        var tools = String(p.tools || '').split(',').map(function (x) { return x.trim(); }).filter(Boolean);
        return tools.length > 0 && el('div', { class: 'project-tech' }, tools.map(function (x) { return el('span', { text: x }); }));
    }

    function projectCard(p, i) {
        var card = el('div', { class: 'project-card enter ' + p.category },
            visual(p),
            el('div', { class: 'project-info' },
                el('h3', { text: p.title }),
                p.summary && el('p', { text: p.summary }),
                el('div', { class: 'project-links' },
                    el('button', { type: 'button', class: 'project-link detail-btn', onclick: function () { openDetails(p); } }, el('i', { class: 'fas fa-circle-info', 'aria-hidden': 'true' }), ' Details'),
                    U.isWeb(p.link) && el('a', { class: 'project-link live', href: p.link, target: '_blank', rel: 'noopener noreferrer' }, el('i', { class: 'fas fa-external-link-alt', 'aria-hidden': 'true' }), ' ' + (p.linkLabel || 'Live Demo')),
                    U.isWeb(p.codeUrl) && el('a', { class: 'project-link', href: p.codeUrl, target: '_blank', rel: 'noopener noreferrer' }, el('i', { class: 'fab fa-github', 'aria-hidden': 'true' }), ' Code'),
                    U.isPath(p.apkUrl) && apkAnchor(p, 'project-link live', [el('i', { class: 'fab fa-android', 'aria-hidden': 'true' }), ' APK']))));
        card.style.setProperty('--i', String(i || 0));
        return card;
    }

    function isPinned(p) { return p.pinned === true || p.pinned === 'true'; }

    // এই মুহূর্তে যে group-এর project দেখানো হচ্ছে (সব) আর তার প্রথম অংশ (শুরুতে যা দেখায়)
    function scope() {
        var label, all, first;
        if (filter) {
            all = projects.filter(function (p) { return p.category === filter; });
            first = all.slice(0, PAGE);
            label = CATS[filter] || filter;
        } else {
            var pins = projects.filter(isPinned);
            if (pins.length) {
                first = pins.slice(0, PAGE);
                label = 'Pinned projects';
            } else {
                first = projects.slice(0, PAGE);
                label = 'Latest projects';
            }
            // "See more" চাপলে সব project, pinned আগে
            all = first.concat(projects.filter(function (p) { return first.indexOf(p) < 0; }));
        }
        return { all: all, first: first, label: label };
    }

    function renderProjects() {
        var sc = scope();
        var view = $('#projectsView');
        $('#projectsLabel').textContent = sc.label;
        if (sc.all.length === 0) {
            view.replaceChildren(el('p', { class: 'empty', text: 'No projects here yet.' }));
            return;
        }
        var grid = el('div', { class: 'projects-grid' });
        var extra = sc.all.length - sc.first.length;
        var btn = el('button', { type: 'button', class: 'see-more', 'aria-expanded': 'false' });
        var wrap = el('div', { class: 'see-more-wrap' }, btn);

        function paintBtn() {
            btn.setAttribute('aria-expanded', String(expanded));
            btn.replaceChildren(document.createTextNode(expanded ? 'Show less' : 'See more (' + extra + ')'), el('i', { class: 'fas fa-chevron-down', 'aria-hidden': 'true' }));
            btn.classList.toggle('open', expanded);
        }

        sc.first.forEach(function (p, i) { grid.append(projectCard(p, i)); });
        if (expanded) sc.all.slice(sc.first.length).forEach(function (p, i) { grid.append(projectCard(p, i)); });

        btn.addEventListener('click', function () {
            expanded = !expanded;
            if (expanded) {
                var firstNew = null;
                sc.all.slice(sc.first.length).forEach(function (p, i) {
                    var c = projectCard(p, i);
                    c.classList.add('extra');
                    if (!firstNew) firstNew = c;
                    grid.append(c);
                });
            } else {
                grid.querySelectorAll('.extra').forEach(function (c) { c.remove(); });
                grid.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
            }
            paintBtn();
        });

        paintBtn();
        view.replaceChildren(grid, extra > 0 ? wrap : null);
    }

    // category বাটন: একবার চাপলে সেই category, আবার চাপলে বাছাই বাতিল (pinned-এ ফেরা)
    document.querySelectorAll('.tab-btn').forEach(function (btn) {
        btn.addEventListener('click', function () {
            var same = filter === btn.dataset.filter;
            filter = same ? '' : btn.dataset.filter;
            expanded = false;
            document.querySelectorAll('.tab-btn').forEach(function (b) {
                var on = b.dataset.filter === filter;
                b.classList.toggle('active', on);
                b.setAttribute('aria-pressed', String(on));
            });
            renderProjects();
        });
    });

    /* ---------- IMAGE VIEWER (prev / next সহ) ---------- */

    var viewer = $('#imageViewer');
    var viewerImg = $('#viewerImg');
    var vList = [];
    var vIndex = 0;

    function openDlg(d) { if (d.showModal) d.showModal(); else d.setAttribute('open', ''); }
    function closeDlg(d) { if (d.close) d.close(); else d.removeAttribute('open'); }

    function showViewer() {
        var item = vList[vIndex];
        viewerImg.removeAttribute('src');
        viewerImg.alt = item.alt || '';
        $('#viewerCap').textContent = (vList.length > 1 ? (vIndex + 1) + ' / ' + vList.length : '') + (item.alt ? (vList.length > 1 ? ' | ' : '') + item.alt : '');
        $('#viewerPrev').hidden = $('#viewerNext').hidden = vList.length < 2;
        store.resolveUrl(item.url).then(function (u) { if (vList[vIndex] === item) viewerImg.src = u; });
    }
    function openViewer(list, index) {
        if (!list.length) return;
        vList = list; vIndex = index;
        showViewer();
        if (!viewer.open) openDlg(viewer);
    }
    function stepViewer(d) { vIndex = (vIndex + d + vList.length) % vList.length; showViewer(); }

    $('#closeViewer').addEventListener('click', function () { closeDlg(viewer); });
    $('#viewerPrev').addEventListener('click', function () { stepViewer(-1); });
    $('#viewerNext').addEventListener('click', function () { stepViewer(1); });
    viewer.addEventListener('click', function (e) { if (e.target === viewer) closeDlg(viewer); });
    viewer.addEventListener('keydown', function (e) {
        if (vList.length < 2) return;
        if (e.key === 'ArrowLeft') stepViewer(-1);
        if (e.key === 'ArrowRight') stepViewer(1);
    });

    /* ---------- PROJECT DETAILS ---------- */

    var detail = $('#detailView');
    $('#detailClose').addEventListener('click', function () { closeDlg(detail); });
    detail.addEventListener('click', function (e) { if (e.target === detail) closeDlg(detail); });

    function buildDetail(p) {
        var cover = U.isPath(p.imageUrl) ? { url: p.imageUrl, alt: p.title } : null;
        var shots = (p.screenshots || []).filter(U.isPath).map(function (u, i) { return { url: u, alt: p.title + ' screenshot ' + (i + 1) }; });
        var all = (cover ? [cover] : []).concat(shots);
        var paras = String(p.description || p.summary || '').split(/\n{2,}/).filter(Boolean);

        var coverBtn = null;
        if (cover) {
            var cimg = el('img', { alt: p.title });
            setSrc(cimg, cover.url);
            cimg.addEventListener('error', function () { coverBtn.hidden = true; });
            coverBtn = el('button', { type: 'button', class: 'detail-cover', 'aria-label': 'View poster full size', onclick: function () { openViewer(all, 0); } }, cimg);
        }

        return el('article', { class: 'detail-body' },
            coverBtn,
            el('div', { class: 'detail-main' },
                el('span', { class: 'chip', text: CATS[p.category] || p.category }),
                el('h2', { id: 'detailTitle', text: p.title }),
                paras.map(function (t) { return el('p', { class: 'detail-text', text: t }); }),
                toolChips(p),
                shots.length > 0 && el('section', { class: 'detail-sec' },
                    el('h3', { text: 'Screenshots' }),
                    el('div', { class: 'shots' }, shots.map(function (sh, i) {
                        var img = el('img', { alt: '', loading: 'lazy' });
                        var btn = el('button', { type: 'button', class: 'shot', 'aria-label': 'View ' + sh.alt, onclick: function () { openViewer(all, (cover ? 1 : 0) + i); } }, img);
                        img.addEventListener('error', function () { btn.hidden = true; });
                        setSrc(img, sh.url);
                        return btn;
                    }))),
                U.isPath(p.apkUrl) && el('section', { class: 'detail-sec' },
                    el('h3', { text: 'Download' }),
                    apkAnchor(p, 'apk-btn', [
                        el('i', { class: 'fab fa-android', 'aria-hidden': 'true' }),
                        el('span', {}, el('strong', { text: 'Download APK' }), apkMeta(p) && el('small', { text: apkMeta(p) }))])),
                linkRow(p)));
    }

    function openDetails(p) {
        $('#detailBody').replaceChildren(buildDetail(p));
        detail.scrollTop = 0;
        openDlg(detail);
    }

    /* ---------- EXPERIENCE + ACHIEVEMENTS ---------- */

    function renderExperience(list) {
        var box = $('#experienceList');
        if (list.length === 0) { box.replaceChildren(el('p', { class: 'empty', text: 'Experience will appear here.' })); return; }
        box.replaceChildren.apply(box, list.map(function (x) {
            return el('div', { class: 'tl-item' },
                el('span', { class: 'tl-dot', 'aria-hidden': 'true' }),
                el('div', { class: 'tl-card' },
                    el('div', { class: 'tl-top' },
                        el('h3', { text: x.role }),
                        x.period && el('span', { class: 'tl-period', text: x.period })),
                    x.org && el('p', { class: 'tl-org', text: x.org }),
                    x.description && el('p', { class: 'tl-desc', text: x.description })));
        }));
    }

    function renderAchievements(list) {
        var box = $('#achievementList');
        if (list.length === 0) { box.replaceChildren(el('p', { class: 'empty', text: 'Achievements will appear here.' })); return; }
        box.replaceChildren.apply(box, list.map(function (x) {
            var meta = [x.issuer, x.date].filter(Boolean).join(' | ');
            return el('div', { class: 'ach-card' },
                el('div', { class: 'ach-icon' }, el('i', { class: 'fas fa-trophy', 'aria-hidden': 'true' })),
                el('h3', { text: x.title }),
                meta && el('p', { class: 'ach-meta', text: meta }),
                x.description && el('p', { text: x.description }));
        }));
    }

    /* ---------- COMMENTS ---------- */

    function renderComments(list) {
        var box = $('#commentList');
        if (list.length === 0) { box.replaceChildren(el('li', { class: 'empty', text: 'No comments yet. Yours can be the first.' })); return; }
        box.replaceChildren.apply(box, list.map(function (c) {
            return el('li', {},
                el('div', { class: 'c-top' }, el('strong', { text: c.name }), el('time', { text: U.fmtDate(c.createdAt) })),
                el('p', { text: c.message }),
                c.reply && el('p', { class: 'c-reply' }, el('strong', { text: U.firstName(profile.name) + ' replied: ' }), c.reply));
        }));
    }

    $('#commentForm').addEventListener('submit', function (e) {
        e.preventDefault();
        var form = e.currentTarget;
        var status = $('#commentStatus');
        var name = form.elements.cname.value.trim();
        var message = form.elements.cmessage.value.trim();
        var last = 0;
        try { last = Number(localStorage.getItem('pf3.lastComment')) || 0; } catch (err) {}
        if (!name || !message) { status.textContent = 'Write your name and a comment first.'; status.className = 'err'; return; }
        if (Date.now() - last < 20000) { status.textContent = 'Please wait a few seconds before posting again.'; status.className = 'err'; return; }
        var btn = form.querySelector('button');
        btn.disabled = true;
        store.addComment(name, message).then(function () {
            try { localStorage.setItem('pf3.lastComment', String(Date.now())); } catch (err) {}
            form.elements.cmessage.value = '';
            status.textContent = 'Comment sent. It will appear after approval.';
            status.className = 'ok';
        }).catch(function () {
            status.textContent = 'The comment was not sent. Check your connection and try again.';
            status.className = 'err';
        }).then(function () { btn.disabled = false; });
    });

    /* ---------- CONTACT (FormSubmit) ---------- */

    $('#contactForm').addEventListener('submit', function (e) {
        e.preventDefault();
        var form = e.currentTarget;
        var status = $('#successMessage');
        var btn = form.querySelector('button');
        btn.disabled = true;
        fetch('https://formsubmit.co/ajax/' + encodeURIComponent(profile.email), {
            method: 'POST',
            body: new FormData(form),
            headers: { Accept: 'application/json' }
        }).then(function (res) {
            return res.json().then(function (data) { return { ok: res.ok && String(data.success) === 'true' }; });
        }).then(function (r) {
            if (!r.ok) throw new Error('failed');
            form.reset();
            status.textContent = 'Message sent successfully!';
            status.className = 'ok';
        }).catch(function () {
            status.textContent = 'Failed to send message. Email ' + profile.email + ' directly.';
            status.className = 'err';
        }).then(function () { btn.disabled = false; });
    });

    /* ---------- SCROLL REVEAL (শুধু static অংশে) ---------- */

    if ('IntersectionObserver' in window) {
        var io = new IntersectionObserver(function (entries) {
            entries.forEach(function (en) {
                if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
            });
        }, { threshold: 0.1 });
        document.querySelectorAll('.service-card, .skill-category, .flow-card, .stat').forEach(function (n) {
            n.classList.add('reveal');
            io.observe(n);
        });
    }

    /* ---------- START ---------- */

    var fail = function (box) {
        return function () { box.replaceChildren(el('p', { class: 'empty', text: 'Could not load this section. Refresh to try again.' })); };
    };

    renderProfile(profile);
    store.watchProfile(renderProfile);
    store.watchList('projects', function (l) { projects = l; renderProjects(); }, fail($('#projectsView')));
    store.watchList('experience', renderExperience, fail($('#experienceList')));
    store.watchList('achievements', renderAchievements, fail($('#achievementList')));
    store.watchComments(false, renderComments, fail($('#commentList')));
})();
