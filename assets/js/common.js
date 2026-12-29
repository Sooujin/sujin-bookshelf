/*!
 * 수진님의 인생책장 — common.js
 * 테마(글꼴·다크모드), 설정 팝오버, 모달, 토스트, 색 계산, 표지/별점 HTML, 캔버스 도우미
 * 에디토리얼 매거진 톤: 모노라인 1.4px SVG 아이콘 · 세리프/산스 대비
 */
(function () {
  'use strict';

  var LS_FONT = 'sujin-bookshelf:font';
  var LS_MODE = 'sujin-bookshelf:mode';
  var LS_TITLE = 'sujin-bookshelf:title';
  var DEFAULT_SHELF_TITLE = '수진님의 인생책장';
  var MODE_QUERY = null;

  var UI = {};
  window.BookshelfUI = UI;

  /* ============================================================
   * 1. 안전한 저장소 접근 (iframe/시크릿 모드에서도 죽지 않게)
   * ============================================================ */
  function lsGet(key, fallback) {
    try {
      var v = window.localStorage.getItem(key);
      return v === null ? fallback : v;
    } catch (e) { return fallback; }
  }
  function lsSet(key, value) {
    try { window.localStorage.setItem(key, value); return true; } catch (e) { return false; }
  }
  UI.lsGet = lsGet;
  UI.lsSet = lsSet;

  /* ============================================================
   * 2. 색 계산
   * ============================================================ */
  var Color = {
    norm: function (hex) {
      if (typeof hex !== 'string') return '#3a3835';
      var h = hex.trim();
      if (/^#[0-9a-f]{3}$/i.test(h)) h = '#' + h[1] + h[1] + h[2] + h[2] + h[3] + h[3];
      return /^#[0-9a-f]{6}$/i.test(h) ? h.toLowerCase() : '#3a3835';
    },
    hexToRgb: function (hex) {
      var h = Color.norm(hex);
      return { r: parseInt(h.slice(1, 3), 16), g: parseInt(h.slice(3, 5), 16), b: parseInt(h.slice(5, 7), 16) };
    },
    rgbToHex: function (r, g, b) {
      function c(v) { var n = Math.max(0, Math.min(255, Math.round(v))); return (n < 16 ? '0' : '') + n.toString(16); }
      return '#' + c(r) + c(g) + c(b);
    },
    mix: function (hexA, hexB, t) {
      var a = Color.hexToRgb(hexA), b = Color.hexToRgb(hexB);
      return Color.rgbToHex(a.r + (b.r - a.r) * t, a.g + (b.g - a.g) * t, a.b + (b.b - a.b) * t);
    },
    lighten: function (hex, t) { return Color.mix(hex, '#ffffff', t); },
    darken: function (hex, t) { return Color.mix(hex, '#000000', t); },
    rgba: function (hex, a) { var c = Color.hexToRgb(hex); return 'rgba(' + c.r + ',' + c.g + ',' + c.b + ',' + a + ')'; },
    luminance: function (hex) {
      var c = Color.hexToRgb(hex);
      var arr = [c.r, c.g, c.b].map(function (v) {
        v = v / 255;
        return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
      });
      return 0.2126 * arr[0] + 0.7152 * arr[1] + 0.0722 * arr[2];
    },
    /* 배경색 위에 올릴 글자색: 어두운 책은 오프화이트, 밝은 책은 잉크 */
    inkFor: function (hex) {
      return Color.luminance(hex) > 0.215 ? '#161616' : '#F2EFE8';
    }
  };
  UI.Color = Color;

  /* ============================================================
   * 3. 아이콘 (1.4px 모노라인 SVG 세트 · Lucide/Feather 스타일)
   * ============================================================ */
  var ICONS = {
    gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .34 1.87l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.7 1.7 0 0 0-1.87-.34 1.7 1.7 0 0 0-1.03 1.56V21a2 2 0 1 1-4 0v-.09a1.7 1.7 0 0 0-1.11-1.56 1.7 1.7 0 0 0-1.87.34l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.7 1.7 0 0 0 .34-1.87 1.7 1.7 0 0 0-1.56-1.03H3a2 2 0 1 1 0-4h.09a1.7 1.7 0 0 0 1.56-1.11 1.7 1.7 0 0 0-.34-1.87l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.7 1.7 0 0 0 1.87.34h.08a1.7 1.7 0 0 0 1.03-1.56V3a2 2 0 1 1 4 0v.09a1.7 1.7 0 0 0 1.03 1.56 1.7 1.7 0 0 0 1.87-.34l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.7 1.7 0 0 0-.34 1.87v.08a1.7 1.7 0 0 0 1.56 1.03H21a2 2 0 1 1 0 4h-.09a1.7 1.7 0 0 0-1.56 1.03z"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    heart: '<path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1 1.1L12 21l7.8-7.5 1-1.1a5.5 5.5 0 0 0 0-7.8z"/>',
    heartFill: '<path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1 1.1L12 21l7.8-7.5 1-1.1a5.5 5.5 0 0 0 0-7.8z" fill="currentColor" stroke="none"/>',
    edit: '<path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4z"/>',
    trash: '<path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M19 6l-1 14H6L5 6"/><path d="M10 11v6M14 11v6"/>',
    close: '<path d="M18 6 6 18M6 6l12 12"/>',
    chevronLeft: '<path d="M15 18l-6-6 6-6"/>',
    chevronRight: '<path d="M9 18l6-6-6-6"/>',
    chevronDown: '<path d="M6 9l6 6 6-6"/>',
    book: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>',
    quote: '<path d="M10 11H6a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v6c0 2.5-1.5 4-4 5"/><path d="M20 11h-4a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v6c0 2.5-1.5 4-4 5"/>',
    calendar: '<rect x="3" y="4" width="18" height="18" rx="1"/><path d="M16 2v4M8 2v4M3 10h18"/>',
    award: '<circle cx="12" cy="8" r="6"/><path d="M8.2 13.3 7 22l5-3 5 3-1.2-8.7"/>',
    panel: '<rect x="3" y="4" width="18" height="16" rx="1"/><path d="M9 4v16M15 4v16"/>',
    shelf: '<path d="M4 4h4v13H4zM10 7h4v10h-4zM16 5h4v12h-4z"/><path d="M2 20h20"/>',
    image: '<rect x="3" y="3" width="18" height="18" rx="1"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="M21 15l-5-5L5 21"/>',
    download: '<path d="M12 3v12M7 10l5 5 5-5M5 21h14"/>',
    external: '<path d="M14 4h6v6M20 4l-9 9"/><path d="M10 6H5a1 1 0 0 0-1 1v12a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-5"/>',
    copy: '<rect x="9" y="9" width="11" height="11" rx="1"/><path d="M5 15V5a2 2 0 0 1 2-2h10"/>',
    dots: '<circle cx="5" cy="12" r="1.3" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.3" fill="currentColor" stroke="none"/><circle cx="19" cy="12" r="1.3" fill="currentColor" stroke="none"/>',
    shuffle: '<path d="M16 3h5v5M4 20 21 3M21 16v5h-5M15 15l6 6M4 4l5 5"/>',
    check: '<path d="M20 6 9 17l-5-5"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    moon: '<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/>',
    monitor: '<rect x="2" y="3" width="20" height="14" rx="1"/><path d="M8 21h8M12 17v4"/>',
    bookmark: '<path d="M6 3h12v18l-6-4-6 4z"/>',
    bookmarkFill: '<path d="M6 3h12v18l-6-4-6 4z" fill="currentColor" stroke="none"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    refresh: '<path d="M3 12a9 9 0 0 1 15.5-6.3L21 8M21 3v5h-5M21 12a9 9 0 0 1-15.5 6.3L3 16M3 21v-5h5"/>',
    star: '<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>',
    pen: '<path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4z"/>',
    hash: '<path d="M4 9h16M4 15h16M10 3 8 21M16 3l-2 18"/>',
    layers: '<path d="M12 2 2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5"/>'
  };

  UI.icon = function (name, size) {
    size = size || 18;
    return '<svg class="ic" width="' + size + '" height="' + size + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (ICONS[name] || '') + '</svg>';
  };

  function hydrateIcons(root) {
    (root || document).querySelectorAll('[data-icon]').forEach(function (el) {
      if (el.dataset.iconDone) return;
      el.insertAdjacentHTML('afterbegin', UI.icon(el.dataset.icon, Number(el.dataset.iconSize) || 18));
      el.dataset.iconDone = '1';
    });
  }
  UI.hydrateIcons = hydrateIcons;

  /* 모노라인 별 5개 (별점 표시·입력 공용) */
  var STAR_D = 'M12 3.4l2.6 5.5 5.9.8-4.3 4.2 1 5.9L12 17l-5.2 2.8 1-5.9-4.3-4.2 5.9-.8z';
  function starRowSVG() {
    var s = '';
    for (var i = 0; i < 5; i++) {
      s += '<svg class="st" viewBox="0 0 24 24" aria-hidden="true"><path d="' + STAR_D + '"/></svg>';
    }
    return '<span class="stars-row">' + s + '</span>';
  }
  UI.starRowSVG = starRowSVG;

  /* ============================================================
   * 4. 글꼴 테마 · 다크 모드
   * ============================================================ */
  function getFont() { return lsGet(LS_FONT, 'serif') === 'gothic' ? 'gothic' : 'serif'; }
  function getMode() { var m = lsGet(LS_MODE, 'auto'); return (m === 'light' || m === 'dark') ? m : 'auto'; }
  function resolveMode(m) {
    if (m === 'auto') {
      try { return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'; } catch (e) { return 'light'; }
    }
    return m;
  }
  function applyFont(f) {
    document.documentElement.dataset.font = (f === 'gothic') ? 'gothic' : 'serif';
  }
  function applyMode(m) {
    var resolved = resolveMode(m);
    document.documentElement.dataset.theme = resolved;
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', resolved === 'dark' ? '#0F0F0E' : '#FFFFFF');
  }
  function pushSettings(partial) {
    try { if (window.BookshelfStore && window.BookshelfStore.pushSettings) window.BookshelfStore.pushSettings(partial); } catch (e) {}
  }
  function setFont(f) {
    f = (f === 'gothic') ? 'gothic' : 'serif';
    lsSet(LS_FONT, f);
    applyFont(f);
    try { document.dispatchEvent(new CustomEvent('bookshelf:themechange', { detail: { font: f, mode: getMode(), theme: document.documentElement.dataset.theme } })); } catch (e) {}
    pushSettings({ font: f });
  }
  function setMode(m) {
    if (m !== 'light' && m !== 'dark') m = 'auto';
    lsSet(LS_MODE, m);
    applyMode(m);
    try { document.dispatchEvent(new CustomEvent('bookshelf:themechange', { detail: { font: getFont(), mode: m, theme: document.documentElement.dataset.theme } })); } catch (e) {}
    pushSettings({ mode: m });
  }
  UI.getFont = getFont;
  UI.getMode = getMode;
  UI.setFont = setFont;
  UI.setMode = setMode;

  /* ---------- 4-1. 책장 제목 (기본 '수진님의 인생책장' · localStorage 저장 · 헤더·<title>·4:5 이미지에 반영) ---------- */
  var titleTemplate = null;
  function getShelfTitle() {
    var v = String(lsGet(LS_TITLE, '') || '').replace(/\s+/g, ' ').trim();
    return v || DEFAULT_SHELF_TITLE;
  }
  function applyShelfTitle() {
    var title = getShelfTitle();
    if (titleTemplate === null) titleTemplate = document.title || '';
    if (titleTemplate && titleTemplate.indexOf(DEFAULT_SHELF_TITLE) !== -1) {
      document.title = titleTemplate.split(DEFAULT_SHELF_TITLE).join(title);
    }
    document.querySelectorAll('[data-shelf-title]').forEach(function (el) { el.textContent = title; });
    document.querySelectorAll('a.brand').forEach(function (a) { a.setAttribute('aria-label', title + ' 홈'); });
    document.querySelectorAll('.hero[aria-label]').forEach(function (el) { el.setAttribute('aria-label', title + ' 소개'); });
  }
  function setShelfTitle(v) {
    var clean = String(v === null || v === undefined ? '' : v).replace(/\s+/g, ' ').trim().slice(0, 40);
    lsSet(LS_TITLE, clean);
    applyShelfTitle();
    try { document.dispatchEvent(new CustomEvent('bookshelf:titlechange', { detail: { title: getShelfTitle() } })); } catch (e) {}
    pushSettings({ title: clean });
  }

  /* 구절 쪽수 표시 도우미: '123-125' → 'p. 123-125'
     이미 'p.' 가 붙어 있으면 중복으로 붙이지 않고, 빈 값·옛 0 은 표시하지 않음 */
  UI.quotePageLabel = function (page) {
    var s = String(page === null || page === undefined ? '' : page).trim();
    if (!s || s === '0') return '';
    s = s.replace(/^p\.\s*/i, '').replace(/^p\s+/i, '').trim();
    if (!s) return '';
    return 'p. ' + s;
  };
  UI.DEFAULT_SHELF_TITLE = DEFAULT_SHELF_TITLE;
  UI.getShelfTitle = getShelfTitle;
  UI.setShelfTitle = setShelfTitle;
  UI.applyShelfTitle = applyShelfTitle;

  /* ============================================================
   * 5. 포맷 · 텍스트 도우미
   * ============================================================ */
  function escapeHtml(s) {
    return String(s === null || s === undefined ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function escapeAttr(s) { return escapeHtml(s); }
  UI.escape = escapeHtml;
  UI.escapeAttr = escapeAttr;

  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function todayISO() {
    var d = new Date();
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  }
  UI.todayISO = todayISO;

  function parseISO(iso) {
    var m = String(iso || '').match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (!m) return null;
    return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  }
  function toISO(date) { return date.getFullYear() + '-' + pad(date.getMonth() + 1) + '-' + pad(date.getDate()); }
  function fmtDate(iso, style) {
    var d = parseISO(iso);
    if (!d) return '';
    if (style === 'short') return (d.getMonth() + 1) + '.' + d.getDate();
    if (style === 'md') return (d.getMonth() + 1) + '월 ' + d.getDate() + '일';
    if (style === 'full') return d.getFullYear() + '. ' + (d.getMonth() + 1) + '. ' + d.getDate() + '.';
    if (style === 'dot') return d.getFullYear() + '.' + pad(d.getMonth() + 1) + '.' + pad(d.getDate());
    if (style === 'iso') return d.getFullYear() + '.' + pad(d.getMonth() + 1) + '.' + pad(d.getDate());
    return d.getFullYear() + '년 ' + (d.getMonth() + 1) + '월 ' + d.getDate() + '일';
  }
  function daysBetween(startISO, endISO) {
    var a = parseISO(startISO), b = parseISO(endISO);
    if (!a || !b) return 0;
    return Math.round((b - a) / 86400000) + 1;
  }
  var WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'];
  var MONTHS_EN = ['JANUARY', 'FEBRUARY', 'MARCH', 'APRIL', 'MAY', 'JUNE', 'JULY', 'AUGUST', 'SEPTEMBER', 'OCTOBER', 'NOVEMBER', 'DECEMBER'];
  UI.toISO = toISO;
  UI.parseISO = parseISO;
  UI.fmtDate = fmtDate;
  UI.daysBetween = daysBetween;
  UI.WEEKDAYS = WEEKDAYS;
  UI.MONTHS_EN = MONTHS_EN;

  /* 별점 HTML (0~5, 0.5 단위) — 모노라인 SVG 별 */
  function starsHTML(rating, opts) {
    opts = opts || {};
    var r = Math.max(0, Math.min(5, Number(rating) || 0));
    var pct = (r / 5) * 100;
    var label = r > 0 ? ('별점 ' + r + '점 (5점 만점)') : '별점 없음';
    return '<span class="stars' + (opts.small ? ' stars--sm' : '') + '" role="img" aria-label="' + label + '" title="' + label + '">' +
      '<span class="stars-base" aria-hidden="true">' + starRowSVG() + '</span>' +
      '<span class="stars-fill" style="width:' + pct + '%" aria-hidden="true">' + starRowSVG() + '</span>' +
      '</span>';
  }
  UI.starsHTML = starsHTML;

  /* 표지 HTML: 표지 이미지(URL)가 있으면 덮어씌우고, 없거나 실패하면 제목으로 만든 표지
     이미지가 있으면 cover.has-img — 기본 텍스트 표지(제목·작가·안쪽 프레임)는 숨기고 사진만 보여요 */
  function coverHTML(book, sizeClass) {
    var cls = sizeClass || 'cover--sm';
    var c = Color.norm(book && book.color);
    var ink = Color.inkFor(c);
    var title = escapeHtml((book && book.title) || '제목 없음');
    var author = escapeHtml((book && book.author) || '');
    var img = '';
    var hasImg = '';
    if (book && book.coverUrl) {
      hasImg = ' has-img';
      img = '<img class="cover-img" src="' + escapeAttr(book.coverUrl) + '" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.parentNode.classList.remove(\'has-img\');this.remove()">';
    }
    return '<span class="cover ' + cls + hasImg + '" style="--c:' + c + ';--c-ink:' + ink + '" aria-hidden="true">' +
      '<span class="cover-txt"><span class="cover-title">' + title + '</span>' +
      (author ? '<span class="cover-author">' + author + '</span>' : '') +
      '</span>' + img + '</span>';
  }
  UI.coverHTML = coverHTML;

  /* 책등 세로 제목 레이아웃: 글자를 한 자씩 세워 칸(열)에 나누고, 제목 길이에 맞게 글자 크기를 조절
     → { fs, padTop, padBottom, cols: ['채식', '주의자'], perCol }  (cols[0]이 오른쪽 첫 칸) */
  UI.spineLayout = function (title, w, h, opts) {
    opts = opts || {};
    var padTop = opts.padTop === undefined ? 16 : opts.padTop;
    var padBottom = opts.padBottom === undefined ? 14 : opts.padBottom;
    var maxFs = opts.max || 12.5;
    var minFs = opts.min || 8.5;
    var chars = Array.from(String(title || '').replace(/\s+/g, ''));
    if (!chars.length) chars = [' '];
    var n = chars.length;
    var innerH = Math.max(24, h - padTop - padBottom);
    var innerW = Math.max(14, w - (opts.sidePad === undefined ? 9 : opts.sidePad));
    var chosen = null;
    for (var fs = maxFs; fs >= minFs - 0.001; fs -= 0.5) {
      var step = fs * 1.06;
      var perCol = Math.max(1, Math.floor(innerH / step));
      var allowed = Math.max(1, Math.floor(innerW / (fs * 1.22)));
      if (Math.ceil(n / perCol) <= allowed) { chosen = { fs: fs, perCol: perCol }; break; }
    }
    if (!chosen) {
      var f2 = minFs;
      chosen = { fs: f2, perCol: Math.max(1, Math.floor(innerH / (f2 * 1.06))) };
    }
    var allowedCols = Math.max(1, Math.floor(innerW / (chosen.fs * 1.22)));
    var cap = allowedCols * chosen.perCol;
    if (n > cap) { chars = chars.slice(0, Math.max(1, cap - 1)).concat(['…']); n = chars.length; }
    var cols = [];
    for (var i = 0; i < n; i += chosen.perCol) cols.push(chars.slice(i, i + chosen.perCol).join(''));
    return { fs: chosen.fs, padTop: padTop, padBottom: padBottom, cols: cols, perCol: chosen.perCol };
  };

  /* 책등 제목 HTML: 세로 칸으로 나눠 한 글자씩 세워 뭉개지거나 잘리지 않게 */
  UI.spineTitleHTML = function (lay, cls) {
    var p = cls || 'spine';
    return '<span class="' + p + '-title" style="--fs:' + lay.fs + 'px;--pt:' + lay.padTop + 'px;--pb:' + lay.padBottom + 'px">' +
      lay.cols.map(function (col) {
        return '<span class="' + p + '-col">' + Array.from(col).map(function (ch) {
          return '<span class="' + p + '-ch">' + escapeHtml(ch) + '</span>';
        }).join('') + '</span>';
      }).join('') +
    '</span>';
  };

  /* ============================================================
   * 5-1. 양장본 책등 디테일 도우미 (HTML · 미니 책장 · 4:5 이미지 공용)
   * ============================================================ */
  function hashStr(s) {
    var h = 2166136261 >>> 0;
    s = String(s || '');
    for (var i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619) >>> 0;
    }
    return h >>> 0;
  }
  UI.hashStr = hashStr;

  /* 책등 흰 여백 자르기(spineTrim: 좌우, spineTrimY: 위·아래) 정규화 — 각 최대 48% */
  UI.MAX_SPINE_TRIM = 48;
  UI.normSpineTrim = function (v) {
    var n = Number(v);
    if (!isFinite(n)) n = 0;
    n = Math.max(0, Math.min(UI.MAX_SPINE_TRIM, n));
    return Math.round(n * 10) / 10;
  };
  UI.normSpineTrimY = UI.normSpineTrim;

  /* 책등 이미지(spineUrl) 비율에 딱 맞춘 책등 폭
     - 높이는 책 높이(h) 그대로 두고, 폭 = 잘라낸 알맹이의 가로/세로 비율 × h → 잘림·여백·찌그러짐 0
     - spineTrim(%) 만큼 좌우, spineTrimY(%) 만큼 위·아래를 잘라낸 알맹이 비율
         effRatio = ratio × (1 - 2·trim) / (1 - 2·trimY)
     - 아주 얇은 시집(정사각형 캔버스 가운데 폭 8~10%)도 정확히 꽂히도록 최소 폭 10px(높이 150 기준),
       아주 두꺼운 벽돌책(폭 80%)까지 원본 비율 그대로 보이도록 최대 120px.
       그 밖의 극단값(가로형 사진 등)만 클램프하고, 그때는 object-fit: contain 으로 사방 잘림 0 */
  UI.SPINE_IMG_MIN_W = 10;   /* 높이 150px 기준 최소 폭 */
  UI.SPINE_IMG_MAX_W = 120;  /* 높이 150px 기준 최대 폭 */
  UI.spineImgWidth = function (ratio, h, trim, trimY) {
    ratio = Number(ratio);
    if (!(ratio > 0) || !(h > 0)) return null;
    var t = UI.normSpineTrim(trim) / 100;
    var ty = UI.normSpineTrimY(trimY) / 100;
    var effRatio = ratio * (1 - 2 * t) / (1 - 2 * ty);
    if (!(effRatio > 0)) return null;
    var k = h / 150;
    var min = UI.SPINE_IMG_MIN_W * k;
    var max = UI.SPINE_IMG_MAX_W * k;
    var raw = effRatio * h;
    var w = Math.max(min, Math.min(max, raw));
    /* 0.1px 단위로 반올림해 원본 비율과 사실상 같은 상자 크기로 */
    w = Math.round(w * 10) / 10;
    return { w: w, exact: raw >= min - 0.05 && raw <= max + 0.05 };
  };

  /* 책등 두께·높이: 쪽수에 따른 실제 두께 차이 + 책마다 미세한 판형(높이) 리듬 */
  UI.spineDims = function (book, scale) {
    scale = (scale === undefined || scale === null) ? 1 : scale;
    var pages = Math.max(0, Number(book && book.pages) || 220);
    var seed = hashStr((book && (book.id || book.title)) || 'book');
    var w = 36 + Math.min(14, pages / 28) + ((seed % 3) - 1);
    var h = 136 + Math.min(18, pages / 22) + (((seed >>> 3) % 13) - 6);
    return { w: Math.max(20, Math.round(w * scale)), h: Math.round(h * scale) };
  };

  var NONFICTION_RE = /인문|비문학|철학|역사|과학|사회|경제|경영|자기계발|심리|종교|예술|기술|건강|교육|실용/;
  UI.spineIsNonfiction = function (book) {
    return NONFICTION_RE.test(String((book && book.genre) || ''));
  };

  /* 상단 마크: 장르(짧게) 또는 번호 */
  UI.spineMark = function (book, no) {
    var g = String((book && book.genre) || '').replace(/\s+/g, '');
    if (g) return g.length > 4 ? g.slice(0, 4) : g;
    if (no) return (no < 10 ? '0' : '') + no;
    return 'BOOK';
  };

  /* 책등 내부 HTML: 상단 마크 · 세로 제목 · 하단 저자 · 제본 밴드 · (있으면) 책등 이미지 */
  UI.spineInnerHTML = function (book, opts) {
    opts = opts || {};
    var p = opts.prefix || 'spine';
    var w = opts.w, h = opts.h;
    var padTop = opts.padTop === undefined ? 28 : opts.padTop;
    var padBottom = opts.padBottom === undefined ? 28 : opts.padBottom;
    var single = UI.spineIsNonfiction(book) ? ' is-single' : '';
    var lay = UI.spineLayout(book.title, w, h, {
      padTop: padTop, padBottom: padBottom,
      max: opts.max || 12.5, min: opts.min || 8,
      sidePad: opts.sidePad
    });
    /* 제목 블록(가장 긴 칸 기준)을 상단 마크와 하단 저자 사이 세로 중앙에 놓기 — 모든 칸은 같은 높이에서 시작 */
    var maxLen = 0;
    lay.cols.forEach(function (c) { maxLen = Math.max(maxLen, Array.from(c).length); });
    var innerH = Math.max(24, h - padTop - padBottom);
    var blockH = maxLen * lay.fs * 1.06;
    lay.padTop = Math.round((padTop + Math.max(0, (innerH - blockH) / 2)) * 100) / 100;
    var html = '';
    html += '<span class="' + p + '-band ' + p + '-band--top' + single + '" aria-hidden="true"></span>';
    html += '<span class="' + p + '-top" aria-hidden="true">' + escapeHtml(UI.spineMark(book, opts.no)) + '</span>';
    html += UI.spineTitleHTML(lay, p);
    if (book.author) html += '<span class="' + p + '-author" aria-hidden="true">' + escapeHtml(book.author) + '</span>';
    html += '<span class="' + p + '-band ' + p + '-band--bottom' + single + '" aria-hidden="true"></span>';
    if (book.favorite && opts.ribbon !== false) html += '<span class="' + p + '-ribbon" aria-hidden="true"></span>';
    if (book.spineUrl) {
      /* 4면 흰 여백 자르기(spineTrim 좌우 · spineTrimY 위·아래):
         상자 폭은 알맹이 비율만큼 줄고(호출부에서 spineImgWidth), 이미지는 상자보다 넓고·높게(1/(1-2t)배) 키워
         가운데 알맹이만 정확히 보이게 해요. object-fit: contain 이라 클램프된 극단값에서도 잘리지 않아요 */
      var tx = UI.normSpineTrim(book.spineTrim) / 100;
      var ty = UI.normSpineTrimY(book.spineTrimY) / 100;
      var fx = 1 / Math.max(0.04, 1 - 2 * tx);
      var fy = 1 / Math.max(0.04, 1 - 2 * ty);
      var imgStyle = 'width:' + (fx * 100).toFixed(3) + '%;height:' + (fy * 100).toFixed(3) + '%;' +
        'left:' + (-tx * fx * 100).toFixed(3) + '%;top:' + (-ty * fy * 100).toFixed(3) + '%';
      html += '<span class="' + p + '-media" aria-hidden="true"><img class="' + p + '-img" style="' + imgStyle + '" src="' + escapeAttr(book.spineUrl) + '" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="var h=this.closest(\'.has-img\');if(h)h.classList.remove(\'has-img\');this.parentNode.remove();"></span>';
    }
    return html;
  };

  /* ============================================================
   * 5-2. 표지 이미지 대표색 추출 (같은 출처/CORS 허용 시에만 · 실패하면 조용히 null)
   * ============================================================ */
  function rgbToHsl(r, g, b) {
    var max = Math.max(r, g, b), min = Math.min(r, g, b);
    var h = 0, s = 0, l = (max + min) / 2, d = max - min;
    if (d) {
      s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
      if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) / 6;
      else if (max === g) h = ((b - r) / d + 2) / 6;
      else h = ((r - g) / d + 4) / 6;
    }
    return { h: h, s: s, l: l };
  }
  function hslToRgb(h, s, l) {
    function hue(p, q, t) {
      if (t < 0) t += 1;
      if (t > 1) t -= 1;
      if (t < 1 / 6) return p + (q - p) * 6 * t;
      if (t < 1 / 2) return q;
      if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
      return p;
    }
    if (s === 0) return { r: l * 255, g: l * 255, b: l * 255 };
    var q = l < 0.5 ? l * (1 + s) : l + s - l * s;
    var p = 2 * l - q;
    return { r: hue(p, q, h + 1 / 3) * 255, g: hue(p, q, h) * 255, b: hue(p, q, h - 1 / 3) * 255 };
  }
  /* 추출한 색을 에디토리얼 책등 팔레트에 어울리게 아주 살짝 다듬기 (너무 흰색·검정·형광색 완화) */
  function toneForSpine(rgb) {
    var hsl = rgbToHsl(rgb.r / 255, rgb.g / 255, rgb.b / 255);
    var l = hsl.l, s = hsl.s;
    if (l > 0.82) l = 0.82 - (l - 0.82) * 0.32;
    if (l < 0.12) l = 0.12 + (0.12 - l) * 0.32;
    l = Math.max(0.10, Math.min(0.86, l));
    if (s > 0.68) s = 0.68 + (s - 0.68) * 0.4;
    var out = hslToRgb(hsl.h, s, l);
    return Color.rgbToHex(out.r, out.g, out.b);
  }

  UI.extractDominantColor = function (url) {
    return new Promise(function (resolve) {
      url = String(url || '').trim();
      if (!url) { resolve(null); return; }
      var img = new Image();
      img.crossOrigin = 'anonymous';
      var done = false;
      function finish(v) { if (done) return; done = true; resolve(v); }
      var timer = setTimeout(function () { finish(null); }, 5000);
      img.onload = function () {
        try {
          var cv = document.createElement('canvas');
          cv.width = 28; cv.height = 28;
          var ctx = cv.getContext('2d');
          var s = Math.min(img.naturalWidth || 0, img.naturalHeight || 0);
          if (!s) { clearTimeout(timer); finish(null); return; }
          ctx.drawImage(img, ((img.naturalWidth || s) - s) / 2, ((img.naturalHeight || s) - s) / 2, s, s, 0, 0, 28, 28);
          var data = ctx.getImageData(0, 0, 28, 28).data;
          var bins = {}, neutral = {};
          for (var i = 0; i < data.length; i += 4) {
            if (data[i + 3] < 160) continue;
            var r = data[i], g = data[i + 1], b = data[i + 2];
            var mx = Math.max(r, g, b), mn = Math.min(r, g, b);
            var lum = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
            var sat = mx === 0 ? 0 : (mx - mn) / mx;
            var key = ((r >> 4) << 8) | ((g >> 4) << 4) | (b >> 4);
            var bucket = (lum > 0.94 || lum < 0.045) ? neutral : bins;
            if (!bucket[key]) bucket[key] = { w: 0, r: 0, g: 0, b: 0 };
            var weight = 1 + sat * 1.8;
            bucket[key].w += weight;
            bucket[key].r += r * weight;
            bucket[key].g += g * weight;
            bucket[key].b += b * weight;
          }
          var use = Object.keys(bins).length ? bins : neutral;
          var best = null;
          Object.keys(use).forEach(function (k) { if (!best || use[k].w > best.w) best = use[k]; });
          clearTimeout(timer);
          if (!best) { finish(null); return; }
          finish(toneForSpine({ r: best.r / best.w, g: best.g / best.w, b: best.b / best.w }));
        } catch (e) {
          clearTimeout(timer);
          finish(null);
        }
      };
      img.onerror = function () { clearTimeout(timer); finish(null); };
      img.src = url;
    });
  };

  /* ============================================================
   * 5-3. 책등 흰 여백 자동 감지 + 사진 직접 업로드(리사이즈·압축 data URL)
   * ============================================================ */
  /* 캔버스 픽셀에서 4면(좌·우·위·아래)의 흰색·밝은 회색 여백 띠를 찾아 몇 %를 잘라낼지 계산
     - 가장자리부터 '거의 단색 밝은 픽셀'이 92% 이상인 열/행을 여백으로 봄 (R,G,B >= 228 & 채도 낮음, 또는 균일한 밝은 회색, 투명 픽셀)
     - 진짜 흰 책등일 수 있으니 안쪽 글자/디자인(어둡거나 색 있는 열/행)에서 멈추고 1~2px 여유 마진
     - 좌우 각 최대 48%, 위·아래 각 최대 48%, 남는 폭·높이 12px 이상, 자르는 양은 양쪽 대칭(spineTrim · spineTrimY) 기준
     - 위·아래는 좌우 여백을 뺀 가운데 알맹이 열 범위에서만 판단(흰 좌우 여백 때문에 모든 행이 흰 줄로 보이지 않게) */
  UI.analyzeSpineTrim = function (canvas) {
    try {
      var W = canvas.width, H = canvas.height;
      if (!W || !H) return null;
      var ctx = canvas.getContext('2d');
      var data = ctx.getImageData(0, 0, W, H).data;
      var MAX = UI.MAX_SPINE_TRIM / 100;
      function isLight(i) {
        if (data[i + 3] < 24) return true;
        var r = data[i], g = data[i + 1], b = data[i + 2];
        var mx = Math.max(r, g, b), mn = Math.min(r, g, b);
        return (mn >= 228 && (mx - mn) <= 24) || ((mx - mn) <= 10 && mn >= 205);
      }
      var rowStep = Math.max(1, Math.floor(H / 96));
      function colMargin(x) {
        var total = 0, light = 0;
        for (var y = Math.floor(rowStep / 2); y < H; y += rowStep) {
          total++;
          if (isLight((y * W + x) * 4)) light++;
        }
        return total > 0 && light / total >= 0.92;
      }
      var colStep = Math.max(1, Math.floor(W / 96));
      function rowMargin(y, x0, x1) {
        var total = 0, light = 0;
        for (var x = x0; x < x1; x += colStep) {
          total++;
          if (isLight((y * W + x) * 4)) light++;
        }
        return total > 0 && light / total >= 0.92;
      }
      /* ---- 좌우 ---- */
      var maxByW = Math.max(0, Math.floor((W - 12) / 2)); /* 최소 남는 폭 12px */
      var scanX = Math.min(Math.floor(W * MAX), maxByW);
      var left = 0;
      while (left < scanX && colMargin(left)) left++;
      var right = 0;
      while (right < scanX && colMargin(W - 1 - right)) right++;
      /* 가운데에 알맹이(어두운/색 있는 열)가 하나도 없으면 전부 흰 이미지 → 자르지 않음 */
      var hasContentX = false;
      for (var x = left; x < W - right; x++) { if (!colMargin(x)) { hasContentX = true; break; } }
      var marginX = W >= 160 ? 2 : 1; /* 안쪽 글자/디자인을 건드리지 않는 여유 마진 1~2px */
      var leftTrim = hasContentX ? Math.min(Math.max(0, left - marginX), scanX) : 0;
      var rightTrim = hasContentX ? Math.min(Math.max(0, right - marginX), scanX) : 0;
      var symX = Math.min(leftTrim, rightTrim);
      var trimPct = Math.floor((symX / W) * 1000) / 10; /* 0.1% 단위 내림 — 더 자르지 않도록 안전하게 */
      if (trimPct < 0.5) trimPct = 0;
      if (trimPct > UI.MAX_SPINE_TRIM) trimPct = UI.MAX_SPINE_TRIM;
      /* ---- 위·아래 (좌우 여백을 뺀 가운데 알맹이 열 범위에서만) ---- */
      var cx0 = symX, cx1 = W - symX;
      if (cx1 - cx0 < 4) { cx0 = 0; cx1 = W; }
      var maxByH = Math.max(0, Math.floor((H - 12) / 2)); /* 최소 남는 높이 12px */
      var scanY = Math.min(Math.floor(H * MAX), maxByH);
      var top = 0;
      while (top < scanY && rowMargin(top, cx0, cx1)) top++;
      var bottom = 0;
      while (bottom < scanY && rowMargin(H - 1 - bottom, cx0, cx1)) bottom++;
      var hasContentY = false;
      for (var y2 = top; y2 < H - bottom; y2++) { if (!rowMargin(y2, cx0, cx1)) { hasContentY = true; break; } }
      var marginY = H >= 160 ? 2 : 1;
      var topTrim = hasContentY ? Math.min(Math.max(0, top - marginY), scanY) : 0;
      var bottomTrim = hasContentY ? Math.min(Math.max(0, bottom - marginY), scanY) : 0;
      var symY = Math.min(topTrim, bottomTrim);
      var trimPctY = Math.floor((symY / H) * 1000) / 10;
      if (trimPctY < 0.5) trimPctY = 0;
      if (trimPctY > UI.MAX_SPINE_TRIM) trimPctY = UI.MAX_SPINE_TRIM;
      return {
        leftPx: leftTrim, rightPx: rightTrim, topPx: topTrim, bottomPx: bottomTrim,
        leftPct: Math.round((leftTrim / W) * 1000) / 10, rightPct: Math.round((rightTrim / W) * 1000) / 10,
        topPct: Math.round((topTrim / H) * 1000) / 10, bottomPct: Math.round((bottomTrim / H) * 1000) / 10,
        trimPct: trimPct, trimPctY: trimPctY, width: W, height: H
      };
    } catch (e) { return null; }
  };

  UI.readFileAsDataURL = function (file) {
    return new Promise(function (resolve, reject) {
      var fr = new FileReader();
      fr.onload = function () { resolve(String(fr.result || '')); };
      fr.onerror = function () { reject(new Error('read-failed')); };
      fr.readAsDataURL(file);
    });
  };

  UI.loadImageFromSrc = function (src) {
    return new Promise(function (resolve, reject) {
      var img = new Image();
      img.onload = function () { resolve(img); };
      img.onerror = function () { reject(new Error('load-failed')); };
      img.src = src;
    });
  };

  /* 이미지 파일 → 리사이즈·압축 data URL (같은 출처라 4:5 PNG 내보내기·대표색 추출이 100% 동작)
     opts: { kind: 'cover' | 'spine', maxHeight: 640, quality: 0.82 | 0.85, maxWidth: 1200 }
     - 투명 PNG 는 WebP 로 보존, 그 외는 JPEG
     - kind==='spine' 이면 좌우 흰 여백을 자동 감지(analyzeSpineTrim)하고,
       좌우 폭이 다르면 넓은 쪽 초과분만 잘라 가운데로 맞춘 뒤 trim( %) 결과를 함께 돌려줌 */
  UI.processImageFile = function (file, opts) {
    opts = opts || {};
    var kind = opts.kind === 'spine' ? 'spine' : 'cover';
    var maxHeight = opts.maxHeight || 640;
    var maxWidth = opts.maxWidth || 1200;
    var quality = opts.quality || (kind === 'spine' ? 0.85 : 0.82);
    if (!file) return Promise.reject(new Error('no-file'));
    if (file.type && !/^image\//i.test(file.type)) return Promise.reject(new Error('not-image'));
    if (file.size && file.size > 25 * 1024 * 1024) return Promise.reject(new Error('too-large'));
    return UI.readFileAsDataURL(file).then(UI.loadImageFromSrc).then(function (img) {
      var nw = img.naturalWidth || img.width, nh = img.naturalHeight || img.height;
      if (!nw || !nh) throw new Error('not-image');
      var scale = Math.min(1, maxHeight / nh, maxWidth / nw);
      var w = Math.max(1, Math.round(nw * scale)), h = Math.max(1, Math.round(nh * scale));
      var cv = document.createElement('canvas');
      cv.width = w; cv.height = h;
      var ctx = cv.getContext('2d', { willReadFrequently: true });
      ctx.drawImage(img, 0, 0, w, h);
      /* 투명 여백 존재 여부 */
      var hasAlpha = false;
      try {
        var px = ctx.getImageData(0, 0, w, h).data;
        var step = 4 * Math.max(1, Math.floor((w * h) / 20000));
        for (var i = 3; i < px.length; i += step) { if (px[i] < 250) { hasAlpha = true; break; } }
      } catch (e) {}
      var trimInfo = null;
      if (kind === 'spine') {
        trimInfo = UI.analyzeSpineTrim(cv);
        /* 4면 여백이 비대칭이면 넓은 쪽 초과분만 잘라 가운데로 맞춘 뒤 다시 감지 */
        if (trimInfo) {
          var ex = Math.abs(trimInfo.leftPx - trimInfo.rightPx);
          var ey = Math.abs(trimInfo.topPx - trimInfo.bottomPx);
          var cutX = (ex > Math.max(2, Math.round(w * 0.008)) && w - ex > 16) ? ex : 0;
          var cutY = (ey > Math.max(2, Math.round(h * 0.008)) && h - ey > 16) ? ey : 0;
          if (cutX || cutY) {
            var cropFromLeft = (cutX && trimInfo.leftPx > trimInfo.rightPx) ? cutX : 0;
            var cropFromTop = (cutY && trimInfo.topPx > trimInfo.bottomPx) ? cutY : 0;
            var newW = w - cutX, newH = h - cutY;
            var cv2 = document.createElement('canvas');
            cv2.width = newW; cv2.height = newH;
            cv2.getContext('2d', { willReadFrequently: true }).drawImage(cv, cropFromLeft, cropFromTop, newW, newH, 0, 0, newW, newH);
            cv = cv2; w = newW; h = newH;
            trimInfo = UI.analyzeSpineTrim(cv);
          }
        }
      }
      function encode(canvas, q) {
        if (hasAlpha) {
          var wu = canvas.toDataURL('image/webp', q);
          if (wu.indexOf('data:image/webp') === 0) return wu;
          return canvas.toDataURL('image/png');
        }
        var out = document.createElement('canvas');
        out.width = canvas.width; out.height = canvas.height;
        var octx = out.getContext('2d');
        octx.fillStyle = '#FFFFFF';
        octx.fillRect(0, 0, out.width, out.height);
        octx.drawImage(canvas, 0, 0);
        return out.toDataURL('image/jpeg', q);
      }
      var q = quality;
      var dataUrl = encode(cv, q);
      var tries = 0;
      while (dataUrl.length > 150000 && tries < 3) {
        tries++;
        q = Math.max(0.55, q - 0.1);
        w = Math.max(1, Math.round(w * 0.86)); h = Math.max(1, Math.round(h * 0.86));
        var small = document.createElement('canvas');
        small.width = w; small.height = h;
        small.getContext('2d', { willReadFrequently: true }).drawImage(cv, 0, 0, w, h);
        cv = small;
        if (kind === 'spine') trimInfo = UI.analyzeSpineTrim(cv);
        dataUrl = encode(cv, q);
      }
      var comma = dataUrl.indexOf(',');
      var bytes = Math.round((dataUrl.length - comma - 1) * 3 / 4);
      var mime = dataUrl.slice(5, dataUrl.indexOf(';'));
      return {
        dataUrl: dataUrl, width: w, height: h, bytes: bytes, mime: mime,
        trim: trimInfo ? { pct: trimInfo.trimPct, pctY: trimInfo.trimPctY, leftPct: trimInfo.leftPct, rightPct: trimInfo.rightPct, topPct: trimInfo.topPct, bottomPct: trimInfo.bottomPct } : null
      };
    });
  };

  /* 책등 이미지 주소(URL 또는 data URL)를 읽어 흰 여백 자동 감지 + 비율 캐시
     - status: 'ok' (픽셀을 읽었음) | 'cors' (외부 서버가 CORS 를 막음) | 'failed' | 'timeout' | 'empty' */
  UI.probeSpineTrim = function (url) {
    url = String(url || '').trim();
    return new Promise(function (resolve) {
      if (!url) { resolve({ status: 'empty' }); return; }
      var done = false, timer = null;
      function finish(obj) { if (done) return; done = true; if (timer) clearTimeout(timer); resolve(obj); }
      timer = setTimeout(function () { finish({ status: 'timeout' }); }, 7000);
      var img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = function () {
        try {
          var nw = img.naturalWidth, nh = img.naturalHeight;
          if (!nw || !nh) { finish({ status: 'failed' }); return; }
          var scale = Math.min(1, 640 / nh, 1200 / nw);
          var cw = Math.max(1, Math.round(nw * scale)), ch = Math.max(1, Math.round(nh * scale));
          var cv = document.createElement('canvas');
          cv.width = cw; cv.height = ch;
          cv.getContext('2d', { willReadFrequently: true }).drawImage(img, 0, 0, cw, ch);
          var res = UI.analyzeSpineTrim(cv);
          UI.setSpineRatio(url, nw, nh);
          finish({
            status: 'ok', ratio: nw / nh,
            trim: res ? { pct: res.trimPct, pctY: res.trimPctY, leftPct: res.leftPct, rightPct: res.rightPct, topPct: res.topPct, bottomPct: res.bottomPct } : { pct: 0, pctY: 0, leftPct: 0, rightPct: 0, topPct: 0, bottomPct: 0 }
          });
        } catch (e) {
          finish({ status: 'cors' });
        }
      };
      img.onerror = function () {
        var probe = new Image();
        probe.onload = function () { finish({ status: 'cors' }); };
        probe.onerror = function () { finish({ status: 'failed' }); };
        probe.src = url;
      };
      img.src = url;
    });
  };

  /* ============================================================
   * 6. 토스트
   * ============================================================ */
  var toastWrap = null;
  UI.toast = function (msg, ms) {
    if (!toastWrap) {
      toastWrap = document.createElement('div');
      toastWrap.className = 'toast-wrap';
      toastWrap.setAttribute('role', 'status');
      toastWrap.setAttribute('aria-live', 'polite');
      document.body.appendChild(toastWrap);
    }
    var t = document.createElement('div');
    t.className = 'toast';
    t.textContent = msg;
    toastWrap.appendChild(t);
    setTimeout(function () {
      t.classList.add('is-out');
      setTimeout(function () { t.remove(); }, 220);
    }, ms || 2400);
  };

  /* ============================================================
   * 7. 모달
   * ============================================================ */
  var modalSeq = 0;
  var modalStack = [];

  function trapTab(e, modal) {
    var items = modal.querySelectorAll('a[href],button:not([disabled]),textarea,input:not([type=hidden]),select,[tabindex]:not([tabindex="-1"])');
    items = Array.prototype.filter.call(items, function (el) { return el.offsetWidth > 0 || el.offsetHeight > 0; });
    if (!items.length) return;
    var first = items[0], last = items[items.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  }

  UI.openModal = function (opts) {
    opts = opts || {};
    var backdrop = document.createElement('div');
    backdrop.className = 'modal-backdrop';
    var modal = document.createElement('div');
    modal.className = 'modal ' + (opts.className || '');
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    var titleId = 'modal-title-' + (++modalSeq);
    modal.setAttribute('aria-labelledby', titleId);

    var head = document.createElement('div');
    head.className = 'modal-head';
    var titleEl = document.createElement('h2');
    titleEl.className = 'modal-title';
    titleEl.id = titleId;
    titleEl.innerHTML = opts.title || '';
    head.appendChild(titleEl);
    if (!opts.hideClose) {
      var closeBtn = document.createElement('button');
      closeBtn.type = 'button';
      closeBtn.className = 'icon-btn icon-btn--plain';
      closeBtn.setAttribute('aria-label', '닫기');
      closeBtn.innerHTML = UI.icon('close', 17);
      closeBtn.addEventListener('click', function () { handle.close('dismiss'); });
      head.appendChild(closeBtn);
    }
    modal.appendChild(head);

    var body = document.createElement('div');
    body.className = 'modal-body';
    if (typeof opts.body === 'string') body.innerHTML = opts.body;
    else if (opts.body) body.appendChild(opts.body);
    modal.appendChild(body);

    backdrop.appendChild(modal);
    document.body.appendChild(backdrop);

    var prevFocus = document.activeElement;
    var closed = false;
    var handle = {
      el: modal, backdrop: backdrop, body: body,
      close: function (reason) {
        if (closed) return;
        closed = true;
        document.removeEventListener('keydown', onKey, true);
        backdrop.classList.add('is-closing');
        setTimeout(function () { backdrop.remove(); }, 130);
        modalStack = modalStack.filter(function (m) { return m !== handle; });
        if (prevFocus && typeof prevFocus.focus === 'function') { try { prevFocus.focus(); } catch (e) {} }
        if (typeof opts.onClose === 'function') opts.onClose(reason);
      }
    };

    if (opts.footer) {
      var foot = document.createElement('div');
      foot.className = 'modal-foot';
      var f = (typeof opts.footer === 'function') ? opts.footer(handle) : opts.footer;
      if (typeof f === 'string') foot.innerHTML = f;
      else if (f) foot.appendChild(f);
      modal.appendChild(foot);
    }

    function onKey(e) {
      if (modalStack[modalStack.length - 1] !== handle) return;
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); handle.close('dismiss'); }
      else if (e.key === 'Tab') trapTab(e, modal);
    }
    document.addEventListener('keydown', onKey, true);
    backdrop.addEventListener('mousedown', function (e) {
      if (e.target === backdrop && opts.closeOnBackdrop !== false) handle.close('dismiss');
    });
    modalStack.push(handle);
    requestAnimationFrame(function () {
      var target = modal.querySelector('[data-autofocus]') || modal.querySelector('input:not([type=hidden]),textarea,select,button');
      if (target) { try { target.focus(); } catch (e) {} }
    });
    return handle;
  };

  /* 확인 대화상자 → Promise<boolean> */
  UI.confirm = function (opts) {
    opts = opts || {};
    return new Promise(function (resolve) {
      var settled = false;
      function done(v, h) { if (settled) return; settled = true; resolve(v); if (h) h.close('action'); }
      var foot = document.createElement('div');
      foot.className = 'modal-foot-actions';
      var cancel = document.createElement('button');
      cancel.type = 'button'; cancel.className = 'btn'; cancel.textContent = opts.cancelText || '취소';
      var ok = document.createElement('button');
      ok.type = 'button'; ok.className = 'btn ' + (opts.danger ? 'btn-danger' : 'btn-primary'); ok.textContent = opts.confirmText || '확인';
      ok.setAttribute('data-autofocus', '');
      foot.appendChild(cancel); foot.appendChild(ok);
      var m = UI.openModal({
        title: opts.title || '확인',
        body: '<p class="confirm-msg">' + escapeHtml(opts.message || '') + '</p>',
        footer: foot,
        onClose: function () { done(false, null); }
      });
      cancel.addEventListener('click', function () { done(false, m); });
      ok.addEventListener('click', function () { done(true, m); });
    });
  };

  /* ============================================================
   * 8. 팝오버 (책 정보, 설정, 카드 메뉴 공용)
   * ============================================================ */
  var activePopover = null;

  UI.closePopover = function () {
    if (!activePopover) return;
    var p = activePopover;
    activePopover = null;
    try {
      document.removeEventListener('pointerdown', p.onDocDown, true);
      document.removeEventListener('keydown', p.onKey, true);
      window.removeEventListener('resize', p.reposition);
      window.removeEventListener('scroll', p.onScroll, true);
    } catch (e) {}
    p.el.remove();
    if (typeof p.opts.onClose === 'function') p.opts.onClose();
  };

  UI.showPopover = function (anchor, html, opts) {
    opts = opts || {};
    UI.closePopover();
    var el = document.createElement('div');
    el.className = 'popover ' + (opts.className || '');
    el.setAttribute('role', 'dialog');
    el.innerHTML = html;
    el.style.visibility = 'hidden';
    document.body.appendChild(el);

    function getRect() { return (anchor && anchor.getBoundingClientRect) ? anchor.getBoundingClientRect() : anchor; }
    function place() {
      var r = getRect();
      if (!r) return;
      var pw = el.offsetWidth, ph = el.offsetHeight;
      var vw = window.innerWidth, vh = window.innerHeight, mg = 8, gap = 8;
      var left = r.left;
      if (opts.align === 'center') left = r.left + r.width / 2 - pw / 2;
      if (opts.align === 'end' || left + pw > vw - mg) left = r.right - pw;
      left = Math.max(mg, Math.min(left, vw - pw - mg));
      var top = r.bottom + gap;
      if (top + ph > vh - mg && r.top - gap - ph >= mg) top = r.top - gap - ph;
      top = Math.max(mg, Math.min(top, vh - ph - mg));
      el.style.left = Math.round(left) + 'px';
      el.style.top = Math.round(top) + 'px';
      el.style.visibility = 'visible';
      el.dataset.placement = (top < r.top) ? 'top' : 'bottom';
    }

    var handle = {
      el: el, anchor: anchor, opts: opts,
      reposition: place,
      setHTML: function (newHtml) { el.innerHTML = newHtml; place(); },
      close: function () { if (activePopover === handle) UI.closePopover(); }
    };
    handle.onDocDown = function (e) {
      if (el.contains(e.target)) return;
      if (anchor && anchor.contains && anchor.contains(e.target)) return;
      if (opts.keepOpenSelector && e.target.closest && e.target.closest(opts.keepOpenSelector)) return;
      handle.close();
    };
    handle.onKey = function (e) { if (e.key === 'Escape') { e.stopPropagation(); handle.close(); } };
    handle.onScroll = function (e) { if (e.target && el.contains(e.target)) return; place(); };

    activePopover = handle;
    place();
    setTimeout(function () {
      if (activePopover !== handle) return;
      document.addEventListener('pointerdown', handle.onDocDown, true);
      document.addEventListener('keydown', handle.onKey, true);
      window.addEventListener('resize', place);
      window.addEventListener('scroll', handle.onScroll, true);
    }, 0);
    if (typeof opts.onMount === 'function') opts.onMount(el, handle);
    return handle;
  };

  /* ============================================================
   * 9. 설정 팝오버 + 페이지 공통 크롬
   * ============================================================ */
  function settingsHTML() {
    var font = getFont(), mode = getMode();
    function fontBtn(v, label, sample) {
      return '<button type="button" class="seg-btn' + (font === v ? ' is-active' : '') + '" data-font-opt="' + v + '" aria-pressed="' + (font === v) + '">' +
        '<span class="seg-sample seg-sample--' + v + '">' + sample + '</span>' + label + '</button>';
    }
    function modeBtn(v, label, ic) {
      return '<button type="button" class="seg-btn' + (mode === v ? ' is-active' : '') + '" data-mode-opt="' + v + '" aria-pressed="' + (mode === v) + '">' + UI.icon(ic, 13) + '<span>' + label + '</span></button>';
    }
    var title = getShelfTitle();
    var isDefaultTitle = title === DEFAULT_SHELF_TITLE;
    return '<div class="settings">' +
      '<div class="set-group"><div class="set-label">Shelf · 책장 제목</div>' +
      '<input type="text" class="set-input" id="setShelfTitle" maxlength="40" autocomplete="off" spellcheck="false" placeholder="' + escapeAttr(DEFAULT_SHELF_TITLE) + '" value="' + escapeAttr(title) + '" aria-label="책장 제목">' +
      '<div class="set-title-foot"><span class="set-title-hint">헤더·제목·4:5 이미지에 바로 반영돼요</span>' +
      '<button type="button" class="link-btn" data-reset-title' + (isDefaultTitle ? ' hidden' : '') + '>기본 이름으로</button></div></div>' +
      '<div class="set-group"><div class="set-label">Typeface · 글꼴</div>' +
      '<div class="seg seg--font" role="group" aria-label="글꼴 테마">' + fontBtn('gothic', '고딕', '가') + fontBtn('serif', '세리프', '가') + '</div></div>' +
      '<div class="set-group"><div class="set-label">Appearance · 화면</div>' +
      '<div class="seg seg--mode" role="group" aria-label="화면 모드">' + modeBtn('light', '라이트', 'sun') + modeBtn('dark', '다크', 'moon') + modeBtn('auto', '자동', 'monitor') + '</div></div>' +
      '<div class="set-group set-sync"><div class="set-label">Sync · 동기화</div>' +
        '<div class="sync-line"><span class="sync-dot" data-sync-dot></span><span class="sync-text" data-sync-text>확인 중…</span></div>' +
        '<div class="sync-foot"><span class="sync-meta" data-sync-meta>마지막 동기화 —</span>' +
        '<button type="button" class="link-btn sync-now" data-sync-now>' + UI.icon('refresh', 12) + ' 지금 새로고침</button></div></div>' +
      '<div class="set-foot"><button type="button" class="link-btn" data-reset-demo>' + UI.icon('refresh', 13) + ' 샘플 데이터로 되돌리기</button></div>' +
      '</div>';
  }

  function openSettings(trigger) {
    if (activePopover && activePopover.el.classList.contains('settings-pop')) {
      UI.closePopover();
      return;
    }
    var onSyncEvent = null;
    UI.showPopover(trigger, settingsHTML(), {
      className: 'settings-pop',
      align: 'end',
      onClose: function () {
        if (onSyncEvent) {
          window.removeEventListener('bookshelf:syncstate', onSyncEvent);
          window.removeEventListener('bookshelf:synced', onSyncEvent);
        }
      },
      onMount: function (el, handle) {
        var titleInput = el.querySelector('#setShelfTitle');
        var resetTitleBtn = el.querySelector('[data-reset-title]');
        /* ---------- 동기화 상태 표시 ---------- */
        var syncDot = el.querySelector('[data-sync-dot]');
        var syncText = el.querySelector('[data-sync-text]');
        var syncMeta = el.querySelector('[data-sync-meta]');
        var syncNowBtn = el.querySelector('[data-sync-now]');
        function fmtSyncTime(iso) {
          if (!iso) return '—';
          var d = new Date(iso);
          if (isNaN(d.getTime())) return '—';
          return pad(d.getHours()) + ':' + pad(d.getMinutes()) + ':' + pad(d.getSeconds());
        }
        function refreshSyncUI() {
          var S = window.BookshelfStore;
          var st = (S && S.getSyncState) ? S.getSyncState() : { status: 'idle', lastSyncedAt: null };
          var status = st.status || 'idle';
          var label = 'Notion 실시간 연결됨';
          if (!S || !S.isRemote || !S.isRemote()) label = '로컬 저장 모드';
          else if (status === 'syncing') label = '동기화 중…';
          else if (status === 'error') label = '노션 연결 끊김 · 로컬 저장 중';
          else if (status === 'idle') label = 'Notion 연결 준비 중…';
          if (syncDot) syncDot.className = 'sync-dot is-' + status;
          if (syncText) syncText.textContent = label;
          if (syncMeta) syncMeta.textContent = '마지막 동기화 ' + fmtSyncTime(st.lastSyncedAt);
        }
        function onSyncEventFn() { refreshSyncUI(); }
        onSyncEvent = onSyncEventFn;
        window.addEventListener('bookshelf:syncstate', onSyncEvent);
        window.addEventListener('bookshelf:synced', onSyncEvent);
        refreshSyncUI();
        if (syncNowBtn) {
          syncNowBtn.addEventListener('click', function () {
            if (!window.BookshelfStore || !window.BookshelfStore.syncNow) return;
            syncNowBtn.disabled = true;
            window.BookshelfStore.syncNow().then(function () {
              syncNowBtn.disabled = false;
              refreshSyncUI();
            });
          });
        }
        function syncResetTitle() {
          if (!resetTitleBtn) return;
          resetTitleBtn.hidden = getShelfTitle() === DEFAULT_SHELF_TITLE && String(titleInput ? titleInput.value : '').trim() !== '';
        }
        if (titleInput) {
          titleInput.addEventListener('input', function () {
            setShelfTitle(titleInput.value);
            syncResetTitle();
          });
          titleInput.addEventListener('blur', function () {
            if (!titleInput.value.trim()) { titleInput.value = getShelfTitle(); syncResetTitle(); }
          });
          titleInput.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); titleInput.blur(); } });
        }
        if (resetTitleBtn) {
          resetTitleBtn.addEventListener('click', function () {
            setShelfTitle('');
            if (titleInput) { titleInput.value = getShelfTitle(); titleInput.focus(); }
            syncResetTitle();
          });
        }
        el.addEventListener('click', function (e) {
          var fb = e.target.closest('[data-font-opt]');
          if (fb) {
            setFont(fb.dataset.fontOpt);
            el.querySelectorAll('[data-font-opt]').forEach(function (b) { var on = b.dataset.fontOpt === fb.dataset.fontOpt; b.classList.toggle('is-active', on); b.setAttribute('aria-pressed', String(on)); });
            return;
          }
          var mb = e.target.closest('[data-mode-opt]');
          if (mb) {
            setMode(mb.dataset.modeOpt);
            el.querySelectorAll('[data-mode-opt]').forEach(function (b) { var on = b.dataset.modeOpt === mb.dataset.modeOpt; b.classList.toggle('is-active', on); b.setAttribute('aria-pressed', String(on)); });
            return;
          }
          if (e.target.closest('[data-reset-demo]')) {
            handle.close();
            if (window.BookshelfStore && window.BookshelfStore.isRemote && window.BookshelfStore.isRemote()) {
              UI.toast('노션 실시간 동기화 중에는 샘플 데이터로 되돌릴 수 없어요. 노션 DB가 원본이에요.', 3600);
              return;
            }
            UI.confirm({
              title: '샘플 데이터로 되돌릴까요?',
              message: '지금까지 추가·수정한 책과 구절, 어워드가 모두 지워지고 처음 예시 데이터(책 6권 · 구절 8개 · 어워드 4개)로 돌아가요.',
              confirmText: '되돌리기',
              danger: true
            }).then(function (ok) {
              if (ok && window.BookshelfStore) {
                window.BookshelfStore.reset();
                UI.toast('샘플 데이터로 되돌렸어요.');
              }
            });
          }
        });
      }
    });
  }

  UI.initChrome = function () {
    hydrateIcons();
    document.querySelectorAll('[data-settings-trigger]').forEach(function (btn) {
      btn.addEventListener('click', function (e) {
        e.preventDefault();
        e.stopPropagation();
        openSettings(btn);
      });
    });
    var isEmbed = document.documentElement.classList.contains('is-embed');
    if (isEmbed) {
      document.querySelectorAll('a.brand').forEach(function (a) {
        a.setAttribute('tabindex', '-1');
        a.addEventListener('click', function (e) { e.preventDefault(); });
      });
    }
    try {
      if (!MODE_QUERY) {
        MODE_QUERY = window.matchMedia('(prefers-color-scheme: dark)');
        var onChange = function () { if (getMode() === 'auto') applyMode('auto'); };
        if (MODE_QUERY.addEventListener) MODE_QUERY.addEventListener('change', onChange);
        else if (MODE_QUERY.addListener) MODE_QUERY.addListener(onChange);
      }
    } catch (e) {}
  };

  /* ============================================================
   * 10. 이미지 미리보기 모달 (Canvas → PNG 저장)
   * ============================================================ */
  UI.previewImage = function (canvas, filename, opts) {
    opts = opts || {};
    canvas.toBlob(function (blob) {
      if (!blob) { UI.toast('이미지를 만들지 못했어요.'); return; }
      var url = URL.createObjectURL(blob);
      var wrap = document.createElement('div');
      wrap.className = 'img-preview';
      wrap.innerHTML = '<img alt="' + escapeAttr(opts.alt || '저장할 이미지 미리보기') + '" src="' + url + '">' +
        '<p class="img-preview-note">' + escapeHtml(opts.note || '아래 버튼을 누르면 PNG 파일로 저장돼요. 휴대폰에서는 이미지를 길게 눌러 저장할 수도 있어요.') + '</p>';
      var foot = document.createElement('div');
      foot.className = 'modal-foot-actions';
      var save = document.createElement('a');
      save.className = 'btn btn-primary';
      save.href = url;
      save.download = filename;
      save.innerHTML = UI.icon('download', 14) + '<span>PNG 저장</span>';
      save.addEventListener('click', function () { setTimeout(function () { UI.toast('이미지를 저장했어요 · ' + filename); }, 60); });
      var close = document.createElement('button');
      close.type = 'button'; close.className = 'btn'; close.textContent = '닫기';
      foot.appendChild(save); foot.appendChild(close);
      var m = UI.openModal({
        title: opts.title || '4:5 이미지가 완성됐어요',
        body: wrap,
        footer: foot,
        className: 'modal--image',
        onClose: function () { setTimeout(function () { URL.revokeObjectURL(url); }, 600); }
      });
      close.addEventListener('click', function () { m.close('dismiss'); });
    }, 'image/png');
  };

  /* ============================================================
   * 11. 캔버스 도우미 (책장 이미지 · 어워드 카드 저장용)
   * ============================================================ */
  UI.canvasFont = function (kind, weight, size) {
    var serif = getFont() === 'serif';
    if (serif) {
      if (kind === 'display') return weight + ' ' + size + 'px "Hahmlet", "Gowun Batang", "Noto Serif CJK KR", "Noto Serif KR", Georgia, serif';
      if (kind === 'ui' || kind === 'sans') return weight + ' ' + size + 'px "Noto Sans KR", "Noto Sans CJK KR", "Apple SD Gothic Neo", sans-serif';
      return weight + ' ' + size + 'px "Gowun Batang", "Noto Serif CJK KR", "Noto Serif KR", Georgia, serif';
    }
    return weight + ' ' + size + 'px "Noto Sans KR", "Noto Sans CJK KR", "Apple SD Gothic Neo", "Malgun Gothic", sans-serif';
  };

  UI.canvasFontsReady = function () {
    try {
      if (document.fonts && document.fonts.load) {
        return Promise.all([
          document.fonts.load('400 20px "Noto Sans KR"'),
          document.fonts.load('500 20px "Noto Sans KR"'),
          document.fonts.load('600 20px "Noto Sans KR"'),
          document.fonts.load('400 20px "Gowun Batang"'),
          document.fonts.load('700 20px "Gowun Batang"'),
          document.fonts.load('400 20px "Hahmlet"'),
          document.fonts.load('600 20px "Hahmlet"'),
          document.fonts.load('700 20px "Hahmlet"'),
          document.fonts.ready
        ]).catch(function () {}).then(function () {});
      }
    } catch (e) {}
    return Promise.resolve();
  };

  UI.roundRectPath = function (ctx, x, y, w, h, r) {
    var rr = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.arcTo(x + w, y, x + w, y + h, rr);
    ctx.arcTo(x + w, y + h, x, y + h, rr);
    ctx.arcTo(x, y + h, x, y, rr);
    ctx.arcTo(x, y, x + w, y, rr);
    ctx.closePath();
  };

  /* 글자 폭에 맞게 줄여 그리기(한 줄) — 넘치면 말줄임 */
  UI.ellipsize = function (ctx, text, maxWidth) {
    text = String(text || '');
    if (ctx.measureText(text).width <= maxWidth) return text;
    var out = text;
    while (out.length > 1 && ctx.measureText(out + '…').width > maxWidth) out = out.slice(0, -1);
    return out + '…';
  };

  /* 여러 줄 줄바꿈: 띄어쓰기 단위로 먼저 줄을 바꾸고, 한 단어가 너무 길 때만 글자 단위로 나눠요 */
  UI.wrapLines = function (ctx, text, maxWidth, maxLines) {
    text = String(text || '').replace(/\s+/g, ' ').trim();
    if (!text) return [];
    var words = text.split(' ');
    var lines = [], cur = '';
    words.forEach(function (word) {
      var test = cur ? cur + ' ' + word : word;
      if (ctx.measureText(test).width <= maxWidth) { cur = test; return; }
      if (cur) { lines.push(cur); cur = ''; }
      if (ctx.measureText(word).width <= maxWidth) { cur = word; return; }
      var chunk = '';
      for (var i = 0; i < word.length; i++) {
        if (chunk && ctx.measureText(chunk + word[i]).width > maxWidth) { lines.push(chunk); chunk = word[i]; }
        else chunk += word[i];
      }
      cur = chunk;
    });
    if (cur) lines.push(cur);
    if (maxLines && lines.length > maxLines) {
      var kept = lines.slice(0, maxLines);
      var last = kept[maxLines - 1];
      while (last.length > 1 && ctx.measureText(last + '…').width > maxWidth) last = last.slice(0, -1);
      kept[maxLines - 1] = last + '…';
      return kept;
    }
    return lines;
  };

  /* 표지 이미지 미리 불러오기: Map<bookId, HTMLImageElement> */
  UI.loadBookImages = function (books) {
    var tasks = (books || []).filter(function (b) { return b.coverUrl; }).map(function (b) {
      return new Promise(function (resolve) {
        var img = new Image();
        img.crossOrigin = 'anonymous';
        var done = false;
        function finish(ok) { if (done) return; done = true; resolve({ id: b.id, img: ok ? img : null }); }
        img.onload = function () { finish(true); };
        img.onerror = function () { finish(false); };
        setTimeout(function () { finish(false); }, 3000);
        img.src = b.coverUrl;
      });
    });
    return Promise.all(tasks).then(function (list) {
      var map = {};
      list.forEach(function (x) { if (x.img) map[x.id] = x.img; });
      return map;
    });
  };

  /* 책등 이미지의 원본 가로·세로 비율 캐시: url → { w, h, ratio } | null(실패) */
  var spineRatioCache = {};
  UI.getSpineRatio = function (url) {
    url = String(url || '').trim();
    if (!url) return null;
    return spineRatioCache.hasOwnProperty(url) ? spineRatioCache[url] : undefined;
  };
  UI.setSpineRatio = function (url, w, h) {
    url = String(url || '').trim();
    if (!url || !(w > 0) || !(h > 0)) return null;
    spineRatioCache[url] = { w: w, h: h, ratio: w / h };
    return spineRatioCache[url];
  };
  /* 책등 이미지 하나의 비율을 읽어 캐시에 넣어요 */
  UI.loadSpineRatio = function (url) {
    url = String(url || '').trim();
    if (!url) return Promise.resolve(null);
    if (spineRatioCache.hasOwnProperty(url)) return Promise.resolve(spineRatioCache[url]);
    return new Promise(function (resolve) {
      var img = new Image();
      var done = false;
      function finish(ok) {
        if (done) return; done = true;
        if (ok && img.naturalWidth > 0 && img.naturalHeight > 0) spineRatioCache[url] = { w: img.naturalWidth, h: img.naturalHeight, ratio: img.naturalWidth / img.naturalHeight };
        else spineRatioCache[url] = null;
        resolve(spineRatioCache[url]);
      }
      img.onload = function () { finish(true); };
      img.onerror = function () { finish(false); };
      setTimeout(function () { finish(false); }, 5000);
      img.src = url;
    });
  };
  /* spineUrl이 있는 책들의 이미지 비율을 미리 읽어 캐시에 채워요. (모두 끝나면 resolve) */
  UI.loadSpineRatios = function (books) {
    var urls = [];
    (books || []).forEach(function (b) {
      var u = String((b && b.spineUrl) || '').trim();
      if (u && !spineRatioCache.hasOwnProperty(u) && urls.indexOf(u) === -1) urls.push(u);
    });
    return Promise.all(urls.map(function (u) { return UI.loadSpineRatio(u); })).then(function () { return spineRatioCache; });
  };

  /* 표지 이미지의 원본 가로·세로 비율 캐시: url → { w, h, ratio } | null(실패) */
  var coverRatioCache = {};
  UI.getCoverRatio = function (url) {
    url = String(url || '').trim();
    if (!url) return null;
    return coverRatioCache.hasOwnProperty(url) ? coverRatioCache[url] : undefined;
  };
  UI.setCoverRatio = function (url, w, h) {
    url = String(url || '').trim();
    if (!url || !(w > 0) || !(h > 0)) return null;
    coverRatioCache[url] = { w: w, h: h, ratio: w / h };
    return coverRatioCache[url];
  };
  UI.loadCoverRatio = function (url) {
    url = String(url || '').trim();
    if (!url) return Promise.resolve(null);
    if (coverRatioCache.hasOwnProperty(url)) return Promise.resolve(coverRatioCache[url]);
    return new Promise(function (resolve) {
      var img = new Image();
      var done = false;
      function finish(ok) {
        if (done) return; done = true;
        if (ok && img.naturalWidth > 0 && img.naturalHeight > 0) coverRatioCache[url] = { w: img.naturalWidth, h: img.naturalHeight, ratio: img.naturalWidth / img.naturalHeight };
        else coverRatioCache[url] = null;
        resolve(coverRatioCache[url]);
      }
      img.onload = function () { finish(true); };
      img.onerror = function () { finish(false); };
      setTimeout(function () { finish(false); }, 5000);
      img.src = url;
    });
  };
  UI.loadCoverRatios = function (books) {
    var urls = [];
    (books || []).forEach(function (b) {
      var u = String((b && b.coverUrl) || '').trim();
      if (u && !coverRatioCache.hasOwnProperty(u) && urls.indexOf(u) === -1) urls.push(u);
    });
    return Promise.all(urls.map(function (u) { return UI.loadCoverRatio(u); })).then(function () { return coverRatioCache; });
  };

  /* 책등 이미지 미리 불러오기: Map<bookId, HTMLImageElement> (spineUrl이 있는 책만) */
  UI.loadSpineImages = function (books) {
    var tasks = (books || []).filter(function (b) { return b.spineUrl; }).map(function (b) {
      return new Promise(function (resolve) {
        var img = new Image();
        img.crossOrigin = 'anonymous';
        var done = false;
        function finish(ok) { if (done) return; done = true; resolve({ id: b.id, img: ok ? img : null }); }
        img.onload = function () { finish(true); };
        img.onerror = function () { finish(false); };
        setTimeout(function () { finish(false); }, 3000);
        img.src = b.spineUrl;
      });
    });
    return Promise.all(tasks).then(function (list) {
      var map = {};
      list.forEach(function (x) { if (x.img) map[x.id] = x.img; });
      return map;
    });
  };

  /* 캔버스용 표지 그리기 (에디토리얼 타이포 표지: 평면 색면 + 1px 프레임 + 세리프 제목) */
  UI.drawCoverCanvas = function (ctx, book, x, y, w, h, img) {
    var c = Color.norm(book && book.color);
    var ink = Color.inkFor(c);
    ctx.save();
    ctx.fillStyle = c;
    ctx.fillRect(x, y, w, h);
    ctx.restore();

    ctx.save();
    ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
    if (img) {
      /* 사방 잘림 0: 표지 이미지를 상자 안에 비율 그대로 'contain' 으로 중앙 배치 (배경은 표지 색) */
      var ar = img.width / img.height, dw = w, dh = w / ar;
      if (dh > h) { dh = h; dw = h * ar; }
      var dx = x + (w - dw) / 2, dy = y + (h - dh) / 2;
      try { ctx.drawImage(img, dx, dy, dw, dh); } catch (e) {}
    } else {
      // 책등 쪽(왼쪽) 헤어라인 힌지
      ctx.fillStyle = 'rgba(0,0,0,0.18)';
      ctx.fillRect(x, y, Math.max(1, w * 0.035), h);
      ctx.fillStyle = 'rgba(255,255,255,0.10)';
      ctx.fillRect(x + Math.max(1, w * 0.035), y, Math.max(1, w * 0.012), h);
      // 안쪽 1px 프레임
      ctx.strokeStyle = Color.rgba(ink, 0.34);
      ctx.lineWidth = Math.max(1, w * 0.009);
      ctx.strokeRect(x + w * 0.13, y + h * 0.085, w * 0.76, h * 0.83);
      // 제목
      var padL = x + w * 0.21;
      var maxW = w * 0.65;
      var fs = Math.max(7, Math.min(w * 0.14, h * 0.088));
      ctx.fillStyle = ink;
      ctx.textBaseline = 'top';
      ctx.textAlign = 'left';
      ctx.font = UI.canvasFont('display', 600, fs);
      var lines = UI.wrapLines(ctx, book.title, maxW, 5);
      var ly = y + h * 0.155;
      lines.forEach(function (line) {
        ctx.fillText(line, padL, ly);
        ly += fs * 1.32;
      });
      // 작가
      if (book.author) {
        ctx.fillStyle = Color.rgba(ink, 0.8);
        ctx.font = UI.canvasFont('ui', 400, Math.max(6, fs * 0.48));
        ctx.fillText(UI.ellipsize(ctx, book.author, maxW), padL, y + h * 0.86 - Math.max(6, fs * 0.48) * 1.2);
      }
    }
    ctx.restore();
  };

  /* 4:5 이미지 공통 배경: 퓨어 화이트 */
  UI.drawPaperBackground = function (ctx, W, H) {
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, W, H);
  };

  /* 캔버스에 5각 별 그리기 (별점용) */
  UI.drawStarShape = function (ctx, cx, cy, r, inner, filled, color) {
    ctx.save();
    ctx.beginPath();
    for (var i = 0; i < 10; i++) {
      var ang = -Math.PI / 2 + i * Math.PI / 5;
      var rr = (i % 2 === 0) ? r : r * (inner || 0.45);
      var px = cx + Math.cos(ang) * rr, py = cy + Math.sin(ang) * rr;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
    if (filled) { ctx.fillStyle = color || '#A9843C'; ctx.fill(); }
    else { ctx.strokeStyle = color || '#C9C9C3'; ctx.lineWidth = 1.2; ctx.stroke(); }
    ctx.restore();
  };

  UI.downloadCanvas = function (canvas, filename) {
    try {
      var a = document.createElement('a');
      a.download = filename;
      a.href = canvas.toDataURL('image/png');
      document.body.appendChild(a);
      a.click();
      a.remove();
    } catch (e) {}
  };

  /* 페이지가 로드되면 자동으로 아이콘/크롬/테마를 준비 */
  document.addEventListener('DOMContentLoaded', function () {
    applyFont(getFont());
    applyMode(getMode());
    applyShelfTitle();
    hydrateIcons();
    UI.initChrome();
  });
  /* 다른 탭·같은 출처 iframe(허브 미리보기)에서 책장 제목을 바꾸면 같이 반영 */
  window.addEventListener('storage', function (e) {
    if (!e || e.key === null || e.key === LS_TITLE) applyShelfTitle();
  });
})();
