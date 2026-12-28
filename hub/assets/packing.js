// The timeline owns departure times. Extra rows cover transfers and long outdoor stops.
window.mountPacking = (schedule, points, weatherName, reload) => {
  const root = document.querySelector('#packing');
  if (!root) return;
  const el = id => root.querySelector('#pk-' + id);
  const dates = ['2026-12-31','2027-01-01','2027-01-02','2027-01-03'];
  const nights = ['12.30','12.31','01.01','01.02'];
  const routes = ['深圳 → 沈阳','沈阳 → 二道白河 → 松江河','万达滑雪 → 敦化 → 延吉','延吉 → 龙嘉 → 深圳'];
  const tasks = [
    ['随身包｜证件、手机、充电宝和充电线，存好接机信息','落地换装｜厚外套、保暖中间层、打底裤放在随手能拿的位置','出门穿｜长袖、软壳裤、防滑保暖鞋，厚袜单装','托运行李｜雪服、护具、洗漱包，分开装两人的换洗衣物','次晨小包｜抓绒、贴身衣、袜子放箱顶，半夜入住少翻箱'],
    ['飞沈阳前备好｜次日打底、抓绒、厚外套和保暖裤','随身包｜保暖中间层、冷帽、手套、脖套、保温杯','车站寄存前｜取出证件、充电宝、常用药和拍照用品','防潮｜留干袜、密封袋，雪场衣物单独装袋','到酒店后｜定好闹钟，早上 08:25 出门'],
    ['床边放好｜速干上衣、七分打底裤、轻抓绒套装、滑雪袜','雪场包｜保暖中间层、雪衣裤、护臀、护膝、雪镜、薄头套、防水手套','领具｜确认雪板、雪鞋、固定器和头盔，存好租赁凭证','储物柜｜厚外套、日常鞋、干袜、湿衣袋','酒店换装包｜干内衣裤、干抓绒、保暖裤、软壳裤、羊毛袜放箱顶','确认延退和寄存｜14:50 洗漱，15:28 带箱上车'],
    ['睡前晾干｜检查鞋袜、抓绒裤和手套，湿雪服单装','早市穿｜干打底、抓绒、保暖中间层、厚外套、保暖裤和防风裤','写真包｜薄打底、暖贴、手套，厚外套随身留在拍摄点','退房｜证件、充电器、洗漱品收齐，07:00 带箱去写真馆','返程｜长袖放随身包，充电宝随身，留出收纳厚外套的位置']
  ];
  // Station codes index the shared weather request. Temperatures are the Dec 28 town forecast only.
  const plan = [
    '1830 4 20 walk|1900 4 19 in|2005 4 18 ride|2350 0 -4 walk|0030 0 -3 walk 接机上车|0130 0 -3 hotel',
    '0800 0 -7 hotel 起床、整理行李|0825 0 -7 walk|0911 0 -8 ride|1126 1 -7 walk|1140 1 -7 in|1240 1 -7 walk 前往廊桥|1305 1 -8 walk|1340 1 -8 walk|1420 1 -9 in|1440 1 -9 walk|1510 1 -10 walk|1520 1 -10 walk|1535 1 -10 stop|1620 1 -11 walk 离开驯鹿园|1630 1 -11 in|1725 1 -13 walk|1755 1 -13 walk|1848 1 -14 ride|1907 2 -16 walk 长白山西站|1930 2 -16 hotel',
    '0650 2 -24 prep|0735 2 -24 prep|0800 7 -22 gear|0830 7 -22 ski|0900 7 -20 ski 练习换刃|1000 7 -18 ski 滑行、坐缆车|1100 7 -16 ski 上午收尾|1130 7 -16 lunch|1200 7 -15 ski|1300 7 -15 ski 下午练习|1345 7 -15 ski 最后一趟|1410 7 -14 gear|1430 7 -14 leave|1450 2 -14 wash|1528 2 -15 walk|1608 2 -16 ride|1710 5 -19 walk 敦化换乘|1801 5 -19 ride|1840 3 -20 walk 延吉西站|1915 3 -20 hotel|1940 3 -20 stop|2010 3 -21 in|2110 3 -21 stop|2150 3 -21 walk',
    '0700 3 -20 walk|0710 3 -20 stop|0750 3 -20 makeup|0900 3 -20 photo|1000 3 -18 photo 民俗园外拍|1100 3 -17 photo 民俗园外拍|1200 3 -16 walk|1210 3 -16 in|1320 3 -15 walk|1453 3 -16 ride|1717 6 -22 terminal|1900 6 -24 ride|0055 4 10 walk'
  ].map((line,d) => line.split('|').map(part=>{
    const [hhmm,place,t,kind,...name]=part.split(' ');
    const time=hhmm.slice(0,2)+':'+hhmm.slice(2);
    const next=(d===0 || d===3) && hhmm<'0300';
    const date=next ? (d===0 ? dates[1] : '2027-01-04') : dates[d];
    const event=schedule.find(x=>x.t.startsWith(date+'T'+time));
    return {time,key:date+'T'+hhmm.slice(0,2)+':00',next,place:+place,t:+t,kind,label:name.join(' ')||event?.label||points[place].name};
  }));
  const cnTime = () => new Date(Date.now()+8*3600000).toISOString();
  const today=cnTime().slice(0,10);
  let day=today==='2027-01-04'?3:Math.max(0,dates.indexOf(today)), who='VT', data=[], status='读取中';
  const memory = new Map();
  function read(key){try{return localStorage.getItem(key)}catch{return memory.get(key)}}
  function save(key,value){memory.set(key,value);try{localStorage.setItem(key,value)}catch{}}
  if(read('trip-person')==='BT') who='BT';
  let town=false;
  function forecast(row){
    if(town) return {...row,backup:true};
    const h=data[row.place]?.hourly, i=h?.time?.indexOf(row.key);
    if(!Number.isInteger(i)||i<0||!Number.isFinite(h.temperature_2m?.[i])) return {...row,backup:true};
    const feel=h.apparent_temperature?.[i],code=h.weather_code?.[i];
    return {...row,t:Math.round(h.temperature_2m[i]),feel:Number.isFinite(feel)?Math.round(feel):null,
      gust:Math.round(h.wind_gusts_10m?.[i]||0),code,sky:Number.isInteger(code)?weatherName(code):''};
  }
  function outfit(r){
    const cold=Math.min(r.t,r.feel??r.t), k=r.kind;
    const base='贴身打底', mid='保暖中间层', coat='厚外套';
    const legs=cold<=-15?'打底裤＋抓绒裤＋软壳裤':cold<0?'保暖打底裤＋软壳裤':'软壳裤';
    const upper=cold<=-19?[base,'抓绒',mid,coat]:cold<=-12?[base,mid,coat]:cold<=-5?[base,'抓绒',coat]:cold<2?[base,coat]:cold<16?['长袖',mid]:['长袖'];
    const snowLegs='速干七分裤＋抓绒裤＋护具＋雪裤';
    const skiTop='速干打底＋'+(cold<=-16?'轻抓绒＋':'')+mid+'＋雪服';
    const outside=upper.join('＋');
    const sets={
      walk:[outside,legs,cold<=-15?'戴冷帽、脖套和厚手套，拉起风帽':cold<0?'冷帽盖耳，戴手套':cold<16?'进室内可脱中间层':'中间层随身'],
      stop:[outside,legs,'久站加风帽，手脚发冷就进室内'],
      hotel:['室内留打底，外套挂起', '室内换轻便裤','检查衣袜是否干爽'],
      in:['室内留打底或抓绒',legs,'进门脱外套，出门再穿'],
      ride:['车内留长袖，中间层随手放',cold<0?'保留防风长裤，热时减内层':'轻便长裤','到站前穿回外层'],
      prep:['速干打底＋轻抓绒＋保暖中间层','七分打底裤＋抓绒裤＋雪裤','出门套厚外套，换雪服后寄存'],
      ski:[skiTop,snowLegs,cold<=-16?'缆车上收紧领口，滑热先通风':'轻抓绒按出汗情况增减'],
      gear:['速干打底＋抓绒＋保暖中间层',snowLegs,r.time==='08:00'?'换雪服、头盔、雪镜和雪鞋':'还具换回保暖鞋，取厚外套'],
      lunch:['脱雪服，留打底和干抓绒','保留滑雪下装','检查背部和袜子，出门前加衣'],
      leave:['干打底＋保暖中间层＋厚外套','雪裤，卸护具','换回保暖鞋'],
      wash:['换干打底和备用抓绒','换干内裤、保暖裤、软壳裤','换干袜，湿衣分装，15:28 上车'],
      makeup:['保留薄打底，按服装换装','保暖打底裤','把厚外套带进园'],
      photo:['打底＋写真服，间隙披厚外套',cold<=-15?'打底裤，宽松时加抓绒裤':'保留打底裤','分段拍摄，进室内暖手脚'],
      terminal:['连廊穿中间层，厚外套随身','保暖打底裤＋软壳裤','托运前取出返程长袖']
    };
    const out=sets[k];
    if(r.time==='08:00'&&r.kind==='hotel')out.splice(0,3,outside,legs,'厚外套出门前穿，保暖中间层随身');
    if(r.gust>=35)out[2]+=' · 阵风强，避开风口';
    if(r.code>=51)out[2]+=r.t<=0?' · 鞋底防滑':' · 带雨具';
    return out;
  }
  const buttons=(box,labels,selected,fn)=>{
    box.replaceChildren(...labels.map((label,i)=>{
      const b=document.createElement('button'); b.type='button'; b.textContent=label;
      b.setAttribute('aria-pressed',i===selected); b.onclick=()=>fn(i); return b;
    }));
  };
  function bag(){
    buttons(el('who'),['VT','BT'],who==='VT'?0:1,i=>{who=i?'BT':'VT';save('trip-person',who);bag()});
    const list=el('bag');
    function count(){el('count').textContent=who+' · '+list.querySelectorAll(':checked').length+' / '+tasks[day].length}
    list.replaceChildren(...tasks[day].map((task,i)=>{
      const key='cbs-night-'+dates[day]+who+i;
      const label=document.createElement('label'), input=document.createElement('input');
      input.type='checkbox';input.checked=read(key)==='1';
      input.onchange=()=>{save(key,input.checked?'1':'0');count()};
      label.append(input,task);return label;
    }));
    count();
  }
  let copy='';
  function render(){
    const rows=plan[day].map(forecast);
    const coldest=Math.min(...rows.map(r=>r.t));
    const backup=rows.filter(r=>r.backup).length;
    buttons(el('source'),['逐小时更新','城镇预报 · 12/28'],Number(town),i=>{town=Boolean(i);render()});
    el('route').textContent=routes[day];
    el('info').textContent=(town?'固定参考':backup===rows.length?(data.length?'时段暂无预报':status):'Open-Meteo · '+status)+(backup?'　* 12/28 城镇预报备份，非实时':'')+
      (day===2?'　雪场按万达附近预报，* 用松江河镇。山顶风更大。':'')+(day===3?'　龙嘉 * 参考长春市区。':'');
    el('evening').textContent=nights[day]+' 晚 · 备好明天的行李';
    el('shoes').textContent='室外最低约 '+coldest+'℃　'+(day===2?'雪鞋里穿一双滑雪袜，裤脚留在靴筒外。滑完换干袜和保暖鞋。':'防滑保暖鞋配羊毛袜，厚袜别挤脚趾。')+
      (rows.some(r=>r.gust>=35)?' 有强阵风，备好防风脖套。':'');
    el('rows').replaceChildren();
    copy=dates[day]+'　'+routes[day]+'\n'+el('info').textContent+'\n'+el('shoes').textContent;
    for(const r of rows){
      const tr=el('rows').insertRow();
      const place=r.place===7&&r.backup?'松江河镇':r.place===6&&r.backup?'长春市区':r.place===2?'松江河镇':points[r.place].name;
      const time=(r.next?'次日 ':'')+r.time;
      const temp=r.t+'℃'+(r.backup?' *':'');
      const more=[r.sky,r.feel!=null?'体感 '+r.feel+'°':'',r.gust>=35?'阵风 '+r.gust+' km/h':''].filter(Boolean).join(' · ');
      const wear=outfit(r);
      const cell=(main,note)=>{
        const td=tr.insertCell(); td.textContent=main;
        if(note){const sub=document.createElement('small');sub.textContent=note;td.append(sub)}
      };
      cell(time+'　'+r.label,place);cell(temp,more);
      wear.forEach((v,i)=>{cell(v);tr.lastChild.dataset.part=['上身','下身','提示'][i]});
      copy+='\n\n'+time+' '+r.label+' · '+place+' '+temp+' '+more+'\n上身 '+wear[0]+'\n下身 '+wear[1]+'\n'+wear[2];
    }
  }
  function select(i){
    day=i;buttons(el('days'),['12.31 去程','01.01 小镇','01.02 滑雪','01.03 返程'],day,select);
    bag();render();
  }
  el('copy').onclick=async()=>{
    const btn=el('copy');
    const text=el('evening').textContent+' · '+who+'\n'+[...el('bag').children].map(l=>(l.firstChild.checked?'☑ ':'☐ ')+l.textContent).join('\n')+'\n\n'+copy;
    try{await navigator.clipboard.writeText(text);btn.textContent='已复制'}
    catch{window.prompt('复制当天安排',text)}
    setTimeout(()=>btn.textContent='复制当天安排',1600);
  };
  el('refresh').onclick=()=>{town=false;render();el('refresh').disabled=true;el('refresh').textContent='更新中…';reload()};
  window.addEventListener('trip-weather',e=>{
    data=e.detail||[];
    status=data.length?cnTime().slice(5,16).replace('T',' ')+' 读取 · 每 15 分钟刷新':'天气暂不可用';

    el('refresh').disabled=false;el('refresh').textContent='更新天气';
    render();
  });
  select(day);
};
