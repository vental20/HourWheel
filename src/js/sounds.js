// ============ 提示音合成器（无需音频文件，程序自己"演奏"） ============
const Sounds = (() => {
  let ctx = null;
  function ac() {
    if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  // 单音辅助：频率、开始、时长、音量、波形
  function tone(freq, start, dur, vol, type = 'sine') {
    const c = ac();
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    const t0 = c.currentTime + start;
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(vol, t0 + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain).connect(c.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  // 滴滴声：两声短促的哔
  function beep() {
    tone(880, 0, 0.12, 0.3, 'square');
    tone(880, 0.2, 0.12, 0.3, 'square');
  }

  // 叮～：像吐司机烤好，明亮的金属敲击 + 泛音衰减
  function ding() {
    tone(1318.5, 0, 1.2, 0.4);      // 基音 E6
    tone(2637, 0, 0.9, 0.15);       // 高八度泛音
    tone(3951, 0, 0.5, 0.06);       // 更高泛音，增加金属感
  }

  // 布谷鸟："布-谷" 两个音，重复两遍
  function cuckoo() {
    const notes = [
      [740, 0, 0.28], [587, 0.32, 0.36],      // 第一声 布-谷
      [740, 0.95, 0.28], [587, 1.27, 0.36]    // 第二声 布-谷
    ];
    notes.forEach(([f, s, d]) => {
      tone(f, s, d, 0.35, 'sine');
      tone(f * 2, s, d * 0.6, 0.05, 'sine'); // 轻微泛音让声音更像鸟鸣
    });
  }

  function play(name) {
    if (name === 'beep') beep();
    else if (name === 'ding') ding();
    else if (name === 'cuckoo') cuckoo();
    else if (name === 'system') window.hw.playSystemSound();
  }

  return { play };
})();
