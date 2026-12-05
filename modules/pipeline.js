/* 콘텐츠 진행 — 기획→대본→제작→편집→업로드. 처음 항목은 (예시). */
(function () {
  var STAGES = ['기획', '대본', '제작', '편집', '업로드'];
  var SEED = [
    { id: 1, title: '다이소 수납템 3종 (예시)', channel: '유튜브 스킵금지템', stage: '편집', due: '2026-12-08', ex: true },
    { id: 2, title: '겨울 핫팩 비교 (예시)', channel: '틱톡', stage: '제작', due: '2026-12-10', ex: true },
    { id: 3, title: '주방 정리템 30초 (예시)', channel: '네이버 클립', stage: '대본', due: '2026-12-12', ex: true },
    { id: 4, title: '연말 선물 언박싱 (예시)', channel: '인스타그램 pickd.pick', stage: '기획', due: '2026-12-15', ex: true },
    { id: 5, title: '1기 수업 예고 쇼츠 (예시)', channel: '유튜브 스킵금지템', stage: '업로드', due: '2026-12-06', ex: true },
    { id: 6, title: '강의장 브이로그 15초 (예시)', channel: '네이버 클립', stage: '기획', due: '2026-12-18', ex: true }
  ];
  Dashboard.registerModule({
    id: 'pipeline',
    title: '콘텐츠 진행',
    icon: 'film',
    size: 'half',
    description: '쇼츠를 기획→대본→제작→편집→업로드로 옮겨요.',
    defaults: function () {
      if (typeof Dashboard.examplesOn === 'function' && !Dashboard.examplesOn()) return { items: [] };
      return { items: JSON.parse(JSON.stringify(SEED)) };
    },
    metric: function (ctx) {
      var items = ctx.data.items || [], left = items.filter(function (i) { return i.stage !== '업로드'; }).length;
      return { label: '업로드 전', value: left, unit: '건', note: '전체 ' + items.length + '건' };
    },
    render: function (el, ctx) {
      var h = ctx.h, d = ctx.data, items = d.items || [];
      function steps(stage) {
        var at = STAGES.indexOf(stage);
        return '<div class="steps">' + STAGES.map(function (s, i) {
          return '<i class="' + (i < at ? 'done' : i === at ? 'on' : '') + '">' + s + '</i>';
        }).join('') + '</div>';
      }
      el.innerHTML = (items.length ? items.map(function (it) {
        return '<div class="pipe-item"><strong>' + h(it.title) + '</strong>' + steps(it.stage) +
          '<div class="field" style="margin-top:6px"><select data-stage="' + it.id + '" aria-label="단계">' + STAGES.map(function (s) { return '<option' + (s === it.stage ? ' selected' : '') + '>' + s + '</option>'; }).join('') + '</select>' +
          '<span class="small muted">' + h(it.channel) + (it.due ? ' · 마감 ' + h(it.due) : '') + '</span>' +
          '<button type="button" class="icon-btn" data-del="' + it.id + '" aria-label="삭제">' + ctx.icon('trash') + '</button></div></div>';
      }).join('') : '<p class="empty">진행 중인 콘텐츠가 없어요. 아래에 쇼츠를 추가해 보세요.</p>') +
        '<form class="stack" data-add style="margin-top:8px"><input type="text" name="title" maxlength="60" placeholder="제목 (예: 수납템 쇼츠)" aria-label="제목">' +
        '<div class="field"><input type="text" name="channel" maxlength="40" placeholder="채널" aria-label="채널" value="유튜브 스킵금지템"><select name="stage" aria-label="단계">' + STAGES.map(function (s) { return '<option>' + s + '</option>'; }).join('') + '</select><input type="date" name="due" aria-label="마감"></div>' +
        '<div><button class="btn primary small">콘텐츠 추가</button></div></form>' +
        '<p class="data-note">단계·마감은 이 브라우저에만 저장돼요. (예시) 항목은 지울 수 있어요.</p>';
      el.addEventListener('change', function (e) {
        var s = e.target.closest('[data-stage]'); if (!s) return;
        items.forEach(function (it) { if (String(it.id) === s.dataset.stage) it.stage = s.value; });
        ctx.save(d);
      });
      el.addEventListener('click', function (e) {
        var b = e.target.closest('[data-del]'); if (!b) return;
        d.items = items.filter(function (it) { return String(it.id) !== b.dataset.del; });
        ctx.save(d);
      });
      el.querySelector('[data-add]').addEventListener('submit', function (e) {
        e.preventDefault(); e.stopPropagation();
        var t = e.target.title.value.trim(); if (!t) return;
        d.items.push({ id: Date.now(), title: t, channel: e.target.channel.value.trim() || '채널', stage: e.target.stage.value, due: e.target.due.value, ex: false });
        ctx.save(d);
      });
    }
  });
})();
