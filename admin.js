(function () {
    'use strict';

    var U = window.U, el = U.el, store = window.store;
    var app = document.getElementById('app');

    var CATS = { full: 'Full Project', app: 'App UI', design: 'Normal Design', frontend: "System's Front End" };
    var VAULT_CATS = ['Identity', 'Education', 'Certificates', 'CV and Resume', 'Projects', 'Finance', 'Other'];

    var SCHEMAS = {
        projects: {
            title: 'Projects',
            hint: 'Newest items appear first on the site. Add a full description, screenshots and an APK to fill the Details window.',
            fields: [
                { k: 'title', l: 'Title', req: true },
                { k: 'category', l: 'Category', type: 'select', options: CATS },
                { k: 'pinned', l: 'Pin to the home view (the site shows up to 4 pinned projects first)', type: 'check' },
                { k: 'summary', l: 'Short description (shown on the card)', type: 'textarea' },
                { k: 'description', l: 'Full details (shown in the Details window)', type: 'textarea', rows: 6 },
                { k: 'tools', l: 'Tools (comma separated)' },
                { k: 'imageUrl', l: 'Cover, poster or banner image', type: 'file', accept: 'image/*', folder: 'projects' },
                { k: 'screenshots', l: 'Screenshots', type: 'gallery', folder: 'projects' },
                { k: 'apkUrl', l: 'APK file (for apps)', type: 'file', accept: '.apk,application/vnd.android.package-archive', folder: 'projects', attachment: true, sizeKey: 'apkSize' },
                { k: 'apkVersion', l: 'APK version (example: 1.0.0)' },
                { k: 'apkSize', l: 'APK size (filled automatically after upload)' },
                { k: 'codeUrl', l: 'Code link' },
                { k: 'link', l: 'Demo or download page link' },
                { k: 'linkLabel', l: 'Demo button text (default: Live Demo)' }
            ],
            heading: function (d) { return d.title; },
            sub: function (d) { return (CATS[d.category] || d.category) + (d.pinned === true ? ' | Pinned' : ''); }
        },
        experience: {
            title: 'Experience',
            hint: 'Newest items appear first on the site.',
            fields: [
                { k: 'role', l: 'Role', req: true },
                { k: 'org', l: 'Company or organisation' },
                { k: 'period', l: 'Period (example: 2025 - Present)' },
                { k: 'description', l: 'What you did', type: 'textarea' }
            ],
            heading: function (d) { return d.role; },
            sub: function (d) { return [d.org, d.period].filter(Boolean).join(' | '); }
        },
        achievements: {
            title: 'Achievements',
            hint: 'Newest items appear first on the site.',
            fields: [
                { k: 'title', l: 'Title', req: true },
                { k: 'issuer', l: 'Awarded by' },
                { k: 'date', l: 'Date or year' },
                { k: 'description', l: 'Short description', type: 'textarea' }
            ],
            heading: function (d) { return d.title; },
            sub: function (d) { return [d.issuer, d.date].filter(Boolean).join(' | '); }
        },
        vault: {
            title: 'Vault',
            fields: [
                { k: 'title', l: 'Title', req: true },
                { k: 'category', l: 'Category (pick one or type a new one)', type: 'category', req: true },
                { k: 'note', l: 'Note (optional)', type: 'textarea' },
                { k: 'fileUrl', l: 'File', type: 'file', folder: 'vault', attachment: true }
            ]
        }
    };

    var PROFILE_FIELDS = [
        { k: 'name', l: 'Name' },
        { k: 'title', l: 'Title (shown under your name)' },
        { k: 'intro', l: 'Intro line', type: 'textarea' },
        { k: 'about', l: 'About me', type: 'textarea' },
        { k: 'email', l: 'Email (contact messages go here)' },
        { k: 'location', l: 'Department or location (footer)' },
        { k: 'cvUrl', l: 'CV file name or link' },
        { k: 'github', l: 'GitHub link' },
        { k: 'facebook', l: 'Facebook link' },
        { k: 'instagram', l: 'Instagram link' },
        { k: 'linkedin', l: 'LinkedIn link' },
        { k: 'whatsapp', l: 'WhatsApp link' },
        { k: 'x', l: 'X link' }
    ];

    var errText = function (e) { return e && e.message ? e.message : String(e); };
    var fail = function (e) { alert('Not saved: ' + errText(e)); };
    var uid = 0;
    var nextId = function () { return 'f' + (++uid); };

    /* ---------- form fields ----------
       ctx.get[key]() মান দেয়, ctx.set[key](v) মান বসায়,
       ctx.meta[key] আপলোড করা ফাইলের তথ্য, ctx.busy চলমান upload-এর সংখ্যা */

    function newCtx() { return { get: {}, set: {}, meta: {}, busy: 0, cats: [], catList: null }; }

    function textField(f, value, ctx) {
        var id = nextId();
        var input = f.type === 'textarea' ? el('textarea', { id: id, rows: f.rows || 3 })
            : f.type === 'select' ? el('select', { id: id }, Object.keys(f.options).map(function (k) { return el('option', { value: k, text: f.options[k] }); }))
            : el('input', { id: id, type: 'text' });
        input.value = value || '';
        if (f.req) input.required = true;
        ctx.get[f.k] = function () { return input.value.trim(); };
        ctx.set[f.k] = function (v) { input.value = v; };
        return el('div', { class: 'field' }, el('label', { for: id, text: f.l }), input);
    }

    function checkField(f, value, ctx) {
        var id = nextId();
        var input = el('input', { id: id, type: 'checkbox' });
        input.checked = value === true;
        ctx.get[f.k] = function () { return input.checked; };
        ctx.set[f.k] = function (v) { input.checked = !!v; };
        return el('div', { class: 'field check-field' }, input, el('label', { for: id, text: f.l }));
    }

    function categoryField(f, value, ctx) {
        var id = nextId(), listId = id + '-list';
        var input = el('input', { id: id, type: 'text', list: listId, maxlength: 40, autocomplete: 'off' });
        input.value = value || '';
        input.required = true;
        var dl = el('datalist', { id: listId }, ctx.cats.map(function (c) { return el('option', { value: c }); }));
        ctx.catList = dl;
        ctx.get[f.k] = function () { return input.value.trim(); };
        ctx.set[f.k] = function (v) { input.value = v; };
        return el('div', { class: 'field' }, el('label', { for: id, text: f.l }), input, dl);
    }

    function fileField(f, value, ctx) {
        var id = nextId();
        var input = el('input', { id: id, type: 'text', placeholder: 'Paste a link or path, or upload a file below' });
        input.value = value || '';
        var status = el('span', { class: 'muted', role: 'status' });
        var picker = el('input', { type: 'file', accept: f.accept || null, 'aria-label': 'Upload file for ' + f.l });
        input.addEventListener('input', function () {
            var m = ctx.meta[f.k];
            if (m && m.url !== input.value.trim()) ctx.meta[f.k] = null;
        });
        picker.addEventListener('change', function () {
            var file = picker.files[0];
            if (!file) return;
            status.textContent = 'Uploading 0%';
            ctx.busy++;
            store.uploadFile(f.folder, file, function (p) { status.textContent = 'Uploading ' + Math.round(p * 100) + '%'; }, { attachment: !!f.attachment })
                .then(function (m) {
                    input.value = m.url;
                    ctx.meta[f.k] = m;
                    status.textContent = 'Uploaded: ' + m.name + ' (' + U.fmtSize(m.size) + ')';
                    if (f.sizeKey && ctx.set[f.sizeKey]) ctx.set[f.sizeKey](U.fmtSize(m.size));
                })
                .catch(function (e) { status.textContent = ''; alert('Upload failed: ' + errText(e)); })
                .then(function () { ctx.busy--; picker.value = ''; });
        });
        ctx.get[f.k] = function () { return input.value.trim(); };
        ctx.set[f.k] = function (v) { input.value = v; };
        return el('div', { class: 'field' }, el('label', { for: id, text: f.l }), input, el('div', { class: 'file-row' }, picker, status));
    }

    function galleryField(f, value, ctx) {
        var items = (value || []).slice();
        var list = el('ul', { class: 'thumbs' });
        var status = el('span', { class: 'muted', role: 'status' });
        var linkInput = el('input', { type: 'text', placeholder: 'Paste an image link or path', 'aria-label': 'Add screenshot by link' });
        var picker = el('input', { type: 'file', accept: 'image/*', multiple: true, 'aria-label': 'Upload screenshots' });

        function move(i, d) { var t = items[i]; items[i] = items[i + d]; items[i + d] = t; draw(); }
        function draw() {
            if (items.length === 0) { list.replaceChildren(el('li', { class: 'muted', text: 'No screenshots yet.' })); return; }
            list.replaceChildren.apply(list, items.map(function (u, i) {
                var img = el('img', { alt: '' });
                store.resolveUrl(u).then(function (x) { img.src = x; }).catch(function () {});
                var btn = function (t, on, fn) { return el('button', { type: 'button', class: 'btn ghost sm', text: t, disabled: !on, onclick: fn }); };
                return el('li', {}, img,
                    el('span', { class: 'name', text: U.baseName(u) || 'Uploaded image' }),
                    el('div', { class: 'row-actions' },
                        btn('Up', i > 0, function () { move(i, -1); }),
                        btn('Down', i < items.length - 1, function () { move(i, 1); }),
                        btn('Remove', true, function () { items.splice(i, 1); draw(); })));
            }));
        }

        var addLink = el('button', { type: 'button', class: 'btn ghost sm', text: 'Add link', onclick: function () {
            var v = linkInput.value.trim();
            if (!v) return;
            items.push(v); linkInput.value = ''; draw();
        } });
        picker.addEventListener('change', function () {
            var files = [].slice.call(picker.files);
            if (!files.length) return;
            ctx.busy++;
            var done = 0;
            files.reduce(function (chain, file) {
                return chain.then(function () {
                    status.textContent = 'Uploading ' + (done + 1) + ' of ' + files.length + '...';
                    return store.uploadFile(f.folder, file, null).then(function (m) { items.push(m.url); done++; draw(); });
                });
            }, Promise.resolve())
                .then(function () { status.textContent = done + ' image(s) uploaded.'; })
                .catch(function (e) { status.textContent = ''; alert('Upload failed after ' + done + ' image(s): ' + errText(e)); })
                .then(function () { ctx.busy--; picker.value = ''; });
        });

        ctx.get[f.k] = function () { return items.slice(); };
        draw();
        return el('div', { class: 'field' },
            el('span', { class: 'lbl', text: f.l }),
            list,
            el('div', { class: 'file-row' }, linkInput, addLink),
            el('div', { class: 'file-row' }, picker, status));
    }

    function buildField(f, value, ctx) {
        if (f.type === 'file') return fileField(f, value, ctx);
        if (f.type === 'gallery') return galleryField(f, value, ctx);
        if (f.type === 'category') return categoryField(f, value, ctx);
        if (f.type === 'check') return checkField(f, value, ctx);
        return textField(f, value, ctx);
    }

    /* ---------- state ---------- */

    var tab = 'comments';
    var offTab = null;
    var offComments = null;
    var commentsData = [];
    var drawComments = null;
    var replyDrafts = {};

    function stop() {
        if (offTab) { offTab(); offTab = null; }
        if (offComments) { offComments(); offComments = null; }
        drawComments = null;
    }

    var last = null;
    store.watchAuth(function (ok) {
        if (ok === last) return;
        last = ok;
        stop();
        if (ok) renderShell(); else renderLogin();
    });

    /* ---------- login ---------- */

    function renderLogin() {
        var err = el('p', { class: 'err', role: 'alert' });
        var email = el('input', { type: 'email', required: true, autocomplete: 'username' });
        var pw = el('input', { type: 'password', required: true, autocomplete: 'current-password' });
        var form = el('form', { class: 'panel login' },
            el('h1', { text: 'Admin sign in' }),
            store.mode === 'demo'
                ? el('p', { class: 'muted', text: 'Demo mode: the password is admin123.' })
                : el('label', {}, 'Email', email),
            el('label', {}, 'Password', pw),
            el('button', { class: 'btn', text: 'Sign in' }),
            err,
            el('a', { href: 'index.html', text: 'Back to site' }));
        form.addEventListener('submit', function (e) {
            e.preventDefault();
            err.textContent = '';
            store.signIn(email.value.trim(), pw.value).catch(function (e) {
                err.textContent = 'Sign in failed. ' + (e && e.message ? e.message : 'Check your email and password.');
            });
        });
        app.replaceChildren(el('div', { class: 'login-tools' }, window.Theme ? window.Theme.button() : null), form);
    }

    /* ---------- shell ---------- */

    function renderShell() {
        var badge = el('em', { class: 'badge', hidden: true });
        var content = el('div', { class: 'content' });
        var buttons = {};
        var defs = [['comments', 'Comments'], ['projects', 'Projects'], ['experience', 'Experience'], ['achievements', 'Achievements'], ['vault', 'Vault'], ['profile', 'Profile']];

        function open(name) {
            if (offTab) { offTab(); offTab = null; }
            drawComments = null;
            tab = name;
            Object.keys(buttons).forEach(function (k) { buttons[k].setAttribute('aria-pressed', String(k === name)); });
            content.replaceChildren();
            if (name === 'comments') commentsTab(content);
            else if (name === 'profile') profileTab(content);
            else if (name === 'vault') vaultTab(content);
            else crudTab(content, name);
        }

        var nav = el('nav', { class: 'tabs', 'aria-label': 'Admin sections' },
            defs.map(function (d) {
                var b = el('button', { type: 'button', 'aria-pressed': String(d[0] === tab), onclick: function () { open(d[0]); } }, d[1], d[0] === 'comments' ? badge : null);
                buttons[d[0]] = b;
                return b;
            }),
            el('a', { href: 'index.html', text: 'View site' }),
            el('button', { type: 'button', onclick: function () { store.signOut().catch(fail); }, text: 'Sign out' }));

        app.replaceChildren(
            el('div', { class: 'bar' }, el('strong', { text: 'Admin' }), el('div', { class: 'bar-right' }, nav, window.Theme ? window.Theme.button() : null)),
            store.mode === 'demo' && el('p', { class: 'banner', text: 'Demo mode: changes and uploaded files are saved only in this browser. Connect Supabase to publish them for every visitor.' }),
            content);

        offComments = store.watchComments(true, function (list) {
            commentsData = list;
            var pending = list.filter(function (c) { return !c.approved; }).length;
            badge.textContent = String(pending);
            badge.hidden = pending === 0;
            if (drawComments) drawComments();
        }, function (e) { content.replaceChildren(el('p', { class: 'err', text: 'Could not load comments: ' + e.message })); });

        open(tab);
    }

    /* ---------- comments ---------- */

    function commentsTab(content) {
        var box = el('ul', { class: 'thread' });
        content.replaceChildren(el('h2', { text: 'Comments' }), box);
        drawComments = function () {
            if (commentsData.length === 0) {
                box.replaceChildren(el('li', { class: 'muted', text: 'No comments yet. New ones show up here and stay hidden until you publish them.' }));
                return;
            }
            box.replaceChildren.apply(box, commentsData.map(function (c) {
                var reply = el('input', {
                    type: 'text', value: replyDrafts[c.id] !== undefined ? replyDrafts[c.id] : (c.reply || ''),
                    'aria-label': 'Reply to ' + c.name, placeholder: 'Write a reply (optional)',
                    oninput: function (e) { replyDrafts[c.id] = e.target.value; }
                });
                return el('li', {},
                    el('p', { class: 'who' }, el('strong', { text: c.name }), el('time', { text: U.fmtDate(c.createdAt) }),
                        el('span', { class: c.approved ? 'tag ok' : 'tag', text: c.approved ? 'Published' : 'Waiting' })),
                    el('p', { text: c.message }),
                    el('label', {}, 'Your reply', reply),
                    el('div', { class: 'row-actions' },
                        el('button', { class: 'btn', type: 'button', text: c.approved ? 'Hide' : 'Publish', onclick: function () { store.updateComment(c.id, { approved: !c.approved }).catch(fail); } }),
                        el('button', { class: 'btn ghost', type: 'button', text: 'Save reply', onclick: function () {
                            store.updateComment(c.id, { reply: reply.value.trim() }).then(function () { delete replyDrafts[c.id]; }).catch(fail);
                        } }),
                        el('button', { class: 'btn ghost danger', type: 'button', text: 'Delete', onclick: function () {
                            if (confirm('Delete this comment?')) store.removeComment(c.id).catch(fail);
                        } })));
            }));
        };
        drawComments();
    }

    /* ---------- projects / experience / achievements ---------- */

    // সার্ভারে/browser-এ আপলোড করা ফাইলগুলোর তালিকা (মুছে ফেলার জন্য)
    function assetUrls(item) {
        return [item.imageUrl, item.apkUrl].concat(item.screenshots || []).filter(U.isUploaded);
    }
    function dropFiles(urls) { urls.forEach(function (u) { store.deleteFile(u); }); }

    function crudTab(content, name) {
        var sch = SCHEMAS[name];
        var editing = null;
        var cache = [];
        var ctx = newCtx();
        var status = el('p', { class: 'ok-msg', role: 'status' });
        var form = el('form', { class: 'panel' });
        var listBox = el('ul', { class: 'rows' });

        function drawForm() {
            ctx = newCtx();
            var data = editing || { category: 'full', screenshots: [] };
            form.replaceChildren.apply(form, [el('h2', { text: editing ? 'Edit' : 'Add new' })]
                .concat(sch.fields.map(function (f) { return buildField(f, data[f.k], ctx); }))
                .concat([el('div', { class: 'row-actions' },
                    el('button', { class: 'btn', text: 'Save' }),
                    el('button', { class: 'btn ghost', type: 'button', text: 'Clear', onclick: function () { editing = null; status.textContent = ''; drawForm(); } })),
                    status]));
        }

        function drawList() {
            if (cache.length === 0) { listBox.replaceChildren(el('li', { class: 'muted', text: 'Nothing here yet.' })); return; }
            listBox.replaceChildren.apply(listBox, cache.map(function (d) {
                return el('li', {},
                    el('div', { class: 'info' }, el('strong', { text: sch.heading(d) }), el('span', { text: sch.sub(d) })),
                    el('button', { class: 'btn ghost', type: 'button', text: 'Edit', onclick: function () { editing = d; status.textContent = ''; drawForm(); form.scrollIntoView({ block: 'nearest' }); } }),
                    el('button', { class: 'btn ghost danger', type: 'button', text: 'Delete', onclick: function () {
                        if (!confirm('Delete "' + sch.heading(d) + '"? Its uploaded files will be deleted too.')) return;
                        store.removeItem(name, d.id).then(function () {
                            dropFiles(assetUrls(d));
                            if (editing && editing.id === d.id) { editing = null; drawForm(); }
                        }).catch(fail);
                    } }));
            }));
        }

        form.addEventListener('submit', function (e) {
            e.preventDefault();
            if (ctx.busy > 0) { alert('Please wait for the upload to finish.'); return; }
            var old = editing;
            if (name === 'projects' && sch.fields.some(function (f) { return f.k === 'pinned'; }) && ctx.get.pinned()) {
                var others = cache.filter(function (d) { return d.pinned === true && (!old || d.id !== old.id); });
                if (others.length >= 4) {
                    alert('4 projects are already pinned (' + others.map(function (d) { return d.title; }).join(', ') + '). Edit one of them and untick "Pin" first.');
                    return;
                }
            }
            var item = { id: old ? old.id : U.uid(), createdAt: old ? old.createdAt : Date.now() };
            sch.fields.forEach(function (f) { item[f.k] = ctx.get[f.k](); });
            store.saveItem(name, item).then(function () {
                if (old) {
                    var keep = assetUrls(item);
                    dropFiles(assetUrls(old).filter(function (u) { return keep.indexOf(u) < 0; }));
                }
                editing = null; drawForm(); status.textContent = 'Saved.';
            }).catch(fail);
        });

        content.replaceChildren(
            el('h2', { text: sch.title }),
            el('p', { class: 'muted', text: sch.hint }),
            el('div', { class: 'split section-gap' }, form, listBox));
        drawForm();
        offTab = store.watchList(name, function (l) { cache = l; drawList(); }, function (e) {
            listBox.replaceChildren(el('li', { class: 'err', text: 'Could not load: ' + e.message }));
        });
    }

    /* ---------- vault ---------- */

    function download(d) {
        store.resolveUrl(d.fileUrl, { download: d.fileName || d.title }).then(function (u) {
            var a = el('a', { href: u, download: d.fileName || d.title, rel: 'noopener' });
            if (!/^blob:/.test(u)) a.target = '_blank';
            document.body.append(a); a.click(); a.remove();
        }).catch(function (e) { alert('Could not open the file: ' + errText(e)); });
    }

    function vaultTab(content) {
        var sch = SCHEMAS.vault;
        var editing = null;
        var cache = [];
        var query = '';
        var catFilter = '';
        var ctx = newCtx();
        var status = el('p', { class: 'ok-msg', role: 'status' });
        var form = el('form', { class: 'panel' });
        var groupsBox = el('div', { class: 'groups' });
        var catSelect = el('select', { 'aria-label': 'Filter by category', onchange: function (e) { catFilter = e.target.value; drawList(); } });
        var search = el('input', { type: 'search', placeholder: 'Search documents', 'aria-label': 'Search documents', oninput: function (e) { query = e.target.value.trim().toLowerCase(); drawList(); } });

        function categories() {
            var seen = {}, out = [];
            VAULT_CATS.concat(cache.map(function (d) { return d.category; })).forEach(function (c) {
                var k = String(c || '').trim();
                if (k && !seen[k.toLowerCase()]) { seen[k.toLowerCase()] = 1; out.push(k); }
            });
            return out;
        }

        function drawForm() {
            ctx = newCtx();
            ctx.cats = categories();
            var data = editing || {};
            if (editing) ctx.meta.fileUrl = { url: editing.fileUrl, name: editing.fileName, size: editing.fileSize };
            form.replaceChildren.apply(form, [el('h2', { text: editing ? 'Edit document' : 'Add document' })]
                .concat(sch.fields.map(function (f) { return buildField(f, data[f.k], ctx); }))
                .concat([el('div', { class: 'row-actions' },
                    el('button', { class: 'btn', text: 'Save document' }),
                    el('button', { class: 'btn ghost', type: 'button', text: 'Clear', onclick: function () { editing = null; status.textContent = ''; drawForm(); } })),
                    status,
                    el('p', { class: 'muted small', text: store.mode === 'demo'
                        ? 'Demo mode: files are stored only in this browser and are not secure. Connect Supabase to keep them private.'
                        : 'Uploaded files are private. Only the admin account can open them. Do not put documents in the website folder: everything there is public.' })]));
        }

        function drawFilter() {
            var cats = categories();
            catSelect.replaceChildren.apply(catSelect, [el('option', { value: '', text: 'All categories' })]
                .concat(cats.map(function (c) { return el('option', { value: c, text: c }); })));
            catSelect.value = catFilter;
            if (ctx.catList) ctx.catList.replaceChildren.apply(ctx.catList, cats.map(function (c) { return el('option', { value: c }); }));
        }

        function drawList() {
            drawFilter();
            var shown = cache.filter(function (d) {
                if (catFilter && String(d.category).toLowerCase() !== catFilter.toLowerCase()) return false;
                if (!query) return true;
                return [d.title, d.category, d.note, d.fileName].join(' ').toLowerCase().indexOf(query) >= 0;
            });
            if (shown.length === 0) {
                groupsBox.replaceChildren(el('p', { class: 'muted', text: cache.length === 0 ? 'Your vault is empty. Add your first document on the left.' : 'No documents match.' }));
                return;
            }
            var groups = {}, order = [];
            shown.forEach(function (d) {
                var k = String(d.category || 'Other').trim();
                var key = k.toLowerCase();
                if (!groups[key]) { groups[key] = { label: k, items: [] }; order.push(key); }
                groups[key].items.push(d);
            });
            order.sort();
            groupsBox.replaceChildren.apply(groupsBox, order.map(function (key) {
                var g = groups[key];
                return el('section', { class: 'group' },
                    el('h3', {}, g.label, el('span', { class: 'count', text: String(g.items.length) })),
                    el('ul', { class: 'rows' }, g.items.map(function (d) {
                        var ext = (String(d.fileName || U.baseName(d.fileUrl) || '').split('.').pop() || '').slice(0, 4).toUpperCase();
                        return el('li', {},
                            el('span', { class: 'ext', text: ext || 'FILE' }),
                            el('div', { class: 'info' },
                                el('strong', { text: d.title }),
                                el('span', { text: [d.fileName, U.fmtSize(d.fileSize), U.fmtDate(d.createdAt)].filter(Boolean).join(' | ') }),
                                d.note && el('span', { class: 'note', text: d.note })),
                            el('div', { class: 'row-actions' },
                                el('button', { class: 'btn', type: 'button', text: 'Download', onclick: function () { download(d); } }),
                                el('button', { class: 'btn ghost', type: 'button', text: 'Edit', onclick: function () { editing = d; status.textContent = ''; drawForm(); form.scrollIntoView({ block: 'nearest' }); } }),
                                el('button', { class: 'btn ghost danger', type: 'button', text: 'Delete', onclick: function () {
                                    if (!confirm('Delete "' + d.title + '" and its file? This cannot be undone.')) return;
                                    store.removeItem('vault', d.id).then(function () {
                                        dropFiles([d.fileUrl].filter(U.isUploaded));
                                        if (editing && editing.id === d.id) { editing = null; drawForm(); }
                                    }).catch(fail);
                                } })));
                    })));
            }));
        }

        form.addEventListener('submit', function (e) {
            e.preventDefault();
            if (ctx.busy > 0) { alert('Please wait for the upload to finish.'); return; }
            var url = ctx.get.fileUrl();
            if (!url) { alert('Upload a file or paste a link first.'); return; }
            var old = editing;
            var m = ctx.meta.fileUrl;
            var same = m && m.url === url;
            var item = {
                id: old ? old.id : U.uid(),
                createdAt: old ? old.createdAt : Date.now(),
                title: ctx.get.title(),
                category: ctx.get.category(),
                note: ctx.get.note(),
                fileUrl: url,
                fileName: same ? m.name : (U.baseName(url) || ctx.get.title()),
                fileSize: same ? m.size : 0
            };
            store.saveItem('vault', item).then(function () {
                if (old && old.fileUrl !== url && U.isUploaded(old.fileUrl)) store.deleteFile(old.fileUrl);
                editing = null; drawForm(); status.textContent = 'Saved to the vault.';
            }).catch(fail);
        });

        content.replaceChildren(
            el('h2', { text: 'Vault' }),
            el('p', { class: 'muted', text: 'Keep important documents here, sorted by category, and download them any time. Nothing in this tab appears on the public site.' }),
            el('div', { class: 'toolbar section-gap' }, search, catSelect),
            el('div', { class: 'split' }, form, groupsBox));
        drawForm();
        offTab = store.watchList('vault', function (l) { cache = l; drawList(); }, function (e) {
            groupsBox.replaceChildren(el('p', { class: 'err', text: 'Could not load the vault: ' + e.message }));
        });
    }

    /* ---------- profile ---------- */

    function profileTab(content) {
        var status = el('p', { class: 'ok-msg', role: 'status' });
        var form = el('form', { class: 'panel narrow' });
        var ctx = newCtx();
        var loaded = false;

        offTab = store.watchProfile(function (p) {
            if (loaded) return; // টাইপ করা লেখা যেন মুছে না যায়
            loaded = true;
            form.replaceChildren.apply(form, [el('h2', { text: 'Profile' })]
                .concat(PROFILE_FIELDS.map(function (f) { return buildField(f, p[f.k], ctx); }))
                .concat([el('button', { class: 'btn', text: 'Save profile' }), status]));
        }, function (e) { form.replaceChildren(el('p', { class: 'err', text: 'Could not load: ' + e.message })); });

        form.addEventListener('submit', function (e) {
            e.preventDefault();
            var p = {};
            PROFILE_FIELDS.forEach(function (f) { p[f.k] = ctx.get[f.k](); });
            status.textContent = '';
            store.saveProfile(p).then(function () { status.textContent = 'Profile saved.'; }).catch(fail);
        });

        content.replaceChildren(form);

        if (store.mode === 'supabase') {
            var msg = el('p', { class: 'ok-msg', role: 'status' });
            content.append(el('div', { class: 'panel narrow section-gap' },
                el('h3', { text: 'Starter content' }),
                el('p', { class: 'muted', text: 'Your Supabase database starts empty. This fills any empty section with the starter content (projects, sample experience and achievements). Sections that already have data are not touched.' }),
                el('div', { class: 'row-actions' }, el('button', { class: 'btn ghost', type: 'button', text: 'Import starter content', onclick: function () {
                    store.importSeed().then(function (n) { msg.textContent = n + ' item(s) added.'; }).catch(fail);
                } })),
                msg));
        }
    }
})();
