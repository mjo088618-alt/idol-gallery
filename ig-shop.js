/* ═══════════════════════════════════════════════════════════════════════
   아이돌 갤러리 · 웹 배포판 수익화 레이어
   하트(스태미나) · 올패스 · 보상형 광고 · AdSense 지면 · Lemon Squeezy 결제
   ───────────────────────────────────────────────────────────────────────
   · 재화는 게임에 이미 있는 💎 코인을 그대로 쓴다 (별도 화폐를 만들지 않는다)
   · 설정은 ig-config.js 에서만 바꾼다
   ═══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  var AD = window.AD_CONFIG || {};
  var PAY = window.PAYMENT_CONFIG || {};
  var ECO = PAY.economy || {};
  var MAX = Math.max(1, ECO.maxHearts || 5);
  var REGEN = Math.max(60000, (ECO.regenMinutes || 30) * 60000);
  var REFILL_COINS = (PAY.heartRefill && PAY.heartRefill.coins) || 50;

  var KEY = { hearts: 'ig.hearts', pass: 'ig.pass', adOff: 'ig.adOff' };

  /* ─────────────────────────── 도우미 ─────────────────────────── */
  function $(sel) { var id = String(sel).replace(/^#/, ''); return document.getElementById(id); }
  function isKR() { return (document.documentElement.lang || 'ko').indexOf('en') !== 0; }
  function T(kr, en) { return isKR() ? kr : en; }
  function now() { return Date.now(); }
  function read(k, d) { try { var v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } }
  function write(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function fmt(n) { return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
  function mmss(ms) { if (ms < 0) ms = 0; var s = Math.ceil(ms / 1000); return pad(Math.floor(s / 60)) + ':' + pad(s % 60); }
  function toast(msg) {
    if (window.IGGame && window.IGGame.toast) { window.IGGame.toast(msg); return; }
    var t = $('#toast'); if (!t) return;
    t.innerHTML = msg; t.classList.add('on');
    clearTimeout(t._h); t._h = setTimeout(function () { t.classList.remove('on'); }, 2100);
  }

  /* ─────────────────── 게임(코인) 연결 ─────────────────── */
  function G() { return window.IGGame || null; }
  function coins() { try { var g = G(); return g && g.coins ? g.coins() : 0; } catch (e) { return 0; } }
  function addCoins(n) { try { var g = G(); return g && g.addCoins ? g.addCoins(n) : 0; } catch (e) { return 0; } }
  function spendCoins(n) { try { var g = G(); return g && g.spendCoins ? g.spendCoins(n) : false; } catch (e) { return false; } }
  function openCoinShop() { try { var g = G(); if (g && g.openShop) g.openShop(); } catch (e) {} }

  /* ─────────────────────────── 하트 상태 ─────────────────────────── */
  var st = { n: MAX, ts: now() };
  var pass = false;

  function load() {
    var h = read(KEY.hearts, null);
    if (h && typeof h === 'object') {
      st.n = Math.max(0, Math.min(MAX, h.n | 0));
      st.ts = h.ts || now();
    } else {
      st.n = Math.max(1, Math.min(MAX, ECO.startHearts || MAX));
      st.ts = now();
    }
    pass = read(KEY.pass, false) === true;
  }
  function saveHearts() { write(KEY.hearts, { n: st.n, ts: st.ts }); }

  function refill() {
    if (st.n >= MAX) return 0;
    var gain = Math.floor((now() - st.ts) / REGEN);
    if (gain <= 0) return 0;
    var before = st.n;
    st.n = Math.min(MAX, st.n + gain);
    st.ts = st.n >= MAX ? now() : st.ts + gain * REGEN;
    saveHearts();
    return st.n - before;
  }
  function nextIn() { if (st.n >= MAX) return 0; var left = st.ts + REGEN - now(); return left < 0 ? 0 : left; }

  function take() {
    if (pass) return true;
    refill();
    if (st.n <= 0) return false;
    var wasFull = st.n >= MAX;
    st.n--;
    if (wasFull) st.ts = now();
    saveHearts();
    return true;
  }
  function addHearts(n) {
    refill();
    var before = st.n;
    st.n = Math.min(MAX, st.n + n);
    if (before >= MAX) st.ts = now();
    saveHearts();
    return st.n - before;
  }
  function fillHearts() { var b = st.n; st.n = MAX; st.ts = now(); saveHearts(); return st.n - b; }
  function unlockPass() { pass = true; write(KEY.pass, true); render(); }

  /* ═══════════════ 게임이 호출하는 관문 (startStage 앞) ═══════════════ */
  function gate() {
    if (pass) return true;
    refill();
    if (st.n <= 0) {
      render(); openShop();
      toast(T('하트가 부족해요 · 충전하거나 기다리면 채워져요', 'Out of hearts — refill or wait'));
      return false;
    }
    take(); render();
    return true;
  }

  /* ═════════════════════════════ 렌더 ═════════════════════════════ */
  function renderHeartsRow() {
    var row = $('#igShopHearts');
    if (row) {
      var html = '';
      for (var i = 0; i < MAX; i++) {
        html += '<svg class="pip' + (i < st.n || pass ? '' : ' off') + '" viewBox="0 0 24 24" aria-hidden="true"><use href="#igHeart"/></svg>';
      }
      row.innerHTML = html;
    }
    var tm = $('#igShopTimer');
    if (tm) {
      if (pass) { tm.textContent = T('무제한', 'UNLIMITED'); tm.className = 'ig-timer full'; }
      else if (st.n >= MAX) { tm.textContent = T('가득 참', 'FULL'); tm.className = 'ig-timer full'; }
      else { tm.textContent = T('다음 하트 ', 'NEXT ') + mmss(nextIn()); tm.className = 'ig-timer'; }
    }
    var cn = $('#igShopCoin');
    if (cn) cn.textContent = fmt(coins());

    var passState = $('#igShopPassState');
    if (passState) passState.style.display = pass ? 'flex' : 'none';
    var passBtn = $('#igShopPass');
    if (passBtn) passBtn.style.display = pass ? 'none' : 'flex';
    var passPrice = $('#igShopPassPrice');
    if (passPrice) passPrice.textContent = allpassPrice();

    var fullNow = st.n >= MAX || pass;
    var refillBtn = $('#igShopRefill');
    if (refillBtn) {
      refillBtn.disabled = fullNow;
      var pr = $('#igShopRefillPrice');
      if (pr) pr.textContent = fullNow ? T('가득 참', 'FULL') : (fmt(REFILL_COINS) + ' 💎');
    }
    var adBtn = $('#igShopAd');
    if (adBtn) adBtn.disabled = fullNow;
  }

  function renderChips() {
    var chips = document.querySelectorAll('[data-ig-heart]');
    for (var i = 0; i < chips.length; i++) {
      var c = chips[i];
      var num = c.querySelector('.n'), tl = c.querySelector('.t');
      if (num) num.textContent = pass ? '∞' : String(st.n);
      if (tl) {
        if (pass || st.n >= MAX) tl.style.display = 'none';
        else { tl.style.display = ''; tl.textContent = mmss(nextIn()); }
      }
      c.classList.toggle('low', !pass && st.n <= 0);
      c.classList.toggle('pass', pass);
    }
  }
  function render() { renderChips(); renderHeartsRow(); }

  /* ═════════════════════════════ 상점 ═════════════════════════════ */
  function packs() { return PAY.packs || []; }
  function packPrice(p) { return isKR() ? p.price : (p.priceEn || p.price); }
  function allpass() { return PAY.allpass || {}; }
  function allpassPrice() { var a = allpass(); return isKR() ? (a.price || '₩4,900') : (a.priceEn || a.price || '$3.99'); }

  function openShop() { refill(); render(); var m = $('#igShop'); if (m) m.classList.add('on'); }
  function closeShop() { var m = $('#igShop'); if (m) m.classList.remove('on'); }

  /* ── 결제 ── */
  function openCheckout(url) {
    if (!url) return false;
    try { window.open(url, '_blank', 'noopener'); }
    catch (e) { location.href = url; }
    return true;
  }

  function grantCoins(n, label) {
    n = Math.round(n);
    if (!(n > 0)) return;
    addCoins(n);
    render();
    toast(T('💎 코인 <b>+' + fmt(n) + '</b> 지급', '💎 <b>+' + fmt(n) + '</b> coins added'));
  }

  /* 게임 코인 상점의 패키지 i번 구매 */
  function buyPack(i) {
    var p = packs()[i];
    if (!p) return false;
    if (p.checkoutUrl) { openCheckout(p.checkoutUrl); return true; }
    if (PAY.demo) {
      grantCoins(p.coins);
      toast(T('데모 충전 완료 · 실제 결제는 없었어요', 'Demo charge · no real payment'));
      return true;
    }
    return false;   /* 게임 자체의 '출시 후 결제' 안내를 그대로 보여 준다 */
  }

  function buyAllpass() {
    var a = allpass();
    if (a.checkoutUrl) { openCheckout(a.checkoutUrl); return; }
    if (PAY.demo) { unlockPass(); toast(T('데모 해금 · 실제 결제는 없었어요 (올패스)', 'Demo unlock · no real payment (ALL PASS)')); return; }
    toast(T('결제 준비 중이에요', 'Checkout coming soon'));
  }

  function buyRefill() {
    if (st.n >= MAX || pass) return;
    if (coins() < REFILL_COINS) {
      toast(T('코인이 부족해요 · 코인 충전 상점으로 이동', 'Not enough coins — opening coin shop'));
      closeShop(); openCoinShop();
      return;
    }
    if (!spendCoins(REFILL_COINS)) { toast(T('코인 차감에 실패했어요', 'Could not spend coins')); return; }
    var got = fillHearts();
    render();
    toast(T('💎 ' + fmt(REFILL_COINS) + ' 사용 · 하트 +' + got, '💎 Spent ' + fmt(REFILL_COINS) + ' · +' + got + ' hearts'));
  }

  /* 결제 후 복귀 — ?paid_pack=coins1200 / ?paid_pack=1200 / ?paid_allpass=1 */
  function handleReturn() {
    var q;
    try { q = new URLSearchParams(location.search); } catch (e) { return; }
    var key = PAY.returnParam || 'paid_pack';
    var v = q.get(key);
    var did = false;

    if (v) {
      var hit = null;
      for (var i = 0; i < packs().length; i++) {
        var p = packs()[i];
        if (p.key === v || String(p.coins) === v) { hit = p; break; }
      }
      var amount = hit ? hit.coins : (/^\d+$/.test(v) ? parseInt(v, 10) : 0);
      if (amount > 0) { grantCoins(amount); did = true; }
    }
    if (q.get('paid_allpass')) { unlockPass(); toast(T('올패스 해금 완료', 'ALL PASS unlocked')); did = true; }

    if (did) {
      /* 주소창의 결제 파라미터 제거 (새로고침 시 중복 지급 방지) */
      try {
        var u = new URL(location.href);
        u.searchParams.delete(key);
        u.searchParams.delete('paid_allpass');
        history.replaceState(null, '', u.pathname + (u.search ? u.search : '') + u.hash);
      } catch (e) {}
    }
  }

  /* 게임 내장 코인 상점의 하단 안내를 실제 결제 상태에 맞게 바꾼다 */
  function patchCoinShopNote() {
    var n = document.querySelector('#mdShop .shop-note');
    if (!n) return;
    var live = packs().some(function (p) { return p.checkoutUrl; });
    if (PAY.demo) {
      n.innerHTML = T('<b>데모 모드</b> — 패키지를 누르면 데모로 코인이 지급됩니다 (실제 결제 없음).',
                      '<b>Demo mode</b> — tapping a pack grants coins (no real charge).');
    } else if (live) {
      n.innerHTML = T('결제가 끝나면 코인이 자동으로 지급됩니다.', 'Coins are added automatically after payment.');
    }
  }

  /* 게임 코인 상점의 패키지 버튼을 우리 결제로 연결 (캡처 단계에서 가로챈다) */
  function hookCoinShop() {
    var box = $('#shopCards');
    if (!box) return;
    box.addEventListener('click', function (e) {
      var b = e.target && e.target.closest ? e.target.closest('.spack') : null;
      if (!b) return;
      var i = +b.getAttribute('data-pack');
      var p = packs()[i];
      if (!p) return;
      if (!p.checkoutUrl && !PAY.demo) return;   /* 게임의 기존 안내 유지 */
      e.preventDefault(); e.stopPropagation();
      buyPack(i);
    }, true);
  }

  /* ═══════════════════════ 보상형 광고 (하트 +1) ═══════════════════════ */
  var adBusy = false, lastRewardAt = 0;
  var adTimer = null, adTick = null;

  function rewarded(done) {
    var R = AD.rewarded || {};
    if (AD.enabled === false || AD.mode === 'off' || R.enabled === false) {
      toast(T('보상형 광고가 꺼져 있어요', 'Rewarded ads are off'));
      return;
    }
    if (adBusy) return;
    if (R.provider === 'h5' && R.client) { h5Rewarded(R, done); return; }
    demoRewarded(R, done);
  }

  function grantReward(done) {
    lastRewardAt = now();
    var n = addHearts(1);
    render();
    toast(pass ? T('올패스 사용 중이에요', 'ALL PASS active') : (n > 0 ? '♥ +1' : T('하트가 이미 가득해요', 'Hearts are full')));
    if (done) done();
  }

  function openAdOverlay(note) {
    if ($('#igAdNote')) $('#igAdNote').innerHTML = note || '';
    var ov = $('#igAdOverlay'); if (ov) ov.classList.add('on');
    adBusy = true;
  }
  function closeAdOverlay() {
    var ov = $('#igAdOverlay'); if (ov) ov.classList.remove('on');
    adBusy = false; clearTimeout(adTimer); clearInterval(adTick);
  }

  function demoRewarded(R, done) {
    var total = Math.max(2, R.demoSeconds || 3), left = total;
    openAdOverlay(T('데모 광고 재생 중 · 잠시만 기다려 주세요', 'Demo ad playing · please wait'));
    var cnt = $('#igAdCnt'), bar = $('#igAdBar');
    if (cnt) cnt.textContent = String(left);
    if (bar) bar.style.width = '0%';
    adTick = setInterval(function () {
      left--;
      if (cnt) cnt.textContent = String(Math.max(0, left));
      if (bar) bar.style.width = Math.round(((total - Math.max(0, left)) / total) * 100) + '%';
      if (left <= 0) { clearInterval(adTick); closeAdOverlay(); grantReward(done); }
    }, 1000);
  }

  function h5Rewarded(R, done) {
    var safety = Math.max(8000, R.safetyMs || 25000);
    var settled = false;
    var guard = setTimeout(function () {
      if (settled) return;
      settled = true; closeAdOverlay();
      toast(T('광고를 불러오지 못했어요 · 잠시 후 다시', 'Ad unavailable — try again'));
    }, safety);

    function finish(ok) {
      if (settled) return;
      settled = true; clearTimeout(guard);
      if (ok) grantReward(done);
    }

    openAdOverlay(T('광고 준비 중…', 'Loading ad…'));
    var s = document.createElement('script');
    s.async = true;
    s.src = 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=' + encodeURIComponent(R.client);
    s.crossOrigin = 'anonymous';
    s.onload = function () {
      try {
        window.adsbygoogle = window.adsbygoogle || [];
        if (typeof window.adBreak !== 'function') {
          window.adConfig = window.adBreak = function (o) { window.adsbygoogle.push(o); };
        }
        window.adBreak({
          type: 'reward',
          name: R.adName || 'heart_plus_1',
          beforeAd: function () {},
          afterAd: function () { closeAdOverlay(); },
          beforeReward: function (showAdFn) { closeAdOverlay(); showAdFn(); },
          adViewed: function () { finish(true); },
          adDismissed: function () { finish(false); },
          adBreakDone: function (info) {
            if (info && info.breakStatus && info.breakStatus !== 'viewed') finish(false);
          }
        });
      } catch (e) { finish(false); }
    };
    s.onerror = function () { finish(false); };
    document.head.appendChild(s);
  }

  /* ═══════════════════════════ 광고 지면 ═══════════════════════════ */
  function loadAdSenseScript() {
    var client = AD.adsenseClient || '';
    if (!client || window.__igAdsScript) return;
    window.__igAdsScript = 1;
    var s = document.createElement('script');
    s.async = true;
    s.crossOrigin = 'anonymous';
    s.src = 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=' + encodeURIComponent(client);
    document.head.appendChild(s);
  }

  function buildAdBand(el, slotKey, slotId) {
    if (!el) return;
    el.innerHTML = '';
    el.classList.remove('live');
    if (AD.enabled === false || AD.mode === 'off') { el.style.display = 'none'; return; }

    var hid = false;
    try { hid = sessionStorage.getItem(KEY.adOff + '.' + slotKey) === '1'; } catch (e) {}
    if (hid) { el.style.display = 'none'; return; }

    var demo = AD.mode === 'demo' || /[?&]ads=demo(=|&|$)/.test(location.search);
    var custom = (AD.slots && AD.slots[slotKey] && AD.slots[slotKey].html) || '';
    var client = AD.adsenseClient || '';

    /* 광고가 없으면 지면 자체를 숨긴다 (레이아웃 그대로) */
    if (!demo && !custom && !(client && slotId)) { el.style.display = 'none'; return; }
    el.style.display = '';

    if (!demo && custom) {
      el.innerHTML = custom; el.classList.add('live');
      return;
    }
    if (!demo && client && slotId) {
      loadAdSenseScript();
      el.innerHTML = '<ins class="adsbygoogle" style="display:block;width:100%;height:50px" ' +
        'data-ad-client="' + client + '" data-ad-slot="' + slotId + '" data-ad-format="auto" data-full-width-responsive="true"></ins>';
      el.classList.add('live');
      try { (window.adsbygoogle = window.adsbygoogle || []).push({}); } catch (e) {}
      return;
    }

    /* 데모 — 자리 표시 */
    el.innerHTML =
      '<span class="adk">AD</span>' +
      '<span class="adt">' + T('광고 영역 · AD SPACE', 'AD SPACE') + '</span>' +
      (AD.allowDismiss === false ? '' : '<button class="adx" type="button" aria-label="hide">✕</button>');
    var x = el.querySelector('.adx');
    if (x) x.addEventListener('click', function () {
      try { sessionStorage.setItem(KEY.adOff + '.' + slotKey, '1'); } catch (e) {}
      el.style.display = 'none';
    });
  }

  function buildAds() {
    buildAdBand($('#adTitle'), 'title', AD.adsenseSlotTop || '');
    buildAdBand($('#adGallery'), 'gallery', AD.adsenseSlotBottom || '');
  }

  /* ═══════════════════════════ 이벤트 ═══════════════════════════ */
  function bind() {
    var chips = document.querySelectorAll('[data-ig-heart]');
    for (var i = 0; i < chips.length; i++) {
      chips[i].addEventListener('click', function (e) { e.preventDefault(); openShop(); });
    }
    ['igShopX', 'igShopClose'].forEach(function (id) {
      var b = $(id); if (b) b.addEventListener('click', closeShop);
    });
    var ms = $('#igShop');
    if (ms) ms.addEventListener('click', function (e) { if (e.target === ms) closeShop(); });

    var adBtn = $('#igShopAd'); if (adBtn) adBtn.addEventListener('click', function () { rewarded(); });
    var refillBtn = $('#igShopRefill'); if (refillBtn) refillBtn.addEventListener('click', buyRefill);
    var passBtn = $('#igShopPass'); if (passBtn) passBtn.addEventListener('click', buyAllpass);
    var coinBtn = $('#igShopCoinBtn'); if (coinBtn) coinBtn.addEventListener('click', function () { closeShop(); openCoinShop(); });
    var openBtn = $('#igShopOpenCoin'); if (openBtn) openBtn.addEventListener('click', function () { closeShop(); openCoinShop(); });

    hookCoinShop();

    /* 코인 상점이 열릴 때마다 안내 문구를 결제 상태에 맞춤 */
    var ms2 = $('#mdShop');
    if (ms2) {
      try {
        new MutationObserver(function () {
          if (ms2.classList.contains('on')) patchCoinShopNote();
        }).observe(ms2, { attributes: true, attributeFilter: ['class'] });
      } catch (e) {}
    }

    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeShop(); });

    /* 언어 전환(게임 설정)에 따라가기 */
    var lastLang = document.documentElement.lang;
    try {
      new MutationObserver(function () {
        if (document.documentElement.lang !== lastLang) {
          lastLang = document.documentElement.lang;
          render(); buildAds(); renderShopHints();
        }
      }).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
    } catch (e) {}
  }

  /* 상점 안의 코인 패키지 안내(가격) — 언어에 맞춰 갱신 */
  function renderShopHints() {
    var box = $('#igShopPackHint');
    if (box) {
      box.innerHTML = packs().map(function (p) {
        return '<span class="ig-phint">' + fmt(p.coins) + ' 💎<b>' + packPrice(p) + '</b></span>';
      }).join('');
    }
  }

  function noticeText() {
    var el = $('#igShopNote');
    if (!el) return;
    var msg;
    if (PAY.demo) {
      msg = T('<b>데모 모드</b> — 지금은 실제 결제가 이루어지지 않습니다.',
              '<b>Demo mode</b> — no real payment is made.');
    } else if (!packs().some(function (p) { return p.checkoutUrl; }) && !allpass().checkoutUrl) {
      msg = T('결제 연동 준비 중입니다.', 'Checkout is being set up.');
    } else {
      msg = T('결제 완료 후 코인이 자동 지급됩니다.', 'Coins are delivered right after payment.');
    }
    el.innerHTML = msg;
  }

  /* ═════════════════════════════ 시작 ═════════════════════════════ */
  /* 실제 결제를 연결한 뒤에는 게임의 '무료 체험 충전' 버튼을 숨긴다 (무한 무료 코인 방지) */
  function applyPaymentMode() {
    var trial = $('#btnShopTrial');
    if (trial && PAY.demo === false) trial.style.display = 'none';
  }

  function boot() {
    load();
    bind();
    applyPaymentMode();
    noticeText();
    renderShopHints();
    buildAds();
    render();
    handleReturn();

    setInterval(function () {
      var got = refill();
      if (got > 0) render();
      else {
        if (st.n > 0 || document.querySelector('#igShop.on')) renderChips();
        if (document.querySelector('#igShop.on')) renderHeartsRow();
      }
    }, 1000);

    document.addEventListener('visibilitychange', function () {
      if (!document.hidden) { refill(); render(); }
    });
    window.__igShopReady = true;
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();

  /* 공개 API */
  window.IGShop = {
    gate: gate,
    open: openShop,
    close: closeShop,
    buy: buyPack,
    buyAllpass: buyAllpass,
    rewarded: rewarded,
    render: render,
    debug: function () {
      refill();
      return { hearts: st.n, max: MAX, nextMs: nextIn(), coins: coins(), pass: pass, demo: !!PAY.demo, adMode: AD.mode };
    }
  };
  window.IGPay = {
    packs: packs,
    buy: buyPack,
    allpass: buyAllpass,
    grantCoins: grantCoins
  };
})();
