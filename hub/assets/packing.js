window.mountPacking = (schedule, points, weatherName, reload) => {
  const root = document.querySelector('#packing');
  if (!root) return;
  const el = id => root.querySelector('#pk-' + id);
  const dates = ['2026-12-31','2027-01-01','2027-01-02','2027-01-03'];
  const nights = ['12.30','12.31','01.01','01.02'];
  const routes = ['深圳 → 沈阳','沈阳 → 二道白河 → 松江河','万达滑雪 → 敦化 → 延吉','延吉 → 龙嘉 → 深圳'];
  const memory = new Map();
  function read(key){try{return localStorage.getItem(key)}catch{return memory.get(key)}}
  function save(key,value){memory.set(key,value);try{localStorage.setItem(key,value)}catch{}}
  // Station index, first local hour, hourly fallback from the Dec 28 forecast.
  // Hours over 23 belong to the next calendar day.
  const days = [
    {
      wear:['长袖＋防风长裤/软壳裤','加绒短靴/保暖徒步鞋'],
      bag:['薄棉服/轻羽绒、厚羽绒服/防风厚棉服','羊毛打底裤/内刷绒秋裤、厚袜','冷帽、手套'],
      rows:[
        ['深圳出发',[[4,18,[20,19,18]]],'机舱冷就加薄棉服/轻羽绒'],
        ['沈阳落地',[[0,23,[-4,-3,-3]]],'出航站楼前加打底裤、厚袜和厚外套']
      ]
    },{
      wear:['排汗内衣＋抓绒衫/羊毛衫＋厚羽绒服/防风厚棉服','羊毛打底裤/内刷绒秋裤＋中厚抓绒裤＋防风长裤/软壳裤','厚羊毛袜、防滑保暖靴、冷帽、手套'],
      bag:['薄棉服/轻羽绒、脖套','备用干袜'],
      rows:[
        ['沈阳出发',[[0,8,[-7,-8]]],'上车脱厚外套'],
        ['二道白河午后',[[1,11,[-7,-7,-8,-9]]],'出站穿回厚外套'],
        ['小镇傍晚',[[1,15,[-10,-11,-13,-14]]],'停下来拍照时加薄棉服/轻羽绒，戴脖套'],
        ['松江河夜间',[[2,19,[-16]]],'下车前戴好冷帽、手套']
      ]
    },{
      wear:['排汗内衣＋轻抓绒衫＋透气薄棉服','排汗打底裤（七分/长款）＋弹力抓绒裤＋雪裤','厚羽绒服/厚棉服、帽子、手套、雪袜、暖靴'],
      bag:['防风防水雪衣、护臀、护膝','雪镜、薄头套、防水手套','备用干袜、湿衣袋'],
      hotel:['干打底一套、抓绒衫/羊毛衫、厚袜','中厚抓绒裤＋防风长裤/软壳裤'],
      rows:[
        ['去雪场',[[2,6,[-24,-24]]],'脱厚外套，换雪衣、雪鞋，戴头盔、雪镜和护具'],
        ['万达滑雪',[[7,8,[-22,-20,-18,-16,-15,-15,-14]]],'滑热了脱薄棉服，排队冷再穿回'],
        ['收板回酒店',[[2,14,[-14,-15,-16]]],'换干衣和保暖靴，穿回厚外套'],
        ['敦化至延吉',[[5,17,[-19,-19]],[3,18,[-20,-20,-21,-21]]],'出站加薄棉服，戴好冷帽、手套']
      ]
    },{
      wear:['排汗内衣＋抓绒衫/羊毛衫＋薄棉服/轻羽绒＋厚羽绒服/防风厚棉服','羊毛打底裤/内刷绒秋裤＋中厚抓绒裤＋防风长裤/软壳裤','厚羊毛袜、防滑保暖靴、冷帽、手套'],
      bag:['写真用薄打底','返程长袖、薄袜'],
      rows:[
        ['早市与写真',[[3,7,[-20,-20,-20,-18,-17]]],'换装后披厚外套，开拍再脱'],
        ['延吉午后',[[3,12,[-16,-15,-16]]],'拍完换回出门那套'],
        ['龙嘉机场',[[6,17,[-22]],[6,19,[-24]]],'进航站楼脱厚外套'],
        ['深圳落地',[[4,24,[10]]],'换长袖、薄袜，脱抓绒裤，留薄棉服/轻羽绒']
      ]
    }
  ];
  const savedNames={"长袖＋防风长裤/软壳裤": "长袖＋软壳裤", "加绒短靴/保暖徒步鞋": "保暖鞋", "薄棉服/轻羽绒、厚羽绒服/防风厚棉服": "薄棉服、厚外套", "羊毛打底裤/内刷绒秋裤、厚袜": "保暖打底裤、厚袜", "排汗内衣＋抓绒衫/羊毛衫＋厚羽绒服/防风厚棉服": "保暖打底＋抓绒＋厚外套", "羊毛打底裤/内刷绒秋裤＋中厚抓绒裤＋防风长裤/软壳裤": "打底裤＋抓绒裤＋软壳裤", "厚羊毛袜、防滑保暖靴、冷帽、手套": "厚袜、保暖鞋、冷帽、手套", "薄棉服/轻羽绒、脖套": "薄棉服、脖套", "排汗内衣＋轻抓绒衫＋透气薄棉服": "速干打底＋轻抓绒＋薄棉服", "排汗打底裤（七分/长款）＋弹力抓绒裤＋雪裤": "七分打底裤＋弹力抓绒裤＋雪裤", "厚羽绒服/厚棉服、帽子、手套、雪袜、暖靴": "厚外套、冷帽、手套、滑雪袜、保暖鞋", "防风防水雪衣、护臀、护膝": "雪服外壳、护臀、护膝", "干打底一套、抓绒衫/羊毛衫、厚袜": "干打底、抓绒、保暖裤、软壳裤、厚袜", "排汗内衣＋抓绒衫/羊毛衫＋薄棉服/轻羽绒＋厚羽绒服/防风厚棉服": "保暖打底＋抓绒＋薄棉服＋厚外套"};
  const now=new Date(Date.now()+8*3600000);
  if(now.getUTCHours()>=18)now.setUTCDate(now.getUTCDate()+1);
  let day=Math.min(3,Math.max(0,Math.floor((now-Date.parse(dates[0]))/86400000)));
  let town=false;
  let who=read('trip-person')==='BT'?'BT':'VT', data=[], summary='';
  function tabs(id,labels,active,select){
    el(id).replaceChildren(...labels.map((label,i)=>{
      const b=document.createElement('button');
      b.type='button';b.textContent=label;b.setAttribute('aria-pressed',i===active);
      b.onclick=()=>{select(i);el(id).children[i].focus({preventScroll:true})};
      return b;
    }));
  }
  function count(){
    el('count').textContent=el('bag').querySelectorAll(':checked').length+' / '+el('bag').querySelectorAll('input').length+' 已备好';
  }
  const notes=[
    '贴身选美利奴羊毛/排汗化纤，落地前把厚外套拿出来。',
    '防风裤如果已有厚夹棉，可按体感减掉抓绒裤。',
    '单层雪裤加弹力抓绒裤。厚夹棉雪裤可按体感省去抓绒裤，穿好护具后试蹲，膝盖别绷紧。',
    '早市久站怕冷，可把抓绒裤换成轻薄羽绒裤/夹棉内胆裤。'
  ];
  function pack(){
    tabs('who',['VT','BT'],who==='VT'?0:1,i=>{who=i?'BT':'VT';save('trip-person',who);pack()});
    el('bag').replaceChildren();
    for(const [group,title] of [['wear','穿在身上'],['bag',day===2?'雪场包':'随身包'],['hotel','留在星程']]){
      if(!days[day][group])continue;
      const box=document.createElement('div');
      box.className='pk-'+group;
      box.innerHTML='<strong>'+title+'</strong>';
      for(const item of days[day][group]){
        const label=document.createElement('label'), input=document.createElement('input');
        const key=['cbs-wear',dates[day],who,group,savedNames[item]||item].join('/');
        input.type='checkbox';input.checked=read(key)==='1';
        input.onchange=()=>{save(key,input.checked?'1':'0');count()};
        label.append(input,item);box.append(label);
      }
      el('bag').append(box);
    }
    if(el('note')) el('note').textContent=notes[day];
    count();
  }
  function render(){
    let fallback=0;
    summary='';
    el('rows').replaceChildren();
    for(const [name,segments,change] of days[day].rows){
      const temps=segments.flatMap(([place,start,values])=>values.map((t,i)=>{
        const stamp=new Date(Date.parse(dates[day])+(start+i)*3600000).toISOString().slice(0,16);
        const h=data[place]?.hourly;
        return h?.temperature_2m?.[h.time?.indexOf(stamp)];
      }));
      const ok=!town&&temps.every(Number.isFinite);
      if(!ok)fallback++;
      const range=ok?temps.map(Math.round):segments.flatMap(s=>s[2]);
      const lo=Math.min(...range), hi=Math.max(...range);
      const text=(lo===hi?'约 '+lo:lo+'～'+hi)+'℃';
      const tr=el('rows').insertRow();
      for(const value of [name,text,change])tr.insertCell().textContent=value;
      summary+=name+' '+text+'  '+change+'\n';
    }
    el('source').hidden=!data.length;el('source').textContent=town?'看最新预报':'看 12.28 预报';
    el('info').textContent=!fallback?'逐小时预报':fallback===days[day].rows.length?'12.28 预报参考':'部分采用 12.28 预报';
  }
  function select(i){
    day=i;
    tabs('days',['12.31 去程','01.01 小镇','01.02 滑雪','01.03 返程'],day,select);
    el('route').textContent=routes[day];
    el('evening').textContent=nights[day]+' 晚准备';
    pack();render();
  }
  el('copy').onclick=async()=>{
    const btn=el('copy');
    const text=[dates[day]+' '+routes[day]+' · '+who,...Array.from(el('bag').children,box=>
      box.firstChild.textContent+'\n'+Array.from(box.querySelectorAll('label'),l=>(l.firstChild.checked?'☑ ':'☐ ')+l.textContent).join('\n')),notes[day],summary+el('info').textContent].join('\n\n');
    try{await navigator.clipboard.writeText(text);btn.textContent='已复制'}
    catch{window.prompt('复制清单',text)}
    setTimeout(()=>btn.textContent='复制清单',1600);
  };
  el('source').onclick=()=>{town=!town;render()};
  el('refresh').onclick=()=>{town=false;el('refresh').disabled=true;el('refresh').textContent='更新中…';reload()};
  window.addEventListener('trip-weather',e=>{
    data=e.detail||[];
    el('refresh').disabled=false;el('refresh').textContent='更新天气';render();
  });
  select(day);
};
