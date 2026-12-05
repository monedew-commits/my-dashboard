(function (w) {
  var KEY = 'jinhee-yt-dashboard:v1';
  var state = null;

  function prepList(date) {
    var seed = (w.DASHBOARD_CONFIG.prepSeed || {})[date] || [];
    return seed.map(function (text, i) { return { id: date + '-' + i, text: text, done: false }; });
  }
  function seedFollow() {
    return (w.DASHBOARD_CONFIG.followSeed || []).map(function (date, i) {
      return { id: 'zoom-' + i, date: date, time: '20:00', title: '줌 사후관리', note: '', done: false };
    });
  }
  function bag() {
    return { pipeline: [], products: [], ideas: [] };
  }
  function samples() {
    return {
      skip: {
        pipeline: [
          { id: 'ex-s1', title: '서랍 정리템 3종 (예시)', product: '수납 트레이 (예시)', hook: '서랍 열자마자 이게 보여요 (예시)', ref: 'https://example.com/ref-1', shopTag: true, due: '2026-12-08', stage: '편집', ex: true },
          { id: 'ex-s2', title: '겨울 핫팩 비교 (예시)', product: '핫팩 (예시)', hook: '같은 값이면 뭐가 더 오래가나 (예시)', ref: '', shopTag: true, due: '2026-12-11', stage: '제작', ex: true },
          { id: 'ex-s3', title: '설거지 줄이는 수세미 (예시)', product: '수세미 (예시)', hook: '이거 하나로 그릇이 줄어요 (예시)', ref: '', shopTag: false, due: '2026-12-16', stage: '기획', ex: true }
        ],
        products: [
          { id: 'ex-g1', name: '예시 수납 트레이 (예시)', video: '예시 영상', price: 8900, rate: 3, clicks: 40, sales: 2, revenue: '', month: '2026-12', ex: true },
          { id: 'ex-g2', name: '예시 핫팩 (예시)', video: '', price: 12000, rate: 5, clicks: 10, sales: 0, revenue: '', month: '2026-12', ex: true }
        ],
        ideas: [
          { id: 'ex-i1', title: '이거 하나면 설거지통이 비어요 (예시)', tags: '살림,주방,쇼핑쇼츠', note: '첫 3초에 전후를 보여 주기 (예시)', ex: true },
          { id: 'ex-i2', title: '만원 아래 겨울 필수템 (예시)', tags: '가성비,겨울', note: '', ex: true }
        ]
      },
      celeb: {
        pipeline: [
          { id: 'ex-c1', title: '두 셀럽 김치찌개 맞대결 (예시)', product: '', hook: '같은 김치찌개인데 집이 다르면 (예시)', ref: '', shopTag: false, due: '2026-12-12', stage: '기획', celebA: '셀럽A(예시)', celebB: '셀럽B(예시)', menu: '김치찌개', debate: '육수냐, 김치 국물이냐 (예시)', ex: true },
          { id: 'ex-c2', title: '명절 전 부침개 논쟁 (예시)', product: '', hook: '바삭함은 부침가루 비율 (예시)', ref: '', shopTag: false, due: '2026-12-20', stage: '대본', celebA: '셀럽C(예시)', celebB: '셀럽D(예시)', menu: '해물파전', debate: '부추를 넣어야 하나 (예시)', ex: true }
        ],
        products: [],
        ideas: [
          { id: 'ex-i3', title: '40대는 이 레시피, 60대는 저 레시피? (예시)', tags: '맞대결,집밥,댓글', note: '댓글에 편을 가르는 질문으로 끝내기 (예시)', ex: true }
        ]
      }
    };
  }
  function sampleStudents() {
    function s(id, name, contact, handle, paid, memo, subs) {
      return { id: id, name: name, contact: contact, handle: handle, paid: paid, attendance: {}, assignments: {}, memo: memo, subs: subs, ex: true };
    }
    return [
      s('ex-u1', '김민지(예시)', '010-0000-1001', '@example-minji', true, '1주차 과제 예정 (예시)', [{ date: '2026-11-28', value: 120 }, { date: '2026-12-05', value: 160 }]),
      s('ex-u2', '이서연(예시)', '', '@example-seoyeon', true, '채널 개설 전 (예시)', []),
      s('ex-u3', '박지후(예시)', '010-0000-1003', '', false, '입금 전 (예시)', []),
      s('ex-u4', '최하늘(예시)', '010-0000-1004', '@example-haneul', true, '', [{ date: '2026-12-01', value: 40 }]),
      s('ex-u5', '정우진(예시)', '010-0000-1005', '', false, '문의만 함 (예시)', []),
      s('ex-u6', '한소율(예시)', '', '@example-soyul', true, '줌으로 들을 예정 (예시)', [])
    ];
  }
  function ensureShape(s) {
    s.channels = s.channels || {};
    ['skip', 'celeb'].forEach(function (slug) { if (!s.channels[slug]) s.channels[slug] = bag(); });
    Object.keys(s.channels).forEach(function (slug) {
      var b = s.channels[slug];
      b.pipeline = b.pipeline || [];
      b.products = b.products || [];
      b.ideas = b.ideas || [];
    });
    s.students = s.students || [];
    s.prep = s.prep || {};
    s.topics = s.topics || {};
    s.followups = s.followups && s.followups.length ? s.followups : seedFollow();
    s.notices = s.notices || [];
    (w.DASHBOARD_CONFIG.classInfo.sessions || []).forEach(function (ses) {
      if (!s.prep[ses.date]) s.prep[ses.date] = prepList(ses.date);
    });
    return s;
  }
  function addSamples(s) {
    var pack = samples();
    Object.keys(pack).forEach(function (slug) {
      if (!s.channels[slug]) s.channels[slug] = bag();
      ['pipeline', 'products', 'ideas'].forEach(function (key) {
        var have = {};
        s.channels[slug][key].forEach(function (item) { have[item.id] = 1; });
        pack[slug][key].forEach(function (item) { if (!have[item.id]) s.channels[slug][key].push(JSON.parse(JSON.stringify(item))); });
      });
    });
    var haveS = {};
    s.students.forEach(function (st) { haveS[st.id] = 1; });
    sampleStudents().forEach(function (st) { if (!haveS[st.id]) s.students.push(st); });
    if (!s.notices.some(function (n) { return n.id === 'ex-n1'; })) {
      s.notices.push({ id: 'ex-n1', date: '2026-12-07', text: '단톡에 1주차 준비물을 올릴 예정 (예시)', ex: true });
    }
  }
  function blank() {
    return ensureShape({ examplesCleared: false, channels: {}, students: [], prep: {}, topics: {}, followups: [], notices: [] });
  }
  function load() {
    try {
      var raw = JSON.parse(localStorage.getItem(KEY));
      if (raw && raw.channels) state = ensureShape(raw);
      else state = blank();
    } catch (e) { state = blank(); }
    if (!state.examplesCleared) addSamples(state);
    persist();
    return state;
  }
  function persist() {
    try { localStorage.setItem(KEY, JSON.stringify(state)); }
    catch (e) { U.toast('저장 공간이 부족해 저장하지 못했어요'); }
  }
  function clearExamples() {
    if (!confirm('예시 데이터를 지울까요? (예시) 항목만 지우고, 수업 일정·준비물과 직접 입력한 내용은 남습니다.')) return;
    state.examplesCleared = true;
    Object.keys(state.channels).forEach(function (slug) {
      var b = state.channels[slug];
      ['pipeline', 'products', 'ideas'].forEach(function (key) {
        b[key] = (b[key] || []).filter(function (item) { return !item.ex; });
      });
    });
    state.students = state.students.filter(function (st) { return !st.ex; });
    state.notices = state.notices.filter(function (n) { return !n.ex; });
    persist();
    U.toast('예시 데이터를 지웠어요');
    if (w.App && App.render) App.render({ keep: true });
  }
  function restoreExamples() {
    state.examplesCleared = false;
    addSamples(state);
    persist();
    U.toast('예시 데이터를 다시 채웠어요');
    if (w.App && App.render) App.render({ keep: true });
  }
  function exportJson() {
    var blob = new Blob([JSON.stringify({ app: 'jinhee-dashboard', exportedAt: new Date().toISOString(), state: state }, null, 2)], { type: 'application/json' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'jinhee-dashboard-' + new Date().toISOString().slice(0, 10).replace(/-/g, '') + '.json';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
    U.toast('JSON 백업을 내려받았어요');
  }
  function importJson(file) {
    var reader = new FileReader();
    reader.onload = function () {
      try {
        var data = JSON.parse(reader.result);
        var next = data.state || data;
        if (!next || !next.channels) throw new Error('shape');
        if (!confirm('파일 내용으로 이 브라우저의 입력 데이터를 바꿀까요?')) return;
        state = ensureShape(next);
        persist();
        U.toast('가져왔어요');
        if (w.App && App.render) App.render();
      } catch (e) { U.toast('이 파일은 대시보드 백업이 아니에요'); }
    };
    reader.readAsText(file);
  }
  function channelBag(slug) {
    if (!state.channels[slug]) state.channels[slug] = bag();
    return state.channels[slug];
  }
  w.Store = { load: load, persist: persist, clearExamples: clearExamples, restoreExamples: restoreExamples, exportJson: exportJson, importJson: importJson, channelBag: channelBag, get state() { return state; } };
})(window);
