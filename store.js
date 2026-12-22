// Data layer: পুরো site শুধু window.store চেনে।
// supabase-config.js-এ url ও key থাকলে Supabase, না থাকলে browser-এর localStorage (demo)।
(function () {
  var SEED = window.SEED;
  var cfg = window.SUPABASE_CONFIG;
  var LISTS = ['projects', 'experience', 'achievements'];
  var byNewest = function (l) { return l.slice().sort(function (a, b) { return (b.createdAt || 0) - (a.createdAt || 0); }); };
  var merge = function (a, b) { var o = {}; for (var k in a) o[k] = a[k]; for (var j in b) o[j] = b[j]; return o; };

  /* ---------- Demo (localStorage) ---------- */
  function makeLocal() {
    var mem = {};
    var listeners = [];
    function read(key, fallback) {
      var raw = null;
      try { raw = localStorage.getItem(key); } catch (e) {}
      if (raw === null || raw === undefined) raw = mem[key];
      try { return raw ? JSON.parse(raw) : fallback; } catch (e) { return fallback; }
    }
    function write(key, value) {
      var raw = JSON.stringify(value);
      mem[key] = raw;
      try { localStorage.setItem(key, raw); } catch (e) {}
      listeners.slice().forEach(function (f) { f(); });
    }
    function watch(fn) {
      listeners.push(fn);
      var onStorage = function () { fn(); };
      window.addEventListener('storage', onStorage);
      fn();
      return function () {
        listeners = listeners.filter(function (f) { return f !== fn; });
        window.removeEventListener('storage', onStorage);
      };
    }
    /* ফাইল থাকে IndexedDB-তে (শুধু এই browser-এ) */
    function openDb() {
      return new Promise(function (res, rej) {
        if (!window.indexedDB) return rej(new Error('This browser cannot store files here (private mode?). Use a link instead.'));
        var r = indexedDB.open('pf3-files', 1);
        r.onupgradeneeded = function () { r.result.createObjectStore('files'); };
        r.onsuccess = function () { res(r.result); };
        r.onerror = function () { rej(r.error || new Error('Could not open file storage')); };
      });
    }
    function tx(mode, fn) {
      return openDb().then(function (db) {
        return new Promise(function (res, rej) {
          var t = db.transaction('files', mode), out = fn(t.objectStore('files'));
          t.oncomplete = function () { res(out && 'result' in out ? out.result : undefined); };
          t.onerror = function () { rej(t.error || new Error('File storage failed')); };
          t.onabort = function () { rej(t.error || new Error('File storage failed (storage full?)')); };
        });
      });
    }
    var blobUrls = {};
    var list = function (name) { return read('pf3.' + name, SEED[name] || []); };
    var comments = function () { return read('pf3.comments', []); };
    return {
      mode: 'demo',
      watchProfile: function (cb) { return watch(function () { cb(merge(SEED.profile, read('pf3.profile', {}))); }); },
      saveProfile: function (p) { write('pf3.profile', p); return Promise.resolve(); },
      watchList: function (name, cb) { return watch(function () { cb(byNewest(list(name))); }); },
      saveItem: function (name, item) {
        write('pf3.' + name, list(name).filter(function (x) { return x.id !== item.id; }).concat([item]));
        return Promise.resolve();
      },
      removeItem: function (name, id) {
        write('pf3.' + name, list(name).filter(function (x) { return x.id !== id; }));
        return Promise.resolve();
      },
      watchComments: function (all, cb) {
        return watch(function () { cb(byNewest(comments()).filter(function (c) { return all || c.approved; })); });
      },
      addComment: function (name, message) {
        write('pf3.comments', comments().concat([{ id: window.U.uid(), name: name, message: message, approved: false, reply: '', createdAt: Date.now() }]));
        return Promise.resolve();
      },
      updateComment: function (id, patch) {
        write('pf3.comments', comments().map(function (c) { return c.id === id ? merge(c, patch) : c; }));
        return Promise.resolve();
      },
      removeComment: function (id) {
        write('pf3.comments', comments().filter(function (c) { return c.id !== id; }));
        return Promise.resolve();
      },
      watchAuth: function (cb) { return watch(function () { cb(read('pf3.auth', false) === true); }); },
      signIn: function (email, password) {
        if (password !== 'admin123') return Promise.reject(new Error('Wrong password'));
        write('pf3.auth', true);
        return Promise.resolve();
      },
      signOut: function () { write('pf3.auth', false); return Promise.resolve(); },
      importSeed: function () { return Promise.resolve(0); },
      uploadFile: function (folder, file, onProgress) {
        var id = window.U.uid();
        return tx('readwrite', function (st) { return st.put(file, id); }).then(function () {
          if (onProgress) onProgress(1);
          return { url: 'idb:' + id, name: file.name, size: file.size, type: file.type };
        });
      },
      resolveUrl: function (u) {
        if (!/^idb:/.test(u || '')) return Promise.resolve(u);
        var id = u.slice(4);
        if (blobUrls[id]) return Promise.resolve(blobUrls[id]);
        return tx('readonly', function (st) { return st.get(id); }).then(function (blob) {
          if (!blob) throw new Error('File not found in this browser');
          return (blobUrls[id] = URL.createObjectURL(blob));
        });
      },
      deleteFile: function (u) {
        if (!/^idb:/.test(u || '')) return Promise.resolve();
        var id = u.slice(4);
        delete blobUrls[id];
        return tx('readwrite', function (st) { return st.delete(id); }).catch(function () {});
      }
    };
  }

  /* ---------- Supabase (supabase-js, CDN থেকে লোড হয়) ---------- */
  function makeSupabase() {
    var ready = null;
    var subs = {};
    var MAX_MB = Number(cfg.maxUploadMB) || 50; // Free plan-এ একটা ফাইল সর্বোচ্চ 50 MB

    function loadScript(src) {
      return new Promise(function (res, rej) {
        var s = document.createElement('script');
        s.src = src; s.onload = res;
        s.onerror = function () { rej(new Error('Could not load Supabase library. Check your internet connection.')); };
        document.head.appendChild(s);
      });
    }
    function init() {
      if (!ready) {
        ready = loadScript('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.js')
          .then(function () { return window.supabase.createClient(cfg.url, cfg.key); });
        ready.catch(function () { ready = null; }); // পরে আবার চেষ্টা করা যাবে
      }
      return ready;
    }
    // supabase-js error ফেরত দেয়, throw করে না; এখানে throw বানিয়ে নিচ্ছি
    function q(builder) {
      return Promise.resolve(builder).then(function (r) {
        if (r.error) throw new Error(r.error.message || 'Request failed');
        return r.data;
      });
    }
    // update/delete: Row Level Security মানলে 0 row বদলায় কিন্তু error আসে না। সেটা ধরার জন্য
    function changed(builder, what) {
      return q(builder.select()).then(function (rows) {
        if (!rows || rows.length === 0) throw new Error(what + ' failed: not allowed, or the item no longer exists. Sign in as admin and try again.');
      });
    }
    function sub(key, fn) {
      (subs[key] = subs[key] || []).push(fn);
      return function () { subs[key] = (subs[key] || []).filter(function (f) { return f !== fn; }); };
    }
    function refresh(key) { (subs[key] || []).slice().forEach(function (f) { f(); }); }
    function report(onErr) { return function (e) { console.error(e); if (onErr) onErr(e); }; }

    var toRow = function (item) {
      var data = {};
      for (var k in item) if (k !== 'id' && k !== 'createdAt') data[k] = item[k];
      return { id: item.id, created_at: item.createdAt || Date.now(), data: data };
    };
    var fromRow = function (r) { return merge(r.data || {}, { id: r.id, createdAt: r.created_at }); };
    var fromComment = function (r) {
      return { id: r.id, name: r.name, message: r.message, approved: r.approved, reply: r.reply || '', createdAt: r.created_at };
    };

    // ফাইলের ঠিকানা "sb:বালতি/পথ" আকারে রাখা হয়; দেখানোর সময় আসল link বানানো হয়
    var parseRef = function (u) { var m = /^sb:([^/]+)\/(.+)$/.exec(u || ''); return m ? { bucket: m[1], path: m[2] } : null; };

    return {
      mode: 'supabase',

      watchProfile: function (cb, onErr) {
        var dead = false;
        function load() {
          init().then(function (c) { return q(c.from('profile').select('data').eq('id', 'main')); })
            .then(function (rows) { if (!dead) cb(merge(SEED.profile, (rows[0] && rows[0].data) || {})); })
            .catch(report(onErr));
        }
        var off = sub('profile', load); load();
        return function () { dead = true; off(); };
      },
      saveProfile: function (p) {
        return init().then(function (c) { return q(c.from('profile').upsert({ id: 'main', data: p })); })
          .then(function () { refresh('profile'); });
      },

      watchList: function (name, cb, onErr) {
        var dead = false;
        function load() {
          init().then(function (c) { return q(c.from(name).select('*')); })
            .then(function (rows) { if (!dead) cb(byNewest(rows.map(fromRow))); })
            .catch(report(onErr));
        }
        var off = sub('list:' + name, load); load();
        return function () { dead = true; off(); };
      },
      saveItem: function (name, item) {
        return init().then(function (c) { return q(c.from(name).upsert(toRow(item))); })
          .then(function () { refresh('list:' + name); });
      },
      removeItem: function (name, id) {
        return init().then(function (c) { return changed(c.from(name).delete().eq('id', id), 'Delete'); })
          .then(function () { refresh('list:' + name); });
      },

      watchComments: function (all, cb, onErr) {
        var dead = false;
        function load() {
          init().then(function (c) {
            var b = c.from('comments').select('*');
            return q(all ? b : b.eq('approved', true));
          }).then(function (rows) { if (!dead) cb(byNewest(rows.map(fromComment))); })
            .catch(report(onErr));
        }
        var off = sub('comments', load); load();
        return function () { dead = true; off(); };
      },
      addComment: function (name, message) {
        return init().then(function (c) { return q(c.from('comments').insert({ name: name, message: message, created_at: Date.now() })); })
          .then(function () { refresh('comments'); });
      },
      updateComment: function (id, patch) {
        return init().then(function (c) { return changed(c.from('comments').update(patch).eq('id', id), 'Update'); })
          .then(function () { refresh('comments'); });
      },
      removeComment: function (id) {
        return init().then(function (c) { return changed(c.from('comments').delete().eq('id', id), 'Delete'); })
          .then(function () { refresh('comments'); });
      },

      // শুধু admin তালিকার user-কেই "signed in" ধরা হয়
      watchAuth: function (cb) {
        var dead = false, subscription = null;
        function check(c, session) {
          if (!session) return cb(false);
          Promise.resolve(c.rpc('is_admin')).then(function (r) { if (!dead) cb(!r.error && r.data === true); })
            .catch(function () { if (!dead) cb(false); });
        }
        init().then(function (c) {
          if (dead) return;
          var r = c.auth.onAuthStateChange(function (event, session) {
            setTimeout(function () { if (!dead) check(c, session); }, 0); // callback-এর ভেতরে সরাসরি call করলে আটকে যায়
          });
          subscription = r.data.subscription;
          return c.auth.getSession().then(function (s) { if (!dead) check(c, s.data.session); });
        }).catch(function (e) { console.error(e); if (!dead) cb(false); });
        return function () { dead = true; if (subscription) subscription.unsubscribe(); };
      },
      signIn: function (email, password) {
        return init().then(function (c) {
          return c.auth.signInWithPassword({ email: email, password: password }).then(function (r) {
            if (r.error) throw new Error(r.error.message);
            return Promise.resolve(c.rpc('is_admin')).then(function (a) {
              if (a.error || a.data !== true) {
                return c.auth.signOut().then(function () { throw new Error('This account is not the admin. Run the "make me admin" step from the README.'); });
              }
            });
          });
        });
      },
      signOut: function () { return init().then(function (c) { return c.auth.signOut(); }).then(function () {}); },

      // খালি section-এ শুরুর content বসায়; যেগুলোতে data আছে সেগুলো ছোঁয় না
      importSeed: function () {
        return init().then(function (c) {
          var jobs = LISTS.map(function (name) {
            return q(c.from(name).select('id').limit(1)).then(function (rows) {
              if (rows.length) return 0;
              return q(c.from(name).upsert(SEED[name].map(toRow))).then(function () { refresh('list:' + name); return SEED[name].length; });
            });
          });
          jobs.push(q(c.from('profile').select('id').eq('id', 'main')).then(function (rows) {
            if (rows.length) return 0;
            return q(c.from('profile').insert({ id: 'main', data: SEED.profile })).then(function () { refresh('profile'); return 1; });
          }));
          return Promise.all(jobs).then(function (r) { return r.reduce(function (a, b) { return a + b; }, 0); });
        });
      },

      uploadFile: function (folder, file, onProgress) {
        if (file.size > MAX_MB * 1024 * 1024) {
          return Promise.reject(new Error('This file is ' + window.U.fmtSize(file.size) + ', over the ' + MAX_MB + ' MB limit. Upload it somewhere else (for example GitHub Releases) and paste the link instead.'));
        }
        var bucket = folder === 'vault' ? 'vault' : 'public-files';
        var safe = file.name.replace(/[^A-Za-z0-9._-]+/g, '_');
        var path = (bucket === 'vault' ? '' : folder + '/') + window.U.uid() + '-' + safe;
        return init().then(function (c) {
          return c.storage.from(bucket).upload(path, file, { contentType: file.type || 'application/octet-stream', cacheControl: '31536000', upsert: false });
        }).then(function (r) {
          if (r.error) throw new Error(r.error.message);
          if (onProgress) onProgress(1);
          return { url: 'sb:' + bucket + '/' + path, name: file.name, size: file.size, type: file.type };
        });
      },
      // opts.download = ডাউনলোডের সময় ফাইলের নাম
      resolveUrl: function (u, opts) {
        var ref = parseRef(u);
        if (!ref) return Promise.resolve(u);
        var dl = opts && opts.download ? { download: opts.download } : undefined;
        return init().then(function (c) {
          var bucket = c.storage.from(ref.bucket);
          if (ref.bucket !== 'vault') return bucket.getPublicUrl(ref.path, dl).data.publicUrl;
          return bucket.createSignedUrl(ref.path, 60, dl).then(function (r) {
            if (r.error) throw new Error(r.error.message);
            return r.data.signedUrl;
          });
        });
      },
      deleteFile: function (u) {
        var ref = parseRef(u);
        if (!ref) return Promise.resolve();
        return init().then(function (c) { return c.storage.from(ref.bucket).remove([ref.path]); }).then(function () {}, function () {});
      }
    };
  }

  window.store = cfg && cfg.url && cfg.key ? makeSupabase() : makeLocal();
})();
