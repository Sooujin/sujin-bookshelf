# 수진님의 인생책장 — 노션 임베드 위젯 5종 (모던 매거진 에디션)

수진님 개인용(0원, 무료 GitHub Pages 호스팅)으로 만든 **오리지널 독서 기록 위젯**입니다.
퓨어 화이트 바탕 · 딥 블랙 잉크 · 1px 헤어라인 · 세리프/산스 대비의 **에디토리얼 매거진 톤**으로,
기본 이모지 없이 얇은 모노라인 SVG 아이콘과 깊은 단행본 색 책등만으로 구성했습니다.

외부 서버나 API 없이 **순수 정적 파일(HTML/CSS/JS)** 이라 GitHub Pages에 올리면 바로 동작합니다.

---

## 1. 바로 보기 (로컬)

이 폴더에서 아래 명령을 실행하고 브라우저로 안내된 주소를 여세요.

```bash
cd work/sujin-bookshelf-widgets
python3 -m http.server 8000
# → http://localhost:8000/index.html
```

> `index.html`을 파일 더블클릭(`file://`)으로 열어도 미리보기는 되지만,
> 미리보기 iframe의 저장소 공유·임베드 링크 복사는 간단한 HTTP 서버로 열 때 가장 정확합니다.

---

## 2. 위젯 5종

| 위젯 | 파일 | 할 수 있는 일 |
|---|---|---|
| **전체 허브** | `index.html` | 위젯 5종을 탭·데스크톱/모바일(375px) 미리보기로 확인 · 책/구절 목록 관리 · JSON 백업 · "임베드 링크 복사" |
| **메인 패널** | `panel.html` | 예정 / 읽는 중 / 완독 3칼럼 보드 · 카드 드래그앤드롭(모바일은 카드 메뉴 `⋯`) · 제목만 입력하는 빠른 책 추가 · 오늘의 랜덤 문장 · 구절 한 줄 저장 |
| **연간 · 전체 책장** | `shelf.html` | 퓨어 화이트 케이스 + 매트 블랙 선반 위 **양장본 디테일 책등**(클로스 결 · 제본 곡률 빛/그림자 · 상하단 제본 밴드 · 상단 장르 마크/세로 제목/하단 저자 3단 구성 · 쪽수에 따른 두께와 미세한 판형 높이 차이 · 선반 접지 그림자) · `spineUrl`을 넣으면 책등 사진이 원본 가로:세로 비율 그대로의 폭으로 꽂힘(잘림 0 · 광택 덮이지 않음) · 인생작 최대 3권은 표지 정면 + 책갈피 리본(토글) · 옆에 그 해의 인덱스 목록 · 책등 클릭 시 한줄평·별점 팝오버 · 연도 필터(`2025`·`2026` 연도 탭과 `전체` 탭 모두 읽은 순서대로 — 오래된 책 → 최근 책 — 인생작은 제 읽은 자리에서 표지로 서고, `전체` 탭은 단일 `ALL` 책장에 선반 줄을 넘어 따라라락 이어짐, 모바일 책 탑·4:5 PNG도 동일) · **4:5 SNS 책장 이미지 PNG 저장** |
| **단독 인용** | `quote.html` | 매거진 인용 카드 ↔ 미니멀 메모 카드 즉시 전환(책 색 자동 매칭) · 카드 클릭 시 랜덤 구절 · 구절 추가 |
| **독서 캘린더** | `calendar.html` | 시작일~완독일(읽는 중이면 오늘까지)을 책 색 슬림 바으로 표시 · 바 호버/클릭 시 책 카드 팝오버 · 월 이동 · 좌우 스와이프로 달 넘기기(터치: 왼쪽 → 다음 달, 오른쪽 → 이전 달) · "오늘" |
| **연간 독서 어워드** | `award.html` | 문학 · 비문학 · 구절 · 작가 4부문 수상작 선택(책 색 자동 매칭) · **4:5 어워드 카드 PNG 저장** |

