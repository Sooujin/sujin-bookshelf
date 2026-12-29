/*!
 * 수진님의 인생책장 — shelf.js (연간 / 전체 책장 위젯 · 에디토리얼 매거진)
 * - 퓨어 화이트 케이스 위 매트 블랙 선반, 깊은 단행본 색 책등, 인생작은 표지 정면 + 책갈피 리본
 * - 오른쪽에 그 해의 책 인덱스 리스트
 * - 연도 필터 · 인생작 표지 토글 · 4:5 SNS 이미지 저장(Canvas → PNG)
 */
(function () {
  'use strict';
  var UI = window.BookshelfUI;
  var Store = window.BookshelfStore;
  var C = UI.Color;
  var esc = UI.escape;

  /* 책등 크기: 쪽수에 따른 두께 차이 + 미세한 판형(높이) 리듬 — common.js의 spineDims와 동일 */
  function spineDims(book) { return UI.spineDims(book); }

  var state = {
    filter: 'all',
    faces: UI.lsGet('sujin-bookshelf:faces', '1') !== '0'
  };

  var stage, chipsEl, faceToggle, saveBtn;
  var footEl, footDesktopHTML, footStackHTML;
  var lastWidth = 0;
  var resizeTimer = null;

  function loadRatios(books) {
    return Promise.all([UI.loadSpineRatios(books), UI.loadCoverRatios(books)]);
  }

  function init() {
    stage = document.getElementById('shelfStage');
    chipsEl = document.getElementById('yearChips');
    faceToggle = document.getElementById('faceToggle');
    saveBtn = document.getElementById('saveShelfBtn');
    if (!stage) return;

    footEl = document.querySelector('.shelf-foot');
    if (footEl) {
      footDesktopHTML = footEl.innerHTML;
      footStackHTML = '책등을 누르면 한줄평과 별점이 보입니다 <span class="dot">·</span> 인생작 표시를 켜면 인생작 책등에 책갈피 리본이 내려옵니다';
    }

    faceToggle.checked = state.faces;

    chipsEl.addEventListener('click', function (e) {
      var chip = e.target.closest('[data-year]');
      if (!chip) return;
      state.filter = chip.dataset.year;
      render();
    });
    faceToggle.addEventListener('change', function () {
      state.faces = faceToggle.checked;
      UI.lsSet('sujin-bookshelf:faces', state.faces ? '1' : '0');
      render();
    });
    saveBtn.addEventListener('click', onSaveImage);

    Store.init().then(function () { return loadRatios(Store.getBooks()); }).then(function () { render(); });
    Store.subscribe(function () {
      loadRatios(Store.getBooks()).then(function () { render(); });
    });

    if (window.ResizeObserver) {
      new ResizeObserver(function (entries) {
        var w = Math.round(entries[0].contentRect.width);
        if (Math.abs(w - lastWidth) < 6) return;
        clearTimeout(resizeTimer);
        resizeTimer = setTimeout(function () { render(); }, 120);
      }).observe(stage);
    } else {
      window.addEventListener('resize', function () {
        clearTimeout(resizeTimer);
        resizeTimer = setTimeout(function () { render(); }, 150);
      });
    }
  }

  function finishedByYear(books, year) {
    return books.filter(function (b) {
      return b.status === 'finished' && b.finishDate && Number(b.finishDate.slice(0, 4)) === year;
    }).sort(function (a, b) {
      return String(a.finishDate).localeCompare(String(b.finishDate)) || String(a.createdAt).localeCompare(String(b.createdAt));
    });
  }

  /* 전체 탭: 연도 구분 없이 완독한 책을 읽은 순서대로(오래된 책 → 최근 책)
     기준 날짜 = finishDate || startDate || '' 오름차순 · 날짜가 없으면 맨 뒤 · 동률이면 제목 가나다순 */
  function chronoKey(b) { return b.finishDate || b.startDate || ''; }
  function chronoCompare(a, b) {
    var ka = chronoKey(a), kb = chronoKey(b);
    if (!ka && !kb) return String(a.title || '').localeCompare(String(b.title || ''), 'ko');
    if (!ka) return 1;
    if (!kb) return -1;
    return ka.localeCompare(kb) || String(a.title || '').localeCompare(String(b.title || ''), 'ko');
  }
  function allFinishedChrono(books) {
    var list = [];
    Store.getShelfYears().forEach(function (y) { list = list.concat(finishedByYear(books, y)); });
    return list.sort(chronoCompare);
  }
  /* 한 해의 인생작 표지 id: 연도마다 최대 3권 규칙 그대로 — 그 해에서 먼저 읽은 인생작 3권까지 */
  function favIdsOfList(list, facesOn) {
    var ids = {};
    if (!facesOn) return ids;
    list.filter(function (b) { return b.favorite; }).slice(0, 3).forEach(function (b) { ids[b.id] = 1; });
    return ids;
  }
  /* 전체 탭에서 정면 표지로 설 인생작 */
  function favFaceIds(books, facesOn) {
    var ids = {};
    if (!facesOn) return ids;
    Store.getShelfYears().forEach(function (y) {
      var yIds = favIdsOfList(finishedByYear(books, y), true);
      Object.keys(yIds).forEach(function (k) { ids[k] = 1; });
    });
    return ids;
  }

  function renderChips(years, books) {
    var total = 0;
    years.forEach(function (y) { total += finishedByYear(books, y).length; });
    var html = '<button type="button" class="chip' + (state.filter === 'all' ? ' is-active' : '') + '" data-year="all" role="tab" aria-selected="' + (state.filter === 'all') + '">전체 <small>' + total + '</small></button>';
    years.forEach(function (y) {
      var active = String(state.filter) === String(y);
      html += '<button type="button" class="chip' + (active ? ' is-active' : '') + '" data-year="' + y + '" role="tab" aria-selected="' + active + '">' + y + ' <small>' + finishedByYear(books, y).length + '</small></button>';
    });
    chipsEl.innerHTML = html;
  }

  function pack(items, avail, gap) {
    var rows = [], row = [], x = 0;
    items.forEach(function (it) {
      var need = (row.length ? gap : 0) + it.w;
      if (row.length && x + need > avail) {
        rows.push(row); row = []; x = 0; need = it.w;
      }
      row.push(it);
      x += need;
    });
    if (row.length) rows.push(row);
    return rows;
  }

  function itemHTML(it) {
    var b = it.book;
    var c = C.norm(b.color);
    var ink = C.inkFor(c);
    if (it.type === 'face') {
      return '<button type="button" class="book-face" data-book-id="' + esc(b.id) + '" title="' + esc(b.title) + '" aria-label="인생작 ' + esc(b.title) + ' — 책 정보 보기" style="--c-ink:' + ink + ';--face-w:' + it.w + 'px;--cover-w:' + it.coverW + 'px">' +
        '<span class="face-tag" aria-hidden="true">Favourite · 인생작</span>' +
        '<span class="face-cover">' + UI.coverHTML(b, 'cover--face') + '<span class="face-ribbon" aria-hidden="true"></span></span>' +
      '</button>';
    }
    return '<button type="button" class="spine' + (b.favorite ? ' has-fav' : '') + (b.spineUrl ? ' has-img' : '') + '" data-book-id="' + esc(b.id) + '" title="' + esc(b.title) + '" aria-label="' + esc(b.title) + ' — 책 정보 보기" style="--c:' + c + ';--c-ink:' + ink + ';--w:' + it.w + 'px;--h:' + it.h + 'px">' +
      UI.spineInnerHTML(b, { prefix: 'spine', w: it.w, h: it.h, no: it.no, padTop: 28, padBottom: 28, max: 12.5, min: 8, ribbon: true }) +
    '</button>';
  }

  function indexHTML(listLabel, list) {
    if (!list.length) return '';
    var rows = list.map(function (b, i) {
      var meta = [];
      if (b.rating > 0) meta.push('<span class="idx-rate" title="별점 ' + b.rating + '점">' + UI.icon('star', 10) + '<span>' + Number(b.rating).toFixed(1) + '</span></span>');
      if (b.favorite) meta.push('<span class="idx-fav" title="인생작">' + UI.icon('bookmarkFill', 11) + '</span>');
      var sub = (b.author ? esc(b.author) + ' · ' : '') + (b.finishDate ? UI.fmtDate(b.finishDate, 'iso') + ' 완독' : '완독') + (b.pages ? ' · ' + b.pages + '쪽' : '');
      return '<li><button type="button" class="idx-row" data-book-id="' + esc(b.id) + '" aria-label="' + esc(b.title) + ' — 책 정보 보기">' +
        '<span class="idx-no">' + String(i + 1).padStart(2, '0') + '</span>' +
        '<span class="idx-main"><span class="idx-title">' + esc(b.title) + '</span><span class="idx-sub">' + sub + '</span></span>' +
        '<span class="idx-meta">' + meta.join('') + '</span>' +
      '</button></li>';
    }).join('');
    return '<aside class="shelf-index" aria-label="' + esc(listLabel) + '">' +
      '<div class="idx-head"><b>Index</b><span>' + list.length + ' titles</span></div>' +
      '<ol class="idx-list">' + rows + '</ol>' +
    '</aside>';
  }

  /* 화면 폭에 따른 책장 배치 값 — shelf.css의 미디어 쿼리와 1:1로 맞춤
     미디어 쿼리는 창 폭(window.innerWidth) 기준이라 여기서도 window.innerWidth로 판단해요 */
  function layoutMetrics() {
    var vw = window.innerWidth || document.documentElement.clientWidth || 1024;
    var isEmbed = document.documentElement.classList.contains('is-embed');
    if (isEmbed) {
      if (vw <= 560) return { two: false, indexW: 0, gapW: 18, casePadX: 12, booksPadX: 2, bookGap: 2, faceW: 120, faceH: 192, faceCoverW: 100, faceCoverH: 140 };
      if (vw <= 700) return { two: false, indexW: 0, gapW: 22, casePadX: 14, booksPadX: 4, bookGap: 3, faceW: 126, faceH: 196, faceCoverW: 104, faceCoverH: 144 };
      if (vw <= 940) return { two: true, indexW: 204, gapW: 20, casePadX: 12, booksPadX: 4, bookGap: 3, faceW: 126, faceH: 196, faceCoverW: 104, faceCoverH: 144 };
      return { two: true, indexW: 236, gapW: 24, casePadX: 14, booksPadX: 4, bookGap: 3, faceW: 136, faceH: 206, faceCoverW: 112, faceCoverH: 156 };
    }
    if (vw <= 560) return { two: false, indexW: 0, gapW: 18, casePadX: 12, booksPadX: 2, bookGap: 2, faceW: 120, faceH: 192, faceCoverW: 100, faceCoverH: 140 };
    if (vw <= 940) return { two: false, indexW: 0, gapW: 22, casePadX: 22, booksPadX: 6, bookGap: 3, faceW: 136, faceH: 206, faceCoverW: 112, faceCoverH: 156 };
    return { two: true, indexW: 312, gapW: 44, casePadX: 22, booksPadX: 6, bookGap: 3, faceW: 136, faceH: 206, faceCoverW: 112, faceCoverH: 156 };
  }

  /* 인생작 정면 표지: 사진이 있으면 원본 가로:세로 비율에 맞춰 표지 폭을 자연스럽게 맞춤(잘림 0)
     아주 길쭉하거나(비율 0.26 미만) 아주 가로로 넓은 사진(비율 1.13 초과)만 폭을 제한하고, 그때는 contain 으로 사방 잘림 없이 보여요 */
  var FACE_COVER_MIN_R = 40 / 156;
  var FACE_COVER_MAX_R = 176 / 156;
  function faceCoverWidth(b, coverH) {
    var k = coverH / 156;
    var cw = 112 * k;
    if (b.coverUrl) {
      var r = UI.getCoverRatio(b.coverUrl);
      if (r && r.ratio) cw = Math.max(FACE_COVER_MIN_R * coverH, Math.min(FACE_COVER_MAX_R * coverH, coverH * r.ratio));
    }
    return Math.round(cw * 10) / 10;
  }
  function faceItemSize(b, m) {
    var cw = faceCoverWidth(b, m.faceCoverH);
    return { coverW: cw, w: Math.round((cw + (m.faceW - m.faceCoverW)) * 10) / 10 };
  }

  /* 책등 하나의 배치 크기: 책등 사진(spineUrl)이 있으면 잘라낸 알맹이의 가로:세로 비율 × 높이로 폭을 딱 맞춤 */
  function spineItem(b, seqNo) {
    var dm = spineDims(b);
    var w = dm.w;
    if (b.spineUrl) {
      var r = UI.getSpineRatio(b.spineUrl);
      if (r && r.ratio) {
        var fit = UI.spineImgWidth(r.ratio, dm.h, b.spineTrim, b.spineTrimY);
        if (fit) w = fit.w;
      }
    }
    return { type: 'spine', book: b, w: w, h: dm.h, no: seqNo };
  }

  /* ============================================================
   * 모바일 가로 북 스택(책 탑) 모드 — ≤600px 에서만
   *   책등을 눕혀 아래(오래된 책) → 위(최근 책)로 차곡차곡 쌓은 책 탑
   *   · 타이포 책등: 장르 · 제목 · 저자 · 하드커버 제본 밴드
   *   · 책등 사진: 세로 사진을 rotate(-90deg)로 눕혀 spineTrim/spineTrimY 크롭 비율 그대로 꽉 차게
   *   · 두께는 쪽수(약 26~44px), 너비·좌우 오프셋은 해시 기반(안정적)
   * ============================================================ */
  var STACK_MAX_W = 600;

  function isStackMode() {
    var vw = window.innerWidth || document.documentElement.clientWidth || 1024;
    return vw <= STACK_MAX_W;
  }

  function fmtInt(n) {
    return String(Math.round(Number(n) || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  }

  /* 눕힌 책 한 권의 두께(px): 쪽수에 따른 자연스러운 리듬(약 26~44px) + 작은 해시 지터 */
  function stackThickness(b) {
    var pages = Math.max(0, Number(b && b.pages) || 220);
    var seed = UI.hashStr((b && (b.id || b.title)) || 'book');
    var t = 26 + Math.min(18, pages / 22);
    t += ((seed % 5) - 2) * 0.6;
    return Math.round(Math.max(26, Math.min(44, t)) * 10) / 10;
  }

  /* 스택 한 권 배치 값 { sw(가로 길이), sh(두께), sx(왼쪽 오프셋), photo(있으면 크롭 비율) } */
  function stackPlacement(b, innerW) {
    var seed = UI.hashStr((b.id || b.title || 'book') + '|stack');
    var sh = stackThickness(b);
    var sw = innerW * (0.76 + (seed % 19) / 100);     /* 76~94% */
    var photo = null;

    if (b.spineUrl) {
      var r = UI.getSpineRatio(b.spineUrl);
      if (r && r.ratio > 0) {
        var tx = UI.normSpineTrim(b.spineTrim) / 100;
        var ty = UI.normSpineTrimY(b.spineTrimY) / 100;
        var w2h = r.ratio * (1 - 2 * tx) / Math.max(0.04, 1 - 2 * ty);   /* 알맹이 세로 비율(두께/길이) */
        if (w2h > 0) {
          var R = 1 / w2h;                           /* 눕힌 책등의 길이 / 두께 */
          sw = sh * R;
          var maxW = innerW * 0.94;
          var minW = innerW * 0.58;
          if (sw > maxW) { sw = maxW; sh = sw / R; }
          else if (sw < minW) { sw = minW; sh = sw / R; if (sh > 54) { sh = 54; sw = sh * R; } }
          sw = Math.round(sw * 10) / 10;
          sh = Math.round(sh * 10) / 10;
          photo = {
            tx: tx, ty: ty,
            /* 회전 전 <img> 표시 크기 — 알맹이(트림 제외)가 박스에 정확히 차도록 */
            pw: Math.round((sh / Math.max(0.04, 1 - 2 * tx)) * 10) / 10,
            ph: Math.round((sw / Math.max(0.04, 1 - 2 * ty)) * 10) / 10
          };
        }
      }
    }

    var base = (innerW - sw) / 2;
    var amp = Math.min(14, 6 + ((seed >>> 5) % 9));   /* ±6~14px */
    var sign = ((seed >>> 10) & 1) ? 1 : -1;
    var sx = base + sign * amp;
    sx = Math.max(Math.max(0, base - 14), Math.min(Math.min(innerW - sw, base + 14), sx));
    return { sw: sw, sh: sh, sx: Math.round(sx * 10) / 10, photo: photo };
  }

  /* 가로 타이포 책등 글자 배치: 두께에 맞는 글자 크기 → 한 줄에 안 들어가면 두 줄(두꺼운 책) 또는 저자 숨김 */
  function stackTypeLayout(b, sw, sh, no) {
    var fsBase = Math.min(15.5, Math.max(12, 10 + sh * 0.125));
    var units = 0;
    Array.from(String(b.title || '')).forEach(function (ch) {
      if (ch === ' ') units += 0.34;
      else if (/[\u1100-\uD7A3]/.test(ch)) units += 1;
      else units += 0.6;
    });
    if (!(units > 0)) units = 1;
    var markLen = Array.from(UI.spineMark(b, no)).length;
    var authorLen = Array.from(String(b.author || '')).length;
    var genreW = Math.max(18, markLen * 8.4 + 10);
    var authorW = authorLen ? Math.min(92, authorLen * 9.2 + 10) : 0;
    var pad = 44;                                   /* 좌우 여백 22px×2 */
    var gaps = authorLen ? 16 : 8;
    var avail = sw - pad - genreW - authorW - gaps;
    var cls = '';
    var fs = fsBase;

    if (units * fsBase > avail) {
      var fit = avail / units;
      if (fit >= 11) {
        fs = fit;
      } else if (sh >= 33) {
        var fs2 = Math.min(fsBase, (avail * 2) / units, (sh - 7) / 2.36);
        if (fs2 >= 10.5) { fs = fs2; cls += ' is-2line'; }
        else { cls += ' is-noauthor'; avail = sw - pad - genreW - 8; fs = Math.min(fsBase, avail / units); }
      } else {
        cls += ' is-noauthor';
        avail = sw - pad - genreW - 8;
        fs = Math.min(fsBase, avail / units);
      }
    }
    fs = Math.max(10, Math.min(fsBase, fs));
    return { fs: Math.round(fs * 100) / 100, cls: cls };
  }

  function stackItemHTML(b, idx, innerW) {
    var c = C.norm(b.color);
    var ink = C.inkFor(c);
    var pl = stackPlacement(b, innerW);
    var hasImg = !!pl.photo;
    var cls = 'stack-book' + (hasImg ? ' has-img' : '') + (b.favorite ? ' has-fav' : '');
    var style = '--c:' + c + ';--c-ink:' + ink + ';--sw:' + pl.sw + 'px;--sh:' + pl.sh + 'px;--sx:' + pl.sx + 'px';
    if (hasImg) {
      style += ';--pw:' + pl.photo.pw + 'px;--ph:' + pl.photo.ph + 'px';
    } else {
      var tl = stackTypeLayout(b, pl.sw, pl.sh, idx + 1);
      cls += tl.cls;
      style += ';--fs:' + tl.fs + 'px';
    }
    var label = b.title + (b.favorite ? ' (인생작)' : '') + ' — 책 정보 보기';
    var html = '<button type="button" class="' + cls + '" data-book-id="' + esc(b.id) + '" title="' + esc(b.title) + '" aria-label="' + esc(label) + '" style="' + style + '">' +
      '<span class="stack-typo" aria-hidden="true">' +
        '<span class="stack-genre">' + esc(UI.spineMark(b, idx + 1)) + '</span>' +
        '<span class="stack-title">' + esc(b.title) + '</span>' +
        (b.author ? '<span class="stack-author">' + esc(b.author) + '</span>' : '') +
      '</span>';
    if (!hasImg) {
      var single = UI.spineIsNonfiction(b) ? ' is-single' : '';
      html += '<span class="stack-band stack-band--l' + single + '" aria-hidden="true"></span>' +
        '<span class="stack-band stack-band--r' + single + '" aria-hidden="true"></span>';
    } else {
      html += '<span class="stack-media" aria-hidden="true"><img class="stack-img" src="' + UI.escapeAttr(b.spineUrl) + '" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="var h=this.closest(\'.has-img\');if(h)h.classList.remove(\'has-img\');this.parentNode.remove();"></span>';
    }
    if (b.favorite && state.faces) html += '<span class="stack-ribbon" aria-hidden="true"></span>';
    html += '</button>';
    return html;
  }

  function stackSummaryHTML(list) {
    var pages = 0;
    list.forEach(function (b) { var p = Number(b.pages); if (p > 0) pages += p; });
    return '<b>총 ' + list.length + '권</b>' + (pages ? '<span class="dot"> · </span>' + fmtInt(pages) + 'p' : '');
  }

  /* 모바일(≤600px) 가로 북 스택 섹션 — 연도 탭·전체 탭 모두 같은 책 탑 틀 */
  function stackSectionHTML(label, list, seq, opts) {
    var width = stage.clientWidth || 343;
    /* 케이스 좌우 테두리(1px×2) + 패딩(12px×2) — shelf.css의 ≤600px 케이스 패딩과 일치 */
    var innerW = Math.max(180, width - 2 - 24);
    var favTotal = list.filter(function (b) { return b.favorite; }).length;
    var sub = list.length + ' Books · ' + list.length + '권 완독';
    if (favTotal) sub += ' · 인생작 ' + favTotal + '권';

    return '<section class="shelf-section shelf-section--stack" data-year="' + esc(String(opts.dataYear)) + '" aria-label="' + esc(opts.aria) + '">' +
      '<div class="shelf-main">' +
        '<div class="shelf-year-head">' +
          '<span class="shelf-year-no">' + String(seq).padStart(2, '0') + '</span>' +
          '<h2 class="shelf-year">' + esc(String(label)) + '</h2>' +
          '<span class="shelf-year-sub">' + esc(sub) + '</span>' +
        '</div>' +
        '<div class="shelf-case stack-case">' +
          '<div class="stack">' + list.map(function (b, i) { return stackItemHTML(b, i, innerW); }).join('') + '</div>' +
          '<div class="stack-plank" aria-hidden="true"></div>' +
          '<div class="stack-summary">' + stackSummaryHTML(list) + '</div>' +
        '</div>' +
      '</div>' +
    '</section>';
  }

  function updateFoot(stack) {
    if (!footEl) return;
    var mode = stack ? 'stack' : 'desktop';
    if (footEl.dataset.mode === mode) return;
    footEl.dataset.mode = mode;
    footEl.innerHTML = stack ? footStackHTML : footDesktopHTML;
  }

  /* 하나의 책장 섹션(제목 + 선반 줄들 + 오른쪽 인덱스) — 연도 탭과 전체 탭이 같은 틀을 씀 */
  function sectionShellHTML(label, list, items, seq, m, avail, opts) {
    var rows = pack(items, avail, m.bookGap);

    var favTotal = list.filter(function (b) { return b.favorite; }).length;
    var sub = list.length + ' Books · ' + list.length + '권 완독';
    if (favTotal) sub += ' · 인생작 ' + favTotal + '권';

    return '<section class="shelf-section" data-year="' + esc(String(opts.dataYear)) + '" aria-label="' + esc(opts.aria) + '">' +
      '<div class="shelf-main">' +
        '<div class="shelf-year-head">' +
          '<span class="shelf-year-no">' + String(seq).padStart(2, '0') + '</span>' +
          '<h2 class="shelf-year">' + esc(String(label)) + '</h2>' +
          '<span class="shelf-year-sub">' + esc(sub) + '</span>' +
        '</div>' +
        '<div class="shelf-case">' +
          rows.map(function (r) {
            return '<div class="shelf-row"><div class="shelf-books">' + r.map(itemHTML).join('') + '</div><div class="shelf-plank"></div></div>';
          }).join('') +
        '</div>' +
      '</div>' +
      indexHTML(opts.indexLabel, list) +
    '</section>';
  }

  /* 연도 탭: 그 해의 책을 읽은 순서대로(오래된 책 → 최근 책) — 인생작은 제 읽은 자리 그대로 표지로 서고 나머지는 책등 */
  function sectionHTML(year, books, seq, m, avail) {
    var list = finishedByYear(books, year);
    var favIds = favIdsOfList(list, state.faces);

    var items = list.map(function (b, i) {
      if (favIds[b.id]) {
        var fs = faceItemSize(b, m);
        return { type: 'face', book: b, w: fs.w, coverW: fs.coverW };
      }
      return spineItem(b, i + 1);
    });

    return sectionShellHTML(String(year), list, items, seq, m, avail, {
      dataYear: year,
      aria: year + '년 책장',
      indexLabel: year + '년 책 목록'
    });
  }

  /* 전체 탭: 연도 구분 없이 단일 책장 — 인생작은 제 읽은 자리에서 표지로 서고 나머지는 책등으로 읽은 순서대로 이어짐 */
  function allSectionHTML(books, m, avail) {
    var list = allFinishedChrono(books);
    var favIds = favFaceIds(books, state.faces);
    var items = list.map(function (b, i) {
      if (favIds[b.id]) {
        var fs = faceItemSize(b, m);
        return { type: 'face', book: b, w: fs.w, coverW: fs.coverW };
      }
      return spineItem(b, i + 1);
    });
    return sectionShellHTML('ALL', list, items, 1, m, avail, {
      dataYear: 'all',
      aria: '전체 책장 — 읽은 순서대로',
      indexLabel: '전체 책 목록'
    });
  }

  function bindStage() {
    stage.querySelectorAll('[data-book-id]').forEach(function (el) {
      el.addEventListener('click', function (e) {
        e.stopPropagation();
        var id = el.dataset.bookId;
        /* 책등·표지·인덱스 클릭 → 감성 메모지 오버레이 (같은 책을 다시 누르면 닫기) */
        if (typeof UI.openBookMemo === 'function') {
          if (UI.isBookMemoOpen(id)) { UI.closeBookMemo(); return; }
          UI.openBookMemo(el, id, { align: 'start' });
          return;
        }
        var current = document.querySelector('.book-popover');
        if (current && current.querySelector('[data-book-id="' + id + '"]')) {
          UI.closePopover();
          return;
        }
        UI.openBookPop(el, id, { align: 'start' });
      });
    });
    /* 메모지 오버레이가 열려 있으면 다시 그려진 책등/표지로 앵커를 따라가게 알려요 */
    try { document.dispatchEvent(new CustomEvent('shelf:rendered')); } catch (e) {}
  }

  /* 책 줄(.shelf-books)이 케이스 안쪽을 넘어간 픽셀 수 — 0이면 잘림·넘침 없음 */
  function rowOverflow() {
    var max = 0;
    stage.querySelectorAll('.shelf-books').forEach(function (row) {
      var d = row.scrollWidth - row.clientWidth;
      if (d > max) max = d;
    });
    return max;
  }

  function render() {
    var books = Store.getBooks();
    var years = Store.getShelfYears();
    if (state.filter !== 'all' && years.indexOf(Number(state.filter)) === -1) state.filter = 'all';

    renderChips(years, books);

    if (!years.length) {
      stage.innerHTML = '<div class="empty-state">' +
        '<div class="empty-ic">' + UI.icon('shelf', 20) + '</div>' +
        '<div class="empty-title">아직 책장이 비어 있어요</div>' +
        '<div class="empty-desc">완독한 책을 추가하면 이 선반에 한 권씩 꽂힙니다.</div>' +
        '<button type="button" class="btn btn-primary btn-sm" id="shelfEmptyAdd">' + UI.icon('plus', 13) + '<span>첫 책 추가하기</span></button>' +
      '</div>';
      var addBtn = document.getElementById('shelfEmptyAdd');
      if (addBtn) addBtn.addEventListener('click', function () { UI.openBookForm({ defaults: { status: 'finished' } }); });
      updateFoot(isStackMode());
      lastWidth = stage.clientWidth;
      return;
    }

    var isAll = state.filter === 'all';

    /* 모바일(≤600px): 가로 북 스택(책 탑) 모드 — 데스크톱은 기존 세로 책장 그대로 */
    if (isStackMode()) {
      stage.innerHTML = isAll
        ? stackSectionHTML('ALL', allFinishedChrono(books), 1, { dataYear: 'all', aria: '전체 책장 — 읽은 순서대로' })
        : stackSectionHTML(String(state.filter), finishedByYear(books, Number(state.filter)), 1, { dataYear: state.filter, aria: state.filter + '년 책장' });
      lastWidth = stage.clientWidth;
      updateFoot(true);
      bindStage();
      return;
    }
    updateFoot(false);

    var width = stage.clientWidth || 960;
    var m = layoutMetrics();
    var mainW = m.two ? width - m.indexW - m.gapW : width;
    /* 케이스 좌우 테두리(1px×2) + 케이스 패딩 + 책 줄 패딩 + 안전 여유 2px */
    var avail = Math.max(140, mainW - 2 - 2 * m.casePadX - 2 * m.booksPadX - 2);

    /* 렌더 후 실제로 줄이 케이스 밖으로 넘치면 그만큼 줄여 다시 배치 (최대 2회) */
    var extra = 0;
    for (var attempt = 0; attempt < 3; attempt++) {
      stage.innerHTML = isAll
        ? allSectionHTML(books, m, Math.max(140, avail - extra))
        : sectionHTML(Number(state.filter), books, 1, m, Math.max(140, avail - extra));
      var over = rowOverflow();
      if (over <= 0 || attempt === 2) break;
      extra += over + 2;
    }
    lastWidth = width;
    bindStage();
  }

  /* ============================================================
   * 4:5 SNS 이미지 저장 (1080 × 1350, Canvas) — 에디토리얼 포스터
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

  function drawRibbon(ctx, x, topY, color, w, h) {
    ctx.save();
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x, topY);
    ctx.lineTo(x + w, topY);
    ctx.lineTo(x + w, topY + h);
    ctx.lineTo(x + w / 2, topY + h * 0.78);
    ctx.lineTo(x, topY + h);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawSpineTitle(ctx, title, x, top, w, h, ink, padTop, padBottom, s) {
    var lay = UI.spineLayout(title, w, h, { padTop: padTop, padBottom: padBottom, max: 12.5 * s, min: 8 * s });
    var fs = lay.fs;
    var step = fs * 1.06;
    var colStep = fs * 1.22;
    var cols = lay.cols;
    var centerX = x + w / 2;
    var innerH = Math.max(24, h - padTop - padBottom);
    var maxLen = 0;
    cols.forEach(function (col) { maxLen = Math.max(maxLen, Array.from(col).length); });
    var blockH = maxLen * step;
    var startY = top + padTop + Math.max(0, (innerH - blockH) / 2) + step / 2;

    ctx.save();
    ctx.font = UI.canvasFont('display', 600, fs);
    ctx.fillStyle = ink;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (var c = 0; c < cols.length; c++) {
      // cols[0]이 오른쪽 첫 칸 — 모든 칸이 같은 높이에서 시작
      var cx = centerX + ((cols.length - 1) / 2 - c) * colStep;
      var chars = Array.from(cols[c]);
      for (var r = 0; r < chars.length; r++) {
        ctx.fillText(chars[r], cx, startY + r * step);
      }
    }
    ctx.restore();
  }

  /* 미세 클로스(린넨) 결 패턴 — CSS의 --spine-noise 타일과 같은 유기적 노이즈 */
  function makeClothTexture(ctx) {
    try {
      var N = 32;
      var pc = document.createElement('canvas');
      pc.width = N; pc.height = N;
      var p = pc.getContext('2d');
      var seed = 7;
      function rnd() { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }
      var img = p.createImageData(N, N);
      for (var i = 0; i < N * N; i++) {
        var r1 = rnd(), r2 = rnd();
        if (r1 < 0.55) {
          img.data[i * 4] = 255; img.data[i * 4 + 1] = 255; img.data[i * 4 + 2] = 255;
          img.data[i * 4 + 3] = Math.floor(r2 * r2 * 26);
        } else {
          img.data[i * 4] = 0; img.data[i * 4 + 1] = 0; img.data[i * 4 + 2] = 0;
          img.data[i * 4 + 3] = Math.floor(r2 * r2 * 20);
        }
      }
      p.putImageData(img, 0, 0);
      return ctx.createPattern(pc, 'repeat');
    } catch (e) { return null; }
  }

  /* 상·하단 제본 밴드 (장르에 따라 2줄 또는 1줄) */
  function drawSpineBands(ctx, x, top, w, h, ink, s, single) {
    ctx.save();
    ctx.fillStyle = C.rgba(ink, single ? 0.5 : 0.4);
    var bw = w * 0.68, bx = x + (w - bw) / 2;
    var th = Math.max(1, Math.round(1 * s));
    ctx.fillRect(bx, top + 7 * s, bw, th);
    if (!single) ctx.fillRect(bx, top + 10 * s, bw, th);
    ctx.fillRect(bx, top + h - 8 * s, bw, th);
    if (!single) ctx.fillRect(bx, top + h - 11 * s, bw, th);
    ctx.restore();
  }

  function drawSpine(ctx, book, x, baselineY, w, h, spineImg, cloth, s, no) {
    var c = C.norm(book.color);
    var ink = C.inkFor(c);
    var top = baselineY - h;

    if (spineImg) {
      /* 실제 책등 사진: 4면 흰 여백(spineTrim 좌우 · spineTrimY 위·아래)을 잘라낸 알맹이를
         상자 안에 비율 그대로 'contain' 으로 그려요(상자 비율이 맞으면 꽉 차고, 극단값이면 여백만 생길 뿐 사방 잘림 0) */
      var iw = spineImg.naturalWidth || spineImg.width, ih = spineImg.naturalHeight || spineImg.height;
      var tx = UI.normSpineTrim(book.spineTrim) / 100;
      var ty = UI.normSpineTrimY(book.spineTrimY) / 100;
      var srcX = iw * tx, srcY = ih * ty, srcW = iw * (1 - 2 * tx), srcH = ih * (1 - 2 * ty);
      var ar = srcW / srcH, boxAr = w / h, dw, dh, dx, dy;
      if (ar > boxAr) { dw = w; dh = w / ar; dx = x; dy = top + (h - dh) / 2; }
      else { dh = h; dw = h * ar; dx = x + (w - dw) / 2; dy = top; }
      ctx.save();
      ctx.beginPath(); ctx.rect(x, top, w, h); ctx.clip();
      try { ctx.drawImage(spineImg, srcX, srcY, srcW, srcH, dx, dy, dw, dh); } catch (e) {}
      ctx.restore();
      ctx.save();
      ctx.strokeStyle = 'rgba(0,0,0,0.08)';
      ctx.lineWidth = Math.max(1, 1 * s);
      ctx.strokeRect(x + ctx.lineWidth / 2, top + ctx.lineWidth / 2, Math.max(0, w - ctx.lineWidth), Math.max(0, h - ctx.lineWidth));
      ctx.restore();
      if (book.favorite) drawRibbon(ctx, x + w - 10 * s, top - 5 * s, ink, Math.max(3, 5 * s), 19 * s);
      return;
    }

    ctx.fillStyle = c;
    ctx.fillRect(x, top, w, h);

    ctx.save();
    ctx.beginPath(); ctx.rect(x, top, w, h); ctx.clip();

    // 미세 클로스(린넨) 결
    if (cloth) { ctx.fillStyle = cloth; ctx.fillRect(x, top, w, h); }

    // 제본 곡률: 왼쪽 힌지 그림자 → 둥근 빛 → 가운데 평평 → 오른쪽 가장자리 그림자
    var gx = ctx.createLinearGradient(x, 0, x + w, 0);
    gx.addColorStop(0, 'rgba(0,0,0,0.34)');
    gx.addColorStop(0.05, 'rgba(0,0,0,0.12)');
    gx.addColorStop(0.13, 'rgba(255,255,255,0.20)');
    gx.addColorStop(0.28, 'rgba(255,255,255,0.04)');
    gx.addColorStop(0.48, 'rgba(255,255,255,0)');
    gx.addColorStop(0.70, 'rgba(0,0,0,0)');
    gx.addColorStop(0.88, 'rgba(0,0,0,0.08)');
    gx.addColorStop(1, 'rgba(0,0,0,0.28)');
    ctx.fillStyle = gx; ctx.fillRect(x, top, w, h);

    // 위·아래 은은한 빛과 그림자 (아래는 선반에 닿는 접지 그림자)
    var gy = ctx.createLinearGradient(0, top, 0, top + h);
    gy.addColorStop(0, 'rgba(255,255,255,0.09)');
    gy.addColorStop(0.16, 'rgba(255,255,255,0)');
    gy.addColorStop(0.74, 'rgba(0,0,0,0)');
    gy.addColorStop(0.94, 'rgba(0,0,0,0.12)');
    gy.addColorStop(1, 'rgba(0,0,0,0.26)');
    ctx.fillStyle = gy; ctx.fillRect(x, top, w, h);

    var single = UI.spineIsNonfiction(book);
    drawSpineBands(ctx, x, top, w, h, ink, s, single);

    // 상단 마크 (장르 또는 번호)
    ctx.save();
    ctx.textBaseline = 'middle';
    ctx.fillStyle = C.rgba(ink, 0.68);
    ctx.font = UI.canvasFont('ui', 600, Math.max(4.5, 6.4 * s));
    drawSpaced(ctx, UI.spineMark(book, no), x + w / 2, top + 18 * s, Math.max(0.4, 0.85 * s), 'center');
    // 하단 저자
    if (book.author) {
      ctx.fillStyle = C.rgba(ink, 0.76);
      ctx.font = UI.canvasFont('ui', 500, Math.max(4.5, 6.4 * s));
      drawSpaced(ctx, UI.ellipsize(ctx, book.author, w - 7 * s), x + w / 2, top + h - 18 * s, Math.max(0.2, 0.35 * s), 'center');
    }
    ctx.restore();

    drawSpineTitle(ctx, book.title, x, top, w, h, ink, 28 * s, 28 * s, s);
    ctx.restore();

    if (book.favorite) drawRibbon(ctx, x + w - 10 * s, top - 5 * s, ink, Math.max(3, 5 * s), 19 * s);
  }
  function drawFace(ctx, book, itemX, baselineY, it, d, img) {
    var s = d.s;
    var coverW = it.coverW || d.coverW, coverH = d.coverH;
    var itemW = it.w;
    var coverX = itemX + (itemW - coverW) / 2;
    var coverY = baselineY - coverH;

    // 상단 태그
    ctx.save();
    ctx.font = UI.canvasFont('ui', 600, Math.max(7, 8.5 * s));
    ctx.fillStyle = '#9A9A96';
    ctx.textBaseline = 'alphabetic';
    drawSpaced(ctx, 'FAVOURITE · 인생작', itemX + itemW / 2, coverY - Math.max(9, 11 * s), Math.max(0.8, 1.2 * s), 'center');
    ctx.restore();

    UI.drawCoverCanvas(ctx, book, coverX, coverY, coverW, coverH, img);

    var ink = C.inkFor(C.norm(book.color));
    drawRibbon(ctx, coverX + coverW - Math.max(9, 12 * s), coverY - Math.max(3, 4 * s), ink, Math.max(4, 5 * s), Math.max(16, 22 * s));
  }

  function renderShelfImage(books, filter, showFaces) {
    var W = 1080, H = 1350, M = 64;
    var caseW = W - M * 2;
    var contentTop = 300;
    var contentBottom = 1230;
    var availH = contentBottom - contentTop;
    var allYears = Store.getShelfYears();
    var isAll = filter === 'all';
    var years = isAll ? allYears.slice() : [Number(filter)];
    var usedBooks = isAll ? allFinishedChrono(books) : [];
    if (!isAll) {
      years.forEach(function (y) {
        finishedByYear(books, y).forEach(function (b) { usedBooks.push(b); });
      });
    }

    return UI.canvasFontsReady().then(function () {
      return Promise.all([UI.loadBookImages(usedBooks), UI.loadSpineImages(usedBooks)]);
    }).then(function (res) {
      var images = res[0], spineImages = res[1];
      var canvas = document.createElement('canvas');
      canvas.width = W; canvas.height = H;
      var ctx = canvas.getContext('2d');
      var cloth = makeClothTexture(ctx);

      function canvasFaceItem(b, dims) {
        var fw = faceCoverWidth(b, dims.coverH);
        var itemW = Math.round((fw + (dims.faceItemW - dims.coverW)) * 10) / 10;
        return { type: 'face', book: b, w: itemW, coverW: fw };
      }

      function canvasSpineItem(b, no, s) {
        var dm = UI.spineDims(b, s);
        var w = dm.w;
        /* 책등 사진은 HTML과 똑같이 잘라낸 알맹이 비율 × 높이로 폭을 맞춰 잘림 없이 */
        var si = b.spineUrl ? spineImages[b.id] : null;
        if (si && si.naturalWidth > 0 && si.naturalHeight > 0) {
          var fit = UI.spineImgWidth(si.naturalWidth / si.naturalHeight, dm.h, b.spineTrim, b.spineTrimY);
          if (fit) w = fit.w;
        }
        return { type: 'spine', book: b, w: w, h: dm.h, no: no };
      }

      function buildLayout(s) {
        var dims = {
          s: s,
          gap: Math.max(2, Math.round(3 * s)),
          rowBookH: Math.round(186 * s),
          plankH: Math.max(2, Math.round(3 * s)),
          rowGap: Math.round(30 * s),
          casePadX: Math.round(28 * s),
          casePadTop: Math.round(34 * s),
          casePadBottom: Math.round(28 * s),
          yearHeadH: Math.round(52 * s),
          blockGap: Math.round(38 * s),
          faceItemW: Math.round(138 * s),
          coverW: Math.round(112 * s),
          coverH: Math.round(156 * s),
          innerW: caseW - Math.round(28 * s) * 2
        };
        dims.s = s;
        var blocks = [];
        var total = 0;
        function pushBlock(label, list, favs, favCount, items) {
          var rows = pack(items, dims.innerW, dims.gap);
          var caseH = dims.casePadTop + rows.length * dims.rowBookH + rows.length * dims.plankH + Math.max(0, rows.length - 1) * dims.rowGap + dims.casePadBottom;
          var blockH = dims.yearHeadH + caseH;
          blocks.push({ year: label, list: list, favs: favs, favCount: favCount, rows: rows, caseH: caseH, blockH: blockH });
          total += blockH + dims.blockGap;
        }
        if (isAll) {
          /* 전체 탭: HTML과 똑같이 연도 나누기 없이 단일 ALL 책장, 읽은 순서대로 */
          var allList = allFinishedChrono(books);
          var allFavIds = favFaceIds(books, showFaces);
          var allFavs = allList.filter(function (b) { return allFavIds[b.id]; });
          var allItems = allList.map(function (b, idx) {
            return allFavIds[b.id] ? canvasFaceItem(b, dims) : canvasSpineItem(b, idx + 1, s);
          });
          pushBlock('ALL', allList, allFavs, allList.filter(function (b) { return b.favorite; }).length, allItems);
        } else {
          years.forEach(function (y) {
            var list = finishedByYear(books, y);
            /* 연도 탭도 읽은 순서대로 — 인생작은 제 읽은 자리에서 표지로(최대 3권) */
            var favIds = favIdsOfList(list, showFaces);
            var favs = list.filter(function (b) { return favIds[b.id]; });
            var items = list.map(function (b, idx) {
              return favIds[b.id] ? canvasFaceItem(b, dims) : canvasSpineItem(b, idx + 1, s);
            });
            pushBlock(y, list, favs, list.filter(function (b) { return b.favorite; }).length, items);
          });
        }
        if (blocks.length) total -= dims.blockGap;
        return { s: s, dims: dims, blocks: blocks, total: total };
      }

      // 높이에 맞게 배율을 조절하고, 그래도 넘치면 뒤쪽 줄부터 자르기
      var layout = buildLayout(1);
      if (layout.total > availH) {
        var sDown = Math.max(0.58, availH / layout.total);
        layout = buildLayout(sDown);
      } else if (layout.total < availH * 0.94) {
        var sUp = Math.min(1.24, availH / layout.total);
        var upLayout = buildLayout(sUp);
        if (upLayout.total <= availH) layout = upLayout;
      }
      var hidden = 0;
      while (layout.total > availH && layout.blocks.length) {
        var last = layout.blocks[layout.blocks.length - 1];
        if (last.rows.length > 1) {
          var dropped = last.rows.pop();
          dropped.forEach(function (it) { hidden++; });
          var d0 = layout.dims;
          last.caseH = d0.casePadTop + last.rows.length * d0.rowBookH + last.rows.length * d0.plankH + Math.max(0, last.rows.length - 1) * d0.rowGap + d0.casePadBottom;
          last.blockH = d0.yearHeadH + last.caseH;
          var t = 0;
          layout.blocks.forEach(function (b) { t += b.blockH + d0.blockGap; });
          layout.total = t - d0.blockGap;
        } else {
          layout.blocks.pop();
          var t2 = 0;
          layout.blocks.forEach(function (b) { t2 += b.blockH + layout.dims.blockGap; });
          layout.total = layout.blocks.length ? t2 - layout.dims.blockGap : 0;
          hidden += last.list.length;
        }
      }

      var d = layout.dims;

      /* ---------- 배경 ---------- */
      UI.drawPaperBackground(ctx, W, H);

      /* ---------- 마스트헤드 ---------- */
      ctx.fillStyle = '#111111';
      ctx.fillRect(M, 54, caseW, 1.5);

      // 브랜드 사각 마크
      ctx.fillStyle = '#111111';
      ctx.fillRect(M, 78, 30, 30);
      ctx.save();
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 1.4;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      var bx = M + 7, by = 87;
      ctx.beginPath();
      ctx.moveTo(bx, by);
      ctx.quadraticCurveTo(bx + 4, by - 1.5, bx + 8, by + 1.5);
      ctx.quadraticCurveTo(bx + 12, by - 1.5, bx + 16, by);
      ctx.lineTo(bx + 16, by + 12);
      ctx.quadraticCurveTo(bx + 12, by + 10.5, bx + 8, by + 13);
      ctx.quadraticCurveTo(bx + 4, by + 10.5, bx, by + 12);
      ctx.closePath();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(bx + 8, by + 1.5);
      ctx.lineTo(bx + 8, by + 13);
      ctx.stroke();
      ctx.restore();

      ctx.textBaseline = 'middle';
      ctx.textAlign = 'left';
      ctx.fillStyle = '#111111';
      ctx.font = UI.canvasFont('display', 600, 24);
      var mastheadTitle = UI.getShelfTitle();
      ctx.fillText(UI.ellipsize(ctx, mastheadTitle, caseW - 44 - 170), M + 44, 93);

      var now = new Date();
      ctx.textAlign = 'right';
      ctx.fillStyle = '#9A9A96';
      ctx.font = UI.canvasFont('ui', 400, 13);
      ctx.fillText(now.getFullYear() + '. ' + (now.getMonth() + 1) + '. ' + now.getDate() + ' 기록', W - M, 93);

      // 영문 소라벨
      ctx.textBaseline = 'alphabetic';
      ctx.textAlign = 'left';
      ctx.fillStyle = '#9A9A96';
      ctx.font = UI.canvasFont('ui', 600, 12);
      drawSpaced(ctx, 'THE READING SHELF', M, 158, 3, 'left');

      // 큰 제목
      ctx.textAlign = 'left';
      ctx.fillStyle = '#111111';
      ctx.font = UI.canvasFont('display', 600, 56);
      var heading = (filter === 'all') ? '나의 인생책장' : (filter + '년의 책장');
      heading = UI.ellipsize(ctx, heading, caseW);
      ctx.fillText(heading, M - 2, 220);

      var totalBooks = 0, totalFavs = 0;
      years.forEach(function (y) {
        var list = finishedByYear(books, y);
        totalBooks += list.length;
        totalFavs += list.filter(function (b) { return b.favorite; }).length;
      });
      ctx.fillStyle = '#686866';
      ctx.font = UI.canvasFont('ui', 400, 15.5);
      var sub = totalBooks + '권의 책을 만났어요';
      if (totalFavs) sub += '  ·  인생작 ' + totalFavs + '권';
      if (filter === 'all' && years.length > 1) sub = years[years.length - 1] + '–' + years[0] + '  ·  ' + sub;
      ctx.fillText(sub, M, 256);

      // 구분 헤어라인
      ctx.fillStyle = '#E4E4E0';
      ctx.fillRect(M, 282, caseW, 1);

      /* ---------- 책장 블록 ---------- */
      var curY = contentTop + Math.max(0, Math.round((availH - layout.total) / 2));
      layout.blocks.forEach(function (block) {
        // 연도 제목
        ctx.textAlign = 'left';
        ctx.textBaseline = 'alphabetic';
        ctx.fillStyle = '#111111';
        ctx.font = UI.canvasFont('display', 600, 34);
        ctx.fillText(String(block.year), M, curY + d.yearHeadH - 14);
        var yw = ctx.measureText(String(block.year)).width;

        ctx.fillStyle = '#9A9A96';
        ctx.font = UI.canvasFont('ui', 600, 11);
        var bsub = block.list.length + ' BOOKS · ' + block.list.length + '권 완독' + (block.favCount ? ' · 인생작 ' + block.favCount + '권' : '');
        drawSpaced(ctx, bsub, M + yw + 16, curY + d.yearHeadH - 15, 1.6, 'left');

        var caseTop = curY + d.yearHeadH;
        // 케이스 테두리
        ctx.strokeStyle = '#DCDCD6';
        ctx.lineWidth = 1;
        ctx.strokeRect(M + 0.5, caseTop + 0.5, caseW - 1, block.caseH - 1);
        ctx.fillStyle = '#111111';
        ctx.fillRect(M, caseTop, caseW, 1);

        // 줄 그리기
        var rowY = caseTop + d.casePadTop;
        block.rows.forEach(function (row, ri) {
          var baselineY = rowY + d.rowBookH;
          var x = M + d.casePadX;
          row.forEach(function (it) {
            if (it.type === 'face') {
              drawFace(ctx, it.book, x, baselineY, it, d, images[it.book.id]);
            } else {
              drawSpine(ctx, it.book, x, baselineY, it.w, it.h, spineImages[it.book.id], cloth, d.s, it.no);
            }
            x += it.w + d.gap;
          });
          // 매트 블랙 선반
          ctx.fillStyle = '#111111';
          ctx.fillRect(M + d.casePadX - 8, baselineY, caseW - 2 * (d.casePadX - 8), d.plankH);
          ctx.fillStyle = '#E4E4E0';
          ctx.fillRect(M + d.casePadX - 8, baselineY + d.plankH + 4, caseW - 2 * (d.casePadX - 8), 1);

          rowY += d.rowBookH + d.plankH + (ri < block.rows.length - 1 ? d.rowGap : 0);
        });

        curY = caseTop + block.caseH + d.blockGap;
      });

      if (!layout.blocks.length) {
        ctx.textAlign = 'center';
        ctx.fillStyle = '#9A9A96';
        ctx.font = UI.canvasFont('ui', 400, 20);
        ctx.fillText('아직 책장에 꽂힌 책이 없어요.', W / 2, contentTop + 180);
      }
      if (hidden > 0) {
        ctx.textAlign = 'right';
        ctx.fillStyle = '#9A9A96';
        ctx.font = UI.canvasFont('ui', 400, 12);
        ctx.fillText('외 ' + hidden + '권', W - M, 1262);
      }

      /* ---------- 푸터 ---------- */
      ctx.fillStyle = '#111111';
      ctx.fillRect(M, 1272, caseW, 1);

      ctx.textAlign = 'left';
      ctx.textBaseline = 'alphabetic';
      ctx.fillStyle = '#111111';
      ctx.font = UI.canvasFont('display', 400, 20);
      ctx.fillText('책장은 조용히 쌓이고, 나는 조금씩 넓어진다.', M, 1310);

      ctx.textAlign = 'right';
      ctx.fillStyle = '#9A9A96';
      ctx.font = UI.canvasFont('ui', 500, 11);
      drawSpaced(ctx, UI.ellipsize(ctx, UI.getShelfTitle(), 400), W - M, 1308, 1.6, 'right');

      return canvas;
    });
  }

  function onSaveImage() {
    var books = Store.getBooks();
    var years = Store.getShelfYears();
    if (!years.length) { UI.toast('먼저 완독한 책을 한 권 추가해 주세요.'); return; }
    var filter = state.filter;
    saveBtn.disabled = true;
    renderShelfImage(books, filter, state.faces).then(function (canvas) {
      var titleSlug = UI.getShelfTitle().replace(/\s+/g, '-');
      var fname = titleSlug + '_' + (filter === 'all' ? '전체' : filter) + '_4x5.png';
      UI.previewImage(canvas, fname, { title: '4:5 책장 이미지가 완성됐어요', alt: UI.getShelfTitle() + ' 4:5 책장 이미지' });
      saveBtn.disabled = false;
    }).catch(function (err) {
      console.error(err);
      UI.toast('이미지를 만들지 못했어요. 다시 해 볼게요.');
      saveBtn.disabled = false;
    });
  }

  document.addEventListener('DOMContentLoaded', init);
})();
