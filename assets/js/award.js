/*!
 * 수진님의 인생책장 — award.js (연간 독서 어워드 & 4:5 카드)
 * - 문학 · 비문학 · 구절 · 작가 4부문 에디토리얼 그리드 (각 책 컬러 자동 매칭)
 * - 4:5 북스타그램 카드 이미지 저장 (Canvas → PNG · 갤러리 전시 포스터 톤)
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

  function renderYears() {
    var ys = getYears();
    els.yearChips.innerHTML = ys.map(function (y) {
      var on = y === viewYear;
      return '<button type="button" class="chip' + (on ? ' is-active' : '') + '" data-year="' + y + '" role="tab" aria-selected="' + on + '">' + y + ' <small>' + Store.getAwards(y).length + '/4</small></button>';
    }).join('');
  }

  function renderGrid() {
    var html = CATS.map(function (cat, ci) {
      var data = awardData(cat.key, viewYear);
      var c = data ? C.norm(data.color) : '#DCDCD6';
      var ink = data ? C.inkFor(c) : '#9A9A96';
      var head = '<div class="aw-head">' +
        '<span class="aw-seal" aria-hidden="true">' + UI.icon(cat.icon, 14) + '</span>' +
        '<div class="aw-head-txt"><span class="aw-year">' + viewYear + ' · ' + String(ci + 1).padStart(2, '0') + ' ' + cat.en + '</span><h2 class="aw-cat">' + cat.title + '</h2></div>' +
        '<span class="aw-edit">' + (data ? '바꾸기' : '고르기') + UI.icon('chevronRight', 11) + '</span>' +
      '</div>';

      if (!data) {
        return '<article class="award-card is-empty" role="button" tabindex="0" data-cat="' + cat.key + '" style="--c:#DCDCD6;--c-ink:#9A9A96">' + head +
          '<div class="award-empty-body"><span class="award-empty-plus">' + UI.icon('plus', 16) + '</span>' +
          '<div><div class="award-empty-title">' + cat.empty + '</div><div class="award-empty-desc">' + cat.desc + '</div></div></div>' +
        '</article>';
      }

      var body = '', note = '';
      if (cat.key === 'quote') {
        body = '<div class="aw-body"><div style="min-width:0;flex:1">' +
          '<span class="aw-quote-mark" aria-hidden="true">“</span>' +
          '<div class="aw-quote-text">' + esc(data.quote.text) + '</div>' +
          '<div class="aw-quote-meta">' + esc(data.book.title) + (data.book.author ? ' · ' + esc(data.book.author) : '') +
          (data.quote.page ? ' <span>p. ' + data.quote.page + '</span>' : '') + '</div>' +
        '</div></div>';
      } else if (cat.key === 'author') {
        var ab = data.book;
        body = '<div class="aw-body"><div class="aw-cover">' + UI.coverHTML(ab, 'cover--md') + '</div>' +
          '<div class="aw-info"><div class="aw-author-big">' + esc(data.author) + '</div>' +
          '<div class="aw-author">『' + esc(ab.title) + '』의 작가</div>' +
          '<div class="aw-meta">' + (ab.rating > 0 ? UI.starsHTML(ab.rating, { small: true }) + '<span>' + ab.rating + '</span>' : '') +
          (ab.genre ? '<span>' + esc(ab.genre) + '</span>' : '') + '</div></div></div>';
        note = ab.review ? esc(ab.review) : '';
      } else {
        var b = data.book;
        var meta = [];
        if (b.genre) meta.push(esc(b.genre));
        if (b.pages) meta.push(b.pages + '쪽');
        body = '<div class="aw-body"><div class="aw-cover">' + UI.coverHTML(b, 'cover--md') + '</div>' +
          '<div class="aw-info"><div class="aw-book">' + esc(b.title) + '</div>' +
          '<div class="aw-author">' + esc(b.author || '작가 미상') + '</div>' +
          '<div class="aw-meta">' + (b.rating > 0 ? UI.starsHTML(b.rating, { small: true }) + '<span>' + b.rating + '</span>' : '') +
          (meta.length ? '<span>' + meta.join(' · ') + '</span>' : '') + '</div></div></div>';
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
            '<span class="pick-sub">' + esc(b.title) + (b.author ? ' · ' + esc(b.author) : '') + (q.page ? ' · p. ' + q.page : '') + '</span></span>' +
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
   * 4:5 어워드 카드 이미지 (1080 × 1350) — 갤러리 전시 포스터 톤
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

  function drawRatingRow(ctx, rating, x, cy, size) {
    var gap = 3, n = 5;
    var total = n * size + (n - 1) * gap;
    var i;
    for (i = 0; i < n; i++) UI.drawStarShape(ctx, x + i * (size + gap) + size / 2, cy, size / 2, 0.46, false, '#C9C9C3');
    ctx.save();
    ctx.beginPath();
    ctx.rect(x - 1, cy - size, total * (Math.max(0, Math.min(5, rating)) / 5) + 1, size * 2);
    ctx.clip();
    for (i = 0; i < n; i++) UI.drawStarShape(ctx, x + i * (size + gap) + size / 2, cy, size / 2, 0.46, true, '#A9843C');
    ctx.restore();

    var num = Number(rating).toFixed(1).replace(/\.0$/, '.0');
    ctx.save();
    ctx.font = UI.canvasFont('ui', 600, Math.round(size * 0.85));
    ctx.fillStyle = '#686866';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(num, x + total + 8, cy + 1);
    var nw = ctx.measureText(num).width;
    ctx.restore();
    return total + 8 + nw;
  }

  function renderAwardImage(year) {
    var W = 1080, H = 1350, M = 64;
    var caseW = W - M * 2;
    var cardTop = 312, cardBottom = 1214;
    var cardW = caseW / 2;
    var cardH = (cardBottom - cardTop) / 2;

    var entries = CATS.map(function (cat) { return { cat: cat, data: awardData(cat.key, year) }; });
    if (!entries.some(function (e) { return e.data; })) { UI.toast('어워드를 먼저 하나 이상 골라 주세요.'); return Promise.resolve(null); }

    var usedBooks = [];
    entries.forEach(function (e) { if (e.data && e.data.book) usedBooks.push(e.data.book); });

    return UI.canvasFontsReady().then(function () { return UI.loadBookImages(usedBooks); }).then(function (images) {
      var canvas = document.createElement('canvas');
      canvas.width = W; canvas.height = H;
      var ctx = canvas.getContext('2d');

      /* ---------- 배경 ---------- */
      UI.drawPaperBackground(ctx, W, H);

      /* ---------- 마스트헤드 ---------- */
      ctx.fillStyle = '#111111';
      ctx.fillRect(M, 54, caseW, 1.5);

      ctx.fillStyle = '#111111';
      ctx.fillRect(M, 78, 30, 30);
      ctx.save();
      ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 1.4; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      var bx = M + 7, by = 87;
      ctx.beginPath();
      ctx.moveTo(bx, by);
      ctx.quadraticCurveTo(bx + 4, by - 1.5, bx + 8, by + 1.5);
      ctx.quadraticCurveTo(bx + 12, by - 1.5, bx + 16, by);
      ctx.lineTo(bx + 16, by + 12);
      ctx.quadraticCurveTo(bx + 12, by + 10.5, bx + 8, by + 13);
      ctx.quadraticCurveTo(bx + 4, by + 10.5, bx, by + 12);
      ctx.closePath(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(bx + 8, by + 1.5); ctx.lineTo(bx + 8, by + 13); ctx.stroke();
      ctx.restore();

      ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
      ctx.fillStyle = '#111111'; ctx.font = UI.canvasFont('display', 600, 24);
      ctx.fillText(UI.ellipsize(ctx, UI.getShelfTitle(), caseW - 44 - 170), M + 44, 93);

      var now = new Date();
      ctx.textAlign = 'right'; ctx.fillStyle = '#9A9A96'; ctx.font = UI.canvasFont('ui', 400, 13);
      ctx.fillText(now.getFullYear() + '. ' + (now.getMonth() + 1) + '. ' + now.getDate() + ' 기록', W - M, 93);

      ctx.textBaseline = 'alphabetic';
      ctx.textAlign = 'left';
      ctx.fillStyle = '#9A9A96'; ctx.font = UI.canvasFont('ui', 600, 12);
      drawSpaced(ctx, 'ANNUAL READING AWARDS', M, 158, 3, 'left');

      ctx.textAlign = 'left';
      ctx.fillStyle = '#111111'; ctx.font = UI.canvasFont('display', 600, 54);
      ctx.fillText(UI.ellipsize(ctx, year + ' 독서 어워드', caseW), M - 2, 220);

      ctx.fillStyle = '#686866'; ctx.font = UI.canvasFont('ui', 400, 15.5);
      ctx.fillText('한 해 동안 마음을 울린 책과 문장들', M, 256);

      ctx.fillStyle = '#E4E4E0';
      ctx.fillRect(M, 282, caseW, 1);

      /* ---------- 4분할 그리드 ---------- */
      ctx.strokeStyle = '#DCDCD6'; ctx.lineWidth = 1;
      ctx.strokeRect(M + 0.5, cardTop + 0.5, caseW - 1, cardBottom - cardTop - 1);
      ctx.beginPath();
      ctx.moveTo(M + cardW + 0.5, cardTop); ctx.lineTo(M + cardW + 0.5, cardBottom);
      ctx.moveTo(M, cardTop + cardH + 0.5); ctx.lineTo(W - M, cardTop + cardH + 0.5);
      ctx.stroke();
      ctx.fillStyle = '#111111';
      ctx.fillRect(M, cardTop, caseW, 1);

      function drawHead(cx, cy, cat, ci, accent, ink, empty) {
        // 책등 스와치
        if (empty) {
          ctx.fillStyle = '#F6F6F4'; ctx.fillRect(cx + 24, cy + 22, 30, 42);
          ctx.strokeStyle = '#E4E4E0'; ctx.lineWidth = 1; ctx.strokeRect(cx + 24.5, cy + 22.5, 29, 41);
        } else {
          ctx.fillStyle = accent; ctx.fillRect(cx + 24, cy + 22, 30, 42);
          ctx.fillStyle = 'rgba(0,0,0,0.18)'; ctx.fillRect(cx + 24, cy + 22, 3, 42);
          ctx.fillStyle = 'rgba(255,255,255,0.10)'; ctx.fillRect(cx + 27, cy + 22, 1, 42);
        }
        ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left';
        ctx.fillStyle = '#9A9A96'; ctx.font = UI.canvasFont('ui', 600, 9.5);
        drawSpaced(ctx, year + ' · ' + String(ci + 1).padStart(2, '0') + ' ' + cat.en.toUpperCase(), cx + 66, cy + 38, 1.6, 'left');
        ctx.fillStyle = empty ? '#686866' : '#111111';
        ctx.font = UI.canvasFont('display', 600, 21);
        ctx.fillText(cat.title, cx + 66, cy + 67);
        ctx.fillStyle = '#E4E4E0';
        ctx.fillRect(cx + 24, cy + 80, cardW - 48, 1);
      }

      function drawEmptyCard(cx, cy, cat, ci) {
        drawHead(cx, cy, cat, ci, '#DCDCD6', '#9A9A96', true);
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillStyle = '#9A9A96'; ctx.font = UI.canvasFont('ui', 400, 13);
        ctx.fillText('아직 고르지 않았어요', cx + cardW / 2, cy + cardH / 2 + 30);
      }

      function drawCard(cx, cy, cat, ci, data) {
        var b = data.book;
        var c = C.norm(b.color);
        var ink = C.inkFor(c);

        drawHead(cx, cy, cat, ci, c, ink, false);

        if (cat.key === 'quote') {
          // 인용 부호
          ctx.fillStyle = c; ctx.font = '700 54px Georgia, "Times New Roman", serif';
          ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
          ctx.fillText('“', cx + 24, cy + 138);

          var qx = cx + 24, qw = cardW - 48;
          ctx.fillStyle = '#111111';
          ctx.font = UI.canvasFont('quote', 700, 19.5);
          var qLines = UI.wrapLines(ctx, data.quote.text, qw - 16, 5);
          // 왼쪽 컬러 헤어라인
          ctx.fillStyle = c; ctx.fillRect(qx, cy + 150, 2, Math.max(1, qLines.length) * 32 - 4);
          ctx.fillStyle = '#111111';
          ctx.font = UI.canvasFont('quote', 700, 19.5);
          var qy = cy + 170;
          qLines.forEach(function (line) { ctx.fillText(line, qx + 16, qy); qy += 32; });

          ctx.fillStyle = '#686866'; ctx.font = UI.canvasFont('ui', 500, 10.5);
          var qmeta = data.book.title + (data.book.author ? ' · ' + data.book.author : '') + (data.quote.page ? '  p. ' + data.quote.page : '');
          ctx.fillText(UI.ellipsize(ctx, qmeta, qw), qx, cy + cardH - 30);
        } else {
          // 표지
          UI.drawCoverCanvas(ctx, b, cx + 24, cy + 100, 104, 148, images[b.id]);

          var ix = cx + 144, iw = cardW - 144 - 24;
          var ty = cy + 122;
          if (cat.key === 'author') {
            ctx.fillStyle = '#111111'; ctx.font = UI.canvasFont('display', 600, 26);
            var aLines = UI.wrapLines(ctx, data.author, iw, 2);
            aLines.forEach(function (line) { ctx.fillText(line, ix, ty); ty += 33; });
            ctx.fillStyle = '#686866'; ctx.font = UI.canvasFont('ui', 400, 11.5);
            ctx.fillText(UI.ellipsize(ctx, '『' + b.title + '』의 작가', iw), ix, ty + 4);
            ty += 30;
          } else {
            ctx.fillStyle = '#111111'; ctx.font = UI.canvasFont('display', 600, 22);
            var tLines = UI.wrapLines(ctx, b.title, iw, 2);
            tLines.forEach(function (line) { ctx.fillText(line, ix, ty); ty += 29; });
            ctx.fillStyle = '#686866'; ctx.font = UI.canvasFont('ui', 400, 11.5);
            ctx.fillText(UI.ellipsize(ctx, b.author || '작가 미상', iw), ix, ty + 3);
            ty += 26;
          }

          // 별점 + 장르
          var metaY = ty + 22;
          var used = 0;
          if (b.rating > 0) used = drawRatingRow(ctx, b.rating, ix, metaY, 13);
          var metaTxt = [];
          if (b.genre) metaTxt.push(b.genre);
          if (b.pages) metaTxt.push(b.pages + '쪽');
          if (metaTxt.length) {
            ctx.fillStyle = '#9A9A96'; ctx.font = UI.canvasFont('ui', 400, 10.5);
            ctx.textBaseline = 'middle';
            var mt = UI.ellipsize(ctx, metaTxt.join(' · '), Math.max(40, iw - used - (used ? 12 : 0)));
            ctx.fillText(mt, ix + used + (used ? 12 : 0), metaY + 1);
            ctx.textBaseline = 'alphabetic';
          }

          // 한줄평
          if (b.review) {
            var nx = cx + 24, nw = cardW - 48;
            ctx.fillStyle = c; ctx.fillRect(nx, cy + cardH - 92, 2, 60);
            ctx.fillStyle = '#686866'; ctx.font = UI.canvasFont('body', 400, 13.5);
            var nLines = UI.wrapLines(ctx, '“' + b.review + '”', nw - 16, 2);
            var ny = cy + cardH - 74;
            nLines.forEach(function (line) { ctx.fillText(line, nx + 16, ny); ny += 22; });
          }
        }
      }

      entries.forEach(function (e, i) {
        var col = i % 2, row = Math.floor(i / 2);
        var cx = M + col * cardW;
        var cy = cardTop + row * cardH;
        if (e.data) drawCard(cx, cy, e.cat, i, e.data);
        else drawEmptyCard(cx, cy, e.cat, i);
      });

      /* ---------- 푸터 ---------- */
      ctx.fillStyle = '#111111';
      ctx.fillRect(M, 1262, caseW, 1);

      var finishedCount = Store.getBooks().filter(function (b) {
        return b.status === 'finished' && b.finishDate && Number(b.finishDate.slice(0, 4)) === year;
      }).length;
      ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
      ctx.fillStyle = '#686866'; ctx.font = UI.canvasFont('ui', 400, 14);
      ctx.fillText('한 해 동안 ' + finishedCount + '권의 책을 만났어요  ·  ' + now.getFullYear() + '. ' + (now.getMonth() + 1) + '. ' + now.getDate() + ' 기록', M, 1298);
      ctx.textAlign = 'right'; ctx.fillStyle = '#9A9A96'; ctx.font = UI.canvasFont('ui', 500, 10.5);
      drawSpaced(ctx, UI.ellipsize(ctx, UI.getShelfTitle(), 400), W - M, 1296, 1.6, 'right');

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
