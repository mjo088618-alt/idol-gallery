# AGENTS.md — 아이돌 갤러리 작업 지침

이 저장소는 「아이돌 갤러리」(갈스 패닉식 영역 점령 + 5인 아이돌 수집)의 **웹 배포판**이다.
모든 것이 정적 파일이고 게임 본체는 `index.html` 한 장(+ `home/` 이미지, `g9_*`·`gp_*` 에셋, `ig-*.js/css`)이다.
아무것도 모르는 상태로 이 저장소를 받아 고쳐도 아래 규칙만 지키면 사용자 기록과 첫 화면 경험이 망가지지 않는다.

## 0. 30초 요약 — 절대 깨면 안 되는 것

1. **첫 화면 = 5인 아이돌 쇼케이스 홈.** 타이틀 → 캐릭터 선택 2단계로 되돌리지 말 것.
   - 선택된 아이돌 일러스트가 화면 위쪽 약 2/3를 채운다. 상단 작은 로고 말고는 **얼굴 위에 글자·버튼 금지**.
   - 그림 바로 아래 **얼굴 썸네일 1줄(5명)**: 선택된 얼굴 = 밝은 테두리 + 이름. 점 5개로 대체 금지.
   - 전환: 썸네일 탭 / 큰 그림 좌우 스와이프 / 얼굴과 겹치지 않는 이전·다음 버튼. **자동 슬라이드 금지**.
   - 주 버튼은 딱 2개: **`{이름}으로 시작`**(조사 자동: 서린으로·노엘로·스텔라로) + **`크게 보기`**. 시작 버튼은 선택 화면을 거치지 않고 곧바로 그 캐릭터의 스테이지로 들어간다.
   - 첫 그림 준비 즉시 **0.35초 무대 등장**(12~18px 상승 + 한 박자 늦은 배경 조명). 긴 인트로·로딩 문구 금지.
   - 첫 방문 = 대표 캐릭터(서린), 재방문 = 마지막 선택 캐릭터(`localStorage gp.lastChar`). 일일 보상·상점·설정·사진첩은 보조 위치.
2. **45스테이지 · 기존 캐릭터·스테이지 ID(1..45) · 저장 데이터 100% 보존.**
   `localStorage` 키(`gp.progress` v3, `gp.lang`, `gp.mute`, `gp_player_name`, `gp.lastChar`)와 `prog.state/best/stars/score/coins/daily/nw` 구조를 바꾸지 말 것. 필요하면 **필드 추가만**.
3. **보상은 정확히 1회.** `settleClear()`는 멱등이다 — 같은 스테이지에서 80% 해금(+60, `prog.c80[id]`)·100% 해금(+150, `prog.c100[id]`)은 각 1회만. 79%→100% 한 번에 점령해도 두 해금을 각 1회 저장하고 바로 PERFECT(중복 팝업·코인 이중 지급 0).
4. **무료 대표 일러스트 1장(`hero`)** 은 첫 방문부터 크게 보기 가능하지만 **게임 보상·해금 상태를 건드리지 않는다**. 미해금 컷은 실제 조건 문구(`itemNeed()` → "3스테이지 80% 점령 시 공개")만 표시.
5. **이름·수치 하드코딩 금지.** 캐릭터 이름은 `CHARS`, 문구는 `applyLang()`의 `data-kr`/`data-en`, 확률·기준은 상수(`GOAL`, `PERFECT`, `PURGE`, `PURGE_ROOM`, `BIGCUT`, `COIN_*`)만 읽는다.

## 1. 파일 구조

| 경로 | 내용 |
|---|---|
| `index.html` | 게임 본체(HTML+CSS+JS 단일 파일). 상단 `__GPVID`(런웨이 영상 data URL), `__GPPORT`(5인 초상화), `__GPHOME`(홈 hero/thumb/full), `__GPAUD`(보이스) 가 내장돼 있다. |
| `home/h1..h5.webp` | 홈 상반신 크롭(720×1080). `t1..t5.webp` 얼굴 썸네일(160×160). `f4/f5.webp` 3×3 시트 캐릭터의 전체 프레임(900×1350). `face-focus.json` = 사용한 좌표 기록. |
| `g9_s1..27`, `g9_r1..27` | 스테이지 원화: `s`=비키니(100% 컷), `r`=로브(80% 컷). 900×1350 WebP. |
| `g10_s_sheet.webp` / `g10_r_sheet.webp` | 4번 스텔라 3×3 시트(2700×4050). 프레임 = 900×1350, 행 우선. |
| `c5_sheet1.webp` / `c5_sheet2.webp` | 5번 노엘 3×3 시트. |
| `g9_v1..12.mp3`, `gp_bgm_*.mp3`, `gp_vid_c1..c5.mp4` | 보이스·BGM·런웨이 영상. |
| `ig-config.js`, `ig-shop.js/css`, `ig-web.css` | 웹 전용: 광고/결제 설정, 하트·상점, PC 폰 프레임. |
| `docs/outfit-roadmap.md` | 1~4번 신규 의상 12벌 규격(파일명·프레임·공통 프롬프트). |
| `scripts/ci_check.py` | 자동 회귀 검사(정적 + Playwright). CI가 실행. |