### 공통 기능
- **글꼴 테마 2종**: 세리프(Hahmlet / Gowun Batang, 기본) ↔ 고딕(Noto Sans KR) — 우측 상단 톱니(설정)
- **화면 모드**: 라이트 / 다크 / 시스템 자동 — 설정 (선택은 `localStorage`에 저장)
- **책 추가·수정 모달**: 제목 · 작가 · 장르 · 쪽수 · 상태 · 시작일/완독일 · 별점(0.5 단위) · 한줄평 · 표지 색(8색 팔레트/직접 선택) · 표지 이미지 URL/사진 업로드(같은 출처/CORS 허용이면 **표지 대표색을 뽑아 자동 추천**) · 책등 이미지 URL/사진 업로드(`spineUrl`, 선택 · **양쪽 흰 여백 자동 트리밍 + 슬라이더 `spineTrim` 0~35%**) · 책등 실제 비율 미리보기 · 인생작 체크
- **책장 제목 바꾸기**: 설정(톱니) → `책장 제목` 입력(기본 `수진님의 인생책장`, `localStorage` 저장) — 헤더 브랜드 · `<title>` · 4:5 PNG(책장·어워드) 상단/하단 서명에 바로 반영
- **사진 직접 업로드**: 표지·책등 사진을 파일로 골라 Canvas로 리사이즈·압축(최대 높이 640px, 투명 PNG는 WebP, 그 외 JPEG)해 `coverUrl`/`spineUrl`에 data URL로 저장 → 같은 출처라 대표색 추출·4:5 PNG 내보내기가 100% 동작. 저장 공간 부족(`QuotaExceededError`) 시 친절한 토스트 + 저장 취소·롤백
- **표지 팔레트(단행본 톤 8색)**: 차콜네이비 `#1E242B` · 딥그린 `#2D4036` · 버건디 `#5E2C30` · 잉크그레이 `#3A3835` · 토프 `#8A7355` · 앤틱머스타드 `#B48A3E` · 린넨베이지 `#C9BFA9` · 오프화이트 `#EAE7DF`
- **인생작 규칙**: 연도마다 최대 3권 (초과하면 안내 문구가 떠요) · 책등 위엔 책갈피 리본이 내려오고, 표지 앞면엔 `FAVOURITE · 인생작` 태그
- **책등 제목**: `assets/js/common.js`의 `spineLayout`이 제목 길이에 맞춰 글자 크기와 세로 칸(열)을 계산해 잘리거나 뭉개지지 않게 표시 (HTML·4:5 이미지 동일 로직)
- **반응형**: 데스크톱 · 모바일 375px · 노션 `/embed` iframe(가로 넘침 없음)
- **샘플 데이터**: 책 6권 · 구절 8개 · 어워드 4개 (설정 → "샘플 데이터로 되돌리기")

---

## 3. GitHub Pages 배포 & 노션 `/embed` 연결

### 3-1. 무료로 올리기 (GitHub Pages)
1. GitHub에 새 저장소를 만듭니다. (예: `sujin-bookshelf` — 무료 계정은 **Public** 저장소에서만 Pages가 열려요)
2. 이 폴더(`work/sujin-bookshelf-widgets/`)의 파일 전체를 저장소 루트에 push 합니다.
3. 저장소 → **Settings → Pages** → Build and deployment
   - Source: **Deploy from a branch**
   - Branch: `main` / `/ (root)` → **Save**
4. 1~2분 뒤 주소가 생깁니다:
   `https://<깃허브아이디>.github.io/<저장소이름>/`
   - 이 저장소 파일에는 **샘플 데이터만** 들어 있고, 수진님이 입력한 실제 독서 기록은 브라우저(localStorage)에만 저장돼요.

> 저장소 생성·push는 로컬 검수 후 수진님 허락을 받고 진행합니다.

### 3-2. 노션에 붙이기
1. 노션 페이지에서 `/embed` 를 입력하고 나오는 **Embed** 블록을 만듭니다.
2. 아래처럼 위젯 주소 끝에 `?embed=1` 을 붙여 넣습니다.

```
https://<아이디>.github.io/<저장소>/panel.html?embed=1       ← 메인 패널
https://<아이디>.github.io/<저장소>/shelf.html?embed=1       ← 연간 · 전체 책장
https://<아이디>.github.io/<저장소>/quote.html?embed=1       ← 단독 인용
https://<아이디>.github.io/<저장소>/calendar.html?embed=1    ← 독서 캘린더
https://<아이디>.github.io/<저장소>/award.html?embed=1       ← 연간 독서 어워드
```

