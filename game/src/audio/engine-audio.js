SS.audio.engineAudio = (() => {
// Procedural audio, zero files: engine saw + harbour wind, sling whoosh,
// item chime, fog horn, spin wobble, countdown beeps and the finish bell.
function createAudio() {
  let ctx = null;
  let engineOsc = null;
  let engineGain = null;
  let windGain = null;
  let muted = false;

  function ensure() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return true; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
    engineOsc = ctx.createOscillator();
    engineOsc.type = 'sawtooth';
    engineOsc.frequency.value = 60;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 720;
    engineGain = ctx.createGain();
    engineGain.gain.value = 0;
    engineOsc.connect(filter).connect(engineGain).connect(ctx.destination);
    engineOsc.start();
    // Harbour wind: filtered noise loop
    const len = ctx.sampleRate * 2;
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    noise.loop = true;
    const windFilter = ctx.createBiquadFilter();
    windFilter.type = 'bandpass';
    windFilter.frequency.value = 480;
    windGain = ctx.createGain();
    windGain.gain.value = 0.012;
    noise.connect(windFilter).connect(windGain).connect(ctx.destination);
    noise.start();
    return true;
  }

  function tone(freq, seconds, type, volume, slideTo) {
    if (!ensure() || muted) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + seconds);
    gain.gain.setValueAtTime(volume || 0.12, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + seconds);
    osc.connect(gain).connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + seconds + 0.02);
  }

  return {
    unlock() { ensure(); },
    toggleMute() {
      muted = !muted;
      if (engineGain) engineGain.gain.value = 0;
      return muted;
    },
    get muted() { return muted; },
    engine(hz, throttle, racing) {
      if (!ctx || muted) return;
      engineOsc.frequency.setTargetAtTime(hz, ctx.currentTime, 0.05);
      engineGain.gain.setTargetAtTime(racing ? 0.028 + throttle * 0.03 : 0, ctx.currentTime, 0.09);
      if (windGain) windGain.gain.setTargetAtTime(racing ? 0.02 : 0.012, ctx.currentTime, 0.2);
    },
    event(type) {
      if (muted) return;
      if (type === 'sling') tone(420, 0.5, 'sine', 0.16, 1180);
      else if (type === 'drift-boost') tone(520, 0.34, 'triangle', 0.13, 940);
      else if (type === 'item-pickup') { tone(880, 0.14, 'square', 0.07); setTimeout(() => tone(1318, 0.2, 'square', 0.07), 90); }
      else if (type === 'horn-warn') tone(164, 0.55, 'sawtooth', 0.17, 150);
      else if (type === 'spin') tone(700, 0.7, 'triangle', 0.14, 180);
      else if (type === 'surge') tone(300, 0.8, 'sine', 0.15, 900);
      else if (type === 'gulls') { for (let i = 0; i < 4; i++) setTimeout(() => tone(1500 + i * 160, 0.12, 'square', 0.05, 1100), i * 110); }
      else if (type === 'lap') tone(1046, 0.25, 'triangle', 0.12);
      else if (type === 'finish') { [659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.4, 'triangle', 0.14), i * 160)); }
      else if (type === 'go') tone(880, 0.45, 'square', 0.1);
      else if (type === 'slick-hit' || type === 'anchor-hit') tone(220, 0.3, 'sawtooth', 0.13, 110);
      else if (type === 'shield-block') tone(1244, 0.22, 'sine', 0.12, 1568);
    },
  };
}
return { createAudio };
})();
