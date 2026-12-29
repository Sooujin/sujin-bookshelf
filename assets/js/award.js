/*!
 * 수진님의 인생책장 — award.js (연간 독서 어워드 & 4:5 SNS 카드)
 * - 문학 · 비문학 · 구절 · 작가 4부문 선택 카드 (각 책 컬러 자동 매칭)
 * - 4:5 북스타그램 카드 이미지 저장 (Canvas → PNG)
 */
(function () {
  'use strict';
  var UI = window.BookshelfUI;
  var Store = window.BookshelfStore;
  var C = UI.Color;
  var esc = UI.escape;

  var CATS = [
    { key: 'fiction',    title: '올해의 문학',   short: '문학',   icon: 'book',  empty: '문학 부문 수상작을 골라 주세요',   desc: '올해 가장 마음을 울린 문학책' },
    { key: 'nonfiction', title: '올해의 비문학', short: '비문학', icon: 'star',  empty: '비문학 부문 수상작을 골라 주세요', desc: '올해 가장 단단하게 남은 비문학책' },
    { key: 'quote',      title: '올해의 구절',   short: '구절',   icon: 'quote', empty: '올해의 구절을 골라 주세요',          desc: '오래 곁에 두고 싶은 한 문장' },
    { key: 'author',     title: '올해의 작가',   short: '작가',   icon: 'pen',   empty: '올해의 작가를 골라 주세요',          desc: '올해 나를 가장 크게 흔든 작가' }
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
      var qb = Store.getBook(q.bookId) || { title: '알 수 없는 책', author: '', color: '#E8835F' };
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
    var html = CATS.map(function (cat) {
      var data = awardData(cat.key, viewYear);
      var c = data ? C.norm(data.color) : '#D9C3AA';
      var ink = C.inkFor(c);
      var deep = C.mix(c, '#3A2E26', 0.35);
      var head = '<div class="aw-head">' +
        '<span class="aw-seal" aria-hidden="true">' + UI.icon(cat.icon, 20) + '</span>' +
        '<div class="aw-head-txt"><span class="aw-year">' + viewYear + ' · ' + cat.short + '</span><h2 class="aw-cat">' + cat.title + '</h2></div>' +
        '<span class="aw-edit">' + (data ? '바꾸기' : '고르기') + UI.icon('chevronRight', 13) + '</span>' +
      '</div>';

      if (!data) {
        return '<article class="award-card is-empty" role="button" tabindex="0" data-cat="' + cat.key + '" style="--c:#D9C3AA;--c-ink:#6b5b4e">' + head +
          '<div class="award-empty-body"><span class="award-empty-plus">' + UI.icon('plus', 18) + '</span>' +
          '<div><div class="award-empty-title">' + cat.empty + '</div><div class="award-empty-desc">' + cat.desc + '</div></div></div>' +
        '</article>';
      }

      var body = '', note = '';
      if (cat.key === 'quote') {
        body = '<div class="aw-body"><div style="min-width:0;flex:1">' +
          '<span class="aw-quote-mark" aria-hidden="true">“</span>' +
          '<div class="aw-quote-text">' + esc(data.quote.text) + '</div>' +
          '<div class="aw-quote-meta">' + esc(data.book.title) + (data.book.author ? ' · ' + esc(data.book.author) : '') +
          (data.quote.page ? ' <span>p.' + data.quote.page + '</span>' : '') + '</div>' +
        '</div></div>';
      } else if (cat.key === 'author') {
        var ab = data.book;
        body = '<div class="aw-body"><div class="aw-cover">' + UI.coverHTML(ab, 'cover--md') + '</div>' +
          '<div class="aw-info"><div class="aw-author-big">' + esc(data.author) + '</div>' +
          '<div class="aw-author">『' + esc(ab.title) + '』의 작가</div>' +
          '<div class="aw-meta">' + (ab.rating > 0 ? UI.starsHTML(ab.rating, { small: true }) + '<span>' + ab.rating + '</span>' : '') +
          (ab.genre ? '<span>' + esc(ab.genre) + '</span>' : '') + '</div></div></div>';
        note = ab.review ? '“' + esc(ab.review) + '”' : '';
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
        note = b.review ? '“' + esc(b.review) + '”' : '';
      }

      return '<article class="award-card" role="button" tabindex="0" data-cat="' + cat.key + '" style="--c:' + c + ';--c-ink:' + ink + ';--c-deep:' + deep + '" aria-label="' + cat.title + '. ' + cat.desc + '. 눌러서 바꾸기">' +
        head + body + (note ? '<p class="aw-note">' + note + '</p>' : '') +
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
            '<span class="pick-sub">' + esc(b.title) + (b.author ? ' · ' + esc(b.author) : '') + (q.page ? ' · p.' + q.page : '') + '</span></span>' +
            '<span class="pick-check" aria-hidden="true">' + UI.icon('check', 14) + '</span>'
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
            '<span class="pick-check" aria-hidden="true">' + UI.icon('check', 14) + '</span>'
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
        if (b.rating > 0) sub.push('★ ' + b.rating);
        items.push({
          id: b.id, ref: { bookId: b.id }, color: b.color, selected: curBookId === b.id,
          html: '<span class="pick-swatch" style="--pc:' + C.norm(b.color) + '" aria-hidden="true"></span>' +
            '<span class="pick-words"><span class="pick-title">' + esc(b.title) + '</span>' +
            '<span class="pick-sub">' + sub.join(' · ') + '</span></span>' +
            '<span class="pick-check" aria-hidden="true">' + UI.icon('check', 14) + '</span>'
        });
      });
      note = '완독한 책을 먼저 보여 드려요. 장르 구분 없이 마음에 드는 책을 골라도 돼요.';
    }

    var listHtml;
    if (!items.length) {
      listHtml = '<div class="pick-empty">' +
        (cat.key === 'quote' ? '아직 저장한 구절이 없어요. ‘단독 인용’ 위젯이나 메인 패널에서 문장을 먼저 남겨 주세요.' : '아직 고를 수 있는 책이 없어요. 먼저 책을 한 권 추가해 주세요.') +
      '</div>';
    } else {
      listHtml = (note ? '<p class="field-hint" style="margin:0 2px 8px">' + note + '</p>' : '') +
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
        clear.innerHTML = UI.icon('trash', 15) + '<span>선택 해제</span>';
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
   * 4:5 어워드 카드 이미지 (1080 × 1350)
   * ============================================================ */
  function starPath(ctx, cx, cy, r, inner) {
    ctx.beginPath();
    for (var i = 0; i < 10; i++) {
      var ang = -Math.PI / 2 + i * Math.PI / 5;
      var rr = (i % 2 === 0) ? r : r * inner;
      var px = cx + Math.cos(ang) * rr, py = cy + Math.sin(ang) * rr;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
  }

  function drawStarsText(ctx, rating, x, y, size) {
    size = size || 18;
    ctx.save();
    ctx.font = '700 ' + size + 'px Arial, "Noto Sans KR", sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    var w = ctx.measureText('★★★★★').width;
    ctx.fillStyle = '#E6D5C0';
    ctx.fillText('★★★★★', x, y);
    ctx.beginPath(); ctx.rect(x, y - size * 1.25, w * rating / 5, size * 1.7); ctx.clip();
    ctx.fillStyle = '#E5B24C';
    ctx.fillText('★★★★★', x, y);
    ctx.restore();
    return w;
  }

  function renderAwardImage(year) {
    var W = 1080, H = 1350, M = 70;
    var GAP = 24;
    var cardTop = 268, cardBottom = 1212;
    var cardW = (W - M * 2 - GAP) / 2;
    var cardH = (cardBottom - cardTop - GAP) / 2;

    var entries = CATS.map(function (cat) { return { cat: cat, data: awardData(cat.key, year) }; });
    if (!entries.some(function (e) { return e.data; })) { UI.toast('어워드를 먼저 하나 이상 골라 주세요.'); return Promise.resolve(null); }

    var usedBooks = [];
    entries.forEach(function (e) { if (e.data && e.data.book) usedBooks.push(e.data.book); });

    return UI.canvasFontsReady().then(function () { return UI.loadBookImages(usedBooks); }).then(function (images) {
      var canvas = document.createElement('canvas');
      canvas.width = W; canvas.height = H;
      var ctx = canvas.getContext('2d');

      /* 배경 */
      UI.drawPaperBackground(ctx, W, H);
      var g1 = ctx.createRadialGradient(W - 100, 10, 0, W - 100, 10, 560);
      g1.addColorStop(0, 'rgba(255,196,150,0.42)'); g1.addColorStop(1, 'rgba(255,196,150,0)');
      ctx.fillStyle = g1; ctx.fillRect(0, 0, W, H);
      var g2 = ctx.createRadialGradient(10, H - 200, 0, 10, H - 200, 480);
      g2.addColorStop(0, 'rgba(186,224,205,0.38)'); g2.addColorStop(1, 'rgba(186,224,205,0)');
      ctx.fillStyle = g2; ctx.fillRect(0, 0, W, H);

      function sparkle(cx, cy, r, alpha) {
        ctx.save(); ctx.globalAlpha = alpha; ctx.fillStyle = '#E5B24C';
        starPath(ctx, cx, cy, r, 0.34); ctx.fill(); ctx.restore();
      }
      sparkle(W - 122, 116, 13, 0.8);
      sparkle(W - 88, 150, 7, 0.6);
      sparkle(92, 122, 8, 0.5);

      /* 헤더 */
      ctx.save();
      var bg = ctx.createLinearGradient(M, 50, M + 40, 90);
      bg.addColorStop(0, '#F4AE86'); bg.addColorStop(0.55, '#E8835F'); bg.addColorStop(1, '#D76C48');
      ctx.fillStyle = bg;
      ctx.shadowColor = 'rgba(215,108,72,0.32)'; ctx.shadowBlur = 10; ctx.shadowOffsetY = 4;
      UI.roundRectPath(ctx, M, 50, 40, 40, 12); ctx.fill();
      ctx.shadowColor = 'transparent';
      ctx.strokeStyle = '#FFFDF8'; ctx.lineWidth = 2.5; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(M + 11, 65); ctx.quadraticCurveTo(M + 16, 63, M + 20, 66);
      ctx.quadraticCurveTo(M + 24, 63, M + 29, 65);
      ctx.lineTo(M + 29, 81); ctx.quadraticCurveTo(M + 24, 79, M + 20, 82);
      ctx.quadraticCurveTo(M + 16, 79, M + 11, 81); ctx.closePath(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(M + 20, 66); ctx.lineTo(M + 20, 82); ctx.stroke();
      ctx.restore();

      ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
      ctx.fillStyle = '#6B5B4E'; ctx.font = UI.canvasFont('sans', 600, 20);
      ctx.fillText('수진님의 인생책장', M + 54, 71);

      var now = new Date();
      ctx.textAlign = 'right'; ctx.fillStyle = '#A08F81'; ctx.font = UI.canvasFont('sans', 500, 17);
      ctx.fillText(now.getFullYear() + '. ' + (now.getMonth() + 1) + '. ' + now.getDate() + ' 기록', W - M, 71);

      ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
      ctx.fillStyle = '#3A2E26'; ctx.font = UI.canvasFont('display', 700, 58);
      ctx.fillText(year + ' 독서 어워드', M - 2, 178);
      ctx.fillStyle = '#6B5B4E'; ctx.font = UI.canvasFont('sans', 500, 21);
      ctx.fillText('한 해 동안 마음을 울린 책과 문장들', M, 220);

      /* 카드 4장 */
      function drawEmptyCard(cx, cy, cat) {
        ctx.save();
        ctx.setLineDash([9, 7]);
        ctx.strokeStyle = '#DDCDB9'; ctx.lineWidth = 2;
        UI.roundRectPath(ctx, cx, cy, cardW, cardH, 28); ctx.stroke();
        ctx.restore();
        ctx.save();
        UI.roundRectPath(ctx, cx, cy, cardW, cardH, 28); ctx.clip();
        ctx.fillStyle = 'rgba(251,243,232,0.7)'; ctx.fillRect(cx, cy, cardW, cardH);
        ctx.restore();

        ctx.fillStyle = '#EADFD1';
        ctx.beginPath(); ctx.arc(cx + 54, cy + 52, 23, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#6B5B4E'; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
        ctx.font = UI.canvasFont('sans', 700, 14);
        ctx.fillText(year + ' · ' + cat.short, cx + 88, cy + 46);
        ctx.fillStyle = '#3A2E26'; ctx.font = UI.canvasFont('display', 700, 24);
        ctx.fillText(cat.title, cx + 88, cy + 74);

        ctx.fillStyle = '#A08F81'; ctx.textAlign = 'center'; ctx.font = UI.canvasFont('sans', 500, 19);
        ctx.fillText('아직 고르지 않았어요', cx + cardW / 2, cy + cardH / 2 + 6);
      }

      function drawCard(cx, cy, cat, data) {
        var b = data.book;
        var c = C.norm(b.color);
        var ink = C.inkFor(c);
        var deep = C.mix(c, '#3A2E26', 0.35);

        ctx.save();
        ctx.shadowColor = 'rgba(140,100,60,0.16)';
        ctx.shadowBlur = 22; ctx.shadowOffsetY = 9;
        UI.roundRectPath(ctx, cx, cy, cardW, cardH, 28);
        var bgG = ctx.createLinearGradient(0, cy, 0, cy + cardH);
        bgG.addColorStop(0, C.mix(c, '#FFFDF9', 0.82));
        bgG.addColorStop(1, '#FFFDFA');
        ctx.fillStyle = bgG;
        ctx.fill();
        ctx.restore();

        ctx.save();
        UI.roundRectPath(ctx, cx, cy, cardW, cardH, 28); ctx.clip();
        ctx.fillStyle = C.rgba(c, 0.16);
        ctx.beginPath(); ctx.arc(cx + cardW - 6, cy - 4, 82, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
        ctx.save();
        ctx.strokeStyle = C.mix(c, '#FFFFFF', 0.5); ctx.lineWidth = 2;
        UI.roundRectPath(ctx, cx, cy, cardW, cardH, 28); ctx.stroke();
        ctx.restore();

        // 봉인(메달)
        ctx.save();
        ctx.fillStyle = c;
        ctx.beginPath(); ctx.arc(cx + 54, cy + 52, 23, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.6)'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(cx + 54, cy + 52, 18.5, 0, Math.PI * 2); ctx.stroke();
        ctx.fillStyle = ink;
        starPath(ctx, cx + 54, cy + 53, 10, 0.45); ctx.fill();
        ctx.restore();

        // 헤더 글자
        ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
        ctx.fillStyle = '#A08F81'; ctx.font = UI.canvasFont('sans', 700, 14);
        ctx.fillText(year + ' · ' + cat.short, cx + 88, cy + 47);
        ctx.fillStyle = '#3A2E26'; ctx.font = UI.canvasFont('display', 700, 25);
        ctx.fillText(cat.title, cx + 88, cy + 76);

        if (cat.key === 'quote') {
          ctx.fillStyle = c; ctx.font = '700 62px Georgia, "Times New Roman", serif';
          ctx.textBaseline = 'alphabetic';
          ctx.fillText('“', cx + 30, cy + 166);

          ctx.fillStyle = '#3A2E26';
          var qfs = 22;
          ctx.font = UI.canvasFont('quote', 700, qfs);
          var qLines = UI.wrapLines(ctx, data.quote.text, cardW - 64, 5);
          var qy = cy + 202;
          qLines.forEach(function (line) { ctx.fillText(line, cx + 34, qy); qy += qfs * 1.58; });

          ctx.fillStyle = '#6B5B4E'; ctx.font = UI.canvasFont('sans', 600, 17);
          var qmeta = data.book.title + (data.book.author ? ' · ' + data.book.author : '') + (data.quote.page ? '  p.' + data.quote.page : '');
          ctx.fillText(UI.ellipsize(ctx, qmeta, cardW - 64), cx + 34, cy + cardH - 38);
        } else {
          // 표지
          UI.drawCoverCanvas(ctx, b, cx + 30, cy + 104, 112, 156, images[b.id]);

          var ix = cx + 162, iw = cardW - 162 - 26;
          var ty = cy + 130;
          if (cat.key === 'author') {
            ctx.fillStyle = '#3A2E26'; ctx.font = UI.canvasFont('display', 700, 31);
            var aLines = UI.wrapLines(ctx, data.author, iw, 2);
            aLines.forEach(function (line) { ctx.fillText(line, ix, ty); ty += 39; });
            ctx.fillStyle = '#6B5B4E'; ctx.font = UI.canvasFont('sans', 600, 16);
            ctx.fillText(UI.ellipsize(ctx, '『' + b.title + '』의 작가', iw), ix, ty + 2);
            ty += 30;
          } else {
            ctx.fillStyle = '#3A2E26'; ctx.font = UI.canvasFont('display', 700, 25);
            var tLines = UI.wrapLines(ctx, b.title, iw, 2);
            tLines.forEach(function (line) { ctx.fillText(line, ix, ty); ty += 32; });
            ctx.fillStyle = '#6B5B4E'; ctx.font = UI.canvasFont('sans', 600, 16.5);
            ctx.fillText(UI.ellipsize(ctx, b.author || '작가 미상', iw), ix, ty + 2);
            ty += 27;
          }
          // 별점 + 장르
          var metaY = ty + 14;
          if (b.rating > 0) {
            var sw = drawStarsText(ctx, b.rating, ix, metaY, 18);
            ctx.fillStyle = '#6B5B4E'; ctx.font = UI.canvasFont('sans', 700, 15);
            ctx.fillText(String(b.rating), ix + sw + 8, metaY);
          }
          var metaTxt = [];
          if (b.genre) metaTxt.push(b.genre);
          if (b.pages) metaTxt.push(b.pages + '쪽');
          if (metaTxt.length) {
            ctx.fillStyle = '#A08F81'; ctx.font = UI.canvasFont('sans', 500, 14.5);
            ctx.fillText(UI.ellipsize(ctx, metaTxt.join(' · '), iw), ix, metaY + (b.rating > 0 ? 24 : 0));
          }

          // 한줄평 박스
          var noteText = b.review ? '“' + b.review + '”' : '';
          if (noteText) {
            var bx = cx + 28, by = cy + cardH - 104, bw = cardW - 56, bh = 76;
            ctx.save();
            ctx.fillStyle = 'rgba(255,255,255,0.74)';
            UI.roundRectPath(ctx, bx, by, bw, bh, 14); ctx.fill();
            ctx.restore();
            ctx.fillStyle = '#6B5B4E'; ctx.font = UI.canvasFont('sans', 500, 15.5);
            var nLines = UI.wrapLines(ctx, noteText, bw - 28, 2);
            var nStartY = by + bh / 2 - (nLines.length - 1) * 11 + 6;
            nLines.forEach(function (line, i) { ctx.fillText(line, bx + 14, nStartY + i * 22); });
          }
        }
      }

      entries.forEach(function (e, i) {
        var col = i % 2, row = Math.floor(i / 2);
        var cx = M + col * (cardW + GAP);
        var cy = cardTop + row * (cardH + GAP);
        if (e.data) drawCard(cx, cy, e.cat, e.data);
        else drawEmptyCard(cx, cy, e.cat);
      });

      /* 푸터 */
      ctx.save();
      ctx.strokeStyle = 'rgba(180,140,100,0.28)'; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(M, 1248); ctx.lineTo(W - M, 1248); ctx.stroke();
      ctx.restore();

      var finishedCount = Store.getBooks().filter(function (b) {
        return b.status === 'finished' && b.finishDate && Number(b.finishDate.slice(0, 4)) === year;
      }).length;
      ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
      ctx.fillStyle = '#6B5B4E'; ctx.font = UI.canvasFont('sans', 600, 20);
      ctx.fillText('한 해 동안 ' + finishedCount + '권의 책을 만났어요  ·  ' + now.getFullYear() + '. ' + (now.getMonth() + 1) + '. ' + now.getDate() + ' 기록', M, 1290);
      ctx.textAlign = 'right'; ctx.fillStyle = '#A08F81'; ctx.font = UI.canvasFont('sans', 600, 16);
      ctx.fillText('수진님의 인생책장', W - M, 1289);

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
      UI.previewImage(canvas, '수진님의-인생책장_' + year + '_독서어워드_4x5.png', {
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
