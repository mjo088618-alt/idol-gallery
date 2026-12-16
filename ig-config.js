/* ═══════════════════════════════════════════════════════════════════════
   아이돌 갤러리 · 웹 배포판 수익화 설정  (고정비 0원 구조)
   ───────────────────────────────────────────────────────────────────────
   이 파일 하나만 고치면 광고와 결제가 연결됩니다.
   · 광고  : AD_CONFIG      — Google AdSense (가입·게재 무료)
   · 결제  : PAYMENT_CONFIG — Lemon Squeezy (가입비·월비 0원, 수수료만)
   index.html · ig-shop.js 는 건드릴 필요 없습니다.
   ═══════════════════════════════════════════════════════════════════════ */

/* ────────────────────────────── 광고 ────────────────────────────── */
window.AD_CONFIG = {
  enabled: true,          // false → 광고 지면·보상형 광고 모두 끔 (게임은 그대로)

  /* mode
     'auto' : 아래 adsense 값이 채워져 있으면 실제 광고, 비어 있으면 지면을 아예 숨김 (권장)
     'demo' : 실제 광고 없이 '광고 영역' 자리만 표시 (배치 확인용, 주소에 ?ads=demo 로도 확인)
     'off'  : 광고 전부 끔                                                        */
  mode: 'auto',

  /* ★ AdSense — 이 세 값만 채우면 바로 배너가 뜹니다.
     adsenseClient      : ca-pub-0000000000000000
     adsenseSlotTop     : 타이틀 화면 하단 지면의 광고 단위 ID
     adsenseSlotBottom  : 사진첩 하단 지면의 광고 단위 ID                          */
  adsenseClient: '',
  adsenseSlotTop: '',
  adsenseSlotBottom: '',

  /* AdSense 대신 다른 지면(카카오애드핏·네이버 등)을 쓸 때: 붙여넣을 HTML 그대로.
     값이 있으면 adsense 설정보다 우선합니다.                                       */
  slots: {
    title:   { html: '' },
    gallery: { html: '' }
  },

  /* 보상형 광고 — '광고 보고 하트 +1'
     provider:'h5'   : Google H5 게임 광고(Ad Placement API). 아래 client 를 채우면 실제 재생
     provider:'demo' : 실제 재생 없이 데모 카운트다운 후 보상 지급                     */
  rewarded: {
    enabled: true,
    provider: 'h5',
    client: '',              // 보상형 광고용 ca-pub-... (H5 게임 광고 승인 후)
    adName: 'heart_plus_1',
    demoSeconds: 3,
    safetyMs: 25000
  },

  allowDismiss: true         // 광고 지면의 ✕ 로 접기 허용 (그 세션 동안만)
};

/* ────────────────────────────── 결제 ────────────────────────────── */
/* Lemon Squeezy 사용법
   1) lemonsqueezy.com 가입 (가입비·월비 0원, 판매 수수료만)
   2) Store → Products 에서 아래 3개 상품 생성 (500 / 1,200 / 3,500 코인)
   3) 각 상품의 Share → Checkout link 복사 → 아래 checkoutUrl 에 붙여넣기
   4) 상품 설정의 Redirect URL 을  https://내주소/?paid_pack=coins500  처럼 지정
      (또는 checkout 링크 뒤에  ?redirect_url=https://내주소/?paid_pack=coins500)
   → 결제 완료 후 그 주소로 돌아오면 해당 코인이 자동 지급됩니다.
   ※ 실제 운영에서는 위조 방지를 위해 Lemon Squeezy 웹훅(서명 검증)을 권장합니다. */
window.PAYMENT_CONFIG = {
  provider: 'lemonsqueezy',    // 표기용
  demo: true,                  // true → 결제 URL이 없어도 '데모 충전'으로 흐름 확인. 공개 전 false!
  currency: 'KRW',

  /* 코인 패키지 — 게임 내 상점(코인 충전 상점)의 3개 상품과 1:1로 연결됩니다. */
  packs: [
    { key: 'coins500',  coins: 500,  price: '₩1,500', priceEn: '$1.49', checkoutUrl: '' },
    { key: 'coins1200', coins: 1200, price: '₩3,300', priceEn: '$2.99', checkoutUrl: '', badge: '인기' },
    { key: 'coins3500', coins: 3500, price: '₩7,900', priceEn: '$6.99', checkoutUrl: '', badge: 'BEST' }
  ],

  /* 올패스 — 한 번 결제로 하트 무제한 */
  allpass: {
    key: 'allpass', price: '₩4,900', priceEn: '$3.99',
    title: '올패스 · ALL PASS', titleEn: 'ALL PASS',
    desc: '하트 무제한 · 기다리지 않고 계속 도전', descEn: 'Unlimited hearts · keep playing',
    checkoutUrl: '',
    grantParam: 'paid_allpass'      // ?paid_allpass=1 로 돌아오면 해금
  },

  /* 하트 풀충전 — 게임 코인으로 구매 */
  heartRefill: { coins: 50 },

  /* 결제 후 복귀 파라미터 */
  returnParam: 'paid_pack',

  /* 하트(스태미나) 경제 */
  economy: { maxHearts: 5, regenMinutes: 30, startHearts: 5 }
};
