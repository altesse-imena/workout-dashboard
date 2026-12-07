/* Cross-device sync via Supabase. localStorage stays the working copy; this file merges it with the cloud. */
(function () {
  var URL_ = "https://hxdpfzznfhbfdevfrxrv.supabase.co";
  var KEY_ = "sb_publishable_yyl1iASMYJPF9Ro_cI__xg_IzS2lEMX"; // publishable key: safe in public code, data is protected by row level security
  var LOGS = "workout-logs-v2", BODY = "body-log-v1", SHADOW = "sync-shadow-v1";
  if (!window.supabase || !window.supabase.createClient) { return; }
  var sb = window.supabase.createClient(URL_, KEY_, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false } });
  var rawSet = Storage.prototype.setItem, session = null, busy = false, again = false, timer = null, pill = null, ov = null;

  function rd(k, d) { try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } }
  function wr(k, v) { rawSet.call(localStorage, k, JSON.stringify(v)); }

  function normLog(l) {
    var sets = (l.sets || []).map(function (s) { return { w: String(s.w == null ? "" : s.w), r: String(s.r == null ? "" : s.r), ok: !!s.ok }; });
    return { date: l.date, day: l.day || "", k: l.k || "", sets: sets, note: l.note || "", alt: !!l.alt };
  }
  function emptyLog(n) { return !n.note && !n.sets.some(function (s) { return s.w || s.r || s.ok; }); }
  function normBody(b) {
    var f = function (v) { return v === "" || v == null ? "" : +v; };
    return { date: b.date, w: f(b.w), waist: f(b.waist) };
  }
  function str(o) { return JSON.stringify(o); }

  function setPill(txt, title) {
    if (!pill) {
      pill = document.createElement("button");
      pill.style.cssText = "position:fixed;left:10px;bottom:10px;z-index:60;border:1px solid rgba(128,128,128,.4);background:rgba(128,128,128,.18);color:inherit;font:12px system-ui,sans-serif;padding:5px 10px;border-radius:999px;backdrop-filter:blur(6px);cursor:pointer";
      pill.addEventListener("click", function () { openOverlay(); });
      document.body.appendChild(pill);
    }
    pill.textContent = txt; pill.title = title || "";
  }

  function openOverlay(msg) {
    if (ov) ov.remove();
    ov = document.createElement("div");
    ov.style.cssText = "position:fixed;inset:0;z-index:100;background:rgba(0,0,0,.55);display:flex;align-items:center;justify-content:center;padding:16px;font-family:system-ui,sans-serif";
    var box = document.createElement("div");
    box.style.cssText = "background:Canvas;color:CanvasText;border-radius:16px;padding:20px;width:100%;max-width:340px;box-shadow:0 10px 40px rgba(0,0,0,.4)";
    var h = document.createElement("div"); h.style.cssText = "font-size:18px;font-weight:700;margin-bottom:4px";
    var p = document.createElement("div"); p.style.cssText = "font-size:13px;opacity:.75;margin-bottom:12px";
    var note = document.createElement("div"); note.style.cssText = "font-size:13px;margin:8px 0;min-height:16px"; note.textContent = msg || "";
    function btn(t, primary) { var b = document.createElement("button"); b.textContent = t; b.style.cssText = "width:100%;padding:11px;margin-top:8px;border-radius:10px;font-size:15px;font-weight:600;border:1px solid rgba(128,128,128,.5);background:" + (primary ? "#2e7d32;color:#fff;border-color:#2e7d32" : "transparent;color:inherit"); return b; }
    function inp(type, ph, ac) { var i = document.createElement("input"); i.type = type; i.placeholder = ph; i.autocomplete = ac; i.style.cssText = "width:100%;box-sizing:border-box;padding:11px;margin-top:8px;border-radius:10px;font-size:16px;border:1px solid rgba(128,128,128,.5);background:transparent;color:inherit"; return i; }
    if (session) {
      h.textContent = "Cloud sync is on"; p.textContent = "Signed in as " + session.user.email;
      var so = btn("Sign out"), cl = btn("Close", true);
      so.onclick = function () { sb.auth.signOut().then(function () { session = null; try { localStorage.removeItem(SHADOW); } catch (e) {} ov.remove(); setPill("Sync off", "Tap to sign in"); }); };
      cl.onclick = function () { ov.remove(); };
      box.append(h, p, note, cl, so);
    } else {
      h.textContent = "Sync across devices"; p.textContent = "Sign in once per device and your logs stay up to date everywhere.";
      var em = inp("email", "Email", "email"), pw = inp("password", "Password", "current-password");
      var si = btn("Sign in", true), su = btn("Create account"), sk = btn("Not now (this device only)");
      function go(kind) {
        if (!em.value || !pw.value) { note.textContent = "Enter email and password."; return; }
        note.textContent = "Working...";
        var call = kind === "up" ? sb.auth.signUp({ email: em.value.trim(), password: pw.value }) : sb.auth.signInWithPassword({ email: em.value.trim(), password: pw.value });
        call.then(function (r) {
          if (r.error) { note.textContent = r.error.message; return; }
          if (!r.data.session) { note.textContent = "Account created. Confirm it from the email we sent, then tap Sign in."; return; }
          session = r.data.session; ov.remove(); syncNow(true);
        }).catch(function (e) { note.textContent = "Network problem: " + e.message; });
      }
      si.onclick = function () { go("in"); }; su.onclick = function () { go("up"); };
      sk.onclick = function () { try { sessionStorage.setItem("sync-skip", "1"); } catch (e) {} ov.remove(); setPill("Sync off", "Tap to sign in"); };
      box.append(h, p, em, pw, note, si, su, sk);
    }
    ov.appendChild(box); document.body.appendChild(ov);
  }

  function merge(localMap, remoteMap, shadow, isEmpty) {
    var out = {}, push = [], changed = false, newShadow = {};
    var ids = {}; Object.keys(localMap).concat(Object.keys(remoteMap)).forEach(function (i) { ids[i] = 1; });
    Object.keys(ids).forEach(function (id) {
      var L = localMap[id], R = remoteMap[id], S = shadow[id];
      var Ls = L ? str(L) : undefined, Rs = R ? str(R) : undefined;
      var Lempty = L && isEmpty(L);
      if (Ls === Rs) { if (L) out[id] = L; if (Rs) newShadow[id] = Rs; return; }
      if (!L || Lempty || Ls === S) { // nothing new locally: take the cloud copy
        if (R) { out[id] = R; newShadow[id] = Rs; changed = true; } else if (L) { out[id] = L; }
        return;
      }
      // local has edits the cloud lacks (or both changed: local wins)
      out[id] = L; push.push(id); if (S) newShadow[id] = S;
    });
    return { out: out, push: push, changed: changed, shadow: newShadow };
  }

  function syncNow(reloadOnChange) {
    if (!session) return Promise.resolve();
    if (busy) { again = true; return Promise.resolve(); }
    busy = true; setPill("Syncing...");
    var shadow = rd(SHADOW, { logs: {}, body: {} });
    return Promise.all([
      sb.from("workout_logs").select("id,date,day,k,sets,note,alt"),
      sb.from("body_log").select("date,weight,waist")
    ]).then(function (res) {
      if (res[0].error) throw res[0].error; if (res[1].error) throw res[1].error;
      var rl = {}; res[0].data.forEach(function (r) { rl[r.id] = normLog(r); });
      var rb = {}; res[1].data.forEach(function (r) { rb[r.date] = normBody({ date: r.date, w: r.weight, waist: r.waist }); });
      var ll = {}, lraw = rd(LOGS, {}); Object.keys(lraw).forEach(function (id) { ll[id] = normLog(lraw[id]); });
      var lb = {}; (rd(BODY, null) || []).forEach(function (b) { lb[b.date] = normBody(b); });
      var ml = merge(ll, rl, shadow.logs || {}, emptyLog);
      var mb = merge(lb, rb, shadow.body || {}, function (b) { return b.w === "" && b.waist === ""; });
      var changed = ml.changed || mb.changed;
      if (changed) {
        var newLogs = {}; Object.keys(lraw).forEach(function (id) { newLogs[id] = lraw[id]; });
        Object.keys(ml.out).forEach(function (id) { if (!lraw[id] || str(normLog(lraw[id])) !== str(ml.out[id])) newLogs[id] = ml.out[id]; });
        wr(LOGS, newLogs);
        var arr = Object.keys(mb.out).sort().map(function (d) { return mb.out[d]; });
        if (arr.length) wr(BODY, arr);
      }
      var now = new Date().toISOString();
      var upL = ml.push.map(function (id) { var l = ml.out[id]; return { id: id, date: l.date, day: l.day, k: l.k, sets: l.sets, note: l.note, alt: l.alt, updated_at: now }; });
      var upB = mb.push.map(function (d) { var b = mb.out[d]; return { date: d, weight: b.w === "" ? null : b.w, waist: b.waist === "" ? null : b.waist, updated_at: now }; });
      var jobs = [];
      if (upL.length) jobs.push(sb.from("workout_logs").upsert(upL, { onConflict: "user_id,id" }));
      if (upB.length) jobs.push(sb.from("body_log").upsert(upB, { onConflict: "user_id,date" }));
      return Promise.all(jobs).then(function (rs) {
        var failed = rs.some(function (r) { return r.error; });
        if (failed) throw rs.filter(function (r) { return r.error; })[0].error;
        ml.push.forEach(function (id) { ml.shadow[id] = str(ml.out[id]); });
        mb.push.forEach(function (d) { mb.shadow[d] = str(mb.out[d]); });
        wr(SHADOW, { logs: ml.shadow, body: mb.shadow });
        setPill("Synced", "Last sync " + new Date().toLocaleTimeString());
        if (changed && reloadOnChange) {
          var last = +(sessionStorage.getItem("sync-reload") || 0);
          var typing = document.activeElement && /INPUT|TEXTAREA/.test(document.activeElement.tagName);
          if (Date.now() - last > 5000 && !typing) { sessionStorage.setItem("sync-reload", String(Date.now())); location.reload(); }
        }
      });
    }).catch(function (e) {
      setPill("Offline", "Will sync when connected: " + (e && e.message || e));
    }).then(function () { busy = false; if (again) { again = false; schedule(300); } });
  }

  function schedule(ms) { clearTimeout(timer); timer = setTimeout(function () { syncNow(false); }, ms || 900); }

  Storage.prototype.setItem = function (k, v) {
    rawSet.apply(this, arguments);
    if (this === localStorage && (k === LOGS || k === BODY)) schedule();
  };

  function start() {
    sb.auth.getSession().then(function (r) {
      session = r.data && r.data.session;
      if (session) { syncNow(true); }
      else {
        setPill("Sync off", "Tap to sign in");
        var skipped = false; try { skipped = sessionStorage.getItem("sync-skip"); } catch (e) {}
        if (!skipped) openOverlay();
      }
    });
    document.addEventListener("visibilitychange", function () { if (!document.hidden) syncNow(true); });
    window.addEventListener("online", function () { syncNow(false); });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
})();
