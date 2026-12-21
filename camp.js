(() => {
  'use strict';
  const init = () => {
    const lab = document.getElementById('rl-lab');
    if (!lab || lab.dataset.rlLoaded) return;
    lab.dataset.rlLoaded = '1';
    const el = id => lab.querySelector('#rl-' + id);
    const move = el('move'), stop = el('stop'), start = el('start');
    const frame = el('frame'), actor = lab.querySelector('.rl-actor');
    const label = lab.querySelector('.rl-target');
    const rounds = Array.from(lab.querySelectorAll('.rl-rounds button'));
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    const art = {};
    for (const key of ['a','b','c']) {
      const path = 'assets/rl/' + key + '.webp';
      art[key] = new Image();
      art[key].src = path;
    }
    // Horizontal motion sampled from the rig's track.json every four source frames.
    const shift = {
      a:[0,0,0,0,1,12,33,53,76,100,128,150,170,176,177,182,191,204,220,242,272,313,357,409,473,542,552,549,546,545,545,545,545,544,544,544],
      b:[0,0,0,0,17,67,128,176,219,277,334,382,428,476,549,631,681,715,751,802,862,906,938,965,994,1014,1027,1062,1131,1224,1316,1352,1375,1395,1418,1447],
      c:[0,0,0,0,17,67,128,176,219,277,334,382,428,476,549,631,681,715,752,811,887,948,1002,1047,1107,1181,1239,1282,1295,1307,1316,1322,1317,1314,1315,1315]
    };
    // Two classroom scores out of 10 for each example: fast arrival and stability.
    const trials = {
      a:{name:'没站稳', pace:0, balance:0, time:1690, tip:'刚迈步就摔倒了，既没走到目标，也没站稳。'},
      b:{name:'冲过线', pace:10, balance:1, time:1710, tip:'到得快，却没刹住。提高“停得稳”的奖励，再试一次。'},
      c:{name:'稳稳停住', pace:7, balance:8, time:2220, tip:'它在橙线旁站稳了。试着只奖励速度，看看会有什么变化。'},
      d:{name:'原地不动', pace:0, balance:10, time:1210, tip:'站着不动也能拿高分。提高“走到目标”的奖励，再试一次。'}
    };
    // promo/poses/learn/*.npz, 50 Hz. Sample mapping follows native/learn/render.py.
    // pitch in degrees, left knee qpos[13] converted to degrees, forward displacement in cm.
    const traces = {"a":{"pitch":[1.0,1.0,1.0,1.0,0.9,0.0,-0.4,0.5,0.4,0.3,-0.0,-0.0,1.2,3.7,6.4,9.4,11.5,13.4,15.5,17.7,20.1,24.4,32.0,41.5,56.0,72.4,69.0,68.5,68.5,68.5,68.5,68.5,68.5,68.5,68.5,68.5],"knee":[-0.0,-0.0,-0.0,-0.0,1.6,10.6,14.0,8.4,-1.6,-9.4,-15.6,-18.6,-21.2,-25.8,-29.2,-30.6,-30.9,-30.9,-30.9,-30.9,-30.9,-30.6,-30.6,-30.6,-30.6,-31.3,-32.8,-32.8,-32.8,-32.8,-32.8,-32.8,-32.8,-32.8,-32.8,-32.8],"cm":[0.0,0.0,0.0,0.0,0.0,0.4,0.9,1.4,2.2,3.2,4.4,5.7,6.9,7.4,7.6,7.9,8.2,8.6,9.0,9.5,10.2,11.2,12.5,14.1,16.0,18.1,18.4,18.3,18.2,18.2,18.2,18.2,18.2,18.2,18.2,18.2],"ms":[0,47,94,142,189,236,283,330,378,425,472,519,566,614,661,708,755,802,850,897,944,991,1038,1086,1133,1180,1227,1274,1322,1369,1416,1463,1510,1558,1605,1652]},"b":{"pitch":[1.1,1.0,1.0,1.0,-0.2,0.5,-0.0,-1.0,-2.0,-0.5,-0.0,0.6,1.3,0.6,0.4,-0.1,0.5,0.2,0.6,0.8,-0.1,0.2,0.8,2.9,6.0,15.0,20.2,11.5,-2.0,-9.4,-3.2,12.0,21.9,17.0,5.0,-7.8],"knee":[-0.0,-0.0,-0.0,-0.0,12.6,2.1,-15.6,-7.6,21.2,17.9,-6.3,-12.4,-12.1,15.5,16.6,-7.3,-11.8,-10.3,18.0,19.8,-1.8,-7.6,-9.3,-9.9,-11.6,-19.5,-10.0,12.1,27.4,29.2,19.9,2.9,-17.7,-26.9,-41.2,-45.5],"cm":[0.0,-0.0,0.0,0.0,0.5,1.9,4.4,7.3,9.1,10.6,11.8,13.6,16.2,18.4,20.5,22.9,24.7,27.1,28.9,30.3,31.8,33.1,34.3,35.6,37.0,37.9,38.4,39.7,42.3,45.6,48.7,49.7,50.4,51.1,51.9,52.9],"ms":[0,112,224,336,448,560,672,784,896,1008,1120,1232,1344,1456,1568,1680,1792,1904,2014,2114,2201,2275,2336,2391,2447,2502,2557,2612,2667,2723,2778,2833,2888,2943,2999,3054]},"c":{"pitch":[1.1,1.0,1.0,1.0,-0.2,0.5,-0.0,-1.0,-2.0,-0.5,-0.0,0.6,1.3,0.6,0.4,-0.1,0.5,0.2,0.6,0.7,-0.1,0.5,0.2,0.3,0.5,0.0,0.4,0.9,0.9,-0.5,0.6,2.1,1.4,0.7,1.0,1.0],"knee":[-0.0,-0.0,-0.0,-0.0,12.6,2.1,-15.6,-7.6,21.2,17.9,-6.3,-12.4,-12.1,15.5,16.6,-7.3,-11.8,-10.3,18.3,16.8,-6.1,-12.4,-14.0,14.9,21.2,-5.0,-10.5,-10.3,6.0,-0.5,-0.8,-1.4,-1.4,-1.4,-1.4,-1.4],"cm":[0.0,-0.0,0.0,0.0,0.5,1.9,4.4,7.3,9.1,10.6,11.8,13.6,16.2,18.4,20.5,22.9,24.7,27.1,28.9,30.5,32.5,34.8,37.7,39.9,41.7,43.5,45.4,47.8,48.7,48.7,49.1,49.3,49.1,49.0,49.0,49.0],"ms":[0,112,224,336,448,560,672,784,896,1008,1120,1232,1344,1456,1568,1680,1792,1904,2016,2128,2240,2352,2464,2576,2688,2800,2912,3024,3136,3248,3360,3472,3584,3696,3808,3808]}};
    traces.d = {pitch:Array(36).fill(traces.a.pitch[0]),knee:Array(36).fill(0),
      cm:Array(36).fill(0),ms:traces.a.ms}; // stationary illustration
    const scrub = el('scrub'), play = el('play'), cursor = el('cursor');
    let current = 'c', sample = 0, session = [], last = null, clock = 0, active = false, playing = false, scale = 30;
    function message(title,text) {
      el('verdict').textContent = title;
      el('tip').textContent = text;
    }
    function points(key,part) {
      const r = traces[key];
      return r[part].map((a,i) => (i?'L':'M')+(600*r.ms[i]/r.ms[35]).toFixed(1)+' '+(54-50*a/scale).toFixed(1)).join('');
    }
    function plot(key,n=0) {
      current = key;
      scale = key==='a' ? 80 : key==='b' ? 50 : 30;
      lab.querySelector('.rl-series span:last-child').textContent = key==='d'?'静止对照':'仿真记录';
      frame.src = art[key==='d'?'a':key].src;
      el('pitch-line').setAttribute('d',points(key,'pitch'));
      el('knee-line').setAttribute('d',points(key,'knee'));
      el('ruler').innerHTML = '<span>'+scale+'°</span><span>0°</span><span>−'+scale+'°</span>';
      scrub.max = traces[key].ms[35];
      pose(n);
    }
    function pose(n) {
      sample = n;
      const r = traces[current], time = r.ms[n], end = r.ms[35];
      el('distance').textContent = r.cm[n].toFixed(1);
      for (const [i,k] of ['pitch','knee'].entries()) {
        el(k).textContent = r[k][n].toFixed(1)+'°';
        cursor.children[i].style.top = (54-50*r[k][n]/scale)/1.08+'%';
      }
      cursor.style.left = 100*time/end+'%';
      scrub.value = time;
      scrub.setAttribute('aria-valuetext',(time/1000).toFixed(2)+' 秒');
      el('clock').textContent = (time/1000).toFixed(2)+' / '+(end/1000).toFixed(2)+' 秒';
      if (current === 'd') n = 0;
      const x = 17.35 + (current === 'd'?0:shift[current][n]*.041);
      actor.style.left = x+'%';
      label.style.opacity = x>54?'0':'1';
      frame.style.transform = 'translate('+(-100*(n%6)/6)+'%,'+(-100*Math.floor(n/6)/6)+'%)';
      lab.classList.toggle('rl-success', current === 'c' && n >= 32);
    }
    function pick(i) {
      rounds.forEach((b,j) => {
        b.classList.toggle('rl-picked',j===i);
        b.setAttribute('aria-pressed', String(i===j));
      });
    }
    function haltPlayback() {
      cancelAnimationFrame(clock);
      playing = false;
      play.querySelector('span').textContent = '回放';
    }
    function toggle(on) {
      active = on;
      move.disabled = stop.disabled = play.disabled = scrub.disabled = on;
      start.disabled = on || !(+move.value + +stop.value);
      start.querySelector('span').textContent = on ? '模拟进行中…' : last ? '重新模拟 4 轮' : '开始 4 轮模拟';
      rounds.forEach(b => { b.disabled=on || !session.length; });
      el('hint').textContent = on || !session.length ? '前三轮比较，第四轮复试' : '点击任意一轮回放';
    }
    function clear() {
      haltPlayback();
      session = [];
      pick(-1);
      rounds.forEach((b,i) => {
        b.querySelector('strong').textContent = ['起步','尝试','调整','复试'][i];
        b.querySelector('b').textContent = '—';
        b.querySelector('i i').style.width = '0%';
      });
    }
    function update() {
      if (session.length || playing) clear();
      const g = +move.value, s = +stop.value, total = g+s;
      const weight = total ? Math.round(100*g/total) : 0;
      const report = document.getElementById('score-split');
      if (report) report.textContent = total
        ? '到达速度占 '+weight+'%，停步稳定性占 '+(100-weight)+'%。'
        : '两项奖励都是零，请先设定分值。';
      const bar = document.querySelector('.ratio');
      if (bar) bar.hidden = !total;
      if (bar) bar.firstElementChild.style.width = weight+'%';
      const example = trials.c;
      const exampleText = document.getElementById('score-example');
      if (exampleText) exampleText.textContent = total
        ? '例如，“稳稳停住”的速度得 7 分，稳定性得 8 分。按你的规则换算成百分制，得分为 '+Math.round(10*(g*example.pace+s*example.balance)/total)+' 分。'
        : '';
      for (const v of [move,stop]) {
        v.style.setProperty('--rl-value', (+v.value*10) + '%');
        el(v === move ? 'move-value' : 'stop-value').textContent = v.value;
      }
      toggle(false);
      if (!(g+s)) message('两项权重都是 0','至少提高一项奖励，让机器人知道哪种表现更好。');
      else if (last) message('上次结果 · '+last.name,'上次的速度和稳定权重分别为 '+last.g+' 和 '+last.s+'。调整权重，再看哪种走法得分最高。');
      else message('从动作到策略','机器人感知身体倾斜，调整关节。强化学习利用每次尝试的奖励，逐步改进行走策略。');
      el('state').textContent = '步态示例';
      plot('c');
    }
    function reset() {
      clear(); last=null; move.value=8; stop.value=2; update();
    }
    function examine(i) {
      const {key,score}=session[i], trial=trials[key];
      pick(i);
      plot(key);
      el('state').textContent='第 '+(i+1)+' 轮 · '+trial.name;
      message(trial.name+' · '+score+' 分','到达速度 '+trial.pace+' / 10，停步稳定性 '+trial.balance+' / 10。'+
        (key==='d'?'原地站立是对照组，使用固定姿态。':'观察躯干曲线起伏，判断它靠近目标时是否平稳。'));
    }
    function replay() {
      if (playing) { haltPlayback(); return; }
      if (sample===35) pose(0);
      playing=true;
      play.querySelector('span').textContent='暂停';
      const begin=performance.now()-traces[current].ms[sample];
      const tick=now=>{
        pose(frameAt(now-begin));
        if (sample===35) haltPlayback();
        else clock=requestAnimationFrame(tick);
      };
      clock=requestAnimationFrame(tick);
    }
    function frameAt(ms) {
      const times=traces[current].ms;
      if (ms>=times[35]) return 35;
      return Math.max(0,times.findIndex(t=>t>ms)-1);
    }
    const explain = {
      a:'躯干角度迅速增大，机器人失去平衡。看看下一轮怎样调整关节。',
      b:'它为了尽快到线而迈大步，接近橙线时，橙色曲线开始大幅波动。',
      c:'左膝交替弯曲和伸展，躯干角度却接近 0°。身体稳定，停步也更准确。',
      d:'保持原地站立，身体几乎不晃。它能得到稳定奖励，却没有靠近目标。'
    };
    function train(i) {
      const {key,score}=session[i], trial=trials[key];
      const phase='第 '+(i+1)+' 轮';
      plot(key); pick(i);
      el('state').textContent=phase+(i===3?' · 复试':' · 试走');
      message(i===3?'重试最高分的走法':phase+' · '+['观察身体','改变动作','调整步态'][i],
        i===3?'按你的奖励权重，这种走法得分最高。看看它是否也完成了任务。':explain[key]);
      const duration=reduced.matches ? 390 : trial.time, begin=performance.now();
      let done=false;
      function tick(now) {
        const t=now-begin;
        if (!done) {
          pose(reduced.matches?35:Math.min(35,Math.floor(t/duration*36)));
          if (t>=duration) {
            done=true;
            const b=rounds[i];
            b.querySelector('strong').textContent=trial.name;
            b.querySelector('b').textContent=score+' 分';
            b.querySelector('i i').style.width=score+'%';
            el('state').textContent=phase+' · '+trial.name;
          }
        }
        if (t < duration + (i===3 ? 0 : 570)) clock=requestAnimationFrame(tick);
        else if (i<3) train(i+1);
        else {
          const title=last && last.name!==trial.name?'上次'+last.name+'，这次'+trial.name:'最终结果 · '+trial.name;
          last={g:+move.value,s:+stop.value,name:trial.name}; toggle(false);
          message(title,trial.tip);
        }
      }
      clock=requestAnimationFrame(tick);
    }
    start.addEventListener('click',()=>{
      const g=+move.value,s=+stop.value;
      if (active || !(g+s)) return;
      clear();
      session=['a',g>=s?'b':'d','c'].map(key=>{
        const {pace,balance}=trials[key];
        return {key,score:Math.round(10*(g*pace+s*balance)/(g+s))};
      });
      session.push(session.reduce((a,b)=>a.score>b.score?a:b));
      toggle(true);train(0);
    });
    rounds.forEach((b,i)=>b.addEventListener('click',()=>{
      if(active||!session[i])return;
      haltPlayback(); examine(i); replay();
    }));
    play.addEventListener('click',replay);
    scrub.addEventListener('input',()=>{
      haltPlayback();
      const t=+scrub.value, i=frameAt(t), times=traces[current].ms;
      pose(i<35 && times[i+1]-t < t-times[i] ? i+1 : i);
    });
    scrub.addEventListener('keydown',event=>{
      const by={ArrowRight:1,ArrowUp:1,ArrowLeft:-1,ArrowDown:-1,PageUp:5,PageDown:-5};
      if(!(event.key in by))return;
      event.preventDefault();haltPlayback();
      pose(Math.min(35,Math.max(0,sample+by[event.key])));
    });
    move.addEventListener('input',update);
    stop.addEventListener('input',update);
    el('reset').addEventListener('click',reset);
    window.campRL={reset,leave(){if(active)reset();else haltPlayback()}};
    reset();
  };
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',init,{once:true});
  else init();
})();

