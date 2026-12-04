// Tiny WebAudio blips, synthesized on the spot: no audio files, no network, mutable with M.
export function createSound() {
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
    if (ctx && ctx.state === 'suspended') void ctx.resume();
    return ctx;
  }
  function blip(freq, seconds, type, gain) {
    if (muted) return;
    const audio = ensure();
    if (!audio) return;
    const osc = audio.createOscillator();
    const amp = audio.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    amp.gain.setValueAtTime(gain, audio.currentTime);
    amp.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + seconds);
    osc.connect(amp);
    amp.connect(audio.destination);
    osc.start();
    osc.stop(audio.currentTime + seconds);
  }
  return {
    scan() { blip(880, 0.18, 'sine', 0.12); blip(1320, 0.22, 'sine', 0.08); },
    survey() { blip(523, 0.15, 'triangle', 0.14); blip(784, 0.3, 'triangle', 0.12); },
    hit() { blip(140, 0.25, 'sawtooth', 0.16); },
    canister() { blip(660, 0.12, 'sine', 0.12); blip(990, 0.18, 'sine', 0.1); },
    win() { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => blip(f, 0.35, 'triangle', 0.12), i * 120)); },
    over() { [392, 311, 233].forEach((f, i) => setTimeout(() => blip(f, 0.3, 'sawtooth', 0.1), i * 140)); },
    toggleMute() { muted = !muted; return muted; },
  };
}
