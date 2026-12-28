/* 行旅手帖 · 实时倒计时 / 进度条 / 天气 */
(() => {
  const pad = n => String(n).padStart(2, '0');
  const ts = s => new Date(s).getTime();

  // ---------- 行程实时面板 ----------
  const schedule = [
    { t: '2026-12-31T18:30:00+08:00', label: '各自去机场', href: '#day1' },
    { t: '2026-12-31T19:00:00+08:00', label: '商务贵宾楼 1 号楼会合', href: '#day1' },
    { t: '2026-12-31T20:05:00+08:00', label: 'ZH9605 飞沈阳', href: '#day1' },
    { t: '2026-12-31T23:50:00+08:00', label: '落地沈阳，已约接机', href: '#day1' },
    { t: '2027-01-01T01:30:00+08:00', label: '入住全季 · 沈阳北站北广场', href: '#day1' },
    { t: '2027-01-01T08:25:00+08:00', label: '出门，去沈阳北站', href: '#day2' },
    { t: '2027-01-01T09:11:00+08:00', label: 'T8141 沈阳北 → 长白山站', href: '#day2' },
    { t: '2027-01-01T11:26:00+08:00', label: '到长白山站，寄存两箱', href: '#day2' },
    { t: '2027-01-01T11:40:00+08:00', label: '尚喜高丽火盆午餐', href: '#day2' },
    { t: '2027-01-01T13:05:00+08:00', label: '美人松空中廊桥', href: '#day2' },
    { t: '2027-01-01T13:40:00+08:00', label: '美人松国际雕塑园', href: '#day2' },
    { t: '2027-01-01T14:20:00+08:00', label: '河边儿 Cafe', href: '#day2' },
    { t: '2027-01-01T14:40:00+08:00', label: '中华秋沙鸭公园', href: '#day2' },
    { t: '2027-01-01T15:10:00+08:00', label: '云顶天宫', href: '#day2' },
    { t: '2027-01-01T15:20:00+08:00', label: '恩都里', href: '#day2' },
    { t: '2027-01-01T15:35:00+08:00', label: '雪绒花驯鹿园', href: '#day2' },
    { t: '2027-01-01T16:30:00+08:00', label: '八旗阁乌拉满族火锅', href: '#day2' },
    { t: '2027-01-01T17:25:00+08:00', label: '云顶市集', href: '#day2' },
    { t: '2027-01-01T17:55:00+08:00', label: '回长白山站取箱候车', href: '#day2' },
    { t: '2027-01-01T18:48:00+08:00', label: 'T8158 → 长白山西', href: '#day2' },
    { t: '2027-01-01T19:30:00+08:00', label: '入住星程酒店', href: '#day2' },
    { t: '2027-01-02T06:50:00+08:00', label: '起床，行李留星程', href: '#day3' },
    { t: '2027-01-02T07:35:00+08:00', label: '出发去万达', href: '#day3' },
    { t: '2027-01-02T08:00:00+08:00', label: '小镇滑雪服务中心领具', href: '#day3' },
    { t: '2027-01-02T08:30:00+08:00', label: '万达上午滑雪', href: '#day3' },
    { t: '2027-01-02T11:30:00+08:00', label: '雪场简餐', href: '#day3' },
    { t: '2027-01-02T12:00:00+08:00', label: '下午继续滑', href: '#day3' },
    { t: '2027-01-02T14:10:00+08:00', label: '收板还具', href: '#day3' },
    { t: '2027-01-02T14:30:00+08:00', label: '离开万达', href: '#day3' },
    { t: '2027-01-02T14:50:00+08:00', label: '回星程洗漱取箱', href: '#day3' },
    { t: '2027-01-02T15:28:00+08:00', label: '打车去长白山西站', href: '#day3' },
    { t: '2027-01-02T16:08:00+08:00', label: 'K5115 → 敦化', href: '#day3' },
    { t: '2027-01-02T18:01:00+08:00', label: 'K5021 → 延吉西', href: '#day3' },
    { t: '2027-01-02T19:15:00+08:00', label: '入住汉庭水上市场店', href: '#day3' },
    { t: '2027-01-02T19:40:00+08:00', label: '延大弹幕墙', href: '#day3' },
    { t: '2027-01-02T20:10:00+08:00', label: '金木头烤串', href: '#day3' },
    { t: '2027-01-02T21:10:00+08:00', label: '布尔哈通河', href: '#day3' },
    { t: '2027-01-02T21:50:00+08:00', label: '回汉庭', href: '#day3' },
    { t: '2027-01-03T07:00:00+08:00', label: '退房，带行李去写真馆', href: '#day4' },
    { t: '2027-01-03T07:10:00+08:00', label: '水上市场吃早饭', href: '#day4' },
    { t: '2027-01-03T07:50:00+08:00', label: '写真馆选衣换装化妆', href: '#day4' },
    { t: '2027-01-03T09:00:00+08:00', label: '进民俗园拍摄', href: '#day4' },
    { t: '2027-01-03T12:00:00+08:00', label: '收工，回写真馆还衣取箱', href: '#day4' },
    { t: '2027-01-03T12:10:00+08:00', label: '顺姬冷面午餐', href: '#day4' },
    { t: '2027-01-03T13:20:00+08:00', label: '打车去延吉西站', href: '#day4' },
    { t: '2027-01-03T14:53:00+08:00', label: 'K7658 → 龙嘉', href: '#day4' },
    { t: '2027-01-03T17:17:00+08:00', label: '到龙嘉，去 T2 托运', href: '#day4' },
    { t: '2027-01-03T19:00:00+08:00', label: '9C6482 飞深圳', href: '#day4' },
    { t: '2027-01-04T00:55:00+08:00', label: '到达深圳', href: '#day4' }
  ].map(x => ({ ...x, ts: ts(x.t) }));
  const start = schedule[0].ts, finish = schedule[schedule.length - 1].ts;

  const board = document.getElementById('liveBoard');
  if (board) {
    const phaseEl = document.getElementById('livePhase');
    const digitsEl = document.getElementById('liveDigits');
    const captionEl = document.getElementById('liveCaption');
    const stageEl = document.getElementById('liveStage');
    const nextEl = document.getElementById('liveNext');
    const nextLink = document.getElementById('liveNextLink');
    const pctEl = document.getElementById('liveProgressPct');
    const labelEl = document.getElementById('liveProgressLabel');
    const fillEl = document.getElementById('liveFill');
    const dayEls = [...board.querySelectorAll('.live-days a')];
    const days = [
      ['2026-12-31T18:30:00+08:00', '2027-01-01T00:00:00+08:00'],
      ['2027-01-01T00:00:00+08:00', '2027-01-02T00:00:00+08:00'],
      ['2027-01-02T00:00:00+08:00', '2027-01-03T00:00:00+08:00'],
      ['2027-01-03T00:00:00+08:00', '2027-01-04T00:55:00+08:00']
    ].map(a => [ts(a[0]), ts(a[1])]);

    function toParts(ms) {
      const sec = Math.max(0, Math.floor(ms / 1000));
      return { d: Math.floor(sec / 86400), h: Math.floor(sec % 86400 / 3600), m: Math.floor(sec % 3600 / 60), s: sec % 60 };
    }
    function renderDigits(ms) {
      const p = toParts(ms);
      digitsEl.innerHTML = `<b>${p.d}</b><i>天</i><b>${pad(p.h)}</b><i>时</i><b>${pad(p.m)}</b><i>分</i><b>${pad(p.s)}</b><i>秒</i>`;
    }
    function fmtTime(ms) {
      const d = new Date(ms);
      const parts = new Intl.DateTimeFormat('zh-CN', { timeZone: 'Asia/Shanghai', month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false }).formatToParts(d);
      const o = {};
      parts.forEach(p => { o[p.type] = p.value; });
      return `${o.month}/${o.day} ${o.hour}:${o.minute}`;
    }
    function stageLabel(now) {
      if (now < start) return '行前准备';
      if (now < ts('2027-01-01T00:00:00+08:00')) return '12.31 · 深圳 → 沈阳';
      if (now < ts('2027-01-02T00:00:00+08:00')) return '1/1 · 二道白河 → 松江河';
      if (now < ts('2027-01-03T00:00:00+08:00')) return '1/2 · 万达 → 延吉';
      if (now < finish) return '1/3 · 延吉 → 深圳';
      return '行程已结束';
    }
    function tick() {
      const now = Date.now();
      if (now < start) {
        phaseEl.textContent = '距出发';
        renderDigits(start - now);
        captionEl.textContent = '12 月 31 日 18:30 出发';
      } else if (now < finish) {
        phaseEl.textContent = '距下一节点';
        const next = schedule.find(x => x.ts > now);
        if (next) renderDigits(next.ts - now); else renderDigits(0);
        captionEl.textContent = '1 月 4 日 00:55 落地深圳';
      } else {
        phaseEl.textContent = '行程结束';
        renderDigits(0);
        captionEl.textContent = '已到达深圳';
      }
      stageEl.textContent = stageLabel(now);
      const nextEvent = schedule.find(x => x.ts > now);
      if (nextEvent) {
        nextEl.textContent = `${fmtTime(nextEvent.ts)} · ${nextEvent.label}`;
        nextLink.href = nextEvent.href;
        nextLink.textContent = '查看行程 →';
      } else {
        nextEl.textContent = '没有后续节点';
        nextLink.href = '#day4';
        nextLink.textContent = '查看行程 →';
      }
      const pct = Math.max(0, Math.min(100, (now - start) / (finish - start) * 100));
      const shown = now < start ? 0 : now >= finish ? 100 : pct;
      fillEl.style.width = shown.toFixed(1) + '%';
      pctEl.textContent = Math.round(shown) + '%';
      labelEl.textContent = now < start ? '行程进度 · 未出发' : now >= finish ? '行程进度 · 已结束' : '行程进度';
      dayEls.forEach((el, i) => {
        el.classList.toggle('is-done', now >= days[i][1]);
        el.classList.toggle('is-now', now >= days[i][0] && now < days[i][1]);
        if (now >= days[i][0] && now < days[i][1]) el.setAttribute('aria-current', 'step');
        else el.removeAttribute('aria-current');
      });
    }
    tick();
    setInterval(tick, 1000);
  }

  // ---------- 实时天气 ----------
  const weatherGrid = document.getElementById('weatherGrid');
  if (weatherGrid) {
    const weatherNote = document.getElementById('weatherUpdate');
    const places = [
      { name: '沈阳', sub: '12/31 夜间', lat: 41.8057, lng: 123.4315, dates: ['2026-12-31'] },
      { name: '二道白河', sub: '1/1 白天', lat: 42.4622, lng: 128.1288, dates: ['2027-01-01'] },
      { name: '松江河 · 万达', sub: '1/2 滑雪', lat: 42.1509, lng: 127.5127, dates: ['2027-01-02'] },
      { name: '延吉', sub: '1/2 晚—1/3', lat: 42.9197, lng: 129.5037, dates: ['2027-01-02', '2027-01-03'] }
    ];
    const points = places.concat([
      {name:'深圳',lat:22.64,lng:113.81}, {name:'敦化',lat:43.38,lng:128.24},
      {name:'龙嘉',lat:43.99,lng:125.68}, {name:'万达雪场',lat:42.105935,lng:127.504762}
    ]);
    const wxNames = {0:'晴',1:'少云',2:'多云',3:'阴',45:'雾',48:'雾凇',51:'毛毛雨',53:'毛毛雨',55:'毛毛雨',56:'冻雨',57:'冻雨',61:'小雨',63:'中雨',65:'大雨',66:'冻雨',67:'冻雨',71:'小雪',73:'中雪',75:'大雪',77:'雪粒',80:'阵雨',81:'阵雨',82:'强阵雨',85:'阵雪',86:'强阵雪',95:'雷暴',96:'雷暴冰雹',99:'雷暴冰雹'};
    const wx = c => wxNames[c] || ('天气码 ' + c);
    const num = v => Math.round(v);
    const dateLabel = s => {
      const d = s.slice(5).split('-').map(Number);
      return d[0] + '/' + d[1];
    };

    async function loadWeather() {
      weatherGrid.innerHTML = '<div class="wx-loading">正在读取实时天气…</div>';
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 9000);
      const q = 'latitude=' + points.map(p => p.lat).join(',') +
        '&longitude=' + points.map(p => p.lng).join(',') +
        '&hourly=temperature_2m,apparent_temperature,wind_gusts_10m,weather_code' +
        '&current=temperature_2m,apparent_temperature,precipitation,snowfall,weather_code,wind_speed_10m' +
        '&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,snowfall_sum,wind_speed_10m_max' +
        '&timezone=Asia%2FShanghai&forecast_days=10';
      try {
        const res = await fetch('https://api.open-meteo.com/v1/forecast?' + q, { signal: controller.signal });
        if (!res.ok) throw new Error('HTTP ' + res.status);
        let data = await res.json();
        if (!Array.isArray(data)) data = [data];
        clearTimeout(timer);
        let updated = '';
        const html = places.map((p, idx) => {
          const d = data.find(x => Math.abs(x.latitude - p.lat) < 0.3 && Math.abs(x.longitude - p.lng) < 0.3) || data[idx];
          if (!d || !d.current) return '<div class="wx-card"><div class="wx-top"><b>' + p.name + '</b><span>' + p.sub + '</span></div><div class="wx-meta">暂无实况</div></div>';
          const c = d.current;
          const t = d.daily && d.daily.time;
          const rows = p.dates.map(date => {
            const i = t ? t.indexOf(date) : -1;
            if (i < 0) return '<div class="wx-day"><em>' + dateLabel(date) + '</em><span>暂无预报</span></div>';
            const snow = (d.daily.snowfall_sum[i] !== undefined && d.daily.snowfall_sum[i] > 0.1)
              ? ' · 雪 ' + Number(d.daily.snowfall_sum[i]).toFixed(1) + 'cm' : '';
            return '<div class="wx-day"><em>' + dateLabel(date) + ' ' + wx(d.daily.weather_code[i]) + '</em><span>' + num(d.daily.temperature_2m_max[i]) + '° / ' + num(d.daily.temperature_2m_min[i]) + '°' + snow + '</span></div>';
          }).join('');
          if (!updated && c.time) {
            const hm = c.time.slice(11, 16);
            const md = c.time.slice(5, 10).replace('-', '/');
            updated = md + ' ' + hm;
          }
          return '<div class="wx-card"><div class="wx-top"><b>' + p.name + '</b><span>' + p.sub + '</span></div>' +
            '<div class="wx-now"><strong>' + num(c.temperature_2m) + '°</strong><span>' + wx(c.weather_code) +
            '<small>体感 ' + num(c.apparent_temperature) + '°</small></span></div>' +
            '<div class="wx-meta">风 ' + num(c.wind_speed_10m) + ' km/h · 降雪 ' + Number(c.snowfall || 0).toFixed(1) + ' cm</div>' +
            '<div class="wx-days">' + rows + '</div></div>';
        }).join('');
        weatherGrid.innerHTML = html;
        window.dispatchEvent(new CustomEvent('trip-weather',{detail:data}));
        weatherNote.textContent = 'Open-Meteo · ' + (updated || '刚刚') + ' 更新';
      } catch (e) {
        clearTimeout(timer);
        weatherGrid.innerHTML = '<div class="wx-loading">实时天气暂不可用。可打开 <a class="link" href="https://www.weather.com.cn/" target="_blank" rel="noopener">中国天气网 ↗</a> 查看。</div>';
        weatherNote.textContent = '天气读取失败';
        window.dispatchEvent(new CustomEvent('trip-weather'));
      }
    }
    window.mountPacking?.(schedule, points, wx, loadWeather);
    loadWeather();
    setInterval(loadWeather, 900000);
  }

  // ---------- 行前清单：按组复制 ----------
  const listCopies = [...document.querySelectorAll('.cl-copy')];
  if (listCopies.length) {
    const readList = box => [...box.querySelectorAll('.checklist label')].map(label => {
      const input = label.querySelector('input');
      const title = label.querySelector('b');
      const note = label.querySelector('small');
      return (input && input.checked ? '☑ ' : '☐ ') + (title ? title.textContent.trim() : '') +
        (note ? ' — ' + note.textContent.trim() : '');
    }).join('\n');
    async function copyListText(text) {
      try { await navigator.clipboard.writeText(text); return true; }
      catch (e) {
        try {
          const ta = document.createElement('textarea');
          ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
          document.body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove();
          return true;
        } catch (e2) { return false; }
      }
    }
    const meta = {
      todo: ['行前待办', '（两人共享，任意一人勾选即可）'],
      vt: ['VT 装备', '（VT 个人携带）'],
      bt: ['BT 装备', '（BT 个人携带）'],
      shared: ['共用装备', '（一人带一份即可）']
    };
    listCopies.forEach(btn => {
      btn.addEventListener('click', async () => {
        const type = btn.dataset.copyList;
        const box = type === 'todo' ? btn.closest('.cl-box') : btn.closest('.mini-kit, .shared-kit');
        if (!box || !meta[type]) return;
        const text = '行旅手帖 · ' + meta[type][0] + '\n' + meta[type][1] + '\n\n' + readList(box);
        const ok = await copyListText(text);
        const old = btn.textContent;
        btn.textContent = ok ? '已复制' : '失败';
        btn.classList.toggle('done', ok);
        setTimeout(() => { btn.textContent = old; btn.classList.remove('done'); }, 1500);
      });
    });
  }

})();
