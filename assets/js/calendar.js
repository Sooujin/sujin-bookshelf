/*!
 * 수진님의 인생책장 — calendar.js (마스킹테이프 독서 캘린더 + 감성 메모지 오버레이)
 * - 각 책의 시작일~완독일(읽는 중이면 오늘까지)을 책 대표색의 반투명 파스텔 테이프로 표시
 * - 완독일(읽는 중이면 오늘) 칸에 실제 책 표지 미니 썸네일
 * - 표지/테이프에 마우스를 올리면: 확대된 표지 + 기울어진 반투명 메모지 2장(한줄평 · 기본 정보 + 별점 스티커)
 * - 표지/메모장의 [수정 · 상세] 클릭(모바일 두 번째 탭) → 책 정보 수정 모달(book-form.js)
 */
(function () {
  'use strict';

  var UI = window.BookshelfUI;
  var Store = window.BookshelfStore;
  var C = UI.Color;
  var esc = UI.escape;

  var MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  var STAR_PATH = 'M12 2.7l2.85 5.9 6.5.9-4.72 4.55 1.15 6.45L12 17.45 6.22 20.5l1.15-6.45L2.65 9.5l6.5-.9z';

  var els = {};
  var today = new Date();
  var view = { y: today.getFullYear(), m: today.getMonth() };
  var memo = { el: null, bookId: null, pinned: false, anchor: null, hideTimer: null, showTimer: null, insideDown: false };
  var swipe = { x: 0, y: 0, active: false, axis: null };
  var memoClosedAt = 0;   /* 메모지가 닫힌 직후의 같은 터치(pointerdown→touchstart)는 스와이프로 보지 않음 */

  /* ------------------------------------------------------------
   * 날짜 도우미
   * ------------------------------------------------------------ */
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function isoOf(y, m, d) { return y + '-' + pad(m + 1) + '-' + pad(d); }
  function isoOfDate(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function parseISO(s) { var p = String(s).split('-').map(Number); return new Date(p[0], p[1] - 1, p[2]); }
  function diffDays(aISO, bISO) { return Math.round((parseISO(bISO) - parseISO(aISO)) / 86400000); }
  function maxISO(a, b) { return a > b ? a : b; }
  function minISO(a, b) { return a < b ? a : b; }

  /* ------------------------------------------------------------
   * 색 도우미 — 책 대표색 → 파스텔 테이프색 / 중간 톤(별 포인트)
   * ------------------------------------------------------------ */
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
  /* 별점 별 팔레트 — 별 채움 = 책 메인 컬러
     - 라이트: 책 컬러 그대로. 다만 너무 밝은 책은 흰 종이에 묻히지 않게 같은 계열로 살짝만 진하게
     - 다크: 어두운 책 컬러는 메모지(어두운 종이)에 묻히지 않게 밝게 보정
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

  /* ------------------------------------------------------------
   * 독서 기간
   * ------------------------------------------------------------ */
  function getSpan(book) {
    if (book.status !== 'reading' && book.status !== 'finished') return null;
    if (!book.startDate) return null;
    var end;
    if (book.status === 'finished') {
      if (!book.finishDate) return null;
      end = book.finishDate;
    } else {
      end = UI.todayISO();
      if (end < book.startDate) return null;
    }
    if (end < book.startDate) return null;
    return { start: book.startDate, end: end };
  }

  /* ------------------------------------------------------------
   * 메모지 오버레이
   * ------------------------------------------------------------ */
  function starSVG(cls) {
    return '<svg class="' + (cls || '') + '" viewBox="0 0 24 24" aria-hidden="true"><path d="' + STAR_PATH + '"/></svg>';
  }

  /* 반쪽 별 — 왼쪽 절반만 책 컬러로 채우고, 오른쪽은 옅은 윤곽만 */
  var HALF_CLIP_ID = 'calStarHalfClip';
  function halfStarSVG() {
    return '<svg class="mstar is-half" viewBox="0 0 24 24" aria-hidden="true">' +
      '<defs><clipPath id="' + HALF_CLIP_ID + '"><rect x="0" y="0" width="12.1" height="24"/></clipPath></defs>' +
      '<path class="mstar-under" d="' + STAR_PATH + '"/>' +
      '<path class="mstar-on" clip-path="url(#' + HALF_CLIP_ID + ')" d="' + STAR_PATH + '"/>' +
      '</svg>';
  }

  function memoHTML(book) {
    var c = C.norm(book.color);
    var pc = pastel(c);
    var dc = midTone(c);
    var palette = starPalette(c);
    var review = String(book.review || '').replace(/\s+/g, ' ').trim();
    var rating = Math.max(0, Math.min(5, Number(book.rating) || 0));

    var dateTxt = '';
    if (book.status === 'finished' && book.finishDate) {
      dateTxt = UI.fmtDate(book.finishDate) + ' 완독';
    } else if (book.status === 'reading' && book.startDate) {
      var days = Math.max(1, UI.daysBetween(book.startDate, UI.todayISO()));
      dateTxt = UI.fmtDate(book.startDate, 'md') + ' 시작 · ' + days + '일째';
    }

    /* 별점 스티커 — 매긴 별점 개수만큼만(4 → ★4개, 4.5 → ★4개 + 반쪽 별 1개, 0 → 없음) */
    var stickers = '';
    if (rating > 0) {
      var full = Math.floor(rating + 0.001);
      var hasHalf = rating - full >= 0.25;
      stickers = '<span class="memo-stickers" role="img" aria-label="별점 ' + rating + '점 (5점 만점)">';
      for (var i = 0; i < full; i++) stickers += starSVG('mstar is-on');
      if (hasHalf) stickers += halfStarSVG();
      stickers += '</span>';
    }

    return '<div class="cal-memo__stage" style="--pc:' + pc + ';--dc:' + dc + ';--bc:' + c +
      ';--sc:' + palette.ink + ';--se:' + palette.edge + ';--sc-d:' + palette.inkDark + ';--se-d:' + palette.edgeDark + '">' +
      '<span class="cal-memo__star cal-memo__star--a" aria-hidden="true">' + starSVG('') + '</span>' +
      '<span class="cal-memo__star cal-memo__star--b" aria-hidden="true">' + starSVG('') + '</span>' +
      '<span class="cal-memo__star cal-memo__star--c" aria-hidden="true">' + starSVG('') + '</span>' +
      '<button type="button" class="cal-memo__cover" data-memo-edit aria-label="' + esc(book.title) + ' 정보 수정">' +
        UI.coverHTML(book, 'cover--cal-lg') +
      '</button>' +
      (review ? '<div class="cal-memo__note cal-memo__note--review" style="--rot:-2.2deg">' + esc(review) + '</div>' : '') +
      '<div class="cal-memo__note cal-memo__note--info" style="--rot:2deg">' +
        '<div class="memo-title">' + esc(book.title) + '</div>' +
        (book.author ? '<div class="memo-author">' + esc(book.author) + '</div>' : '') +
        (dateTxt ? '<div class="memo-date">' + esc(dateTxt) + '</div>' : '') +
        '<button type="button" class="memo-edit" data-memo-edit>' + UI.icon('edit', 11) + '<span>수정 · 상세</span></button>' +
        stickers +
      '</div>' +
    '</div>';
  }

  function positionMemo(el, anchor) {
    if (!anchor || !anchor.getBoundingClientRect) return;
    el.style.transform = 'translate3d(0px, 0px, 0)';
    var parts = el.querySelectorAll('.cal-memo__cover, .cal-memo__note, .cal-memo__star');
    var minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    var coverEl = el.querySelector('.cal-memo__cover');
    for (var i = 0; i < parts.length; i++) {
      var r = parts[i].getBoundingClientRect();
      if (!r.width && !r.height) continue;
      if (r.left < minX) minX = r.left;
      if (r.top < minY) minY = r.top;
      if (r.right > maxX) maxX = r.right;
      if (r.bottom > maxY) maxY = r.bottom;
    }
    var cr = coverEl.getBoundingClientRect();
    var ar = anchor.getBoundingClientRect();
    var vw = window.innerWidth, vh = window.innerHeight, mg = 10;

    /* 확대 표지가 미니 표지 위에 살짝 떠오르듯 중앙 정렬 */
    var x = ar.left + ar.width / 2 - (cr.left + cr.width / 2);
    var y = ar.top + ar.height / 2 - (cr.top + cr.height / 2);

    if (x + minX < mg) x = mg - minX;
    if (x + maxX > vw - mg) x = vw - mg - maxX;
    if (y + minY < mg) y = mg - minY;
    if (y + maxY > vh - mg) y = vh - mg - maxY;

    el.style.transform = 'translate3d(' + Math.round(x) + 'px, ' + Math.round(y) + 'px, 0)';
  }

  function setActive(id) {
    if (!els.weeks) return;
    els.weeks.querySelectorAll('.is-active').forEach(function (n) { n.classList.remove('is-active'); });
    if (!id) return;
    els.weeks.querySelectorAll('.cal-cover, .tape').forEach(function (n) {
      if (n.dataset.bookId === id) n.classList.add('is-active');
    });
  }

  function coverElOf(id) {
    var list = els.weeks.querySelectorAll('.cal-cover');
    for (var i = 0; i < list.length; i++) if (list[i].dataset.bookId === id) return list[i];
    return null;
  }

  function hideMemo() {
    clearTimeout(memo.hideTimer);
    clearTimeout(memo.showTimer);
    if (memo.el) { memo.el.remove(); memo.el = null; memoClosedAt = Date.now(); }
    memo.bookId = null; memo.pinned = false; memo.anchor = null;
    setActive(null);
  }

  function scheduleHide() {
    clearTimeout(memo.hideTimer);
    if (memo.pinned) return;
    memo.hideTimer = setTimeout(function () { if (!memo.pinned) hideMemo(); }, 220);
  }

  function showMemo(bookId, trigger, pinned) {
    var book = Store.getBook(bookId);
    if (!book) return;
    clearTimeout(memo.showTimer); clearTimeout(memo.hideTimer);

    var anchor = trigger;
    if (trigger && trigger.classList && trigger.classList.contains('tape')) anchor = coverElOf(bookId) || trigger;

    var same = memo.el && memo.bookId === bookId;
    if (!same) {
      if (memo.el) memo.el.remove();
      var el = document.createElement('div');
      el.className = 'cal-memo';
      el.innerHTML = memoHTML(book);
      document.body.appendChild(el);
      memo.el = el; memo.bookId = bookId;

      el.addEventListener('pointerenter', function (e) {
        if (e.pointerType && e.pointerType !== 'mouse') return;
        clearTimeout(memo.hideTimer);
      });
      el.addEventListener('pointerleave', function (e) {
        if (e.pointerType && e.pointerType !== 'mouse') return;
        if (!memo.pinned) scheduleHide();
      });
      el.addEventListener('pointerdown', function () {
        memo.insideDown = true;
        setTimeout(function () { memo.insideDown = false; }, 500);
      });
      el.addEventListener('click', function (e) {
        var ed = e.target.closest ? e.target.closest('[data-memo-edit]') : null;
        if (ed) { e.stopPropagation(); openEdit(bookId); }
      });
      var img = el.querySelector('.cover-img');
      if (img && !img.complete) {
        img.addEventListener('load', function () { if (memo.el === el && memo.anchor) positionMemo(el, memo.anchor); });
      }
    }

    memo.pinned = !!pinned;
    memo.anchor = anchor;
    positionMemo(memo.el, anchor);
    memo.el.classList.add('is-open');
    setActive(bookId);
  }

  function scheduleShow(id, trigger) {
    clearTimeout(memo.showTimer); clearTimeout(memo.hideTimer);
    if (memo.el && memo.bookId === id) return;
    memo.showTimer = setTimeout(function () { showMemo(id, trigger, false); }, 90);
  }

  function openEdit(bookId) {
    hideMemo();
    if (typeof UI.openBookForm === 'function') {
      try { UI.openBookForm({ bookId: bookId }); } catch (e) {}
    }
  }

  /* ------------------------------------------------------------
   * 렌더링
   * ------------------------------------------------------------ */
  function coverBtnHTML(book) {
    return '<button type="button" class="cal-cover" data-book-id="' + esc(book.id) + '" aria-label="' + esc(book.title) + ', 메모지 열기">' +
      UI.coverHTML(book, 'cover--cal-mini') + '</button>';
  }

  function render(slideDir) {
    hideMemo();

    var y = view.y, m = view.m;
    els.title.textContent = MONTHS_SHORT[m] + "' " + y;
    if (els.sub) els.sub.textContent = y + '년 ' + (m + 1) + '월';

    var books = Store.getBooks();
    var spans = [];
    books.forEach(function (b) {
      var sp = getSpan(b);
      if (sp) spans.push({ book: b, start: sp.start, end: sp.end });
    });

    var monthStart = isoOf(y, m, 1);
    var dim = new Date(y, m + 1, 0).getDate();
    var monthEnd = isoOf(y, m, dim);
    var monthSegs = spans.filter(function (s) { return s.start <= monthEnd && s.end >= monthStart; })
      .map(function (s) {
        return { book: s.book, start: s.start, end: s.end, cs: maxISO(s.start, monthStart), ce: minISO(s.end, monthEnd) };
      })
      .sort(function (a, b) { return a.cs.localeCompare(b.cs) || b.ce.localeCompare(a.ce); });

    /* ---- 요약 ---- */
    var totalDays = 0;
    monthSegs.forEach(function (s) { totalDays += diffDays(s.cs, s.ce) + 1; });
    if (monthSegs.length) {
      els.summary.innerHTML = '<span class="cal-summary-text">' + UI.icon('calendar', 13) + '<span><b>' + monthSegs.length + '권</b> · <b>' + totalDays + '일</b> 독서</span></span>';
    } else {
      var extra = '';
      if (spans.length) {
        var curIdx = y * 12 + m;
        var best = null, bestDist = Infinity;
        spans.forEach(function (s) {
          var p = s.start.split('-').map(Number);
          var idx = p[0] * 12 + (p[1] - 1);
          var dist = Math.abs(idx - curIdx);
          if (dist < bestDist) { bestDist = dist; best = { y: p[0], m: p[1] - 1 }; }
        });
        if (best) extra = '<button type="button" class="btn btn-sm btn-ghost" id="jumpMonthBtn">' + best.y + '년 ' + (best.m + 1) + '월 보기 ' + UI.icon('chevronRight', 12) + '</button>';
      }
      els.summary.innerHTML = '<span class="cal-summary-text">이 달의 독서 기록이 없습니다</span>' + extra;
      var jump = document.getElementById('jumpMonthBtn');
      if (jump && best) jump.addEventListener('click', function () { view = { y: best.y, m: best.m }; render(); });
    }

    /* ---- 범례 ---- */
    els.legend.innerHTML = monthSegs.length
      ? monthSegs.map(function (s) {
          var c = C.norm(s.book.color);
          return '<span class="legend-item"><span class="legend-dot" style="--tc:' + pastel(c) + '"></span>' + esc(s.book.title) + '</span>';
        }).join('')
      : '';

    /* ---- 미니 표지 날짜(완독일 / 읽는 중이면 오늘) ---- */
    var coverAnchor = {};
    monthSegs.forEach(function (s) {
      var b = s.book, anchor;
      if (b.status === 'finished') {
        anchor = s.end;
      } else {
        var t = UI.todayISO();
        anchor = t < s.start ? s.start : t;
        if (anchor > monthEnd) {
          if (s.start >= monthStart && s.start <= monthEnd) anchor = s.start;
          else anchor = monthEnd;
        }
      }
      if (anchor >= monthStart && anchor <= monthEnd) coverAnchor[b.id] = anchor;
    });
    var coversByDate = {};
    monthSegs.forEach(function (s) {
      var anchor = coverAnchor[s.book.id];
      if (!anchor) return;
      (coversByDate[anchor] = coversByDate[anchor] || []).push(coverBtnHTML(s.book));
    });

    /* ---- 달력 (월요일 시작 MON~SUN) ---- */
    var firstDow = (new Date(y, m, 1).getDay() + 6) % 7; /* 0=월 … 6=일 */
    var weeksCount = Math.ceil((firstDow + dim) / 7);
    var todayISO = UI.todayISO();
    var narrow = window.innerWidth <= 560;
    var tapeTop0 = narrow ? 30 : 38;
    var laneStep = narrow ? 13 : 14;
    var baseH = narrow ? 80 : 100;
    /* 미니 표지 크기 — calendar.css(.cal-covers 의 --cal-cover-w)와 같은 규칙 */
    var cellW = (els.weeks.clientWidth || 984) / 7;
    var coverGap = narrow ? 1 : 4;
    var coverSide = narrow ? 0 : 3;
    var coverBottom = narrow ? 6 : 10;
    var coverTopMin = narrow ? 28 : 33;
    var COVER_RATIO = 54 / 38;
    function coverHFor(count) {
      var w = count <= 1 ? Math.max(42, cellW * 0.60) : (cellW - coverSide * 2 - coverGap * (count - 1)) / count;
      return w * COVER_RATIO;
    }
    var html = '';

    for (var w = 0; w < weeksCount; w++) {
      var weekFirstDate = new Date(y, m, 1 - firstDow + w * 7);
      var weekStart = isoOfDate(weekFirstDate);
      var weekEndDate = new Date(y, m, 1 - firstDow + w * 7 + 6);
      var weekEnd = isoOfDate(weekEndDate);

      var cells = '';
      var maxCoverH = 0;
      for (var d = 0; d < 7; d++) {
        var cellDate = new Date(y, m, 1 - firstDow + w * 7 + d);
        var inMonth = cellDate.getMonth() === m;
        var cellISO = isoOfDate(cellDate);
        if (!inMonth) {
          cells += '<div class="cal-day is-other" aria-hidden="true"><span class="cal-day-num">' + cellDate.getDate() + '</span></div>';
        } else {
          var cls = 'cal-day' + (d === 5 ? ' is-sat' : '') + (d === 6 ? ' is-sun' : '') + (cellISO === todayISO ? ' is-today' : '');
          var cvs = coversByDate[cellISO];
          if (cvs) {
            var ch = coverHFor(cvs.length);
            if (ch > maxCoverH) maxCoverH = ch;
          }
          cells += '<div class="' + cls + '" role="gridcell">' +
            '<span class="cal-day-num">' + cellDate.getDate() + '</span>' +
            (cvs ? '<div class="cal-covers">' + cvs.join('') + '</div>' : '') +
          '</div>';
        }
      }

      /* 이 주에 걸치는 테이프 조각들 */
      var segs = [];
      monthSegs.forEach(function (s) {
        var ss = maxISO(s.start, maxISO(weekStart, monthStart));
        var ee = minISO(s.end, minISO(weekEnd, monthEnd));
        if (ss > ee) return;
        segs.push({
          book: s.book, start: s.start, end: s.end,
          sc: diffDays(weekStart, ss), ec: diffDays(weekStart, ee),
          contL: s.start < weekStart && weekStart >= monthStart,
          contR: s.end > weekEnd && weekEnd <= monthEnd
        });
      });
      segs.sort(function (a, b) { return a.sc - b.sc || b.ec - a.ec; });

      var lanesEnd = [];
      segs.forEach(function (s) {
        var lane = -1;
        for (var i = 0; i < lanesEnd.length; i++) {
          if (lanesEnd[i] < s.sc) { lane = i; break; }
        }
        if (lane === -1) { lane = lanesEnd.length; lanesEnd.push(s.ec); }
        else lanesEnd[lane] = s.ec;
        s.lane = lane;
      });
      var laneCount = lanesEnd.length;
      var tapeBottom = laneCount ? tapeTop0 + (laneCount - 1) * laneStep + 7 : 0;
      var weekH = laneCount ? Math.max(baseH, tapeBottom + 6) : baseH;
      if (maxCoverH) {
        /* 커진 표지 윗부분 뒤로 마지막 테이프 줄이 살짝 지나가도록 겹침 */
        var coverTop = laneCount ? Math.max(coverTopMin, tapeBottom - Math.min(maxCoverH * 0.14, 18)) : coverTopMin;
        var coverNeed = coverTop + maxCoverH + coverBottom;
        if (coverNeed > weekH) weekH = coverNeed;
      }
      weekH = Math.ceil(weekH);

      var tapes = segs.map(function (s) {
        var b = s.book;
        var c = C.norm(b.color);
        var tc = pastel(c);
        var lIn = s.contL ? 0 : 3, rIn = s.contR ? 0 : 3;
        var leftPct = (s.sc / 7) * 100;
        var widthPct = ((s.ec - s.sc + 1) / 7) * 100;
        var top = tapeTop0 + s.lane * laneStep;
        var aria = b.title + ', ' + UI.fmtDate(s.start, 'md') + '부터 ' + UI.fmtDate(s.end, 'md') + '까지 · 메모지 열기';
        return '<button type="button" class="tape' + (s.contL ? ' tape--cl' : '') + (s.contR ? ' tape--cr' : '') + '" data-book-id="' + esc(b.id) + '" ' +
          'style="left:calc(' + leftPct.toFixed(4) + '% + ' + lIn + 'px);width:calc(' + widthPct.toFixed(4) + '% - ' + (lIn + rIn) + 'px);top:' + top + 'px;--tc:' + tc + ';--bc:' + c + '" ' +
          'aria-label="' + esc(aria) + '"></button>';
      }).join('');

      html += '<div class="cal-week" style="min-height:' + weekH + 'px">' + cells + tapes + '</div>';
    }

    els.weeks.innerHTML = html;
    bindTriggers();
    if (slideDir) animateWeeks(slideDir);
  }

  /* 스와이프로 달을 넘길 때 살짝 미끄러지듯 들어오는 180ms 전환 */
  function animateWeeks(dir) {
    if (!els.weeks) return;
    var cls = dir === 'next' ? 'is-slide-next' : 'is-slide-prev';
    els.weeks.classList.remove('is-slide-next', 'is-slide-prev');
    void els.weeks.offsetWidth;
    els.weeks.classList.add(cls);
    clearTimeout(animateWeeks.timer);
    animateWeeks.timer = setTimeout(function () { els.weeks.classList.remove(cls); }, 220);
  }

  /* ------------------------------------------------------------
   * 이벤트
   * ------------------------------------------------------------ */
  function bindTriggers() {
    els.weeks.querySelectorAll('.cal-cover, .tape').forEach(function (node) {
      var id = node.dataset.bookId;
      node.addEventListener('pointerenter', function (e) {
        if (e.pointerType && e.pointerType !== 'mouse') return;
        scheduleShow(id, node);
      });
      node.addEventListener('pointerleave', function (e) {
        if (e.pointerType && e.pointerType !== 'mouse') return;
        clearTimeout(memo.showTimer);
        if (memo.bookId === id) scheduleHide();
      });
      node.addEventListener('click', function (e) {
        e.stopPropagation();
        clearTimeout(memo.showTimer); clearTimeout(memo.hideTimer);
        if (memo.el && memo.bookId === id) { openEdit(id); return; }
        showMemo(id, node, true);
      });
      node.addEventListener('focus', function () {
        var kb = false;
        try { kb = node.matches(':focus-visible'); } catch (err) {}
        if (kb) showMemo(id, node, true);
      });
      node.addEventListener('blur', function () {
        if (memo.insideDown) return;
        if (memo.bookId === id && memo.pinned) hideMemo();
      });
    });
  }

  function shiftMonth(delta, slideDir) {
    var idx = view.y * 12 + view.m + delta;
    view.y = Math.floor(idx / 12);
    view.m = ((idx % 12) + 12) % 12;
    render(slideDir || null);
  }

  /* ------------------------------------------------------------
   * 좌우 스와이프 — 왼쪽으로 밀면 다음 달, 오른쪽으로 밀면 이전 달
   *   터치 전용 · 수평 50px 이상 && 수평 거리 ≥ 수직 거리 × 1.5
   *   세로 스크롤은 touch-action: pan-y 로 그대로 두고, 메모지가 열려 있으면 무시
   * ------------------------------------------------------------ */
  function bindSwipe(card) {
    if (!card) return;
    card.addEventListener('touchstart', function (e) {
      /* 메모지가 열려 있거나, 이 터치의 pointerdown으로 방금 닫혔으면 스와이프 무시 */
      if (memo.el || Date.now() - memoClosedAt < 150 || !e.touches || e.touches.length !== 1) { swipe.active = false; return; }
      var t = e.touches[0];
      swipe.x = t.clientX; swipe.y = t.clientY;
      swipe.active = true; swipe.axis = null;
    }, { passive: true });

    card.addEventListener('touchmove', function (e) {
      if (!swipe.active) return;
      if (memo.el || !e.touches || e.touches.length !== 1) { swipe.active = false; return; }
      if (swipe.axis === null) {
        var t = e.touches[0];
        var ax = Math.abs(t.clientX - swipe.x), ay = Math.abs(t.clientY - swipe.y);
        if (ax > 10 || ay > 10) swipe.axis = ax > ay ? 'x' : 'y';
      }
    }, { passive: true });

    card.addEventListener('touchend', function (e) {
      if (!swipe.active) return;
      swipe.active = false;
      if (memo.el) return;
      var t = e.changedTouches && e.changedTouches[0];
      if (!t) return;
      var dx = t.clientX - swipe.x, dy = t.clientY - swipe.y;
      if (swipe.axis === 'y') return;
      if (Math.abs(dx) < 50) return;
      if (Math.abs(dx) < Math.abs(dy) * 1.5) return;
      shiftMonth(dx < 0 ? 1 : -1, dx < 0 ? 'next' : 'prev');
    }, { passive: true });

    card.addEventListener('touchcancel', function () { swipe.active = false; swipe.axis = null; }, { passive: true });
  }

  function init() {
    els.title = document.getElementById('calTitle');
    els.sub = document.getElementById('calSub');
    els.summary = document.getElementById('calSummary');
    els.weeks = document.getElementById('calWeeks');
    els.legend = document.getElementById('calLegend');
    if (!els.weeks) return;

    bindSwipe(document.querySelector('.cal-card'));

    document.getElementById('prevMonth').addEventListener('click', function () { shiftMonth(-1); });
    document.getElementById('nextMonth').addEventListener('click', function () { shiftMonth(1); });
    document.getElementById('todayBtn').addEventListener('click', function () {
      var now = new Date();
      view = { y: now.getFullYear(), m: now.getMonth() };
      render();
    });

    document.addEventListener('pointerdown', function (e) {
      if (!memo.el) return;
      if (memo.el.contains(e.target)) return;
      if (e.target.closest && e.target.closest('.cal-cover, .tape')) return;
      hideMemo();
    }, true);
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && memo.el) hideMemo();
    });
    window.addEventListener('scroll', function () { if (memo.el) hideMemo(); }, true);
    window.addEventListener('resize', function () { if (memo.el) hideMemo(); });

    Store.init().then(function () { render(); });
    Store.subscribe(function () { render(); });
  }

  document.addEventListener('DOMContentLoaded', init);
})();
