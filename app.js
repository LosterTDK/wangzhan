(function () {
  const $ = (id) => document.getElementById(id);
  const tabs = Array.from(document.querySelectorAll('.tab-btn'));
  const panels = {
    'home': $('home'),
    'knowledge': $('knowledge'),
    'games': $('games'),
    'profile': $('profile'),
    'guardian': $('guardian'),
    'about': $('about')
  };

  tabs.forEach(btn => {
    btn.addEventListener('click', () => {
      tabs.forEach(b => b.setAttribute('aria-selected', 'false'));
      btn.setAttribute('aria-selected', 'true');
      Object.values(panels).forEach(p => { if (p) p.hidden = true; });
      const targetPanel = panels[btn.dataset.target];
      if (targetPanel) targetPanel.hidden = false;
      if (btn.dataset.target === 'games') {
        const firstGameBtn = document.querySelector('.game-tab-btn[data-target="cn-area"]');
        if (firstGameBtn) firstGameBtn.click();
      }
    });
  });

  const goLearn = $('goLearn');
  const goGames = $('goGames');
  const goProfile = $('goProfile');
  if (goLearn) goLearn.addEventListener('click', () => {
    const t = tabs.find(b => b.dataset.target === 'knowledge');
    if (t) t.click();
  });
  if (goGames) goGames.addEventListener('click', () => {
    const t = tabs.find(b => b.dataset.target === 'games');
    if (t) t.click();
  });
  if (goProfile) goProfile.addEventListener('click', () => {
    const t = tabs.find(b => b.dataset.target === 'profile');
    if (t) t.click();
  });

  const db = {
    load() { try { return JSON.parse(localStorage.getItem('eduSite') || '{}'); } catch { return {}; } },
    save(d) { localStorage.setItem('eduSite', JSON.stringify(d)); }
  };
  const state = db.load();
  state.profile = state.profile || { nickname: '', grade: '3-4', avatar: '⭐️' };
  state.points = state.points || 0;
  state.badges = state.badges || [];
  state.wrongBook = state.wrongBook || [];
  state.leaderboard = state.leaderboard || [];
  state.usage = state.usage || { todayDate: new Date().toDateString(), minutes: 0 };
  state.settings = state.settings || { dailyLimit: 60, disabledGames: {}, guardianPwd: '' };
  state.usedMap = state.usedMap || {};
  db.save(state);

  function shuffle(arr){ for(let i=arr.length-1;i>0;i--){ const j=Math.floor(Math.random()*(i+1)); [arr[i],arr[j]]=[arr[j],arr[i]];} return arr; }

  async function loadGameData(){
    try{
      const res = await fetch('assets/data/game-data.json');
      if (!res.ok) return;
      const data = await res.json(); window.__gameData = data;
      if (data.english_pairs) ['easy','medium','hard'].forEach(d=>{ if (data.english_pairs[d]) english.pairs[d] = [...english.pairs[d], ...data.english_pairs[d]]; });
      if (data.english_spell_words) ['easy','medium','hard'].forEach(d=>{ if (data.english_spell_words[d]) spell.words[d] = [...spell.words[d], ...data.english_spell_words[d]]; });
      if (data.en_dialog) ['easy','medium','hard'].forEach(d=>{ if (data.en_dialog[d]) enDialog.bank[d] = [...enDialog.bank[d], ...data.en_dialog[d]]; });
      if (data.idioms) ['easy','medium','hard'].forEach(d=>{ if (data.idioms[d]) idiom.bank[d] = [...idiom.bank[d], ...data.idioms[d]]; });
      if (data.idiom_list && Array.isArray(data.idiom_list)) { idiom.dynamicList = data.idiom_list; }
      if (data.collocations) ['easy','medium','hard'].forEach(d=>{ if (data.collocations[d]) cnColloc.bank[d] = [...cnColloc.bank[d], ...data.collocations[d]]; });
      if (data.snake_sentences) ['easy','medium','hard'].forEach(d=>{ if (data.snake_sentences[d]) { window.__snakeSentences = window.__snakeSentences || {}; window.__snakeSentences[d] = (window.__snakeSentences[d]||[]).concat(data.snake_sentences[d]); } });
      if (data.science_quiz) ['easy','medium','hard'].forEach(d=>{ if (data.science_quiz[d]) science.bank[d] = [...science.bank[d], ...data.science_quiz[d]]; });
      if (data.math_pattern) ['easy','medium','hard'].forEach(d=>{ if (data.math_pattern[d]) { mathPattern._extra = mathPattern._extra || {}; mathPattern._extra[d] = (mathPattern._extra[d]||[]).concat(data.math_pattern[d]); } });
      if (data.math_apply) ['easy','medium','hard'].forEach(d=>{ if (data.math_apply[d]) mathApply.bank[d] = [...mathApply.bank[d], ...data.math_apply[d]]; });
      if (data.trash_items) trash.items = [...trash.items, ...data.trash_items];
      if (data.snake_sentences) ['easy','medium','hard'].forEach(d=>{ if (data.snake_sentences[d]) { window.__snakeSentences = window.__snakeSentences || {}; window.__snakeSentences[d] = (window.__snakeSentences[d]||[]).concat(data.snake_sentences[d]); } });
    } catch {}
  }

  function sampleWithoutRepeat(arr, n, key){
    const used = new Set(state.usedMap[key] || []);
    const notUsed = []; for(let i=0;i<arr.length;i++){ if(!used.has(i)) notUsed.push(i); }
    shuffle(notUsed);
    const chosen = [];
    while (chosen.length < n && notUsed.length) chosen.push(notUsed.pop());
    while (chosen.length < n && arr.length){ const i=Math.floor(Math.random()*arr.length); if(!chosen.includes(i)) chosen.push(i); }
    state.usedMap[key] = Array.from(new Set([...(state.usedMap[key]||[]), ...chosen])).slice(0, arr.length);
    db.save(state);
    return chosen.map(i=>arr[i]);
  }

  loadGameData();

  const nicknameInput = $('nickname');
  const gradeSel = $('grade');
  const saveProfileBtn = $('saveProfile');
  const eyeToggle = $('eyeToggle');
  if (nicknameInput) nicknameInput.value = state.profile.nickname || '';
  if (gradeSel) gradeSel.value = state.profile.grade || '3-4';
  if (saveProfileBtn) saveProfileBtn.addEventListener('click', () => {
    state.profile.nickname = (nicknameInput.value || '').trim().slice(0, 12) || '同学';
    state.profile.grade = gradeSel.value;
    db.save(state);
    renderHomeRecommend();
    updateProfileCenter();
    updateProfileTable();
  });
  if (eyeToggle) eyeToggle.addEventListener('click', () => { document.body.classList.toggle('eye-care'); });

  const math = {
    difficulty: $('difficulty'),
    roundSize: $('roundSize'),
    startBtn: $('startMath'),
    area: $('mathArea'),
    progress: $('progress'),
    scoreEl: $('score'),
    question: $('question'),
    form: $('answerForm'),
    input: $('answerInput'),
    feedback: $('feedback'),
    resultBox: $('mathResult'),
    resultText: $('resultText'),
    restartBtn: $('restartMath'),
    state: { size: 10, index: 0, score: 0, answer: null },

    genProblem(diff) {
      const rand = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;
      if (diff === 'easy') {
        const a = rand(1, 10), b = rand(1, 10);
        return { text: `${a} + ${b} = ?`, answer: a + b };
      }
      if (diff === 'medium') {
        if (Math.random() < 0.5) {
          const a = rand(1, 20), b = rand(1, 20);
          return { text: `${a} + ${b} = ?`, answer: a + b };
        } else {
          let a = rand(5, 20), b = rand(1, 15);
          if (b > a) [a, b] = [b, a];
          return { text: `${a} - ${b} = ?`, answer: a - b };
        }
      }
      const a = rand(2, 12), b = rand(2, 12);
      return { text: `${a} × ${b} = ?`, answer: a * b };
    },

    start() {
      math.state.size = parseInt(math.roundSize.value, 10);
      math.state.index = 0;
      math.state.score = 0;
      math.feedback.textContent = '';
      math.feedback.className = 'feedback';
      math.resultBox.hidden = true;
      math.area.hidden = false;
      math.scoreEl.textContent = `得分：${math.state.score}`;
      math.progress.textContent = `第 ${math.state.index + 1}/${math.state.size} 题`;
      const p = math.genProblem(math.difficulty.value);
      math.state.answer = p.answer;
      math.question.textContent = p.text;
      math.input.value = '';
      math.input.focus();
    },

    next() {
      math.state.index += 1;
      if (math.state.index >= math.state.size) {
        math.area.hidden = true;
        math.resultText.textContent = `完成 ${math.state.size} 题，正确 ${math.state.score} 题。`;
        math.resultBox.hidden = false;
        return;
      }
      math.progress.textContent = `第 ${math.state.index + 1}/${math.state.size} 题`;
      const p = math.genProblem(math.difficulty.value);
      math.state.answer = p.answer;
      math.question.textContent = p.text;
      math.input.value = '';
      math.input.focus();
    }
  };

  math.startBtn.addEventListener('click', math.start);
  math.restartBtn.addEventListener('click', math.start);
  math.form.addEventListener('submit', (e) => {
    e.preventDefault();
    const limit = checkLimit('math'); if (!limit.ok) { math.feedback.textContent = limit.msg; return; }
    trackUsageStart();
    const val = Number(math.input.value);
    if (Number.isNaN(val)) return;
    if (val === math.state.answer) {
      math.state.score += 1;
      math.feedback.textContent = '✅ 回答正确！';
      math.feedback.className = 'feedback good';
    } else {
      math.feedback.textContent = `❌ 正确答案是：${math.state.answer}`;
      math.feedback.className = 'feedback bad';
      recordWrong(`数学：${math.question.textContent} 正确 ${math.state.answer}`);
    }
    math.scoreEl.textContent = `得分：${math.state.score}`;
    setTimeout(() => { math.feedback.textContent = ''; math.next(); trackUsageStop(); }, 650);
  });

  const english = {
    levelSel: $('enLevel'), startBtn: $('startEnglish'), grid: $('enGrid'), movesEl: $('enMoves'), timerEl: $('enTimer'), feedback: $('enFeedback'),
    pairs: {
      easy: [['apple','苹果'],['book','书'],['cat','猫'],['dog','狗'],['water','水'],['school','学校'],['sun','太阳'],['rain','雨'],['milk','牛奶'],['bread','面包']],
      medium: [['travel','旅行'],['planet','行星'],['forest','森林'],['river','河流'],['music','音乐'],['future','未来'],['energy','能源'],['culture','文化'],['health','健康'],['nature','自然']],
      hard: [['responsibility','责任'],['environment','环境'],['communication','沟通'],['imagination','想象力'],['cooperation','合作'],['determination','决心'],['innovation','创新'],['sustainability','可持续性'],['motivation','动机'],['productivity','生产力']]
    },
    state: { first:null, lock:false, matches:0, totalPairs:0, moves:0, startTime:0, timerId:null },
    shuffle(a){ for(let i=a.length-1;i>0;i--){ const j=Math.floor(Math.random()*(i+1)); [a[i],a[j]]=[a[j],a[i]];} return a; },
    start(){
      const lim = checkLimit('en'); if (!lim.ok) { english.feedback.textContent = lim.msg; return; }
      trackUsageStart();
      const diff = english.levelSel.value;
      const list = english.pairs[diff];
      const pairCount = diff==='easy'?6:diff==='medium'?8:10;
      const sampled = sampleWithoutRepeat(list, Math.min(pairCount, list.length), `en_pairs_${diff}`);
      const deck = shuffle(sampled.flatMap(([en,cn])=>[
        { key: en+'_'+cn, text: en }, { key: en+'_'+cn, text: cn }
      ]));
      english.state = { first:null, lock:false, matches:0, totalPairs:sampled.length, moves:0, startTime:Date.now(), timerId: english.state.timerId };
      english.grid.innerHTML='';
      deck.forEach((card, idx)=>{
        const tile=document.createElement('button'); tile.className='card-tile'; tile.dataset.key=card.key; tile.dataset.index=idx; tile.textContent='❓';
        tile.addEventListener('click', ()=>english.flip(tile, card.text)); english.grid.appendChild(tile);
      });
      english.movesEl.textContent='步数：0'; english.feedback.textContent='';
      if (english.state.timerId) clearInterval(english.state.timerId);
      english.state.timerId=setInterval(()=>{ const secs=Math.floor((Date.now()-english.state.startTime)/1000); english.timerEl.textContent=`用时：${secs}s`; },250);
    },
    flip(tile, text){
      if (english.state.lock || tile.classList.contains('matched') || tile.classList.contains('flipped')) return;
      tile.classList.add('flipped'); tile.textContent=text;
      if (!english.state.first) { english.state.first=tile; return; }
      english.state.moves += 1; english.movesEl.textContent = `步数：${english.state.moves}`;
      const first=english.state.first;
      if (first.dataset.key === tile.dataset.key) {
        first.classList.add('matched'); tile.classList.add('matched'); english.state.first=null; english.state.matches+=1; english.feedback.textContent='👏 配对成功！'; awardPoints(2);
        if (english.state.matches === english.state.totalPairs) {
          clearInterval(english.state.timerId); trackUsageStop();
          const secs = Math.floor((Date.now() - english.state.startTime) / 1000);
          english.feedback.textContent = `🎉 全部配对完成！总步数 ${english.state.moves}，用时 ${secs}s。`;
          pushLeaderboard();
        }
      } else {
        english.state.lock = true; english.feedback.textContent = '再试一次～ 提示：注意词义对应'; recordWrong(`英语：${first.textContent} ↔ ${text}`);
        setTimeout(()=>{ first.classList.remove('flipped'); tile.classList.remove('flipped'); first.textContent='❓'; tile.textContent='❓'; english.state.first=null; english.state.lock=false; },700);
      }
    }
  };
  if (english.startBtn) english.startBtn.addEventListener('click', english.start);

  const idiom = {
    levelSel: $('idiomLevel'), startBtn: $('startIdiom'), area: $('idiomArea'), qEl: $('idiomQuestion'), opts: $('idiomOptions'), fb: $('idiomFeedback'),
    dynamicList: [],
    bank: {
      easy: [
        { q:'( )举( )得：做一件事达到两个目的', opts:['一,两','一,三','再,二'], ans:'一,两', exp:'一举两得' },
        { q:'吾日( )( )：形容勤于自我检查', opts:['三,省','三,思','五,省'], ans:'三,省', exp:'吾日三省' },
        { q:'( )人不( )：勤于教导从不厌烦', opts:['诲,倦','教,烦','训,累'], ans:'诲,倦', exp:'诲人不倦' }
      ],
      medium: [
        { q:'行色( )( )：形容行走匆忙、神色紧张', opts:['匆,匆','忙,忙','慌,慌'], ans:'匆,匆', exp:'行色匆匆' },
        { q:'( )( )户晓：大家都知道', opts:['家,喻','人,知','众,闻'], ans:'家,喻', exp:'家喻户晓' },
        { q:'苦思( )( )：形容深思熟虑', opts:['冥,想','细,想','深,想'], ans:'冥,想', exp:'苦思冥想' }
      ],
      hard: [
        { q:'( )以( )人：以宽容的态度对待别人', opts:['宽,待','严,律','己,及'], ans:'宽,待', exp:'宽以待人' },
        { q:'( )（ ）难返：比喻一旦走上歧途难以回头', opts:['覆,水','覆,舟','破,镜'], ans:'覆,水', exp:'覆水难返' },
        { q:'( )（ ）可危：形容局势或生命非常危险', opts:['岌,岌','急,急','奇,危'], ans:'岌,岌', exp:'岌岌可危' }
      ]
    },
    idx:0,
    makeFromText(base){
      const text = base.text || base.exp || '';
      const exp = base.exp || text;
      const chars = Array.from(text);
      if (chars.length !== 4) return { q: `请补全成语：${text}`, opts: [text], ans: text, exp };
      const pairs = [[0,1],[2,3],[0,2],[1,3]];
      const [i,j] = pairs[Math.floor(Math.random()*pairs.length)];
      const q = `${i===0?'( )':chars[0]}${i===1||j===1?'( )':chars[1]}${i===2||j===2?'( )':chars[2]}${i===3||j===3?'( )':chars[3]}`;
      const ans = `${chars[i]},${chars[j]}`;
      const distract = (pick)=>{
        const dl = idiom.dynamicList.length ? idiom.dynamicList : [base];
        for (let t = 0; t < 50; t++) {
          const other = dl[Math.floor(Math.random()*dl.length)];
          const oc = Array.from(other.text||other.exp||text);
          if (oc.length===4) {
            const cand = `${oc[i]},${oc[j]}`;
            if (cand !== ans) return cand;
          }
        }
        return `${chars[j]},${chars[i]}`;
      };
      const opts = [ans, distract(0), distract(1)];
      return { q: `请补全成语：${q}`, opts, ans, exp };
    },
    start(){ const lim=checkLimit('cn'); if(!lim.ok){ idiom.fb.textContent=lim.msg; return;} trackUsageStart(); idiom.idx=0; idiom.area.hidden=false; idiom.fb.textContent=''; idiom.render(); },
    render(){ const diff=idiom.levelSel.value; let item;
      if (idiom.dynamicList && idiom.dynamicList.length){ const base = sampleWithoutRepeat(idiom.dynamicList,1,`idiom_list_${diff}`)[0]; item = idiom.makeFromText(base); }
      else { const list=idiom.bank[diff]; item = sampleWithoutRepeat(list, 1, `idiom_${diff}`)[0]; }
      idiom._curr=item; idiom.qEl.textContent=item.q; idiom.opts.innerHTML=''; item.opts.forEach(o=>{ const b=document.createElement('button'); b.textContent=o; b.addEventListener('click',()=>idiom.choose(o,item)); idiom.opts.appendChild(b); }); },
    choose(o,item){ if(o===item.ans){ idiom.fb.textContent='🌟 正确！'+item.exp; idiom.fb.className='feedback good'; awardPoints(2);} else { idiom.fb.textContent='提示：'+item.exp; idiom.fb.className='feedback bad'; recordWrong(`语文：${item.q} 应为 ${item.exp}`);} setTimeout(()=>{ idiom.idx++; idiom.render(); trackUsageStop(); },700); }
  };
  if (idiom.startBtn) idiom.startBtn.addEventListener('click', idiom.start);

  const science = {
    levelSel: $('sciLevel'), startBtn: $('startScience'), area: $('sciArea'), qEl: $('sciQuestion'), opts: $('sciOptions'), fb: $('sciFeedback'),
    bank: {
      easy: [
        { q:'地球绕太阳一圈约需多久？', opts:['1年','1月','1天'], ans:'1年', exp:'公转周期约365天' },
        { q:'人的心脏主要功能是？', opts:['泵血','消化','呼吸'], ans:'泵血', exp:'心脏推动血液循环' },
        { q:'呼吸吸入的主要气体是？', opts:['氧气','氮气','二氧化碳'], ans:'氧气', exp:'氧气用于氧化供能' }
      ],
      medium: [
        { q:'水的三态是？', opts:['气液固','液固金','气液浆'], ans:'气液固', exp:'水可呈气、液、固三态' },
        { q:'夜晚能看到的“北极星”属于？', opts:['恒星','行星','卫星'], ans:'恒星', exp:'自身发光的天体' },
        { q:'声音在空气中的传播需要？', opts:['介质','真空','光线'], ans:'介质', exp:'声波需介质传播' }
      ],
      hard: [
        { q:'植物进行光合作用需要什么？', opts:['阳光、水、二氧化碳','阳光、氧气、氮','水、氮、钠'], ans:'阳光、水、二氧化碳', exp:'叶绿体中进行，需光、水、CO₂' },
        { q:'电路中串联电阻的总阻值？', opts:['相加','相减','取最大'], ans:'相加', exp:'串联总阻等于各阻之和' },
        { q:'月球绕地球一圈约需多久？', opts:['约29.5天','约7天','约365天'], ans:'约29.5天', exp:'朔望月周期约29.5天' }
      ]
    },
    start(){ const lim=checkLimit('sci'); if(!lim.ok){ science.fb.textContent=lim.msg; return;} trackUsageStart(); science.area.hidden=false; science.fb.textContent=''; const diff=science.levelSel.value; const list=science.bank[diff]; const item=sampleWithoutRepeat(list,1,`sci_${diff}`)[0]; science.qEl.textContent=item.q; science.opts.innerHTML=''; science._curr=item; science._curr.opts.forEach(o=>{ const b=document.createElement('button'); b.textContent=o; b.addEventListener('click',()=>science.choose(o)); science.opts.appendChild(b); }); },
    choose(o){ const item=science._curr; if(o===item.ans){ science.fb.textContent='✅ 正确！'+item.exp; science.fb.className='feedback good'; awardPoints(2);} else { science.fb.textContent='提示：'+item.exp; science.fb.className='feedback bad'; recordWrong(`科学：${item.q} 正确 ${item.ans}`);} setTimeout(()=>{ science.start(); trackUsageStop(); },900); }
  };
  if (science.startBtn) science.startBtn.addEventListener('click', science.start);

  const gameTabs = Array.from(document.querySelectorAll('.game-tab-btn'));
  const gamePanels = { 'cn-area': $('cn-area'), 'math-area': $('math-area'), 'en-area': $('en-area'), 'sci-area': $('sci-area') };
  gameTabs.forEach(btn => {
    btn.addEventListener('click', () => {
      gameTabs.forEach(b => b.setAttribute('aria-selected', 'false'));
      btn.setAttribute('aria-selected', 'true');
      Object.values(gamePanels).forEach(p => p.hidden = true);
      gamePanels[btn.dataset.target].hidden = false;
    });
  });

  function setupSubTabs(areaId, ids) {
    const area = $(areaId); if (!area) return;
    const tabs = Array.from(area.querySelectorAll('.sub-game-tab-btn'));
    const panels = {}; ids.forEach(id => { panels[id] = $(id); });
    tabs.forEach(t => {
      t.addEventListener('click', () => {
        tabs.forEach(b => b.setAttribute('aria-selected', 'false'));
        t.setAttribute('aria-selected', 'true');
        Object.values(panels).forEach(p => { if (p) p.hidden = true; });
        const target = panels[t.dataset.target];
        if (target) target.hidden = false;
        if (window.__autoStartPanel) window.__autoStartPanel(t.dataset.target);
      });
    });
    if (tabs[0]) tabs[0].click();
  }
  setupSubTabs('cn-area', ['cn-idiom', 'cn-error', 'cn-sentence']);
  setupSubTabs('math-area', ['math-fast', 'math-pattern', 'math-apply']);
  setupSubTabs('en-area', ['en-match', 'en-spell', 'en-dialog']);
  setupSubTabs('sci-area', ['sci-quiz', 'sci-trash', 'sci-safety']);

  const categorySel = $('categorySel');
  const knowledgeList = $('knowledgeList');
  const knowledgeArticle = $('knowledgeArticle');
  const articleTitle = $('articleTitle');
  const articleContent = $('articleContent');
  const backToList = $('backToList');

  const knowledgeData = [
    { id: 'math-add', title: '加法交换律', category: '数学基础', content: 'a+b=b+a，例：2+3=3+2。交换次序，和不变。' },
    { id: 'math-mult', title: '乘法分配律', category: '数学基础', content: 'a×(b+c)=a×b+a×c。例：7×(3+2)=7×3+7×2。' },
    { id: 'chinese-idiom', title: '成语：一举两得', category: '语文基础', content: '做一件事达到两个目的。例：学习环保知识，同时锻炼表达能力。' },
    { id: 'science-recycle', title: '垃圾分类与回收', category: '科普常识', content: '可回收物、厨余垃圾、有害垃圾、其他垃圾。动手实践更记得牢。' },
    { id: 'safe-traffic', title: '安全：过马路三步', category: '安全与健康', content: '停、看、听；走人行横道，不抢红灯。' }
  ];

  function renderList() {
    const cat = categorySel ? categorySel.value : 'all';
    const items = knowledgeData.filter(i => cat === 'all' || i.category === cat);
    if (!knowledgeList) return;
    knowledgeList.innerHTML = '';
    items.forEach(item => {
      const card = document.createElement('button');
      card.className = 'topic-card';
      card.innerHTML = `<h3>${item.title}</h3><p class="tag">${item.category}</p>`;
      card.addEventListener('click', () => showArticle(item));
      knowledgeList.appendChild(card);
    });
    if (knowledgeArticle) knowledgeArticle.hidden = true;
    knowledgeList.hidden = false;
  }

  function showArticle(item) {
    if (articleTitle) articleTitle.textContent = item.title;
    if (articleContent) articleContent.innerHTML = `<p>${item.content}</p>`;
    if (knowledgeList) knowledgeList.hidden = true;
    if (knowledgeArticle) knowledgeArticle.hidden = false;
  }

  if (categorySel) categorySel.addEventListener('change', renderList);
  if (backToList) backToList.addEventListener('click', () => {
    if (knowledgeArticle) knowledgeArticle.hidden = true;
    if (knowledgeList) knowledgeList.hidden = false;
  });

  const moreKnowledge = [
    { id:'math-frac', title:'分数大小比较技巧', category:'数学基础', content:'通分或同分母比较；数轴直观理解。' },
    { id:'cn-sentence', title:'常见病句类型', category:'语文基础', content:'成分残缺、搭配不当、前后矛盾、语序不当。' },
    { id:'en-spell', title:'拼写小技巧', category:'英语基础', content:'拆分词根词缀、联想图像、重复拼读记忆。' },
    { id:'sci-energy', title:'节约能源小常识', category:'科普常识', content:'随手关灯、合理设置空调温度、减少一次性用品。' }
  ];
  moreKnowledge.forEach(k=>knowledgeData.push(k));

  const extraKnowledge = [
    { id:'math-odd-even', title:'奇偶数与基本性质', category:'数学基础', content:'偶数可被2整除，奇数不可；奇±奇=偶，奇±偶=奇。' },
    { id:'math-area', title:'常见图形面积公式', category:'数学基础', content:'矩形=长×宽；三角形=底×高÷2；圆=πr²。' },
    { id:'math-time', title:'时间与单位换算', category:'数学基础', content:'1小时=60分钟；1分钟=60秒；熟练进行进位换算。' },
    { id:'cn-structure', title:'句子成分', category:'语文基础', content:'主语、谓语、宾语、定语、状语、补语的识别与搭配。' },
    { id:'cn-paragraph', title:'段落层次', category:'语文基础', content:'总分结构、并列结构、对比结构，过渡与总结句。' },
    { id:'cn-read', title:'阅读技巧', category:'语文基础', content:'抓关键词、联系上下文、归纳主旨、推断隐含信息。' },
    { id:'en-article', title:'冠词用法', category:'英语基础', content:'a/an用于单数可数名词；the表示特指或独一无二。' },
    { id:'en-prep', title:'常见介词短语', category:'英语基础', content:'in the morning, at school, on the desk 等固定搭配。' },
    { id:'en-order', title:'语序规则', category:'英语基础', content:'主语+谓语+宾语；时间/地点状语通常在句末。' },
    { id:'sci-body', title:'人体主要系统', category:'科普常识', content:'循环、呼吸、消化、神经、运动系统的基本功能。' },
    { id:'sci-weather', title:'天气与气象', category:'科普常识', content:'气压、风、降水、云层；冷暖锋影响天气变化。' },
    { id:'sci-earth', title:'地球结构', category:'科普常识', content:'地壳、地幔、地核；板块运动与地震形成。' },
    { id:'safe-food', title:'食品安全', category:'安全与健康', content:'关注保质期与储存条件，不吃来历不明食品。' },
    { id:'safe-sport', title:'运动安全', category:'安全与健康', content:'热身、补水、量力而行，避免运动损伤。' },
    { id:'safe-traffic', title:'交通安全', category:'安全与健康', content:'遵守信号灯，走人行横道，骑行佩戴护具。' }
  ];
  extraKnowledge.forEach(k=>knowledgeData.push(k));

  if (window.__gameData && Array.isArray(window.__gameData.knowledge)) {
    window.__gameData.knowledge.forEach(k => knowledgeData.push(k));
  }

  function awardPoints(n){ state.points += n; if (state.points>=100 && !state.badges.includes('挑战达人')) state.badges.push('挑战达人'); else if (state.points>=50 && !state.badges.includes('进阶小能手')) state.badges.push('进阶小能手'); else if (state.points>=10 && !state.badges.includes('入门之星')) state.badges.push('入门之星'); db.save(state); updateProfileCenter(); }
  function recordWrong(txt){ state.wrongBook.push(txt); state.wrongBook = state.wrongBook.slice(-100); db.save(state); updateProfileCenter(); }
  function trackUsageStart(){ state.usage.todayDate=new Date().toDateString(); state.usage.sessionStart=Date.now(); db.save(state); }
  function trackUsageStop(){ if (state.usage.sessionStart){ const mins=Math.floor((Date.now()-state.usage.sessionStart)/60000); state.usage.minutes += mins; state.usage.sessionStart=0; db.save(state); updateProfileCenter(); } }
  function checkLimit(key){ const today=new Date().toDateString(); if (state.usage.todayDate!==today){ state.usage.todayDate=today; state.usage.minutes=0; db.save(state); } if (state.settings.disabledGames[key]) return { ok:false, msg:'该游戏已被家长/教师禁用' }; if (state.usage.minutes>=state.settings.dailyLimit) return { ok:false, msg:'已达今日使用上限，请休息一下～' }; return { ok:true, msg:'' }; }
  function updateProfileCenter(){ const pointsTotal=$('pointsTotal'); const studyTime=$('studyTime'); const badges=$('badges'); const leaderboard=$('leaderboard'); const wrongBook=$('wrongBook'); if (pointsTotal) pointsTotal.textContent=`积分：${state.points}`; if (studyTime) studyTime.textContent=`今日学习时长：${state.usage.minutes}分钟`; if (badges){ badges.innerHTML=''; state.badges.forEach(b=>{ const el=document.createElement('span'); el.className='badge'; el.textContent=b; badges.appendChild(el); }); } if (leaderboard){ const arr=[...state.leaderboard].sort((a,b)=>b.points-a.points).slice(0,10); leaderboard.innerHTML=arr.map(r=>`<div>${r.nickname} · ${r.points}分</div>`).join('') || '<div>暂无数据</div>'; } if (wrongBook) wrongBook.innerHTML = state.wrongBook.map(w=>`<div>${w}</div>`).join('') || '<div>暂时没有错题～</div>'; }
  function updateProfileTable(){ const nCell=$('profileNameCell'); const gCell=$('profileGradeCell'); const pCell=$('profilePointsCell'); const mCell=$('profileMinutesCell'); const bCell=$('profileBadgesCell'); const wCell=$('profileWrongsCell'); const lCell=$('profileLimitCell'); if(nCell) nCell.textContent = state.profile.nickname||'同学'; if(gCell) gCell.textContent = state.profile.grade||'-'; if(pCell) pCell.textContent = String(state.points||0); if(mCell) mCell.textContent = `${state.usage.minutes||0}分钟`; if(bCell) bCell.textContent = String(state.badges.length||0); if(wCell) wCell.textContent = String(state.wrongBook.length||0); if(lCell) lCell.textContent = `${state.settings.dailyLimit||60}分钟`; }
  function pushLeaderboard(){ const name=state.profile.nickname||'同学'; const ex=state.leaderboard.find(r=>r.nickname===name); if (ex) ex.points=Math.max(ex.points, state.points); else state.leaderboard.push({ nickname:name, points: state.points }); db.save(state); updateProfileCenter(); }

  const guardianLogin=$('guardianLogin'); const guardianPanel=$('guardianPanel'); const guardianPwd=$('guardianPwd'); const guardianLoginBtn=$('guardianLoginBtn'); const guardianLoginTip=$('guardianLoginTip'); const dailyLimit=$('dailyLimit'); const saveDailyLimit=$('saveDailyLimit'); const gameToggles=$('gameToggles'); const guardianNewPwd=$('guardianNewPwd'); const guardianSetPwd=$('guardianSetPwd'); if (dailyLimit) dailyLimit.value = state.settings.dailyLimit;
  function renderToggles(){ if (!gameToggles) return; const keys=[['cn','语文'],['math','数学'],['en','英语'],['sci','科学']]; gameToggles.innerHTML=''; keys.forEach(([k,label])=>{ const wrap=document.createElement('div'); const chk=document.createElement('input'); chk.type='checkbox'; chk.id=`toggle-${k}`; chk.checked=!!state.settings.disabledGames[k]; const lab=document.createElement('label'); lab.setAttribute('for',`toggle-${k}`); lab.textContent=`${label}（禁用）`; chk.addEventListener('change',()=>{ state.settings.disabledGames[k]=chk.checked; db.save(state); }); wrap.appendChild(chk); wrap.appendChild(lab); gameToggles.appendChild(wrap); }); }
  renderToggles();
  if (guardianLoginBtn) guardianLoginBtn.addEventListener('click', ()=>{ const ok = !state.settings.guardianPwd || guardianPwd.value === state.settings.guardianPwd; if (ok){ guardianLogin.hidden=true; guardianPanel.hidden=false; guardianLoginTip.textContent=''; } else { guardianLoginTip.textContent='密码错误'; } });
  if (saveDailyLimit) saveDailyLimit.addEventListener('click', ()=>{ const v=Math.max(10, Math.min(180, Number(dailyLimit.value||60))); state.settings.dailyLimit=v; db.save(state); });
  if (guardianSetPwd) guardianSetPwd.addEventListener('click', ()=>{ const v=(guardianNewPwd.value||'').trim(); if (v.length<4) return; state.settings.guardianPwd=v; db.save(state); guardianNewPwd.value=''; });

  Object.values(panels).forEach(p => { if (p) p.hidden = true; });
  if (panels['home']) panels['home'].hidden = true;
  if (panels['home']) panels['home'].hidden = false;
  const homeTab = tabs.find(b => b.dataset.target === 'home');
  if (homeTab) homeTab.setAttribute('aria-selected', 'true');
  renderList();
  renderHomeRecommend();
  updateProfileCenter();
  updateProfileTable();

  function renderHomeRecommend(){ const c=$('homeRecommend'); if(!c) return; const g=state.profile.grade||'3-4'; const rec=[]; if (g==='1-2') rec.push({title:'速算入门',tag:'数学'},{title:'常用成语卡片',tag:'语文'}); else if (g==='3-4') rec.push({title:'速算进阶',tag:'数学'},{title:'英语基础词汇',tag:'英语'}); else if (g==='5-6') rec.push({title:'应用题闯关',tag:'数学'},{title:'语文病句找茬',tag:'语文'}); else rec.push({title:'图形推理',tag:'数学'},{title:'情景对话选择',tag:'英语'}); c.innerHTML=''; rec.forEach(r=>{ const card=document.createElement('div'); card.className='topic-card'; card.innerHTML=`<h3>${r.title}</h3><p class="tag">${r.tag}</p>`; card.addEventListener('click',()=>{ const t=tabs.find(b=>b.dataset.target==='games'); if (t) t.click(); }); c.appendChild(card); }); }

  const spell = {
    levelSel: $('spellLevel'), startBtn: $('startSpell'), area: $('spellArea'), qEl: $('spellQuestion'), lettersEl: $('spellLetters'), fb: $('spellFeedback'), curEl: $('spellCurrent'), hintEl: $('spellHintText'), hintBtn: $('spellHint'), undoBtn: $('spellUndo'), shuffleBtn: $('spellShuffle'),
    words: { easy: ['cat','book','water','apple','dog','milk','bread','rain','sun','tree'], medium: ['planet','forest','river','future','music','energy','nature','health','culture','travel'], hard: ['responsibility','environment','communication','imagination','cooperation','innovation','sustainability','motivation','productivity','determination'] },
    target:'', current:'', picked:[],
    start(){ const lim=checkLimit('en'); if(!lim.ok){ spell.fb.textContent=lim.msg; return;} trackUsageStart(); spell.area.hidden=false; spell.fb.textContent=''; const list=spell.words[spell.levelSel.value]; spell.target = list[Math.floor(Math.random()*list.length)]; spell.current=''; spell.picked=[]; spell.qEl.textContent = `请拼写：${spell.target.length} 个字母`; spell.curEl.textContent = `当前：${spell.current||'-'}`; if (spell.hintEl) spell.hintEl.textContent = `提示：首字母 ${spell.target[0]}，尾字母 ${spell.target[spell.target.length-1]}`; const letters = spell.shuffle(spell.target.split('')); spell.lettersEl.innerHTML=''; letters.forEach(ch=>{ const b=document.createElement('button'); b.textContent=ch; b.addEventListener('click',()=>spell.pick(ch,b)); spell.lettersEl.appendChild(b); }); },
    pick(ch,btn){ spell.current += ch; btn.disabled=true; spell.picked.push(btn); spell.curEl.textContent = `当前：${spell.current}`; if (spell.current.length === spell.target.length){ if (spell.current === spell.target){ spell.fb.textContent='🌟 太棒啦！'; spell.fb.className='feedback good'; awardPoints(3); spell.speak(spell.target); pushLeaderboard(); } else { spell.fb.textContent='再试一次～ 提示：注意字母顺序'; spell.fb.className='feedback bad'; recordWrong(`英语拼写：${spell.target}`); } setTimeout(()=>{ spell.start(); trackUsageStop(); },900); } },
    shuffle(a){ for(let i=a.length-1;i>0;i--){ const j=Math.floor(Math.random()*(i+1)); [a[i],a[j]]=[a[j],a[i]];} return a; },
    speak(text){ try{ const u=new SpeechSynthesisUtterance(text); u.lang='en-US'; u.rate=0.9; speechSynthesis.speak(u);}catch{} }
  };
  if ($('startSpell')) $('startSpell').addEventListener('click', spell.start);
  if (spell.hintBtn) spell.hintBtn.addEventListener('click', ()=>{ if (!spell.target) return; if (spell.hintEl) spell.hintEl.textContent = `提示：首字母 ${spell.target[0]}，尾字母 ${spell.target[spell.target.length-1]}，长度 ${spell.target.length}`; });
  if (spell.undoBtn) spell.undoBtn.addEventListener('click', ()=>{ const btn=spell.picked.pop(); if (btn){ btn.disabled=false; spell.current = spell.current.slice(0,-1); spell.curEl.textContent = `当前：${spell.current||'-'}`; } });
  if (spell.shuffleBtn) spell.shuffleBtn.addEventListener('click', ()=>{ if (!spell.target) return; const letters = spell.shuffle(spell.target.split('')); spell.lettersEl.innerHTML=''; letters.forEach(ch=>{ const b=document.createElement('button'); b.textContent=ch; b.addEventListener('click',()=>spell.pick(ch,b)); spell.lettersEl.appendChild(b); }); });

  const chineseError = {
    levelSel:$('errorLevel'), startBtn:$('startError'), area:$('errorArea'), qEl:$('errorQuestion'), optsEl:$('errorOptions'), fb:$('errorFeedback'),
    bank:{
      easy:[{ q:'我昨天去超市买菜和水果和蔬菜。', fixes:['我昨天去超市买菜和水果。','我昨天去超市买蔬菜和水果。','我昨天去超市买菜。'], ans:'我昨天去超市买蔬菜和水果。', tip:'并列搭配一致' }],
      medium:[{ q:'同学们积极参加了并且踊跃参与了活动。', fixes:['同学们积极参加了活动。','同学们踊跃参与了活动。','同学们积极参加并踊跃参与了活动。'], ans:'同学们积极参加并踊跃参与了活动。', tip:'避免重复语义' }],
      hard:[{ q:'为了按时完成作业，我们必须应该合理安排时间。', fixes:['为了按时完成作业，我们应该合理安排时间。','为了按时完成作业，我们必须合理安排时间。','完成作业必须应该合理安排时间。'], ans:'为了按时完成作业，我们应该合理安排时间。', tip:'避免“必须”“应该”叠用' }]
    },
    start(){ const lim=checkLimit('cn'); if(!lim.ok){ chineseError.fb.textContent=lim.msg; return;} trackUsageStart(); chineseError.area.hidden=false; chineseError.fb.textContent=''; const list=chineseError.bank[chineseError.levelSel.value]; const item=list[Math.floor(Math.random()*list.length)]; chineseError.qEl.textContent=item.q; chineseError.optsEl.innerHTML=''; shuffle([...item.fixes]).forEach(f=>{ const b=document.createElement('button'); b.textContent=f; b.addEventListener('click',()=>chineseError.choose(f,item)); chineseError.optsEl.appendChild(b); }); chineseError._curr=item; },
    choose(f,item){ if(f===item.ans){ chineseError.fb.textContent='✅ 正确解析：'+item.tip; chineseError.fb.className='feedback good'; awardPoints(2);} else { chineseError.fb.textContent='提示：'+item.tip; chineseError.fb.className='feedback bad'; recordWrong(`病句修改：${item.q}`);} setTimeout(()=>{ chineseError.start(); trackUsageStop(); },900); }
  };
  if ($('startError')) $('startError').addEventListener('click', chineseError.start);

  const cnSentence = {
    levelSel: $('sentenceLevel'), startBtn: $('startSentence'), undoBtn: $('sentenceUndo'), resetBtn: $('sentenceReset'),
    targetEl: $('sentenceTarget'), progressEl: $('sentenceProgress'), assembleEl: $('sentenceAssemble'), bankEl: $('sentenceBank'), fb: $('sentenceFeedback'),
    bank: {
      easy: [ '我 爱 学习', '我们 爱 环境', '阅读 带来 乐趣', '每天 锻炼 身体', '按时 完成 作业' ],
      medium: [ '同学们 积极 参加 活动', '保护 环境 从 我 做起', '培养 良好 学习 习惯', '节约 用水 从 小事 做起' ],
      hard: [ '坚持 不懈 方能 披荆 斩棘', '未雨 绸缪 方可 居安 思危', '团结 协作 才能 同舟 共济' ]
    },
    state: { words: [], picked: [], index: 0 },
    mergeExternal(){ if (window.__gameData && window.__gameData.sentence_bank){ ['easy','medium','hard'].forEach(d=>{ if (Array.isArray(window.__gameData.sentence_bank[d])) cnSentence.bank[d] = cnSentence.bank[d].concat(window.__gameData.sentence_bank[d]); }); } },
    start(){ const lim=checkLimit('cn'); if(!lim.ok){ cnSentence.fb.textContent=lim.msg; return;} trackUsageStart(); cnSentence.mergeExternal(); cnSentence.fb.textContent=''; const lv=cnSentence.levelSel.value; const list=cnSentence.bank[lv]; const sentence = sampleWithoutRepeat(list, 1, `cn_sentence_${lv}`)[0]; const parts = (Array.isArray(sentence)?sentence: String(sentence)).split(/\s+/).filter(Boolean); cnSentence.state.words = parts; cnSentence.state.picked=[]; cnSentence.state.index=0; cnSentence.render(); awardPoints(1); },
    render(){ const words=cnSentence.state.words; cnSentence.targetEl.textContent = '目标：' + (words.join(' ') || '-'); cnSentence.progressEl.textContent = `进度：${cnSentence.state.index}/${words.length}`; cnSentence.assembleEl.textContent = '已拼：' + (cnSentence.state.picked.join(' ') || '-'); cnSentence.bankEl.innerHTML=''; const options = shuffle([...words]); options.forEach(w=>{ const b=document.createElement('button'); b.textContent=w; b.disabled = cnSentence.state.picked.includes(w); b.addEventListener('click',()=>cnSentence.pick(w,b)); cnSentence.bankEl.appendChild(b); }); },
    pick(w,btn){ const idx = cnSentence.state.index; const need = cnSentence.state.words[idx]; if (w === need){ cnSentence.state.picked.push(w); cnSentence.state.index += 1; if (btn) btn.disabled=true; cnSentence.fb.textContent='✅ 选择正确'; cnSentence.fb.className='feedback good'; awardPoints(1); if (cnSentence.state.index >= cnSentence.state.words.length){ cnSentence.fb.textContent='🎉 句子完成！'; pushLeaderboard(); trackUsageStop(); } } else { cnSentence.fb.textContent='提示：按正确顺序依次选择'; cnSentence.fb.className='feedback bad'; recordWrong(`拼句：${cnSentence.state.words.join(' ')}`); }
      cnSentence.render(); },
    undo(){ const btns = Array.from(cnSentence.bankEl.querySelectorAll('button')); const last = cnSentence.state.picked.pop(); if (last){ cnSentence.state.index = Math.max(0, cnSentence.state.index-1); const b = btns.find(b=>b.textContent===last); if (b) b.disabled=false; cnSentence.fb.textContent='已撤回一步'; cnSentence.fb.className='feedback'; cnSentence.render(); } },
    reset(){ cnSentence.state.picked=[]; cnSentence.state.index=0; cnSentence.fb.textContent='已重开本句'; cnSentence.fb.className='feedback'; cnSentence.render(); }
  };
  if (cnSentence.startBtn) cnSentence.startBtn.addEventListener('click', cnSentence.start);
  if (cnSentence.undoBtn) cnSentence.undoBtn.addEventListener('click', ()=>cnSentence.undo());
  if (cnSentence.resetBtn) cnSentence.resetBtn.addEventListener('click', ()=>cnSentence.reset());

  // 语文 · 贪吃蛇拼句（真实移动、增长、碰撞）
  const cnSnake = {
    levelSel: $('snakeLevel'), startBtn: $('startSnake'), gridEl: $('snakeGrid'), targetEl: $('snakeTarget'), progressEl: $('snakeProgress'), fb: $('snakeFeedback'), assembledEl: $('snakeAssembled'), scoreEl: $('snakeScore'),
    bank:{ easy:[ '我 爱 学习', '我们 热爱 环境', '阅读 带来 乐趣', '每天 锻炼 身体', '按时 完成 作业' ], medium:[ '同学们 积极 参加 活动', '保护 环境 从 我 做起', '培养 良好 学习 习惯', '节约 用水 从 小事 做起' ], hard:[ '坚持 不懈 方能 披荆 斩棘', '未雨绸缪 方可 居安 思危', '团结 协作 才能 同舟 共济' ] },
    state:{ w:12, h:8, snake:[{x:1,y:1}], dir:{x:1,y:0}, nextDir:{x:1,y:0}, words:[], index:0, food:{x:5,y:4,text:''}, length:1, timerId:null, alive:false, speed:220, obstacles:[], distractors:[], paused:false, score:0, assembled:[] },
    mergeExternal(){ if (window.__snakeSentences){ ['easy','medium','hard'].forEach(d=>{ if (window.__snakeSentences[d]) cnSnake.bank[d] = cnSnake.bank[d].concat(window.__snakeSentences[d]); }); } },
    gridSize(){ const lv=cnSnake.levelSel.value; if (lv==='easy') return {w:12,h:8,s:220,obs:6}; if (lv==='medium') return {w:14,h:9,s:180,obs:10}; return {w:16,h:10,s:150,obs:14}; },
    buildGrid(){ cnSnake.gridEl.innerHTML=''; for(let y=0;y<cnSnake.state.h;y++){ for(let x=0;x<cnSnake.state.w;x++){ const cell=document.createElement('div'); cell.className='snake-cell'; cell.dataset.x=x; cell.dataset.y=y; cnSnake.gridEl.appendChild(cell); } } },
    draw(){ const cells=cnSnake.gridEl.querySelectorAll('.snake-cell'); cells.forEach(c=>{ c.className='snake-cell'; c.textContent=''; }); cnSnake.state.obstacles.forEach(o=>{ const el=[...cells].find(c=>Number(c.dataset.x)===o.x && Number(c.dataset.y)===o.y); if(el) el.className='snake-cell snake-obstacle'; }); cnSnake.state.distractors.forEach(d=>{ const el=[...cells].find(c=>Number(c.dataset.x)===d.x && Number(c.dataset.y)===d.y); if(el){ el.className='snake-cell snake-bad'; el.textContent=d.text; } }); cnSnake.state.snake.forEach((seg,i)=>{ const el=[...cells].find(c=>Number(c.dataset.x)===seg.x && Number(c.dataset.y)===seg.y); if(el){ el.className = 'snake-cell ' + (i===0?'snake-head':'snake-body'); } }); const f=cnSnake.state.food; const foodEl=[...cells].find(c=>Number(c.dataset.x)===f.x && Number(c.dataset.y)===f.y); if(foodEl){ foodEl.className='snake-cell snake-food'; foodEl.textContent=f.text; } cnSnake.targetEl.textContent=`目标：${cnSnake.state.words[cnSnake.state.index]||'-'}`; cnSnake.progressEl.textContent=`进度：${cnSnake.state.index}/${cnSnake.state.words.length}`; if (cnSnake.assembledEl) cnSnake.assembledEl.textContent = '已拼：' + (cnSnake.state.assembled.join(' ') || '-'); if (cnSnake.scoreEl) cnSnake.scoreEl.textContent = `得分：${cnSnake.state.score}`; },
    randEmpty(){ const empty=[]; for(let y=0;y<cnSnake.state.h;y++){ for(let x=0;x<cnSnake.state.w;x++){ const occupied=cnSnake.state.snake.some(s=>s.x===x && s.y===y) || cnSnake.state.obstacles.some(o=>o.x===x&&o.y===y); if(!occupied) empty.push({x,y}); } } return empty[Math.floor(Math.random()*empty.length)]; },
    placeFood(){ const pos=cnSnake.randEmpty(); cnSnake.state.food={...pos, text: cnSnake.state.words[cnSnake.state.index]}; },
    spawnObstacles(n){ cnSnake.state.obstacles=[]; for(let i=0;i<n;i++){ const p=cnSnake.randEmpty(); cnSnake.state.obstacles.push(p); } },
    spawnDistractors(){ cnSnake.state.distractors=[]; const wordsPool = ['今天','快乐','认真','阅读','写字','思考','进步','合作','帮助','安全']; for(let i=0;i<3;i++){ const p=cnSnake.randEmpty(); cnSnake.state.distractors.push({ ...p, text: wordsPool[Math.floor(Math.random()*wordsPool.length)] }); } },
    start(){ const lim=checkLimit('cn'); if(!lim.ok){ cnSnake.fb.textContent=lim.msg; return;} trackUsageStart(); cnSnake.mergeExternal(); const cfg=cnSnake.gridSize(); cnSnake.state={ ...cnSnake.state, w:cfg.w, h:cfg.h, snake:[{x:Math.floor(cfg.w/2),y:Math.floor(cfg.h/2)}], dir:{x:1,y:0}, nextDir:{x:1,y:0}, index:0, length:1, alive:true, speed:cfg.s, paused:false, score:0, assembled:[] }; const diff=cnSnake.levelSel.value; const bank=cnSnake.bank[diff]; const sentence=bank[Math.floor(Math.random()*bank.length)]; cnSnake.state.words=sentence.split(' '); cnSnake.buildGrid(); cnSnake.spawnObstacles(cfg.obs); cnSnake.spawnDistractors(); cnSnake.placeFood(); cnSnake.draw(); cnSnake.fb.textContent=''; if (cnSnake.state.timerId) clearInterval(cnSnake.state.timerId); cnSnake.state.timerId=setInterval(cnSnake.tick, cnSnake.state.speed); },
    tick(){ if(!cnSnake.state.alive || cnSnake.state.paused) return; // apply queued direction once per tick
      if (cnSnake.state.nextDir && !(cnSnake.state.dir.x===-cnSnake.state.nextDir.x && cnSnake.state.dir.y===-cnSnake.state.nextDir.y)) {
        cnSnake.state.dir = { ...cnSnake.state.nextDir };
      }
      const head={...cnSnake.state.snake[0]}; head.x+=cnSnake.state.dir.x; head.y+=cnSnake.state.dir.y; if(head.x<0||head.y<0||head.x>=cnSnake.state.w||head.y>=cnSnake.state.h) return cnSnake.gameOver('撞墙'); if (cnSnake.state.snake.some((s,i)=>i>0 && s.x===head.x && s.y===head.y)) return cnSnake.gameOver('撞到自己'); if (cnSnake.state.obstacles.some(o=>o.x===head.x && o.y===head.y)) return cnSnake.gameOver('碰到障碍'); cnSnake.state.snake.unshift(head); if(cnSnake.state.snake.length>cnSnake.state.length) cnSnake.state.snake.pop(); const f=cnSnake.state.food; if(head.x===f.x && head.y===f.y){ cnSnake.state.index++; cnSnake.state.length++; cnSnake.state.score+=5; cnSnake.state.assembled.push(f.text); awardPoints(2); if(cnSnake.state.index>=cnSnake.state.words.length){ cnSnake.fb.textContent='🎉 句子完成！'; pushLeaderboard(); trackUsageStop(); cnSnake.state.alive=false; clearInterval(cnSnake.state.timerId); } else { cnSnake.placeFood(); cnSnake.spawnDistractors(); cnSnake.fb.textContent='✅ 吃到：'+f.text; cnSnake.faster(); } } else { const bad = cnSnake.state.distractors.find(d=>d.x===head.x && d.y===head.y); if (bad){ cnSnake.state.length = Math.max(1, cnSnake.state.length-1); cnSnake.state.score = Math.max(0, cnSnake.state.score-2); cnSnake.fb.textContent = '提示：吃错词，长度-1'; cnSnake.state.distractors = cnSnake.state.distractors.filter(d=>!(d.x===bad.x && d.y===bad.y)); } }
      cnSnake.draw(); },
    setDir(dx,dy){ const nd={x:dx,y:dy}; if (cnSnake.state.dir.x===-nd.x && cnSnake.state.dir.y===-nd.y) return; cnSnake.state.nextDir = nd; },
    faster(){ cnSnake.state.speed = Math.max(120, cnSnake.state.speed-10); clearInterval(cnSnake.state.timerId); cnSnake.state.timerId=setInterval(cnSnake.tick, cnSnake.state.speed); },
    pause(){ cnSnake.state.paused=true; cnSnake.fb.textContent='已暂停'; },
    resume(){ cnSnake.state.paused=false; cnSnake.fb.textContent='继续'; },
    reset(){ cnSnake.start(); },
    gameOver(msg){ cnSnake.fb.textContent='游戏结束：'+msg; cnSnake.state.alive=false; clearInterval(cnSnake.state.timerId); trackUsageStop(); }
  };
  if (cnSnake.startBtn) cnSnake.startBtn.addEventListener('click', cnSnake.start);
  const snakeUp=$('snakeUp'), snakeDown=$('snakeDown'), snakeLeft=$('snakeLeft'), snakeRight=$('snakeRight');
  if (snakeUp) snakeUp.addEventListener('click', ()=>cnSnake.setDir(0,-1));
  if (snakeDown) snakeDown.addEventListener('click', ()=>cnSnake.setDir(0,1));
  if (snakeLeft) snakeLeft.addEventListener('click', ()=>cnSnake.setDir(-1,0));
  if (snakeRight) snakeRight.addEventListener('click', ()=>cnSnake.setDir(1,0));
  const snakePause=$('snakePause'), snakeResume=$('snakeResume'), snakeReset=$('snakeReset');
  if (snakePause) snakePause.addEventListener('click', ()=>cnSnake.pause());
  if (snakeResume) snakeResume.addEventListener('click', ()=>cnSnake.resume());
  if (snakeReset) snakeReset.addEventListener('click', ()=>cnSnake.reset());
  document.addEventListener('keydown', (e)=>{ const panel=document.querySelector('#cn-snake'); if (panel && !panel.hidden){ if(e.key==='ArrowUp') cnSnake.setDir(0,-1); else if(e.key==='ArrowDown') cnSnake.setDir(0,1); else if(e.key==='ArrowLeft') cnSnake.setDir(-1,0); else if(e.key==='ArrowRight') cnSnake.setDir(1,0); else if(e.key===' ') cnSnake.state.paused = !cnSnake.state.paused; } });
  // 贪吃蛇拼句（重复旧块移除）
  const cnSnake_dup = {
    levelSel: $('snakeLevel'), startBtn: $('startSnake'), gridEl: $('snakeGrid'), targetEl: $('snakeTarget'), progressEl: $('snakeProgress'), fb: $('snakeFeedback'),
    bank:{ easy:[ '我 爱 学习', '我们 热爱 环境', '阅读 带来 乐趣' ], medium:[ '同学们 积极 参加 活动', '保护 环境 从 我 做起', '培养 良好 学习 习惯' ], hard:[ '坚持 不懈 方能 披荆 斩棘', '未雨绸缪 方可 居安 思危', '团结 协作 才能 同舟 共济' ] },
    state:{ w:12, h:8, snake:[{x:1,y:1}], dir:{x:1,y:0}, words:[], index:0, food:{x:5,y:4,text:''}, length:1, timerId:null, alive:true, speed:220 },
    mergeExternal(){ if (window.__snakeSentences){ ['easy','medium','hard'].forEach(d=>{ if (window.__snakeSentences[d]) cnSnake.bank[d] = cnSnake.bank[d].concat(window.__snakeSentences[d]); }); } },
    gridSize(){ const lv=cnSnake.levelSel.value; if (lv==='easy') return {w:12,h:8,s:240}; if (lv==='medium') return {w:14,h:9,s:200}; return {w:16,h:10,s:160}; },
    buildGrid(){ cnSnake.gridEl.innerHTML=''; for(let y=0;y<cnSnake.state.h;y++){ for(let x=0;x<cnSnake.state.w;x++){ const cell=document.createElement('div'); cell.className='snake-cell'; cell.dataset.x=x; cell.dataset.y=y; cnSnake.gridEl.appendChild(cell); } } },
    draw(){ const cells=cnSnake.gridEl.querySelectorAll('.snake-cell'); cells.forEach(c=>{ c.className='snake-cell'; c.textContent=''; }); cnSnake.state.snake.forEach((seg,i)=>{ const el=[...cells].find(c=>Number(c.dataset.x)===seg.x && Number(c.dataset.y)===seg.y); if(el){ el.className = 'snake-cell ' + (i===0?'snake-head':'snake-body'); } }); const f=cnSnake.state.food; const foodEl=[...cells].find(c=>Number(c.dataset.x)===f.x && Number(c.dataset.y)===f.y); if(foodEl){ foodEl.className='snake-cell snake-food'; foodEl.textContent=f.text; } cnSnake.targetEl.textContent=`目标：${cnSnake.state.words[cnSnake.state.index]||'-'}`; cnSnake.progressEl.textContent=`进度：${cnSnake.state.index}/${cnSnake.state.words.length}`; },
    placeFood(){ const text=cnSnake.state.words[cnSnake.state.index]; const empty=[]; for(let y=0;y<cnSnake.state.h;y++){ for(let x=0;x<cnSnake.state.w;x++){ const occupied=cnSnake.state.snake.some(s=>s.x===x && s.y===y); if(!occupied) empty.push({x,y}); } } const pos=empty[Math.floor(Math.random()*empty.length)]; cnSnake.state.food={...pos,text}; },
    start(){ const lim=checkLimit('cn'); if(!lim.ok){ cnSnake.fb.textContent=lim.msg; return;} trackUsageStart(); cnSnake.mergeExternal(); const cfg=cnSnake.gridSize(); cnSnake.state={ ...cnSnake.state, w:cfg.w, h:cfg.h, snake:[{x:Math.floor(cfg.w/2),y:Math.floor(cfg.h/2)}], dir:{x:1,y:0}, index:0, length:1, timerId:cnSnake.state.timerId, alive:true, speed:cfg.s }; const diff=cnSnake.levelSel.value; const bank=cnSnake.bank[diff]; const sentence=bank[Math.floor(Math.random()*bank.length)]; cnSnake.state.words=sentence.split(' '); cnSnake.buildGrid(); cnSnake.placeFood(); cnSnake.draw(); cnSnake.fb.textContent=''; if (cnSnake.state.timerId) clearInterval(cnSnake.state.timerId); cnSnake.state.timerId=setInterval(cnSnake.tick, cnSnake.state.speed); },
    tick(){ if(!cnSnake.state.alive) return; const head={...cnSnake.state.snake[0]}; head.x+=cnSnake.state.dir.x; head.y+=cnSnake.state.dir.y; if(head.x<0||head.y<0||head.x>=cnSnake.state.w||head.y>=cnSnake.state.h) return cnSnake.gameOver('撞墙'); if (cnSnake.state.snake.some(s=>s.x===head.x && s.y===head.y)) return cnSnake.gameOver('撞到自己'); cnSnake.state.snake.unshift(head); if (cnSnake.state.snake.length>cnSnake.state.length) cnSnake.state.snake.pop(); const f=cnSnake.state.food; if(head.x===f.x && head.y===f.y){ cnSnake.state.index++; cnSnake.state.length++; awardPoints(2); if(cnSnake.state.index>=cnSnake.state.words.length){ cnSnake.fb.textContent='🎉 句子完成！'; pushLeaderboard(); trackUsageStop(); cnSnake.state.alive=false; clearInterval(cnSnake.state.timerId); } else { cnSnake.placeFood(); cnSnake.fb.textContent='✅ 吃到：'+f.text; } } cnSnake.draw(); },
    setDir(dx,dy){ if (cnSnake.state.dir.x===-dx && cnSnake.state.dir.y===-dy) return; cnSnake.state.dir={x:dx,y:dy}; },
    gameOver(msg){ cnSnake.fb.textContent='游戏结束：'+msg; cnSnake.state.alive=false; clearInterval(cnSnake.state.timerId); trackUsageStop(); }
  };
  


  const mathPattern = {
    levelSel:$('patternLevel'), startBtn:$('startPattern'), area:$('patternArea'), qEl:$('patternQuestion'), optsEl:$('patternOptions'), fb:$('patternFeedback'),
    gen(){
      const lv=mathPattern.levelSel.value;
      const banks={
        easy:[ { seq:[2,4,6,8], ans:10, opts:[10,12,14] }, { seq:[1,3,5,7], ans:9, opts:[9,11,13] }, { seq:[5,10,15,20], ans:25, opts:[25,30,35] } ],
        medium:[ { seq:[3,6,9,12], ans:15, opts:[15,18,21] }, { seq:[2,5,8,11], ans:14, opts:[13,14,15] }, { seq:[4,9,14,19], ans:24, opts:[23,24,25] } ],
        hard:[ { seq:[1,2,4,7], ans:11, opts:[10,11,13] }, { seq:[2,3,5,8], ans:13, opts:[12,13,14] }, { seq:[1,3,7,15], ans:31, opts:[27,31,35] } ]
      };
      const list=banks[lv]; return list[Math.floor(Math.random()*list.length)];
    },
    start(){ const lim=checkLimit('math'); if(!lim.ok){ mathPattern.fb.textContent=lim.msg; return;} trackUsageStart(); mathPattern.area.hidden=false; mathPattern.fb.textContent=''; const p=mathPattern.gen(); mathPattern._curr=p; mathPattern.qEl.textContent=`序列：${p.seq.join('、')}，下一个是？`; mathPattern.optsEl.innerHTML=''; shuffle([...p.opts]).forEach(o=>{ const b=document.createElement('button'); b.textContent=o; b.addEventListener('click',()=>mathPattern.choose(o)); mathPattern.optsEl.appendChild(b); }); },
    choose(o){ const p=mathPattern._curr; if(o===p.ans){ mathPattern.fb.textContent='🌟 正确！'; mathPattern.fb.className='feedback good'; awardPoints(2);} else { mathPattern.fb.textContent='提示：观察差值或规律'; mathPattern.fb.className='feedback bad'; recordWrong(`图形推理：${p.seq.join('、')} -> ${p.ans}`);} setTimeout(()=>{ mathPattern.start(); trackUsageStop(); },900); }
  };
  if ($('startPattern')) $('startPattern').addEventListener('click', mathPattern.start);

  const trash = {
    startBtn:$('startTrash'), itemsEl:$('trashItems'), fb:$('trashFeedback'),
    items:[
      { text:'纸箱', type:'recycle' }, { text:'果皮', type:'kitchen' }, { text:'电池', type:'hazard' }, { text:'餐巾纸', type:'other' },
      { text:'塑料瓶', type:'recycle' }, { text:'剩饭', type:'kitchen' }, { text:'废药品', type:'hazard' }, { text:'陶瓷碎片', type:'other' },
      { text:'易拉罐', type:'recycle' }, { text:'茶叶渣', type:'kitchen' }, { text:'指甲油', type:'hazard' }, { text:'尘土', type:'other' }
    ],
    start(){ const lim=checkLimit('sci'); if(!lim.ok){ trash.fb.textContent=lim.msg; return;} trackUsageStart(); trash.itemsEl.innerHTML=''; trash.fb.textContent=''; trash.items.forEach(it=>{ const el=document.createElement('div'); el.className='draggable'; el.textContent=it.text; el.draggable=true; el.dataset.type=it.type; el.addEventListener('dragstart', e=>{ e.dataTransfer.setData('text/plain', it.type+'|'+it.text); }); trash.itemsEl.appendChild(el); }); const bins=document.querySelectorAll('.bin'); bins.forEach(bin=>{ bin.addEventListener('dragover', e=>e.preventDefault()); bin.addEventListener('drop', e=>{ e.preventDefault(); const data=e.dataTransfer.getData('text/plain').split('|'); const type=data[0]; const text=data[1]; if (bin.dataset.type===type){ trash.fb.textContent='✅ 分类正确：'+text; trash.fb.className='feedback good'; awardPoints(2); } else { trash.fb.textContent='提示：留意可回收/有害的标识'; trash.fb.className='feedback bad'; recordWrong(`垃圾分类：${text}`);} trackUsageStop(); }); }); }
  };
  if ($('startTrash')) $('startTrash').addEventListener('click', trash.start);

  const cnColloc = {
    levelSel:$('collocLevel'), startBtn:$('startColloc'), area:$('collocArea'), qEl:$('collocQuestion'), optsEl:$('collocOptions'), fb:$('collocFeedback'),
    bank:{
      easy:[
        { q:'取得（ ）', opts:['成功','红色','开心'], ans:'成功', tip:'固定搭配：取得成功' },
        { q:'提高（ ）', opts:['效率','颜色','天气'], ans:'效率', tip:'固定搭配：提高效率' }
      ],
      medium:[
        { q:'保护（ ）', opts:['环境','衣服','颜色'], ans:'环境', tip:'固定搭配：保护环境' },
        { q:'培养（ ）', opts:['习惯','天气','颜色'], ans:'习惯', tip:'固定搭配：培养习惯' }
      ],
      hard:[
        { q:'树立（ ）', opts:['目标','温度','水位'], ans:'目标', tip:'固定搭配：树立目标' },
        { q:'增强（ ）', opts:['责任感','身高','字号'], ans:'责任感', tip:'固定搭配：增强责任感' }
      ]
    },
    start(){ const lim=checkLimit('cn'); if(!lim.ok){ cnColloc.fb.textContent=lim.msg; return;} trackUsageStart(); cnColloc.area.hidden=false; cnColloc.fb.textContent=''; const list=cnColloc.bank[cnColloc.levelSel.value]; const item=list[Math.floor(Math.random()*list.length)]; cnColloc._curr=item; cnColloc.qEl.textContent=item.q; cnColloc.optsEl.innerHTML=''; shuffle([...item.opts]).forEach(o=>{ const b=document.createElement('button'); b.textContent=o; b.addEventListener('click',()=>cnColloc.choose(o)); cnColloc.optsEl.appendChild(b); }); },
    choose(o){ const item=cnColloc._curr; if (o===item.ans){ cnColloc.fb.textContent='🌟 正确搭配！'; cnColloc.fb.className='feedback good'; awardPoints(2); pushLeaderboard(); } else { cnColloc.fb.textContent='提示：'+item.tip; cnColloc.fb.className='feedback bad'; recordWrong(`词语搭配：${item.q}`); } setTimeout(()=>{ cnColloc.start(); trackUsageStop(); },900); }
  };
  if (cnColloc.startBtn) cnColloc.startBtn.addEventListener('click', cnColloc.start);

  const mathApply = {
    levelSel:$('applyLevel'), startBtn:$('startApply'), area:$('applyArea'), qEl:$('applyQuestion'), hintBtn:$('applyHint'), nextHintBtn:$('applyNextHint'), hintEl:$('applyHintText'), form:$('applyForm'), ansEl:$('applyAnswer'), fb:$('applyFeedback'), explainEl:$('applyExplain'),
    bank:{
      easy:[{ q:'小明有5个苹果，又买了3个，一共多少个？', ans:8, hints:['识别数量：5 和 3','选择运算：加法','计算：5+3=8'], explain:'总数=已有+新增=8' }],
      medium:[{ q:'3个同学每人带来4支笔，一共有多少支？', ans:12, hints:['人数：3','每人：4','乘法：3×4=12'], explain:'总数=人数×每人数量=12' }],
      hard:[{ q:'水池每分钟注水6升，10分钟后有多少升？', ans:60, hints:['单位时间：1分钟6升','总时间：10分钟','乘法：6×10=60'], explain:'总量=单位量×时间=60' }]
    },
    start(){ const lim=checkLimit('math'); if(!lim.ok){ mathApply.fb.textContent=lim.msg; return;} trackUsageStart(); mathApply.area.hidden=false; mathApply.fb.textContent=''; mathApply.next(); },
    next(){ const list=mathApply.bank[mathApply.levelSel.value]; const item=list[Math.floor(Math.random()*list.length)]; mathApply._curr=item; mathApply._hintIndex=0; mathApply.qEl.textContent=item.q; mathApply.hintEl.textContent=''; mathApply.ansEl.value=''; if (mathApply.explainEl) { mathApply.explainEl.hidden=true; mathApply.explainEl.textContent=''; } },
    submit(){ const v=Number(mathApply.ansEl.value); if(Number.isNaN(v)) return; const item=mathApply._curr; if (v===item.ans){ mathApply.fb.textContent='✅ 正确！'; mathApply.fb.className='feedback good'; awardPoints(2); pushLeaderboard(); } else { mathApply.fb.textContent='提示：'+(item.hints?item.hints[0]:item.hint); mathApply.fb.className='feedback bad'; recordWrong(`应用题：${item.q} 正确 ${item.ans}`); } setTimeout(()=>{ mathApply.next(); trackUsageStop(); },900); }
  };
  if (mathApply.startBtn) mathApply.startBtn.addEventListener('click', mathApply.start);
  if (mathApply.form) mathApply.form.addEventListener('submit', (e)=>{ e.preventDefault(); mathApply.submit(); });
  if (mathApply.hintBtn) mathApply.hintBtn.addEventListener('click', ()=>{ const item=mathApply._curr; if (item) mathApply.hintEl.textContent = item.hints[0]; });
  if (mathApply.nextHintBtn) mathApply.nextHintBtn.addEventListener('click', ()=>{ const item=mathApply._curr; if (!item) return; mathApply._hintIndex = Math.min((mathApply._hintIndex||0)+1, item.hints.length-1); mathApply.hintEl.textContent = item.hints[mathApply._hintIndex]; if (mathApply._hintIndex === item.hints.length-1 && mathApply.explainEl){ mathApply.explainEl.hidden=false; mathApply.explainEl.textContent='解析：'+item.explain; } });

  const enDialog = {
    levelSel:$('dialogLevel'), startBtn:$('startDialog'), area:$('dialogArea'), qEl:$('dialogQuestion'), optsEl:$('dialogOptions'), fb:$('dialogFeedback'),
    bank:{
      easy:[
        { q:'A: How are you? B: ____', opts:['I am fine, thank you.','Good night.','See you yesterday.'], ans:'I am fine, thank you.', tip:'常见问候语回答' },
        { q:'A: What is your name? B: ____', opts:['My name is Tom.','I am fine.','It is sunny.'], ans:'My name is Tom.', tip:'询问姓名回答' }
      ],
      medium:[
        { q:'A: What time is it? B: ____', opts:['It is seven o\'clock.','I am seven.','Seven years.'], ans:'It is seven o\'clock.', tip:'询问时间回答' },
        { q:'A: Where are you from? B: ____', opts:['I am from China.','I am a student.','I am fine.'], ans:'I am from China.', tip:'询问来自哪里' }
      ],
      hard:[
        { q:'A: Could you help me with this? B: ____', opts:['Sure, no problem.','I don\'t like it.','Because I am busy.'], ans:'Sure, no problem.', tip:'礼貌请求的肯定回答' },
        { q:'A: Would you mind opening the window? B: ____', opts:['Not at all.','Because it is cold.','I don\'t know.'], ans:'Not at all.', tip:'礼貌请求的回应' }
      ]
    },
    start(){ const lim=checkLimit('en'); if(!lim.ok){ enDialog.fb.textContent=lim.msg; return;} trackUsageStart(); enDialog.area.hidden=false; enDialog.fb.textContent=''; const list=enDialog.bank[enDialog.levelSel.value]; const item=list[Math.floor(Math.random()*list.length)]; enDialog._curr=item; enDialog.qEl.textContent=item.q; enDialog.optsEl.innerHTML=''; shuffle([...item.opts]).forEach(o=>{ const b=document.createElement('button'); b.textContent=o; b.addEventListener('click',()=>{ enDialog.speak(o); enDialog.choose(o); }); enDialog.optsEl.appendChild(b); }); const speakQ=document.getElementById('dialogSpeakQ'); if (speakQ) speakQ.onclick=()=>enDialog.speak(item.q); },
    speak(text){ try{ const u=new SpeechSynthesisUtterance(text); u.lang='en-US'; u.rate=0.95; speechSynthesis.speak(u);}catch{} },
    choose(o){ const item=enDialog._curr; if (o===item.ans){ enDialog.fb.textContent='🌟 Great job!'; enDialog.fb.className='feedback good'; try{ const u=new SpeechSynthesisUtterance('Great job!'); u.lang='en-US'; speechSynthesis.speak(u);}catch{} awardPoints(2); pushLeaderboard(); } else { enDialog.fb.textContent='提示：'+item.tip; enDialog.fb.className='feedback bad'; recordWrong(`情景对话：${item.q}`); } setTimeout(()=>{ enDialog.start(); trackUsageStop(); },900); }
  };
  if (enDialog.startBtn) enDialog.startBtn.addEventListener('click', enDialog.start);

  const safety = {
    startBtn: document.getElementById('startSafety') || document.getElementById('startPlant'),
    progressEl: document.getElementById('safetyProgress') || document.getElementById('plantProgress'),
    scoreEl: document.getElementById('safetyScore') || document.getElementById('plantStage'),
    qEl: document.getElementById('safetyQuestion') || document.getElementById('plantQuestion'),
    optsEl: document.getElementById('safetyOptions') || document.getElementById('plantOptions'),
    fb: document.getElementById('safetyFeedback') || document.getElementById('plantFeedback'),
    score:0,
    bank:[
      { q:'进行加热实验时，酒精灯应如何摆放？', opts:['远离可燃物并保持稳定','靠近纸张便于记录','随意放置'], ans:'远离可燃物并保持稳定', tip:'避免火源靠近可燃物，底座平稳' },
      { q:'实验室发生小面积火情，首先应？', opts:['使用灭火毯或灭火器','用水直接泼洒所有火源','围观等待老师'], ans:'使用灭火毯或灭火器', tip:'选择合适器材，迅速处置' },
      { q:'玻璃器皿破裂时应？', opts:['立即停止实验并清理碎片','继续使用破裂器皿','用手直接抓碎片'], ans:'立即停止实验并清理碎片', tip:'防割伤，使用工具处理碎片' }
    ],
    start(){ const lim=checkLimit('sci'); if(!lim.ok){ safety.fb.textContent=lim.msg; return;} trackUsageStart(); safety.score=0; safety.update(); safety.ask();
      const title = document.querySelector('#sci-plant h2'); if (title) title.textContent = '科学 · 实验安全选择'; },
    update(){ if (safety.progressEl) safety.progressEl.style.width = `${Math.min(100, safety.score)}%`; if (safety.scoreEl) safety.scoreEl.textContent = `安全值：${safety.score}`; if (safety.fb) safety.fb.textContent=''; },
    ask(){ const item=safety.bank[Math.floor(Math.random()*safety.bank.length)]; safety._curr=item; if (safety.qEl) safety.qEl.textContent=item.q; if (safety.optsEl){ safety.optsEl.innerHTML=''; shuffle([...item.opts]).forEach(o=>{ const b=document.createElement('button'); b.textContent=o; b.addEventListener('click',()=>safety.choose(o)); safety.optsEl.appendChild(b); }); } },
    choose(o){ const item=safety._curr; if (o===item.ans){ safety.score=Math.min(100, safety.score+20); if (safety.fb){ safety.fb.textContent='✅ 选择正确！'; safety.fb.className='feedback good'; } awardPoints(2); if (safety.score>=100){ if (safety.fb){ safety.fb.textContent='🎉 达成满分安全值！'; } pushLeaderboard(); trackUsageStop(); } } else { if (safety.fb){ safety.fb.textContent='提示：'+item.tip; safety.fb.className='feedback bad'; } recordWrong(`实验安全：${item.q}`); } safety.update(); setTimeout(()=>safety.ask(),900); }
  };
  if (safety.startBtn) safety.startBtn.addEventListener('click', safety.start);

  window.__autoStartPanel = function(id){
    if (id==='cn-sentence' && cnSentence && cnSentence.startBtn) cnSentence.start();
    if (id==='en-spell' && $('startSpell')) spell.start();
    if (id==='sci-safety' && safety.startBtn) safety.start();
  };
})();
