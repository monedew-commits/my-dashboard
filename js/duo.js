(function () {
  var KEY = 'jinhee-duo:v1';
  var CFG = window.DASHBOARD_CONFIG;
  var SOURCES = ['유튜브 쇼핑 제휴', '쿠팡파트너스', '애드센스', '네이버 클립', '숏지니 수강료', '기타'];
  var CHANNELS = [
    { id: 'skip', name: '스킵금지템', real: true },
    { id: 'celeb', name: '셀럽고수', real: false },
    { id: 'naver', name: '네이버클립', real: false }
  ];
  var STATUS = { plan: '기획', film: '촬영', edit: '편집', up: '업로드' };
  var state = null;
  var data = { videos: [], verified: false, note: '' };
  var tab = 'home';
  var schFilter = 'all';
  var weekShift = 0;

  function h(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function num(n) { return Math.round(Number(n) || 0).toLocaleString('ko-KR'); }
  function won(n) { return num(n) + '원'; }
  function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 5); }
  function toast(msg) {
    var t = document.getElementById('toast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { t.classList.remove('show'); }, 1800);
  }
  function kstDate(d) {
    return new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Seoul', year: 'numeric', month: '2-digit', day: '2-digit' }).format(d);
  }
  function today() { return kstDate(new Date()); }
  function addDays(dateStr, n) {
    var d = new Date(dateStr + 'T12:00:00+09:00');
    d.setDate(d.getDate() + n);
    return kstDate(d);
  }
  function mondayOf(dateStr) {
    var d = new Date(dateStr + 'T12:00:00+09:00');
    var wd = new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Seoul', weekday: 'short' }).format(d);
    var map = { Mon: 0, Tue: 1, Wed: 2, Thu: 3, Fri: 4, Sat: 5, Sun: 6 };
    return addDays(dateStr, -(map[wd] || 0));
  }
  function daysBetween(a, b) {
    return Math.round((new Date(b + 'T00:00:00+09:00') - new Date(a + 'T00:00:00+09:00')) / 86400000);
  }
  function persist() {
    try { localStorage.setItem(KEY, JSON.stringify(state)); }
    catch (e) { toast('저장 공간이 부족해요'); }
  }
  function seed() {
    var t = today();
    return {
      examplesCleared: false,
      weekGoal: 5,
      monthGoal: 500000,
      quests: [
        { id: 'ex-q1', text: '오늘 쇼츠 1개 올리기 (예시 데이터)', done: false, ex: true },
        { id: 'ex-q2', text: '댓글 10개에 답하기 (예시 데이터)', done: true, ex: true },
        { id: 'ex-q3', text: '내일 촬영 소품 챙기기 (예시 데이터)', done: false, ex: true }
      ],
      schedule: [
        { id: 'ex-s1', channel: 'skip', title: '핫팩 비교 촬영 (예시 데이터)', date: addDays(t, 1), status: 'film', ex: true },
        { id: 'ex-s2', channel: 'celeb', title: '김치찌개 맞대결 (예시 데이터)', date: addDays(t, 2), status: 'plan', ex: true },
        { id: 'ex-s3', channel: 'naver', title: '네이버 클립 예고 (예시 데이터)', date: addDays(t, 3), status: 'edit', ex: true }
      ],
      revenue: [
        { id: 'ex-r1', date: t.slice(0, 8) + '02', source: '유튜브 쇼핑 제휴', amount: 128000, memo: '예시 데이터', ex: true },
        { id: 'ex-r2', date: t.slice(0, 8) + '03', source: '쿠팡파트너스', amount: 45000, memo: '예시 데이터', ex: true },
        { id: 'ex-r3', date: t.slice(0, 8) + '04', source: '애드센스', amount: 22000, memo: '예시 데이터', ex: true },
        { id: 'ex-r4', date: t.slice(0, 8) + '01', source: '네이버 클립', amount: 18000, memo: '예시 데이터', ex: true },
        { id: 'ex-r5', date: t.slice(0, 8) + '05', source: '숏지니 수강료', amount: 350000, memo: '예시 데이터', ex: true }
      ],
      students: [
        { id: 'ex-u1', name: '김민지(예시)', paid: true, attendance: {}, assignments: {}, ex: true },
        { id: 'ex-u2', name: '이서연(예시)', paid: true, attendance: {}, assignments: {}, ex: true },
        { id: 'ex-u3', name: '박지후(예시)', paid: false, attendance: {}, assignments: {}, ex: true },
        { id: 'ex-u4', name: '최하늘(예시)', paid: true, attendance: {}, assignments: {}, ex: true },
        { id: 'ex-u5', name: '정우진(예시)', paid: false, attendance: {}, assignments: {}, ex: true },
        { id: 'ex-u6', name: '한소율(예시)', paid: true, attendance: {}, assignments: {}, ex: true }
      ],
      prep: {},
      topics: {},
      followups: (CFG.followSeed || []).map(function (date, i) {
        return { id: 'zoom-' + i, date: date, title: '줌 사후관리', done: false };
      })
    };
  }
  function ensure(s) {
    s.quests = s.quests || [];
    s.schedule = s.schedule || [];
    s.revenue = s.revenue || [];
    s.students = s.students || [];
    s.prep = s.prep || {};
    s.topics = s.topics || {};
    s.weekGoal = s.weekGoal || 5;
    s.monthGoal = s.monthGoal || 500000;
    if (!s.followups || !s.followups.length) {
      s.followups = (CFG.followSeed || []).map(function (date, i) {
        return { id: 'zoom-' + i, date: date, title: '줌 사후관리', done: false };
      });
    }
    (CFG.classInfo.sessions || []).forEach(function (ses) {
      if (!s.prep[ses.date]) {
        s.prep[ses.date] = (CFG.prepSeed[ses.date] || []).map(function (text, i) {
          return { id: ses.date + '-' + i, text: text, done: false };
        });
      }
    });
    return s;
  }
  function load() {
    try {
      var raw = JSON.parse(localStorage.getItem(KEY));
      state = raw && raw.quests ? ensure(raw) : ensure(seed());
    } catch (e) { state = ensure(seed()); }
    if (!state.examplesCleared) {
      var base = seed();
      ['quests', 'schedule', 'revenue', 'students'].forEach(function (key) {
        var have = {};
        state[key].forEach(function (item) { have[item.id] = 1; });
        base[key].forEach(function (item) { if (!have[item.id]) state[key].push(item); });
      });
    }
    persist();
  }
  function clearExamples() {
    if (!confirm('예시 데이터를 지울까요? 직접 적은 내용은 남아요.')) return;
    state.examplesCleared = true;
    ['quests', 'schedule', 'revenue', 'students'].forEach(function (key) {
      state[key] = state[key].filter(function (item) { return !item.ex; });
    });
    persist();
    toast('예시 데이터를 지웠어요');
    render();
  }
  function exportJson() {
    var blob = new Blob([JSON.stringify({ app: 'jinhee-dashboard', exportedAt: new Date().toISOString(), state: state }, null, 2)], { type: 'application/json' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'jinhee-dashboard.json';
    document.body.appendChild(a);
    a.click();
    a.remove();
    toast('백업 파일을 받았어요');
  }
  function importJson(file) {
    var reader = new FileReader();
    reader.onload = function () {
      try {
        var parsed = JSON.parse(reader.result);
        var next = parsed.state || parsed;
        if (!next || !next.quests) throw new Error('no');
        if (!confirm('이 브라우저의 기록을 파일 내용으로 바꿀까요?')) return;
        state = ensure(next);
        persist();
        toast('가져왔어요');
        render();
      } catch (e) { toast('백업 파일이 아니에요'); }
    };
    reader.readAsText(file);
  }

  function streak() {
    var days = {};
    data.videos.forEach(function (v) {
      if (v.published) days[kstDate(new Date(v.published))] = 1;
    });
    state.schedule.forEach(function (item) {
      if (item.channel === 'skip' && item.status === 'up' && item.date) days[item.date] = 1;
    });
    var list = Object.keys(days).sort();
    if (!list.length) return 0;
    var n = 1;
    for (var i = list.length - 1; i > 0; i--) {
      if (daysBetween(list[i - 1], list[i]) === 1) n += 1;
      else break;
    }
    return n;
  }
  function weekUploads() {
    var start = mondayOf(today());
    var end = addDays(start, 6);
    var n = 0;
    data.videos.forEach(function (v) {
      var d = kstDate(new Date(v.published));
      if (d >= start && d <= end) n += 1;
    });
    return n;
  }
  function monthRevenue(month) {
    return state.revenue.filter(function (r) { return (r.date || '').slice(0, 7) === month; })
      .reduce(function (s, r) { return s + (Number(r.amount) || 0); }, 0);
  }
  function nextClass() {
    var t = today();
    var sessions = CFG.classInfo.sessions;
    for (var i = 0; i < sessions.length; i++) if (sessions[i].date >= t) return sessions[i];
    var follow = (state.followups || []).filter(function (f) { return f.date >= t && !f.done; })[0];
    return follow ? { date: follow.date, week: '사후관리', title: follow.title, time: '20:00' } : sessions[sessions.length - 1];
  }
  function progress(st) {
    var sessions = CFG.classInfo.sessions;
    var score = 0;
    sessions.forEach(function (ses) {
      var att = (st.attendance || {})[ses.date];
      if (att === 'offline' || att === 'zoom') score += 1;
      var asg = ((st.assignments || {})[ses.date] || {}).status;
      if (asg === 'submitted' || asg === 'feedback') score += 1;
    });
    return Math.round(score / (sessions.length * 2) * 100);
  }
  function ring(pct) {
    var r = 52, c = 2 * Math.PI * r, off = c * (1 - Math.max(0, Math.min(1, pct)));
    return '<svg class="ring" viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="' + r + '" fill="none" stroke="rgba(255,255,255,.35)" stroke-width="12"/><circle cx="60" cy="60" r="' + r + '" fill="none" stroke="#fff" stroke-width="12" stroke-linecap="round" stroke-dasharray="' + c.toFixed(1) + '" stroke-dashoffset="' + off.toFixed(1) + '" transform="rotate(-90 60 60)"/></svg>';
  }

  function nav() {
    var items = [['home', '홈'], ['schedule', '쇼츠 일정'], ['money', '수익 내역'], ['class', '숏지니 교육']];
    document.getElementById('tabs').innerHTML = items.map(function (it) {
      return '<button type="button" class="tab' + (tab === it[0] ? ' on' : '') + '" data-tab="' + it[0] + '">' + it[1] + '</button>';
    }).join('');
  }
  function homeHtml() {
    var st = streak();
    var up = weekUploads();
    var goal = state.weekGoal || 5;
    var pct = Math.min(1, up / goal);
    var month = today().slice(0, 7);
    var rev = monthRevenue(month);
    var next = nextClass();
    var left = daysBetween(today(), next.date);
    var xp = up * 10 + state.quests.filter(function (q) { return q.done; }).length * 5;
    var quests = state.quests.map(function (q) {
      return '<label class="quest"><input type="checkbox" data-quest="' + h(q.id) + '"' + (q.done ? ' checked' : '') + '><span>' + h(q.text) + (q.ex ? ' <span class="tag">예시</span>' : '') + '</span></label>';
    }).join('');
    return '<section class="hero"><div>' + ring(pct) + '</div><div><span class="level">Lv.' + (1 + Math.floor(st / 2)) + '</span><h1>안녕하세요, 진희님</h1><p class="flame">🔥 연속 업로드 ' + st + '일</p><p>이번 주 쇼츠 ' + up + '/' + goal + ' · 경험치 ' + xp + ' XP</p></div></section>' +
      '<div class="grid2"><section class="card"><h2>이번 주 목표</h2><div class="stat">' + up + '<small>/' + goal + '</small></div><div class="bar"><i style="width:' + (pct * 100) + '%"></i></div><p class="muted">스킵금지템 공개 영상 기준 · 목표는 숫자로 고쳐요</p><input data-goal="week" type="number" min="1" max="30" value="' + goal + '" aria-label="이번 주 쇼츠 목표"></section>' +
      '<section class="card"><h2>이번 달 수익</h2><div class="stat">' + won(rev) + '</div><div class="bar orange"><i style="width:' + Math.min(100, rev / (state.monthGoal || 1) * 100) + '%"></i></div><p class="muted">목표 ' + won(state.monthGoal) + '</p></section>' +
      '<section class="card"><h2>다음 수업</h2><div class="stat">' + (left > 0 ? left + '일' : left === 0 ? '오늘' : '지남') + '</div><p>' + h(next.week) + ' ' + h(next.date) + '</p><p class="muted">' + h(next.title) + ' · ' + h(CFG.classInfo.when) + '</p></section>' +
      '<section class="card"><h2>오늘의 퀘스트</h2>' + (quests || '<p class="muted">퀘스트가 없어요.</p>') +
      '<form class="fields" data-form="quest"><input name="text" maxlength="60" required placeholder="퀘스트 추가" aria-label="퀘스트"><button class="btn tiny" type="submit">추가</button></form></section></div>';
  }
  function scheduleHtml() {
    var start = addDays(mondayOf(today()), weekShift * 7);
    var names = ['월', '화', '수', '목', '금', '토', '일'];
    var days = [];
    for (var i = 0; i < 7; i++) days.push(addDays(start, i));
    var items = state.schedule.filter(function (item) { return schFilter === 'all' || item.channel === schFilter; });
    var real = schFilter === 'all' || schFilter === 'skip' ? data.videos.map(function (v) {
      return { channel: 'skip', title: v.title, date: kstDate(new Date(v.published)), status: 'up', real: true, url: v.url };
    }) : [];
    var all = items.concat(real);
    var grid = days.map(function (date, idx) {
      var bits = all.filter(function (item) { return item.date === date; }).map(function (item) {
        var label = (item.real ? '' : '') + h(item.title);
        return '<span class="pill ' + h(item.status) + '">' + h(CHANNELS.filter(function (c) { return c.id === item.channel; })[0].name) + ' · ' + label + '</span>';
      }).join('');
      return '<div class="day' + (date === today() ? ' today' : '') + '"><b>' + names[idx] + ' ' + Number(date.slice(8)) + '</b>' + bits + '</div>';
    }).join('');
    var chips = '<button type="button" class="chip' + (schFilter === 'all' ? ' on' : '') + '" data-filter="all">전체</button>' + CHANNELS.map(function (c) {
      return '<button type="button" class="chip' + (schFilter === c.id ? ' on' : '') + '" data-filter="' + c.id + '">' + c.name + '</button>';
    }).join('');
    var list = items.slice().sort(function (a, b) { return a.date < b.date ? 1 : -1; }).slice(0, 12).map(function (item) {
      return '<div class="row"><span><b>' + h(item.date) + '</b> ' + h(item.title) + ' <span class="muted">' + h(STATUS[item.status] || '') + '</span>' + (item.ex ? ' <span class="tag">예시</span>' : '') + '</span><button type="button" class="btn tiny danger" data-del-sch="' + h(item.id) + '">삭제</button></div>';
    }).join('');
    var note = '<p class="note">스킵금지템에 올라간 영상은 공개 RSS입니다. 셀럽고수는 채널 ID를 확인하지 못해 예시 일정만 있어요. 네이버 클립은 직접 적습니다. ' + h(data.note || '') + '</p>';
    return '<section class="card"><div class="row"><h2>주간 달력</h2><span><button type="button" class="btn tiny ghost" data-week="-1">이전 주</button> <button type="button" class="btn tiny ghost" data-week="1">다음 주</button></span></div><div class="chips">' + chips + '</div>' + note + '<div class="week">' + grid + '</div></section>' +
      '<section class="card"><h2>일정 추가</h2><form class="fields" data-form="schedule"><select name="channel" aria-label="채널">' + CHANNELS.map(function (c) { return '<option value="' + c.id + '">' + c.name + '</option>'; }).join('') + '</select><input name="title" required maxlength="60" placeholder="제목" aria-label="제목"><input name="date" type="date" value="' + today() + '" aria-label="날짜"><select name="status" aria-label="상태"><option value="plan">기획</option><option value="film">촬영</option><option value="edit">편집</option><option value="up">업로드</option></select><button class="btn" type="submit">추가</button></form>' + list + '</section>';
  }
  function moneyHtml() {
    var month = today().slice(0, 7);
    var total = monthRevenue(month);
    var goal = state.monthGoal || 500000;
    var months = [];
    for (var i = 3; i >= 0; i--) {
      var d = new Date(today() + 'T12:00:00+09:00');
      d.setMonth(d.getMonth() - i);
      months.push(kstDate(d).slice(0, 7));
    }
    var max = Math.max.apply(null, months.map(monthRevenue).concat([1]));
    var chart = months.map(function (m) {
      var v = monthRevenue(m);
      return '<div class="col"><i style="height:' + Math.max(6, v / max * 110) + 'px"></i><span class="muted">' + m.slice(5) + '월</span><b>' + num(v / 10000) + '만</b></div>';
    }).join('');
    var rows = state.revenue.slice().sort(function (a, b) { return a.date < b.date ? 1 : -1; }).map(function (r) {
      return '<div class="row"><span>' + h(r.date) + ' · ' + h(r.source) + (r.ex ? ' <span class="tag">예시 데이터</span>' : '') + '<br><span class="muted">' + h(r.memo || '') + '</span></span><span><input data-amt="' + h(r.id) + '" type="number" min="0" value="' + h(r.amount) + '" aria-label="금액" style="width:110px"> <button type="button" class="btn tiny danger" data-del-rev="' + h(r.id) + '">삭제</button></span></div>';
    }).join('');
    return '<section class="card"><h2>' + month + ' 수익</h2><div class="stat">' + won(total) + '</div><div class="bar"><i style="width:' + Math.min(100, total / goal * 100) + '%"></i></div><p class="muted">월 목표</p><input data-goal="month" type="number" min="0" step="10000" value="' + goal + '" aria-label="월 수익 목표"></section>' +
      '<section class="card"><h2>월별</h2><div class="chart">' + chart + '</div></section>' +
      '<section class="card"><h2>내역</h2><form class="fields" data-form="revenue"><input name="date" type="date" value="' + today() + '" aria-label="날짜"><select name="source" aria-label="출처">' + SOURCES.map(function (s) { return '<option>' + s + '</option>'; }).join('') + '</select><input name="amount" type="number" min="0" required placeholder="금액" aria-label="금액"><input name="memo" maxlength="40" placeholder="메모" aria-label="메모"><button class="btn" type="submit">추가</button></form>' + rows + '<p class="muted">금액은 이 브라우저에만 저장됩니다. 계좌번호는 적지 마세요. 예시 데이터는 가짜 숫자입니다.</p></section>';
  }
  function classHtml() {
    var info = CFG.classInfo;
    var paid = state.students.filter(function (s) { return s.paid; }).length;
    var sessions = info.sessions.map(function (ses) {
      var items = (state.prep[ses.date] || []).map(function (item) {
        return '<label class="quest"><input type="checkbox" data-prep="' + h(ses.date) + '" data-id="' + h(item.id) + '"' + (item.done ? ' checked' : '') + '>' + h(item.text) + '</label>';
      }).join('');
      return '<article class="card"><h2>' + h(ses.week) + ' · ' + h(ses.date) + '</h2><p>' + h(state.topics[ses.date] || ses.title) + '</p><textarea data-topic="' + h(ses.date) + '" aria-label="수업 내용">' + h(state.topics[ses.date] || ses.title) + '</textarea>' + items + '</article>';
    }).join('');
    var students = state.students.map(function (st) {
      var pct = progress(st);
      var atts = info.sessions.map(function (ses) {
        var val = (st.attendance || {})[ses.date] || '';
        return '<select data-att="' + h(st.id) + '" data-date="' + h(ses.date) + '" aria-label="' + h(ses.week) + ' 출석"><option value="">미정</option><option value="offline"' + (val === 'offline' ? ' selected' : '') + '>오프라인</option><option value="zoom"' + (val === 'zoom' ? ' selected' : '') + '>줌</option><option value="absent"' + (val === 'absent' ? ' selected' : '') + '>결석</option></select>';
      }).join(' ');
      var tasks = info.sessions.map(function (ses) {
        var status = ((st.assignments || {})[ses.date] || {}).status || 'none';
        return '<select data-asg="' + h(st.id) + '" data-date="' + h(ses.date) + '" aria-label="' + h(ses.week) + ' 과제"><option value="none"' + (status === 'none' ? ' selected' : '') + '>미제출</option><option value="submitted"' + (status === 'submitted' ? ' selected' : '') + '>제출</option><option value="feedback"' + (status === 'feedback' ? ' selected' : '') + '>피드백</option></select>';
      }).join(' ');
      return '<div class="stu"><div class="row"><strong>' + h(st.name) + '</strong>' + (st.ex ? '<span class="tag">예시</span>' : '') + '<span>' + pct + '%</span><button type="button" class="btn tiny danger" data-del-stu="' + h(st.id) + '">삭제</button></div><div class="bar"><i style="width:' + pct + '%"></i></div><label class="quest"><input type="checkbox" data-paid="' + h(st.id) + '"' + (st.paid ? ' checked' : '') + '>입금 ' + won(info.fee) + '</label><div class="fields">' + atts + tasks + '</div></div>';
    }).join('');
    var follows = state.followups.map(function (f) {
      return '<label class="quest"><input type="checkbox" data-zoom="' + h(f.id) + '"' + (f.done ? ' checked' : '') + '>' + h(f.date) + ' ' + h(f.title) + ' · 카카오톡과 함께</label>';
    }).join('');
    return '<section class="card"><h2>' + h(info.title) + '</h2><p>' + h(info.when) + '</p><p>' + h(info.place) + '</p><p class="muted">교육비 ' + won(info.fee) + ' · 입금 ' + paid + '/' + state.students.length + ' · ' + h(info.followNote) + '</p><div class="bar"><i style="width:' + (state.students.length ? paid / state.students.length * 100 : 0) + '%"></i></div></section>' +
      sessions +
      '<section class="card"><h2>수강생</h2><form class="fields" data-form="student"><input name="name" required maxlength="20" placeholder="이름" aria-label="이름"><button class="btn" type="submit">추가</button></form>' + students + '<p class="muted">수강생 정보는 이 브라우저에만 있습니다. 예시 이름은 가짜입니다. 계좌번호는 적지 마세요.</p></section>' +
      '<section class="card"><h2>2개월 사후관리</h2><p class="muted">' + h(info.followStart) + ' ~ ' + h(info.followEnd) + ' 줌 + 카카오톡</p>' + follows + '</section>';
  }
  function render() {
    nav();
    var html = tab === 'schedule' ? scheduleHtml() : tab === 'money' ? moneyHtml() : tab === 'class' ? classHtml() : homeHtml();
    document.getElementById('main').innerHTML = html;
    document.title = '진희의 대시보드';
  }
  function val(form, name) { return String((form.elements[name] && form.elements[name].value) || '').trim(); }

  document.addEventListener('click', function (e) {
    var t = e.target.closest('[data-tab]');
    if (t) { location.hash = '#/' + t.dataset.tab; return; }
    var b = e.target.closest('[data-action], [data-filter], [data-week], [data-del-sch], [data-del-rev], [data-del-stu]');
    if (!b) return;
    if (b.dataset.action === 'export') exportJson();
    else if (b.dataset.action === 'clear') clearExamples();
    else if (b.dataset.filter) { schFilter = b.dataset.filter; render(); }
    else if (b.dataset.week) { weekShift += Number(b.dataset.week); render(); }
    else if (b.dataset.delSch) { state.schedule = state.schedule.filter(function (x) { return x.id !== b.dataset.delSch; }); persist(); render(); }
    else if (b.dataset.delRev) { state.revenue = state.revenue.filter(function (x) { return x.id !== b.dataset.delRev; }); persist(); render(); }
    else if (b.dataset.delStu) { state.students = state.students.filter(function (x) { return x.id !== b.dataset.delStu; }); persist(); render(); }
  });
  document.addEventListener('change', function (e) {
    var t = e.target;
    if (t.dataset.quest) {
      state.quests.forEach(function (q) { if (q.id === t.dataset.quest) q.done = t.checked; });
      persist(); render();
    } else if (t.dataset.goal === 'week') { state.weekGoal = Math.max(1, Number(t.value) || 5); persist(); render(); }
    else if (t.dataset.goal === 'month') { state.monthGoal = Math.max(0, Number(t.value) || 0); persist(); }
    else if (t.dataset.amt) { state.revenue.forEach(function (r) { if (r.id === t.dataset.amt) r.amount = Number(t.value) || 0; }); persist(); render(); }
    else if (t.dataset.prep) { (state.prep[t.dataset.prep] || []).forEach(function (item) { if (item.id === t.dataset.id) item.done = t.checked; }); persist(); }
    else if (t.dataset.paid) { state.students.forEach(function (s) { if (s.id === t.dataset.paid) s.paid = t.checked; }); persist(); render(); }
    else if (t.dataset.att) { state.students.forEach(function (s) { if (s.id === t.dataset.att) { s.attendance = s.attendance || {}; s.attendance[t.dataset.date] = t.value; } }); persist(); render(); }
    else if (t.dataset.asg) { state.students.forEach(function (s) { if (s.id === t.dataset.asg) { s.assignments = s.assignments || {}; var cur = s.assignments[t.dataset.date] || {}; cur.status = t.value; s.assignments[t.dataset.date] = cur; } }); persist(); render(); }
    else if (t.dataset.zoom) { state.followups.forEach(function (f) { if (f.id === t.dataset.zoom) f.done = t.checked; }); persist(); }
    else if (t.dataset.action === 'import' && t.files && t.files[0]) { importJson(t.files[0]); t.value = ''; }
  });
  document.addEventListener('input', function (e) {
    if (e.target.dataset.topic) state.topics[e.target.dataset.topic] = e.target.value;
    if (e.target.dataset.topic) persist();
  });
  document.addEventListener('submit', function (e) {
    var form = e.target;
    if (!form.dataset || !form.dataset.form) return;
    e.preventDefault();
    if (form.dataset.form === 'quest') {
      var text = val(form, 'text');
      if (!text) return;
      state.quests.unshift({ id: uid(), text: text, done: false, ex: false });
    } else if (form.dataset.form === 'schedule') {
      state.schedule.push({ id: uid(), channel: val(form, 'channel'), title: val(form, 'title'), date: val(form, 'date') || today(), status: val(form, 'status'), ex: false });
    } else if (form.dataset.form === 'revenue') {
      state.revenue.push({ id: uid(), date: val(form, 'date') || today(), source: val(form, 'source'), amount: Number(val(form, 'amount')) || 0, memo: val(form, 'memo'), ex: false });
    } else if (form.dataset.form === 'student') {
      var name = val(form, 'name');
      if (!name) return;
      state.students.push({ id: uid(), name: name, paid: false, attendance: {}, assignments: {}, ex: false });
    }
    persist();
    render();
  });

  function readTab() {
    var name = (location.hash || '#/home').replace('#/', '');
    if (name === 'money' || name === 'schedule' || name === 'class' || name === 'home') tab = name;
  }
  window.addEventListener('hashchange', function () { readTab(); render(); });
  load();
  readTab();
  render();
  fetch('data/youtube/live/skip.json', { cache: 'no-cache' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (json) {
    if (!json) return;
    data.videos = json.videos || [];
    data.verified = true;
    render();
  }).catch(function () {});
  fetch('data/youtube/live/celeb.json', { cache: 'no-cache' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (json) {
    data.note = (json && json.verifyNote) || '';
  }).catch(function () {});
})();
