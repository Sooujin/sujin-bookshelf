/*!
 * 수진님의 인생책장 — calendar.js (마스킹테이프 독서 캘린더)
 * - 각 책의 시작일~완독일(읽는 중이면 오늘까지)을 책 메인 컬러 마스킹테이프로 표시
 * - 테이프에 마우스를 올리거나 클릭하면 책 카드 팝오버
 */
(function () {
  'use strict';
  var UI = window.BookshelfUI;
  var Store = window.BookshelfStore;
  var C = UI.Color;
  var esc = UI.escape;

  var els = {};
  var today = new Date();
  var view = { y: today.getFullYear(), m: today.getMonth() };
  var activePop = null;
  var pinned = null;
  var showTimer = null;
  var hideTimer = null;

  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function isoOf(y, m, d) { return y + '-' + pad(m + 1) + '-' + pad(d); }
  function isoOfDate(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function parseISO(s) { var p = String(s).split('-').map(Number); return new Date(p[0], p[1] - 1, p[2]); }
  function diffDays(aISO, bISO) { return Math.round((parseISO(bISO) - parseISO(aISO)) / 86400000); }
  function maxISO(a, b) { return a > b ? a : b; }
  function minISO(a, b) { return a < b ? a : b; }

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

  function closePop() {
    pinned = null;
    if (activePop) { try { activePop.close(); } catch (e) {} activePop = null; }
  }
  function scheduleHide() {
    clearTimeout(hideTimer);
    hideTimer = setTimeout(function () {
      if (pinned) return;
      if (activePop) { try { activePop.close(); } catch (e) {} activePop = null; }
    }, 230);
  }

  function showPop(tape, bookId) {
    if (activePop) { try { activePop.close(); } catch (e) {} activePop = null; }
    var pop = UI.openBookPop(tape, bookId, {
      align: 'start',
      onClose: function () { activePop = null; pinned = null; }
    });
    if (!pop) return;
    activePop = pop;
    pop.el.addEventListener('mouseenter', function () { clearTimeout(hideTimer); });
    pop.el.addEventListener('mouseleave', function () { if (!pinned) scheduleHide(); });
  }

  function bindTapes() {
    els.weeks.querySelectorAll('.tape').forEach(function (tape) {
      tape.addEventListener('mouseenter', function () {
        clearTimeout(hideTimer);
        clearTimeout(showTimer);
        if (pinned) return;
        showTimer = setTimeout(function () { if (!pinned) showPop(tape, tape.dataset.bookId); }, 110);
      });
      tape.addEventListener('mouseleave', function () {
        clearTimeout(showTimer);
        if (!pinned) scheduleHide();
      });
      tape.addEventListener('click', function (e) {
        e.stopPropagation();
        clearTimeout(showTimer);
        clearTimeout(hideTimer);
        var id = tape.dataset.bookId;
        if (pinned === id && activePop) { closePop(); return; }
        pinned = id;
        showPop(tape, id);
      });
    });
  }

  function render() {
    closePop();
    clearTimeout(showTimer);
    clearTimeout(hideTimer);

    var y = view.y, m = view.m;
    els.title.textContent = y + '년 ' + (m + 1) + '월';
    if (els.en) els.en.textContent = (UI.MONTHS_EN[m] || '') + ' ' + y;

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
      .sort(function (a, b) { return a.cs.localeCompare(b.cs); });

    /* ---- 요약 + 범례 ---- */
    var totalDays = 0;
    monthSegs.forEach(function (s) { totalDays += diffDays(s.cs, s.ce) + 1; });
    if (monthSegs.length) {
      els.summary.innerHTML = '<span class="cal-summary-text">' + UI.icon('calendar', 13) + '<span><b>' + monthSegs.length + '권</b> · <b>' + totalDays + '일</b> 독서</span></span>';
    } else {
      var extra = '';
      if (spans.length) {
        // 기록이 있는 가장 가까운 달로 이동 버튼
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

    els.legend.innerHTML = monthSegs.length
      ? monthSegs.map(function (s) {
          var c = C.norm(s.book.color);
          return '<span class="legend-item"><span class="legend-dot" style="--c:' + c + '"></span>' + esc(s.book.title) + '</span>';
        }).join('')
      : '';

    /* ---- 달력 ---- */
    var firstDow = new Date(y, m, 1).getDay();
    var weeksCount = Math.ceil((firstDow + dim) / 7);
    var todayISO = UI.todayISO();
    var html = '';

    for (var w = 0; w < weeksCount; w++) {
      var weekFirstDate = new Date(y, m, 1 - firstDow + w * 7);
      var weekStart = isoOfDate(weekFirstDate);
      var weekEndDate = new Date(y, m, 1 - firstDow + w * 7 + 6);
      var weekEnd = isoOfDate(weekEndDate);

      var cells = '';
      for (var d = 0; d < 7; d++) {
        var cellDate = new Date(y, m, 1 - firstDow + w * 7 + d);
        var inMonth = cellDate.getMonth() === m;
        var cellISO = isoOfDate(cellDate);
        if (!inMonth) {
          cells += '<div class="cal-day is-blank" aria-hidden="true"></div>';
        } else {
          var cls = 'cal-day' + (d === 0 ? ' is-sun' : '') + (d === 6 ? ' is-sat' : '') + (cellISO === todayISO ? ' is-today' : '');
          cells += '<div class="' + cls + '" role="gridcell"><span class="cal-day-num">' + cellDate.getDate() + '</span></div>';
        }
      }

      // 이 주에 걸치는 테이프 조각들
      var segs = [];
      monthSegs.forEach(function (s) {
        var ss = maxISO(s.start, maxISO(weekStart, monthStart));
        var ee = minISO(s.end, minISO(weekEnd, monthEnd));
        if (ss > ee) return;
        segs.push({ book: s.book, fullStart: s.start, fullEnd: s.end, sc: diffDays(weekStart, ss), ec: diffDays(weekStart, ee) });
      });
      segs.sort(function (a, b) { return a.sc - b.sc || a.ec - b.ec; });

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
      var weekH = Math.max(66, 40 + laneCount * 26);

      var tapes = segs.map(function (s) {
        var b = s.book;
        var c = C.norm(b.color);
        var ink = C.inkFor(c);
        var leftPct = (s.sc / 7) * 100;
        var widthPct = ((s.ec - s.sc + 1) / 7) * 100;
        var top = 32 + s.lane * 26;
        var aria = b.title + ', ' + UI.fmtDate(s.fullStart, 'md') + '부터 ' + UI.fmtDate(s.fullEnd, 'md') + '까지';
        return '<button type="button" class="tape' + (s.ec === s.sc ? ' tape--short' : '') + '" data-book-id="' + esc(b.id) + '" ' +
          'style="left:calc(' + leftPct + '% + 3px);width:calc(' + widthPct + '% - 6px);top:' + top + 'px;--c:' + c + ';--c-ink:' + ink + '" ' +
          'aria-label="' + esc(aria) + '"><span class="tape-label">' + esc(b.title) + '</span></button>';
      }).join('');

      html += '<div class="cal-week" style="min-height:' + weekH + 'px">' + cells + tapes + '</div>';
    }

    els.weeks.innerHTML = html;
    bindTapes();
  }

  function shiftMonth(delta) {
    var idx = view.y * 12 + view.m + delta;
    view.y = Math.floor(idx / 12);
    view.m = ((idx % 12) + 12) % 12;
    render();
  }

  function init() {
    els.title = document.getElementById('calTitle');
    els.en = document.getElementById('calEn');
    els.summary = document.getElementById('calSummary');
    els.weeks = document.getElementById('calWeeks');
    els.legend = document.getElementById('calLegend');
    if (!els.weeks) return;

    document.getElementById('prevMonth').addEventListener('click', function () { shiftMonth(-1); });
    document.getElementById('nextMonth').addEventListener('click', function () { shiftMonth(1); });
    document.getElementById('todayBtn').addEventListener('click', function () {
      var now = new Date();
      view = { y: now.getFullYear(), m: now.getMonth() };
      render();
    });

    Store.init().then(function () { render(); });
    Store.subscribe(function () { render(); });
    window.addEventListener('resize', function () { closePop(); });
  }

  document.addEventListener('DOMContentLoaded', init);
})();