(()=>{
 const el=k=>document.getElementById('ag-'+k),put=(k,s)=>document.getElementById(k).textContent=s;
 const next=el('next'),back=el('back'),auto=el('auto'),finish=el('finish'),history=el('history'),route=el('route'),trail=el('done'),actor=el('actor');
 const smallMotion=matchMedia('(prefers-reduced-motion: reduce)');
 const modes=Array.from(document.querySelectorAll('[data-policy]')),phases=Array.from(document.querySelectorAll('.ag-strip span'));
 const images=['start','approach','arrive'].map(name=>'assets/'+name+'.webp');
 const observations=['蓝椅在前方，黄旗在椅子的右边。','停稳后，新的画面里出现了一个红球，挡住原路线。','黄旗底座现在就在镜头前，蓝椅在左边。'];
 const boxes=[
  [['蓝椅',55.5,18,21,55,50],['黄旗',78,35,12,38,20]],
  [['蓝椅',21,3,31,75,52,true],['黄旗',64,23,15.4,55,20],['红球',50.6,66,11.5,20,50]],
  [['黄旗',41.5,4,27.5,88,22,true]]
 ];
 const colors={蓝椅:'#2269d5',黄旗:'#ffcf35',红球:'#d23a21'};
 const line='M64 81L232 81',direct='M232 81H546',detour='M232 81 C269 81 274 132 339 132 H398 C469 132 458 81 546 81';
 let i=0,policy='detour',answer='',playing=false,wait=0,raf=0,moving=false,elapsed=0,last=0,currentLeg=null,shown=-1,annotate=true;
 const setPath=(node,d)=>d?node.setAttribute('d',d):node.removeAttribute('d');
 const task=()=>'走到'+el('flag').selectedOptions[0].text+'旁，到了'+finish.selectedOptions[0].text+'。';
 const rule=()=>modes.find(b=>b.dataset.policy===policy).textContent;
 const blocked=()=>el('block').checked, missing=()=>el('flag').value==='blue';
 const choice=()=>!missing()&&blocked()&&policy==='ask'&&i===4&&!answer;
 const end=()=>missing()||i===7||i===4&&answer==='no';
 const here=(x,y,degrees=0)=>actor.setAttribute('transform','translate('+x+' '+y+') rotate('+degrees+')');
 function scene(k){
  if(k===shown)return;
  shown=k;
  const photo=el('photo');
  if(k===1)observations[1]=blocked()?'停稳后，新的画面里出现了一个红球，挡住原路线。':'停稳后，画面里仍能看到黄旗。前方没有新障碍。';
  photo.src=k===1&&!blocked()?'assets/clear.webp':images[k];photo.alt='教学示意图。'+observations[k];
  el('fnumber').textContent='相机画面 0'+(k+1);
  document.querySelector('.ag-bboxes').innerHTML=boxes[k].filter(([n])=>blocked()||n!=='红球').map(([name,x,y,w,h,foot,inside])=>
   '<div style="left:'+x+'%;top:'+y+'%;width:'+w+'%;height:'+h+'%;--foot:'+foot+'%;--obj:'+colors[name]+';--fg:'+(name==='黄旗'?'#362708':'#fff')+'"><span class="'+(inside?'inside':'')+'">'+name+'</span></div>').join('');
 }
 function layer(){
  document.querySelector('.ag-bboxes').hidden=!annotate;
  el('switch').setAttribute('aria-pressed',annotate);
  el('switch').querySelector('span').textContent=annotate?'隐藏标注':'显示标注';
 }
 function describe(){
  const final={
   nod:['点头回应','黄旗已经到达，机器人点头完成最后一项指令。','head_expression · 点头'],
   stop:['停下等待','确认已到黄旗旁，结束行走并等待新指令。','stop_moving'],
   report:['报告位置','机器人回答“我到了黄旗旁，蓝椅在我的左边。”','answer · 报告位置']
  }[finish.value];
  const plan=!blocked()?[1,'沿原路走','画面没有新障碍，两条提示词都会让机器人继续靠近黄旗。','go_to · yellow_flag_1']:answer==='no'?[3,'已结束','你选择结束任务。机器人留在红球前，黄旗还没到。','stop_moving']:
   choice()?[1,'等待你的决定','“原路线多了一个红球。可以从右侧绕过去吗？” 等你回答之前，机器人保持静止。','ask_user']:
   [1,'选择新路线',answer==='yes'?'你已同意绕行。目标不变，导航程序在红球右侧找到了新路线。':'提示词允许绕行。大模型仍选择黄旗为目标，导航程序在红球右侧找到新路线。','go_to · yellow_flag_1'];
  const steps=[
   [0,'读懂目标','画面里有蓝椅和黄旗。机器人要先找到黄旗，靠近后再'+finish.selectedOptions[0].text+'。','目标 · yellow_flag_1'],
   [1,'选择技能','大模型选择“走向黄旗”。导航程序根据物体在地面上的相对位置，规划出蓝色虚线路线。','go_to · yellow_flag_1'],
   [2,'执行一段路','步态策略根据身体倾斜和关节位置调整双腿。走完一段，先停稳，再取下一张图。','步态控制 · 行走后停稳'],
   !blocked()?[3,'前方畅通','更新画面，仍可沿原路靠近黄旗。','前方无新增障碍']:[3,'发现变化','新画面中出现红球。把它加入地图，原路线已被挡住。下一步要遵守你选择的规则。','新增障碍 · red_ball_1'],
   plan,
   !blocked()?[2,'继续靠近','沿着原来的路线靠近旗杆，等待新的画面。','步态控制 · 行走']:[2,'按新路线行走','沿着新路线从红球右侧绕行。绿色线记录走过的路，灰色虚线是放弃的原路线。','步态控制 · 绕行'],
   [3,'核对结果','重新拍照，旗杆底座已经近在眼前。确认到达后，再检查任务里还有什么要求。','目标确认 · yellow_flag_1'],
   [2,...final]
  ];
  const [phase,title,desc,tool]=missing()?[0,'缺少目标','“我看到了蓝椅和黄旗，但没看到蓝旗。你指的是黄旗吗？” 请在任务指令中重新选择目标。','ask_user · 核对目标']:steps[i];
  phases.forEach((p,k)=>p.classList.toggle('current',k===phase));
  el('title').textContent=['观察','规划','行动','反馈'][phase]+' · '+title;
  el('say').textContent=desc;el('call').textContent=tool;
  el('count').textContent=missing()?'待澄清':answer==='no'?'已结束':end()?'已完成':(i+1)+' / 8';
  el('ask').hidden=!choice();
  el('hint').textContent=missing()?'蓝色的物体是椅子。指令和画面对不上时，先请求澄清，避免朝错误目标行走。':!blocked()?'对照实验。加入红球，比较原路线怎样随新画面变化。':i<3?'地面上的标记点用来估计物体的位置。每次停稳后，再用新画面核对路线。':i<6?'现在切换系统提示词。保持同一张图，比较机器人是询问你，还是继续绕行。':'大模型选择下一步，步态策略控制关节。动作改变了视野，新画面又成为下一次判断的依据。';
  put('step-in','任务指令：'+task()+'\n系统提示词：'+rule());
  put('step-memory','当前观察：'+observations[shown]+(answer?' 你的反馈：'+(answer==='yes'?'同意绕行。':'结束任务。'):''));
  put('step-out','第 '+(i+1)+' 步  '+tool+'\n'+desc);
 }
 function controls(){
  back.disabled=!i;
  next.disabled=missing()||choice()||playing||moving;
  next.querySelector('span').textContent=missing()?'等待修改':end()?'再试一次':'下一步';
  auto.disabled=choice();
  if(missing()){auto.innerHTML='<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 4v6h6M4 10a8.3 8.3 0 1 1 .8 6"/></svg> <span>改为黄旗</span>';return}
  auto.innerHTML=(playing?'<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14M16 5v14"/></svg>':'<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M6 4v16l13-8Z"/></svg>')+'<span>'+(playing?'暂停演示':end()?'重新演示':i?'继续演示':'自动演示')+'</span>';
 }
 function pause(){
  playing=false;clearTimeout(wait);cancelAnimationFrame(raf);last=0;controls();
 }
 function after(){
  moving=false;
  if(end()||choice())playing=false;
  controls();
  if(playing)wait=setTimeout(()=>go(i+1,true),i===3?3200:i===2||i===5?1200:2500);
 }
 function tick(now){
  if(!moving)return;
  if(last)elapsed+=now-last;
  last=now;
  const frac=smallMotion.matches?1:Math.min(elapsed/currentLeg.t,1),dist=currentLeg.length*frac;
  const pt=trail.getPointAtLength(dist),ahead=trail.getPointAtLength(Math.min(currentLeg.length,dist+1));
  here(pt.x,pt.y,Math.atan2(ahead.y-pt.y,ahead.x-pt.x)*180/Math.PI);
  trail.style.strokeDasharray=dist+' 10000';
  if(frac<1)raf=requestAnimationFrame(tick);
  else{trail.style.strokeDasharray='';if(i===5)setPath(trail,line+currentLeg.path);setPath(route,'');after()}
 }
 function go(n,animate=false){
  cancelAnimationFrame(raf);clearTimeout(wait);last=elapsed=0;moving=false;
  i=Math.min(7,Math.max(0,n));
  if(i<4)answer='';
  scene(i<3?0:i<6?1:2);
  el('ball').setAttribute('visibility',i>=3&&blocked()?'visible':'hidden');
  const replanned=i>4||i===4&&!choice()&&answer!=='no';
  const leg=blocked()?detour:direct;
  setPath(history,i>=3&&blocked()?direct:'');
  setPath(route,i===1?line+direct:i===4&&replanned?leg:'');
  route.style.stroke='';route.style.strokeDasharray='';
  setPath(trail,i>=5?line+leg:i>=2?line:'');
  trail.style.strokeDasharray='';
  here(i>=5?546:i>=2?232:64,81);
  describe();
  if(animate&&(i===2||i===5)&&!smallMotion.matches){
   setPath(trail,i===2?line:leg);
   if(i===5){setPath(route,line);route.style.stroke='#088678';route.style.strokeDasharray='none'}
   moving=true;currentLeg={path:leg,t:i===2?1200:2200,length:trail.getTotalLength()};
   controls();tick(performance.now());
  }else after()
 }
 function reset(){pause();answer='';go(0)}
 function select(p){
  policy=p;modes.forEach(b=>b.setAttribute('aria-pressed',b.dataset.policy===p));
 }
 modes.forEach(b=>b.onclick=()=>{
  if(policy===b.dataset.policy)return;
  pause();select(b.dataset.policy);answer='';go(i>=3?4:i)
 });
 finish.onchange=reset;el('flag').onchange=reset;
 el('block').onchange=()=>{pause();shown=-1;answer='';go(i>=3?4:i)};
 el('reset').onclick=()=>{select('detour');el('flag').value='yellow';el('block').checked=true;shown=-1;finish.value='nod';annotate=true;layer();reset()};
 el('switch').onclick=()=>{annotate=!annotate;layer()};
 el('yes').onclick=()=>{answer='yes';go(4)};
 el('no').onclick=()=>{answer='no';go(4)};
 next.onclick=()=>{if(end())reset();else go(i+1,true)};
 back.onclick=()=>{pause();go(i-1)};
 auto.onclick=()=>{
  if(missing()){el('flag').value='yellow';reset();return}
  if(playing){pause();return}
  if(end()){reset();playing=true;after();return}
  playing=true;controls();
  if(moving){last=0;raf=requestAnimationFrame(tick)}else go(i+1,true);
 };
 window.campAgent={pause,reset};
 reset()
})();

