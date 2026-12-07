/**
 * Web Audio API Music Theory Synthesizer & Rhythm Engine
 * Supports both scheduled demos AND real-time polyphonic MIDI NoteOn/NoteOff + Sustain Pedal (CC64).
 */
(function () {
  const NOTE_BASE = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  const SHARP_NAMES = ["C", "C♯", "D", "D♯", "E", "F", "F♯", "G", "G♯", "A", "A♯", "B"];
  const FLAT_NAMES = ["C", "D♭", "D", "E♭", "E", "F", "G♭", "G", "A♭", "A", "B♭", "B"];

  const SCALE_INTERVALS = {
    major: [0, 2, 4, 5, 7, 9, 11, 12],
    natural_minor: [0, 2, 3, 5, 7, 8, 10, 12],
    harmonic_minor: [0, 2, 3, 5, 7, 8, 11, 12],
    melodic_minor_asc: [0, 2, 3, 5, 7, 9, 11, 12],
    melodic_minor_desc: [12, 10, 8, 7, 5, 3, 2, 0],
    chromatic: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
  };

  class MusicAudioEngine {
    constructor() {
      this.ctx = null;
      this.activeTimers = [];
      this.rhythmTimer = null;
      this.masterGain = null;
      this.dryBus = null;
      this.masterVolume = 0.72;
      this.playbackRate = 1.0; // 0.75 / 1.0 / 1.25 for demo listening
      this._noteListeners = [];
      // Real-time polyphonic MIDI voice management
      this.activeVoices = new Map(); // midi -> { stop(), released }
      this.sustainPedal = false;
      this.sustainedNotes = new Set();
      this.midiLocalSound = true; // Can mute when digital piano has its own speakers
    }

    onNoteEvent(cb) {
      if (typeof cb === "function") this._noteListeners.push(cb);
    }

    _emitNote(evt) {
      for (const cb of this._noteListeners) {
        try {
          cb(evt);
        } catch (_) {}
      }
    }

    setMasterVolume(vol) {
      this.masterVolume = Math.max(0, Math.min(1, Number(vol)));
      if (this.masterGain && this.ctx) {
        this.masterGain.gain.setTargetAtTime(this.masterVolume, this.ctx.currentTime, 0.02);
      }
    }

    setPlaybackRate(rate) {
      const r = Number(rate);
      if (r >= 0.5 && r <= 2.0) this.playbackRate = r;
    }

    _buildRoomImpulse(ctx, seconds = 1.35, decay = 2.8) {
      const rate = ctx.sampleRate;
      const len = Math.floor(rate * seconds);
      const buf = ctx.createBuffer(2, len, rate);
      for (let ch = 0; ch < 2; ch++) {
        const data = buf.getChannelData(ch);
        let lp = 0;
        for (let i = 0; i < len; i++) {
          const env = Math.pow(1 - i / len, decay);
          const white = Math.random() * 2 - 1;
          lp = lp * 0.72 + white * 0.28; // warm wooden room damping
          data[i] = lp * env * 0.65;
        }
      }
      return buf;
    }

    ensureContext() {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        this.ctx = new AudioCtx();
        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = this.masterVolume;

        const comp = this.ctx.createDynamicsCompressor();
        comp.threshold.value = -14;
        comp.knee.value = 18;
        comp.ratio.value = 4;
        comp.connect(this.masterGain);
        this.masterGain.connect(this.ctx.destination);

        this.dryBus = this.ctx.createGain();
        this.dryBus.gain.value = 0.88;
        this.dryBus.connect(comp);

        try {
          const convolver = this.ctx.createConvolver();
          convolver.buffer = this._buildRoomImpulse(this.ctx);
          const wetGain = this.ctx.createGain();
          wetGain.gain.value = 0.19;
          this.dryBus.connect(convolver);
          convolver.connect(wetGain);
          wetGain.connect(comp);
        } catch (_) {}
      }
      if (this.ctx.state === "suspended") {
        this.ctx.resume();
      }
      return this.ctx;
    }

    noteToMidi(noteStr) {
      if (typeof noteStr === "number") return noteStr;
      const clean = String(noteStr)
        .trim()
        .replace(/♯/g, "#")
        .replace(/♭/g, "b")
        .replace(/𝄪/g, "##")
        .replace(/𝄫/g, "bb")
        .replace(/♮/g, "");
      const m = clean.match(/^([A-Ga-g])(#{1,2}|b{1,2}|x)?(-?\d)$/);
      if (!m) return 60;
      const letter = m[1].toUpperCase();
      const acc = m[2] || "";
      const oct = parseInt(m[3], 10);
      let semi = NOTE_BASE[letter];
      if (acc === "#") semi += 1;
      else if (acc === "##" || acc === "x") semi += 2;
      else if (acc === "b") semi -= 1;
      else if (acc === "bb") semi -= 2;
      return (oct + 1) * 12 + semi;
    }

    midiToFreq(midi) {
      return 440 * Math.pow(2, (midi - 69) / 12);
    }

    midiToName(midi, preferFlat = false) {
      const oct = Math.floor(midi / 12) - 1;
      const pc = ((midi % 12) + 12) % 12;
      const arr = preferFlat ? FLAT_NAMES : SHARP_NAMES;
      return `${arr[pc]}${oct}`;
    }

    stopAll() {
      this.activeTimers.forEach((id) => clearTimeout(id));
      this.activeTimers = [];
      if (this.rhythmTimer) {
        clearInterval(this.rhythmTimer);
        this.rhythmTimer = null;
      }
    }

    /**
     * Real-time polyphonic Note On for Bluetooth/USB MIDI input.
     */
    noteOn(midi, velocity = 96) {
      if (!this.midiLocalSound) return;
      const ctx = this.ensureContext();
      // Retrigger cleanly if already sounding
      if (this.activeVoices.has(midi)) {
        this._releaseVoice(midi, 0.04);
      }
      this.sustainedNotes.delete(midi);

      const freq = this.midiToFreq(midi);
      const now = ctx.currentTime;
      const velNorm = Math.max(0.1, Math.min(1, velocity / 127));
      const peakGain = 0.14 + velNorm * 0.36;

      const noteGain = ctx.createGain();
      const filter = ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.setValueAtTime(Math.min(freq * (4 + velNorm * 5), 7500), now);
      filter.frequency.exponentialRampToValueAtTime(Math.max(freq * 1.8, 420), now + 2.6);

      noteGain.gain.setValueAtTime(0.0001, now);
      noteGain.gain.linearRampToValueAtTime(peakGain, now + 0.01);
      // Natural acoustic piano slow decay while held
      noteGain.gain.exponentialRampToValueAtTime(peakGain * 0.42, now + 0.35);
      noteGain.gain.exponentialRampToValueAtTime(0.001, now + 4.8);

      const oscs = [];
      const partials = [
        { ratio: 1, type: "triangle", amp: 0.62, detune: -1.4 },
        { ratio: 1, type: "sine", amp: 0.28, detune: 1.5 },
        { ratio: 2, type: "sine", amp: 0.22, detune: 1.2 },
        { ratio: 3, type: "sine", amp: 0.085, detune: 2.1 },
        { ratio: 4, type: "sine", amp: 0.035, detune: 2.8 },
      ];
      partials.forEach((p) => {
        const osc = ctx.createOscillator();
        const pg = ctx.createGain();
        osc.type = p.type;
        osc.frequency.setValueAtTime(freq * p.ratio, now);
        if (p.detune) osc.detune.setValueAtTime(p.detune, now);
        pg.gain.value = p.amp;
        osc.connect(pg);
        pg.connect(filter);
        osc.start(now);
        oscs.push(osc);
      });

      filter.connect(noteGain);
      noteGain.connect(this.dryBus || this.masterGain);

      this.activeVoices.set(midi, { oscs, noteGain, released: false });
    }

    noteOff(midi) {
      if (this.sustainPedal) {
        if (this.activeVoices.has(midi)) {
          this.sustainedNotes.add(midi);
        }
        return;
      }
      this._releaseVoice(midi, 0.24);
    }

    setSustain(isDown) {
      this.sustainPedal = !!isDown;
      if (!this.sustainPedal) {
        this.sustainedNotes.forEach((m) => this._releaseVoice(m, 0.22));
        this.sustainedNotes.clear();
      }
    }

    _releaseVoice(midi, releaseSec = 0.22) {
      const v = this.activeVoices.get(midi);
      if (!v || v.released) return;
      v.released = true;
      this.activeVoices.delete(midi);
      const ctx = this.ctx;
      if (!ctx) return;
      const now = ctx.currentTime;
      try {
        v.noteGain.gain.cancelScheduledValues(now);
        v.noteGain.gain.setValueAtTime(Math.max(0.0005, v.noteGain.gain.value), now);
        v.noteGain.gain.exponentialRampToValueAtTime(0.0001, now + releaseSec);
        v.oscs.forEach((o) => {
          try {
            o.stop(now + releaseSec + 0.03);
          } catch (_) {}
        });
      } catch (_) {}
    }

    /**
     * Synthesizes a fixed-duration acoustic-piano-like tone for demos & quizzes.
     */
    playNote(noteOrMidi, duration = 0.9, delaySec = 0, volume = 0.42) {
      const ctx = this.ensureContext();
      const midi = this.noteToMidi(noteOrMidi);
      const freq = this.midiToFreq(midi);
      const now = ctx.currentTime + delaySec;

      const noteGain = ctx.createGain();
      const filter = ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.setValueAtTime(Math.min(freq * 7, 6500), now);
      filter.frequency.exponentialRampToValueAtTime(Math.max(freq * 2.2, 600), now + duration);

      noteGain.gain.setValueAtTime(0.0001, now);
      noteGain.gain.linearRampToValueAtTime(volume, now + 0.012);
      noteGain.gain.exponentialRampToValueAtTime(volume * 0.45, now + Math.min(0.22, duration * 0.4));
      noteGain.gain.exponentialRampToValueAtTime(0.0008, now + duration + 0.12);

      const partials = [
        { ratio: 1, type: "triangle", amp: 0.62, detune: -1.4 },
        { ratio: 1, type: "sine", amp: 0.28, detune: 1.5 },
        { ratio: 2, type: "sine", amp: 0.22, detune: 1.2 },
        { ratio: 3, type: "sine", amp: 0.085, detune: 2.1 },
        { ratio: 4, type: "sine", amp: 0.035, detune: 2.8 },
      ];

      partials.forEach((p) => {
        const osc = ctx.createOscillator();
        const pg = ctx.createGain();
        osc.type = p.type;
        osc.frequency.setValueAtTime(freq * p.ratio, now);
        if (p.detune) osc.detune.setValueAtTime(p.detune, now);
        pg.gain.value = p.amp;
        osc.connect(pg);
        pg.connect(filter);
        osc.start(now);
        osc.stop(now + duration + 0.16);
      });

      filter.connect(noteGain);
      noteGain.connect(this.dryBus || this.masterGain);

      // Notify live keyboard & grand-staff visualizers
      const fireVisual = () => this._emitNote({ midi, duration, source: "synth" });
      if (delaySec > 0.01) {
        this.activeTimers.push(setTimeout(fireVisual, Math.round(delaySec * 1000)));
      } else {
        fireVisual();
      }
      return midi;
    }

    playChord(notes, duration = 1.2, delaySec = 0, volume = 0.32) {
      notes.forEach((n) => this.playNote(n, duration, delaySec, volume));
    }

    playChordArpAndBlock(notes, onDone = null) {
      this.stopAll();
      notes.forEach((n, idx) => {
        const t = setTimeout(() => this.playNote(n, 0.9, 0, 0.36), idx * 170);
        this.activeTimers.push(t);
      });
      const blockDelay = notes.length * 170 + 220;
      this.activeTimers.push(
        setTimeout(() => this.playChord(notes, 1.35, 0, 0.3), blockDelay)
      );
      if (onDone) {
        this.activeTimers.push(setTimeout(onDone, blockDelay + 1350));
      }
    }

    playCounterpoint(upper, lower, stepMs = 580, onStep = null, onDone = null) {
      this.stopAll();
      let maxMs = 0;
      const scheduleVoice = (voice, isUpper) => {
        let curBeats = 0;
        voice.forEach(([note, beats], idx) => {
          const ms = curBeats * stepMs;
          const durSec = Math.max(0.32, (beats * stepMs) / 1000 * 0.92);
          this.activeTimers.push(
            setTimeout(() => {
              this.playNote(note, durSec, 0, isUpper ? 0.36 : 0.32);
              if (onStep && isUpper) onStep(idx, curBeats, note);
            }, ms)
          );
          curBeats += beats;
          maxMs = Math.max(maxMs, curBeats * stepMs);
        });
      };
      scheduleVoice(upper, true);
      scheduleVoice(lower, false);
      if (onDone) {
        this.activeTimers.push(setTimeout(onDone, maxMs + 350));
      }
    }

    playSequence(notes, stepMs = 340, duration = 0.55, onStep = null, onDone = null) {
      this.stopAll();
      notes.forEach((n, idx) => {
        const t = setTimeout(() => {
          const midi = this.playNote(n, duration, 0, 0.42);
          if (onStep) onStep(idx, midi, n);
        }, idx * stepMs);
        this.activeTimers.push(t);
      });
      if (onDone) {
        const endT = setTimeout(onDone, notes.length * stepMs + 200);
        this.activeTimers.push(endT);
      }
    }

    playScale(tonicStr, scaleType = "major", onStep = null, onDone = null) {
      const rootMidi = this.noteToMidi(tonicStr);
      let midis = [];
      if (scaleType === "melodic_minor") {
        const asc = SCALE_INTERVALS.melodic_minor_asc.map((s) => rootMidi + s);
        const desc = SCALE_INTERVALS.melodic_minor_desc.slice(1).map((s) => rootMidi + s);
        midis = asc.concat(desc);
      } else {
        const ints = SCALE_INTERVALS[scaleType] || SCALE_INTERVALS.major;
        midis = ints.map((s) => rootMidi + s);
      }
      this.playSequence(midis, scaleType === "chromatic" ? 210 : 340, 0.55, onStep, onDone);
      return midis;
    }

    playInterval(n1, n2, mode = "both", onDone = null) {
      this.stopAll();
      const m1 = this.noteToMidi(n1);
      const m2 = this.noteToMidi(n2);
      if (mode === "melodic") {
        this.playNote(m1, 0.7, 0, 0.42);
        this.playNote(m2, 0.85, 0.45, 0.42);
      } else if (mode === "harmonic") {
        this.playChord([m1, m2], 1.25, 0, 0.35);
      } else {
        this.playNote(m1, 0.6, 0, 0.4);
        this.playNote(m2, 0.6, 0.42, 0.4);
        this.playChord([m1, m2], 1.1, 0.92, 0.34);
      }
      if (onDone) {
        const t = setTimeout(onDone, mode === "both" ? 2000 : 1200);
        this.activeTimers.push(t);
      }
    }

    playClick(level = "division") {
      const ctx = this.ensureContext();
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      if (level === "downbeat") {
        osc.type = "triangle";
        osc.frequency.setValueAtTime(880, now);
        osc.frequency.exponentialRampToValueAtTime(320, now + 0.06);
        gain.gain.setValueAtTime(0.55, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
      } else if (level === "beat") {
        osc.type = "sine";
        osc.frequency.setValueAtTime(620, now);
        osc.frequency.exponentialRampToValueAtTime(260, now + 0.05);
        gain.gain.setValueAtTime(0.36, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
      } else if (level === "hemiola") {
        osc.type = "square";
        osc.frequency.setValueAtTime(520, now);
        osc.frequency.exponentialRampToValueAtTime(220, now + 0.06);
        gain.gain.setValueAtTime(0.28, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
      } else {
        osc.type = "sine";
        osc.frequency.setValueAtTime(1250, now);
        osc.frequency.exponentialRampToValueAtTime(800, now + 0.03);
        gain.gain.setValueAtTime(0.15, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.04);
      }

      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.11);
    }

    playDemoById(demoId, onDone) {
      const demos = (window.BOOK_DATA && window.BOOK_DATA.demos) || {};
      const d = demos[demoId];
      if (!d) {
        if (onDone) onDone();
        return;
      }
      this.stopAll();
      const rate = this.playbackRate || 1.0;
      const sc = (ms) => Math.round(ms / rate);
      const sd = (sec) => Math.max(0.18, sec / rate);

      if (d.type === "notes") {
        this.playSequence(d.notes, sc(340), sd(0.55), null, onDone);
      } else if (d.type === "scale") {
        const rootMidi = this.noteToMidi(d.tonic);
        let midis = [];
        if (d.scale === "melodic_minor") {
          const asc = SCALE_INTERVALS.melodic_minor_asc.map((s) => rootMidi + s);
          const desc = SCALE_INTERVALS.melodic_minor_desc.slice(1).map((s) => rootMidi + s);
          midis = asc.concat(desc);
        } else {
          const ints = SCALE_INTERVALS[d.scale] || SCALE_INTERVALS.major;
          midis = ints.map((s) => rootMidi + s);
        }
        this.playSequence(midis, sc(d.scale === "chromatic" ? 210 : 340), sd(0.55), null, onDone);
      } else if (d.type === "compare_scales") {
        const root = this.noteToMidi(d.tonic);
        const maj = SCALE_INTERVALS.major.map((s) => root + s);
        const chr = SCALE_INTERVALS.chromatic.map((s) => root + s);
        maj.forEach((m, i) => this.activeTimers.push(setTimeout(() => this.playNote(m, sd(0.45)), i * sc(280))));
        const offset = maj.length * sc(280) + sc(450);
        chr.forEach((m, i) => this.activeTimers.push(setTimeout(() => this.playNote(m, sd(0.35)), offset + i * sc(190))));
        if (onDone) this.activeTimers.push(setTimeout(onDone, offset + chr.length * sc(190) + 300));
      } else if (d.type === "compare_parallel") {
        const root = this.noteToMidi(d.tonic);
        const maj = SCALE_INTERVALS.major.map((s) => root + s);
        const min = SCALE_INTERVALS.natural_minor.map((s) => root + s);
        maj.forEach((m, i) => this.activeTimers.push(setTimeout(() => this.playNote(m, sd(0.45)), i * sc(290))));
        const offset = maj.length * sc(290) + sc(480);
        min.forEach((m, i) => this.activeTimers.push(setTimeout(() => this.playNote(m, sd(0.45)), offset + i * sc(290))));
        if (onDone) this.activeTimers.push(setTimeout(onDone, offset + min.length * sc(290) + 300));
      } else if (d.type === "compare_relative") {
        const rMaj = this.noteToMidi(d.major);
        const rMin = this.noteToMidi(d.minor);
        const maj = SCALE_INTERVALS.major.map((s) => rMaj + s);
        const min = SCALE_INTERVALS.natural_minor.map((s) => rMin + s);
        maj.forEach((m, i) => this.activeTimers.push(setTimeout(() => this.playNote(m, sd(0.45)), i * sc(290))));
        const offset = maj.length * sc(290) + sc(480);
        min.forEach((m, i) => this.activeTimers.push(setTimeout(() => this.playNote(m, sd(0.45)), offset + i * sc(290))));
        if (onDone) this.activeTimers.push(setTimeout(onDone, offset + min.length * sc(290) + 300));
      } else if (d.type === "intervals") {
        let cur = 0;
        d.pairs.forEach((pair) => {
          this.activeTimers.push(
            setTimeout(() => {
              this.playNote(pair[0], sd(0.45), 0, 0.38);
              this.playNote(pair[1], sd(0.45), sd(0.3), 0.38);
              this.playChord(pair, sd(0.8), sd(0.65), 0.32);
            }, cur)
          );
          cur += sc(1650);
        });
        if (onDone) this.activeTimers.push(setTimeout(onDone, cur + 150));
      } else if (d.type === "chords") {
        let cur = 0;
        d.chords.forEach((ch) => {
          this.activeTimers.push(
            setTimeout(() => {
              this.playChord(ch, sd(1.05), 0, 0.3);
            }, cur)
          );
          cur += sc(1200);
        });
        if (onDone) this.activeTimers.push(setTimeout(onDone, cur + 200));
      } else if (d.type === "counterpoint") {
        this.playCounterpoint(d.upper, d.lower, sc(d.stepMs || 580), null, onDone);
      } else if (d.type === "hemiola") {
        const pattern = [
          { b: "downbeat", n: "G4" }, { b: "beat", n: "B4" }, { b: "beat", n: "D5" },
          { b: "downbeat", n: "G4" }, { b: "beat", n: "B4" }, { b: "beat", n: "D5" },
          { b: "hemiola", n: "C5" }, { b: "division", n: "A4" },
          { b: "hemiola", n: "B4" }, { b: "division", n: "G4" },
          { b: "hemiola", n: "A4" }, { b: "division", n: "F#4" },
          { b: "downbeat", n: "G4" },
        ];
        pattern.forEach((step, idx) => {
          this.activeTimers.push(
            setTimeout(() => {
              this.playClick(step.b);
              this.playNote(step.n, idx === pattern.length - 1 ? sd(1.1) : sd(0.32), 0, step.b === "hemiola" || step.b === "downbeat" ? 0.45 : 0.28);
            }, idx * sc(360))
          );
        });
        if (onDone) this.activeTimers.push(setTimeout(onDone, pattern.length * sc(360) + 500));
      }
    }
  }

  window.MusicAudio = new MusicAudioEngine();
})();
