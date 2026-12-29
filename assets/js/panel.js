/*!
 * 수진님의 인생책장 — panel.js (메인 패널 위젯)
 * - 예정 / 읽는 중 / 완독 칸반 (드래그앤드롭 + 카드 메뉴로 상태 이동)
 * - 빠른 책 추가 (제목만 입력 → 예정 칸에 바로 생성)
 * - 오늘의 랜덤 구절 + 구절 빠른 저장
 */
(function () {
  'use strict';
  var UI = window.BookshelfUI;
  var Store = window.BookshelfStore;
  var esc = UI.escape;

  var COLUMNS = [
    { key: 'planned',  label: '예정',    en: 'Planned',  color: '#9A9A96', icon: 'bookmark', empty: '읽고 싶은 책을 담아 두는 칸' },
    { key: 'reading',  label: '읽는 중', en: 'Reading',  color: '#B48A3E', icon: 'book',     empty: '지금 읽고 있는 책이 여기에 옵니다' },
    { key: 'finished', label: '완독',    en: 'Finished', color: '#2D4036', icon: 'check',    empty: '완독한 책이 차곡차곡 쌓입니다' }
  ];

  var els = {};
  var currentQuoteId = null;

  function hashStr(s) {
    var h = 0;
    for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
    return h;
  }

  function ensureQuote() {
    var qs = Store.getQuotes();
    if (!qs.length) { currentQuoteId = null; return null; }
    var cur = qs.filter(function (q) { return q.id === currentQuoteId; })[0];
    if (cur) return cur;
    var idx = hashStr(UI.todayISO()) % qs.length;
    currentQuoteId = qs[idx].id;
    return qs[idx];
  }

  function renderTodayQuote() {
    var q = ensureQuote();
    if (!q) {
      els.todayQuote.style.removeProperty('--qc');
      els.todayQuote.innerHTML =
        '<div class="side-label">' + UI.icon('quote', 14) + '<span>오늘의 문장</span></div>' +
        '<p class="today-quote-empty">아직 저장한 구절이 없어요. 아래에 마음에 든 한 문장을 남겨 보세요.</p>';
      return;
    }
    var b = Store.getBook(q.bookId) || { title: '알 수 없는 책', author: '', color: '#3A3835' };
    var c = UI.Color.norm(b.color);
    els.todayQuote.style.setProperty('--qc', c);
    els.todayQuote.innerHTML =
      '<div class="side-label">' + UI.icon('quote', 14) + '<span>오늘의 문장</span></div>' +
      '<p class="today-quote-text">' + esc(q.text) + '</p>' +
      '<div class="today-quote-foot">' +
        '<span class="quote-dot" aria-hidden="true"></span>' +
        '<span class="quote-book">' + esc(b.title) + (b.author ? ' · ' + esc(b.author) : '') + '</span>' +
        '<button type="button" class="quote-shuffle" id="quoteShuffle" aria-label="다른 문장 보기" title="다른 문장 보기">' + UI.icon('shuffle', 14) + '</button>' +
      '</div>';
    var btn = document.getElementById('quoteShuffle');
    if (btn) btn.addEventListener('click', function (e) {
      e.stopPropagation();
      var qs = Store.getQuotes();
      if (qs.length < 2) { UI.toast('저장한 구절이 한 개뿐이에요.'); return; }
      var others = qs.filter(function (x) { return x.id !== q.id; });
      currentQuoteId = others[Math.floor(Math.random() * others.length)].id;
      renderTodayQuote();
    });
  }

  function cardMeta(b) {
    if (b.status === 'finished') {
      var rating = b.rating > 0 ? UI.starsHTML(b.rating, { small: true }) : '';
      return rating + '<span>' + (b.finishDate ? UI.fmtDate(b.finishDate, 'short') + ' 완독' : '완독') + '</span>';
    }
    if (b.status === 'reading') {
      if (b.startDate) {
        var days = Math.max(1, UI.daysBetween(b.startDate, UI.todayISO()));
        return '<span>' + UI.fmtDate(b.startDate, 'short') + ' 시작 · ' + days + '일째</span>';
      }
      return '<span>읽는 중</span>';
    }
    var parts = [];
    if (b.genre) parts.push(esc(b.genre));
    if (b.pages) parts.push(b.pages + '쪽');
    return '<span>' + (parts.join(' · ') || '아직 읽기 전') + '</span>';
  }

  function cardHTML(b) {
    var favBtn = b.status === 'finished'
      ? '<button type="button" class="kcard-btn' + (b.favorite ? ' is-fav' : '') + '" data-act="fav" aria-pressed="' + (!!b.favorite) + '" aria-label="' + (b.favorite ? '인생작 해제' : '인생작으로 표시') + '" title="인생작">' + UI.icon(b.favorite ? 'bookmarkFill' : 'bookmark', 13) + '</button>'
      : '';
    return '<article class="kcard" draggable="true" data-id="' + esc(b.id) + '" tabindex="0" role="button" aria-label="' + esc(b.title) + ' — 눌러서 정보 수정">' +
      '<div class="kcard-main">' +
        UI.coverHTML(b, 'cover--xs') +
        '<div class="kcard-body">' +
          '<div class="kcard-title">' + esc(b.title) + '</div>' +
          (b.author ? '<div class="kcard-author">' + esc(b.author) + '</div>' : '') +
          '<div class="kcard-meta">' + cardMeta(b) + '</div>' +
        '</div>' +
      '</div>' +
      '<div class="kcard-btns">' + favBtn +
        '<button type="button" class="kcard-btn" data-act="menu" aria-label="카드 메뉴" title="더보기">' + UI.icon('dots', 14) + '</button>' +
      '</div>' +
    '</article>';
  }

  function sortBooks(key, list) {
    var arr = list.slice();
    if (key === 'finished') arr.sort(function (a, b) { return String(b.finishDate || '').localeCompare(String(a.finishDate || '')) || String(b.createdAt).localeCompare(String(a.createdAt)); });
    else if (key === 'reading') arr.sort(function (a, b) { return String(a.startDate || '').localeCompare(String(b.startDate || '')) || String(a.createdAt).localeCompare(String(b.createdAt)); });
    else arr.sort(function (a, b) { return String(a.createdAt).localeCompare(String(b.createdAt)); });
    return arr;
  }

  function openCardMenu(btn, bookId) {
    var b = Store.getBook(bookId);
    if (!b) return;
    var html = '<div class="card-menu">' +
      '<div class="menu-label">상태 옮기기</div>' +
      COLUMNS.map(function (c) {
        var cur = b.status === c.key;
        return '<button type="button" class="menu-item' + (cur ? ' is-current' : '') + '" data-move="' + c.key + '">' + UI.icon(cur ? 'check' : c.icon, 13) + '<span>' + c.label + '</span></button>';
      }).join('') +
      '<div class="menu-sep"></div>' +
      '<button type="button" class="menu-item" data-edit>' + UI.icon('edit', 13) + '<span>정보 수정</span></button>' +
      '<button type="button" class="menu-item is-danger" data-delete>' + UI.icon('trash', 13) + '<span>삭제</span></button>' +
    '</div>';
    UI.showPopover(btn, html, {
      className: 'card-menu-pop',
      align: 'end',
      onMount: function (el, pop) {
        el.addEventListener('click', function (e) {
          var move = e.target.closest('[data-move]');
          if (move) {
            var next = move.dataset.move;
            if (next !== b.status) {
              Store.setStatus(bookId, next);
              var label = (COLUMNS.filter(function (c) { return c.key === next; })[0] || {}).label || '';
              UI.toast('「' + b.title + '」을(를) ' + label + ' 칸으로 옮겼어요.');
            }
            pop.close();
            return;
          }
          if (e.target.closest('[data-edit]')) { pop.close(); UI.openBookForm({ bookId: bookId }); return; }
          if (e.target.closest('[data-delete]')) {
            pop.close();
            UI.confirm({
              title: '「' + b.title + '」을(를) 삭제할까요?',
              message: '이 책에 저장한 구절과 어워드 선택도 함께 지워져요. 되돌릴 수 없어요.',
              confirmText: '삭제',
              danger: true
            }).then(function (ok) {
              if (!ok) return;
              Store.deleteBook(bookId);
              UI.toast('「' + b.title + '」을(를) 삭제했어요.');
            });
          }
        });
      }
    });
  }

  function bindKanban() {
    els.kanban.querySelectorAll('.kcard').forEach(function (card) {
      var id = card.dataset.id;

      card.addEventListener('click', function (e) {
        var favBtn = e.target.closest('[data-act="fav"]');
        if (favBtn) {
          e.stopPropagation();
          var res = Store.toggleFavorite(id);
          if (!res.ok) {
            if (res.reason === 'limit') UI.toast('인생작은 연도별 3권까지예요. 먼저 다른 책의 인생작 표시를 해제해 주세요.');
            else UI.toast('완독한 책만 인생작으로 고를 수 있어요.');
          } else {
            UI.toast(res.favorite ? '인생작으로 표시했어요.' : '인생작 표시를 해제했어요.');
          }
          return;
        }
        var menuBtn = e.target.closest('[data-act="menu"]');
        if (menuBtn) {
          e.stopPropagation();
          openCardMenu(menuBtn, id);
          return;
        }
        UI.openBookForm({ bookId: id });
      });

      card.addEventListener('keydown', function (e) {
        if (e.target !== card) return;
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          UI.openBookForm({ bookId: id });
        }
      });

      card.addEventListener('dragstart', function (e) {
        try {
          e.dataTransfer.setData('text/plain', id);
          e.dataTransfer.effectAllowed = 'move';
        } catch (err) {}
        card.classList.add('is-dragging');
      });
      card.addEventListener('dragend', function () {
        card.classList.remove('is-dragging');
        els.kanban.querySelectorAll('.kcol').forEach(function (c) { c.classList.remove('is-dragover'); });
      });
    });

    els.kanban.querySelectorAll('.kcol').forEach(function (col) {
      var status = col.dataset.status;
      col.addEventListener('dragover', function (e) {
        e.preventDefault();
        try { e.dataTransfer.dropEffect = 'move'; } catch (err) {}
        col.classList.add('is-dragover');
      });
      col.addEventListener('dragleave', function (e) {
        if (!col.contains(e.relatedTarget)) col.classList.remove('is-dragover');
      });
      col.addEventListener('drop', function (e) {
        e.preventDefault();
        col.classList.remove('is-dragover');
        var id = '';
        try { id = e.dataTransfer.getData('text/plain'); } catch (err) {}
        var book = Store.getBook(id);
        if (!book || book.status === status) return;
        Store.setStatus(id, status);
        var label = (COLUMNS.filter(function (c) { return c.key === status; })[0] || {}).label || '';
        UI.toast('「' + book.title + '」을(를) ' + label + ' 칸으로 옮겼어요.');
      });
    });
  }

  function renderKanban() {
    var books = Store.getBooks();
    els.kanban.innerHTML = COLUMNS.map(function (c) {
      var list = sortBooks(c.key, books.filter(function (b) { return b.status === c.key; }));
      var body = list.length
        ? list.map(cardHTML).join('')
        : '<div class="kempty">' + c.empty + '</div>';
      return '<section class="kcol" data-status="' + c.key + '" style="--kc:' + c.color + '" aria-label="' + c.label + ' 칸">' +
        '<div class="kcol-head"><span class="kcol-en">' + c.en + '</span><h2 class="kcol-title">' + c.label + '</h2><span class="kcount">' + list.length + '</span></div>' +
        '<div class="klist">' + body + '</div>' +
      '</section>';
    }).join('');
    bindKanban();
  }

  function renderSide() {
    renderTodayQuote();
    var books = Store.getBooks();
    // 구절 저장 폼의 책 선택지
    var order = { finished: 0, reading: 1, planned: 2 };
    function rank(st) { return order[st] === undefined ? 9 : order[st]; }
    var sorted = books.slice().sort(function (a, b) {
      var d = rank(a.status) - rank(b.status);
      return d !== 0 ? d : String(a.title).localeCompare(String(b.title), 'ko');
    });
    var prev = els.quickBook.value;
    if (!sorted.length) {
      els.quickBook.innerHTML = '<option value="">책을 먼저 추가해 주세요</option>';
      els.quickBook.disabled = true;
      els.quickQuoteBtn.disabled = true;
    } else {
      els.quickBook.disabled = false;
      els.quickQuoteBtn.disabled = false;
      els.quickBook.innerHTML = sorted.map(function (b) {
        return '<option value="' + esc(b.id) + '">' + esc(b.title) + '</option>';
      }).join('');
      if (prev && sorted.some(function (b) { return b.id === prev; })) els.quickBook.value = prev;
    }
    // 한눈 통계
    var counts = { planned: 0, reading: 0, finished: 0 };
    books.forEach(function (b) { if (counts[b.status] !== undefined) counts[b.status]++; });
    els.sideStats.innerHTML = COLUMNS.map(function (c) {
      return '<div class="mini-stat"><b>' + counts[c.key] + '</b><span>' + c.label + '</span></div>';
    }).join('');
  }

  function renderAll() {
    renderKanban();
    renderSide();
  }

  function handleQuickAdd() {
    var title = els.quickTitle.value.trim();
    if (!title) {
      els.quickTitle.focus();
      UI.toast('책 제목을 입력해 주세요.');
      return;
    }
    var palette = UI.BOOK_PALETTE || [];
    var color = palette.length ? palette[Math.floor(Math.random() * palette.length)].hex : '#3A3835';
    var b = Store.addBook({ title: title, status: 'planned', color: color });
    if (!b) {
      var sr = Store.lastSaveResult || {};
      UI.toast(sr.quota ? '저장 공간이 부족해요. 오래된 사진이나 안 쓰는 책을 정리해 주세요' : '저장하지 못했어요. 잠시 후 다시 시도해 주세요.');
      return;
    }
    els.quickTitle.value = '';
    UI.toast('「' + b.title + '」을(를) 예정 칸에 추가했어요.');
    els.quickTitle.focus();
    /* [나중에 붙일 자리] 카카오 도서 검색 API 등을 연결하면
       제목을 입력하는 동안 표지·작가·쪽수를 자동으로 채워 줄 수 있어요. */
  }

  function init() {
    els.kanban = document.getElementById('kanban');
    els.quickTitle = document.getElementById('quickTitle');
    els.quickAddBtn = document.getElementById('quickAddBtn');
    els.quickDetailBtn = document.getElementById('quickDetailBtn');
    els.todayQuote = document.getElementById('todayQuote');
    els.quickQuoteForm = document.getElementById('quickQuoteForm');
    els.quickQuoteText = document.getElementById('quickQuoteText');
    els.quickBook = document.getElementById('quickQuoteBook');
    els.quickQuoteBtn = document.getElementById('quickQuoteBtn');
    els.sideStats = document.getElementById('sideStats');
    if (!els.kanban) return;

    els.quickAddBtn.addEventListener('click', handleQuickAdd);
    els.quickTitle.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') { e.preventDefault(); handleQuickAdd(); }
    });
    els.quickDetailBtn.addEventListener('click', function () {
      UI.openBookForm({ defaults: { status: 'planned', title: els.quickTitle.value.trim() } });
    });

    els.quickQuoteForm.addEventListener('submit', function (e) {
      e.preventDefault();
      var text = els.quickQuoteText.value.trim();
      if (!text) { els.quickQuoteText.focus(); UI.toast('문장을 입력해 주세요.'); return; }
      if (!els.quickBook.value) { UI.toast('먼저 책을 추가해 주세요.'); return; }
      var q = Store.addQuote({ bookId: els.quickBook.value, text: text });
      els.quickQuoteText.value = '';
      if (q) { currentQuoteId = q.id; renderTodayQuote(); UI.toast('구절을 저장했어요.'); }
    });
    els.quickQuoteText.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); els.quickQuoteForm.requestSubmit(); }
    });

    Store.init().then(function () { renderAll(); });
    Store.subscribe(function (st, ev) {
      if (ev && ev.type === 'quote:update' && ev.detail && ev.detail.reconciled && currentQuoteId === ev.detail.fromId) currentQuoteId = ev.detail.id;
      renderAll();
    });
  }

  document.addEventListener('DOMContentLoaded', init);
})();
