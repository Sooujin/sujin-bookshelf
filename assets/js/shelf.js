/*!
 * 수진님의 인생책장 — shelf.js (연간 / 전체 책장 위젯)
 * - 밝은 오크 선반 위에 책등이 차곡차곡, 인생작(♥)은 북스탠드 위 표지 정면
 * - 연도 필터 · 인생작 표지 토글 · 4:5 SNS 이미지 저장(Canvas → PNG)
 */
(function () {
  'use strict';
  var UI = window.BookshelfUI;
  var Store = window.BookshelfStore;
  var C = UI.Color;
  var esc = UI.escape;

  var PLANT_SVG =
    '<svg viewBox="0 0 64 64" width="56" height="56" aria-hidden="true">' +
      '<ellipse cx="32" cy="60" rx="13" ry="2.6" fill="rgba(120,85,50,.16)"/>' +
      '<path d="M32 40 C32 25 24 16 15 13 C18 26 24 36 32 40Z" fill="#9CC9A8"/>' +
      '<path d="M32 40 C32 22 41 12 51 10 C48 24 42 34 32 40Z" fill="#86B895"/>' +
      '<path d="M32 40 C32 30 32 18 32 7 C38 19 37 31 32 40Z" fill="#B4D8BB"/>' +
      '<path d="M19 42 H45 L41 58 C40.6 60.2 39 61 37.2 61 H26.8 C25 61 23.4 60.2 23 58 Z" fill="#EDA98B"/>' +
      '<rect x="17" y="39" width="30" height="6" rx="3" fill="#F4BBA0"/>' +
      '<path d="M21 44 H27 L26 58 H23.4 Z" fill="rgba(255,255,255,.22)"/>' +
    '</svg>';

  /* 책등 크기: 쪽수에 따라 높이·두께가 조금씩 달라요 */
  function spineWidth(book) { return Math.round(32 + Math.min(12, (book.pages || 220) / 45)); }
  function spineHeight(book) { return Math.round(112 + Math.min(24, (book.pages || 220) / 16)); }

  var state = {
    filter: 'all',
    faces: UI.lsGet('sujin-bookshelf:faces', '1') !== '0'
  };

  var stage, chipsEl, faceToggle, saveBtn;
  var lastWidth = 0;
  var resizeTimer = null;

  function init() {
    stage = document.getElementById('shelfStage');
    chipsEl = document.getElementById('yearChips');
    faceToggle = document.getElementById('faceToggle');
    saveBtn = document.getElementById('saveShelfBtn');
    if (!stage) return;

    faceToggle.checked = state.faces;

    chipsEl.addEventListener('click', function (e) {
      var chip = e.target.closest('[data-year]');
      if (!chip) return;
      state.filter = chip.dataset.year;
      render();
    });
    faceToggle.addEventListener('change', function () {
      state.faces = faceToggle.checked;
      UI.lsSet('sujin-bookshelf:faces', state.faces ? '1' : '0');
      render();
    });
    saveBtn.addEventListener('click', onSaveImage);

    Store.init().then(function () { render(); });
    Store.subscribe(function () { render(); });

    if (window.ResizeObserver) {
      new ResizeObserver(function (entries) {
        var w = Math.round(entries[0].contentRect.width);
        if (Math.abs(w - lastWidth) < 6) return;
        clearTimeout(resizeTimer);
        resizeTimer = setTimeout(function () { render(); }, 120);
      }).observe(stage);
    } else {
      window.addEventListener('resize', function () {
        clearTimeout(resizeTimer);
        resizeTimer = setTimeout(function () { render(); }, 150);
      });
    }
  }

  function finishedByYear(books, year) {
    return books.filter(function (b) {
      return b.status === 'finished' && b.finishDate && Number(b.finishDate.slice(0, 4)) === year;
    }).sort(function (a, b) {
      return String(a.finishDate).localeCompare(String(b.finishDate)) || String(a.createdAt).localeCompare(String(b.createdAt));
    });
  }

  function renderChips(years, books) {
    var total = 0;
    years.forEach(function (y) { total += finishedByYear(books, y).length; });
    var html = '<button type="button" class="chip' + (state.filter === 'all' ? ' is-active' : '') + '" data-year="all" role="tab" aria-selected="' + (state.filter === 'all') + '">전체 <small>' + total + '</small></button>';
    years.forEach(function (y) {
      var active = String(state.filter) === String(y);
      html += '<button type="button" class="chip' + (active ? ' is-active' : '') + '" data-year="' + y + '" role="tab" aria-selected="' + active + '">' + y + ' <small>' + finishedByYear(books, y).length + '</small></button>';
    });
    chipsEl.innerHTML = html;
  }

  function pack(items, avail, gap) {
    var rows = [], row = [], x = 0;
    items.forEach(function (it) {
      var need = (row.length ? gap : 0) + it.w;
      if (row.length && x + need > avail) {
        rows.push(row); row = []; x = 0; need = it.w;
      }
      row.push(it);
      x += need;
    });
    if (row.length) rows.push(row);
    return rows;
  }

  function itemHTML(it) {
    var b = it.book;
    var c = C.norm(b.color);
    var ink = C.inkFor(c);
    if (it.type === 'face') {
      return '<button type="button" class="book-face" data-book-id="' + esc(b.id) + '" title="' + esc(b.title) + '" aria-label="인생작 ' + esc(b.title) + ' — 책 정보 보기">' +
        '<span class="face-shadow" aria-hidden="true"></span>' +
        UI.coverHTML(b, 'cover--face') +
        '<span class="face-ledge" aria-hidden="true"></span>' +
        '<span class="face-badge" aria-hidden="true">' + UI.icon('heartFill', 13) + '</span>' +
      '</button>';
    }
    return '<button type="button" class="spine' + (b.favorite ? ' has-fav' : '') + (b.title.replace(/\s/g, '').length >= 8 ? ' spine--long' : '') + '" data-book-id="' + esc(b.id) + '" title="' + esc(b.title) + '" aria-label="' + esc(b.title) + ' — 책 정보 보기" style="--c:' + c + ';--c-ink:' + ink + ';--w:' + it.w + 'px;--h:' + it.h + 'px">' +
      (b.favorite ? '<span class="spine-heart" aria-hidden="true">' + UI.icon('heartFill', 9) + '</span>' : '') +
      '<span class="spine-band spine-band--top" aria-hidden="true"></span>' +
      '<span class="spine-title">' + esc(b.title) + '</span>' +
      '<span class="spine-band spine-band--bottom" aria-hidden="true"></span>' +
    '</button>';
  }

  function sectionHTML(year, books, width) {
    var list = finishedByYear(books, year);
    var favs = state.faces ? list.filter(function (b) { return b.favorite; }).slice(0, 2) : [];
    var favIds = {};
    favs.forEach(function (b) { favIds[b.id] = 1; });
    var spines = list.filter(function (b) { return !favIds[b.id]; });

    var items = [];
    favs.forEach(function (b) { items.push({ type: 'face', book: b, w: 112 }); });
    spines.forEach(function (b) { items.push({ type: 'spine', book: b, w: spineWidth(b), h: spineHeight(b) }); });

    var avail = Math.max(180, width - 36 - 24 - 2);
    var rows = pack(items, avail, 6);

    var sub = list.length + '권 완독';
    if (favs.length) sub += ' · <span class="heart-inline">♥</span> 인생작 ' + favs.length + '권';
    else if (list.some(function (b) { return b.favorite; }) && !state.faces) sub += ' · 인생작 ' + list.filter(function (b) { return b.favorite; }).length + '권';

    return '<section class="shelf-section" data-year="' + year + '" aria-label="' + year + '년 책장">' +
      '<div class="shelf-year-head"><h2 class="shelf-year">' + year + '</h2><span class="shelf-year-sub">' + sub + '</span></div>' +
      '<div class="shelf-case">' +
        '<span class="case-stack" aria-hidden="true"><i style="--sc:#F2B77C"></i><i style="--sc:#8FB8C9"></i><i style="--sc:#E9A6B4"></i></span>' +
        '<span class="case-plant" aria-hidden="true">' + PLANT_SVG + '</span>' +
        '<span class="case-sparkle case-sparkle--1" aria-hidden="true">' + UI.icon('star', 12) + '</span>' +
        '<span class="case-sparkle case-sparkle--2" aria-hidden="true">' + UI.icon('star', 9) + '</span>' +
        rows.map(function (r) {
          return '<div class="shelf-row"><div class="shelf-books">' + r.map(itemHTML).join('') + '</div><div class="shelf-plank"></div></div>';
        }).join('') +
      '</div>' +
    '</section>';
  }

  function bindStage() {
    stage.querySelectorAll('[data-book-id]').forEach(function (el) {
      el.addEventListener('click', function (e) {
        e.stopPropagation();
        var id = el.dataset.bookId;
        // 같은 책을 다시 누르면 팝오버를 닫아요
        var current = document.querySelector('.book-popover');
        if (current && current.querySelector('[data-book-id="' + id + '"]')) {
          UI.closePopover();
          return;
        }
        UI.openBookPop(el, id, { align: 'start' });
      });
    });
  }

  function render() {
    var books = Store.getBooks();
    var years = Store.getShelfYears();
    if (state.filter !== 'all' && years.indexOf(Number(state.filter)) === -1) state.filter = 'all';

    renderChips(years, books);

    if (!years.length) {
      stage.innerHTML = '<div class="empty-state">' +
        '<div class="empty-ic">' + UI.icon('shelf', 22) + '</div>' +
        '<div class="empty-title">아직 책장이 비어 있어요</div>' +
        '<div class="empty-desc">완독한 책을 추가하면 이 선반에 한 권씩 차곡차곡 꽂혀요.</div>' +
        '<button type="button" class="btn btn-primary btn-sm" id="shelfEmptyAdd">' + UI.icon('plus', 15) + '<span>첫 책 추가하기</span></button>' +
      '</div>';
      var addBtn = document.getElementById('shelfEmptyAdd');
      if (addBtn) addBtn.addEventListener('click', function () { UI.openBookForm({ defaults: { status: 'finished' } }); });
      lastWidth = stage.clientWidth;
      return;
    }

    var width = stage.clientWidth || 960;
    var targetYears = state.filter === 'all' ? years : [Number(state.filter)];
    stage.innerHTML = targetYears.map(function (y) { return sectionHTML(y, books, width); }).join('');
    lastWidth = width;
    bindStage();
  }

  /* ============================================================
   * 4:5 SNS 이미지 저장 (1080 × 1350, Canvas)
   * ============================================================ */
  function roundRect(ctx, x, y, w, h, r) { UI.roundRectPath(ctx, x, y, w, h, r); }

  function drawPlant(ctx, cx, baseY, s) {
    // 화분 그림자
    ctx.save();
    ctx.fillStyle = 'rgba(120,85,50,0.14)';
    ctx.beginPath();
    ctx.ellipse(cx, baseY + 2, 30 * s, 5 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    // 잎
    function leaf(angle, len, wid, color) {
      ctx.save();
      ctx.translate(cx, baseY - 30 * s);
      ctx.rotate(angle);
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.ellipse(0, -len / 2, wid / 2, len / 2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    leaf(-0.55, 42 * s, 20 * s, '#9CC9A8');
    leaf(0.55, 44 * s, 20 * s, '#86B895');
    leaf(0.02, 46 * s, 17 * s, '#B4D8BB');
    // 화분
    ctx.fillStyle = '#EDA98B';
    ctx.beginPath();
    ctx.moveTo(cx - 22 * s, baseY - 32 * s);
    ctx.lineTo(cx + 22 * s, baseY - 32 * s);
    ctx.lineTo(cx + 16 * s, baseY - 1 * s);
    ctx.quadraticCurveTo(cx + 15 * s, baseY + 2 * s, cx + 12 * s, baseY + 2 * s);
    ctx.lineTo(cx - 12 * s, baseY + 2 * s);
    ctx.quadraticCurveTo(cx - 15 * s, baseY + 2 * s, cx - 16 * s, baseY - 1 * s);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#F4BBA0';
    roundRect(ctx, cx - 26 * s, baseY - 38 * s, 52 * s, 11 * s, 5.5 * s);
    ctx.fill();
    ctx.restore();
  }

  function drawGoldBand(ctx, x, y, w, h) {
    var g = ctx.createLinearGradient(x, 0, x + w, 0);
    g.addColorStop(0, 'rgba(232,178,76,0.35)');
    g.addColorStop(0.5, 'rgba(246,205,118,0.95)');
    g.addColorStop(1, 'rgba(232,178,76,0.35)');
    ctx.fillStyle = g;
    roundRect(ctx, x, y, w, h, h / 2);
    ctx.fill();
  }

  function drawSpine(ctx, book, x, baselineY, w, h) {
    var c = C.norm(book.color);
    var ink = C.inkFor(c);
    var top = baselineY - h;

    ctx.save();
    ctx.shadowColor = 'rgba(110,75,40,0.25)';
    ctx.shadowBlur = 8;
    ctx.shadowOffsetY = 4;
    var g = ctx.createLinearGradient(x, 0, x + w, 0);
    g.addColorStop(0, C.mix(c, '#5c4128', 0.28));
    g.addColorStop(0.16, c);
    g.addColorStop(0.4, C.mix(c, '#ffffff', 0.22));
    g.addColorStop(0.68, c);
    g.addColorStop(1, C.mix(c, '#5c4128', 0.26));
    ctx.fillStyle = g;
    roundRect(ctx, x, top, w, h, 4);
    ctx.fill();
    ctx.restore();

    // 금박 띠
    drawGoldBand(ctx, x + w * 0.16, top + 8, w * 0.68, 3);
    drawGoldBand(ctx, x + w * 0.16, top + h - 11, w * 0.68, 3);

    // 인생작 하트 스티커
    var titlePad = 17;
    if (book.favorite) {
      ctx.save();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(x + w / 2, top + 21, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#EC7A8C';
      ctx.font = '700 11px "Noto Sans KR", Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('♥', x + w / 2, top + 21.5);
      ctx.restore();
      titlePad = 28;
    }

    // 세로 제목 (글자를 하나하나 똑바로 세워 쌓아요 — 긴 제목은 글자를 줄여 더 많이 보여요)
    var avail = h - titlePad - 14;
    var chars = Array.from(book.title || '');
    var baseFs = Math.max(8, Math.min(13.5, w * 0.36));
    var step = Math.min(baseFs + 2.4, avail / Math.max(chars.length, 1));
    var fs = Math.min(baseFs, step - 0.6);
    if (fs < 6.5) {
      var maxChars = Math.max(1, Math.floor(avail / (baseFs + 1)));
      if (maxChars > chars.length) maxChars = chars.length;
      chars = chars.slice(0, Math.max(1, maxChars - 1));
      chars.push('…');
      step = Math.min(baseFs + 2.4, avail / chars.length);
      fs = Math.min(baseFs, step - 0.6);
    }
    ctx.save();
    ctx.font = UI.canvasFont('display', 700, Math.max(6.5, fs));
    ctx.fillStyle = ink;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    var startY = top + titlePad + step / 2;
    for (var ci = 0; ci < chars.length; ci++) {
      if (chars[ci] !== ' ') ctx.fillText(chars[ci], x + w / 2, startY + ci * step);
    }
    ctx.restore();
  }

  function renderShelfImage(books, filter, showFaces) {
    var W = 1080, H = 1350;
    var M = 72;
    var caseW = W - M * 2;
    var contentTop = 292;
    var contentBottom = 1240;
    var availH = contentBottom - contentTop;
    var allYears = Store.getShelfYears();
    var years = filter === 'all' ? allYears.slice() : [Number(filter)];
    var usedBooks = [];
    years.forEach(function (y) {
      finishedByYear(books, y).forEach(function (b) { usedBooks.push(b); });
    });

    return UI.canvasFontsReady().then(function () {
      return UI.loadBookImages(usedBooks);
    }).then(function (images) {
      var canvas = document.createElement('canvas');
      canvas.width = W; canvas.height = H;
      var ctx = canvas.getContext('2d');

      function buildLayout(s) {
        var dims = {
          gap: Math.round(8 * s),
          rowBookH: Math.round(160 * s),
          plankH: Math.max(9, Math.round(16 * s)),
          rowGap: Math.round(12 * s),
          casePadX: Math.round(30 * s),
          casePadTop: Math.round(28 * s),
          casePadBottom: Math.round(20 * s),
          yearHeadH: Math.max(30, Math.round(46 * s)),
          blockGap: Math.round(26 * s),
          faceItemW: Math.round(112 * s),
          coverW: Math.round(98 * s),
          coverH: Math.round(136 * s),
          innerW: caseW - Math.round(30 * s) * 2 - 12
        };
        dims.s = s;
        var blocks = [];
        var total = 0;
        years.forEach(function (y) {
          var list = finishedByYear(books, y);
          var favs = showFaces ? list.filter(function (b) { return b.favorite; }).slice(0, 2) : [];
          var favIds = {};
          favs.forEach(function (b) { favIds[b.id] = 1; });
          var spines = list.filter(function (b) { return !favIds[b.id]; });
          var items = [];
          favs.forEach(function (b) { items.push({ type: 'face', book: b, w: dims.faceItemW }); });
          spines.forEach(function (b) {
            items.push({
              type: 'spine', book: b,
              w: Math.round((34 + Math.min(14, (b.pages || 220) / 40)) * s),
              h: Math.round((120 + Math.min(24, (b.pages || 220) / 15)) * s)
            });
          });
          var rows = pack(items, dims.innerW, dims.gap);
          var caseH = dims.casePadTop + rows.length * dims.rowBookH + rows.length * dims.plankH + Math.max(0, rows.length - 1) * dims.rowGap + dims.casePadBottom;
          var blockH = dims.yearHeadH + caseH;
          blocks.push({ year: y, list: list, favs: favs, rows: rows, caseH: caseH, blockH: blockH });
          total += blockH + dims.blockGap;
        });
        if (blocks.length) total -= dims.blockGap;
        return { s: s, dims: dims, blocks: blocks, total: total };
      }

      // 1) 배치 계산: 높이에 맞게 배율을 줄이고, 그래도 넘치면 뒤쪽 줄부터 자르기
      var layout = buildLayout(1);
      var s = 1;
      if (layout.total > availH) {
        s = Math.max(0.58, availH / layout.total);
        layout = buildLayout(s);
      }
      var hidden = 0;
      while (layout.total > availH && layout.blocks.length) {
        // 마지막 블록의 마지막 줄을 하나씩 덜어냄
        var last = layout.blocks[layout.blocks.length - 1];
        if (last.rows.length > 1) {
          var dropped = last.rows.pop();
          dropped.forEach(function (it) { hidden++; });
          var d = layout.dims;
          last.caseH = d.casePadTop + last.rows.length * d.rowBookH + last.rows.length * d.plankH + Math.max(0, last.rows.length - 1) * d.rowGap + d.casePadBottom;
          last.blockH = d.yearHeadH + last.caseH;
          var t = 0;
          layout.blocks.forEach(function (b) { t += b.blockH + d.blockGap; });
          layout.total = t - d.blockGap;
        } else {
          layout.blocks.pop();
          var t2 = 0;
          layout.blocks.forEach(function (b) { t2 += b.blockH + layout.dims.blockGap; });
          layout.total = layout.blocks.length ? t2 - layout.dims.blockGap : 0;
          hidden += last.list.length;
        }
      }

      var d = layout.dims;

      /* ---------- 배경 ---------- */
      UI.drawPaperBackground(ctx, W, H);
      var g1 = ctx.createRadialGradient(W - 110, 20, 0, W - 110, 20, 560);
      g1.addColorStop(0, 'rgba(255,196,150,0.42)');
      g1.addColorStop(1, 'rgba(255,196,150,0)');
      ctx.fillStyle = g1; ctx.fillRect(0, 0, W, H);
      var g2 = ctx.createRadialGradient(20, H - 220, 0, 20, H - 220, 480);
      g2.addColorStop(0, 'rgba(186,224,205,0.38)');
      g2.addColorStop(1, 'rgba(186,224,205,0)');
      ctx.fillStyle = g2; ctx.fillRect(0, 0, W, H);

      // 작은 반짝이 장식
      function sparkle(cx, cy, r, alpha) {
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.fillStyle = '#E5B24C';
        ctx.beginPath();
        for (var i = 0; i < 8; i++) {
          var ang = (Math.PI / 4) * i;
          var rr = (i % 2 === 0) ? r : r * 0.32;
          ctx.lineTo(cx + Math.cos(ang) * rr, cy + Math.sin(ang) * rr);
        }
        ctx.closePath(); ctx.fill();
        ctx.restore();
      }
      sparkle(W - 120, 118, 13, 0.8);
      sparkle(W - 86, 152, 7, 0.6);
      sparkle(96, 120, 8, 0.5);

      /* ---------- 헤더 ---------- */
      // 브랜드 마크
      ctx.save();
      var bg = ctx.createLinearGradient(M, 54, M + 42, 96);
      bg.addColorStop(0, '#F4AE86'); bg.addColorStop(0.55, '#E8835F'); bg.addColorStop(1, '#D76C48');
      ctx.fillStyle = bg;
      ctx.shadowColor = 'rgba(215,108,72,0.32)'; ctx.shadowBlur = 10; ctx.shadowOffsetY = 4;
      roundRect(ctx, M, 54, 42, 42, 13); ctx.fill();
      ctx.shadowColor = 'transparent';
      ctx.strokeStyle = '#FFFDF8'; ctx.lineWidth = 2.6; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(M + 12, 70); ctx.quadraticCurveTo(M + 17, 68, M + 21, 71);
      ctx.quadraticCurveTo(M + 25, 68, M + 30, 70);
      ctx.lineTo(M + 30, 86); ctx.quadraticCurveTo(M + 25, 84, M + 21, 87);
      ctx.quadraticCurveTo(M + 17, 84, M + 12, 86); ctx.closePath(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(M + 21, 71); ctx.lineTo(M + 21, 87); ctx.stroke();
      ctx.restore();

      ctx.textBaseline = 'middle';
      ctx.textAlign = 'left';
      ctx.fillStyle = '#6B5B4E';
      ctx.font = UI.canvasFont('sans', 600, 21);
      ctx.fillText('수진님의 인생책장', M + 56, 76);

      var now = new Date();
      ctx.textAlign = 'right';
      ctx.fillStyle = '#A08F81';
      ctx.font = UI.canvasFont('sans', 500, 18);
      ctx.fillText(now.getFullYear() + '. ' + (now.getMonth() + 1) + '. ' + now.getDate() + ' 기록', W - M, 76);

      // 큰 제목
      ctx.textAlign = 'left';
      ctx.textBaseline = 'alphabetic';
      ctx.fillStyle = '#3A2E26';
      ctx.font = UI.canvasFont('display', 700, 60);
      var heading = (filter === 'all') ? '나의 인생책장' : (filter + '년의 책장');
      heading = UI.ellipsize(ctx, heading, W - M * 2);
      ctx.fillText(heading, M - 2, 188);

      var totalBooks = 0, totalFavs = 0;
      years.forEach(function (y) {
        var list = finishedByYear(books, y);
        totalBooks += list.length;
        totalFavs += list.filter(function (b) { return b.favorite; }).length;
      });
      ctx.fillStyle = '#6B5B4E';
      ctx.font = UI.canvasFont('sans', 500, 22);
      var sub = totalBooks + '권의 책을 만났어요';
      if (totalFavs) sub += '  ·  인생작 ' + totalFavs + '권';
      if (filter === 'all' && years.length > 1) sub = years[years.length - 1] + '–' + years[0] + '  ·  ' + sub;
      ctx.fillText(sub, M, 234);

      /* ---------- 책장 블록 ---------- */
      var curY = contentTop;
      layout.blocks.forEach(function (block, bi) {
        // 연도 제목
        ctx.textAlign = 'left';
        ctx.textBaseline = 'alphabetic';
        ctx.fillStyle = '#3A2E26';
        ctx.font = UI.canvasFont('display', 700, 31);
        ctx.fillText(String(block.year), M + 4, curY + 32);
        var yw = ctx.measureText(String(block.year)).width;
        ctx.fillStyle = '#A08F81';
        ctx.font = UI.canvasFont('sans', 600, 17);
        var bsub = block.list.length + '권 완독' + (block.favs.length ? '  ·  ♥ 인생작 ' + block.favs.length + '권' : '');
        ctx.fillText(bsub, M + 4 + yw + 16, curY + 31);

        var caseY = curY + d.yearHeadH;
        // 케이스
        ctx.save();
        ctx.shadowColor = 'rgba(140,100,60,0.12)';
        ctx.shadowBlur = 20; ctx.shadowOffsetY = 8;
        var cg = ctx.createLinearGradient(0, caseY, 0, caseY + block.caseH);
        cg.addColorStop(0, '#FFF9F0'); cg.addColorStop(1, '#FBF1E2');
        ctx.fillStyle = cg;
        roundRect(ctx, M, caseY, caseW, block.caseH, 24); ctx.fill();
        ctx.restore();
        ctx.save();
        ctx.strokeStyle = '#EBD8BF'; ctx.lineWidth = 1.5;
        roundRect(ctx, M, caseY, caseW, block.caseH, 24); ctx.stroke();
        ctx.restore();

        // 화분
        drawPlant(ctx, M + caseW - 62, caseY + 2, 1.05 * Math.max(0.8, Math.min(1, d.s + 0.1)));

        // 줄 그리기
        var rowY = caseY + d.casePadTop;
        block.rows.forEach(function (row, ri) {
          var baselineY = rowY + d.rowBookH;
          var x = M + d.casePadX + 6;
          row.forEach(function (it) {
            if (it.type === 'face') {
              // 표지/북스탠드 크기를 배율에 맞춰 그리기
              drawFaceScaled(ctx, it.book, x, baselineY, d, images[it.book.id]);
            } else {
              drawSpine(ctx, it.book, x, baselineY, it.w, it.h);
            }
            x += it.w + d.gap;
          });
          // 선반 판자
          ctx.save();
          var pg = ctx.createLinearGradient(0, baselineY + 2, 0, baselineY + 2 + d.plankH);
          pg.addColorStop(0, '#F3D2A4'); pg.addColorStop(0.42, '#DFB37C'); pg.addColorStop(1, '#B58753');
          ctx.fillStyle = pg;
          ctx.shadowColor = 'rgba(130,90,48,0.25)';
          ctx.shadowBlur = 10; ctx.shadowOffsetY = 5;
          roundRect(ctx, M + 14, baselineY + 2, caseW - 28, d.plankH, d.plankH / 2); ctx.fill();
          ctx.shadowColor = 'transparent';
          ctx.fillStyle = 'rgba(255,255,255,0.45)';
          roundRect(ctx, M + 30, baselineY + 2 + d.plankH * 0.26, caseW - 60, Math.max(1, d.plankH * 0.08), 1); ctx.fill();
          ctx.restore();

          rowY += d.rowBookH + d.plankH + (ri < block.rows.length - 1 ? d.rowGap : 0);
        });

        curY = caseY + block.caseH + d.blockGap;
      });

      if (!layout.blocks.length) {
        ctx.textAlign = 'center';
        ctx.fillStyle = '#A08F81';
        ctx.font = UI.canvasFont('sans', 500, 24);
        ctx.fillText('아직 책장에 꽂힌 책이 없어요.', W / 2, contentTop + 200);
      }
      if (hidden > 0) {
        ctx.textAlign = 'right';
        ctx.fillStyle = '#A08F81';
        ctx.font = UI.canvasFont('sans', 500, 17);
        ctx.fillText('외 ' + hidden + '권', W - M, contentBottom - 6);
      }

      /* ---------- 푸터 ---------- */
      ctx.save();
      ctx.strokeStyle = 'rgba(180,140,100,0.28)';
      ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(M, 1270); ctx.lineTo(W - M, 1270); ctx.stroke();
      ctx.restore();

      ctx.textAlign = 'left';
      ctx.textBaseline = 'alphabetic';
      ctx.fillStyle = '#6B5B4E';
      ctx.font = UI.canvasFont('display', 500, 21);
      ctx.fillText('책장은 조용히 쌓이고, 나는 조금씩 넓어진다.', M, 1308);

      ctx.textAlign = 'right';
      ctx.fillStyle = '#A08F81';
      ctx.font = UI.canvasFont('sans', 600, 16);
      ctx.fillText('수진님의 인생책장', W - M, 1307);

      return canvas;
    });
  }

  function drawFaceScaled(ctx, book, itemX, baselineY, d, img) {
    var s = d.s;
    var coverW = d.coverW, coverH = d.coverH;
    var coverX = itemX + Math.round((d.faceItemW - coverW) / 2);
    var coverY = baselineY - coverH - Math.round(4 * s);

    // 이젤
    ctx.save();
    ctx.fillStyle = 'rgba(223,179,124,0.6)';
    ctx.beginPath();
    ctx.moveTo(coverX + coverW / 2, coverY + coverH * 0.14);
    ctx.lineTo(coverX + coverW - 8 * s, baselineY);
    ctx.lineTo(coverX + 8 * s, baselineY);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // 그림자
    ctx.save();
    ctx.fillStyle = 'rgba(120,82,44,0.18)';
    ctx.beginPath();
    ctx.ellipse(itemX + d.faceItemW / 2, baselineY + 4, d.faceItemW * 0.46, 5.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    UI.drawCoverCanvas(ctx, book, coverX, coverY, coverW, coverH, img);

    // 받침 선반
    ctx.save();
    var g = ctx.createLinearGradient(0, baselineY - 6, 0, baselineY + 5);
    g.addColorStop(0, '#F3D2A4'); g.addColorStop(0.55, '#DFB37C'); g.addColorStop(1, '#B58753');
    ctx.fillStyle = g;
    roundRect(ctx, itemX + Math.round(2 * s), baselineY - Math.round(6 * s), Math.round(100 * s), Math.max(6, Math.round(10 * s)), 5);
    ctx.fill();
    ctx.restore();

    // 하트 배지
    var br = Math.max(7, 10 * s);
    ctx.save();
    ctx.fillStyle = '#EC7A8C';
    ctx.beginPath(); ctx.arc(coverX + 2 * s, coverY + 2 * s, br, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 ' + Math.max(9, 12 * s) + 'px "Noto Sans KR", Arial, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('♥', coverX + 2 * s, coverY + 2.5 * s);
    ctx.restore();
  }

  function onSaveImage() {
    var books = Store.getBooks();
    var years = Store.getShelfYears();
    if (!years.length) { UI.toast('먼저 완독한 책을 한 권 추가해 주세요.'); return; }
    var filter = state.filter;
    saveBtn.disabled = true;
    renderShelfImage(books, filter, state.faces).then(function (canvas) {
      var fname = '수진님의-인생책장_' + (filter === 'all' ? '전체' : filter) + '_4x5.png';
      UI.previewImage(canvas, fname, { title: '4:5 책장 이미지가 완성됐어요', alt: '수진님의 인생책장 4:5 책장 이미지' });
      saveBtn.disabled = false;
    }).catch(function (err) {
      console.error(err);
      UI.toast('이미지를 만들지 못했어요. 다시 해 볼게요.');
      saveBtn.disabled = false;
    });
  }

  document.addEventListener('DOMContentLoaded', init);
})();