3. 블록 오른쪽 아래 핸들을 끌어 **높이**를 조절하세요. (권장: 패널·책장·캘린더·어워드 680px 안팎, 인용 640px)
4. `?embed=1` 은 상단 여백을 줄이고 안내 문구를 숨겨 iframe 안에서 더 깔끔하게 보여 줍니다. (노션 iframe 안에서는 자동으로도 적용돼요)
5. `index.html`의 각 위젯 **"임베드 링크 복사"** 버튼을 누르면 배포 후 주소를 바로 복사할 수 있어요.

> **노션을 새로 만들 때**: 노션 연결이 되면 `책 목록` / `인상 깊은 구절` / `연간 어워드` DB와 노트 템플릿을 만들고,
> 이 위젯들과 연결할 수 있어요. 지금은 위젯 안에서 바로 추가·수정해도 모든 데이터가 `localStorage`에 저장됩니다.

---

## 4. 데이터 저장 · 백업 · 노션 실시간 동기화

### 노션 실시간 동기화 (Cloudflare Worker · 2026-12-29)
- GitHub Pages 위젯 5종 ↔ **Cloudflare Worker** `https://sujin-bookshelf-api.sooujin.workers.dev` ↔ **노션 DB 3개**(`📚 책 목록` · `✍️ 인상 깊은 구절` · `🏆 연간 독서 어워드`)가 양방향으로 동기화됩니다.
- 앱을 열면 `localStorage` 캐시로 **즉시 렌더(0ms)** → 백그라운드에서 `GET /api/data` 로 최신 노션 데이터를 받아 자동 갱신(`window` 의 `bookshelf:synced` 이벤트 → 열린 화면 즉시 리렌더).
- 책·구절·어워드·책장 제목 추가/수정/삭제는 **낙관적 UI 반영 + 즉시 Worker API 호출** → 실패하면 토스트 안내 후 자동 롤백.
- 사진(data URL)은 `POST /api/images` 로 Worker KV(`BOOKSHELF_IMAGES`)에 올려 `…/api/img/<id>` 짧은 주소로 노션에 저장 → 노션 URL 길이 제한·4:5 PNG 내보내기 CORS 문제 해결.
- `⚙ 설정` 팝오버에 **Sync · 동기화** 상태(Notion 실시간 연결됨 / 마지막 동기화 시각 / 지금 새로고침) 표시. 책장 제목·글꼴·화면 모드·인용 디자인은 KV `settings` 로 기기 간 공유.
- **긴 후기(`fullReview`)**: 책 추가·수정 모달의 `한줄평` 아래 **글자 수 제한 없는 긴 후기/독후감** 칸 → 노션 책 페이지 본문에 `📖 긴 후기` 제목 + 문단 블록(한 줄 = 한 문단, 1,900자 단위 청크)으로 저장되고, 읽을 때는 본문 블록에서 다시 합쳐 옵니다(노션에서 직접 읽고 고쳐도 됨).
- **구절 연속 페이지**: 구절 쪽수는 문자열(`123-125`, `123~125`, `12, 15`) 그대로 저장·표시(`p. 123-125` — 이미 `p.` 가 있으면 중복으로 붙이지 않음). 노션 `인상 깊은 구절` DB에는 `쪽수`(rich_text) 속성으로 저장.
- 비밀 키(노션 토큰 등)는 이 저장소에 **한 글자도 포함되지 않고**, 공개 Worker 주소만 들어 있습니다. Worker 소스·배포 스크립트는 Public 저장소 바깥(`work/sujin-bookshelf-api/`)에 있습니다.


### 저장 위치
- 키: `sujin-bookshelf:v1` (브라우저 `localStorage`)
- `index.html` → **내 책장 데이터**에서 **JSON 내보내기 / JSON 가져오기**로 백업·이사할 수 있어요.
- 시크릿 모드·iframe 저장소 차단 환경에서도 앱이 죽지 않도록 저장 실패는 메모리 상태로 계속 동작합니다.

### 데이터 레이어 (`assets/js/data.js`)
모든 읽기·쓰기는 `window.BookshelfStore` 하나만 거칩니다.

