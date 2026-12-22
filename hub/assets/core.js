/* Pi Travel Hub · 纯数据层。无网络、无密钥；浏览器与 Node 共用。 */
(function (root, factory) {
  'use strict';
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.PiHubCore = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';
  const clone = x => x === undefined ? undefined : JSON.parse(JSON.stringify(x));
  const own = (x, k) => Object.prototype.hasOwnProperty.call(x || {}, k);
  const forbidden = new Set(['__proto__', 'prototype', 'constructor']);
  function parseJSON(s) {
    return JSON.parse(s, (k, v) => { if (forbidden.has(k)) throw Error('JSON 包含不安全字段'); return v; });
  }
  function equal(a, b) {
    if (a === b) return true;
    if (a === undefined || b === undefined || a === null || b === null) return false;
    if (typeof a !== 'object' || typeof b !== 'object' || Array.isArray(a) !== Array.isArray(b)) return false;
    const ak = Object.keys(a), bk = Object.keys(b);
    return ak.length === bk.length && ak.every(k => own(b, k) && equal(a[k], b[k]));
  }
  const text = (v, fallback = '') => typeof v === 'string' ? v : fallback;
  function validDate(s) {
    if (typeof s !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
    const n = Date.parse(s + 'T00:00:00Z');
    return Number.isFinite(n) && new Date(n).toISOString().slice(0, 10) === s;
  }
  function dateDiff(a, b) { return Math.round((Date.parse(a + 'T00:00:00Z') - Date.parse(b + 'T00:00:00Z')) / 86400000); }
  function safeUrl(s) {
    try {
      if (typeof s !== 'string' || !/^https?:\/\//i.test(s.trim())) return '';
      const u = new URL(s.trim());
      return ['http:', 'https:'].includes(u.protocol) && !u.username && !u.password ? u.href : '';
    } catch { return ''; }
  }
  function list(x, key) {
    if (x[key] === undefined) return [];
    if (!Array.isArray(x[key]) || x[key].length > 10000) throw Error(key + ' 必须是数组且不超过 10000 项');
    return x[key];
  }
  function identified(items, prefix, identity, transform = x => x) {
    const used = new Set(), repeats = new Map();
    return items.map((item, i) => {
      if (!item || typeof item !== 'object' || Array.isArray(item)) throw Error(prefix + ' 存在非对象条目');
      let key = text(item.id);
      if (!key) {
        const stem = prefix + ':' + String(identity(item, i));
        const n = repeats.get(stem) || 0; repeats.set(stem, n + 1);
        key = stem + (n ? ':' + n : '');
      }
      if (used.has(key)) throw Error(prefix + ' 的稳定 ID 重复：' + key.slice(0, 100));
      used.add(key);
      return transform({ ...clone(item), id: key }, i);
    });
  }
  function normalizeTrip(input, expectedId) {
    if (!input || typeof input !== 'object' || Array.isArray(input)) throw Error('旅程必须是 JSON 对象');
    if (input.data?.journey || input.day_plans) throw Error('原始圆周旅迹 JSON 未在浏览器解析。请由执行端按真实日期转换为本站标准 trip，day_index=-1 应进入 wishlist。');
    const t = clone(input);
    if (typeof t.id !== 'string' || !t.id || t.id.length > 300) throw Error('缺少有效的旅程 ID');
    if (expectedId && t.id !== expectedId) throw Error('旅程 ID 与索引不一致');
    if (typeof t.name !== 'string' || !t.name.trim()) throw Error('缺少旅程名称');
    if (t.schemaVersion !== undefined && ![1, 2].includes(t.schemaVersion)) throw Error('不支持此旅程 schemaVersion');
    t.schemaVersion = 2;
    t.region = text(t.region); t.travelers = Number(t.travelers || 1);
    if (!Number.isInteger(t.travelers) || t.travelers < 1 || t.travelers > 1000) throw Error('出行人数无效');
    t.timezone = text(t.timezone, 'Asia/Shanghai');
    const backlog = list(t, 'wishlist').slice(), dated = [];
    for (const d of list(t, 'days')) {
      if (Number(d?.day_index) === -1) { backlog.push(...list(d, 'events')); continue; }
      if (!d || !validDate(d.date)) throw Error('每天必须有真实 YYYY-MM-DD 日期，不能根据 day_index 推算');
      dated.push(d);
    }
    if (dated.length > 366) throw Error('旅程最多 366 天');
    const dates = new Set();
    t.days = dated.map(d => {
      if (dates.has(d.date)) throw Error('行程日期重复：' + d.date);
      dates.add(d.date);
      return { ...d, id: text(d.id, 'day:' + d.date), name: text(d.name, d.date),
        events: identified(list(d, 'events'), 'event:' + d.date, e => text(e.name), e => {
          if (!text(e.name).trim()) throw Error('行程节点缺少名称');
          return { ...e, time: text(e.time), endTime: text(e.endTime), type: text(e.type, 'other'), note: text(e.note) };
        }) };
    }).sort((a, b) => a.date.localeCompare(b.date));
    t.start = text(t.start, t.days[0]?.date || ''); t.end = text(t.end, t.days.at(-1)?.date || t.start);
    if ((t.start && !validDate(t.start)) || (t.end && !validDate(t.end)) || (t.start && t.end && t.end < t.start)) throw Error('起止日期无效');
    if (t.days.some(d => (t.start && d.date < t.start) || (t.end && d.date > t.end))) throw Error('每日日期超出旅程起止范围');
    t.wishlist = identified(backlog, 'wish', x => text(x.name), x => {
      if (!text(x.name).trim()) throw Error('待计划节点缺少名称'); return x;
    });
    t.tasks = identified(list(t, 'tasks'), 'task', x => text(x.name), x => {
      if (!text(x.name).trim()) throw Error('待办缺少名称');
      if (!text(x.status)) x.status = 'todo';
      return x;
    });
    t.expenses = identified(list(t, 'expenses'), 'expense', x => text(x.name), x => {
      if (!text(x.name).trim() || !Number.isFinite(Number(x.amount)) || Number(x.amount) < 0) throw Error('支出名称或金额无效');
      x.amount = Number(x.amount); x.status = text(x.status, 'estimate'); return x;
    });
    t.orders = identified(list(t, 'orders'), 'order', x => text(x.name) || text(x.type) || text(x.category), x => x);
    for (const key of ['notes', 'sections']) t[key] = identified(list(t, key), key, x => text(x.title), x => ({ ...x, title: text(x.title, '未命名'), text: text(x.text) }));
    t.links = identified(list(t, 'links'), 'link', x => text(x.url) || text(x.label));
    t.route = list(t, 'route');
    if (t.route.some(x => typeof x !== 'string')) throw Error('route 仅支持地点名称数组');
    if (t.estimate !== undefined && (!Array.isArray(t.estimate) || t.estimate.length !== 2 || t.estimate.some(n => !Number.isFinite(Number(n)) || Number(n) < 0) || Number(t.estimate[1]) < Number(t.estimate[0]))) throw Error('estimate 应为非负 [最小值,最大值]');
    t.source = typeof t.source === 'object' && t.source ? t.source : { kind: 'manual', label: text(t.source, '本地旅程') };
    t.sync = typeof t.sync === 'object' && t.sync ? t.sync : {};
    t.errors = list(t, 'errors'); t.warnings = list(t, 'warnings');
    return t;
  }
  function validateIndex(x) {
    if (!x || x.schemaVersion !== 2 || !Array.isArray(x.journeys) || x.journeys.length > 500) throw Error('旅程索引格式错误（需要 schemaVersion:2 和 journeys）');
    const ids = new Set();
    for (const j of x.journeys) {
      if (!j || typeof j.id !== 'string' || !/^\d+$/.test(j.id) || ids.has(j.id) || typeof j.name !== 'string' || !j.name.trim()) throw Error('索引含无效或重复 Journey ID');
      ids.add(j.id);
      if (j.path !== 'data/journeys/' + j.id + '.json') throw Error('索引路径必须位于 data/journeys/<ID>.json');
      if (j.start && !validDate(j.start) || j.end && !validDate(j.end)) throw Error('索引日期无效');
    }
    return clone(x);
  }
  const remoteOnly = new Set(['schemaVersion', 'id', 'source', 'journeyId', 'updated', 'lastFetched', 'revision', 'sync', 'errors', 'warnings', 'publishedAt']);
  function arrayKey(path, x) {
    if (!x || typeof x !== 'object') return null;
    if (path.at(-1) === 'days') return validDate(x.date) ? x.date : null;
    return typeof x.id === 'string' && x.id ? x.id : null;
  }
  function mergeTrip(base, local, remote) {
    const conflicts = [];
    function merge(b, l, r, path) {
      if (path.length === 1 && remoteOnly.has(path[0])) return clone(r);
      if (equal(l, b)) return clone(r);
      if (equal(r, b) || equal(l, r)) return clone(l);
      if (l && r && typeof l === 'object' && typeof r === 'object' && !Array.isArray(l) && !Array.isArray(r) && (b === undefined || b && typeof b === 'object' && !Array.isArray(b))) {
        const out = {};
        for (const k of new Set([...Object.keys(b || {}), ...Object.keys(r), ...Object.keys(l)])) {
          if (forbidden.has(k)) continue;
          const value = merge(b?.[k], l[k], r[k], [...path, k]);
          if (value !== undefined) out[k] = value;
        }
        return out;
      }
      if (Array.isArray(l) && Array.isArray(r) && (b === undefined || Array.isArray(b))) {
        const all = [...(b || []), ...l, ...r];
        if (all.every(x => arrayKey(path, x) !== null)) {
          const maps = [(b || []), l, r].map(a => new Map(a.map(x => [arrayKey(path, x), x])));
          const keys = [...new Set([...r.map(x => arrayKey(path, x)), ...l.map(x => arrayKey(path, x)), ...(b || []).map(x => arrayKey(path, x))])];
          return keys.map(key => merge(maps[0].get(key), maps[1].get(key), maps[2].get(key), [...path, '[' + key + ']'])).filter(x => x !== undefined);
        }
      }
      conflicts.push({ path: path.join(' / '), base: clone(b), local: clone(l), remote: clone(r),
        localDeleted: l === undefined, remoteDeleted: r === undefined,
        reason: l === undefined || r === undefined ? '删除与修改同时发生' : '同一字段两边都已修改' });
      return clone(l);
    }
    const localResult = merge(base, local, remote, []);
    for (const key of remoteOnly) {
      if (own(remote, key)) localResult[key] = clone(remote[key]);
      else delete localResult[key];
    }
    return { local: localResult, conflicts };
  }
  function freshRecord(local, remote = null, meta = null) {
    return { format: 2, local: clone(local), base: clone(remote), latest: clone(remote), conflicts: [], remote: clone(meta), origin: remote ? 'published' : 'local', localEditedAt: null };
  }
  function receiveRemote(record, remote, meta) {
    if (!record) return { ...freshRecord(remote, remote, meta), checkedAt: new Date().toISOString() };
    const merged = mergeTrip(record.base || {}, record.local, remote);
    try { merged.local = normalizeTrip(merged.local, remote.id); }
    catch (e) {
      merged.local = clone(record.local);
      merged.conflicts.push({ path: '旅程结构', base: clone(record.base), local: clone(record.local), remote: clone(remote), reason: '合并后日期或结构不完整，保留整个本地副本：' + e.message });
    }
    const pending = new Map((record.conflicts || []).map(c => [c.path, c]));
    for (const c of merged.conflicts) pending.set(c.path, c);
    // 保留未处理冲突；不能因下次远端未变就让提醒消失。
    return { ...clone(record), local: merged.local, base: clone(remote), latest: clone(remote), remote: clone(meta), origin: 'published', conflicts: [...pending.values()], checkedAt: new Date().toISOString() };
  }
  function importTrips(payload) {
    if (payload?.data?.journey || payload?.day_plans || payload?.data?.day_plans) throw Error('这是原始圆周旅迹 JSON。浏览器不推算 day_index 或时间；请先用执行端转换为本站标准 trip / 旅行库 JSON。待计划 -1 不属于任何日期。');
    if (Array.isArray(payload?.trips) && ![1, 2].includes(payload.schemaVersion)) throw Error('旅行库 schemaVersion 仅支持 1 或 2');
    const arr = Array.isArray(payload?.trips) ? payload.trips : [payload];
    if (!arr.length || arr.length > 500) throw Error('旅行库应含 1–500 个旅程');
    const ids = new Set();
    return arr.map(t => { const v = normalizeTrip(t); if (ids.has(v.id)) throw Error('导入文件的旅程 ID 重复'); ids.add(v.id); return v; });
  }
  function clock(s) {
    if (typeof s !== 'string') return null;
    const m = s.match(/^(?:\d{4}-\d{2}-\d{2}[T ])?([01]\d|2[0-3]):([0-5]\d)(?::\d{2})?(?:\.\d+)?(?:Z|[+-]\d{2}:?\d{2})?$/);
    return m ? { label: m[1] + ':' + m[2], minutes: Number(m[1]) * 60 + Number(m[2]), full: /^\d{4}-/.test(s) && Number.isFinite(Date.parse(s)) ? Date.parse(s) : null } : null;
  }
  function timing(e) {
    let start = clock(e.time), end = clock(e.endTime);
    const range = typeof e.time === 'string' && e.time.match(/^([0-2]\d:[0-5]\d)\s*[—–~至-]\s*([0-2]\d:[0-5]\d)$/);
    if (!start && range) { start = clock(range[1]); end = end || clock(range[2]); }
    const label = start ? start.label + (end ? '—' + end.label : '') : text(e.time, '待定') || '待定';
    let minutes = start && end ? (start.full !== null && end.full !== null ? (end.full - start.full) / 60000 : end.minutes - start.minutes) : null;
    if (start && end && validDate(e.date) && validDate(e.endDate) && (start.full === null || end.full === null)) minutes += dateDiff(e.endDate, e.date) * 1440;
    const warnings = [];
    if (minutes !== null && minutes < 0) { warnings.push('结束早于开始；缺少跨日信息，不自动猜测时长。'); minutes = null; }
    const duration = minutes === null ? '' : (Math.floor(minutes / 60) ? Math.floor(minutes / 60) + '小时' : '') + (minutes % 60 ? Math.round(minutes % 60) + '分' : minutes ? '' : '0分');
    if (minutes !== null) {
      const sourceText = text(e.name) + ' ' + text(e.note);
      const claims = [...sourceText.matchAll(/(\d+(?:\.\d+)?)\s*(?:小时|h\b)/gi)];
      if (claims.some(m => Math.abs(Number(m[1]) * 60 - minutes) > 1)) warnings.push('原文时长与起止不一致；按起止为 ' + duration + '，来源文字保留待核对。');
    }
    return { label, minutes, duration, warnings };
  }
  function locationText(e) {
    if (typeof e.location === 'string') return e.location;
    if (e.location && typeof e.location === 'object') return text(e.location.name) || text(e.location.address);
    return '';
  }
  function navigation(e) {
    return safeUrl(e.navigationUrl) || 'https://uri.amap.com/search?keyword=' + encodeURIComponent(locationText(e) || e.name || '') + '&callnative=1';
  }
  return { clone, equal, parseJSON, validDate, dateDiff, safeUrl, normalizeTrip, validateIndex, mergeTrip, freshRecord, receiveRemote, importTrips, timing, locationText, navigation, remoteOnly };
});
