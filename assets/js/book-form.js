/*!
 * 수진님의 인생책장 — book-form.js
 * 책 추가 / 수정 / 삭제 모달 (모든 위젯에서 공용)
 *   const book = await BookshelfUI.openBookForm({ bookId: 'b1' })
 *   const book = await BookshelfUI.openBookForm({ defaults: { status: 'planned' } })
 *   → 저장한 책 객체, 삭제했으면 'deleted', 취소하면 null
 *
 * 표지·책등 사진은 직접 업로드(Canvas 리사이즈·압축 data URL)하거나 주소로 넣을 수 있어요.
 * 책등 사진은 4면(좌우·위아래) 흰 여백을 자동 감지해 잘라내고(spineTrim 좌우 0~48%, spineTrimY 위아래), 슬라이더로 좌우를 미세 조정합니다.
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

  function isDataImageUrl(u) { return /^data:image\//i.test(String(u || '').trim()); }
  function dataUrlBytes(u) {
    var i = String(u || '').indexOf(',');
    return i < 0 ? 0 : Math.round((u.length - i - 1) * 3 / 4);
  }
  function fmtBytes(b) {
    if (!(b >= 0)) return '';
    return b >= 1024 ? Math.round(b / 1024) + 'KB' : b + 'B';
  }
  function fmtPct(n) {
    n = Math.round(Number(n) * 10) / 10;
    return (Math.abs(n - Math.round(n)) < 0.05 ? String(Math.round(n)) : n.toFixed(1)) + '%';
  }
  function dataMetaText(url, meta) {
    var bytes = meta && meta.bytes ? meta.bytes : dataUrlBytes(url);
    if (meta && meta.w && meta.h) return meta.w + '×' + meta.h + ' · ' + fmtBytes(bytes);
    return fmtBytes(bytes);
  }
  function uploadErrorMsg(err) {
    var code = err && err.message;
    if (code === 'not-image') return '이미지 파일만 올릴 수 있어요. (JPG · PNG · WebP)';
    if (code === 'too-large') return '사진 파일이 너무 커요. 25MB 이하 사진을 골라 주세요.';
    if (code === 'no-file') return '고른 사진이 없어요.';
    return '사진을 불러오지 못했어요. 다른 파일로 다시 시도해 주세요.';
  }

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
      spineTrim: 0,
      spineTrimY: 0,
      pages: '',
      genre: defaults.genre || '',
      status: defaults.status || 'planned',
      startDate: defaults.startDate || '',
      finishDate: defaults.finishDate || '',
      rating: 0,
      review: '',
      favorite: false
    };
    draft.spineTrim = UI.normSpineTrim(draft.spineTrim);
    draft.spineTrimY = UI.normSpineTrimY(draft.spineTrimY);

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
            '<div class="field span-2"><label for="bfFullReview">긴 후기 · 독후감 <span class="opt">(글자 수 제한 없음)</span></label>' +
              '<textarea class="textarea textarea--long" id="bfFullReview" name="fullReview" rows="6" placeholder="책을 읽고 든 생각을 마음껏 적어 보세요. 길게 써도 노션 책 페이지 본문에 그대로 저장돼요.">' + UI.escape(draft.fullReview || '') + '</textarea>' +
              '<div class="field-hint">한줄평은 메모지·카드에, 긴 후기는 이 칸에 따로 저장돼요. 노션에서는 책 페이지 본문 ‘📖 긴 후기’에 들어가요.</div></div>' +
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
              '<div class="media-ctl">' +
                '<input class="input" id="bfCover" name="coverUrl" type="text" inputmode="url" placeholder="https://… 이미지 주소를 넣거나 사진을 올려 보세요" value="' + UI.escapeAttr(draft.coverUrl) + '">' +
                '<span class="media-badge" id="bfCoverBadge" hidden>' + UI.icon('image', 14) + '<span class="media-badge-txt">업로드된 사진 사용 중</span><small id="bfCoverMeta"></small></span>' +
                '<div class="media-btns">' +
                  '<button type="button" class="btn btn-sm" id="bfCoverUpload"></button>' +
                  '<button type="button" class="btn btn-sm media-del" id="bfCoverClear" hidden>삭제</button>' +
                '</div>' +
                '<input type="file" id="bfCoverFile" accept="image/*" hidden>' +
              '</div>' +
              '<div class="color-suggest" id="bfColorSuggest" hidden></div></div>' +
            '<div class="field span-2"><label for="bfSpine">책등 이미지 주소 <span class="opt">(선택)</span></label>' +
              '<div class="media-ctl">' +
                '<input class="input" id="bfSpine" name="spineUrl" type="text" inputmode="url" placeholder="https://… 세로 책등에 사진을 깔거나 사진을 올려 보세요" value="' + UI.escapeAttr(draft.spineUrl || '') + '">' +
                '<span class="media-badge" id="bfSpineBadge" hidden>' + UI.icon('image', 14) + '<span class="media-badge-txt">업로드된 사진 사용 중</span><small id="bfSpineMeta"></small></span>' +
                '<div class="media-btns">' +
                  '<button type="button" class="btn btn-sm" id="bfSpineUpload"></button>' +
                  '<button type="button" class="btn btn-sm media-del" id="bfSpineClear" hidden>삭제</button>' +
                '</div>' +
                '<input type="file" id="bfSpineFile" accept="image/*" hidden>' +
              '</div>' +
              '<div class="field-hint">비워 두면 제목·작가·장르로 만든 타이포 책등이 보여요. 주소를 넣거나 사진을 올리면 원본 비율 그대로 책등 폭이 맞춰지고, 사방(좌우·위아래) 흰 여백은 자동으로 잘라내요.</div>' +
              '<div class="spine-edit" id="bfSpineEdit">' +
                '<div class="spine-preview-box">' +
                  '<div class="spine-preview-stage" id="bfSpinePreview" aria-hidden="true"></div>' +
                  '<div class="spine-preview-cap">책등 미리보기</div>' +
                '</div>' +
                '<div class="spine-trim" id="bfSpineTrimWrap" hidden>' +
                  '<div class="spine-trim-head">' +
                    '<label for="bfSpineTrim">양쪽 여백 자르기</label>' +
                    '<output class="spine-trim-val" id="bfSpineTrimVal" for="bfSpineTrim">0%</output>' +
                    '<button type="button" class="spine-orig" id="bfSpineOriginal" aria-pressed="false" title="켜면 원본 그대로, 다시 누르면 자른 상태로 돌아가요">원본 그대로 쓰기</button>' +
                  '</div>' +
                  '<input type="range" class="range" id="bfSpineTrim" min="0" max="48" step="0.1" value="' + draft.spineTrim + '" aria-label="양쪽 여백 자르기 (%)">' +
                  '<div class="spine-trim-scale" aria-hidden="true"><span>0%</span><span>48%</span></div>' +
                  '<div class="spine-trim-hint" id="bfSpineTrimHint" hidden></div>' +
                '</div>' +
              '</div></div>' +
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
      var startInput = q('#bfStart'), finishInput = q('#bfFinish'), reviewInput = q('#bfReview'), fullReviewInput = q('#bfFullReview'), coverInput = q('#bfCover');
      var spineInput = q('#bfSpine'), colorSuggest = q('#bfColorSuggest');
      var colorInput = q('#bfColor'), favInput = q('#bfFav');
      var colorTouched = false, suggestHex = null, colorTimer = null;
      var starEl = q('#bfStar'), starFill = q('#bfStarFill'), starHit = q('#bfStarHit'), starValue = q('#bfStarValue');

      /* ---------- 사진 업로드 컨트롤 참조 ---------- */
      var coverBadge = q('#bfCoverBadge'), coverMeta = q('#bfCoverMeta'), coverUploadBtn = q('#bfCoverUpload'), coverClearBtn = q('#bfCoverClear'), coverFile = q('#bfCoverFile');
      var spineBadge = q('#bfSpineBadge'), spineMeta = q('#bfSpineMeta'), spineUploadBtn = q('#bfSpineUpload'), spineClearBtn = q('#bfSpineClear'), spineFile = q('#bfSpineFile');
      var spinePreviewStage = q('#bfSpinePreview'), trimWrap = q('#bfSpineTrimWrap'), trimRange = q('#bfSpineTrim');
      var trimVal = q('#bfSpineTrimVal'), trimHint = q('#bfSpineTrimHint'), origBtn = q('#bfSpineOriginal');

      var coverData = null, spineData = null;
      var spineInfo = { state: 'idle', autoPct: 0, autoPctY: 0 };
      var spineTouched = !!existing;
      var savedTrimBeforeOriginal = draft.spineTrim || 0;
      var savedTrimYBeforeOriginal = draft.spineTrimY || 0;
      var probeSeq = 0, spineProbeTimer = null;
      var coverMode = '', spineMode = '';

      /* ---------- 별점 ---------- */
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

      /* ---------- 상태 ---------- */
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
        q('#bfFavHint').textContent = finished ? '연도별 최대 3권이 책장에 표지로 서요' : '완독한 책만 인생작으로 고를 수 있어요';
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

      /* ---------- 색 선택 ---------- */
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

      /* 표지 이미지(주소 또는 업로드한 data URL)에서 대표색을 뽑아 제안 */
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

      /* ---------- 미리보기 (표지 + 책등) ---------- */
      var spineRaf = null;
      function scheduleSpinePreview() {
        if (spineRaf) return;
        if (typeof requestAnimationFrame === 'function') {
          spineRaf = requestAnimationFrame(function () { spineRaf = null; renderSpinePreview(); });
        } else {
          renderSpinePreview();
        }
      }

      function renderSpinePreview() {
        if (!spinePreviewStage) return;
        var url = spineInput.value.trim();
        var h = 128;
        var t = url ? UI.normSpineTrim(draft.spineTrim) : 0;
        var ty = url ? UI.normSpineTrimY(draft.spineTrimY) : 0;
        var previewBook = {
          title: titleInput.value.trim() || '제목 없음',
          author: authorInput.value.trim(),
          genre: genreInput.value.trim(),
          color: draft.color,
          favorite: false,
          spineUrl: url,
          spineTrim: t,
          spineTrimY: ty
        };
        var w;
        if (url) {
          var r = UI.getSpineRatio(url);
          var ratio = (r && r.ratio) ? r.ratio : 0.36;
          var fit = UI.spineImgWidth(ratio, h, t, ty);
          w = fit ? fit.w : 44;
        } else {
          var dm = UI.spineDims(previewBook, h / 150);
          w = dm.w; h = dm.h;
        }
        var c = UI.Color.norm(draft.color), ink = UI.Color.inkFor(c);
        spinePreviewStage.innerHTML = '<span class="bf-spine' + (url ? ' has-img' : '') + '" style="--c:' + c + ';--c-ink:' + ink + ';--w:' + w + 'px;--h:' + h + 'px">' +
          UI.spineInnerHTML(previewBook, { prefix: 'spine', w: w, h: h, no: 0, padTop: 22, padBottom: 22, max: 11, min: 6.5, ribbon: false }) +
        '</span>';
        spinePreviewStage.dataset.spineW = String(w);
        spinePreviewStage.dataset.spineH = String(h);
        spinePreviewStage.dataset.trim = String(t);
        spinePreviewStage.dataset.trimY = String(ty);
        spinePreviewStage.dataset.hasImg = url ? '1' : '0';
      }

      function updatePreview() {
        q('#bfPreview').innerHTML = UI.coverHTML({
          title: titleInput.value.trim() || '제목 없음',
          author: authorInput.value.trim(),
          color: draft.color,
          coverUrl: coverInput.value.trim()
        }, 'cover--md');
        scheduleSpinePreview();
      }
      titleInput.addEventListener('input', updatePreview);
      authorInput.addEventListener('input', updatePreview);
      genreInput.addEventListener('input', updatePreview);
      coverInput.addEventListener('input', function () { syncCoverUI(); updatePreview(); });
      coverInput.addEventListener('input', tryExtractColor);
      coverInput.addEventListener('change', tryExtractColor);

      /* ---------- 표지 업로드 UI ---------- */
      function syncCoverUI() {
        var url = coverInput.value.trim();
        var isData = isDataImageUrl(url);
        coverInput.hidden = isData;
        coverBadge.hidden = !isData;
        var mode = (isData ? 'data' : 'url') + (url ? '1' : '0');
        if (mode !== coverMode) {
          coverMode = mode;
          coverUploadBtn.innerHTML = UI.icon('image', 13) + '<span>' + (isData ? '사진 바꾸기' : '사진 업로드') + '</span>';
          coverClearBtn.hidden = !url;
        }
        if (isData) {
          var meta = dataMetaText(url, coverData);
          if (coverMeta.textContent !== meta) coverMeta.textContent = meta;
        }
      }

      function handleCoverFile(file) {
        UI.processImageFile(file, { kind: 'cover', maxHeight: 640, quality: 0.82 }).then(function (res) {
          coverInput.value = res.dataUrl;
          coverData = { w: res.width, h: res.height, bytes: res.bytes };
          syncCoverUI();
          updatePreview();
          tryExtractColor();
        }).catch(function (err) {
          UI.toast(uploadErrorMsg(err));
        });
      }
      coverUploadBtn.addEventListener('click', function () { coverFile.click(); });
      coverFile.addEventListener('change', function () {
        var f = coverFile.files && coverFile.files[0];
        coverFile.value = '';
        if (f) handleCoverFile(f);
      });
      coverClearBtn.addEventListener('click', function () {
        coverInput.value = '';
        coverData = null;
        clearTimeout(colorTimer);
        suggestHex = null;
        renderSuggest();
        syncCoverUI();
        updatePreview();
      });

      /* ---------- 책등 업로드 UI + 흰 여백 자르기 ---------- */
      function syncSpineTrimUI() {
        var url = spineInput.value.trim();
        var hasImg = !!url;
        var t = UI.normSpineTrim(draft.spineTrim);
        var ty = UI.normSpineTrimY(draft.spineTrimY);
        trimRange.value = String(t);
        trimRange.disabled = !hasImg;
        trimVal.textContent = fmtPct(t);
        var isOrig = hasImg && t === 0 && ty === 0;
        origBtn.classList.toggle('is-active', isOrig);
        origBtn.setAttribute('aria-pressed', String(isOrig));
        origBtn.disabled = !hasImg;
        var hint = '';
        if (hasImg) {
          if (spineInfo.state === 'loading') hint = '사진에서 흰 여백을 살펴보는 중…';
          else if (spineInfo.state === 'cors') hint = '외부 주소는 자동 여백 제거가 안 돼서, 아래 슬라이더로 양쪽을 잘라 쓰세요.';
          else if (spineInfo.state === 'failed') hint = '이미지를 불러오지 못했어요. 주소를 확인해 주세요.';
          else if (spineInfo.state === 'auto' || spineInfo.state === 'none') {
            var auto = UI.normSpineTrim(spineInfo.autoPct);
            var autoY = UI.normSpineTrimY(spineInfo.autoPctY);
            var autoDesc = '';
            if (auto > 0 && autoY > 0) autoDesc = '좌우 흰 여백 ' + fmtPct(auto) + ' · 위·아래 ' + fmtPct(autoY);
            else if (auto > 0) autoDesc = '양쪽 흰 여백 ' + fmtPct(auto) + '씩';
            else if (autoY > 0) autoDesc = '위·아래 흰 여백 ' + fmtPct(autoY) + '씩';
            if ((auto > 0 || autoY > 0) && Math.abs(t - auto) <= 0.5 && Math.abs(ty - autoY) <= 0.5) {
              hint = autoDesc + ' 자동으로 잘라냈어요.';
            } else if (t === 0 && ty === 0) {
              hint = (auto > 0 || autoY > 0) ? '원본 그대로예요 — 흰 여백이 그대로 보여요.' : '잘라낼 흰 여백이 없어 원본 그대로 꽂혀요.';
            } else if (t === 0) {
              hint = '좌우는 원본 그대로, 위·아래 흰 여백만 각 ' + fmtPct(ty) + ' 잘라냈어요.';
            } else if (t > auto + 0.5) {
              hint = '자동 감지(' + autoDesc + ')에서 양쪽 ' + fmtPct(t) + '로 더 잘랐어요.';
            } else if (auto > 0 || autoY > 0) {
              hint = '자동 감지(' + autoDesc + ')에서 양쪽 ' + fmtPct(t) + '로 줄였어요.';
            } else {
              hint = '양쪽을 ' + fmtPct(t) + ' 잘라냈어요.';
            }
          } else if (spineInfo.state === 'idle') {
            hint = t > 0 ? '양쪽을 ' + fmtPct(t) + ' 잘랐어요.' : (ty > 0 ? '위·아래를 ' + fmtPct(ty) + ' 잘랐어요.' : '');
          }
        }
        trimHint.hidden = !hint;
        trimHint.textContent = hint;
        trimHint.dataset.state = spineInfo.state || 'idle';
      }

      function syncSpineUI() {
        var url = spineInput.value.trim();
        var isData = isDataImageUrl(url);
        spineInput.hidden = isData;
        spineBadge.hidden = !isData;
        var mode = (isData ? 'data' : 'url') + (url ? '1' : '0');
        if (mode !== spineMode) {
          spineMode = mode;
          spineUploadBtn.innerHTML = UI.icon('image', 13) + '<span>' + (isData ? '사진 바꾸기' : '사진 업로드') + '</span>';
          spineClearBtn.hidden = !url;
        }
        if (isData) {
          var meta = dataMetaText(url, spineData);
          if (spineMeta.textContent !== meta) spineMeta.textContent = meta;
        }
        trimWrap.hidden = !url;
        syncSpineTrimUI();
      }

      function probeSpine(url) {
        var seq = ++probeSeq;
        var u = String(url || '').trim();
        if (!u) {
          spineInfo = { state: 'idle', autoPct: 0, autoPctY: 0 };
          syncSpineTrimUI();
          scheduleSpinePreview();
          return;
        }
        spineInfo = { state: 'loading', autoPct: 0, autoPctY: 0 };
        syncSpineTrimUI();
        UI.probeSpineTrim(u).then(function (res) {
          if (seq !== probeSeq || spineInput.value.trim() !== u) return;
          if (res.status === 'ok') {
            var pct = res.trim ? UI.normSpineTrim(res.trim.pct) : 0;
            var pctY = res.trim ? UI.normSpineTrimY(res.trim.pctY) : 0;
            spineInfo = { state: (pct > 0 || pctY > 0) ? 'auto' : 'none', autoPct: pct, autoPctY: pctY };
            if (!spineTouched) {
              draft.spineTrim = pct;
              draft.spineTrimY = pctY;
              if (pct > 0) savedTrimBeforeOriginal = pct;
              if (pctY > 0) savedTrimYBeforeOriginal = pctY;
            }
          } else if (res.status === 'cors') {
            spineInfo = { state: 'cors', autoPct: 0, autoPctY: 0 };
          } else if (res.status === 'failed' || res.status === 'timeout') {
            spineInfo = { state: 'failed', autoPct: 0, autoPctY: 0 };
          }
          syncSpineUI();
          scheduleSpinePreview();
        });
      }

      function handleSpineFile(file) {
        UI.processImageFile(file, { kind: 'spine', maxHeight: 640, quality: 0.85 }).then(function (res) {
          spineInput.value = res.dataUrl;
          spineData = { w: res.width, h: res.height, bytes: res.bytes };
          UI.setSpineRatio(res.dataUrl, res.width, res.height);
          var pct = res.trim ? UI.normSpineTrim(res.trim.pct) : 0;
          var pctY = res.trim ? UI.normSpineTrimY(res.trim.pctY) : 0;
          draft.spineTrim = pct;
          draft.spineTrimY = pctY;
          savedTrimBeforeOriginal = pct;
          savedTrimYBeforeOriginal = pctY;
          spineTouched = true;
          probeSeq++;
          spineInfo = { state: (pct > 0 || pctY > 0) ? 'auto' : 'none', autoPct: pct, autoPctY: pctY };
          syncSpineUI();
          scheduleSpinePreview();
        }).catch(function (err) {
          UI.toast(uploadErrorMsg(err));
        });
      }
      spineUploadBtn.addEventListener('click', function () { spineFile.click(); });
      spineFile.addEventListener('change', function () {
        var f = spineFile.files && spineFile.files[0];
        spineFile.value = '';
        if (f) handleSpineFile(f);
      });
      spineClearBtn.addEventListener('click', function () {
        clearTimeout(spineProbeTimer);
        probeSeq++;
        spineInput.value = '';
        spineData = null;
        draft.spineTrim = 0;
        draft.spineTrimY = 0;
        savedTrimBeforeOriginal = 0;
        savedTrimYBeforeOriginal = 0;
        spineInfo = { state: 'idle', autoPct: 0, autoPctY: 0 };
        spineTouched = false;
        lastProbedSpineUrl = null;
        syncSpineUI();
        scheduleSpinePreview();
      });

      var lastProbedSpineUrl = null;
      spineInput.addEventListener('input', function () {
        var u = spineInput.value.trim();
        spineTouched = false;
        spineData = null;
        draft.spineTrim = 0;
        draft.spineTrimY = 0;
        clearTimeout(spineProbeTimer);
        if (!u) {
          probeSeq++;
          spineInfo = { state: 'idle', autoPct: 0, autoPctY: 0 };
          lastProbedSpineUrl = null;
          syncSpineUI();
          scheduleSpinePreview();
          return;
        }
        if (u !== lastProbedSpineUrl) {
          spineInfo = { state: 'loading', autoPct: 0, autoPctY: 0 };
          syncSpineUI();
          scheduleSpinePreview();
          /* 외부 주소도 비율만큼은 바로 읽어 미리보기 폭을 실제 비율로 */
          UI.loadSpineRatio(u).then(function () {
            if (spineInput.value.trim() !== u) return;
            scheduleSpinePreview();
          });
          spineProbeTimer = setTimeout(function () {
            if (spineInput.value.trim() !== u) return;
            lastProbedSpineUrl = u;
            probeSpine(u);
          }, 550);
        }
      });

      trimRange.addEventListener('input', function () {
        var t = UI.normSpineTrim(parseFloat(trimRange.value));
        draft.spineTrim = t;
        spineTouched = true;
        if (t > 0) savedTrimBeforeOriginal = t;
        syncSpineTrimUI();
        scheduleSpinePreview();
      });

      origBtn.addEventListener('click', function () {
        if (!spineInput.value.trim()) return;
        var cur = UI.normSpineTrim(draft.spineTrim);
        var curY = UI.normSpineTrimY(draft.spineTrimY);
        spineTouched = true;
        if (cur > 0 || curY > 0) {
          savedTrimBeforeOriginal = cur;
          savedTrimYBeforeOriginal = curY;
          draft.spineTrim = 0;
          draft.spineTrimY = 0;
        } else {
          var back = savedTrimBeforeOriginal > 0 ? savedTrimBeforeOriginal : UI.normSpineTrim(spineInfo.autoPct);
          var backY = savedTrimYBeforeOriginal > 0 ? savedTrimYBeforeOriginal : UI.normSpineTrimY(spineInfo.autoPctY);
          if (back > 0 || backY > 0) {
            draft.spineTrim = back;
            draft.spineTrimY = backY;
          } else {
            UI.toast('자동으로 잘라낼 흰 여백이 없어요. 슬라이더로 직접 잘라 보세요.');
            return;
          }
        }
        syncSpineTrimUI();
        scheduleSpinePreview();
      });

      function clearErrors() {
        ['#bfTitleErr', '#bfDateErr', '#bfFavErr'].forEach(function (id) { var el = q(id); el.hidden = true; el.textContent = ''; });
        titleInput.classList.remove('is-invalid');
      }

      var saving = false;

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
        var coverUrlVal = coverInput.value.trim();
        var spineUrlVal = spineInput.value.trim();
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
          fullReview: fullReviewInput ? fullReviewInput.value.replace(/\s+$/, '') : '',
          color: UI.Color.norm(draft.color),
          coverUrl: coverUrlVal,
          spineUrl: spineUrlVal,
          spineTrim: spineUrlVal ? UI.normSpineTrim(draft.spineTrim) : 0,
          spineTrimY: spineUrlVal ? UI.normSpineTrimY(draft.spineTrimY) : 0,
          favorite: favorite
        };
        if (favorite && Store.isFavoriteLimitReached(payload, existing ? existing.id : null)) {
          var fe = q('#bfFavErr'); fe.textContent = '인생작은 연도별 3권까지예요. 먼저 다른 책의 인생작 표시를 해제해 주세요.'; fe.hidden = false;
          favInput.focus();
          return;
        }
        if (saving) return;
        saving = true;
        var saveBtn = handle && handle.el ? handle.el.querySelector('.modal-foot-actions .btn-primary') : null;
        if (saveBtn) saveBtn.disabled = true;
        function finishSave() { saving = false; if (saveBtn) saveBtn.disabled = false; }

        /* 사진(data:image/...)은 먼저 Worker KV에 올려 짧은 주소로 바꾼 뒤 저장 (노션 URL 길이 제한 해결 · 4:5 PNG CORS 유지) */
        var uploadStep = Promise.resolve();
        if (Store.uploadImage && (isDataImageUrl(coverUrlVal) || isDataImageUrl(spineUrlVal))) {
          uploadStep = Promise.all([
            isDataImageUrl(coverUrlVal) ? Store.uploadImage(coverUrlVal) : Promise.resolve(coverUrlVal),
            isDataImageUrl(spineUrlVal) ? Store.uploadImage(spineUrlVal) : Promise.resolve(spineUrlVal)
          ]).then(function (urls) {
            payload.coverUrl = urls[0] || '';
            payload.spineUrl = urls[1] || '';
          });
        }
        uploadStep.then(function () {
          var saved;
          if (existing) saved = Store.updateBook(existing.id, payload);
          else saved = Store.addBook(payload);
          var sr = Store.lastSaveResult || { ok: true };
          finishSave();
          if (!saved || sr.ok === false) {
            UI.toast(sr.quota ? '저장 공간이 부족해요. 오래된 사진이나 안 쓰는 책을 정리해 주세요' : '저장하지 못했어요. 잠시 후 다시 시도해 주세요.', 3800);
            return;
          }
          if (existing) UI.toast('『' + saved.title + '』 정보를 수정했어요.');
          else UI.toast('『' + saved.title + '』 을(를) 책장에 추가했어요.');
          done(saved, modal);
        }).catch(function () {
          finishSave();
          UI.toast('사진을 서버에 올리지 못했어요. 인터넷 연결을 확인하고 다시 시도해 주세요.', 3800);
        });
      }

      q('#bfForm').addEventListener('submit', function (e) { e.preventDefault(); submit(modal); });
      titleInput.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); submit(modal); } });

      /* ---------- 열릴 때 초기 상태 ---------- */
      syncStatus();
      syncRating();
      syncCoverUI();
      syncSpineUI();
      renderSpinePreview();
      updatePreview();

      /* 이미 올라가 있는 사진(data URL) 메타·비율 채우기 + 기존 책등 주소 자동 감지 안내 */
      (function hydrateFromExisting() {
        var cu = coverInput.value.trim();
        if (isDataImageUrl(cu)) {
          coverData = { bytes: dataUrlBytes(cu) };
          UI.loadImageFromSrc(cu).then(function (img) {
            if (coverInput.value.trim() !== cu) return;
            coverData = { w: img.naturalWidth, h: img.naturalHeight, bytes: dataUrlBytes(cu) };
            syncCoverUI();
          }).catch(function () {});
        }
        var su = spineInput.value.trim();
        if (su) {
          if (isDataImageUrl(su)) spineData = { bytes: dataUrlBytes(su) };
          UI.loadSpineRatio(su).then(function (r) {
            if (spineInput.value.trim() !== su) return;
            if (r && r.w && r.h) { spineData = { w: r.w, h: r.h, bytes: dataUrlBytes(su) }; syncSpineUI(); }
            scheduleSpinePreview();
          });
          lastProbedSpineUrl = su;
          probeSpine(su);
        }
        if (isDataImageUrl(cu)) tryExtractColor();
      })();
    });
  };
})();