```js
await BookshelfStore.init();              // localStorage에서 불러오기
BookshelfStore.addBook({ title: '…' });   // 추가 → 변경 이벤트 자동 발행
BookshelfStore.subscribe(() => render()); // 화면은 이벤트만 구독
```

나중에 노션 API(또는 작은 서버)를 붙일 때는 어댑터만 갈아 끼우면 됩니다.

```js
BookshelfStore.useAdapter({
  async load() {
    const res = await fetch('/api/bookshelf');
    return res.json();                    // { books, quotes, awards }
  },
  async save(state) {
    await fetch('/api/bookshelf', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(state)
    });
  }
});
await BookshelfStore.init();
```

- 저장 상태 구조: `{ version, books[], quotes[], awards[], meta }`

### 데이터 모델 요약
- **book**: `id, title, author, color, coverUrl, spineUrl, spineTrim(0~48, 0.1단위 · 기본 0), spineTrimY, pages, genre, status(planned|reading|finished), startDate, finishDate, rating(0~5, 0.5단위), review(한줄평), fullReview(긴 후기 · 글자 수 제한 없음), favorite, createdAt`  (옛 데이터에 `spineTrim`·`fullReview`가 없으면 0·빈 값으로 자동 보완)
- **quote**: `id, bookId, text, page(문자열 · '123-125' 등 연속 페이지 가능), createdAt`
- **award**: `id, year, category(fiction|nonfiction|quote|author), bookId | quoteId`

---

## 5. 파일 구성

```
work/sujin-bookshelf-widgets/
├── index.html            전체 허브 & 미리보기 대시보드
├── panel.html            메인 패널 위젯
├── shelf.html            연간 · 전체 책장 위젯
├── quote.html            단독 인용 위젯
├── calendar.html         독서 캘린더
├── award.html            연간 독서 어워드
├── README.md
└── assets/
    ├── css/
    │   ├── common.css    디자인 토큰·라이트/다크·모달·팝오버·표지·별점·폼
    │   ├── index.css     허브·히어로·미니 책장·미리보기 프레임·데이터 목록
    │   ├── panel.css     3칼럼 보드·오늘의 문장·구절 저장
    │   ├── shelf.css     화이트 케이스·매트 블랙 선반·책등·책갈피 리본·인덱스
    │   ├── quote.css     매거진 인용 카드·미니멀 메모 카드
    │   ├── calendar.css  달력·슬림 컬러 바
    │   └── award.css     4분할 어워드 그리드·선택 모달
    └── js/
        ├── data.js       BookshelfStore (샘플 데이터·localStorage 어댑터)
        ├── common.js     테마·설정·모달·팝오버·토스트·색 계산·표지/별점·책등 레이아웃·캔버스 도우미
        ├── book-form.js  책 추가/수정/삭제 모달
        ├── quote-form.js 구절 추가/수정/삭제 모달
        ├── book-pop.js   책 정보 팝오버
        ├── index.js      허브·미리보기·데이터 관리·JSON 백업
        ├── panel.js      보드·빠른 추가·오늘의 문장
        ├── shelf.js      책장 렌더·연도 필터·4:5 이미지 저장
        ├── quote.js      인용 카드·디자인 전환·랜덤
        ├── calendar.js   독서 캘린더
        └── award.js      어워드 선택·4:5 카드 저장
```

한 장 사용법 설명서 v2 소스: `work/sujin-bookshelf-guide/guide_v2.html` (렌더: `render.py` → `downloads/sujin-bookshelf-guide-2026-12-29/수진님의_인생책장_사용법_설명서_v2.png`, 1200px 폭 · 2× 해상도, `shelf_thumb.png` 썸네일 사용).

---

## 6. 디자인 · 저작권 메모

- 텀블벅의 `<인생책장>` 프로젝트는 **기능 아이디어만 참고**했고, 디자인·문구·코드·일러스트는 모두 이 폴더에서 새로 작성한 오리지널입니다.
- 폰트는 Google Fonts CDN(`Gowun Batang`, `Hahmlet`, `Noto Sans KR`)을 불러오고, 네트워크가 없을 때는 시스템 폰트(Noto Serif/Sans CJK KR)로 자연스럽게 대체됩니다.
- 샘플 책 정보(제목·작가)는 실제 도서이지만 **한줄평과 구절 문장은 화면 예시용으로 새로 쓴 오리지널 문장**입니다. 실제로 쓰실 땐 마음에 든 문장으로 바꿔 주세요.
- 표지 이미지는 저작권 걱정 없이 쓰도록 **표지 색 + 제목으로 만든 오리지널 타이포 표지**가 기본이고, 원하는 표지는 "표지 이미지 주소"에 URL을 넣으면 그 위에 덮입니다.

