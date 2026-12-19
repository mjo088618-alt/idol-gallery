# 아이돌 갤러리 — 웹 배포판

피클 미니앱 「아이돌 갤러리」를 **바로 웹에 올릴 수 있는 독립 웹 버전**으로 묶은 폴더입니다.
이 폴더만 통째로 올리면 됩니다. (정적 사이트 · 서버·DB·빌드 도구 불필요 · 고정비 0원)

- 배포 주소(OG/공유 카드에 쓰는 값): `https://idol-gallery.example.com`
- 게임 원본: 피클 미니앱 `mini-apps/gals-panic/`
- 다시 빌드: `python3 web-deploy/build.py` (게임을 고친 뒤 실행)
- 자동 검증: `python3 web-deploy/test-web.py` (스크린샷은 `web-deploy/preview/`)
- **작업 지침: `AGENTS.md`** (첫 화면·보상·저장·성능 절대 규칙과 "새 의상/챕터 추가" 체크리스트)
- **신규 의상 로드맵: `docs/outfit-roadmap.md`** (1~4번 12벌 파일명·프레임·공통 프롬프트)
- **회귀 검사(CI): `scripts/ci_check.py`** · `.github/workflows/ci.yml` — push/PR 마다 자동 실행

## 0. 2026-12-20 개편 — 첫 화면 = 5인 아이돌 쇼케이스

- **홈**: 앱을 열면 곧바로 5인 쇼케이스(선택된 일러스트가 화면 위 ~2/3, 얼굴 위 글자·버튼 없음).
  그림 아래 **얼굴 썸네일 1줄**(선택 얼굴 밝은 테두리+이름) · 썸네일 탭/좌우 스와이프/이전·다음 버튼(자동 슬라이드 없음) ·
  버튼은 **`{이름}으로 시작`**(예: `노엘로 시작` → 선택 화면 없이 37번 스테이지 직행) + **`크게 보기`** 두 개.
  첫 방문은 서린, 재방문은 마지막 선택 캐릭터(`gp.lastChar`). 홈 이미지는 `home/h1..h5.webp`(720×1080 크롭) ·
  `home/t1..t5.webp`(160×160 얼굴) · `home/f4,f5.webp`(시트 캐릭터 전체 프레임, 별도 WebP) — 첫 화면에서 3×3 시트를 디코드하지 않음.
  얼굴 좌표는 `home/face-focus.json`(=`FACE_FOCUS`, `STAGE_FACE_FOCUS`).
- **원탭 감상 뷰어**(홈 `크게 보기`/그림 탭 · 사진첩 공용): 1탭 메뉴 숨김/복귀 · 더블탭 얼굴 중심 확대↔원래 배율 ·
  핀치 줌+줌 중 드래그 이동(줌 중 스와이프로 사진 넘김 금지) · 1배율 좌우 스와이프 = 같은 캐릭터 다음/이전 공개 컷 ·
  5명 대표 일러스트 1장은 첫 방문부터 무료(해금 상태는 그대로) · 하단 `이 캐릭터로 플레이` ·
  브라우저/안드로이드 뒤로가기(`history.pushState/popstate`) 1회로 사이트가 닫히지 않고 보던 캐릭터·컷 복귀.
- **80% 공개 + 100% 런웨이 둘 다**: 80% 첫 도달 시 1단계 그림(로브)+일반 클리어(+60)를 먼저 저장하고 게임을 멈춰
  `여기서 완료 / 100% 도전` 선택. 도전 후 실패해도 확보 보상 유지. 79%→100% 한 번에 두 해금 각 1회(+210) · 중복 지급 0.
- **성능**: 1/60초 고정 스텝 + 렌더 분리, 월드 정적 레이어 캐시, 작은 점령은 변경 영역만 안개 갱신,
  게임 화면 유리 블러·라운드 클리핑 제거 → 헤드리스 측정 p95 300~400ms → 16.7ms(60fps). 자세한 수치는 `web-deploy/preview/perf-report.md`.

---

## 1. GitHub Pages 배포 (가장 간단 · 무료)

