// Procedural WebAudio sounds only — no audio files, no network.
export function createAudio() {
  let ctx = null;
  let muted = false;

  function ensure() {
    if (!ctx) {
      try {
        ctx = new (window.AudioContext || window.webkitAudioContext)();
      } catch {
        ctx = null;
      }
    }
    if (ctx && ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function tone(freq, dur, type = 'sine', vol = 0.12, slideTo = null) {
    if (muted) return;
    const ac = ensure();
    if (!ac) return;
    const t = ac.currentTime;
    const o = ac.createOscillator();
    const g = ac.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g);
    g.connect(ac.destination);
    o.start(t);
    o.stop(t + dur + 0.02);
  }

  function noise(dur, vol = 0.1, low = 800) {
    if (muted) return;
    const ac = ensure();
    if (!ac) return;
    const t = ac.currentTime;
    const len = Math.floor(ac.sampleRate * dur);
    const buf = ac.createBuffer(1, len, ac.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i += 1) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ac.createBufferSource();
    src.buffer = buf;
    const f = ac.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = low;
    const g = ac.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(f);
    f.connect(g);
    g.connect(ac.destination);
    src.start(t);
  }

  return {
    get muted() { return muted; },
    toggleMute() { muted = !muted; return muted; },
    unlock() { ensure(); },
    chop() { noise(0.08, 0.16, 1200); tone(180, 0.07, 'square', 0.05, 90); },
    pickup() { tone(660, 0.09, 'sine', 0.1, 990); },
    eat() { tone(320, 0.12, 'sine', 0.1, 240); tone(480, 0.1, 'sine', 0.07, 360); },
    drink() { tone(500, 0.1, 'sine', 0.09, 700); tone(700, 0.12, 'sine', 0.07, 900); },
    craft() { tone(440, 0.1, 'triangle', 0.1); tone(660, 0.12, 'triangle', 0.1); tone(880, 0.16, 'triangle', 0.1); },
    hurt() { tone(160, 0.2, 'sawtooth', 0.12, 70); noise(0.12, 0.1, 500); },
    boar() { tone(120, 0.25, 'sawtooth', 0.1, 60); noise(0.15, 0.08, 400); },
    snake() { noise(0.3, 0.07, 3000); },
    fire() { noise(0.25, 0.05, 900); },
    win() { [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(f, 0.25, 'triangle', 0.12), i * 140)); },
    lose() { [392, 330, 262, 196].forEach((f, i) => setTimeout(() => tone(f, 0.3, 'sine', 0.1), i * 180)); },
    splash() { noise(0.18, 0.09, 1500); },
    night() { tone(220, 0.5, 'sine', 0.06, 110); },
  };
}