---

## 7. 검수 결과 (헤드리스 Chromium · 모던 매거진 v2)

### v15 — 노션 실시간 동기화 · 긴 후기 · 연속 페이지 구절 (검수: `qa/sujin-bookshelf-widgets/v15/v15_qa.py`, 결과: `v15_result.json`)
- 6개 페이지 모두 노션 실제 데이터(책 3 · 구절 2 · 어워드 1) 로드 · 콘솔 에러 0 · 설정 팝오버 `Notion 실시간 연결됨`·`지금 새로고침` 동작
- 2,000자가 넘는 긴 후기(5,714자) → 노션 본문 블록(`📖 긴 후기` + 문단 4개) · 새 컨텍스트 재로드 일치 · 수정 시 블록 교체 · 삭제 시 archive
- 표지·책등 사진 업로드 → KV `/api/img/…`(200 · `immutable`) → 노션 저장
- 구절 쪽수 `123-125` → `p. 123-125`, `p. 15~17` → `p. 15~17`(중복 p. 방지), `12, 15` → `p. 12, 15`
- Worker 실패 시 낙관적 반영 → 1.6초 뒤 자동 롤백 + 토스트 · 어워드 선택/해제 · 스크린샷 `shelf_synced_1280.png` · `settings_sync_status.png` · `bookform_longreview.png` · `quoteform_page_range.png`

검수 스크립트: `qa/sujin-bookshelf-widgets/v2_qa.py`, 스크린샷·내보내기 이미지: `qa/sujin-bookshelf-widgets/v2/`

- 6개 페이지 데스크톱(1280×900)·모바일(375×812)·임베드(900×640)에서 **콘솔 에러 0건**, **기본 이모지 0건**(렌더링 DOM·설정·모달·팝오버 포함)
- 375px 모바일에서 **가로 넘침 없음** (`scrollWidth === clientWidth`), 임베드 900px도 가로 넘침 0
- 임베드(900px) 높이: 책장 682 · 패널 640 · 인용 643 · 캘린더 640 · 어워드 640
- 상호작용 확인: 칸반 빠른 추가·카드 메뉴, 책장 팝오버·인생작 표지 토글·연도 필터, 인용 매거진↔메모 전환, 캘린더 바 호버·월 이동·기록 있는 달 바로가기, 어워드 선택, JSON 내보내기, 설정(글꼴·다크 모드), 샘플 복원
- PNG 내보내기(1080×1350 확인): `export_shelf_all.png`, `export_award.png`
- 한 장 설명서 v2: `downloads/sujin-bookshelf-guide-2026-12-29/수진님의_인생책장_사용법_설명서_v2.png` — 2400×7182 (1200px 폭 · 2×), 넘침·잘림 0, 콘솔 에러 0

### v3 — 양장본 책등 디테일 & `spineUrl` (검수: `qa/sujin-bookshelf-widgets/v3_qa.py`, 결과: `qa/sujin-bookshelf-widgets/v3/`)
- 책등 두께 `38~51px`·높이 `139~160px`(쪽수 + 책별 판형 리듬), 선반 바닥 정렬 동일(각 줄 `bottom` 픽셀 일치 확인)
- 텍스트 책등: 상단 장르 마크 · 중앙 세로 제목(영역 안 세로 중앙 정렬) · 하단 저자 · 상하단 제본 밴드(소설·문학 2줄 / 비문학 1줄) · 클로스 노이즈 결 · 제본 곡률 · 접지 그림자 — HTML·미니 책장·4:5 PNG 동일 적용
- `spineUrl` 책등 이미지: HTML `object-fit: cover`, Canvas 중앙 크롭 동일, 로드 실패 시 타이포 책등으로 자동 복귀
- 표지 대표색 추출: 같은 출처 테스트 이미지에서 `#1F6B6B` 추출 → 새 책에 자동 적용, 기존 책은 `이 색 적용` 버튼으로 제안만(색 유지 확인)
- 6개 페이지 데스크톱·모바일·임베드 콘솔 에러 0, 이모지 0, 375px·900px 가로 넘침 0, 임베드 높이 682px 유지
- 스크린샷: `d_shelf.png` · `d_index.png` · `e_shelf.png` · `m_shelf.png` · `export_shelf_all.png`(1080×1350) + 다권 테스트 `d_shelf_many.png` · `export_shelf_many.png`

