/*!
 * 수진님의 인생책장 — award.js (연간 독서 어워드 & 4:5 카드)
 * - 문학 · 비문학 · 구절 · 작가 4열 오픈 갤러리 (테두리 박스·배지 없음 · 열마다 1px 헤어라인)
 * - 4:5 이미지 저장 (Canvas → PNG · 순백 4열 잡지 포스터)
 */
(function () {
  'use strict';
  var UI = window.BookshelfUI;
  var Store = window.BookshelfStore;
  var C = UI.Color;
  var esc = UI.escape;

  var CATS = [
    { key: 'fiction',    en: 'Fiction',    title: '올해의 문학',   short: '문학',   icon: 'book',  empty: '문학 부문 수상작을 골라 주세요',   desc: '올해 가장 마음을 울린 문학책' },
    { key: 'nonfiction', en: 'Nonfiction', title: '올해의 비문학', short: '비문학', icon: 'hash',  empty: '비문학 부문 수상작을 골라 주세요', desc: '올해 가장 단단하게 남은 비문학책' },
    { key: 'quote',      en: 'Quote',      title: '올해의 구절',   short: '구절',   icon: 'quote', empty: '올해의 구절을 골라 주세요',          desc: '오래 곁에 두고 싶은 한 문장' },
    { key: 'author',     en: 'Author',     title: '올해의 작가',   short: '작가',   icon: 'pen',   empty: '올해의 작가를 골라 주세요',          desc: '올해 나를 가장 크게 흔든 작가' }
  ];

  var els = {};
  var viewYear = null;

  function getYears() {
    var ys = Store.getYears();
    var cur = new Date().getFullYear();
    if (!ys.length) return [cur];
    return ys;
  }

  function ensureYear() {
    var ys = getYears();
    if (viewYear === null || ys.indexOf(viewYear) === -1) {
      var cur = new Date().getFullYear();
      viewYear = ys.indexOf(cur) !== -1 ? cur : ys[0];
    }
  }

  function awardData(catKey, year) {
    var aw = Store.getAward(year, catKey);
    if (!aw) return null;
    if (catKey === 'quote') {
      var q = Store.getQuote(aw.quoteId);
      if (!q) return null;
      var qb = Store.getBook(q.bookId) || { title: '알 수 없는 책', author: '', color: '#3A3835' };
      return { quote: q, book: qb, color: qb.color };
    }
    var b = Store.getBook(aw.bookId);
    if (!b) return null;
    if (catKey === 'author') return { book: b, author: b.author || '작가 미상', color: b.color };
    return { book: b, color: b.color };
  }

  /* 한 작가의 책 목록 (대표 책 먼저, 나머지는 최근 완독순) */
  function authorBooks(book, authorName) {
    var all = Store.getBooks().filter(function (x) {
      return ((x.author || '').trim() || '작가 미상') === authorName;
    });
    var others = all.filter(function (x) { return x.id !== book.id; });
    others.sort(function (a, b) {
      return String(b.finishDate || '').localeCompare(String(a.finishDate || '')) || String(a.title).localeCompare(String(b.title), 'ko');
    });
    return [book].concat(others);
  }

  function renderYears() {
    var ys = getYears();
    els.yearChips.innerHTML = ys.map(function (y) {
      var on = y === viewYear;
      return '<button type="button" class="chip' + (on ? ' is-active' : '') + '" data-year="' + y + '" role="tab" aria-selected="' + on + '">' + y + ' <small>' + Store.getAwards(y).length + '/4</small></button>';
    }).join('');
  }

  function renderGrid() {
    var titleEl = document.getElementById('awardTitle');
    if (titleEl) titleEl.textContent = viewYear + ' awards';

    var html = CATS.map(function (cat) {
      var data = awardData(cat.key, viewYear);
      var c = data ? C.norm(data.color) : '#DCDCD6';
      var ink = data ? C.inkFor(c) : '#9A9A96';
      var head = '<div class="aw-head">' +
        '<h2 class="aw-cat">' + cat.title + '</h2>' +
        '<span class="aw-caret" aria-hidden="true">' + UI.icon('chevronDown', 10) + '</span>' +
      '</div>';

      if (!data) {
        return '<article class="award-card is-empty" role="button" tabindex="0" data-cat="' + cat.key + '" style="--c:#DCDCD6;--c-ink:#9A9A96" aria-label="' + cat.title + '. ' + cat.desc + '. 눌러서 고르기">' + head +
          '<div class="aw-body aw-body--empty">' +
            '<span class="aw-empty-plus" aria-hidden="true">' + UI.icon('plus', 20) + '</span>' +
            '<span class="aw-empty-title">수상작을 골라 주세요</span>' +
            '<span class="aw-empty-desc">' + cat.desc + '</span>' +
          '</div>' +
        '</article>';
      }

      var body = '', note = '';
      if (cat.key === 'quote') {
        body = '<div class="aw-body aw-body--quote">' +
          '<blockquote class="aw-quote-text">' + esc(data.quote.text) + '</blockquote>' +
          '<div class="aw-quote-meta"><b>' + esc(data.book.title) + '</b>' +
            (data.book.author ? ' · ' + esc(data.book.author) : '') +
            (UI.quotePageLabel(data.quote.page) ? ' <span>' + esc(UI.quotePageLabel(data.quote.page)) + '</span>' : '') +
          '</div>' +
        '</div>';
        note = data.book.review ? esc(data.book.review) : '';
      } else if (cat.key === 'author') {
        var ab = data.book;
        var mini = authorBooks(ab, data.author).slice(0, 4);
        body = '<div class="aw-body aw-body--author">' +
          '<div class="aw-author-name">' + esc(data.author) + '</div>' +
          '<span class="aw-author-rule" aria-hidden="true"></span>' +
          '<div class="aw-author-sub">『' + esc(ab.title) + '』의 작가</div>' +
          (mini.length > 1 ? '<div class="aw-author-covers">' + mini.map(function (x) { return UI.coverHTML(x, 'cover--aw-mini'); }).join('') + '</div>' : '') +
        '</div>';
        note = ab.review ? esc(ab.review) : '';
      } else {
        var b = data.book;
        var meta = [];
        if (b.genre) meta.push(esc(b.genre));
        if (b.pages) meta.push(b.pages + '쪽');
        body = '<div class="aw-body">' +
          '<div class="aw-cover">' + UI.coverHTML(b, 'cover--aw') + '</div>' +
          '<div class="aw-book">' + esc(b.title) + '</div>' +
          '<div class="aw-author">' + esc(b.author || '작가 미상') + '</div>' +
          (meta.length ? '<div class="aw-meta">' + meta.join(' · ') + '</div>' : '') +
        '</div>';
        note = b.review ? esc(b.review) : '';
      }

      return '<article class="award-card" role="button" tabindex="0" data-cat="' + cat.key + '" style="--c:' + c + ';--c-ink:' + ink + '" aria-label="' + cat.title + '. ' + cat.desc + '. 눌러서 바꾸기">' +
        head + body + (note ? '<p class="aw-note">“' + note + '”</p>' : '') +
      '</article>';
    }).join('');
    els.grid.innerHTML = html;
  }

  /* ---------- 후보 목록 ---------- */
  function bookPool(year) {
    var books = Store.getBooks();
    var finished = books.filter(function (b) { return b.status === 'finished'; });
    var yearBooks = finished.filter(function (b) { return b.finishDate && Number(b.finishDate.slice(0, 4)) === year; });
    var pool = yearBooks.length ? yearBooks : finished;
    if (!pool.length) pool = books.filter(function (b) { return b.status !== 'planned'; });
    if (!pool.length) pool = books;
    return pool.slice().sort(function (a, b) {
      return String(b.finishDate || '').localeCompare(String(a.finishDate || '')) || String(a.title).localeCompare(String(b.title), 'ko');
    });
  }

  function openPicker(cat) {
    var year = viewYear;
    var current = Store.getAward(year, cat.key);
    var items = [];
    var note = '';

    if (cat.key === 'quote') {
      var qs = Store.getQuotes();
      qs.forEach(function (q) {
        var b = Store.getBook(q.bookId);
        if (!b) return;
        items.push({
          id: q.id, ref: { quoteId: q.id }, color: b.color,
          selected: !!(current && current.quoteId === q.id),
          html: '<span class="pick-swatch" style="--pc:' + C.norm(b.color) + '" aria-hidden="true"></span>' +
            '<span class="pick-words"><span class="pick-quote">' + esc(q.text) + '</span>' +
            '<span class="pick-sub">' + esc(b.title) + (b.author ? ' · ' + esc(b.author) : '') + (UI.quotePageLabel(q.page) ? ' · ' + esc(UI.quotePageLabel(q.page)) : '') + '</span></span>' +
            '<span class="pick-check" aria-hidden="true">' + UI.icon('check', 13) + '</span>'
        });
      });
    } else if (cat.key === 'author') {
      var byAuthor = {};
      bookPool(year).forEach(function (b) {
        var name = (b.author || '').trim() || '작가 미상';
        if (!byAuthor[name]) byAuthor[name] = { author: name, books: [] };
        byAuthor[name].books.push(b);
      });
      var curAuthor = current ? ((Store.getBook(current.bookId) || {}).author || '작가 미상').trim() || '작가 미상' : null;
      Object.keys(byAuthor).forEach(function (name) {
        var g = byAuthor[name];
        var b = g.books[0];
        items.push({
          id: name, ref: { bookId: b.id }, color: b.color, selected: curAuthor === name,
          html: '<span class="pick-swatch" style="--pc:' + C.norm(b.color) + '" aria-hidden="true"></span>' +
            '<span class="pick-words"><span class="pick-title">' + esc(name) + '</span>' +
            '<span class="pick-sub">『' + esc(b.title) + '』' + (g.books.length > 1 ? ' 외 ' + (g.books.length - 1) + '권' : '') + '</span></span>' +
            '<span class="pick-check" aria-hidden="true">' + UI.icon('check', 13) + '</span>'
        });
      });
    } else {
      var pool = bookPool(year);
      if (cat.key === 'nonfiction') {
        pool.sort(function (a, b) {
          return (Store.isNonfiction(b.genre) ? 1 : 0) - (Store.isNonfiction(a.genre) ? 1 : 0) || 0;
        });
      }
      var curBookId = current ? current.bookId : null;
      pool.forEach(function (b) {
        var sub = [];
        if (b.author) sub.push(esc(b.author));
        if (b.genre) sub.push(esc(b.genre));
        if (b.rating > 0) sub.push('별점 ' + b.rating);
        items.push({
          id: b.id, ref: { bookId: b.id }, color: b.color, selected: curBookId === b.id,
          html: '<span class="pick-swatch" style="--pc:' + C.norm(b.color) + '" aria-hidden="true"></span>' +
            '<span class="pick-words"><span class="pick-title">' + esc(b.title) + '</span>' +
            '<span class="pick-sub">' + sub.join(' · ') + '</span></span>' +
            '<span class="pick-check" aria-hidden="true">' + UI.icon('check', 13) + '</span>'
        });
      });
      note = '완독한 책을 먼저 보여 드립니다. 장르 구분 없이 마음에 드는 책을 골라도 됩니다.';
    }

    var listHtml;
    if (!items.length) {
      listHtml = '<div class="pick-empty">' +
        (cat.key === 'quote' ? '아직 저장한 구절이 없어요. ‘단독 인용’ 위젯이나 메인 패널에서 문장을 먼저 남겨 주세요.' : '아직 고를 수 있는 책이 없어요. 먼저 책을 한 권 추가해 주세요.') +
      '</div>';
    } else {
      listHtml = (note ? '<p class="field-hint" style="margin:0 2px 10px">' + note + '</p>' : '') +
        '<div class="pick-list">' + items.map(function (it, i) {
          return '<button type="button" class="pick-item' + (it.selected ? ' is-selected' : '') + '" data-idx="' + i + '">' + it.html + '</button>';
        }).join('') + '</div>';
    }

    var footer = function (handle) {
      var wrap = document.createElement('div');
      wrap.className = 'modal-foot-actions';
      if (current) {
        var clear = document.createElement('button');
        clear.type = 'button'; clear.className = 'btn btn-ghost btn-danger-text';
        clear.innerHTML = UI.icon('trash', 14) + '<span>선택 해제</span>';
        clear.style.marginRight = 'auto';
        wrap.appendChild(clear);
        clear.addEventListener('click', function () {
          Store.clearAward(year, cat.key);
          UI.toast(cat.title + ' 선택을 해제했어요.');
          handle.close('action');
        });
      }
      var close = document.createElement('button');
      close.type = 'button'; close.className = 'btn'; close.textContent = '닫기';
      wrap.appendChild(close);
      close.addEventListener('click', function () { handle.close('dismiss'); });
      return wrap;
    };

    var modal = UI.openModal({
      title: cat.title + ' · ' + year,
      body: '<div class="pick-wrap">' + listHtml + '</div>',
      footer: footer,
      className: 'modal--picker'
    });

    modal.body.addEventListener('click', function (e) {
      var btn = e.target.closest('.pick-item');
      if (!btn) return;
      var it = items[Number(btn.dataset.idx)];
      if (!it) return;
      var saved = Store.setAward(year, cat.key, it.ref);
      if (saved) {
        var who = cat.key === 'quote' ? '구절' : (cat.key === 'author' ? it.id : (Store.getBook(it.ref.bookId) || {}).title || '책');
        UI.toast(year + ' ' + cat.title + ' — 「' + who + '」');
      }
      modal.close('action');
    });
  }

  function renderAll() {
    ensureYear();
    renderYears();
    renderGrid();
  }

  /* ============================================================
   * 4:5 어워드 포스터 (1080 × 1350) — 순백 4열 미니멀 에디토리얼
   * ============================================================ */
  function drawSpaced(ctx, text, x, y, spacing, align) {
    var chars = Array.from(String(text || ''));
    var widths = chars.map(function (c) { return ctx.measureText(c).width; });
    var total = widths.reduce(function (a, b) { return a + b; }, 0) + spacing * Math.max(0, chars.length - 1);
    var cx = align === 'right' ? x - total : (align === 'center' ? x - total / 2 : x);
    ctx.save();
    ctx.textAlign = 'left';
    for (var i = 0; i < chars.length; i++) {
      ctx.fillText(chars[i], cx, y);
      cx += widths[i] + spacing;
    }
    ctx.restore();
    return total;
  }

  function renderAwardImage(year) {
    var W = 1080, H = 1350, M = 60;
    var innerW = W - M * 2;
    var gap = 26;
    var colW = (innerW - gap * 3) / 4;
    var topY = 312, bottomY = 1094;

    var entries = CATS.map(function (cat) { return { cat: cat, data: awardData(cat.key, year) }; });
    if (!entries.some(function (e) { return e.data; })) { UI.toast('어워드를 먼저 하나 이상 골라 주세요.'); return Promise.resolve(null); }

    var usedBooks = [];
    entries.forEach(function (e) {
      if (!e.data) return;
      usedBooks.push(e.data.book);
      if (e.cat.key === 'author') {
        authorBooks(e.data.book, e.data.author).slice(0, 4).forEach(function (b) { usedBooks.push(b); });
      }
    });

    return UI.canvasFontsReady().then(function () { return UI.loadBookImages(usedBooks); }).then(function (images) {
      var canvas = document.createElement('canvas');
      canvas.width = W; canvas.height = H;
      var ctx = canvas.getContext('2d');

      /* ---------- 순백 배경 ---------- */
      UI.drawPaperBackground(ctx, W, H);

      var now = new Date();
      var dateStr = now.getFullYear() + '. ' + (now.getMonth() + 1) + '. ' + now.getDate();

      /* ---------- 머리말 ---------- */
      ctx.textBaseline = 'alphabetic';
      ctx.textAlign = 'left';
      ctx.fillStyle = '#111111';
      ctx.font = UI.canvasFont('display', 600, 68);
      ctx.fillText(year + ' awards', M - 3, 156);

      ctx.textAlign = 'right';
      ctx.fillStyle = '#9A9A96';
      ctx.font = UI.canvasFont('ui', 400, 16);
      ctx.fillText(dateStr + ' 기록', W - M, 154);

      ctx.textAlign = 'left';
      ctx.fillStyle = '#9A9A96';
      ctx.font = UI.canvasFont('ui', 400, 18);
      ctx.fillText('한 해 동안 마음을 울린 책과 문장들', M, 204);

      function drawHLine(x, y, w, color) { ctx.fillStyle = color; ctx.fillRect(x, y, w, 1); }

      function drawCoverIn(b, cx, top, maxW, maxH) {
        var img = images[b.id];
        if (img && img.naturalWidth > 0) {
          var ar = img.naturalWidth / img.naturalHeight;
          var dw = maxW, dh = maxW / ar;
          if (dh > maxH) { dh = maxH; dw = maxH * ar; }
          var dx = cx - dw / 2, dy = top + (maxH - dh) / 2;
          ctx.save();
          ctx.shadowColor = 'rgba(17,17,17,0.16)';
          ctx.shadowBlur = 18;
          ctx.shadowOffsetY = 8;
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(dx, dy, dw, dh);
          ctx.restore();
          try { ctx.drawImage(img, dx, dy, dw, dh); } catch (e) {}
          ctx.save();
          ctx.strokeStyle = 'rgba(17,17,17,0.08)';
          ctx.lineWidth = 1;
          ctx.strokeRect(dx + 0.5, dy + 0.5, Math.max(0, dw - 1), Math.max(0, dh - 1));
          ctx.restore();
        } else {
          var w = 164, h = 238;
          if (w > maxW) { w = maxW; h = w * 1.45; }
          if (h > maxH) { h = maxH; w = h / 1.45; }
          var x = cx - w / 2, y = top + (maxH - h) / 2;
          UI.drawCoverCanvas(ctx, b, x, y, w, h, null);
        }
      }

      function drawNote(text, x, w) {
        if (!text) return;
        ctx.save();
        ctx.font = UI.canvasFont('body', 400, 19);
        ctx.fillStyle = '#686866';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'alphabetic';
        var lines = UI.wrapLines(ctx, '“' + text + '”', w, 3);
        var lh = 32;
        var startY = (bottomY - 28) - (lines.length - 1) * lh;
        lines.forEach(function (line, i) { ctx.fillText(line, x, startY + i * lh); });
        ctx.restore();
      }

      entries.forEach(function (e, i) {
        var x = M + i * (colW + gap);
        var cx = x + colW / 2;
        var cat = e.cat, data = e.data;

        drawHLine(x, topY, colW, '#C9C9C3');
        drawHLine(x, bottomY, colW, '#C9C9C3');

        /* 열 제목 — 가운데 정렬 */
        ctx.textAlign = 'center';
        ctx.textBaseline = 'alphabetic';
        ctx.fillStyle = '#111111';
        ctx.font = UI.canvasFont('ui', 600, 21);
        ctx.fillText(cat.title, cx, topY + 48);

        if (!data) {
          ctx.fillStyle = '#9A9A96';
          ctx.font = UI.canvasFont('ui', 400, 18);
          ctx.textAlign = 'center';
          ctx.fillText('아직 고르지 않았어요', cx, topY + 258);
          return;
        }

        var b = data.book;

        if (cat.key === 'quote') {
          var qx = x + 10, qtx = qx + 17, qw = colW - 29;
          ctx.font = UI.canvasFont('quote', 500, 22);
          var qLines = UI.wrapLines(ctx, data.quote.text, qw, 7);
          var qTop = topY + 94;
          var qlh = 36;
          ctx.fillStyle = '#111111';
          ctx.fillRect(qx, qTop - 22, 1.5, (Math.max(1, qLines.length) - 1) * qlh + 34);
          ctx.fillStyle = '#111111';
          ctx.textAlign = 'left';
          qLines.forEach(function (line, li) { ctx.fillText(line, qtx, qTop + li * qlh); });
          var metaY = qTop + (qLines.length - 1) * qlh + 44;
          ctx.font = UI.canvasFont('ui', 500, 15);
          ctx.fillStyle = '#686866';
          var metaTxt = data.book.title + (data.book.author ? ' · ' + data.book.author : '') + (UI.quotePageLabel(data.quote.page) ? '   ' + UI.quotePageLabel(data.quote.page) : '');
          ctx.fillText(UI.ellipsize(ctx, metaTxt, colW - 8), qx, metaY);
          drawNote(b.review, x + 2, colW - 4);
        } else if (cat.key === 'author') {
          ctx.fillStyle = '#111111';
          ctx.font = UI.canvasFont('display', 600, 42);
          var nLines = UI.wrapLines(ctx, data.author, colW - 10, 2);
          var ny = topY + 122;
          ctx.textAlign = 'center';
          nLines.forEach(function (line, li) { ctx.fillText(line, cx, ny + li * 50); });
          var after = ny + (nLines.length - 1) * 50;
          drawHLine(cx - 15, after + 22, 30, '#C9C9C3');
          ctx.fillStyle = '#686866';
          ctx.font = UI.canvasFont('ui', 400, 16);
          ctx.textAlign = 'center';
          ctx.fillText(UI.ellipsize(ctx, '『' + b.title + '』의 작가', colW - 8), cx, after + 56);

          var bs = authorBooks(b, data.author).slice(0, 4);
          if (bs.length > 1) {
            var mw = 42, mh = 60, mgap = 8;
            var total = bs.length * mw + (bs.length - 1) * mgap;
            var mx = cx - total / 2;
            var mtop = after + 84;
            bs.forEach(function (mb, mi) { drawCoverIn(mb, mx + mi * (mw + mgap) + mw / 2, mtop, mw, mh); });
          }
          drawNote(b.review, x + 2, colW - 4);
        } else {
          drawCoverIn(b, cx, topY + 82, 174, 254);
          var titleTop = topY + 398;
          ctx.fillStyle = '#111111';
          ctx.font = UI.canvasFont('display', 600, 27);
          ctx.textAlign = 'center';
          var tLines = UI.wrapLines(ctx, b.title, colW - 8, 2);
          tLines.forEach(function (line, li) { ctx.fillText(line, cx, titleTop + li * 36); });
          ctx.fillStyle = '#686866';
          ctx.font = UI.canvasFont('ui', 400, 17);
          ctx.textAlign = 'center';
          ctx.fillText(UI.ellipsize(ctx, b.author || '작가 미상', colW - 10), cx, titleTop + 66);
          var metaArr = [];
          if (b.genre) metaArr.push(b.genre);
          if (b.pages) metaArr.push(b.pages + '쪽');
          if (metaArr.length) {
            ctx.fillStyle = '#9A9A96';
            ctx.font = UI.canvasFont('ui', 400, 15);
            ctx.fillText(UI.ellipsize(ctx, metaArr.join(' · '), colW - 10), cx, titleTop + 94);
          }
          drawNote(b.review, x + 2, colW - 4);
        }
      });

      /* ---------- 푸터 ---------- */
      var finishedCount = Store.getBooks().filter(function (b) {
        return b.status === 'finished' && b.finishDate && Number(b.finishDate.slice(0, 4)) === year;
      }).length;
      ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
      ctx.fillStyle = '#686866'; ctx.font = UI.canvasFont('ui', 400, 15);
      ctx.fillText('한 해 동안 ' + finishedCount + '권의 책을 만났어요  ·  ' + dateStr + ' 기록', M, bottomY + 96);
      ctx.textAlign = 'right'; ctx.fillStyle = '#9A9A96'; ctx.font = UI.canvasFont('ui', 500, 12);
      drawSpaced(ctx, UI.ellipsize(ctx, UI.getShelfTitle(), 380), W - M, bottomY + 96, 1.6, 'right');

      return canvas;
    });
  }

  function onSave() {
    if (!Store.getAwards(viewYear).length) { UI.toast('어워드를 먼저 하나 이상 골라 주세요.'); return; }
    els.saveBtn.disabled = true;
    var year = viewYear;
    renderAwardImage(year).then(function (canvas) {
      els.saveBtn.disabled = false;
      if (!canvas) return;
      UI.previewImage(canvas, UI.getShelfTitle().replace(/\s+/g, '-') + '_' + year + '_독서어워드_4x5.png', {
        title: year + ' 독서 어워드 4:5 카드가 완성됐어요',
        alt: year + ' 독서 어워드 4:5 이미지'
      });
    }).catch(function (err) {
      console.error(err);
      els.saveBtn.disabled = false;
      UI.toast('카드를 만들지 못했어요. 다시 해 볼게요.');
    });
  }

  function init() {
    els.yearChips = document.getElementById('awardYears');
    els.grid = document.getElementById('awardGrid');
    els.saveBtn = document.getElementById('saveAwardBtn');
    if (!els.grid) return;

    els.yearChips.addEventListener('click', function (e) {
      var chip = e.target.closest('[data-year]');
      if (!chip) return;
      viewYear = Number(chip.dataset.year);
      renderAll();
    });
    els.grid.addEventListener('click', function (e) {
      var card = e.target.closest('.award-card');
      if (!card) return;
      var cat = CATS.filter(function (c) { return c.key === card.dataset.cat; })[0];
      if (cat) openPicker(cat);
    });
    els.grid.addEventListener('keydown', function (e) {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      var card = e.target.closest('.award-card');
      if (!card) return;
      e.preventDefault();
      var cat = CATS.filter(function (c) { return c.key === card.dataset.cat; })[0];
      if (cat) openPicker(cat);
    });
    els.saveBtn.addEventListener('click', onSave);

    Store.init().then(function () { renderAll(); });
    Store.subscribe(function () { renderAll(); });
  }

  document.addEventListener('DOMContentLoaded', init);
})();
