/*!
 * 수진님의 인생책장 — data.js (데이터 레이어 · Cloudflare Worker ↔ 노션 실시간 동기화)
 * ------------------------------------------------------------------
 * window.BookshelfStore 하나만 거쳐서 모든 데이터를 읽고 씁니다.
 *
 *  · 캐시   : localStorage('sujin-bookshelf:v1') → 앱을 열면 0ms 로 즉시 렌더
 *  · 원본   : 노션 DB 3개 (📚 책 목록 · ✍️ 인상 깊은 구절 · 🏆 연간 독서 어워드)
 *             ↔ Cloudflare Worker(https://sujin-bookshelf-api.sooujin.workers.dev)
 *  · 앱을 열면 백그라운드에서 GET /api/data 로 최신 노션 데이터를 받아와 자동 갱신하고
 *    window.dispatchEvent(new CustomEvent('bookshelf:synced')) 로 열린 화면을 다시 그립니다.
 *  · 추가·수정·삭제는 "낙관적 UI 반영 + 즉시 API 호출" 이고, 실패하면 토스트 안내 후 자동 롤백합니다.
 *  · 사진(data:image/...)은 Worker KV에 올려 짧은 URL로 바꾼 뒤 노션에 저장합니다.
 *  · 비밀 키(노션 토큰 등)는 이 파일에 없습니다. 공개 Worker 주소(API_BASE)만 있습니다.
 */