### v4 — 책등 사진 원본 비율 딱 맞춤 & 임베드 넘침 0 (검수: `qa/sujin-bookshelf-widgets/v4/v4_qa.py`, 결과: `qa/sujin-bookshelf-widgets/v4/`)
- **spineUrl 책등 사진**: 이미지가 로드되면 `naturalWidth / naturalHeight` 비율을 읽어 `폭 = 비율 × 책 높이(--h)`로 상자를 딱 맞춤 → 잘림 0 · 여백 0 · 찌그러짐 0 (실제 책등 사진 기준 비율 0.20 → 30.2×151px, 0.40 → 62×155px). 아주 가늘거나 넓은 사진만 높이 150px 기준 폭 26~80px로 제한
- `.spine.has-img::before` · `.hs-spine.has-img::before`: 흰 광택·제본 곡률·클로스 노이즈 제거(얇은 1px 가장자리 선 `inset 0 0 0 1px rgba(0,0,0,0.08)`만) → 흰 바탕 책등 사진이 깨끗하고 선명하게 (요소 픽셀 비교 평균 차이 4~7/255)
- `coverUrl` 표지: `.cover.has-img`로 기본 타이포 표지(제목·작가·안쪽 프레임)를 숨기고 사진이 `object-fit: cover`로 꽉 차게 (표지 비율이 다르면 가운데 기준 cover 컜롭, 로드 실패 시 타이포 표지로 복귀)
- **4:5 PNG 내보내기**: HTML과 같은 비율 계산 · 이미지 책등에 클로스/광택을 덮지 않고 원본 그대로 + 1px 가장자리 선 → `export_shelf_v4.png`(1080×1350)에서 책등 상자 38×187px(0.203) · 78×192px(0.406) 확인
- **임베드 넘침 수정**: `shelf.js`의 배치 계산(`layoutMetrics`)을 `shelf.css` 미디어 쿼리와 1:1로 맞춤(전에는 임베드 >940px에서 CSS는 236px+24 / JS는 204px+20을 써서 책이 많으면 줄이 케이스를 30px 넘고 INDEX를 침범, 710~730px에서도 같은 불일치). 렌더 후 `scrollWidth > clientWidth`면 그만큼 줄여 다시 배치하는 안전장치 추가
- 검수(수진님 실제 책장 5권: 인생작 2 + 책등 사진 2 + 2025년 1): 임베드 780·900·960·1060·1280px 모두 `scrollWidth === clientWidth`, `4:5 이미지 저장`·`4 TITLES`·`☆ 5.0`까지 우측 잘림 0 · 15권 다권 스트레스 테스트도 임베드 420~1300px(10px 간격)·일반 360~1300px 전 폭에서 넘침 0
- 바닥선 정렬: 모든 책등·표지 `bottom` 동일(2x 확인), 모바일 375px·다크 테마·헤드리스 콘솔 에러 0, 깨진 spineUrl → 타이포 책등 자동 복귀 확인
- 스크린샷: `v4_embed_780.png` · `v4_embed_900.png` · `v4_embed_960.png` · `v4_embed_1060.png` · `v4_embed_1280.png` · `v4_embed_960_row_2x.png` · `v4_desktop_1280.png` · `v4_mobile_375.png` · `v4_dark_embed_960.png` · `v4_hero_shelf.png` · `export_shelf_v4.png`

