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
    if (id === "me") return { id: "me", name: user.nickname || "나", color: "#e85d45" };
    return { ...(S.people[id] || { name: "독자", color: "#8d8494" }), id };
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
    if (a === "profile" && b) return { name: "profile", id: b };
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
    const picture = `<img src="${esc(bookCoverUrl(item.id, item.titleEn || item.title, item.authorEn || item.author))}" alt="">`;
    return `<div class="cover ${variant}" style="--a:#243056;--b:#101828;--fg:#fff">${picture}</div>`;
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
    const picture = item.cover ? `<img src="${esc(bookCoverUrl(item.id, item.title, item.author, item.cover))}" alt="">` : "";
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
    const item = gutendexBook(gid);
    const src = bookCoverUrl(gid, item?.title || "", item?.author || "");
    return `<div class="cover banner-book"><img src="${esc(src)}" alt=""></div>`;
  }

  function homeTabs() {
    const tabs = [
      ["#/check", "출석체크"],
      ["#/quest", "퀘스트"],
      ["#/words", "단어학습"],
      ["#/challenge", "인용문장"]
    ];
    return `<nav class="home-tabs" aria-label="학습">${tabs.map(([href, label]) => `<button type="button" data-go="${href}">${label}</button>`).join("")}</nav>`;
  }

  function dateKey(date) {
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${date.getFullYear()}-${month}-${day}`;
  }

  function attendanceStats(dates, now = new Date()) {
    const today = dateKey(now);
    const ordinal = (key) => Date.parse(`${key}T00:00:00Z`) / 86400000;
    const keys = [...new Set(Array.isArray(dates) ? dates : [])].filter((key) => {
      if (typeof key !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(key) || key > today) return false;
      const stamp = ordinal(key);
      return Number.isFinite(stamp) && new Date(stamp * 86400000).toISOString().slice(0, 10) === key;
    }).sort();
    let run = 0;
    let earned = 0;
    let previous = null;
    keys.forEach((key) => {
      const day = ordinal(key);
      run = previous !== null && day === previous + 1 ? run + 1 : 1;
      if (run % 7 === 0) earned++;
      previous = day;
    });
    const checked = keys.includes(today);
    const streak = previous !== null && previous >= ordinal(today) - 1 ? run : 0;
    const progress = checked && streak % 7 === 0 ? 7 : streak % 7;
    return { level: 1 + earned, streak, progress, checked, nextDay: progress + 1 };
  }

  function checkIn(now = new Date()) {
    const before = attendanceStats(user.attendance, now);
    if (before.checked) return false;
    if (!Array.isArray(user.attendance)) user.attendance = [];
    user.attendance.push(dateKey(now));
    const after = attendanceStats(user.attendance, now);
    user.level = after.level;
    save();
    return { ...after, leveledUp: after.level > before.level };
  }

  function viewCheck() {
    const attendance = attendanceStats(user.attendance);
    const positions = [[1, 1], [2, 1], [3, 1], [3, 2], [2, 2], [1, 2], [1, 3]];
    return `<header class="bar"><button type="button" class="icon-btn" data-action="back" aria-label="뒤로">${icon("back")}</button><h1>출석체크</h1></header>
      <div class="scroll"><div class="page attendance-page">
        <div class="attendance-level"><span>나의 독서 레벨</span><b>Lv. ${attendance.level}</b></div>
        <h2>매일 살롱에 들러요.<br>7일 연속이면 레벨 업!</h2>
        <p class="attendance-intro">작은 출석이 쌓여 독서 습관이 돼요.</p>
        <div class="attendance-board" aria-label="7일 연속 출석 현황">
          <svg class="attendance-path" viewBox="0 0 300 318" preserveAspectRatio="none" aria-hidden="true"><path d="M50 45 H250 Q290 45 290 100 Q290 155 250 155 H50 V265" fill="none" stroke="currentColor" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/></svg>
          ${positions.map(([column, row], index) => {
            const day = index + 1;
            const done = day <= attendance.progress;
            const active = !attendance.checked && day === attendance.nextDay;
            return `<div class="attendance-step ${done ? "done" : ""} ${active ? "active" : ""}" style="grid-column:${column};grid-row:${row}"><button type="button" class="attendance-stamp" data-action="check-in" ${active ? "" : "disabled"} aria-label="${day}일차 ${done ? "출석 완료" : active ? "오늘 출석하기" : "출석 예정"}">${done ? `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12 4 4 10-10" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/></svg>` : icon(day === 7 ? "book" : "heart")}${day === 7 ? `<span class="attendance-reward">LEVEL UP</span>` : ""}</button><span>${active ? "오늘 · " : ""}${day}일차</span></div>`;
          }).join("")}
          <div class="attendance-goal"><span>7일 연속 달성 보상</span><b>Lv. ${attendance.checked && attendance.progress === 7 ? attendance.level : attendance.level + 1}</b></div>
        </div>
        <div class="attendance-summary" aria-live="polite">${attendance.checked && attendance.progress === 7 ? `<b>7일 연속 출석 달성! Lv. ${attendance.level}로 레벨 업했어요.</b><span>내일부터 새로운 7일을 시작해요.</span>` : `<b>${attendance.streak ? `${attendance.streak}일 연속 출석 중` : "오늘부터 첫 출석을 시작해요"}</b><span>${attendance.checked ? "오늘도 출석 완료! 내일 또 만나요." : `이번 7일 도전의 ${attendance.nextDay}일차를 채워 보세요.`}</span>`}</div>
        <button type="button" class="btn block attendance-submit" data-action="check-in" ${attendance.checked ? "disabled" : ""}>${attendance.checked ? "오늘 출석 완료" : "출석하기"}</button>
      </div></div>`;
  }

  function viewQuest() {
    const today = dateKey(new Date());
    const month = state.questMonth || today.slice(0, 7);
    const [year, monthNumber] = month.split("-").map(Number);
    const first = new Date(year, monthNumber - 1, 1);
    const offset = (first.getDay() + 6) % 7;
    const count = new Date(year, monthNumber, 0).getDate();
    const selected = state.questDate || today;
    const history = user.readingHistory || {};
    const daysRead = Object.keys(history).filter((key) => key.startsWith(month) && history[key].length).length;
    const cells = Array.from({ length: Math.ceil((offset + count) / 7) * 7 }, (_, index) => {
      const day = index - offset + 1;
      if (day < 1 || day > count) return `<div class="reading-calendar-day blank" aria-hidden="true"></div>`;
      const key = `${month}-${String(day).padStart(2, "0")}`;
      const books = history[key] || [];
      const item = books[0];
      return `<button type="button" class="reading-calendar-day ${key === today ? "is-today" : ""} ${key === selected ? "selected" : ""}" data-action="calendar-day" data-date="${key}" aria-label="${monthNumber}월 ${day}일, 읽은 책 ${books.length}권" aria-pressed="${key === selected}"><span class="calendar-date">${day}</span>${item ? `<span class="calendar-cover">${item.cover ? `<img src="${esc(bookCoverUrl(item.id, item.title, item.author, item.cover))}" alt="${esc(item.title)}" loading="lazy">` : `<span class="calendar-cover-fallback">${esc(item.title)}</span>`}</span>${books.length > 1 ? `<span class="calendar-more">+${books.length - 1}</span>` : ""}` : ""}</button>`;
    }).join("");
    const selectedBooks = history[selected] || [];
    return `<header class="bar"><button type="button" class="icon-btn" data-action="back" aria-label="뒤로">${icon("back")}</button><h1>퀘스트</h1></header>
      <div class="scroll"><div class="page reading-calendar-page">
        <h2 class="reading-calendar-title">독서 달력</h2>
        <p class="reading-calendar-intro">${daysRead ? `이번 달에는 ${daysRead}일, 책과 함께했어요.` : "책을 읽으면 오늘의 달력에 표지가 남아요."}</p>
        <div class="reading-calendar-toolbar"><h3>${year}. ${String(monthNumber).padStart(2, "0")}.</h3><div><button type="button" class="icon-btn" data-action="calendar-month" data-dir="-1" aria-label="이전 달">${icon("back")}</button><button type="button" class="icon-btn calendar-next" data-action="calendar-month" data-dir="1" aria-label="다음 달">${icon("back")}</button></div></div>
        <div class="reading-calendar" aria-label="${year}년 ${monthNumber}월 독서 달력"><div class="reading-calendar-weekdays">${["월", "화", "수", "목", "금", "토", "일"].map((day) => `<span>${day}</span>`).join("")}</div><div class="reading-calendar-grid">${cells}</div></div>
        <section class="calendar-detail" aria-label="선택한 날짜의 독서 기록"><h3>${Number(selected.slice(5, 7))}월 ${Number(selected.slice(8))}일의 독서</h3>${selectedBooks.length ? selectedBooks.map((item) => `<button type="button" class="calendar-book" data-go="#/gutenberg/${esc(item.id)}/read">${item.cover ? `<img src="${esc(bookCoverUrl(item.id, item.title, item.author, item.cover))}" alt="">` : ""}<span><b>${esc(item.title)}</b><span>${esc(item.author || "")}</span></span>${icon("back")}</button>`).join("") : `<p class="calendar-empty">아직 독서 기록이 없어요.</p><button type="button" class="btn block" data-go="#/library">읽을 책 고르기</button>`}</section>
      </div></div>`;
  }

  function recordReading(id) {
    const item = gutendexBook(id);
    if (!item || !user.ready) return;
    const key = dateKey(new Date());
    if (!user.readingHistory) user.readingHistory = {};
    if (!user.readingHistory[key]) user.readingHistory[key] = [];
    if (user.readingHistory[key].some((entry) => entry.id === item.id)) return;
    user.readingHistory[key].push({ id: item.id, title: item.title, author: item.author, cover: item.cover });
    save();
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

  function savedWordKey(word, bookId) {
    return `${String(bookId || "")}:${normalize(word)}`;
  }

  function viewWords() {
    const words = user.savedWords || [];
    const books = [...new Map(words.map((word) => [word.bookId, word.bookTitle])).entries()];
    const filter = state.wordFilter || "all";
    return `<header class="bar"><button type="button" class="icon-btn" data-action="back" aria-label="뒤로">${icon("back")}</button><h1>단어학습</h1></header>
      <div class="scroll"><div class="page vocabulary-page">
        <div class="vocabulary-heading"><h2>단어장</h2><span>저장한 단어 ${words.length}개</span></div>
        <label class="vocabulary-search">${icon("search")}<input id="word-search" type="search" placeholder="단어나 뜻 검색" aria-label="저장한 단어 검색" value="${esc(state.wordQuery || "")}"></label>
        <div class="vocabulary-toolbar"><b>공부할 단어</b><select id="word-book" aria-label="책별 단어 보기"><option value="">모든 책</option>${books.map(([id, title]) => `<option value="${esc(id)}" ${state.wordBook === id ? "selected" : ""}>${esc(title || "출처 미지정")}</option>`).join("")}</select></div>
        <div class="vocabulary-filters" aria-label="학습 상태 필터">${[["all", "전체"], ["study", "학습 중"], ["difficult", "어려워요"], ["mastered", "외웠어요"]].map(([value, label]) => `<button type="button" data-action="word-filter" data-value="${value}" aria-pressed="${filter === value}" class="${filter === value ? "on" : ""}">${label}</button>`).join("")}</div>
        <div class="vocabulary-list">${words.map((word) => `<article class="vocabulary-card" data-vocab="${esc([word.word, word.meaning, word.bookTitle].join(" ").toLowerCase())}" data-book="${esc(word.bookId)}" data-status="${esc(word.status || "study")}">
          <button type="button" class="vocabulary-definition" data-action="saved-word-open" data-id="${esc(word.id)}"><b lang="en">${esc(word.word)}</b><span>${esc(word.meaning || "뜻을 확인하려면 눌러 주세요")}</span></button>
          <div class="vocabulary-footer"><span>${esc(word.bookTitle || "출처 미지정")}</span></div>
        </article>`).join("")}</div>
        <div id="vocabulary-empty" class="vocabulary-empty" ${words.length ? "hidden" : ""}><p>${words.length ? "조건에 맞는 단어가 없어요." : "아직 저장한 단어가 없어요."}</p>${!words.length ? `<span>원서에서 단어를 누른 뒤 ‘단어 저장’을 눌러 보세요.</span><button type="button" class="btn block" data-go="#/library">원서 읽으러 가기</button>` : ""}</div>
      </div></div>`;
  }

  function filterVocabulary() {
    const query = (state.wordQuery || "").trim().toLowerCase();
    let count = 0;
    document.querySelectorAll("[data-vocab]").forEach((card) => {
      card.hidden = Boolean((query && !card.dataset.vocab.includes(query)) || (state.wordBook && card.dataset.book !== state.wordBook) || (state.wordFilter && state.wordFilter !== "all" && card.dataset.status !== state.wordFilter));
      if (!card.hidden) count++;
    });
    const empty = document.getElementById("vocabulary-empty");
    if (empty) empty.hidden = count > 0;
  }

  function saveDictionaryWord() {
    const sheet = state.sheet;
    if (sheet?.type !== "dict") return;
    const found = findPassage(sheet.sid);
    const bookId = sheet.bookId || found?.book.id || "";
    const item = gutendexBook(bookId) || found?.book;
    const id = savedWordKey(sheet.word, bookId);
    if (!user.savedWords) user.savedWords = [];
    if (user.savedWords.some((word) => word.id === id)) { toast("이미 저장한 단어예요."); return; }
    const local = localDefine(sheet.word, sheet.sentence || "");
    user.savedWords.unshift({ id, word: sheet.word, meaning: sheet.koWords?.join(" · ") || local?.ko || "", bookId, bookTitle: item?.title || "", sid: sheet.sid || "", sentence: sheet.sentence || "", status: "study", ts: Date.now() });
    save();
    state.scroll = "keep";
    render();
    toast("단어장에 저장했어요.");
  }

  function collectedQuotes() {
    return Object.entries(user.marks || {}).flatMap(([bookId, marks]) => {
      const recorded = Object.values(user.readingHistory || {}).flat().find((item) => String(item.id) === bookId);
      const item = gutendexBook(bookId) || recorded || book(bookId);
      return marks.filter((mark) => mark.quote?.trim()).map((mark) => ({
        ...mark,
        bookId,
        bookTitle: mark.bookTitle || item?.title || "원서",
        bookAuthor: mark.bookAuthor || item?.author || "",
        bookCover: mark.bookCover || item?.cover || ""
      }));
    }).sort((a, b) => (b.ts || 0) - (a.ts || 0));
  }

  function viewChallenge() {
    const quotes = collectedQuotes();
    return `<header class="bar"><button type="button" class="icon-btn" data-action="back" aria-label="뒤로">${icon("back")}</button><h1>인용문장</h1></header>
      <div class="scroll"><div class="page quotes-page">
        <div class="quotes-heading"><h2>책 속에 남긴 문장</h2><span>${quotes.length}개의 문장</span></div>
        <p class="quotes-intro">밑줄 친 문장과 그때의 내 생각을 모았어요.</p>
        ${quotes.length ? quotes.map((quote) => `<div class="quote-swipe" data-quote-id="${esc(quote.id)}" data-book-id="${esc(quote.bookId)}" tabindex="0" aria-label="인용문장. 왼쪽으로 밀거나 왼쪽 화살표 키를 누르면 삭제 버튼이 나타나요."><button type="button" class="quote-delete" data-action="quote-delete" data-id="${esc(quote.id)}" data-book-id="${esc(quote.bookId)}" aria-label="${esc(quote.bookTitle)} 인용문장 삭제">삭제</button><article class="quote-card" data-color="${esc(quote.color || "yellow")}">
          <div class="quote-source">${quote.bookCover ? `<img src="${esc(bookCoverUrl(quote.bookId, quote.bookTitle, quote.bookAuthor, quote.bookCover))}" alt="" loading="lazy">` : ""}<div><b>${esc(quote.bookTitle)}</b>${quote.bookAuthor ? `<span>${esc(quote.bookAuthor)}</span>` : ""}</div>${quote.ts ? `<time datetime="${new Date(quote.ts).toISOString()}">${dateKey(new Date(quote.ts)).replaceAll("-", ". ")}</time>` : ""}</div>
          <blockquote lang="en">${esc(quote.quote)}</blockquote>
          <div class="quote-thought"><h3>내 생각</h3><p class="${quote.comment ? "" : "no-comment"}">${esc(quote.comment || "아직 남긴 생각이 없어요.")}</p></div>
          <button type="button" class="quote-read" data-go="${/^\d+$/.test(quote.bookId) ? `#/gutenberg/${quote.bookId}/read` : gutenbergHref(quote.bookId, true)}">원서에서 보기 <span aria-hidden="true">→</span></button>
        </article></div>`).join("") : `<div class="quotes-empty">${icon("book")}<h3>기억하고 싶은 문장을 남겨 보세요</h3><p>원서에서 문장을 드래그해 밑줄을 긋고,<br>‘코멘트 추가’로 내 생각도 적을 수 있어요.</p><button type="button" class="btn block" data-go="#/library">원서 읽으러 가기</button></div>`}
      </div></div>`;
  }

  let quoteSwipe = null;
  let quoteSwipeClickUntil = 0;

  function onQuoteDown(event) {
    if (event.button !== 0 || !event.isPrimary) return;
    const row = event.target.closest(".quote-swipe");
    document.querySelectorAll(".quote-swipe.is-open").forEach((item) => {
      if (item !== row) item.classList.remove("is-open");
    });
    if (!row || event.target.closest("button, a, input, textarea")) return;
    quoteSwipe = { row, id: event.pointerId, x: event.clientX, y: event.clientY, start: row.classList.contains("is-open") ? -80 : 0, offset: 0, armed: false };
    quoteSwipe.offset = quoteSwipe.start;
  }

  function onQuoteMove(event) {
    const gesture = quoteSwipe;
    if (!gesture || gesture.id !== event.pointerId) return;
    const dx = event.clientX - gesture.x;
    const dy = event.clientY - gesture.y;
    if (!gesture.armed) {
      if (Math.abs(dy) > 8 && Math.abs(dy) >= Math.abs(dx)) { quoteSwipe = null; return; }
      if (Math.abs(dx) < 8) return;
      gesture.armed = true;
      gesture.row.classList.add("is-swiping");
      gesture.row.setPointerCapture(event.pointerId);
    }
    event.preventDefault();
    gesture.offset = Math.max(-80, Math.min(0, gesture.start + dx));
    gesture.row.style.setProperty("--quote-offset", `${gesture.offset}px`);
  }

  function onQuoteEnd(event) {
    const gesture = quoteSwipe;
    if (!gesture || gesture.id !== event.pointerId) return;
    quoteSwipe = null;
    gesture.row.classList.remove("is-swiping");
    gesture.row.style.removeProperty("--quote-offset");
    if (gesture.row.hasPointerCapture(event.pointerId)) gesture.row.releasePointerCapture(event.pointerId);
    if (gesture.armed) {
      gesture.row.classList.toggle("is-open", event.type === "pointercancel" ? gesture.start < 0 : gesture.offset < -32);
      quoteSwipeClickUntil = Date.now() + 250;
    }
  }

  function deleteQuote(bookId, id) {
    const marks = user.marks?.[bookId];
    const index = marks?.findIndex((mark) => mark.id === id) ?? -1;
    if (index < 0) return;
    marks.splice(index, 1);
    save();
    state.scroll = "keep";
    render();
    toast("인용문장을 삭제했어요.");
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
    const author = person(item.author);
    const lead = columnParagraphs(item)[0] || "";
    const title = columnBookTitle(item);
    const liked = !!user.columnLikes?.[item.id];
    const likes = (item.likes || 0) + Number(liked);
    const comments = columnComments(item).length;
    const photo = item.image
      ? `<img class="column-feed-photo" src="${esc(item.image)}" alt="${esc(item.title)}" style="object-position:${esc(item.focus || "center")}" loading="lazy">`
      : `<span class="column-feed-book"><img src="${esc(bookCoverUrl(salonGutenbergId(item.bookId) || item.bookId, title, ""))}" alt="${esc(title)} 책 표지" loading="lazy"><span><small>이 책을 읽고</small><b>${esc(title)}</b></span></span>`;
    const search = [item.title, author.name, title, lead].join(" ").toLocaleLowerCase();
    return `<article class="column-feed-post" data-column-search="${esc(search)}">
      <div class="column-feed-author-row">
        <div class="column-feed-author">${profileAvatar(item.author, "column-feed-avatar")}<button type="button" class="column-feed-author-name" data-action="profile" data-id="${esc(item.author)}"><b>${esc(author.name)}</b><small>${esc(item.topic || title)}</small></button></div>
        ${item.ts ? `<time datetime="${new Date(item.ts).toISOString()}">${dateKey(new Date(item.ts)).replaceAll("-", ". ")}</time>` : ""}
      </div>
      <button type="button" class="column-feed-content" data-go="#/column/${esc(item.id)}" aria-label="${esc(item.title)} 칼럼 읽기">
        <h2>${esc(item.title)}</h2><p>${esc(lead)}</p>
        <span class="column-feed-media">${photo}</span>
      </button>
      <div class="column-feed-caption">${icon("book")}<span>${esc(title)}</span></div>
      <div class="column-feed-reactions">
        <button type="button" class="column-feed-like${liked ? " is-liked" : ""}" data-action="column-like" data-id="${esc(item.id)}" aria-label="${esc(item.title)} 공감" aria-pressed="${liked}">${icon("heart")}<span>${likes}</span></button>
        <button type="button" data-go="#/column/${esc(item.id)}" aria-label="${esc(item.title)} 댓글 ${comments}개 보기">${icon("chat")}<span>${comments}</span></button>
        <button type="button" class="column-feed-open" data-go="#/column/${esc(item.id)}">더 읽기 <span aria-hidden="true">→</span></button>
      </div>
    </article>`;
  }

  function viewColumns() {
    const items = allColumns();
    return `<header class="columns-feed-header"><h1>칼럼</h1><div>
      <button type="button" class="icon-btn" data-action="column-search" aria-label="칼럼 검색" aria-expanded="${!!state.columnSearchOpen}">${icon("search")}</button>
      <button type="button" class="column-feed-write" data-go="#/columns/new">${icon("column")}<span>글쓰기</span></button>
    </div></header>
    <div class="scroll"><div class="columns-feed-page">
      <div class="column-feed-search" ${state.columnSearchOpen ? "" : "hidden"}><label class="search">${icon("search")}<input id="column-search" type="search" placeholder="제목, 작가, 책으로 검색" aria-label="칼럼 검색어" value="${esc(state.columnQuery || "")}"></label></div>
      <div class="columns-feed-list">${items.length ? items.map(columnListCard).join("") : `<p class="empty">아직 올라온 칼럼이 없어요.<br>책을 읽고 남은 생각을 나눠 보세요.</p>`}</div>
      <p class="empty column-search-empty" hidden>검색한 칼럼이 없어요.</p>
    </div></div>`;
  }

  function filterColumns() {
    const query = (state.columnQuery || "").trim().toLocaleLowerCase();
    let visible = 0;
    document.querySelectorAll("[data-column-search]").forEach((post) => {
      post.hidden = !!query && !post.dataset.columnSearch.includes(query);
      if (!post.hidden) visible += 1;
    });
    const empty = document.querySelector(".column-search-empty");
    if (empty) empty.hidden = !query || visible > 0;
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
        <section class="column-comments">
          <h3>댓글 ${comments.length}</h3>
          <form id="columnComment" class="field" data-id="${esc(item.id)}">
            <label for="colnote">댓글 남기기</label>
            <textarea id="colnote" maxlength="280" placeholder="이 칼럼에 대한 생각을 적어 보세요." required></textarea>
            <button class="btn block" type="submit">댓글 남기기</button>
          </form>
          ${notes}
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

  function bookCoverUrl(id, title = "", author = "") {
    const key = salonGutenbergId(String(id)) || String(id || "");
    const local = book(String(id)) || salonTwin({ id: key });
    const name = String(title || local?.titleEn || local?.title || "Classic Literature").trim();
    const writer = String(author || local?.authorEn || local?.author || "").slice(0, 30);
    const lines = [];
    let line = "";
    for (const word of name.slice(0, 160).split(/\s+/)) {
      if (line && (line + " " + word).length > 19) { lines.push(line); line = ""; }
      let rest = word;
      while (rest.length > 19) { lines.push(rest.slice(0, 19)); rest = rest.slice(19); }
      line = line ? line + " " + rest : rest;
    }
    if (line) lines.push(line);
    const text = lines.slice(0, 6).map((part, index) => `<tspan x="32" dy="34">${esc(part + (index === 5 && lines.length > 6 ? "…" : ""))}</tspan>`).join("");
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="300" height="440" viewBox="0 0 300 440"><rect width="300" height="440" fill="#243056"/><rect x="14" y="14" width="272" height="412" rx="3" fill="none" stroke="#d9bd7a"/><text x="32" y="53" fill="#d9bd7a" font-size="12" font-family="sans-serif" letter-spacing="2">CLASSIC SALON</text><path d="M32 83h64" stroke="#d9bd7a" stroke-width="2"/><text x="32" y="112" fill="#fffaf0" font-size="26" font-family="sans-serif" font-weight="600">${text}</text><text x="32" y="385" fill="#d9bd7a" font-size="13" font-family="sans-serif">${esc(writer)}</text></svg>`;
    return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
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
      cover: bookCoverUrl(row.id, row.title, authors[0]?.name || "", safeRemoteUrl(formats["image/jpeg"])),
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
      ? `<img class="gutendex-cover" src="${esc(bookCoverUrl(item.id, item.title, item.author, item.cover))}" alt="">`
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
    if (parse().name === "home" || parse().name === "library" || parse().name === "gutenberg" || parse().name === "thread" || parse().name === "talk" || parse().name === "newcolumn" || parse().name === "newclub") {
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
      ? `<div class="cover wide slim" style="--a:#243056;--b:#101828;--fg:#fff"><img src="${esc(bookCoverUrl(item.id, item.title, item.author, item.cover))}" alt=""></div>`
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
      const response = await fetch(`/api/book-text?url=${encodeURIComponent(job.key)}`, { signal: AbortSignal.timeout(30000) });
      if (!response.ok) throw new Error(String(response.status));
      let raw = await response.text();
      const format = response.headers.get("X-Book-Format");
      if (format === "html" || (!format && /\.html?(?:\.images)?(?:$|\?)/i.test(job.key))) raw = htmlToText(raw);
      const paragraphs = shapeParagraphs(gutenbergBody(raw).split(/\n\s*\n/).map((part) => part.replace(/\s+/g, " ").trim()).filter(Boolean));
      if (!paragraphs.length) throw new Error("empty");
      bookTextCache.set(job.key, paragraphs);
      if (state.bookText?.key !== job.key) return;
      state.bookText = { id: job.id, status: "ready", key: job.key, paragraphs };
    } catch (error) {
      if (state.bookText?.key !== job.key) return;
      state.bookText = { id: job.id, status: "error", key: job.key, paragraphs: [], error: error.name === "TimeoutError" ? "원문 응답이 지연되고 있어요." : "원문 제공 서버에 연결하지 못했어요." };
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
        ? `<p class="empty">${esc(text.error || "원문을 불러오지 못했어요.")}<br>잠시 후 다시 시도해 주세요.</p><button type="button" class="btn" data-action="book-retry" data-id="${esc(item.id)}">다시 읽기</button>`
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
    recordReading(state.readerBook);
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
    const page = passage?.closest(".leaf-page");
    if (!page) return null;
    let end = current;
    if (!end || passageOf(end)?.closest(".leaf-page") !== page) {
      end = document.createRange();
      end.selectNodeContents(page);
      const node = current?.startContainer;
      const after = node && (page.compareDocumentPosition(node) & Node.DOCUMENT_POSITION_FOLLOWING);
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
    // A DOM range joins adjacent paragraphs without a separating space.
    // Read each selected passage separately so saved quotes can be found again.
    const pieces = [...passage.closest(".leaf-page").querySelectorAll(".passage")]
      .filter((part) => range.intersectsNode(part))
      .map((part) => {
        const selected = document.createRange();
        selected.selectNodeContents(part);
        if (range.compareBoundaryPoints(Range.START_TO_START, selected) > 0)
          selected.setStart(range.startContainer, range.startOffset);
        if (range.compareBoundaryPoints(Range.END_TO_END, selected) < 0)
          selected.setEnd(range.endContainer, range.endOffset);
        return normQuote(selected.toString());
      }).filter(Boolean);
    const quote = pieces.join(" ");
    if (quote.length < 2) return null;
    const pre = document.createRange();
    pre.selectNodeContents(passage);
    pre.setEnd(range.startContainer, range.startOffset);
    const leading = range.toString().match(/^\s*/)?.[0] || "";
    return { quote, before: (pre.toString() + leading).replace(/\s+/g, " ").slice(-40), range };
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
      else if (gesture.anchor?.startContainer.nodeType === 3) {
        const node = gesture.anchor.startContainer;
        const offset = gesture.anchor.startOffset;
        const matches = [...node.textContent.matchAll(/[A-Za-z]+(?:['’-][A-Za-z]+)*/g)];
        const match = matches.find((entry) => entry.index <= offset && entry.index + entry[0].length >= offset);
        if (match) {
          swallowClick = true;
          openDict(match[0], "", { bookId: state.readerBook, sentence: passageOf(gesture.anchor)?.textContent || "" });
        }
      }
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
    const markedBook = gutendexBook(state.readerBook);
    const mark = { id: uid(), quote: described.quote, before: described.before, comment: "", color: "yellow", ts: Date.now(), bookTitle: markedBook?.title || "", bookAuthor: markedBook?.author || "", bookCover: markedBook?.cover || "" };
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
      if (textNodeOverlap(range, node) > 0) nodes.push(node);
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
    if (!marks.length) return;
    // Search the continuous book text, then paint each intersecting paragraph.
    // This keeps a quote intact across paragraphs and changes in page size.
    let position = 0;
    const passages = [...frame.querySelectorAll(".leaf-page .passage")].map((passage) => {
      const text = passage.textContent.replace(/\s+/g, " ");
      const entry = { passage, text, start: position, end: position + text.length };
      position = entry.end + 1;
      return entry;
    });
    const flat = passages.map((entry) => entry.text).join(" ");
    marks.forEach((mark) => {
      markHits(flat, mark).forEach(([start, end]) => {
        passages.filter((entry) => entry.end > start && entry.start < end).forEach((entry) => {
          const rawOffset = (offset) => {
            const raw = entry.passage.textContent;
            let normalized = 0;
            for (const match of raw.matchAll(/\s+|[^\s]/g)) {
              if (normalized === offset) return match.index;
              normalized += 1;
            }
            return raw.length;
          };
          const range = textOffsetRange(entry.passage,
            rawOffset(Math.max(start - entry.start, 0)),
            rawOffset(Math.min(end - entry.start, entry.text.length)));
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
        <button type="button" class="ink-note" data-action="mark-word" hidden>단어 뜻 · 저장</button>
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
    const wordButton = pop.querySelector("[data-action='mark-word']");
    if (wordButton) wordButton.hidden = !/^[A-Za-z]+(?:['’-][A-Za-z]+)*$/.test(mark.quote.trim());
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

  function discussionSummary(roomId, members) {
    const log = messages(roomId).filter((row) => row.type !== "system");
    const last = log[log.length - 1] || null;
    const participants = new Set((members || log.map((row) => row.author)).filter(Boolean)).size;
    return { last, participants };
  }

  function discussionDate(ts) {
    if (!ts) return "아직 대화가 없어요";
    const date = new Date(ts);
    return `${dateKey(date).replaceAll("-", ".")} ${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}`;
  }

  function discussionCard({ title, roomName = "", href, last, participants, find, kind, query = "", locked = false }) {
    const preview = locked ? "입장 후 마지막 메시지를 확인할 수 있어요." : (last?.text || last?.quote || "아직 이야기가 없어요.");
    const author = !locked && last?.author ? person(last.author).name : "";
    return `<button type="button" class="list-card discussion-card" data-go="${esc(href)}" data-talk="${esc(find)}" data-talk-kind="${kind}"${query && !find.includes(query) ? " hidden" : ""}>
      <b class="discussion-title">${esc(title)}</b>
      ${roomName ? `<span class="discussion-room">${locked ? `${icon("lock")} ` : ""}${esc(roomName)}</span>` : ""}
      <p class="discussion-preview">${author ? `<span>${esc(author)} · </span>` : ""}${esc(preview)}</p>
      <div class="discussion-meta">${!locked && last?.ts ? `<time datetime="${new Date(last.ts).toISOString()}">${discussionDate(last.ts)}</time>` : `<span>${locked ? "비공개 대화" : "아직 대화가 없어요"}</span>`}<span class="discussion-participants">${icon("user")} 참여 ${participants}명</span></div>
    </button>`;
  }

  function talkClubCard(row, q) {
    const { item, member, find } = row;
    const members = [...(item.members || []), item.host, ...(member ? ["me"] : [])];
    const summary = discussionSummary(`club:${item.id}`, members);
    return discussionCard({ title: clubTitle(item.bookId) || "원서", roomName: item.name, href: `#/club/${item.id}`, ...summary, find, kind: "club", query: q, locked: !member });
  }

  function viewTalk() {
    const scope = state.talkScope === "club" ? "club" : "public";
    const books = state.gutendex?.status === "ready" ? state.gutendex.books : [];
    const q = foldTalk(state.talkQuery);
    const rows = books.map((item) => {
      const room = discussionRoom(item);
      return { item, ...discussionSummary(room.roomId), find: talkFindText(item) };
    }).sort((a, b) => (b.last?.ts || 0) - (a.last?.ts || 0));
    const clubs = talkClubRows();
    const publicShown = rows.filter((row) => !q || row.find.includes(q));
    const clubShown = clubs.filter((row) => !q || row.find.includes(q));
    const body = rows.length
      ? rows.map(({ item, last, participants, find }) => discussionCard({ title: item.title, href: `#/talk/${item.id}`, last, participants, find, kind: "public", query: q })).join("")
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
    const id = salonGutenbergId(route.id) || route.id;
    const item = gutendexBook(id);
    const local = book(route.id) || salonTwin({ id });
    const recorded = Object.values(user.readingHistory || {}).flat().find((entry) => entry.id === id);
    const novel = item || (local ? { id, title: local.titleEn || local.title, author: local.authorEn || local.author } : recorded);
    if (!novel) {
      return `<header class="bar"><button type="button" class="icon-btn" data-go="#/talk" aria-label="뒤로">${icon("back")}</button><h1>공개 토론</h1></header><div class="scroll"><p class="empty">${state.gutendex?.status === "loading" ? "토론방을 불러오고 있어요." : "이 토론방을 찾지 못했어요."}</p></div>`;
    }
    const room = discussionRoom(novel);
    const summary = discussionSummary(room.roomId);
    const members = [...new Set(messages(room.roomId).filter((row) => row.type !== "system").map((row) => row.author))].map(person);
    const headerAction = `<button type="button" class="icon-btn chat-leave" data-go="#/talk" aria-label="토론방 나가기" title="토론방 나가기"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 4H5v16h5m4-12 4 4-4 4m-5-4h12" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg></button>`;
    return chatRoomShell({ title: novel.title, sub: `공개 · 참여 ${summary.participants}명`, back: "#/talk", roomId: room.roomId, members, compactHeader: true, headerAction, prompts: room.prompts, placeholder: "이 책에 대한 생각을 남겨 보세요" });
  }

  function chatRoomShell({ title, sub, back, backAction, roomId, intro, controls, members = [], extra = "", prompts = [], placeholder, compactHeader = false, headerAction = "" }) {
    const headerProfiles = compactHeader && members.length ? `<div class="members chat-header-members" aria-label="참여자 ${esc(members.map((member) => member.name).join(", "))}">${members.slice(0, 5).map((member) => profileAvatar(member.id, "avatar")).join("")}${members.length > 5 ? `<span class="avatar chat-member-more">+${members.length - 5}</span>` : ""}</div>` : "";
    return `<header class="bar ${compactHeader ? "compact-chat-bar" : ""}"><button type="button" class="icon-btn" ${backAction ? `data-action="${backAction}"` : `data-go="${esc(back)}"`} aria-label="뒤로">${icon("back")}</button><div class="grow"><div class="chat-title-row"><h1>${esc(title)}</h1></div><p>${esc(sub)}</p></div>${headerProfiles}${headerAction}</header>
      <div class="scroll">
        ${!compactHeader ? `<div class="detail" style="padding-bottom:8px">
          <div class="banner">${intro}</div>
          <div class="cta-row">${controls}</div>
          ${members.length ? `<div class="members" style="margin-top:12px">${members.map((member) => avatar(member, `title="${esc(member.name)}"`)).join("")}</div>` : ""}
          ${extra}
        </div>` : ""}
        ${talkLog(roomId)}
      </div>
      ${prompts.length ? `<div class="prompts">${prompts.map((text) => `<button type="button" class="prompt" data-action="prompt" data-text="${esc(text)}">${esc(text)}</button>`).join("")}</div>` : ""}
      <form class="composer" id="chatForm" data-room="${esc(roomId)}"><textarea id="composer" rows="1" maxlength="500" placeholder="${esc(placeholder)}">${esc(grabComposer(roomId))}</textarea><button class="round" type="submit" aria-label="보내기">${icon("send")}</button></form>`;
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

  function profilePhoto(id) {
    const source = id === "me" ? user : S.people[id];
    const raw = String(source?.profilePhoto || source?.photo || source?.avatarUrl || "");
    if (/^img\/[A-Za-z0-9_./-]+$/.test(raw) && !raw.includes("..")) return raw;
    try { const url = new URL(raw); return url.protocol === "https:" ? url.href : ""; } catch { return ""; }
  }

  function profileAvatar(id, className = "") {
    const who = person(id);
    const photo = profilePhoto(id);
    return `<button type="button" class="profile-avatar ${className}" data-action="profile" data-id="${esc(id)}" aria-label="${esc(who.name)} 프로필 보기" title="${esc(who.name)}" style="--profile-color:${esc(who.color)}"><span>${esc(who.name.slice(0, 1))}</span>${photo ? `<img src="${esc(photo)}" alt="" loading="lazy">` : ""}</button>`;
  }

  function bubble(row) {
    if (row.type === "system") return `<p class="system">${esc(row.text)}</p>`;
    const who = person(row.author);
    const mine = row.author === "me";
    return `<div class="bubble chat-message ${mine ? "mine" : ""}">${!mine ? profileAvatar(row.author, "message-avatar") : ""}<div class="message-content"><p class="who">${esc(who.name)}</p><div class="msg">${esc(row.text)}<span class="time">${fmt(row.ts)}</span></div></div></div>`;
  }

  function profileDetails(id) {
    const source = id === "me" ? user : S.people[id];
    if (!source) return null;
    const level = Math.max(attendanceStats(source.attendance).level, Number.isInteger(source.level) ? source.level : 1);
    const columns = allColumns().filter((item) => item.author === id);
    const entries = id === "me" ? Object.entries(user.readingHistory || {}).sort(([a], [b]) => b.localeCompare(a)).flatMap(([, books]) => books) : (source.readingBooks || []);
    const reading = [...new Map(entries.map((entry) => {
      const item = typeof entry === "object" ? entry : gutendexBook(String(entry)) || book(String(entry));
      return item?.id ? [String(item.id), item] : null;
    }).filter(Boolean)).values()];
    return { who: person(id), level, columns, reading };
  }

  function viewProfile(route) {
    const profile = profileDetails(route.id);
    if (!profile) return missing();
    const { who, level, columns, reading } = profile;
    const photo = profilePhoto(route.id);
    return `<header class="bar"><button type="button" class="icon-btn" data-go="${esc(state.profileBack || "#/talk")}" aria-label="채팅으로 돌아가기">${icon("back")}</button><h1>독자 프로필</h1></header>
      <div class="scroll"><div class="page reader-profile-page">
        <section class="reader-profile-identity"><div class="profile-picture" style="--profile-color:${esc(who.color)}"><span>${esc(who.name.slice(0, 1))}</span>${photo ? `<img src="${esc(photo)}" alt="${esc(who.name)} 프로필 사진">` : ""}</div><h2>${esc(who.name)}</h2><span class="reader-profile-level">Lv. ${level}</span><p>독서 레벨</p></section>
        <section class="reader-profile-section"><h3>작성한 칼럼 <span>${columns.length}</span></h3>${columns.length ? columns.map((item) => `<button type="button" class="profile-column" data-go="#/column/${esc(item.id)}"><b>${esc(item.title)}</b><span>${esc(item.bookTitle || clubTitle(item.bookId) || "")}</span></button>`).join("") : `<p class="profile-empty">아직 작성한 칼럼이 없어요.</p>`}</section>
        <section class="reader-profile-section"><h3>읽고 있는 책 <span>${reading.length}</span></h3>${reading.length ? reading.map((item) => `<button type="button" class="profile-reading" data-go="${gutenbergHref(item.id)}">${item.cover ? `<img src="${esc(bookCoverUrl(item.id, item.title, item.author, item.cover))}" alt="">` : `<span class="profile-book-placeholder">${icon("book")}</span>`}<span><b>${esc(item.titleEn || item.title)}</b><span>${esc(item.authorEn || item.author || "")}</span></span></button>`).join("") : `<p class="profile-empty">공개된 독서 기록이 없어요.</p>`}</section>
      </div></div>`;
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
    return talkClubCard({ item, member: isMember(item), find: foldTalk([item.name, clubTitle(item.bookId)].join(" ")) }, "");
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
    const roomId = `club:${item.id}`;
    const members = [...new Set([...(item.members || []), item.host, "me"].filter(Boolean))].map(person);
    const leaving = state.leaving === item.id;
    const headerAction = `<button type="button" class="icon-btn chat-leave ${leaving ? "confirming" : ""}" data-action="leave" data-id="${item.id}" aria-label="${leaving ? "한 번 더 눌러 클럽 나가기" : "클럽 나가기"}" title="${leaving ? "한 번 더 눌러 클럽 나가기" : "클럽 나가기"}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 4H5v16h5m4-12 4 4-4 4m-5-4h12" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg></button>`;
    return chatRoomShell({ title: item.name, sub: `비공개 · 참여 ${members.length}명`, backAction: "talk-clubs", roomId, members, compactHeader: true, headerAction, prompts: item.prompts || [], placeholder: "클럽 안에만 남는 이야기" });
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
    const reading = profileDetails("me").reading;
    return `<div class="scroll"><div class="page me-page">
      <h1 class="page-title" style="font-size:30px">나의 살롱</h1>
      <div class="me-head" style="margin-top:16px">${avatar(person("me"))}<div class="me-name-row"><b>${esc(user.nickname)}</b><button type="button" class="icon-btn me-edit-name" data-action="nickname-edit" aria-label="닉네임 변경" title="닉네임 변경"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 4 5 5M4 20l5-1L20 8a2 2 0 0 0-5-5L4 14v6Z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg></button></div></div>
      <section class="me-reading" aria-labelledby="me-reading-title">
        <h2 id="me-reading-title" class="section-label">현재 읽고 있는 책</h2>
        ${reading.length ? `<div class="me-reading-list">${reading.map((item) => `<button type="button" class="me-reading-book" data-go="${gutenbergHref(salonGutenbergId(item.id) || item.id, true)}"><img src="${esc(bookCoverUrl(item.id, item.titleEn || item.title, item.authorEn || item.author || ""))}" alt=""><span><b>${esc(item.titleEn || item.title)}</b><small>${esc(item.authorEn || item.author || "")}</small><span class="me-reading-resume">이어 읽기 <span aria-hidden="true">→</span></span></span></button>`).join("")}</div>` : `<div class="me-reading-empty">${icon("book")}<p>아직 읽고 있는 책이 없어요.</p><button type="button" class="btn small" data-go="#/library">서재에서 책 고르기</button></div>`}
      </section>
      <h2 class="section-label">설정</h2>
      <div class="theme-pick" role="group" aria-label="화면 모드">
        <button type="button" class="theme-opt ${user.theme === "dark" ? "" : "on"}" data-action="theme" data-id="light" aria-pressed="${user.theme === "dark" ? "false" : "true"}">
          <span class="swatch light"></span><b>라이트</b><span class="theme-name">아이보리</span>
        </button>
        <button type="button" class="theme-opt ${user.theme === "dark" ? "on" : ""}" data-action="theme" data-id="dark" aria-pressed="${user.theme === "dark" ? "true" : "false"}">
          <span class="swatch dark"></span><b>다크</b><span class="theme-name">네이비</span>
        </button>
      </div>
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
    if (route.name === "profile") return viewProfile(route);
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

  function levelUpDialog(level) {
    return `<div class="backdrop levelup-backdrop"></div><section class="modal levelup-modal" role="dialog" aria-modal="true" aria-labelledby="levelup-title" aria-describedby="levelup-description">
      <div class="levelup-emblem" aria-hidden="true">${icon("book")}<span>✦</span></div>
      <p class="levelup-kicker">7 DAYS IN A ROW</p>
      <h2 id="levelup-title">연속 7일 출석<br>레벨업!</h2>
      <div class="levelup-badge">Lv. ${esc(level)}</div>
      <p id="levelup-description">매일 쌓아 온 독서 습관이<br>한 단계 더 자랐어요.</p>
      <button type="button" class="btn block" data-action="close" id="levelup-confirm">확인</button>
    </section>`;
  }

  function overlayHtml() {
    if (!user.ready) {
      return `<div class="backdrop"></div><form class="modal" id="welcomeForm">
        <h2>원서로 대화가 시작되는 곳</h2>
        <div class="field"><label for="welcome-name">어떤 닉네임을 사용하시겠어요?</label><input id="welcome-name" maxlength="12" placeholder="예: 하늘" required></div>
        <button class="btn block" type="submit">저장하기</button>
      </form>`;
    }
    if (state.sheet?.type === "levelup") return levelUpDialog(state.sheet.level);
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
    if (state.sheet?.type === "nickname") html += sheetWrap(`<h3 id="nickname-title">닉네임 변경</h3><form id="nickForm" class="field nickname-form"><label for="nick">새 닉네임</label><input id="nick" maxlength="12" value="${esc(user.nickname)}" autocomplete="nickname" required><div class="nickname-actions"><button type="button" class="btn ghost" data-action="close">취소</button><button class="btn" type="submit">저장하기</button></div></form>`);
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
    const sentence = sheet.sentence || (found ? plain(found.passage.text) : "");
    const local = localDefine(sheet.word, sentence);
    const body = local
      ? `<p class="pos">${esc(local.pos)}</p><p class="def">${esc(local.ko)}</p>`
      : `<p class="def">이 문장에서는 따로 풀지 않는 단어예요.</p>`;
    const sample = sentence ? `<p class="sample" lang="en">${markWord(sentence, sheet.word)}</p>` : "";
    const wordId = savedWordKey(sheet.word, sheet.bookId || found?.book.id);
    const alreadySaved = (user.savedWords || []).some((word) => word.id === wordId);
    return sheetWrap(`<div class="grab"></div><h3>${esc(sheet.word)}</h3>${body}
      <div class="dict-ko">${koreanBlock(sheet)}</div>
      ${sample}
      <button type="button" class="btn block dictionary-save" data-action="word-save" ${alreadySaved ? "disabled" : ""}>${alreadySaved ? "저장한 단어" : "단어 저장"}</button>
      ${found ? `<div class="cta-row">
        <button type="button" class="btn small" data-action="translate" data-sid="${sheet.sid}">이 문장 번역</button>
        <button type="button" class="btn ghost small" data-action="ask-word" data-word="${esc(sheet.word)}" data-sid="${sheet.sid}">토론에 물어보기</button>
      </div>` : ""}`);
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
    if (route.name === "home" || route.name === "library" || route.name === "gutenberg" || route.name === "thread" || route.name === "talk" || route.name === "newcolumn" || route.name === "newclub") prepareGutendex();
    if (route.read) {
      const reading = gutendexBook(route.id);
      if (reading) prepareBookText(reading);
    }
    const typingId = document.activeElement?.id;
    const typingSearch = typingId === "q" || typingId === "talkq";
    const typingCaret = typingSearch ? document.activeElement.selectionStart : null;
    phone.dataset.page = route.name;
    screen.innerHTML = view(route);
    if (route.name === "words") filterVocabulary();
    if (route.name === "columns") filterColumns();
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
    const levelupConfirm = document.getElementById("levelup-confirm");
    if (levelupConfirm) {
      screen.inert = true;
      tabbar.inert = true;
      requestAnimationFrame(() => levelupConfirm.focus());
    } else {
      const wasLevelup = screen.inert;
      screen.inert = false;
      tabbar.inert = false;
      if (wasLevelup) requestAnimationFrame(() => document.querySelector(".attendance-submit")?.focus());
    }
    if (closingDrawer) overlay.appendChild(closingDrawer);
    const drawer = overlay.querySelector(".drawer");
    const sc2 = document.querySelector(".scroll");
    if (sc2) {
      if (state.scroll === "bottom") sc2.scrollTop = sc2.scrollHeight;
      else if (key === lastKey) sc2.scrollTop = lastScroll;
    }
    state.scroll = "";
    lastKey = key;
    const titles = { home: "홈", library: "서재", talk: "토론", columns: "칼럼", newcolumn: "칼럼 쓰기", club: "북클럽", newclub: "새 북클럽", me: "나의 살롱", alerts: "알림", thread: "공개 토론", profile: "독자 프로필", check: "출석체크", quest: "퀘스트", words: "단어학습", challenge: "인용문장", column: "칼럼", gutenberg: "원서" };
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
    if (route.name === "home" || route.name === "library" || route.name === "gutenberg" || route.name === "thread" || route.name === "talk" || route.name === "newclub") fetchGutendex();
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
    const savedWord = (user.savedWords || []).find((entry) => entry.id === savedWordKey(word, state.sheet.bookId));
    if (savedWord && result.ko?.length) { savedWord.meaning = result.ko.join(" · "); save(); }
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

  function openDict(word, sid, context = {}) {
    const found = findPassage(sid);
    const sentence = context.sentence || (found ? plain(found.passage.text) : "");
    const token = ++dictToken;
    const key = word.toLowerCase();
    const cached = dictCache.get(key);
    state.sheet = {
      type: "dict",
      word,
      sid,
      sentence,
      bookId: context.bookId || found?.book.id || "",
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
        href: clubRoom ? `#/club/${roomId.slice(5)}` : (gutenbergId ? `#/talk/${gutenbergId}` : `#/talk/${bookId}`),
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
    if (Date.now() < quoteSwipeClickUntil && event.target.closest(".quote-swipe")) { event.preventDefault(); return; }
    if (swallowClick) {
      swallowClick = false;
      // Some browsers do not emit a click after a captured drag. Suppress
      // only the reader's trailing click, never the next toolbar action.
      if (event.target === phone || event.target.closest(".leaf-frame")) return;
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
    if (action === "calendar-month") {
      const [year, month] = (state.questMonth || dateKey(new Date()).slice(0, 7)).split("-").map(Number);
      const date = new Date(year, month - 1 + Number(btn.dataset.dir), 1);
      state.questMonth = dateKey(date).slice(0, 7);
      state.questDate = dateKey(date);
      render();
    }
    else if (action === "calendar-day") {
      state.questDate = btn.dataset.date;
      state.scroll = "keep";
      render();
    }
    else if (action === "menu") {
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
      const result = checkIn();
      if (!result) return;
      if (result.leveledUp) state.sheet = { type: "levelup", level: result.level };
      state.scroll = "keep";
      render();
      if (!result.leveledUp) toast("오늘 출석했어요.");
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
    else if (action === "mark-word") {
      const mark = findMark(btn.closest(".ink-pop")?.dataset.mark);
      if (mark) openDict(mark.quote.trim(), "", { bookId: state.readerBook, sentence: mark.quote });
    }
    else if (action === "profile") {
      state.profileBack = location.hash || "#/talk";
      go(`#/profile/${encodeURIComponent(btn.dataset.id)}`);
    }
    else if (action === "nickname-edit") {
      state.sheet = { type: "nickname" };
      state.scroll = "keep";
      render();
      document.getElementById("nick")?.focus();
      document.getElementById("nick")?.select();
    }
    else if (action === "column-search") {
      state.columnSearchOpen = !state.columnSearchOpen;
      if (!state.columnSearchOpen) state.columnQuery = "";
      state.scroll = "keep";
      render();
      if (state.columnSearchOpen) document.getElementById("column-search")?.focus();
    }
    else if (action === "column-like") {
      if (!user.columnLikes) user.columnLikes = {};
      user.columnLikes[btn.dataset.id] = !user.columnLikes[btn.dataset.id];
      save();
      state.scroll = "keep";
      render();
    }
    else if (action === "quote-delete") deleteQuote(btn.dataset.bookId, btn.dataset.id);
    else if (action === "word-save") saveDictionaryWord();
    else if (action === "word-filter") { state.wordFilter = btn.dataset.value; state.scroll = "keep"; render(); }
    else if (action === "word-status") {
      const word = user.savedWords?.find((entry) => entry.id === btn.dataset.id);
      if (!word) return;
      const statuses = ["study", "mastered", "difficult"];
      word.status = statuses[(statuses.indexOf(word.status || "study") + 1) % statuses.length];
      save(); state.scroll = "keep"; render();
    }
    else if (action === "saved-word-open") {
      const word = user.savedWords?.find((entry) => entry.id === btn.dataset.id);
      if (word) openDict(word.word, word.sid, { bookId: word.bookId, sentence: word.sentence });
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
      if (state.leaving !== id) { state.leaving = id; state.scroll = "keep"; render(); toast("한 번 더 누르면 클럽에서 나가요."); return; }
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
      if (!name) { toast("닉네임을 입력해 주세요."); return; }
      user.nickname = name.slice(0, 12);
      state.sheet = null;
      state.scroll = "keep";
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
    if (event.target.id === "column-search") { state.columnQuery = event.target.value; filterColumns(); return; }
    if (event.target.id === "word-search") { state.wordQuery = event.target.value; filterVocabulary(); return; }
    if (event.target.id === "word-book") { state.wordBook = event.target.value; filterVocabulary(); return; }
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
  phone.addEventListener("pointerdown", onQuoteDown);
  phone.addEventListener("pointermove", onQuoteMove, { passive: false });
  phone.addEventListener("pointerup", onQuoteEnd);
  phone.addEventListener("pointercancel", onQuoteEnd);
  phone.addEventListener("pointerdown", onInkDown);
  phone.addEventListener("pointermove", onInkMove, { passive: false });
  phone.addEventListener("pointerup", onInkUp);
  phone.addEventListener("pointercancel", cancelInk);
  phone.addEventListener("keydown", (event) => {
    if (state.sheet?.type === "levelup" && event.key === "Tab") {
      event.preventDefault();
      document.getElementById("levelup-confirm")?.focus();
      return;
    }
    const quoteRow = event.target.closest(".quote-swipe");
    if (quoteRow && ["ArrowLeft", "ArrowRight", "Escape"].includes(event.key)) {
      event.preventDefault();
      quoteRow.classList.toggle("is-open", event.key === "ArrowLeft");
      if (event.key === "ArrowLeft") quoteRow.querySelector(".quote-delete").focus();
      else quoteRow.focus();
      return;
    }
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
