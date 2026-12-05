(function (w) {
  var INFO = function () { return w.DASHBOARD_CONFIG.classInfo; };
  function dday(date) {
    var n = Math.round((new Date(date + 'T00:00:00+09:00') - new Date(new Date().toDateString())) / 86400000);
    if (n === 0) return '오늘';
    if (n > 0) return 'D-' + n;
    return '지남';
  }
  function moneyOf(students) {
    var fee = INFO().fee || 0;
    var paid = students.filter(function (s) { return s.paid; }).length;
    return { total: students.length, paid: paid, unpaid: students.length - paid, paidWon: paid * fee, unpaidWon: (students.length - paid) * fee, allWon: students.length * fee };
  }
  function subTrend(st) {
    var hist = st.subs || [];
    if (!hist.length) return '<span class="muted">구독자 기록 없음</span>';
    var last = hist[hist.length - 1];
    var prev = hist[hist.length - 2];
    var delta = prev ? (last.value - prev.value) : null;
    var mark = delta == null ? '첫 기록' : (delta > 0 ? '▲ ' + U.num(delta) : delta < 0 ? '▼ ' + U.num(Math.abs(delta)) : '변동 없음');
    return '<strong>' + U.num(last.value) + '</strong> <span class="tiny muted">' + U.h(last.date) + ' · ' + mark + '</span>';
  }
  function render() {
    var info = INFO();
    var students = Store.state.students || [];
    var money = moneyOf(students);
    var band = '<div class="band-copy"><p class="eyebrow">쇼츠 교육 운영</p><h1>' + U.h(info.title) + '</h1><p>' + U.h(info.when) + ' · 교육비 ' + U.num(info.fee / 10000) + '만 원</p></div>';
    var stats = '<div class="kpis">' +
      '<article class="kpi"><span class="kpi-k">총 인원</span><strong class="kpi-v">' + money.total + '</strong><span class="kpi-d">예시 포함</span></article>' +
      '<article class="kpi"><span class="kpi-k">입금 완료</span><strong class="kpi-v">' + money.paid + '</strong><span class="kpi-d">' + U.won(money.paidWon) + '</span></article>' +
      '<article class="kpi"><span class="kpi-k">미입금</span><strong class="kpi-v">' + money.unpaid + '</strong><span class="kpi-d">' + U.won(money.unpaidWon) + '</span></article>' +
      '<article class="kpi"><span class="kpi-k">수강료 합계</span><strong class="kpi-v">' + U.num(money.allWon / 10000) + '<small>만</small></strong><span class="kpi-d">전원 입금 기준 ' + U.won(money.allWon) + '</span></article></div>';
    var schedule = '<section class="card pad"><h2>일정</h2><p>' + U.h(info.place) + '</p><p class="tiny muted">' + U.h(info.followNote) + ' (' + U.h(info.followStart) + ' ~ ' + U.h(info.followEnd) + ')</p><div class="sessions">' + info.sessions.map(function (ses) {
      return '<div class="session"><div><strong>' + U.h(ses.week) + '</strong> ' + U.h(ses.title) + '<div class="tiny muted">' + U.h(ses.date) + ' ' + U.h(ses.time) + '</div></div><span class="chip">' + dday(ses.date) + '</span></div>';
    }).join('') + '</div></section>';
    var curriculum = '<section class="card pad"><h2>차수별 커리큘럼 · 준비물</h2>' + info.sessions.map(function (ses) {
      var items = (Store.state.prep[ses.date] || []);
      var topic = Store.state.topics[ses.date] || ses.title;
      return '<article class="week"><h3>' + U.h(ses.week) + ' · ' + U.h(ses.date) + '</h3><textarea data-quiet="topic" data-date="' + U.h(ses.date) + '" aria-label="' + U.h(ses.week) + ' 내용">' + U.h(topic) + '</textarea><ul class="checks">' + items.map(function (item) {
        return '<li><label><input type="checkbox" data-action="prep" data-date="' + U.h(ses.date) + '" data-id="' + U.h(item.id) + '"' + (item.done ? ' checked' : '') + '>' + U.h(item.text) + '</label><button type="button" class="btn tiny danger" data-action="del-prep" data-date="' + U.h(ses.date) + '" data-id="' + U.h(item.id) + '">삭제</button></li>';
      }).join('') + '</ul><form class="fields" data-form="prep" data-date="' + U.h(ses.date) + '"><input name="text" maxlength="80" placeholder="준비물 추가" aria-label="준비물"><button class="btn tiny" type="submit">추가</button></form></article>';
    }).join('') + '<p class="data-note">체크와 문장은 이 브라우저에만 저장됩니다. 날짜·장소·수강료는 설정 파일이 기준입니다.</p></section>';
    var head = '<tr><th>이름</th><th>연락처</th><th>채널</th><th>입금</th>' + info.sessions.map(function (ses) { return '<th>' + U.h(ses.week) + '<br>출석</th>'; }).join('') + '<th></th></tr>';
    var body = students.map(function (st) {
      var handle = (st.handle || '').trim();
      var href = '';
      if (handle.indexOf('http') === 0) href = handle;
      else if (handle.charAt(0) === '@') href = 'https://www.youtube.com/' + handle;
      else if (handle.indexOf('UC') === 0) href = 'https://www.youtube.com/channel/' + handle;
      var att = info.sessions.map(function (ses) {
        var val = (st.attendance || {})[ses.date] || '';
        return '<td><select data-action="att" data-id="' + U.h(st.id) + '" data-date="' + U.h(ses.date) + '" aria-label="' + U.h(st.name) + ' ' + U.h(ses.week) + '">' +
          '<option value=""' + (val === '' ? ' selected' : '') + '>미정</option><option value="offline"' + (val === 'offline' ? ' selected' : '') + '>오프라인</option><option value="zoom"' + (val === 'zoom' ? ' selected' : '') + '>줌</option><option value="absent"' + (val === 'absent' ? ' selected' : '') + '>결석</option></select></td>';
      }).join('');
      var tasks = info.sessions.map(function (ses) {
        var asg = (st.assignments || {})[ses.date] || { status: 'none', feedback: '' };
        return '<div class="asg"><span>' + U.h(ses.week) + '</span><select data-action="asg" data-id="' + U.h(st.id) + '" data-date="' + U.h(ses.date) + '" aria-label="' + U.h(ses.week) + ' 과제"><option value="none"' + (asg.status === 'none' ? ' selected' : '') + '>미제출</option><option value="submitted"' + (asg.status === 'submitted' ? ' selected' : '') + '>제출</option><option value="feedback"' + (asg.status === 'feedback' ? ' selected' : '') + '>피드백 완료</option></select><input data-quiet="feedback" data-id="' + U.h(st.id) + '" data-date="' + U.h(ses.date) + '" value="' + U.h(asg.feedback || '') + '" placeholder="피드백" aria-label="피드백"></div>';
      }).join('');
      return '<tr><td><input data-quiet="student" data-id="' + U.h(st.id) + '" data-field="name" value="' + U.h(st.name) + '" aria-label="이름">' + (st.ex ? '<span class="chip">예시</span>' : '') + '</td><td><input data-quiet="student" data-id="' + U.h(st.id) + '" data-field="contact" value="' + U.h(st.contact || '') + '" placeholder="선택" aria-label="연락처"></td><td><input data-quiet="student" data-id="' + U.h(st.id) + '" data-field="handle" value="' + U.h(handle) + '" placeholder="@핸들" aria-label="채널">' + (href ? '<a href="' + U.h(href) + '" target="_blank" rel="noopener noreferrer">열기</a>' : '') + '</td><td><input type="checkbox" data-action="paid" data-id="' + U.h(st.id) + '"' + (st.paid ? ' checked' : '') + ' aria-label="입금"></td>' + att + '<td><button type="button" class="btn tiny danger" data-action="del-student" data-id="' + U.h(st.id) + '">삭제</button></td></tr><tr class="detail"><td colspan="' + (5 + info.sessions.length) + '"><div class="detail-grid"><div><div class="tiny muted">구독자 직접 기록</div>' + subTrend(st) + '<form class="fields" data-form="sub" data-id="' + U.h(st.id) + '"><input name="value" type="number" min="0" placeholder="구독자 수" aria-label="구독자 수"><button class="btn tiny" type="submit">기록</button></form></div><div><div class="tiny muted">과제 · 피드백</div>' + tasks + '</div><div><div class="tiny muted">메모</div><input data-quiet="student" data-id="' + U.h(st.id) + '" data-field="memo" value="' + U.h(st.memo || '') + '" aria-label="메모"></div></div></td></tr>';
    }).join('');
    var roster = '<section class="card pad"><div class="card-h"><h2>수강생</h2></div><div class="table-wrap"><table class="grid-table stu"><thead>' + head + '</thead><tbody>' + (body || '<tr><td colspan="8">수강생이 없어요.</td></tr>') + '</tbody></table></div><form class="fields" data-form="student"><input name="name" required maxlength="30" placeholder="이름" aria-label="이름"><input name="contact" maxlength="20" placeholder="연락처 (선택)" aria-label="연락처"><input name="handle" maxlength="80" placeholder="채널 @핸들 (선택)" aria-label="채널"><button class="btn y" type="submit">추가</button></form><p class="data-note">이름, 연락처, 출석, 과제, 구독자 기록은 이 브라우저에만 저장되고 서버로 보내지 않습니다. 수강생 채널은 공개 저장소에 없어서 RSS로 받지 않으며, 구독자는 직접 적으면 직전 숫자와 비교됩니다. 예시 연락처는 010-0000 으로 만든 값입니다. 계좌번호는 적지 마세요.</p></section>';
    var follow = '<section class="card pad"><h2>사후관리 2개월</h2><p class="tiny muted">줌은 월요일 20:00으로 잡아 두었고, 시간·메모는 고칠 수 있습니다. 톡방 공지는 아래에 쌓습니다.</p><ul class="timeline">' + (Store.state.followups || []).map(function (f) {
      return '<li><label><input type="checkbox" data-action="follow" data-id="' + U.h(f.id) + '"' + (f.done ? ' checked' : '') + '> <strong>' + U.h(f.date) + '</strong> ' + U.h(f.time) + ' ' + U.h(f.title) + '</label><input data-quiet="follow" data-id="' + U.h(f.id) + '" value="' + U.h(f.note || '') + '" placeholder="메모" aria-label="줌 메모"></li>';
    }).join('') + '</ul><h3>톡방 공지</h3><ul class="idea-list">' + (Store.state.notices || []).map(function (n) {
      return '<li><span>' + U.h(n.date) + ' ' + U.h(n.text) + (n.ex ? ' <span class="chip">예시</span>' : '') + '</span><button type="button" class="btn tiny danger" data-action="del-notice" data-id="' + U.h(n.id) + '">삭제</button></li>';
    }).join('') + '</ul><form class="fields" data-form="notice"><input name="date" type="date" value="' + new Date().toISOString().slice(0, 10) + '" aria-label="날짜"><input name="text" required maxlength="140" placeholder="공지 내용" aria-label="공지"><button class="btn y" type="submit">추가</button></form></section>';
    return { title: '쇼츠 교육 운영 · 진희의 대시보드', band: band, html: stats + '<div class="split">' + schedule + '</div>' + curriculum + roster + follow };
  }
  w.ClassView = { render: render };
})(window);
