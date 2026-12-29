/*!
 * 수진님의 인생책장 — book-pop.js
 * 책 정보 팝오버 (책장·캘린더·보드 공용)
 */
(function () {
  'use strict';
  var UI = window.BookshelfUI;
  var Store = window.BookshelfStore;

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
})();
