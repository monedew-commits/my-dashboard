(function (w) {
  function videosOf(live) { return (live && live.videos) || []; }
  function inDays(v, days) {
    var t = new Date(v.published).getTime();
    return isFinite(t) && (Date.now() - t) <= days * 86400000;
  }
  function commentRate(v) {
    if (v.comments == null || !v.views) return null;
    return v.comments / v.views;
  }
  function engage(v) {
    if (!v.views) return null;
    if (v.likes != null) return (v.likes + (v.comments || 0)) / v.views;
    if (v.starCount != null) return v.starCount / v.views;
    return null;
  }
  function heatmap(videos) {
    var grid = [];
    var d, h;
    for (d = 0; d < 7; d++) { grid[d] = []; for (h = 0; h < 24; h++) grid[d][h] = 0; }
    videos.forEach(function (v) {
      var k = U.kst(v.published);
      if (!k.date) return;
      grid[k.dow][k.hour] += 1;
    });
    return grid;
  }
  function streak(videos) {
    var days = {};
    videos.forEach(function (v) { var k = U.kst(v.published); if (k.date) days[k.date] = 1; });
    var list = Object.keys(days).sort();
    if (!list.length) return 0;
    var n = 1;
    for (var i = list.length - 1; i > 0; i--) {
      var a = new Date(list[i] + 'T00:00:00+09:00').getTime();
      var b = new Date(list[i - 1] + 'T00:00:00+09:00').getTime();
      if (Math.round((a - b) / 86400000) === 1) n += 1;
      else break;
    }
    return n;
  }
  function goalValue(metric, live) {
    var stats = (live && live.statistics) || {};
    var videos = videosOf(live);
    if (metric === 'subscribers') return stats.subscriberCount == null ? null : stats.subscriberCount;
    if (metric === 'avgComments') {
      var cs = videos.map(function (v) { return v.comments; }).filter(function (n) { return n != null; });
      return cs.length ? U.avg(cs) : null;
    }
    if (metric === 'commentRatePct') {
      var rs = videos.map(commentRate).filter(function (n) { return n != null; });
      return rs.length ? U.avg(rs) * 100 : null;
    }
    if (metric === 'avgViews') return videos.length ? U.avg(videos.map(function (v) { return v.views || 0; })) : null;
    return null;
  }
  function snapDelta(snaps, field) {
    var pts = ((snaps && snaps.points) || []).filter(function (p) { return p[field] != null; });
    if (pts.length < 2) return { curr: pts.length ? pts[pts.length - 1][field] : null, prev: null, series: pts.map(function (p) { return p[field]; }) };
    return { curr: pts[pts.length - 1][field], prev: pts[pts.length - 2][field], series: pts.map(function (p) { return p[field]; }) };
  }
  w.M = { videosOf: videosOf, inDays: inDays, commentRate: commentRate, engage: engage, heatmap: heatmap, streak: streak, goalValue: goalValue, snapDelta: snapDelta };
})(window);
