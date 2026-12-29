/*!
 * 수진님의 인생책장 — quote-form.js
 * 구절 추가 / 수정 / 삭제 모달
 *   const q = await BookshelfUI.openQuoteForm({ bookId: 'b1' })
 *   → 저장한 구절, 삭제했으면 'deleted', 취소하면 null
 */
(function () {
  'use strict';
  var UI = window.BookshelfUI;

  UI.openQuoteForm = function (opts) {
    opts = opts || {};
    var Store = window.BookshelfStore;
    var books = Store.getBooks();
    if (!books.length) {
      UI.toast('먼저 책을 한 권 추가해 주세요.');
      return Promise.resolve(null);
    }
    var existing = opts.quoteId ? Store.getQuote(opts.quoteId) : null;
    var draft = existing ? JSON.parse(JSON.stringify(existing)) : {
      bookId: opts.bookId || books[0].id,
      text: opts.text || '',
      page: ''
    };
    if (!books.some(function (b) { return b.id === draft.bookId; })) draft.bookId = books[0].id;

    return new Promise(function (resolve) {
      var settled = false;
      function done(value, handle) {
        if (settled) return;
        settled = true;
        resolve(value);
        if (handle) handle.close('action');
      }

      var order = { finished: 0, reading: 1, planned: 2 };
      function rank(st) { return order[st] === undefined ? 9 : order[st]; }
      var sortedBooks = books.slice().sort(function (a, b) {
        var d = rank(a.status) - rank(b.status);
        if (d !== 0) return d;
        return String(a.title).localeCompare(String(b.title), 'ko');
      });

      var body = document.createElement('div');
      body.className = 'quote-form';
      body.innerHTML =
        '<form id="qfForm" novalidate autocomplete="off">' +
          '<div class="form-grid">' +
            '<div class="field span-2"><label for="qfBook">어떤 책의 문장인가요?</label>' +
              '<select class="select" id="qfBook">' +
                sortedBooks.map(function (b) {
                  var st = (window.BOOK_STATUS[b.status] || {}).label || '';
                  return '<option value="' + UI.escapeAttr(b.id) + '"' + (b.id === draft.bookId ? ' selected' : '') + '>' + UI.escape(b.title) + (b.author ? ' — ' + UI.escape(b.author) : '') + ' (' + st + ')</option>';
                }).join('') +
              '</select></div>' +
            '<div class="field span-2"><label for="qfText">기억하고 싶은 문장 <span class="req">*</span></label>' +
              '<textarea class="textarea" id="qfText" rows="4" maxlength="500" placeholder="마음에 닿은 문장을 그대로 적어 보세요." data-autofocus>' + UI.escape(draft.text) + '</textarea>' +
              '<div class="field-error" id="qfErr" hidden></div></div>' +
            '<div class="field"><label for="qfPage">페이지 <span class="opt">(선택 · 연속 페이지 OK)</span></label>' +
              '<input class="input" id="qfPage" type="text" maxlength="40" autocomplete="off" placeholder="예: 123 또는 123-125" value="' + (draft.page ? UI.escapeAttr(draft.page) : '') + '">' +
              '<div class="field-hint">‘123-125’, ‘123~125’, ‘12, 15’ 처럼 이어 읽은 쪽수를 그대로 적어도 돼요.</div></div>' +
          '</div>' +
        '</form>';

      var footer = function (handle) {
        var wrap = document.createElement('div');
        wrap.className = 'modal-foot-actions';
        if (existing) {
          var del = document.createElement('button');
          del.type = 'button'; del.className = 'btn btn-ghost btn-danger-text';
          del.innerHTML = UI.icon('trash', 15) + '<span>삭제</span>';
          del.style.marginRight = 'auto';
          wrap.appendChild(del);
          del.addEventListener('click', function () {
            UI.confirm({ title: '이 구절을 삭제할까요?', message: '구절을 어워드로 골라 두었다면 그 선택도 함께 풀려요.', confirmText: '삭제', danger: true })
              .then(function (ok) {
                if (!ok) return;
                Store.deleteQuote(existing.id);
                UI.toast('구절을 삭제했어요.');
                done('deleted', handle);
              });
          });
        }
        var cancel = document.createElement('button');
        cancel.type = 'button'; cancel.className = 'btn'; cancel.textContent = '취소';
        var save = document.createElement('button');
        save.type = 'button'; save.className = 'btn btn-primary';
        save.innerHTML = UI.icon('check', 16) + '<span>' + (existing ? '수정 저장' : '구절 저장') + '</span>';
        wrap.appendChild(cancel); wrap.appendChild(save);
        cancel.addEventListener('click', function () { done(null, handle); });
        save.addEventListener('click', function () { submit(handle); });
        return wrap;
      };

      var modal = UI.openModal({
        title: existing ? '구절 수정' : '구절 추가',
        body: body,
        footer: footer,
        onClose: function () { if (!settled) { settled = true; resolve(null); } }
      });

      /* 쪽수는 문자열 그대로 — ‘123-125’, ‘12, 15’ 같은 연속 페이지도 저장. 앞의 ‘p.’ 는 떼고 저장해요. */
      function cleanQuotePage(v) {
        var s = String(v === null || v === undefined ? '' : v).trim();
        if (!s || s === '0') return '';
        return s.replace(/^p\.\s*/i, '').replace(/^p\s+/i, '').trim().slice(0, 40);
      }

      var textEl = body.querySelector('#qfText');
      var bookEl = body.querySelector('#qfBook');
      var pageEl = body.querySelector('#qfPage');
      var errEl = body.querySelector('#qfErr');

      function submit(handle) {
        var text = textEl.value.trim();
        if (!text) {
          errEl.textContent = '문장을 입력해 주세요.';
          errEl.hidden = false;
          textEl.focus();
          return;
        }
        var payload = {
          bookId: bookEl.value,
          text: text,
          page: cleanQuotePage(pageEl.value)
        };
        var saved = existing ? Store.updateQuote(existing.id, payload) : Store.addQuote(payload);
        UI.toast(existing ? '구절을 수정했어요.' : '구절을 저장했어요.');
        done(saved, handle);
      }

      body.querySelector('#qfForm').addEventListener('submit', function (e) { e.preventDefault(); submit(modal); });
      textEl.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); submit(modal); }
      });
    });
  };
})();
