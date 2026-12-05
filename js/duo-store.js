/* 저장소: 상태 구조(v2), v1 마이그레이션, 백업/가져오기, 계산 함수. 화면 코드는 없습니다. */
(function () {
  'use strict';
  var CFG = window.DASHBOARD_CONFIG || {};
  var CI = CFG.classInfo || {};
  var D = window.Duo = {};
  var KEY = 'jinhee-duo:v1'; // v1과 같은 키를 쓰고 내부 version 필드로 구분합니다.
  var seq = 0;

  D.KEY = KEY;
  D.VERSION = 2;
  D.CHANNELS = [
    { id: 'skip', name: '스킵금지템' },
    { id: 'celeb', name: '셀럽고수' },
    { id: 'naver', name: '네이버클립' }
  ];
  D.STATUS = [['plan', '기획'], ['film', '촬영'], ['edit', '편집'], ['up', '업로드']];
  D.SOURCES = ['유튜브 쇼핑 제휴', '쿠팡파트너스', '애드센스', '네이버 클립', '숏지니 수강료', '기타'];
  D.PAY = [['unpaid', '미결제'], ['paid', '결제완료'], ['refund', '환불'], ['hold', '보류']];
  D.ATT = [['', '미정'], ['offline', '출석'], ['zoom', '줌 참여'], ['absent', '결석']];
  D.XP_PER_QUEST = 10;
  D.state = null;
  D.videos = [];
  D.note = '';

  /* ---------- 작은 도구 ---------- */
  D.h = function (s) {
    return String(s == null ? '' : s).replace(/[&<>"'`]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;', '`': '&#96;' }[c];
    });
  };
  D.num = function (n) { return Math.round(Number(n) || 0).toLocaleString('ko-KR'); };
  D.won = function (n) { return D.num(n) + '원'; };
  D.uid = function () {
    seq += 1;
    return Date.now().toString(36) + seq.toString(36) + Math.random().toString(36).slice(2, 5);
  };
  D.kstDate = function (d) {
    return new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Seoul', year: 'numeric', month: '2-digit', day: '2-digit' }).format(d);
  };
  D.today = function () { return D.kstDate(new Date()); };
  D.addDays = function (dateStr, n) {
    var d = new Date(dateStr + 'T12:00:00+09:00');
    d.setDate(d.getDate() + n);
    return D.kstDate(d);
  };
  D.mondayOf = function (dateStr) {
    var d = new Date(dateStr + 'T12:00:00+09:00');
    var wd = new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Seoul', weekday: 'short' }).format(d);
    var map = { Mon: 0, Tue: 1, Wed: 2, Thu: 3, Fri: 4, Sat: 5, Sun: 6 };
    return D.addDays(dateStr, -(map[wd] || 0));
  };
  D.daysBetween = function (a, b) {
    return Math.round((new Date(b + 'T00:00:00+09:00') - new Date(a + 'T00:00:00+09:00')) / 86400000);
  };
  D.monthShift = function (month, n) {
    var y = Number(month.slice(0, 4)), m = Number(month.slice(5, 7)) - 1 + n;
    y += Math.floor(m / 12);
    m = ((m % 12) + 12) % 12;
    return y + '-' + (m < 9 ? '0' : '') + (m + 1);
  };
  D.chName = function (id) {
    for (var i = 0; i < D.CHANNELS.length; i++) if (D.CHANNELS[i].id === id) return D.CHANNELS[i].name;
    return '기타';
  };
  D.labelOf = function (pairs, key) {
    for (var i = 0; i < pairs.length; i++) if (pairs[i][0] === key) return pairs[i][1];
    return '';
  };
  function videoDate(v) {
    var d = new Date(v && v.published);
    return isNaN(d.getTime()) ? '' : D.kstDate(d);
  }

  /* ---------- 정규화(로드·가져오기 공통, v1 → v2 마이그레이션 포함) ---------- */
  function str(v, max) { return String(v == null ? '' : v).trim().slice(0, max || 200); }
  function isDate(v) { return typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v); }
  function isMonth(v) { return typeof v === 'string' && /^\d{4}-\d{2}$/.test(v); }
  function arr(v) { return Array.isArray(v) ? v : []; }
  function obj(v) { return v && typeof v === 'object' && !Array.isArray(v) ? v : {}; }
  function money(v, fallback) { var n = Number(v); return isFinite(n) && n >= 0 ? Math.round(n) : fallback; }
  function oneOf(v, pairs, fallback) {
    for (var i = 0; i < pairs.length; i++) if (pairs[i][0] === v) return v;
    return fallback;
  }
  function list(v, fn) {
    var seen = {}, out = [];
    arr(v).forEach(function (it) {
      if (!it || typeof it !== 'object') return;
      var o = fn(it);
      if (!o) return;
      var id = str(it.id, 60) || D.uid();
      while (seen[id]) id = D.uid();
      seen[id] = 1;
      o.id = id;
      out.push(o);
    });
    return out;
  }
  function defaultInfo() {
    return {
      title: str(CI.title, 60) || '숏지니 1기',
      when: str(CI.when, 60), place: str(CI.place, 120), fee: money(CI.fee, 0),
      followStart: isDate(CI.followStart) ? CI.followStart : '',
      followEnd: isDate(CI.followEnd) ? CI.followEnd : '',
      followNote: str(CI.followNote, 300)
    };
  }
  function defaultSessions() {
    return arr(CI.sessions).map(function (s) {
      return { id: 's-' + s.date, date: s.date, week: s.week || '', title: s.title || '', time: s.time || '', place: '', memo: '' };
    });
  }
  function defaultFollowups() {
    return arr(CFG.followSeed).map(function (date, i) { return { id: 'zoom-' + i, date: date, title: '줌 사후관리', done: false }; });
  }
  function seedCurriculum(sessions) {
    var out = {};
    sessions.forEach(function (s) {
      out[s.id] = arr((CFG.prepSeed || {})[s.date]).map(function (text, i) { return { id: s.id + '-' + i, text: text, done: false }; });
    });
    return out;
  }

  function normalize(raw) {
    var t = D.today();
    var legacy = !Array.isArray(raw.sessions);
    var s = { version: 2 };
    s.examplesCleared = raw.examplesCleared === true;
    s.weekGoal = Math.max(1, Math.min(99, Math.round(Number(raw.weekGoal)) || 5));
    s.monthGoal = money(raw.monthGoal, 500000);
    s.monthGoals = {};
    Object.keys(obj(raw.monthGoals)).forEach(function (k) {
      if (isMonth(k) && money(raw.monthGoals[k], -1) >= 0) s.monthGoals[k] = money(raw.monthGoals[k], 0);
    });
    s.questDays = {};
    Object.keys(obj(raw.questDays)).forEach(function (k) { if (isDate(k)) s.questDays[k] = 1; });

    s.quests = list(raw.quests, function (q) {
      var text = str(q.text, 80);
      if (!text) return null;
      var done = q.done === true;
      return { text: text, done: done, doneAt: isDate(q.doneAt) ? q.doneAt : '', xp: legacy ? (done && q.ex !== true) : q.xp === true, ex: q.ex === true };
    });
    s.xp = legacy ? s.quests.filter(function (q) { return q.xp; }).length * D.XP_PER_QUEST : Math.max(0, Math.round(Number(raw.xp)) || 0);

    s.schedule = list(raw.schedule, function (it) {
      var title = str(it.title, 80);
      if (!title) return null;
      return {
        channel: oneOf(it.channel, D.CHANNELS.map(function (c) { return [c.id]; }), 'skip'),
        title: title, date: isDate(it.date) ? it.date : t,
        status: oneOf(it.status, D.STATUS, 'plan'), memo: str(it.memo, 300), ex: it.ex === true
      };
    });
    s.revenue = list(raw.revenue, function (r) {
      return { date: isDate(r.date) ? r.date : t, source: str(r.source, 30) || '기타', amount: money(r.amount, 0), memo: str(r.memo, 100), ex: r.ex === true };
    });

    var info = obj(raw.classInfo), def = defaultInfo();
    s.classInfo = {
      title: str(info.title, 60) || def.title,
      when: 'when' in info ? str(info.when, 60) : def.when,
      place: 'place' in info ? str(info.place, 120) : def.place,
      fee: money(info.fee, def.fee),
      followStart: isDate(info.followStart) ? info.followStart : (info.followStart === '' ? '' : def.followStart),
      followEnd: isDate(info.followEnd) ? info.followEnd : (info.followEnd === '' ? '' : def.followEnd),
      followNote: 'followNote' in info ? str(info.followNote, 300) : def.followNote
    };

    var topics = obj(raw.topics);
    s.sessions = list(legacy ? defaultSessions() : raw.sessions, function (x) {
      var title = str(x.title, 80);
      var memo = str(x.memo, 300);
      if (legacy && typeof topics[x.date] === 'string' && str(topics[x.date], 300) !== title) memo = str(topics[x.date], 300);
      return { date: isDate(x.date) ? x.date : t, week: str(x.week, 20), title: title || '수업', time: str(x.time, 30), place: str(x.place, 120), memo: memo };
    });
    if (legacy) s.sessions.forEach(function (x, i) { x.id = 's-' + x.date; });
    s.sessions.sort(function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : 0; });
    var sids = {}, byDate = {};
    s.sessions.forEach(function (x) { sids[x.id] = 1; byDate[x.date] = x.id; });

    s.curriculum = {};
    var cur = legacy ? null : obj(raw.curriculum);
    var seeded = seedCurriculum(s.sessions);
    s.sessions.forEach(function (x) {
      var src = legacy ? (Array.isArray(obj(raw.prep)[x.date]) ? raw.prep[x.date] : seeded[x.id]) : cur[x.id];
      s.curriculum[x.id] = list(src, function (c) {
        var text = str(c.text, 120);
        return text ? { text: text, done: c.done === true } : null;
      });
    });

    s.students = list(raw.students, function (u) {
      var name = str(u.name, 30);
      if (!name) return null;
      var att = {}, hw = {};
      var attIn = obj(u.attendance), hwIn = legacy ? obj(u.assignments) : obj(u.homework);
      Object.keys(attIn).forEach(function (k) {
        var sid = legacy ? byDate[k] : k;
        if (sid && sids[sid] && oneOf(attIn[k], D.ATT, '')) att[sid] = attIn[k];
      });
      Object.keys(hwIn).forEach(function (k) {
        var sid = legacy ? byDate[k] : k;
        var on = legacy ? (obj(hwIn[k]).status === 'submitted' || obj(hwIn[k]).status === 'feedback') : hwIn[k] === true;
        if (sid && sids[sid] && on) hw[sid] = true;
      });
      var prog = u.progress === null || u.progress === '' || u.progress === undefined ? null : Math.max(0, Math.min(100, Math.round(Number(u.progress))));
      return {
        name: name, contact: str(u.contact, 200), note: str(u.note, 500),
        pay: legacy ? (u.paid === true ? 'paid' : 'unpaid') : oneOf(u.pay, D.PAY, 'unpaid'),
        progress: prog !== null && isFinite(prog) ? prog : null,
        attendance: att, homework: hw, ex: u.ex === true
      };
    });

    var fu = Array.isArray(raw.followups) && !(legacy && !raw.followups.length) ? raw.followups : defaultFollowups();
    s.followups = list(fu, function (f) {
      return isDate(f.date) ? { date: f.date, title: str(f.title, 60) || '줌 사후관리', done: f.done === true } : null;
    });
    return s;
  }

  /* ---------- 예시 데이터(처음 한 번만 만들고, 지우면 다시 만들지 않음) ---------- */
  function seed() {
    var t = D.today();
    var ym = t.slice(0, 8);
    var sessions = defaultSessions();
    return {
      version: 2, examplesCleared: false, weekGoal: 5, monthGoal: 500000,
      quests: [
        { id: 'ex-q1', text: '오늘 쇼츠 1개 올리기', done: false, ex: true },
        { id: 'ex-q2', text: '댓글 10개에 답하기', done: true, ex: true },
        { id: 'ex-q3', text: '내일 촬영 소품 챙기기', done: false, ex: true }
      ],
      schedule: [
        { id: 'ex-s1', channel: 'skip', title: '핫팩 비교 촬영', date: D.addDays(t, 1), status: 'film', ex: true },
        { id: 'ex-s2', channel: 'celeb', title: '김치찌개 맞대결', date: D.addDays(t, 2), status: 'plan', ex: true },
        { id: 'ex-s3', channel: 'naver', title: '네이버 클립 예고', date: D.addDays(t, 3), status: 'edit', ex: true }
      ],
      revenue: [
        { id: 'ex-r1', date: ym + '02', source: '유튜브 쇼핑 제휴', amount: 128000, memo: '예시', ex: true },
        { id: 'ex-r2', date: ym + '03', source: '쿠팡파트너스', amount: 45000, memo: '예시', ex: true },
        { id: 'ex-r3', date: ym + '04', source: '애드센스', amount: 22000, memo: '예시', ex: true },
        { id: 'ex-r4', date: ym + '01', source: '네이버 클립', amount: 18000, memo: '예시', ex: true },
        { id: 'ex-r5', date: ym + '05', source: '숏지니 수강료', amount: 350000, memo: '예시', ex: true }
      ],
      students: ['김민지', '이서연', '박지후', '최하늘', '정우진', '한소율'].map(function (n, i) {
        return { id: 'ex-u' + (i + 1), name: n + '(예시)', pay: [0, 1, 3, 5].indexOf(i) >= 0 ? 'paid' : 'unpaid', note: '', contact: '', attendance: {}, homework: {}, ex: true };
      }),
      classInfo: defaultInfo(), sessions: sessions, curriculum: seedCurriculum(sessions), followups: defaultFollowups()
    };
  }

  /* ---------- 저장 / 불러오기 ---------- */
  D.persist = function () {
    try { localStorage.setItem(KEY, JSON.stringify(D.state)); return true; }
    catch (e) { if (D.onError) D.onError('저장 공간이 부족해요. 백업 파일을 먼저 받아 두세요.'); return false; }
  };
  D.load = function () {
    var raw = null, text = null;
    try { text = localStorage.getItem(KEY); } catch (e) { /* 저장소 사용 불가 */ }
    if (text) {
      try {
        var p = JSON.parse(text);
        if (p && typeof p === 'object' && !Array.isArray(p)) raw = p;
      } catch (e) { /* 아래에서 보관 */ }
      if (!raw) { try { localStorage.setItem(KEY + ':corrupt', text); } catch (e) { /* 무시 */ } }
    }
    D.state = normalize(raw || seed());
    D.persist();
  };
  D.clearExamples = function () {
    var s = D.state;
    s.examplesCleared = true;
    ['quests', 'schedule', 'revenue', 'students'].forEach(function (k) {
      s[k] = s[k].filter(function (it) { return !it.ex; });
    });
    D.persist();
  };
  D.hasExamples = function () {
    var s = D.state;
    return ['quests', 'schedule', 'revenue', 'students'].some(function (k) { return s[k].some(function (it) { return it.ex; }); });
  };

  /* ---------- 백업 / 가져오기 ---------- */
  D.exportText = function () {
    return JSON.stringify({ app: 'jinhee-dashboard', version: D.VERSION, exportedAt: new Date().toISOString(), state: D.state }, null, 2);
  };
  D.parseBackup = function (text) {
    var parsed;
    try { parsed = JSON.parse(text); } catch (e) { throw new Error('JSON 파일이 아니에요'); }
    var st = parsed && parsed.state ? parsed.state : parsed;
    if (!st || typeof st !== 'object' || Array.isArray(st)) throw new Error('백업 파일 형식이 아니에요');
    if (Number(st.version) > D.VERSION) throw new Error('더 새로운 버전의 백업이에요');
    var known = ['quests', 'schedule', 'revenue', 'students', 'sessions'];
    if (!known.some(function (k) { return k in st; })) throw new Error('이 대시보드의 백업 파일이 아니에요');
    var bad = known.concat(['followups']).filter(function (k) { return k in st && !Array.isArray(st[k]); });
    if (bad.length) throw new Error('백업 내용이 손상됐어요 (' + bad[0] + ')');
    ['curriculum', 'classInfo', 'monthGoals', 'questDays'].forEach(function (k) {
      if (k in st && (st[k] === null || typeof st[k] !== 'object' || Array.isArray(st[k]))) throw new Error('백업 내용이 손상됐어요 (' + k + ')');
    });
    return normalize(st);
  };
  D.replaceState = function (next) { D.state = next; return D.persist(); };

  /* ---------- 계산 ---------- */
  D.goalFor = function (month) {
    var g = D.state.monthGoals[month];
    return g === undefined ? D.state.monthGoal : g;
  };
  D.monthRevenue = function (month) {
    return D.state.revenue.reduce(function (n, r) { return r.date.slice(0, 7) === month ? n + r.amount : n; }, 0);
  };
  D.sourceTotals = function (month) {
    var map = {};
    D.state.revenue.forEach(function (r) {
      if (month && r.date.slice(0, 7) !== month) return;
      map[r.source] = (map[r.source] || 0) + r.amount;
    });
    return map;
  };
  D.monthTotals = function () {
    var map = {};
    D.state.revenue.forEach(function (r) { var m = r.date.slice(0, 7); map[m] = (map[m] || 0) + r.amount; });
    return Object.keys(map).sort().reverse().map(function (m) { return [m, map[m]]; });
  };
  D.streak = function () {
    var days = {}, t = D.today();
    Object.keys(D.state.questDays).forEach(function (k) { days[k] = 1; });
    D.state.schedule.forEach(function (it) { if (it.status === 'up') days[it.date] = 1; });
    D.videos.forEach(function (v) { var d = videoDate(v); if (d) days[d] = 1; });
    var list = Object.keys(days).filter(function (d) { return d <= t; }).sort().reverse();
    if (!list.length || D.daysBetween(list[0], t) > 1) return 0;
    var n = 1;
    for (var i = 1; i < list.length; i++) {
      if (D.daysBetween(list[i], list[i - 1]) === 1) n += 1; else break;
    }
    return n;
  };
  D.weekUploads = function () {
    var start = D.mondayOf(D.today()), end = D.addDays(start, 6), n = 0;
    D.videos.forEach(function (v) { var d = videoDate(v); if (d >= start && d <= end) n += 1; });
    D.state.schedule.forEach(function (it) {
      if (it.channel !== 'skip' && it.status === 'up' && it.date >= start && it.date <= end) n += 1;
    });
    return n;
  };
  D.level = function () { return 1 + Math.floor(D.state.xp / 100); };
  D.toggleQuest = function (id, done) {
    var s = D.state, t = D.today();
    s.quests.forEach(function (q) {
      if (q.id !== id) return;
      if (done && !q.done) {
        q.done = true; q.doneAt = t;
        if (!q.xp) { q.xp = true; s.xp += D.XP_PER_QUEST; }
        s.questDays[t] = 1;
      } else if (!done && q.done) {
        var day = q.doneAt;
        q.done = false; q.doneAt = '';
        if (q.xp) { q.xp = false; s.xp = Math.max(0, s.xp - D.XP_PER_QUEST); }
        if (day && !s.quests.some(function (o) { return o.done && o.doneAt === day; })) delete s.questDays[day];
      }
    });
  };
  D.sortedSessions = function () { return D.state.sessions; };
  D.nextClass = function () {
    var t = D.today(), s = D.state, i;
    for (i = 0; i < s.sessions.length; i++) if (s.sessions[i].date >= t) return { date: s.sessions[i].date, week: s.sessions[i].week, title: s.sessions[i].title };
    var f = s.followups.filter(function (x) { return x.date >= t && !x.done; }).sort(function (a, b) { return a.date < b.date ? -1 : 1; })[0];
    return f ? { date: f.date, week: '사후관리', title: f.title } : null;
  };
  D.progress = function (st) {
    if (st.progress !== null && st.progress !== undefined) return st.progress;
    var sessions = D.state.sessions;
    if (!sessions.length) return 0;
    var score = 0;
    sessions.forEach(function (x) {
      if (st.attendance[x.id] === 'offline' || st.attendance[x.id] === 'zoom') score += 1;
      if (st.homework[x.id]) score += 1;
    });
    return Math.round(score / (sessions.length * 2) * 100);
  };
  D.sortSessions = function () {
    D.state.sessions.sort(function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : 0; });
  };
  D.removeSession = function (id) {
    var s = D.state;
    s.sessions = s.sessions.filter(function (x) { return x.id !== id; });
    delete s.curriculum[id];
    s.students.forEach(function (u) { delete u.attendance[id]; delete u.homework[id]; });
  };
})();
