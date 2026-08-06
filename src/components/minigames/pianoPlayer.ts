// src/components/minigames/pianoPlayer.ts
//
// ============================================================
// 【钢琴音游 BGM · Web Audio 现场合成】
// 项目里没有音频素材文件，所以用 Web Audio API 实时合成一段
// 轻快的钢琴伴奏循环（C - G - Am - F 走向 + 低音 + 琶音旋律）。
// 不需要任何 mp3/wav，代码即音乐。
//
// 用法：
//   const player = new PianoPlayer();
//   player.start(bpm);      // 开始循环（需在用户点击后调用，解锁 AudioContext）
//   player.setMuted(true);  // 静音
//   player.stop();          // 淡出停止
//   player.pause();         // 暂停（停止调度 + 挂起 AudioContext）
//   player.resume();        // 继续（从暂停处无缝续播）
//   player.wake();          // 唤醒（读档后第一次按键时调用，解锁被挂起的音频）
//   player.hitSound();      // ✅ 命中打击音（Phigros 风格：短促清脆"嗒"，固定音色）
//   player.holdStartSound();// ⭐ 长按音符开始音（头部压线瞬间：短促上扬"叮"）
//   player.holdEndSound();  // ⭐ 长按音符结束音（穿过判定线完成：短促清脆"嗒"）
//   player.fanfare();       // 达标小号角（上行琶音）
// ⚠️ MISS 无打击音（与 Phigros 一致），只有弱化特效 + 可选振动
//
// ⭐ 节拍对齐：start(bpm) 的 bpm 由外部按音符实际飞行时间算好
//   （单程飞行 = 2 拍），playStep 里每 2 拍一个重音正好落在音符触线时刻。
// ============================================================

const NOTE_FREQ: Record<string, number> = {
  F2: 87.31, G2: 98.0, A2: 110.0,
  C3: 130.81, D3: 146.83, E3: 164.81, F3: 174.61, G3: 196.0, A3: 220.0, B3: 246.94,
  C4: 261.63, D4: 293.66, E4: 329.63, F4: 349.23, G4: 392.0, A4: 440.0, B4: 493.88,
  C5: 523.25, D5: 587.33, E5: 659.26, G5: 783.99, A5: 880.0, C6: 1046.5,
};

export class PianoPlayer {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private timer: number | null = null;
  private step = 0;          // 16 分音符步数（循环累加）
  private nextTime = 0;      // 下一个音符的调度时间
  private bpm = 120;
  private muted = false;
  private playing = false;

  start(bpm: number) {
    if (this.playing) return;
    this.playing = true;
    this.bpm = bpm;

    const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return;
    this.ctx = this.ctx ?? new Ctor();
    if (this.ctx.state === 'suspended') void this.ctx.resume();

    this.master = this.master ?? this.ctx.createGain();
    this.master.gain.value = this.muted ? 0 : 0.42;
    this.master.connect(this.ctx.destination);

    this.step = 0;
    this.nextTime = this.ctx.currentTime + 0.12;
    this.timer = window.setInterval(() => this.schedule(), 90);
  }

  stop() {
    this.playing = false;
    if (this.timer !== null) {
      clearInterval(this.timer);
      this.timer = null;
    }
    if (this.ctx && this.master) {
      const t = this.ctx.currentTime;
      this.master.gain.cancelScheduledValues(t);
      this.master.gain.setValueAtTime(this.master.gain.value, t);
      this.master.gain.linearRampToValueAtTime(0.0001, t + 0.25);
    }
  }

  setMuted(m: boolean) {
    this.muted = m;
    if (this.ctx && this.master) {
      const t = this.ctx.currentTime;
      this.master.gain.cancelScheduledValues(t);
      this.master.gain.linearRampToValueAtTime(m ? 0 : 0.42, t + 0.05);
    }
  }

  // 暂停：停止调度并挂起 AudioContext（音符冻结，音乐暂停）
  pause() {
    if (this.timer !== null) {
      clearInterval(this.timer);
      this.timer = null;
    }
    if (this.ctx && this.ctx.state === 'running') void this.ctx.suspend();
  }

  // 继续：恢复 AudioContext 并重新开始调度（从暂停处无缝续播）
  resume() {
    if (!this.playing) return;
    if (this.ctx && this.ctx.state === 'suspended') void this.ctx.resume();
    if (this.timer === null) this.timer = window.setInterval(() => this.schedule(), 90);
  }

  // 唤醒：读档后第一次按键时调用（keydown 属于用户手势，可解锁被挂起的音频）
  wake() {
    if (!this.playing) return;
    if (this.ctx && this.ctx.state === 'suspended') void this.ctx.resume();
    if (this.timer === null) this.timer = window.setInterval(() => this.schedule(), 90);
  }

