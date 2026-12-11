/* OmicsPharm 프로토타입 공통 스크립트
   - 로그인 상태(데모): 브라우저 localStorage에만 저장된다. 실제 인증 아님.
   - 회원 유형(클라이언트/분석파트너)은 회원가입 때 정해지고, 로그인은 가입한 이메일로 유형을 판별한다.
   - 관리자(셀키)는 가입할 수 없고 아래 데모 계정으로만 로그인한다.
   - <div data-op-gnb="메뉴키"></div>, <div data-op-footer></div> 자리에 공통 헤더/푸터를 그린다. */
(function () {
  // 새로고침하면 어느 화면이든 맨 위에서 시작 (브라우저가 이전 스크롤 위치로 되돌리지 않게, 2026-10-27). 뒤로가기는 그대로
  try {
    var nv = performance.getEntriesByType('navigation')[0];
    if (nv && nv.type === 'reload' && !location.hash) {
      history.scrollRestoration = 'manual'; window.scrollTo(0, 0);
      var top0 = function () { window.scrollTo(0, 0); };
      document.addEventListener('DOMContentLoaded', top0); window.addEventListener('load', function () { top0(); setTimeout(top0, 0); }); // 브라우저가 이전 위치로 되돌린 뒤에도 맨 위로
    }
  } catch (e0) {}
  // 데모 분석파트너 분석 서비스 세부 항목 (2026-12-11: 인증 때 서비스별 필수 항목까지 채워야 하므로 예시도 채운 상태로)
  var SEED_F = {
    '단백체': { types: ['비표적 단백체', 'PTM'], ptm: ['Phosphorylation'], quantification: ['상대정량'], method_readiness: ['기존 분석법 적용 가능'], purpose: ['단백질 발현 비교', '바이오마커 후보'], results: ['단백질 동정', '상대정량'], statistics: ['PCA', 'Volcano plot'], prep: ['TMT'], technology: ['DDA', 'DIA'], equipment: ['Orbitrap'], organisms: ['Human', 'Mouse'], materials: ['조직', '동결 조직'], deliverables: ['Raw data', '국문 보고서'], standard_support: ['내부표준물질 합성·확보 가능'], execution_status: '즉시 수행 가능' },
    '대사체': { types: ['비표적 대사체', '표적 대사체'], platform: ['LC-MS'], mode: ['Positive+Negative'], panels: ['Amino acid·BCAA'], quantification: ['상대정량'], method_readiness: ['기존 분석법 적용 가능'], validation: ['Linearity'], followup: ['후보물질 표적 정량'], purpose: ['대사체 탐색', '군 간 차이'], results: ['검출·동정', '상대정량'], statistics: ['PCA', 'Heatmap'], organisms: ['Human', 'Mouse'], materials: ['조직', '동결 조직'], deliverables: ['Raw data', '결과표'], standard_support: ['내부표준물질 합성·확보 가능'], execution_status: '즉시 수행 가능' },
    '바이오의약품·ADC': { types: ['Intact mass', 'Peptide mapping'], product: ['단일클론항체', 'ADC'], purpose: ['동일성·구조 확인'], organisms: ['Human'], materials: ['항체 원액 / 정제 항체'], deliverables: ['Raw data', '국문 보고서'], execution_status: '사전협의 필요' }
  };
  var SEED_SVC = [{ svc: '단백체', st: '즉시 수행 가능', from: '20', to: '30', f: SEED_F['단백체'] }, { svc: '대사체', st: '즉시 수행 가능', from: '15', to: '25', f: SEED_F['대사체'] }, { svc: '바이오의약품·ADC', st: '사전협의 필요', from: '30', to: '45', f: SEED_F['바이오의약품·ADC'] }]; // 데모 분석파트너의 분석 서비스 정보
  var ACC_KEY = 'op.accounts', SES_KEY = 'op.session';
  var DEMO_PW = 'Demo@1234';
  var SEED = {
    'client@omicspharm.test':  { role: 'client',  pw: DEMO_PW, profileDone: true, name: '홍길동', nick: 'cli05', org: '한결연구소', dept: '연구실', country: 'South Korea', ceo: '홍길동', bizno: '214-86-37105', addr: '서울특별시 강서구 마곡중앙로 00', addr2: '3층 301호', phone: '+82 010-1234-5678', bizDoc: '사업자등록증_한결연구소.pdf', bizOk: 1788220800000, bizOkName: '사업자등록증_한결연구소.pdf' }, // 예시 클라이언트: 사업자등록증 확인(인증) 완료 상태
    'partner@omicspharm.test': { role: 'partner', pw: DEMO_PW, profileDone: true, name: '김파트너', nick: 'seum01', org: '세움분석센터', dept: '분석팀', country: 'South Korea', phone: '+82 010-2345-6789', verified: true, bizDoc: '사업자등록증_세움분석센터.pdf', ceo: '홍길동', bizno: '138-81-52946', addr: '서울특별시 강서구 마곡중앙로 00', addr2: '5층 분석실',
      services: SEED_SVC },
    'admin@omicspharm.test':   { role: 'admin',   pw: DEMO_PW, profileDone: true, name: '셀키 컨설턴트', nick: 'consultant', org: '셀키', dept: '컨설팅팀', country: 'South Korea', phone: '+82 010-3456-7890' } // 예시 계정은 필수 항목(닉네임·부서·국가)을 채워 둠 (2026-10-23)
  };
  var ROLE_LABEL = { client: '클라이언트', partner: '분석파트너', admin: '컨설턴트' }; // admin = 셀키 컨설턴트

  function read(key, fallback) {
    try { var v = localStorage.getItem(key); return v ? JSON.parse(v) : fallback; } catch (e) { return fallback; }
  }
  function write(key, value) {
    try { if (value === null) localStorage.removeItem(key); else localStorage.setItem(key, JSON.stringify(value)); } catch (e) {}
  }

  var OP = window.OP = {
    DEMO_PW: DEMO_PW,
    ROLE_LABEL: ROLE_LABEL,
    // 데모 계정은 저장된 값 위에 기본값을 깔아 둔다 (연락처 등 필수값이 비지 않게)
    accounts: function () {
      var st = read(ACC_KEY, {}), all = Object.assign({}, SEED, st);
      // 예전 기호 이름(○○…)으로 저장된 데모 계정 값을 새 가상 이름으로
      var REN = [['○○분석센터', '세움분석센터'], ['○○연구소', '한결연구소']];
      Object.keys(st).forEach(function (k) { var a = st[k]; if (!a) return; ['org', 'bizDoc', 'bizOkName'].forEach(function (f) { if (typeof a[f] === 'string') REN.forEach(function (r) { a[f] = a[f].split(r[0]).join(r[1]); }); }); });
      Object.keys(SEED).forEach(function (k) { if (st[k]) { all[k] = Object.assign({}, SEED[k], st[k]); ['phone', 'nick', 'dept', 'country'].forEach(function (f) { if (!st[k][f]) all[k][f] = SEED[k][f]; }); if (st[k].bizno === '000-00-00000') all[k].bizno = SEED[k].bizno; } if (all[k] && all[k].role === 'partner' && all[k].services) all[k].services = all[k].services.map(function (o) { var has = o.f && Object.keys(o.f).some(function (x) { return [].concat(o.f[x] || []).length; }); return has || !SEED_F[o.svc] ? o : Object.assign({}, o, { f: JSON.parse(JSON.stringify(SEED_F[o.svc])) }); }); }); /* 예전에 세부 항목 없이 저장된 데모 분석 서비스는 예시 세부 항목으로 채움 (2026-12-11) */ // 예전 데모 사업자등록번호(000-00-00000)는 예시 번호로 // 예전에 빈 값으로 저장된 데모 계정도 필수값(부서 등)이 채워지게
      return all;
    },
    account: function (email) { return OP.accounts()[String(email || '').trim().toLowerCase()] || null; },
    saveAccount: function (email, data) {
      var all = read(ACC_KEY, {}), key = String(email).trim().toLowerCase();
      all[key] = Object.assign({}, OP.account(key) || {}, data);
      write(ACC_KEY, all);
    },
    session: function () { return read(SES_KEY, null); },
    login: function (email) {
      var key = String(email).trim().toLowerCase(), acc = OP.account(key);
      write(SES_KEY, { email: key, role: acc ? acc.role : 'client' });
    },
    logout: function () { write(SES_KEY, null); },
    // 토스트 (Figma Toast 1120:43107): 안내 아이콘 + 문구 + 닫기
    // 긴 안내는 toast_description (Figma 1120:43116): OP.toast('설명', { title: '타이틀', type: 'success'|'info' }) — 제목 + 설명 두 줄, 5초 표시
    toast: function (msg, o) {
      o = o || {};
      var el = document.querySelector('.op-toast');
      if (!el) {
        el = document.createElement('div'); el.className = 'op-toast'; el.setAttribute('role', 'status');
        el.innerHTML = '<img src="assets/common/ic-toast-info.svg" alt=""><span></span><button type="button" aria-label="닫기"><img src="assets/common/ic-toast-close.svg" alt=""></button>';
        el.querySelector('button').addEventListener('click', function () { clearTimeout(el._t); el.classList.remove('show'); });
        document.body.appendChild(el);
      }
      var desc = !!o.title;
      el.classList.toggle('desc', desc);
      el.querySelector('img').src = 'assets/common/ic-toast-' + (o.type === 'success' ? 'success' : 'info') + '.svg';
      var sp = el.querySelector('span');
      if (desc) { sp.innerHTML = '<b></b><i></i>'; sp.querySelector('b').textContent = o.title; sp.querySelector('i').textContent = msg; }
      else sp.textContent = msg;
      el.classList.add('show');
      clearTimeout(el._t);
      el._t = setTimeout(function () { el.classList.remove('show'); }, desc ? 5000 : 3000);
    },
    // 페이지를 옮긴 뒤 띄울 토스트 (o = OP.toast 옵션: { title, type })
    flash: function (msg, o) { try { sessionStorage.setItem('op.flash', o ? JSON.stringify({ m: msg, o: o }) : msg); } catch (e) {} },
    CLIENT_ONLY_MSG: '의뢰자(클라이언트)만 프로젝트를 등록할 수 있습니다.',
    // 클라이언트 전용 화면 진입 판단: 'ok' | 'login' | 'deny'
    /* 프로젝트 열람 권한: 비공개 프로젝트는 인증 분석파트너·컨설턴트만 열람. 클라이언트·비로그인·미인증 분석파트너는 불가 */
    // 분석파트너 인증 여부 (표시용. 관리자가 기관 정보 및 사업자등록증을 확인한 뒤 설정 — 가입 여부와 별도 관리)
    partnerVerified: function (email) { var s = OP.session(); email = email || (s && s.email); var a = OP.account(email) || {}; return a.role === 'partner' && !!a.verified; },
    // 미인증 분석파트너: 공개 프로젝트만 열람, 견적서 작성 불가 / 인증 분석파트너·컨설턴트: 비공개 열람
    // 인증 때의 분석 서비스 정보 기록 (파트너 인증 화면에 '인증된 정보'로 보여 줌. 인증 후 수정은 [분석 서비스 정보]에서 하고 이 기록은 그대로)
    svcRecord: function (list) { return { at: Date.now(), list: JSON.parse(JSON.stringify(list || [])) }; },
    canSeePrivate: function () { var s = OP.session(); return !!s && (s.role === 'admin' || OP.partnerVerified()); },
    canQuote: function () { return OP.partnerVerified(); },
    isPartner: function () { var s = OP.session(); return !!s && s.role === 'partner'; },
    // 미인증 분석파트너 안내: 사업자등록증을 아직 안 올렸으면 업로드 안내, 올렸으면 확인 중 안내
    verifyHint: function () { var s = OP.session(), a = (s && OP.account(s.email)) || {}; return a.bizAsk ? '요청 사유를 확인하고 파트너 인증 정보를 다시 제출해 주세요.' : a.bizSub ? '제출하신 정보를 확인하고 있습니다. 확인이 끝나면 인증해 드립니다.' : '파트너 인증에서 기관 정보와 분석 서비스 정보를 제출하면 OmicsPharm이 확인한 뒤 인증해 드립니다.'; }, // 2026-12-10 인증 기준 = 사업자등록증 + 분석 서비스
    // 미인증 분석파트너가 견적서 작성을 누르면 띄우는 인증 안내 팝업 (위시켓 '프로젝트 지원이 처음이신가요?' 참고)
    // 필수 2개 (2026-12-10): 파트너 정보(가입 기본정보) + 파트너 인증 정보 제출(기관 정보·사업자등록증, 분석 서비스). 파트너 정보는 가입 때 채워져 보통 완료 → 막대 50%부터
    verifyGate: function () {
      var old = document.querySelector('.op-gate'); if (old) old.remove();
      var s = OP.session(), a = (s && OP.account(s.email)) || {};
      var prof = a.profileDone !== false;
      // 완료 비율. 100%는 인증 완료라 팝업에는 0·50%만 보임. 두 번째 항목은 상태 표시: 제출 전 / 검토 중 / 다시 제출 필요
      var pct = OP.partnerVerified() ? 100 : Math.round((prof ? 1 : 0) / 2 * 100);
      var item = function (done, label, href, sub) {
        return done ? '<span class="gi done"><i class="ck"></i>' + label + (sub ? '<em>' + sub + '</em>' : '') + '</span>'
          : '<a class="gi" href="' + href + '"><i class="pl"></i>' + label + '<i class="go"></i></a>';
      };
      var m = document.createElement('div');
      m.className = 'op-gate'; m.setAttribute('role', 'dialog'); m.setAttribute('aria-modal', 'true'); m.setAttribute('aria-labelledby', 'opGateT');
      m.innerHTML = '<div class="box"><button type="button" class="x" aria-label="닫기"></button>' +
        '<h3 id="opGateT">파트너 인증을 위한<br>필수 정보를 등록해주세요</h3>' +
        '<p>인증이 완료되면 견적서 작성·제출, 비공개 프로젝트 열람,<br>프로젝트 매칭·계약을 이용할 수 있습니다.</p>' +
        '<div class="bar"><span class="gtip">인증 필수 정보 <b>' + pct + '%</b> 완료</span><span class="fill" style="width:' + pct + '%"></span></div>' +
        '<div class="list">' + item(prof, '파트너 정보 등록', 'mypage-account.html') +
          '<a class="gi' + (a.bizAsk ? ' ask' : a.bizSub ? ' wait' : '') + '" href="mypage-verify.html"><i class="pl"></i>파트너 인증 정보 제출' + (a.bizAsk ? '<em>다시 제출 필요</em>' : a.bizSub ? '<em>검토 중</em>' : '') + '<i class="go"></i></a></div></div>'; // 기관 정보·사업자등록증 + 분석 서비스 (한 화면에서 제출)
      var close = function () { m.remove(); document.removeEventListener('keydown', key); };
      var key = function (e) { if (e.key === 'Escape') close(); };
      m.addEventListener('click', function (e) { if (e.target === m || e.target.closest('.x')) close(); });
      document.addEventListener('keydown', key);
      document.body.appendChild(m); m.querySelector('.x').focus();
    },
    hasBizDoc: function () { var s = OP.session(), a = (s && OP.account(s.email)) || {}; return !!a.bizDoc; },
    UNVERIFIED_MSG: '인증된 분석파트너만 이용할 수 있습니다. OmicsPharm이 기관 정보와 분석 서비스 정보를 확인한 뒤 인증해 드립니다.',
    // 가입 메일 인증은 없음 (2026-12-09: 가입 시 휴대폰 본인인증 필수, 이메일은 중복 확인만)
    clientGate: function () { var s = OP.session(); return !s ? 'login' : s.role !== 'client' ? 'deny' : 'ok'; },
    // 클라이언트 전용 페이지 맨 위에서 호출: 조건이 안 되면 로그인 또는 메인으로 돌려보낸다
    requireClient: function () {
      var g = OP.clientGate(), here = location.pathname.split('/').pop() || 'index.html';
      if (g === 'login') { location.replace('login.html?next=' + encodeURIComponent(here)); return false; }
      if (g === 'deny') { OP.flash(OP.CLIENT_ONLY_MSG); location.replace('index.html'); return false; }
      return true;
    }
  };

  /* ── 소속(회사)·부서: DB 기반 자동완성 + 직접 입력 ──
     보호 정책 (실제 서비스에서는 서버 검색 API가 같은 규칙을 적용):
     1) 소속: 2글자 이상, 앞글자 일치, 최대 5개, 부가 정보 없음
     2) 사용자가 새로 추가한 소속은 셀키 승인 전까지 다른 사용자 검색에 나오지 않음 (본인에게만 보임)
     3) 부서: 가입자 3명 이상인 부서만, 사용자 이메일 도메인이 그 기관 도메인과 같을 때만 노출 (무료 메일은 직접 입력)
     데모 DB = 아래 예시 + 가입된 계정들(op.accounts)의 소속·부서. 승인된 소속 목록은 localStorage 'op.orgApproved' */
  var ORG_SEED = {
    '한결연구소': { domains: ['omicspharm.test'], depts: { '단백체연구팀': 3, '유전체분석실': 1 } }, // 데모 계정과 같은 도메인
    '해솔대학교 의과대학': { domains: ['univ.example'], depts: { '생화학교실': 4, '약리학교실': 1 } },
    '그린셀바이오': { domains: ['bio.example'], depts: { '연구개발팀': 5 } },
    '한마음병원': { domains: ['hospital.example'], depts: { '임상연구센터': 2 } },
    '다인제약': { domains: ['pharma.example'], depts: { '신약개발팀': 3, '품질관리팀': 1 } },
    '세움분석센터': { domains: ['center.example'], depts: { '질량분석팀': 3 } },
    '셀키': { domains: ['cellkey.example'], depts: { '컨설팅팀': 3 } }
  };
  var FREE_MAIL = ['gmail.com', 'naver.com', 'daum.net', 'hanmail.net', 'kakao.com', 'nate.com', 'hotmail.com', 'outlook.com', 'yahoo.com', 'icloud.com', 'me.com'];
  var DEPT_MIN = 3;
  var norm = function (t) { return String(t || '').replace(/\s+/g, ' ').trim(); };
  var domainOf = function (email) { return String(email || '').toLowerCase().split('@')[1] || ''; };
  function myEmail() { var s = OP.session(); if (s) return s.email; try { return sessionStorage.getItem('op.pendingSignup') || ''; } catch (e) { return ''; } }
  // { 소속: { domains:[], depts:{ 부서: 가입자 수 }, seed, owners:[] } }
  // [‹ 이전으로] 공통 (2026-10-23): 같은 사이트 안에서 왔으면 직전 화면으로, 아니면(링크로 바로 들어옴 등) fallback 주소로
  OP.goBack = function (fallback) {
    var same = document.referrer && document.referrer.indexOf(location.origin) === 0 && document.referrer !== location.href;
    // 가입·로그인·상담 링크 화면에서 넘어온 경우는 되돌아가지 않고 목록으로 (예: 상담 링크 → 회원가입 → 상담내역 상세의 ‹ = 상담내역 목록) 2026-10-30
    var flow = /\/(signup[\w-]*|login|find-[\w-]+|reset-[\w-]+|consult-view|mail-consult|contact)\.html/.test(document.referrer || '');
    if (same && !flow && history.length > 1) history.back(); else location.href = fallback || 'index.html';
  };
  OP.orgDB = function () {
    var db = {};
    var get = function (o) { return db[o] = db[o] || { domains: [], depts: {}, owners: [] }; };
    Object.keys(ORG_SEED).forEach(function (o) { var x = get(o); x.seed = true; x.domains = ORG_SEED[o].domains.slice(); Object.assign(x.depts, ORG_SEED[o].depts); });
    var acc = OP.accounts();
    Object.keys(acc).forEach(function (email) {
      var o = norm(acc[email].org); if (!o) return;
      var x = get(o), d = norm(acc[email].dept), dom = domainOf(email);
      x.owners.push(email);
      if (dom && FREE_MAIL.indexOf(dom) < 0 && x.domains.indexOf(dom) < 0) x.domains.push(dom);
      if (d) x.depts[d] = (x.depts[d] || 0) + 1;
    });
    return db;
  };
  // 정책 2: 검색에 보이는 소속 = 예시·승인된 소속 + 내가 추가한 소속
  OP.orgVisible = function (o, x) { var me = myEmail(); return x.seed || read('op.orgApproved', []).indexOf(o) > -1 || x.owners.indexOf(me) > -1; };
  // 정책 3: 이 소속의 부서 중 나에게 보여줄 수 있는 것
  OP.deptVisible = function (o) {
    var x = OP.orgDB()[norm(o)], dom = domainOf(myEmail());
    if (!x || !dom || FREE_MAIL.indexOf(dom) > -1 || x.domains.indexOf(dom) < 0) return [];
    return Object.keys(x.depts).filter(function (d) { return x.depts[d] >= DEPT_MIN; });
  };
  /* 업로드 파일 원본 보관 (데모): 이 브라우저 IndexedDB 'op-files'. OP.files.put(키, File) / get(키) → Promise
     키: 'biz:acc:이메일' = 내 정보 관리의 사업자등록증, 'biz:req:프로젝트 번호' = 의뢰별로 다시 올린 사업자등록증 */
  OP.files = (function () {
    var dbp = null;
    function open() {
      if (!dbp) dbp = new Promise(function (ok, no) {
        try { var q = indexedDB.open('op-files', 1); q.onupgradeneeded = function () { q.result.createObjectStore('f'); }; q.onsuccess = function () { ok(q.result); }; q.onerror = function () { no(q.error); }; } catch (e) { no(e); }
      });
      return dbp;
    }
    function run(mode, fn) {
      return open().then(function (db) { return new Promise(function (ok, no) { var t = db.transaction('f', mode), st = t.objectStore('f'), q = fn(st); t.oncomplete = function () { ok(q && q.result); }; t.onerror = function () { no(t.error); }; }); }).catch(function () { return null; });
    }
    return {
      put: function (k, f) { return run('readwrite', function (st) { return st.put(f, k); }); },
      get: function (k) { return run('readonly', function (st) { return st.get(k); }); },
      del: function (k) { return run('readwrite', function (st) { return st.delete(k); }); }
    };
  })();
  OP.saveOrg = function () {}; // 소속·부서는 계정 정보(op.accounts)에 저장된 값으로 집계 — 서버에서는 신규 소속을 '검수 대기'로 등록
  // 입력칸 아래 자동완성 목록. items(q) → [{v, sub}], 일치하는 항목이 없으면 '직접 추가'
  OP.combo = function (input, items, opt) {
    opt = opt || {};
    var host = input.closest('.fbody') || input.closest('.field') || input.parentNode, box = document.createElement('ul'), cur = -1, list = [];
    box.className = 'op-ac'; box.setAttribute('role', 'listbox'); box.hidden = true; box.id = input.id + '-ac';
    host.style.position = 'relative'; host.appendChild(box);
    input.setAttribute('autocomplete', 'off'); input.setAttribute('role', 'combobox'); input.setAttribute('aria-autocomplete', 'list'); input.setAttribute('aria-controls', box.id); input.setAttribute('aria-expanded', 'false');
    var esc = function (t) { return String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;'); };
    function mark(t, q) { var i = q ? t.toLowerCase().indexOf(q.toLowerCase()) : -1; return i < 0 ? esc(t) : esc(t.slice(0, i)) + '<b>' + esc(t.slice(i, i + q.length)) + '</b>' + esc(t.slice(i + q.length)); }
    function open() {
      var q = norm(input.value), all = items(q) || [], lq = q.toLowerCase();
      // opt.minChars: 이 글자 수 미만이면 목록을 보여주지 않음 / opt.prefix: 이름이나 단어의 앞부분이 맞는 것만 / opt.max: 최대 개수
      var hit = function (x) { var v = x.v.toLowerCase(); return !q || (opt.prefix ? (v.indexOf(lq) === 0 || v.split(' ').some(function (w) { return w.indexOf(lq) === 0; })) : v.indexOf(lq) > -1); };
      list = q.length < (opt.minChars || 0) ? [] : all.filter(hit).slice(0, opt.max || 8);
      var exact = all.some(function (x) { return x.v.toLowerCase() === q.toLowerCase(); });
      if (q && !exact) list.push({ v: q, add: true });
      cur = -1;
      box.innerHTML = list.length ? list.map(function (x, i) {
        return '<li role="option" data-i="' + i + '"' + (x.add ? ' class="add"' : '') + '>' + (x.add ? '<span>' + esc(x.v) + '</span><em>+ 직접 추가</em>' : '<span>' + mark(x.v, q) + '</span>' + (x.sub ? '<small>' + esc(x.sub) + '</small>' : '')) + '</li>';
      }).join('') : '';
      if (!list.length) { close(); return; } // 보여줄 항목이 없으면 안내 문구 없이 닫아 둔다
      box.hidden = false; input.setAttribute('aria-expanded', 'true');
    }
    function close() { box.hidden = true; input.setAttribute('aria-expanded', 'false'); }
    function pick(i) { var x = list[i]; if (!x) return; input.value = x.v; close(); input.dispatchEvent(new Event('input', { bubbles: true })); input.dispatchEvent(new Event('change', { bubbles: true })); if (opt.onPick) opt.onPick(x); }
    function hi(n) { var li = box.querySelectorAll('li[data-i]'); if (!li.length) return; cur = (n + li.length) % li.length; li.forEach(function (l, k) { l.classList.toggle('on', k === cur); }); li[cur].scrollIntoView({ block: 'nearest' }); }
    input.addEventListener('focus', open);
    input.addEventListener('input', function (e) { if (e.isTrusted) open(); });
    input.addEventListener('keydown', function (e) {
      if (box.hidden && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) { open(); return; }
      if (e.key === 'ArrowDown') { e.preventDefault(); hi(cur + 1); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); hi(cur - 1); }
      else if (e.key === 'Enter' && !box.hidden && cur > -1) { e.preventDefault(); pick(cur); }
      else if (e.key === 'Escape' || e.key === 'Tab') close();
    });
    box.addEventListener('mousedown', function (e) { var li = e.target.closest('li[data-i]'); if (li) { e.preventDefault(); pick(+li.dataset.i); } });
    input.addEventListener('blur', function () { setTimeout(close, 100); });
    return { open: open, close: close };
  };
  // 소속 → 부서 연결 (같은 기관 도메인 사용자에게만, 3명 이상 등록된 부서가 뜬다)
  OP.orgCombo = function (orgInput, deptInput) {
    // 보호: 2글자 이상 입력해야 검색, 앞글자가 맞는 소속만 최대 5개, 부서 수 등 부가 정보는 보여주지 않음
    OP.combo(orgInput, function () {
      var db = OP.orgDB();
      return Object.keys(db).filter(function (o) { return OP.orgVisible(o, db[o]); }).sort(function (a, b) { return a.localeCompare(b, 'ko'); }).map(function (o) { return { v: o }; });
    }, { minChars: 2, prefix: true, max: 5 });
    if (deptInput) OP.combo(deptInput, function () {
      return OP.deptVisible(orgInput.value).map(function (d) { return { v: d }; });
    });
  };

  /* ── 관심 프로젝트 (2026-12-10): 프로젝트 상세의 하트. 계정별로 프로젝트 번호(PRJ-…)를 저장 (데모: 이 브라우저 localStorage op.fav) */
  // 예시 계정은 처음 한 번 관심 프로젝트 예시를 넣어 둠 (2026-12-10). 지우면 다시 생기지 않음
  var FAV_DEMO = { 'partner@omicspharm.test': ['PRJ-2026-0046', 'PRJ-2026-0023', 'PRJ-2026-0014'] };
  OP.favs = function () {
    var s = OP.session(); if (!s) return [];
    var m = {}; try { m = JSON.parse(localStorage.getItem('op.fav') || '{}'); } catch (e) {}
    if (!m[s.email] && FAV_DEMO[s.email]) { m[s.email] = FAV_DEMO[s.email].slice(); try { localStorage.setItem('op.fav', JSON.stringify(m)); } catch (e) {} }
    return m[s.email] || [];
  };
  OP.isFav = function (no) { return OP.favs().indexOf(no) > -1; };
  OP.favToggle = function (no) {
    var s = OP.session(); if (!s) return false;
    OP.favs(); // 예시 계정이면 예시부터 넣고 시작
    var m = {}; try { m = JSON.parse(localStorage.getItem('op.fav') || '{}'); } catch (e) {}
    var L = m[s.email] || [], i = L.indexOf(no), on = i < 0;
    if (on) L.unshift(no); else L.splice(i, 1);
    m[s.email] = L; try { localStorage.setItem('op.fav', JSON.stringify(m)); } catch (e) {}
    return on;
  };

  /* ── 휴대폰 번호: 국가번호 드롭다운 + 입력란 한 칸, 하이픈 자동 (회원가입·아이디 찾기·내 정보 관리·의뢰 등록 공통)
     2026-10-22 외주사 미팅: 3칸 → 한 칸으로 확정. 저장 형식 '+82 010-1234-5678' */
  var CC = ['+82', '+81']; // 한국(기본값)·일본. 다른 국가는 출시 국가가 늘면 추가
  OP.PH_HINT = { '+82': '010-0000-0000', '+81': '090-0000-0000' }; // 국가번호에 따라 안내 문구 (일본 휴대폰도 3-4-4자리: 090·080·070)
  // 숫자만 남기고 3-4-4 (10자리면 3-3-4)로 하이픈. 최대 11자리
  OP.phoneFmt = function (v) {
    var d = String(v || '').replace(/\D/g, '').slice(0, 11);
    return d.length < 4 ? d : d.length < 8 ? d.slice(0, 3) + '-' + d.slice(3) : d.length < 11 ? d.slice(0, 3) + '-' + d.slice(3, 6) + '-' + d.slice(6) : d.slice(0, 3) + '-' + d.slice(3, 7) + '-' + d.slice(7);
  };
  OP.phoneOk = function (v) { return /^\d{3}-\d{3,4}-\d{4}$/.test(OP.phoneFmt(v)); };
  // 입력하는 동안 하이픈 자동 (커서는 맨 끝 기준)
  OP.phoneInput = function (input) { input.addEventListener('input', function () { input.value = OP.phoneFmt(input.value); }); };
  // 같은 휴대폰 번호로 가입한 다른 계정이 있는지 (국가번호 포함 숫자 비교). except = 본인 이메일
  OP.phoneTaken = function (tel, except) {
    var d = function (v) { return String(v || '').replace(/\D/g, ''); }, t = d(tel), A = OP.accounts();
    return !!t && Object.keys(A).some(function (k) { return k !== except && d(A[k].phone) === t; });
  };
  // 휴대폰 문자 인증번호 (2026-12-10, 본인인증 창 대신. 아이디 찾기·회원가입·내 정보 관리 공통)
  // [인증번호 받기] → 인증번호 칸이 열리고 3분 → [확인]. 맞으면 인증번호 칸이 사라지고 버튼 '인증 완료', 번호 잠금. 데모 인증번호 123456
  // o: { send, phone, wrap(인증번호 칸), code, ok(확인 버튼), timer, phoneErr(msg), codeErr(msg), check(번호) → 오류 문구 또는 '', done(번호) }
  OP.SMS_DEMO = '123456';
  OP.sms = function (o) {
    var sent = false, verified = false, left = 0, tick = null;
    var fmt = function (n) { return ('0' + Math.floor(n / 60)).slice(-2) + ':' + ('0' + n % 60).slice(-2); };
    function reset() {
      sent = verified = false; clearInterval(tick); o.wrap.hidden = true; o.code.value = ''; o.codeErr('');
      o.send.textContent = '인증번호 받기'; o.send.classList.remove('done'); o.send.removeAttribute('aria-disabled'); o.phone.readOnly = false;
    }
    o.phone.addEventListener('input', function () { o.phoneErr(''); if (sent || verified) reset(); }); // 번호를 고치면 처음부터
    o.send.addEventListener('click', function () {
      if (verified) return;
      var e = !OP.phoneOk(o.phone.value) ? '휴대폰 번호를 정확히 입력해주세요.' : o.check ? o.check(OP.phoneFmt(o.phone.value)) : '';
      if (e) { o.phoneErr(e); o.phone.focus(); return; }
      sent = true; left = 180; o.wrap.hidden = false; o.timer.textContent = fmt(left); o.code.value = ''; o.codeErr(''); o.code.focus();
      o.send.textContent = '재전송'; clearInterval(tick);
      tick = setInterval(function () { left--; o.timer.textContent = fmt(Math.max(left, 0)); if (left <= 0) { clearInterval(tick); o.codeErr('인증 시간이 지났습니다. 재전송을 눌러 주세요.'); } }, 1000);
      OP.toast('인증번호를 보냈습니다. (데모 인증번호 ' + OP.SMS_DEMO + ')');
    });
    o.code.addEventListener('input', function () { o.code.value = o.code.value.replace(/\D/g, '').slice(0, 6); o.codeErr(''); });
    o.ok.addEventListener('click', function () {
      if (left <= 0) { o.codeErr('인증 시간이 지났습니다. 재전송을 눌러 주세요.'); return; }
      if (o.code.value !== OP.SMS_DEMO) { o.codeErr('인증번호가 일치하지 않습니다.'); return; }
      verified = true; clearInterval(tick); o.wrap.hidden = true; // 인증되면 인증번호 칸은 없앰
      o.send.textContent = '인증 완료'; o.send.classList.add('done'); o.send.setAttribute('aria-disabled', 'true'); o.phone.readOnly = true; o.phoneErr('');
      if (o.done) o.done(OP.phoneFmt(o.phone.value));
    });
    return { verified: function () { return verified; }, reset: reset };
  };
  OP.phoneParse = function (v) { var m = String(v || '').match(/^(\+\d+)\s*(.*)$/); return m ? { cc: m[1], n: OP.phoneFmt(m[2]) } : { cc: '+82', n: '' }; };
  // host 안에 칸을 그린다. { value, disabled, id } → { get(), valid(), el, inputs }
  OP.phoneField = function (host, o) {
    o = o || {}; var v = OP.phoneParse(o.value), id = o.id || 'ph', dis = o.disabled ? ' disabled' : '';
    var cc = CC.indexOf(v.cc) < 0 ? CC.concat([v.cc]) : CC;
    host.innerHTML = '<div class="op-phone">' +
      '<select id="' + id + 'Cc" aria-label="국가번호"' + dis + '>' + cc.map(function (c) { return '<option' + (c === v.cc ? ' selected' : '') + '>' + c + '</option>'; }).join('') + '</select>' +
      '<input id="' + id + '" type="tel" inputmode="numeric" maxlength="13" placeholder="' + (OP.PH_HINT[v.cc] || OP.PH_HINT['+82']) + '" value="' + v.n + '" aria-label="휴대폰 번호" autocomplete="tel-national"' + dis + '></div>';
    var inp = host.querySelector('input'), sel = host.querySelector('select');
    sel.addEventListener('change', function () { inp.placeholder = OP.PH_HINT[this.value] || OP.PH_HINT['+82']; });
    OP.phoneInput(inp);
    return {
      el: host.querySelector('.op-phone'), inputs: [inp],
      get: function () { return inp.value ? sel.value + ' ' + OP.phoneFmt(inp.value) : ''; },
      valid: function () { return OP.phoneOk(inp.value); }
    };
  };

  var A = 'assets/main/';
  // 메가메뉴 (Figma 메가메뉴 1303:74974 · Header State=menu1 1029:13726). 하위 화면은 아직 없어 누르면 준비 중 안내.
  var MENUS = {
    community: { label: '커뮤니티', items: ['공지사항', 'Insights'] },
    service:   { label: '서비스 소개', items: ['분석 서비스 안내', '이용방법'] },
    support:   { label: '고객지원', items: ['Contact Us', 'FAQ'] }
  };
  var PAGES = { 'Contact Us': 'contact.html', 'FAQ': 'faq.html', 'Insights': 'blog.html', '공지사항': 'notice.html', '분석 서비스 안내': 'service.html', '이용방법': 'guide.html', 'OmicsPharm Workspace': 'workspace.html' };
  function link(t) { return PAGES[t] ? 'href="' + PAGES[t] + '"' : 'href="#" data-soon="' + t + '"'; }
  function dropdown(key, on) {
    var m = MENUS[key];
    return '<div class="op-dd" data-dd="' + key + '">' +
      '<button type="button" class="op-dd-btn' + (on ? ' on' : '') + '" aria-haspopup="menu" aria-expanded="false">' + m.label + ' <img src="' + A + 'ic-caret-down.svg" alt=""></button>' +
      '<div class="op-dd-menu" role="menu">' + m.items.map(function (t) { return '<a role="menuitem" ' + link(t) + '>' + t + '</a>'; }).join('') + '</div>' +
    '</div>';
  }
  var LANG =
    '<div class="op-dd op-lang" data-dd="lang">' +
      '<button type="button" class="op-dd-btn" aria-haspopup="menu" aria-expanded="false" aria-label="언어 선택"><img class="op-ic24" src="' + A + 'ic-globe.svg" alt=""></button>' +
      '<div class="op-dd-menu" role="menu"><a href="#" role="menuitem" class="on" data-lang="ko">KOR</a><a href="#" role="menuitem" data-soon="영문(ENG)">ENG</a></div>' +
    '</div>';

  // 좁은 화면(1080px 미만): 알림·아바타·언어 대신 햄버거 메뉴 (Phosphor List / X 아이콘)
  function drawer(s) {
    var groups = Object.keys(MENUS).map(function (k) {
      var m = MENUS[k];
      return '<div class="op-dr-group">' +
        '<button type="button" class="op-dr-toggle" aria-expanded="false">' + m.label + '<img src="' + A + 'ic-caret-down.svg" alt=""></button>' +
        '<div class="op-dr-sub">' + m.items.map(function (t) { return '<a ' + link(t) + '>' + t + '</a>'; }).join('') + '</div>' +
      '</div>';
    }).join('');
    // 한 줄씩 꽉 찬 목록. 로그인하면 맨 위에 내 정보(프로필 · 마이페이지 · 내 정보 관리), 맨 아래에 작은 로그아웃 (위시켓 모바일 메뉴 참고)
    var me = '';
    if (s) {
      var acc = OP.account(s.email) || {}, nm = (acc.name || s.email.split('@')[0]).replace(/</g, '&lt;');
      var ic = function (f) { return '<i class="um-ic" style="--i:url(' + new URL(A + f, location.href).href + ')"></i>'; };
      var row = function (href, f, cls, t, bd, bc) { return '<a class="um-row ' + cls + '" href="' + href + '">' + ic(f) + '<span>' + t + '</span><em class="um-bd ' + bc + '">' + bd + '</em></a>'; };
      // 2026-11-09 PC 프로필 메뉴(gnb-user-menu)와 같은 구성: 이름·메일(최대 2줄)·역할 배지 → 상태 줄(파트너 인증)
      var st = (s.role === 'partner' ? (OP.partnerVerified() ? row('mypage-verify.html', 'ic-seal-check-fill.svg', 'ok', '파트너 인증', '인증 완료', 'blue') : row('mypage-verify.html', 'ic-seal-check-fill.svg', 'off', '파트너 인증', '인증하기 ›', 'gray')) : '');
      var unread = OP.my && OP.my.unread ? OP.my.unread() : 0;
      me = '<div class="op-dr-me">' +
        '<div class="who"><img src="' + (acc.photo || A + 'user-icon.svg?v=2') + '" alt=""><div><b>' + nm + ' 님</b><small>' + s.email.replace(/</g, '&lt;') + '</small><span class="role">' + (ROLE_LABEL[s.role] || '') + '</span></div>' +
          '<a class="bell" href="mypage-alarm.html" aria-label="알림"><img src="' + A + 'ic-bell.svg?v=2" alt="">' + (unread ? '<i></i>' : '') + '</a></div>' +
        (st ? '<div class="um-st">' + st + '</div>' : '') +
        '<div class="btns"><a class="op-dr-btn soft" href="mypage.html">마이페이지</a><a class="op-dr-btn line" href="mypage-account.html">내 정보 관리</a></div></div>';
    } else {
      // 2026-11-11 Figma 모바일 메뉴_비로그인(2612:19489): 로그인·회원가입을 목록 아래가 아니라 맨 위 프로필 자리에
      me = '<div class="op-dr-me guest">' +
        '<div class="who"><img src="' + A + 'user-icon.svg?v=2" alt=""><a class="login" href="login.html">로그인<img src="' + A + 'ic-caret-right-gray.svg" alt=""></a></div>' +
        '<div class="btns"><a class="op-dr-btn line" href="signup.html">회원가입</a></div></div>';
    }
    return '<div class="op-drawer" id="opDrawer" hidden>' + me +
      '<nav class="op-dr-nav" aria-label="전체 메뉴">' +
        '<a class="op-dr-link" href="omicspharm-register.html?from=gnb" data-client-only>프로젝트 의뢰</a>' +
        '<a class="op-dr-link" href="projects.html">프로젝트 찾기</a>' +
        '<a class="op-dr-link" href="workspace.html">AI Workspace</a>' +
        groups +
      '</nav>' +
      // 2026-11-12 언어가 늘어날 수 있어 토글 대신 현재 언어 한 줄 → 누르면 하단 시트 목록. 로그아웃은 그 아래 맨 끝
      '<button type="button" class="op-dr-link op-dr-lang" aria-haspopup="dialog"><span><img src="' + A + 'ic-globe.svg" alt="">언어</span><em>한국어<img src="' + A + 'ic-caret-right-gray.svg" alt=""></em></button>' +
      (s ? '<div class="op-dr-foot"><button type="button" data-op-logout>로그아웃</button></div>' : '') +
    '</div>' +
    '<div class="op-lang-sheet" id="opLangSheet" hidden><div class="dim" data-lang-close></div>' +
      '<div class="sheet" role="dialog" aria-modal="true" aria-label="언어 선택"><div class="hd"><b>언어 선택</b><button type="button" data-lang-close aria-label="닫기"><img src="' + A + 'ic-x.svg" alt=""></button></div>' +
        '<a href="#" class="on" data-lang="ko">한국어</a><a href="#" data-soon="영문(ENG)">English</a></div></div>';
  }
  var BURGER = '<button type="button" class="op-burger" aria-controls="opDrawer" aria-expanded="false" aria-label="메뉴 열기"><img class="i-open" src="' + A + 'ic-list.svg" alt=""><img class="i-close" src="' + A + 'ic-x.svg" alt=""></button>';

  // [외주사 참고 2026-11-04] 메인 Service·Features 콘텐츠와 워크스페이스(솔루션) 작업으로 GNB 메뉴 구조가 바뀔 수 있습니다. 확정되면 따로 전달드립니다.
  function gnb(active) {
    var s = OP.session();
    var on = function (k) { return active === k ? ' class="on"' : ''; };
    var menu =
      '<nav class="op-gnb-menu">' +
        '<a href="omicspharm-register.html?from=gnb" data-client-only' + on('register') + '>프로젝트 의뢰</a>' /* GNB에서 들어오면 [이전으로] 숨김 */ +
        '<a href="projects.html"' + on('find') + '>프로젝트 찾기</a>' +
        '<a href="workspace.html"' + on('workspace') + '>AI Workspace</a>' /* 2026-11-12 메뉴는 AI Workspace, 제품명은 OmicsPharm Workspace. 2026-11-10 피드백: 하위 메뉴가 하나뿐이라 솔루션 드롭다운 대신 바로 가는 메뉴 */ +
        dropdown('community') + dropdown('service') + dropdown('support') +
      '</nav>';
    var cta = s
      ? '<div class="op-gnb-cta">' +
          LANG +
          '<a class="op-bell" href="mypage-alarm.html" aria-label="알림"><img class="op-ic24" src="' + A + 'ic-bell.svg?v=2" alt=""></a>' +
          '<div class="op-user">' +
            '<button type="button" aria-haspopup="menu" aria-label="내 계정"><img src="' + ((OP.account(s.email) || {}).photo || A + 'user-icon.svg?v=2') + '" alt=""></button>' +
            '<div class="op-user-menu" role="menu">' +
              // 프로필 메뉴 (2026-11-09 Figma gnb-user-menu 2553:20277): 프로필 카드(사진·이름·메일·역할 배지) → 상태 줄(파트너 인증) → 메뉴. 소속은 내 정보 관리에서
              (function () {
                var acc = OP.account(s.email) || {}, e = function (t) { return String(t || '').replace(/&/g, '&amp;').replace(/</g, '&lt;'); };
                var ic = function (f) { return '<i class="um-ic" style="--i:url(' + new URL(A + f, location.href).href + ')"></i>'; }; // 절대 주소로 (CSS 변수 속 상대 주소는 site.css 기준으로 풀림)
                var row = function (href, f, cls, t, bd, bc) { return '<a class="um-row ' + cls + '" href="' + href + '" role="menuitem">' + ic(f) + '<span>' + t + '</span><em class="um-bd ' + bc + '">' + bd + '</em></a>'; };
                var st = (s.role === 'partner' ? (OP.partnerVerified() ? row('mypage-verify.html', 'ic-seal-check-fill.svg', 'ok', '파트너 인증', '인증 완료', 'blue') : row('mypage-verify.html', 'ic-seal-check-fill.svg', 'off', '파트너 인증', '인증하기 ›', 'gray')) : '');
                return '<div class="um-card"><img src="' + e(acc.photo || A + 'user-icon.svg?v=2') + '" alt=""><div><b>' + e(acc.name || s.email.split('@')[0]) + ' 님</b><em>' + e(s.email) + '</em><span class="um-role">' + (ROLE_LABEL[s.role] || '') + '</span></div></div>' +
                  (st ? '<div class="um-st">' + st + '</div>' : '') +
                  '<div class="um-menu' + (st ? ' line' : '') + '">' +
                    '<a href="mypage.html" role="menuitem">' + ic('ic-user-circle.svg') + '마이페이지</a>' +
                    '<a href="mypage-account.html" role="menuitem">' + ic('ic-user-circle-gear.svg') + '내 정보 관리</a>' +
                    '<button type="button" data-op-logout role="menuitem">' + ic('ic-sign-out.svg') + '로그아웃</button>' +
                  '</div>';
              })() +
              // 프로토타입 확인용 (실서비스에는 없음): 로그아웃 없이 데모 계정으로 유형 전환
              '<div class="op-switch"><p>화면 전환 (데모)</p><div>' +
                [['client', '클라이언트'], ['partner', '분석파트너'], ['admin', '컨설턴트']].map(function (r) {
                  return '<button type="button" data-op-as="' + r[0] + '"' + (s.role === r[0] ? ' class="on" aria-pressed="true"' : ' aria-pressed="false"') + '>' + r[1] + '</button>';
                }).join('') + '</div>' +
                (s.role === 'partner' ? '<p class="sub">인증 표시 (데모)</p><div>' + [[1, '인증'], [0, '미인증']].map(function (v) {
                  var on = OP.partnerVerified() === !!v[0];
                  return '<button type="button" data-op-verify="' + v[0] + '"' + (on ? ' class="on" aria-pressed="true"' : ' aria-pressed="false"') + '>' + v[1] + '</button>';
                }).join('') + '</div>' : '') +
                (s.role === 'partner' ? '<p class="sub">분석 서비스 정보 (데모)</p><div>' + [[1, '입력'], [0, '미입력']].map(function (v) {
                  var on = !!((OP.account(s.email) || {}).services || []).length === !!v[0];
                  return '<button type="button" data-op-svc="' + v[0] + '"' + (on ? ' class="on" aria-pressed="true"' : ' aria-pressed="false"') + '>' + v[1] + '</button>';
                }).join('') + '</div>' : '') + '</div>' +
            '</div>' +
          '</div>' +
          BURGER +
        '</div>'
      : '<div class="op-gnb-cta">' +
          LANG +
          '<a class="op-gnb-login" href="login.html">로그인</a>' +
          '<a class="op-gnb-join" href="signup.html">가입하기</a>' +
          BURGER +
        '</div>';
    return '<header class="op-gnb' + (s ? ' is-login' : '') + '" data-role="' + (s ? s.role : 'guest') + '">' +
      '<div class="op-gnb-in">' +
        '<a class="op-gnb-logo" href="index.html" aria-label="OmicsPharm 홈"><img src="' + A + 'logo.svg?v=20261112" alt="OmicsPharm"></a>' +
        menu + cta +
      '</div></header>' + drawer(s);
  }

  function footer() {
    return '<div class="op-footer"><div class="op-footer-in">' +
      '<div class="op-f-top">' +
        '<div class="op-f-left">' +
          '<img src="' + A + 'logo.svg?v=20261112" alt="OmicsPharm">' +
          '<div class="op-f-info">' +
            '<div><b>사업자등록번호</b><span>695-87-01297</span></div>' +
            '<div><b>본사</b><span>28160 충북 청주시 흥덕구 오송읍 오송생명1로 194-41, 408호(기업연구관2)</span></div>' +
            '<div><b>BIO R&amp;D CENTER</b><span>06571 서울특별시 서초구 서초대로 67 성령빌딩 8층</span></div>' +
          '</div>' +
        '</div>' +
        '<div class="op-f-social">' +
          '<a class="s1" href="https://blog.naver.com/cellkeyai" target="_blank" rel="noopener" aria-label="네이버 블로그 (새 창)"><img src="' + A + 'social-1.svg" alt=""></a>' +
          '<a class="s2" href="https://www.linkedin.com/company/cellkey/" target="_blank" rel="noopener" aria-label="링크드인 (새 창)"><img src="' + A + 'social-2.svg" alt=""></a>' +
        '</div>' +
      '</div>' +
      '<div class="op-f-line"></div>' +
      '<div class="op-f-bottom">' +
        '<span>© 2026 CellKey AI Co., Ltd. | All rights reserved.</span>' +
        '<nav><a href="policy-terms.html">이용약관</a><a href="policy-privacy.html">개인정보처리방침</a></nav>' +
      '</div>' +
    '</div></div>';
  }

  var FLOAT =
    '<div class="op-float">' +
      '<button type="button" class="op-top" aria-label="맨 위로"><img src="' + A + 'ic-arrow-up.svg" alt=""></button>' +
      // 챗봇 FAB(.op-chat)는 뺌 (2026-11-02): 기존 사이트 챗봇을 그대로 쓰고 이번 리뉴얼에서는 건드리지 않음
      // 기존 사이트 CS봇 버튼 모양만 표시 (2026-11-06, 데모라 누르면 아무 동작 없음). 기존 사이트와 달리 맨 위로 버튼을 CS봇 위에 둠
      '<button type="button" class="op-csbot" aria-label="CS 챗봇 (데모)"><img src="' + A + 'cs-bot.png" alt=""></button>' +
    '</div>';

  function render() {
    document.querySelectorAll('[data-op-gnb]').forEach(function (el) { el.outerHTML = gnb(el.getAttribute('data-op-gnb')); });
    var hasFooter = !!document.querySelector('[data-op-footer]');
    document.querySelectorAll('[data-op-footer]').forEach(function (el) { el.outerHTML = footer(); });
    // 헤더·푸터가 있는 일반 페이지에만 맨 위로 + 챗봇 버튼 (로그인·회원가입 풀페이지 제외)
    if (hasFooter && !document.querySelector('.op-float')) document.body.insertAdjacentHTML('beforeend', FLOAT);
    // AI Agent를 연 채로 새로고침한 경우: 화면이 아래에서 올라오는 효과 없이 바로 (2026-10-27)
    var aiBack = false; try { var ao = JSON.parse(sessionStorage.getItem('op.aiOpen') || 'null'); aiBack = !!ao && ao.p === location.pathname && window === window.top; } catch (e) {}
    if (hasFooter && !document.body.hasAttribute('data-op-no-enter') && !aiBack) enterAnim();
  }
  // 페이지 진입 효과: 헤더·푸터·고정 요소(모달, 플로팅 버튼 등)를 뺀 본문 블록에 차례로 적용 (상단 영역은 글자만) (메인은 자체 스크롤 효과 사용)
  function enterAnim() {
    var skip = /(^|\s)(op-gnb|op-footer|op-float|op-drawer|op-toast)(\s|$)/, n = 0;
    [].forEach.call(document.body.children, function (el) {
      if (/^(SCRIPT|STYLE|TEMPLATE)$/.test(el.tagName) || skip.test(el.className) || el.hidden) return;
      if (getComputedStyle(el).position === 'fixed') return;
      // 배경(섹션 배경·배경 이미지)은 그대로 두고 안쪽 내용만 올라오게
      //  - 안쪽 .in 래퍼가 있으면: 상단(첫 블록)은 그 안의 글자 요소 하나하나, 나머지는 .in 통째로
      //  - 없으면: 블록의 직계 자식 중 배경용 이미지·영상·절대배치 요소를 뺀 것
      var box = el.querySelector(':scope > .in');
      // 배경을 가진 박스(배경색·배경 이미지·깔린 이미지)는 통째로 움직이지 않고 그 안쪽으로 들어감
      var hasBg = function (c) {
        var cs = getComputedStyle(c);
        return cs.backgroundImage !== 'none' || !/rgba\(0, 0, 0, 0\)|transparent/.test(cs.backgroundColor) ||
          [].some.call(c.children, function (k) { return /^(IMG|VIDEO|PICTURE)$/i.test(k.tagName) && getComputedStyle(k).position === 'absolute'; });
      };
      var kids = function (p) {
        var out = [];
        [].forEach.call(p.children, function (c) {
          if (/^(IMG|VIDEO|PICTURE|SVG|CANVAS)$/i.test(c.tagName) || getComputedStyle(c).position === 'absolute' || c.hasAttribute('data-op-skip-enter')) return; // 자체 스크롤 등장 효과가 있는 요소는 제외
          if (hasBg(c) && c.children.length && !/^(A|BUTTON|LABEL|INPUT|SELECT|TEXTAREA|FORM)$/.test(c.tagName)) out = out.concat(kids(c)); else out.push(c); // 버튼·입력창은 통째로
        });
        return out;
      };
      var targets = box ? (n === 0 ? kids(box) : [box]) : kids(el);
      targets.forEach(function (t) { t.classList.add('op-enter'); t.style.setProperty('--op-d', Math.min(n++, 5) * 0.1 + 's'); });
    });
  }

  // 내용이 짧은 페이지: 푸터를 화면 맨 아래에 붙임 (푸터 위 여백만 늘려서 다른 레이아웃은 그대로)
  function stickFooter() {
    var f = document.querySelector('.op-footer'); if (!f) return;
    f.style.marginTop = '';
    var gap = window.innerHeight - (f.getBoundingClientRect().bottom + window.scrollY);
    if (gap > 0) f.style.marginTop = gap + 'px';
  }
  var sfT;
  function queueFooter() { clearTimeout(sfT); sfT = setTimeout(stickFooter, 0); }
  function watchFooter() {
    if (!document.querySelector('.op-footer')) return;
    stickFooter();
    window.addEventListener('load', queueFooter);
    window.addEventListener('resize', queueFooter);
    if (window.ResizeObserver) new ResizeObserver(queueFooter).observe(document.body);
  }

  // 마이페이지 밖 화면에 들어오면 접어 둔 마이페이지 메뉴 기록을 지움 (다시 들어가면 모두 펼침)
  if (!/mypage[\w-]*\.html/.test(location.pathname)) { try { sessionStorage.removeItem('op.menuFold'); } catch (e6) {} }

  document.addEventListener('click', function (e) {
    // 주소 검색: 실제 서비스는 주소 검색 API(예: 우편번호 서비스)로 고르고, 직접 입력은 막는다(readonly).
    // 프로토타입은 안내 토스트만 띄우고, 비어 있으면 예시 주소를 넣어 다음 단계로 진행할 수 있게 함
    var ad = e.target.closest('[data-addr]');
    if (ad) {
      e.preventDefault();
      var box = ad.closest('[data-addr-box]'), inp = box && box.querySelector('input');
      if (inp && !inp.value) { inp.value = '서울특별시 강서구 마곡중앙로 00'; inp.dispatchEvent(new Event('input', { bubbles: true })); }
      var dt = box && box.parentNode.querySelector('[data-addr2]'); if (dt && !dt.disabled) dt.focus(); // 주소를 고르면 상세주소 입력란으로
      OP.toast('실제 서비스에서는 주소 검색 API로 주소를 선택합니다. 데모에서는 예시 주소를 넣었습니다.', { title: '주소 검색', type: 'info' });
      return;
    }
    // 프로젝트 [문의하기](data-chat, 마이페이지 프로젝트 상세): 챗봇이 아니라 마이페이지 > 상담내역의 그 프로젝트 대화로 (2026-10-22)
    var pj = e.target.closest('[data-chat]');
    if (pj && OP.chatCtx && OP.chatCtx.key) { e.preventDefault(); location.href = 'mypage-consult.html?project=' + encodeURIComponent(OP.chatCtx.key); return; }
    // 상담 챗봇: 오른쪽 아래 버튼 (프로젝트와 무관한 일반 챗봇) / 프로젝트 밖의 [문의하기](data-chat)
    var ch = e.target.closest('.op-chat, [data-chat]');
    if (ch) { e.preventDefault(); if (ch.classList.contains('op-chat') && OP.chat && OP.chat.isOpen()) OP.chat.close(); else OP.chatOpen(ch.classList.contains('op-chat') ? null : OP.chatCtx); return; }
    var soon = e.target.closest('[data-soon]');
    if (soon) { e.preventDefault(); OP.toast("'" + soon.getAttribute('data-soon') + "' 화면은 준비 중입니다."); return; }
    // 프로젝트 등록(의뢰)은 클라이언트만: 비로그인 → 로그인 화면, 파트너·관리자 → 안내
    var co = e.target.closest('[data-client-only]');
    if (co) {
      var g = OP.clientGate();
      if (g === 'login') { e.preventDefault(); location.href = 'login.html?next=' + encodeURIComponent(co.getAttribute('href')); return; }
      if (g === 'deny') { e.preventDefault(); OP.toast(OP.CLIENT_ONLY_MSG); return; }
    }
    if (e.target.closest('[data-op-logout]')) { OP.logout(); location.href = 'index.html'; return; }
    // 데모: 분석 서비스 정보 입력/미입력 전환 (미입력으로 바꿀 때 기존 값은 svcBak에 보관했다가 되돌림)
    var sf = e.target.closest('[data-op-svc]');
    if (sf) {
      var son = sf.getAttribute('data-op-svc') === '1', ss = OP.session(), sa = OP.account(ss.email) || {}, has = !!(sa.services || []).length;
      if (son !== has) { OP.saveAccount(ss.email, son ? { services: sa.svcBak && sa.svcBak.length ? sa.svcBak : SEED_SVC } : { svcBak: sa.services, services: [] }); location.reload(); }
      return;
    }
    var vf = e.target.closest('[data-op-verify]');
    if (vf) {
      var on = vf.getAttribute('data-op-verify') === '1', ss = OP.session();
      if (ss && OP.partnerVerified() !== on) { var sa0 = OP.account(ss.email) || {}; OP.saveAccount(ss.email, on ? { verified: true, svcOk: OP.svcRecord(sa0.services) } : { verified: false }); location.reload(); } // 인증할 때 그때의 분석 서비스 정보를 기록 (svcOk)
      return;
    }
    var as = e.target.closest('[data-op-as]');
    if (as) {
      var role = as.getAttribute('data-op-as'), cur = OP.session();
      if (cur && cur.role === role) { closeDropdowns(); return; }
      try { sessionStorage.removeItem('op.menuFold'); } catch (e5) {} // 계정이 바뀌면 마이페이지 메뉴는 다시 모두 펼침
      OP.login(role + '@omicspharm.test'); // 데모 계정 (SEED)
      OP.flash(ROLE_LABEL[role] + ' 화면으로 전환했습니다.');
      // 마이페이지 안에서 바꾸면 대시보드로 (역할마다 메뉴가 달라서), 클라이언트 전용 화면(프로젝트 의뢰)에서 다른 역할로 바꿔도 대시보드로
      if (/mypage[\w-]*\.html/.test(location.pathname) || (role !== 'client' && /omicspharm-register\.html/.test(location.pathname))) location.href = 'mypage.html';
      else location.reload();
      return;
    }
    if (e.target.closest('[data-lang="ko"]')) { e.preventDefault(); closeDropdowns(); setLangSheet(false); return; }
    if (e.target.closest('.op-dr-lang')) { setLangSheet(true); return; }
    if (e.target.closest('[data-lang-close]')) { setLangSheet(false); return; }
    if (e.target.closest('.op-top')) { window.scrollTo({ top: 0, behavior: 'smooth' }); return; }
    if (e.target.closest('.op-burger')) { setDrawer(document.getElementById('opDrawer').hidden); return; }
    var tg = e.target.closest('.op-dr-toggle');
    if (tg) { var g = tg.parentNode, o = !g.classList.contains('open'); g.classList.toggle('open', o); tg.setAttribute('aria-expanded', o ? 'true' : 'false'); return; }
    var ddBtn = e.target.closest('.op-dd-btn');
    if (ddBtn) { var dd = ddBtn.parentNode, open = !dd.classList.contains('open'); closeDropdowns(); setDropdown(dd, open); }
    else if (!e.target.closest('.op-dd-menu')) closeDropdowns();
    var user = e.target.closest('.op-user');
    document.querySelectorAll('.op-user.open').forEach(function (u) { if (u !== user) u.classList.remove('open'); });
    if (user && e.target.closest('.op-user > button')) user.classList.toggle('open');
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { document.querySelectorAll('.op-user.open').forEach(function (u) { u.classList.remove('open'); }); closeDropdowns(); setDrawer(false); }
  });

  function setDropdown(dd, open) {
    dd.classList.toggle('open', open);
    dd.querySelector('.op-dd-btn').setAttribute('aria-expanded', open ? 'true' : 'false');
  }
  function setDrawer(open) {
    var d = document.getElementById('opDrawer'), b = document.querySelector('.op-burger');
    if (!d || !b) return;
    d.hidden = !open;
    if (!open) setLangSheet(false);
    b.setAttribute('aria-expanded', open ? 'true' : 'false');
    b.setAttribute('aria-label', open ? '메뉴 닫기' : '메뉴 열기');
    document.documentElement.classList.toggle('op-drawer-open', open);
  }
  function setLangSheet(open) {
    var sh = document.getElementById('opLangSheet');
    if (sh) sh.hidden = !open;
  }
  // 넓은 화면으로 돌아가면 햄버거 메뉴 닫기
  window.addEventListener('resize', function () { if (window.innerWidth >= 900) setDrawer(false); });
  function closeDropdowns() { document.querySelectorAll('.op-dd.open').forEach(function (d) { setDropdown(d, false); }); }
  // 마우스를 올리면 열리고, 벗어나면 닫힌다 (터치 기기는 클릭으로)
  document.addEventListener('mouseover', function (e) {
    var dd = e.target.closest && e.target.closest('.op-dd');
    if (!dd || dd.classList.contains('open') || !window.matchMedia('(hover:hover)').matches) return;
    closeDropdowns(); setDropdown(dd, true);
  });
  document.addEventListener('mouseout', function (e) {
    var dd = e.target.closest && e.target.closest('.op-dd');
    if (!dd || dd.contains(e.relatedTarget) || !window.matchMedia('(hover:hover)').matches) return;
    setDropdown(dd, false);
  });

  function showFlash() {
    var m = null; try { m = sessionStorage.getItem('op.flash'); sessionStorage.removeItem('op.flash'); } catch (e) {}
    if (!m) return;
    if (m.charAt(0) === '{') { try { var f = JSON.parse(m); OP.toast(f.m, f.o); return; } catch (e2) {} }
    OP.toast(m);
  }
  // GNB 배경: 맨 위에서는 반투명, 조금이라도 내리면 흰색
  function syncGnb() {
    var g = document.querySelector('.op-gnb'); if (g) g.classList.toggle('is-scrolled', window.scrollY > 0);
    var t = document.querySelector('.op-top'); if (t) t.classList.toggle('show', window.scrollY > 400); // 어느 정도 내려야 맨 위로 버튼 표시
    syncFloat();
  }
  // 플로팅 버튼(맨 위로·CS봇): 푸터가 화면에 들어오면 푸터 위에 멈춤 (2026-11-17, 노트북에서 푸터 아이콘·링크를 가리던 것)
  // 평소 bottom PC 40 / 모바일 16, 푸터와 간격 PC 24 / 모바일 16
  function syncFloat() {
    var fl = document.querySelector('.op-float'), ft = document.querySelector('.op-footer'); if (!fl || !ft) return;
    var m = window.innerWidth <= 640, over = window.innerHeight - ft.getBoundingClientRect().top;
    fl.style.bottom = Math.max(m ? 16 : 40, over + (m ? 16 : 24)) + 'px';
  }
  window.addEventListener('scroll', syncGnb, { passive: true });
  window.addEventListener('resize', syncFloat);
  // GNB 알림 빨간 점: 읽지 않은 알림이 있을 때만. 알림 목록은 mypage.js가 만들므로 없는 페이지에서는 불러와서 계산
  var SITE_SRC = (document.currentScript || {}).src || '';
  OP.syncBell = function () {
    var b = document.querySelector('.op-bell'); if (!b) return;
    if (OP.my && OP.flow) { b.classList.toggle('on', OP.my.unread() > 0); return; }
    if (OP._bellLoading) return; OP._bellLoading = true;
    // 알림 계산에 mypage.js + flow.js(견적 중개)가 필요
    var load = function (f, cb) { var sc = document.createElement('script'); sc.src = SITE_SRC.replace('site.js', f); sc.onload = cb; document.head.appendChild(sc); };
    var flow = function () { if (OP.flow) OP.syncBell(); else load('flow.js', OP.syncBell); };
    if (OP.my) flow(); else load('mypage.js', flow);
  };
  // 챗봇 창(chat.js·chat.css)은 처음 열 때 불러옴
  OP.chatOpen = function (ctx) {
    if (OP.chat) return OP.chat.open(ctx);
    if (OP._chatLoading) return; OP._chatLoading = true;
    var l = document.createElement('link'); l.rel = 'stylesheet'; l.href = SITE_SRC.replace('site.js', 'chat.css'); document.head.appendChild(l);
    var sc = document.createElement('script'); sc.src = SITE_SRC.replace('site.js', 'chat.js'); sc.onload = function () { OP._chatLoading = false; OP.chat.open(ctx); }; document.head.appendChild(sc);
  };
  function init() { render(); syncGnb(); showFlash(); if (OP.session()) OP.syncBell(); }
  function initAll() { init(); watchFooter(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initAll); else initAll();
})();
