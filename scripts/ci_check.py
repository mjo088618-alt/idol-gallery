#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""아이돌 갤러리 — 자동 회귀 검사 (CI)

    python3 scripts/ci_check.py

정적 검사
  · 깨진 에셋 경로 (index.html / ig-*.js / ig-*.css 가 참조하는 로컬 파일이 실제로 있는지)
  · HTML id 중복
  · 에셋 파일 해시 중복 (같은 그림을 다른 파일명에 복사한 '가짜 신규 의상' 금지)
  · 필수 구조 (홈 5인 썸네일 · 시작/크게 보기 버튼 · __GPHOME hero 5장 등)
브라우저 검사 (Playwright · Chromium)
  · 첫 화면 = 서린 쇼케이스, 페이지 오류 0
  · 노엘 선택 → `노엘로 시작` → 선택 화면 없이 37번 스테이지(인덱스 36) 진입
  · 기존 세이브(v3) 불러오기 시 해금·코인·기록 그대로
  · 보상 이중 지급 0 (80% +60 · 100% +150 · 79→100 +210 · 중복 호출 무시)
  · 감상 뷰어 뒤로가기 (history.back → 뷰어 닫힘·홈 유지 / 뷰어→플레이→뒤로 → 뷰어 복귀)
"""
import functools
import hashlib
import http.server
import json
import os
import re
import socketserver
import sys
import threading

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
HTML = os.path.join(ROOT, "index.html")

FAIL = []
def ok(name, cond, info=""):
    print(("  PASS " if cond else "  FAIL ") + name + ((" :: " + str(info)) if info and not cond else ""))
    if not cond:
        FAIL.append(name)


# ───────────────────────── 정적 검사 ─────────────────────────
def static_checks():
    print("[정적 검사]")
    s = open(HTML, encoding="utf-8").read()

    # 1) HTML id 중복
    ids = re.findall(r'\bid="([^"]+)"', s)
    dup = sorted({i for i in ids if ids.count(i) > 1})
    ok("HTML id 중복 없음", not dup, dup[:8])

    # 2) 에셋 경로 — 문자열 리터럴 중 파일명 같은 것 + src/href/url()
    exts_ref = (".html", ".css", ".js", ".webp", ".png", ".svg", ".mp3", ".mp4", ".ico", ".json", ".webmanifest")
    refs = set(re.findall(r'(?:src|href)="([^"#{}]+)"', s))
    refs |= set(re.findall(r"url\(['\"]?([^'\")]+)['\"]?\)", s))
    # STAGES 데이터의 영상 파일 + 보이스 파일(g9_v1..12.mp3) + 실루엣 시트
    refs |= set(re.findall(r"vid:'([^']+\.mp4)'", s))
    refs |= {"g9_v%d.mp3" % i for i in range(1, 13)}
    refs |= {"g9_sil_sheet.webp"}
    local = []
    for r in refs:
        r0 = r.split("?")[0].split("#")[0]
        if r0.startswith(("http", "data:", "mailto:", "tel:", "//", "javascript:")) or not r0:
            continue
        if r0.endswith(exts_ref):
            local.append(r0)
    local = sorted(set(local))
    missing = [r for r in local if not os.path.exists(os.path.join(ROOT, r.lstrip("/")))]
    ok(f"참조 에셋 존재 ({len(local)}개)", not missing, missing[:8])

    # 3) 파일 해시 중복 (에셋만)
    exts = (".webp", ".png", ".mp3", ".mp4", ".svg", ".ico", ".jpg")
    hashes = {}
    for fn in sorted(os.listdir(ROOT)):
        if not fn.lower().endswith(exts):
            continue
        p = os.path.join(ROOT, fn)
        if not os.path.isfile(p):
            continue
        h = hashlib.sha1(open(p, "rb").read()).hexdigest()
        hashes.setdefault(h, []).append(fn)
    dupf = [v for v in hashes.values() if len(v) > 1]
    ok("에셋 해시 중복 없음 (복사본 의상 금지)", not dupf, dupf[:4])

    # 4) 필수 구조
    ok("홈: 썸네일 컨테이너 #homeThumbs", 'id="homeThumbs"' in s)
    ok("홈: 시작 버튼 #homeStart · 크게 보기 #homeView", 'id="homeStart"' in s and 'id="homeView"' in s)
    ok("홈: 자동 슬라이드(setInterval 5.2초 크로스페이드) 없음", "tSlideT=setInterval" not in s)
    ok("뷰어: 이 캐릭터로 플레이 #btnVwGo", 'id="btnVwGo"' in s)
    ok("80% 선택 모달 #mdGoal", 'id="mdGoal"' in s)
    m = re.search(r"var __GPHOME=(\{.*?\});", s)
    if m:
        try:
            gh = json.loads(m.group(1))
        except Exception:
            gh = {}
        hero = gh.get("hero", [])
        thumb = gh.get("thumb", [])
        files_ok = all((h.startswith("data:image/webp") or os.path.exists(os.path.join(ROOT, h))) for h in hero + thumb)
        ok("__GPHOME hero 5 · thumb 5 경로 정상", len(hero) == 5 and len(thumb) == 5 and files_ok, (len(hero), len(thumb)))
    else:
        ok("__GPHOME hero 5 · thumb 5 경로 정상", False, "no __GPHOME")
    return s


# ───────────────────────── 브라우저 검사 ─────────────────────────
def browser_checks():
    print("[브라우저 검사]")
    try:
        from playwright.sync_api import sync_playwright
    except Exception as e:  # pragma: no cover
        print("  SKIP playwright 없음:", e)
        return

    class Q(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *a):
            pass
        def handle_error(self, *a):
            pass

    socketserver.TCPServer.allow_reuse_address = True
    srv = socketserver.TCPServer(("127.0.0.1", 0), functools.partial(Q, directory=ROOT))
    port = srv.server_address[1]
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    base = f"http://127.0.0.1:{port}/"

    with sync_playwright() as pw:
        b = pw.chromium.launch(headless=True, args=["--autoplay-policy=no-user-gesture-required"])

        def new_page(init_scripts=None):
            ctx = b.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2, is_mobile=True, has_touch=True)
            ctx.add_init_script("try{localStorage.setItem('gp.lang','kr');localStorage.setItem('ig.pass','true');}catch(e){}")
            for sc in (init_scripts or []):
                ctx.add_init_script(sc)
            pg = ctx.new_page()
            errs = []
            pg.on("pageerror", lambda e: errs.append(str(e)))
            pg.goto(base, wait_until="load", timeout=90000)
            pg.wait_for_timeout(700)
            return ctx, pg, errs

        # ── A. 첫 방문 홈 → 노엘 선택 → 노엘로 시작 ──
        ctx, p, errs = new_page()
        u = p.evaluate("window.__gp.ui()")
        ok("첫 방문 홈 = 서린 · `서린으로 시작`", u["homeName"] == "서린" and u["startTxt"] == "서린으로 시작", (u["homeName"], u["startTxt"]))
        ok("썸네일 5명 · hero 로드", u["thumbs"] == 5 and u["heroW"] > 0, (u["thumbs"], u["heroW"]))
        p.evaluate("document.querySelectorAll('#homeThumbs .h-th')[4].click()")
        p.wait_for_timeout(350)
        u = p.evaluate("window.__gp.ui()")
        ok("노엘 선택 → `노엘로 시작`", u["homeName"] == "노엘" and u["startTxt"] == "노엘로 시작", (u["homeName"], u["startTxt"]))
        p.click("#homeStart")
        p.wait_for_timeout(450)
        u = p.evaluate("window.__gp.ui()")
        hud = p.evaluate("document.getElementById('hudName').textContent")
        sel_on = p.evaluate("document.getElementById('scrSelect').classList.contains('on')")
        ok("`노엘로 시작` → 선택 화면 없이 스테이지 37(인덱스 36) 직행", u["current"] == "game" and u["stageIdx"] == 36 and hud == "노엘" and not sel_on, (u["current"], u["stageIdx"], hud))
        ok("페이지 오류 0", not errs, errs[:2])
        ctx.close()

        # ── B. 기존 세이브(v3) 불러오기 ──
        legacy = {"v": 3, "unlocked": 12, "best": {"1": 0.91, "37": 1.0}, "stars": {"1": 2, "37": 3},
                  "score": {"1": 4200}, "state": {"1": 1, "37": 2}, "nw": {}, "coins": 1234, "daily": ""}
        ctx, p, errs = new_page([f"try{{localStorage.setItem('gp.progress',{json.dumps(json.dumps(legacy))});localStorage.setItem('gp.lastChar','4');}}catch(e){{}}"])
        st = p.evaluate("window.__gp.getState()")
        u = p.evaluate("window.__gp.ui()")
        ok("기존 세이브 유지 (state·coins·best·stars·unlocked)",
           st["state"].get("1") == 1 and st["state"].get("37") == 2 and st["coins"] == 1234
           and abs((st.get("best") or {}).get("1", 0) - 0.91) < 1e-6 and (st.get("stars") or {}).get("37") == 3
           and (st.get("unlocked") or 0) >= 37,
           (st.get("state"), st.get("coins"), st.get("unlocked"), st.get("best"), st.get("stars")))
        ok("재방문 = 마지막 선택 캐릭터(노엘)", u["homeName"] == "노엘", u["homeName"])
        ok("45스테이지 ID 1..45 연속 · 캐릭터 5명", u["stageCount"] == 45 and u["stageIdsOk"] is True and u["chars"] == 5, (u.get("stageCount"), u.get("stageIdsOk"), u.get("chars")))
        ok("페이지 오류 0 (세이브 로드)", not errs, errs[:2])
        ctx.close()

        # ── C. 보상 1회 저장 ──
        ctx, p, errs = new_page()
        r = p.evaluate("""(()=>{
          var g=window.__gp, out={};
          g.startStage(0); g.skipCut(); g.calm(); g.stopBoss(true); g.stopMinions(true); g.stopSparks(true);
          var c0=g.getState().coins;
          g.fill(0.79); out.m79=g.ui().mdGoal;
          g.fill(0.80); out.m80=g.ui().mdGoal; out.c80=g.getState().coins-c0; out.st80=g.getState().state['1'];
          document.getElementById('btnGoalPush').click();
          g.fill(1.0); out.c100=g.getState().coins-c0; out.st100=g.getState().state['1'];
          g.clearNow('perfect'); g.clearNow('perfect'); out.dup=g.getState().coins-c0;
          out.c80f=g.c80()['1']; out.c100f=g.c100()['1'];
          return out;
        })()""")
        ok("80% 첫 도달: 모달 + 1단계 저장(+60)", r["m79"] is False and r["m80"] is True and r["c80"] == 60 and r["st80"] == 1, r)
        ok("100% 도전 성공: 2단계 저장(+150) · 중복 호출 0", r["c100"] == 210 and r["st100"] == 2 and r["dup"] == 210 and r["c80f"] == 1 and r["c100f"] == 1, r)
        r2 = p.evaluate("""(()=>{
          var g=window.__gp, out={};
          g.startStage(1); g.skipCut(); g.calm(); g.stopBoss(true); g.stopMinions(true); g.stopSparks(true);
          var c0=g.getState().coins;
          g.fill(0.79); out.m79=g.ui().mdGoal;
          g.fill(1.0); out.delta=g.getState().coins-c0; out.st=g.getState().state['2']; out.mAfter=g.ui().mdGoal;
          g.clearNow('perfect'); out.delta2=g.getState().coins-c0;
          return out;
        })()""")
        ok("79→100 한 번: 두 해금 각 1회(+210) · PERFECT 바로", r2["m79"] is False and r2["st"] == 2 and r2["delta"] == 210 and r2["delta2"] == 210 and r2["mAfter"] is False, r2)
        ok("페이지 오류 0 (보상)", not errs, errs[:2])
        ctx.close()

        # ── D. 뷰어 뒤로가기 ──
        ctx, p, errs = new_page()
        p.evaluate("document.querySelectorAll('#homeThumbs .h-th')[4].click()")
        p.wait_for_timeout(300)
        p.click("#homeView")
        p.wait_for_timeout(400)
        u = p.evaluate("window.__gp.ui()")
        ok("홈 크게 보기 → 뷰어(대표 일러스트 무료)", u["mdView"] is True and u["vwList"][0] == "hero:4", u["vwList"])
        ok("무료 감상은 해금 상태를 건드리지 않음", p.evaluate("Object.keys(window.__gp.getState().state).length") == 0)
        p.evaluate("history.back()")
        p.wait_for_timeout(350)
        u = p.evaluate("window.__gp.ui()")
        ok("뒤로 1회: 뷰어 닫힘 · 홈 노엘 유지", u["mdView"] is False and u["current"] == "title" and u["homeName"] == "노엘", (u["mdView"], u["current"], u["homeName"]))
        p.click("#homeView"); p.wait_for_timeout(350)
        p.click("#btnVwGo"); p.wait_for_timeout(450)
        u = p.evaluate("window.__gp.ui()")
        ok("뷰어 `이 캐릭터로 플레이` → 노엘 스테이지", u["current"] == "game" and u["stageIdx"] == 36, (u["current"], u["stageIdx"]))
        p.evaluate("history.back()"); p.wait_for_timeout(400)
        u = p.evaluate("window.__gp.ui()")
        ok("게임에서 뒤로 → 보던 컷 뷰어로 복귀", u["mdView"] is True and u["vwList"][u["vwIdx"]] == "hero:4", (u["mdView"], u["vwIdx"]))
        p.evaluate("history.back()"); p.wait_for_timeout(400)
        u = p.evaluate("window.__gp.ui()")
        ok("뷰어에서 한 번 더 뒤로 → 홈(노엘)", u["mdView"] is False and u["current"] == "title" and u["homeName"] == "노엘", (u["current"], u["homeName"]))
        ok("페이지 오류 0 (뷰어)", not errs, errs[:2])
        ctx.close()
        b.close()
    srv.shutdown()


def main():
    if not os.path.isfile(HTML):
        print("index.html 없음:", HTML)
        sys.exit(2)
    static_checks()
    browser_checks()
    print()
    if FAIL:
        print(f"✗ 실패 {len(FAIL)}개: {FAIL}")
        sys.exit(1)
    print("✓ 모든 검사 통과")


if __name__ == "__main__":
    main()
