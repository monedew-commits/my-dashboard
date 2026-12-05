/* 수강생 관리 — 처음 명단은 가짜 (예시). 연락처·계좌 등 실제 개인정보는 넣지 마세요. */
(function () {
  var DATES = ['2026-12-14', '2026-12-21', '2026-12-28', '2027-01-04'];
  function seed() {
    function s(id, name, contact, channel, paid, memo) {
      return { id: id, name: name, contact: contact, channel: channel, paid: paid, attendance: {}, memo: memo, ex: true };
    }
    return [
      s(1, '김민지(예시)', '010-0000-1001', 'https://example.com/minji', true, '과제: 상품 3개 소싱 (예시)'),
      s(2, '이서연(예시)', '', 'https://example.com/seoyeon', true, '채널 개설 전 (예시)'),
      s(3, '박지후(예시)', '010-0000-1003', '', false, '입금 전 (예시)'),
      s(4, '최하늘(예시)', '010-0000-1004', 'https://example.com/haneul', true, '1주차 자료 받음 (예시)'),
      s(5, '정우진(예시)', '010-0000-1005', 'https://example.com/woojin', false, '연락만 함 (예시)'),
      s(6, '한소율(예시)', '', 'https://example.com/soyul', true, '쇼츠 초안 1개 (예시)'),
      s(7, '오예린(예시)', '010-0000-1007', '', true, '출석 예정 (예시)')
    ];
  }
  function sessions() {
    try {
      var st = Dashboard._state();
      var item = st.layout.find(function (i) { return i.type === 'education'; });
      var cls = item && st.data[item.uid] && st.data[item.uid].classes && st.data[item.uid].classes[0];
      if (cls && cls.sessions && cls.sessions.length) return cls.sessions.map(function (s) { return s.date; });
    } catch (e) {}
    return DATES.slice();
  }
  Dashboard.registerModule({
    id: 'students',
    title: '수강생 관리',
    icon: 'users',
    size: 'full',
    description: '이름, 연락처, 채널, 입금, 출석, 과제 메모.',
    defaults: function () {
      if (typeof Dashboard.examplesOn === 'function' && !Dashboard.examplesOn()) return { students: [] };
      return { students: seed() };
    },
    metric: function (ctx) {
      var list = ctx.data.students || [], paid = list.filter(function (s) { return s.paid; }).length;
      return { label: '수강생', value: list.length, unit: '명', note: '입금 ' + paid + ' · 미입금 ' + (list.length - paid) };
    },
    render: function (el, ctx) {
      var h = ctx.h, d = ctx.data, list = d.students || [], days = sessions();
      var paid = list.filter(function (s) { return s.paid; }).length;
      el.innerHTML = '<div class="stu-counts"><div class="stat"><div class="small muted">총 인원</div><b>' + list.length + '</b></div>' +
        '<div class="stat"><div class="small muted">입금 완료</div><b>' + paid + '</b></div>' +
        '<div class="stat"><div class="small muted">미입금</div><b>' + (list.length - paid) + '</b></div></div>' +
        (list.length ? '<div class="stu-wrap"><table class="stu-table"><thead><tr><th>이름</th><th>연락처</th><th>채널</th><th>입금</th>' +
          days.map(function (day) { return '<th>' + day.slice(5).replace('-', '/') + '</th>'; }).join('') +
          '<th>과제·메모</th><th></th></tr></thead><tbody>' + list.map(function (s) {
            var url = ctx.safeUrl(s.channel || '');
            return '<tr><td>' + h(s.name) + '</td><td>' + h(s.contact || '—') + '</td><td>' + (url ? '<a href="' + h(url) + '" target="_blank" rel="noopener noreferrer">링크</a>' : '—') + '</td>' +
              '<td><input type="checkbox" data-paid="' + s.id + '"' + (s.paid ? ' checked' : '') + ' aria-label="' + h(s.name) + ' 입금"></td>' +
              days.map(function (day) { return '<td><input type="checkbox" data-att="' + s.id + ':' + day + '"' + (s.attendance && s.attendance[day] ? ' checked' : '') + ' aria-label="' + h(s.name) + ' ' + day + ' 출석"></td>'; }).join('') +
              '<td><input type="text" data-memo="' + s.id + '" value="' + h(s.memo || '') + '" maxlength="200" aria-label="메모"></td>' +
              '<td><button type="button" class="icon-btn" data-del="' + s.id + '" aria-label="삭제">' + ctx.icon('trash') + '</button></td></tr>';
          }).join('') + '</tbody></table></div>' : '<p class="empty">수강생이 없어요. 아래에 이름을 추가해 보세요.</p>') +
        '<form class="field" data-add style="margin-top:8px"><input type="text" name="name" maxlength="30" placeholder="이름" aria-label="이름" required><input type="text" name="contact" maxlength="20" placeholder="연락처 (선택)" aria-label="연락처"><input type="url" name="channel" placeholder="채널 링크 (선택)" aria-label="채널"><button class="btn primary small">추가</button></form>' +
        '<p class="data-note">명단·연락처·출석은 이 브라우저에만 저장됩니다. 처음 7명은 (예시)이고 가짜 번호예요. 계좌번호는 적지 마세요.</p>';
      function find(id) { return list.find(function (s) { return String(s.id) === String(id); }); }
      el.addEventListener('change', function (e) {
        var p = e.target.closest('[data-paid]'), a = e.target.closest('[data-att]');
        if (p) { var s = find(p.dataset.paid); if (s) s.paid = p.checked; ctx.save(d); }
        else if (a) { var k = a.dataset.att.split(':'), s2 = find(k[0]); if (s2) { s2.attendance = s2.attendance || {}; s2.attendance[k[1]] = a.checked; ctx.saveQuiet(d); ctx.refreshMetrics(); } }
      });
      el.querySelectorAll('[data-memo]').forEach(function (input) {
        var t; input.addEventListener('input', function () { clearTimeout(t); t = setTimeout(function () { var s = find(input.dataset.memo); if (s) { s.memo = input.value; ctx.saveQuiet(d); } }, 400); });
      });
      el.addEventListener('click', function (e) {
        var b = e.target.closest('[data-del]'); if (!b) return;
        if (!confirm('이 수강생을 뺄까요?')) return;
        d.students = list.filter(function (s) { return String(s.id) !== b.dataset.del; });
        ctx.save(d);
      });
      el.querySelector('[data-add]').addEventListener('submit', function (e) {
        e.preventDefault(); e.stopPropagation();
        var name = e.target.name.value.trim(); if (!name) return;
        var channel = e.target.channel.value.trim();
        if (channel && !/^https?:\/\//.test(channel)) channel = 'https://' + channel;
        d.students.push({ id: Date.now(), name: name, contact: e.target.contact.value.trim(), channel: channel, paid: false, attendance: {}, memo: '', ex: false });
        ctx.save(d);
      });
    }
  });
})();
