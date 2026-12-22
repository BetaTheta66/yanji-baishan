/* Pi Travel Hub · 静态前端。发布数据与每个旅程的本地工作副本独立保存。 */
(function () {
  'use strict';
  const C = window.PiHubCore;
  const $ = s => document.querySelector(s);
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const uid = () => globalThis.crypto?.randomUUID?.() || Date.now().toString(36) + Math.random().toString(36).slice(2);
  const money = n => '¥' + Number(n || 0).toLocaleString('zh-CN', { maximumFractionDigits: 2 });
  const dateFmt = s => C.validDate(s) ? s.slice(5).replace('-', '/') : '待定';
  const now = () => new Date().toISOString();
  const STORE = 'pi-travel-hub-v2:', records = new Map(), damaged = new Set();
  let current = '', view = 'home', day = 0, filter = 'all', storageOK = true, index = null, loading = false, loadErrors = [], toastTimer;
  const iconPaths = {home:'<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',calendar:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4m8-4v4m-9 7h3m4 0h3m-10 4h3"/>',map:'<path d="m3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3zM9 3v15m6-12v15"/>',check:'<rect x="3" y="3" width="18" height="18" rx="3"/><path d="m7 12 3 3 7-7"/>',wallet:'<rect x="3" y="5" width="18" height="15" rx="2"/><path d="M3 9h18m-6 3h6v5h-6z"/>',sync:'<path d="M20 7a9 9 0 0 0-15-2L3 8m0-5v5h5m-4 9a9 9 0 0 0 15 2l2-3m0 5v-5h-5"/>',plus:'<path d="M12 5v14M5 12h14"/>',upload:'<path d="M12 16V3m-5 5 5-5 5 5M4 15v5h16v-5"/>',download:'<path d="M12 3v13m-5-5 5 5 5-5M4 16v5h16v-5"/>',arrow:'<path d="m9 18 6-6-6-6"/>',edit:'<path d="m4 16-1 5 5-1L20 8l-4-4zM13 7l4 4"/>',pin:'<path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0z"/><circle cx="12" cy="10" r="2.5"/>',clock:'<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/>',note:'<path d="M4 3h16v18H4zM8 8h8m-8 4h8m-8 4h5"/>',external:'<path d="M13 4h7v7m0-7-9 9m7 0v7H4V6h7"/>',layers:'<path d="m12 3 10 5-10 5L2 8zM2 12l10 5 10-5M2 16l10 5 10-5"/>',trash:'<path d="M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14m-8 4v6m4-6v6"/>'};
  const heroArt = `<svg class="heroart" viewBox="0 0 1100 310" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><linearGradient id="m1" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#80a9a1" stop-opacity=".6"/><stop offset="1" stop-color="#164044" stop-opacity=".6"/></linearGradient><linearGradient id="m2" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#a9c8bd" stop-opacity=".8"/><stop offset="1" stop-color="#3b7471" stop-opacity=".6"/></linearGradient></defs><circle cx="790" cy="60" r="39" fill="#e6cfa7" opacity=".68"/><path d="M285 240 480 95 545 141 650 57 754 141 839 85 1100 246V310H285Z" fill="url(#m1)"/><path d="m423 196 135-97 38 31 84-72 116 110 82-65 222 129v78H423z" fill="url(#m2)"/><path d="m554 104 29 15 13 11 84-72 74 71-39-18-33-34-18 33-21-10-47 36-22-14zM837 109l41-6 69 40-43-12-26-17-14 12z" fill="#e2e8dd" opacity=".7"/><path d="M210 299 405 210 532 242 645 179 792 221 929 170 1100 240V310H210Z" fill="#1b4e4b" opacity=".85"/><path d="M0 304 241 267 408 297 546 259 698 281 843 225 1008 273 1100 244V310H0Z" fill="#143b3b" opacity=".9"/><g fill="none" stroke="#d4e1d4" opacity=".18" stroke-width="1"><path d="M696 14q48-17 91 5t94 1 143 5"/><path d="M706 24q48-17 91 5t94 1 143 5"/><path d="M717 35q48-17 91 5t94 1 143 5"/></g></svg>`;
  const ico = k => '<span class="ico" aria-hidden="true"><svg viewBox="0 0 24 24">' + (iconPaths[k] || iconPaths.note) + '</svg></span>';
  const nav = [['home', 'home', '总览'], ['days', 'calendar', '行程'], ['maps', 'map', '地图'], ['tasks', 'check', '待办'], ['budget', 'wallet', '账本'], ['sync', 'sync', '同步'], ['trips', 'layers', '旅程库']];
  const statusName = { todo: '待办', done: '完成', review: '待核对', pending: '待办', completed: '完成', in_progress: '进行中', cancelled: '已取消' };
  const typeName = { transport: '交通', stay: '住宿', activity: '体验', food: '餐饮', other: '其他' };
  const done = x => ['done', 'completed'].includes(x.status);
  const trip = () => records.get(current)?.local;
  const record = () => records.get(current);
  const storeKey = id => STORE + 'journey:' + encodeURIComponent(id);
  function toast(message) { $('#toast').textContent = message; $('#toast').classList.remove('hidden'); clearTimeout(toastTimer); toastTimer = setTimeout(() => $('#toast').classList.add('hidden'), 5500); }
  function readRecord(id) {
    if (!storageOK) return records.get(id) || null;
    try {
      const raw = localStorage.getItem(storeKey(id));
      if (!raw) return null;
      const r = C.parseJSON(raw);
      if (r.format !== 2 || !r.local || r.local.id !== id || !Array.isArray(r.conflicts)) throw Error('本地记录结构无效');
      r.local = C.normalizeTrip(r.local, id);
      if (r.base) r.base = C.normalizeTrip(r.base, id);
      if (r.latest) r.latest = C.normalizeTrip(r.latest, id);
      return r;
    } catch (e) {
      if (e.name === 'SecurityError') { storageOK = false; return records.get(id) || null; }
      damaged.add(id); throw Error('旅程 ' + id + ' 的本地数据无法读取，已阻止覆盖。请先导出浏览器原始备份。');
    }
  }
  function registry() {
    try { localStorage.setItem(STORE + 'registry', JSON.stringify({ ids: [...records.keys()], current })); }
    catch { storageOK = false; }
  }
  function writeRecord(next, expected) {
    const id = next.local.id;
    if (damaged.has(id)) throw Error('本地记录损坏，拒绝覆盖；请先导出原始备份。');
    if (storageOK) {
      const disk = readRecord(id);
      if ((disk?.version || null) !== (expected?.version || null)) throw Error('此旅程已在另一标签页更新。当前输入未保存，请复制后刷新再操作。');
    }
    next.version = uid();
    try { localStorage.setItem(storeKey(id), JSON.stringify(next)); }
    catch { storageOK = false; }
    records.set(id, next); registry();
    return next;
  }
  function change(id, apply, version) {
    const old = records.get(id);
    if (!old) throw Error('请先选择旅程');
    if (version !== undefined && old.version !== version) throw Error('数据刚刚更新；输入未保存。请复制输入后重新打开此窗口。');
    const next = C.clone(old);
    apply(next.local, next);
    next.local = C.normalizeTrip(next.local, id);
    next.localEditedAt = now();
    return writeRecord(next, old);
  }
  function initialStorage() {
    try {
      const registryRaw = localStorage.getItem(STORE + 'registry');
      const saved = registryRaw ? C.parseJSON(registryRaw) : {};
      const ids = new Set(Array.isArray(saved.ids) ? saved.ids.filter(x => typeof x === 'string').slice(0, 500) : []);
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key?.startsWith(STORE + 'journey:')) ids.add(decodeURIComponent(key.slice((STORE + 'journey:').length)));
      }
      for (const id of [...ids].slice(0, 500)) {
        try { const r = readRecord(id); if (r) records.set(id, r); }
        catch (e) { loadErrors.push({ name: id, message: e.message }); }
      }
      current = records.has(saved.current) ? saved.current : records.keys().next().value || '';
    } catch { storageOK = false; }
  }
  async function fetchJSON(path) {
    const url = new URL(path, new URL('./', location.href));
    const ctrl = new AbortController(), timer = setTimeout(() => ctrl.abort(), 15000);
    try {
      const r = await fetch(url.href, { cache: 'no-store', credentials: 'omit', signal: ctrl.signal });
      if (!r.ok) throw Error('HTTP ' + r.status);
      const raw = await r.text();
      if (raw.length > 8 * 1024 * 1024) throw Error('JSON 超过 8 MB');
      try { return C.parseJSON(raw); } catch (e) { throw Error('不是有效 JSON：' + e.message); }
    } catch (e) { if (e.name === 'AbortError') throw Error('读取超时（15 秒）'); throw e; }
    finally { clearTimeout(timer); }
  }
  async function refresh() {
    if (loading) return;
    if ($('#dialog').open) return toast('请先保存或关闭当前窗口，再检查发布更新。');
    loading = true;
    loadErrors = [...damaged].map(id => ({ name: id, message: '本地记录无法读取，已阻止覆盖。' }));
    render();
    try {
      const latestIndex = C.validateIndex(await fetchJSON('data/journeys.json'));
      index = latestIndex;
      await Promise.all(latestIndex.journeys.map(async j => {
        try {
          const published = C.normalizeTrip(await fetchJSON(j.path), 'pi-' + j.id);
          if (j.revision && published.revision && j.revision !== published.revision) throw Error('索引与旅程修订不一致，请稍后重试');
          const id = published.id;
          const old = storageOK ? readRecord(id) : records.get(id);
          const next = C.receiveRemote(old, published, { journeyId: j.id, path: j.path, revision: j.revision || published.revision || '', publishedAt: latestIndex.publishedAt || '' });
          writeRecord(next, old);
          if (!current) current = id;
        } catch (e) { loadErrors.push({ name: j.name, message: j.path + '：' + e.message }); }
      }));
    } catch (e) { loadErrors.push({ name: '发布索引读取失败', message: 'data/journeys.json：' + e.message + '。未使用任何内置示例。' }); }
    finally { loading = false; registry(); render(); }
  }
  function localDay() { return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Shanghai', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date()); }
  function dates(t) { return (t.start || '待定') + ' — ' + (t.end || '待定'); }
  function countdown(t) {
    const n = C.dateDiff(t.start, localDay());
    if (!Number.isFinite(n)) return ['—', '日期待定'];
    if (n > 0) return [n, '距离出发'];
    return C.dateDiff(t.end, localDay()) >= 0 ? [1 - n, '旅程进行中 · 第'] : ['✓', '旅程已结束'];
  }
  function sums(t) { return ['paid', 'pending', 'estimate'].map(s => t.expenses.filter(e => e.status === s).reduce((n, e) => n + Number(e.amount), 0)); }
  function button(label, action, key = '', cls = 'btn') { return '<button class="' + cls + '" data-action="' + action + '" data-key="' + esc(key) + '">' + label + '</button>'; }
  function external(label, url, cls = 'btn') { const safe = C.safeUrl(url); return safe ? '<a class="' + cls + '" href="' + esc(safe) + '" target="_blank" rel="noopener noreferrer">' + label + '</a>' : ''; }
  function panel(title, body, extra = '') { return '<section class="panel"><div class="panel-head"><h2>' + title + '</h2>' + extra + '</div>' + body + '</section>'; }
  function title(name, sub, act = '') { return '<div class="section-head"><div class="page-title"><h1>' + name + '</h1><p>' + sub + '</p></div>' + act + '</div>'; }
  function empty(message) { return '<div class="empty">' + message + '</div>'; }
  function noteHTML(items) { return '<div class="notes">' + items.map(x => '<div class="note"><b>' + esc(x.title) + '</b><p>' + esc(x.text) + '</p></div>').join('') + '</div>'; }
  function sourceLabel(t) { const r = records.get(t.id); return r?.remote ? '已发布旅程 · 本地工作副本' : r?.latest ? '备份发布快照 · 当前注册尚未核验' : '仅此浏览器 · 尚未注册到远端'; }
  function warnText(x) { return typeof x === 'string' ? x : x?.message || x?.error || JSON.stringify(x); }
  function diagnostic(t) {
    const list = [...(t.errors || []), ...(t.warnings || [])];
    return list.length ? '<details class="banner"><summary>来源提示 / 异常 · ' + list.length + ' 项</summary><ul>' + list.map(x => '<li>' + esc(warnText(x)) + '</li>').join('') + '</ul></details>' : '';
  }
  function globalMessages() {
    return (loading ? '<div class="banner" role="status">正在读取发布索引与各旅程 JSON…</div>' : '') +
      (!storageOK ? '<div class="banner" role="alert">浏览器存储不可用或空间不足。当前编辑可能只在内存，请立即导出备份，关闭页面可能丢失。</div>' : '') +
      (loadErrors.length ? '<section class="banner" role="alert"><b>发布数据未全部载入</b><ul>' + loadErrors.map(e => '<li><b>' + esc(e.name) + '</b> · ' + esc(e.message) + '</li>').join('') + '</ul><p>已缓存的数据仅供本地查看，不代表最新。首次读取失败不会展示示例。</p><div class="actions">' + button('重试读取', 'refresh') + button('导出本地备份', 'export') + '</div></section>' : '') +
      (record()?.conflicts?.length ? '<div class="banner" role="status"><b>' + record().conflicts.length + ' 处更新冲突待处理</b>。本地内容已保留，未覆盖。' + button('查看与备份', 'view', 'sync', 'textlink') + '</div>' : '');
  }
  function mapLinks(t) {
    const links = t.links.map(x => external('<b>' + esc(x.label || '专题页面') + '</b><small>历史参考 · 非本次实时日程</small><span class="arrow">↗</span>', x.url, 'mapcard ' + (['green', 'blue', 'purple', 'orange'].includes(x.color) ? x.color : 'green'))).join('');
    return links ? '<div class="mapgrid">' + links + '</div>' : empty('尚未关联专题地图。');
  }
  function taskRow(x) {
    const state = done(x) ? 'done' : x.status === 'review' ? 'review' : 'todo';
    return '<div class="taskrow"><button class="check ' + (done(x) ? 'done' : '') + '" data-action="toggle-task" data-key="' + esc(x.id) + '" aria-label="' + esc((done(x) ? '重新打开 ' : '完成 ') + x.name) + '" aria-pressed="' + done(x) + '">' + (done(x) ? '✓' : '') + '</button><div class="info"><b>' + esc(x.name) + '</b><small>' + esc([x.due, x.category, x.note].filter(Boolean).join(' · ')) + '</small></div><span class="tag ' + state + '">' + esc(statusName[x.status] || x.status || '待核对') + '</span>' + button(ico('edit'), 'edit-task', x.id, 'iconbtn') + '</div>';
  }
  function syncRows(t) {
    const s = records.get(t.id)?.latest?.sync || {};
    const labels = { journey: '圆周旅迹', github: 'GitHub Pages', feishu: '飞书', calendar: '苹果日历 / 提醒' };
    const names = { ok: '执行端报告成功', success: '执行端报告成功', pending: '待执行 / 未接通', error: '失败', failed: '失败', imported: '仅本地导入', partial: '部分成功', unchanged: '无变更', synced: '执行端报告成功', skipped: '未执行' };
    return Object.entries(labels).map(([k, label]) => {
      const v = typeof s[k] === 'string' ? { status: s[k] } : s[k] || {};
      const good = ['ok', 'success', 'synced'].includes(v.status), bad = ['error', 'failed', 'partial'].includes(v.status);
      return '<div class="syncrow"><span class="dot ' + (good ? 'green' : bad ? 'amber' : '') + '"></span><div><b>' + label + '</b>' + (v.at ? '<small class="sync-at">' + esc(v.at) + '</small>' : '') + (v.error ? '<small class="error sync-at">' + esc(warnText(v.error)) + '</small>' : '') + '</div><span class="right">' + esc(names[v.status] || v.status || '无执行回执') + '</span></div>';
    }).join('') + '<p class="subline">以上仅来自最新发布 JSON 的回执；本地编辑不会变成「已同步」。</p>';
  }
  function home(t) {
    const [n, label] = countdown(t), cnt = t.tasks.filter(done).length, [paid, pending, estimate] = sums(t);
    const estimateRange = Array.isArray(t.budget?.total) ? t.budget.total : t.estimate;
    const budget = t.expenses.length ? money(paid + pending + estimate) : estimateRange ? money(estimateRange[0]) + '–' + money(estimateRange[1]) : '未录入';
    return '<section class="hero">' + heroArt + '<div class="hero-copy"><div class="eyebrow">JOURNEY / ' + esc(t.start?.slice(0, 4) || 'NEW') + ' · 个人旅行档案</div><h1>' + esc(t.name) + '</h1><p class="sub">' + esc(t.region || '目的地待补充') + ' · ' + t.days.length + ' 天 · ' + t.travelers + ' 人</p><div class="route">' + ico('pin') + '<span>' + esc(t.route.join(' → ') || '等待规划路线') + '</span></div></div><div class="countdown"><small>' + label + '</small><div><strong>' + n + '</strong>' + (typeof n === 'number' ? '<span class="unit">天</span>' : '') + '</div><div class="date">' + dateFmt(t.start) + ' — ' + dateFmt(t.end) + '</div></div></section><div class="statusline"><span class="dot ' + (record().latest ? 'green' : 'amber') + '"></span>' + esc(sourceLabel(t)) + '<span>·</span>' + esc(dates(t)) + '</div>' + diagnostic(t) +
      '<section class="stats">' + [['旅行日程', t.days.length + ' 天', t.days.reduce((n, d) => n + d.events.length, 0) + ' 个节点 · ' + t.wishlist.length + ' 个待计划'], ['待办完成', cnt + ' / ' + t.tasks.length, t.tasks.length - cnt + ' 项待处理'], ['团队预算', budget, t.expenses.length ? '已付、待付与预估合计' : '发布预估 · 不等于实际支出']].map(([cap, val, sub]) => '<div class="stat"><div class="cap">' + cap + '</div><div class="val compact mono">' + esc(val) + '</div><div class="tiny">' + esc(sub) + '</div></div>').join('') + '</section>' +
      '<div class="split"><div class="stack">' + panel('每日行程', t.days.length ? '<div class="daylist">' + t.days.map((d, i) => '<button class="dayrow" data-action="day" data-key="' + i + '"><div><div class="daynum">DAY ' + String(i + 1).padStart(2, '0') + '</div><div class="dnum mono">' + dateFmt(d.date) + '</div></div><div><b>' + esc(d.name) + '</b><small>' + esc(d.events.slice(0, 3).map(e => e.name).join(' · ') || '暂无节点') + '</small></div>' + ico('arrow') + '</button>').join('') + '</div>' : empty('尚无有日期的行程。'), button('查看全部 ›', 'view', 'days', 'textlink')) + panel('地图与目的地', mapLinks(t), button('按天看点位 ›', 'view', 'maps', 'textlink')) + '</div><div class="stack">' + panel('下一步行动', t.tasks.filter(x => !done(x)).slice().sort((a, b) => (a.due || '9999').localeCompare(b.due || '9999')).slice(0, 4).map(taskRow).join('') || empty('暂无未完成待办'), button('全部待办 ›', 'view', 'tasks', 'textlink')) + panel('出发情报', t.notes.length ? noteHTML(t.notes.slice(0, 3)) : empty('暂无提醒'), button('查看提醒 ›', 'view', 'days', 'textlink')) + panel('执行回执', syncRows(t), button('数据与冲突 ›', 'view', 'sync', 'textlink')) + '</div></div>';
  }
  function eventHTML(e, editable = true) {
    const timing = C.timing(e), warnings = [...(Array.isArray(e.warnings) ? e.warnings : []), ...timing.warnings];
    return '<div class="event"><div class="time">' + esc(timing.label) + '</div><div class="stem"></div><div><h3>' + esc(e.name) + '</h3>' + (timing.duration ? '<div class="duration">' + esc(timing.duration) + ' · 按起止计算</div>' : '') + '<p><span class="tag">' + esc(typeName[e.type] || e.type || '其他') + '</span> ' + esc(e.note || '') + '</p>' + (C.locationText(e) ? '<p>' + esc(C.locationText(e)) + '</p>' : '') + warnings.map(w => '<p class="event-warning">⚠ ' + esc(warnText(w)) + '</p>').join('') + '</div><div class="actions">' + external(ico('pin') + (C.safeUrl(e.navigationUrl) ? '导航' : '地图搜索'), C.navigation(e), 'btn small') + (editable ? button(ico('edit'), 'edit-event', e.id, 'iconbtn') : '') + '</div></div>';
  }
  function daysView(t) {
    const d = t.days[day] || t.days[0];
    return title('每日行程', '只读来源不被擅自改期；本地编辑保存到当前旅程。', button(ico('plus') + ' 添加节点', 'new-event', '', 'btn primary')) +
      '<div class="tabs">' + t.days.map((x, i) => button('<small>DAY ' + String(i + 1).padStart(2, '0') + '</small><b>' + dateFmt(x.date) + '</b>', 'day', i, 'tab ' + (i === day ? 'active' : ''))).join('') + '</div>' +
      (d ? panel(esc(d.name), d.events.map(e => eventHTML(e)).join('') || empty('当天尚未安排节点。'), button('编辑标题', 'edit-day', '', 'textlink')) : empty('请先设置旅行日期。')) +
      '<div class="stack space-top">' + panel('待计划 · 不计入天数', t.wishlist.length ? t.wishlist.map(e => eventHTML(e, false)).join('') : empty('暂无待计划节点。')) + diagnostic(t) + '<div class="split">' + panel('专题与准备', noteHTML(t.sections), button('新增', 'new-note', 'sections', 'textlink')) + panel('风险与提醒', noteHTML(t.notes), button('新增', 'new-note', 'notes', 'textlink')) + '</div></div>';
  }
  function mapsView(t) {
    return title('路线与地图', '按真实日期列出点位。搜索不等于位置已核实，顺序示意不是真实路线。', button(ico('plus') + ' 添加地图', 'new-link', '', 'btn primary')) + '<div class="stack">' +
      panel('旅行路线 · 顺序示意', '<div class="routecanvas">' + t.route.map((x, i) => (i ? '<span class="arr">→</span>' : '') + '<span class="station">' + esc(x) + '</span>').join('') + '</div><p class="subline">未连接真实导航路线，不推算距离或车程；无 API Key。</p>', button('编辑路线', 'edit-route', '', 'textlink')) +
      t.days.map(d => panel(esc(d.date + ' · ' + d.name), '<div class="link-list">' + d.events.map(e => external('<span><b>' + esc(e.name) + '</b><small>' + esc([C.timing(e).label, C.locationText(e)].filter(Boolean).join(' · ')) + '</small></span><span>' + (C.safeUrl(e.navigationUrl) ? '导航 ↗' : '搜索 ↗') + '</span>', C.navigation(e), 'place-link')).join('') + '</div>' || empty('没有点位'))).join('') +
      panel('原有专题 · 历史参考', mapLinks(t) + (t.legacy ? '<div class="space-top">' + external('旧站历史方案 ↗', t.legacy) + '</div>' : '')) + '</div>';
  }
  function tasksView(t) {
    const arr = t.tasks.filter(x => filter === 'all' || (filter === 'done' ? done(x) : filter === 'todo' ? !done(x) && x.status !== 'review' : x.status === filter)).slice().sort((a, b) => (a.due || '9999').localeCompare(b.due || '9999'));
    return title('待办事项', '勾选只影响此浏览器。执行端私有状态保留，不表示飞书已同步。', button(ico('plus') + ' 新待办', 'new-task', '', 'btn primary')) + panel('完成 ' + t.tasks.filter(done).length + ' / ' + t.tasks.length, '<div class="filter">' + [['all', '全部'], ['todo', '待办'], ['review', '待核对'], ['done', '完成']].map(([k, v]) => button(v, 'filter', k, filter === k ? 'active' : '')).join('') + '</div>' + (arr.map(taskRow).join('') || empty('没有符合条件的事项。')));
  }
  function publishedBudget(t) {
    const b = t.budget && typeof t.budget === 'object' ? t.budget : {}, rows = Array.isArray(b.rows) ? b.rows : [], range = Array.isArray(b.total) ? b.total : t.estimate;
    if (!rows.length && !range && !Number.isFinite(b.actualConfirmedTotal)) return '';
    const amount = value => value !== null && value !== undefined && Number.isFinite(Number(value)) ? money(value) : '待核验';
    const items = rows.map(x => '<div class="budget-row"><div><b>' + esc(x.name || '未命名预算') + '</b><small>预估 · ' + esc(typeof x.source === 'string' ? x.source : x.source ? JSON.stringify(x.source) : '来源未注明') + '</small></div><span class="money">' + amount(x.min) + (x.max !== x.min ? ' – ' + amount(x.max) : '') + '</span></div>').join('');
    return '<div class="space-bottom">' + panel('发布预算 · 与本地账本分开', '<p class="subline">以下均为预算估计，不计入实际支出；本地记账明细仍独立保存。</p>' + items + (range ? '<div class="budget-row"><b>团队预算合计</b><span class="money">' + amount(range[0]) + ' – ' + amount(range[1]) + '</span></div>' : '') + (Number.isFinite(b.actualConfirmedTotal) ? '<div class="banner">订单中已确认的实际金额：' + money(b.actualConfirmedTotal) + '。仅代表已知金额，不是整趟实际总支出，不与预算或账本重复相加。</div>' : '')) + '</div>';
  }
  function budgetView(t) {
    const [paid, pending, estimate] = sums(t), total = paid + pending + estimate;
    return title('旅行账本', '记录团队整笔支出。订单不是新增支出，不重复计入账本。', button(ico('plus') + ' 记一笔', 'new-expense', '', 'btn primary')) + '<div class="stats">' + [['已支付', paid], ['待支付', pending], ['预估', estimate]].map(([label, value]) => '<div class="stat"><div class="cap">' + label + '</div><div class="val compact mono">' + money(value) + '</div><div class="tiny">人民币 CNY</div></div>').join('') + '</div>' +
      publishedBudget(t) +
      panel('支出明细', t.expenses.map(e => '<div class="expense"><div><b>' + esc(e.name) + '</b><small>' + esc(e.category || '其他') + ' · ' + esc({ paid: '已支付', pending: '待支付', estimate: '预估' }[e.status] || e.status) + '</small></div><span class="money">' + money(e.amount) + '</span>' + button(ico('edit'), 'edit-expense', e.id, 'iconbtn') + '</div>').join('') || empty('尚无账本明细。')) +
      '<div class="split space-top">' + panel('预算概览', '<div class="expense"><b>团队总额</b><span class="money">' + money(total) + '</span></div><div class="expense"><b>平均每人</b><span class="money">' + money(total / t.travelers) + '</span></div>') + panel('订单 · 仅脱敏摘要', t.orders.length ? '<div class="notes">' + t.orders.map(o => '<div class="note"><b>' + esc(o.category || o.type || o.kind || '预订') + '</b><p>' + esc(o.name || '') + ' · ' + (Number.isFinite(Number(o.amount)) && o.amount !== null ? money(o.amount) : '金额待核对') + (o.quantity ? ' · 数量 ' + esc(o.quantity) : '') + ' · ' + esc(o.booked === true || o.isBooked === true || ['booked', 'confirmed', 'paid', '已订'].includes(o.status) ? '已订' : o.booked === false ? '未订' : o.status || '状态待核对') + '</p></div>').join('') + '</div>' : empty('尚无脱敏预订摘要。')) + '</div>';
  }
  function conflictHTML(r) {
    if (!r.conflicts.length) return empty('没有待处理的字段冲突。');
    const value = (v, deleted) => deleted ? '（已删除）' : JSON.stringify(v, null, 2) ?? '（原来不存在）';
    return '<p class="subline">冲突保留本地版本。下方是发生冲突时的快照；导出备份含完整值与基线。</p>' + r.conflicts.map(c => '<details class="conflict"><summary>' + esc(c.path) + ' · ' + esc(c.reason || '更新冲突') + '</summary><div class="conflict-values"><div><b>上次远端基线</b><pre>' + esc(value(c.base).slice(0, 4000)) + '</pre></div><div><b>保留的本地编辑</b><pre>' + esc(value(c.local, c.localDeleted).slice(0, 4000)) + '</pre></div><div><b>新的发布内容</b><pre>' + esc(value(c.remote, c.remoteDeleted).slice(0, 4000)) + '</pre></div></div></details>').join('') + '<div class="actions space-top">' + button('导出完整备份', 'export') + button('全部保留本地并标记已处理', 'keep-local') + '</div>';
  }
  function syncView(t) {
    const r = record(), source = r.latest?.source || t.source, jid = r.remote?.journeyId || source?.journeyId || t.journeyId;
    return title('同步与数据', '发布版、远端基线和本地工作副本分离；不会把本地编辑冒充外部同步。') + '<div class="banner">静态网站不含 API 密钥，不自动注册旅程、发布页面或写入飞书 / 日历。新旅程只在此浏览器；接入远端需执行端 CLI 注册并生成索引。</div><div class="split"><div class="stack">' +
      panel('发布与本地版本', '<div class="notes"><div class="note"><b>' + esc(sourceLabel(t)) + '</b><p>发布修订：' + esc(r.latest?.revision || r.remote?.revision || '无发布版') + '\n发布更新时间：' + esc(r.latest?.updated || r.latest?.lastFetched || '未提供') + '\n最近读取：' + esc(r.checkedAt || '未读取') + '\n本地编辑：' + esc(r.localEditedAt || '尚未编辑') + '</p></div></div><div class="actions space-top">' + button(loading ? '读取中…' : '检查发布更新', 'refresh') + (r.latest ? button('载入当前旅程发布版', 'load-published') : '') + '</div>') +
      panel('执行端回执', syncRows(t)) + panel('行程源与历史', '<p class="subline">' + esc(source?.label || '本地手动旅程') + '</p><p>Journey ID：' + esc(jid || '尚未注册') + '</p><div class="actions space-top">' + (typeof jid === 'string' && /^\d+$/.test(jid) ? external('圆周旅迹 ↗', 'https://www.pitravel.cn/web/journey/detail/' + jid) : '') + external('来源分享 ↗', source?.shareUrl) + external('旧站 · 历史参考 ↗', t.legacy) + button('设置来源', 'edit-source') + button('关联旧站', 'edit-legacy') + '</div>') + diagnostic(t) + '</div><div class="stack">' +
      panel('更新冲突 · ' + r.conflicts.length, conflictHTML(r)) + panel('导入与备份', '<p class="subline">支持本站标准 trip、schemaVersion 1 / 2 旅行库与 Hub 备份。原始圆周旅迹 API JSON 必须先由执行端转换；浏览器不猜日期与时间。</p><div class="actions space-top">' + button(ico('upload') + ' 导入 JSON', 'import') + button(ico('download') + ' 导出全部', 'export') + button('导出本旅程', 'export-trip') + button('检查旧浏览器数据', 'migrate') + '</div><p class="subline space-top">导出含本地待办、账本、备注及基线，可能是私人数据；请妥善保管，不直接提交公开仓库。</p>') + '</div></div>';
  }
  function tripsView() {
    return title('所有旅程', '每次旅行独立存储。新建 / 导入仅在此浏览器，不等于远端已注册。', button(ico('plus') + ' 新旅程', 'new-trip', '', 'btn primary')) + '<div class="actions library-actions">' + button('检查发布更新', 'refresh') + button('导入 JSON', 'import') + button('导出全部备份', 'export') + '</div>' + '<div class="tripcards">' + [...records.values()].map(r => {
      const t = r.local, active = t.id === current;
      return '<div class="tripcard"><div class="strip"></div><div class="subline">' + esc(dates(t)) + '</div><h2>' + esc(t.name) + '</h2><div>' + esc(t.region || '目的地待补充') + ' · ' + t.days.length + ' 天 · ' + t.travelers + ' 人</div><small>' + (r.remote ? '有发布版 · 独立本地副本' : r.latest ? '备份快照 · 注册尚未核验' : '仅此浏览器 · 未注册') + (r.conflicts.length ? ' · ' + r.conflicts.length + ' 处冲突' : '') + (active ? ' · 当前' : '') + '</small><div class="actions">' + button('打开旅程', 'select-trip', t.id, 'btn primary') + button('编辑', 'edit-trip', t.id) + '</div></div>';
    }).join('') + '<button class="tripcard new-card" data-action="new-trip">' + ico('plus') + '<b>创建下一次旅行</b></button></div>' + (!records.size && !loading ? empty('尚无可读旅程。请重试读取发布数据，或创建 / 导入本地旅程。没有自动载入示例。') : '');
  }
  function render() {
    const t = trip();
    $('#side-name').textContent = t?.name || (loading ? '读取发布数据…' : '尚未选择旅程');
    $('#side-date').textContent = t ? dateFmt(t.start) + ' – ' + dateFmt(t.end) : '发布数据独立读取';
    $('#crumb').textContent = nav.find(x => x[0] === view)?.[2] || '总览';
    const navHTML = () => nav.map(([key, ic, label]) => '<button data-action="view" data-key="' + key + '" class="' + (view === key ? 'active' : '') + '"' + (view === key ? ' aria-current="page"' : '') + '>' + ico(ic) + '<span>' + label + '</span></button>').join('');
    $('#nav').innerHTML = navHTML(); $('#mobile-nav').innerHTML = navHTML();
    $('#content').innerHTML = globalMessages() + (view === 'trips' || !t ? tripsView() : ({ home, days: daysView, maps: mapsView, tasks: tasksView, budget: budgetView, sync: syncView }[view] || home)(t));
    document.querySelectorAll('[data-icon]').forEach(e => { e.innerHTML = ico(e.dataset.icon); });
    document.querySelectorAll('.iconbtn').forEach(e => { if (!e.hasAttribute('aria-label')) e.setAttribute('aria-label', '编辑记录'); });
  }
  function switchView(v) { view = v; filter = 'all'; render(); window.scrollTo(0, 0); }
  function selectTrip(id) { if (!records.has(id)) throw Error('旅程不存在'); current = id; day = 0; registry(); switchView('home'); }
  const input = (name, label, value = '', type = 'text', extra = '') => '<label>' + label + '<input name="' + name + '" type="' + type + '" value="' + esc(value) + '" ' + extra + '></label>';
  const area = (name, label, value = '') => '<label>' + label + '<textarea name="' + name + '">' + esc(value) + '</textarea></label>';
  const select = (name, label, options, value) => '<label>' + label + '<select name="' + name + '">' + options.map(([key, val]) => '<option value="' + esc(key) + '"' + (value === key ? ' selected' : '') + '>' + esc(val) + '</option>').join('') + '</select></label>';
  const confirmBox = label => '<label class="checkbox"><input type="checkbox" name="confirm" required><span>' + label + '</span></label>';
  function modal(name, fields, handler, remove, submitLabel = '保存') {
    $('#dialog-title').textContent = name;
    $('#dialog-body').innerHTML = '<form class="form">' + fields + '<div class="error" role="alert"></div><div class="actions">' + (remove ? '<button type="button" class="btn danger" id="remove">删除</button><span class="spacer"></span>' : '') + '<button type="button" class="btn" data-action="close">取消</button><button type="submit" class="btn primary">' + submitLabel + '</button></div></form>';
    const f = $('#dialog-body form');
    f.addEventListener('submit', ev => {
      ev.preventDefault();
      try { handler(Object.fromEntries(new FormData(f))); $('#dialog').close(); render(); toast(storageOK ? '已保存到此浏览器，未同步外部平台' : '仅保留在内存，请立即导出备份'); }
      catch (e) { f.querySelector('.error').textContent = e.message; }
    });
    if (remove) $('#remove').onclick = () => { if (confirm('确认删除？仅影响本地工作副本。')) { try { remove(); $('#dialog').close(); render(); toast('本地记录已删除，未同步外部平台'); } catch (e) { f.querySelector('.error').textContent = e.message; } } };
    if (!$('#dialog').open) $('#dialog').showModal();
    $('#dialog').scrollTop = 0;
  }
  function dayRange(start, end) {
    const n = C.dateDiff(end, start);
    if (!C.validDate(start) || !C.validDate(end) || !Number.isInteger(n) || n < 0 || n > 365) throw Error('请输入有效起止日期，结束不早于开始，最多 366 天。');
    return Array.from({ length: n + 1 }, (_, i) => { const date = new Date(Date.parse(start + 'T00:00:00Z') + i * 86400000).toISOString().slice(0, 10); return { id: 'day:' + date, date, name: '第 ' + (i + 1) + ' 天', events: [] }; });
  }
  function editTrip(id = null) {
    const t = records.get(id)?.local, version = records.get(id)?.version;
    modal(t ? '编辑旅程' : '创建本地旅程', '<p class="subline">本地新建只在此浏览器可用；远端接入需要执行端 CLI，本站不会假装已注册。</p>' + input('name', '旅程名称', t?.name || '', 'text', 'required maxlength="100"') + input('region', '目的地', t?.region || '') + '<div class="two">' + input('start', '出发日期', t?.start || localDay(), 'date', 'required') + input('end', '结束日期', t?.end || localDay(), 'date', 'required') + '</div>' + input('travelers', '出行人数', t?.travelers || 2, 'number', 'required min="1" max="1000" step="1"'), v => {
      if (!v.name.trim()) throw Error('请输入旅程名称');
      const days = dayRange(v.start, v.end), fields = { name: v.name.trim(), region: v.region.trim(), start: v.start, end: v.end, travelers: Number(v.travelers) };
      if (t) change(id, x => { const kept = new Map(x.days.map(d => [d.date, d])); if (x.days.some(d => !days.some(n => n.date === d.date) && d.events.length)) throw Error('缩短日期将移除已有节点，请先导出并处理这些日期。'); Object.assign(x, fields, { days: days.map(d => kept.get(d.date) || d) }); }, version);
      else { const fresh = C.normalizeTrip({ ...fields, id: 'local-' + uid(), days, source: { kind: 'manual', label: '本地手动旅程 · 未注册' } }); writeRecord(C.freshRecord(fresh), null); current = fresh.id; registry(); view = 'home'; }
      day = 0;
    }, t ? () => {
      // 发布旅程不能静默删除；远端索引仍会在下次读取时带回。
      if (record()?.remote && id === current || records.get(id)?.remote) throw Error('已发布旅程不能在网页注销。请用执行端 CLI；可编辑本地副本。');
      backupBefore(records.get(id), '删除本地旅程');
      const disk = readRecord(id); if (disk?.version !== version) throw Error('另一标签页已修改此旅程，请刷新。');
      localStorage.removeItem(storeKey(id)); records.delete(id); if (current === id) current = records.keys().next().value || ''; registry(); view = 'trips';
    } : null);
  }
  function editTask(key) {
    const id = current, r = record(), x = r.local.tasks.find(t => t.id === key), version = r.version;
    const options = Object.entries(statusName); if (x?.status && !statusName[x.status]) options.push([x.status, x.status + '（原始状态）']);
    modal(x ? '编辑待办' : '新建待办', input('name', '事项', x?.name || '', 'text', 'required maxlength="200"') + '<div class="two">' + input('due', '截止日期', x?.due || '', 'date') + input('category', '类别', x?.category || '其他') + '</div>' + select('status', '本地状态', options, x?.status || 'todo') + area('note', '备注', x?.note || ''), v => {
      if (!v.name.trim()) throw Error('请输入事项');
      change(id, t => { const item = { ...x, ...v, id: x?.id || uid(), name: v.name.trim() }; const i = t.tasks.findIndex(a => a.id === key); if (x && i < 0) throw Error('待办已移除'); if (i < 0) t.tasks.push(item); else t.tasks[i] = item; }, version);
    }, x ? () => change(id, t => { t.tasks = t.tasks.filter(a => a.id !== key); }, version) : null);
  }
  function editExpense(key) {
    const id = current, r = record(), x = r.local.expenses.find(a => a.id === key), version = r.version;
    const options = [['paid', '已支付'], ['pending', '待支付'], ['estimate', '预估']]; if (x?.status && !options.some(a => a[0] === x.status)) options.push([x.status, x.status]);
    modal(x ? '编辑支出' : '新增支出', input('name', '支出项目', x?.name || '', 'text', 'required') + input('amount', '团队总金额（人民币）', x?.amount ?? '', 'number', 'required min="0" step="0.01"') + input('category', '类别', x?.category || '其他') + select('status', '状态', options, x?.status || 'estimate') + area('note', '备注', x?.note || ''), v => {
      if (!v.name.trim() || !Number.isFinite(Number(v.amount)) || Number(v.amount) < 0) throw Error('请输入项目和有效非负金额');
      change(id, t => { const item = { ...x, ...v, id: x?.id || uid(), amount: Number(v.amount), name: v.name.trim() }; const i = t.expenses.findIndex(a => a.id === key); if (i < 0) t.expenses.push(item); else t.expenses[i] = item; }, version);
    }, x ? () => change(id, t => { t.expenses = t.expenses.filter(a => a.id !== key); }, version) : null);
  }
  function editEvent(key) {
    const id = current, r = record(), d = r.local.days[day]; if (!d) return toast('请先设置旅程日期');
    const x = d.events.find(a => a.id === key), version = r.version, date = d.date;
    const options = Object.entries(typeName); if (x?.type && !typeName[x.type]) options.push([x.type, x.type]);
    modal(x ? '编辑行程节点' : '新增行程节点', input('name', '地点 / 活动', x?.name || '', 'text', 'required') + '<div class="two">' + input('time', '开始（HH:MM 或原始 ISO）', x?.time || '') + input('endTime', '结束（可空）', x?.endTime || '') + '</div>' + input('endDate', '跨日结束日期（不跨日可空）', x?.endDate || '', 'date') + select('type', '类型', options, x?.type || 'other') + input('place', '地点', C.locationText(x || {})) + input('navigationUrl', '导航 HTTP(S) 链接（可空）', x?.navigationUrl || '', 'url') + area('note', '来源 / 本地备注（不自动改写）', x?.note || '') + '<p class="subline">时长按起止计算。结束早于开始时不自动猜测跨日；没有时间可留空。</p>', v => {
      if (!v.name.trim()) throw Error('请输入节点名称');
      for (const k of ['time', 'endTime']) if (v[k] && !/^([01]\d|2[0-3]):[0-5]\d$/.test(v[k]) && !(/^\d{4}-\d{2}-\d{2}T/.test(v[k]) && Number.isFinite(Date.parse(v[k])))) throw Error('时间请用 HH:MM、完整 ISO 时间或留空');
      if (v.navigationUrl && !C.safeUrl(v.navigationUrl)) throw Error('导航地址只允许无账号密码的 HTTP(S) URL');
      if (v.endDate && (!C.validDate(v.endDate) || v.endDate < date)) throw Error('跨日结束日期不能早于当天');
      const { place, ...fields } = v;
      change(id, t => { const target = t.days.find(a => a.date === date); if (!target) throw Error('日期已变更'); const item = { ...x, ...fields, id: x?.id || uid(), date, name: v.name.trim(), location: place === C.locationText(x || {}) && x?.location ? x.location : place }; const i = target.events.findIndex(a => a.id === key); if (i < 0) target.events.push(item); else target.events[i] = item; }, version);
    }, x ? () => change(id, t => { const target = t.days.find(a => a.date === date); if (target) target.events = target.events.filter(a => a.id !== key); }, version) : null);
  }
  const memoryArchives = [];
  function backupBefore(r, reason) {
    if (!r) return;
    const snapshot = { at: now(), reason, local: C.clone(r.local), base: C.clone(r.base), conflicts: C.clone(r.conflicts) };
    memoryArchives.push(snapshot);
    try {
      const key = STORE + 'backup:' + encodeURIComponent(r.local.id), raw = localStorage.getItem(key);
      const list = raw ? C.parseJSON(raw) : [];
      localStorage.setItem(key, JSON.stringify([...list.slice(-1), snapshot]));
    } catch { storageOK = false; }
  }
  function download(payload, filename) {
    const url = URL.createObjectURL(new Blob([JSON.stringify(payload, null, 2) + '\n'], { type: 'application/json;charset=utf-8' }));
    const a = document.createElement('a'); a.href = url; a.download = filename; a.rel = 'noopener'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 60000);
  }
  function exportData(single = false) {
    const arr = single ? [record()].filter(Boolean) : [...records.values()], damagedRaw = {}, archives = [];
    for (const id of damaged) { try { damagedRaw[id] = localStorage.getItem(storeKey(id)); } catch {} }
    for (const r of arr) { try { const raw = localStorage.getItem(STORE + 'backup:' + encodeURIComponent(r.local.id)); if (raw) archives.push(...C.parseJSON(raw)); } catch {} }
    download({ schemaVersion: 2, kind: 'pi-travel-hub-backup', exportedAt: now(), trips: arr.map(r => r.local), records: arr, archives: [...archives, ...memoryArchives], damagedRaw }, 'pi-travel-' + (single ? 'journey-' : 'library-') + localDay() + '.json');
    toast('已请求浏览器下载 JSON。请确认文件已保存；含本地私人数据与远端基线。');
  }
  function prepareImport(payload) {
    const imported = C.importTrips(payload), overlaps = imported.filter(t => records.has(t.id));
    modal('导入本站标准 JSON', '<p>包含 ' + imported.length + ' 个旅程，其中 ' + overlaps.length + ' 个同 ID 旅程。本次只替换这些旅程的本地副本，不改其他旅程或已知发布基线。</p><p class="subline">导入不会注册远端，不会写回飞书或日历。备份中的已知远端基线会在新浏览器恢复，之后读取发布版仍执行三方合并。</p><div class="actions">' + button('先导出当前备份', 'export') + '</div>' + confirmBox('我已保存必要备份，同意导入并替换同 ID 的本地副本'), v => {
      if (!v.confirm) throw Error('请明确确认');
      // 整批预检查，避免发现冲突后只导入一半。
      const plan = imported.map(t => {
        const old = records.get(t.id), disk = readRecord(t.id);
        if ((old?.version || null) !== (disk?.version || null)) throw Error('其他标签页已更新 ' + t.name + '，请刷新后重试');
        let next;
        if (old) next = { ...C.clone(old), local: t, localEditedAt: now() };
        else {
          const archived = Array.isArray(payload.records) ? payload.records.find(a => a?.local?.id === t.id) : null;
          next = C.freshRecord(t);
          if (archived?.base && archived?.latest) {
            next.base = C.normalizeTrip(archived.base, t.id); next.latest = C.normalizeTrip(archived.latest, t.id);
            next.conflicts = Array.isArray(archived.conflicts) ? C.clone(archived.conflicts) : [];
            next.origin = 'imported-backup';
          }
          next.localEditedAt = now();
        }
        return { old, next };
      });
      for (const { old, next } of plan) { backupBefore(old, '导入替换'); writeRecord(next, old); }
      current = imported[0].id; day = 0; view = 'trips'; registry();
    }, null, '确认导入');
  }
  async function importFile(file) {
    if (!file) return;
    if (file.size > 15 * 1024 * 1024) return toast('文件太大：上限 15 MB');
    try { prepareImport(C.parseJSON(await file.text())); }
    catch (e) { modal('导入未执行', '<p class="error">' + esc(e.message) + '</p><p class="subline">没有改变任何旅程。支持本站标准 trip 或旅行库；原始圆周旅迹 JSON 请交执行端转换。</p>', () => {}, null, '知道了'); }
  }
  function loadPublished() {
    const id = current, r = record(), version = r?.version;
    if (!r?.latest) throw Error('没有已读取的发布快照；请先检查发布更新');
    modal('只替换当前旅程的本地副本', '<p>「' + esc(r.local.name) + '」的本地行程、待办、账本、订单与备注将替换为最近读取的发布快照。其他旅程不会改变。</p><p class="subline">发布修订：' + esc(r.latest.revision || r.remote?.revision || '未提供') + '。读取失败时这只是缓存快照，不保证最新。</p><div class="actions">' + button('先导出完整备份', 'export') + '</div>' + confirmBox('我已另存必要备份，明确同意仅将此旅程替换为所示发布快照'), v => {
      if (!v.confirm) throw Error('请明确确认');
      change(id, (t, next) => { backupBefore(r, '明确载入发布快照'); next.local = C.clone(next.latest); next.base = C.clone(next.latest); next.conflicts = []; }, version);
      day = 0;
    }, null, '同意替换此旅程');
  }
  function simpleEdit(name, fields, apply) { const id = current, version = record()?.version; modal(name, fields, v => change(id, (t, next) => apply(t, v, next), version)); }
  document.addEventListener('click', ev => {
    const b = ev.target.closest('[data-action]'); if (!b) return;
    const action = b.dataset.action, key = b.dataset.key, t = trip();
    try {
      switch (action) {
        case 'view': switchView(key); break;
        case 'trips': switchView('trips'); break;
        case 'select-trip': selectTrip(key); break;
        case 'new-trip': editTrip(); break;
        case 'edit-trip': editTrip(key); break;
        case 'day': day = Number(key); view = 'days'; render(); window.scrollTo(0, 0); break;
        case 'refresh': refresh(); break;
        case 'filter': filter = key; render(); break;
        case 'new-task': editTask(null); break;
        case 'edit-task': editTask(key); break;
        case 'toggle-task': change(current, x => { const item = x.tasks.find(a => a.id === key); if (!item) throw Error('事项已不存在'); item.status = done(item) ? 'todo' : 'done'; }); render(); toast(storageOK ? '本地待办已更新；未同步飞书 / 日历' : '仅内存更新，请导出备份'); break;
        case 'new-expense': editExpense(null); break;
        case 'edit-expense': editExpense(key); break;
        case 'new-event': editEvent(null); break;
        case 'edit-event': editEvent(key); break;
        case 'edit-day': { const date = t.days[day]?.date; simpleEdit('编辑当天标题', input('name', '标题', t.days[day]?.name || '', 'text', 'required'), (x, v) => { const d = x.days.find(a => a.date === date); if (!d) throw Error('日期已变更'); d.name = v.name; }); break; }
        case 'new-note': if (!['notes', 'sections'].includes(key)) break; simpleEdit('新增' + (key === 'notes' ? '提醒' : '专题'), input('title', '标题', '', 'text', 'required') + area('text', '内容'), (x, v) => { x[key].push({ ...v, id: uid() }); }); break;
        case 'edit-route': simpleEdit('编辑顺序示意', area('route', '每行一个地点；不是实测导航路线', t.route.join('\n')), (x, v) => { x.route = v.route.split('\n').map(s => s.trim()).filter(Boolean); }); break;
        case 'new-link': simpleEdit('添加专题地图', input('label', '名称', '', 'text', 'required') + input('url', 'HTTP(S) 地址', '', 'url', 'required') + select('color', '颜色', [['green', '绿 · 住宿'], ['blue', '蓝 · 运动'], ['purple', '紫 · 景区'], ['orange', '橙 · 城市']], 'green'), (x, v) => { if (!C.safeUrl(v.url)) throw Error('只允许无账号密码的 HTTP(S) 链接'); x.links.push({ ...v, id: uid() }); }); break;
        case 'edit-source': simpleEdit('设置本地来源信息', '<p class="subline">只编辑来源注记，不注册远端。已发布旅程的真实来源在下次读取时以执行端回执为准。</p>' + input('journeyId', 'Journey ID（可空）', t.source.journeyId || '', 'text', 'pattern="[0-9]*"') + input('shareUrl', '分享 HTTP(S) 链接（可空）', t.source.shareUrl || '', 'url'), (x, v) => { if (v.shareUrl && !C.safeUrl(v.shareUrl)) throw Error('请输入有效 HTTP(S) 链接'); x.source = { ...x.source, ...v }; }); break;
        case 'edit-legacy': simpleEdit('关联旧站 · 历史参考', input('url', 'HTTP(S) 链接（可空）', t.legacy || '', 'url'), (x, v) => { if (v.url && !C.safeUrl(v.url)) throw Error('请输入有效 HTTP(S) 链接'); x.legacy = v.url; }); break;
        case 'import': $('#file-input').click(); break;
        case 'export': exportData(); break;
        case 'export-trip': exportData(true); break;
        case 'migrate': { const raw = localStorage.getItem('pi-travel-hub-v1'); if (!raw) toast('没有发现旧版浏览器旅行库；未自动复制历史示例。'); else prepareImport(C.parseJSON(raw)); break; }
        case 'load-published': loadPublished(); break;
        case 'keep-local': { const id = current, version = record().version; modal('保留本地并标记已处理', '<p>仅清除当前旅程的冲突提示，保留当前本地内容。不会写回发布端或飞书；下次远端再次改同一字段仍会提示。</p>' + confirmBox('我已审阅差异，确认保留本地版本'), v => { if (!v.confirm) throw Error('请确认'); change(id, (x, next) => { next.conflicts = []; }, version); }, null, '保留本地'); break; }
        case 'close': $('#dialog').close(); break;
      }
    } catch (e) { toast('操作未完成：' + e.message); }
  });
  $('#file-input').addEventListener('change', e => { importFile(e.target.files[0]); e.target.value = ''; });
  window.addEventListener('storage', e => {
    if (!e.key?.startsWith(STORE + 'journey:')) return;
    try {
      const id = decodeURIComponent(e.key.slice((STORE + 'journey:').length));
      const latest = readRecord(id);
      if (latest) records.set(id, latest); else records.delete(id);
      if (!records.has(current)) current = records.keys().next().value || '';
      if (!$('#dialog').open) render();
      toast('另一标签页更新了旅程。打开的编辑表单不会静默覆盖新版本。');
    } catch (err) { toast(err.message); }
  });
  initialStorage(); render(); refresh();
})();
