/*!
 * 수진님의 인생책장 — quote.js (단독 인용 위젯)
 * - 심플 디자인 ↔ 포스트잇 디자인(책 메인 컬러 자동 매칭) 즉시 전환
 * - 카드 클릭 → 랜덤 구절, 책 제목·작가·페이지 표시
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

  function cardHTML(q, qDesign) {
    var b = Store.getBook(q.bookId) || { title: '알 수 없는 책', author: '', color: '#E8835F' };
    var c = UI.Color.norm(b.color);
    var deep = UI.Color.mix(c, '#3A2E26', 0.35);
    var note = UI.Color.pastel(c, UI.Color.luminance(c) > 0.5 ? 0.46 : 0.38, '#FFF7DE');
    var foot =
      '<span class="qdot" aria-hidden="true"></span>' +
      '<span class="qbook">' + esc(b.title) + '</span>' +
      (b.author ? '<span class="qsep" aria-hidden="true">·</span><span class="qauthor">' + esc(b.author) + '</span>' : '') +
      (q.page ? '<span class="qpage">p.' + q.page + '</span>' : '');
    var label = '다른 문장 보기. 지금 문장: ' + q.text.slice(0, 50);
    if (qDesign === 'sticky') {
      return '<button type="button" class="qcard qcard--sticky" id="quoteCard" style="--qc:' + c + ';--qc-deep:' + deep + ';--note:' + note + '" aria-label="' + esc(label) + '">' +
        '<span class="sticky-tape" aria-hidden="true"></span>' +
        '<span class="sticky-pin" aria-hidden="true">' + UI.icon('heartFill', 13) + '</span>' +
        '<span class="sticky-fold" aria-hidden="true"></span>' +
        '<span class="qcard-mark" aria-hidden="true">“</span>' +
        '<span class="qcard-text">' + esc(q.text) + '</span>' +
        '<span class="qcard-foot">' + foot + '</span>' +
      '</button>';
    }
    return '<button type="button" class="qcard qcard--simple" id="quoteCard" style="--qc:' + c + '" aria-label="' + esc(label) + '">' +
      '<span class="qcard-mark" aria-hidden="true">“</span>' +
      '<span class="qcard-text">' + esc(q.text) + '</span>' +
      '<span class="qcard-foot">' + foot + '</span>' +
    '</button>';
  }

  function emptyHTML() {
    return '<div class="quote-empty">' +
      '<div class="quote-empty-ic">' + UI.icon('quote', 24) + '</div>' +
      '<div class="quote-empty-title">첫 문장을 남겨 볼까요?</div>' +
      '<div class="quote-empty-desc">읽다가 마음에 닿은 문장을 저장하면, 여기서 한 줄씩 랜덤으로 다시 만날 수 있어요.</div>' +
      '<button type="button" class="btn btn-primary btn-sm" id="quoteEmptyAdd">' + UI.icon('plus', 15) + '<span>구절 추가하기</span></button>' +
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

  function render(animate) {
    var slot = els.slot;
    var hint = els.hint;
    var q = currentQuote();
    if (!q) {
      slot.innerHTML = emptyHTML();
      bindEmpty();
      hint.innerHTML = '';
      return;
    }
    var qs = Store.getQuotes();
    var idx = qs.findIndex(function (x) { return x.id === q.id; });
    hint.innerHTML = '<span>카드를 누르면 새로운 문장이 나와요</span><span class="dot">·</span><b>' + (idx + 1) + ' / ' + qs.length + '</b>';

    var old = slot.querySelector('.qcard');
    if (animate && old) {
      old.classList.add('is-swapping');
      setTimeout(function () {
        slot.innerHTML = cardHTML(q, design);
        bindCard();
      }, 170);
    } else {
      slot.innerHTML = cardHTML(q, design);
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
    if (!els.slot) return;

    syncDesignButtons();
    document.querySelectorAll('[data-design]').forEach(function (b) {
      b.addEventListener('click', function () {
        if (design === b.dataset.design) return;
        design = b.dataset.design;
        UI.lsSet(DESIGN_KEY, design);
        syncDesignButtons();
        render(true);
      });
    });
    var addBtn = document.getElementById('addQuoteBtn');
    if (addBtn) addBtn.addEventListener('click', addQuote);

    Store.init().then(function () { render(false); });
    Store.subscribe(function () { render(false); });
  }

  document.addEventListener('DOMContentLoaded', init);
})();
