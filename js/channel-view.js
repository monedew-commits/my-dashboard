(function (w) {
  var STAGES = ['기획', '대본', '제작', '편집', '업로드'];

  function channelBySlug(slug) {
    var list = (Data.cfg && Data.cfg.channels) || [];
    for (var i = 0; i < list.length; i++) if (list[i].slug === slug) return list[i];
    return null;
  }
  function deltaHtml(curr, prev, suffix) {
    if (curr == null || prev == null) return '<span class="muted">첫 기록 이후부터 비교돼요</span>';
    var d = curr - prev;
    if (d === 0) return '<span class="flat">직전과 같음</span>';
    var cls = d > 0 ? 'up' : 'down';
    return '<span class="' + cls + '">' + (d > 0 ? '▲ ' : '▼ ') + U.num(Math.abs(d)) + (suffix || '') + '</span> <span class="muted">직전 스냅샷 대비</span>';
  }
  function apiNote(ch, live) {
    var focus = ch.features && ch.features.comments;
    var base = '채널 숫자는 공개 RSS로 배포할 때 갱신됩니다. 입력한 기획·아이디어는 이 브라우저에만 저장됩니다.';
    if (live && live.api) return base + ' 구독자·좋아요·댓글·길이는 YouTube Data API 값입니다.';
    var extra = focus ? ' 댓글 수, 댓글률, 구독자 추이는 API 키가 있어야 채워집니다.' : ' 구독자, 채널 총 조회수, 좋아요, 댓글, 영상 길이는 API 키가 있어야 채워집니다.';
    return base + extra + ' 저장소 Settings → Secrets → Actions 에 이름 YOUTUBE_API_KEY 로 넣고 워크플로를 다시 실행하세요. 키는 코드에 넣지 마세요.';
  }
  function unverified(ch) {
    return '<section class="card pad warn-card"><h2>채널 ID를 확인해 주세요</h2><p>' + U.h(ch.verifyNote || 'data/youtube/channels.json 에서 이 채널의 channelId와 verified를 채워 주세요.') + '</p><p class="mono">data/youtube/channels.json → slug "' + U.h(ch.slug) + '" → channelId, verified: true</p><p class="data-note">확인되기 전에는 영상을 받아 오지 않습니다. 이름이 비슷한 다른 채널을 임의로 연결하지 않았어요.</p></section>';
  }
  function kpis(ch, live, snaps) {
    var videos = M.videosOf(live);
    var stats = (live && live.statistics) || {};
    var views = videos.map(function (v) { return v.views || 0; });
    var sub = M.snapDelta(snaps, 'subscribers');
    var avgSnap = M.snapDelta(snaps, 'avgViews');
    var comments = ch.features && ch.features.comments;
    var tiles = [];
    tiles.push(tile('구독자', stats.subscriberCount == null ? '—' : U.num(stats.subscriberCount), stats.subscriberCount == null ? 'API 키 필요' : deltaHtml(sub.curr, sub.prev), U.spark(sub.series)));
    if (comments) {
      var avgC = M.goalValue('avgComments', live);
      var rate = M.goalValue('commentRatePct', live);
      tiles.push(tile('구독 증감', sub.curr == null || sub.prev == null ? '—' : ((sub.curr - sub.prev > 0 ? '+' : '') + U.num(sub.curr - sub.prev)), '하루 스냅샷 차이 · API', U.spark(sub.series)));
      tiles.push(tile('최근 평균 댓글', avgC == null ? '—' : U.num(avgC), avgC == null ? 'API 키 필요' : '최근 피드 평균'));
      tiles.push(tile('평균 댓글률', rate == null ? '—' : (Math.round(rate * 10) / 10).toLocaleString('ko-KR') + '%', rate == null ? '댓글÷조회 · API' : '댓글 수 ÷ 조회수'));
    }
    tiles.push(tile(stats.viewCount == null ? '최근 피드 조회 합' : '채널 총 조회수', U.num(stats.viewCount == null ? (live && live.recentViews) || 0 : stats.viewCount), stats.viewCount == null ? 'RSS 최근 ' + videos.length + '개 합' : 'API'));
    tiles.push(tile(stats.videoCount == null ? '피드 영상 수' : '채널 영상 수', U.num(stats.videoCount == null ? videos.length : stats.videoCount), stats.videoCount == null ? 'RSS는 최근 약 15개' : 'API'));
    tiles.push(tile('7일 업로드', U.num(videos.filter(function (v) { return M.inDays(v, 7); }).length), '28일 ' + videos.filter(function (v) { return M.inDays(v, 28); }).length + '개 · 피드 기준'));
    tiles.push(tile('최근 평균 조회', videos.length ? U.num(U.avg(views)) : '—', deltaHtml(avgSnap.curr, avgSnap.prev), U.spark(avgSnap.series.length ? avgSnap.series : views.slice().reverse())));
    return '<div class="kpis">' + tiles.join('') + '</div><p class="data-note">' + U.h(apiNote(ch, live)) + '</p>';
  }
  function tile(label, value, note, spark) {
    return '<article class="kpi"><span class="kpi-k">' + U.h(label) + '</span><strong class="kpi-v">' + value + '</strong><span class="kpi-d">' + (note || '') + '</span>' + (spark || '') + '</article>';
  }
  function table(ch, live) {
    var videos = M.videosOf(live).slice();
    var key = DashSort.key;
    var dir = DashSort.dir;
    function val(v) {
      if (key === 'published') return new Date(v.published).getTime() || 0;
      if (key === 'views') return v.views || 0;
      if (key === 'likes') return v.likes != null ? v.likes : (v.starCount || -1);
      if (key === 'comments') return v.comments == null ? -1 : v.comments;
      if (key === 'commentRate') return M.commentRate(v) == null ? -1 : M.commentRate(v);
      if (key === 'engage') return M.engage(v) == null ? -1 : M.engage(v);
      if (key === 'speed') return U.speed(v) || 0;
      return 0;
    }
    videos.sort(function (a, b) { return (val(a) - val(b)) * dir; });
    var viewNums = M.videosOf(live).map(function (v) { return v.views || 0; });
    var med = U.median(viewNums);
    var max = viewNums.length ? Math.max.apply(null, viewNums) : 0;
    var min = viewNums.length ? Math.min.apply(null, viewNums) : 0;
    var comments = ch.features && ch.features.comments;
    function th(k, label) {
      var on = DashSort.key === k ? ' on' : '';
      var arrow = DashSort.key === k ? (DashSort.dir < 0 ? ' ↓' : ' ↑') : '';
      return '<th><button type="button" class="sort' + on + '" data-action="sort" data-key="' + k + '">' + label + arrow + '</button></th>';
    }
    var head = '<tr><th>영상</th>' + th('published', '업로드') + th('views', '조회수') + (comments ? th('comments', '댓글') + th('commentRate', '댓글률') : '') + th('likes', '좋아요') + th('engage', '참여') + th('speed', '속도') + '<th>길이</th></tr>';
    var body = videos.map(function (v) {
      var k = U.kst(v.published);
      var cls = '';
      if (max !== min && v.views === max) cls = 'top';
      else if (max !== min && v.views === min) cls = 'bot';
      var vs = v.views > med ? '중앙값 위' : v.views < med ? '중앙값 아래' : '중앙값';
      var like = v.likes != null ? U.num(v.likes) : (v.starCount != null ? U.num(v.starCount) + ' <span class="chip">RSS</span>' : '—');
      var cmt = v.comments == null ? '—' : U.num(v.comments);
      var rate = M.commentRate(v);
      var eng = M.engage(v);
      var engNote = v.likes != null ? '' : (v.starCount != null ? '<span class="chip">RSS</span>' : '');
      var badge = v.isShort ? '<span class="chip">쇼츠</span>' : (v.isShort === false ? '<span class="chip gray">일반</span>' : '');
      return '<tr class="' + cls + '" data-vrow data-blob="' + U.h((v.title || '') + ' ' + (v.id || '')) + '"><td class="vid"><img src="' + U.h(v.thumbnail) + '" alt="" width="96" height="54"><div><a href="' + U.h(v.url) + '" target="_blank" rel="noopener noreferrer">' + U.h(v.title) + '</a><div class="muted tiny">' + badge + ' ' + U.h(vs) + (cls === 'top' ? ' · 상위' : cls === 'bot' ? ' · 하위' : '') + '</div></div></td><td>' + U.h(k.label) + '</td><td class="num">' + U.num(v.views) + '</td>' + (comments ? '<td class="num">' + cmt + '</td><td class="num">' + (rate == null ? '—' : U.pct(rate)) + '</td>' : '') + '<td class="num">' + like + '</td><td class="num">' + (eng == null ? '—' : U.pct(eng)) + ' ' + engNote + '</td><td class="num">' + U.fmtSpeed(U.speed(v)) + '</td><td>' + U.h(U.dur(v.durationSec) || (v.isShort ? '≤3분' : '—')) + '</td></tr>';
    }).join('');
    var foot = comments
      ? '댓글·댓글률은 API 키가 있을 때만 숫자가 있습니다. 좋아요 칸의 RSS는 공개 피드의 별점 수이며, 대체로 좋아요 수와 같습니다.'
      : '좋아요에 RSS가 붙으면 공개 피드의 별점 수입니다. 댓글 수와 영상 길이는 API 키가 있을 때 채워집니다. 상위·하위는 이 표의 조회수 최대·최소이고, 중앙값은 ' + U.num(med) + '회입니다.';
    return '<section class="card pad"><div class="card-h"><h2>최근 쇼츠 성과</h2><input id="video-q" type="search" placeholder="제목 검색" aria-label="제목 검색" value="' + U.h(videoQuery) + '"></div><div class="table-wrap"><table class="grid-table"><thead>' + head + '</thead><tbody>' + (body || '<tr><td colspan="8">받은 영상이 없어요.</td></tr>') + '</tbody></table></div><p class="data-note">' + foot + ' 속도는 업로드 후 지난 시간으로 나눈 조회수입니다.</p></section>';
  }
  function heat(live) {
    var videos = M.videosOf(live);
    var grid = M.heatmap(videos);
    var max = 1;
    grid.forEach(function (row) { row.forEach(function (n) { if (n > max) max = n; }); });
    var names = ['월', '화', '수', '목', '금', '토', '일'];
    var head = '<div class="heat-row"><span></span>' + names.map(function (n) { return '<span class="heat-h">' + n + '</span>'; }).join('') + '</div>';
    var rows = '';
    for (var hour = 0; hour < 24; hour++) {
      rows += '<div class="heat-row"><span class="heat-h">' + hour + '</span>';
      for (var d = 0; d < 7; d++) {
        var n = grid[d][hour];
        var level = n === 0 ? 0 : n >= max ? 4 : n >= max * 0.66 ? 3 : n >= max * 0.33 ? 2 : 1;
        rows += '<span class="heat-c lv' + level + '" title="' + names[d] + ' ' + hour + '시 ' + n + '개">' + (n || '') + '</span>';
      }
      rows += '</div>';
    }
    return '<section class="card pad"><div class="card-h"><h2>업로드 시각</h2><span class="chip">연속 ' + M.streak(videos) + '일</span></div><p class="tiny muted">한국시간 · 최근 공개 피드 · 연속은 피드 안에서 하루도 안 비운 업로드입니다.</p><div class="heat">' + head + rows + '</div></section>';
  }
  function goals(ch, live) {
    var items = ch.goals || [];
    if (!items.length) return '';
    var html = items.map(function (g) {
      var value = M.goalValue(g.metric, live);
      var target = Number(g.target) || 0;
      var pct = value == null || !target ? 0 : Math.max(0, Math.min(100, value / target * 100));
      var shown = value == null ? '데이터 없음' : (g.metric === 'commentRatePct' ? (Math.round(value * 10) / 10) + '%' : U.num(value));
      return '<div class="goal"><div class="goal-top"><strong>' + U.h(g.label) + '</strong><span>' + shown + ' / ' + (g.metric === 'commentRatePct' ? target + '%' : U.num(target)) + '</span></div><div class="bar"><i style="width:' + pct.toFixed(1) + '%"></i></div>' + (g.hint ? '<p class="tiny muted">' + U.h(g.hint) + '</p>' : '') + '</div>';
    }).join('');
    return '<section class="card pad"><h2>목표</h2>' + html + '<p class="data-note">목표 숫자는 data/youtube/channels.json 에서 고칩니다. 구독자·댓글 목표는 API 키가 있어야 채워집니다.</p></section>';
  }
  function pipe(ch) {
    var bag = Store.channelBag(ch.slug);
    var versus = ch.features && ch.features.versus;
    var shop = ch.features && ch.features.shopping;
    var cols = STAGES.map(function (stage) {
      var cards = bag.pipeline.filter(function (item) { return item.stage === stage; }).map(function (item) { return pipeCard(ch, item, versus, shop); }).join('');
      return '<div class="col"><h3>' + stage + '</h3>' + (cards || '<p class="tiny muted">비어 있어요</p>') + '</div>';
    }).join('');
    var versusFields = versus ? '<input name="celebA" maxlength="40" placeholder="셀럽 A" aria-label="셀럽 A"><input name="celebB" maxlength="40" placeholder="셀럽 B" aria-label="셀럽 B"><input name="menu" maxlength="40" placeholder="메뉴" aria-label="메뉴"><input name="debate" maxlength="80" placeholder="논쟁 포인트" aria-label="논쟁 포인트">' : '';
    var shopField = shop ? '<label class="check"><input type="checkbox" name="shopTag"> 쇼핑 태그</label>' : '';
    return '<section class="card pad"><div class="card-h"><h2>' + (versus ? '맞대결 파이프라인' : '콘텐츠 파이프라인') + '</h2></div><form class="stack" data-form="pipe" data-slug="' + U.h(ch.slug) + '"><div class="fields"><input name="title" maxlength="80" required placeholder="영상 제목" aria-label="제목"><input name="hook" maxlength="80" placeholder="훅 · 첫 3초" aria-label="훅"><input name="ref" maxlength="200" placeholder="참고 링크" aria-label="참고 링크"><input name="due" type="date" aria-label="예정일">' + (shop ? '<input name="product" maxlength="40" placeholder="제품명" aria-label="제품명">' : '') + versusFields + '<select name="stage" aria-label="단계">' + STAGES.map(function (s) { return '<option>' + s + '</option>'; }).join('') + '</select>' + shopField + '<button class="btn y" type="submit">추가</button></div></form><div class="kanban">' + cols + '</div><p class="data-note">이 보드는 이 브라우저에만 저장됩니다. (예시)는 지울 수 있어요.' + (versus ? ' 맞대결은 셀럽 A/B, 메뉴, 논쟁 포인트를 같이 적습니다.' : '') + '</p></section>';
  }
  function pipeCard(ch, item, versus, shop) {
    var fields = '<input data-quiet="pipe" data-slug="' + U.h(ch.slug) + '" data-id="' + U.h(item.id) + '" data-field="title" value="' + U.h(item.title) + '" aria-label="제목">' +
      '<input data-quiet="pipe" data-slug="' + U.h(ch.slug) + '" data-id="' + U.h(item.id) + '" data-field="hook" value="' + U.h(item.hook || '') + '" placeholder="훅" aria-label="훅">' +
      '<input data-quiet="pipe" data-slug="' + U.h(ch.slug) + '" data-id="' + U.h(item.id) + '" data-field="ref" value="' + U.h(item.ref || '') + '" placeholder="참고 링크" aria-label="참고 링크">';
    if (shop) fields += '<input data-quiet="pipe" data-slug="' + U.h(ch.slug) + '" data-id="' + U.h(item.id) + '" data-field="product" value="' + U.h(item.product || '') + '" placeholder="제품명" aria-label="제품명">';
    if (versus) {
      fields += '<div class="vs"><input data-quiet="pipe" data-slug="' + U.h(ch.slug) + '" data-id="' + U.h(item.id) + '" data-field="celebA" value="' + U.h(item.celebA || '') + '" placeholder="셀럽 A" aria-label="셀럽 A"><span>vs</span><input data-quiet="pipe" data-slug="' + U.h(ch.slug) + '" data-id="' + U.h(item.id) + '" data-field="celebB" value="' + U.h(item.celebB || '') + '" placeholder="셀럽 B" aria-label="셀럽 B"></div>' +
        '<input data-quiet="pipe" data-slug="' + U.h(ch.slug) + '" data-id="' + U.h(item.id) + '" data-field="menu" value="' + U.h(item.menu || '') + '" placeholder="메뉴" aria-label="메뉴">' +
        '<input data-quiet="pipe" data-slug="' + U.h(ch.slug) + '" data-id="' + U.h(item.id) + '" data-field="debate" value="' + U.h(item.debate || '') + '" placeholder="논쟁 포인트" aria-label="논쟁 포인트">';
    }
    fields += '<input data-quiet="pipe" data-slug="' + U.h(ch.slug) + '" data-id="' + U.h(item.id) + '" data-field="due" type="date" value="' + U.h(item.due || '') + '" aria-label="예정일">';
    if (shop) fields += '<label class="check"><input data-quiet="pipe" data-slug="' + U.h(ch.slug) + '" data-id="' + U.h(item.id) + '" data-field="shopTag" type="checkbox"' + (item.shopTag ? ' checked' : '') + '> 쇼핑 태그</label>';
    return '<article class="p-card">' + fields + '<div class="p-actions"><select data-action="stage" data-slug="' + U.h(ch.slug) + '" data-id="' + U.h(item.id) + '" aria-label="단계 이동">' + STAGES.map(function (s) { return '<option' + (s === item.stage ? ' selected' : '') + '>' + s + '</option>'; }).join('') + '</select><button type="button" class="btn tiny danger" data-action="del-pipe" data-slug="' + U.h(ch.slug) + '" data-id="' + U.h(item.id) + '">삭제</button></div></article>';
  }
  function products(ch) {
    if (!ch.features || !ch.features.shopping) return '';
    var bag = Store.channelBag(ch.slug);
    var month = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Seoul', year: 'numeric', month: '2-digit' }).format(new Date()).slice(0, 7);
    function lineMoney(p) {
      if (String(p.revenue == null ? '' : p.revenue).trim() !== '' && isFinite(Number(p.revenue))) return Number(p.revenue);
      return Math.round((Number(p.price) || 0) * (Number(p.rate) || 0) / 100 * (Number(p.sales) || 0));
    }
    var rows = bag.products.filter(function (p) { return (p.month || month) === month; });
    var total = rows.reduce(function (s, p) { return s + lineMoney(p); }, 0);
    var body = bag.products.map(function (p) {
      return '<tr><td>' + U.h(p.name) + (p.ex ? ' <span class="chip">예시</span>' : '') + '</td><td>' + U.h(p.video || '—') + '</td><td class="num">' + U.num(p.price) + '</td><td class="num">' + U.h(p.rate) + '%</td><td class="num">' + U.num(p.clicks) + '</td><td class="num">' + U.num(p.sales) + '</td><td class="num">' + U.won(lineMoney(p)) + '</td><td>' + U.h(p.month || '') + '</td><td><button type="button" class="btn tiny danger" data-action="del-product" data-slug="' + U.h(ch.slug) + '" data-id="' + U.h(p.id) + '">삭제</button></td></tr>';
    }).join('');
    return '<section class="card pad"><div class="card-h"><h2>유튜브 쇼핑 상품</h2><strong>' + month + ' 합계 ' + U.won(total) + '</strong></div><div class="table-wrap"><table class="grid-table"><thead><tr><th>상품</th><th>연결 영상</th><th>가격</th><th>수수료</th><th>클릭</th><th>판매</th><th>수익</th><th>월</th><th></th></tr></thead><tbody>' + (body || '<tr><td colspan="9">상품이 없어요.</td></tr>') + '</tbody></table></div><form class="fields" data-form="product" data-slug="' + U.h(ch.slug) + '"><input name="name" required maxlength="40" placeholder="상품명" aria-label="상품명"><input name="video" maxlength="60" placeholder="연결 영상" aria-label="연결 영상"><input name="price" type="number" min="0" placeholder="가격" aria-label="가격"><input name="rate" type="number" min="0" step="0.1" placeholder="수수료 %" aria-label="수수료율"><input name="clicks" type="number" min="0" placeholder="클릭" aria-label="클릭"><input name="sales" type="number" min="0" placeholder="판매" aria-label="판매"><input name="revenue" type="number" min="0" placeholder="수익(직접)" aria-label="수익"><input name="month" value="' + month + '" pattern="\\d{4}-\\d{2}" aria-label="월"><button class="btn y" type="submit">추가</button></form><p class="data-note">클릭·판매·수익은 직접 적는 값이고 이 브라우저에만 있습니다. 수익을 비우면 가격 × 수수료 × 판매로 계산합니다. 계좌번호는 적지 마세요.</p></section>';
  }
  function ideas(ch) {
    var bag = Store.channelBag(ch.slug);
    var hint = ch.features && ch.features.versus ? '맞대결 제목은 댓글에서 편을 가르게 적어 보세요.' : '쇼핑 쇼츠 제목과 태그를 모아 두세요.';
    var list = bag.ideas.map(function (idea) {
      return '<li><div><strong>' + U.h(idea.title) + '</strong><div class="tiny muted">' + U.h(idea.tags || '') + (idea.note ? ' · ' + U.h(idea.note) : '') + '</div></div><div class="p-actions"><button type="button" class="btn tiny" data-action="copy" data-text="' + U.h(idea.title) + '">제목 복사</button><button type="button" class="btn tiny" data-action="copy" data-text="' + U.h(idea.tags || '') + '">태그 복사</button><button type="button" class="btn tiny danger" data-action="del-idea" data-slug="' + U.h(ch.slug) + '" data-id="' + U.h(idea.id) + '">삭제</button></div></li>';
    }).join('');
    return '<section class="card pad"><h2>아이디어 · 제목 · 태그</h2><p class="tiny muted">' + hint + '</p><ul class="idea-list">' + (list || '<li class="muted">아직 없어요.</li>') + '</ul><form class="fields" data-form="idea" data-slug="' + U.h(ch.slug) + '"><input name="title" required maxlength="80" placeholder="제목" aria-label="제목"><input name="tags" maxlength="80" placeholder="태그,쉼표" aria-label="태그"><input name="note" maxlength="120" placeholder="메모" aria-label="메모"><button class="btn y" type="submit">추가</button></form><p class="data-note">이 목록은 이 브라우저에만 저장됩니다.</p></section>';
  }
  function benches(ch, live) {
    var list = (live && live.benchmarks) || [];
    if (!ch.verified) return '';
    if (!list.length) return '<section class="card pad"><h2>벤치마크</h2><p class="empty">비교 채널이 없습니다. data/youtube/channels.json 의 이 채널 benchmarks 에 UC 아이디를 넣으면 다음 수집부터 최근 영상이 보입니다.</p></section>';
    var html = list.map(function (b) {
      var vids = b.videos || [];
      var med = U.median(vids.map(function (v) { return v.views || 0; }));
      var rows = vids.slice(0, 6).map(function (v) {
        var hot = med > 0 && v.views >= med * 3;
        return '<li><a href="' + U.h(v.url) + '" target="_blank" rel="noopener noreferrer">' + U.h(v.title) + '</a><span class="num">' + U.num(v.views) + (hot ? ' <span class="chip hot">튀는 영상</span>' : '') + '</span></li>';
      }).join('');
      return '<article class="bench"><div class="card-h"><h3><a href="' + U.h(b.url) + '" target="_blank" rel="noopener noreferrer">' + U.h(b.name) + '</a></h3><span class="tiny muted">중앙값 ' + U.num(med) + ' · 평균 ' + U.num(b.avgViews || 0) + '</span></div><ul class="bench-list">' + (rows || '<li>영상 없음</li>') + '</ul></article>';
    }).join('');
    return '<section class="card pad"><h2>벤치마크 채널</h2><p class="tiny muted">최근 공개 피드입니다. 중앙값의 3배 이상이면 튀는 영상으로 표시합니다.</p><div class="bench-grid">' + html + '</div></section>';
  }
  function render(slug) {
    var ch = channelBySlug(slug);
    if (!ch) return { title: '채널 없음', band: '<div><h1>채널 없음</h1></div>', html: '<p class="empty">channels.json 에 없는 주소입니다.</p>' };
    var live = Data.live[slug];
    var snaps = Data.snaps[slug] || { points: [] };
    if (DashSort.slug !== slug) {
      DashSort.slug = slug;
      DashSort.key = ch.features && ch.features.comments ? 'commentRate' : 'views';
      DashSort.dir = -1;
    }
    var band = '<div class="band-copy"><p class="eyebrow">' + U.h(ch.tabLabel || ch.name) + '</p><h1>' + U.h(ch.name) + '</h1><p>' + U.h(ch.blurb || ch.audience || '') + '</p></div>' + (ch.url ? '<a class="btn" href="' + U.h(ch.url) + '" target="_blank" rel="noopener noreferrer">채널 열기</a>' : '');
    if (!ch.verified || !ch.channelId) {
      return { title: ch.name, band: band, html: unverified(ch) + pipe(ch) + ideas(ch) };
    }
    if (!live || live.reason) {
      return { title: ch.name, band: band, html: '<section class="card pad"><p class="empty">아직 받은 파일이 없거나 수집에 실패했어요. Actions가 끝나면 새로고침하세요.' + (live && live.reason ? ' (' + U.h(live.reason) + ')' : '') + '</p></section>' + pipe(ch) + ideas(ch) };
    }
    var html = kpis(ch, live, snaps) + '<div class="split">' + heat(live) + goals(ch, live) + '</div>' + table(ch, live) + pipe(ch) + products(ch) + '<div class="split">' + ideas(ch) + '</div>' + benches(ch, live);
    return { title: ch.name + ' · 진희의 대시보드', band: band, html: html };
  }
  w.ChannelView = { render: render, STAGES: STAGES };
  w.videoQuery = w.videoQuery || '';
  w.DashSort = w.DashSort || { slug: '', key: 'views', dir: -1 };
})(window);
