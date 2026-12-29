/*!
 * 수진님의 인생책장 — book-form.js
 * 책 추가 / 수정 / 삭제 모달 (모든 위젯에서 공용)
 *   const book = await BookshelfUI.openBookForm({ bookId: 'b1' })
 *   const book = await BookshelfUI.openBookForm({ defaults: { status: 'planned' } })
 *   → 저장한 책 객체, 삭제했으면 'deleted', 취소하면 null
 */
(function () {
  'use strict';
  var UI = window.BookshelfUI;

  var PALETTE = [
    { hex: '#1E242B', name: '차콜네이비' }, { hex: '#2D4036', name: '딥그린' }, { hex: '#5E2C30', name: '버건디' }, { hex: '#3A3835', name: '잉크그레이' },
    { hex: '#8A7355', name: '토프' }, { hex: '#B48A3E', name: '앤틱머스타드' }, { hex: '#C9BFA9', name: '린넨베이지' }, { hex: '#EAE7DF', name: '오프화이트' }
  ];
  var GENRES = ['문학', '소설', '시', '에세이', '인문', '비문학', '과학', '역사', '자기계발', 'SF', '판타지', '추리', '그림책', '만화'];

  function randomPalette(exclude) {
    var pool = PALETTE.filter(function (p) { return p.hex !== exclude; });
    return pool[Math.floor(Math.random() * pool.length)].hex;
  }

  UI.BOOK_PALETTE = PALETTE;
  UI.BOOK_GENRES = GENRES;

  UI.openBookForm = function (opts) {
    opts = opts || {};
    var Store = window.BookshelfStore;
    var existing = opts.bookId ? Store.getBook(opts.bookId) : null;
    var defaults = opts.defaults || {};

    var draft = existing ? JSON.parse(JSON.stringify(existing)) : {
      title: defaults.title || '',
      author: defaults.author || '',
      color: defaults.color || randomPalette(),
      coverUrl: '',
      spineUrl: '',
      pages: '',
      genre: defaults.genre || '',
      status: defaults.status || 'planned',
      startDate: defaults.startDate || '',
      finishDate: defaults.finishDate || '',
      rating: 0,
      review: '',
      favorite: false
    };

    return new Promise(function (resolve) {
      var settled = false;
      function done(value, handle) {
        if (settled) return;
        settled = true;
        resolve(value);
        if (handle) handle.close('action');
      }

      var body = document.createElement('div');
      body.className = 'book-form';
      body.innerHTML =
        '<div class="bf-top">' +
          '<div class="bf-preview" id="bfPreview" aria-hidden="true"></div>' +
          '<div class="bf-top-txt">' +
            '<div class="bf-eyebrow">' + (existing ? '책 정보 수정' : '새 책 추가') + '</div>' +
            '<p class="bf-guide">제목과 표지 색만 정해도 바로 책장에 꽂혀요. 읽는 동안 채워지는 정보는 나중에 언제든 고칠 수 있어요.</p>' +
          '</div>' +
        '</div>' +
        '<form id="bfForm" novalidate autocomplete="off">' +
          '<div class="form-grid">' +
            '<div class="field span-2"><label for="bfTitle">제목 <span class="req">*</span></label>' +
              '<input class="input" id="bfTitle" name="title" type="text" maxlength="80" placeholder="예: 작별인사" value="' + UI.escapeAttr(draft.title) + '" data-autofocus>' +
              '<div class="field-error" id="bfTitleErr" hidden></div></div>' +
            '<div class="field"><label for="bfAuthor">작가</label>' +
              '<input class="input" id="bfAuthor" name="author" type="text" maxlength="40" placeholder="예: 김영하" value="' + UI.escapeAttr(draft.author) + '"></div>' +
            '<div class="field"><label for="bfGenre">장르</label>' +
              '<input class="input" id="bfGenre" name="genre" type="text" list="bfGenreList" maxlength="20" placeholder="소설 · 인문 · SF …" value="' + UI.escapeAttr(draft.genre) + '">' +
              '<datalist id="bfGenreList">' + GENRES.map(function (g) { return '<option value="' + g + '"></option>'; }).join('') + '</datalist></div>' +
            '<div class="field"><label for="bfPages">쪽수</label>' +
              '<input class="input" id="bfPages" name="pages" type="number" min="0" max="9999" inputmode="numeric" placeholder="예: 320" value="' + (draft.pages ? UI.escapeAttr(draft.pages) : '') + '"></div>' +
            '<div class="field"><label>상태</label>' +
              '<div class="seg seg--status" id="bfStatus" role="group" aria-label="읽기 상태">' +
                '<button type="button" class="seg-btn' + (draft.status === 'planned' ? ' is-active' : '') + '" data-status="planned" aria-pressed="' + (draft.status === 'planned') + '">예정</button>' +
                '<button type="button" class="seg-btn' + (draft.status === 'reading' ? ' is-active' : '') + '" data-status="reading" aria-pressed="' + (draft.status === 'reading') + '">읽는 중</button>' +
                '<button type="button" class="seg-btn' + (draft.status === 'finished' ? ' is-active' : '') + '" data-status="finished" aria-pressed="' + (draft.status === 'finished') + '">완독</button>' +
              '</div></div>' +
            '<div class="field"><label for="bfStart">시작일</label>' +
              '<input class="input" id="bfStart" name="startDate" type="date" value="' + UI.escapeAttr(draft.startDate) + '"></div>' +
            '<div class="field"><label for="bfFinish">완독일</label>' +
              '<input class="input" id="bfFinish" name="finishDate" type="date" value="' + UI.escapeAttr(draft.finishDate) + '">' +
              '<div class="field-error" id="bfDateErr" hidden></div></div>' +
            '<div class="field span-2"><label id="bfStarLabel">별점</label>' +
              '<div class="star-field">' +
                '<div class="star-input" id="bfStar" role="slider" tabindex="0" aria-labelledby="bfStarLabel" aria-valuemin="0" aria-valuemax="5" aria-valuenow="' + (Number(draft.rating) || 0) + '">' +
                  '<span class="star-input-visual" aria-hidden="true"><span class="stars-base">' + UI.starRowSVG() + '</span><span class="stars-fill" id="bfStarFill">' + UI.starRowSVG() + '</span></span>' +
                  '<span class="star-input-hit" id="bfStarHit" aria-hidden="true"></span>' +
                '</div>' +
                '<span class="star-value" id="bfStarValue"></span>' +
                '<button type="button" class="link-btn" id="bfStarClear">별점 없음</button>' +
              '</div></div>' +
            '<div class="field span-2"><label for="bfReview">한줄평</label>' +
              '<textarea class="textarea" id="bfReview" name="review" rows="2" maxlength="240" placeholder="이 책을 한 문장으로 남긴다면?">' + UI.escape(draft.review) + '</textarea></div>' +
            '<div class="field span-2"><label for="bfColorLabel">표지 색</label>' +
              '<div class="color-row">' +
                '<div class="swatches" id="bfSwatches" role="group" aria-labelledby="bfColorLabel">' +
                  PALETTE.map(function (p) {
                    return '<button type="button" class="swatch' + (draft.color === p.hex ? ' is-active' : '') + '" data-color="' + p.hex + '" title="' + p.name + '" aria-label="' + p.name + ' 색" aria-pressed="' + (draft.color === p.hex) + '" style="--sw:' + p.hex + '"></button>';
                  }).join('') +
                '</div>' +
                '<label class="color-custom" title="직접 색 고르기"><input type="color" id="bfColor" value="' + UI.Color.norm(draft.color) + '" aria-label="직접 색 고르기"><span>직접 고르기</span></label>' +
              '</div></div>' +
            '<div class="field span-2"><label for="bfCover">표지 이미지 주소 <span class="opt">(선택)</span></label>' +
              '<input class="input" id="bfCover" name="coverUrl" type="url" placeholder="https://… 이미지 주소를 넣으면 표지로 보여요" value="' + UI.escapeAttr(draft.coverUrl) + '">' +
              '<div class="color-suggest" id="bfColorSuggest" hidden></div></div>' +
            '<div class="field span-2"><label for="bfSpine">책등 이미지 주소 <span class="opt">(선택)</span></label>' +
              '<input class="input" id="bfSpine" name="spineUrl" type="url" placeholder="https://… 세로 책등에 사진을 그대로 깔고 싶을 때" value="' + UI.escapeAttr(draft.spineUrl || '') + '">' +
              '<div class="field-hint">비워 두면 제목·작가·장르로 만든 타이포 책등이 보여요. 주소를 넣으면 사진의 가로:세로 비율 그대로 책등 폭이 맞춰져 잘림 없이 꽂혀요.</div></div>' +
            '<div class="field span-2"><label class="check-line" id="bfFavWrap"><input type="checkbox" id="bfFav"' + (draft.favorite ? ' checked' : '') + (draft.status === 'finished' ? '' : ' disabled') + '>' +
              '<span class="check-box" aria-hidden="true">' + UI.icon('check', 12) + '</span>' +
              '<span class="check-txt"><span class="check-mark">' + UI.icon('bookmark', 14) + '</span> 인생작으로 표시</span>' +
              '<span class="check-hint" id="bfFavHint"></span></label>' +
              '<div class="field-error" id="bfFavErr" hidden></div></div>' +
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
            UI.confirm({
              title: '『' + existing.title + '』을(를) 삭제할까요?',
              message: '이 책에 저장한 구절과 어워드 선택도 함께 지워져요. 되돌릴 수 없어요.',
              confirmText: '삭제',
              danger: true
            }).then(function (ok) {
              if (!ok) return;
              Store.deleteBook(existing.id);
              UI.toast('『' + existing.title + '』 을(를) 삭제했어요.');
              done('deleted', handle);
            });
          });
        }
        var cancel = document.createElement('button');
        cancel.type = 'button'; cancel.className = 'btn'; cancel.textContent = '취소';
        var save = document.createElement('button');
        save.type = 'button'; save.className = 'btn btn-primary';
        save.innerHTML = UI.icon('check', 14) + '<span>' + (existing ? '수정 저장' : '책장에 추가') + '</span>';
        wrap.appendChild(cancel); wrap.appendChild(save);
        cancel.addEventListener('click', function () { done(null, handle); });
        save.addEventListener('click', function () { submit(handle); });
        return wrap;
      };

      var modal = UI.openModal({
        title: existing ? '책 정보 수정' : '책 추가하기',
        body: body,
        footer: footer,
        className: 'modal--book',
        onClose: function () { if (!settled) { settled = true; resolve(null); } }
      });

      var q = function (sel) { return body.querySelector(sel); };
      var titleInput = q('#bfTitle'), authorInput = q('#bfAuthor'), genreInput = q('#bfGenre'), pagesInput = q('#bfPages');
      var startInput = q('#bfStart'), finishInput = q('#bfFinish'), reviewInput = q('#bfReview'), coverInput = q('#bfCover');
      var spineInput = q('#bfSpine'), colorSuggest = q('#bfColorSuggest');
      var colorInput = q('#bfColor'), favInput = q('#bfFav');
      var colorTouched = false, suggestHex = null, colorTimer = null;
      var starEl = q('#bfStar'), starFill = q('#bfStarFill'), starHit = q('#bfStarHit'), starValue = q('#bfStarValue');

      /* 별점 입력: 5칸 각각의 왼쪽 절반 = .5, 오른쪽 절반 = 1.0 */
      var hitHtml = '';
      for (var i = 0; i < 5; i++) hitHtml += '<button type="button" class="star-hit" data-star="' + i + '" tabindex="-1" aria-label="' + (i + 1) + '점"></button>';
      starHit.innerHTML = hitHtml;

      function syncRating() {
        var r = Number(draft.rating) || 0;
        starFill.style.width = (r / 5 * 100) + '%';
        starEl.setAttribute('aria-valuenow', r);
        starValue.textContent = r > 0 ? (r + ' / 5') : '아직 없음';
      }
      starHit.addEventListener('click', function (e) {
        var btn = e.target.closest('.star-hit');
        if (!btn) return;
        var idx = Number(btn.dataset.star);
        var rect = btn.getBoundingClientRect();
        var half = (e.clientX < rect.left + rect.width / 2) ? 0.5 : 0;
        draft.rating = idx + (half ? half : 1);
        syncRating();
      });
      starEl.addEventListener('keydown', function (e) {
        var r = Number(draft.rating) || 0;
        if (e.key === 'ArrowRight' || e.key === 'ArrowUp') { draft.rating = Math.min(5, r + 0.5); syncRating(); e.preventDefault(); }
        else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') { draft.rating = Math.max(0, r - 0.5); syncRating(); e.preventDefault(); }
        else if (e.key === 'Home') { draft.rating = 0; syncRating(); e.preventDefault(); }
        else if (e.key === 'End') { draft.rating = 5; syncRating(); e.preventDefault(); }
      });
      q('#bfStarClear').addEventListener('click', function () { draft.rating = 0; syncRating(); });

      /* 상태 */
      var statusWrap = q('#bfStatus');
      function syncStatus() {
        statusWrap.querySelectorAll('[data-status]').forEach(function (b) {
          var on = b.dataset.status === draft.status;
          b.classList.toggle('is-active', on);
          b.setAttribute('aria-pressed', String(on));
        });
        var finished = draft.status === 'finished';
        favInput.disabled = !finished;
        q('#bfFavWrap').classList.toggle('is-disabled', !finished);
        q('#bfFavHint').textContent = finished ? '연도별 최대 2권이 책장에 표지로 서요' : '완독한 책만 인생작으로 고를 수 있어요';
        if (!finished) { favInput.checked = false; }
      }
      statusWrap.addEventListener('click', function (e) {
        var btn = e.target.closest('[data-status]');
        if (!btn) return;
        draft.status = btn.dataset.status;
        if (draft.status === 'reading' && !startInput.value) startInput.value = UI.todayISO();
        if (draft.status === 'finished' && !finishInput.value) finishInput.value = UI.todayISO();
        syncStatus();
        updatePreview();
      });

      /* 색 선택 */
      function renderSuggest() {
        if (!suggestHex) { colorSuggest.hidden = true; colorSuggest.innerHTML = ''; return; }
        var applied = UI.Color.norm(draft.color) === suggestHex;
        colorSuggest.hidden = false;
        colorSuggest.innerHTML = '<span class="color-suggest-dot" style="--sw:' + suggestHex + '" aria-hidden="true"></span>' +
          '<span>표지에서 뽑은 대표색 <b>' + suggestHex.toUpperCase() + '</b>' + (applied ? ' — 책 색에 적용 중' : '') + '</span>' +
          (applied ? '' : '<button type="button" class="link-btn" data-apply-color="' + suggestHex + '">이 색 적용</button>');
      }
      colorSuggest.addEventListener('click', function (e) {
        var btn = e.target.closest('[data-apply-color]');
        if (!btn) return;
        draft.color = btn.dataset.applyColor;
        colorTouched = true;
        syncColor();
      });
      function syncColor() {
        var c = UI.Color.norm(draft.color);
        body.querySelectorAll('.swatch').forEach(function (b) {
          var on = b.dataset.color === c;
          b.classList.toggle('is-active', on);
          b.setAttribute('aria-pressed', String(on));
        });
        colorInput.value = c;
        renderSuggest();
        updatePreview();
      }
      q('#bfSwatches').addEventListener('click', function (e) {
        var b = e.target.closest('.swatch');
        if (!b) return;
        draft.color = b.dataset.color;
        colorTouched = true;
        syncColor();
      });
      colorInput.addEventListener('input', function () { draft.color = colorInput.value; colorTouched = true; syncColor(); });

      /* 표지 이미지 주소에서 대표색을 뽑아 제안 (같은 출처/CORS 허용일 때만 · 실패하면 기존 색 유지) */
      function tryExtractColor() {
        clearTimeout(colorTimer);
        var url = coverInput.value.trim();
        if (!/^https?:\/\//i.test(url) && !/^data:image\//i.test(url)) {
          suggestHex = null;
          renderSuggest();
          return;
        }
        colorTimer = setTimeout(function () {
          UI.extractDominantColor(url).then(function (hex) {
            if (coverInput.value.trim() !== url) return;
            if (!hex) return;
            suggestHex = hex;
            if (!existing && !colorTouched) {
              draft.color = hex;
              syncColor();
            } else {
              renderSuggest();
            }
          });
        }, 450);
      }

      function updatePreview() {
        q('#bfPreview').innerHTML = UI.coverHTML({
          title: titleInput.value.trim() || '제목 없음',
          author: authorInput.value.trim(),
          color: draft.color,
          coverUrl: coverInput.value.trim()
        }, 'cover--md');
      }
      titleInput.addEventListener('input', updatePreview);
      authorInput.addEventListener('input', updatePreview);
      coverInput.addEventListener('input', updatePreview);
      coverInput.addEventListener('input', tryExtractColor);
      coverInput.addEventListener('change', tryExtractColor);

      function clearErrors() {
        ['#bfTitleErr', '#bfDateErr', '#bfFavErr'].forEach(function (id) { var el = q(id); el.hidden = true; el.textContent = ''; });
        titleInput.classList.remove('is-invalid');
      }

      function submit(handle) {
        clearErrors();
        var title = titleInput.value.trim();
        if (!title) {
          var te = q('#bfTitleErr'); te.textContent = '책 제목을 입력해 주세요.'; te.hidden = false;
          titleInput.classList.add('is-invalid'); titleInput.focus();
          return;
        }
        var startDate = startInput.value || '';
        var finishDate = finishInput.value || '';
        if (startDate && finishDate && finishDate < startDate) {
          var de = q('#bfDateErr'); de.textContent = '완독일은 시작일보다 빠를 수 없어요.'; de.hidden = false;
          finishInput.focus();
          return;
        }
        var favorite = favInput.checked && draft.status === 'finished';
        var payload = {
          title: title,
          author: authorInput.value.trim(),
          genre: genreInput.value.trim(),
          pages: pagesInput.value ? Math.max(0, parseInt(pagesInput.value, 10) || 0) : 0,
          status: draft.status,
          startDate: startDate,
          finishDate: finishDate,
          rating: Number(draft.rating) || 0,
          review: reviewInput.value.trim(),
          color: UI.Color.norm(draft.color),
          coverUrl: coverInput.value.trim(),
          spineUrl: spineInput.value.trim(),
          favorite: favorite
        };
        if (favorite && Store.isFavoriteLimitReached(payload, existing ? existing.id : null)) {
          var fe = q('#bfFavErr'); fe.textContent = '인생작은 연도별 2권까지예요. 먼저 다른 책의 인생작 표시를 해제해 주세요.'; fe.hidden = false;
          favInput.focus();
          return;
        }
        var saved;
        if (existing) {
          saved = Store.updateBook(existing.id, payload);
          UI.toast('『' + saved.title + '』 정보를 수정했어요.');
        } else {
          saved = Store.addBook(payload);
          UI.toast('『' + saved.title + '』 을(를) 책장에 추가했어요.');
        }
        done(saved, handle);
      }

      q('#bfForm').addEventListener('submit', function (e) { e.preventDefault(); submit(modal); });
      titleInput.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); submit(modal); } });

      syncStatus();
      syncRating();
      updatePreview();
    });
  };
})();
