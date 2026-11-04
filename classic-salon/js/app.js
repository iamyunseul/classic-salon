(function () {
  const S = window.SALON;
  const GLOSS = window.SALON_GLOSS || [];
  const phone = document.getElementById("phone");
  const screen = document.getElementById("screen");
  const tabbar = document.getElementById("tabbar");
  const overlay = document.getElementById("overlay");
  const KEY = "classic-salon-v1";

  const IRREG = {
    was: "be", were: "be", been: "be", am: "be", is: "be", are: "be",
    had: "have", has: "have", did: "do", done: "do", does: "do",
    said: "say", says: "say", told: "tell", made: "make", went: "go",
    came: "come", saw: "see", seen: "see", felt: "feel", took: "take",
    taken: "take", gave: "give", found: "find", thought: "think",
    heard: "hear", brought: "bring", ran: "run", lay: "lie", drew: "draw",
    drawn: "draw", stood: "stand", hung: "hang", burnt: "burn", rose: "rise",
    met: "meet", spoke: "speak", spoken: "speak", spent: "spend",
    beheld: "behold", withdrew: "withdraw", left: "leave", sat: "sit",
    led: "lead", kept: "keep", meant: "mean", lost: "lose", sent: "send",
    felt: "feel", slept: "sleep", held: "hold", woke: "wake", fell: "fall",
    begun: "begin", began: "begin", shown: "show", known: "know",
    got: "get", given: "give", gone: "go", written: "write", wrote: "write"
  };

  const state = {
    query: "",
    talkQuery: "",
    homeFilter: "popular",
    shelf: "all",
    sheet: null,
    panel: null,
    banner: 0,
    column: 0,
    challengeOpen: false,
    gutendex: null,
    gutendexSearch: null,
    gutendexBack: "#/library",
    readerBook: "",
    readerPage: 0,
    hint: {},
    leaving: null,
    scroll: "",
    typing: null,
    drafts: {},
    cache: {}
  };

  let user = load();
  let menuCloseToken = 0;
  let bannerTimer = null;
  let columnTimer = null;
  let dictToken = 0;
  const dictCache = new Map();
  let gutendexFlight = false;
  let gutendexSearchToken = 0;
  let gutendexSearchTimer = 0;
  const bookTextCache = new Map();
  let bookTextFlight = "";
  let leafObserver = null;
  let leafLock = false;
  let leafTurn = 0;
  let lastKey = "";
  let lastScroll = 0;
  applyTheme();

  function load() {
    try {
      const saved = JSON.parse(localStorage.getItem(KEY) || "null");
      if (saved && saved.ready) return saved;
    } catch (err) { /* 처음 방문 */ }
    return {
      ready: false,
      nickname: "",
      fontSize: 18,
      readMode: "word",
      progress: {},
      read: {},
      translations: [],
      likes: {},
      memberships: ["elizabeth"],
      clubs: [],
      messages: [],
      notifs: [
        { id: "n1", text: "윤슬 님이 ‘오만과 편견’ 토론에 글을 남겼어요.", href: "#/talk/pride", ts: Date.UTC(2026, 9, 22, 12, 4), read: false },
        { id: "n2", text: "the woman 번역이 살롱에서 공감을 받고 있어요.", href: "#/translate/holmes/holmes-1-1", ts: Date.UTC(2026, 9, 22, 6, 40), read: false },
        { id: "n3", text: "엘리자베스의 서재, 이번 주는 1장입니다.", href: "#/club/elizabeth", ts: Date.UTC(2026, 9, 21, 11, 0), read: false }
      ]
    };
  }

  function save() {
    localStorage.setItem(KEY, JSON.stringify(user));
  }

  function applyTheme() {
    document.documentElement.dataset.theme = user.theme === "dark" ? "dark" : "light";
  }

  function esc(value) {
    return String(value).replace(/[&<>"']/g, (ch) => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    }[ch]));
  }

  function uid() {
    return Math.random().toString(36).slice(2, 10);
  }

  function fmt(ts) {
    const d = new Date(ts);
    const hm = d.toLocaleTimeString("ko-KR", { hour: "numeric", minute: "2-digit" });
    const today = new Date();
    if (d.toDateString() === today.toDateString()) return hm;
    return `${d.getMonth() + 1}월 ${d.getDate()}일 ${hm}`;
  }

  function toast(message) {
    let el = document.getElementById("toast");
    if (!el) {
      el = document.createElement("div");
      el.id = "toast";
      el.className = "toast";
      el.setAttribute("role", "status");
      phone.appendChild(el);
    }
    el.textContent = message;
    el.classList.add("show");
    clearTimeout(toast._t);
    toast._t = setTimeout(() => el.classList.remove("show"), 2200);
  }

  function book(id) { return S.books.find((item) => item.id === id); }

  function findPassage(id) {
    for (const item of S.books) {
      for (const chapter of item.chapters) {
        const passage = chapter.passages.find((row) => row.id === id);
        if (passage) return { book: item, chapter, passage };
      }
    }
    return null;
  }

  function allClubs() {
    return S.clubs.concat(user.clubs);
  }

  function club(id) {
    return allClubs().find((item) => item.id === id);
  }

  function isMember(item) {
    return user.memberships.includes(item.id);
  }

  function plain(text) {
    return text.replace(/_([^_]+)_/g, "$1");
  }

  function latestTs(roomId) {
    return messages(roomId).reduce((max, row) => Math.max(max, row.ts), 0);
  }

  function messages(roomId) {
    const seed = (S.threads[roomId] || []).map((row) => ({ ...row, roomId }));
    const extra = user.messages.filter((row) => row.roomId === roomId);
    return seed.concat(extra).sort((a, b) => a.ts - b.ts);
  }

  function translationsOf(sentenceId) {
    const mine = user.translations.filter((row) => row.sentenceId === sentenceId);
    const seed = S.translations.filter((row) => row.sentenceId === sentenceId);
    return seed.concat(mine).sort((a, b) => likeCount(b) - likeCount(a));
  }

  function likeCount(row) {
    const base = row.likes || 0;
    return base + (user.likes[row.id] ? 1 : 0);
  }

  function transCount(item) {
    const ids = new Set();
    item.chapters.forEach((chapter) => chapter.passages.forEach((passage) => ids.add(passage.id)));
    const seed = S.translations.filter((row) => ids.has(row.sentenceId)).length;
    const mine = user.translations.filter((row) => ids.has(row.sentenceId)).length;
    return seed + mine;
  }

  function person(id) {
    if (id === "me") return { name: user.nickname || "나", color: "#e85d45" };
    return S.people[id] || { name: "독자", color: "#8d8494" };
  }

  function unread() {
    return user.notifs.filter((row) => !row.read).length;
  }

  function parse() {
    const parts = (location.hash || "#/").replace(/^#/, "").split("/").filter(Boolean);
    const [a, b, c] = parts;
    if (!a) return { name: "home" };
    if (a === "library") return { name: "library" };
    if (a === "book" && b) return { name: "book", id: b };
    if (a === "read" && b) return { name: "read", id: b, chapter: Number(c || 1) };
    if (a === "translate" && b && c) return { name: "translate", id: b, sid: c };
    if (a === "talk" && b) return { name: "thread", id: b };
    if (a === "talk") return { name: "talk" };
    if (a === "clubs" && b === "new") return { name: "newclub" };
    if (a === "club" && b) return { name: "club", id: b };
    if (a === "clubs" || a === "club") return { name: "columns" };
    if (a === "columns" && b === "new") return { name: "newcolumn" };
    if (a === "columns") return { name: "columns" };
    if (a === "me") return { name: "me" };
    if (a === "alerts") return { name: "alerts" };
    if (a === "check") return { name: "check" };
    if (a === "quest") return { name: "quest" };
    if (a === "words") return { name: "words" };
    if (a === "challenge") return { name: "challenge" };
    if (a === "column" && b) return { name: "column", id: b };
    if (a === "gutenberg" && b && c === "read") return { name: "gutenberg", id: b, read: true };
    if (a === "gutenberg" && b) return { name: "gutenberg", id: b };
    return { name: "home" };
  }

  function go(hash) {
    state.sheet = null;
    state.panel = null;
    if (location.hash === hash) render();
    else location.hash = hash;
  }

  const TAB = new Set(["home", "library", "talk", "columns", "me"]);

  function icon(name) {
    const paths = {
      menu: '<path d="M4 7h16M4 12h16M4 17h16" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
      bell: '<path d="M6 16V10a6 6 0 1 1 12 0v6l1.5 2H4.5L6 16z" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M10 18a2 2 0 0 0 4 0" fill="none" stroke="currentColor" stroke-width="1.6"/>',
      search: '<circle cx="11" cy="11" r="6" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M16 16l4 4" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
      back: '<path d="M15 5L8 12l7 7" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>',
      home: '<path d="M4 11.5 12 4l8 7.5V20a1 1 0 0 1-1 1h-5v-6H10v6H5a1 1 0 0 1-1-1v-8.5z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/>',
      book: '<path d="M5 5.5A2.5 2.5 0 0 1 7.5 3H20v16H7.5A2.5 2.5 0 0 0 5 21.5V5.5z" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M5 18.5A2.5 2.5 0 0 1 7.5 16H20" fill="none" stroke="currentColor" stroke-width="1.6"/>',
      chat: '<path d="M5 6h14v9H8l-3 3V6z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/>',
      column: '<path d="M7 4h7l5 5v11a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><path d="M14 4v5h5M8 13h8M8 17h5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>',
      user: '<circle cx="12" cy="8" r="3" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M5.5 19c1-3 3.2-4.5 6.5-4.5S17.5 16 18.5 19" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>',
      eye: '<path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12z" fill="none" stroke="currentColor" stroke-width="1.6"/><circle cx="12" cy="12" r="2.2" fill="currentColor"/>',
      send: '<path d="M4 12l16-7-6 16-3-6-7-3z" fill="currentColor"/>',
      lock: '<rect x="6" y="10" width="12" height="9" rx="2" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M8.5 10V8a3.5 3.5 0 0 1 7 0v2" fill="none" stroke="currentColor" stroke-width="1.6"/>',
      heart: '<path d="M12 18s-6-3.6-6-8a3.5 3.5 0 0 1 6-1 3.5 3.5 0 0 1 6 1c0 4.4-6 8-6 8z" fill="none" stroke="currentColor" stroke-width="1.6"/>'
    };
    return `<svg viewBox="0 0 24 24" aria-hidden="true">${paths[name] || ""}</svg>`;
  }

  function art(id) {
    const shapes = {
      pride: '<rect x="46" y="36" width="68" height="120" rx="34" fill="rgba(255,255,255,.38)"/><rect x="58" y="92" width="44" height="64" fill="rgba(255,255,255,.28)"/><circle cx="80" cy="156" r="7" fill="rgba(255,255,255,.85)"/>',
      frank: '<circle cx="108" cy="58" r="26" fill="rgba(255,255,255,.2)"/><path d="M78 40l-8 28h16l-6 36" fill="none" stroke="rgba(255,255,255,.85)" stroke-width="4" stroke-linejoin="round"/><path d="M30 150c24-18 46-18 70 0" fill="none" stroke="rgba(255,255,255,.45)" stroke-width="3"/>',
      jane: '<rect x="58" y="48" width="44" height="64" rx="4" fill="rgba(255,255,255,.28)"/><path d="M70 70h8M86 70h8M70 84h8M86 84h8" stroke="rgba(20,40,30,.45)" stroke-width="2"/><rect x="74" y="128" width="12" height="28" rx="2" fill="rgba(255,255,255,.75)"/><circle cx="80" cy="124" r="5" fill="#f2c14b"/>',
      dorian: '<rect x="48" y="40" width="64" height="86" rx="6" fill="none" stroke="rgba(255,255,255,.75)" stroke-width="3"/><circle cx="80" cy="78" r="18" fill="rgba(255,255,255,.28)"/><path d="M62 150h36" stroke="rgba(255,255,255,.7)" stroke-width="3"/>',
      alice: '<circle cx="80" cy="78" r="28" fill="rgba(255,255,255,.28)"/><path d="M62 70c6-24 10-24 16 0M98 70c-6-24-10-24-16 0" fill="rgba(255,255,255,.55)"/><circle cx="80" cy="150" r="16" fill="none" stroke="rgba(255,255,255,.8)" stroke-width="3"/><path d="M80 142v10l6 4" stroke="rgba(255,255,255,.8)" stroke-width="2"/>',
      holmes: '<circle cx="78" cy="78" r="34" fill="none" stroke="rgba(90,50,20,.55)" stroke-width="6"/><circle cx="78" cy="78" r="16" fill="rgba(255,255,255,.35)"/><path d="M100 100l24 24" stroke="rgba(90,50,20,.7)" stroke-width="6" stroke-linecap="round"/>',
      cities: '<path d="M80 36v128" stroke="rgba(255,255,255,.55)" stroke-width="2"/><path d="M36 150V92l28-20v78M96 150V70l28 16v64" fill="rgba(255,255,255,.28)"/>',
      heights: '<path d="M16 150l40-48 28 30 36-52 28 70H16z" fill="rgba(255,255,255,.28)"/><rect x="70" y="112" width="22" height="28" fill="rgba(255,255,255,.55)"/><path d="M24 92c20-8 30-8 48 0" fill="none" stroke="rgba(255,255,255,.6)" stroke-width="2"/>'
    };
    return shapes[id] || shapes.pride;
  }

  function shelfTitle(title) {
    const chars = [...title];
    if (chars.length < 9) return esc(title);
    const cut = chars.length - 2;
    return `${esc(chars.slice(0, cut).join(""))}<br>${esc(chars.slice(cut).join(""))}`;
  }

  function cover(item, variant) {
    const title = variant === "shelf" ? shelfTitle(item.title) : esc(item.title);
    const foot = item.cover || variant === "thumb" || variant === "banner" ? "" : `<div class="cover-foot"><b>${title}</b><span>${esc(item.author)}</span></div>`;
    const picture = item.cover
      ? `<img src="${esc(item.cover)}" alt="">`
      : `<svg viewBox="0 0 160 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${art(item.id)}</svg>`;
    return `<div class="cover ${variant}" style="--a:${item.c1};--b:${item.c2};--fg:${item.fg}">${picture}${foot}</div>`;
  }

  function stars(rating) {
    const full = Math.round(rating);
    return Array.from({ length: 5 }, (_, i) => `<span class="${i < full ? "" : "dim"}">★</span>`).join("");
  }

  function normalize(raw) {
    return String(raw).toLowerCase().replace(/’/g, "'");
  }

  function stems(raw) {
    let w = normalize(raw);
    const list = [w];
    if (w.endsWith("'s")) list.push(w.slice(0, -2));
    if (w.endsWith("'")) list.push(w.slice(0, -1));
    const bare = w.replace(/'/g, "");
    if (bare !== w) list.push(bare);
    const contractions = {
      "don't": "do", "i'm": "be", "he's": "be", "it's": "be", "i've": "have",
      "i'll": "will", "can't": "cannot", "won't": "will", "didn't": "do",
      "that's": "that", "there's": "there", "isn't": "be", "aren't": "be"
    };
    if (contractions[w]) list.push(contractions[w]);
    const more = [];
    list.forEach((word) => {
      if (IRREG[word]) more.push(IRREG[word]);
      if (word.length > 4 && word.endsWith("ies")) more.push(word.slice(0, -3) + "y");
      if (word.length > 4 && word.endsWith("ied")) more.push(word.slice(0, -3) + "y");
      if (word.length > 4 && word.endsWith("ing")) {
        const stem = word.slice(0, -3);
        more.push(stem, stem + "e");
        if (/(.)\1$/.test(stem)) more.push(stem.slice(0, -1));
      }
      if (word.length > 4 && word.endsWith("es")) more.push(word.slice(0, -2));
      if (word.length > 3 && word.endsWith("s") && !word.endsWith("ss")) more.push(word.slice(0, -1));
      if (word.length > 4 && word.endsWith("ed")) {
        const stem = word.slice(0, -2);
        more.push(stem, stem + "e");
        if (/(.)\1$/.test(stem)) more.push(stem.slice(0, -1));
      }
      if (word.length > 4 && word.endsWith("ly")) more.push(word.slice(0, -2));
      if (word.includes("-")) word.split("-").forEach((part) => more.push(part));
    });
    return Array.from(new Set(list.concat(more).filter(Boolean)));
  }

  function glossFor(raw, sentence) {
    const keys = stems(raw);
    const lower = String(sentence || "").toLowerCase().replace(/’/g, "'");
    for (const entry of GLOSS) {
      if (!keys.includes(entry.word)) continue;
      if (entry.when && !lower.includes(entry.when)) continue;
      return entry;
    }
    return null;
  }

  function localDefine(raw, sentence) {
    const hit = glossFor(raw, sentence);
    if (!hit) return null;
    return { word: raw, pos: hit.pos, ko: hit.ko, kind: "dict" };
  }

  function renderWords(text, sid) {
    const re = /_([^_]+)_|([A-Za-z]+(?:['’-][A-Za-z]+)*)|([^A-Za-z_]+)/g;
    let html = "";
    let match;
    const mode = user.readMode;
    const sentence = plain(text);
    while ((match = re.exec(text))) {
      if (match[1] != null) {
        html += `<em>${renderWords(match[1], sid)}</em>`;
      } else if (match[2] != null) {
        if (mode === "word" && glossFor(match[2], sentence)) {
          html += `<button type="button" class="word" data-action="define" data-word="${esc(match[2])}" data-sid="${sid}">${esc(match[2])}</button>`;
        } else html += esc(match[2]);
      } else html += esc(match[3]);
    }
    return html;
  }

  function passageBlock(passage) {
    const count = translationsOf(passage.id).length;
    const label = count ? `번역 ${count}` : "번역";
    if (user.readMode === "sentence") {
      return `<button type="button" class="passage" style="display:block;width:100%;text-align:left;background:transparent;border:0" data-action="translate" data-sid="${passage.id}">${renderWords(passage.text, passage.id)}</button>
        <div class="pass-tools"><span class="mini">${label}</span></div>`;
    }
    return `<p class="passage" lang="en">${renderWords(passage.text, passage.id)}</p>
      <div class="pass-tools"><button type="button" class="mini" data-action="translate" data-sid="${passage.id}">${label}</button></div>`;
  }

  function avatar(p, extra) {
    return `<span class="avatar" style="background:${p.color}" ${extra || ""}>${esc(p.name.slice(0, 1))}</span>`;
  }

  function homeBooks() {
    const list = S.books.slice();
    if (state.homeFilter === "popular") list.sort((a, b) => b.readers - a.readers);
    if (state.homeFilter === "fresh") list.sort((a, b) => latestTs(`book:${b.id}`) - latestTs(`book:${a.id}`));
    if (state.homeFilter === "translate") list.sort((a, b) => transCount(b) - transCount(a));
    return list;
  }

  function homeShelves() {
    const order = ["소설", "고딕", "환상", "추리", "역사"];
    const tone = { "소설": "amber", "고딕": "blue", "환상": "green", "추리": "honey", "역사": "rose" };
    const books = homeBooks();
    const grouped = order.map((genre) => ({
      genre,
      tone: tone[genre],
      books: books.filter((item) => item.genre === genre)
    })).filter((shelf) => shelf.books.length);
    const stocked = grouped.filter((shelf) => shelf.books.length > 1);
    const singles = grouped.filter((shelf) => shelf.books.length === 1);
    if (singles.length) {
      stocked.push({
        genre: singles.map((shelf) => shelf.genre).join(" · "),
        tone: "oak",
        books: singles.flatMap((shelf) => shelf.books)
      });
    }
    return stocked;
  }

  function shelfBook(item) {
    return `<button type="button" class="shelf-book" data-go="#/book/${item.id}" data-find="${esc(`${item.title} ${item.titleEn} ${item.author} ${item.authorEn}`)}" aria-label="${esc(item.title)}, ${esc(item.author)}">${cover(item, "shelf")}</button>`;
  }

  function lamp() {
    return `<div class="lamp" aria-hidden="true">
      <span class="lamp-halo"></span>
      <svg viewBox="0 0 90 160">
        <line class="cord" x1="45" y1="0" x2="45" y2="118"/>
        <rect class="brass" x="41.5" y="114" width="7" height="8" rx="2"/>
        <path class="shade" d="M18 126c0-8 12-14 27-14s27 6 27 14c2 3 2 6 0 8-8 6-18 8-27 8s-19-2-27-8c-2-2-2-5 0-8z"/>
        <path class="under" d="M16 134c8 7 18 10 29 10s21-3 29-10c-6 5-16 8-29 8s-23-3-29-8z"/>
      </svg>
    </div>`;
  }

  function gutendexShelfButton(item) {
    const picture = item.cover ? `<img src="${esc(item.cover)}" alt="">` : "";
    const foot = item.cover ? "" : `<div class="cover-foot"><b>${esc(item.title)}</b><span>${esc(item.author)}</span></div>`;
    return `<button type="button" class="shelf-book" data-go="#/gutenberg/${item.id}" data-find="${esc(`${item.title} ${item.author}`)}" aria-label="${esc(item.title)}, ${esc(item.author)}"><div class="cover shelf" style="--a:#243056;--b:#101828;--fg:#fff">${picture}${foot}</div></button>`;
  }

  function homeBookcase() {
    const ready = state.gutendex?.status === "ready" ? state.gutendex.books : [];
    const books = ready.filter((item) => matchesQuery(`${item.title} ${item.author}`));
    const tones = ["amber", "blue", "oak", "green"];
    const head = `<h2 class="bookcase-label">Gutendex Top</h2>`;
    if (!books.length && state.gutendex?.status === "error") {
      return `<section class="bookcase" aria-label="Gutendex 원서">${lamp()}${head}<p class="empty">Gutendex에서 책을 불러오지 못했어요.</p><button type="button" class="btn" data-action="gutendex-retry">다시 불러오기</button></section>`;
    }
    if (!books.length && state.query.trim()) return `<section class="bookcase" aria-label="Gutendex 원서">${lamp()}${head}</section>`;
    if (!books.length) {
      return `<section class="bookcase" aria-label="Gutendex 원서">${lamp()}${head}<p class="empty">Gutendex에서 영어 원서를 불러오고 있어요.</p></section>`;
    }
    const rows = [];
    for (let i = 0; i < books.length; i += 3) rows.push(books.slice(i, i + 3));
    const bays = rows.map((row, index) => `<section class="bay bay-${tones[index % tones.length]}">
      <div class="shelf">
        <div class="shelf-books">${row.map(gutendexShelfButton).join("")}</div>
        <div class="shelf-lip" aria-hidden="true"><i></i><i></i></div>
      </div>
    </section>`).join("");
    return `<section class="bookcase" aria-label="Gutendex 원서">${lamp()}${head}${bays}</section>`;
  }

  function viewHome() {
    return `<div class="scroll">
      <header class="hero">
        <svg class="wave" viewBox="0 0 400 180" preserveAspectRatio="none" aria-hidden="true"><path d="M0 40c40 20 60-20 100 0s70 30 110 0 70-20 110 10 50 20 80-10v140H0z" fill="rgba(255,255,255,.06)"/><path d="M0 90c50 16 80-24 130-4s80 28 130 0 80-16 140 8v90H0z" fill="rgba(255,255,255,.05)"/></svg>
        <div class="toprow">
          <span class="icon-btn" aria-hidden="true"></span>
          <h1>홈</h1>
          <button type="button" class="icon-btn" data-action="alerts" aria-label="알림">${icon("bell")}${unread() ? `<span class="badge">${unread()}</span>` : ""}</button>
        </div>
        <label class="search">${icon("search")}<input id="q" placeholder="원서, 작가, 문장 검색" value="${esc(state.query)}" aria-label="검색"></label>
      </header>
      <div class="sheet-card">
        ${topicBanner()}
        ${homeTabs()}
        ${columnCard()}
        ${homeBookcase()}
        <p id="emptySearch" class="empty" hidden>찾는 원서가 없어요.</p>
      </div>
    </div>`;
  }

  function topicBanner() {
    const wanted = ["gatsby", "pride", "alice"];
    const topics = wanted.map((id) => (S.topics || []).find((item) => item.bookId === id)).filter(Boolean);
    const slides = topics.map((item) => {
      const bookItem = book(item.bookId);
      const gid = salonGutenbergId(item.bookId);
      if (!bookItem || !gid) return "";
      return `<section class="banner-slide">
        <div class="banner-copy">
          <div class="kicker">${esc(item.label || "이번 토론")}</div>
          <h2>${esc(item.topic)}</h2>
          <p class="by">${esc(bookItem.title)} · ${esc(bookItem.author)}</p>
          <div class="row-actions">
            <button type="button" class="btn small" data-go="#/gutenberg/${gid}">토론 참여</button>
            <button type="button" class="btn small ghost" data-go="#/gutenberg/${gid}/read">책읽기</button>
          </div>
        </div>
        ${bannerCover(gid)}
      </section>`;
    }).join("");
    const dots = topics.map((_, index) => `<button type="button" class="banner-dot${index === state.banner ? " on" : ""}" data-banner="${index}" aria-label="토론 주제 ${index + 1}"></button>`).join("");
    return `<section class="banner" data-banner aria-roledescription="carousel" aria-label="토론 주제">
      <div class="banner-viewport"><div class="banner-track">${slides}</div></div>
      <div class="banner-dots">${dots}</div>
    </section>`;
  }

  function bannerCover(gid) {
    const src = gutendexBook(gid)?.cover || `https://www.gutenberg.org/cache/epub/${gid}/pg${gid}.cover.medium.jpg`;
    return `<div class="cover banner-book"><img src="${esc(src)}" alt=""></div>`;
  }

  function homeTabs() {
    const tabs = [
      ["#/check", "출석체크"],
      ["#/quest", "퀘스트"],
      ["#/words", "단어학습"],
      ["#/challenge", "번역도전"]
    ];
    return `<nav class="home-tabs" aria-label="학습">${tabs.map(([href, label]) => `<button type="button" data-go="${href}">${label}</button>`).join("")}</nav>`;
  }

  function dateKey(date) {
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${date.getFullYear()}-${month}-${day}`;
  }

  function attendanceDays() {
    const now = new Date();
    const weekday = now.getDay();
    const monday = new Date(now);
    monday.setHours(0, 0, 0, 0);
    monday.setDate(now.getDate() + (weekday === 0 ? -6 : 1 - weekday));
    const labels = ["월", "화", "수", "목", "금", "토", "일"];
    const done = new Set(Array.isArray(user.attendance) ? user.attendance : []);
    const today = dateKey(now);
    return labels.map((label, index) => {
      const date = new Date(monday);
      date.setDate(monday.getDate() + index);
      const key = dateKey(date);
      return { label, key, today: key === today, on: done.has(key) };
    });
  }

  function viewCheck() {
    const days = attendanceDays();
    const today = days.find((day) => day.today);
    return `<header class="bar"><button type="button" class="icon-btn" data-action="back" aria-label="뒤로">${icon("back")}</button><h1>출석체크</h1></header>
      <div class="scroll"><div class="page">
        <p class="subhead">이번 주 살롱에 들른 날</p>
        <div class="week" aria-label="이번 주">${days.map((day) => `<span class="${day.on ? "on" : ""} ${day.today ? "today" : ""}">${day.label}</span>`).join("")}</div>
        <button type="button" class="btn block" data-action="check-in" ${today?.on ? "disabled" : ""}>${today?.on ? "오늘 출석했어요" : "오늘 출석하기"}</button>
      </div></div>`;
  }

  function viewQuest() {
    const saved = latestSaved();
    const passage = saved?.found;
    const quests = [
      ["오늘 한 장면 읽기", "서재의 원서", "#/library"],
      ["단어 하나 익히기", saved?.word ? `${saved.word.raw} · ${saved.word.ko}` : "저장한 문장의 단어", "#/words"],
      ["문장 하나 번역하기", passage ? passage.book.titleEn : "번역 도전", passage ? gutenbergHref(passage.book.id, true) : "#/challenge"]
    ];
    return `<header class="bar"><button type="button" class="icon-btn" data-action="back" aria-label="뒤로">${icon("back")}</button><h1>퀘스트</h1></header>
      <div class="scroll"><div class="page">
        <p class="subhead">오늘 살롱에서 해볼 일</p>
        ${quests.map(([title, meta, href]) => `<button type="button" class="list-card" data-go="${href}"><b>${esc(title)}</b><p class="by">${esc(meta)}</p></button>`).join("")}
      </div></div>`;
  }

  function glossesInSentence(sentence) {
    const re = /[A-Za-z]+(?:['’-][A-Za-z]+)*/g;
    const seen = new Set();
    const list = [];
    let match;
    while ((match = re.exec(sentence))) {
      const entry = glossFor(match[0], sentence);
      const key = match[0].toLowerCase();
      if (!entry || seen.has(key)) continue;
      seen.add(key);
      list.push({ raw: match[0], pos: entry.pos, ko: entry.ko });
    }
    return list;
  }

  function viewWords() {
    const saved = latestSaved();
    const words = saved ? glossesInSentence(saved.sentence) : [];
    const sid = saved?.found.passage.id || "";
    return `<header class="bar"><button type="button" class="icon-btn" data-action="back" aria-label="뒤로">${icon("back")}</button><h1>단어학습</h1></header>
      <div class="scroll"><div class="page">
        <p class="subhead">${saved ? `${esc(saved.found.book.title)}에서 골라 둔 단어` : "학습할 단어"}</p>
        ${words.length ? words.map((word) => `<button type="button" class="list-card" data-action="define" data-word="${esc(word.raw)}" data-sid="${sid}"><b>${esc(word.raw)}</b><p class="by">${esc(word.pos)} · ${esc(word.ko)}</p></button>`).join("") : `<p class="empty">이 문장에서 골라 둔 단어가 없어요.</p>`}
        ${saved ? `<button type="button" class="btn block" data-go="${gutenbergHref(saved.found.book.id, true)}">원서에서 보기</button>` : ""}
      </div></div>`;
  }

  function viewChallenge() {
    const saved = latestSaved();
    const passage = saved?.found;
    if (!passage) {
      return `<header class="bar"><button type="button" class="icon-btn" data-action="back" aria-label="뒤로">${icon("back")}</button><h1>번역도전</h1></header>
        <div class="scroll"><div class="page"><p class="empty">번역할 문장이 없어요.</p></div></div>`;
    }
    const sid = passage.passage.id;
    const mine = user.translations.find((row) => row.sentenceId === sid);
    const rows = translationsOf(sid);
    const form = state.challengeOpen
      ? `<form id="trForm" class="challenge-form" data-sid="${sid}">
          <label for="tr">${mine ? "내 번역 고치기" : "내 번역"}</label>
          <textarea id="tr" maxlength="800" placeholder="이 문장을 한국어로 옮겨 보세요.">${mine ? esc(mine.text) : ""}</textarea>
          <button class="btn block" type="submit">${mine ? "번역 수정하기" : "번역 올리기"}</button>
        </form>`
      : `<button type="button" class="btn block" data-action="challenge-write">${mine ? "내 번역 고치기" : "이 문장 번역하기"}</button>`;
    const comments = rows.length
      ? rows.map(commentCard).join("")
      : `<p class="empty">아직 올라온 번역이 없어요. 첫 댓글을 남겨 보세요.</p>`;
    return `<header class="bar"><button type="button" class="icon-btn" data-action="back" aria-label="뒤로">${icon("back")}</button><h1>번역도전</h1></header>
      <div class="scroll"><div class="page">
        <p class="subhead">${esc(passage.book.title)}</p>
        <p class="challenge-line" lang="en">${esc(saved.sentence)}</p>
        ${form}
        <h2 class="section-label">다른 번역 ${rows.length}</h2>
        <div class="comments">${comments}</div>
      </div></div>`;
  }

  function commentCard(row) {
    const who = person(row.author);
    const mine = row.author === "me";
    const face = mine ? avatar(who) : `<img class="comment-face" src="${faceFor(row.author)}" alt="">`;
    return `<article class="comment">
      ${face}
      <div>
        <header><span class="comment-name"><b>${esc(who.name)}</b>${mine ? `<span class="tag">내 번역</span>` : ""}</span>
          <button type="button" class="like ${user.likes[row.id] ? "on" : ""}" data-action="like" data-id="${row.id}">공감 ${likeCount(row)}</button>
        </header>
        <p>${esc(row.text)}</p>
      </div>
    </article>`;
  }

  function mountBanner() {
    clearInterval(bannerTimer);
    bannerTimer = null;
    const root = document.querySelector("[data-banner]");
    if (!root) return;
    const track = root.querySelector(".banner-track");
    const count = root.querySelectorAll(".banner-slide").length;
    const dots = [...root.querySelectorAll(".banner-dot")];
    if (!count) return;
    let index = ((state.banner % count) + count) % count;
    const paint = (animate) => {
      track.style.transition = animate ? "" : "none";
      track.style.transform = `translateX(${-index * 100}%)`;
      dots.forEach((dot, dotIndex) => {
        const on = dotIndex === index;
        dot.classList.toggle("on", on);
        if (on) dot.setAttribute("aria-current", "true");
        else dot.removeAttribute("aria-current");
      });
      if (!animate) requestAnimationFrame(() => { track.style.transition = ""; });
    };
    paint(false);
    dots.forEach((dot) => {
      dot.addEventListener("click", () => {
        index = Number(dot.dataset.banner) || 0;
        state.banner = index;
        paint(true);
      });
    });
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (count > 1 && !reduced) {
      bannerTimer = setInterval(() => {
        if (!root.isConnected) { clearInterval(bannerTimer); bannerTimer = null; return; }
        index = (index + 1) % count;
        state.banner = index;
        paint(true);
      }, 4200);
    }
  }

  function chip(id, label) {
    return `<button type="button" class="chip ${state.homeFilter === id ? "on" : ""}" data-action="home-filter" data-id="${id}">${label}</button>`;
  }

  function studyWord(sentence) {
    const re = /[A-Za-z]+(?:['’-][A-Za-z]+)*/g;
    let match;
    while ((match = re.exec(sentence))) {
      const entry = glossFor(match[0], sentence);
      if (entry) return { raw: match[0], pos: entry.pos, ko: entry.ko };
    }
    return null;
  }

  function highlightWord(sentence, raw) {
    const escaped = raw.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const parts = sentence.split(new RegExp(`(${escaped})`, "i"));
    return parts.map((part, index) => index % 2 ? `<mark>${esc(part)}</mark>` : esc(part)).join("");
  }

  function latestSaved() {
    const stored = Array.isArray(user.saved) ? user.saved.slice().sort((a, b) => (b.ts || 0) - (a.ts || 0)) : [];
    const id = stored[0]?.id;
    const found = id ? findPassage(id) : null;
    if (!found) return null;
    const sentence = plain(found.passage.text);
    return { found, sentence, word: studyWord(sentence) };
  }

  function faceFor(author) {
    return author === "dongyeon" || author === "doyun" || author === "siwoo" ? "img/face-m.png" : "img/face-f.png";
  }

  function columnCard() {
    const items = S.columns || [];
    if (!items.length) return "";
    const slides = items.map((item) => `<button type="button" class="column-slide" data-go="#/column/${item.id}" aria-label="${esc(item.topic)} 칼럼, ${esc(item.title)}">
        <img class="column-cover" src="${item.image}" alt="" style="object-position:${item.focus || "center"}">
        <span class="column-copy">
          <small>이달의 칼럼 · ${esc(item.topic)}</small>
          <b>${esc(item.title)}</b>
          <span>${esc(person(item.author).name)}</span>
        </span>
      </button>`).join("");
    const dots = items.map((_, index) => `<button type="button" class="banner-dot${index === state.column ? " on" : ""}" data-column="${index}" aria-label="칼럼 ${index + 1}"></button>`).join("");
    return `<section class="column-card" data-column-card aria-roledescription="carousel" aria-label="이달의 칼럼">
      <div class="column-viewport"><div class="column-track">${slides}</div></div>
      <div class="column-dots">${dots}</div>
    </section>`;
  }

  function mountColumn() {
    clearInterval(columnTimer);
    columnTimer = null;
    const root = document.querySelector("[data-column-card]");
    if (!root) return;
    const track = root.querySelector(".column-track");
    const count = root.querySelectorAll(".column-slide").length;
    const dots = [...root.querySelectorAll("[data-column]")];
    if (!count) return;
    let index = ((state.column % count) + count) % count;
    const paint = (animate) => {
      track.style.transition = animate ? "" : "none";
      track.style.transform = `translateX(${-index * 100}%)`;
      dots.forEach((dot, dotIndex) => {
        const on = dotIndex === index;
        dot.classList.toggle("on", on);
        if (on) dot.setAttribute("aria-current", "true");
        else dot.removeAttribute("aria-current");
      });
      if (!animate) requestAnimationFrame(() => { track.style.transition = ""; });
    };
    paint(false);
    dots.forEach((dot) => {
      dot.addEventListener("click", () => {
        index = Number(dot.dataset.column) || 0;
        state.column = index;
        paint(true);
      });
    });
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (count > 1 && !reduced) {
      columnTimer = setInterval(() => {
        if (!root.isConnected) { clearInterval(columnTimer); columnTimer = null; return; }
        index = (index + 1) % count;
        state.column = index;
        paint(true);
      }, 4800);
    }
  }

  function allColumns() {
    const mine = (user.columns || []).slice().sort((a, b) => b.ts - a.ts);
    return mine.concat(S.columns || []);
  }

  function findColumn(id) {
    return allColumns().find((row) => row.id === id) || null;
  }

  function columnParagraphs(item) {
    if (Array.isArray(item?.body)) return item.body.filter(Boolean);
    return String(item?.body || "").split(/\n+/).map((line) => line.trim()).filter(Boolean);
  }

  function columnBookTitle(item) {
    if (item?.bookTitle) return item.bookTitle;
    return clubTitle(item?.bookId);
  }

  function columnComments(item) {
    const seed = item?.comments || [];
    const extra = (user.columnComments || []).filter((row) => row.columnId === item?.id);
    return seed.concat(extra).sort((a, b) => (a.ts || 0) - (b.ts || 0));
  }

  function columnListCard(item) {
    const lead = columnParagraphs(item)[0] || "";
    const excerpt = lead.length > 72 ? `${lead.slice(0, 72)}…` : lead;
    return `<button type="button" class="list-card column-card" data-go="#/column/${item.id}">
      <b>${esc(item.title)}</b>
      <p class="by">${esc(columnBookTitle(item))} · ${esc(person(item.author).name)}</p>
      <p>${esc(excerpt)}</p>
    </button>`;
  }

  function viewColumns() {
    const items = allColumns();
    return `<div class="scroll"><div class="page">
      <h1 class="page-title" style="font-size:30px">칼럼</h1>
      <p class="subhead">책에 대한 글을 올리고, 서로의 칼럼에 댓글을 남겨요.</p>
      <button type="button" class="btn dark block" data-go="#/columns/new">칼럼 쓰기</button>
      <h2 class="section-label">살롱의 칼럼</h2>
      ${items.length ? items.map(columnListCard).join("") : `<p class="empty">아직 올라온 칼럼이 없어요.</p>`}
    </div></div>`;
  }

  function viewNewColumn() {
    const books = state.gutendex?.status === "ready" ? state.gutendex.books : [];
    const options = books.map((item) => `<option value="${item.id}">${esc(item.title)}</option>`).join("");
    const waiting = state.gutendex?.status === "loading" ? "원서를 불러오고 있어요." : "고를 수 있는 원서가 없어요.";
    return `<header class="bar"><button type="button" class="icon-btn" data-go="#/columns" aria-label="뒤로">${icon("back")}</button><h1>칼럼 쓰기</h1></header>
      <div class="scroll"><form id="columnForm" class="detail">
        <p class="by">한 권의 책을 고르고, 그 책에 대한 글을 남겨요. 이 브라우저에만 저장됩니다.</p>
        <div class="field"><label for="colbook">책</label>${options ? `<select id="colbook">${options}</select>` : `<p class="empty">${waiting}</p>`}</div>
        <div class="field"><label for="coltitle">제목</label><input id="coltitle" maxlength="48" placeholder="이 책을 읽고 남은 질문" required></div>
        <div class="field"><label for="colbody">본문</label><textarea id="colbody" maxlength="1200" placeholder="책의 한 장면과 생각을 적어 보세요." required></textarea></div>
        <button class="btn block" type="submit" ${options ? "" : "disabled"}>올리기</button>
      </form></div>`;
  }

  function viewColumn(route) {
    const item = findColumn(route.id);
    if (!item) return missing();
    const paragraphs = columnParagraphs(item);
    const comments = columnComments(item);
    const hero = item.image
      ? `<img class="column-hero" src="${item.image}" alt="" style="object-position:${item.focus || "center"}">`
      : "";
    const topic = item.topic ? `칼럼 · ${esc(item.topic)}` : "칼럼";
    const notes = comments.length
      ? comments.map((row) => `<article class="column-comment">${avatar(person(row.author))}<div><b>${esc(person(row.author).name)}</b><p>${esc(row.text)}</p></div></article>`).join("")
      : `<p class="empty">아직 댓글이 없어요.</p>`;
    return `<header class="bar"><button type="button" class="icon-btn" data-go="#/columns" aria-label="뒤로">${icon("back")}</button><h1>칼럼</h1></header>
      <div class="scroll"><article class="page column-page">
        ${hero}
        <p class="subhead">${topic}</p>
        <h2>${esc(item.title)}</h2>
        <p class="by">${esc(columnBookTitle(item))} · ${esc(person(item.author).name)}</p>
        ${paragraphs.map((paragraph) => `<p class="blurb">${esc(paragraph)}</p>`).join("")}
        <button type="button" class="btn block" data-go="${gutenbergHref(salonGutenbergId(item.bookId) || item.bookId)}">원서 보러 가기</button>
        <section class="column-comments">
          <h3>댓글 ${comments.length}</h3>
          ${notes}
          <form id="columnComment" class="field" data-id="${esc(item.id)}">
            <label for="colnote">댓글 남기기</label>
            <textarea id="colnote" maxlength="280" placeholder="이 칼럼에 대한 생각을 적어 보세요." required></textarea>
            <button class="btn block" type="submit">댓글 남기기</button>
          </form>
        </section>
      </article></div>`;
  }

  function savedCard() {
    const item = latestSaved();
    if (!item) return "";
    const { found, sentence, word } = item;
    const lesson = word
      ? `<button type="button" class="saved-word" data-action="define" data-word="${esc(word.raw)}" data-sid="${found.passage.id}"><b>${esc(word.raw)}</b><span>${esc(word.pos)} · ${esc(word.ko)}</span></button>`
      : "";
    return `<article class="saved-card">
      <button type="button" class="saved-sentence" data-go="${gutenbergHref(found.book.id, true)}">
        <div class="kicker">저장한 문장</div>
        <p lang="en">${word ? highlightWord(sentence, word.raw) : esc(sentence)}</p>
        <span class="by">${esc(found.book.title)} · ${esc(found.book.author)}</span>
      </button>
      ${lesson}
    </article>`;
  }

  function readingCard() {
    const item = book("cities");
    const page = 142;
    const total = 384;
    return `<button type="button" class="reading-card" data-go="#/book/${item.id}" aria-label="읽고 있는 책 ${item.title}, ${item.author}, ${page}쪽">
      ${cover(item, "banner")}
      <div class="reading-copy">
        <div class="kicker">읽고 있는 책</div>
        <h2>${esc(item.title)}</h2>
        <p>${esc(item.author)} · ${esc(item.titleEn)}</p>
        <div class="reading-page"><b>${page}</b><span>쪽</span></div>
        <div class="reading-meter" aria-hidden="true"><i style="width:${Math.round((page / total) * 100)}%"></i></div>
        <small>${total}쪽 중 ${page}쪽</small>
      </div>
    </button>`;
  }

  function todayPick() {
    const day = Math.floor(Date.now() / 86400000);
    return S.featured[day % S.featured.length];
  }

  function matchesQuery(text) {
    const q = state.query.trim().toLowerCase();
    return !q || String(text || "").toLowerCase().includes(q);
  }

  function viewLibrary() {
    return `<div class="scroll"><div class="page">
      <div class="page-head">
        <div>
          <h1 class="page-title">서재</h1>
        </div>
        <button type="button" class="icon-btn" data-action="alerts" aria-label="알림" style="color:var(--ink)">${icon("bell")}${unread() ? `<span class="badge">${unread()}</span>` : ""}</button>
      </div>
      <label class="search" style="margin:14px 0">${icon("search")}<input id="q" placeholder="영어 제목, 작가로 더 찾기" value="${esc(state.query)}" aria-label="서재 검색"></label>
      ${gutendexShelf()}
    </div></div>`;
  }

  function gutendexSettings() {
    const config = window.SALON_CONFIG || {};
    const language = String(config.language || "en").trim().toLowerCase() || "en";
    return { url: "/api/gutendex", language };
  }

  function languageLabel(code) {
    if (code === "en") return "영어";
    if (code === "ko") return "한국어";
    return code;
  }

  function safeRemoteUrl(url) {
    try {
      const parsed = new URL(url);
      if (parsed.protocol !== "https:") return "";
      const host = parsed.hostname;
      if (host === "gutendex.com" || host === "gutenberg.org" || host.endsWith(".gutenberg.org")) return parsed.href;
    } catch (error) {
      return "";
    }
    return "";
  }

  function personName(name) {
    const text = String(name || "").trim();
    const comma = text.indexOf(",");
    if (comma < 0) return text || "작자 미상";
    const last = text.slice(0, comma).trim();
    const first = text.slice(comma + 1).trim();
    return first && last ? `${first} ${last}` : text;
  }

  function bookGenre(item) {
    const names = (item?.subjects || []).map((text) => String(text).replace(/\s+--\s+.*$/, "").replace(/^Category:\s*/i, "").trim()).filter(Boolean);
    if (!names.length) return "";
    return names.slice().sort((a, b) => a.length - b.length)[0];
  }

  function yearSpan(birth, death) {
    if (birth && death) return `${birth}–${death}`;
    if (birth) return `${birth}–`;
    if (death) return `–${death}`;
    return "";
  }

  function topicLine(item) {
    const known = {
      "11": "호기심 많은 아이가 이상한 나라로 들어가는 이야기입니다.",
      "43": "한 사람 안의 선과 악이 갈라지는 이야기입니다.",
      "84": "생명을 만들려는 욕망이 공포가 되는 이야기입니다.",
      "98": "혁명의 한가운데에서 한 사람이 다른 사람을 대신하는 이야기입니다.",
      "100": "희극과 비극, 역사극을 모은 작품집입니다.",
      "145": "시골 마을의 사랑과 사회적 야망을 그린 이야기입니다.",
      "1513": "원수 가문의 젊은 사랑이 비극이 되는 이야기입니다.",
      "1661": "관찰과 추리로 사건을 풀어 가는 이야기입니다.",
      "1727": "집으로 돌아가기 위한 긴 항해의 이야기입니다.",
      "2554": "살인 이후의 죄책과 벌을 그린 이야기입니다.",
      "2641": "여행지에서 피어나는 사랑과 관습의 이야기입니다.",
      "2701": "흰 고래를 쫓는 집념과 바다의 이야기입니다.",
      "1260": "학대받던 고아가 스스로를 지켜 가는 성장 이야기입니다.",
      "1342": "자존심과 편견이 사랑을 늦추는 이야기입니다.",
      "64317": "과거로 돌아가려는 꿈과 사랑의 이야기입니다."
    };
    const curated = known[String(item?.id || "")];
    if (curated) return curated;
    const labels = [
      [/fantasy|fairy/i, "환상"],
      [/detective|mystery/i, "추리"],
      [/science fiction/i, "과학"],
      [/horror|gothic|ghost|vampire/i, "공포"],
      [/love stories|romance/i, "사랑"],
      [/adventure/i, "모험"],
      [/sea stories|whaling|ocean/i, "바다"],
      [/historical/i, "역사"],
      [/psychological/i, "심리"],
      [/social life|manners/i, "사회"],
      [/domestic/i, "가정"],
      [/bildungsroman/i, "성장"],
      [/satire|humou?r/i, "풍자"],
      [/poetry|poems/i, "시"],
      [/traged/i, "비극"],
      [/comed/i, "희극"],
      [/drama|plays/i, "희곡"],
      [/war\b/i, "전쟁"],
      [/revenge/i, "복수"],
      [/philosoph/i, "철학"],
      [/travel/i, "여행"],
      [/imaginary/i, "상상의 세계"],
      [/children|juvenile/i, "어린이"]
    ];
    const themes = [];
    (item?.subjects || []).forEach((subject) => {
      const head = String(subject).replace(/\s+--\s+.*$/, "");
      if (/fictitious character|criticism|biography/i.test(head)) return;
      labels.forEach(([pattern, label]) => {
        if (pattern.test(head) && !themes.includes(label)) themes.push(label);
      });
    });
    const child = themes.includes("어린이");
    const rest = themes.filter((label) => label !== "어린이").slice(0, 2);
    if (child && rest.length) return `어린이를 위한 ${rest[0]} 이야기입니다.`;
    if (rest.length === 2) {
      const link = /[가-힣]/.test(rest[0]) && (rest[0].charCodeAt(rest[0].length - 1) - 0xac00) % 28 ? "과" : "와";
      return `${rest[0]}${link} ${rest[1]}에 관한 이야기입니다.`;
    }
    if (rest.length === 1) return `${rest[0]}에 관한 이야기입니다.`;
    if (child) return "어린이를 위한 이야기입니다.";
    return "고전 원서입니다.";
  }

  function mapGutendex(row) {
    if (!row?.id || !row.title) return null;
    const formats = row.formats || {};
    const authors = (row.authors || []).map((person) => ({
      name: personName(person?.name),
      birth: person?.birth_year || null,
      death: person?.death_year || null
    })).filter((person) => person.name);
    const summary = (row.summaries || []).map((text) => String(text || "").trim()).find(Boolean) || "";
    return {
      id: String(row.id),
      title: row.title,
      author: authors[0]?.name || "작자 미상",
      authors,
      summary,
      subjects: (row.subjects || []).map((text) => String(text || "").trim()).filter(Boolean).slice(0, 5),
      shelves: (row.bookshelves || []).map((text) => String(text || "").trim()).filter(Boolean).slice(0, 3),
      downloads: Number(row.download_count) || 0,
      copyright: row.copyright,
      languages: row.languages || [],
      cover: safeRemoteUrl(formats["image/jpeg"]),
      text: gutendexSource(formats)
    };
  }

  function gutendexSource(formats) {
    const keys = ["text/plain; charset=utf-8", "text/plain; charset=us-ascii", "text/plain", "text/html; charset=utf-8", "text/html"];
    for (const key of keys) {
      const url = safeRemoteUrl(formats[key]);
      if (url) return url;
    }
    const dynamic = Object.keys(formats).find((key) => key.startsWith("text/plain") || key.startsWith("text/html"));
    return dynamic ? safeRemoteUrl(formats[dynamic]) : "";
  }

  function gutendexCard(item) {
    const picture = item.cover
      ? `<img class="gutendex-cover" src="${esc(item.cover)}" alt="">`
      : `<div class="gutendex-cover bare"></div>`;
    return `<button type="button" class="grid-card" data-go="#/gutenberg/${item.id}">${picture}<b>${esc(item.title)}</b><span>${esc(item.author)}</span></button>`;
  }

  function primaryGenre(item) {
    const blob = [...(item?.subjects || []), ...(item?.shelves || [])].join("\n");
    const rules = [
      ["고딕", /gothic|horror|vampire/i],
      ["추리", /detective|mystery|thriller|\bcrime\b/i],
      ["희곡", /\bdrama\b|\bplays\b|traged/i],
      ["환상", /fantasy|fairy|science fiction|mythology|legend|folklore|imaginary/i],
      ["모험", /adventure|sea stories|whaling/i],
      ["역사", /historical/i],
      ["사랑", /love stories|\bromance\b|courtship/i]
    ];
    const hit = rules.find(([, pattern]) => pattern.test(blob));
    return hit ? hit[0] : "소설";
  }

  function genreChips(books) {
    const order = ["소설", "사랑", "고딕", "추리", "환상", "희곡", "모험", "역사"];
    const present = order.filter((name) => books.some((item) => primaryGenre(item) === name));
    const active = present.includes(state.shelf) ? state.shelf : "all";
    const filters = [["all", "전체"], ...present.map((name) => [name, name])];
    return {
      active,
      html: `<div class="chips">${filters.map(([id, label]) => `<button type="button" class="chip line ${active === id ? "on" : ""}" data-action="shelf" data-id="${id}">${label}</button>`).join("")}</div>`
    };
  }

  function gutendexShelf() {
    const query = state.query.trim();
    const searching = query.length >= 2;
    const label = languageLabel(state.gutendex?.language || gutendexSettings().language);
    const shelf = searching
      ? (state.gutendexSearch?.query === query ? state.gutendexSearch : { status: "loading", books: [], count: 0 })
      : (state.gutendex || { status: "loading", books: [], language: gutendexSettings().language });
    const readyBooks = shelf.status === "ready" ? shelf.books : [];
    const genres = readyBooks.length ? genreChips(readyBooks) : null;
    const books = genres && genres.active !== "all"
      ? readyBooks.filter((item) => primaryGenre(item) === genres.active)
      : readyBooks;
    let body;
    if (shelf.status === "ready") {
      if (books.length) {
        const count = Number(shelf.count) || readyBooks.length;
        const more = searching && genres?.active === "all" && count > readyBooks.length
          ? `<p class="by">${count.toLocaleString("ko-KR")}권 중 ${readyBooks.length}권</p>`
          : "";
        body = `${more}<div class="grid-2">${books.map(gutendexCard).join("")}</div>`;
      } else {
        body = `<p class="empty">${searching ? `“${esc(query)}”에 맞는 원서가 없어요.` : `${esc(label)} 원서가 없어요.`}</p>`;
      }
    } else if (shelf.status === "error") {
      body = `<p class="empty">Gutendex에서 책을 불러오지 못했어요.</p><button type="button" class="btn" data-action="gutendex-retry">다시 불러오기</button>`;
    } else {
      body = `<p class="empty">${searching ? `“${esc(query)}” 검색 중이에요.` : `Gutendex에서 ${esc(label)} 원서를 불러오고 있어요.`}</p>`;
    }
    return `${genres ? genres.html : ""}${body}`;
  }

  function gutendexBook(id) {
    const key = String(id || "");
    return (state.gutendexSearch?.books || []).find((row) => row.id === key)
      || (state.gutendex?.books || []).find((row) => row.id === key);
  }

  function prepareGutendex() {
    const { url, language } = gutendexSettings();
    const current = state.gutendex;
    if (current && current.url === url && current.language === language && current.status !== "idle") return;
    state.gutendex = { status: url ? "loading" : "error", books: [], url, language };
  }

  function gutendexForShelf(row) {
    const title = String(row?.title || "");
    if (/dictionary/i.test(title)) return false;
    if (/\bvol\.?\b|\bpart\s+\d/i.test(title)) return false;
    return true;
  }

  function shelfPicks(rows) {
    const eligible = (rows || []).filter(gutendexForShelf).filter((row) => !/^dracula$/i.test(String(row.title || "").trim()));
    const gatsby = (rows || []).find((row) => /great gatsby/i.test(String(row.title || "")));
    if (!gatsby) return eligible.slice(0, 12);
    const rest = eligible.filter((row) => String(row.id) !== String(gatsby.id));
    return [...rest.slice(0, 6), gatsby, ...rest.slice(6, 11)];
  }

  async function fetchGutendex() {
    const shelf = state.gutendex;
    if (!shelf || shelf.status !== "loading" || gutendexFlight) return;
    const { url, language } = gutendexSettings();
    if (!url) return;
    gutendexFlight = true;
    try {
      const response = await fetch(`${url}?languages=${encodeURIComponent(language)}`, { signal: AbortSignal.timeout(20000) });
      if (!response.ok) throw new Error(String(response.status));
      const data = await response.json();
      const books = shelfPicks(data.results).map(mapGutendex).filter(Boolean);
      if (state.gutendex?.language !== language || state.gutendex?.url !== url) return;
      state.gutendex = { status: "ready", books, url, language };
    } catch (error) {
      if (state.gutendex?.language !== language || state.gutendex?.url !== url) return;
      state.gutendex = { status: "error", books: [], url, language };
    } finally {
      gutendexFlight = false;
    }
    if (parse().name === "home" || parse().name === "library" || parse().name === "gutenberg" || parse().name === "talk" || parse().name === "newcolumn" || parse().name === "newclub") {
      state.scroll = "keep";
      render();
    }
  }

  async function fetchGutendexSearch() {
    const query = state.query.trim();
    if (parse().name !== "library") return;
    if (query.length < 2) {
      if (state.gutendexSearch) {
        state.gutendexSearch = null;
        gutendexSearchToken += 1;
        state.scroll = "keep";
        render();
      }
      return;
    }
    if (state.gutendexSearch?.query === query && (state.gutendexSearch.status === "loading" || state.gutendexSearch.status === "ready")) return;
    const { url, language } = gutendexSettings();
    if (!url) return;
    const token = ++gutendexSearchToken;
    state.gutendexSearch = { query, status: "loading", books: [], count: 0 };
    state.scroll = "keep";
    render();
    try {
      const response = await fetch(`${url}?languages=${encodeURIComponent(language)}&search=${encodeURIComponent(query)}`, { signal: AbortSignal.timeout(20000) });
      if (!response.ok) throw new Error(String(response.status));
      const data = await response.json();
      if (token !== gutendexSearchToken || state.query.trim() !== query) return;
      const books = (data.results || []).slice(0, 24).map(mapGutendex).filter(Boolean);
      state.gutendexSearch = { query, status: "ready", books, count: Number(data.count) || books.length };
    } catch (error) {
      if (token !== gutendexSearchToken || state.query.trim() !== query) return;
      state.gutendexSearch = { query, status: "error", books: [], count: 0 };
    }
    if (parse().name === "library") {
      state.scroll = "keep";
      render();
    }
  }

  function viewGutenberg(route) {
    const item = gutendexBook(route.id);
    if (!item) {
      const waiting = state.gutendex?.status === "loading";
      return `<header class="bar book-bar"><button type="button" class="icon-btn" data-go="${state.gutendexBack || "#/library"}" aria-label="뒤로">${icon("back")}</button><h1>원서</h1></header>
        <div class="scroll"><div class="page"><p class="empty">${waiting ? "책을 불러오고 있어요." : "이 책을 찾지 못했어요."}</p></div></div>`;
    }
    const writer = item.authors?.[0] || { name: item.author, birth: null, death: null };
    const years = yearSpan(writer.birth, writer.death);
    const meta = [writer.name, years, bookGenre(item)].filter(Boolean).map((text) => esc(text)).join(" · ");
    const picture = item.cover
      ? `<div class="cover wide slim" style="--a:#243056;--b:#101828;--fg:#fff"><img src="${esc(item.cover)}" alt=""></div>`
      : "";
    const read = item.text
      ? `<button type="button" class="btn" data-go="#/gutenberg/${item.id}/read">원서 읽기</button>`
      : `<p class="empty">이 판본의 원문 주소가 없어요.</p>`;
    const intro = topicLine(item);
    const downloads = item.downloads
      ? `<div class="rating"><b>${item.downloads.toLocaleString("ko-KR")}</b></div><p class="by">Gutendex에서 내려받은 횟수</p>`
      : "";
    const life = years ? `${esc(writer.name)}(${esc(years)})` : esc(writer.name);
    const talk = detailTalkFor(item);
    return `<header class="bar book-bar"><button type="button" class="icon-btn" data-go="${state.gutendexBack || "#/library"}" aria-label="뒤로">${icon("back")}</button><h1>${esc(item.title)}</h1></header>
      <div class="scroll"><article class="detail">
        <h2>${esc(item.title)}</h2>
        ${meta ? `<p class="detail-meta">${meta}</p>` : ""}
        ${picture}
        <div class="cta-row" style="margin-top:14px">${read}</div>
        ${downloads}
        <p class="blurb">${esc(intro)}</p>
        <div class="note">${life}. Project Gutenberg 공개 판본입니다.</div>
        ${talk}
      </article></div>`;
  }

  function salonTwin(item) {
    const pinned = {
      "11": "alice",
      "84": "frank",
      "98": "cities",
      "174": "dorian",
      "768": "heights",
      "1260": "jane",
      "1342": "pride",
      "1661": "holmes",
      "64317": "gatsby"
    }[String(item?.id || "")];
    if (pinned) return book(pinned);
    const key = titleKey(item?.title);
    if (!key) return null;
    const hits = S.books.filter((row) => {
      const en = titleKey(row.titleEn);
      return en && (key === en || key.includes(en) || en.includes(key));
    });
    hits.sort((a, b) => titleKey(b.titleEn).length - titleKey(a.titleEn).length);
    return hits[0] || null;
  }

  function salonGutenbergId(id) {
    return {
      alice: "11",
      frank: "84",
      cities: "98",
      dorian: "174",
      heights: "768",
      jane: "1260",
      pride: "1342",
      holmes: "1661",
      gatsby: "64317"
    }[id] || "";
  }

  function gutenbergHref(id, read) {
    const gid = salonGutenbergId(id) || id;
    return read ? `#/gutenberg/${gid}/read` : `#/gutenberg/${gid}`;
  }

  function redirectSalonBook(id, read) {
    const gid = salonGutenbergId(id);
    if (!gid) return false;
    const next = gutenbergHref(id, read);
    setTimeout(() => {
      const route = parse();
      if (route.id === id && (route.name === "book" || route.name === "read" || route.name === "thread" || route.name === "translate")) location.hash = next;
    }, 0);
    return true;
  }

  function titleKey(text) {
    return String(text || "").toLowerCase().replace(/['’]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
  }

  function discussionRoom(item) {
    const novel = salonTwin(item);
    if (novel) return { roomId: `book:${novel.id}`, href: gutenbergHref(novel.id), title: novel.title, prompts: novel.prompts || [] };
    if (!item?.id) return null;
    return { roomId: `gutenberg:${item.id}`, href: `#/gutenberg/${item.id}`, title: item.title, prompts: [] };
  }

  function detailTalkFor(item) {
    const room = discussionRoom(item);
    return room ? detailTalk(room) : "";
  }

  function detailTalk(novel) {
    const roomId = novel.roomId || `book:${novel.id}`;
    const saved = grabComposer(roomId);
    const prompts = (novel.prompts || []).map((text) => `<button type="button" class="prompt" data-action="prompt" data-text="${esc(text)}">${esc(text)}</button>`).join("");
    const note = String(novel.roomId || "").startsWith("book:")
      ? `${esc(novel.title)} 토론과 이어져 있어요.`
      : `${esc(novel.title)} 토론`;
    return `      <div class="detail-talk">
      <h2 class="section-label">토론</h2>
      <p class="by">${note}</p>
      ${talkLog(roomId)}
      ${prompts ? `<div class="prompts">${prompts}</div>` : ""}
      <form class="composer" id="chatForm" data-room="${roomId}">
        <textarea id="composer" rows="1" maxlength="500" placeholder="${esc(novel.title)} 토론에 남겨 보세요">${esc(saved || "")}</textarea>
        <button class="round" type="submit" aria-label="보내기">${icon("send")}</button>
      </form>
    </div>`;
  }

  function isRoman(token) {
    return /^(?:M{0,4}(?:CM|CD|D?C{0,3})(?:XC|XL|L?X{0,3})(?:IX|IV|V?I{0,3}))$/i.test(token) && token.length > 0 && token.length <= 8;
  }

  function isContentsList(text) {
    const markers = text.match(/\b(?:chapters?|chaps?\.?|letters?|parts?|books?|acts?|staves?|scenes?)\s+(?:[IVXLCDM]+|\d+)\b/gi) || [];
    if (markers.length >= 2) return true;
    const parts = text.replace(/[.,:;]/g, " ").trim().split(/\s+/).filter(Boolean);
    if (parts.length >= 3 && parts.every((part) => isRoman(part) || /^\d+$/.test(part))) return true;
    const dotted = text.match(/(?:^|\s)[IVXLCDM]+\.\s+\S/g) || [];
    if (dotted.length >= 3) return true;
    const scenes = text.match(/\bscene\s+(?:[IVXLCDM]+|\d+)\b/gi) || [];
    return scenes.length >= 2;
  }

  function isRule(text) {
    return /^[-–—_=*·.\s]{6,}$/.test(String(text || "").trim());
  }

  function isIllustrationLine(text) {
    const clean = String(text || "").trim();
    return /^\[?\s*illustrations?\b/i.test(clean) || /^\[_?copyright\b/i.test(clean);
  }

  function isFrontHeading(text) {
    const clean = String(text || "").trim().replace(/^[_\s.]+|[_\s.]+$/g, "");
    if (!clean || clean.length > 90) return false;
    return /^(?:the\s+)?(?:translator(?:['’]s)?\s+|author(?:['’]s)?\s+|editor(?:['’]s)?\s+)?(?:preface|introduction|foreword|dedication|contents|table of contents|etymology|extracts|illustrations|list of illustrations|notes?|advertisement|dramatis(?:\s+person[æae])?|about the author)\b/i.test(clean);
  }

  function narrativeHeading(text) {
    const clean = String(text || "").trim();
    if (!clean || clean.length > 180) return "";
    if (isFrontHeading(clean) || isIllustrationLine(clean) || isContentsList(clean)) return "";
    if (/^(?:heading to|tailpiece to|frontispiece|title-page)\b/i.test(clean)) return "";
    if (/^(?:chapter|ch\.?|chap\.?)\s+(?:[IVXLCDM]+|\d+)\b/i.test(clean)) return clean;
    if (/^(?:letter|stave|act|part|book|scene)\s+(?:[IVXLCDM]+|\d+|one|two|three|four|five|six|seven|eight|nine|ten)\b/i.test(clean)) return clean;
    if (/^(?:the\s+)?prologue\.?$/i.test(clean)) return clean;
    const dotted = clean.match(/^([IVXLCDM]+)\.\s+\S/);
    if (dotted && isRoman(dotted[1])) return clean;
    const bare = clean.replace(/[.\]]+$/g, "").trim();
    if (isRoman(bare) && clean.length <= 10) return bare.toUpperCase();
    return "";
  }

  function headingKey(text) {
    const label = narrativeHeading(text);
    if (!label) return "";
    return label.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
  }

  function isNoise(text) {
    const clean = String(text || "").trim();
    return isIllustrationLine(clean) || isRule(clean) || isContentsList(clean) || /^(?:heading to|tailpiece to|frontispiece|title-page|page)$/i.test(clean);
  }

  function isContentsRun(parts, index) {
    let headings = 0;
    let cursor = index + 1;
    let checked = 0;
    while (cursor < parts.length && checked < 5) {
      if (isNoise(parts[cursor])) {
        cursor += 1;
        continue;
      }
      if (narrativeHeading(parts[cursor]) || isFrontHeading(parts[cursor])) {
        headings += 1;
        checked += 1;
        cursor += 1;
        if (headings >= 2) return true;
        continue;
      }
      return false;
    }
    return headings >= 2;
  }

  function hasProseSoon(parts, index) {
    let cursor = index + 1;
    let seen = 0;
    while (cursor < parts.length && seen < 8) {
      if (isNoise(parts[cursor])) {
        cursor += 1;
        continue;
      }
      if (narrativeHeading(parts[cursor]) || isFrontHeading(parts[cursor])) {
        seen += 1;
        cursor += 1;
        continue;
      }
      if (parts[cursor].length >= 80) return true;
      seen += 1;
      cursor += 1;
    }
    return false;
  }

  function findBodyStart(parts) {
    const seen = new Map();
    for (let index = 0; index < parts.length; index += 1) {
      const key = headingKey(parts[index]);
      if (!key) continue;
      if (seen.has(key)) {
        if (!isContentsRun(parts, index) && hasProseSoon(parts, index)) return index;
        continue;
      }
      seen.set(key, index);
    }
    for (let index = 0; index < parts.length; index += 1) {
      if (!narrativeHeading(parts[index]) || isContentsRun(parts, index)) continue;
      if (hasProseSoon(parts, index)) return index;
    }
    for (let index = 0; index < parts.length; index += 1) {
      const text = parts[index];
      if (text.length >= 120 && !isNoise(text) && !isFrontHeading(text)) return index;
    }
    return 0;
  }

  function displayHeading(text) {
    const label = narrativeHeading(text) || String(text || "").trim();
    return label.replace(/[\]\s]+$/g, "").replace(/\.$/, "").trim();
  }

  function consumeIllustration(parts, index) {
    const text = parts[index].trim();
    if (/\]/.test(text) && !text.endsWith(":")) return index + 1;
    let cursor = index + 1;
    let taken = 0;
    while (cursor < parts.length && taken < 4) {
      const next = parts[cursor];
      if (next.length >= 180 && !/illustration|copyright/i.test(next)) break;
      cursor += 1;
      taken += 1;
      if (/\]/.test(next) || /copyright/i.test(next)) break;
    }
    return cursor;
  }

  function shapeParagraphs(parts) {
    const out = [];
    let index = findBodyStart(parts);
    while (index < parts.length) {
      const text = parts[index];
      if (/^(?:original\s+)?transcriber(?:['’]s)?\s+notes?\b/i.test(text.trim())) break;
      if (isIllustrationLine(text)) {
        index = consumeIllustration(parts, index);
        continue;
      }
      if (isNoise(text)) {
        index += 1;
        continue;
      }
      const label = narrativeHeading(text);
      if (label) {
        const bare = text.trim().replace(/[.\]]+$/g, "");
        const previous = out[out.length - 1];
        if (previous?.kind === "heading" && isRoman(bare) && text.trim().length <= 10) {
          index += 1;
          continue;
        }
        out.push({ kind: "heading", text: displayHeading(text) });
      } else {
        out.push({ kind: "text", text });
      }
      index += 1;
    }
    return out;
  }

  function gutenbergBody(raw) {
    let text = String(raw || "").replace(/\r\n/g, "\n");
    const start = text.search(/\*\*\*\s*START OF/i);
    if (start >= 0) {
      const line = text.indexOf("\n", start);
      if (line >= 0) text = text.slice(line + 1);
    }
    const end = text.search(/\*\*\*\s*END OF/i);
    if (end >= 0) text = text.slice(0, end);
    return text.trim();
  }

  function htmlToText(html) {
    const doc = new DOMParser().parseFromString(html, "text/html");
    doc.querySelectorAll("script, style").forEach((node) => node.remove());
    return doc.body?.textContent || "";
  }

  function prepareBookText(item) {
    if (!item?.text) {
      state.bookText = { id: item?.id || "", status: "missing" };
      return;
    }
    if (bookTextCache.has(item.text)) {
      state.bookText = { id: item.id, status: "ready", key: item.text, paragraphs: bookTextCache.get(item.text) };
      return;
    }
    if (state.bookText?.id === item.id && (state.bookText.status === "loading" || state.bookText.status === "error")) return;
    state.bookText = { id: item.id, status: "loading", key: item.text, paragraphs: [] };
  }

  async function fetchBookText() {
    const job = state.bookText;
    if (!job || job.status !== "loading" || !job.key || bookTextFlight === job.key) return;
    bookTextFlight = job.key;
    try {
      const response = await fetch(`/api/book-text?url=${encodeURIComponent(job.key)}`);
      if (!response.ok) throw new Error(String(response.status));
      let raw = await response.text();
      if (/\.html?(?:\.images)?(?:$|\?)/i.test(job.key)) raw = htmlToText(raw);
      const paragraphs = shapeParagraphs(gutenbergBody(raw).split(/\n\s*\n/).map((part) => part.replace(/\s+/g, " ").trim()).filter(Boolean));
      if (!paragraphs.length) throw new Error("empty");
      bookTextCache.set(job.key, paragraphs);
      if (state.bookText?.key !== job.key) return;
      state.bookText = { id: job.id, status: "ready", key: job.key, paragraphs };
    } catch (error) {
      if (state.bookText?.key !== job.key) return;
      state.bookText = { id: job.id, status: "error", key: job.key, paragraphs: [] };
    } finally {
      if (bookTextFlight === job.key) bookTextFlight = "";
    }
    if (parse().read) {
      state.scroll = "keep";
      render();
    }
  }

  function chapterMarks() {
    return [...document.querySelectorAll(".leaf-page")].flatMap((page, index) => [...page.querySelectorAll(".reader-chapter")].map((heading) => ({
      title: heading.textContent.trim(),
      page: index
    }))).filter((item) => item.title);
  }

  function closeChapters() {
    if (overlay.querySelector("[data-chapters]")) overlay.innerHTML = "";
  }

  function openChapters() {
    if (overlay.querySelector("[data-chapters]")) {
      closeChapters();
      return;
    }
    const items = chapterMarks();
    const here = state.readerPage || 0;
    let current = -1;
    items.forEach((item, index) => {
      if (item.page <= here) current = index;
    });
    const list = items.length
      ? items.map((item, index) => `<button type="button" class="chapter-jump${index === current ? " on" : ""}" data-action="chapter-go" data-page="${item.page}">${esc(item.title)}</button>`).join("")
      : `<p class="empty">이 원서에서 나눌 장을 찾지 못했어요.</p>`;
    overlay.innerHTML = `<button type="button" class="backdrop" data-action="chapters-close" aria-label="닫기"></button><section class="sheet" data-chapters role="dialog" aria-modal="true" aria-label="목차"><div class="grab"></div><h3 class="chapter-sheet-title">목차</h3><div class="chapter-jumps">${list}</div></section>`;
    requestAnimationFrame(() => {
      const sheet = overlay.querySelector(".sheet");
      sheet?.classList.add("show");
      requestAnimationFrame(() => {
        const marked = overlay.querySelector(".chapter-jump.on");
        if (!sheet || !marked) return;
        const below = marked.offsetTop + marked.offsetHeight > sheet.scrollTop + sheet.clientHeight;
        const above = marked.offsetTop < sheet.scrollTop + 48;
        if (below || above) sheet.scrollTop = Math.max(0, marked.offsetTop - 64);
      });
    });
  }

  function rememberReader(id) {
    const key = String(id || "");
    if (state.readerBook !== key) {
      state.readerBook = key;
      state.readerPage = 0;
    }
  }

  function viewGutenbergRead(route) {
    const item = gutendexBook(route.id);
    const title = item?.title || "원서";
    const text = state.bookText?.id === route.id ? state.bookText : null;
    rememberReader(route.id);
    const header = `<header class="bar reader-bar">
        <button type="button" class="icon-btn" data-go="#/gutenberg/${route.id}" aria-label="뒤로">${icon("back")}</button>
        <h1>${esc(title)}</h1>
        <button type="button" class="icon-btn" data-action="chapters" aria-label="목차">${icon("menu")}</button>
      </header>`;
    if (item && text?.status === "ready") {
      const pages = text.paragraphs.map((part) => part.kind === "heading"
        ? `<h2 class="reader-chapter">${esc(part.text)}</h2>`
        : `<p class="passage">${esc(part.text)}</p>`).join("");
      return `${header}<div class="leaf-reader">
        <div class="leaf-frame"><div class="leaf-sheet" lang="en">${pages}</div></div>
        <div class="leaf-nav">
          <button type="button" class="leaf-btn" data-action="leaf" data-dir="-1" aria-label="앞장">&lt;</button>
          <span class="leaf-count"></span>
          <button type="button" class="leaf-btn" data-action="leaf" data-dir="1" aria-label="뒷장">&gt;</button>
        </div>
      </div>`;
    }
    const body = !item
      ? `<p class="empty">${state.gutendex?.status === "loading" ? "책을 불러오고 있어요." : "이 책을 찾지 못했어요."}</p>`
      : text?.status === "error"
        ? `<p class="empty">원문을 불러오지 못했어요.</p><button type="button" class="btn" data-action="book-retry" data-id="${esc(item.id)}">다시 읽기</button>`
        : text?.status === "missing"
          ? `<p class="empty">이 판본의 원문 주소가 없어요.</p>`
          : `<p class="empty">원문을 이 화면으로 불러오고 있어요.</p>`;
    return `${header}<div class="scroll read-scroll gutenberg-read">${body}</div>`;
  }

  function leafBlocks(frame) {
    const sheet = frame.querySelector(".leaf-sheet");
    if (sheet) return [...sheet.children];
    return [...frame.querySelectorAll(".leaf-page")].flatMap((page) => [...page.children]);
  }

  function splitPassage(block, innerH, probe) {
    if (block.classList.contains("reader-chapter")) return [block];
    const words = block.textContent.split(/(\s+)/);
    const pieces = [];
    let buf = "";
    const make = (value) => {
      const el = document.createElement("p");
      el.className = "passage";
      el.textContent = value.replace(/\s+/g, " ").trim();
      return el;
    };
    words.forEach((word) => {
      const next = buf + word;
      probe.replaceChildren(make(next));
      if (buf.trim() && probe.scrollHeight > innerH) {
        pieces.push(make(buf));
        buf = word;
      } else {
        buf = next;
      }
    });
    if (buf.trim()) pieces.push(make(buf));
    return pieces.length ? pieces : [block];
  }

  function layoutLeaves() {
    const frame = document.querySelector(".leaf-frame");
    if (!frame || leafLock) return;
    const width = frame.clientWidth;
    const height = frame.clientHeight;
    if (width < 40 || height < 40) return;
    const stamp = `${width}x${height}x${getComputedStyle(document.documentElement).getPropertyValue("--read-size").trim()}`;
    if (frame.dataset.box === stamp && frame.querySelector(".leaf-track")) {
      applyLeaf(false);
      return;
    }
    const blocks = leafBlocks(frame);
    if (!blocks.length) return;
    const innerW = width - 44;
    const innerH = height - 30;
    const probe = document.createElement("div");
    probe.className = "leaf-probe";
    probe.style.width = innerW + "px";
    document.body.appendChild(probe);
    leafLock = true;
    try {
      const pages = [];
      let pageNodes = [];
      const closePage = () => {
        if (pageNodes.length > 1 && pageNodes[pageNodes.length - 1].classList.contains("reader-chapter")) {
          const heading = pageNodes.pop();
          pages.push(pageNodes);
          pageNodes = [heading];
          probe.replaceChildren(heading);
          return;
        }
        pages.push(pageNodes);
        pageNodes = [];
        probe.replaceChildren();
      };
      blocks.forEach((block) => {
        probe.appendChild(block);
        if (probe.scrollHeight <= innerH) {
          pageNodes.push(block);
          return;
        }
        probe.removeChild(block);
        if (pageNodes.length) closePage();
        probe.appendChild(block);
        if (probe.scrollHeight <= innerH) {
          pageNodes.push(block);
          return;
        }
        probe.removeChild(block);
        if (pageNodes.length) {
          pages.push(pageNodes);
          pageNodes = [];
        }
        const pieces = splitPassage(block, innerH, probe);
        pieces.slice(0, -1).forEach((piece) => pages.push([piece]));
        const last = pieces[pieces.length - 1];
        probe.replaceChildren(last);
        pageNodes = [last];
      });
      if (pageNodes.length) pages.push(pageNodes);
      const track = document.createElement("div");
      track.className = "leaf-track";
      track.style.setProperty("--leaf-w", width + "px");
      pages.forEach((nodes) => {
        const page = document.createElement("div");
        page.className = "leaf-page";
        nodes.forEach((node) => page.appendChild(node));
        track.appendChild(page);
      });
      const holder = frame.querySelector(".leaf-sheet, .leaf-track");
      if (holder) holder.replaceWith(track);
      else frame.appendChild(track);
      frame.dataset.pages = String(Math.max(1, pages.length));
      frame.dataset.box = stamp;
      state.readerPage = Math.min(pages.length - 1, Math.max(0, state.readerPage || 0));
    } finally {
      probe.remove();
      leafLock = false;
    }
    applyLeaf(false);
    paintMarks();
  }

  function applyLeaf(animate) {
    const frame = document.querySelector(".leaf-frame");
    const track = document.querySelector(".leaf-track");
    if (!frame || !track) return;
    const pages = Number(frame.dataset.pages) || 1;
    const page = Math.min(pages - 1, Math.max(0, state.readerPage || 0));
    state.readerPage = page;
    const shift = -page * frame.clientWidth;
    const matrix = getComputedStyle(track).transform;
    const current = matrix && matrix !== "none" ? Number(matrix.split(",")[4]) || 0 : 0;
    const glide = animate && Math.abs(shift - current) > 0 && Math.abs(shift - current) <= frame.clientWidth + 1;
    track.style.transition = "none";
    track.style.transform = `translate3d(${glide ? current : shift}px, 0, 0)`;
    if (glide) {
      void track.getBoundingClientRect();
      const shiftValue = `translate3d(${shift}px, 0, 0)`;
      const token = ++leafTurn;
      track.style.transition = "transform .32s ease";
      track.style.transform = shiftValue;
      window.setTimeout(() => {
        if (token !== leafTurn || !track.isConnected) return;
        track.style.transition = "none";
        track.style.transform = shiftValue;
      }, 360);
    }
    const count = document.querySelector(".leaf-count");
    if (count) count.textContent = `${page + 1} / ${pages}`;
    const prev = document.querySelector(".leaf-btn[data-dir='-1']");
    const next = document.querySelector(".leaf-btn[data-dir='1']");
    if (prev) prev.disabled = page <= 0;
    if (next) next.disabled = page >= pages - 1;
  }

  function turnLeaf(dir) {
    const frame = document.querySelector(".leaf-frame");
    if (!frame) return;
    const pages = Number(frame.dataset.pages) || 1;
    const next = Math.min(pages - 1, Math.max(0, (state.readerPage || 0) + dir));
    if (next === state.readerPage) return;
    state.readerPage = next;
    hideInkPop();
    applyLeaf(true);
  }

  function mountLeaves() {
    const frame = document.querySelector(".leaf-frame");
    if (!leafObserver) leafObserver = new ResizeObserver(() => layoutLeaves());
    leafObserver.disconnect();
    if (!frame) return;
    leafObserver.observe(frame);
    layoutLeaves();
    if (document.fonts && document.fonts.status !== "loaded") {
      document.fonts.ready.then(() => {
        if (!frame.isConnected) return;
        delete frame.dataset.box;
        layoutLeaves();
      });
    }
  }

  let inkGesture = null;
  let swallowClick = false;

  function bookMarkList(id) {
    if (!user.marks) user.marks = {};
    if (!user.marks[id]) user.marks[id] = [];
    return user.marks[id];
  }

  function findMark(id) {
    return (user.marks?.[state.readerBook] || []).find((row) => row.id === id) || null;
  }

  function pointRange(x, y) {
    let node = null;
    let offset = 0;
    if (document.caretPositionFromPoint) {
      const pos = document.caretPositionFromPoint(x, y);
      if (!pos?.offsetNode) return null;
      node = pos.offsetNode;
      offset = pos.offset;
    } else if (document.caretRangeFromPoint) {
      const found = document.caretRangeFromPoint(x, y);
      if (!found) return null;
      node = found.startContainer;
      offset = found.startOffset;
    } else return null;
    if (node.nodeType === 1) {
      const child = node.childNodes[Math.min(offset, node.childNodes.length - 1)];
      if (!child || child.nodeType !== 3) return null;
      node = child;
      offset = offset >= node.parentNode.childNodes.length ? child.length : 0;
    }
    const host = node.parentElement;
    if (!host?.closest(".leaf-page .passage")) return null;
    const range = document.createRange();
    range.setStart(node, Math.max(0, Math.min(offset, node.length)));
    range.collapse(true);
    return range;
  }

  function pointRangeNear(x, y) {
    const spots = [[0, 0], [0, -10], [0, 10], [-8, 0], [8, 0], [0, -18], [0, 18]];
    for (let i = 0; i < spots.length; i += 1) {
      const found = pointRange(x + spots[i][0], y + spots[i][1]);
      if (found) return found;
    }
    return null;
  }

  function passageOf(range) {
    const node = range?.startContainer;
    if (!node) return null;
    const el = node.nodeType === 1 ? node : node.parentElement;
    return el?.closest(".passage") || null;
  }

  function orderedRange(anchor, current) {
    const passage = passageOf(anchor);
    if (!passage) return null;
    let end = current;
    if (!end || passageOf(end) !== passage) {
      end = document.createRange();
      end.selectNodeContents(passage);
      const node = current?.startContainer;
      const after = node && (passage.compareDocumentPosition(node) & Node.DOCUMENT_POSITION_FOLLOWING);
      end.collapse(!after);
    }
    const range = document.createRange();
    if (anchor.compareBoundaryPoints(Range.START_TO_START, end) <= 0) {
      range.setStart(anchor.startContainer, anchor.startOffset);
      range.setEnd(end.startContainer, end.startOffset);
    } else {
      range.setStart(end.startContainer, end.startOffset);
      range.setEnd(anchor.startContainer, anchor.startOffset);
    }
    return range;
  }

  function describeRange(anchor, current) {
    const range = orderedRange(anchor, current);
    const passage = range && passageOf(range);
    if (!range || !passage) return null;
    const quote = range.toString().replace(/\s+/g, " ").trim();
    if (quote.length < 2 || quote.length > 420) return null;
    const pre = document.createRange();
    pre.selectNodeContents(passage);
    pre.setEnd(range.startContainer, range.startOffset);
    return { quote, before: pre.toString().replace(/\s+/g, " ").slice(-40), range };
  }

  function paintInkRange(anchor, current) {
    const described = describeRange(anchor, current);
    const sel = window.getSelection();
    if (!sel) return;
    sel.removeAllRanges();
    if (described?.range) sel.addRange(described.range);
  }

  function cancelInk() {
    if (!inkGesture) return;
    inkGesture = null;
    document.querySelector(".leaf-frame")?.classList.remove("inking");
  }

  function onInkDown(event) {
    if (event.button !== 0) return;
    if (event.target.closest("button, a, textarea, input, .ink-pop, [data-chapters]")) return;
    const ink = event.target.closest(".ink");
    const passage = event.target.closest(".leaf-page .passage");
    if (!passage && !ink) return;
    event.preventDefault();
    const anchor = pointRangeNear(event.clientX, event.clientY);
    if (!anchor) {
      if (!ink?.dataset.mark) return;
      inkGesture = {
        id: event.pointerId,
        x: event.clientX,
        y: event.clientY,
        armed: false,
        mark: ink.dataset.mark
      };
      try { phone.setPointerCapture(event.pointerId); } catch (err) { /* 포인터를 붙잡지 못한 경우 */ }
      return;
    }
    inkGesture = {
      id: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      anchor,
      current: anchor,
      armed: false,
      mark: ink?.dataset.mark || ""
    };
    try { phone.setPointerCapture(event.pointerId); } catch (err) { /* 포인터를 붙잡지 못한 경우 */ }
  }

  function onInkMove(event) {
    if (!inkGesture || event.pointerId !== inkGesture.id || !inkGesture.anchor) return;
    const dx = event.clientX - inkGesture.x;
    const dy = event.clientY - inkGesture.y;
    if (!inkGesture.armed && dx * dx + dy * dy < 36) return;
    if (!inkGesture.armed) {
      inkGesture.armed = true;
      document.querySelector(".leaf-frame")?.classList.add("inking");
    }
    event.preventDefault();
    const current = pointRangeNear(event.clientX, event.clientY);
    if (!current) return;
    inkGesture.current = current;
    paintInkRange(inkGesture.anchor, current);
  }

  function onInkUp(event) {
    if (!inkGesture || event.pointerId !== inkGesture.id) return;
    const gesture = inkGesture;
    cancelInk();
    window.getSelection()?.removeAllRanges();
    if (gesture.mark && !gesture.armed) {
      showInkPop(gesture.mark);
      swallowClick = true;
      return;
    }
    if (!gesture.armed || !gesture.anchor) {
      const ink = document.elementFromPoint(event.clientX, event.clientY)?.closest?.(".ink");
      if (ink?.dataset.mark) showInkPop(ink.dataset.mark);
      return;
    }
    const current = pointRangeNear(event.clientX, event.clientY) || gesture.current || gesture.anchor;
    const described = describeRange(gesture.anchor, current);
    swallowClick = true;
    if (!described) {
      const ink = document.elementFromPoint(event.clientX, event.clientY)?.closest?.(".ink");
      if (ink?.dataset.mark) showInkPop(ink.dataset.mark);
      return;
    }
    const list = bookMarkList(state.readerBook);
    const remove = new Set(list.filter((row) => selectionClearsMark(row, described)).map((row) => row.id));
    if (remove.size) {
      list.filter((row) => !remove.has(row.id) && dragCoversMark(row, described.quote)).forEach((row) => remove.add(row.id));
      for (let i = list.length - 1; i >= 0; i -= 1) {
        if (remove.has(list[i].id)) list.splice(i, 1);
      }
      save();
      hideInkPop();
      paintMarks();
      return;
    }
    const mark = { id: uid(), quote: described.quote, before: described.before, comment: "", color: "yellow", ts: Date.now() };
    list.push(mark);
    save();
    paintMarks();
    showInkPop(mark.id);
  }

  function normQuote(value) {
    return String(value || "").replace(/\s+/g, " ").trim();
  }

  function longestShared(a, b) {
    if (!a || !b) return 0;
    if (a.includes(b)) return b.length;
    if (b.includes(a)) return a.length;
    let best = 0;
    const row = new Uint16Array(b.length + 1);
    for (let i = 0; i < a.length; i += 1) {
      for (let j = b.length - 1; j >= 0; j -= 1) {
        if (a.charCodeAt(i) === b.charCodeAt(j)) {
          const next = row[j] + 1;
          row[j + 1] = next;
          if (next > best) best = next;
        } else row[j + 1] = 0;
      }
    }
    return best;
  }

  function paintedPieces(markId) {
    return [...document.querySelectorAll(`.ink[data-mark="${markId}"]`)]
      .map((el) => normQuote(el.textContent))
      .filter(Boolean);
  }

  function dragMatchesText(markText, quote) {
    const saved = normQuote(markText);
    const next = normQuote(quote);
    if (!saved || !next) return false;
    if (saved === next) return true;
    const shared = longestShared(saved, next);
    if (shared < 8) return false;
    return shared / next.length >= 0.55 && shared / saved.length >= 0.55;
  }

  function dragCoversText(markText, quote) {
    const saved = normQuote(markText);
    const next = normQuote(quote);
    if (saved.length < 8 || !next) return false;
    return longestShared(saved, next) / saved.length >= 0.7;
  }

  function textNodeOverlap(range, node) {
    if (!node?.length || !range.intersectsNode(node)) return 0;
    const nodeRange = document.createRange();
    nodeRange.selectNodeContents(node);
    let start = 0;
    let end = node.length;
    if (range.compareBoundaryPoints(Range.START_TO_START, nodeRange) > 0) {
      start = range.startContainer === node ? range.startOffset : node.length;
    }
    if (range.compareBoundaryPoints(Range.END_TO_END, nodeRange) < 0) {
      end = range.endContainer === node ? range.endOffset : 0;
    }
    return Math.max(0, end - start);
  }

  function paintedMostlyInside(range, markId, quoteLength) {
    if (!range) return false;
    let total = 0;
    let hit = 0;
    document.querySelectorAll(`.ink[data-mark="${markId}"]`).forEach((span) => {
      const walker = document.createTreeWalker(span, NodeFilter.SHOW_TEXT);
      while (walker.nextNode()) {
        const node = walker.currentNode;
        total += node.length;
        hit += textNodeOverlap(range, node);
      }
    });
    if (total < 2 || hit / total < 0.65) return false;
    return quoteLength <= total * 2.6;
  }

  function selectionClearsMark(mark, described) {
    const quote = described?.quote || "";
    if (dragMatchesText(mark?.quote, quote)) return true;
    const pieces = paintedPieces(mark?.id);
    if (pieces.some((text) => dragMatchesText(text, quote))) return true;
    const joined = normQuote(pieces.join(" "));
    if (joined && dragMatchesText(joined, quote)) return true;
    return paintedMostlyInside(described?.range, mark?.id, quote.length);
  }

  function dragCoversMark(mark, quote) {
    if (dragCoversText(mark?.quote, quote)) return true;
    const pieces = paintedPieces(mark?.id);
    if (pieces.some((text) => dragCoversText(text, quote))) return true;
    return dragCoversText(pieces.join(" "), quote);
  }

  function textOffsetRange(passage, start, end) {
    const walker = document.createTreeWalker(passage, NodeFilter.SHOW_TEXT);
    let seen = 0;
    let startNode = null;
    let startOff = 0;
    let endNode = null;
    let endOff = 0;
    while (walker.nextNode()) {
      const node = walker.currentNode;
      const next = seen + node.length;
      if (!startNode && start >= seen && start <= next) {
        startNode = node;
        startOff = start - seen;
      }
      if (end >= seen && end <= next) {
        endNode = node;
        endOff = end - seen;
        break;
      }
      seen = next;
    }
    if (!startNode || !endNode) return null;
    const range = document.createRange();
    range.setStart(startNode, startOff);
    range.setEnd(endNode, endOff);
    return range;
  }

  function wrapRange(range, markId, color) {
    const root = range.commonAncestorContainer;
    const scope = root.nodeType === 1 ? root : root.parentElement;
    if (!scope) return;
    const walker = document.createTreeWalker(scope, NodeFilter.SHOW_TEXT);
    const nodes = [];
    while (walker.nextNode()) {
      const node = walker.currentNode;
      if (!node.parentElement?.closest(".passage")) continue;
      if (range.intersectsNode(node) && node.textContent) nodes.push(node);
    }
    if (!nodes.length) return;
    const endNode = nodes[nodes.length - 1];
    if (endNode === range.endContainer && range.endOffset < endNode.length) endNode.splitText(range.endOffset);
    let startNode = nodes[0];
    if (startNode === range.startContainer && range.startOffset > 0) {
      startNode = startNode.splitText(range.startOffset);
      nodes[0] = startNode;
    }
    nodes.forEach((node) => {
      if (!node.parentNode || node.parentElement?.closest(".ink")) return;
      const span = document.createElement("span");
      span.className = "ink";
      span.dataset.mark = markId;
      span.dataset.color = color || "yellow";
      node.parentNode.insertBefore(span, node);
      span.appendChild(node);
    });
  }

  function markHits(text, mark) {
    const hits = [];
    const quote = mark.quote;
    let from = 0;
    while (quote && from < text.length) {
      const at = text.indexOf(quote, from);
      if (at < 0) break;
      const lead = text.slice(Math.max(0, at - (mark.before || "").length), at).replace(/\s+/g, " ");
      const before = mark.before || "";
      if (!before || before.endsWith(lead) || lead.endsWith(before)) hits.push([at, at + quote.length]);
      from = at + Math.max(1, quote.length);
    }
    if (hits.length) return hits;
    if (quote.length > 24 && text.length > 24 && quote.includes(text)) return [[0, text.length]];
    return [];
  }

  function paintMarks() {
    const frame = document.querySelector(".leaf-frame");
    if (!frame) return;
    frame.querySelectorAll(".ink").forEach((span) => {
      span.replaceWith(document.createTextNode(span.textContent));
    });
    frame.querySelectorAll(".passage").forEach((passage) => passage.normalize());
    const marks = user.marks?.[state.readerBook] || [];
    marks.forEach((mark) => {
      frame.querySelectorAll(".leaf-page .passage").forEach((passage) => {
        const flat = passage.textContent.replace(/\s+/g, " ");
        markHits(flat, mark).forEach(([start, end]) => {
          const range = textOffsetRange(passage, start, end);
          if (range) wrapRange(range, mark.id, mark.color || "yellow");
        });
      });
    });
  }

  function ensureInkPop() {
    let pop = document.querySelector(".ink-pop");
    if (pop) return pop;
    const host = document.querySelector(".leaf-reader");
    if (!host) return null;
    pop = document.createElement("div");
    pop.className = "ink-pop";
    pop.hidden = true;
    pop.innerHTML = `<div class="ink-colors">
        <button type="button" class="ink-swatch" data-action="mark-color" data-color="yellow" aria-label="파스텔 옐로우"></button>
        <button type="button" class="ink-swatch" data-action="mark-color" data-color="pink" aria-label="파스텔 핑크"></button>
        <button type="button" class="ink-swatch" data-action="mark-color" data-color="sky" aria-label="파스텔 스카이블루"></button>
        <button type="button" class="ink-swatch" data-action="mark-color" data-color="green" aria-label="파스텔 그린"></button>
        <button type="button" class="ink-swatch" data-action="mark-color" data-color="purple" aria-label="파스텔 퍼플"></button>
      </div>
      <div class="ink-actions">
        <button type="button" class="ink-note" data-action="mark-comment">코멘트 추가</button>
        <button type="button" class="ink-note ink-cite" data-action="mark-cite">토론 인용</button>
      </div>
      <p class="ink-comment" hidden></p>
      <div class="ink-form" hidden>
        <textarea maxlength="280" placeholder="이 형광펜에 코멘트를 남겨 보세요"></textarea>
        <div class="ink-form-actions">
          <button type="button" class="ink-note" data-action="mark-save">남기기</button>
          <button type="button" class="ink-note ink-cite" data-action="mark-share">코멘트 공유</button>
        </div>
      </div>`;
    host.appendChild(pop);
    return pop;
  }

  function hideInkPop() {
    const pop = document.querySelector(".ink-pop");
    if (pop) pop.hidden = true;
  }

  function placeInkPop(id) {
    const pop = ensureInkPop();
    const pages = [...document.querySelectorAll(".leaf-page")];
    const page = pages[state.readerPage];
    const spans = page ? [...page.querySelectorAll(`.ink[data-mark="${id}"]`)] : [];
    if (!pop || !spans.length) {
      if (pop) pop.hidden = true;
      return;
    }
    pop.hidden = false;
    const host = pop.parentElement.getBoundingClientRect();
    const rect = spans[spans.length - 1].getBoundingClientRect();
    const width = pop.offsetWidth || 180;
    const height = pop.offsetHeight || 88;
    const left = Math.max(8, Math.min(rect.left - host.left, host.width - width - 8));
    let top = rect.bottom - host.top + 12;
    const above = top + height > host.height - 8;
    if (above) top = Math.max(8, rect.top - host.top - height - 12);
    pop.classList.toggle("above", above);
    const tail = Math.max(16, Math.min(rect.left - host.left - left + 14, width - 24));
    pop.style.setProperty("--tail", tail + "px");
    pop.style.left = left + "px";
    pop.style.top = top + "px";
  }

  function showInkPop(id) {
    const mark = findMark(id);
    const pop = ensureInkPop();
    if (!mark || !pop) return;
    pop.dataset.mark = id;
    const commentBtn = pop.querySelector("[data-action='mark-comment']");
    if (commentBtn) commentBtn.textContent = "코멘트 추가";
    const note = pop.querySelector(".ink-comment");
    const form = pop.querySelector(".ink-form");
    const actions = pop.querySelector(".ink-actions");
    note.hidden = !mark.comment;
    note.textContent = mark.comment || "";
    form.hidden = true;
    if (actions) actions.hidden = false;
    const color = mark.color || "yellow";
    pop.querySelectorAll(".ink-swatch").forEach((swatch) => {
      swatch.classList.toggle("on", swatch.dataset.color === color);
    });
    placeInkPop(id);
  }

  function readingList() {
    const ids = Object.keys(user.read);
    const opened = ids.map(book).filter(Boolean);
    if (opened.length) return opened;
    return [book("pride"), book("jane")];
  }

  function viewBook(route) {
    if (redirectSalonBook(route.id)) return `<div class="scroll"><p class="empty">원서로 이동하고 있어요.</p></div>`;
    return missing();
  }

  function viewRead(route) {
    if (redirectSalonBook(route.id, true)) return `<div class="scroll"><p class="empty">원서로 이동하고 있어요.</p></div>`;
    return missing();
  }

  function viewTranslate(route) {
    const found = findPassage(route.sid);
    if (found && redirectSalonBook(found.book.id)) return `<div class="scroll"><p class="empty">원서로 이동하고 있어요.</p></div>`;
    return missing();
  }

  function transCard(row) {
    const who = person(row.author);
    const mine = row.author === "me";
    return `<article class="trans-card">
      <div class="trans-top"><div class="who">${avatar(who)} ${esc(who.name)}${row.style ? `<span class="tag">${esc(row.style)}</span>` : ""}${mine ? `<span class="tag">내 번역</span>` : ""}</div>
        <button type="button" class="like ${user.likes[row.id] ? "on" : ""}" data-action="like" data-id="${row.id}">공감 ${likeCount(row)}</button>
      </div>
      <p>${esc(row.text)}</p>
    </article>`;
  }

  function foldTalk(text) {
    return String(text || "").toLowerCase().replace(/\s+/g, "");
  }

  function talkFindText(item) {
    const twin = salonTwin(item);
    const known = {
      "2701": "모비딕 모비 딕",
      "1513": "로미오와 줄리엣 로미오",
      "100": "셰익스피어 전집",
      "43": "지킬 박사와 하이드 지킬 하이드",
      "2641": "전망 좋은 방",
      "145": "미들마치",
      "1727": "오디세이아 오디세이"
    }[String(item?.id || "")];
    return foldTalk([item?.title, item?.author, twin?.title, twin?.titleEn, twin?.author, known].filter(Boolean).join(" "));
  }

  function talkClubRows() {
    return allClubs().map((item) => {
      const novel = book(item.bookId);
      const log = messages(`club:${item.id}`);
      const last = [...log].reverse().find((row) => row.type !== "system") || log[log.length - 1];
      const find = foldTalk([item.name, item.intro, item.code, clubTitle(item.bookId), novel?.title, novel?.titleEn, novel?.author].filter(Boolean).join(" "));
      return { item, member: isMember(item), last, find };
    }).sort((a, b) => {
      if (a.member !== b.member) return a.member ? -1 : 1;
      return (b.last?.ts || 0) - (a.last?.ts || 0);
    });
  }

  function talkClubCard(row, q) {
    const { item, member, last, find } = row;
    const novel = book(item.bookId);
    const bookName = novel?.title || clubTitle(item.bookId);
    const who = last && last.type !== "system" ? person(last.author) : null;
    const preview = member
      ? `${who ? esc(who.name) + " · " : ""}${esc(last ? last.text : "아직 이야기가 없어요.")}`
      : `<span class="lock">${icon("lock")} 입장 코드 <span class="code">${esc(item.code)}</span></span>`;
    return `<button type="button" class="list-card" data-go="#/club/${item.id}" data-talk="${esc(find)}" data-talk-kind="club"${q && !find.includes(q) ? " hidden" : ""}>
      <b>${esc(item.name)}</b>
      <p class="by" style="margin-top:6px">${esc(bookName)}${member ? "" : " · 비공개"}</p>
      <p class="by">${preview}</p>
    </button>`;
  }

  function viewTalk() {
    const scope = state.talkScope === "club" ? "club" : "public";
    const books = state.gutendex?.status === "ready" ? state.gutendex.books : [];
    const q = foldTalk(state.talkQuery);
    const rows = books.map((item) => {
      const room = discussionRoom(item);
      const log = messages(room.roomId);
      const last = log[log.length - 1];
      const who = last ? person(last.author) : null;
      const preview = last ? last.text : "아직 이야기가 없어요.";
      return { item, last, who, preview, count: log.length, find: talkFindText(item) };
    }).sort((a, b) => (b.last?.ts || 0) - (a.last?.ts || 0));
    const clubs = talkClubRows();
    const publicShown = rows.filter((row) => !q || row.find.includes(q));
    const clubShown = clubs.filter((row) => !q || row.find.includes(q));
    const body = rows.length
      ? rows.map(({ item, last, who, preview, count, find }) => `<button type="button" class="list-card" data-go="#/gutenberg/${item.id}" data-talk="${esc(find)}" data-talk-kind="public"${q && !find.includes(q) ? " hidden" : ""}>
          <b>${esc(item.title)}</b>
          <p class="by" style="margin-top:6px">${who ? esc(who.name) + " · " : ""}${esc(preview)}</p>
          <p class="by">${count}개의 말${last ? ` · ${fmt(last.ts)}` : ""}</p>
        </button>`).join("")
      : `<p class="empty">${state.gutendex?.status === "error" ? "원서를 불러오지 못했어요." : "원서를 불러오고 있어요."}</p>`;
    const showEmpty = scope === "club"
      ? Boolean(q && clubs.length && !clubShown.length)
      : Boolean(q && rows.length && !publicShown.length);
    return `<div class="scroll"><div class="page talk-page">
      <h1 class="page-title" style="font-size:30px">토론</h1>
      <label class="search talk-search">${icon("search")}<input id="talkq" placeholder="책 제목으로 토론방 찾기" value="${esc(state.talkQuery || "")}" aria-label="토론방 검색"></label>
      <div class="seg talk-scope" role="tablist" aria-label="토론방 종류">
        <button type="button" role="tab" id="talkPublicTab" aria-controls="talkPublic" aria-selected="${scope === "public"}" class="${scope === "public" ? "on" : ""}" data-action="talk-scope" data-id="public">공개</button>
        <button type="button" role="tab" id="talkClubTab" aria-controls="talkClubs" aria-selected="${scope === "club"}" class="${scope === "club" ? "on" : ""}" data-action="talk-scope" data-id="club">북클럽</button>
      </div>
      <div id="talkPublic" role="tabpanel" aria-labelledby="talkPublicTab"${scope === "club" ? " hidden" : ""}>${body}</div>
      <div id="talkClubs" role="tabpanel" aria-labelledby="talkClubTab"${scope === "public" ? " hidden" : ""}>
        <p class="talk-note">초대 코드가 있어야 들어갈 수 있는 비공개 토론방이에요.</p>
        <form id="joinForm" class="talk-join">
          <input id="code" placeholder="초대 코드" autocomplete="off" aria-label="초대 코드">
          <button class="btn" type="submit">입장</button>
        </form>
        ${clubs.map((row) => talkClubCard(row, q)).join("")}
        <button type="button" class="btn ghost block" data-go="#/clubs/new">새 북클럽 만들기</button>
      </div>
      <p id="talkEmpty" class="empty"${showEmpty ? "" : " hidden"}>찾는 토론방이 없어요.</p>
    </div></div>`;
  }

  function viewThread(route) {
    if (redirectSalonBook(route.id)) return `<div class="scroll"><p class="empty">원서로 이동하고 있어요.</p></div>`;
    return missing();
  }

  function threadShell({ title, sub, back, roomId, prompts, saved }) {
    return `<header class="bar"><button type="button" class="icon-btn" data-go="${back}" aria-label="뒤로">${icon("back")}</button><div class="grow"><h1>${esc(title)}</h1><p>${esc(sub)}</p></div></header>
      <div class="scroll">${talkLog(roomId)}</div>
      ${prompts ? `<div class="prompts">${prompts.map((text) => `<button type="button" class="prompt" data-action="prompt" data-text="${esc(text)}">${esc(text)}</button>`).join("")}</div>` : ""}
      <form class="composer" id="chatForm" data-room="${roomId}">
        <textarea id="composer" rows="1" maxlength="500" placeholder="이 장면에서 느낀 것을 남겨 보세요">${esc(saved || "")}</textarea>
        <button class="round" type="submit" aria-label="보내기">${icon("send")}</button>
      </form>`;
  }

  function asShare(row) {
    if (!row || row.type === "system") return null;
    if (row.type === "share" && row.quote) return { quote: row.quote, comment: row.text, author: row.author, ts: row.ts };
    const matched = String(row.text || "").match(/^“([\s\S]+?)”\n([\s\S]+)$/);
    if (!matched) return null;
    return { quote: matched[1], comment: matched[2], author: row.author, ts: row.ts };
  }

  function shareCard(row) {
    const who = person(row.author);
    return `<article class="share-card">
      <p class="share-quote" lang="en">“${esc(row.quote)}”</p>
      <p class="share-comment">${esc(row.comment)}</p>
      <p class="by">${esc(who.name)} · ${fmt(row.ts)}</p>
    </article>`;
  }

  function talkLog(roomId) {
    const rows = messages(roomId);
    const shares = rows.map(asShare).filter(Boolean).sort((a, b) => b.ts - a.ts);
    const chat = rows.filter((row) => !asShare(row));
    const board = shares.length ? `<div class="share-board">${shares.map(shareCard).join("")}</div>` : "";
    const waiting = state.typing === roomId ? `<p class="typing">누군가 답을 고르는 중…</p>` : "";
    const vacant = !shares.length && !chat.length && !waiting ? `<p class="empty">아직 이 책의 이야기가 없어요.</p>` : "";
    return `${board}<div class="chat" id="chatlog">${chat.map(bubble).join("")}${vacant}${waiting}</div>`;
  }

  function bubble(row) {
    if (row.type === "system") return `<p class="system">${esc(row.text)}</p>`;
    const who = person(row.author);
    const mine = row.author === "me";
    return `<div class="bubble ${mine ? "mine" : ""}"><p class="who">${esc(who.name)}</p><div class="msg">${esc(row.text)}<span class="time">${fmt(row.ts)}</span></div></div>`;
  }

  function viewClubs() {
    const mine = allClubs().filter(isMember);
    const locked = allClubs().filter((item) => !isMember(item));
    return `<div class="scroll"><div class="page">
      <h1 class="page-title" style="font-size:30px">북클럽</h1>
      <p class="subhead">초대 코드가 있는 사람만 들어오는 비공개 모임</p>
      <div class="banner">책과 진도, 대화가 모임 안에만 남아요. 체험용 코드는 잠긴 카드에 적혀 있습니다. 내가 만든 모임과 남긴 말은 이 브라우저에 저장돼요.</div>
      <form id="joinForm" class="field">
        <label for="code">초대 코드로 들어가기</label>
        <div class="cta-row">
          <input id="code" class="input" style="flex:1;border:1px solid var(--line);border-radius:14px;padding:12px" placeholder="ELIZA-1813" autocomplete="off">
          <button class="btn" type="submit">참여</button>
        </div>
      </form>
      <button type="button" class="btn dark block" data-go="#/clubs/new">새 북클럽 만들기</button>
      <h2 class="section-label">참여 중</h2>
      ${mine.length ? mine.map(clubCard).join("") : `<p class="empty">아직 참여 중인 클럽이 없어요.</p>`}
      <h2 class="section-label">코드가 있어야 해요</h2>
      ${locked.map(clubCard).join("")}
    </div></div>`;
  }

  function clubTitle(bookId) {
    const remote = gutendexBook(salonGutenbergId(bookId) || bookId);
    if (remote?.title) return remote.title;
    const novel = book(bookId);
    return novel?.titleEn || novel?.title || "";
  }

  function clubCard(item) {
    const member = isMember(item);
    return `<button type="button" class="club-card" data-go="#/club/${item.id}">
      <span class="lock">${icon("lock")} ${member ? "참여 중" : "비공개"}</span>
      <h3 style="margin:6px 0 2px">${esc(item.name)}</h3>
      <p class="by">${esc(clubTitle(item.bookId))} · ${esc(item.intro)}</p>
      <div class="members">${item.members.slice(0, 5).map((id) => avatar(person(id))).join("")}${member ? avatar(person("me")) : ""}</div>
      ${member ? "" : `<p class="by">체험 코드 <span class="code">${esc(item.code)}</span></p>`}
    </button>`;
  }

  function viewClub(route) {
    const item = club(route.id);
    if (!item) return missing();
    const novel = book(item.bookId);
    if (!isMember(item)) {
      return `<header class="bar"><button type="button" class="icon-btn" data-action="talk-clubs" aria-label="뒤로">${icon("back")}</button><h1>비공개</h1></header>
        <div class="scroll"><div class="detail">
          <div class="kicker">프라이빗 북클럽</div>
          <h2>${esc(item.name)}</h2>
          <p class="blurb">${esc(item.intro)}</p>
          <p class="by">함께 읽는 책 · ${esc(clubTitle(item.bookId))}</p>
          <form id="joinForm" class="field" style="margin-top:16px">
            <label for="code">초대 코드</label>
            <input id="code" placeholder="${esc(item.code)}" autocomplete="off">
            <button class="btn block" style="margin-top:8px" type="submit">코드로 들어가기</button>
          </form>
          <p class="note">체험이라면 <span class="code">${esc(item.code)}</span> 를 입력해 보세요.</p>
        </div></div>`;
    }
    const chapter = novel?.chapters?.find((row) => row.no === item.chapter) || novel?.chapters?.[0];
    const roomId = `club:${item.id}`;
    const members = item.members.map(person);
    members.push(person("me"));
    const saved = grabComposer(roomId);
    return `<header class="bar"><button type="button" class="icon-btn" data-action="talk-clubs" aria-label="뒤로">${icon("back")}</button><div class="grow"><h1>${esc(item.name)}</h1><p>비공개 · ${members.length}명</p></div></header>
      <div class="scroll">
        <div class="detail" style="padding-bottom:8px">
          <div class="banner">${esc(item.intro)}${novel && chapter ? `<br>이번 진도 · ${esc(novel.title)} ${esc(chapter.label)} ${esc(chapter.title)}` : ""}</div>
          <div class="cta-row">
            <button type="button" class="btn small" data-go="${gutenbergHref(novel?.id || item.bookId, true)}">이번 장면 읽기</button>
            <button type="button" class="btn ghost small" data-action="copy" data-text="${esc(item.code)}">코드 ${esc(item.code)}</button>
          </div>
          <div class="members" style="margin-top:12px">${members.map((p) => avatar(p, `title="${esc(p.name)}"`)).join("")}</div>
          <button type="button" class="btn ghost small" data-action="leave" data-id="${item.id}">${state.leaving === item.id ? "정말 나갈까요?" : "클럽 나가기"}</button>
        </div>
        <div class="chat">${messages(roomId).map(bubble).join("")}${state.typing === roomId ? `<p class="typing">클럽에서 답을 고르는 중…</p>` : ""}</div>
      </div>
      ${item.prompts ? `<div class="prompts">${item.prompts.map((text) => `<button type="button" class="prompt" data-action="prompt" data-text="${esc(text)}">${esc(text)}</button>`).join("")}</div>` : ""}
      <form class="composer" id="chatForm" data-room="${roomId}"><textarea id="composer" maxlength="500" placeholder="클럽 안에만 남는 이야기">${esc(saved || "")}</textarea><button class="round" type="submit" aria-label="보내기">${icon("send")}</button></form>`;
  }

  function viewNewClub() {
    const books = state.gutendex?.status === "ready" ? state.gutendex.books : [];
    const options = books.map((item) => `<option value="${item.id}">${esc(item.title)}</option>`).join("");
    return `<header class="bar"><button type="button" class="icon-btn" data-action="talk-clubs" aria-label="뒤로">${icon("back")}</button><h1>새 북클럽</h1></header>
      <div class="scroll"><form id="clubForm" class="detail">
        <p class="by">만든 뒤에는 초대 코드가 생겨요. 코드를 아는 사람만 들어옵니다.</p>
        <div class="field"><label for="cname">모임 이름</label><input id="cname" maxlength="24" placeholder="목요일 밤의 제인" required></div>
        <div class="field"><label for="cbook">함께 읽을 책</label>${options ? `<select id="cbook">${options}</select>` : `<p class="empty">원서를 불러오고 있어요.</p>`}</div>
        <div class="field"><label for="cintro">한 줄 소개</label><input id="cintro" maxlength="80" placeholder="한 장면씩, 번역을 나란히 놓고"></div>
        <button class="btn block" type="submit">만들고 코드 받기</button>
      </form></div>`;
  }

  function viewMe() {
    const countTr = user.translations.length;
    const countMsg = user.messages.filter((row) => row.author === "me").length;
    return `<div class="scroll"><div class="page">
      <h1 class="page-title" style="font-size:30px">나의 살롱</h1>
      <div class="me-head" style="margin-top:16px">${avatar(person("me"))}<div><b>${esc(user.nickname)}</b><p class="by">이 브라우저에 저장된 독서</p></div></div>
      <div class="stat-row">
        <div class="stat"><b>${countTr}</b><span>번역</span></div>
        <div class="stat"><b>${countMsg}</b><span>토론</span></div>
        <div class="stat"><b>${(user.columns || []).length}</b><span>칼럼</span></div>
      </div>
      <form id="nickForm" class="field"><label for="nick">이름 바꾸기</label>
        <div class="cta-row"><input id="nick" maxlength="12" value="${esc(user.nickname)}"><button class="btn" type="submit">저장</button></div>
      </form>
      <h2 class="section-label">설정</h2>
      <div class="theme-pick" role="group" aria-label="화면 모드">
        <button type="button" class="theme-opt ${user.theme === "dark" ? "" : "on"}" data-action="theme" data-id="light" aria-pressed="${user.theme === "dark" ? "false" : "true"}">
          <span class="swatch light"></span><b>라이트</b><span class="theme-name">아이보리</span>
        </button>
        <button type="button" class="theme-opt ${user.theme === "dark" ? "on" : ""}" data-action="theme" data-id="dark" aria-pressed="${user.theme === "dark" ? "true" : "false"}">
          <span class="swatch dark"></span><b>다크</b><span class="theme-name">네이비</span>
        </button>
      </div>
      <h2 class="section-label">펼쳐 둔 책</h2>
      ${Object.keys(user.read).some((id) => !salonGutenbergId(id)) ? Object.keys(user.read).map((id) => {
        if (salonGutenbergId(id)) return "";
        const item = book(id);
        if (!item) return "";
        const chapter = user.progress[id]?.chapter || user.read[id][0];
        return `<button type="button" class="list-card" data-go="#/read/${id}/${chapter}"><b>${esc(item.title)}</b><p class="by">${user.read[id].length} / ${item.chapters.length} 장면</p></button>`;
      }).join("") : `<p class="empty">아직 펼친 책이 없어요.</p>`}
      <h2 class="section-label">내가 올린 번역</h2>
      ${user.translations.length ? user.translations.slice().reverse().map((row) => {
        const found = findPassage(row.sentenceId);
        const href = found ? gutenbergHref(found.book.id) : "#/library";
        const title = found ? (found.book.titleEn || found.book.title) : "번역";
        return `<button type="button" class="list-card" data-go="${href}"><b>${esc(title)}</b><p class="by">${esc(row.text)}</p></button>`;
      }).join("") : `<p class="empty">아직 올린 번역이 없어요.</p>`}
    </div></div>`;
  }

  function viewAlerts() {
    return `<header class="bar"><button type="button" class="icon-btn" data-action="back" aria-label="뒤로">${icon("back")}</button><h1>알림</h1></header>
      <div class="scroll"><div class="detail">
        ${user.notifs.length ? user.notifs.map((row) => `<button type="button" class="alert-card" data-go="${row.href}"><b>${esc(row.text)}</b><p class="by">${fmt(row.ts)}</p></button>`).join("") : `<p class="empty">새 알림이 없어요.</p>`}
      </div></div>`;
  }

  function missing() {
    return `<div class="scroll"><p class="empty">그 페이지를 찾지 못했어요.</p><button type="button" class="btn" data-go="#/">홈으로</button></div>`;
  }

  function view(route) {
    if (route.name === "home") return viewHome();
    if (route.name === "library") return viewLibrary();
    if (route.name === "book") return viewBook(route);
    if (route.name === "read") return viewRead(route);
    if (route.name === "translate") return viewTranslate(route);
    if (route.name === "talk") return viewTalk();
    if (route.name === "thread") return viewThread(route);
    if (route.name === "club") return viewClub(route);
    if (route.name === "newclub") return viewNewClub();
    if (route.name === "columns") return viewColumns();
    if (route.name === "newcolumn") return viewNewColumn();
    if (route.name === "column") return viewColumn(route);
    if (route.name === "me") return viewMe();
    if (route.name === "alerts") return viewAlerts();
    if (route.name === "check") return viewCheck();
    if (route.name === "quest") return viewQuest();
    if (route.name === "words") return viewWords();
    if (route.name === "challenge") return viewChallenge();
    if (route.name === "gutenberg") return route.read ? viewGutenbergRead(route) : viewGutenberg(route);
    return viewHome();
  }

  function tabs(route) {
    const items = [
      ["home", "#/", "홈", "home"],
      ["library", "#/library", "서재", "book"],
      ["talk", "#/talk", "토론", "chat"],
      ["columns", "#/columns", "칼럼", "column"],
      ["me", "#/me", "나의 살롱", "user"]
    ];
    const current = route.name === "column" || route.name === "newcolumn" ? "columns" : route.name;
    return items.map(([name, hash, label, glyph]) => `<button type="button" class="${name === "talk" ? "tab-talk " : ""}${current === name ? "on" : ""}" data-go="${hash}" ${current === name ? 'aria-current="page"' : ""}>${icon(glyph)}<span>${label}</span></button>`).join("");
  }

  function overlayHtml() {
    if (!user.ready) {
      return `<div class="backdrop"></div><form class="modal" id="welcomeForm">
        <div class="kicker">클래식 살롱</div>
        <h2>원서로 대화가 시작되는 곳</h2>
        <p>저작권이 끝난 영어 고전을 읽고, 단어를 누르고, 문장을 번역한 뒤 다른 독자와 토론해요.</p>
        <div class="field"><label for="welcome-name">살롱에서 쓸 이름</label><input id="welcome-name" maxlength="12" placeholder="예: 하늘" required></div>
        <button class="btn block" type="submit">들어가기</button>
      </form>`;
    }
    let html = "";
    if (state.panel === "menu") {
      html += `<aside class="drawer" aria-label="메뉴">
          <div class="menu-top">
            <button type="button" class="icon-btn" data-action="close" aria-label="메뉴 닫기">${icon("menu")}</button>
            <h2>메뉴</h2>
          </div>
          <a href="#/me">나의 살롱</a>
          <a href="#/alerts">알림</a>
          <button type="button" class="link" data-action="about">이 살롱에 대하여</button>
        </aside>`;
    }
    if (state.sheet?.type === "about") {
      html += sheetWrap(`<h3 style="font-family:var(--serif);font-size:24px">안내</h3>
        <p class="blurb">수록된 작품은 저작권이 만료된 고전뿐이고, 본문은 Project Gutenberg 공개 판본입니다.</p>
        <p class="blurb">미리 들어 있는 독자의 말과 번역, 칼럼 댓글은 체험용 예시예요. 내가 남긴 번역, 토론, 칼럼은 이 브라우저에만 저장되고 서버로 전송되지 않습니다.</p>
        <button type="button" class="btn block" data-action="close">알겠어요</button>`);
    }
    if (state.sheet?.type === "dict") html += dictSheet(state.sheet);
    return html;
  }

  function sheetWrap(inner) {
    return `<button type="button" class="backdrop" data-action="close" aria-label="닫기"></button><section class="sheet" role="dialog" aria-modal="true">${inner}</section>`;
  }

  function dictionaryBase() {
    return String(window.SALON_CONFIG?.dictionaryApiUrl || "").replace(/\/$/, "");
  }

  function collectKorean(data) {
    const words = [];
    const seen = new Set();
    const visit = (senses) => {
      (senses || []).forEach((sense) => {
        (sense.translations || []).forEach((item) => {
          if (item?.language?.code !== "ko") return;
          const text = String(item.word || "").trim();
          if (!text || seen.has(text)) return;
          seen.add(text);
          words.push(text);
        });
        visit(sense.subsenses);
      });
    };
    (data?.entries || []).forEach((entry) => visit(entry.senses));
    return words;
  }

  function safeSourceUrl(url) {
    try {
      const parsed = new URL(url);
      if (parsed.protocol !== "https:") return "";
      if (parsed.hostname === "en.wiktionary.org" || parsed.hostname === "freedictionaryapi.com") return parsed.href;
    } catch (error) {
      return "";
    }
    return "";
  }

  function koreanBlock(sheet) {
    if (sheet.koStatus === "loading") return `<p class="def ko-wait">한국어 뜻을 찾고 있어요.</p>`;
    if (sheet.koStatus === "error") return `<p class="def ko-wait">뜻을 불러오지 못했어요. 잠시 후 다시 눌러 주세요.</p>`;
    if (!sheet.koWords?.length) return `<p class="def">한국어 뜻을 찾을 수 없습니다</p>`;
    const source = safeSourceUrl(sheet.sourceUrl);
    const credit = source
      ? `<p class="credit">출처 <a href="${esc(source)}" target="_blank" rel="noopener noreferrer">Wiktionary</a> · <a href="https://freedictionaryapi.com/" target="_blank" rel="noopener noreferrer">FreeDictionaryAPI</a></p>`
      : `<p class="credit">출처 <a href="https://freedictionaryapi.com/" target="_blank" rel="noopener noreferrer">FreeDictionaryAPI</a></p>`;
    return `<p class="pos">한국어</p><p class="def">${esc(sheet.koWords.join(" · "))}</p>${credit}`;
  }

  function dictSheet(sheet) {
    const found = findPassage(sheet.sid);
    const sentence = found ? plain(found.passage.text) : "";
    const local = localDefine(sheet.word, sentence);
    const body = local
      ? `<p class="pos">${esc(local.pos)}</p><p class="def">${esc(local.ko)}</p>`
      : `<p class="def">이 문장에서는 따로 풀지 않는 단어예요.</p>`;
    const sample = sentence ? `<p class="sample" lang="en">${markWord(sentence, sheet.word)}</p>` : "";
    return sheetWrap(`<div class="grab"></div><h3>${esc(sheet.word)}</h3>${body}
      <div class="dict-ko">${koreanBlock(sheet)}</div>
      ${sample}
      <div class="cta-row">
        <button type="button" class="btn small" data-action="translate" data-sid="${sheet.sid}">이 문장 번역</button>
        <button type="button" class="btn ghost small" data-action="ask-word" data-word="${esc(sheet.word)}" data-sid="${sheet.sid}">토론에 물어보기</button>
      </div>`);
  }

  function markWord(sentence, word) {
    const safe = esc(sentence);
    const token = esc(word).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    return safe.replace(new RegExp(token, "i"), (m) => `<mark>${m}</mark>`);
  }

  function grabComposer(roomId) {
    return state.drafts[roomId] || "";
  }

  function render() {
    const composer = document.getElementById("composer");
    const routeNow = parse();
    const roomNow = composer?.form?.dataset.room;
    if (composer && roomNow) state.drafts[roomNow] = composer.value;
    const sc = document.querySelector(".scroll");
    if (sc) lastScroll = sc.scrollTop;
    const route = routeNow;
    const key = [route.name, route.id || "", route.chapter || "", route.sid || "", route.read ? "read" : ""].join("|");
    if (route.name === "alerts") user.notifs.forEach((row) => { row.read = true; });
    applyTheme();
    document.documentElement.style.setProperty("--read-size", user.fontSize + "px");
    if (route.name === "home" || route.name === "library" || route.name === "gutenberg" || route.name === "talk" || route.name === "newcolumn" || route.name === "newclub") prepareGutendex();
    if (route.read) {
      const reading = gutendexBook(route.id);
      if (reading) prepareBookText(reading);
    }
    const typingId = document.activeElement?.id;
    const typingSearch = typingId === "q" || typingId === "talkq";
    const typingCaret = typingSearch ? document.activeElement.selectionStart : null;
    phone.dataset.page = route.name;
    screen.innerHTML = view(route);
    if (typingSearch) {
      const input = document.getElementById(typingId);
      if (input) {
        input.focus();
        const pos = typingCaret ?? input.value.length;
        input.setSelectionRange(pos, pos);
      }
    }
    tabbar.innerHTML = tabs(route);
    tabbar.hidden = !TAB.has(route.name);
    const wasMenuOpen = phone.classList.contains("menu-open");
    const closingDrawer = wasMenuOpen && state.panel !== "menu" && !state.sheet
      ? overlay.querySelector(".drawer")
      : null;
    overlay.innerHTML = overlayHtml();
    if (closingDrawer) overlay.appendChild(closingDrawer);
    const drawer = overlay.querySelector(".drawer");
    const sc2 = document.querySelector(".scroll");
    if (sc2) {
      if (state.scroll === "bottom") sc2.scrollTop = sc2.scrollHeight;
      else if (key === lastKey) sc2.scrollTop = lastScroll;
    }
    state.scroll = "";
    lastKey = key;
    const titles = { home: "홈", library: "서재", talk: "토론", columns: "칼럼", newcolumn: "칼럼 쓰기", club: "북클럽", newclub: "새 북클럽", me: "나의 살롱", alerts: "알림", check: "출석체크", quest: "퀘스트", words: "단어학습", challenge: "번역도전", column: "칼럼", gutenberg: "원서" };
    document.title = `${titles[route.name] || "읽기"} · 클래식 살롱`;
    if (state.panel === "menu" && drawer) {
      menuCloseToken += 1;
      phone.style.setProperty("--menu-w", drawer.offsetWidth + "px");
      requestAnimationFrame(() => {
        document.querySelector(".sheet")?.classList.add("show");
        phone.classList.add("menu-open");
      });
    } else {
      phone.classList.remove("menu-open");
      if (wasMenuOpen && drawer) {
        const token = ++menuCloseToken;
        const finish = (event) => {
          if (event?.propertyName && event.propertyName !== "transform") return;
          screen.removeEventListener("transitionend", finish);
          if (token !== menuCloseToken) return;
          menuCloseToken += 1;
          if (drawer.isConnected) drawer.remove();
          if (state.panel !== "menu") phone.style.removeProperty("--menu-w");
        };
        screen.addEventListener("transitionend", finish);
        setTimeout(() => finish(), 420);
      } else if (state.panel !== "menu") {
        phone.style.removeProperty("--menu-w");
      }
      requestAnimationFrame(() => {
        document.querySelector(".sheet")?.classList.add("show");
      });
    }
    save();
    mountBanner();
    mountColumn();
    if (route.name === "home" || route.name === "library" || route.name === "gutenberg" || route.name === "talk" || route.name === "newclub") fetchGutendex();
    if (route.name === "library") fetchGutendexSearch();
    if (route.read) fetchBookText();
    mountLeaves();
  }

  function showKorean(word, token, result) {
    if (token !== dictToken) return;
    if (state.sheet?.type !== "dict" || state.sheet.word !== word) return;
    state.sheet.koStatus = result.error ? "error" : "ready";
    state.sheet.koWords = result.ko || [];
    state.sheet.sourceUrl = result.sourceUrl || "";
    state.scroll = "keep";
    render();
  }

  async function fetchKorean(word, token) {
    const base = dictionaryBase();
    const key = word.toLowerCase();
    if (!base) {
      showKorean(word, token, { error: true });
      return;
    }
    try {
      const response = await fetch(`${base}/en/${encodeURIComponent(key)}?translations=true`);
      if (token !== dictToken) return;
      if (response.status === 404) {
        const empty = { ko: [], sourceUrl: "" };
        dictCache.set(key, empty);
        showKorean(word, token, empty);
        return;
      }
      if (!response.ok) throw new Error(String(response.status));
      const data = await response.json();
      const entry = { ko: collectKorean(data), sourceUrl: data.source?.url || "" };
      dictCache.set(key, entry);
      showKorean(word, token, entry);
    } catch (error) {
      showKorean(word, token, { error: true });
    }
  }

  function openDict(word, sid) {
    const found = findPassage(sid);
    const sentence = found ? plain(found.passage.text) : "";
    if (!localDefine(word, sentence)) return;
    const token = ++dictToken;
    const key = word.toLowerCase();
    const cached = dictCache.get(key);
    state.sheet = {
      type: "dict",
      word,
      sid,
      koStatus: cached ? "ready" : "loading",
      koWords: cached?.ko || [],
      sourceUrl: cached?.sourceUrl || ""
    };
    state.scroll = "keep";
    render();
    if (!cached) fetchKorean(word, token);
  }

  function sendChat(roomId, text) {
    const clean = text.trim();
    if (!clean) return;
    const box = document.getElementById("composer");
    if (box) box.value = "";
    user.messages.push({ id: uid(), roomId, author: "me", ts: Date.now(), text: clean });
    state.drafts[roomId] = "";
    const clubRoom = roomId.startsWith("club:");
    const gutenbergId = roomId.startsWith("gutenberg:") ? roomId.slice("gutenberg:".length) : "";
    const bookId = clubRoom ? club(roomId.slice(5))?.bookId : (gutenbergId || roomId.slice(5));
    const pool = clubRoom ? S.replies.club : (S.replies[bookId] || S.replies.open);
    const authors = Object.keys(S.people);
    const author = authors[Math.floor(Math.random() * authors.length)];
    const reply = pool[Math.floor(Math.random() * pool.length)];
    state.typing = roomId;
    state.scroll = "bottom";
    save();
    render();
    setTimeout(() => {
      user.messages.push({ id: uid(), roomId, author, ts: Date.now(), text: reply });
      user.notifs.unshift({
        id: uid(),
        text: `${person(author).name} 님이 답을 남겼어요.`,
        href: clubRoom ? `#/club/${roomId.slice(5)}` : (gutenbergId ? `#/gutenberg/${gutenbergId}` : `#/talk/${bookId}`),
        ts: Date.now(),
        read: parse().name === (clubRoom ? "club" : "thread")
      });
      state.typing = null;
      state.scroll = "bottom";
      save();
      render();
    }, 850);
  }

  function joinByCode(code) {
    const found = allClubs().find((item) => item.code.toLowerCase() === code.trim().toLowerCase());
    if (!found) { toast("초대 코드를 다시 확인해 주세요."); return; }
    if (!user.memberships.includes(found.id)) {
      user.memberships.push(found.id);
      user.messages.push({ id: uid(), roomId: `club:${found.id}`, author: "me", type: "system", ts: Date.now(), text: `${user.nickname} 님이 들어왔어요.` });
    }
    save();
    toast("북클럽에 들어왔어요.");
    go(`#/club/${found.id}`);
  }

  function onClick(event) {
    if (swallowClick) {
      swallowClick = false;
      return;
    }
    const ink = event.target.closest(".ink");
    if (ink?.dataset.mark) {
      showInkPop(ink.dataset.mark);
      return;
    }
    if (!event.target.closest(".ink-pop")) hideInkPop();
    if (state.panel === "menu" && !event.target.closest(".drawer") && !event.target.closest("[data-action='menu']")) {
      state.panel = null;
      if (!event.target.closest("[data-go], [data-action], a")) {
        state.scroll = "keep";
        render();
        return;
      }
    }
    const link = event.target.closest("[data-go]");
    if (link) {
      event.preventDefault();
      const dest = link.dataset.go || "";
      const here = location.hash || "#/";
      if (/^#\/gutenberg\/[^/]+$/.test(dest) && (here === "#/" || here.startsWith("#/library"))) {
        state.gutendexBack = here.startsWith("#/library") ? "#/library" : "#/";
      }
      go(dest);
      return;
    }
    const btn = event.target.closest("[data-action]");
    if (!btn) return;
    const action = btn.dataset.action;
    if (action === "menu") {
      state.panel = state.panel === "menu" ? null : "menu";
      state.scroll = "keep";
      render();
    }
    else if (action === "chapters") openChapters();
    else if (action === "chapters-close") closeChapters();
    else if (action === "chapter-go") {
      state.readerPage = Number(btn.dataset.page) || 0;
      closeChapters();
      hideInkPop();
      applyLeaf(true);
    }
    else if (action === "close") { state.panel = null; state.sheet = null; state.scroll = "keep"; render(); }
    else if (action === "alerts") go("#/alerts");
    else if (action === "challenge-write") {
      state.challengeOpen = true;
      state.scroll = "keep";
      render();
      requestAnimationFrame(() => document.getElementById("tr")?.focus());
    }
    else if (action === "check-in") {
      if (!Array.isArray(user.attendance)) user.attendance = [];
      const key = dateKey(new Date());
      if (!user.attendance.includes(key)) user.attendance.push(key);
      state.scroll = "keep";
      save();
      render();
    }
    else if (action === "about") { state.panel = null; state.sheet = { type: "about" }; state.scroll = "keep"; render(); }
    else if (action === "back") history.length > 1 ? history.back() : go("#/");
    else if (action === "home-filter") { state.homeFilter = btn.dataset.id; render(); }
    else if (action === "shelf") { state.shelf = btn.dataset.id; render(); }
    else if (action === "talk-scope") {
      const next = btn.dataset.id === "club" ? "club" : "public";
      const current = state.talkScope === "club" ? "club" : "public";
      if (current === next) return;
      state.talkScope = next;
      state.scroll = "keep";
      render();
    } else if (action === "talk-clubs") {
      state.talkScope = "club";
      go("#/talk");
    }
    else if (action === "define") openDict(btn.dataset.word, btn.dataset.sid);
    else if (action === "gutendex-retry") {
      if (state.query.trim().length >= 2 && parse().name === "library") {
        state.gutendexSearch = null;
        gutendexSearchToken += 1;
        fetchGutendexSearch();
      } else {
        state.gutendex = null;
        gutendexFlight = false;
        state.scroll = "keep";
        render();
      }
    }
    else if (action === "leaf") turnLeaf(Number(btn.dataset.dir) || 0);
    else if (action === "mark-color") {
      const pop = btn.closest(".ink-pop");
      const mark = findMark(pop?.dataset.mark);
      const color = btn.dataset.color;
      if (!mark || !color) return;
      mark.color = color;
      save();
      paintMarks();
      showInkPop(mark.id);
    } else if (action === "mark-comment") {
      const pop = btn.closest(".ink-pop");
      const mark = findMark(pop?.dataset.mark);
      if (!pop || !mark) return;
      pop.querySelector(".ink-form").hidden = false;
      pop.querySelector(".ink-actions").hidden = true;
      const box = pop.querySelector("textarea");
      box.value = mark.comment || "";
      placeInkPop(mark.id);
      box.focus();
    } else if (action === "mark-save") {
      const pop = btn.closest(".ink-pop");
      const mark = findMark(pop?.dataset.mark);
      const text = pop?.querySelector("textarea")?.value.trim() || "";
      if (!mark) return;
      if (!text) { toast("코멘트를 적어 주세요."); return; }
      mark.comment = text;
      save();
      showInkPop(mark.id);
    } else if (action === "mark-share") {
      const pop = btn.closest(".ink-pop");
      const mark = findMark(pop?.dataset.mark);
      const text = pop?.querySelector("textarea")?.value.trim() || "";
      if (!mark) return;
      if (!text) { toast("공유할 코멘트를 적어 주세요."); return; }
      mark.comment = text;
      save();
      const quote = mark.quote.length > 180 ? `${mark.quote.slice(0, 180).trim()}…` : mark.quote;
      const room = discussionRoom(gutendexBook(state.readerBook));
      if (room) {
        user.messages.push({
          id: uid(),
          roomId: room.roomId,
          author: "me",
          ts: Date.now(),
          type: "share",
          quote,
          text
        });
        save();
        go(room.href);
        return;
      }
      shareComment(`“${quote}”\n${text}`, gutendexBook(state.readerBook)?.title || "원서");
    } else if (action === "mark-cite") {
      const mark = findMark(btn.closest(".ink-pop")?.dataset.mark);
      const room = discussionRoom(gutendexBook(state.readerBook));
      if (!mark || !room) { toast("이 책의 토론을 열 수 없어요."); return; }
      const quote = mark.quote.length > 280 ? `${mark.quote.slice(0, 280).trim()}…` : mark.quote;
      state.drafts[room.roomId] = `“${quote}”\n이 문장, 어떻게 읽으셨나요?`;
      go(room.href);
    }
    else if (action === "book-retry") {
      const item = gutendexBook(btn.dataset.id);
      if (item?.text) bookTextCache.delete(item.text);
      state.bookText = null;
      bookTextFlight = "";
      state.scroll = "keep";
      render();
    }
    else if (action === "translate") {
      const found = findPassage(btn.dataset.sid);
      if (found) go(gutenbergHref(found.book.id, true));
    }
    else if (action === "mode") { user.readMode = btn.dataset.id; state.scroll = "keep"; save(); render(); }
    else if (action === "theme") {
      user.theme = btn.dataset.id === "dark" ? "dark" : "light";
      applyTheme();
      state.scroll = "keep";
      save();
      render();
    }
    else if (action === "hint") { state.hint[btn.dataset.sid] = !state.hint[btn.dataset.sid]; state.scroll = "keep"; render(); }
    else if (action === "like") {
      user.likes[btn.dataset.id] = !user.likes[btn.dataset.id];
      state.scroll = "keep";
      save();
      render();
    } else if (action === "prompt") {
      const box = document.getElementById("composer");
      if (box) { box.value = btn.dataset.text; box.focus(); }
    } else if (action === "ask" || action === "ask-word") {
      const found = findPassage(btn.dataset.sid);
      if (!found) return;
      const lead = action === "ask-word"
        ? `“${plain(found.passage.text)}”\n‘${btn.dataset.word}’, 이 문맥에서는 어떻게 읽히나요?`
        : `“${plain(found.passage.text)}”\n이 문장, 어떻게 번역하셨어요?`;
      state.drafts[`book:${found.book.id}`] = lead;
      go(gutenbergHref(found.book.id));
    } else if (action === "copy") {
      const text = btn.dataset.text;
      if (navigator.clipboard?.writeText) navigator.clipboard.writeText(text).then(() => toast("초대 코드를 복사했어요")).catch(() => toast(text));
      else toast(text);
    } else if (action === "leave") {
      const id = btn.dataset.id;
      if (state.leaving !== id) { state.leaving = id; state.scroll = "keep"; render(); return; }
      user.memberships = user.memberships.filter((item) => item !== id);
      user.clubs = user.clubs.filter((item) => item.id !== id);
      state.leaving = null;
      save();
      toast("북클럽에서 나왔어요.");
      state.talkScope = "club";
      go("#/talk");
    }
  }

  function shareComment(text, title) {
    if (navigator.share) {
      navigator.share({ title, text }).catch((err) => {
        if (err?.name === "AbortError") return;
        copyComment(text);
      });
      return;
    }
    copyComment(text);
  }

  function copyComment(text) {
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(text).then(() => toast("코멘트를 복사했어요.")).catch(() => toast(text));
      return;
    }
    toast(text);
  }

  function onSubmit(event) {
    event.preventDefault();
    const form = event.target;
    if (form.id === "welcomeForm") {
      const name = form.querySelector("input").value.trim();
      if (!name) return;
      user.nickname = name.slice(0, 12);
      user.ready = true;
      save();
      render();
      return;
    }
    if (form.id === "nickForm") {
      const name = form.querySelector("input").value.trim();
      if (!name) return;
      user.nickname = name.slice(0, 12);
      save();
      toast("이름을 바꿨어요.");
      render();
      return;
    }
    if (form.id === "trForm") {
      const text = form.querySelector("textarea").value.trim();
      if (!text) { toast("번역을 한 줄이라도 적어 주세요."); return; }
      const sid = form.dataset.sid;
      const prev = user.translations.find((row) => row.sentenceId === sid);
      if (prev) prev.text = text;
      else user.translations.push({ id: uid(), sentenceId: sid, author: "me", style: "내 번역", likes: 0, text, ts: Date.now() });
      save();
      toast(prev ? "번역을 고쳤어요." : "번역을 올렸어요. 다른 독자의 글과 나란히 보여요.");
      state.scroll = "keep";
      render();
      return;
    }
    if (form.id === "chatForm") {
      sendChat(form.dataset.room, form.querySelector("textarea").value);
      return;
    }
    if (form.id === "columnForm") {
      const title = document.getElementById("coltitle").value.trim();
      const body = document.getElementById("colbody").value.trim();
      const bookId = document.getElementById("colbook")?.value || "";
      const novel = gutendexBook(bookId);
      if (!novel) { toast("칼럼을 쓸 책을 골라 주세요."); return; }
      if (!title || !body) { toast("제목과 본문을 적어 주세요."); return; }
      if (!user.columns) user.columns = [];
      const created = { id: uid(), title: title.slice(0, 48), body: body.slice(0, 1200), bookId, bookTitle: novel.title, author: "me", ts: Date.now(), comments: [] };
      user.columns.unshift(created);
      save();
      toast("칼럼을 올렸어요.");
      go(`#/column/${created.id}`);
      return;
    }
    if (form.id === "columnComment") {
      const text = form.querySelector("textarea").value.trim();
      if (!text) { toast("댓글을 적어 주세요."); return; }
      if (!user.columnComments) user.columnComments = [];
      user.columnComments.push({ id: uid(), columnId: form.dataset.id, author: "me", text: text.slice(0, 280), ts: Date.now() });
      save();
      toast("댓글을 남겼어요.");
      state.scroll = "keep";
      render();
      return;
    }
    if (form.id === "joinForm") {
      joinByCode(form.querySelector("input").value);
      return;
    }
    if (form.id === "clubForm") {
      const name = document.getElementById("cname").value.trim();
      const bookId = document.getElementById("cbook").value;
      const intro = document.getElementById("cintro").value.trim() || "같이 읽고 같이 번역하는 비공개 모임.";
      if (!name) { toast("모임 이름을 적어 주세요."); return; }
      const novel = gutendexBook(bookId);
      if (!novel) { toast("함께 읽을 원서를 골라 주세요."); return; }
      const created = {
        id: "c" + uid(),
        name: name.slice(0, 24),
        bookId,
        chapter: 1,
        intro: intro.slice(0, 80),
        code: `${(novel.title.split(/\s+/)[0] || "SALON").replace(/[^A-Za-z]/g, "").toUpperCase().slice(0, 8)}-${uid().slice(0, 4).toUpperCase()}`,
        host: "me",
        members: [],
        prompts: ["이번 장면에서 제일 막힌 문장은 어디예요?"]
      };
      user.clubs.push(created);
      user.memberships.push(created.id);
      user.messages.push({ id: uid(), roomId: `club:${created.id}`, type: "system", author: "me", ts: Date.now(), text: `${user.nickname} 님이 북클럽을 열었어요. 초대 코드는 ${created.code} 입니다.` });
      save();
      toast("북클럽을 만들었어요.");
      go(`#/club/${created.id}`);
    }
  }

  function onInput(event) {
    if (event.target.id === "talkq") {
      state.talkQuery = event.target.value;
      const q = foldTalk(state.talkQuery);
      const kind = state.talkScope === "club" ? "club" : "public";
      let shown = 0;
      let cards = 0;
      document.querySelectorAll("[data-talk]").forEach((el) => {
        if (el.dataset.talkKind !== kind) return;
        cards += 1;
        const ok = !q || String(el.dataset.talk || "").includes(q);
        el.hidden = !ok;
        if (ok) shown += 1;
      });
      const empty = document.getElementById("talkEmpty");
      if (empty) empty.hidden = !q || shown !== 0 || !cards;
      return;
    }
    if (event.target.id === "q") {
      state.query = event.target.value;
      const q = state.query.trim().toLowerCase();
      let shown = 0;
      document.querySelectorAll("[data-find]").forEach((el) => {
        const ok = !q || el.dataset.find.toLowerCase().includes(q);
        el.hidden = !ok;
        if (ok) shown += 1;
      });
      document.querySelectorAll(".bay").forEach((bay) => {
        const books = [...bay.querySelectorAll("[data-find]")];
        bay.hidden = q ? books.every((el) => el.hidden) : false;
      });
      const empty = document.getElementById("emptySearch");
      if (empty) empty.hidden = q ? shown !== 0 : true;
      if (parse().name === "library") {
        clearTimeout(gutendexSearchTimer);
        gutendexSearchTimer = setTimeout(() => { fetchGutendexSearch(); }, 350);
      }
    }
    if (event.target.id === "fontRange") {
      user.fontSize = Number(event.target.value);
      document.documentElement.style.setProperty("--read-size", user.fontSize + "px");
      const label = document.getElementById("fontVal");
      if (label) label.textContent = user.fontSize;
      save();
    }
  }

  phone.addEventListener("click", onClick);
  phone.addEventListener("submit", onSubmit);
  phone.addEventListener("input", onInput);
  phone.addEventListener("pointerdown", onInkDown);
  phone.addEventListener("pointermove", onInkMove, { passive: false });
  phone.addEventListener("pointerup", onInkUp);
  phone.addEventListener("pointercancel", cancelInk);
  phone.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      const pop = document.querySelector(".ink-pop");
      if (pop && !pop.hidden) { hideInkPop(); return; }
      if (overlay.querySelector("[data-chapters]")) { closeChapters(); return; }
      state.sheet = null;
      state.panel = null;
      state.scroll = "keep";
      render();
    }
    if ((event.key === "ArrowLeft" || event.key === "ArrowRight") && document.querySelector(".leaf-frame") && !overlay.querySelector("[data-chapters]")) {
      event.preventDefault();
      turnLeaf(event.key === "ArrowRight" ? 1 : -1);
    }
    if (event.key === "Enter" && event.target.id === "composer" && !event.shiftKey) {
      event.preventDefault();
      event.target.form?.requestSubmit();
    }
  });
  window.addEventListener("hashchange", () => { state.sheet = null; state.panel = null; render(); });
  if (!location.hash) location.hash = "#/";
  else render();
})();