  // ✅ 命中打击音：Phigros 风格 —— 短促清脆的"嗒"
  // 三层合成：噪声爆破（打击感）+ 高频 click（脆感）+ 低频 thump（肉感）
  // 固定音色、不随连击变化（与 Phigros 一致），总时长 ≈ 60ms
  hitSound() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.tapNoise(t, 0.055, 0.5, 2600, 1.2); // 噪声爆破：带通 2.6kHz，快速衰减
    this.blip(2100, t, 0.02, 0.3, 'sine');   // 高频 click：极短促，给"嗒"的脆感
    this.blip(250, t, 0.05, 0.38, 'sine');   // 低频 thump：短促，给打击的肉感
  }

  // ⭐ 长按音符【开始】音：短促上扬的"叮"（头部压到判定线的瞬间播放，提示开始长按）
  holdStartSound() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.blip(880, t, 0.06, 0.26, 'sine');           // A5 起音
    this.blip(1318.5, t + 0.035, 0.07, 0.2, 'sine'); // E6 上扬（预示"按住"开始）
  }

  // ⭐ 长按音符【结束】音：完成时短促清脆的"嗒"（比普通命中略亮，区分于开始音）
  holdEndSound() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.tapNoise(t, 0.05, 0.45, 3000, 1.3);  // 噪声爆破：带通 3kHz，快速衰减
    this.blip(2600, t, 0.02, 0.28, 'sine');   // 高频 click：脆感
    this.blip(320, t, 0.05, 0.35, 'sine');    // 低频 thump：肉感
  }

  // 达标小号角：C 大调上行琶音（直接连 destination，不受 stop 淡出影响）
  fanfare() {
    if (!this.ctx) return;
    const notes = ['C5', 'E5', 'G5', 'C6'];
    const t0 = this.ctx.currentTime + 0.05;
    notes.forEach((n, i) => {
      this.playNote(n, t0 + i * 0.09, 0.6, 0.32, this.ctx!.destination);
    });
  }

  // 前瞻调度：每 90ms 把未来 0.22s 内的音符排进队列
  private schedule() {
    if (!this.ctx || !this.master) return;
    const spb = 60 / this.bpm / 4; // 一个 16 分音符的时长
    while (this.nextTime < this.ctx.currentTime + 0.22) {
      this.playStep(this.step, this.nextTime);
      this.step += 1;
      this.nextTime += spb;
    }
  }

  private playStep(step: number, t: number) {
    // 4 小节循环：C - G - Am - F
    const chords: string[][] = [
      ['C4', 'E4', 'G4'],
      ['G3', 'B3', 'D4'],
      ['A3', 'C4', 'E4'],
      ['F3', 'A3', 'C4'],
    ];
    const bass = ['C3', 'G2', 'A2', 'F2'];
    const bar = Math.floor(step / 16) % 4;
    const s16 = step % 16;

    // 低音：每拍（4 个 16 分音符）一次
    if (s16 % 4 === 0) this.playNote(bass[bar], t, 0.5, 0.3, this.master!);

    // ⭐ 每 2 拍一个重音（8 个 16 分音符）→ 与音符触线时刻对齐，听节拍踩点
    if (s16 % 8 === 0) this.tick(t);

    // 琶音旋律：每 2 个 16 分音符弹一个和弦内音
    const arpIdx = [0, 2, 1, 2][Math.floor((s16 % 8) / 2)];
    if (s16 % 2 === 0) {
      this.playNote(chords[bar][arpIdx], t, 0.32, 0.2, this.master!);
    }
  }

  // 单音：三角波主音 + 高八度正弦泛音（柔和钢琴感），短促起音 + 指数衰减
  private playNote(name: string, t: number, dur: number, vol: number, dest: AudioNode) {
    if (!this.ctx) return;
    const freq = NOTE_FREQ[name];
    if (!freq) return;

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    g.connect(dest);

    const osc = this.ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, t);
    osc.connect(g);
    osc.start(t);
    osc.stop(t + dur + 0.05);

    const g2 = this.ctx.createGain();
    g2.gain.setValueAtTime(0, t);
    g2.gain.linearRampToValueAtTime(vol * 0.25, t + 0.012);
    g2.gain.exponentialRampToValueAtTime(0.0005, t + dur * 0.8);
    g2.connect(dest);

    const osc2 = this.ctx.createOscillator();
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(freq * 2, t);
    osc2.connect(g2);
    osc2.start(t);
    osc2.stop(t + dur + 0.05);
  }

  // 短促打击音（SFX）：直接连 destination，BGM 静音不影响打击反馈
  private blip(freq: number, t: number, dur: number, vol: number, type: OscillatorType) {
    if (!this.ctx) return;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0006, t + dur);
    g.connect(this.ctx.destination);
    const o = this.ctx.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    o.connect(g);
    o.start(t);
    o.stop(t + dur + 0.03);
  }

  // 噪声爆破：Phigros 打击音的核心层（短促白噪声经带通滤波，快速衰减）
  private tapNoise(t: number, dur: number, vol: number, center: number, q: number) {
    if (!this.ctx) return;
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.2); // 快速衰减噪声
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = center;
    bp.Q.value = q;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.002);
    g.gain.exponentialRampToValueAtTime(0.0006, t + dur);
    src.connect(bp);
    bp.connect(g);
    g.connect(this.ctx.destination);
    src.start(t);
    src.stop(t + dur + 0.02);
  }

  // 节拍重音（走 master，随 BGM 一起静音）：木鱼般清脆短音，落在触线时刻
  private tick(t: number) {
    if (!this.ctx || !this.master) return;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.09, t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0005, t + 0.06);
    g.connect(this.master);
    const o = this.ctx.createOscillator();
    o.type = 'sine';
    o.frequency.setValueAtTime(1900, t);
    o.connect(g);
    o.start(t);
    o.stop(t + 0.08);
  }
}
