/* 분석 서비스 정보 입력 (서비스 카드 목록). 2026-12-09 마이페이지 [분석 서비스 정보]에서 떼어 냄:
   인증 전에는 [파트너 인증] 화면에서, 인증 후에는 [분석 서비스 정보] 화면에서 같은 입력을 쓴다.
   OP.svcEditor(root, { email }) : root 안의 [data-items] [data-add] [data-fold-all] [data-cnt] [data-ask]를 쓴다.
   서비스를 고르면 R&D 사례작성 v5 공급자 입력 항목(svc-spec.js)이 펼쳐짐. 같은 서비스를 여러 번 등록 = 수행 조건 나누기
   데모: 저장은 이 브라우저 localStorage(op.accounts의 services)에만 된다 */
(function () {
  var esc = function (t) { return String(t == null ? '' : t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;'); };
  // 접었을 때 한 줄 요약: 수행 상태 · 분석 유형(있으면) · 소요 기간 (세부 항목 입력 여부는 제목 옆 칩으로)
  OP.svcSummary = function (o) {
    if (!o.svc) return '서비스를 선택하지 않았습니다.';
    var f = o.f || {};
    var ty = [].concat(f.types || []).slice(0, 3).join(', ') + ((f.types || []).length > 3 ? ' 외 ' + ((f.types || []).length - 3) : '');
    return '<b>' + esc(o.st || '수행 상태 미선택') + '</b>' +  (ty ? ' · ' + esc(ty) : '') + (o.from || o.to ? ' · ' + esc(o.from || '?') + '~' + esc(o.to || '?') + ' 영업일' : '');
  };

  OP.svcEditor = function (root, opt) {
    var email = opt.email;
    var q = function (k) { return root.querySelector('[data-' + k + ']'); };
    var IT = q('items'), ADD = q('add'), FA = q('fold-all') || document.createElement('button'), CNT = q('cnt') || document.createElement('span'), ASK = q('ask') || document.createElement('div');
    // 회원가입 '추가 정보 입력'과 같은 서비스 선택지. 기타 외 6개 서비스는 R&D 사례작성 v5 공급자 입력 항목(svc-spec.js)을 펼침
    var SVC = ['단백체', 'Olink', '대사체', '유전체', '전사체', '바이오의약품·ADC', '기타'];
    var SPEC = window.OP_SVC_SPEC || {};
    var ST = ['즉시 수행 가능', '사전협의 필요'];
    var MAP = { execution_status: 'st', days_min: 'from', days_max: 'to' }; // v5 항목 ↔ 기존 저장 키
    var L = JSON.parse(JSON.stringify((OP.account(email) || {}).services || []));
    // 저장은 서비스(카드)마다. _snap = 마지막으로 저장한 값 (없으면 아직 저장 전인 새 카드). 계정에는 저장된 카드의 _snap만 들어감
    var clone = function (o) { return JSON.parse(JSON.stringify(o, function (k, v) { return k === '_snap' ? undefined : v; })); };
    L.forEach(function (o) { o._snap = clone(o); });
    // 세부 항목까지 저장했는지 (입력 요청 기준과 같음: 서비스만 있고 세부 항목이 없으면 미입력. '기타'처럼 세부 항목이 없는 서비스는 제외)
    // 저장: 서비스·수행 상태는 항상 필수. 세부 항목은 카드별로 — 입력을 시작한 카드는 필수 항목을 모두 채워야 하고, 손대지 않은 카드는 '세부 항목 미입력'으로 저장
    var hasDetail = function (o) { return Object.keys(o.f || {}).some(function (k) { return [].concat(o.f[k] || []).filter(Boolean).length; }); };
    var filled = function (A) { return A.length && A.every(function (o) { return !SPEC[o.svc] || hasDetail(o); }); };
    var uid = 0, saved = filled(L);
    // 바뀐 게 있는지 (저장 버튼 활성화): 저장된 카드는 마지막 저장값과 비교, 새 카드는 서비스를 고르면 활성
    var norm = function (o) {
      var keep = function (m) { var r = {}; Object.keys(m || {}).sort().forEach(function (k) { var v = m[k]; if (Array.isArray(v) ? v.filter(Boolean).length : v) r[k] = Array.isArray(v) ? v.filter(Boolean).slice().sort() : v; }); return r; };
      return JSON.stringify([o.svc || '', o.st || '', o.from || '', o.to || '', keep(o.f), keep(o.x)]);
    };
    var dirty = function (o) { return o._snap ? norm(o) !== norm(o._snap) : !!o.svc; };
    function syncSave(read) { if (read) pull(); [].forEach.call(IT.querySelectorAll('.item'), function (el) { var b = el.querySelector('[data-save]'); if (b) b.disabled = !dirty(L[+el.dataset.i]); }); }
    function persist() { var arr = L.filter(function (o) { return o._snap; }).map(function (o) { return o._snap; }); OP.saveAccount(email, { services: arr }); saved = filled(arr); }
    // 서비스는 1개 이상 필수 (회원가입과 같음) → '등록된 서비스 없음' 화면은 없음. 서비스가 비어 있으면(기존 회원 이관 등) 빈 카드 1개로 시작
    var blank = !L.length; if (blank) L.push({ svc: '', st: '', from: '', to: '', f: {}, x: {} });
    // 펼친 서비스 (저장하지 않는 화면 상태). 처음엔 모두 접어서 서비스 이름·요약만 보임 (가입·이관 때 서비스는 이미 선택됨). 빈 카드만 펼침
    var OPEN = new Set(blank ? L : []);

    function chips(name, list, cur) {
      return '<div class="opts">' + list.map(function (v) { return '<label><input type="radio" name="' + name + '" value="' + esc(v) + '"' + (v === cur ? ' checked' : '') + '>' + esc(v) + '</label>'; }).join('') + '</div>';
    }
    var val = function (o, id) { return MAP[id] ? o[MAP[id]] : (o.f || {})[id]; };
    var shown = function (o, fd) { if (!fd.when) return true; var v = [].concat(val(o, fd.when.field) || []); return fd.when.values.some(function (w) { return v.indexOf(w) > -1; }); };
    var row = function (label, req, body, k) { return '<div class="field"' + (k ? ' data-fd="' + k + '"' : '') + '><div class="flabel">' + label + (req ? '<span class="req">*</span>' : '') + '</div><div class="fbody">' + body + '</div></div>'; };
    var daysRow = function (o, unit) {
      return row('표준 소요 기간', false, '<div class="days"><input class="inp day" data-k="from" inputmode="numeric" value="' + esc(o.from || '') + '" aria-label="최소 소요 영업일"><span>~</span><input class="inp day" data-k="to" inputmode="numeric" value="' + esc(o.to || '') + '" aria-label="최대 소요 영업일"><span>' + unit + '</span></div>' +
        '<p class="help">영업일 기준, 1~365 사이 숫자로 적어주세요. 모르면 비워 두세요(0일로 보지 않음). 최소가 최대보다 클 수 없습니다.</p>');
    };
    // v5 항목 하나 → 표 한 줄
    function fieldHTML(o, fd, n) {
      var id = fd.id, cur = val(o, id);
      if (id === 'days_max') return '';
      if (id === 'days_min') return daysRow(o, '영업일'); // 회원가입과 같은 단위
      if (id === 'execution_status') return row(fd.label, true, chips(n + '-st', fd.options, o.st) + (fd.help ? '<p class="help">' + esc(fd.help) + '</p>' : ''), id);
      if (fd.type === 'text') return row(fd.label, fd.required, '<textarea class="inp ta" data-text="' + id + '" rows="2" placeholder="예) Orbitrap Exploris 480">' + esc(cur || '') + '</textarea>' + (fd.help ? '<p class="help">' + esc(fd.help) + '</p>' : ''), id);
      var multi = fd.type === 'multi', on = [].concat(cur || []), opts = fd.options.concat(fd.other ? ['기타'] : []);
      var many = multi && fd.options.length > 8;
      var one = function (v) { return '<label><input type="' + (multi ? 'checkbox' : 'radio') + '" name="' + n + '-' + id + '" data-f="' + id + '" value="' + esc(v) + '"' + (on.indexOf(v) > -1 ? ' checked' : '') + '>' + esc(v) + '</label>'; };
      // groups가 있으면 큰 범주 제목 아래에 묶어서 (바이오의약품·ADC 분석 항목, 와이어프레임 v5 기준)
      var list = fd.groups ? fd.groups.map(function (g) { return '<p class="ogrp">' + esc(g[0]) + '</p>' + g[1].map(one).join(''); }).join('') + (fd.other ? one('기타') : '') : opts.map(one).join('');
      var body = '<div class="opts">' + (many ? '<label><input type="checkbox" data-all="' + id + '"' + (fd.options.every(function (v) { return on.indexOf(v) > -1; }) ? ' checked' : '') + '>전체</label>' : '') + list + '</div>' +
        (fd.other ? '<input class="inp etc" data-x="' + id + '" placeholder="기타 지원 내용을 구체적으로 적어주세요" value="' + esc((o.x || {})[id] || '') + '"' + (on.indexOf('기타') > -1 ? '' : ' hidden') + '>' : '') +
        (fd.help ? '<p class="help">' + esc(fd.help) + '</p>' : '');
      return row(esc(fd.label), fd.required, body, id);
    }
    function itemHTML(o, i) {
      var n = 'x' + (uid++), etc = SVC.indexOf(o.svc) < 0 && o.svc ? o.svc : '';
      var sel = etc ? '기타' : o.svc, sp = SPEC[sel];
      var same = L.filter(function (x, j) { return j <= i && x.svc === o.svc && o.svc; }).length, dup = o.svc && L.filter(function (x) { return x.svc === o.svc; }).length > 1;
      var open = OPEN.has(o), sum = summary(o);
      var h = '<div class="item' + (open ? '' : ' fold') + '" data-i="' + i + '"><div class="item-head"><button type="button" class="tg" data-tg aria-expanded="' + open + '"><img src="assets/find/ic-caret-down.svg" alt=""><b>서비스 ' + (i + 1) + (o.svc ? ' · ' + esc(o.svc) : '') + (dup ? ' · 수행 조건 ' + same : '') + '</b>' + (!o._snap ? '<span class="op-vchip">저장 전</span>' : o.svc && SPEC[o.svc] && !hasDetail(o) ? '<span class="op-vchip">세부 항목 미입력</span>' : '') + '</button><span class="acts">' + (o.svc ? '<button type="button" class="tbtn xs" data-copy>복사</button>' : '') + '<button type="button" class="tbtn xs" data-del>삭제</button></span></div>' +
        (open ? '' : '<div class="sum" data-tg>' + sum + '</div>') +
        '<div class="tbl"' + (open ? '' : ' hidden') + '>' + row('서비스', true, chips(n + '-svc', SVC, sel) + '<input class="inp etc" data-k="etc" placeholder="서비스명 직접 입력" value="' + esc(etc) + '"' + (sel === '기타' ? '' : ' hidden') + '>');
      if (sp) {
        var sec = '';
        sp.fields.forEach(function (fd) {
          if (!shown(o, fd)) return;
          var html = fieldHTML(o, fd, n); if (!html) return;
          if (fd.section && fd.section !== sec) { sec = fd.section; h += '<div class="sec">' + esc(sec) + '</div>'; }
          h += html;
        });
      } else if (sel) {
        h += row('수행 상태', true, chips(n + '-st', ST, o.st), 'execution_status') + daysRow(o, '영업일');
      }
      return h + '<div class="item-act"><button type="button" class="btn primary" data-save>저장</button></div></div></div>';
    }
    var summary = OP.svcSummary;
    function draw() {
      var fa = FA; fa.hidden = L.length < 2; fa.textContent = L.some(function (o) { return !OPEN.has(o); }) ? '모두 펼치기' : '모두 접기';
      ASK.hidden = true; // 입력 요청 기능 없앰 (2026-12-11) // 컨설턴트 요청을 받았고 아직 세부 항목을 채우지 않은 서비스가 있을 때
      CNT.textContent = L.length ? L.length : '';
      IT.innerHTML = L.map(itemHTML).join('');
      syncSave(); applyLock();
    }
    // 잠금 (2026-12-10): 파트너 인증 검토 중에는 보기만 (펼치기·접기만 됨). 검토가 끝나면 다시 수정 가능
    var locked = !!opt.lock;
    function applyLock() { root.classList.toggle('se-lock', locked); [].forEach.call(IT.querySelectorAll('input, textarea, select'), function (el) { el.disabled = locked; }); ADD.hidden = locked; }
    // 화면 입력값 → L
    function pull() {
      [].forEach.call(IT.querySelectorAll('.item'), function (el) {
        var o = L[+el.dataset.i], s = el.querySelector('input[name$="-svc"]:checked'), t = el.querySelector('input[name$="-st"]:checked');
        var svc = s ? (s.value === '기타' ? (el.querySelector('[data-k=etc]').value.trim() || '기타') : s.value) : '';
        if (svc !== o.svc && o.svc) { o.f = {}; o.x = {}; } // 서비스를 바꾸면 세부 항목은 새로
        o.svc = svc; o.st = t ? t.value : o.st || '';
        var fr = el.querySelector('[data-k=from]'), to = el.querySelector('[data-k=to]'); if (fr) { o.from = fr.value; o.to = to.value; }
        o.f = o.f || {}; o.x = o.x || {};
        var seen = {};
        [].forEach.call(el.querySelectorAll('[data-f]'), function (i) { var id = i.dataset.f; if (!seen[id]) { seen[id] = 1; o.f[id] = i.type === 'radio' ? '' : []; } if (i.checked) { if (i.type === 'radio') o.f[id] = i.value; else o.f[id].push(i.value); } });
        [].forEach.call(el.querySelectorAll('[data-x]'), function (i) { o.x[i.dataset.x] = i.value.trim(); });
        [].forEach.call(el.querySelectorAll('[data-text]'), function (i) { o.f[i.dataset.text] = i.value.trim(); });
      });
    }
    var DEP = {}; Object.keys(SPEC).forEach(function (k) { SPEC[k].fields.forEach(function (fd) { if (fd.when) DEP[fd.when.field] = 1; }); }); // 다른 항목 표시를 바꾸는 항목
    draw();
    IT.addEventListener('change', function (e) {
      var t = e.target;
      if (/-svc$/.test(t.name || '')) { // 서비스 선택 → 그 서비스 항목 펼침
        // 세부 항목을 입력한 뒤 다른 서비스로 바꾸면 확인 모달 (바꾸면 세부 항목 초기화). 입력한 게 없으면 바로 바꿈
        var it = t.closest('.item'), o = L[+it.dataset.i], old = o.svc ? (SVC.indexOf(o.svc) < 0 ? '기타' : o.svc) : '';
        var typed = it.querySelector('input[data-f]:checked') || [].some.call(it.querySelectorAll('[data-text], [data-x]'), function (i) { return i.value.trim(); });
        if (old && t.value !== old && typed) {
          var back = it.querySelector('input[name$="-svc"][value="' + old + '"]'); if (back) back.checked = true;
          OP.my.confirm('서비스를 변경할까요?', '입력한 세부 항목이 모두 초기화됩니다.', '변경', function () { t.checked = true; pull(); draw(); });
          return;
        }
        pull(); draw(); return;
      }
      if (t.dataset.f && DEP[t.dataset.f]) { pull(); draw(); return; } // 조건부 항목 다시 그림
      if (t.dataset.all) { [].forEach.call(t.closest('.opts').querySelectorAll('input[data-f]:not([value="기타"])'), function (i) { i.checked = t.checked; }); } // '전체' = 기타 뺀 모든 항목
      else if (t.dataset.f && t.type === 'checkbox') { var ab = t.closest('.opts').querySelector('[data-all]'); if (ab) ab.checked = ![].some.call(t.closest('.opts').querySelectorAll('input[data-f]:not([value="기타"])'), function (i) { return !i.checked; }); }
      if (t.dataset.f && t.value === '기타') { var x = t.closest('.fbody').querySelector('[data-x]'); if (x) { x.hidden = !t.checked; if (t.checked) x.focus(); } }
      var f = t.closest('.field'); if (f && f.classList.contains('err')) { f.classList.remove('err'); var em = f.querySelector('.se-emsg'); if (em) em.remove(); }
      syncSave(true);
    });
    IT.addEventListener('input', function (e) { if (e.target.classList.contains('day')) { var v = e.target.value.replace(/\D/g, '').slice(0, 3); e.target.value = v && +v > 365 ? '365' : v; } if (/^(text|search|)$/.test(e.target.type || '') || e.target.tagName === 'TEXTAREA') syncSave(true); }); // 1~365 (회원가입과 같음). 글자 입력 칸만 여기서 저장 버튼 갱신 (라디오·체크박스는 change에서. input에서 pull하면 서비스 변경 모달이 안 뜸)
    IT.addEventListener('click', function (e) {
      var it = e.target.closest('.item'); if (!it) return;
      if (e.target.closest('[data-tg]')) { pull(); var o0 = L[+it.dataset.i]; if (OPEN.has(o0)) OPEN.delete(o0); else OPEN.add(o0); draw(); return; }
      var i = +it.dataset.i, name = function () { return '서비스 ' + (i + 1) + (L[i].svc ? ' · ' + L[i].svc : ''); };
      // 복사: 같은 서비스의 다른 수행 조건을 만들 때 (예: 시료만 다름) 바로 아래에 같은 값으로 추가
      if (e.target.closest('[data-copy]')) {
        pull(); var cp = clone(L[i]); L.splice(i + 1, 0, cp); OPEN.add(cp); draw(); // 복사한 카드는 [저장]을 눌러야 등록
        var nx = IT.querySelector('.item[data-i="' + (i + 1) + '"]'); nx.scrollIntoView({ behavior: 'smooth', block: 'start' });
        OP.toast("'" + name() + "' 항목을 복사했습니다. 다른 조건만 고친 뒤 [저장]을 눌러 주세요.");
        return;
      }
      if (e.target.closest('[data-del]')) {
        pull();
        var o = L[i];
        if (o._snap && L.filter(function (x) { return x._snap; }).length === 1) { OP.toast('분석 서비스는 1개 이상 등록해야 합니다. 다른 서비스를 먼저 추가해 주세요.'); return; }
        if (!o._snap) { L.splice(i, 1); OPEN.delete(o); draw(); return; } // 저장 전 카드는 바로 지움
        var nm = name();
        OP.my.confirm("'" + nm + "' 항목을 삭제할까요?", '입력한 지원 항목이 함께 지워집니다.', '삭제', function () { L.splice(i, 1); OPEN.delete(o); persist(); draw(); OP.toast("'" + nm + "' 항목을 삭제했습니다."); }); // 삭제는 바로 반영
        return;
      }
      // 서비스마다 저장: 이 카드만 확인하고 저장. 다른 카드에서 고치던 내용은 그대로 (저장 안 됨)
      if (e.target.closest('[data-save]')) {
        pull(); var c = L[i], bad = check(c);
        if (bad) { showErr(bad); return; } // 토스트 없이 칸 아래 빨간 오류 문구
        var sp = SPEC[c.svc]; if (!sp) { c.f = {}; c.x = {}; } else sp.fields.forEach(function (fd) { if (!shown(c, fd)) { delete c.f[fd.id]; delete c.x[fd.id]; } }); // 숨겨진 조건부 항목 값은 저장하지 않음
        c._snap = clone(c); persist(); OPEN.delete(c); draw();
        OP.toast("'" + name() + "' 정보가 저장되었습니다.");
      }
    });
    FA.addEventListener('click', function () { pull(); var any = L.some(function (o) { return !OPEN.has(o); }); L.forEach(function (o) { if (any) OPEN.add(o); else OPEN.delete(o); }); draw(); });
    ADD.addEventListener('click', function () { pull(); var nw = { svc: '', st: '', from: '', to: '', f: {}, x: {} }; L.push(nw); OPEN.add(nw); draw(); var all = IT.querySelectorAll('.item'); all[all.length - 1].scrollIntoView({ behavior: 'smooth', block: 'center' }); });

    // 저장: 보이는 필수 항목 · 기타 상세 · 소요일 확인. 체크하지 않은 값은 '미지원'으로 저장된 것으로 봄 (v5 기준)
    // 저장 확인 (2026-12-11): 빠진 항목마다 아래에 빨간 오류 문구(공통 '필수 입력 항목입니다.'), 화면 위쪽 첫 오류로 이동. 필수(*) 항목은 늘 확인
    function clearErr(scope) { (scope || IT).querySelectorAll('.field.err').forEach(function (f) { f.classList.remove('err'); var m = f.querySelector('.se-emsg'); if (m) m.remove(); }); }
    function check(only) {
      clearErr();
      var all = [];
      L.forEach(function (o, i) {
        if (only && o !== only) return;
        var el = IT.querySelector('.item[data-i="' + i + '"]'), REQ = '필수 입력 항목입니다.', ETC = '기타 내용을 입력해 주세요.';
        var mark = function (id, msg) { all.push({ o: o, msg: msg, el: (id ? el.querySelector('[data-fd="' + id + '"]') : el.querySelector('.field')) || el }); };
        if (!o.svc) return mark('', REQ);
        if (!o.st) mark('execution_status', REQ);
        if ([o.from, o.to].some(function (v) { return v && (+v < 1 || +v > 365); })) mark('days_min', '1~365 영업일로 입력해 주세요.');
        else if (o.from && o.to && +o.from > +o.to) mark('days_min', '최소 소요 일수가 최대보다 깁니다.');
        var sp = SPEC[o.svc]; if (!sp) return;
        sp.fields.forEach(function (fd) {
          if (MAP[fd.id] || fd.type === 'text' || fd.type === 'number' || !shown(o, fd)) return;
          var v = [].concat(o.f[fd.id] || []).filter(Boolean);
          if (fd.required && !v.length) return mark(fd.id, REQ);
          if (v.indexOf('기타') > -1 && !(o.x[fd.id] || '')) return mark(fd.id, ETC);
        });
      });
      all.sort(function (p, q) { return p.el === q.el ? 0 : (p.el.compareDocumentPosition(q.el) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1); });
      return all.length ? all : null;
    }
    function showErr(list) {
      list.forEach(function (b) { if (!b.el.classList.contains('field')) return; b.el.classList.add('err'); var body = b.el.querySelector('.fbody') || b.el; var m = document.createElement('p'); m.className = 'se-emsg'; m.textContent = b.msg; body.appendChild(m); });
      list[0].el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
      // 저장하지 않은 입력이 있는 채로 다른 페이지로 가면 확인 모달 (프로젝트 의뢰 작성과 같은 문구). 새로고침·창 닫기는 브라우저 기본 경고
    var leaving = false, anyDirty = function () { pull(); return L.some(dirty); };
    document.addEventListener('click', function (e) {
      var a = e.target.closest('a[href]'); if (!a || leaving || e.defaultPrevented) return;
      var h = a.getAttribute('href'); if (!h || h.charAt(0) === '#' || a.target === '_blank' || /^(mailto|tel|javascript):/.test(h)) return;
      if (!anyDirty()) return;
      e.preventDefault();
      OP.my.confirm('작성을 취소하시겠습니까?', '지금 나가면 저장되지 않은 내용이 사라집니다.', '나가기', function () { leaving = true; location.href = a.href; });
    }, true);
    window.addEventListener('beforeunload', function (e) { if (!leaving && anyDirty()) { e.preventDefault(); e.returnValue = ''; } });
    // done: 저장된 서비스 중 필수 항목까지 다 채운 서비스가 1개 이상인지 (파트너 인증 제출 조건, 2026-12-10)
    return { lock: function (on) { locked = !!on; draw(); }, dirty: function () { return !locked && anyDirty(); }, done: function () { return L.some(function (o) { return o._snap && (!SPEC[o._snap.svc] || hasDetail(o._snap)); }); } };
  };
})();