> 원본 소스는 작업 공간의 `mini-apps/gals-panic/` (피클 미니앱) 이고, 웹 배포판은 `web-deploy/build.py` 가 생성한다.
> **이 저장소를 직접 고쳤다면** 같은 변경을 원본 `mini-apps/gals-panic/index.html` 과 `web-deploy/src/` 쪽에도 반영해야 다음 빌드에서 덮어쓰이지 않는다.

## 2. 데이터 모델 (index.html 안)

- `CHARS[0..4]` — 서린·서연·서린아·스텔라·노엘. `name/nameEn/port/th` + `faceFocus {x,y,zoom}`, `heroSrc`, `thumbSrc`, `fullSrc`, `tone`.
- `STAGE_DEF[0..44]` → `STAGES[0..44]` (`id: i+1`, `char`, `no` 1..9, `img`(비키니), `gown`(로브), `tier1`, `pose2`, `vid`, `aud`, `mx`, `boss`, `atk[]`, `faceFocus`).
  - `char` 0=서린(0..8) · 1=서연(9..17) · 2=서린아(18..26) · 3=스텔라(27..35) · 4=노엘(36..44).
- `FACE_FOCUS[5]` / `STAGE_FACE_FOCUS[45]` — 얼굴 중심(정규화 0..1)과 권장 확대율. `zoom` = 홈 2:3 크롭 폭(원본 폭 ÷ zoom). **새 원화를 넣으면 반드시 채운다.**
- `prog` — `{v:3, unlocked, best{}, stars{}, score{}, state{}, nw{}, coins, daily, c80{}, c100{}}`.
- 문구: HTML 요소에 `data-kr` / `data-en` 을 주고 `applyLang()` 이 치환. 동적 문구는 `L(kr,en)`.

## 3. 조작·게임 규칙 (바꾸면 안 되는 동작)

- 컨트롤: 왼손 스틱(`#padLeft`) / 오른손 DRAW(`#padRight`) 는 **`pointerId` 독립**. 화면 전환·`visibilitychange`·회전·`pointercancel`·`lostpointercapture`·`blur` 에서 `resetInputs()` 로 초기화.
- `inputFromVector(dx,dy)`: 데드존 **반지름 16%에서 이동 시작 / 10% 이하에서 정지**, 대각선 떨림엔 기존 축 유지, 직각 회전은 **최신 1개 방향을 약 90ms 예약**(`player.turn`)해 다음 합법 교차점(`applyBufferedTurn`)에서 실행.
- `movePlayer`: 진행 선분이 안전 경계(g===1)와 만나는 **첫 지점으로 스냅해 1회만** `finishTrail()`. 코너 어시스트는 빈 안개일 때만 칸을 메우고, 옆칸이 땅이면 닫힘, 적이 있으면 통과 금지(`cellHasEnemy`).
- 80% 흐름: `checkGoal()` → 79%대에서 `settleClear(false)` + `openGoalChoice()`(일시정지, `#mdGoal`: **여기서 완료 / 100% 도전**). 도전 후 실패해도 보상 유지. `pct>=PERFECT` 면 바로 `beginClear('perfect')`.
- 보스: 서펜트=머리 과거 경로(`boss.path`)를 거리 간격으로 추적 · 메카=조준→방향 고정(`lockA`)→돌진→회복(두 번째 공격마다 돌진) · 유도탄=회전 2.2rad/s·추적 2.2s 상한 · 외곽 스파크=`flipT` 예약 + 0.8초 전 경고(`s.warn`) · 모든 보스 `bossEnd()` 뒤 `cool` 빈틈.
- 감상 뷰어(`#mdView`, 홈·사진첩 공용): 원본 전체 `contain` · 1탭 = 메뉴 숨김/복귀 · 더블탭 = `faceFocus` 얼굴 확대↔원래 배율 · 핀치+확대 중 드래그(확대 중 스와이프로 사진 넘김 금지) · 1배율 좌우 스와이프 = 같은 캐릭터 다음/이전 공개 컷 · 하단 `이 캐릭터로 플레이` · `history.pushState/popstate` 로 뒤로가기 1회에 사이트가 닫히지 않고 보던 캐릭터·컷으로 복귀.