### v5 — 표지·책등 사진 직접 업로드 · 책등 흰 여백 자동 제거 · 책장 제목 변경 (검수: `qa/sujin-bookshelf-widgets/v5/v5_qa.py`, 결과: `qa/sujin-bookshelf-widgets/v5/v5_result.json`)
- **사진 업로드**: `[사진 업로드/사진 바꾸기]`·`[삭제]` 버튼 + 숨은 `<input type="file" accept="image/*">`. data URL일 때는 주소 입력칸을 `업로드된 사진 사용 중 · 341×640 · 12KB` 배지로 바꿔 깔끔하게 표시
- **리사이즈·압축**: 표지 최대 높이 640px quality 0.82(투명 PNG는 WebP 보존) · 책등 640px quality 0.85 → 각각 약 11~12KB(`test_cover.png` 427×640 11KB · `test_padded_spine.png` 341×640 12KB)
- **책등 흰 여백 자동 제거**: `UI.analyzeSpineTrim` — 가장자리부터 거의 단색 흰색·밝은 회색(R,G,B ≥ 228 & 채도 낮음, 또는 균일한 밝은 회색)이 92% 이상인 열을 감지해 정지(안쪽 글자/디자인은 안 건드림, 여유 마진 1~2px, 최대 좌우 각 35%, 남는 폭 16px 이상, 좌우 비대칭이면 넓은 쪽 초과분만 잘라 가운데 정렬). 좌우 30% 흰 띠 테스트 이미지(`test_padded_spine.png` 480×900) → **자동 29% 트리밍**, 흰 여백 있던 열 사라짐(요소 픽셀 검사 `innerNearWhiteCols = 0`)
- **수동 조절**: `양쪽 여백 자르기 (%)` 슬라이더(0~35%, 0.5 단위) + `[원본 그대로 쓰기]` 토글. `spineTrim > 0`이면 책등 상자 폭 = `원본 비율 × (1 − 2×trim) × 높이`로 줄고, `.spine-media`(overflow hidden) 안에서 이미지가 `width: 1/(1−2t)`, `left: −100t/(1−2t)%`로 확대돼 가운데 알맹이만 보임. 책장 · 허브 미니 책장 · 모달 미리보기 · `Canvas 4:5 PNG`(`ctx.drawImage` srcX/srcW) 모두 동일 크롭
- **외부 CORS 주소**: `UI.probeSpineTrim`으로 픽셀을 못 읽으면 한 줄 안내"외부 주소는 자동 여백 제거가 안 돼서, 아래 슬라이더로 양쪽을 잘라 쓰세요." + 수동 슬라이더로 동일하게 크롭(25% → 이미지 `width:200%; left:-50%`, 상자 폭 0.5배)
- **책장 제목**: 설정 팝오버에 `책장 제목` 입력(기본 `수진님의 인생책장`, 최대 40자, 공백만 남으면 기본값으로 복귀, `localStorage` 키 `sujin-bookshelf:title`) → 6개 페이지 헤더 `.brand-name` · `<title>` · 히어로 제목/푸터 · 같은 출처 iframe 미리보기 실시간 반영 · 책장·어워드 4:5 PNG의 상단 마스트헤드/하단 서명/파일명(`우리-자매의-인생책장_전체_4x5.png`)에 반영
- **용량 초과**: `localStorage` 가 꽉 찬 상태에서 저장 → 토스트 `저장 공간이 부족해요. 오래된 사진이나 안 쓰는 책을 정리해 주세요` · 모달 유지 · 상태 롤백(책 수 6 유지) · 공간을 비우고 다시 저장하면 정상 저장
- 검수: `test_cover.png` 표지 업로드 → 대표색 `#6A3337` 자동 적용 · 4:5 PNG 1080×1350에 업로드 표지·트리밍 책등·바뀐 제목 반영 · 옛 데이터(`spineTrim` 없음) → 0으로 호환 · 모바일 375px 넘침 0 · 콘솔 에러 0(CORS 감지는 예상된 네트워크 로그 2건만) · 이모지 0
- 스크린샷: `form_spine_auto.png` · `form_spine_manual25.png` · `form_spine_original.png` · `form_cover_uploaded.png` · `form_cors_hint.png` · `shelf_upload_1280.png` · `spine_uploaded_elem.png` · `hero_shelf.png` · `settings_popover.png` · `settings_title_changed.png` · `export_shelf_upload_title.png` · `export_award_title.png` · `quota_toast.png` · `mobile_form_375.png` · `mobile_shelf_375.png` · `legacy_shelf.png` · `title_shelf.png`

