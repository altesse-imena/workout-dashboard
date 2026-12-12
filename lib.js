/* Shared training logic: next-session targets, personal records, plate math. Needs plan.js (PLAN) loaded first. */
var Lib = (function () {
  var BAR = 14, PLATES = [45, 25, 10, 5, 2.5];
  var LEGS = { rdl: 1, hip: 1, calf: 1, gob: 1 };

  var ALTK = null;
  function keyOf(l) {
    if (!ALTK) { ALTK = {}; if (typeof PLAN !== "undefined") Object.keys(PLAN).forEach(function (d) { PLAN[d].ex.forEach(function (e) { if (e.alt) ALTK[e.k] = e.alt.k; }); }); }
    return l.alt && ALTK[l.k] ? ALTK[l.k] : l.k;
  }
  function num(v) { var n = parseFloat(v); return isNaN(n) ? 0 : n; }
  function filled(l) { return (l.sets || []).filter(function (s) { return s.w || s.r; }); }

  // "4 x 5-8 @ 114 (...)" -> {sets:4, lo:5, hi:8, w:114}; w is 0 when the target has no number after "@"
  function rangeOf(tgt) {
    var m = /(\d+)\s*x\s*(\d+)(?:\s*-\s*(\d+))?/.exec(tgt || "");
    if (!m) return null;
    var wm = /@\s*(\d+(?:\.\d+)?)/.exec(tgt);
    return { sets: +m[1], lo: +m[2], hi: +(m[3] || m[2]), w: wm ? +wm[1] : 0 };
  }

  function sessionsOf(logs, k, before) {
    var out = [];
    Object.keys(logs).forEach(function (id) {
      var l = logs[id];
      if (keyOf(l) !== k || (before && l.date >= before)) return;
      var f = filled(l); if (f.length) out.push({ date: l.date, sets: f });
    });
    return out.sort(function (a, b) { return a.date < b.date ? -1 : 1; });
  }

  // Double progression: hit the top of the rep range on every set at the top weight, then add weight.
  function suggestFromSets(rng, sets, key) {
    if (!rng) return null;
    var ws = sets.map(function (s) { return num(s.w); }).filter(function (w) { return w > 0; });
    if (!ws.length) return null;
    var top = Math.max.apply(null, ws);
    var at = sets.filter(function (s) { return num(s.w) === top; }).map(function (s) { return num(s.r); });
    var inc = LEGS[key] ? 10 : 5;
    var got = at.join(", ");
    if (at.length >= rng.sets && at.every(function (r) { return r >= rng.hi; }))
      return { up: true, w: top + inc, text: "Go up to " + (top + inc) + " lb next time (you hit " + got + " at " + top + ")" };
    var why = at.length < rng.sets ? "finish all " + rng.sets + " sets and " : "";
    return { up: false, w: top, text: "Stay at " + top + " lb: " + why + "get " + rng.hi + " reps on every set (you did " + got + ")" };
  }

  function suggest(rngTgt, key, logs, before) {
    var ss = sessionsOf(logs, key, before);
    if (!ss.length) return null;
    return suggestFromSets(rangeOf(rngTgt), ss[ss.length - 1].sets, key);
  }

  // Top set of one session: heaviest weight, then most reps
  function topSet(sets) {
    var best = null;
    sets.forEach(function (s) {
      var w = num(s.w), r = num(s.r);
      if (w <= 0 || r <= 0) return;
      if (!best || w > best.w || (w === best.w && r > best.r)) best = { w: w, r: r };
    });
    return best;
  }
  // A PR is a session top set that beats every earlier session of that exercise (the first session is the baseline).
  function prs(logs) {
    var byDate = {}, keys = {};
    Object.keys(logs).forEach(function (id) { keys[keyOf(logs[id])] = 1; });
    Object.keys(keys).forEach(function (k) {
      var best = null;
      sessionsOf(logs, k).forEach(function (s) {
        var t = topSet(s.sets.filter(function (x) { return x.ok; })); if (!t) return;
        if (best && (t.w > best.w || (t.w === best.w && t.r > best.r))) (byDate[s.date] = byDate[s.date] || []).push({ k: k, w: t.w, r: t.r });
        if (!best || t.w > best.w || (t.w === best.w && t.r > best.r)) best = t;
      });
    });
    return byDate;
  }

  // Plates per side for a total weight on the guided bar
  function perSide(total, bar) {
    bar = bar == null ? BAR : bar;
    var side = (total - bar) / 2, left = side, out = [];
    if (side < 0) return { side: 0, plates: [], ok: false };
    PLATES.forEach(function (p) { while (left + 1e-9 >= p) { out.push(p); left -= p; } });
    return { side: side, plates: out, ok: left < 0.01 };
  }
  function fmt(n) { return (Math.round(n * 10) / 10).toString(); }
  function plateText(total, bar) {
    var r = perSide(total, bar);
    if (r.side === 0) return "bar only";
    return fmt(r.side) + " per side" + (r.plates.length ? " (" + r.plates.map(fmt).join(" + ") + ")" : "") + (r.ok ? "" : ", nearest loadable");
  }
  function warmups(work, bar) {
    bar = bar == null ? BAR : bar;
    if (work < bar + 20) return [];
    var steps = [[0, 10], [0.4, 8], [0.6, 5], [0.8, 3]], seen = {}, out = [];
    steps.forEach(function (s) {
      var w = s[0] === 0 ? bar : bar + 2 * Math.max(2.5, Math.round(((work * s[0] - bar) / 2) / 2.5) * 2.5);
      if (w >= work || seen[w]) return;
      seen[w] = 1; out.push({ w: w, r: s[1], text: plateText(w, bar) });
    });
    return out;
  }

  return { keyOf: keyOf, rangeOf: rangeOf, sessionsOf: sessionsOf, suggest: suggest, suggestFromSets: suggestFromSets, prs: prs, topSet: topSet,
           plateText: plateText, warmups: warmups, perSide: perSide, BAR: BAR, filled: filled, num: num };
})();