(function () {
  'use strict';

  var STORAGE_KEY = 'sujin-bookshelf:v1';
  var SCHEMA_VERSION = 1;

  /* 공개 Cloudflare Worker 주소 (비밀 키 아님) */
  var API_BASE = 'https://sujin-bookshelf-api.sooujin.workers.dev';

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

  /* ---------- 샘플 데이터 (노션에 연결하지 못했을 때만 보이는 예시) ---------- */
  var SEED = {
    version: SCHEMA_VERSION,
    books: [
      {
        id: 'b1', title: '채식주의자', author: '한강', color: '#2D4036', coverUrl: '', spineUrl: '', spineTrim: 0, spineTrimY: 0,
        pages: 247, genre: '문학', status: 'finished',
        startDate: '2026-01-05', finishDate: '2026-01-18',
        rating: 5, review: '욕망과 폭력이 뒤섞인 문장이 오래 남았다.', fullReview: '', favorite: true,
        createdAt: '2026-01-18T09:00:00'
      },
      {
        id: 'b2', title: '빅터 프랭클의 죽음의 수용소에서', author: '빅터 프랭클', color: '#1E242B', coverUrl: '', spineUrl: '', spineTrim: 0, spineTrimY: 0,
        pages: 216, genre: '인문', status: 'finished',
        startDate: '2026-06-10', finishDate: '2026-06-24',
        rating: 5, review: '고통 속에서도 의미를 고르는 힘.', fullReview: '', favorite: true,
        createdAt: '2026-06-24T09:00:00'
      },
      {
        id: 'b3', title: '불편한 편의점', author: '김호연', color: '#B48A3E', coverUrl: '', spineUrl: '', spineTrim: 0, spineTrimY: 0,
        pages: 300, genre: '소설', status: 'finished',
        startDate: '2026-11-20', finishDate: '2026-12-03',
        rating: 4.5, review: '다정한 사람들이 모인 동네 냄새가 났다.', fullReview: '', favorite: false,
        createdAt: '2026-12-03T09:00:00'
      },
      {
        id: 'b4', title: '달러구트 꿈 백화점', author: '이미예', color: '#5E2C30', coverUrl: '', spineUrl: '', spineTrim: 0, spineTrimY: 0,
        pages: 304, genre: '판타지', status: 'finished',
        startDate: '2025-11-28', finishDate: '2025-12-12',
        rating: 4, review: '잠들기 전에 읽기 좋은 포근한 이야기.', fullReview: '', favorite: false,
        createdAt: '2025-12-12T09:00:00'
      },
      {
        id: 'b5', title: '작별인사', author: '김영하', color: '#3A3835', coverUrl: '', spineUrl: '', spineTrim: 0, spineTrimY: 0,
        pages: 320, genre: '소설', status: 'reading',
        startDate: '2026-12-14', finishDate: '',
        rating: 0, review: '', fullReview: '', favorite: false,
        createdAt: '2026-12-14T09:00:00'
      },
      {
        id: 'b6', title: '우리가 빛의 속도로 갈 수 없다면', author: '김초엽', color: '#8A7355', coverUrl: '', spineUrl: '', spineTrim: 0, spineTrimY: 0,
        pages: 328, genre: 'SF', status: 'planned',
        startDate: '', finishDate: '',
        rating: 0, review: '', fullReview: '', favorite: false,
        createdAt: '2026-12-20T09:00:00'
      }
    ],
    quotes: [
      { id: 'q1', bookId: 'b1', text: '돌아갈 수 없는 사람은 앞으로 걸어가는 수밖에 없다.', page: '112', createdAt: '2026-01-12T22:10:00' },
      { id: 'q2', bookId: 'b2', text: '삶이 의미를 묻는 것이 아니라, 삶은 매 순간 내게 대답을 요구한다.', page: '94', createdAt: '2026-06-15T23:02:00' },
      { id: 'q3', bookId: 'b2', text: '가장 어두운 시간에도 사람은 작은 빛을 고를 수 있다.', page: '141', createdAt: '2026-06-20T21:40:00' },
      { id: 'q4', bookId: 'b3', text: '낯선 사람에게 건넨 따뜻한 한 마디가 동네의 온도를 바꿨다.', page: '22', createdAt: '2026-11-24T20:18:00' },
      { id: 'q5', bookId: 'b5', text: '작별은 늘 준비 없이 찾아오고, 우리는 그제야 뒤를 돌아본다.', page: '167', createdAt: '2026-12-18T22:45:00' },
      { id: 'q6', bookId: 'b5', text: '기억은 사라지지 않는다. 다만 다른 모양으로 남을 뿐이다.', page: '41', createdAt: '2026-12-15T23:31:00' },
      { id: 'q7', bookId: 'b4', text: '꿈을 파는 가게에도 문 닫는 시간은 있다.', page: '76', createdAt: '2025-12-02T22:00:00' },
      { id: 'q8', bookId: 'b6', text: '우리는 너무 느려서 서로를 만난다. 그래서 서로를 기억한다.', page: '12', createdAt: '2026-12-22T10:05:00' }
    ],
    awards: [
      { id: 'a1', year: 2026, category: 'fiction',    bookId: 'b1' },
      { id: 'a2', year: 2026, category: 'nonfiction', bookId: 'b2' },
      { id: 'a3', year: 2026, category: 'quote',      quoteId: 'q5' },
      { id: 'a4', year: 2026, category: 'author',     bookId: 'b1' }
    ],
    meta: { owner: '수진님', shelfName: '수진님의 인생책장' }
  };

  /* ---------- localStorage 캐시 어댑터 ---------- */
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
  };

  var adapter = adapters.localStorage;
  var state = null;
  var listeners = [];
  var initPromise = null;

  /* ---------- 동기화 상태 ---------- */
  var sync = { status: 'idle', lastSyncedAt: null, error: null, busy: false };
  var syncPromise = null;
  var syncQueued = false;
  var pendingOps = 0;
  var seqMap = {};
  var idAlias = {};
  var settingsTimer = null;
  var settingsPending = null;
  var remoteLostToastShown = false;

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
  /* 구절 쪽수는 문자열 그대로 — ‘123-125’, ‘123~125’, ‘12, 15’ 같은 연속 페이지도 저장.
     앞에 붙은 ‘p.’ 는 떼고 저장하고(표시할 때 UI.quotePageLabel 이 ‘p. ’ 를 한 번만 붙임), 옛 숫자 0 은 빈 값으로. */
  function cleanQuotePage(v) {
    if (v === null || v === undefined) return '';
    var s = String(v).trim();
    if (!s || s === '0') return '';
    s = s.replace(/^p\.\s*/i, '').replace(/^p\s+/i, '').trim();
    return s.slice(0, 40);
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
      fullReview: String((b && b.fullReview) || ''),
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
      page: cleanQuotePage(q && q.page),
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

  /* ---------- 알림 ---------- */
  function toast(msg, ms) {
    try {
      if (window.BookshelfUI && window.BookshelfUI.toast) window.BookshelfUI.toast(msg, ms || 3600);
    } catch (e) {}
  }
  function dispatch(type, detail) {
    try { window.dispatchEvent(new CustomEvent(type, { detail: detail || null })); } catch (e) {}
  }
  function setSync(status, detail) {
    sync.status = status;
    if (detail && detail.lastSyncedAt) sync.lastSyncedAt = detail.lastSyncedAt;
    sync.error = (detail && detail.error) || null;
    sync.busy = (status === 'syncing');
    dispatch('bookshelf:syncstate', store.getSyncState());
  }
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
  function rollback(snapshot, type, detail) {
    restoreSnapshot(snapshot);
    persist();
    emit(type || 'state:rollback', detail || null);
  }

  /* ---------- 원격 동기화 (Cloudflare Worker ↔ 노션) ---------- */
  function hasRemote() { return !!(API_BASE && typeof window.fetch === 'function'); }

  function remoteCall(method, path, body) {
    pendingOps++;
    var p = window.fetch(API_BASE + path, {
      method: method,
      headers: { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
      cache: 'no-store'
    }).then(function (res) {
      return res.text().then(function (txt) {
        var data = {};
        try { data = txt ? JSON.parse(txt) : {}; } catch (e) { data = {}; }
        if (!res.ok || data.ok === false) throw new Error((data && data.error) || ('HTTP ' + res.status));
        return data;
      });
    });
    var settle = function () {
      pendingOps = Math.max(0, pendingOps - 1);
      if (pendingOps === 0 && syncQueued) {
        syncQueued = false;
        setTimeout(function () { store.syncNow(); }, 150);
      }
    };
    p.then(settle, settle);
    return p;
  }

  function nextSeq(key) { seqMap[key] = (seqMap[key] || 0) + 1; return seqMap[key]; }
  function isLatest(key, seq) { return seqMap[key] === seq; }
  /* 임시 id → 노션 페이지 id 별칭 (방금 추가한 항목을 temp id로 계속 가리킬 수 있게) */
  function rid(id) {
    var cur = id, n = 0;
    while (idAlias[cur] && n < 5) { cur = idAlias[cur]; n++; }
    return cur;
  }

  /* 공용 설정을 방금 바꾼 직후에는(디바운스 저장 전) 다른 iframe·탭이 묻은 KV 설정을 덮어쓰지 않도록 표시 */
  var SETTINGS_DIRTY_KEY = 'sujin-bookshelf:settings-dirty';
  function markSettingsDirty() {
    try { window.localStorage.setItem(SETTINGS_DIRTY_KEY, String(Date.now())); } catch (e) {}
  }
  function isSettingsDirty() {
    try {
      var v = Number(window.localStorage.getItem(SETTINGS_DIRTY_KEY) || 0);
      return !!v && (Date.now() - v) < 5000;
    } catch (e) { return false; }
  }

  function applyRemoteSettings(s) {
    if (!s || typeof s !== 'object') return;
    if (isSettingsDirty()) return;
    var UI = window.BookshelfUI;
    if (!UI) return;
    window.__bookshelfApplyingRemote = true;
    try {
      if (typeof s.title === 'string') {
        var curTitle = UI.lsGet('sujin-bookshelf:title', '');
        if (String(curTitle || '') !== String(s.title)) UI.setShelfTitle(s.title);
      }
      if ((s.font === 'serif' || s.font === 'gothic') && UI.getFont() !== s.font) UI.setFont(s.font);
      if ((s.mode === 'light' || s.mode === 'dark' || s.mode === 'auto') && UI.getMode() !== s.mode) UI.setMode(s.mode);
      if (s.quoteDesign === 'simple' || s.quoteDesign === 'sticky') {
        var curDesign = UI.lsGet('sujin-bookshelf:quote-design', 'simple');
        if (curDesign !== s.quoteDesign) UI.lsSet('sujin-bookshelf:quote-design', s.quoteDesign);
      }
      dispatch('bookshelf:settings', s);
    } finally {
      window.__bookshelfApplyingRemote = false;
    }
  }

  function fetchRemoteData(timeoutMs) {
    var ctrl = null, timer = null;
    var opts = { method: 'GET', cache: 'no-store' };
    try {
      if (typeof AbortController === 'function') {
        ctrl = new AbortController();
        opts.signal = ctrl.signal;
        timer = setTimeout(function () { try { ctrl.abort(); } catch (e) {} }, timeoutMs || 12000);
      }
    } catch (e) {}
    return window.fetch(API_BASE + '/api/data', opts).then(function (res) {
      if (timer) clearTimeout(timer);
      if (!res.ok) throw new Error('HTTP ' + res.status);
      return res.json();
    }, function (err) {
      if (timer) clearTimeout(timer);
      throw err;
    }).then(function (d) {
      if (!d || d.ok === false) throw new Error((d && d.error) || '응답 형식이 올바르지 않아요');
      return d;
    });
  }

  function runSync(manual) {
    if (!hasRemote()) return Promise.resolve(state);
    if (syncPromise) return syncPromise;
    if (pendingOps > 0) { syncQueued = true; return Promise.resolve(state); }
    setSync('syncing');
    syncPromise = fetchRemoteData(manual ? 15000 : 12000).then(function (d) {
      syncPromise = null;
      if (pendingOps > 0) { syncQueued = true; return state; }
      var prevMeta = (state && state.meta) || clone(SEED.meta);
      state = normalizeState({ books: d.books || [], quotes: d.quotes || [], awards: d.awards || [], meta: prevMeta });
      persist();
      applyRemoteSettings(d.settings || {});
      remoteLostToastShown = false;
      setSync('ok', { lastSyncedAt: d.updatedAt || new Date().toISOString() });
      emit('state:sync', { counts: { books: state.books.length, quotes: state.quotes.length, awards: state.awards.length } });
      dispatch('bookshelf:synced', {
        updatedAt: sync.lastSyncedAt,
        books: state.books.length,
        quotes: state.quotes.length,
        awards: state.awards.length
      });
      return state;
    }).catch(function (err) {
      syncPromise = null;
      setSync('error', { error: (err && err.message) || '연결 실패' });
      /* 일시적인 네트워크·서버 오류면 4초 뒤 한 번 더 조용히 재시도 */
      if (!manual) setTimeout(function () { if (sync.status !== 'ok' && pendingOps === 0) runSync(false); }, 4000);
      return null;
    });
    return syncPromise;
  }

  /* 신규 항목의 임시 id → 노션 페이지 id 로 교체 */
  function reconcileId(oldId, newId, kind) {
    if (!oldId || !newId || oldId === newId) return;
    idAlias[oldId] = newId;
    if (kind === 'book') {
      state.books.forEach(function (b) { if (b.id === oldId) b.id = newId; });
      state.quotes.forEach(function (q) { if (q.bookId === oldId) q.bookId = newId; });
      state.awards.forEach(function (a) { if (a.bookId === oldId) a.bookId = newId; });
    } else if (kind === 'quote') {
      state.quotes.forEach(function (q) { if (q.id === oldId) q.id = newId; });
      state.awards.forEach(function (a) { if (a.quoteId === oldId) a.quoteId = newId; });
    } else if (kind === 'award') {
      state.awards.forEach(function (a) { if (a.id === oldId) a.id = newId; });
    }
    persist();
    emit(kind + ':update', { id: newId, fromId: oldId, reconciled: true });
  }

  function bookInfoOf(book) {
    return book ? { title: book.title, author: book.author, color: book.color } : null;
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
    API_BASE: API_BASE,
    BOOK_STATUS: BOOK_STATUS,
    AWARD_CATEGORIES: AWARD_CATEGORIES,
    isNonfiction: isNonfiction,
    yearOfBook: yearOfBook,
    todayISO: todayISO,
    /* 마지막 저장 결과 { ok, quota, error } — 용량 초과(QuotaExceededError) 안내용 */
    lastSaveResult: { ok: true, quota: false, error: null },

    isRemote: function () { return hasRemote(); },
    getSyncState: function () {
      return { status: sync.status, lastSyncedAt: sync.lastSyncedAt, error: sync.error, busy: sync.busy };
    },
    /* 지금 새로고침 — 노션 최신 데이터를 받아와 갱신 */
    syncNow: function () { return runSync(true); },
    /* 앱을 열었을 때 백그라운드 동기화 (조용히) */
    backgroundSync: function () { return runSync(false); },

    /* 사진(data:image/...) → Worker KV 업로드 후 짧은 URL 반환. 이미 http 주소면 그대로. */
    uploadImage: function (dataUrl) {
      var s = String(dataUrl || '').trim();
      if (!/^data:image\//i.test(s)) return Promise.resolve(s);
      if (!hasRemote()) return Promise.resolve(s);
      return remoteCall('POST', '/api/images', { dataUrl: s }).then(function (d) { return d.url; });
    },

    /* 책장 제목·글꼴·화면모드·인용디자인 같은 공용 설정을 KV에 저장 (디바운스) */
    pushSettings: function (partial) {
      if (!partial || !hasRemote()) return;
      if (window.__bookshelfApplyingRemote) return;
      markSettingsDirty();
      settingsPending = Object.assign({}, settingsPending || {}, partial);
      clearTimeout(settingsTimer);
      settingsTimer = setTimeout(function () {
        var body = settingsPending;
        settingsPending = null;
        if (!body) return;
        remoteCall('PATCH', '/api/settings', body).then(function () {}).catch(function (err) {
          setSync('error', { error: (err && err.message) || '설정 저장 실패', lastSyncedAt: sync.lastSyncedAt });
          toast('설정을 노션에 저장하지 못했어요. 잠시 후 다시 시도해 주세요.');
        });
      }, 450);
    },

    /* 처음 한 번만 불러도 되고, 여러 번 불러도 안전합니다.
       캐시가 있으면 즉시 렌더 → 백그라운드 동기화, 캐시가 없으면 노션 데이터를 먼저 받아옵니다. */
    init: function () {
      if (initPromise) return initPromise;
      var loaded = null;
      try { loaded = adapter.load(); } catch (e) { loaded = null; }
      if (loaded) {
        state = normalizeState(loaded);
        initPromise = Promise.resolve(state);
        setTimeout(function () { runSync(false); }, 0);
        return initPromise;
      }
      if (hasRemote()) {
        initPromise = fetchRemoteData(8000).then(function (d) {
          state = normalizeState({ books: d.books || [], quotes: d.quotes || [], awards: d.awards || [], meta: SEED.meta });
          persist();
          applyRemoteSettings(d.settings || {});
          setSync('ok', { lastSyncedAt: d.updatedAt || new Date().toISOString() });
          return state;
        }).catch(function (err) {
          setSync('error', { error: (err && err.message) || '연결 실패' });
          state = normalizeState(clone(SEED));
          persist();
          return state;
        });
        return initPromise;
      }
      state = normalizeState(clone(SEED));
      persist();
      initPromise = Promise.resolve(state);
      return initPromise;
    },

    /* 어댑터 교체(추후 확장용) */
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
    getBook: function (id) { id = rid(id); return store.getState().books.filter(function (b) { return b.id === id; })[0] || null; },
    getQuotes: function (bookId) {
      var qs = store.getState().quotes.slice();
      if (bookId) qs = qs.filter(function (q) { return q.bookId === bookId; });
      return qs.sort(function (a, b) { return String(b.createdAt).localeCompare(String(a.createdAt)); });
    },
    getQuote: function (id) { id = rid(id); return store.getState().quotes.filter(function (q) { return q.id === id; })[0] || null; },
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
      if (hasRemote()) {
        var tempId = book.id;
        var payload = clone(book);
        remoteCall('POST', '/api/books', payload).then(function (d) {
          if (!d.book || !d.book.id) throw new Error('응답에 책 정보가 없어요');
          reconcileId(tempId, d.book.id, 'book');
          var idx = state.books.findIndex(function (b) { return b.id === d.book.id; });
          if (idx >= 0) {
            state.books[idx] = normalizeBook(Object.assign({}, state.books[idx], d.book, { id: d.book.id }));
            persist();
            emit('book:update', { id: d.book.id, remote: true });
          }
          setSync('ok', { lastSyncedAt: sync.lastSyncedAt });
        }).catch(function (err) {
          var had = state.books.some(function (b) { return b.id === tempId; });
          if (had) {
            state.books = state.books.filter(function (b) { return b.id !== tempId; });
            persist();
            emit('book:delete', { id: tempId, rollback: true });
            toast('노션에 책을 저장하지 못했어요. 인터넷 연결을 확인하고 다시 시도해 주세요.');
            dispatch('bookshelf:writeerror', { op: 'book:add', error: (err && err.message) || 'error' });
          }
        });
      }
      return book;
    },
    updateBook: function (id, patch) {
      id = rid(id);
      var books = store.getState().books;
      var idx = books.findIndex(function (b) { return b.id === id; });
      if (idx === -1) return null;
      var snapshot = JSON.stringify(state);
      var prev = clone(books[idx]);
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
      if (hasRemote()) {
        var key = 'book:' + id;
        var seq = nextSeq(key);
        remoteCall('PATCH', '/api/books/' + encodeURIComponent(id), clone(next)).then(function (d) {
          if (!isLatest(key, seq)) return;
          var i = state.books.findIndex(function (b) { return b.id === id; });
          if (i >= 0 && d.book) {
            state.books[i] = normalizeBook(Object.assign({}, state.books[i], d.book, { id: id }));
            persist();
            emit('book:update', { id: id, remote: true });
          }
          setSync('ok', { lastSyncedAt: sync.lastSyncedAt });
        }).catch(function (err) {
          if (!isLatest(key, seq)) return;
          var i = state.books.findIndex(function (b) { return b.id === id; });
          if (i >= 0) {
            state.books[i] = normalizeBook(prev);
            persist();
            emit('book:update', { id: id, rollback: true });
            toast('노션에 수정 내용을 저장하지 못했어요. 이전 내용으로 되돌렸어요.');
            dispatch('bookshelf:writeerror', { op: 'book:update', error: (err && err.message) || 'error' });
          }
        });
      }
      return next;
    },
    deleteBook: function (id) {
      id = rid(id);
      var st = store.getState();
      var book = store.getBook(id);
      if (!book) return false;
      var snapshot = JSON.stringify(state);
      var removedQuoteIds = {};
      var removedAwards = [];
      st.books = st.books.filter(function (b) { return b.id !== id; });
      st.quotes = st.quotes.filter(function (q) {
        if (q.bookId === id) { removedQuoteIds[q.id] = true; return false; }
        return true;
      });
      st.awards = st.awards.filter(function (a) {
        if (a.bookId === id) { removedAwards.push(a.id); return false; }
        if (a.quoteId && removedQuoteIds[a.quoteId]) { removedAwards.push(a.id); return false; }
        return true;
      });
      var res = commit('book:delete', { id: id });
      if (!res.ok) { restoreSnapshot(snapshot); return false; }
      if (hasRemote()) {
        var jobs = [remoteCall('DELETE', '/api/books/' + encodeURIComponent(id))];
        Object.keys(removedQuoteIds).forEach(function (qid) { jobs.push(remoteCall('DELETE', '/api/quotes/' + encodeURIComponent(qid))); });
        removedAwards.forEach(function (aid) { jobs.push(remoteCall('DELETE', '/api/awards/' + encodeURIComponent(aid))); });
        Promise.all(jobs).then(function () {
          setSync('ok', { lastSyncedAt: sync.lastSyncedAt });
        }).catch(function (err) {
          rollback(snapshot, 'state:rollback', { op: 'book:delete' });
          toast('노션에서 책을 지우지 못했어요. 잠시 후 다시 시도해 주세요.');
          dispatch('bookshelf:writeerror', { op: 'book:delete', error: (err && err.message) || 'error' });
        });
      }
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
      var snapshot = JSON.stringify(state);
      store.getState().quotes.unshift(q);
      var res = commit('quote:add', { id: q.id });
      if (!res.ok) { restoreSnapshot(snapshot); return null; }
      if (hasRemote()) {
        var tempId = q.id;
        var payload = { quote: { bookId: q.bookId, text: q.text, page: q.page }, book: bookInfoOf(store.getBook(q.bookId)) };
        remoteCall('POST', '/api/quotes', payload).then(function (d) {
          if (!d.quote || !d.quote.id) throw new Error('응답에 구절 정보가 없어요');
          reconcileId(tempId, d.quote.id, 'quote');
          var idx = state.quotes.findIndex(function (x) { return x.id === d.quote.id; });
          if (idx >= 0) {
            state.quotes[idx] = normalizeQuote(Object.assign({}, state.quotes[idx], d.quote, { id: d.quote.id }));
            persist();
            emit('quote:update', { id: d.quote.id, remote: true });
          }
          setSync('ok', { lastSyncedAt: sync.lastSyncedAt });
        }).catch(function (err) {
          var had = state.quotes.some(function (x) { return x.id === tempId; });
          if (had) {
            state.quotes = state.quotes.filter(function (x) { return x.id !== tempId; });
            persist();
            emit('quote:delete', { id: tempId, rollback: true });
            toast('노션에 구절을 저장하지 못했어요. 인터넷 연결을 확인하고 다시 시도해 주세요.');
            dispatch('bookshelf:writeerror', { op: 'quote:add', error: (err && err.message) || 'error' });
          }
        });
      }
      return q;
    },
    updateQuote: function (id, patch) {
      id = rid(id);
      var qs = store.getState().quotes;
      var idx = qs.findIndex(function (q) { return q.id === id; });
      if (idx === -1) return null;
      var snapshot = JSON.stringify(state);
      var prev = clone(qs[idx]);
      var next = normalizeQuote(Object.assign({}, prev, patch, { id: prev.id, createdAt: prev.createdAt }));
      if (!next.text) return null;
      qs[idx] = next;
      var res = commit('quote:update', { id: id });
      if (!res.ok) { restoreSnapshot(snapshot); return null; }
      if (hasRemote()) {
        var key = 'quote:' + id;
        var seq = nextSeq(key);
        var payload = { quote: { bookId: next.bookId, text: next.text, page: next.page }, book: bookInfoOf(store.getBook(next.bookId)) };
        remoteCall('PATCH', '/api/quotes/' + encodeURIComponent(id), payload).then(function (d) {
          if (!isLatest(key, seq)) return;
          var i = state.quotes.findIndex(function (x) { return x.id === id; });
          if (i >= 0 && d.quote) {
            state.quotes[i] = normalizeQuote(Object.assign({}, state.quotes[i], d.quote, { id: id }));
            persist();
            emit('quote:update', { id: id, remote: true });
          }
          setSync('ok', { lastSyncedAt: sync.lastSyncedAt });
        }).catch(function (err) {
          if (!isLatest(key, seq)) return;
          var i = state.quotes.findIndex(function (x) { return x.id === id; });
          if (i >= 0) {
            state.quotes[i] = normalizeQuote(prev);
            persist();
            emit('quote:update', { id: id, rollback: true });
            toast('노션에 구절 수정을 저장하지 못했어요. 이전 내용으로 되돌렸어요.');
            dispatch('bookshelf:writeerror', { op: 'quote:update', error: (err && err.message) || 'error' });
          }
        });
      }
      return next;
    },
    deleteQuote: function (id) {
      id = rid(id);
      var st = store.getState();
      if (!store.getQuote(id)) return false;
      var snapshot = JSON.stringify(state);
      var removedAwards = [];
      st.quotes = st.quotes.filter(function (q) { return q.id !== id; });
      st.awards = st.awards.filter(function (a) { if (a.quoteId === id) { removedAwards.push(a.id); return false; } return true; });
      var res = commit('quote:delete', { id: id });
      if (!res.ok) { restoreSnapshot(snapshot); return false; }
      if (hasRemote()) {
        var jobs = [remoteCall('DELETE', '/api/quotes/' + encodeURIComponent(id))];
        removedAwards.forEach(function (aid) { jobs.push(remoteCall('DELETE', '/api/awards/' + encodeURIComponent(aid))); });
        Promise.all(jobs).then(function () {
          setSync('ok', { lastSyncedAt: sync.lastSyncedAt });
        }).catch(function (err) {
          rollback(snapshot, 'state:rollback', { op: 'quote:delete' });
          toast('노션에서 구절을 지우지 못했어요. 잠시 후 다시 시도해 주세요.');
          dispatch('bookshelf:writeerror', { op: 'quote:delete', error: (err && err.message) || 'error' });
        });
      }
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

      function awardContext(award) {
        if (award.category === 'quote') {
          var q = store.getQuote(award.quoteId);
          return { quote: q ? { text: q.text, page: q.page } : null, book: q ? bookInfoOf(store.getBook(q.bookId)) : null };
        }
        return { book: bookInfoOf(store.getBook(award.bookId)) };
      }

      if (existing) {
        var snapshot = JSON.stringify(state);
        var idx = st.awards.findIndex(function (a) { return a.id === existing.id; });
        var prev = clone(existing);
        if (cat.field === 'quoteId') { existing.quoteId = value; delete existing.bookId; }
        else { existing.bookId = value; delete existing.quoteId; }
        var res = commit('award:update', { year: Number(year), category: category });
        if (!res.ok) { restoreSnapshot(snapshot); return prev; }
        if (hasRemote()) {
          var aid = existing.id;
          var key = 'award:' + aid;
          var seq = nextSeq(key);
          var payload = Object.assign({ award: clone(existing) }, awardContext(existing));
          remoteCall('PATCH', '/api/awards/' + encodeURIComponent(aid), payload).then(function () {
            if (isLatest(key, seq)) setSync('ok', { lastSyncedAt: sync.lastSyncedAt });
          }).catch(function (err) {
            if (!isLatest(key, seq)) return;
            var i = state.awards.findIndex(function (a) { return a.id === aid; });
            if (i >= 0) { state.awards[i] = normalizeAward(prev); persist(); emit('award:update', { year: Number(year), category: category, rollback: true }); }
            toast('노션에 어워드를 저장하지 못했어요. 이전 선택으로 되돌렸어요.');
            dispatch('bookshelf:writeerror', { op: 'award:update', error: (err && err.message) || 'error' });
          });
        }
        return existing;
      }
      var award = { id: uid('a'), year: Number(year), category: category };
      award[cat.field] = value;
      var snapshot2 = JSON.stringify(state);
      st.awards.push(award);
      var res2 = commit('award:update', { year: Number(year), category: category });
      if (!res2.ok) { restoreSnapshot(snapshot2); return null; }
      if (hasRemote()) {
        var tempId = award.id;
        var payload2 = Object.assign({ award: { year: award.year, category: award.category } }, awardContext(award));
        if (award.bookId) payload2.award.bookId = award.bookId;
        if (award.quoteId) payload2.award.quoteId = award.quoteId;
        remoteCall('POST', '/api/awards', payload2).then(function (d) {
          if (!d.award || !d.award.id) throw new Error('응답에 어워드 정보가 없어요');
          reconcileId(tempId, d.award.id, 'award');
        }).catch(function (err) {
          var had = state.awards.some(function (a) { return a.id === tempId; });
          if (had) {
            state.awards = state.awards.filter(function (a) { return a.id !== tempId; });
            persist();
            emit('award:update', { year: Number(year), category: category, rollback: true });
            toast('노션에 어워드를 저장하지 못했어요. 잠시 후 다시 시도해 주세요.');
            dispatch('bookshelf:writeerror', { op: 'award:add', error: (err && err.message) || 'error' });
          }
        });
      }
      return award;
    },
    clearAward: function (year, category) {
      var st = store.getState();
      var target = st.awards.filter(function (a) { return a.year === Number(year) && a.category === category; })[0];
      if (!target) return false;
      var snapshot = JSON.stringify(state);
      st.awards = st.awards.filter(function (a) { return !(a.year === Number(year) && a.category === category); });
      var res = commit('award:update', { year: Number(year), category: category });
      if (!res.ok) { restoreSnapshot(snapshot); return false; }
      if (hasRemote()) {
        var aid = target.id;
        remoteCall('DELETE', '/api/awards/' + encodeURIComponent(aid)).then(function () {
          setSync('ok', { lastSyncedAt: sync.lastSyncedAt });
        }).catch(function (err) {
          rollback(snapshot, 'award:update', { year: Number(year), category: category });
          toast('노션에서 어워드 선택을 풀지 못했어요. 잠시 후 다시 시도해 주세요.');
          dispatch('bookshelf:writeerror', { op: 'award:delete', error: (err && err.message) || 'error' });
        });
      }
      return true;
    },

    /* ---------- 백업 / 복원 (노션 연결 시: JSON 내보내기만; 가져오기·샘플 복원은 서버 원본을 덮지 않도록 막아요) ---------- */
    exportData: function () { return JSON.stringify(store.getState(), null, 2); },
    importData: function (input) {
      if (hasRemote()) throw new Error('노션 실시간 동기화 중에는 JSON 가져오기를 쓸 수 없어요. 노션 DB가 원본이에요.');
      var parsed = typeof input === 'string' ? JSON.parse(input) : input;
      if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.books)) {
        throw new Error('책 목록(books)이 없어요.');
      }
      state = normalizeState(parsed);
      commit('state:import', null);
      return true;
    },
    reset: function () {
      if (hasRemote()) {
        toast('노션 실시간 동기화 중에는 샘플 데이터로 되돌릴 수 없어요. 노션 DB가 원본이에요.');
        return store.getState();
      }
      state = normalizeState(clone(SEED));
      commit('state:reset', null);
      return state;
    }
  };

  window.BOOK_STATUS = BOOK_STATUS;
  window.AWARD_CATEGORIES = AWARD_CATEGORIES;
  window.BookshelfStore = store;
})();
