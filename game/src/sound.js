// Small original sounds, synthesised with WebAudio — no audio files, no
// network. The context starts on the first user gesture; M toggles mute.
export function createSound() {
  let context = null;
  let muted = false;

  function ensure() {
    if (context) return context;
    try {
      const AudioContext = window.AudioContext ?? window.webkitAudioContext;
      if (!AudioContext) return null;
      context = new AudioContext();
    } catch {
      return null;
    }
    return context;
  }

  function blip(frequency, duration, type, volume) {
    if (muted) return;
    const ctx = ensure();
    if (!ctx) return;
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    const oscillator = ctx.createOscillator();
    const gain = ctx.createGain();
    oscillator.type = type;
    oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(volume, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
    oscillator.connect(gain);
    gain.connect(ctx.destination);
    oscillator.start();
    oscillator.stop(ctx.currentTime + duration);
  }

  return {
    toggleMute() {
      muted = !muted;
      return muted;
    },
    isMuted() {
      return muted;
    },
    plant() {
      blip(320, 0.12, 'sine', 0.12);
    },
    water() {
      blip(620, 0.18, 'sine', 0.08);
      setTimeout(() => blip(480, 0.15, 'sine', 0.06), 70);
    },
    harvest() {
      blip(520, 0.1, 'triangle', 0.12);
      setTimeout(() => blip(780, 0.14, 'triangle', 0.12), 90);
    },
    coin() {
      blip(880, 0.1, 'sine', 0.12);
      setTimeout(() => blip(1320, 0.16, 'sine', 0.12), 90);
    },
    error() {
      blip(160, 0.16, 'square', 0.05);
    },
    dayEnd() {
      blip(440, 0.12, 'triangle', 0.1);
      setTimeout(() => blip(554, 0.12, 'triangle', 0.1), 120);
      setTimeout(() => blip(659, 0.2, 'triangle', 0.1), 240);
    },
    win() {
      [523, 659, 784, 1047].forEach((freq, i) => setTimeout(() => blip(freq, 0.22, 'triangle', 0.12), i * 130));
    },
  };
}
