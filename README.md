# 📚 수진님의 인생책장 — 노션 임베드 위젯 5종

수진님 개인용(0원, 무료 GitHub Pages 호스팅)으로 만든 **오리지널 독서 기록 위젯**입니다.
화사한 크림·화이트 바탕에 파스텔 책등, 오크 선반, 작은 화분·마스킹테이프·포스트잇 같은
아기자기한 디테일을 담았어요.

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
| **메인 패널** | `panel.html` | 예정 / 읽는 중 / 완독 칸반 · 카드 드래그앤드롭(모바일은 카드 메뉴 `⋯`) · 제목만 입력하는 빠른 책 추가 · 오늘의 랜덤 문장 · 구절 한 줄 저장 |
| **연간 · 전체 책장** | `shelf.html` | 오크 선반 위 파스텔 책등(높이·두께가 쪽수에 따라 달라요) · 인생작 ♥ 최대 2권은 북스탠드 위 표지 정면(토글) · 책등 클릭 시 한줄평·별점 팝오버 · 연도 필터 · **4:5 SNS 책장 이미지 PNG 저장** |
| **단독 인용** | `quote.html` | 심플 ↔ 포스트잇 디자인 즉시 전환(책 색 자동 매칭) · 카드 클릭 시 랜덤 구절 · 구절 추가 |
| **독서 캘린더** | `calendar.html` | 시작일~완독일(읽는 중이면 오늘까지)을 책 색 마스킹테이프로 표시 · 테이프 호버/클릭 시 책 카드 팝오버 · 월 이동 · "오늘" |
| **연간 독서 어워드** | `award.html` | 문학 · 비문학 · 구절 · 작가 4부문 수상작 선택(책 색 자동 매칭) · **4:5 어워드 카드 PNG 저장** |

### 공통 기능
- **글꼴 테마 2종**: 감성 세리프(Gowun Batang / Hahmlet, 기본) ↔ 심플 고딕(Pretendard / Noto Sans KR) — 우측 상단 ⚙ 설정
- **화면 모드**: 라이트 / 다크 / 시스템 자동 — ⚙ 설정 (선택은 `localStorage`에 저장)
- **책 추가·수정 모달**: 제목 · 작가 · 장르 · 쪽수 · 상태 · 시작일/완독일 · 별점(0.5 단위) · 한줄평 · 표지 색(12색 팔레트/직접 선택) · 표지 이미지 URL · 인생작 체크
- **인생작 규칙**: 연도마다 최대 2권 (초과하면 안내 문구가 떠요)
- **반응형**: 데스크톱 · 모바일 375px · 노션 `/embed` iframe(가로 넘침 없음)
- **샘플 데이터**: 책 6권 · 구절 8개 · 어워드 4개 (⚙ 설정 → "샘플 데이터로 되돌리기")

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

3. 블록 오른쪽 아래 핸들을 끌어 **높이**를 조절하세요. (권장: 책장 680px, 인용 600px, 캘린더 650px, 어워드 680px, 메인 패널 700px)
4. `?embed=1` 은 상단 여백을 줄이고 안내 문구를 숨겨 iframe 안에서 더 깔끔하게 보여 줍니다. (노션 iframe 안에서는 자동으로도 적용돼요)
5. `index.html`의 각 위젯 **"임베드 링크 복사"** 버튼을 누르면 배포 후 주소를 바로 복사할 수 있어요.

> **노션을 새로 만들 때**: 노션 연결이 되면 `책 목록` / `인상 깊은 구절` / `연간 어워드` DB와 노트 템플릿을 만들고,
> 이 위젯들과 연결할 수 있어요. 지금은 위젯 안에서 바로 추가·수정해도 모든 데이터가 `localStorage`에 저장됩니다.

---

## 4. 데이터 저장 · 백업 · 나중에 노션 API 연결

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

- 책 검색 자동완성(카카오 도서 검색 등) 자리는 `assets/js/panel.js`의 `handleQuickAdd()` 아래 주석으로 표시해 두었습니다.
- 저장 상태 구조: `{ version, books[], quotes[], awards[], meta }`

### 데이터 모델 요약
- **book**: `id, title, author, color, coverUrl, pages, genre, status(planned|reading|finished), startDate, finishDate, rating(0~5, 0.5단위), review, favorite, createdAt`
- **quote**: `id, bookId, text, page, createdAt`
- **award**: `id, year, category(fiction|nonfiction|quote|author), bookId | quoteId`