### v6 — 책등 48% 4면 여백 제거 · 표지/책등 사방 잘림 0 (검수: `qa/sujin-bookshelf-widgets/v6/v6_qa2.py`, 결과: `qa/sujin-bookshelf-widgets/v6/v6_result.json`)
- **4면 자동 여백 트리밍**: `UI.analyzeSpineTrim`이 좌우(최대 48%)뿐 아니라 위·아래(최대 48%) 흰 여백도 감지 → `spineTrim`(좌우) · `spineTrimY`(위아래)로 저장 (0.1% 단위, 남는 폭·높이 12px 이상, 여유 마진 1~2px). 업로드 시 4면 비대칭이면 넓은 쪽 초과분만 잘라 가운데 정렬 후 재감지. 옛 데이터(`spineTrimY` 없음)는 0으로 호환
- **수동 슬라이더 `0~48%`(0.1 단위)**: `common.js` · `data.js` · `book-form.js` 상한 35% → 48%. `[원본 그대로 쓰기]`는 좌우·위아래 모두 되돌림
- **극단 책등 비율**: `UI.spineImgWidth(ratio, h, trim, trimY)` = `ratio × (1−2·trim)/(1−2·trimY) × h`, 폭 클램프 높이 150 기준 **10~120px**(얇은 시집 9%→16px, 벽돌책 70%→104px 모두 원본 비율 그대로)
- **사방 잘림 0**: `.spine-img` · `.hs-img` · `.bf-spine .spine-img` → `object-fit: contain`, img 요소를 `width: 1/(1−2t)% · height: 1/(1−2ty)% · left: −tx/(1−2tx)% · top: −ty/(1−2ty)%`로 확대해 잘라낸 알맹이만 정확히 노출(클램프된 극단값도 잘리지 않고 여백만 생김). Canvas `drawSpine`도 같은 `contain` 방식으로 `srcX/srcY/srcW/srcH` 그림
- **표지 사방 잘림 0**: `.cover-img` → `object-fit: contain`(배경은 표지 색 `--c`), `UI.drawCoverCanvas`도 `contain`으로 중앙 배치. 책장 정면 표지(`cover--face`)는 표지 비율에 맞춰 폭을 자연스럽게 조정(비율 0.26~1.13 범위, 그 밖은 176px 제한 후 contain) — HTML·Canvas 동일. 팝오버·패널·허브 미니 책장·폼 미리보기도 contain
- 검수(극단 케이스, 1280 데스크톱 · 375 모바일): 얇은 시집 1000×1000 가운데 폭 9%+위아래 5% → 자동 `trim 45.1% · trimY 4.6%`, 책등 상자 16.1×149px · 알맹이 잘림 0 · 빈 띠 ≤0.66px · 빨간 네 변 테두리 마커 4면 100% 생존 / 12%(양쪽 44%) → `43.7% · 4.6%`, 21×151px 잘림 0 / 벽돌책 70% → 자동 14.6% 흰 여백만 제거, 104×147px 잘림 0 / 정사각 800·길쭉 600×1000·가로 1000×600 표지 → cover--face 156×156 · 93.6×156 · 176×156(contain 176×105.6) 모두 빨간 4면 테두리 생존, 가로형도 다른 책·선반과 겹침 0(행 `minGap 3px`, `overlaps 0`, `insideCase true`) / 수동 슬라이더 `max=48`, 48%·44% 저장 반영 / 4:5 PNG(1080×1350) 빨간 마커 6개 모두 4면 온전 / 팝오버·패널·허브·모바일 375px(`docScrollW 375`, `spills 0`, 행 겹침 0) · 콘솔 에러 0
- 스크린샷: `shelf_desktop_1280.png` · `elem_spine_thin.png` · `elem_spine_sq120.png` · `elem_spine_brick.png` · `elem_spine_thin_trim44.png` · `elem_face_cover_sq.png` · `elem_face_cover_tall.png` · `elem_face_cover_land.png` · `form_thin_slider48.png` · `popover_square_cover.png` · `panel_covers.png` · `hero_shelf.png` · `export_shelf_45.png` · `mobile_375.png`
