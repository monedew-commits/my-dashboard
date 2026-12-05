/* 교육 일정 — 유튜브 쇼핑 쇼츠 1기. 실제 수업 정보(예시 아님). 계좌번호는 넣지 않아요. */
(function () {
  var CLASS = {
    id: 'shorts-1',
    title: '유튜브 쇼핑 쇼츠 1기',
    when: '매주 월요일 8시~10시',
    weeks: 4,
    place: '경기 화성시 동탄구 동탄영천로 150 실리콘앨리 B동 1529호',
    fee: 350000,
    sessions: [
      { date: '2026-12-14', start: '08:00', end: '10:00', week: '1주차', topic: '쇼핑 태그·첫 쇼츠' },
      { date: '2026-12-21', start: '08:00', end: '10:00', week: '2주차', topic: '대본 템플릿' },
      { date: '2026-12-28', start: '08:00', end: '10:00', week: '3주차', topic: '촬영·편집' },
      { date: '2027-01-04', start: '08:00', end: '10:00', week: '4주차', topic: '업로드·성과 보기' }
    ]
  };
  function dday(date) {
    var n = Math.round((new Date(date + 'T00:00:00') - new Date(new Date().toDateString())) / 864e5);
    if (n === 0) return '오늘';
    if (n > 0) return 'D-' + n;
    return '지남';
  }
  Dashboard.registerModule({
    id: 'education',
    title: '교육 일정',
    icon: 'calendar',
    size: 'half',
    description: '유튜브 쇼핑 쇼츠 1기 수업 일정.',
    defaults: function () { return { classes: [JSON.parse(JSON.stringify(CLASS))] }; },
    metric: function (ctx) {
      var c = (ctx.data.classes || [])[0], sessions = c && c.sessions || [], today = ctx.today();
      var next = sessions.filter(function (s) { return s.date >= today; })[0];
      return { label: '다음 수업', value: next ? next.date.slice(5).replace('-', '/') : '종료', note: next ? next.week + ' ' + (next.start || '') : c ? c.title : '' };
    },
    render: function (el, ctx) {
      var h = ctx.h, c = (ctx.data.classes || [])[0];
      if (!c) { el.innerHTML = '<p class="empty">등록된 수업이 없어요.</p>'; return; }
      el.innerHTML = '<p><strong>' + h(c.title) + '</strong></p>' +
        '<p class="small" style="margin-top:4px">' + h(c.when) + ' · ' + c.weeks + '주 · 교육비 ' + Math.round(c.fee / 10000) + '만 원</p>' +
        '<p class="small muted" style="margin-top:4px">' + h(c.place) + '</p>' +
        (c.sessions || []).map(function (s, i) {
          var past = s.date < ctx.today();
          return '<div class="session"><span><b>' + h(s.week) + '</b> ' + h(s.date) + ' ' + h(s.start) + '–' + h(s.end) + '<br><span class="muted">' + h(s.topic || '') + '</span></span>' +
            '<span class="chip ' + (past ? 'gray' : 'amber') + '">' + dday(s.date) + '</span></div>';
        }).join('') +
        '<p class="data-note">수업 정보예요. 입금 여부는 수강생 관리에서 체크해요. 계좌번호는 이 사이트에 적지 마세요. 저장은 이 브라우저에만 됩니다.</p>';
    }
  });
})();
