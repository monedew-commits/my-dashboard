/* 진입점: 모달 폼, 이벤트, 부팅. 상태는 duo-store.js, 화면은 duo-views.js 입니다. */
(function () {
  'use strict';
  var D = window.Duo, h = D.h, ui = D.ui;
  var modalOpener = null;

  function toast(msg) {
    var t = document.getElementById('toast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { t.classList.remove('show'); }, 2600);
  }
  D.onError = toast;

  function render() {
    var items = [['home', '🏠', '홈'], ['schedule', '📅', '쇼츠 일정'], ['money', '💰', '수익 내역'], ['class', '🎓', '숏지니 교육']];
    document.getElementById('tabs').innerHTML = items.map(function (it) {
      var on = ui.tab === it[0];
      return '<button type="button" class="tab' + (on ? ' on' : '') + '" data-tab="' + it[0] + '"' + (on ? ' aria-current="page"' : '') + '><span class="ico" aria-hidden="true">' + it[1] + '</span><span class="lbl">' + it[2] + '</span></button>';
    }).join('');
    document.getElementById('main').innerHTML = (D.views[ui.tab] || D.views.home)();
    var clr = document.querySelector('[data-action="clear"]');
    if (clr) clr.hidden = !D.hasExamples();
  }
  function save(msg) {
    D.persist();
    render();
    if (msg) toast(msg);
  }

  /* ---------- 모달 폼 ---------- */
  function control(f, v) {
    var id = 'f-' + f.name, req = f.required ? ' required' : '';
    var common = ' id="' + id + '" name="' + f.name + '"' + req;
    if (f.type === 'select') {
      var opts = f.options.slice();
      if (v !== '' && v != null && !opts.some(function (o) { return o[0] === v; })) opts.push([v, v]);
      return '<select' + common + '>' + opts.map(function (o) { return '<option value="' + h(o[0]) + '"' + (String(v) === String(o[0]) ? ' selected' : '') + '>' + h(o[1]) + '</option>'; }).join('') + '</select>';
    }
    if (f.type === 'textarea') return '<textarea' + common + ' maxlength="' + (f.max || 300) + '" rows="3"' + (f.placeholder ? ' placeholder="' + h(f.placeholder) + '"' : '') + '>' + h(v) + '</textarea>';
    var attrs = f.type === 'number' ? ' type="number" inputmode="numeric" step="' + (f.step || 1) + '"' + (f.min != null ? ' min="' + f.min + '"' : '') + (f.maxv != null ? ' max="' + f.maxv + '"' : '') :
      f.type === 'date' ? ' type="date"' : ' type="text" maxlength="' + (f.max || 60) + '" autocomplete="off"';
    return '<input' + common + attrs + ' value="' + h(v) + '"' + (f.placeholder ? ' placeholder="' + h(f.placeholder) + '"' : '') + '>';
  }
  function closeModal() {
    var m = document.querySelector('.modal-back');
    if (m) m.remove();
    document.body.classList.remove('modal-open');
    if (modalOpener && document.contains(modalOpener)) modalOpener.focus();
    modalOpener = null;
  }
  // cfg: { title, fields:[{name,label,type,required,...}], values, onSave(vals), onDelete }
  function openModal(cfg) {
    closeModal();
    modalOpener = document.activeElement;
    var back = document.createElement('div');
    back.className = 'modal-back';
    back.innerHTML = '<form class="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title" novalidate><h2 id="modal-title">' + h(cfg.title) + '</h2>' +
      cfg.fields.map(function (f) {
        var v = cfg.values && cfg.values[f.name] != null ? cfg.values[f.name] : (f.def != null ? f.def : '');
        return '<label class="fld" for="f-' + f.name + '"><span>' + h(f.label) + (f.required ? ' <em aria-hidden="true">*</em>' : ' <small class="muted">(선택)</small>') + '</span>' + control(f, v) + '<small class="err" data-err="' + f.name + '" role="alert"></small></label>';
      }).join('') +
      '<div class="modal-acts"><button type="submit" class="btn">저장</button><button type="button" class="btn ghost" data-act="modal-cancel">취소</button>' +
      (cfg.onDelete ? '<button type="button" class="btn danger" data-act="modal-del">삭제</button>' : '') + '</div></form>';
    document.body.appendChild(back);
    document.body.classList.add('modal-open');
    var form = back.querySelector('form');
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var vals = {}, ok = true, first = null;
      cfg.fields.forEach(function (f) {
        var el = form.elements[f.name], v = String(el.value || '').trim(), msg = '';
        if (f.required && !v) msg = f.label + '을(를) 입력해 주세요';
        else if (v && f.type === 'date' && !/^\d{4}-\d{2}-\d{2}$/.test(v)) msg = '날짜를 확인해 주세요';
        else if (v && f.type === 'number') {
          var n = Number(v);
          if (!isFinite(n)) msg = '숫자만 입력해 주세요';
          else if (f.min != null && n < f.min) msg = f.min + ' 이상으로 입력해 주세요';
          else if (f.maxv != null && n > f.maxv) msg = f.maxv + ' 이하로 입력해 주세요';
        }
        form.querySelector('[data-err="' + f.name + '"]').textContent = msg;
        el.setAttribute('aria-invalid', msg ? 'true' : 'false');
        if (msg) { ok = false; first = first || el; }
        vals[f.name] = v;
      });
      if (!ok) { first.focus(); return; }
      var res = cfg.onSave(vals);
      if (res === false) return;
      closeModal();
    });
    back.addEventListener('mousedown', function (e) { if (e.target === back) closeModal(); });
    form.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeModal(); });
    form.querySelector('[data-act="modal-cancel"]').addEventListener('click', closeModal);
    var del = form.querySelector('[data-act="modal-del"]');
    if (del) del.addEventListener('click', function () { if (cfg.onDelete()) closeModal(); });
    var firstEl = form.querySelector('input, select, textarea');
    if (firstEl) firstEl.focus();
  }

  /* ---------- 항목별 폼 정의 ---------- */
  function find(list, id) { for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i]; return null; }
  function chOptions() { return D.CHANNELS.map(function (c) { return [c.id, c.name]; }); }
  function srcOptions() { return D.SOURCES.map(function (n) { return [n, n]; }); }

  var KINDS = {
    quest: {
      label: '퀘스트', list: function (s) { return s.quests; },
      fields: [{ name: 'text', label: '할 일', type: 'text', required: true, max: 80 }],
      toForm: function (it) { return { text: it.text }; },
      make: function (v) { return { text: v.text, done: false, doneAt: '', xp: false, ex: false }; },
      apply: function (it, v) { it.text = v.text; },
      confirmDel: '이 퀘스트를 삭제할까요?'
    },
    schedule: {
      label: '쇼츠 일정', list: function (s) { return s.schedule; },
      fields: function () {
        return [
          { name: 'channel', label: '채널', type: 'select', options: chOptions(), required: true },
          { name: 'status', label: '상태', type: 'select', options: D.STATUS, required: true },
          { name: 'date', label: '날짜', type: 'date', required: true },
          { name: 'title', label: '제목', type: 'text', required: true, max: 80 },
          { name: 'memo', label: '메모', type: 'textarea', max: 300 }];
      },
      defaults: function () { return { channel: ui.ch !== 'all' ? ui.ch : 'skip', status: ui.st !== 'all' ? ui.st : 'plan', date: D.today() }; },
      toForm: function (it) { return it; },
      make: function (v) { return { channel: v.channel, status: v.status, date: v.date, title: v.title, memo: v.memo, ex: false }; },
      apply: function (it, v) { it.channel = v.channel; it.status = v.status; it.date = v.date; it.title = v.title; it.memo = v.memo; },
      confirmDel: '이 일정을 삭제할까요?'
    },
    revenue: {
      label: '수익', list: function (s) { return s.revenue; },
      fields: function () {
        return [
          { name: 'date', label: '날짜', type: 'date', required: true },
          { name: 'source', label: '출처', type: 'select', options: srcOptions(), required: true },
          { name: 'amount', label: '금액(원)', type: 'number', required: true, min: 0, step: 100 },
          { name: 'memo', label: '메모', type: 'text', max: 100 }];
      },
      defaults: function () { return { date: ui.month === D.today().slice(0, 7) ? D.today() : ui.month + '-01', source: D.SOURCES[0] }; },
      toForm: function (it) { return it; },
      make: function (v) { return { date: v.date, source: v.source, amount: Math.round(Number(v.amount)), memo: v.memo, ex: false }; },
      apply: function (it, v) { it.date = v.date; it.source = v.source; it.amount = Math.round(Number(v.amount)); it.memo = v.memo; },
      afterSave: function (v) { ui.month = v.date.slice(0, 7); },
      confirmDel: '이 수익 내역을 삭제할까요?'
    },
    student: {
      label: '수강생', list: function (s) { return s.students; },
      fields: [
        { name: 'name', label: '이름', type: 'text', required: true, max: 30 },
        { name: 'contact', label: '연락처 메모', type: 'text', max: 200, placeholder: '전화번호 등 (이 브라우저에만 저장)' },
        { name: 'pay', label: '결제 상태', type: 'select', options: D.PAY, required: true },
        { name: 'progress', label: '진행률 직접 입력(%)', type: 'number', min: 0, maxv: 100, placeholder: '비우면 출석·과제로 자동 계산' },
        { name: 'note', label: '진도 메모', type: 'textarea', max: 500 }],
      defaults: function () { return { pay: 'unpaid' }; },
      toForm: function (it) { return { name: it.name, contact: it.contact, pay: it.pay, progress: it.progress === null ? '' : it.progress, note: it.note }; },
      make: function (v) { return { name: v.name, contact: v.contact, pay: v.pay, progress: v.progress === '' ? null : Math.round(Number(v.progress)), note: v.note, attendance: {}, homework: {}, ex: false }; },
      apply: function (it, v) { it.name = v.name; it.contact = v.contact; it.pay = v.pay; it.progress = v.progress === '' ? null : Math.round(Number(v.progress)); it.note = v.note; },
      confirmDel: '이 수강생과 출석·과제 기록을 삭제할까요?'
    },
    session: {
      label: '교육 회차', list: function (s) { return s.sessions; },
      fields: [
        { name: 'week', label: '회차 이름', type: 'text', max: 20, placeholder: '예: 1주차' },
        { name: 'date', label: '날짜', type: 'date', required: true },
        { name: 'time', label: '시간', type: 'text', max: 30, placeholder: '예: 월요일 08:00-10:00' },
        { name: 'title', label: '수업 주제', type: 'text', required: true, max: 80 },
        { name: 'place', label: '장소(다르면 입력)', type: 'text', max: 120, placeholder: '비우면 교육 기본 장소' },
        { name: 'memo', label: '메모', type: 'textarea', max: 300 }],
      defaults: function () {
        var s = D.state.sessions, last = s[s.length - 1];
        return { date: last ? D.addDays(last.date, 7) : D.today(), time: '08:00-10:00', week: (s.length + 1) + '주차' };
      },
      toForm: function (it) { return it; },
      make: function (v) { return { id: D.uid(), date: v.date, week: v.week, time: v.time, title: v.title, place: v.place, memo: v.memo }; },
      apply: function (it, v) { it.date = v.date; it.week = v.week; it.time = v.time; it.title = v.title; it.place = v.place; it.memo = v.memo; },
      afterSave: function (v, it) { D.sortSessions(); if (!D.state.curriculum[it.id]) D.state.curriculum[it.id] = []; },
      remove: function (id) { D.removeSession(id); },
      confirmDel: '이 회차와 커리큘럼, 수강생의 해당 출석·과제 기록을 삭제할까요?'
    },
    followup: {
      label: '사후관리', list: function (s) { return s.followups; },
      fields: [
        { name: 'date', label: '날짜', type: 'date', required: true },
        { name: 'title', label: '내용', type: 'text', required: true, max: 60 }],
      defaults: function () { return { date: D.today(), title: '줌 사후관리' }; },
      toForm: function (it) { return it; },
      make: function (v) { return { date: v.date, title: v.title, done: false }; },
      apply: function (it, v) { it.date = v.date; it.title = v.title; },
      confirmDel: '이 사후관리 일정을 삭제할까요?'
    }
  };

  function fieldsOf(k) { return typeof k.fields === 'function' ? k.fields() : k.fields; }

  function openKind(kind, id) {
    var s = D.state, k = KINDS[kind], it = null;
    if (kind === 'class') return openClass();
    if (kind === 'citem') return openCItem(id);
    if (id) { it = find(k.list(s), id); if (!it) return; }
    openModal({
      title: k.label + (it ? ' 수정' : ' 추가'),
      fields: fieldsOf(k),
      values: it ? k.toForm(it) : (k.defaults ? k.defaults() : {}),
      onSave: function (v) {
        var target = it;
        if (it) {
          k.apply(it, v);
          if (it.ex) it.ex = false; // 직접 고친 예시는 내 데이터가 됩니다
        } else {
          target = k.make(v);
          if (!target.id) target.id = D.uid();
          if (kind === 'quest') k.list(s).unshift(target); else k.list(s).push(target);
        }
        if (k.afterSave) k.afterSave(v, target);
        save(it ? '수정했어요' : '추가했어요');
      },
      onDelete: it ? function () { return removeKind(kind, id); } : null
    });
  }
  function removeKind(kind, id) {
    var k = KINDS[kind], s = D.state;
    if (kind === 'citem') {
      var p = id.split('|');
      if (!confirm('이 항목을 삭제할까요?')) return false;
      s.curriculum[p[0]] = (s.curriculum[p[0]] || []).filter(function (c) { return c.id !== p[1]; });
    } else {
      if (!confirm(k.confirmDel)) return false;
      if (k.remove) k.remove(id);
      else {
        var arr = k.list(s), i = arr.map(function (x) { return x.id; }).indexOf(id);
        if (i >= 0) arr.splice(i, 1);
      }
    }
    save('삭제했어요');
    return true;
  }
  function openClass() {
    var info = D.state.classInfo;
    openModal({
      title: '교육 정보 수정',
      fields: [
        { name: 'title', label: '교육 이름', type: 'text', required: true, max: 60 },
        { name: 'when', label: '일시', type: 'text', max: 60, placeholder: '예: 매주 월요일 8시~10시' },
        { name: 'place', label: '장소', type: 'text', max: 120 },
        { name: 'fee', label: '수강료(원)', type: 'number', required: true, min: 0, step: 10000 },
        { name: 'followStart', label: '사후관리 시작', type: 'date' },
        { name: 'followEnd', label: '사후관리 끝', type: 'date' },
        { name: 'followNote', label: '사후관리 안내', type: 'textarea', max: 300 }],
      values: info,
      onSave: function (v) {
        D.state.classInfo = { title: v.title, when: v.when, place: v.place, fee: Math.round(Number(v.fee)), followStart: v.followStart, followEnd: v.followEnd, followNote: v.followNote };
        save('수정했어요');
      }
    });
  }
  function openCItem(id) {
    var p = id.split('|'), c = find(D.state.curriculum[p[0]] || [], p[1]);
    if (!c) return;
    openModal({
      title: '커리큘럼 항목 수정',
      fields: [{ name: 'text', label: '항목', type: 'text', required: true, max: 120 }],
      values: { text: c.text },
      onSave: function (v) { c.text = v.text; save('수정했어요'); },
      onDelete: function () { return removeKind('citem', id); }
    });
  }

  /* ---------- 백업 / 가져오기 ---------- */
  function exportJson() {
    var blob = new Blob([D.exportText()], { type: 'application/json' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'jinhee-dashboard-' + D.today() + '.json';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
    toast('백업 파일을 받았어요');
  }
  function importJson(file) {
    if (file.size > 5 * 1024 * 1024) { toast('파일이 너무 커요 (5MB 이하)'); return; }
    var reader = new FileReader();
    reader.onerror = function () { toast('파일을 읽지 못했어요'); };
    reader.onload = function () {
      var next;
      try { next = D.parseBackup(String(reader.result)); }
      catch (e) { toast('가져오기 실패: ' + e.message); return; }
      if (!confirm('이 브라우저의 기록을 백업 파일 내용으로 바꿀까요? (지금 기록은 사라져요)')) return;
      if (D.replaceState(next)) { render(); toast('가져왔어요'); }
    };
    reader.readAsText(file);
  }

  /* ---------- 이벤트 ---------- */
  document.addEventListener('click', function (e) {
    var tab = e.target.closest('[data-tab]');
    if (tab) { location.hash = '#/' + tab.dataset.tab; return; }
    var b = e.target.closest('[data-act], [data-action]');
    if (!b || b.closest('.modal')) return;
    var d = b.dataset, s = D.state;
    if (d.action === 'export') return exportJson();
    if (d.action === 'clear') {
      if (!confirm('예시 데이터를 지울까요? 직접 적은 내용은 남아요.')) return;
      D.clearExamples(); render(); toast('예시 데이터를 지웠어요');
      return;
    }
    switch (d.act) {
      case 'add': openKind(d.kind); break;
      case 'edit': openKind(d.kind, d.id); break;
      case 'del': removeKind(d.kind, d.id); break;
      case 'fch': ui.ch = d.v; render(); break;
      case 'fst': ui.st = d.v; render(); break;
      case 'reset-filter': ui.ch = 'all'; ui.st = 'all'; render(); break;
      case 'week': ui.weekShift += Number(d.v); render(); break;
      case 'month': ui.month = D.monthShift(ui.month, Number(d.v)); render(); break;
      case 'month-set': ui.month = d.v; render(); break;
      case 'status':
        var it = find(s.schedule, d.id);
        if (it && it.status !== d.v) { it.status = d.v; save(); toast('상태: ' + D.labelOf(D.STATUS, d.v)); }
        break;
      case 'clear-done':
        if (confirm('완료한 퀘스트를 목록에서 지울까요? (받은 XP는 그대로예요)')) {
          s.quests = s.quests.filter(function (q) { return !q.done; });
          save('정리했어요');
        }
        break;
    }
  });
  document.addEventListener('change', function (e) {
    var t = e.target, d = t.dataset, s = D.state;
    if (d.action === 'import') { if (t.files && t.files[0]) importJson(t.files[0]); t.value = ''; return; }
    if (!d.chg) return;
    var stu = d.id ? find(s.students, d.id) : null;
    switch (d.chg) {
      case 'quest': D.toggleQuest(d.id, t.checked); save(t.checked ? '+' + D.XP_PER_QUEST + ' XP!' : ''); break;
      case 'weekGoal': s.weekGoal = Math.max(1, Math.min(99, Math.round(Number(t.value)) || 5)); save(); break;
      case 'monthGoal': s.monthGoals[ui.month] = Math.max(0, Math.round(Number(t.value)) || 0); save('목표를 저장했어요'); break;
      case 'citem': var c = find(s.curriculum[d.sid] || [], d.id); if (c) { c.done = t.checked; save(); } break;
      case 'followup': var f = find(s.followups, d.id); if (f) { f.done = t.checked; save(); } break;
      case 'pay': if (stu) { stu.pay = t.value; save(); } break;
      case 'att': if (stu) { if (t.value) stu.attendance[d.sid] = t.value; else delete stu.attendance[d.sid]; save(); } break;
      case 'hw': if (stu) { if (t.checked) stu.homework[d.sid] = true; else delete stu.homework[d.sid]; save(); } break;
    }
  });
  document.addEventListener('submit', function (e) {
    var form = e.target, kind = form.dataset && form.dataset.form;
    if (!kind) return;
    e.preventDefault();
    var text = String((form.elements.text && form.elements.text.value) || '').trim();
    if (!text) { toast('내용을 입력해 주세요'); return; }
    var s = D.state;
    if (kind === 'quick-quest') s.quests.unshift({ id: D.uid(), text: text, done: false, doneAt: '', xp: false, ex: false });
    else if (kind === 'citem') {
      var sid = form.dataset.sid;
      (s.curriculum[sid] = s.curriculum[sid] || []).push({ id: D.uid(), text: text, done: false });
    }
    save();
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && document.querySelector('.modal-back')) closeModal();
  });

  function readTab() {
    var name = (location.hash || '#/home').replace('#/', '');
    if (D.views[name]) ui.tab = name;
  }
  window.addEventListener('hashchange', function () { readTab(); render(); window.scrollTo(0, 0); });

  D.load();
  readTab();
  render();
  // 스킵금지템 공개 RSS 스냅샷 (data/youtube/live/*.json, 워크플로가 갱신)
  fetch('data/youtube/live/skip.json', { cache: 'no-cache' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (json) {
    if (!json) return;
    D.videos = Array.isArray(json.videos) ? json.videos : [];
    render();
  }).catch(function () {});
  fetch('data/youtube/live/celeb.json', { cache: 'no-cache' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (json) {
    D.note = (json && json.verifyNote) || '';
    if (ui.tab === 'schedule' && !document.querySelector('.modal-back')) render();
  }).catch(function () {});
})();
