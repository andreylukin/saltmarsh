// Original, procedural waltz. Call update from the game loop after unlocking
// the supplied AudioContext with a user gesture.
export function createFairAudio(context, destination = context.destination) {
  const master = context.createGain();
  master.gain.value = 0.28;
  master.connect(destination);
  const voices = new Set();
  const melody = [69, 72, 76, 74, 72, 69, 67, 71, 74, 72, 71, 67];
  const bass = [45, 45, 52, 43, 43, 50, 41, 41, 48, 40, 40, 47];
  let step = 0, nextNote = 0, warningStage = 0, volume = 1, muted = false, disposed = false;

  function tone(midi, duration, level, wave = "sawtooth") {
    const start = context.currentTime;
    const oscillator = context.createOscillator();
    const filter = context.createBiquadFilter();
    const envelope = context.createGain();
    oscillator.type = wave;
    oscillator.frequency.value = 440 * Math.pow(2, (midi - 69) / 12);
    filter.type = "bandpass";
    filter.frequency.value = 1250;
    filter.Q.value = 0.7;
    envelope.gain.setValueAtTime(0.0001, start);
    envelope.gain.exponentialRampToValueAtTime(level, start + 0.025);
    envelope.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    oscillator.connect(filter); filter.connect(envelope); envelope.connect(master);
    voices.add(oscillator);
    oscillator.onended = () => { voices.delete(oscillator); oscillator.disconnect(); filter.disconnect(); envelope.disconnect(); };
    oscillator.start(start);
    oscillator.stop(start + duration + 0.01);
  }
  function applyVolume() {
    master.gain.setTargetAtTime(muted ? 0 : volume * 0.28, context.currentTime, 0.02);
  }
  return {
    setVolume(value) {
      volume = Math.max(0, Math.min(1, Number.isFinite(value) ? value : 0));
      applyVolume();
    },
    setMuted(value) { muted = Boolean(value); applyVolume(); },
    update({ tide = 0, combat = false, boss = false, paused = false } = {}) {
      if (disposed) return;
      if (paused || context.state !== "running") { nextNote = context.currentTime; return; }
      const stage = tide >= 0.9 ? 3 : tide >= 0.75 ? 2 : tide >= 0.5 ? 1 : 0;
      if (stage > warningStage) tone([0, 76, 72, 67][stage], 0.7, 0.18, "sine");
      warningStage = stage;
      if (context.currentTime < nextNote) return;
      const beat = step % melody.length;
      // The last stage lowers the organ; combat adds a low pulse on each bar.
      const detune = stage === 3 ? -1 : 0;
      tone(melody[beat] + detune + (boss ? -3 : 0), 0.24, 0.07);
      tone(bass[beat] + detune, 0.2, 0.045, "square");
      if ((combat || boss) && step % 3 === 0) tone(32, 0.12, 0.09, "sine");
      step++;
      nextNote = context.currentTime + (boss ? 0.25 : 0.3);
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      for (const oscillator of voices) oscillator.stop(context.currentTime);
      master.disconnect();
    },
  };
}
