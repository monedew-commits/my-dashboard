/* 채널 성장 — 구독·팔로워를 적으면 직전 기록과 비교. 처음 숫자는 (예시). */
(function () {
  var SEED = [
    { id: 'yt', name: '유튜브 스킵금지템', unit: '구독자', history: [
      { date: '2026-11-21', value: 18240, ex: true },
      { date: '2026-11-28', value: 18690, ex: true },
      { date: '2026-12-05', value: 19120, ex: true }
    ] },
    { id: 'clip', name: '네이버 클립', unit: '구독자', history: [
      { date: '2026-11-28', value: 2410, ex: true },
      { date: '2026-12-05', value: 2680, ex: true }
    ] },
    { id: 'tt', name: '틱톡', unit: '팔로워', history: [
      { date: '2026-11-28', value: 15420, ex: true },
      { date: '2026-12-05', value: 14980, ex: true }
    ] },
    { id: 'ig', name: '인스타그램 pickd.pick', unit: '팔로워', history: [
      { date: '2026-11-28', value: 8320, ex: true },
      { date: '2026-12-05', value: 8750, ex: true }
    ] }
  ];
  function shells() {
    return SEED.map(function (c) { return { id: c.id, name: c.name, unit: c.unit, history: [] }; });
  }
  Dashboard.registerModule({
    id: 'channels',
    title: '채널 성장',
    icon: 'trend',
    size: 'full',
    description: '채널별 구독·팔로워 수를 적으면 직전 기록과 비교해요.',
    defaults: function () {
      if (typeof Dashboard.examplesOn === 'function' && !Dashboard.examplesOn()) return { channels: shells() };
      return { channels: JSON.parse(JSON.stringify(SEED)) };
    },
    metric: function (ctx) {
      var ch = (ctx.data.channels || [])[0] || {}, hist = ch.history || [], last = hist[hist.length - 1], prev = hist[hist.length - 2];
      var note = '기록 없음';
      if (last && prev) { var d = last.value - prev.value; note = (d > 0 ? '▲ ' : d < 0 ? '▼ ' : '') + Math.abs(d).toLocaleString('ko-KR') + ' (예시)'; }
      else if (last) note = '첫 기록';
      return { label: '스킵금지템', value: last ? last.value.toLocaleString('ko-KR') : '—', note: note };
    },
    render: function (el, ctx) {
      var h = ctx.h, list = ctx.data.channels || [];
      function trend(c) {
        var hist = c.history || [];
        if (!hist.length) return '<span class="muted">숫자를 적으면 추이가 보여요</span>';
        var last = hist[hist.length - 1], prev = hist[hist.length - 2], ex = last.ex ? ' (예시)' : '';
        if (!prev) return '<span class="muted">첫 기록' + ex + ' · ' + h(last.date) + '</span>';
        var d = last.value - prev.value, cls = d > 0 ? 'up' : d < 0 ? 'down' : '';
        var arrow = d > 0 ? '▲ ' : d < 0 ? '▼ ' : '변동 없음 ';
        return '<span class="trend ' + cls + '">' + (d === 0 ? '변동 없음' : arrow + Math.abs(d).toLocaleString('ko-KR')) + '</span> <span class="muted">직전 ' + h(prev.date.slice(5)) + ' 대비' + ex + '</span>';
      }
      el.innerHTML = '<div class="ch-grid">' + list.map(function (c, i) {
        var last = (c.history || [])[(c.history || []).length - 1];
        return '<div class="ch-card"><div class="ch-name">' + h(c.name) + ' <span class="chip gray">' + h(c.unit) + '</span></div>' +
          '<div class="ch-num">' + (last ? last.value.toLocaleString('ko-KR') : '—') + '</div><div class="ch-trend">' + trend(c) + '</div>' +
          '<form class="field" data-ch="' + i + '"><input type="number" name="n" min="0" step="1" placeholder="현재 ' + h(c.unit) + '" aria-label="' + h(c.name) + ' 수"><button class="btn primary small">기록</button></form></div>';
      }).join('') + '</div><p class="data-note">이 브라우저에만 저장됩니다. 처음 숫자는 (예시)예요.</p>';
      el.addEventListener('submit', function (e) {
        var f = e.target.closest('form[data-ch]'); if (!f) return;
        e.preventDefault(); e.stopPropagation();
        var n = Number(f.n.value);
        if (!isFinite(n) || f.n.value === '' || n < 0) { ctx.toast('숫자를 입력해 주세요'); return; }
        var c = list[Number(f.dataset.ch)], day = ctx.today();
        c.history = c.history || [];
        var last = c.history[c.history.length - 1];
        if (last && last.date === day) { last.value = Math.round(n); last.ex = false; }
        else c.history.push({ date: day, value: Math.round(n), ex: false });
        c.history = c.history.slice(-60);
        ctx.save(ctx.data);
      });
    }
  });
})();
