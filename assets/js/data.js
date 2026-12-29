/*!
 * 수진님의 인생책장 — data.js (데이터 레이어)
 * ------------------------------------------------------------------
 * window.BookshelfStore 하나만 거쳐서 모든 데이터를 읽고 씁니다.
 * 지금은 localStorage 어댑터로 동작하고, 나중에 노션 API / JSON 파일
 * 어댑터로 바꿔 끼울 수 있도록 load() / save() 인터페이스를 분리해 두었습니다.
 *
 *   // 나중에 노션 API(또는 작은 서버)를 붙일 때 예시
 *   BookshelfStore.useAdapter({
 *     async load() { const r = await fetch('/api/bookshelf'); return r.json(); },
 *     async save(state) { await fetch('/api/bookshelf', { method:'PUT', headers:{'Content-Type':'application/json'}, body: JSON.stringify(state) }); }
 *   });
 *   await BookshelfStore.init();
 *
 * 모든 데이터는 이 브라우저(localStorage)에만 저장됩니다.
 */
(function () {
  'use strict';

  var STORAGE_KEY = 'sujin-bookshelf:v1';
  var SCHEMA_VERSION = 1;

  /* ---------- 상태/부문 상수 ---------- */
  var BOOK_STATUS = {
    planned:  { key: 'planned',  label: '예정',   color: '#9A9A96' },
    reading:  { key: 'reading',  label: '읽는 중', color: '#B48A3E' },
    finished: { key: 'finished', label: '완독',   color: '#2D4036' }
  };

  var AWARD_CATEGORIES = [
    { key: 'fiction',    label: '문학',   desc: '올해 가장 마음을 울린 문학책',      field: 'bookId' },
    { key: 'nonfiction', label: '비문학', desc: '올해 가장 단단하게 남은 비문학책',  field: 'bookId' },
    { key: 'quote',      label: '구절',   desc: '오래 곁에 두고 싶은 한 문장',        field: 'quoteId' },
    { key: 'author',     label: '작가',   desc: '올해 나를 가장 크게 흔든 작가',      field: 'bookId' }
  ];

  /* 인생작 연도별 최대 권수 */
  var FAVORITE_LIMIT_PER_YEAR = 3;

  /* 비문학으로 분류할 장르 키워드 (나머지는 문학으로 봅니다) */
  var NONFICTION_WORDS = ['인문', '비문학', '철학', '역사', '과학', '사회', '경제', '경영', '자기계발', '심리', '종교', '예술', '기술', '건강', '교육', '실용'];

  /* ---------- 샘플 데이터 (예시 책 6권 · 구절 8개 · 어워드 4개) ----------
   * ※ 여기 있는 책 소개·구절 문장은 화면을 보여 드리기 위한 예시 문장입니다.
   *   실제로 쓰실 땐 마음에 든 문장으로 바꿔 주세요. */
  var SEED = {
    version: SCHEMA_VERSION,
    books: [
      {
        id: 'b1', title: '채식주의자', author: '한강', color: '#2D4036', coverUrl: '', spineUrl: '', spineTrim: 0, spineTrimY: 0,
        pages: 247, genre: '문학', status: 'finished',
        startDate: '2026-01-05', finishDate: '2026-01-18',
        rating: 5, review: '욕망과 폭력이 뒤섞인 문장이 오래 남았다.', favorite: true,
        createdAt: '2026-01-18T09:00:00'
      },
      {
        id: 'b2', title: '빅터 프랭클의 죽음의 수용소에서', author: '빅터 프랭클', color: '#1E242B', coverUrl: '', spineUrl: '', spineTrim: 0, spineTrimY: 0,
        pages: 216, genre: '인문', status: 'finished',
        startDate: '2026-06-10', finishDate: '2026-06-24',
        rating: 5, review: '고통 속에서도 의미를 고르는 힘.', favorite: true,
        createdAt: '2026-06-24T09:00:00'
      },
      {
        id: 'b3', title: '불편한 편의점', author: '김호연', color: '#B48A3E', coverUrl: '', spineUrl: '', spineTrim: 0, spineTrimY: 0,
        pages: 300, genre: '소설', status: 'finished',
        startDate: '2026-11-20', finishDate: '2026-12-03',
        rating: 4.5, review: '다정한 사람들이 모인 동네 냄새가 났다.', favorite: false,
        createdAt: '2026-12-03T09:00:00'
      },
      {
        id: 'b4', title: '달러구트 꿈 백화점', author: '이미예', color: '#5E2C30', coverUrl: '', spineUrl: '', spineTrim: 0, spineTrimY: 0,
        pages: 304, genre: '판타지', status: 'finished',
        startDate: '2025-11-28', finishDate: '2025-12-12',
        rating: 4, review: '잠들기 전에 읽기 좋은 포근한 이야기.', favorite: false,
        createdAt: '2025-12-12T09:00:00'
      },
      {
        id: 'b5', title: '작별인사', author: '김영하', color: '#3A3835', coverUrl: '', spineUrl: '', spineTrim: 0, spineTrimY: 0,
        pages: 320, genre: '소설', status: 'reading',
        startDate: '2026-12-14', finishDate: '',
        rating: 0, review: '', favorite: false,
        createdAt: '2026-12-14T09:00:00'
      },
      {
        id: 'b6', title: '우리가 빛의 속도로 갈 수 없다면', author: '김초엽', color: '#8A7355', coverUrl: '', spineUrl: '', spineTrim: 0, spineTrimY: 0,
        pages: 328, genre: 'SF', status: 'planned',
        startDate: '', finishDate: '',
        rating: 0, review: '', favorite: false,
        createdAt: '2026-12-20T09:00:00'
      }
    ],
    quotes: [
      { id: 'q1', bookId: 'b1', text: '돌아갈 수 없는 사람은 앞으로 걸어가는 수밖에 없다.', page: 112, createdAt: '2026-01-12T22:10:00' },
      { id: 'q2', bookId: 'b2', text: '삶이 의미를 묻는 것이 아니라, 삶은 매 순간 내게 대답을 요구한다.', page: 94, createdAt: '2026-06-15T23:02:00' },
      { id: 'q3', bookId: 'b2', text: '가장 어두운 시간에도 사람은 작은 빛을 고를 수 있다.', page: 141, createdAt: '2026-06-20T21:40:00' },
      { id: 'q4', bookId: 'b3', text: '낯선 사람에게 건넨 따뜻한 한 마디가 동네의 온도를 바꿨다.', page: 22, createdAt: '2026-11-24T20:18:00' },
      { id: 'q5', bookId: 'b5', text: '작별은 늘 준비 없이 찾아오고, 우리는 그제야 뒤를 돌아본다.', page: 167, createdAt: '2026-12-18T22:45:00' },
      { id: 'q6', bookId: 'b5', text: '기억은 사라지지 않는다. 다만 다른 모양으로 남을 뿐이다.', page: 41, createdAt: '2026-12-15T23:31:00' },
      { id: 'q7', bookId: 'b4', text: '꿈을 파는 가게에도 문 닫는 시간은 있다.', page: 76, createdAt: '2025-12-02T22:00:00' },
      { id: 'q8', bookId: 'b6', text: '우리는 너무 느려서 서로를 만난다. 그래서 서로를 기억한다.', page: 12, createdAt: '2026-12-22T10:05:00' }
    ],
    awards: [
      { id: 'a1', year: 2026, category: 'fiction',    bookId: 'b1' },
      { id: 'a2', year: 2026, category: 'nonfiction', bookId: 'b2' },
      { id: 'a3', year: 2026, category: 'quote',      quoteId: 'q5' },
      { id: 'a4', year: 2026, category: 'author',     bookId: 'b1' }
    ],
    meta: { owner: '수진님', shelfName: '수진님의 인생책장' }
  };

  /* ---------- 어댑터 ---------- */
  var adapters = {
    localStorage: {
      load: function () {
        try {
          var raw = window.localStorage.getItem(STORAGE_KEY);
          return raw ? JSON.parse(raw) : null;
        } catch (e) { return null; }
      },
      lastError: null,
      save: function (state) {
        try {
          window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
          this.lastError = null;
          return true;
        } catch (e) { this.lastError = e; return false; }
      }
    }
    /* notion API / JSON 파일 어댑터 자리 — 위 파일 머리말의 예시 참고 */
  };

  var adapter = adapters.localStorage;
  var state = null;
  var listeners = [];
  var initPromise = null;

  /* ---------- 유틸 ---------- */
  function clone(obj) { return JSON.parse(JSON.stringify(obj)); }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function todayISO() {
    var d = new Date();
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  }
  function uid(prefix) {
    return prefix + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  }
  function numOr(v, fallback) {
    var n = Number(v);
    return isFinite(n) ? n : fallback;
  }
  function clampRating(v) {
    var n = numOr(v, 0);
    if (n < 0) n = 0;
    if (n > 5) n = 5;
    return Math.round(n * 2) / 2;
  }
  function cleanDate(v) {
    if (!v) return '';
    var m = String(v).match(/^\d{4}-\d{2}-\d{2}/);
    return m ? m[0] : '';
  }
  /* 책등 흰 여백 자르기(좌우 spineTrim · 위아래 spineTrimY, 각 0~48%, 0.1% 단위) — 옛 데이터(필드 없음)는 0으로 호환 */
  function clampSpineTrim(v) {
    var n = numOr(v, 0);
    if (n < 0) n = 0;
    if (n > 48) n = 48;
    return Math.round(n * 10) / 10;
  }
  function normalizeBook(b) {
    var status = BOOK_STATUS[b && b.status] ? b.status : 'planned';
    var book = {
      id: (b && b.id) || uid('b'),
      title: String((b && b.title) || '제목 없음').trim() || '제목 없음',
      author: String((b && b.author) || '').trim(),
      color: (/^#[0-9a-fA-F]{6}$/.test(b && b.color) ? b.color : '#3A3835'),
      coverUrl: String((b && b.coverUrl) || '').trim(),
      spineUrl: String((b && b.spineUrl) || '').trim(),
      spineTrim: clampSpineTrim(b && b.spineTrim),
      spineTrimY: clampSpineTrim(b && b.spineTrimY),
      pages: Math.max(0, Math.round(numOr(b && b.pages, 0))),
      genre: String((b && b.genre) || '').trim(),
      status: status,
      startDate: cleanDate(b && b.startDate),
      finishDate: cleanDate(b && b.finishDate),
      rating: clampRating(b && b.rating),
      review: String((b && b.review) || ''),
      favorite: status === 'finished' ? !!(b && b.favorite) : false,
      createdAt: (b && b.createdAt) || new Date().toISOString()
    };
    return book;
  }
  function normalizeQuote(q) {
    return {
      id: (q && q.id) || uid('q'),
      bookId: String((q && q.bookId) || ''),
      text: String((q && q.text) || '').trim(),
      page: Math.max(0, Math.round(numOr(q && q.page, 0))),
      createdAt: (q && q.createdAt) || new Date().toISOString()
    };
  }
  function normalizeAward(a) {
    var cat = AWARD_CATEGORIES.filter(function (c) { return c.key === (a && a.category); })[0];
    if (!cat) return null;
    var out = { id: (a && a.id) || uid('a'), year: Math.round(numOr(a && a.year, new Date().getFullYear())), category: cat.key };
    if (cat.field === 'quoteId') out.quoteId = String((a && a.quoteId) || '');
    else out.bookId = String((a && a.bookId) || '');
    return out;
  }
  function normalizeState(raw) {
    var src = raw && typeof raw === 'object' ? raw : {};
    var out = {
      version: SCHEMA_VERSION,
      books: (Array.isArray(src.books) ? src.books : []).map(normalizeBook),
      quotes: (Array.isArray(src.quotes) ? src.quotes : []).map(normalizeQuote).filter(function (q) { return q.text; }),
      awards: (Array.isArray(src.awards) ? src.awards : []).map(normalizeAward).filter(Boolean),
      meta: Object.assign({}, clone(SEED.meta), (src.meta && typeof src.meta === 'object') ? src.meta : {})
    };
    return out;
  }

  /* ---------- 이벤트 ---------- */
  function emit(type, detail) {
    listeners.slice().forEach(function (fn) {
      try { fn(store.getState(), { type: type, detail: detail || null }); } catch (e) { console.warn('[BookshelfStore] listener error', e); }
    });
  }
  function isQuotaError(err) {
    if (!err) return false;
    return err.name === 'QuotaExceededError' || err.name === 'NS_ERROR_DOM_QUOTA_REACHED' || err.code === 22 || err.code === 1014;
  }
  /* 저장 결과를 돌려줘요. 실패(용량 초과 등)하면 이벤트를 보내지 않고 호출한 쪽이 되돌릴 수 있게 해요. */
  function persist() {
    var ok = false, err = null;
    try {
      var r = adapter.save(state);
      ok = (r === undefined) ? true : !!r;
      if (!ok) err = adapter.lastError || null;
    } catch (e) { err = e; ok = false; }
    if (!ok) {
      var result = { ok: false, quota: isQuotaError(err), error: err || null };
      store.lastSaveResult = result;
      console.warn('[BookshelfStore] save failed', err);
      return result;
    }
    store.lastSaveResult = { ok: true, quota: false, error: null };
    return store.lastSaveResult;
  }
  function commit(type, detail) {
    var res = persist();
    if (res.ok) emit(type, detail);
    return res;
  }
  /* 저장 실패 시 직전 상태로 되돌리기 */
  function restoreSnapshot(snapshot) {
    try { state = JSON.parse(snapshot); } catch (e) {}
  }

  /* ---------- 연도 계산 ---------- */
  function yearOfBook(book) {
    if (!book) return null;
    if (book.status === 'finished' && book.finishDate) return Number(book.finishDate.slice(0, 4));
    if (book.startDate) return Number(book.startDate.slice(0, 4));
    if (book.finishDate) return Number(book.finishDate.slice(0, 4));
    return null;
  }
  function isNonfiction(genre) {
    var g = String(genre || '');
    return NONFICTION_WORDS.some(function (w) { return g.indexOf(w) !== -1; });
  }

  /* ---------- 공개 API ---------- */
  var store = {
    BOOK_STATUS: BOOK_STATUS,
    AWARD_CATEGORIES: AWARD_CATEGORIES,
    isNonfiction: isNonfiction,
    yearOfBook: yearOfBook,
    todayISO: todayISO,
    /* 마지막 저장 결과 { ok, quota, error } — 용량 초과(QuotaExceededError) 안내용 */
    lastSaveResult: { ok: true, quota: false, error: null },

    /* 처음 한 번만 불러도 되고, 여러 번 불러도 안전합니다. */
    init: function () {
      if (initPromise) return initPromise;
      initPromise = (function () {
        var loaded = null;
        try { loaded = adapter.load(); } catch (e) { loaded = null; }
        if (loaded) state = normalizeState(loaded);
        else { state = normalizeState(clone(SEED)); persist(); }
        return Promise.resolve(state);
      })();
      return initPromise;
    },

    /* 어댑터 교체(나중에 Notion API / JSON 연동용) */
    useAdapter: function (custom) {
      if (custom && typeof custom.load === 'function' && typeof custom.save === 'function') {
        adapter = custom;
        initPromise = null;
        state = null;
      }
    },

    subscribe: function (fn) {
      if (typeof fn !== 'function') return function () {};
      listeners.push(fn);
      return function () { listeners = listeners.filter(function (l) { return l !== fn; }); };
    },

    getState: function () { return state || { books: [], quotes: [], awards: [], meta: {} }; },
    getBooks: function () { return store.getState().books.slice(); },
    getBook: function (id) { return store.getState().books.filter(function (b) { return b.id === id; })[0] || null; },
    getQuotes: function (bookId) {
      var qs = store.getState().quotes.slice();
      if (bookId) qs = qs.filter(function (q) { return q.bookId === bookId; });
      return qs.sort(function (a, b) { return String(b.createdAt).localeCompare(String(a.createdAt)); });
    },
    getQuote: function (id) { return store.getState().quotes.filter(function (q) { return q.id === id; })[0] || null; },
    getAwards: function (year) {
      var as = store.getState().awards.slice();
      if (year !== undefined && year !== null && year !== 'all') as = as.filter(function (a) { return a.year === Number(year); });
      return as;
    },
    getAward: function (year, category) {
      return store.getState().awards.filter(function (a) { return a.year === Number(year) && a.category === category; })[0] || null;
    },
    getYears: function () {
      var ys = {};
      store.getState().books.forEach(function (b) { var y = yearOfBook(b); if (y) ys[y] = true; });
      store.getState().awards.forEach(function (a) { ys[a.year] = true; });
      return Object.keys(ys).map(Number).sort(function (a, b) { return b - a; });
    },
    /* 상태별로 완독 연도가 있는 연도 목록(책장 필터용: 완독한 책만) */
    getShelfYears: function () {
      var ys = {};
      store.getState().books.forEach(function (b) {
        if (b.status === 'finished' && b.finishDate) ys[Number(b.finishDate.slice(0, 4))] = true;
      });
      return Object.keys(ys).map(Number).sort(function (a, b) { return b - a; });
    },

    /* ---------- 책 ---------- */
    isFavoriteLimitReached: function (bookLike, ignoreId) {
      if (!bookLike) return false;
      var y = yearOfBook(bookLike);
      var count = store.getState().books.filter(function (b) {
        return b.id !== ignoreId && b.status === 'finished' && b.favorite && yearOfBook(b) === y;
      }).length;
      return count >= FAVORITE_LIMIT_PER_YEAR;
    },
    addBook: function (data) {
      var snapshot = JSON.stringify(state);
      var book = normalizeBook(Object.assign({}, data));
      if (!book.createdAt) book.createdAt = new Date().toISOString();
      if (book.status === 'reading' && !book.startDate) book.startDate = todayISO();
      if (book.status === 'finished' && !book.finishDate) book.finishDate = todayISO();
      if (book.favorite && store.isFavoriteLimitReached(book, null)) book.favorite = false;
      store.getState().books.push(book);
      var res = commit('book:add', { id: book.id });
      if (!res.ok) { restoreSnapshot(snapshot); return null; }
      return book;
    },
    updateBook: function (id, patch) {
      var books = store.getState().books;
      var idx = books.findIndex(function (b) { return b.id === id; });
      if (idx === -1) return null;
      var snapshot = JSON.stringify(state);
      var prev = books[idx];
      var next = normalizeBook(Object.assign({}, prev, patch, { id: prev.id, createdAt: prev.createdAt }));
      if (patch && patch.status && patch.status !== prev.status) {
        if (next.status === 'reading' && !next.startDate) next.startDate = todayISO();
        if (next.status === 'finished' && !next.finishDate) next.finishDate = todayISO();
        if (next.status === 'planned') { next.startDate = cleanDate(patch.startDate !== undefined ? patch.startDate : prev.startDate); next.finishDate = cleanDate(patch.finishDate !== undefined ? patch.finishDate : prev.finishDate); }
      }
      if (next.favorite && store.isFavoriteLimitReached(next, id)) next.favorite = false;
      books[idx] = next;
      var res = commit('book:update', { id: id });
      if (!res.ok) { restoreSnapshot(snapshot); return null; }
      return next;
    },
    deleteBook: function (id) {
      var st = store.getState();
      var book = store.getBook(id);
      if (!book) return false;
      var snapshot = JSON.stringify(state);
      st.books = st.books.filter(function (b) { return b.id !== id; });
      var removedQuoteIds = {};
      st.quotes = st.quotes.filter(function (q) {
        if (q.bookId === id) { removedQuoteIds[q.id] = true; return false; }
        return true;
      });
      st.awards = st.awards.filter(function (a) {
        if (a.bookId === id) return false;
        if (a.quoteId && removedQuoteIds[a.quoteId]) return false;
        return true;
      });
      var res = commit('book:delete', { id: id });
      if (!res.ok) { restoreSnapshot(snapshot); return false; }
      return true;
    },
    setStatus: function (id, status) {
      if (!BOOK_STATUS[status]) return null;
      return store.updateBook(id, { status: status });
    },
    toggleFavorite: function (id) {
      var book = store.getBook(id);
      if (!book) return { ok: false, reason: 'missing' };
      if (book.status !== 'finished') return { ok: false, reason: 'not-finished' };
      if (!book.favorite && store.isFavoriteLimitReached(book, id)) {
        return { ok: false, reason: 'limit', favorite: false };
      }
      var next = store.updateBook(id, { favorite: !book.favorite });
      return { ok: true, favorite: next.favorite };
    },

    /* ---------- 구절 ---------- */
    addQuote: function (data) {
      var q = normalizeQuote(Object.assign({}, data));
      if (!q.text) return null;
      store.getState().quotes.unshift(q);
      commit('quote:add', { id: q.id });
      return q;
    },
    updateQuote: function (id, patch) {
      var qs = store.getState().quotes;
      var idx = qs.findIndex(function (q) { return q.id === id; });
      if (idx === -1) return null;
      var prev = qs[idx];
      var next = normalizeQuote(Object.assign({}, prev, patch, { id: prev.id, createdAt: prev.createdAt }));
      if (!next.text) return null;
      qs[idx] = next;
      commit('quote:update', { id: id });
      return next;
    },
    deleteQuote: function (id) {
      var st = store.getState();
      if (!store.getQuote(id)) return false;
      st.quotes = st.quotes.filter(function (q) { return q.id !== id; });
      st.awards = st.awards.filter(function (a) { return a.quoteId !== id; });
      commit('quote:delete', { id: id });
      return true;
    },

    /* ---------- 어워드 ---------- */
    setAward: function (year, category, ref) {
      var cat = AWARD_CATEGORIES.filter(function (c) { return c.key === category; })[0];
      if (!cat || !ref) return null;
      var st = store.getState();
      var existing = st.awards.filter(function (a) { return a.year === Number(year) && a.category === category; })[0];
      var value = String(ref[cat.field] || '');
      if (!value) return null;
      if (existing) {
        if (cat.field === 'quoteId') { existing.quoteId = value; delete existing.bookId; }
        else { existing.bookId = value; delete existing.quoteId; }
        commit('award:update', { year: Number(year), category: category });
        return existing;
      }
      var award = { id: uid('a'), year: Number(year), category: category };
      award[cat.field] = value;
      st.awards.push(award);
      commit('award:update', { year: Number(year), category: category });
      return award;
    },
    clearAward: function (year, category) {
      var st = store.getState();
      var before = st.awards.length;
      st.awards = st.awards.filter(function (a) { return !(a.year === Number(year) && a.category === category); });
      if (st.awards.length === before) return false;
      commit('award:update', { year: Number(year), category: category });
      return true;
    },

    /* ---------- 백업 / 복원 ---------- */
    exportData: function () { return JSON.stringify(store.getState(), null, 2); },
    importData: function (input) {
      var parsed = typeof input === 'string' ? JSON.parse(input) : input;
      if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.books)) {
        throw new Error('책 목록(books)이 들어 있지 않아요.');
      }
      state = normalizeState(parsed);
      commit('state:import', null);
      return true;
    },
    reset: function () {
      state = normalizeState(clone(SEED));
      commit('state:reset', null);
      return state;
    }
  };

  window.BOOK_STATUS = BOOK_STATUS;
  window.AWARD_CATEGORIES = AWARD_CATEGORIES;
  window.BookshelfStore = store;
})();