---

## 5. 파일 구성

```
work/sujin-bookshelf-widgets/
├── index.html            전체 허브 & 미리보기 대시보드
├── panel.html            메인 패널 위젯
├── shelf.html            연간 · 전체 책장 위젯
├── quote.html            단독 인용 위젯
├── calendar.html         마스킹테이프 독서 캘린더
├── award.html            연간 독서 어워드
├── README.md
└── assets/
    ├── css/
    │   ├── common.css    테마 토큰·라이트/다크·모달·팝오버·표지·별점·폼
    │   ├── index.css     허브·히어로·미리보기 프레임·데이터 목록
    │   ├── panel.css     칸반 보드·오늘의 문장·구절 저장
    │   ├── shelf.css     오크 선반·파스텔 책등·북스탠드·화분
    │   ├── quote.css     심플 카드·포스트잇·마스킹테이프
    │   ├── calendar.css  달력·마스킹테이프 바
    │   └── award.css     어워드 카드·선택 모달
    └── js/
        ├── data.js       BookshelfStore (샘플 데이터·localStorage 어댑터)
        ├── common.js     테마·설정·모달·팝오버·토스트·색 계산·캔버스 도우미
        ├── book-form.js  책 추가/수정/삭제 모달
        ├── quote-form.js 구절 추가/수정/삭제 모달
        ├── book-pop.js   책 정보 팝오버
        ├── index.js      허브·미리보기·데이터 관리·JSON 백업
        ├── panel.js      칸반·빠른 추가·오늘의 문장
        ├── shelf.js      책장 렌더·연도 필터·4:5 이미지 저장
        ├── quote.js      인용 카드·디자인 전환·랜덤
        ├── calendar.js   마스킹테이프 캘린더
        └── award.js      어워드 선택·4:5 카드 저장
```

---

## 6. 디자인 · 저작권 메모

- 텀블벅의 `<인생책장>` 프로젝트는 **기능 아이디어만 참고**했고, 디자인·문구·코드·일러스트(책등·북스탠드·화분·마스킹테이프·포스트잇 등)는 모두 이 폴더에서 새로 작성한 오리지널입니다.
- 폰트는 Google Fonts CDN(`Gowun Batang`, `Hahmlet`, `Noto Sans KR`)을 불러오고, 네트워크가 없을 때는 시스템 폰트로 자연스럽게 대체됩니다.
- 샘플 책 정보(제목·작가)는 실제 도서이지만 **한줄평과 구절 문장은 화면 예시용으로 새로 쓴 오리지널 문장**입니다. 실제로 쓰실 땐 마음에 든 문장으로 바꿔 주세요.
- 표지 이미지는 저작권 걱정 없이 쓰도록 **표지 색 + 제목으로 만든 오리지널 표지**가 기본이고, 원하는 표지는 "표지 이미지 주소"에 URL을 넣으면 그 위에 덮입니다.

---

## 7. 검수 결과 (헤드리스 Chromium)

검수 스크린샷·내보내기 이미지는 `qa/sujin-bookshelf-widgets/` 에 있어요.

- 6개 페이지 데스크톱(1280×900)·모바일(375×812)·임베드(900×640)에서 **콘솔 에러 0건**
- 375px 모바일에서 **가로 넘침 없음** (`scrollWidth === clientWidth`), 임베드 900px도 가로 넘침 0
- 임베드(900×640) 높이: 책장 640 · 인용 640 · 캘린더 640 · 어워드 640 · 메인 패널 672
- 상호작용 확인: 칸반 드래그앤드롭·카드 메뉴 이동, 빠른 책 추가, 구절 추가/저장, 책장 팝오버·인생작 2권 제한, 연도 필터, 인생작 표지 토글, 인용 카드 랜덤·포스트잇 전환, 캘린더 테이프 호버/클릭·월 이동·기록 있는 달 바로가기, 어워드 선택·해제, JSON 내보내기/가져오기·샘플 복원, 설정(글꼴·다크 모드)
- PNG 내보내기(실제 다운로드 확인): `수진님의-인생책장_전체_4x5.png`, `수진님의-인생책장_2026_독서어워드_4x5.png` 모두 **1080×1350**