```bash
# 이 폴더(idol-gallery)를 저장소 루트로 그대로 올린다
git init -b main
git add . && git commit -m "idol gallery web"
git remote add origin https://github.com/<아이디>/idol-gallery.git
git push -u origin main
# 저장소 → Settings → Pages → Branch: main · 폴더: / (root) → Save
```
→ `https://<아이디>.github.io/idol-gallery/`
(모든 경로가 상대 경로이고 `.nojekyll` 이 들어 있어 하위 폴더 배포에서도 그대로 동작합니다.)

### Vercel / Cloudflare Pages
- **Vercel**: `npx vercel --prod` (Framework Preset: Other, Build Command 없음)
- **Cloudflare Pages**: 대시보드 → Upload assets → 이 폴더 업로드

### 배포 후 1분 점검
1. 주소를 실제 도메인으로 바꿔 다시 빌드:
   `IG_SITE_URL=https://내주소 python3 web-deploy/build.py`
   (og:url·og:image 가 절대 주소여야 카카오톡·X 공유 카드가 뜹니다.)
2. 공유 카드 미리보기 확인: [opengraph.xyz](https://www.opengraph.xyz/)
3. HTTPS 인지 확인 (광고·결제·PWA 설치 모두 HTTPS 필수)

---

## 2. 광고 — `AD_CONFIG` (`ig-config.js`)

| 항목 | 넣는 값 |
|---|---|
| `adsenseClient` | `ca-pub-0000000000000000` |
| `adsenseSlotTop` | 타이틀 화면 하단 광고 단위 ID |
| `adsenseSlotBottom` | 사진첩 하단 광고 단위 ID |
| `mode` | `'auto'`(권장) · `'demo'`(자리만 보기) · `'off'` |
| `rewarded.client` | 보상형 광고용 `ca-pub-...` (H5 게임 광고) |

- **세 값만 채우면** 지면이 바로 뜹니다. 비어 있으면 **레이아웃 그대로 지면만 숨김**(깨지지 않음).
- 배치 위치: ① 타이틀 화면 아래 ② 사진첩 아래. **게임 플레이 화면은 가리지 않습니다.**
- 배치 미리보기: 주소 뒤에 `?ads=demo` 를 붙이면 실제 광고 없이 자리만 보입니다.
- 플레이어가 `✕` 로 접으면 그 세션 동안 숨겨집니다. 화면 높이 700px 미만이면 자동 숨김.
- "광고 보고 하트 +1"(보상형)은 `rewarded.client` 를 채우면 실제 재생, 비어 있으면 3초 데모 후 지급.

## 3. 결제 — `PAYMENT_CONFIG` (Lemon Squeezy · 가입비/월비 0원)

```js
packs: [
  { key:'coins500',  coins:500,  price:'₩1,500', priceEn:'$1.49', checkoutUrl:'' },
  { key:'coins1200', coins:1200, price:'₩3,300', priceEn:'$2.99', checkoutUrl:'' },
  { key:'coins3500', coins:3500, price:'₩7,900', priceEn:'$6.99', checkoutUrl:'' }
]
```
1. lemonsqueezy.com 가입 → Store → Products 에서 500 / 1,200 / 3,500 코인 상품 3개 생성
2. 각 상품 **Share → Checkout link** 를 `checkoutUrl` 에 붙여넣기
3. 상품의 **Redirect URL** 을 `https://내주소/?paid_pack=coins1200` 형식으로 지정
   (또는 링크 뒤에 `?redirect_url=https://내주소/?paid_pack=coins1200`)
4. 결제 완료 → 그 주소로 복귀 → **해당 코인 자동 지급** + 주소창 파라미터 자동 제거

- 게임에 이미 있는 **코인 충전 상점(💎)의 패키지 버튼이 그대로 결제창으로 연결**됩니다.
- `checkoutUrl` 이 비어 있고 `demo:true` 면 '데모 충전'(실제 결제 없음)으로 흐름을 확인할 수 있습니다.
- **공개 전 `demo:false`** 로 바꾸세요. 그러면 URL 없는 상품은 결제창으로 넘어가지 않고 안내만 나오며, 게임의 '무료 체험 충전(무한 +500 💎)' 버튼도 자동으로 숨겨집니다.
- 올패스(하트 무제한)도 같은 방식: `allpass.checkoutUrl` + `?paid_allpass=1` 복귀.
- ⚠ 실서비스에서는 Lemon Squeezy **웹훅(서명 검증)** 으로 지급하는 것이 안전합니다. 지금 구현은 결제 복귀 파라미터 방식(가장 간단한 0원 구조)입니다.

## 4. 해외(영어) 유저

- 기기 언어가 한국어가 아니면 **첫 실행이 자동으로 영어 모드**로 열립니다(설정에서 변경 가능).
- 영어 모드에서는 가격이 **$1.49 / $2.99 / $6.99**, 올패스 **$3.99** 로 표시됩니다(게임 내 코인 상점 포함).
- 상점·안내 문구는 전부 한/영 이중 언어입니다.

## 5. 하트(스태미나)

- 기본 5개, 스테이지 시작·재도전마다 1개 소모, **30분마다 1개 자동 충전**.
- 0개면 자동으로 하트 상점이 열립니다. "광고 보고 +1"(무료) 통로가 늘 있어 결제 없이도 계속 플레이 가능.
- 하트 풀충전은 게임 코인 50 💎 (게임 코인 경제와 동일 화폐 사용).
- 저장: `localStorage` (`ig.hearts`, `ig.pass`)

---

## 6. 폴더 구성

```
idol-gallery/
├── index.html              게임 (미니앱 최신본 + 웹 셸 패치)
├── ig-config.js            ★ 광고·결제·하트 설정 (여기만 고치면 됨)
├── ig-shop.js              하트 상점 · 보상형 광고 · AdSense · Lemon Squeezy 어댑터
├── ig-web.css              PC 폰 프레임 · 광고 밴드
├── ig-shop.css             상점 UI
├── g9_*.webp / gp_bgm_*.mp3  게임 이미지·음원
├── home/                   홈 전용 이미지(웹은 별도 파일 · 미니앱은 __GPHOME data URL 내장)
├── docs/outfit-roadmap.md  신규 의상 12벌 규격
├── AGENTS.md               작업 지침(절대 규칙)
├── scripts/ci_check.py     회귀 검사 (+ .github/workflows/ci.yml)
├── og-image.jpg            공유 카드 1200×630
├── icon-192/512/maskable-512/180.png, favicon.svg, favicon-32.png
├── manifest.webmanifest    홈 화면에 추가(PWA)
├── .nojekyll               GitHub Pages 용
└── robots.txt
```

## 7. 웹 배포판에서 달라진 점 (게임 규칙·그래픽·음원은 미니앱과 동일)

- PC 넓은 화면(900px↑): 네온 배경 위 **가운데 폰 프레임**. 모바일은 전체 화면.
- 공유 카드(OG) · 파비콘 · PWA 매니페스트 · 웹폰트(Black Han Sans·Jua·Hahmlet·Bodoni Moda·Barlow Condensed·Press Start 2P·Pretendard).
- 하트 상점(스태미나·올패스) · 광고 지면 2곳 · 보상형 광고 · Lemon Squeezy 결제 어댑터.
- 기기 언어 자동 감지(한국어가 아니면 영어) + 영어 달러 가격 표시.

## 8. 공개 전 체크리스트

- [ ] `PAYMENT_CONFIG.demo = false`
- [ ] `packs[].checkoutUrl` / `allpass.checkoutUrl` 실제 결제 링크
- [ ] `AD_CONFIG.adsenseClient` · `adsenseSlotTop` · `adsenseSlotBottom` (또는 `enabled:false`)
- [ ] `IG_SITE_URL` 실제 도메인으로 재빌드
- [ ] 사업자 정보·통신판매업 신고 번호·환불 정책 페이지 하단 표기 (전자상거래법)
- [ ] 실기기(iOS Safari / Android Chrome)에서 소리·터치 확인
- [ ] 청소년 결제 보호(법정대리인 동의 안내) 문구 검토
