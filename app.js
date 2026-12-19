/* THE LIBRARY OF THE WORLD
   Shelves of people and ideas, each card linking to its sources: the library points to the books, it never copies them.
   Design by Ovi Demetrian · Claude: main contributor and curator. */
(() => {
  "use strict";
  const stage = document.getElementById("stage");
  const shelves = {};          // id -> shelf
  const wikiCache = {};        // title -> summary
  let lastHash = "", quiz = null;

  const esc = t => String(t == null ? "" : t).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const safeUrl = u => { try { const x = new URL(u); return /^https?:$/.test(x.protocol) ? x.href : ""; } catch { return ""; } };
  const base = () => location.href.split("#")[0];
  const go = h => { location.hash = h; };
  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const store = { get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} } };

  const LAMP = '<svg class="lamp" viewBox="0 0 64 64" aria-hidden="true"><defs><radialGradient id="fl" cx=".5" cy=".6" r=".5"><stop offset="0" stop-color="#fff6c2"/><stop offset=".5" stop-color="#ffb02e"/><stop offset="1" stop-color="#f06a0a" stop-opacity="0"/></radialGradient></defs><circle cx="32" cy="24" r="16" fill="url(#fl)"/><path d="M32 12c4 6 5 10 0 16-5-6-4-10 0-16z" fill="#ffd36a"/><path d="M22 34h20l-3 6H25z" fill="#d97a06"/><path d="M14 42h36c0 8-8 12-18 12s-18-4-18-12z" fill="#0d2a78" stroke="#f4b322" stroke-width="2"/><rect x="24" y="54" width="16" height="4" rx="2" fill="#74091c"/></svg>';
  const ROOM = [["Wikipedia", "https://www.wikipedia.org/"], ["Project Gutenberg", "https://www.gutenberg.org/"], ["Wikisource", "https://wikisource.org/"],
    ["Open Library", "https://openlibrary.org/"], ["Internet Archive", "https://archive.org/"], ["Europeana", "https://www.europeana.eu/"], ["Library of Congress", "https://www.loc.gov/collections/"]];
  const BOOK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z"/><path d="M4 21V5"/></svg>';
  const SPARK = '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2l2.2 6.6L21 11l-6.8 2.4L12 20l-2.2-6.6L3 11l6.8-2.4z"/></svg>';

  /* ---------- shelves ---------- */
  async function loadShelves() {
    const idx = await (await fetch("shelves/index.json")).json();
    for (const s of idx.shelves) {
      const d = await (await fetch(s.file)).json();
      d.items.forEach((it, i) => { it.n = i; });
      shelves[d.id] = d;
    }
  }
  // a shelf made by a student or teacher, carried inside the link itself
  function encodeShelf(t, items) {
    const json = JSON.stringify({ t, i: items.map(x => [x.name, x.line, x.url || ""]) });
    return btoa(unescape(encodeURIComponent(json))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }
  function decodeShelf(code) {
    try {
      const json = decodeURIComponent(escape(atob(code.replace(/-/g, "+").replace(/_/g, "/"))));
      const d = JSON.parse(json);
      const items = (d.i || []).slice(0, 80).map((r, n) => {
        const url = safeUrl(r[2]);
        const m = url.match(/^https:\/\/en\.(?:m\.)?wikipedia\.org\/wiki\/([^#?]+)/);
        return { id: String(n), n, name: String(r[0] || "").slice(0, 80), line: String(r[1] || "").slice(0, 300), field: "custom",
          wiki: m ? decodeURIComponent(m[1]) : "", links: url && !m ? [{ label: new URL(url).hostname.replace(/^www\./, ""), url }] : [] };
      }).filter(x => x.name);
      return { id: "s/" + code, custom: true, title: String(d.t || "A shared shelf").slice(0, 90), shelf: "Shared shelf",
        intro: "A shelf made and shared by a reader. Check each link before you trust it.", fields: { custom: { label: "Shelf", color: "blue" } }, items };
    } catch { return null; }
  }
  const getShelf = id => id.startsWith("s/") ? decodeShelf(id.slice(2)) : shelves[id];
  const shelfHash = s => s.custom ? "#/" + s.id : "#/shelf/" + s.id;

  /* ---------- the narrator: reads every page aloud, for people who cannot read it themselves ---------- */
  const SPEAKER = '<svg viewBox="0 0 48 48" aria-hidden="true"><defs><linearGradient id="spkBox" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a3d47"/><stop offset="1" stop-color="#0c0d12"/></linearGradient><radialGradient id="spkCone" cx=".42" cy=".38" r=".7"><stop offset="0" stop-color="#9aa0ad"/><stop offset=".45" stop-color="#3b3f4a"/><stop offset="1" stop-color="#121318"/></radialGradient><radialGradient id="spkCap" cx=".38" cy=".34" r=".7"><stop offset="0" stop-color="#ffe9b0"/><stop offset=".5" stop-color="#f4b322"/><stop offset="1" stop-color="#8a4a02"/></radialGradient></defs><rect x="9" y="4" width="30" height="40" rx="5" fill="url(#spkBox)" stroke="#5b5f6b" stroke-width="1"/><circle cx="24" cy="12.5" r="3.6" fill="url(#spkCone)" stroke="#6b707c" stroke-width=".8"/><circle cx="24" cy="12.5" r="1.3" fill="url(#spkCap)"/><circle cx="24" cy="29" r="11" fill="#07080b" stroke="#6b707c" stroke-width="1.2"/><circle cx="24" cy="29" r="9.3" fill="url(#spkCone)"/><circle cx="24" cy="29" r="6.4" fill="none" stroke="#000" stroke-opacity=".35" stroke-width=".8"/><circle cx="24" cy="29" r="3.4" fill="url(#spkCap)"/><circle cx="12.5" cy="7.5" r=".9" fill="#8a8f9b"/><circle cx="35.5" cy="7.5" r=".9" fill="#8a8f9b"/><circle cx="12.5" cy="40.5" r=".9" fill="#8a8f9b"/><circle cx="35.5" cy="40.5" r=".9" fill="#8a8f9b"/></svg>';
  const STOPI = '<svg viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="6" width="12" height="12" rx="2"/></svg>';
  const N = { on: !!window.speechSynthesis, voices: [], token: 0, speaking: false, page: null, auto: false,
    rate: (store.get("library.rate") || 1), keep: !!store.get("library.keep"), pick: store.get("library.voice") || "" };
  function loadVoices() { if (!N.on) return; N.voices = speechSynthesis.getVoices() || []; }
  if (N.on) { loadVoices(); speechSynthesis.addEventListener && speechSynthesis.addEventListener("voiceschanged", loadVoices); }
  // the best-sounding voice for a language: natural / neural / premium voices first
  function voiceScore(v) {
    const n = v.name.toLowerCase(); let sc = 0;
    if (/natural|neural|premium|enhanced|wavenet|studio/.test(n)) sc += 50;
    if (/google|siri|samantha|daniel|serena|ava|zoe|aria|jenny|guy|libby|sonia/.test(n)) sc += 20;
    if (v.localService) sc += 5;
    if (/compact|espeak|robot/.test(n)) sc -= 40;
    return sc;
  }
  function voicesFor(lang) {
    const L = lang.toLowerCase(), base = L.split("-")[0];
    return N.voices.filter(v => v.lang && v.lang.toLowerCase().replace("_", "-").startsWith(base)).sort((a, b) => voiceScore(b) - voiceScore(a) || (b.lang.toLowerCase() === L) - (a.lang.toLowerCase() === L));
  }
  function englishVoice() { const list = voicesFor("en-US"); return list.find(v => v.name === N.pick) || list[0] || null; }
  const sentences = t => (String(t).replace(/\s+/g, " ").trim().match(/[^.!?;]+[.!?;]+["')\]]*\s*|[^.!?;]+$/g) || []).map(x => x.trim()).filter(Boolean);
  function stopReading() { N.token++; N.speaking = false; N.auto = false; if (N.on) speechSynthesis.cancel(); markReading(null); paintListen(); }
  function markReading(sel) { stage.querySelectorAll(".reading").forEach(e => e.classList.remove("reading")); if (sel) { const el = stage.querySelector(sel); if (el) { el.classList.add("reading"); el.scrollIntoView({ block: "nearest", behavior: "smooth" }); } } }
  // parts: [{ text, lang?, el? }] read one sentence at a time (long utterances get cut off on some phones)
  function narrate(parts, done) {
    if (!N.on) { toast("This browser has no voice. Try Chrome or Safari."); return; }
    speechSynthesis.cancel();
    const my = ++N.token, queue = [];
    parts.forEach(p => sentences(p.text).forEach(t => queue.push({ t, lang: p.lang || "en-US", el: p.el })));
    N.speaking = true; paintListen();
    const en = englishVoice();
    const step = i => {
      if (my !== N.token) return;
      if (i >= queue.length) { N.speaking = false; markReading(null); paintListen(); if (done) done(); return; }
      const q = queue[i], u = new SpeechSynthesisUtterance(q.t);
      const v = q.lang.startsWith("en") ? en : (voicesFor(q.lang)[0] || en);
      if (v) { u.voice = v; u.lang = v.lang; } else u.lang = q.lang;
      u.rate = N.rate; u.pitch = 1;
      u.onstart = () => { if (my === N.token) markReading(q.el); };
      u.onend = () => step(i + 1);
      u.onerror = () => step(i + 1);
      speechSynthesis.speak(u);
    };
    step(0);
  }
  // the settings now live behind the gear key, so pages carry no settings row
  const listenBar = () => "";
  // the big round speaker key, right under the OVI STYLE badge where the thumb reaches
  const LB = document.getElementById("listen");
  // tap: read / stop · press and hold: next voice (plays a short sample)
  function nextVoice() {
    if (!N.on) return toast("Reading aloud is not available in this browser");
    const list = voicesFor("en-US").slice(0, 8); if (!list.length) return toast("No English voice on this device");
    const cur = englishVoice(), nx = list[(list.indexOf(cur) + 1) % list.length];
    N.pick = nx.name; store.set("library.voice", N.pick); stopReading(); toast("Voice: " + nx.name); narrate([{ text: "This is how I read." }]);
  }
  if (LB) {
    let holdT = null, held = false;
    const clearHold = () => { clearTimeout(holdT); holdT = null; LB.classList.remove("holding"); };
    LB.addEventListener("pointerdown", () => { held = false; LB.classList.add("holding"); holdT = setTimeout(() => { held = true; clearHold(); if (navigator.vibrate) navigator.vibrate(30); nextVoice(); }, 650); });
    ["pointerup", "pointerleave", "pointercancel"].forEach(ev => LB.addEventListener(ev, clearHold));
    LB.addEventListener("contextmenu", e => e.preventDefault());
    LB.addEventListener("click", () => { if (held) { held = false; return; } if (!N.page) return; if (N.speaking) stopReading(); else narrate(N.page.getParts(), N.page.done); });
  }
  function paintListen() {
    if (!LB) return;
    LB.classList.toggle("on", N.speaking);
    LB.innerHTML = N.speaking ? '<span class="ico">' + STOPI + "</span><b>STOP</b>" : '<span class="ico" aria-hidden="true">🔊</span><b>READ</b>';
    LB.setAttribute("aria-label", N.speaking ? "Stop reading" : "Read this page aloud");
  }
  // every page says what it reads: setRead(() => parts, whenDone)
  function setRead(getParts, done) {
    N.page = { getParts, done };
    if (LB) LB.hidden = false;
    paintListen();
  }

  /* ---------- the gear: settings and information in one place ---------- */
  const GEAR = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M10.3 2.6h3.4l.5 2.6 1.7.9 2.4-1.1 2.4 2.4-1.1 2.4.9 1.7 2.6.5v3.4l-2.6.5-.9 1.7 1.1 2.4-2.4 2.4-2.4-1.1-1.7.9-.5 2.6h-3.4l-.5-2.6-1.7-.9-2.4 1.1-2.4-2.4 1.1-2.4-.9-1.7-2.6-.5v-3.4l2.6-.5.9-1.7-1.1-2.4 2.4-2.4 2.4 1.1 1.7-.9z"/><circle cx="12" cy="12" r="3.4"/></svg>';
  const RATES = [0.8, 0.9, 1, 1.15, 1.3];
  const GB = document.getElementById("gear");
  const gearSheet = document.createElement("div");
  gearSheet.className = "gear-sheet"; gearSheet.setAttribute("role", "dialog"); gearSheet.setAttribute("aria-modal", "true"); gearSheet.setAttribute("aria-label", "Settings and information");
  document.body.append(gearSheet);
  let ABOUT = {}; try { ABOUT = JSON.parse(document.getElementById("about").textContent); } catch {}
  function paintGear() {
    const v = englishVoice();
    const list = arr => "<ul>" + arr.map(x => "<li>" + esc(x) + "</li>").join("") + "</ul>";
    gearSheet.innerHTML = '<div class="gear-box"><div class="gear-head"><h2>Settings &amp; info</h2><button type="button" class="gear-x" aria-label="Close">✕</button></div><div class="gear-body">' +
      (ABOUT.tagline ? '<p class="gear-lead">' + esc(ABOUT.tagline) + "</p>" : "") +
      '<h3>Settings</h3>' +
      '<div class="gear-set"><b>Reading speed</b><div class="seg">' + RATES.map(r => '<button type="button" class="seg-b' + (r === N.rate ? " on" : "") + '" data-rate="' + r + '">' + r + "×</button>").join("") + "</div></div>" +
      '<div class="gear-set gear-row"><span class="gear-val"><b>Keep reading</b>Go on to the next card by itself, like an audiobook</span><button type="button" class="tog' + (N.keep ? " on" : "") + '" aria-pressed="' + N.keep + '" aria-label="Keep reading"><i></i></button></div>' +
      '<div class="gear-set"><span class="gear-val"><b>Voice</b>' + (N.on ? "Now: " + esc(v ? v.name : "device default") + ". To change it, press and hold the 🔊 READ key." : "Reading aloud is not available in this browser.") + "</span></div>" +
      '<h3>The keys</h3>' + list([
        "🔊 READ: tap to hear the page, tap again to stop. Press and hold to change the voice.",
        "⚙ This gear: settings and everything about the library.",
        "BACK · SHARE · NEXT: move card to card and send what you are reading. A swipe or the arrow keys work too.",
        "MADE BY OVI badge: drag it out of the way; tap it for how the app was made."]) +
      (ABOUT.sections || []).map(sec => "<h3>" + esc(sec.h) + "</h3>" + (sec.p ? [].concat(sec.p).map(p => "<p>" + esc(p) + "</p>").join("") : "") + (sec.list ? list(sec.list) : "")).join("") +
      (ABOUT.links && ABOUT.links.length ? '<h3>Links</h3><div class="gear-links">' + ABOUT.links.map(l => '<a href="' + esc(l.url) + '" target="_blank" rel="noopener">' + esc(l.label) + "</a>").join("") + "</div>" : "") +
      (ABOUT.credit ? '<p class="gear-credit">' + ABOUT.credit + "</p>" : "") +
      "</div></div>";
  }
  function openGear() { paintGear(); gearSheet.classList.add("open"); const x = gearSheet.querySelector(".gear-x"); if (x) x.focus({ preventScroll: true }); }
  function closeGear() { gearSheet.classList.remove("open"); }
  if (GB) { GB.innerHTML = GEAR; GB.addEventListener("click", openGear); }
  gearSheet.addEventListener("click", e => {
    const t = e.target.closest("button");
    if (e.target === gearSheet || (t && t.classList.contains("gear-x"))) return closeGear();
    if (!t) return;
    if (t.dataset.rate) { N.rate = +t.dataset.rate; store.set("library.rate", N.rate); paintGear(); return; }
    if (t.classList.contains("tog")) { N.keep = !N.keep; store.set("library.keep", N.keep); paintGear(); return; }
    });
  document.addEventListener("keydown", e => { if (e.key === "Escape" && gearSheet.classList.contains("open")) closeGear(); });

  /* ---------- drawing ---------- */
  function view(html, dir) {
    stage.querySelectorAll(".sheet,.toast").forEach(e => e.remove());
    N.page = null; if (LB) LB.hidden = true;
    stage.innerHTML = '<section class="view' + (dir < 0 ? " from-left" : "") + '">' + html + "</section>";
    const b = stage.querySelector(".body"); if (b) b.scrollTop = 0;
  }
  const top = right => '<div class="top"><a class="brand" href="#/">' + "Library of the World" + "</a>" + (right ? '<span class="count">' + right + "</span>" : "") + "</div>";
  const keys = (l, m, r) => '<div class="keys">' + [l, m, r].map((k, i) => k ? '<button class="key ' + ["cherry", "amber", "navy"][i] + (k.glow ? " glow" : "") + '" data-k="' + i + '"' + (k.off ? " disabled" : "") + ">" + esc(k.t) + "</button>" : "<span></span>").join("") + "</div>";
  function bindKeys(l, m, r) { stage.querySelectorAll(".key").forEach(b => b.addEventListener("click", () => { const k = [l, m, r][+b.dataset.k]; if (k && k.go && !k.off) k.go(); })); }

  function home() {
    const list = Object.values(shelves).map(s => '<button class="shelf" data-go="#/shelf/' + esc(s.id) + '"><span class="spine">' + esc(s.shelf.replace("Shelf ", "")) + "</span><span><b>" + esc(s.title) + "</b><small>" + s.items.length + " cards · every one linked to its sources</small></span></button>").join("");
    const mine = (store.get("library.mine") || []).slice(0, 5).map(m => '<button class="shelf" data-go="' + esc(m.hash) + '"><span class="spine">✎</span><span><b>' + esc(m.title) + "</b><small>Your shelf · " + m.count + " cards</small></span></button>").join("");
    view(top() + '<div class="body">' + listenBar('<button class="chip mini voice" aria-label="Change the reading voice">Voice</button>') + '<h1 data-r="title">' + LAMP + "The Library of the World</h1>" +
      '<p class="lead" data-r="lead">For every student, in every country. Shelves of people and ideas worth knowing, each card pointing to its sources so you read the real thing. Claude is the librarian: ask it about any card, then check what it says.</p>' +
      "<h3>Shelves</h3>" + list + (mine ? "<h3>Your shelves</h3>" + mine : "") +
      '<button class="shelf" data-go="#/make"><span class="spine">+</span><span><b>Your country, your topic</b><small>Make the next shelf and send it to your class</small></span></button>' +
      "<h3>The world's reading room</h3><p class=\"hint\">Free, legal libraries where the books themselves live. Public-domain books open in full; newer ones you can borrow or find.</p><div class=\"chips\">" + ROOM.map(r => '<a class="chip" href="' + r[1] + '" target="_blank" rel="noopener">' + BOOK + esc(r[0]) + "</a>").join("") + "</div>" +
      '<div class="row2"><button class="tile" data-go="#/make"><b>Make a shelf</b><small>Your own topic, names and links, sent as one link to your class.</small></button>' +
      '<button class="tile" data-go="#/quiz/romanians"><b>Quiz</b><small>Ten questions: who did what? Send your score to a friend.</small></button></div>' +
      '<p class="foot">Design by <b>Ovi Demetrian</b> · Claude: main contributor and curator</p></div>' +
      keys({ t: "Info" }, { t: "Open shelf", glow: true }, { t: "Quiz" }));
    bindGo();
    bindKeys({ go: openGear }, { go: () => go("#/shelf/romanians") }, { go: () => go("#/quiz/romanians") });
    setRead(() => [{ text: "The Library of the World.", el: '[data-r="title"]' }, { text: stage.querySelector('[data-r="lead"]').textContent, el: '[data-r="lead"]' },
      { text: "Shelves: " + Object.values(shelves).map(x => x.title + ", " + x.items.length + " cards").join(". ") + ". Press Open shelf to begin, and the READ key on any card to hear it." }]);
  }
  function openInfo() { const b = document.getElementById("badge"); b.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true })); }
  function bindGo() { stage.querySelectorAll("[data-go]").forEach(b => b.addEventListener("click", () => go(b.dataset.go))); }

  function catalog(s, dir) {
    const groups = {};
    s.items.forEach(it => (groups[it.field] = groups[it.field] || []).push(it));
    const html = Object.keys(groups).map(f => "<h3>" + esc((s.fields[f] || {}).label || f) + '</h3><ul class="cat">' +
      groups[f].map(it => '<li><button data-go="' + esc(shelfHash(s) + "/" + it.id) + '"><span>' + esc(it.name) + "</span><em>" + esc(it.lived || "") + "</em></button></li>").join("") + "</ul>").join("");
    view(top(s.items.length + " cards") + '<div class="body">' + listenBar('<button class="chip mini keep' + (N.keep ? " on" : "") + '" aria-pressed="' + N.keep + '">Keep reading</button>') + '<span class="tag yellow">' + esc(s.shelf) + '</span><h2 data-r="t">' + esc(s.title) + '</h2><p class="lead" data-r="i">' + esc(s.intro) + "</p>" + html +
      (s.notes ? "<h3>Librarian's notes</h3>" + s.notes.map(n => '<p class="hint"><b>' + esc(n.name) + ".</b> " + esc(n.text) + ' <a href="' + esc(safeUrl(n.url)) + '" target="_blank" rel="noopener">Source</a></p>').join("") : "") + "</div>" +
      keys({ t: "Home" }, { t: "Share shelf" }, { t: "Start", glow: true }), dir);
    bindGo();
    const first = s.items[0];
    bindKeys({ go: () => go("#/") }, { go: () => share(s.title, s.intro, base() + shelfHash(s)) }, { go: () => first && go(shelfHash(s) + "/" + first.id) });
    setRead(() => [{ text: s.title + ".", el: '[data-r="t"]' }, { text: s.intro, el: '[data-r="i"]' }, { text: N.keep ? "Reading the shelf from the first card." : "Turn on Keep reading to hear the whole shelf, card after card." }],
      () => { if (N.keep && first) { N.auto = true; go(shelfHash(s) + "/" + first.id); } });
  }

  function card(s, it, dir) {
    const f = s.fields[it.field] || { label: "", color: "blue" };
    const i = it.n, prev = s.items[i - 1], next = s.items[i + 1];
    const wikiUrl = it.wiki ? "https://en.wikipedia.org/wiki/" + encodeURIComponent(it.wiki.replace(/ /g, "_")) : "";
    const links = (wikiUrl ? [{ label: "Wikipedia", url: wikiUrl }] : []).concat(it.links || [],
      it.books ? [{ label: "Their books · Open Library", url: "https://openlibrary.org/search?author=" + encodeURIComponent(it.name) }] : []).filter(l => safeUrl(l.url));
    const ask = "You are a school librarian. In plain words for a student, tell me who " + it.name + (it.lived ? " (" + it.lived + ")" : "") +
      " was and why they matter. Give sources I can check, and say clearly what historians dispute or what you are not sure of.";
    view(top((i + 1) + " / " + s.items.length) + '<div class="body">' + listenBar('<button class="chip mini keep' + (N.keep ? " on" : "") + '" aria-pressed="' + N.keep + '">Keep reading</button>') + '<span class="tag ' + esc(f.color) + '">' + esc(f.label) + "</span>" +
      '<div class="card-name" data-r="n">' + esc(it.name) + '</div><div class="meta" data-r="m">' + esc([it.lived, it.born].filter(Boolean).join(" · ")) + "</div>" +
      '<p data-r="l">' + esc(it.line) + "</p>" +
      (it.note ? '<div class="note" data-r="o"><b>Librarian\'s note</b><p>' + esc(it.note) + "</p></div>" : "") +
      (it.wiki ? '<div class="panel wiki"><p class="from">Loading the Wikipedia summary…</p></div>' : "") +
      "<h3>Read the source</h3><div class=\"chips\">" + links.map(l => '<a class="chip" href="' + esc(safeUrl(l.url)) + '" target="_blank" rel="noopener">' + BOOK + esc(l.label) + "</a>").join("") +
      '<a class="chip librarian" href="https://claude.ai/new?q=' + encodeURIComponent(ask) + '" target="_blank" rel="noopener">' + SPARK + "Ask the librarian</a>" +
      '<button class="chip copyq">Copy question</button></div></div>' +
      keys({ t: prev ? "Back" : "Shelf" }, { t: "Share" }, { t: next ? "Next" : "Done", glow: !next }), dir);
    bindKeys({ go: () => go(prev ? shelfHash(s) + "/" + prev.id : shelfHash(s)) },
      { go: () => share(it.name, it.name + ": " + it.line, base() + shelfHash(s) + "/" + it.id) },
      { go: () => go(next ? shelfHash(s) + "/" + next.id : shelfHash(s)) });
    stage.querySelector(".copyq").addEventListener("click", () => copy(ask, "Question copied: paste it into any AI"));
    const wk = it.wiki ? wiki(it.wiki) : Promise.resolve();
    const nameLang = it.nameLang || s.nameLang || "en-US";
    setRead(() => {
      const w = stage.querySelector(".wiki p:not(.from)");
      return [{ text: it.name + ".", lang: nameLang, el: '[data-r="n"]' },
        { text: spokenDates(it.lived) + (it.born ? ". " + it.born : "") + ".", el: '[data-r="m"]' },
        { text: it.line, el: '[data-r="l"]' }]
        .concat(it.note ? [{ text: "Librarian's note: " + it.note, el: '[data-r="o"]' }] : [])
        .concat(w ? [{ text: "From Wikipedia: " + w.textContent, el: ".wiki" }] : []);
    }, () => { if (N.keep && next) { N.auto = true; go(shelfHash(s) + "/" + next.id); } else if (N.keep) narrate([{ text: "That was the last card on this shelf." }]); });
    if (N.auto) { N.auto = false; Promise.race([wk, new Promise(r => setTimeout(r, 2500))]).then(() => { if (location.hash.endsWith("/" + it.id)) narrate(N.page.getParts(), N.page.done); }); }
  }

  async function wiki(title) {
    const box = stage.querySelector(".wiki"); if (!box) return;
    const put = (html) => { const b = stage.querySelector(".wiki"); if (b) b.innerHTML = html; };
    try {
      const d = wikiCache[title] || await (await fetch("https://en.wikipedia.org/api/rest_v1/page/summary/" + encodeURIComponent(title.replace(/ /g, "_")))).json();
      if (!d || d.type === "disambiguation" || !d.extract) throw 0;
      wikiCache[title] = d;
      put("<p>" + esc(d.extract) + '</p><p class="from">From Wikipedia · text under CC BY-SA 4.0 · <a href="' + esc(safeUrl((d.content_urls && d.content_urls.mobile && d.content_urls.mobile.page) || "https://en.wikipedia.org/wiki/" + title)) + '" target="_blank" rel="noopener">read the full article</a></p>');
    } catch { put('<p class="from">The Wikipedia summary needs a connection. The source link below still works when you are back online.</p>'); }
  }

  // "1881–1965" is read as "1881 to 1965", "b. 1952" as "born 1952"
  const spokenDates = d => String(d || "").replace(/^b\.\s*/, "born ").replace(/\s*[–-]\s*/, " to ");

  /* ---------- quiz ---------- */
  function mask(line, name) {
    let out = line;
    name.split(/\s+/).filter(w => w.length > 3).forEach(w => { out = out.replace(new RegExp(w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "g"), "▢▢▢"); });
    return out;
  }
  function startQuiz(s) {
    const pool = shuffle(s.items).slice(0, Math.min(10, s.items.length));
    quiz = { s, pool, i: 0, right: 0, answered: false };
  }
  function quizView(s, dir) {
    if (!quiz || quiz.s !== s) startQuiz(s);
    const q = quiz;
    if (q.i >= q.pool.length) {
      const msg = "I scored " + q.right + "/" + q.pool.length + " on \"" + s.title + "\" in the Library of the World. Your turn:";
      view(top("Quiz") + '<div class="body"><span class="tag yellow">Your score</span><div class="score">' + q.right + " / " + q.pool.length + "</div>" +
        '<p class="lead">' + (q.right >= 8 ? "Librarian level." : q.right >= 5 ? "Good shelf reader." : "Every card is a door: go read a few and try again.") + "</p></div>" +
        keys({ t: "Shelf" }, { t: "Send score", glow: true }, { t: "Again" }), dir);
      bindKeys({ go: () => go(shelfHash(s)) }, { go: () => share("Library quiz", msg, base() + "#/quiz/" + s.id) }, { go: () => { startQuiz(s); quizView(s); } });
      return;
    }
    const it = q.pool[q.i];
    const others = shuffle(s.items.filter(x => x !== it)).slice(0, 3);
    const opts = shuffle([it].concat(others));
    view(top("Question " + (q.i + 1) + " / " + q.pool.length) + '<div class="body">' + listenBar() + '<span class="tag blue">Who is it?</span><p class="q-line" data-r="q">' + esc(mask(it.line, it.name)) + '</p><div class="opts">' +
      opts.map(o => '<button class="opt" data-id="' + esc(o.id) + '">' + esc(o.name) + "</button>").join("") + "</div></div>" +
      keys({ t: "Shelf" }, { t: "Open card", off: true }, { t: "Next", off: true }), dir);
    const done = () => { q.answered = false; q.i++; quizView(s); };
    bindKeys({ go: () => go(shelfHash(s)) }, null, null);
    setRead(() => [{ text: "Who is it? " + mask(it.line, it.name).replace(/▢▢▢/g, "blank"), el: '[data-r="q"]' },
      { text: "Is it:", el: ".opts" }].concat(opts.flatMap((o, n) => (n ? [{ text: n === opts.length - 1 ? "or," : "", el: ".opts" }] : []).concat([{ text: o.name + "?", lang: o.nameLang || s.nameLang || "en-US", el: ".opts" }]))));
    stage.querySelectorAll(".opt").forEach(b => b.addEventListener("click", () => {
      if (q.answered) return; q.answered = true;
      const ok = b.dataset.id === it.id; if (ok) q.right++;
      stage.querySelectorAll(".opt").forEach(o => { if (o.dataset.id === it.id) o.classList.add("right"); else if (o === b) o.classList.add("wrong"); });
      stage.querySelectorAll(".key").forEach((k, n) => { if (n) { k.disabled = false; } if (n === 2) k.classList.add("glow"); });
      const ks = [null, { go: () => go(shelfHash(s) + "/" + it.id) }, { go: done }];
      stage.querySelectorAll(".key").forEach((k, n) => { if (n) k.onclick = () => ks[n].go(); });
    }));
  }

  /* ---------- make a shelf ---------- */
  function make(dir) {
    const draft = store.get("library.draft") || { t: "", body: "" };
    view(top("Make a shelf") + '<div class="body"><span class="tag yellow">Your shelf</span><h2>Make a shelf for your class</h2>' +
      '<p class="hint">One card per line: <b>name | one line about them | a source link</b>. A Wikipedia link adds its summary to the card. The whole shelf travels inside one link: nothing is uploaded anywhere.</p>' +
      '<label for="mt">Shelf title</label><input id="mt" maxlength="90" placeholder="Women who changed physics" value="' + esc(draft.t) + '">' +
      '<label for="mb">Cards</label><textarea id="mb" placeholder="Marie Curie | Two Nobel Prizes, in physics and chemistry | https://en.wikipedia.org/wiki/Marie_Curie">' + esc(draft.body) + "</textarea></div>" +
      keys({ t: "Home" }, { t: "Make link", glow: true }, { t: "Open it" }), dir);
    const t = stage.querySelector("#mt"), b = stage.querySelector("#mb");
    const save = () => store.set("library.draft", { t: t.value, body: b.value });
    t.addEventListener("input", save); b.addEventListener("input", save);
    const build = () => {
      const items = b.value.split("\n").map(l => l.split("|").map(x => x.trim())).filter(p => p[0]).map(p => ({ name: p[0], line: p[1] || "", url: safeUrl(p[2] || "") }));
      if (!items.length) { toast("Add at least one card: name | line | link"); return null; }
      const hash = "#/s/" + encodeShelf(t.value.trim() || "My shelf", items);
      const mine = (store.get("library.mine") || []).filter(m => m.hash !== hash);
      mine.unshift({ hash, title: t.value.trim() || "My shelf", count: items.length }); store.set("library.mine", mine.slice(0, 12));
      return hash;
    };
    bindKeys({ go: () => go("#/") }, { go: () => { const h = build(); if (h) share(t.value.trim() || "My shelf", "A shelf for our class:", base() + h); } }, { go: () => { const h = build(); if (h) go(h); } });
  }

  /* ---------- sharing ---------- */
  function qrSvg(url) {
    try { const q = qrcode(0, "M"); q.addData(url); q.make(); return q.createSvgTag({ cellSize: 4, margin: 0, scalable: true }); }
    catch { return ""; }
  }
  function share(title, text, url) {
    const qr = qrSvg(url);
    const el = document.createElement("div");
    el.className = "sheet";
    el.innerHTML = '<div class="panel"><span class="tag yellow">Share</span><h2>' + esc(title) + "</h2>" + (qr ? '<div class="qr">' + qr + "</div>" : '<p class="hint">This shelf is too long for a QR code. Send the link instead.</p>') +
      '<p class="link">' + esc(url) + "</p>" + keys({ t: "Close" }, { t: "Send", glow: true }, { t: "Copy" }) + "</div>";
    stage.append(el);
    const ks = el.querySelectorAll(".key");
    ks[0].onclick = () => el.remove();
    ks[1].onclick = () => { if (navigator.share) navigator.share({ title, text, url }).catch(() => {}); else copy(url, "Link copied"); };
    ks[2].onclick = () => copy(text + " " + url, "Link copied");
    el.addEventListener("click", e => { if (e.target === el) el.remove(); });
  }
  function copy(t, msg) {
    const ok = () => toast(msg);
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(ok, () => prompt("Copy this:", t)); else prompt("Copy this:", t);
  }
  function toast(m) { stage.querySelectorAll(".toast").forEach(e => e.remove()); const d = document.createElement("div"); d.className = "toast"; d.textContent = m; stage.append(d); setTimeout(() => d.remove(), 2200); }

  /* ---------- routing ---------- */
  function route() {
    if (!N.auto) stopReading();
    const h = location.hash || "#/";
    const dir = h.length < lastHash.length && lastHash.startsWith(h) ? -1 : 1;
    lastHash = h;
    const p = h.replace(/^#\/?/, "").split("/");
    if (p[0] === "shelf" && shelves[p[1]]) {
      const s = shelves[p[1]];
      const it = p[2] && s.items.find(x => x.id === p[2]);
      return it ? card(s, it, dir) : catalog(s, dir);
    }
    if (p[0] === "s" && p[1]) {
      const s = decodeShelf(p[1]);
      if (!s) return home();
      const it = p[2] && s.items.find(x => x.id === p[2]);
      return it ? card(s, it, dir) : catalog(s, dir);
    }
    if (p[0] === "quiz" && shelves[p[1]]) return quizView(shelves[p[1]], dir);
    if (p[0] === "make") return make(dir);
    home();
  }

  // swipe and arrow keys move page to page
  let sx = 0, sy = 0;
  stage.addEventListener("touchstart", e => { sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, { passive: true });
  stage.addEventListener("touchend", e => {
    if (stage.querySelector(".sheet") || /INPUT|TEXTAREA/.test((document.activeElement || {}).tagName)) return;
    const dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy;
    if (Math.abs(dx) > 60 && Math.abs(dy) < 45) { const k = stage.querySelectorAll(".view > .keys .key")[dx < 0 ? 2 : 0]; if (k && !k.disabled) k.click(); }
  }, { passive: true });
  document.addEventListener("keydown", e => {
    if (/INPUT|TEXTAREA/.test(e.target.tagName) || stage.querySelector(".sheet") || document.body.classList.contains("about-open")) return;
    const k = stage.querySelectorAll(".view > .keys .key")[e.key === "ArrowRight" ? 2 : e.key === "ArrowLeft" ? 0 : -1];
    if (k && !k.disabled) k.click();
  });

  window.addEventListener("hashchange", route);
  loadShelves().then(route).catch(() => { stage.innerHTML = '<section class="view"><div class="body"><h2>The library could not open.</h2><p>Check your connection and reload.</p></div></section>'; });
  // updates land by themselves: check for a new version on every open, and reload once when it takes over
  if ("serviceWorker" in navigator) {
    const hadController = !!navigator.serviceWorker.controller; let reloaded = false;
    navigator.serviceWorker.addEventListener("controllerchange", () => { if (hadController && !reloaded) { reloaded = true; location.reload(); } });
    addEventListener("load", () => navigator.serviceWorker.register("sw.js", { updateViaCache: "none" }).then(r => r.update()).catch(() => {}));
  }
})();
