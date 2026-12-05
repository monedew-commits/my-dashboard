(function (w) {
  function h(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function num(n) {
    var x = Number(n);
    if (!isFinite(x)) return '—';
    return Math.round(x).toLocaleString('ko-KR');
  }
  function won(n) {
    var x = Number(n);
    if (!isFinite(x)) return '—';
    return Math.round(x).toLocaleString('ko-KR') + '원';
  }
  function uid() {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  }
  function kst(iso) {
    var d = new Date(iso);
    var names = ['월', '화', '수', '목', '금', '토', '일'];
    if (isNaN(d.getTime())) return { date: '', hour: 0, dow: 0, wname: '', label: '' };
    var date = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Seoul', year: 'numeric', month: '2-digit', day: '2-digit' }).format(d);
    var hour = Number(new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Seoul', hour: '2-digit', hourCycle: 'h23' }).format(d));
    var wd = new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Seoul', weekday: 'short' }).format(d);
    var map = { Mon: 0, Tue: 1, Wed: 2, Thu: 3, Fri: 4, Sat: 5, Sun: 6 };
    var dow = map[wd] == null ? 0 : map[wd];
    var label = new Intl.DateTimeFormat('ko-KR', { timeZone: 'Asia/Seoul', month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(d);
    return { date: date, hour: hour, dow: dow, wname: names[dow], label: label };
  }
  function median(arr) {
    var a = arr.filter(function (n) { return isFinite(n); }).slice().sort(function (x, y) { return x - y; });
    if (!a.length) return 0;
    var m = Math.floor(a.length / 2);
    return a.length % 2 ? a[m] : (a[m - 1] + a[m]) / 2;
  }
  function avg(arr) {
    var a = arr.filter(function (n) { return isFinite(n); });
    if (!a.length) return 0;
    return a.reduce(function (s, n) { return s + n; }, 0) / a.length;
  }
  function spark(values, color) {
    var vals = values.filter(function (n) { return isFinite(n); });
    if (!vals.length) return '';
    var width = 120, height = 36;
    var min = Math.min.apply(null, vals), max = Math.max.apply(null, vals), span = (max - min) || 1;
    var pts = vals.map(function (v, i) {
      var x = vals.length === 1 ? width / 2 : (i * (width / (vals.length - 1)));
      var y = height - 3 - ((v - min) / span) * (height - 8);
      return x.toFixed(1) + ',' + y.toFixed(1);
    }).join(' ');
    return '<svg class="spark" viewBox="0 0 ' + width + ' ' + height + '" width="' + width + '" height="' + height + '" aria-hidden="true"><polyline fill="none" stroke="' + (color || 'currentColor') + '" stroke-width="2" points="' + pts + '"/></svg>';
  }
  function toast(msg) {
    var t = document.getElementById('toast');
    if (!t) return;
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { t.classList.remove('show'); }, 2200);
  }
  function copyText(text) {
    var done = function () { toast('복사했어요'); };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done).catch(function () { fallback(text, done); });
    } else fallback(text, done);
  }
  function fallback(text, done) {
    var ta = document.createElement('textarea');
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand('copy'); done(); } catch (e) { toast('복사하지 못했어요'); }
    ta.remove();
  }
  function dur(sec) {
    if (sec == null || !isFinite(sec)) return '';
    var s = Math.round(sec);
    var m = Math.floor(s / 60);
    var r = s % 60;
    return m + ':' + (r < 10 ? '0' : '') + r;
  }
  function pct(n) {
    if (n == null || !isFinite(n)) return '—';
    return (Math.round(n * 1000) / 10).toLocaleString('ko-KR') + '%';
  }
  function speed(v) {
    var t = new Date(v.published).getTime();
    if (!isFinite(t)) return null;
    var hours = Math.max(1 / 60, (Date.now() - t) / 36e5);
    return (Number(v.views) || 0) / hours;
  }
  function fmtSpeed(n) {
    if (n == null || !isFinite(n)) return '—';
    if (n >= 100) return num(n) + '/시';
    return (Math.round(n * 10) / 10).toLocaleString('ko-KR') + '/시';
  }
  w.U = { h: h, num: num, won: won, uid: uid, kst: kst, median: median, avg: avg, spark: spark, toast: toast, copyText: copyText, dur: dur, pct: pct, speed: speed, fmtSpeed: fmtSpeed };
})(window);
