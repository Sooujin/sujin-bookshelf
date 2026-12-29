/*!
 * 수진님의 인생책장 — index.js (전체 허브 & 미리보기 대시보드)
 */
(function () {
  'use strict';
  var UI = window.BookshelfUI;
  var Store = window.BookshelfStore;
  var esc = UI.escape;

  var WIDGETS = [
    {
      key: 'panel', file: 'panel.html', icon: 'panel', en: 'Board', title: '메인 패널',
      desc: '예정 · 읽는 중 · 완독, 세 칸의 보드로 한눈에. 카드를 옮겨 읽기 상태를 바꾸고, 제목만 입력해 빠르게 책을 담습니다.',
      points: ['드래그앤드롭으로 읽기 상태 변경', '제목만 넣고 빠른 책 추가', '오늘의 문장 + 구절 한 줄 저장']
    },
    {
      key: 'shelf', file: 'shelf.html', icon: 'shelf', en: 'Shelf', title: '연간 · 전체 책장',
      desc: '퓨어 화이트 책장 위 깊은 단행본 색의 책등. 인생작 3권은 표지로 세우고, 옆에 그 해의 목록이 함께 놓입니다.',
      points: ['연도별 책장 · 인생작 표지 토글', '책등을 누르면 한줄평 팝오버', '4:5 SNS 책장 이미지 저장']
    },
    {
      key: 'quote', file: 'quote.html', icon: 'quote', en: 'Quote', title: '단독 인용',
      desc: '마음에 남은 한 문장을 문학 잡지의 인용 카드로, 또는 미니멀 메모 카드로. 버튼 하나로 바로 바꿉니다.',
      points: ['매거진 ↔ 메모 디자인 즉시 전환', '카드를 누르면 랜덤 문장', '어느 노션 페이지에나 어울리는 여백']
    },
    {
      key: 'calendar', file: 'calendar.html', icon: 'calendar', en: 'Calendar', title: '독서 캘린더',
      desc: '책을 읽은 기간을 단행본 색의 슬림 바처럼 달력 위에 올립니다.',
      points: ['시작일 ~ 완독일 바 표시', '바에 마우스를 올리면 책 카드', '월 이동 · 좌우 스와이프 · 오늘']
    },
    {
      key: 'award', file: 'award.html', icon: 'award', en: 'Awards', title: '연간 독서 어워드',
      desc: '문학 · 비문학 · 구절 · 작가, 네 부문 수상작을 골라 4:5 북스타그램 카드로 남깁니다.',
      points: ['부문별 카드 색 자동 매칭', '카드를 눌러 수상작 바꾸기', '4:5 어워드 카드 PNG 저장']
    }
  ];

  var state = { tab: 'panel', size: 'desktop' };
  var els = {};
  var reloadCount = 0;
  var previewTimer = null;

  function widgetOf(key) {
    return WIDGETS.filter(function (w) { return w.key === key; })[0] || WIDGETS[0];
  }

  /* ---------- 탭 / 미리보기 ---------- */
  function renderTabs() {
    els.tabs.innerHTML = WIDGETS.map(function (w) {
      var on = w.key === state.tab;
      return '<button type="button" class="hub-tab' + (on ? ' is-active' : '') + '" role="tab" id="tab-' + w.key + '" aria-selected="' + on + '" aria-controls="previewInfo" data-tab="' + w.key + '">' + UI.icon(w.icon, 15) + '<span>' + w.title + '</span></button>';
    }).join('');
  }

  function renderPreviewInfo() {
    var w = widgetOf(state.tab);
    els.info.innerHTML =
      '<span class="pv-en">' + w.en + '</span>' +
      '<h3>' + w.title + '</h3>' +
      '<p>' + w.desc + '</p>' +
      '<ul class="preview-points">' + w.points.map(function (p) {
        return '<li><span class="pt-ic">' + UI.icon('check', 11) + '</span><span>' + p + '</span></li>';
      }).join('') + '</ul>' +
      '<div class="preview-btns">' +
        '<a class="btn btn-sm btn-primary" href="' + w.file + '" target="_blank" rel="noopener">' + UI.icon('external', 13) + '<span>새 창에서 열기</span></a>' +
        '<button type="button" class="btn btn-sm" id="copyEmbedBtn">' + UI.icon('copy', 13) + '<span>임베드 링크 복사</span></button>' +
      '</div>' +
      '<p class="preview-tip">노션 페이지에서 <code>/embed</code> 를 입력하고 복사한 링크를 붙여 넣으면 됩니다.</p>';
    var copyBtn = document.getElementById('copyEmbedBtn');
    if (copyBtn) copyBtn.addEventListener('click', copyEmbedLink);
  }

  function loadPreview() {
    var w = widgetOf(state.tab);
    reloadCount++;
    var src = w.file + '?embed=1' + (reloadCount > 1 ? '&r=' + reloadCount : '');
    els.frame.src = src;
    els.browserUrl.textContent = w.file + '?embed=1';
  }

  function setTab(key) {
    if (state.tab === key) return;
    state.tab = key;
    renderTabs();
    renderPreviewInfo();
    loadPreview();
  }

  function setSize(size) {
    state.size = size;
    els.frameWrap.classList.toggle('is-mobile', size === 'mobile');
    document.querySelectorAll('[data-size]').forEach(function (b) {
      var on = b.dataset.size === size;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-pressed', String(on));
    });
  }

  function fallbackCopy(text) {
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.top = '-1000px';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand('copy'); } catch (e) {}
    ta.remove();
  }

  function copyEmbedLink() {
    var w = widgetOf(state.tab);
    var url;
    try { url = new URL(w.file + '?embed=1', location.href).href; } catch (e) { url = w.file + '?embed=1'; }
    var isLocalFile = location.protocol === 'file:';
    function done() {
      if (isLocalFile) UI.toast('임베드 링크를 복사했어요. 배포 후의 주소로 다시 복사해 주세요.');
      else UI.toast('임베드 링크를 복사했어요. 노션 /embed에 붙여 넣어 보세요!');
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(url).then(done).catch(function () { fallbackCopy(url); done(); });
    } else {
      fallbackCopy(url);
      done();
    }
  }

  /* ---------- 히어로 ---------- */
  function renderStats() {
    var books = Store.getBooks();
    var quotes = Store.getQuotes();
    var c = { finished: 0, reading: 0, planned: 0, fav: 0 };
    books.forEach(function (b) {
      if (c[b.status] !== undefined) c[b.status]++;
      if (b.status === 'finished' && b.favorite) c.fav++;
    });
    els.stats.innerHTML =
      '<div class="hstat"><b>' + c.finished + '<small>권</small></b><span>완독</span></div>' +
      '<div class="hstat"><b>' + c.reading + '<small>권</small></b><span>읽는 중</span></div>' +
      '<div class="hstat"><b>' + c.fav + '<small>권</small></b><span>인생작</span></div>' +
      '<div class="hstat"><b>' + quotes.length + '<small>개</small></b><span>기록한 구절</span></div>';
  }

  function renderHeroShelf() {
    var books = Store.getBooks();
    var finished = books.filter(function (b) { return b.status === 'finished'; })
      .sort(function (a, b) { return String(a.finishDate || '').localeCompare(String(b.finishDate || '')); });
    var label = '<div class="hs-label"><b>Recent shelf</b><span>최근 완독</span></div>';
    if (!finished.length) {
      els.heroShelf.innerHTML = label + '<div class="hs-empty">첫 책을 기다리는 중이에요</div><div class="hs-plank"></div>';
      return;
    }
    var fav = finished.filter(function (b) { return b.favorite; }).slice(-1)[0] || null;
    var rest = finished.filter(function (b) { return !fav || b.id !== fav.id; });
    var spines = rest.slice(-4);
    var html = label + '<div class="hs-row">';
    if (fav) {
      var fc = UI.Color.norm(fav.color), fink = UI.Color.inkFor(fc);
      html += '<span class="hs-face" style="--c-ink:' + fink + '"><span class="hs-face-inner"><span class="hs-ribbon" aria-hidden="true"></span>' + UI.coverHTML(fav, 'cover--sm') + '</span></span>';
    }
    spines.forEach(function (b) {
      var c = UI.Color.norm(b.color), ink = UI.Color.inkFor(c);
      var dm = UI.spineDims(b, 0.72);
      var w = dm.w;
      if (b.spineUrl) {
        var r = UI.getSpineRatio(b.spineUrl);
        if (r && r.ratio) {
          var fit = UI.spineImgWidth(r.ratio, dm.h, b.spineTrim, b.spineTrimY);
          if (fit) w = fit.w;
        }
      }
      html += '<span class="hs-spine' + (b.favorite ? ' has-fav' : '') + (b.spineUrl ? ' has-img' : '') + '" style="--c:' + c + ';--c-ink:' + ink + ';--w:' + w + 'px;--h:' + dm.h + 'px">' +
        UI.spineInnerHTML(b, { prefix: 'hs', w: w, h: dm.h, no: 0, padTop: 15, padBottom: 15, max: 9.5, min: 6, sidePad: 6, ribbon: true }) +
      '</span>';
    });
    html += '</div><div class="hs-plank"></div>';
    els.heroShelf.innerHTML = html;
  }

  /* ---------- 데이터 목록 ---------- */
  function sortForList(books) {
    var order = { reading: 0, planned: 1, finished: 2 };
    function rank(st) { return order[st] === undefined ? 9 : order[st]; }
    return books.slice().sort(function (a, b) {
      var d = rank(a.status) - rank(b.status);
      if (d !== 0) return d;
      return String(b.finishDate || b.startDate || b.createdAt || '').localeCompare(String(a.finishDate || a.startDate || a.createdAt || ''));
    });
  }

  function bookRowHTML(b) {
    var st = window.BOOK_STATUS[b.status] || { label: b.status, color: '#B58753' };
    var sub = [];
    if (b.author) sub.push(esc(b.author));
    if (b.genre) sub.push(esc(b.genre));
    if (b.status === 'finished' && b.finishDate) sub.push(UI.fmtDate(b.finishDate, 'short') + ' 완독');
    else if (b.status === 'reading' && b.startDate) sub.push(UI.fmtDate(b.startDate, 'short') + ' 시작');
    else if (b.pages) sub.push(b.pages + '쪽');
    var rating = b.rating > 0 ? UI.starsHTML(b.rating, { small: true }) : '';
    return '<div class="book-row" data-book-id="' + esc(b.id) + '">' +
      UI.coverHTML(b, 'cover--xs') +
      '<div class="br-main"><div class="br-title">' + esc(b.title) + '</div>' +
      '<div class="br-sub">' + sub.join(' · ') + (rating ? ' ' + rating : '') + '</div></div>' +
      '<span class="status-badge" style="--sc:' + st.color + '">' + st.label + '</span>' +
      '<div class="row-btns">' +
        (b.status === 'finished' ? '<button type="button" class="row-btn' + (b.favorite ? ' is-fav' : '') + '" data-act="fav" aria-label="인생작으로 표시" aria-pressed="' + (!!b.favorite) + '" title="인생작">' + UI.icon(b.favorite ? 'bookmarkFill' : 'bookmark', 14) + '</button>' : '') +
        '<button type="button" class="row-btn" data-act="edit" aria-label="정보 수정" title="수정">' + UI.icon('edit', 14) + '</button>' +
        '<button type="button" class="row-btn is-danger" data-act="del" aria-label="삭제" title="삭제">' + UI.icon('trash', 14) + '</button>' +
      '</div>' +
    '</div>';
  }

  function quoteRowHTML(q) {
    var b = Store.getBook(q.bookId) || { title: '알 수 없는 책', author: '', color: '#3A3835' };
    var c = UI.Color.norm(b.color);
    return '<div class="quote-row" data-quote-id="' + esc(q.id) + '">' +
      '<div class="qr-main"><div class="qr-text">' + esc(q.text) + '</div>' +
      '<div class="qr-sub"><span class="qr-dot" style="--qc:' + c + '" aria-hidden="true"></span><span>' + esc(b.title) + (b.author ? ' · ' + esc(b.author) : '') + (UI.quotePageLabel(q.page) ? ' · ' + esc(UI.quotePageLabel(q.page)) : '') + '</span></div></div>' +
      '<div class="row-btns">' +
        '<button type="button" class="row-btn" data-act="edit" aria-label="구절 수정" title="수정">' + UI.icon('edit', 14) + '</button>' +
        '<button type="button" class="row-btn is-danger" data-act="del" aria-label="구절 삭제" title="삭제">' + UI.icon('trash', 14) + '</button>' +
      '</div>' +
    '</div>';
  }

  function renderData() {
    var books = sortForList(Store.getBooks());
    var quotes = Store.getQuotes();
    els.bookCount.textContent = books.length + '권';
    els.quoteCount.textContent = quotes.length + '개';
    els.bookList.innerHTML = books.length
      ? books.map(bookRowHTML).join('')
      : '<div class="data-empty">아직 책이 없어요. ‘책 추가’로 첫 책을 담아 보세요.</div>';
    els.quoteList.innerHTML = quotes.length
      ? quotes.map(quoteRowHTML).join('')
      : '<div class="data-empty">아직 저장한 구절이 없어요. ‘구절 추가’로 마음에 남은 문장을 적어 보세요.</div>';
  }

  function bindBookList() {
    els.bookList.addEventListener('click', function (e) {
      var row = e.target.closest('.book-row');
      if (!row) return;
      var id = row.dataset.bookId;
      var btn = e.target.closest('[data-act]');
      var act = btn ? btn.dataset.act : 'edit';
      if (act === 'fav') {
        e.stopPropagation();
        var res = Store.toggleFavorite(id);
        if (!res.ok) {
          if (res.reason === 'limit') UI.toast('인생작은 연도별 3권까지예요. 먼저 다른 책의 인생작 표시를 해제해 주세요.');
        } else UI.toast(res.favorite ? '인생작으로 표시했어요.' : '인생작 표시를 해제했어요.');
        return;
      }
      if (act === 'del') {
        e.stopPropagation();
        var b = Store.getBook(id);
        if (!b) return;
        UI.confirm({
          title: '「' + b.title + '」을(를) 삭제할까요?',
          message: '이 책에 저장한 구절과 어워드 선택도 함께 지워져요. 되돌릴 수 없어요.',
          confirmText: '삭제', danger: true
        }).then(function (ok) {
          if (!ok) return;
          Store.deleteBook(id);
          UI.toast('「' + b.title + '」을(를) 삭제했어요.');
        });
        return;
      }
      UI.openBookForm({ bookId: id });
    });
  }

  function bindQuoteList() {
    els.quoteList.addEventListener('click', function (e) {
      var row = e.target.closest('.quote-row');
      if (!row) return;
      var id = row.dataset.quoteId;
      var btn = e.target.closest('[data-act]');
      var act = btn ? btn.dataset.act : 'edit';
      if (act === 'del') {
        e.stopPropagation();
        UI.confirm({
          title: '이 구절을 삭제할까요?',
          message: '구절을 어워드로 골라 두었다면 그 선택도 함께 풀려요.',
          confirmText: '삭제', danger: true
        }).then(function (ok) {
          if (!ok) return;
          Store.deleteQuote(id);
          UI.toast('구절을 삭제했어요.');
        });
        return;
      }
      UI.openQuoteForm({ quoteId: id });
    });
  }

  /* ---------- 백업 / 복원 ---------- */
  function exportJSON() {
    var blob = new Blob([Store.exportData()], { type: 'application/json' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = '수진님의-인생책장-백업-' + UI.todayISO() + '.json';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1500);
    UI.toast('책장 데이터를 JSON 파일로 저장했어요.');
  }

  function importJSONFile(file) {
    if (!file) return;
    if (Store.isRemote && Store.isRemote()) {
      UI.toast('노션 실시간 동기화 중에는 JSON 가져오기를 쓸 수 없어요. 노션 DB가 원본이에요.', 3600);
      return;
    }
    file.text().then(function (text) {
      return UI.confirm({
        title: '가져온 데이터로 바꿀까요?',
        message: '지금 책장에 있는 책 · 구절 · 어워드가 이 파일의 내용으로 바뀌어요.',
        confirmText: '가져오기', danger: true
      }).then(function (ok) {
        if (!ok) return;
        try {
          Store.importData(text);
          UI.toast('책장 데이터를 가져왔어요.');
        } catch (err) {
          UI.toast('JSON을 읽지 못했어요. ' + (err && err.message ? err.message : ''));
        }
      });
    }).catch(function () { UI.toast('파일을 읽지 못했어요.'); });
  }

  function init() {
    els.tabs = document.getElementById('hubTabs');
    els.info = document.getElementById('previewInfo');
    els.frame = document.getElementById('previewFrame');
    els.frameWrap = document.getElementById('browserFrame');
    els.browserUrl = document.getElementById('browserUrl');
    els.stats = document.getElementById('heroStats');
    els.heroShelf = document.getElementById('heroShelf');
    els.bookList = document.getElementById('bookList');
    els.quoteList = document.getElementById('quoteList');
    els.bookCount = document.getElementById('bookCount');
    els.quoteCount = document.getElementById('quoteCount');
    if (!els.tabs) return;

    els.tabs.addEventListener('click', function (e) {
      var tab = e.target.closest('[data-tab]');
      if (tab) setTab(tab.dataset.tab);
    });
    document.querySelectorAll('[data-size]').forEach(function (b) {
      b.addEventListener('click', function () { setSize(b.dataset.size); });
    });

    document.getElementById('topAddBook').addEventListener('click', function () { UI.openBookForm({}); });
    document.getElementById('addBookBtn').addEventListener('click', function () { UI.openBookForm({}); });
    document.getElementById('addQuoteBtn').addEventListener('click', function () { UI.openQuoteForm({}); });
    document.getElementById('exportBtn').addEventListener('click', exportJSON);
    var fileInput = document.getElementById('importFile');
    document.getElementById('importBtn').addEventListener('click', function () { fileInput.click(); });
    fileInput.addEventListener('change', function () {
      var f = fileInput.files && fileInput.files[0];
      importJSONFile(f);
      fileInput.value = '';
    });

    bindBookList();
    bindQuoteList();

    renderTabs();
    renderPreviewInfo();
    loadPreview();

    Store.init().then(function () { return UI.loadSpineRatios(Store.getBooks()); }).then(function () {
      renderStats();
      renderHeroShelf();
      renderData();
    });
    Store.subscribe(function () {
      renderStats();
      renderHeroShelf();
      renderData();
      UI.loadSpineRatios(Store.getBooks()).then(function () { renderHeroShelf(); });
      clearTimeout(previewTimer);
      previewTimer = setTimeout(loadPreview, 500);
    });
  }

  document.addEventListener('DOMContentLoaded', init);
})();
