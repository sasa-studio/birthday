// 沙沙幫你慶生：建卡 → 邀請函 → 翻牌 → 手電筒找沙沙 → 刮刮卡 → 派對
// 角色只用核准定稿圖（assets/），名字與祝福一律用 textContent 顯示。
(function () {
  'use strict';
  const $ = s => document.querySelector(s);
  const sfx = n => window.Sfx && window.Sfx.play(n);
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const FRIENDS = [
    { k: 'mimi', name: '米米', line: '我藏了一塊餅乾當禮物，等等分你一半。', bg: '#ffe0e6' },
    { k: 'guadi', name: '呱滴', line: '呱～生日快樂歌我練好了，等等一起唱。', bg: '#dcf5d9' },
    { k: 'shaishai', name: '曬曬', line: '派對的小燈泡都是我掛的，亮不亮。', bg: '#fff3b8' },
    { k: 'hulu', name: '呼嚕', line: '蛋糕是我扛來的，有點重，但很值得。', bg: '#e9e1d8' },
    { k: 'gaga', name: '嘎嘎', line: '號外號外，今天有一個很重要的人生日。', bg: '#dbe9ff' },
    { k: 'shishi', name: '石石', line: '我守在蛋糕旁邊，誰都不准偷吃。', bg: '#ffe6cc' },
  ];
  const img = k => 'assets/' + k + '.webp';

  // ---------- 畫面切換 ----------
  let card = null;
  let gen = 0; // 每次換網址就 +1，讓還在等動畫的舊流程知道自己作廢了
  function show(id) {
    document.querySelectorAll('.screen').forEach(s => { s.hidden = s.id !== id; });
    const s = $('#' + id);
    s.classList.remove('enter'); void s.offsetWidth; s.classList.add('enter');
    scrollTo(0, 0);
  }
  if (window.Sfx) window.Sfx.bind($('#mute'));

  // 主持人（左上角色＋對話泡泡）
  function say(text, who) {
    const b = $('#say'), h = $('#hostImg');
    if (who && h.getAttribute('src') !== img(who)) {
      h.src = img(who);
      h.classList.remove('pop'); void h.offsetWidth; h.classList.add('pop');
    }
    b.textContent = text;
    b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop');
  }
  let nextAct = null;
  function offer(text, fn) { const n = $('#next'); n.textContent = text; n.hidden = false; nextAct = fn; }
  function hideNext() { $('#next').hidden = true; nextAct = null; }
  $('#next').addEventListener('click', () => { const f = nextAct; hideNext(); sfx('tick'); if (f) f(); });
  function setStep(n) {
    document.querySelectorAll('#steps li').forEach(li => {
      const s = +li.dataset.s;
      li.classList.toggle('now', s === n); li.classList.toggle('done', s < n);
    });
    ['g1', 'g2', 'g3'].forEach((g, i) => { $('#' + g).hidden = i + 1 !== n; });
  }

  // ---------- 建卡 ----------
  let createBound = false;
  function initCreate() {
    show('sCreate');
    if (createBound) return;
    createBound = true;
    const to = $('#fTo'), from = $('#fFrom'), msg = $('#fMsg');
    const count = () => { $('#fCount').textContent = Array.from(msg.value).length + ' / 120'; };
    msg.addEventListener('input', count); count();
    $('#form').addEventListener('submit', e => {
      e.preventDefault();
      const c = { t: to.value, f: from.value, m: msg.value };
      const code = Card.encode(c);
      const back = Card.decode(code);
      if (!back) { sfx('bad'); return; }
      const url = location.href.split('#')[0] + '#d=' + code;
      $('#mTo').textContent = back.t;
      $('#mLink').value = url;
      $('#mTry').href = '#d=' + code;
      $('#form').hidden = true; $('#made').hidden = false;
      $('#made').classList.remove('pop'); void $('#made').offsetWidth; $('#made').classList.add('pop');
      $('#mShare').hidden = !navigator.share;
      sfx('ok');
    });
    $('#mCopy').addEventListener('click', async () => {
      const v = $('#mLink').value;
      try { await navigator.clipboard.writeText(v); } catch (e) { $('#mLink').select(); document.execCommand('copy'); }
      $('#mCopy').textContent = '已複製'; sfx('pop');
      setTimeout(() => { $('#mCopy').textContent = '複製連結'; }, 1600);
    });
    $('#mShare').addEventListener('click', () => {
      navigator.share({ title: '沙沙幫你慶生', text: '有一張生日邀請函要給你 🎂', url: $('#mLink').value }).catch(() => {});
    });
    $('#mEdit').addEventListener('click', () => { $('#made').hidden = true; $('#form').hidden = false; });
  }

  // ---------- 邀請函 ----------
  function initInvite() {
    show('sInvite');
    $('#iTo').textContent = card.t;
    $('#iFrom').textContent = card.f;
    const env = $('#envelope');
    env.classList.remove('open');
    env.onclick = async () => {
      if (env.classList.contains('open')) return;
      env.classList.add('open'); sfx('item');
      const my = gen;
      await wait(reduce ? 200 : 1100);
      if (my !== gen || !card) return; // 開信途中按了上一頁
      startGames();
    };
  }

  function startGames() {
    show('sGame');
    setStep(0);
    say(card.t + '，生日快樂。大家在準備驚喜，先陪我們玩三個小遊戲好不好。', 'sasa_hi');
    offer('好，開始', game1);
  }

  // ---------- 第一關：翻牌配對 ----------
  function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; }
  function game1() {
    setStep(1);
    say('第一關：把一樣的朋友翻成一對。', 'sasa_hi');
    const box = $('#cards');
    box.innerHTML = '';
    let open = [], lock = false, moves = 0, found = 0;
    const stat = () => { $('#moves').textContent = '翻了 ' + moves + ' 次・' + found + ' / ' + FRIENDS.length + ' 對'; };
    stat();
    shuffle(FRIENDS.flatMap(f => [f, f])).forEach((f, i) => {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'cardx'; b.dataset.k = f.k;
      b.setAttribute('aria-label', '第 ' + (i + 1) + ' 張牌，蓋著');
      b.style.setProperty('--d', (i * 40) + 'ms');
      b.innerHTML = '<span class="in"><span class="back"></span><span class="front"><img alt=""></span></span>';
      b.querySelector('.front').style.background = f.bg;
      b.querySelector('img').src = img(f.k);
      b.addEventListener('click', () => {
        if (lock || b.classList.contains('up')) return;
        b.classList.add('up'); b.setAttribute('aria-label', f.name); sfx('flip');
        open.push(b);
        if (open.length < 2) return;
        moves++; lock = true;
        const [a, c] = open; open = [];
        if (a.dataset.k === c.dataset.k) {
          setTimeout(() => {
            a.classList.add('done'); c.classList.add('done'); sfx('match');
            found++; stat();
            say(f.name + '：「' + f.line + '」', f.k);
            lock = false;
            if (found === FRIENDS.length) {
              setTimeout(() => {
                sfx('ok');
                say('大家都到齊了。咦……燈怎麼突然全暗了？', 'sasa_think');
                offer('下一關', game2);
              }, 900);
            }
          }, 360);
        } else {
          setTimeout(() => {
            sfx('nope');
            [a, c].forEach(x => { x.classList.add('shake'); });
            setTimeout(() => {
              [a, c].forEach(x => { x.classList.remove('up', 'shake'); x.setAttribute('aria-label', '蓋著的牌'); });
              lock = false;
            }, 420);
          }, 640);
        }
      });
      box.appendChild(b);
    });
  }

  // ---------- 第二關：手電筒找沙沙 ----------
  // 房間座標：寬 100、高 75（% 換算）。x＝物件中心、y＝物件底部、w＝物件寬
  const SPOTS = [
    { kind: 'gift', x: 16, y: 70, w: 20, c: '#ff9fb3' },
    { kind: 'plant', x: 38, y: 66, w: 17 },
    { kind: 'table', x: 61, y: 70, w: 27 },
    { kind: 'gift', x: 86, y: 72, w: 18, c: '#8cc4f2' },
    { kind: 'balloon', x: 84, y: 40, w: 17 },
    { kind: 'gift2', x: 15, y: 40, w: 16, c: '#ffd36b' },
  ];
  const ART = {
    gift: c => '<svg viewBox="0 0 100 80"><g stroke="#3b2a1e" stroke-width="4" stroke-linejoin="round"><rect x="4" y="18" width="92" height="58" rx="8" fill="' + c + '"/><rect x="2" y="10" width="96" height="18" rx="6" fill="' + c + '"/><rect x="43" y="10" width="14" height="66" fill="#fff6e8"/><path d="M50 10 C34 -6 22 6 38 10 M50 10 C66 -6 78 6 62 10" fill="#fff6e8"/></g></svg>',
    gift2: c => ART.gift(c),
    plant: () => '<svg viewBox="0 0 100 100"><g stroke="#3b2a1e" stroke-width="4" stroke-linejoin="round"><path d="M50 60 C20 50 6 26 14 8 C34 14 46 34 50 60Z" fill="#8fd6a8"/><path d="M50 60 C80 50 94 26 86 8 C66 14 54 34 50 60Z" fill="#7cc996"/><path d="M50 62 C40 36 44 14 50 2 C56 14 60 36 50 62Z" fill="#9fe0b4"/><path d="M22 58 H78 L70 96 H30Z" fill="#e7a473"/><rect x="18" y="54" width="64" height="12" rx="5" fill="#f0b98a"/></g></svg>',
    table: () => '<svg viewBox="0 0 120 70"><g stroke="#3b2a1e" stroke-width="4" stroke-linejoin="round"><path d="M4 10 H116 L110 66 H10Z" fill="#fff6e8"/><path d="M10 66 Q20 56 30 66 Q40 56 50 66 Q60 56 70 66 Q80 56 90 66 Q100 56 110 66" fill="none"/><rect x="2" y="4" width="116" height="10" rx="5" fill="#ffd9e0"/><g fill="#ff9fb3" stroke="none"><circle cx="30" cy="34" r="4"/><circle cx="60" cy="40" r="4"/><circle cx="90" cy="32" r="4"/></g></g></svg>',
    balloon: () => '<svg viewBox="0 0 100 120"><g stroke="#3b2a1e" stroke-width="4" stroke-linejoin="round"><path d="M50 118 C46 96 54 90 50 74 M50 118 C40 96 30 90 28 66 M50 118 C60 96 72 92 72 62" fill="none" stroke-width="2.5"/><ellipse cx="28" cy="40" rx="24" ry="28" fill="#ff9fb3"/><ellipse cx="72" cy="36" rx="24" ry="28" fill="#8cc4f2"/><ellipse cx="50" cy="52" rx="24" ry="28" fill="#ffd36b"/></g></svg>',
  };
  // 每種物件：高寬比、角色露出多少（頭頂高出物件頂端的比例）
  const SHAPE = { gift: { r: .8, peek: .42 }, gift2: { r: .8, peek: .42 }, plant: { r: 1, peek: .2 }, table: { r: .58, peek: .45 }, balloon: { r: 1.2, peek: .05 } };

  let g2 = null;
  function game2() {
    setStep(2);
    say('沙沙躲起來了。用手電筒把他找出來。', 'gaga');
    const room = $('#room'), dark = $('#dark'), shade = $('#shade');
    room.innerHTML = '<svg class="wall" viewBox="0 0 100 75" preserveAspectRatio="none"><rect width="100" height="56" fill="#f6dcc0"/><rect y="56" width="100" height="19" fill="#d9a77b"/><rect y="55" width="100" height="2" fill="#3b2a1e"/><g fill="#efcfae"><rect x="0" y="0" width="100" height="3"/></g></svg>' +
      '<div class="window"><span class="moon"></span></div>';
    dark.classList.remove('lit');
    const ids = shuffle(SPOTS.map((_, i) => i));
    const others = shuffle(FRIENDS.slice()).slice(0, 3);
    const who = {}; // 位置 → 角色
    who[ids[0]] = { k: 'sasa_huh', sasa: true };
    others.forEach((f, i) => { who[ids[i + 1]] = f; });
    const targets = [];
    SPOTS.forEach((s, i) => {
      const sh = SHAPE[s.kind];
      const w = s.w, h = w * sh.r * (4 / 3); // 換成房間高度的 %（房間 4:3）
      const el = document.createElement('div');
      el.className = 'spot';
      el.style.left = (s.x - w / 2) + '%'; el.style.width = w + '%';
      el.style.top = (s.y / 75 * 100 - h) + '%'; el.style.height = h + '%';
      const c = who[i];
      if (c) {
        const p = document.createElement('img');
        p.className = 'peek' + (c.sasa ? ' is-sasa' : '');
        p.src = img(c.k); p.alt = '';
        p.style.setProperty('--peek', sh.peek);
        el.appendChild(p);
        targets.push({ el: p, c, seen: false });
      }
      const o = document.createElement('div');
      o.className = 'obj'; o.innerHTML = ART[s.kind](s.c);
      el.appendChild(o);
      room.appendChild(el);
      if (s.kind === 'gift2') { // 牆上的禮物放在層板上，不要浮在半空
        const sf = document.createElement('div');
        sf.className = 'shelf';
        sf.style.left = (s.x - w * 0.75) + '%'; sf.style.width = (w * 1.5) + '%'; sf.style.top = (s.y / 75 * 100) + '%';
        room.appendChild(sf);
      }
    });
    // 目標點＝露出來的頭（圖片上方 30% 處），換成房間百分比；版面變了就重算
    function measure(r) {
      targets.forEach(t => {
        const b = t.el.getBoundingClientRect();
        t.x = (b.left + b.width / 2 - r.left) / r.width * 100;
        t.y = (b.top + b.height * 0.3 - r.top) / r.height * 100;
      });
      const s = targets.find(t => t.c.sasa); // 測試腳本讀這兩個值
      dark.dataset.sx = s.x.toFixed(1); dark.dataset.sy = s.y.toFixed(1);
    }

    let lx = 50, ly = 30, dwell = null, dwellT = null, done = false;
    const R = 15; // 光圈半徑（房間寬的 %）
    function paint() {
      const r = dark.getBoundingClientRect();
      measure(r);
      shade.style.setProperty('--x', lx + '%'); shade.style.setProperty('--y', ly + '%');
      shade.style.setProperty('--r', (R / 100 * r.width) + 'px');
      check(r);
    }
    function check(r) {
      if (done) return;
      const ar = r.height / r.width * 100; // 房間高度換成寬度 %
      let hit = null;
      targets.forEach(t => {
        const dx = lx - t.x, dy = (ly - t.y) * ar / 100;
        if (Math.hypot(dx, dy) < R * 0.62) hit = t;
      });
      if (!hit) { clearTimeout(dwell); dwell = null; dwellT = null; return; }
      if (dwell && dwellT === hit) return;
      clearTimeout(dwell);
      const t = hit;
      dwell = setTimeout(() => {
        dwell = null; dwellT = null;
        if (t.c.sasa) foundSasa(t);
        else if (!t.seen) {
          t.seen = true; sfx('nope');
          t.el.classList.remove('wiggle'); void t.el.offsetWidth; t.el.classList.add('wiggle');
          say(t.c.name + '：「不是我啦，沙沙在別的地方。」', t.c.k);
        }
      }, 380);
      dwellT = t;
    }
    function foundSasa(t) {
      done = true; sfx('found');
      dark.classList.add('lit');
      t.el.src = img('sasa_great'); t.el.classList.add('out');
      say('被你找到了。我剛剛是去拿要給你的卡片啦。', 'sasa_great');
      setTimeout(() => offer('看看卡片', game3), 700);
    }
    function at(e) {
      const r = dark.getBoundingClientRect();
      lx = Math.max(0, Math.min(100, (e.clientX - r.left) / r.width * 100));
      ly = Math.max(0, Math.min(100, (e.clientY - r.top) / r.height * 100));
      paint();
    }
    // 先畫一次光圈，避免第一幀全黑閃一下
    requestAnimationFrame(paint);
    if (g2) g2.abort();
    g2 = new AbortController();
    const sig = { signal: g2.signal };
    let dragging = false;
    dark.addEventListener('pointerdown', e => { dragging = true; try { dark.setPointerCapture(e.pointerId); } catch (_) {} at(e); }, sig);
    dark.addEventListener('pointermove', e => { if (dragging || e.pointerType === 'mouse') at(e); }, sig);
    ['pointerup', 'pointercancel'].forEach(n => dark.addEventListener(n, () => { dragging = false; }, sig));
    dark.addEventListener('keydown', e => {
      const d = { ArrowLeft: [-4, 0], ArrowRight: [4, 0], ArrowUp: [0, -5], ArrowDown: [0, 5] }[e.key];
      if (!d) return;
      e.preventDefault();
      lx = Math.max(0, Math.min(100, lx + d[0])); ly = Math.max(0, Math.min(100, ly + d[1])); paint();
    }, sig);
    addEventListener('resize', paint, sig);
  }

  // ---------- 第三關：刮刮卡 ----------
  let g3 = null;
  function game3() {
    if (g2) { g2.abort(); g2 = null; }
    setStep(3);
    say(card.f + '托我轉交一張卡片給你，刮開看看。', 'sasa_hi');
    $('#nTo').textContent = card.t; $('#nMsg').textContent = card.m; $('#nFrom').textContent = card.f;
    const sc = $('#scratch'), cv = $('#scratchCv');
    sc.classList.remove('done');
    const GX = 12, GY = 10;
    let ctx, w, h, cells, cleared = 0, last = null, scratching = false, finished = false, lastSnd = 0;
    function coat() {
      const d = Math.min(devicePixelRatio || 1, 2);
      w = cv.clientWidth; h = cv.clientHeight;
      cv.width = Math.round(w * d); cv.height = Math.round(h * d);
      ctx = cv.getContext('2d'); ctx.setTransform(d, 0, 0, d, 0, 0);
      const g = ctx.createLinearGradient(0, 0, w, h);
      g.addColorStop(0, '#e9d3b4'); g.addColorStop(.5, '#f6e7cf'); g.addColorStop(1, '#dcc29e');
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
      // 沙粒紋理
      for (let i = 0; i < w * h / 90; i++) {
        ctx.fillStyle = Math.random() < .5 ? 'rgba(160,120,80,.18)' : 'rgba(255,255,255,.35)';
        ctx.fillRect(Math.random() * w, Math.random() * h, 1.6, 1.6);
      }
      ctx.fillStyle = '#8a5a3b';
      ctx.font = '800 ' + Math.round(Math.min(w * .09, 30)) + 'px "PingFang TC","Noto Sans TC",sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('用手指刮開這裡', w / 2, h / 2);
      ctx.font = Math.round(Math.min(w * .07, 24)) + 'px sans-serif';
      ctx.fillText('✦  ✦  ✦', w / 2, h / 2 + Math.min(w * .09, 30) + 6);
      cells = new Uint8Array(GX * GY); cleared = 0;
    }
    function to(x, y) {
      ctx.globalCompositeOperation = 'destination-out';
      ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.lineWidth = Math.max(34, w * .11);
      ctx.beginPath();
      if (last) ctx.moveTo(last[0], last[1]); else ctx.moveTo(x - .1, y);
      ctx.lineTo(x, y); ctx.stroke();
      // 記錄刮過的格子（線段上取樣）
      const [x0, y0] = last || [x, y];
      const steps = Math.max(1, Math.ceil(Math.hypot(x - x0, y - y0) / 8));
      const rr = ctx.lineWidth / 2;
      for (let i = 0; i <= steps; i++) {
        const px = x0 + (x - x0) * i / steps, py = y0 + (y - y0) * i / steps;
        for (let gx = 0; gx < GX; gx++) for (let gy = 0; gy < GY; gy++) {
          const cx = (gx + .5) * w / GX, cy = (gy + .5) * h / GY, n = gy * GX + gx;
          if (!cells[n] && Math.hypot(cx - px, cy - py) < rr) { cells[n] = 1; cleared++; }
        }
      }
      last = [x, y];
      const now = performance.now();
      if (now - lastSnd > 45) { lastSnd = now; sfx('scratch'); }
      if (cleared / cells.length > 0.55) finish();
    }
    function finish() {
      if (finished) return;
      finished = true; scratching = false; sc.classList.add('done'); hideNext(); sfx('ok');
      say(card.f + '好用心。蛋糕也準備好了，大家在等你。', 'sasa_love');
      setTimeout(() => offer('去派對', party), 900);
    }
    const pt = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    requestAnimationFrame(coat);
    if (g3) g3.abort();
    g3 = new AbortController();
    const sig = { signal: g3.signal };
    cv.addEventListener('pointerdown', e => { if (finished) return; scratching = true; last = null; try { cv.setPointerCapture(e.pointerId); } catch (_) {} to(...pt(e)); }, sig);
    cv.addEventListener('pointermove', e => { if (scratching && !finished) to(...pt(e)); }, sig);
    ['pointerup', 'pointercancel'].forEach(n => cv.addEventListener(n, () => { scratching = false; last = null; }, sig));
    setTimeout(() => { if (!finished && !$('#g3').hidden) offer('直接揭曉', finish); }, 5000);
  }

  // ---------- 派對 ----------
  function party() {
    if (g3) { g3.abort(); g3 = null; }
    show('sParty');
    $('#pTo').textContent = card.t; $('#pFrom').textContent = card.f;
    const crew = $('#crew');
    crew.innerHTML = '';
    // 沙沙站中間，朋友分兩邊
    const order = ['mimi', 'guadi', 'shaishai', 'sasa_great', 'hulu', 'gaga', 'shishi'];
    order.forEach((k, i) => {
      const m = document.createElement('img');
      m.src = img(k); m.alt = k === 'sasa_great' ? '沙沙' : FRIENDS.find(f => f.k === k).name;
      m.className = 'mate' + (k === 'sasa_great' ? ' star' : '');
      m.style.setProperty('--i', i);
      m.style.setProperty('--d', (i * 90) + 'ms');
      crew.appendChild(m);
    });
    const cs = $('#candles');
    cs.innerHTML = '';
    for (let i = 0; i < 5; i++) cs.insertAdjacentHTML('beforeend', '<span class="candle" style="--c:' + ['#ff9fb3', '#8cc4f2', '#ffd36b', '#8fd6a8', '#c7a6f2'][i] + '"><i class="flame"></i></span>');
    $('#cake').classList.remove('out');
    $('#party').classList.remove('cheer');
    $('#after').hidden = true;
    $('#blow').hidden = false;
    setTimeout(() => sfx('song'), 500);
  }
  $('#blow').addEventListener('click', () => {
    $('#blow').hidden = true;
    sfx('puff');
    $('#cake').classList.add('out');
    setTimeout(() => {
      sfx('win');
      $('#party').classList.add('cheer');
      confetti();
      $('#after').hidden = false;
      $('#after').classList.remove('pop'); void $('#after').offsetWidth; $('#after').classList.add('pop');
    }, 420);
  });
  $('#again').addEventListener('click', () => { sfx('tick'); initInvite(); });

  // 彩帶：紙片往上噴再飄落
  function confetti() {
    const cv = $('#confetti'), d = Math.min(devicePixelRatio || 1, 2);
    const W = cv.clientWidth, H = cv.clientHeight;
    cv.width = W * d; cv.height = H * d;
    const c = cv.getContext('2d'); c.setTransform(d, 0, 0, d, 0, 0);
    if (reduce) return;
    const cols = ['#ff9fb3', '#ffd36b', '#8fd6a8', '#8cc4f2', '#c7a6f2', '#ffffff'];
    const ps = Array.from({ length: 140 }, () => ({
      x: W / 2 + (Math.random() - .5) * 80, y: H * .55,
      vx: (Math.random() - .5) * 11, vy: -8 - Math.random() * 9,
      r: Math.random() * 6.28, vr: (Math.random() - .5) * .3,
      w: 6 + Math.random() * 6, h: 4 + Math.random() * 5, col: cols[Math.random() * cols.length | 0],
    }));
    const t0 = performance.now();
    (function tick(t) {
      c.clearRect(0, 0, W, H);
      ps.forEach(p => {
        p.vy += .28; p.vx *= .985; p.vy *= .985;
        p.x += p.vx; p.y += p.vy; p.r += p.vr;
        c.save(); c.translate(p.x, p.y); c.rotate(p.r);
        c.fillStyle = p.col; c.strokeStyle = '#3b2a1e'; c.lineWidth = 1.2;
        c.fillRect(-p.w / 2, -p.h / 2, p.w, p.h * Math.abs(Math.cos(p.r * 2)) + 1);
        c.restore();
      });
      if (t - t0 < 4200) requestAnimationFrame(tick); else c.clearRect(0, 0, W, H);
    })(t0);
  }

  // ---------- 進入點 ----------
  function route() {
    gen++;
    const code = Card.fromHash(location.hash);
    if (!code) { card = null; initCreate(); return; }
    card = Card.decode(code);
    if (!card) { show('sBad'); return; }
    document.title = '給 ' + card.t + ' 的生日派對｜沙沙幫你慶生';
    initInvite();
  }
  addEventListener('hashchange', route);
  route();
})();
