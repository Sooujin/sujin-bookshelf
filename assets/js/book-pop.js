/*!
 * 수진님의 인생책장 — book-pop.js
 * 책 정보 팝오버 (책장·캘린더·보드 공용)
 *  - UI.openBookPop  : 카드형 책 정보 팝오버
 *  - UI.openBookMemo : 책장(shelf)용 감성 메모지 오버레이
 *      확대 표지 + 기울어진 반투명 메모지 2장(한줄평 · 기본 정보)
 *      + 책 메인 컬러 별점 스티커(매긴 개수만큼, 4.5 = 꽉 찬 별 4 + 반쪽 별 1)
 *      + 인생작 토글 · 정보 수정
 */
(function () {
  'use strict';
  var UI = window.BookshelfUI;
  var Store = window.BookshelfStore;
  var C = UI.Color;
  var esc = UI.escape;

  var STAR_PATH = 'M12 2.7l2.85 5.9 6.5.9-4.72 4.55 1.15 6.45L12 17.45 6.22 20.5l1.15-6.45L2.65 9.5l6.5-.9z';

  function statusBadge(book) {
    var st = window.BOOK_STATUS[book.status] || { label: book.status, color: '#9A9A96' };
    return '<span class="status-badge" style="--sc:' + st.color + '">' + UI.escape(st.label) + '</span>';
  }

  function dateLine(book) {
    if (book.status === 'finished' && book.startDate && book.finishDate) {
      return UI.fmtDate(book.startDate, 'md') + ' ~ ' + UI.fmtDate(book.finishDate, 'md') + ' · ' + UI.daysBetween(book.startDate, book.finishDate) + '일';
    }
    if (book.status === 'finished' && book.finishDate) return UI.fmtDate(book.finishDate, 'md') + ' 완독';
    if (book.status === 'reading' && book.startDate) {
      var days = Math.max(1, UI.daysBetween(book.startDate, UI.todayISO()));
      return UI.fmtDate(book.startDate, 'md') + ' 시작 · ' + days + '일째 읽는 중';
    }
    if (book.status === 'planned') return '아직 읽기 전 · 예정';
    return '';
  }

  UI.bookPopHTML = function (book) {
    if (!book) return '';
    var meta = [];
    if (book.genre) meta.push(UI.escape(book.genre));
    if (book.pages) meta.push(book.pages + '쪽');
    var favOn = !!book.favorite;
    return '<div class="book-pop" data-book-id="' + UI.escapeAttr(book.id) + '">' +
      '<div class="book-pop-top">' +
        '<div class="book-pop-cover">' + UI.coverHTML(book, 'cover--md') + (favOn ? '<span class="book-pop-fav" title="인생작">' + UI.icon('bookmarkFill', 11) + '</span>' : '') + '</div>' +
        '<div class="book-pop-info">' +
          '<div class="book-pop-title">' + UI.escape(book.title) + '</div>' +
          (book.author ? '<div class="book-pop-author">' + UI.escape(book.author) + '</div>' : '') +
          '<div class="book-pop-meta">' + statusBadge(book) + (meta.length ? '<span>' + meta.join(' · ') + '</span>' : '') + '</div>' +
          (book.rating > 0 ? '<div class="book-pop-stars">' + UI.starsHTML(book.rating) + '<span>' + book.rating + '</span></div>' : '') +
        '</div>' +
      '</div>' +
      (dateLine(book) ? '<div class="book-pop-date">' + UI.icon('calendar', 13) + '<span>' + dateLine(book) + '</span></div>' : '') +
      (book.review ? '<p class="book-pop-review">' + UI.escape(book.review) + '</p>' : '<p class="book-pop-review is-muted">아직 한줄평이 없어요.</p>') +
      '<div class="book-pop-actions">' +
        (book.status === 'finished' ? '<button type="button" class="btn btn-sm' + (favOn ? ' is-fav' : '') + '" data-pop-fav aria-pressed="' + favOn + '">' + UI.icon(favOn ? 'bookmarkFill' : 'bookmark', 13) + '<span>' + (favOn ? '인생작' : '인생작으로 표시') + '</span></button>' : '') +
        '<button type="button" class="btn btn-sm" data-pop-edit>' + UI.icon('edit', 13) + '<span>정보 수정</span></button>' +
      '</div>' +
    '</div>';
  };

  /* anchor(요소 또는 사각형) 옆에 책 정보 팝오버를 띄웁니다 */
  UI.openBookPop = function (anchor, bookId, opts) {
    opts = opts || {};
    var book = Store.getBook(bookId);
    if (!book) return null;
    var handle = UI.showPopover(anchor, UI.bookPopHTML(book), {
      className: 'book-popover ' + (opts.className || ''),
      align: opts.align || 'start',
      onMount: function (el, pop) {
        el.addEventListener('click', function (e) {
          var favBtn = e.target.closest('[data-pop-fav]');
          if (favBtn) {
            e.stopPropagation();
            var res = Store.toggleFavorite(bookId);
            if (!res.ok) {
              if (res.reason === 'limit') UI.toast('인생작은 연도별 2권까지예요. 먼저 다른 책의 인생작 표시를 해제해 주세요.');
              else if (res.reason === 'not-finished') UI.toast('완독한 책만 인생작으로 고를 수 있어요.');
            } else {
              UI.toast(res.favorite ? '인생작으로 표시했어요.' : '인생작 표시를 해제했어요.');
            }
            var fresh = Store.getBook(bookId);
            if (fresh) el.innerHTML = UI.bookPopHTML(fresh);
            if (typeof opts.onChange === 'function') opts.onChange();
            return;
          }
          var editBtn = e.target.closest('[data-pop-edit]');
          if (editBtn) {
            e.stopPropagation();
            pop.close();
            UI.openBookForm({ bookId: bookId });
          }
        });
      },
      onClose: function () { if (typeof opts.onClose === 'function') opts.onClose(); }
    });
    return handle;
  };

  /* ============================================================
   * 감성 메모지 오버레이 (책장 shelf 전용)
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
  /* 책 대표색 → 은은한 파스텔(장식 별) / 중간 톤(별 스티커 테두리 — 밝은 색도 또렷하게) */
  function pastel(hex) {
    var c = C.hexToRgb(hex);
    var x = rgbToHsl(c.r / 255, c.g / 255, c.b / 255);
    var s = Math.max(0.28, Math.min(0.76, x.s * 1.35 + 0.16));
    var o = hslToRgb(x.h, s, 0.78);
    return C.rgbToHex(o.r, o.g, o.b);
  }
  function midTone(hex) {
    var c = C.hexToRgb(hex);
    var x = rgbToHsl(c.r / 255, c.g / 255, c.b / 255);
    var s = Math.max(0.3, Math.min(0.72, x.s * 1.3 + 0.18));
    var o = hslToRgb(x.h, s, 0.62);
    return C.rgbToHex(o.r, o.g, o.b);
  }

  /* 별점 별 팔레트 — 별 채움 = 책 메인 컬러 (캘린더 메모지 별점 스티커와 같은 규칙)
     - 라이트: 책 컬러 그대로. 다만 너무 밝은 책은 흰 종이에 묻히지 않게 같은 계열로 살짝만 진하게
     - 다크: 어두운 책 컬러는 어두운 메모지에 묻히지 않게 밝게 보정
     - 테두리(edge): 별 윤곽과 겹치는 별 사이를 살짝 구분해 주는 얇은 선 */
  function starPalette(hex) {
    var c = C.norm(hex);
    var ink = c;
    for (var t = 0.02; t <= 0.5 && C.luminance(ink) > 0.5; t += 0.02) ink = C.mix(c, '#141412', t);
    var edge = C.mix(ink, '#141412', 0.24);
    var inkDark = c;
    for (var t2 = 0.04; t2 <= 0.86 && C.luminance(inkDark) < 0.26; t2 += 0.04) inkDark = C.mix(c, '#ffffff', t2);
    var edgeDark = C.mix(inkDark, '#141412', 0.42);
    return { ink: ink, edge: edge, inkDark: inkDark, edgeDark: edgeDark };
  }

  /* 장식 별 포인트용 (별점 아님) */
  function sparkSVG() {
    return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + STAR_PATH + '"/></svg>';
  }

  /* 반쪽 별 — 왼쪽 절반만 책 컬러로 채우고, 오른쪽은 옅은 윤곽만 */
  var HALF_CLIP_ID = 'shelfMemoStarHalfClip';
  function halfStarSVG() {
    return '<svg class="mp-star mp-star--half" viewBox="0 0 24 24" aria-hidden="true">' +
      '<defs><clipPath id="' + HALF_CLIP_ID + '"><rect x="0" y="0" width="12.1" height="24"/></clipPath></defs>' +
      '<path class="mp-star-under" d="' + STAR_PATH + '"/>' +
      '<path class="mp-star-on" clip-path="url(#' + HALF_CLIP_ID + ')" d="' + STAR_PATH + '"/>' +
      '</svg>';
  }

  /* 별점 스티커 — 빈 별은 빼고 매긴 개수만큼만(4 → ★4, 4.5 → ★4 + 반쪽 별 1, 0 → 없음) · 색은 책 메인 컬러 */
  function ratingStickersHTML(rating) {
    var r = Math.max(0, Math.min(5, Number(rating) || 0));
    if (r <= 0) return '';
    var full = Math.floor(r + 0.001);
    var hasHalf = (r - full) >= 0.25;
    if (full >= 5) { full = 5; hasHalf = false; }
    var html = '<span class="mp-stars" role="img" aria-label="별점 ' + r + '점 (5점 만점)">';
    for (var i = 0; i < full; i++) {
      html += '<svg class="mp-star is-on" viewBox="0 0 24 24" aria-hidden="true"><path d="' + STAR_PATH + '"/></svg>';
    }
    if (hasHalf) html += halfStarSVG();
    html += '</span>';
    return html;
  }

  function memoDateLine(book) {
    if (book.status === 'finished' && book.finishDate) return UI.fmtDate(book.finishDate) + ' 완독';
    if (book.status === 'reading' && book.startDate) {
      var days = Math.max(1, UI.daysBetween(book.startDate, UI.todayISO()));
      return UI.fmtDate(book.startDate, 'md') + ' 시작 · ' + days + '일째';
    }
    if (book.status === 'planned') return '아직 읽기 전 · 예정';
    return '';
  }

  function memoMetaLine(book) {
    var meta = [];
    if (book.pages) meta.push(book.pages + '쪽');
    if (book.genre) meta.push(book.genre);
    return meta.join(' · ');
  }

  function memoStageHTML(book) {
    var c = C.norm(book.color);
    var pc = pastel(c);
    var dc = midTone(c);
    var pal = starPalette(c);
    var review = String(book.review || '').replace(/\s+/g, ' ').trim();
    var favOn = !!book.favorite;
    var dateTxt = memoDateLine(book);
    var metaTxt = memoMetaLine(book);

    return '<div class="memo-pop__stage" style="--pc:' + pc + ';--dc:' + dc + ';--bc:' + c +
      ';--sc:' + pal.ink + ';--se:' + pal.edge + ';--sc-d:' + pal.inkDark + ';--se-d:' + pal.edgeDark + '">' +
      '<span class="memo-pop__spark memo-pop__spark--a" aria-hidden="true">' + sparkSVG() + '</span>' +
      '<span class="memo-pop__spark memo-pop__spark--b" aria-hidden="true">' + sparkSVG() + '</span>' +
      '<span class="memo-pop__spark memo-pop__spark--c" aria-hidden="true">' + sparkSVG() + '</span>' +
      '<button type="button" class="memo-pop__cover" data-memo-cover aria-label="' + UI.escapeAttr(book.title) + ' 정보 수정">' +
        UI.coverHTML(book, 'cover--memo-lg') +
        (favOn ? '<span class="memo-pop__fav" title="인생작" aria-hidden="true">' + UI.icon('bookmarkFill', 12) + '</span>' : '') +
      '</button>' +
      (review ? '<div class="memo-pop__note memo-pop__note--review" style="--rot:-2.2deg"><span class="mp-review">' + esc(review) + '</span></div>' : '') +
      '<div class="memo-pop__note memo-pop__note--info" style="--rot:2deg">' +
        '<div class="mp-title">' + esc(book.title) + '</div>' +
        (book.author ? '<div class="mp-author">' + esc(book.author) + '</div>' : '') +
        (dateTxt ? '<div class="mp-date">' + esc(dateTxt) + '</div>' : '') +
        (metaTxt ? '<div class="mp-meta">' + esc(metaTxt) + '</div>' : '') +
        ratingStickersHTML(book.rating) +
        '<div class="mp-actions">' +
          (book.status === 'finished'
            ? '<button type="button" class="mp-act mp-act--fav' + (favOn ? ' is-on' : '') + '" data-pop-fav aria-pressed="' + favOn + '" title="' + (favOn ? '인생작 표시 해제' : '인생작으로 표시') + '">' + UI.icon(favOn ? 'bookmarkFill' : 'bookmark', 11) + '<span>' + (favOn ? '인생작' : '인생작으로 표시') + '</span></button>'
            : '') +
          '<button type="button" class="mp-act mp-act--edit" data-pop-edit>' + UI.icon('edit', 11) + '<span>정보 수정</span></button>' +
        '</div>' +
      '</div>' +
    '</div>';
  }

  var memo = { el: null, bookId: null, anchor: null, opts: null, favOn: null, openedAt: 0, settleTimer: null };

  function positionMemo(el, anchor) {
    if (!el || !anchor || !anchor.getBoundingClientRect) return;
    el.style.transform = 'translate3d(0px, 0px, 0)';
    var parts = el.querySelectorAll('.memo-pop__cover, .memo-pop__note, .memo-pop__spark, .memo-pop__fav');
    var minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    var coverEl = el.querySelector('.memo-pop__cover');
    if (!coverEl) return;
    for (var i = 0; i < parts.length; i++) {
      var r = parts[i].getBoundingClientRect();
      if (!r.width && !r.height) continue;
      if (r.left < minX) minX = r.left;
      if (r.top < minY) minY = r.top;
      if (r.right > maxX) maxX = r.right;
      if (r.bottom > maxY) maxY = r.bottom;
    }
    if (!isFinite(minX)) return;
    var cr = coverEl.getBoundingClientRect();
    var ar = anchor.getBoundingClientRect();
    var vw = window.innerWidth, vh = window.innerHeight, mg = 10;

    /* 확대 표지가 원래 책등/표지 위에 살짝 떠오르듯 중앙 정렬 */
    var x = ar.left + ar.width / 2 - (cr.left + cr.width / 2);
    var y = ar.top + ar.height / 2 - (cr.top + cr.height / 2);

    if (x + minX < mg) x = mg - minX;
    if (x + maxX > vw - mg) x = vw - mg - maxX;
    if (y + minY < mg) y = mg - minY;
    if (y + maxY > vh - mg) y = vh - mg - maxY;

    el.style.transform = 'translate3d(' + Math.round(x) + 'px, ' + Math.round(y) + 'px, 0)';
  }

  /* 표지 이미지가 늦게 로드되거나 열림 애니메이션(scale) 중에는 rect 가 줄어 위치 계산이 어긋나므로,
     애니메이션이 끝난 뒤 한 번 더 정확히 자리를 잡아요 */
  function settlePosition() {
    if (!memo.el || !memo.anchor) return;
    var wait = 270 - (Date.now() - memo.openedAt);
    clearTimeout(memo.settleTimer);
    if (wait > 0) {
      var el = memo.el;
      memo.settleTimer = setTimeout(function () {
        if (memo.el === el && memo.anchor) positionMemo(el, memo.anchor);
      }, wait);
    } else {
      positionMemo(memo.el, memo.anchor);
    }
  }

  function bindMemoImages(el) {
    var imgs = el.querySelectorAll('img');
    for (var i = 0; i < imgs.length; i++) {
      (function (img) {
        var fix = function () { if (memo.el === el && memo.anchor) settlePosition(); };
        if (!img.complete) img.addEventListener('load', fix);
        else fix();
      })(imgs[i]);
    }
  }

  function repaintMemo(book) {
    if (!memo.el || !book) return;
    memo.el.innerHTML = memoStageHTML(book);
    memo.favOn = !!book.favorite;
    positionMemo(memo.el, memo.anchor);
    bindMemoImages(memo.el);
  }

  function onMemoDocDown(e) {
    if (!memo.el) return;
    if (memo.el.contains(e.target)) return;
    /* 책장의 책등·표지·인덱스 클릭은 그쪽 click 핸들러가 열기/닫기를 판단 */
    if (e.target && e.target.closest && e.target.closest('#shelfStage [data-book-id]')) return;
    closeBookMemo();
  }
  function onMemoKey(e) {
    if (e.key === 'Escape') { e.stopPropagation(); closeBookMemo(); }
  }
  function onMemoScroll() { if (memo.el) closeBookMemo(); }
  function onMemoResize() { if (memo.el) closeBookMemo(); }

  /* 책장이 다시 그려지면(인생작 토글 등) 같은 책의 새 책등/표지로 앵커를 다시 잡아요 */
  function onShelfRendered() {
    if (!memo.el) return;
    var stage = document.getElementById('shelfStage');
    var id = memo.bookId;
    var sel = '[data-book-id="' + String(id).replace(/\\/g, '\\\\').replace(/"/g, '\\"') + '"]';
    var trg = stage ? stage.querySelector(sel) : null;
    if (!trg) { closeBookMemo(); return; }
    memo.anchor = trg;
    var fresh = Store.getBook(id);
    if (fresh && (!!fresh.favorite !== memo.favOn)) repaintMemo(fresh);
    else positionMemo(memo.el, trg);
  }

  function onMemoClick(e) {
    var bookId = memo.bookId;
    if (!bookId) return;
    var t = e.target;
    var favBtn = t.closest ? t.closest('[data-pop-fav]') : null;
    if (favBtn) {
      e.stopPropagation();
      var res = Store.toggleFavorite(bookId);
      if (!res.ok) {
        if (res.reason === 'limit') UI.toast('인생작은 연도별 2권까지예요. 먼저 다른 책의 인생작 표시를 해제해 주세요.');
        else if (res.reason === 'not-finished') UI.toast('완독한 책만 인생작으로 고를 수 있어요.');
      } else {
        UI.toast(res.favorite ? '인생작으로 표시했어요.' : '인생작 표시를 해제했어요.');
      }
      repaintMemo(Store.getBook(bookId));
      if (memo.opts && typeof memo.opts.onChange === 'function') memo.opts.onChange();
      return;
    }
    var editBtn = t.closest ? t.closest('[data-pop-edit], [data-memo-cover]') : null;
    if (editBtn) {
      e.stopPropagation();
      closeBookMemo();
      if (typeof UI.openBookForm === 'function') UI.openBookForm({ bookId: bookId });
    }
  }

  UI.isBookMemoOpen = function (bookId) {
    if (!memo.el) return false;
    if (bookId === undefined) return true;
    return memo.bookId === bookId;
  };

  UI.closeBookMemo = function () { closeBookMemo(); };

  function closeBookMemo() {
    if (!memo.el) return;
    var m = { el: memo.el, opts: memo.opts };
    memo.el = null; memo.bookId = null; memo.anchor = null; memo.opts = null; memo.favOn = null;
    clearTimeout(memo.settleTimer); memo.settleTimer = null;
    document.removeEventListener('pointerdown', onMemoDocDown, true);
    document.removeEventListener('keydown', onMemoKey, true);
    window.removeEventListener('scroll', onMemoScroll, true);
    window.removeEventListener('resize', onMemoResize);
    document.removeEventListener('shelf:rendered', onShelfRendered);
    try { m.el.removeEventListener('click', onMemoClick); } catch (e) {}
    try { m.el.remove(); } catch (e) {}
    if (m.opts && typeof m.opts.onClose === 'function') m.opts.onClose();
  }

  /* 책장의 책등 · 표지 · 인덱스 행 클릭 → 감성 메모지 오버레이 */
  UI.openBookMemo = function (anchor, bookId, opts) {
    opts = opts || {};
    var book = Store.getBook(bookId);
    if (!book) return null;
    if (memo.el) closeBookMemo();

    var el = document.createElement('div');
    el.className = 'memo-pop';
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-label', book.title + ' 책 정보');
    el.innerHTML = memoStageHTML(book);
    document.body.appendChild(el);
    memo.el = el; memo.bookId = bookId; memo.anchor = anchor; memo.opts = opts; memo.favOn = !!book.favorite;
    memo.openedAt = Date.now();

    el.addEventListener('click', onMemoClick);
    document.addEventListener('pointerdown', onMemoDocDown, true);
    document.addEventListener('keydown', onMemoKey, true);
    window.addEventListener('scroll', onMemoScroll, true);
    window.addEventListener('resize', onMemoResize);
    document.addEventListener('shelf:rendered', onShelfRendered);

    positionMemo(el, anchor);
    el.classList.add('is-open');
    bindMemoImages(el);
    if (!el.querySelector('img')) settlePosition();
    if (typeof opts.onOpen === 'function') opts.onOpen(el);

    return { el: el, close: closeBookMemo };
  };
})();
