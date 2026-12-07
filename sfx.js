// 音效：用 WebAudio 即時合成，不用下載音檔。從 escape-room/sfx.js 複製，另加生日卡用的音。
// 手機要先有一次點擊才能出聲，所以第一次點畫面時才建立 AudioContext。
// 靜音設定存在 localStorage（sasa-sfx-off），頂列的 🔊 按鈕可切換。
(function () {
  const KEY = 'sasa-sfx-off';
  let ctx = null;
  let master = null; // 所有聲音都經過這個音量節點，靜音時歸零，連已排程的歌也會立刻停
  let off = false;
  try { off = localStorage.getItem(KEY) === '1'; } catch { /* 無痕模式 */ }
  const unlock = () => {
    if (!ctx) {
      try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return; }
      master = ctx.createGain(); master.gain.value = off ? 0 : 1; master.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') ctx.resume();
  };
  addEventListener('pointerdown', unlock, { capture: true });

  // 一個音：頻率、開始時間、長度、波形、音量；slide 是結束頻率（滑音）
  function tone(f, at, len, type = 'sine', vol = 0.18, slide = null) {
    const t = ctx.currentTime + at, o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + len);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    o.connect(g).connect(master); o.start(t); o.stop(t + len + 0.02);
  }
  const SOUNDS = {
    tick: () => tone(1400, 0, 0.04, 'square', 0.05), // 轉盤、按鈕
    pop: () => { tone(660, 0, 0.08, 'sine', 0.12); tone(990, 0.06, 0.1, 'sine', 0.1); }, // 新訊息
    item: () => { tone(784, 0, 0.1); tone(1175, 0.08, 0.18); }, // 拿到道具
    bad: () => tone(220, 0, 0.22, 'triangle', 0.16, 140), // 不對、打不開
    ok: () => [523, 659, 784].forEach((f, i) => tone(f, i * 0.08, 0.22, 'triangle', 0.15)), // 解開一關
    flip: () => tone(880, 0, 0.06, 'sine', 0.08, 1320), // 翻牌
    match: () => { tone(784, 0, 0.09, 'triangle', 0.14); tone(1047, 0.07, 0.16, 'triangle', 0.14); }, // 配對成功
    nope: () => tone(330, 0, 0.14, 'sine', 0.1, 247), // 翻錯、找錯人
    found: () => [659, 784, 1047, 1319].forEach((f, i) => tone(f, i * 0.07, 0.18, 'triangle', 0.14)), // 找到沙沙
    scratch: () => tone(2600 + Math.random() * 1400, 0, 0.025, 'sawtooth', 0.012), // 刮刮卡沙沙聲
    puff: () => tone(500, 0, 0.35, 'sine', 0.08, 120), // 吹蠟燭
    // 生日快樂歌（公版旋律），一拍 0.36 秒
    song: () => {
      const N = { G: 392, A: 440, B: 494, C: 523, D: 587, E: 659, F: 698, g: 784 };
      const tune = 'G.75 G.25 A1 G1 C1 B2 G.75 G.25 A1 G1 D1 C2 G.75 G.25 g1 E1 C1 B1 A2 F.75 F.25 E1 C1 D1 C2';
      let at = 0;
      tune.split(' ').forEach(n => {
        const len = parseFloat(n.slice(1)) * 0.36;
        tone(N[n[0]], at, len * 0.95, 'triangle', 0.13);
        tone(N[n[0]] * 2, at, len * 0.5, 'sine', 0.03);
        at += len;
      });
    },
    win: () => [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, i * 0.11, i === 5 ? 0.6 : 0.2, 'triangle', 0.16)), // 通關
  };
  const VIBE = { nope: 30, match: 20, found: [30, 40, 60], bad: 60, ok: [30, 40, 30], win: [40, 60, 40, 60, 80] };
  window.Sfx = {
    play(name) {
      if (off) return;
      if (VIBE[name] && navigator.vibrate) { try { navigator.vibrate(VIBE[name]); } catch { /* 有些瀏覽器不給震 */ } }
      if (!ctx || ctx.state !== 'running' || !SOUNDS[name]) return;
      try { SOUNDS[name](); } catch { /* 音效失敗不影響遊戲 */ }
    },
    get off() { return off; },
    toggle() {
      off = !off;
      try { localStorage.setItem(KEY, off ? '1' : '0'); } catch { /* 無痕模式 */ }
      if (master) master.gain.setValueAtTime(off ? 0 : 1, ctx.currentTime);
      if (!off) { unlock(); this.play('pop'); }
      return off;
    },
    // 把一顆按鈕變成靜音開關
    bind(btn) {
      const show = () => { btn.textContent = off ? '🔇' : '🔊'; btn.title = off ? '開啟音效' : '關閉音效'; };
      show(); btn.onclick = () => { this.toggle(); show(); };
    },
  };
})();