## 4. 성능 규칙 (개편 후 기준 — 되돌리면 60fps 가 깨진다)

- `loop()`: **1/60초 고정 스텝(`SIM_DT`, 프레임당 최대 3틱)** + 렌더 분리, 앱 복귀 시 `rawDt>0.25` 면 누적 시간 초기화.
- 정적 월드(원화+안개+경계)는 `buildWorldLayer()` 캐시 1장만 그린다. `paintArt/rebuildFog/applyMaskUpdate/resizeBoard/fogAlpha 변화` 때만 `worldDirty=true`.
- 작은 점령은 `applyMaskUpdate()` 로 변경 bbox 만(마스크·안개·경계·미니맵), 큰 정화·공개 연출은 `rebuildFog()`(공개 연출은 0.08 간격 스로틀).
- 작업 배열 재사용: `FLOOD_REACH`, `FLOOD_SEEN`, `TRAIL_MASK`, `CHANGED_CELLS`, `BFS_Q`. `captureFlood()` 에서 쓰지 않는 배열을 새로 만들지 말 것.
- 첫 화면에서 3×3 시트(`g10_*`, `c5_*`)를 자르지 않는다 — `ensureSlices(char)` 가 해당 캐릭터 화면에 들어갈 때만 슬라이스.
- 게임 중 `#ambient` 루프 정지(`ambStop`), 쇼케이스가 보드를 덮으면 게임 루프 렌더 정지, 뷰어 닫을 때 영상·오디오·모션 루프 정리(`closeViewerNow`).
- 게임 화면 CSS: `#deck` `backdrop-filter` 금지, `#board` 라운드 클리핑 금지(라운드는 월드 레이어에 `destination-in` 으로 굽는다).
- 성능 측정: `python3 web-deploy/perf-bench.py --dir <폴더> --out <json> --label <이름>` (S1 이동 / S2 긴 선 / S3 100% 정화 / S4 첫 런웨이). 목표: S1·S2 p95 ≤ 17ms, over-33ms 프레임 0.

## 5. 파일 수 제한 (피클 미니앱)

피클 미니앱 폴더는 **파일 ≤ 80개 · ≤ 30MB** 제한이 있다. 현재 79개다.
그래서 홈 전용 이미지(hero 5 + thumb 5 + full 2)는 파일로 추가하지 않고 `index.html` 안 `__GPHOME` data URL 로 내장한다(웹 배포판은 `home/*.webp` 별도 파일로 서빙 — `build.py` 가 `__GPHOME` 경로를 치환).
**에셋 파일을 새로 추가하기 전에** 80개를 넘지 않는지 계산하고, 넘으면 기존 파일 통합(시트화·내장·삭제)을 먼저 해야 한다.

## 6. "새 의상 추가" / "새 챕터 업데이트" 할 때 체크리스트

1. `docs/outfit-roadmap.md` 의 파일명·프레임·공통 프롬프트로 원화를 만든다(같은 그림을 다른 파일명으로 복사 금지 — CI가 파일 해시 중복을 잡는다).
2. 파일 수(≤80)·용량(≤30MB) 확인 → 넘으면 통합부터.
3. 원화 900×1350(또는 3×3 시트 2700×4050, 행 우선) · WebP q≈86.
4. `STAGE_DEF` 에 항목 추가/교체(`img`/`gown`/`vid`/`aud`/`mx`) — 기존 스테이지의 `id`·순서는 유지.
5. `STAGE_FACE_FOCUS`(45개) / 새 캐릭터면 `FACE_FOCUS`(5개)에 얼굴 좌표 `{x,y,zoom}` 입력.
6. 홈 이미지 재생성: `python3 web-deploy/make-home-assets.py` → `assemble`(미니앱) → `build.py`(웹).
7. 문구: 해금 조건은 `itemNeed()` 를 통해 자동 반영된다(하드코딩 금지).
8. `python3 scripts/ci_check.py` 통과 → 커밋.

## 7. 검사

```bash
python3 scripts/ci_check.py     # 정적(에셋 경로·중복 ID·해시) + Playwright(홈/시작/저장/보상 1회/뷰어 뒤로가기)
```
- CI: `.github/workflows/ci.yml` (push · pull_request 마다 실행)
- 로컬에 playwright 가 없으면: `pip install playwright && python -m playwright install chromium`
