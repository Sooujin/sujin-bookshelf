/*!
 * 수진님의 인생책장 — quote.js (단독 인용 위젯)
 * - 매거진 모드: 순백 위 1px 헤어라인 + 작은 quote 라벨 + 여유로운 문장 타이포
 * - 메모 모드: 살짝 기울어진 반투명 메모지 + 책 메인 컬러 별 스티커 1개
 * - 카드 클릭 → 랜덤 구절, 화살표 → 이전/다음 구절, 연필 → 구절 수정·삭제
 */
(function () {
  'use strict';
  var UI = window.BookshelfUI;
  var Store = window.BookshelfStore;
  var esc = UI.escape;

  var DESIGN_KEY = 'sujin-bookshelf:quote-design';
  var els = {};
  var design = UI.lsGet(DESIGN_KEY, 'simple') === 'sticky' ? 'sticky' : 'simple';
  var currentId = null;

  var STAR_SVG = '<span class="qcard-star" aria-hidden="true">' +
    '<svg viewBox="0 0 24 24"><path d="M12 2.4l2.95 6.2 6.75 1.05-4.85 4.75 1.15 6.7L12 17.9l-6 3.2 1.15-6.7L2.3 9.65l6.75-1.05z"/></svg>' +
  '</span>';

  function pickRandom(list, excludeId) {
    var pool = excludeId ? list.filter(function (q) { return q.id !== excludeId; }) : list;
    if (!pool.length) pool = list;
    return pool[Math.floor(Math.random() * pool.length)];
  }

  function currentQuote() {
    var qs = Store.getQuotes();
    if (!qs.length) { currentId = null; return null; }
    var cur = qs.filter(function (q) { return q.id === currentId; })[0];
    if (cur) return cur;
    var q = pickRandom(qs, null);
    currentId = q.id;
    return q;
  }

  function cardHTML(q, qDesign, pos) {
    var b = Store.getBook(q.bookId) || { title: '알 수 없는 책', author: '', color: '#3A3835' };
    var c = UI.Color.norm(b.color);
    var deep = UI.Color.mix(c, '#111111', 0.18);
    var no = String(pos.n).padStart(2, '0') + ' / ' + String(pos.total).padStart(2, '0');
    var foot =
      '<span class="qbook">' + esc(b.title) + '</span>' +
      (b.author ? '<span class="qsep" aria-hidden="true">·</span><span class="qauthor">' + esc(b.author) + '</span>' : '') +
      (UI.quotePageLabel(q.page) ? '<span class="qpage">' + esc(UI.quotePageLabel(q.page)) + '</span>' : '');
    var label = '다른 문장 보기. 지금 문장: ' + q.text.slice(0, 50);
    var top = '<span class="qcard-top">' +
      '<span class="qcard-label">' + (qDesign === 'sticky' ? 'memo' : 'quote') + '</span>' +
      '<span class="qcard-no">' + no + '</span>' +
    '</span>';

    if (qDesign === 'sticky') {
      return '<button type="button" class="qcard qcard--sticky" id="quoteCard" style="--qc:' + c + ';--qc-deep:' + deep + '" aria-label="' + esc(label) + '">' +
        STAR_SVG + top +
        '<span class="qcard-text">' + esc(q.text) + '</span>' +
        '<span class="qcard-foot">' + foot + '</span>' +
      '</button>';
    }
    return '<button type="button" class="qcard qcard--simple" id="quoteCard" style="--qc:' + c + ';--qc-deep:' + deep + '" aria-label="' + esc(label) + '">' +
      top +
      '<span class="qcard-text">' + esc(q.text) + '</span>' +
      '<span class="qcard-foot">' + foot + '</span>' +
    '</button>';
  }

  function emptyHTML() {
    return '<div class="quote-empty">' +
      '<div class="quote-empty-ic">' + UI.icon('quote', 22) + '</div>' +
      '<div class="quote-empty-title">첫 문장을 남겨 볼까요?</div>' +
      '<div class="quote-empty-desc">읽다가 마음에 닿은 문장을 저장하면, 여기서 한 줄씩 랜덤으로 다시 만날 수 있습니다.</div>' +
      '<button type="button" class="btn btn-primary btn-sm" id="quoteEmptyAdd">' + UI.icon('plus', 13) + '<span>구절 추가하기</span></button>' +
    '</div>';
  }

  function bindEmpty() {
    var b = document.getElementById('quoteEmptyAdd');
    if (b) b.addEventListener('click', addQuote);
  }

  function bindCard() {
    var card = document.getElementById('quoteCard');
    if (!card) return;
    card.addEventListener('click', function () {
      var qs = Store.getQuotes();
      if (qs.length < 2) {
        UI.toast('저장한 구절이 하나뿐이에요. 하나 더 남겨 보세요.');
        return;
      }
      var next = pickRandom(qs, currentId);
      currentId = next.id;
      render(true);
    });
  }

  function step(dir) {
    var qs = Store.getQuotes();
    if (!qs.length) return;
    var idx = qs.findIndex(function (x) { return x.id === currentId; });
    if (idx < 0) idx = 0;
    var next = qs[(idx + dir + qs.length) % qs.length];
    currentId = next.id;
    render(true);
  }

  function editCurrent() {
    if (!currentId) return;
    var id = currentId;
    UI.openQuoteForm({ quoteId: id }).then(function (res) {
      if (res === 'deleted') {
        currentId = null;
        render(false);
      } else if (res && res.id) {
        currentId = res.id;
        render(false);
      }
    });
  }

  function render(animate) {
    var slot = els.slot;
    var hint = els.hint;
    var q = currentQuote();
    if (!q) {
      slot.innerHTML = emptyHTML();
      bindEmpty();
      hint.innerHTML = '';
      if (els.nav) els.nav.hidden = true;
      return;
    }
    var qs = Store.getQuotes();
    var idx = qs.findIndex(function (x) { return x.id === q.id; });
    hint.innerHTML = '<span>카드를 누르면 새로운 문장이 나옵니다</span>';
    if (els.nav) els.nav.hidden = false;

    var pos = { n: idx + 1, total: qs.length };
    var old = slot.querySelector('.qcard');
    if (animate && old) {
      old.classList.add('is-swapping');
      setTimeout(function () {
        slot.innerHTML = cardHTML(q, design, pos);
        bindCard();
      }, 170);
    } else {
      slot.innerHTML = cardHTML(q, design, pos);
      bindCard();
    }
  }

  function syncDesignButtons() {
    document.querySelectorAll('[data-design]').forEach(function (b) {
      var on = b.dataset.design === design;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-pressed', String(on));
    });
  }

  function addQuote() {
    UI.openQuoteForm({}).then(function (res) {
      if (res && res !== 'deleted') {
        currentId = res.id;
        render(false);
      }
    });
  }

  function init() {
    els.slot = document.getElementById('quoteSlot');
    els.hint = document.getElementById('quoteHint');
    els.nav = document.getElementById('quoteNav');
    if (!els.slot) return;

    syncDesignButtons();
    document.querySelectorAll('[data-design]').forEach(function (b) {
      b.addEventListener('click', function () {
        if (design === b.dataset.design) return;
        design = b.dataset.design;
        UI.lsSet(DESIGN_KEY, design);
        if (window.BookshelfStore && window.BookshelfStore.pushSettings && !window.__bookshelfApplyingRemote) window.BookshelfStore.pushSettings({ quoteDesign: design });
        syncDesignButtons();
        render(true);
      });
    });
    var addBtn = document.getElementById('addQuoteBtn');
    if (addBtn) addBtn.addEventListener('click', addQuote);
    var prevBtn = document.getElementById('quotePrev');
    if (prevBtn) prevBtn.addEventListener('click', function () { step(-1); });
    var nextBtn = document.getElementById('quoteNext');
    if (nextBtn) nextBtn.addEventListener('click', function () { step(1); });
    var editBtn = document.getElementById('quoteEdit');
    if (editBtn) editBtn.addEventListener('click', editCurrent);

    /* 다른 기기에서 바꾼 인용 디자인 설정을 받아 적용 */
    window.addEventListener('bookshelf:settings', function (e) {
      var d = e && e.detail;
      if (d && (d.quoteDesign === 'simple' || d.quoteDesign === 'sticky') && d.quoteDesign !== design) {
        design = d.quoteDesign;
        syncDesignButtons();
        render(false);
      }
    });
    Store.init().then(function () { render(false); });
    Store.subscribe(function (st, ev) {
      if (ev && ev.type === 'quote:update' && ev.detail && ev.detail.reconciled && currentId === ev.detail.fromId) currentId = ev.detail.id;
      render(false);
    });
  }

  document.addEventListener('DOMContentLoaded', init);
})();
