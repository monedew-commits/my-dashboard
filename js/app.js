(function (w) {
  var keepScroll = false;
  w.Data = { cfg: null, live: {}, snaps: {} };

  function route() {
    var hash = location.hash || '#/home';
    if (hash.indexOf('#/class') === 0) return { area: 'class', theme: 'class' };
    var m = hash.match(/^#\/c\/([\w-]+)/);
    if (m) {
      var ch = (Data.cfg && Data.cfg.channels || []).filter(function (c) { return c.slug === m[1]; })[0];
      return { area: 'c', slug: m[1], theme: (ch && ch.theme) || 'shop' };
    }
    return { area: 'home', theme: 'home' };
  }
  function tabs(current) {
    var html = '<a class="tab' + (current.area === 'home' ? ' on' : '') + '" href="#/home">홈</a>';
    ((Data.cfg && Data.cfg.channels) || []).forEach(function (ch) {
      var on = current.area === 'c' && current.slug === ch.slug;
      html += '<a class="tab' + (on ? ' on' : '') + '" data-theme-link="' + U.h(ch.theme) + '" href="#/c/' + U.h(ch.slug) + '">' + U.h(ch.tabLabel || ch.name) + '</a>';
    });
    html += '<a class="tab' + (current.area === 'class' ? ' on' : '') + '" data-theme-link="class" href="#/class">쇼츠 교육 운영</a>';
    document.getElementById('tabs').innerHTML = html;
  }
  function home() {
    var cards = ((Data.cfg && Data.cfg.channels) || []).map(function (ch) {
      var live = Data.live[ch.slug];
      var videos = M.videosOf(live).slice().sort(function (a, b) { return new Date(b.published) - new Date(a.published); });
      var latest = videos[0];
      var body = !ch.verified
        ? '<p>채널 ID가 아직 확인되지 않았습니다. 기획 보드만 쓸 수 있어요.</p>'
        : (!live || !videos.length)
          ? '<p>수집된 영상이 없습니다.</p>'
          : '<p class="latest">' + U.h(latest.title) + '</p><p class="tiny muted">최근 평균 조회 ' + U.num(live.avgViews || 0) + ' · 7일 업로드 ' + videos.filter(function (v) { return M.inDays(v, 7); }).length + '</p>';
      return '<a class="home-card theme-' + U.h(ch.theme) + '" href="#/c/' + U.h(ch.slug) + '"><span class="eyebrow">' + U.h(ch.tabLabel || ch.name) + '</span><strong>' + U.h(ch.name) + '</strong>' + body + '</a>';
    }).join('');
    var students = Store.state.students || [];
    var paid = students.filter(function (s) { return s.paid; }).length;
    var info = DASHBOARD_CONFIG.classInfo;
    var next = info.sessions.filter(function (s) { return s.date >= new Date().toISOString().slice(0, 10); })[0] || info.sessions[0];
    var klass = '<a class="home-card theme-class" href="#/class"><span class="eyebrow">쇼츠 교육 운영</span><strong>' + U.h(info.title) + '</strong><p>' + U.h(next.week) + ' ' + U.h(next.date) + ' ' + U.h(info.when) + '</p><p class="tiny muted">수강생 ' + students.length + '명 · 입금 ' + paid + ' · 미입금 ' + (students.length - paid) + '</p></a>';
    return {
      title: '진희의 대시보드',
      band: '<div class="band-copy"><p class="eyebrow">홈</p><h1>진희의 대시보드</h1><p>채널 운영과 쇼츠 수업은 화면을 나눠 둡니다. 채널 숫자는 공개 데이터, 수강생·기획은 이 브라우저에만 있습니다.</p></div>',
      html: '<div class="home-grid">' + cards + klass + '</div><section class="card pad"><h2>데이터 안내</h2><ul class="plain"><li>스킵금지템 영상 제목·썸네일·조회수·게시 시각은 유튜브 공개 RSS입니다.</li><li>구독자, 채널 총 조회수, 좋아요, 댓글, 영상 길이는 저장소 시크릿 YOUTUBE_API_KEY 가 있을 때 추가됩니다.</li><li>셀럽고수는 같은 이름 채널을 확인하지 못해 아이디가 비어 있습니다. data/youtube/channels.json 을 고치면 같은 화면이 채워집니다.</li><li>수강생 명단과 상품·아이디어는 localStorage 입니다. 상단에서 JSON으로 백업하세요.</li></ul></section>'
    };
  }
  function render(opts) {
    var y = opts && opts.keep ? window.scrollY : 0;
    var current = route();
    document.body.dataset.theme = current.theme;
    tabs(current);
    var view;
    try {
      if (current.area === 'class') view = ClassView.render();
      else if (current.area === 'c') view = ChannelView.render(current.slug);
      else view = home();
    } catch (err) {
      console.error(err);
      view = { title: '오류', band: '<div><h1>화면 오류</h1></div>', html: '<p class="empty">이 화면을 그리지 못했어요.</p>' };
    }
    document.getElementById('band').innerHTML = view.band;
    document.getElementById('main').innerHTML = view.html;
    document.title = view.title || '진희의 대시보드';
    if (opts && opts.keep) window.scrollTo(0, y);
  }
  function field(form, name) {
    var el = form.elements[name];
    return el ? String(el.value || '').trim() : '';
  }
  function onQuiet(el) {
    var s = Store.state;
    var kind = el.dataset.quiet;
    if (kind === 'pipe') {
      var bag = Store.channelBag(el.dataset.slug);
      var item = bag.pipeline.filter(function (x) { return x.id === el.dataset.id; })[0];
      if (!item) return;
      if (el.type === 'checkbox') item[el.dataset.field] = el.checked;
      else item[el.dataset.field] = el.value;
    } else if (kind === 'student') {
      var st = s.students.filter(function (x) { return x.id === el.dataset.id; })[0];
      if (st) st[el.dataset.field] = el.value;
    } else if (kind === 'feedback') {
      var stu = s.students.filter(function (x) { return x.id === el.dataset.id; })[0];
      if (!stu) return;
      stu.assignments = stu.assignments || {};
      var cur = stu.assignments[el.dataset.date] || { status: 'none', feedback: '' };
      cur.feedback = el.value;
      stu.assignments[el.dataset.date] = cur;
    } else if (kind === 'follow') {
      var f = (s.followups || []).filter(function (x) { return x.id === el.dataset.id; })[0];
      if (f) f.note = el.value;
    } else if (kind === 'topic') {
      s.topics[el.dataset.date] = el.value;
    }
    Store.persist();
  }
  function onClick(e) {
    var b = e.target.closest('[data-action]');
    if (!b) return;
    var a = b.dataset.action;
    var s = Store.state;
    if (a === 'export') Store.exportJson();
    else if (a === 'clear') Store.clearExamples();
    else if (a === 'restore') Store.restoreExamples();
    else if (a === 'copy') U.copyText(b.dataset.text || '');
    else if (a === 'sort') {
      if (DashSort.key === b.dataset.key) DashSort.dir = -DashSort.dir;
      else { DashSort.key = b.dataset.key; DashSort.dir = -1; }
      render({ keep: true });
    } else if (a === 'del-pipe') {
      var bag = Store.channelBag(b.dataset.slug);
      bag.pipeline = bag.pipeline.filter(function (x) { return x.id !== b.dataset.id; });
      Store.persist(); render({ keep: true });
    } else if (a === 'del-product') {
      var bp = Store.channelBag(b.dataset.slug);
      bp.products = bp.products.filter(function (x) { return x.id !== b.dataset.id; });
      Store.persist(); render({ keep: true });
    } else if (a === 'del-idea') {
      var bi = Store.channelBag(b.dataset.slug);
      bi.ideas = bi.ideas.filter(function (x) { return x.id !== b.dataset.id; });
      Store.persist(); render({ keep: true });
    } else if (a === 'del-student') {
      if (!confirm('이 수강생을 뺄까요?')) return;
      s.students = s.students.filter(function (x) { return x.id !== b.dataset.id; });
      Store.persist(); render({ keep: true });
    } else if (a === 'del-notice') {
      s.notices = s.notices.filter(function (x) { return x.id !== b.dataset.id; });
      Store.persist(); render({ keep: true });
    } else if (a === 'del-prep') {
      s.prep[b.dataset.date] = (s.prep[b.dataset.date] || []).filter(function (x) { return x.id !== b.dataset.id; });
      Store.persist(); render({ keep: true });
    } else if (a === 'paid') {
      var st = s.students.filter(function (x) { return x.id === b.dataset.id; })[0];
      if (st) st.paid = b.checked;
      Store.persist(); render({ keep: true });
    } else if (a === 'prep') {
      var list = s.prep[b.dataset.date] || [];
      list.forEach(function (item) { if (item.id === b.dataset.id) item.done = b.checked; });
      Store.persist();
    } else if (a === 'follow') {
      (s.followups || []).forEach(function (f) { if (f.id === b.dataset.id) f.done = b.checked; });
      Store.persist();
    }
  }
  function onChange(e) {
    var t = e.target;
    var s = Store.state;
    if (t.dataset.action === 'stage') {
      var bag = Store.channelBag(t.dataset.slug);
      bag.pipeline.forEach(function (item) { if (item.id === t.dataset.id) item.stage = t.value; });
      Store.persist(); render({ keep: true });
    } else if (t.dataset.action === 'att') {
      var st = s.students.filter(function (x) { return x.id === t.dataset.id; })[0];
      if (!st) return;
      st.attendance = st.attendance || {};
      st.attendance[t.dataset.date] = t.value;
      Store.persist();
    } else if (t.dataset.action === 'asg') {
      var stu = s.students.filter(function (x) { return x.id === t.dataset.id; })[0];
      if (!stu) return;
      stu.assignments = stu.assignments || {};
      var cur = stu.assignments[t.dataset.date] || { status: 'none', feedback: '' };
      cur.status = t.value;
      stu.assignments[t.dataset.date] = cur;
      Store.persist();
    } else if (t.dataset.action === 'import' && t.files && t.files[0]) {
      Store.importJson(t.files[0]);
      t.value = '';
    }
  }
  function onSubmit(e) {
    var form = e.target;
    if (!form || !form.dataset || !form.dataset.form) return;
    e.preventDefault();
    var kind = form.dataset.form;
    var s = Store.state;
    if (kind === 'pipe') {
      var title = field(form, 'title');
      if (!title) return;
      Store.channelBag(form.dataset.slug).pipeline.push({
        id: U.uid(), title: title, product: field(form, 'product'), hook: field(form, 'hook'), ref: field(form, 'ref'),
        shopTag: !!(form.elements.shopTag && form.elements.shopTag.checked), due: field(form, 'due'), stage: field(form, 'stage') || '기획',
        celebA: field(form, 'celebA'), celebB: field(form, 'celebB'), menu: field(form, 'menu'), debate: field(form, 'debate'), ex: false
      });
    } else if (kind === 'product') {
      var name = field(form, 'name');
      if (!name) return;
      Store.channelBag(form.dataset.slug).products.push({
        id: U.uid(), name: name, video: field(form, 'video'), price: Number(field(form, 'price')) || 0, rate: Number(field(form, 'rate')) || 0,
        clicks: Number(field(form, 'clicks')) || 0, sales: Number(field(form, 'sales')) || 0, revenue: field(form, 'revenue'), month: field(form, 'month'), ex: false
      });
    } else if (kind === 'idea') {
      var idea = field(form, 'title');
      if (!idea) return;
      Store.channelBag(form.dataset.slug).ideas.push({ id: U.uid(), title: idea, tags: field(form, 'tags'), note: field(form, 'note'), ex: false });
    } else if (kind === 'student') {
      var nm = field(form, 'name');
      if (!nm) return;
      s.students.push({ id: U.uid(), name: nm, contact: field(form, 'contact'), handle: field(form, 'handle'), paid: false, attendance: {}, assignments: {}, memo: '', subs: [], ex: false });
    } else if (kind === 'sub') {
      var n = Number(field(form, 'value'));
      if (!isFinite(n) || field(form, 'value') === '') { U.toast('숫자를 적어 주세요'); return; }
      var st = s.students.filter(function (x) { return x.id === form.dataset.id; })[0];
      if (!st) return;
      var day = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Seoul', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
      st.subs = st.subs || [];
      var last = st.subs[st.subs.length - 1];
      if (last && last.date === day) last.value = Math.round(n);
      else st.subs.push({ date: day, value: Math.round(n) });
    } else if (kind === 'notice') {
      var text = field(form, 'text');
      if (!text) return;
      s.notices.push({ id: U.uid(), date: field(form, 'date'), text: text, ex: false });
    } else if (kind === 'prep') {
      var prep = field(form, 'text');
      if (!prep) return;
      s.prep[form.dataset.date] = s.prep[form.dataset.date] || [];
      s.prep[form.dataset.date].push({ id: U.uid(), text: prep, done: false });
    }
    Store.persist();
    render({ keep: true });
  }
  function start() {
    Store.load();
    document.addEventListener('click', onClick);
    document.addEventListener('change', onChange);
    document.addEventListener('submit', onSubmit);
    document.addEventListener('input', function (e) {
      if (e.target.id === 'video-q') {
        videoQuery = e.target.value.trim();
        document.querySelectorAll('[data-vrow]').forEach(function (row) {
          row.hidden = videoQuery && (row.getAttribute('data-blob') || '').toLowerCase().indexOf(videoQuery.toLowerCase()) < 0;
        });
        return;
      }
      if (e.target.dataset && e.target.dataset.quiet) onQuiet(e.target);
    });
    window.addEventListener('hashchange', function () { render(); window.scrollTo(0, 0); });
    fetch('data/youtube/channels.json', { cache: 'no-cache' }).then(function (r) {
      if (!r.ok) throw new Error('channels');
      return r.json();
    }).then(function (cfg) {
      Data.cfg = cfg;
      var jobs = (cfg.channels || []).map(function (ch) {
        return Promise.all([
          fetch('data/youtube/live/' + ch.slug + '.json', { cache: 'no-cache' }).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; }),
          fetch('data/youtube/live/' + ch.slug + '-snapshots.json', { cache: 'no-cache' }).then(function (r) { return r.ok ? r.json() : { points: [] }; }).catch(function () { return { points: [] }; })
        ]).then(function (pair) { Data.live[ch.slug] = pair[0]; Data.snaps[ch.slug] = pair[1]; });
      });
      return Promise.all(jobs);
    }).then(function () { render(); }).catch(function () {
      document.getElementById('main').innerHTML = '<p class="empty">채널 설정을 읽지 못했습니다.</p>';
    });
  }
  w.App = { render: render, start: start };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})(window);
