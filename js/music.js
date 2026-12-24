const Music = (() => {
  const TUNE = [
    [0, 'E'], [1, 'E'], [2, 'E'],
    [4, 'E'], [5, 'E'], [6, 'E'],
    [8, 'E'], [9, 'G'], [10, 'C'], [11.5, 'D'],
    [12, 'E'],
    [16, 'F'], [17, 'F'], [18, 'F'], [19.5, 'F'],
    [20, 'F'], [21, 'E'], [22, 'E'], [23, 'E'], [23.5, 'E'],
    [24, 'G'], [25, 'G'], [26, 'F'], [27, 'D'],
    [28, 'C'],
  ];
  const BASS = [
    [0, 'c'], [2, 'g'], [4, 'c'], [6, 'g'], [8, 'c'], [10, 'g'], [12, 'c'], [14, 'g'],
    [16, 'f'], [18, 'c'], [20, 'c'], [22, 'g'], [24, 'g'], [26, 'd'], [28, 'c'],
  ];
  const BEATS = 28;

  const STEPS = { C: 0, D: 2, E: 4, F: 5, G: 7, c: -12, d: -10, f: -7, g: -5 };
  const TONIC = 783.99;

  let audio, out, on = true;
  let heard = -1;

  function wake() {
    if (!on || !window.AudioContext) return;
    if (!audio) {
      audio = new AudioContext();
      connect(audio);
    }
    if (audio.state !== 'running') audio.resume().catch(() => {});
  }

  function connect(target) {
    out = target.createGain();
    out.gain.value = 0.34;
    const limit = target.createDynamicsCompressor();
    out.connect(limit).connect(target.destination);

    const seconds = 1.8, rate = target.sampleRate;
    const room = target.createBuffer(2, seconds * rate, rate);
    for (let ch = 0; ch < 2; ch++) {
      const data = room.getChannelData(ch);
      for (let i = 0; i < data.length; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / data.length, 3.2);
      }
    }
    const echo = target.createConvolver(), wet = target.createGain();
    echo.buffer = room;
    wet.gain.value = 0.22;
    out.connect(echo).connect(wet).connect(limit);
  }

  const COMB = [[1, 1, 1.7], [2, 0.16, 0.8], [4.07, 0.15, 0.3], [8.9, 0.05, 0.07]];
  const BELL = [[0.5, 0.4, 3.6], [1, 1, 2.8], [1.19, 0.5, 2.1], [1.5, 0.3, 1.6], [2, 0.5, 1.3], [2.67, 0.24, 0.8], [4.1, 0.12, 0.4]];

  const pluck = (target, note, volume, when) => sound(target, COMB, STEPS[note], volume, when);

  function sound(target, parts, steps, volume, when) {
    const pitch = TONIC * Math.pow(2, steps / 12);
    for (const [ratio, level, decay] of parts) {
      const tone = target.createOscillator(), amp = target.createGain();
      tone.frequency.value = pitch * ratio;
      amp.gain.setValueAtTime(0, when);
      amp.gain.linearRampToValueAtTime(volume * level, when + 0.004);
      amp.gain.exponentialRampToValueAtTime(0.0001, when + decay);
      tone.connect(amp).connect(out);
      tone.start(when);
      tone.stop(when + decay + 0.05);
    }
  }

  function strike(target, from, to, when) {
    const due = ([beat]) => beat > from && beat <= to;
    TUNE.filter(due).forEach(([, note]) => pluck(target, note, 0.5, when));
    BASS.filter(due).forEach(([, note]) => pluck(target, note, 0.2, when));
    if (from < BEATS && to >= BEATS) {
      ['E', 'G'].forEach((note, i) => pluck(target, note, 0.3, when + 0.09 * (i + 1)));
    }
  }

  function play(point) {
    const beat = point * BEATS;
    if (beat < heard) heard = -1;
    if (on && audio && audio.state === 'running') {
      strike(audio, heard, beat, audio.currentTime);
      heard = beat;
    } else {
      heard = Math.max(heard, beat - 0.5);
    }
  }

  function playThrough(seconds) {
    if (!on || !audio) return;
    const beat = seconds / BEATS;
    audio.resume().then(() => {
      for (let i = 0; i <= BEATS * 2; i++) {
        strike(audio, i / 2 - 0.25, i / 2, audio.currentTime + i / 2 * beat);
      }
    }, () => {});
  }

  const ready = () => on && audio && audio.state === 'running';

  function ring(steps, { gap = 0, volume = 0.25, later = 0, bell = false } = {}) {
    if (!ready()) return;
    steps.forEach((step, i) => sound(audio, bell ? BELL : COMB, step, volume, audio.currentTime + later + i * gap));
  }

  let hiss;

  function puff({ pitch, to = pitch, seconds, volume, later = 0 }) {
    if (!ready()) return;
    if (!hiss) {
      hiss = audio.createBuffer(1, audio.sampleRate, audio.sampleRate);
      const data = hiss.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    }
    const when = audio.currentTime + later;
    const air = audio.createBufferSource(), shape = audio.createBiquadFilter(), amp = audio.createGain();
    air.buffer = hiss;
    air.loop = true;
    shape.type = 'bandpass';
    shape.Q.value = 0.8;
    shape.frequency.setValueAtTime(pitch, when);
    shape.frequency.exponentialRampToValueAtTime(to, when + seconds);
    amp.gain.setValueAtTime(0, when);
    amp.gain.linearRampToValueAtTime(volume, when + 0.006);
    amp.gain.exponentialRampToValueAtTime(0.0001, when + seconds);
    air.connect(shape).connect(amp).connect(out);
    air.start(when, Math.random() * 0.5);
    air.stop(when + seconds + 0.05);
  }

  function toggle() {
    on = !on;
    if (on) wake();
    else if (audio) audio.suspend();
    return on;
  }

  return { wake, play, playThrough, ring, puff, toggle };
})();
