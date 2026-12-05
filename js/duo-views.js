/* 화면: 각 탭의 HTML 문자열을 만듭니다. 사용자 입력은 모두 D.h 로 이스케이프합니다. */
(function () {
  'use strict';
  var D = window.Duo, h = D.h, won = D.won, num = D.num;
  var ui = D.ui = { tab: 'home', ch: 'all', st: 'all', weekShift: 0, month: D.today().slice(0, 7) };

  function btn(label, cls, act, kind, id, v) {
    return '<button type="button" class="btn tiny ' + cls + '" data-act="' + act + '"' + (kind ? ' data-kind="' + kind + '"' : '') +
      (id ? ' data-id="' + h(id) + '"' : '') + (v != null ? ' data-v="' + h(v) + '"' : '') + '>' + label + '</button>';
  }
  function editDel(kind, id, name) {
    return '<span class="item-acts">' + btn('수정', 'ghost', 'edit', kind, id) + btn('삭제', 'danger', 'del', kind, id) + '</span>';
  }
  function empty(msg, kind, label) {
    return '<div class="empty"><p>' + msg + '</p>' + btn(label || '추가하기', '', 'add', kind) + '</div>';
  }
  function exTag(it) { return it.ex ? ' <span class="tag">예시</span>' : ''; }
  function shortDate(d) { return Number(d.slice(5, 7)) + '/' + Number(d.slice(8)); }
  function pct(n, d) { return d > 0 ? Math.max(0, Math.min(100, n / d * 100)) : 0; }
  function sectionHead(title, addBtn) { return '<div class="row head"><h2>' + title + '</h2>' + (addBtn || '') + '</div>'; }

  function ring(p) {
    var r = 52, c = 2 * Math.PI * r, off = c * (1 - Math.max(0, Math.min(1, p)));
    return '<svg class="ring" viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="' + r + '" fill="none" stroke="rgba(255,255,255,.35)" stroke-width="12"/><circle cx="60" cy="60" r="' + r + '" fill="none" stroke="#fff" stroke-width="12" stroke-linecap="round" stroke-dasharray="' + c.toFixed(1) + '" stroke-dashoffset="' + off.toFixed(1) + '" transform="rotate(-90 60 60)"/><text x="60" y="68" text-anchor="middle" font-size="26" font-weight="800" fill="#fff" font-family="Jua,Nunito,sans-serif">' + Math.round(p*100) + '%</text></svg>';
  }
  function bar(p, cls, label) {
    return '<div class="bar ' + (cls || '') + '" role="progressbar" aria-label="' + h(label || '진행률') + '" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + Math.round(p) + '"><i style="width:' + p.toFixed(1) + '%"></i></div>';
  }

  /* ---------- 홈 ---------- */
  function home() {
    var s = D.state, st = D.streak(), up = D.weekUploads(), goal = s.weekGoal;
    var month = D.today().slice(0, 7), rev = D.monthRevenue(month), mg = D.goalFor(month);
    var next = D.nextClass();
    var left = next ? D.daysBetween(D.today(), next.date) : 0;
    var xpIn = s.xp % 100;
    var quests = s.quests.map(function (q) {
      return '<div class="qrow' + (q.done ? ' done' : '') + '"><label class="quest"><input type="checkbox" data-chg="quest" data-id="' + h(q.id) + '"' + (q.done ? ' checked' : '') + '><span>' + h(q.text) + exTag(q) + '</span></label>' +
        editDel('quest', q.id) + '</div>';
    }).join('');
    var doneN = s.quests.filter(function (q) { return q.done; }).length;
    return '<section class="hero"><div>' + ring(Math.min(1, up / goal)) + '</div><div><span class="level">Lv.' + D.level() + '</span><h1>안녕하세요, 진희님</h1><p class="flame">🔥 연속 ' + st + '일</p><p>이번 주 쇼츠 ' + up + '/' + goal + ' · 경험치 ' + num(s.xp) + ' XP</p>' +
      '<div class="bar xp" role="progressbar" aria-label="다음 레벨까지" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + xpIn + '"><i style="width:' + Math.max(6, xpIn) + '%"></i></div><p class="hint">퀘스트 하나를 끝내면 +' + D.XP_PER_QUEST + ' XP, 퀘스트나 업로드를 한 날이 이어지면 연속 일수가 올라가요.</p></div></section>' +
      '<div class="grid2"><section class="card"><h2>이번 주 목표</h2><div class="stat">' + up + '<small>/' + goal + '</small></div>' + bar(pct(up, goal), '', '이번 주 쇼츠 진행률') +
      '<p class="muted">스킵금지템 공개 영상과 직접 적은 업로드 일정 기준</p><label class="fld inline"><span>주간 목표(개)</span><input data-chg="weekGoal" type="number" inputmode="numeric" min="1" max="99" value="' + goal + '"></label></section>' +
      '<section class="card"><h2>이번 달 수익</h2><div class="stat">' + won(rev) + '</div>' + bar(pct(rev, mg), 'orange', '월 수익 목표 진행률') + '<p class="muted">목표 ' + won(mg) + (mg ? ' · ' + Math.round(pct(rev, mg)) + '%' : '') + '</p></section>' +
      '<section class="card"><h2>다음 수업</h2>' + (next ? '<div class="stat">' + (left > 0 ? left + '일 뒤' : left === 0 ? '오늘' : '지남') + '</div><p>' + h(next.week) + ' ' + h(next.date) + '</p><p class="muted">' + h(next.title) + ' · ' + h(s.classInfo.when) + '</p>' : '<p class="muted">예정된 수업이 없어요.</p>' + btn('회차 추가하기', '', 'add', 'session')) + '</section>' +
      '<section class="card"><div class="row head"><h2>오늘의 퀘스트</h2>' + btn('+ 퀘스트', '', 'add', 'quest') + '</div>' +
      (quests || empty('아직 퀘스트가 없어요. 오늘 할 일을 하나 적어 볼까요?', 'quest')) +
      '<form class="fields" data-form="quick-quest"><input name="text" maxlength="80" required placeholder="빠르게 추가 (예: 대본 쓰기)" aria-label="퀘스트 내용"><button class="btn tiny" type="submit">추가</button></form>' +
      (doneN ? '<div class="fields">' + btn('완료한 퀘스트 정리 (' + doneN + ')', 'ghost', 'clear-done') + '</div>' : '') + '</section></div>';
  }

  /* ---------- 쇼츠 일정 ---------- */
  function schedule() {
    var s = D.state;
    var start = D.addDays(D.mondayOf(D.today()), ui.weekShift * 7);
    var names = ['월', '화', '수', '목', '금', '토', '일'];
    var days = [];
    for (var i = 0; i < 7; i++) days.push(D.addDays(start, i));
    var items = s.schedule.filter(function (it) {
      return (ui.ch === 'all' || it.channel === ui.ch) && (ui.st === 'all' || it.status === ui.st);
    });
    var real = (ui.ch === 'all' || ui.ch === 'skip') && (ui.st === 'all' || ui.st === 'up') ? D.videos.map(function (v) {
      var d = new Date(v.published);
      return isNaN(d.getTime()) ? null : { channel: 'skip', title: v.title, date: D.kstDate(d), status: 'up' };
    }).filter(Boolean) : [];
    var cal = items.concat(real);
    var grid = days.map(function (date, idx) {
      var bits = cal.filter(function (it) { return it.date === date; }).map(function (it) {
        return '<span class="pill ' + h(it.status) + '">' + h(D.chName(it.channel)) + ' · ' + h(it.title) + '</span>';
      }).join('');
      return '<div class="day' + (date === D.today() ? ' today' : '') + '"><b>' + names[idx] + ' ' + Number(date.slice(8)) + '</b>' + bits + '</div>';
    }).join('');
    var chips = function (cur, act, pairs, allLabel) {
      return '<button type="button" class="chip' + (cur === 'all' ? ' on' : '') + '" data-act="' + act + '" data-v="all">' + allLabel + '</button>' + pairs.map(function (p) {
        return '<button type="button" class="chip' + (cur === p[0] ? ' on' : '') + '" data-act="' + act + '" data-v="' + p[0] + '">' + p[1] + '</button>';
      }).join('');
    };
    var sorted = items.slice().sort(function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : 0; });
    var t = D.today();
    var rows = sorted.map(function (it) {
      var seg = D.STATUS.map(function (p) {
        return '<button type="button" class="seg-b ' + p[0] + (it.status === p[0] ? ' on' : '') + '" data-act="status" data-id="' + h(it.id) + '" data-v="' + p[0] + '" aria-pressed="' + (it.status === p[0]) + '">' + p[1] + '</button>';
      }).join('');
      return '<div class="item' + (it.date < t && it.status === 'up' ? ' past' : '') + '"><div class="item-main"><b>' + h(it.date) + '</b> <span class="tag ch">' + h(D.chName(it.channel)) + '</span> ' + h(it.title) + exTag(it) +
        (it.memo ? '<div class="muted memo">' + h(it.memo) + '</div>' : '') + '</div><div class="seg" role="group" aria-label="상태 빠른 변경">' + seg + '</div>' + editDel('schedule', it.id) + '</div>';
    }).join('');
    var filtered = ui.ch !== 'all' || ui.st !== 'all';
    return '<section class="card">' + sectionHead('주간 달력', '<span class="item-acts">' + btn('이전 주', 'ghost', 'week', '', '', -1) + btn('다음 주', 'ghost', 'week', '', '', 1) + '</span>') +
      '<div class="chips" aria-label="채널 필터">' + chips(ui.ch, 'fch', D.CHANNELS.map(function (c) { return [c.id, c.name]; }), '전체 채널') + '</div>' +
      '<div class="chips" aria-label="상태 필터">' + chips(ui.st, 'fst', D.STATUS, '전체 상태') + '</div>' +
      '<p class="note">스킵금지템에 올라간 영상은 공개 RSS로 달력에 자동 표시됩니다. 셀럽고수·네이버 클립은 직접 적어 주세요. ' + h(D.note || '') + '</p><div class="week">' + grid + '</div></section>' +
      '<section class="card">' + sectionHead('일정 목록 <span class="muted">(날짜순)</span>', btn('+ 일정 추가', '', 'add', 'schedule')) +
      (rows || (filtered && s.schedule.length ? '<div class="empty"><p>이 조건에 맞는 일정이 없어요.</p>' + btn('필터 풀기', 'ghost', 'reset-filter') + '</div>' : empty('아직 일정이 없어요. 첫 쇼츠 일정을 잡아 볼까요?', 'schedule'))) + '</section>';
  }

  /* ---------- 수익 ---------- */
  function money() {
    var s = D.state, m = ui.month, total = D.monthRevenue(m), goal = D.goalFor(m);
    var months = [];
    for (var i = 5; i >= 0; i--) months.push(D.monthShift(m, -i));
    var sums = months.map(D.monthRevenue);
    var max = Math.max.apply(null, sums.concat([1]));
    var chart = months.map(function (mm, i) {
      return '<div class="col' + (mm === m ? ' cur' : '') + '"><i style="height:' + Math.max(6, sums[i] / max * 110) + 'px"></i><span class="muted">' + Number(mm.slice(5)) + '월</span><b>' + (sums[i] >= 10000 ? num(sums[i] / 10000) + '만' : num(sums[i])) + '</b></div>';
    }).join('');
    var bySrc = D.sourceTotals(m), all = D.sourceTotals('');
    var srcNames = Object.keys(all).sort(function (a, b) { return (bySrc[b] || 0) - (bySrc[a] || 0) || all[b] - all[a]; });
    var srcRows = srcNames.map(function (n) {
      return '<div class="srow"><span class="sname">' + h(n) + '</span><span class="sbar">' + bar(pct(bySrc[n] || 0, total), '', n) + '</span><span class="sval">' + won(bySrc[n] || 0) + '<small class="muted"> / 전체 ' + won(all[n]) + '</small></span></div>';
    }).join('');
    var monthRows = D.monthTotals().map(function (p) {
      return '<button type="button" class="mrow' + (p[0] === m ? ' on' : '') + '" data-act="month-set" data-v="' + h(p[0]) + '"><span>' + h(p[0]) + '</span><b>' + won(p[1]) + '</b></button>';
    }).join('');
    var rows = s.revenue.filter(function (r) { return r.date.slice(0, 7) === m; }).sort(function (a, b) { return a.date < b.date ? 1 : a.date > b.date ? -1 : 0; }).map(function (r) {
      return '<div class="item"><div class="item-main"><b>' + h(r.date) + '</b> <span class="tag ch">' + h(r.source) + '</span> <strong>' + won(r.amount) + '</strong>' + exTag(r) +
        (r.memo ? '<div class="muted memo">' + h(r.memo) + '</div>' : '') + '</div>' + editDel('revenue', r.id) + '</div>';
    }).join('');
    return '<section class="card">' + sectionHead(h(m) + ' 수익', '<span class="item-acts">' + btn('이전 달', 'ghost', 'month', '', '', -1) + btn('다음 달', 'ghost', 'month', '', '', 1) + '</span>') +
      '<div class="stat">' + won(total) + '</div>' + bar(pct(total, goal), 'orange', '월 목표 진행률') +
      '<p class="muted">목표 ' + won(goal) + (goal ? ' · 진행률 ' + Math.round(pct(total, goal)) + '%' : ' · 목표를 정해 보세요') + (total >= goal && goal > 0 ? ' 🎉 달성!' : '') + '</p>' +
      '<label class="fld inline"><span>' + h(m) + ' 목표 금액(원)</span><input data-chg="monthGoal" type="number" inputmode="numeric" min="0" step="10000" value="' + goal + '"></label></section>' +
      '<section class="card"><h2>월별 합계</h2><div class="chart">' + chart + '</div>' + (monthRows ? '<div class="mlist">' + monthRows + '</div>' : '') + '</section>' +
      '<section class="card"><h2>출처별 합계 <span class="muted">(' + h(m) + ' / 전체)</span></h2>' + (srcRows || '<p class="muted">수익을 적으면 출처별로 모아 보여 드려요.</p>') + '</section>' +
      '<section class="card">' + sectionHead(h(m) + ' 내역', btn('+ 수익 추가', '', 'add', 'revenue')) +
      (rows || empty('이 달에는 적은 수익이 없어요. 들어온 수익을 기록해 볼까요?', 'revenue')) +
      '<p class="muted">금액은 이 브라우저에만 저장돼요. 계좌번호는 적지 마세요.</p></section>';
  }

  /* ---------- 숏지니 교육 ---------- */
  function classView() {
    var s = D.state, info = s.classInfo, sessions = s.sessions;
    var counted = s.students.filter(function (u) { return u.pay !== 'refund'; });
    var paid = s.students.filter(function (u) { return u.pay === 'paid'; }).length;
    var head = '<section class="card">' + sectionHead(h(info.title), btn('수정', 'ghost', 'edit', 'class')) +
      '<p>🕗 ' + h(info.when) + '</p><p>📍 ' + h(info.place) + '</p><p>💳 수강료 ' + won(info.fee) + '</p><p class="muted">결제완료 ' + paid + '/' + counted.length + '명 · 예상 수강료 합계 ' + won(paid * info.fee) + '</p>' + bar(pct(paid, counted.length), '', '결제 진행률') + '</section>';
    var cards = sessions.map(function (x) {
      var items = s.curriculum[x.id] || [];
      var done = items.filter(function (c) { return c.done; }).length;
      var list = items.map(function (c) {
        return '<div class="qrow' + (c.done ? ' done' : '') + '"><label class="quest"><input type="checkbox" data-chg="citem" data-sid="' + h(x.id) + '" data-id="' + h(c.id) + '"' + (c.done ? ' checked' : '') + '><span>' + h(c.text) + '</span></label>' +
          '<span class="item-acts">' + btn('수정', 'ghost', 'edit', 'citem', x.id + '|' + c.id) + btn('삭제', 'danger', 'del', 'citem', x.id + '|' + c.id) + '</span></div>';
      }).join('');
      return '<article class="card">' + sectionHead(h(x.week || '회차') + ' · ' + h(x.date), editDel('session', x.id)) +
        '<p><b>' + h(x.title) + '</b></p><p class="muted">' + h(x.time) + (x.place ? ' · ' + h(x.place) : '') + '</p>' + (x.memo ? '<p class="memo">' + h(x.memo) + '</p>' : '') +
        '<h3>커리큘럼 체크리스트 <span class="muted">' + done + '/' + items.length + '</span></h3>' + (list || '<p class="muted">항목이 없어요. 아래에서 추가해 보세요.</p>') +
        '<form class="fields" data-form="citem" data-sid="' + h(x.id) + '"><input name="text" maxlength="120" required placeholder="항목 추가 (예: 대본 초안 점검)" aria-label="커리큘럼 항목"><button class="btn tiny" type="submit">추가</button></form></article>';
    }).join('');
    var sess = '<section class="card">' + sectionHead('교육 회차', btn('+ 회차 추가', '', 'add', 'session')) +
      (sessions.length ? '<p class="muted">회차를 고치거나 추가하면 아래 출석·과제 표에 바로 반영돼요.</p>' : empty('아직 회차가 없어요. 첫 수업 날짜를 정해 볼까요?', 'session')) + '</section>';
    var stuCards = s.students.map(function (u) {
      var p = D.progress(u);
      var grid = sessions.map(function (x) {
        var a = u.attendance[x.id] || '';
        return '<div class="cell"><b>' + h(x.week || shortDate(x.date)) + ' <span class="muted">' + shortDate(x.date) + '</span></b>' +
          '<select data-chg="att" data-id="' + h(u.id) + '" data-sid="' + h(x.id) + '" aria-label="' + h(u.name) + ' ' + h(shortDate(x.date)) + ' 출석">' + D.ATT.map(function (o) { return '<option value="' + o[0] + '"' + (a === o[0] ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select>' +
          '<label class="quest"><input type="checkbox" data-chg="hw" data-id="' + h(u.id) + '" data-sid="' + h(x.id) + '"' + (u.homework[x.id] ? ' checked' : '') + ' aria-label="' + h(u.name) + ' ' + h(shortDate(x.date)) + ' 과제 제출">과제 제출</label></div>';
      }).join('');
      return '<div class="stu"><div class="row head"><strong>' + h(u.name) + '</strong>' + exTag(u) + '<select class="pay ' + h(u.pay) + '" data-chg="pay" data-id="' + h(u.id) + '" aria-label="' + h(u.name) + ' 결제 상태">' +
        D.PAY.map(function (o) { return '<option value="' + o[0] + '"' + (u.pay === o[0] ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select></div>' +
        (u.contact ? '<p class="muted">📞 ' + h(u.contact) + '</p>' : '') + (u.note ? '<p class="memo">📝 ' + h(u.note) + '</p>' : '') +
        '<p class="muted">진행률 ' + p + '%' + (u.progress !== null ? ' (직접 입력)' : ' (출석·과제로 자동 계산)') + '</p>' + bar(p, '', u.name + ' 진행률') +
        (sessions.length ? '<div class="cells">' + grid + '</div>' : '') + editDel('student', u.id) + '</div>';
    }).join('');
    var stu = '<section class="card">' + sectionHead('수강생 ' + s.students.length + '명', btn('+ 수강생', '', 'add', 'student')) +
      (stuCards || empty('아직 수강생이 없어요. 첫 수강생을 추가해 볼까요?', 'student')) +
      '<p class="muted">이름·연락처는 이 브라우저에서만 입력하고 저장돼요(코드에는 없어요). 백업 파일에는 들어가니 보관에 주의하세요. 계좌번호는 적지 마세요.</p></section>';
    var fu = s.followups.slice().sort(function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : 0; }).map(function (f) {
      return '<div class="qrow' + (f.done ? ' done' : '') + '"><label class="quest"><input type="checkbox" data-chg="followup" data-id="' + h(f.id) + '"' + (f.done ? ' checked' : '') + '><span>' + h(f.date) + ' ' + h(f.title) + '</span></label>' + editDel('followup', f.id) + '</div>';
    }).join('');
    var follow = '<section class="card">' + sectionHead('2개월 사후관리', btn('+ 추가', '', 'add', 'followup')) +
      '<p class="muted">' + h(info.followStart) + ' ~ ' + h(info.followEnd) + ' · 줌 + 카카오톡</p><p class="muted">' + h(info.followNote) + '</p>' +
      (fu || empty('사후관리 일정이 없어요.', 'followup')) + '</section>';
    return head + sess + cards + stu + follow;
  }

  D.views = { home: home, schedule: schedule, money: money, class: classView };
})();