(()=>{
 const buttons=Array.from(document.querySelectorAll('.hw-key'));
 const id=name=>document.getElementById(name);
 let active=0;
 function show(index){
  active=(index+buttons.length)%buttons.length;
  const selected=buttons[active], {title,detail,question,code,spec}=selected.dataset;
  buttons.forEach((b,i)=>b.setAttribute('aria-pressed',i===active));
  for(const [key,text] of Object.entries({'hw-title':title,'robot-title':title,'hw-desc':detail,'hw-exercise':question,'hw-code':code,'hw-detail':spec}))id(key).textContent=text;
  for(const photo of [id('hw-large'),id('hw-photo').querySelector('img')]){
   photo.src=selected.querySelector('img').src;photo.alt=title+'实拍';
  }
  document.querySelectorAll('.hw-count').forEach(label=>label.textContent=String(active+1).padStart(2,'0')+' / '+String(buttons.length).padStart(2,'0'));
 }
 buttons.forEach((button,i)=>button.onclick=()=>show(i));
 id('part-next').onclick=()=>show(active+1);id('part-back').onclick=()=>show(active-1);
 id('structure').addEventListener('keydown',e=>{if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();show(active+(e.key==='ArrowRight'?1:-1))}});
 show(0);
})();

(()=>{
const $=s=>document.querySelector(s),all=s=>Array.from(document.querySelectorAll(s));
const menu=$('.menu'),nav=$('#nav');
function expandMenu(visible){
 nav.classList.toggle('open',visible);menu.setAttribute('aria-expanded',visible);menu.setAttribute('aria-label',visible?'收起菜单':'展开菜单');
}
menu.addEventListener('click',()=>expandMenu(!nav.classList.contains('open')));
document.addEventListener('click',e=>{if(!menu.contains(e.target))expandMenu(false)});
document.addEventListener('keydown',e=>{if(e.key==='Escape')expandMenu(false)});
matchMedia('(min-width:761px)').addEventListener('change',()=>expandMenu(false));
const links=all('nav a'),sections=links.map(a=>$(a.hash));
function trackScroll(){
 let index=0;
 sections.forEach((s,i)=>{if(s.getBoundingClientRect().top<innerHeight*.28)index=i});
 links.forEach((a,i)=>{if(i===index)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current')})
}
window.addEventListener('scroll',trackScroll,{passive:true});trackScroll();
const tabs=all('[data-tab]'),another=$('#another');
let current='rl';
function lab(mode){
 current=mode;
 tabs.forEach(t=>{
  const selected=t.dataset.tab===mode;t.setAttribute('aria-selected',selected);t.tabIndex=selected?0:-1;
  $('#'+t.getAttribute('aria-controls')).hidden=!selected;
 });
 if(mode==='rl')window.campAgent.pause();
 else window.campRL?.leave();
 another.firstChild.textContent=mode==='rl'?'切换到智能体实验 ':'切换到步态实验 ';
}
function selectLab(mode,jump=false){
 lab(mode);
 if(location.hash!=='#lab-'+mode)history.replaceState(null,'','#lab-'+mode);
 if(jump)$('#lab .labtop').scrollIntoView({block:'start'});
}
tabs.forEach(t=>{
 t.onclick=()=>selectLab(t.dataset.tab);
 t.onkeydown=e=>{if(['ArrowRight','ArrowLeft','Home','End'].includes(e.key)){
  e.preventDefault();const tab=e.key==='Home'?tabs[0]:e.key==='End'?tabs[1]:tabs.find(a=>a!==t);
  selectLab(tab.dataset.tab);tab.focus();
 }}
});
all('.course').forEach(el=>el.onclick=e=>{
 if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
 e.preventDefault();selectLab(el.hash.split('-')[1],true)
});
another.onclick=()=>selectLab(current==='rl'?'agent':'rl',true);
function applyHash(){if(/^#lab-(agent|rl)$/.test(location.hash))selectLab(location.hash.slice(5),true)}
window.addEventListener('hashchange',applyHash);applyHash();
// Bring the camera and its controls into the same viewport on laptop displays.
for(const selector of ['#ag-auto','#ag-next','#rl-start']){
 $(selector).addEventListener('click',()=>{
  if(innerWidth<901)return;
  const panel=$(selector).closest('.ag-lab,#rl-lab'),top=panel.getBoundingClientRect().top;
  if(top>145||top<0)panel.scrollIntoView({block:'start'});
 })
}
const days=all('.day-btn');
const scene=$('#day-image');
const dayPhotos=[['assembly.webp','学生组装白橙色机器人'],['track.jpg','学生在训练场观察机器人走向目标'],['class.jpg','学生展示机器人课堂问答']];
days.forEach((button,i)=>button.onclick=()=>{
 const top=button.closest('.days-layout').getBoundingClientRect().top;
 days.forEach((b,j)=>{
  b.setAttribute('aria-expanded',i===j);
  b.closest('article').classList.toggle('on',i===j);
  $('#day'+(j+1)).hidden=i!==j;
 });
 if(scene.dataset.index!==String(i)){
  scene.src='assets/'+dayPhotos[i][0];scene.alt=dayPhotos[i][1];scene.dataset.index=i;
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches)scene.animate([{opacity:.4},{opacity:1}],{duration:300});
 }
 $('#day-count').textContent='0'+(i+1)+' / 03';
 if(innerWidth<=760&&top<0&&button.getBoundingClientRect().top<70)button.closest('.days-layout').scrollIntoView({block:'start'});
});
all('.questions details').forEach(q=>q.addEventListener('toggle',()=>{
 if(q.open)all('.questions details').forEach(o=>{if(o!==q)o.open=false})
}));
const movie=$('#movie'),video=$('#reel'),chapters=all('[data-seek]');
const filmNote=$('#film-note'),filmRetry=$('#film-retry');
let queuedSeek=null,filmTimer;
function filmMessage(text='',retry=false){
 clearTimeout(filmTimer);
 filmNote.hidden=!text;
 filmNote.querySelector('span').textContent=text;
 filmRetry.hidden=!retry;
}
function filmWaiting(){
 clearTimeout(filmTimer);
 filmTimer=setTimeout(()=>{
  if(movie.open&&!video.error&&video.readyState<3)filmMessage('视频加载较慢，可稍候或单独打开。',true);
 },6500);
}
function seekFilm(){
 if(queuedSeek!==null&&video.readyState>=1){
  video.currentTime=queuedSeek;
  queuedSeek=null;
 }
}
function startFilm(seconds=null,reload=false){
 filmMessage();
 if(seconds!==null)queuedSeek=seconds;
 else if(video.ended)queuedSeek=0;
 if(reload||video.error)video.load();
 seekFilm();
 filmWaiting();
 // Keep play() in the original click handler for mobile browsers.
 const attempt=video.play();
 if(attempt)attempt.catch(error=>{
  if(!movie.open||error.name==='AbortError')return;
  if(error.name==='NotAllowedError')filmMessage('请点视频中的播放键继续。');
  else filmMessage('无法播放，请重试或单独打开视频。',true);
 });
}
movie.querySelector('.film-direct').addEventListener('click',()=>{
 video.pause();
 filmMessage();
});
const quality=$('#film-quality');
quality.value=video.getAttribute('src');
quality.onchange=()=>{
 const position=queuedSeek??(video.ended?0:video.currentTime);
 const source=quality.value;
 movie.querySelector('.film-direct').href=source;
 video.src=source;
 startFilm(position);
};
video.onloadedmetadata=seekFilm;
video.onplaying=()=>filmMessage();
video.onwaiting=filmWaiting;
video.onerror=()=>{if(movie.open)filmMessage('视频加载失败，请重试或单独打开。',true)};
filmRetry.onclick=()=>startFilm(queuedSeek??video.currentTime,true);
video.ontimeupdate=()=>chapters.forEach((b,i)=>b.classList.toggle('active',+b.dataset.seek<=video.currentTime&&(!chapters[i+1]||+chapters[i+1].dataset.seek>video.currentTime)));
chapters.forEach(b=>b.onclick=()=>startFilm(+b.dataset.seek));
all('[data-open]').forEach(trigger=>trigger.onclick=e=>{
 if(trigger.dataset.open==='movie'){
  if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||!movie.showModal)return;
  e.preventDefault();
 }
 expandMenu(false);
 const dialog=document.getElementById(trigger.dataset.open);
 dialog.showModal();document.body.classList.add('frozen');dialog.scrollTop=0;
 if(dialog===movie)startFilm();
});
all('dialog').forEach(d=>{
 d.querySelector('[data-close]').onclick=()=>d.close();
 d.addEventListener('click',e=>{
  const r=d.getBoundingClientRect();
  if(e.target===d&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))d.close();
 });
 d.addEventListener('close',()=>{if(d===movie){queuedSeek=null;video.pause();filmMessage()}document.body.classList.remove('frozen')});
});
const invite='MicroDuck 具身智能寒假营\n活动地点：清华大学\n寒假三天，课上每人一台。\n第一天，组装与强化学习。第二天，编写提示词，让大模型根据画面找旗。第三天，个人作品展示与同伴互测。\n以上为拟定日程，具体日期、费用及报名方式另行公布。';
const copy=$('#copy');
copy.onclick=async()=>{
 try{await navigator.clipboard.writeText(invite);copy.lastChild.textContent=' 已复制';setTimeout(()=>copy.lastChild.textContent=' 复制营期信息',2200)}
 catch{const a=$('#copyText');a.hidden=false;a.value=invite;a.focus();a.select();copy.lastChild.textContent=' 请手动复制'}
};

})();
