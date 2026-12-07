/**
 * Interactive Music Theory Labs, Floating Piano Drawer & Chapter Quizzes
 * Tailored directly to The Complete Musician (5th ed.) Chapters 1A, 1B, 1C.
 */
(function () {
  const ENHARMONIC_LABELS = [
    "C", "C♯ / D♭", "D", "D♯ / E♭", "E", "F", "F♯ / G♭", "G", "G♯ / A♭", "A", "A♯ / B♭", "B"
  ];
  const IS_BLACK = [false, true, false, true, false, false, true, false, true, false, true, false];
  const KEY_BINDINGS = {
    a: 0, w: 1, s: 2, e: 3, d: 4, f: 5, t: 6, g: 7, y: 8, h: 9, u: 10, j: 11,
    k: 12, o: 13, l: 14, p: 15, ";": 16, "'": 17
  };

  // Circle of Fifths Data (12 hours clockwise from C)
  const COF_KEYS = [
    { hour: 0, major: "C", minor: "a", sig: "无升降号", sharps: 0, flats: 0, tonicMidi: 60, minorMidi: 57, list: "—" },
    { hour: 1, major: "G", minor: "e", sig: "1 个升号", sharps: 1, flats: 0, tonicMidi: 67, minorMidi: 64, list: "F♯" },
    { hour: 2, major: "D", minor: "b", sig: "2 个升号", sharps: 2, flats: 0, tonicMidi: 62, minorMidi: 59, list: "F♯, C♯" },
    { hour: 3, major: "A", minor: "f♯", sig: "3 个升号", sharps: 3, flats: 0, tonicMidi: 69, minorMidi: 66, list: "F♯, C♯, G♯" },
    { hour: 4, major: "E", minor: "c♯", sig: "4 个升号", sharps: 4, flats: 0, tonicMidi: 64, minorMidi: 61, list: "F♯, C♯, G♯, D♯" },
    { hour: 5, major: "B / C♭", minor: "g♯ / a♭", sig: "5 升 / 7 降", sharps: 5, flats: 7, tonicMidi: 71, minorMidi: 68, list: "F♯, C♯, G♯, D♯, A♯" },
    { hour: 6, major: "F♯ / G♭", minor: "d♯ / e♭", sig: "6 升 / 6 降", sharps: 6, flats: 6, tonicMidi: 66, minorMidi: 63, list: "F♯–E♯ 或 B♭–C♭" },
    { hour: 7, major: "D♭ / C♯", minor: "b♭ / a♯", sig: "5 降 / 7 升", sharps: 7, flats: 5, tonicMidi: 61, minorMidi: 58, list: "B♭, E♭, A♭, D♭, G♭" },
    { hour: 8, major: "A♭", minor: "f", sig: "4 个降号", sharps: 0, flats: 4, tonicMidi: 68, minorMidi: 65, list: "B♭, E♭, A♭, D♭" },
    { hour: 9, major: "E♭", minor: "c", sig: "3 个降号", sharps: 0, flats: 3, tonicMidi: 63, minorMidi: 60, list: "B♭, E♭, A♭" },
    { hour: 10, major: "B♭", minor: "g", sig: "2 个降号", sharps: 0, flats: 2, tonicMidi: 70, minorMidi: 67, list: "B♭, E♭" },
    { hour: 11, major: "F", minor: "d", sig: "1 个降号", sharps: 0, flats: 1, tonicMidi: 65, minorMidi: 62, list: "B♭" },
  ];

  // =========================================================================
  // 1. FLOATING INTERACTIVE PIANO KEYBOARD (WITH BLUETOOTH MIDI + PRACTICE DRILLS)
  // =========================================================================
  const DRILL_INTERVALS = [
    { name: "小二度", semi: 1 }, { name: "大二度", semi: 2 },
    { name: "小三度", semi: 3 }, { name: "大三度", semi: 4 },
    { name: "纯四度", semi: 5 }, { name: "三全音（增四/减五）", semi: 6 },
    { name: "纯五度", semi: 7 }, { name: "小六度", semi: 8 },
    { name: "大六度", semi: 9 }, { name: "小七度", semi: 10 },
    { name: "大七度", semi: 11 }, { name: "纯八度", semi: 12 },
  ];

  const DRILL_CHORDS = [
    { name: "大三和弦", pcs: [0, 4, 7] },
    { name: "小三和弦", pcs: [0, 3, 7] },
    { name: "减三和弦", pcs: [0, 3, 6] },
    { name: "增三和弦", pcs: [0, 4, 8] },
    { name: "大七和弦（MM⁷）", pcs: [0, 4, 7, 11] },
    { name: "属七和弦（Mm⁷）", pcs: [0, 4, 7, 10] },
    { name: "小七和弦（mm⁷）", pcs: [0, 3, 7, 10] },
    { name: "半减七和弦（ø⁷）", pcs: [0, 3, 6, 10] },
    { name: "减七和弦（°⁷）", pcs: [0, 3, 6, 9] },
  ];

  const DRILL_CHROMATIC = [
    { name: "拿波里和弦（N / ♭II，以 C 调计）", rootPc: 0, pcs: [1, 5, 8] },
    { name: "意大利增六和弦（It⁺⁶，以 C 调计）", rootPc: 0, pcs: [8, 0, 6] },
    { name: "法国增六和弦（Fr⁺⁶，以 C 调计）", rootPc: 0, pcs: [8, 0, 2, 6] },
    { name: "德国增六和弦（Ger⁺⁶，以 C 调计）", rootPc: 0, pcs: [8, 0, 3, 6] },
    { name: "共同音减七和弦（ct°⁷，以 C 调计）", rootPc: 0, pcs: [0, 3, 6, 9] },
    { name: "意大利增六和弦（It⁺⁶，以 G 调计）", rootPc: 7, pcs: [3, 7, 1] },
    { name: "法国增六和弦（Fr⁺⁶，以 G 调计）", rootPc: 7, pcs: [3, 7, 9, 1] },
    { name: "德国增六和弦（Ger⁺⁶，以 F 调计）", rootPc: 5, pcs: [1, 5, 8, 11] },
  ];

  // Helper: render crisp SVG Grand Staff for any set of active MIDI note numbers (supports sharp/flat spelling!)
  function renderMiniGrandStaffSVG(midiList, preferFlat = false) {
    const stepMapSharp = [0, 0, 1, 1, 2, 3, 3, 4, 4, 5, 5, 6]; // C, C#, D, D#, E, F, F#, G, G#, A, A#, B
    const stepMapFlat = [0, 1, 1, 2, 2, 3, 4, 4, 5, 5, 6, 6]; // C, Db, D, Eb, E, F, Gb, G, Ab, A, Bb, B
    const isAccMap = [0, 1, 0, 1, 0, 0, 1, 0, 1, 0, 1, 0];
    const stepMap = preferFlat ? stepMapFlat : stepMapSharp;
    const accGlyph = preferFlat ? "♭" : "♯";
    // Treble lines: E4(30), G4(32), B4(34), D5(36), F5(38) -> y = 52 - (diat - 30) * 4
    // Bass lines: G2(18), B2(20), D3(22), F3(24), A3(26) -> y = 104 - (diat - 18) * 4
    const trebleLines = [20, 28, 36, 44, 52];
    const bassLines = [72, 80, 88, 96, 104];
    let linesSvg = "";
    trebleLines.forEach((y) => {
      linesSvg += `<line x1="10" y1="${y}" x2="174" y2="${y}" class="gs-line"/>`;
    });
    bassLines.forEach((y) => {
      linesSvg += `<line x1="10" y1="${y}" x2="174" y2="${y}" class="gs-line"/>`;
    });
    linesSvg += `<line x1="10" y1="20" x2="10" y2="104" class="gs-bar"/>`;

    const uniq = Array.from(new Set(midiList)).sort((a, b) => a - b);
    let notesSvg = "";
    uniq.forEach((m, idx) => {
      const oct = Math.floor(m / 12) - 1;
      const pc = ((m % 12) + 12) % 12;
      const diat = oct * 7 + stepMap[pc]; // C4 = 28
      const hasAcc = isAccMap[pc];
      const inTreble = m >= 60;
      const y = inTreble ? 52 - (diat - 30) * 4 : 104 - (diat - 18) * 4;
      const clampedY = Math.max(8, Math.min(118, y));
      const prevM = idx > 0 ? uniq[idx - 1] : -99;
      const x = m - prevM <= 2 ? 106 : 92;

      if (inTreble && diat <= 28) {
        for (let d = 28; d >= diat; d -= 2) {
          const ly = 52 - (d - 30) * 4;
          notesSvg += `<line x1="${x - 10}" y1="${ly}" x2="${x + 10}" y2="${ly}" class="gs-ledger"/>`;
        }
      } else if (inTreble && diat >= 40) {
        for (let d = 40; d <= diat; d += 2) {
          const ly = 52 - (d - 30) * 4;
          notesSvg += `<line x1="${x - 10}" y1="${ly}" x2="${x + 10}" y2="${ly}" class="gs-ledger"/>`;
        }
      } else if (!inTreble && diat >= 28) {
        for (let d = 28; d <= diat; d += 2) {
          const ly = 104 - (d - 18) * 4;
          notesSvg += `<line x1="${x - 10}" y1="${ly}" x2="${x + 10}" y2="${ly}" class="gs-ledger"/>`;
        }
      } else if (!inTreble && diat <= 16) {
        for (let d = 16; d >= diat; d -= 2) {
          const ly = 104 - (d - 18) * 4;
          notesSvg += `<line x1="${x - 10}" y1="${ly}" x2="${x + 10}" y2="${ly}" class="gs-ledger"/>`;
        }
      }

      if (hasAcc) {
        notesSvg += `<text x="${x - 14}" y="${clampedY + 4}" class="gs-acc">${accGlyph}</text>`;
      }
      notesSvg += `<ellipse cx="${x}" cy="${clampedY}" rx="5.6" ry="4" transform="rotate(-18 ${x} ${clampedY})" class="gs-note"/>`;
    });

    return `
      <svg viewBox="0 0 184 126" class="mini-grand-staff" aria-label="实时动态大谱表">
        ${linesSvg}
        <text x="15" y="49" class="gs-clef treble">𝄞</text>
        <text x="16" y="96" class="gs-clef bass">𝄢</text>
        ${notesSvg}
      </svg>
    `;
  }

  class PianoWidget {
    constructor(containerEl) {
      this.container = containerEl;
      this.baseOctave = 4; // C4..C6
      this.octaves = 2;
      this.showEnharmonics = true;
      this.showStaff = true;
      this.preferFlat = false;
      this.highlighted = new Set();
      this.midiPressed = new Set();
      this.demoLit = new Set();
      this.demoLitTimers = new Map();
      // Practice Room MIDI Drill state
      this.drillMode = "off"; // "off" | "pitch" | "interval" | "chord" | "chromatic"
      this.drillTarget = null;
      this.drillStreak = 0;
      this.drillFeedback = "";
      this.drillFeedbackClass = "";
      this.drillChordBuffer = new Set();
      this.render();
      this.bindKeyboard();
      this.bindMidi();
      this.bindAudioVisualizer();
    }

    updateLiveStaff() {
      const box = this.container.querySelector("#piano-live-staff");
      if (!box) return;
      const active = new Set([...this.midiPressed, ...this.demoLit]);
      box.innerHTML = renderMiniGrandStaffSVG(Array.from(active), this.preferFlat);
    }

    bindAudioVisualizer() {
      if (!window.MusicAudio || !window.MusicAudio.onNoteEvent) return;
      window.MusicAudio.onNoteEvent(({ midi, duration }) => {
        this.demoLit.add(midi);
        const btn = this.container.querySelector(`.piano-key[data-midi="${midi}"]`);
        if (btn) btn.classList.add("demo-lit");
        this.updateLiveStaff();
        clearTimeout(this.demoLitTimers.get(midi));
        const ms = Math.max(220, Math.min(2400, Math.round((duration || 0.6) * 900)));
        this.demoLitTimers.set(
          midi,
          setTimeout(() => {
            this.demoLit.delete(midi);
            const b = this.container.querySelector(`.piano-key[data-midi="${midi}"]`);
            if (b) b.classList.remove("demo-lit");
            this.updateLiveStaff();
          }, ms)
        );
      });
    }

    newDrillQuestion() {
      this.drillFeedback = "";
      this.drillFeedbackClass = "";
      this.drillChordBuffer.clear();
      if (this.drillMode === "pitch") {
        const midi = 48 + Math.floor(Math.random() * 25); // C3..C5
        const preferFlat = Math.random() < 0.45;
        this.drillTarget = {
          type: "pitch",
          midi,
          label: window.MusicAudio.midiToName(midi, preferFlat),
        };
      } else if (this.drillMode === "interval") {
        const root = 57 + Math.floor(Math.random() * 12); // A3..G#4
        const iv = DRILL_INTERVALS[Math.floor(Math.random() * DRILL_INTERVALS.length)];
        this.drillTarget = {
          type: "interval",
          root,
          targetMidi: root + iv.semi,
          rootLabel: window.MusicAudio.midiToName(root),
          ivName: iv.name,
        };
        window.MusicAudio.playNote(root, 0.7, 0, 0.4);
      } else if (this.drillMode === "chord") {
        const rootPc = Math.floor(Math.random() * 12);
        const ch = DRILL_CHORDS[Math.floor(Math.random() * DRILL_CHORDS.length)];
        const rootName = ENHARMONIC_LABELS[rootPc].split(" / ")[0];
        const targetPcs = new Set(ch.pcs.map((p) => (rootPc + p) % 12));
        this.drillTarget = {
          type: "chord",
          rootPc,
          rootName,
          chordName: ch.name,
          pcs: ch.pcs,
          targetPcs,
        };
        window.MusicAudio.playChord(ch.pcs.map((p) => 60 + rootPc + p), 0.9, 0, 0.28);
      } else if (this.drillMode === "chromatic") {
        const ch = DRILL_CHROMATIC[Math.floor(Math.random() * DRILL_CHROMATIC.length)];
        this.drillTarget = {
          type: "chord",
          rootPc: ch.rootPc,
          rootName: "",
          chordName: ch.name,
          pcs: ch.pcs,
          targetPcs: new Set(ch.pcs),
        };
        window.MusicAudio.playChord(ch.pcs.map((p) => 60 + p), 1.0, 0, 0.28);
      } else {
        this.drillTarget = null;
      }
      this.updateDrillBar();
    }

    checkDrillInput(midi, isFromMidi = false) {
      if (this.drillMode === "off" || !this.drillTarget) return;
      if (this.drillTarget.type === "pitch") {
        if (midi === this.drillTarget.midi) {
          this.drillStreak++;
          this.drillFeedback = `✓ 正确！正是 ${this.drillTarget.label}（连对 ${this.drillStreak} 题）`;
          this.drillFeedbackClass = "ok";
          this.updateDrillBar();
          setTimeout(() => this.newDrillQuestion(), 850);
        } else {
          this.drillStreak = 0;
          this.drillFeedback = `✕ 你弹的是 ${window.MusicAudio.midiToName(midi)}，请再试一次`;
          this.drillFeedbackClass = "err";
          this.updateDrillBar();
        }
      } else if (this.drillTarget.type === "interval") {
        if (midi === this.drillTarget.root) return; // Allow user to re-strike reference root
        if (midi === this.drillTarget.targetMidi) {
          this.drillStreak++;
          this.drillFeedback = `✓ 正确！${this.drillTarget.rootLabel} 上方${this.drillTarget.ivName}为 ${window.MusicAudio.midiToName(midi)}（连对 ${this.drillStreak} 题）`;
          this.drillFeedbackClass = "ok";
          this.updateDrillBar();
          setTimeout(() => this.newDrillQuestion(), 1000);
        } else {
          this.drillStreak = 0;
          this.drillFeedback = `✕ 弹成了 ${window.MusicAudio.midiToName(midi)}（相差 ${midi - this.drillTarget.root} 半音），再试一次`;
          this.drillFeedbackClass = "err";
          this.updateDrillBar();
        }
      } else if (this.drillTarget.type === "chord") {
        const pc = ((midi % 12) + 12) % 12;
        if (isFromMidi && this.midiPressed.size >= this.drillTarget.targetPcs.size) {
          const heldPcs = new Set(Array.from(this.midiPressed).map((m) => ((m % 12) + 12) % 12));
          const allMatch =
            heldPcs.size === this.drillTarget.targetPcs.size &&
            Array.from(this.drillTarget.targetPcs).every((p) => heldPcs.has(p));
          if (allMatch) {
            this.drillStreak++;
            this.drillFeedback = `✓ 完美命中 ${this.drillTarget.rootName} ${this.drillTarget.chordName}！（连对 ${this.drillStreak} 题）`;
            this.drillFeedbackClass = "ok";
            this.updateDrillBar();
            setTimeout(() => this.newDrillQuestion(), 1050);
          } else {
            this.drillFeedback = `已按 ${heldPcs.size} 音，继续调整至目标和弦音`;
            this.drillFeedbackClass = "err";
            this.updateDrillBar();
          }
        } else {
          // Sequential / mouse / partial MIDI accumulation
          if (this.drillTarget.targetPcs.has(pc)) {
            this.drillChordBuffer.add(pc);
            if (this.drillChordBuffer.size === this.drillTarget.targetPcs.size) {
              this.drillStreak++;
              this.drillFeedback = `✓ 正确拼出 ${this.drillTarget.rootName} ${this.drillTarget.chordName}！（连对 ${this.drillStreak} 题）`;
              this.drillFeedbackClass = "ok";
              this.updateDrillBar();
              setTimeout(() => this.newDrillQuestion(), 1050);
            } else {
              this.drillFeedback = `✓ 含正确和弦音（已凑齐 ${this.drillChordBuffer.size}/${this.drillTarget.targetPcs.size} 音）`;
              this.drillFeedbackClass = "ok";
              this.updateDrillBar();
            }
          } else {
            this.drillStreak = 0;
            this.drillChordBuffer.clear();
            this.drillFeedback = `✕ ${ENHARMONIC_LABELS[pc]} 不属于 ${this.drillTarget.rootName} ${this.drillTarget.chordName}，已重置`;
            this.drillFeedbackClass = "err";
            this.updateDrillBar();
          }
        }
      }
    }

    updateDrillBar() {
      const bar = this.container.querySelector("#piano-drill-bar");
      if (!bar) return;
      if (this.drillMode === "off" || !this.drillTarget) {
        bar.classList.add("hidden");
        return;
      }
      bar.classList.remove("hidden");
      let prompt = "";
      if (this.drillTarget.type === "pitch") {
        prompt = `【第 1A 章琴房实战】请在键盘（或蓝牙 MIDI 电钢）上弹出指定音高：<strong>${this.drillTarget.label}</strong>`;
      } else if (this.drillTarget.type === "interval") {
        prompt = `【第 1C 章琴房实战】请在 <strong>${this.drillTarget.rootLabel}</strong> 上方弹出：<strong>${this.drillTarget.ivName}</strong>`;
      } else {
        prompt = `【第 3 章琴房实战】请在蓝牙 MIDI 键盘上齐奏（或在屏幕钢琴依次点出）：<strong>${this.drillTarget.rootName} ${this.drillTarget.chordName}</strong>`;
      }
      bar.innerHTML = `
        <div class="drill-prompt">${prompt} <span class="drill-feedback ${this.drillFeedbackClass}">${this.drillFeedback}</span></div>
        <div class="piano-controls">
          ${this.drillTarget.type !== "pitch" ? '<button class="piano-ctrl-btn" id="btn-drill-replay">▶ 重听示范音响</button>' : ""}
          <button class="piano-ctrl-btn" id="btn-drill-skip">换一题</button>
        </div>
      `;
      const replay = bar.querySelector("#btn-drill-replay");
      if (replay) {
        replay.onclick = () => {
          if (this.drillTarget.type === "interval") {
            window.MusicAudio.playNote(this.drillTarget.root, 0.7);
          } else if (this.drillTarget.type === "chord") {
            window.MusicAudio.playChord(this.drillTarget.pcs.map((p) => 60 + this.drillTarget.rootPc + p), 0.9, 0, 0.28);
          }
        };
      }
      bar.querySelector("#btn-drill-skip").onclick = () => this.newDrillQuestion();
    }

    render() {
      const startMidi = (this.baseOctave + 1) * 12;
      const endMidi = startMidi + this.octaves * 12;
      let whiteHtml = "";
      let blackHtml = "";
      let whiteCount = 0;

      for (let m = startMidi; m <= endMidi; m++) {
        if (!IS_BLACK[m % 12]) whiteCount++;
      }
      const whiteWidthPct = 100 / whiteCount;

      let whiteIndex = 0;
      for (let m = startMidi; m <= endMidi; m++) {
        const pc = m % 12;
        const oct = Math.floor(m / 12) - 1;
        const isHl = this.highlighted.has(m);
        const isMidi = this.midiPressed.has(m);
        if (!IS_BLACK[pc]) {
          const label = `${ENHARMONIC_LABELS[pc]}${oct}`;
          const isMidC = m === 60 ? " is-middle-c" : "";
          whiteHtml += `<button class="piano-key white-key${isMidC}${isHl ? " highlighted" : ""}${isMidi ? " midi-pressed" : ""}" data-midi="${m}" style="width:${whiteWidthPct}%">
            <span class="key-label">${label}</span>
          </button>`;
          whiteIndex++;
        } else {
          const leftPct = (whiteIndex - 0.34) * whiteWidthPct;
          const bLabel = this.showEnharmonics ? ENHARMONIC_LABELS[pc].replace(" / ", "<br/>") : ENHARMONIC_LABELS[pc].split(" / ")[0];
          blackHtml += `<button class="piano-key black-key${isHl ? " highlighted" : ""}${isMidi ? " midi-pressed" : ""}" data-midi="${m}" style="left:${leftPct}%;width:${whiteWidthPct * 0.66}%">
            <span class="key-label">${bLabel}</span>
          </button>`;
        }
      }

      this.container.innerHTML = `
        <div class="piano-toolbar">
          <div class="piano-readout">
            <span class="piano-badge">仿真钢琴 · MIDI 联动</span>
            <span id="piano-live-note">点击琴键、按 A–L 键，或连接蓝牙 MIDI 电钢实时演奏</span>
          </div>
          <div class="piano-controls">
            <select id="piano-drill-select" class="piano-ctrl-btn" title="琴房实战跟弹模式">
              <option value="off" ${this.drillMode === "off" ? "selected" : ""}>琴房实战：关闭</option>
              <option value="pitch" ${this.drillMode === "pitch" ? "selected" : ""}>🎯 1A 找音高八度</option>
              <option value="interval" ${this.drillMode === "interval" ? "selected" : ""}>🎯 1C 弹指定音程</option>
              <option value="chord" ${this.drillMode === "chord" ? "selected" : ""}>🎯 3 弹指定三/七和弦</option>
              <option value="chromatic" ${this.drillMode === "chromatic" ? "selected" : ""}>🎯 23/24 弹拿波里与增六</option>
            </select>
            <button class="piano-ctrl-btn ${this.showStaff ? "active" : ""}" data-act="toggle-staff" title="展开/收起实时动态五线谱">🎼 大谱表</button>
            <button class="piano-ctrl-btn ${this.preferFlat ? "active" : ""}" data-act="toggle-acc" title="切换大谱表黑键记谱偏好（升号♯ / 降号♭）">${this.preferFlat ? "♭ 降号记谱" : "♯ 升号记谱"}</button>
            <button class="piano-ctrl-btn" data-act="oct-down" title="降低八度">◀ 降八度</button>
            <span class="piano-oct-label">C${this.baseOctave}–C${this.baseOctave + this.octaves}</span>
            <button class="piano-ctrl-btn" data-act="oct-up" title="升高八度">升八度 ▶</button>
            <button class="piano-ctrl-btn" data-act="clear-hl">清除高亮</button>
          </div>
        </div>
        <div id="piano-drill-bar" class="piano-drill-bar hidden"></div>
        <div class="piano-stage-flex">
          <div id="piano-live-staff" class="piano-live-staff ${this.showStaff ? "" : "hidden"}">${renderMiniGrandStaffSVG(Array.from(this.midiPressed), this.preferFlat)}</div>
          <div class="piano-keys-stage">
            <div class="white-keys-row">${whiteHtml}</div>
            <div class="black-keys-layer">${blackHtml}</div>
          </div>
        </div>
      `;

      this.container.querySelectorAll(".piano-key").forEach((btn) => {
        btn.addEventListener("pointerdown", (e) => {
          e.preventDefault();
          const midi = parseInt(btn.dataset.midi, 10);
          this.triggerKey(midi, btn);
        });
      });

      this.container.querySelector("#piano-drill-select").onchange = (e) => {
        this.drillMode = e.target.value;
        this.drillStreak = 0;
        this.newDrillQuestion();
      };
      this.container.querySelector('[data-act="oct-down"]').onclick = () => {
        if (this.baseOctave > 1) {
          this.baseOctave--;
          this.render();
        }
      };
      this.container.querySelector('[data-act="oct-up"]').onclick = () => {
        if (this.baseOctave < 5) {
          this.baseOctave++;
          this.render();
        }
      };
      this.container.querySelector('[data-act="toggle-staff"]').onclick = () => {
        this.showStaff = !this.showStaff;
        this.render();
      };
      this.container.querySelector('[data-act="toggle-acc"]').onclick = () => {
        this.preferFlat = !this.preferFlat;
        this.render();
      };
      this.container.querySelector('[data-act="clear-hl"]').onclick = () => {
        this.highlighted.clear();
        this.render();
      };
      this.updateDrillBar();
    }

    triggerKey(midi, btnEl) {
      window.MusicAudio.playNote(midi, 1.0, 0, 0.45);
      const pc = ((midi % 12) + 12) % 12;
      const oct = Math.floor(midi / 12) - 1;
      const freq = window.MusicAudio.midiToFreq(midi).toFixed(1);
      const el = this.container.querySelector("#piano-live-note");
      if (el) {
        el.innerHTML = `<strong>${ENHARMONIC_LABELS[pc]}<sup>${oct}</sup></strong> · 频率 ${freq} Hz · 音级类 ${pc}`;
      }
      const target = btnEl || this.container.querySelector(`.piano-key[data-midi="${midi}"]`);
      if (target) {
        target.classList.add("active");
        setTimeout(() => target.classList.remove("active"), 260);
      }
      this.checkDrillInput(midi);
      if (window.LaitzApp && window.LaitzApp.onPianoInput) {
        window.LaitzApp.onPianoInput(midi, false, this.midiPressed);
      }
    }

    highlightMidis(midis) {
      this.highlighted = new Set(midis);
      this.render();
    }

    bindMidi() {
      if (!window.MidiEngine) return;
      window.MidiEngine.on("noteOn", ({ midi }) => {
        this.midiPressed.add(midi);
        const startMidi = (this.baseOctave + 1) * 12;
        const endMidi = startMidi + this.octaves * 12;
        if (midi < startMidi || midi > endMidi) {
          const newOct = Math.max(1, Math.min(5, Math.floor(midi / 12) - 2));
          if (newOct !== this.baseOctave) {
            this.baseOctave = newOct;
            this.render();
          }
        }
        const btn = this.container.querySelector(`.piano-key[data-midi="${midi}"]`);
        if (btn) btn.classList.add("midi-pressed");
        this.updateLiveStaff();
        this.checkDrillInput(midi, true);
        if (window.LaitzApp && window.LaitzApp.onPianoInput) {
          window.LaitzApp.onPianoInput(midi, true, this.midiPressed);
        }
      });

      window.MidiEngine.on("noteOff", ({ midi }) => {
        this.midiPressed.delete(midi);
        const btn = this.container.querySelector(`.piano-key[data-midi="${midi}"]`);
        if (btn) btn.classList.remove("midi-pressed");
        this.updateLiveStaff();
      });

      window.MidiEngine.on("analysis", (info) => {
        const el = this.container.querySelector("#piano-live-note");
        if (el && info) {
          el.innerHTML = info.html;
        }
      });
    }

    bindKeyboard() {
      window.addEventListener("keydown", (e) => {
        if (e.repeat) return;
        const tag = (e.target && e.target.tagName) || "";
        if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
        const drawer = document.getElementById("piano-drawer");
        if (!drawer || !drawer.classList.contains("open")) return;
        const k = e.key.toLowerCase();
        if (k in KEY_BINDINGS) {
          const midi = (this.baseOctave + 1) * 12 + KEY_BINDINGS[k];
          this.triggerKey(midi);
        }
      });
    }
  }

  // =========================================================================
  // 2. CHAPTER 1A LAB: CIRCLE OF FIFTHS & SCALE EXPLORER
  // =========================================================================
  function mountLab1A(container) {
    let selectedHour = 0;

    function buildSvg() {
      const cx = 175, cy = 175, rOuter = 136, rInner = 86;
      let items = "";
      COF_KEYS.forEach((k, i) => {
        const angle = (i * 30 - 90) * (Math.PI / 180);
        const ox = cx + rOuter * Math.cos(angle);
        const oy = cy + rOuter * Math.sin(angle);
        const ix = cx + rInner * Math.cos(angle);
        const iy = cy + rInner * Math.sin(angle);
        const sel = i === selectedHour;
        items += `
          <g class="cof-node ${sel ? "selected" : ""}" data-hour="${i}">
            <line x1="${cx}" y1="${cy}" x2="${ox}" y2="${oy}" class="cof-spoke"/>
            <circle cx="${ox}" cy="${oy}" r="24" class="cof-outer-dot"/>
            <text x="${ox}" y="${oy + 4}" text-anchor="middle" class="cof-major-txt">${k.major}</text>
            <circle cx="${ix}" cy="${iy}" r="18" class="cof-inner-dot"/>
            <text x="${ix}" y="${iy + 4}" text-anchor="middle" class="cof-minor-txt">${k.minor}</text>
          </g>
        `;
      });
      return `<svg viewBox="0 0 350 350" class="cof-svg" role="img" aria-label="交互式五度循环圈">
        <circle cx="${cx}" cy="${cy}" r="${rOuter}" class="cof-ring"/>
        <circle cx="${cx}" cy="${cy}" r="${rInner}" class="cof-ring inner"/>
        ${items}
        <circle cx="${cx}" cy="${cy}" r="36" class="cof-center"/>
        <text x="${cx}" y="${cy - 4}" text-anchor="middle" class="cof-center-title">五度圈</text>
        <text x="${cx}" y="${cy + 14}" text-anchor="middle" class="cof-center-sub">点击调名试听</text>
      </svg>`;
    }

    const DEGREE_NAMES_MAJ = ["^1 主音", "^2 上主音", "^3 中音", "^4 下属音", "^5 属音", "^6 下中音", "^7 导音", "^1 主音"];
    const DEGREE_NAMES_MIN = ["^1 主音", "^2 上主音", "^3 中音", "^4 下属音", "^5 属音", "^6 下中音", "^7 下主音/导音", "^1 主音"];

    function render() {
      const k = COF_KEYS[selectedHour];
      const preferFlat = k.flats > 0 && k.sharps === 0;
      const majNotes = [0, 2, 4, 5, 7, 9, 11, 12].map((s) => window.MusicAudio.midiToName(k.tonicMidi + s, preferFlat));
      const minNotes = [0, 2, 3, 5, 7, 8, 10, 12].map((s) => window.MusicAudio.midiToName(k.minorMidi + s, preferFlat));

      container.innerHTML = `
        <div class="lab-card">
          <div class="lab-header">
            <div>
              <span class="lab-badge">第 1A 章 交互实验室</span>
              <h3>五度循环圈（Circle of Fifths）与大小调音阶听觉器</h3>
              <p class="lab-desc">点击圆环任意大调（外圈）或关系小调（内圈），即时查看调号升降记号、音级名称，并实时试听大调及三种小调音阶。</p>
            </div>
          </div>
          <div class="lab-1a-grid">
            <div class="cof-wrap">${buildSvg()}</div>
            <div class="cof-info">
              <div class="cof-summary-box">
                <div class="cof-key-headline">${k.major} 大调 <span class="cof-rel-sep">↔ 关系小调</span> ${k.minor} 小调</div>
                <div class="cof-meta-row"><span><strong>调号：</strong>${k.sig}</span><span><strong>升降音顺次：</strong>${k.list}</span></div>
                <div class="cof-meta-row"><span><strong>同主音小调：</strong>${k.major.split(" / ")[0].toLowerCase()} 小调</span><span><strong>顺时针 +5° / 逆时针 −5°</strong></span></div>
              </div>
              <div class="scale-btn-group">
                <button class="lab-btn primary" data-play="major">▶ 试听 ${k.major} 大调音阶</button>
                <button class="lab-btn" data-play="natural_minor">▶ 试听 ${k.minor} 自然小调</button>
                <button class="lab-btn" data-play="harmonic_minor">▶ 试听 ${k.minor} 和声小调（升 ^7）</button>
                <button class="lab-btn" data-play="melodic_minor">▶ 试听 ${k.minor} 旋律小调（上下行）</button>
                <button class="lab-btn ghost" data-play="parallel">▶ 对比同主音大/小调</button>
              </div>
              <div class="degree-strip" id="lab-1a-degrees">
                ${majNotes.map((n, idx) => `<div class="deg-pill" data-deg="${idx}"><span class="deg-note">${n}</span><span class="deg-name">${DEGREE_NAMES_MAJ[idx]}</span></div>`).join("")}
              </div>
            </div>
          </div>
        </div>
      `;

      container.querySelectorAll(".cof-node").forEach((g) => {
        g.addEventListener("click", () => {
          selectedHour = parseInt(g.dataset.hour, 10);
          render();
          window.MusicAudio.playNote(COF_KEYS[selectedHour].tonicMidi, 0.7);
        });
      });

      const strip = container.querySelector("#lab-1a-degrees");
      const updateStrip = (midis, isMinor) => {
        const names = isMinor ? DEGREE_NAMES_MIN : DEGREE_NAMES_MAJ;
        strip.innerHTML = midis
          .slice(0, 8)
          .map((m, idx) => `<div class="deg-pill" data-deg="${idx}"><span class="deg-note">${window.MusicAudio.midiToName(m, preferFlat)}</span><span class="deg-name">${names[idx] || ""}</span></div>`)
          .join("");
      };

      const highlightStep = (idx) => {
        strip.querySelectorAll(".deg-pill").forEach((el, i) => {
          el.classList.toggle("active", i === (idx < 8 ? idx : 14 - idx));
        });
      };

      container.querySelectorAll("[data-play]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const mode = btn.dataset.play;
          if (mode === "major") {
            const midis = window.MusicAudio.playScale(k.tonicMidi, "major", highlightStep);
            updateStrip(midis, false);
            if (window.LaitzApp && window.LaitzApp.piano) window.LaitzApp.piano.highlightMidis(midis);
          } else if (mode === "parallel") {
            const majM = [0, 2, 4, 5, 7, 9, 11, 12].map((s) => k.tonicMidi + s);
            const minM = [0, 2, 3, 5, 7, 8, 10, 12].map((s) => k.tonicMidi + s);
            updateStrip(majM, false);
            window.MusicAudio.playSequence(majM.concat(minM), 280, 0.45, (idx) => {
              if (idx === 8) updateStrip(minM, true);
              highlightStep(idx % 8);
            });
          } else {
            const midis = window.MusicAudio.playScale(k.minorMidi, mode, highlightStep);
            updateStrip(midis, true);
            if (window.LaitzApp && window.LaitzApp.piano) window.LaitzApp.piano.highlightMidis(midis);
          }
        });
      });
    }
    render();
  }

  // =========================================================================
  // 3. CHAPTER 1B LAB: METRICAL DOT DIAGRAM & HEMIOLA LAB
  // =========================================================================
  const METER_PRESETS = [
    { id: "2/4", name: "2/4 单二拍子", type: "单拍子·二拍子", divisions: 4, beats: [0, 2], downbeats: [0], hemiola: [] },
    { id: "3/4", name: "3/4 单三拍子", type: "单拍子·三拍子", divisions: 6, beats: [0, 2, 4], downbeats: [0], hemiola: [] },
    { id: "4/4", name: "4/4 单四拍子", type: "单拍子·四拍子", divisions: 8, beats: [0, 2, 4, 6], downbeats: [0], subdown: [4], hemiola: [] },
    { id: "6/8", name: "6/8 复二拍子", type: "复拍子·二拍子", divisions: 6, beats: [0, 3], downbeats: [0], hemiola: [] },
    { id: "9/8", name: "9/8 复三拍子", type: "复拍子·三拍子", divisions: 9, beats: [0, 3, 6], downbeats: [0], hemiola: [] },
    { id: "5/8a", name: "5/8 不对称拍 (3+2)", type: "不对称拍子（混合拍子）", divisions: 5, beats: [0, 3], downbeats: [0], hemiola: [] },
    { id: "5/8b", name: "5/8 不对称拍 (2+3)", type: "不对称拍子（混合拍子）", divisions: 5, beats: [0, 2], downbeats: [0], hemiola: [] },
    { id: "7/8", name: "7/8 不对称拍 (2+2+3)", type: "不对称拍子（混合拍子）", divisions: 7, beats: [0, 2, 4], downbeats: [0], hemiola: [] },
    { id: "hemiola", name: "赫米奥拉 (2×3/4 vs 3×2/4)", type: "三二交错节奏演示", divisions: 6, beats: [0, 2, 4], downbeats: [0, 3], hemiola: [0, 2, 4] },
  ];

  function mountLab1B(container) {
    let presetIdx = 0;
    let bpm = 108;
    let playing = false;
    let step = 0;
    let playDiv = true, playBeat = true, playGroup = true;

    function stop() {
      playing = false;
      window.MusicAudio.stopAll();
      const btn = container.querySelector("#btn-meter-toggle");
      if (btn) btn.textContent = "▶ 播放节拍点阵";
      container.querySelectorAll(".dot-col.active").forEach((c) => c.classList.remove("active"));
    }

    function render() {
      stop();
      const p = METER_PRESETS[presetIdx];
      let colsHtml = "";
      for (let i = 0; i < p.divisions; i++) {
        const isBeat = p.beats.includes(i);
        const isDown = p.downbeats.includes(i);
        const isSub = (p.subdown || []).includes(i);
        const isHem = (p.hemiola || []).includes(i);
        colsHtml += `
          <div class="dot-col" data-step="${i}">
            <div class="dot-cell">${isHem ? '<span class="dot hem-dot" title="赫米奥拉重音"></span>' : '<span class="dot div-dot"></span>'}</div>
            <div class="dot-cell">${isBeat ? '<span class="dot beat-dot"></span>' : ""}</div>
            <div class="dot-cell">${isDown ? '<span class="dot down-dot"></span>' : isSub ? '<span class="dot sub-dot"></span>' : ""}</div>
            <div class="dot-num">${i + 1}</div>
          </div>
        `;
      }

      container.innerHTML = `
        <div class="lab-card">
          <div class="lab-header">
            <div>
              <span class="lab-badge">第 1B 章 交互实验室</span>
              <h3>节拍点阵图（Dot Diagram）、不对称拍子与赫米奥拉模拟器</h3>
              <p class="lab-desc">自由切换单拍子、复拍子、不对称拍子（5/8、7/8）与赫米奥拉节奏，开关各拍点层以亲耳体会不同重音层级的叠加。</p>
            </div>
          </div>
          <div class="meter-preset-bar">
            ${METER_PRESETS.map((pr, idx) => `<button class="preset-pill ${idx === presetIdx ? "active" : ""}" data-pidx="${idx}">${pr.name}</button>`).join("")}
          </div>
          <div class="meter-stage">
            <div class="dot-labels">
              <div>拍分割层（Division）</div>
              <div>拍层（Beat）</div>
              <div>拍群层（Beat Grouping）</div>
              <div class="dot-num-label">拍点序号</div>
            </div>
            <div class="dot-grid">${colsHtml}</div>
          </div>
          <div class="meter-controls">
            <button id="btn-meter-toggle" class="lab-btn primary">▶ 播放节拍点阵</button>
            <label class="bpm-control">速度：<strong id="bpm-val">${bpm}</strong> BPM <input type="range" id="bpm-slider" min="60" max="168" value="${bpm}"/></label>
            <div class="layer-toggles">
              <label><input type="checkbox" id="chk-div" ${playDiv ? "checked" : ""}/> 拍分割</label>
              <label><input type="checkbox" id="chk-beat" ${playBeat ? "checked" : ""}/> 拍层</label>
              <label><input type="checkbox" id="chk-grp" ${playGroup ? "checked" : ""}/> 强拍/拍群</label>
            </div>
          </div>
        </div>
      `;

      container.querySelectorAll(".preset-pill").forEach((b) => {
        b.addEventListener("click", () => {
          presetIdx = parseInt(b.dataset.pidx, 10);
          render();
        });
      });

      container.querySelector("#bpm-slider").addEventListener("input", (e) => {
        bpm = parseInt(e.target.value, 10);
        container.querySelector("#bpm-val").textContent = bpm;
        if (playing) startLoop();
      });
      container.querySelector("#chk-div").onchange = (e) => (playDiv = e.target.checked);
      container.querySelector("#chk-beat").onchange = (e) => (playBeat = e.target.checked);
      container.querySelector("#chk-grp").onchange = (e) => (playGroup = e.target.checked);

      const startLoop = () => {
        window.MusicAudio.stopAll();
        playing = true;
        step = 0;
        const pCur = METER_PRESETS[presetIdx];
        const btn = container.querySelector("#btn-meter-toggle");
        if (btn) btn.textContent = "⏹ 停止节拍";
        const intervalMs = Math.round((60000 / bpm) / 2);

        const tick = () => {
          const cols = container.querySelectorAll(".dot-col");
          cols.forEach((c, i) => c.classList.toggle("active", i === step));
          const isDown = pCur.downbeats.includes(step);
          const isBeat = pCur.beats.includes(step);
          const isHem = (pCur.hemiola || []).includes(step);

          if (pCur.id === "hemiola") {
            if (isDown && playGroup) window.MusicAudio.playClick("downbeat");
            if (isHem && playBeat) window.MusicAudio.playClick("hemiola");
            else if (playDiv) window.MusicAudio.playClick("division");
          } else {
            if (isDown && playGroup) window.MusicAudio.playClick("downbeat");
            else if (isBeat && playBeat) window.MusicAudio.playClick("beat");
            else if (playDiv) window.MusicAudio.playClick("division");
          }
          step = (step + 1) % pCur.divisions;
        };
        tick();
        window.MusicAudio.rhythmTimer = setInterval(tick, intervalMs);
      };

      container.querySelector("#btn-meter-toggle").addEventListener("click", () => {
        if (playing) stop();
        else startLoop();
      });
    }

    render();
  }

  // =========================================================================
  // 4. CHAPTER 1C LAB: INTERVAL GAME BOARD & TRANSPOSING INSTRUMENT CONVERTER
  // =========================================================================
  const INTERVAL_CATALOG = [
    { semi: 0, generic: 1, quality: "纯一度（同度）", code: "P1", cons: "完全协和音程", inv: "纯八度（P8）", board: "P", pos: 1 },
    { semi: 1, generic: 2, quality: "小二度", code: "m2", cons: "不协和音程", inv: "大七度（M7）", board: "M", pos: 1 },
    { semi: 2, generic: 2, quality: "大二度", code: "M2", cons: "不协和音程", inv: "小七度（m7）", board: "M", pos: 2 },
    { semi: 3, generic: 3, quality: "小三度", code: "m3", cons: "不完全协和音程", inv: "大六度（M6）", board: "M", pos: 1 },
    { semi: 4, generic: 3, quality: "大三度", code: "M3", cons: "不完全协和音程", inv: "小六度（m6）", board: "M", pos: 2 },
    { semi: 5, generic: 4, quality: "纯四度", code: "P4", cons: "不协和音程（对位语境）", inv: "纯五度（P5）", board: "P", pos: 1 },
    { semi: 6, generic: 4, quality: "增四度 / 减五度（三全音）", code: "A4 / d5", cons: "不协和音程（三全音）", inv: "减五度 / 增四度（d5 / A4）", board: "P", pos: 2 },
    { semi: 7, generic: 5, quality: "纯五度", code: "P5", cons: "完全协和音程", inv: "纯四度（P4）", board: "P", pos: 1 },
    { semi: 8, generic: 6, quality: "小六度", code: "m6", cons: "不完全协和音程", inv: "大三度（M3）", board: "M", pos: 1 },
    { semi: 9, generic: 6, quality: "大六度", code: "M6", cons: "不完全协和音程", inv: "小三度（m3）", board: "M", pos: 2 },
    { semi: 10, generic: 7, quality: "小七度", code: "m7", cons: "不协和音程", inv: "大二度（M2）", board: "M", pos: 1 },
    { semi: 11, generic: 7, quality: "大七度", code: "M7", cons: "不协和音程", inv: "小二度（m2）", board: "M", pos: 2 },
    { semi: 12, generic: 8, quality: "纯八度", code: "P8", cons: "完全协和音程", inv: "纯一度（P1）", board: "P", pos: 1 },
  ];

  const TRANSPOSERS = [
    { name: "F 调圆号（Horn in F）", shift: -7, desc: "实音比记谱低纯五度（−7 半音）；记谱需比实音高纯五度" },
    { name: "B♭ 调单簧管（Clarinet in B♭）", shift: -2, desc: "实音比记谱低大二度（−2 半音）；记谱需比实音高大二度" },
    { name: "B♭ 调小号（Trumpet in B♭）", shift: -2, desc: "实音比记谱低大二度（−2 半音）；记谱需比实音高大二度" },
    { name: "E♭ 调中音萨克斯管（Alto Sax in E♭）", shift: -9, desc: "实音比记谱低大六度（−9 半音）；记谱需比实音高大六度" },
    { name: "A 调单簧管（Clarinet in A）", shift: -3, desc: "实音比记谱低小三度（−3 半音）；记谱需比实音高小三度" },
  ];

  function mountLab1C(container) {
    let rootMidi = 60; // C4
    let semiDiff = 7;  // P5
    let instIdx = 0;
    let writtenMidi = 60;

    function render() {
      const info = INTERVAL_CATALOG[semiDiff];
      const n1 = window.MusicAudio.midiToName(rootMidi);
      const n2 = window.MusicAudio.midiToName(rootMidi + semiDiff);
      const c1 = IS_BLACK[rootMidi % 12] ? "黑键" : "白键";
      const c2 = IS_BLACK[(rootMidi + semiDiff) % 12] ? "黑键" : "白键";

      const boardCells = info.board === "P"
        ? ["减（d）", "纯（P）", "增（A）"]
        : ["减（d）", "小（m）", "大（M）", "增（A）"];

      const inst = TRANSPOSERS[instIdx];
      const soundMidi = writtenMidi + inst.shift;

      container.innerHTML = `
        <div class="lab-card">
          <div class="lab-header">
            <div>
              <span class="lab-badge">第 1C 章 交互实验室</span>
              <h3>音程棋盘格、转位与移调乐器实验室</h3>
              <p class="lab-desc">任选起始音与音程半音数，即时聆听旋律与和声音程、查看棋盘格位置、转位对称（级数和=9，半音和=12）及键盘黑白键配色；下方内置移调乐器实时换算器。</p>
            </div>
          </div>

          <div class="lab-1c-grid">
            <div class="interval-panel">
              <h4>① 音程构造、棋盘格与转位分析</h4>
              <div class="interval-selectors">
                <label>下方音：
                  <select id="int-root">
                    ${Array.from({ length: 13 }, (_, i) => {
                      const m = 60 + i;
                      return `<option value="${m}" ${m === rootMidi ? "selected" : ""}>${window.MusicAudio.midiToName(m)}</option>`;
                    }).join("")}
                  </select>
                </label>
                <label>目标音程：
                  <select id="int-semi">
                    ${INTERVAL_CATALOG.map((it) => `<option value="${it.semi}" ${it.semi === semiDiff ? "selected" : ""}>${it.quality}（${it.code}，${it.semi} 半音）</option>`).join("")}
                  </select>
                </label>
              </div>
              <div class="interval-result-box">
                <div class="int-big">${n1} → ${n2} ：<strong>${info.quality}</strong> <span class="int-code">${info.code}</span></div>
                <div class="int-meta">
                  <span><strong>半音数：</strong>${info.semi}</span>
                  <span><strong>协和分类：</strong>${info.cons}</span>
                  <span><strong>键盘拓扑：</strong>${c1} + ${c2}</span>
                  <span><strong>转位音程：</strong>${info.inv}（半音互补：${info.semi} + ${12 - info.semi} = 12）</span>
                </div>
                <div class="gameboard-row">
                  <span class="gb-label">棋盘格位置：</span>
                  ${boardCells.map((lbl, idx) => `<span class="gb-cell ${idx === info.pos ? "active" : ""}">${lbl}</span>`).join('<span class="gb-arrow">⇄</span>')}
                </div>
              </div>
              <div class="scale-btn-group">
                <button class="lab-btn primary" id="btn-int-both">▶ 试听（旋律 + 和声）</button>
                <button class="lab-btn" id="btn-int-mel">▶ 仅旋律音程</button>
                <button class="lab-btn" id="btn-int-harm">▶ 仅和声音程</button>
                <button class="lab-btn ghost" id="btn-int-inv">▶ 试听其转位（${n2} → ${window.MusicAudio.midiToName(rootMidi + 12)}）</button>
              </div>
            </div>

            <div class="transposer-panel">
              <h4>② 移调乐器换算器（Transposing Instruments）</h4>
              <div class="interval-selectors">
                <label>乐器：
                  <select id="tr-inst">
                    ${TRANSPOSERS.map((t, i) => `<option value="${i}" ${i === instIdx ? "selected" : ""}>${t.name}</option>`).join("")}
                  </select>
                </label>
                <label>记谱音高：
                  <select id="tr-note">
                    ${Array.from({ length: 13 }, (_, i) => {
                      const m = 60 + i;
                      return `<option value="${m}" ${m === writtenMidi ? "selected" : ""}>${window.MusicAudio.midiToName(m)}</option>`;
                    }).join("")}
                  </select>
                </label>
              </div>
              <div class="transposer-readout">
                <div class="tr-pair">
                  <div class="tr-box"><span class="tr-lbl">乐谱记写音高</span><strong>${window.MusicAudio.midiToName(writtenMidi)}</strong></div>
                  <div class="tr-arrow">⇒</div>
                  <div class="tr-box accent"><span class="tr-lbl">实际发音音高</span><strong>${window.MusicAudio.midiToName(soundMidi, true)}</strong></div>
                </div>
                <p class="tr-desc">${inst.desc}</p>
                <button class="lab-btn primary" id="btn-tr-play">▶ 对比试听：记谱音 → 实际发音</button>
              </div>
            </div>
          </div>
        </div>
      `;

      container.querySelector("#int-root").onchange = (e) => { rootMidi = parseInt(e.target.value, 10); render(); };
      container.querySelector("#int-semi").onchange = (e) => { semiDiff = parseInt(e.target.value, 10); render(); };
      container.querySelector("#btn-int-both").onclick = () => {
        window.MusicAudio.playInterval(rootMidi, rootMidi + semiDiff, "both");
        if (window.LaitzApp && window.LaitzApp.piano) window.LaitzApp.piano.highlightMidis([rootMidi, rootMidi + semiDiff]);
      };
      container.querySelector("#btn-int-mel").onclick = () => window.MusicAudio.playInterval(rootMidi, rootMidi + semiDiff, "melodic");
      container.querySelector("#btn-int-harm").onclick = () => window.MusicAudio.playInterval(rootMidi, rootMidi + semiDiff, "harmonic");
      container.querySelector("#btn-int-inv").onclick = () => {
        window.MusicAudio.playInterval(rootMidi + semiDiff, rootMidi + 12, "both");
      };

      container.querySelector("#tr-inst").onchange = (e) => { instIdx = parseInt(e.target.value, 10); render(); };
      container.querySelector("#tr-note").onchange = (e) => { writtenMidi = parseInt(e.target.value, 10); render(); };
      container.querySelector("#btn-tr-play").onclick = () => {
        window.MusicAudio.playSequence([writtenMidi, soundMidi], 520, 0.75);
      };
    }

    render();
  }

  // =========================================================================
  // 4B. CHAPTER 2 LAB: CONTRAPUNTAL MOTIONS & SPECIES COUNTERPOINT COMPARATOR
  // =========================================================================
  const CP_DEMOS = [
    {
      id: "contrary",
      name: "反向进行（Contrary）",
      badge: "最优先推荐",
      desc: "两声部朝相反方向移动（一升一降），最能保持声部独立性，也是进入纯五度、纯八度最安全的方式。",
      upper: [["E5", 1], ["D5", 1], ["C5", 2]],
      lower: [["C4", 1], ["D4", 1], ["E4", 2]],
      intervals: "大十度 → 纯八度 → 小六度（声部交换）",
    },
    {
      id: "oblique",
      name: "斜向进行（Oblique）",
      badge: "推荐",
      desc: "一声部保持不动（同音反复或延留），另一声部上行或下行，在稳固与流动之间取得平衡。",
      upper: [["G4", 1], ["A4", 1], ["B4", 1], ["C5", 2]],
      lower: [["C4", 2], ["C4", 1], ["C4", 2]],
      intervals: "纯五度 → 大六度 → 大七度 → 纯八度",
    },
    {
      id: "similar",
      name: "同向进行（Similar）",
      badge: "慎入纯五/八度",
      desc: "两声部同升或同降但音程幅度不同。严禁在上方声部跳进时以同向进入纯五度或纯八度（否则形成隐伏五/八度）。",
      upper: [["E5", 1], ["C5", 1], ["B4", 1], ["C5", 2]],
      lower: [["C4", 1], ["A3", 1], ["G3", 1], ["C4", 2]],
      intervals: "大十度 → 小十度 → 大十度 → 纯八度（反向收束）",
    },
    {
      id: "parallel_good",
      name: "平行三/六度（Parallel 3/6）",
      badge: "允许（至多连续3个）",
      desc: "两声部同方向移动相同度数。平行三度与平行六度音响甜美流畅，但连续超过三个会削弱声部独立性。",
      upper: [["E4", 1], ["F4", 1], ["G4", 1], ["A4", 1], ["G4", 2]],
      lower: [["C4", 1], ["D4", 1], ["E4", 1], ["F4", 1], ["E4", 2]],
      intervals: "3° → 3° → 3° → 3° → 3°（不完全协和）",
    },
    {
      id: "parallel_bad",
      name: "禁忌：平行五/八度（Parallel 5/8）",
      badge: "严禁！",
      desc: "连续的纯五度或纯八度会使两声部在听觉上融合为单一线条，彻底丧失复调独立性——试听体会其“空洞融合感”。",
      upper: [["G4", 1], ["A4", 1], ["B4", 1], ["C5", 2]],
      lower: [["C4", 1], ["D4", 1], ["E4", 1], ["F4", 2]],
      intervals: "P5 → P5 → P5 → P5（严重声部融合错误）",
    },
    {
      id: "species1",
      name: "第一类对位 1:1（First Species）",
      badge: "全协和骨架",
      desc: "一音对一音，所有纵向音程均为协和音程（3、5、6、8），以反向与不完全协和为主，终止处由 6° 反向级进至 8°。",
      upper: [["C5", 1], ["B4", 1], ["A4", 1], ["G4", 1], ["A4", 1], ["B4", 1], ["C5", 2]],
      lower: [["C4", 1], ["D4", 1], ["F4", 1], ["E4", 1], ["F4", 1], ["D4", 1], ["C4", 2]],
      intervals: "8° → 6° → 3° → 3° → 3° → 6° → 8°",
    },
    {
      id: "species2",
      name: "第二类对位 2:1（含弱拍经过音）",
      badge: "引入不协和音",
      desc: "二音对一音：强拍必须协和，弱拍可引入级进连接两协和音的经过音（passing tone），赋予旋律奔流般的张力。",
      upper: [["E5", 1], ["F5", 1], ["G5", 1], ["F5", 1], ["E5", 1], ["D5", 1], ["C5", 1], ["B4", 1], ["C5", 2]],
      lower: [["C4", 2], ["E4", 2], ["G4", 2], ["D4", 2], ["C4", 2]],
      intervals: "强拍：10° / 10° / 6° / 7(弱) / 6° → 8°",
    },
  ];

  function mountLab2(container) {
    let activeIdx = 0;

    function render() {
      const d = CP_DEMOS[activeIdx];
      const uStr = d.upper.map((x) => x[0]).join(" → ");
      const lStr = d.lower.map((x) => x[0]).join(" → ");
      container.innerHTML = `
        <div class="lab-card">
          <div class="lab-header">
            <div>
              <span class="lab-badge">第 2 章 交互实验室</span>
              <h3>二声部对位进行方式与一/二类对位听觉模拟器</h3>
              <p class="lab-desc">对比倾听反向、斜向、同向、平行四种声部进行，亲耳分辨平行五八度的听觉禁忌，并体验第一类（1:1）与第二类（2:1 含经过音）对位。</p>
            </div>
          </div>
          <div class="meter-preset-bar">
            ${CP_DEMOS.map((item, idx) => `<button class="preset-pill ${idx === activeIdx ? "active" : ""}" data-cidx="${idx}">${item.name}</button>`).join("")}
          </div>
          <div class="interval-result-box">
            <div class="int-big"><strong>${d.name}</strong> <span class="int-code">${d.badge}</span></div>
            <p class="tr-desc" style="margin:8px 0 12px">${d.desc}</p>
            <div class="int-meta">
              <span><strong>上方声部（高音）：</strong>${uStr}</span>
              <span><strong>下方声部（低音）：</strong>${lStr}</span>
              <span><strong>纵向音程链：</strong>${d.intervals}</span>
            </div>
          </div>
          <div class="scale-btn-group">
            <button class="lab-btn primary" id="btn-cp-both">▶ 合奏二声部对位</button>
            <button class="lab-btn" id="btn-cp-upper">▶ 仅听上方声部</button>
            <button class="lab-btn" id="btn-cp-lower">▶ 仅听下方声部（定旋律）</button>
          </div>
        </div>
      `;

      container.querySelectorAll(".preset-pill").forEach((b) => {
        b.onclick = () => {
          activeIdx = parseInt(b.dataset.cidx, 10);
          render();
          const cur = CP_DEMOS[activeIdx];
          window.MusicAudio.playCounterpoint(cur.upper, cur.lower, cur.id === "species2" ? 410 : 580);
        };
      });
      container.querySelector("#btn-cp-both").onclick = () => {
        window.MusicAudio.playCounterpoint(d.upper, d.lower, d.id === "species2" ? 410 : 580);
      };
      container.querySelector("#btn-cp-upper").onclick = () => {
        window.MusicAudio.playSequence(d.upper.map((x) => x[0]), d.id === "species2" ? 390 : 540, 0.52);
      };
      container.querySelector("#btn-cp-lower").onclick = () => {
        window.MusicAudio.playSequence(d.lower.map((x) => x[0]), 620, 0.65);
      };
    }
    render();
  }

  // =========================================================================
  // 4C. CHAPTER 3 LAB: TRIAD & SEVENTH CHORD BUILDER + FIGURED BASS + MIDI CHECK
  // =========================================================================
  const CHORD_TYPES = [
    { id: "maj", name: "大三和弦（Major Triad）", sym: "", intervals: [0, 4, 7], stack: "M3 + m3（根—大三—纯五）", cons: "协和（含纯五度）", usage: "大调 I、IV、V；小调 III、V、VI", is7: false },
    { id: "min", name: "小三和弦（Minor Triad）", sym: "m", intervals: [0, 3, 7], stack: "m3 + M3（根—小三—纯五）", cons: "协和（含纯五度）", usage: "大调 ii、iii、vi；小调 i、iv", is7: false },
    { id: "dim", name: "减三和弦（Diminished Triad）", sym: "°", intervals: [0, 3, 6], stack: "m3 + m3（根—小三—减五）", cons: "不协和（第一转位减六和弦最常用）", usage: "大调 vii°；小调 ii°、vii°", is7: false },
    { id: "aug", name: "增三和弦（Augmented Triad）", sym: "+", intervals: [0, 4, 8], stack: "M3 + M3（根—大三—增五）", cons: "不协和（含增五度）", usage: "和声小调 III+ 或经过变化和弦", is7: false },
    { id: "maj7", name: "大大七和弦 / 大七（MM⁷）", sym: "M7", intervals: [0, 4, 7, 11], stack: "大三和弦 + 大七度", cons: "不协和（柔和明亮）", usage: "大调 I⁷、IV⁷；小调 III⁷、VI⁷", is7: true },
    { id: "dom7", name: "大小七和弦 / 属七（Mm⁷）", sym: "7", intervals: [0, 4, 7, 10], stack: "大三和弦 + 小七度", cons: "强烈属倾向（含三全音与小七度）", usage: "大调与小调 V⁷", is7: true },
    { id: "min7", name: "小小七和弦 / 小七（mm⁷）", sym: "m7", intervals: [0, 3, 7, 10], stack: "小三和弦 + 小七度", cons: "温和不协和", usage: "大调 ii⁷、iii⁷、vi⁷；小调 iv⁷", is7: true },
    { id: "hdim7", name: "减小七和弦 / 半减七（ø⁷）", sym: "ø7", intervals: [0, 3, 6, 10], stack: "减三和弦 + 小七度", cons: "不协和（浓郁属前/导音张力）", usage: "小调 iiø⁷；大调 viiø⁷", is7: true },
    { id: "dim7", name: "减减七和弦 / 减七（°⁷）", sym: "°7", intervals: [0, 3, 6, 9], stack: "减三和弦 + 减七度（全小三度叠置）", cons: "高度对称不协和（含两个三全音）", usage: "小调与大调 vii°⁷", is7: true },
  ];

  const TRIAD_INV = [
    { idx: 0, name: "原位（Root Position）", fb: "无数字（5/3）", bassRole: "根音在低音" },
    { idx: 1, name: "第一转位（六和弦）", fb: "6（由 6/3 简写）", bassRole: "三音在低音" },
    { idx: 2, name: "第二转位（四六和弦）", fb: "6/4", bassRole: "五音在低音（低音上方含不协和四度）" },
  ];

  const SEVENTH_INV = [
    { idx: 0, name: "原位（七和弦）", fb: "7（7/5/3）", bassRole: "根音在低音" },
    { idx: 1, name: "第一转位（五六和弦）", fb: "6/5（由 6/5/3 简写）", bassRole: "三音在低音" },
    { idx: 2, name: "第二转位（三四和弦）", fb: "4/3（由 6/4/3 简写）", bassRole: "五音在低音" },
    { idx: 3, name: "第三转位（二和弦）", fb: "4/2（由 6/4/2 简写）", bassRole: "七音在低音（低音上方含二度）" },
  ];

  function mountLab3(container) {
    let rootPc = 0; // C
    let typeIdx = 0; // maj
    let invIdx = 0;
    let midiMatchText = "连接蓝牙 MIDI 后弹出当前和弦即可自动核对";

    function buildVoicing() {
      const ct = CHORD_TYPES[typeIdx];
      const baseRoot = 60 + rootPc; // C4..B4
      const midis = ct.intervals.map((iv) => baseRoot + iv);
      for (let k = 0; k < invIdx; k++) {
        midis.push(midis.shift() + 12);
      }
      // Keep comfortable register
      if (midis[0] >= 72) {
        for (let i = 0; i < midis.length; i++) midis[i] -= 12;
      }
      return midis;
    }

    function render() {
      const ct = CHORD_TYPES[typeIdx];
      const invList = ct.is7 ? SEVENTH_INV : TRIAD_INV;
      if (invIdx >= invList.length) invIdx = 0;
      const inv = invList[invIdx];
      const midis = buildVoicing();
      const preferFlat = [1, 3, 5, 8, 10].includes(rootPc) || ct.id === "dim" || ct.id === "dim7" || ct.id === "hdim7";
      const noteNames = midis.map((m) => window.MusicAudio.midiToName(m, preferFlat));
      const rootLabel = ENHARMONIC_LABELS[rootPc].split(" / ")[0];
      const bassLabel = window.MusicAudio.midiToName(midis[0], preferFlat).replace(/\d+$/, "");
      const slashSym = invIdx === 0 ? `${rootLabel}${ct.sym}` : `${rootLabel}${ct.sym}/${bassLabel}`;

      container.innerHTML = `
        <div class="lab-card">
          <div class="lab-header">
            <div>
              <span class="lab-badge">第 3 章 交互实验室 · 蓝牙 MIDI 联动</span>
              <h3>三和弦与七和弦构建、数字低音转位与实弹验证实验室</h3>
              <p class="lab-desc">自由组合根音、9 种三/七和弦性质与全部转位，即时查看数字低音缩写、斜杠和弦标记、调内功能并试听琶音与柱式音响；接上蓝牙 MIDI 键盘还可直接弹奏核对！</p>
            </div>
          </div>

          <div class="interval-selectors">
            <label>根音（Root）：
              <select id="ch3-root">
                ${ENHARMONIC_LABELS.map((lbl, pc) => `<option value="${pc}" ${pc === rootPc ? "selected" : ""}>${lbl}</option>`).join("")}
              </select>
            </label>
            <label>和弦性质（Quality）：
              <select id="ch3-type">
                ${CHORD_TYPES.map((t, i) => `<option value="${i}" ${i === typeIdx ? "selected" : ""}>${t.name}</option>`).join("")}
              </select>
            </label>
            <label>转位与数字低音：
              <select id="ch3-inv">
                ${invList.map((iv, i) => `<option value="${i}" ${i === invIdx ? "selected" : ""}>${iv.name} [${iv.fb}]</option>`).join("")}
              </select>
            </label>
          </div>

          <div class="interval-result-box">
            <div class="int-big"><strong>${slashSym}</strong> — ${rootLabel} ${ct.name} <span class="int-code">数字低音：${inv.fb}</span></div>
            <div class="int-meta">
              <span><strong>自低向高构成音：</strong>${noteNames.join(" – ")}</span>
              <span><strong>音程结构：</strong>${ct.stack}</span>
              <span><strong>低音角色：</strong>${inv.bassRole}</span>
              <span><strong>协和度与常见调内级数：</strong>${ct.cons} ｜ ${ct.usage}</span>
            </div>
            <div id="ch3-midi-check" style="margin-top:10px;font-size:0.9rem;color:var(--accent-crimson);font-weight:600">🎹 ${midiMatchText}</div>
          </div>

          <div class="scale-btn-group">
            <button class="lab-btn primary" id="btn-ch3-play">▶ 琶音 + 柱式和弦试听</button>
            <button class="lab-btn" id="btn-ch3-block">▶ 仅柱式齐奏</button>
            <button class="lab-btn" id="btn-ch3-allinv">▶ 依次试听全部转位</button>
            <button class="lab-btn ghost" id="btn-ch3-piano">🎹 在底部钢琴高亮显示</button>
          </div>
        </div>
      `;

      container.querySelector("#ch3-root").onchange = (e) => { rootPc = parseInt(e.target.value, 10); render(); };
      container.querySelector("#ch3-type").onchange = (e) => { typeIdx = parseInt(e.target.value, 10); invIdx = 0; render(); };
      container.querySelector("#ch3-inv").onchange = (e) => { invIdx = parseInt(e.target.value, 10); render(); };

      container.querySelector("#btn-ch3-play").onclick = () => {
        window.MusicAudio.playChordArpAndBlock(midis);
        if (window.LaitzApp && window.LaitzApp.piano) window.LaitzApp.piano.highlightMidis(midis);
      };
      container.querySelector("#btn-ch3-block").onclick = () => {
        window.MusicAudio.stopAll();
        window.MusicAudio.playChord(midis, 1.4, 0, 0.32);
        if (window.LaitzApp && window.LaitzApp.piano) window.LaitzApp.piano.highlightMidis(midis);
      };
      container.querySelector("#btn-ch3-allinv").onclick = () => {
        window.MusicAudio.stopAll();
        const baseRoot = 60 + rootPc;
        const allInvs = [];
        const base = ct.intervals.map((iv) => baseRoot + iv);
        for (let k = 0; k < invList.length; k++) {
          const v = base.slice();
          for (let s = 0; s < k; s++) v.push(v.shift() + 12);
          allInvs.push(v);
        }
        allInvs.forEach((v, idx) => {
          window.MusicAudio.activeTimers.push(
            setTimeout(() => {
              window.MusicAudio.playChord(v, 1.0, 0, 0.3);
              if (window.LaitzApp && window.LaitzApp.piano) window.LaitzApp.piano.highlightMidis(v);
            }, idx * 1150)
          );
        });
      };
      container.querySelector("#btn-ch3-piano").onclick = () => {
        if (window.LaitzApp) {
          window.LaitzApp.openPiano();
          window.LaitzApp.piano.highlightMidis(midis);
        }
      };
    }

    if (window.MidiEngine) {
      window.MidiEngine.on("analysis", () => {
        const el = container.querySelector("#ch3-midi-check");
        if (!el) return;
        const held = Array.from(window.MidiEngine.heldNotes || []).sort((a, b) => a - b);
        if (held.length < 3) return;
        const ct = CHORD_TYPES[typeIdx];
        const targetPcs = new Set(ct.intervals.map((iv) => (rootPc + iv) % 12));
        const heldPcs = new Set(held.map((m) => ((m % 12) + 12) % 12));
        const exactMatch =
          heldPcs.size === targetPcs.size && Array.from(targetPcs).every((p) => heldPcs.has(p));
        const targetBassPc = (rootPc + ct.intervals[invIdx]) % 12;
        const actualBassPc = ((held[0] % 12) + 12) % 12;
        if (exactMatch && actualBassPc === targetBassPc) {
          midiMatchText = "✓ 蓝牙 MIDI 实弹精准匹配（和弦音与低音转位完全正确！）";
        } else if (exactMatch) {
          midiMatchText = "◐ 蓝牙 MIDI 和弦音正确！但低音位置与所选转位不同，请调整最低音。";
        } else {
          midiMatchText = `当前 MIDI 按键：${held.map((m) => window.MusicAudio.midiToName(m)).join(" + ")}（继续调整）`;
        }
        el.textContent = `🎹 ${midiMatchText}`;
      });
    }

    render();
  }

  // =========================================================================
  // 4D. PART 2 HARMONIC & CONTRAPUNTAL PARADIGM LABS (CHAPTERS 4, 5, 6, 7, 8)
  // =========================================================================
  const PART2_LAB_CONFIGS = {
    "lab-4": {
      badge: "第 4 章 交互实验室",
      title: "装饰音分类与调性语境听觉实验室（Embellishing Tones & Context）",
      desc: "在稳定低音持续和声上方对比试听经过音、双经过音、上下辅助音、双辅助音、不完全辅助音与琶音，并亲耳验证同一纯四度在不同语境中的稳定性转换。",
      items: [
        { name: "经过音（PT）", tag: "级进连两和弦音", desc: "E–F–G 中 F 为不协和经过音，沿同一方向级进连接前后两个不同的和弦音。", mode: "cp", upper: [["E5",1],["F5",1],["G5",2]], lower: [["C3",4]], meta1: "C 大调 I 和弦持续", meta2: "旋律：E → (F 经过音) → G" },
        { name: "双经过音（DPT）", tag: "填补四度空隙", desc: "G–A–B–C 中 A（协和经过音 CPT）与 B（不协和经过音 PT）接连填补 G 到 C 的四度。", mode: "cp", upper: [["G4",1],["A4",1],["B4",1],["C5",2]], lower: [["C3",5]], meta1: "C 大调 I 和弦持续", meta2: "旋律：G → (A CPT) → (B PT) → C" },
        { name: "上/下辅助音（UN / LN）", tag: "原地折返装饰", desc: "两侧均为同一和弦音，向上级进再返回为上辅助音（C–D–C），向下再返回为下辅助音（C–B–C）。", mode: "cp", upper: [["C5",1],["D5",1],["C5",1],["B4",1],["C5",2]], lower: [["C3",6]], meta1: "静态修饰单一音高", meta2: "旋律：C–(D UN)–C–(B LN)–C" },
        { name: "双辅助音（DN）", tag: "上下夹击回归", desc: "同一和弦音先后由下辅助音与上辅助音（或反序）紧接装饰后回归原音，如 C–B–D–C。", mode: "cp", upper: [["C5",1],["B4",1],["D5",1],["C5",2]], lower: [["C3",5]], meta1: "古典华彩与赋格常用", meta2: "旋律：C → (B LN) → (D UN) → C" },
        { name: "不完全辅助音（IN）", tag: "仅单侧级进", desc: "仅在一侧与和弦音相距二度、另一侧以跳进连接，如从 E 跳进至 D 再级进落回 C。", mode: "cp", upper: [["E5",1],["D5",1],["C5",2]], lower: [["C3",4]], meta1: "一侧跳进、一侧级进", meta2: "旋律：E ↗/↘ (D IN) → C" },
        { name: "语境转变：纯四度 C–F", tag: "不稳定 → 稳定", desc: "先听 C 大调中孤立悬空的 C–F（寻求解决至 C–E），再听低音补入 F 后转为稳固的 F 大三和弦！", mode: "chords", chords: [["C4","E4","G4"], ["C5","F5"], ["C5","E5"], ["F3","A3","C5","F5"]], meta1: "同一音程因语境而异", meta2: "I → (C–F→C–E) ｜ 低音 F 支撑 C–F 变稳定" },
      ],
    },
    "lab-5": {
      badge: "第 5 章 交互实验室",
      title: "终止式听觉对比与四部声部进行实验室（Cadences & Voice Leading）",
      desc: "逐一试听完满正格终止（PAC）、不完满正格终止（IAC）、半终止（HC）、对位终止（CC）与皮卡第三度，精准分辨不同终止式的收束力度。",
      items: [
        { name: "完满正格终止（PAC）", tag: "最强完结感", desc: "原位 V → 原位 I，且女高音抵达主音 ^1（与低音构成纯八度），和声与旋律收束完美重合。", mode: "chords", chords: [["C3","G3","C4","E4"], ["G2","G3","B3","D4"], ["C3","G3","C4","C4"]], meta1: "高音：^3 → ^2 → ^1", meta2: "低音：^1 → ^5 → ^1（原位 V–I）" },
        { name: "不完满正格终止（IAC）", tag: "中等完结感", desc: "同样为原位 V → 原位 I，但女高音落于 ^3（或 ^5），与低音构成不完全协和十度，留有余韵。", mode: "chords", chords: [["C3","G3","C4","E4"], ["G2","G3","B3","D4"], ["C3","G3","C4","E4"]], meta1: "高音：^3 → ^2 → ^3", meta2: "低音：^1 → ^5 → ^1（原位 V–I）" },
        { name: "半终止（HC）", tag: "未完结·问号感", desc: "乐句停顿于原位属三和弦 V，女高音常落于 ^2，制造呼吸停顿并强烈期待下一乐句作答。", mode: "chords", chords: [["C3","G3","C4","E4"], ["C3","G3","C4","E4"], ["G2","G3","B3","D4"]], meta1: "高音停于 ^2", meta2: "和声停顿于原位 V（半终止）" },
        { name: "对位终止（CC）", tag: "柔和逗号感", desc: "低音不作 ^5–^1 跳进，而是由导音 ^7（V⁶）或 ^2（vii°⁶）级进抵达原位主和弦 I。", mode: "chords", chords: [["C3","G3","C4","E4"], ["B2","G3","D4","D4"], ["C3","G3","E4","C4"]], meta1: "外声部反向级进：^2–^1 对 ^7–^1", meta2: "和声：I – V⁶ – I（对位终止）" },
        { name: "皮卡第三度（Picardy Third）", tag: "小调明亮收束", desc: "小调乐曲在最终完满正格终止时升高主三和弦三音（c 小调收束于 C 大三和弦），呈现豁然开朗的光辉。", mode: "chords", chords: [["C3","G3","C4","Eb4"], ["G2","G3","B3","D4"], ["C3","G3","E4","C4"]], meta1: "c 小调：i – V – I（升 E♮）", meta2: "巴洛克与古典小调作品经典收尾" },
      ],
    },
    "lab-6": {
      badge: "第 6 章 交互实验室",
      title: "V⁷ 三种标准解决与两层次装饰延长实验室",
      desc: "听辨 V⁷ 中导音（^7 ↗ ^1）与和弦七音（^4 ↘ ^3）的反向解决法则、三种完整/不完整配置及从简朴 PAC 逐步装饰延长为完整乐句的过程。",
      items: [
        { name: "方案 A：完整 V⁷ → 不完整 I", tag: "三重重复根音", desc: "V⁷ 四音齐全且导音上行解决，主和弦省略五音（含三个根音、一个三音），音响依然纯净稳定。", mode: "chords", chords: [["G2","B3","D4","F4"], ["C3","C4","C4","E4"]], meta1: "导音 B→C，七音 F→E，五音 D→C", meta2: "I 和弦：C–C–C–E（省五音）" },
        { name: "方案 B：完整 V⁷ → 完整 I（导音受阻）", tag: "仅限内声部", desc: "当导音位于内声部时可向下跳进至 ^5（B→G），从而让解决后的主三和弦四音完整饱满。", mode: "chords", chords: [["G2","B3","D4","F4"], ["C3","G3","C4","E4"]], meta1: "内声部 B ↘ G（导音受阻）", meta2: "I 和弦：C–G–C–E（完整）" },
        { name: "方案 C：不完整 V⁷ → 完整 I", tag: "V⁷ 省五音重复根音", desc: "V⁷ 省略五音、重复根音（G–B–G–F），导音正常上行、七音正常下行，保持共同音 G，得出完整 I！", mode: "chords", chords: [["G2","B3","G4","F4"], ["C3","C4","G4","E4"]], meta1: "共同音 G 保持，导音与七音皆正常解决", meta2: "V⁷(省5) → 完整 I" },
        { name: "合法不等五度（P5 → d5）", tag: "I → V⁷ 合法", desc: "从纯五度（C–G）平行进入减五度（B–F）完全合法，随后减五度向内收缩解决至大三度（C–E）。", mode: "chords", chords: [["C3","G3","E4","C5"], ["G2","B3","F4","D5"], ["C3","C4","E4","C5"]], meta1: "纯五度 → 减五度 → 协和解决", meta2: "严格遵守导音上行、七音下行" },
        { name: "两层次装饰延长演示", tag: "I–(V)–I–(V)–I–V–I", desc: "前两个弱拍 V 仅是延长主和弦的装饰和弦（分别配下辅助音 B 与经过音 D），仅最后一个 V 属结构性终止。", mode: "chords", chords: [["C3","G3","E4","C5"], ["G2","G3","D4","B4"], ["C3","G3","E4","C5"], ["G2","G3","B3","D5"], ["C3","G3","C4","E5"], ["G2","B3","D4","D5"], ["C3","C4","E4","C5"]], meta1: "第一层次：I–V–I–V–I–V–I", meta2: "第二层次：[ I ——————— ] – V – I" },
      ],
    },
    "lab-7": {
      badge: "第 7 章 交互实验室",
      title: "第一转位三和弦低音对位扩展范式播放器",
      desc: "听辨并内化第 7 章六大核心低音对位范式，观察中性排列、声部交换与经过/辅助和弦如何让低音真正歌唱起来。",
      items: [
        { name: "I – I⁶（CL 和弦音跳进）", tag: "外声部声部交换", desc: "低音 ^1→^3 与高音 ^3→^1 交换，I⁶ 采用中性排列（上方不含三音），平稳推动乐句向前。", mode: "chords", chords: [["C3","G3","C4","E4"], ["E3","G3","C4","C4"], ["G2","G3","B3","D4"], ["C3","G3","C4","C4"]], meta1: "低音：^1 – ^3 – ^5 – ^1", meta2: "第二层次：I – I⁶(CL) – V – I" },
        { name: "I – V⁶ – I（N 辅助和弦）", tag: "低音导音回返", desc: "低音 ^1–^7–^1 形成下辅助音，V⁶ 为辅助和弦且采用中性排列（切忌重复低音导音）。", mode: "chords", chords: [["C3","G3","C4","E4"], ["B2","G3","D4","D4"], ["C3","G3","C4","E4"]], meta1: "低音：^1 – ^7 – ^1", meta2: "第二层次：I – V⁶(N) – I" },
        { name: "i⁶ – V⁶ – i（IN 减四度）", tag: "小调极富表现力", desc: "低音由 ^3 下跳减四度至导音 ^7，随即上行半音回收至 ^1，V⁶ 充当不完全辅助和弦。", mode: "chords", chords: [["Eb3","G3","C4","C5"], ["B2","G3","D4","D5"], ["C3","G3","Eb4","C5"]], meta1: "c 小调低音：E♭ ↘ B♮ ↗ C", meta2: "第二层次：i⁶ – V⁶(IN) – i" },
        { name: "I – vii°⁶ – I⁶（P 经过和弦）", tag: "重复低音 ^2", desc: "低音级进上行 ^1–^2–^3，vii°⁶ 替代属功能作经过和弦（重复低音 ^2，避免重复导音）。", mode: "chords", chords: [["C3","G3","C4","E4"], ["D3","F3","B3","D4"], ["E3","G3","C4","C4"]], meta1: "高音 ^3–^2–^1 与低音 ^1–^2–^3 声部交换", meta2: "第二层次：I – vii°⁶(P) – I⁶" },
        { name: "I – IV⁶ – I⁶（下行六度分段）", tag: "高音 ^3–^4–^5 上行", desc: "低音走远路 ^1→^6→^3 下行六度，配以高音 ^3–^4–^5 上行经过，IV⁶ 完美填补中继站。", mode: "chords", chords: [["C3","G3","C4","E4"], ["A2","F3","C4","F4"], ["E2","G3","C4","G4"]], meta1: "外声部首尾皆为丰润大十度", meta2: "第二层次：I – IV⁶(ARP) – I⁶" },
        { name: "V – IV⁶ – V⁶（属扩展）", tag: "低音 ^5–^6–^7", desc: "利用经过和弦 IV⁶ 扩展属功能，外声部形成反向声部交换（大小调均须升高 ^6、^7）。", mode: "chords", chords: [["G2","D4","G4","B4"], ["A2","C4","F4","A4"], ["B2","D4","G4","G4"], ["C3","E4","G4","C5"]], meta1: "低音：^5–^6–^7 → ^1", meta2: "第二层次：[ V – IV⁶(P) – V⁶ ] – I" },
      ],
    },
    "lab-8": {
      badge: "第 8 章 交互实验室",
      title: "V⁷ 各转位、规避终止与 vii°⁷/viiø⁷ 属替代对照实验室",
      desc: "一键对比 V⁷ 三种转位与其对应低音的导七和弦“同义词”，并亲耳体验 V4/2 如何在最后一刻制造惊艳的规避终止（Evaded Cadence）。",
      items: [
        { name: "V6/5 vs vii°⁷（低音 ^7）", tag: "辅助和弦对照", desc: "先听 I–V6/5–I，再听张力更炙烈的 i–vii°⁷–i（含三个倾向音：^7↗^1、^4↘^3、♭^6↘^5）。", mode: "chords", chords: [["C3","G3","C4","E4"], ["B2","G3","D4","F4"], ["C3","G3","C4","E4"], ["C3","G3","C4","Eb4"], ["B2","Ab3","D4","F4"], ["C3","G3","C4","Eb4"]], meta1: "同低音 ^7，共享 ^7–^2–^4", meta2: "vii°⁷ 用 ♭^6 替代 V6/5 中的 ^5" },
        { name: "V4/3 经过进行（含上行七音）", tag: "I – V4/3 – I⁶ 平行十度", desc: "当 V4/3 沿 ^1–^2–^3 上行经过时，受低音平行十度强力支撑，高音七音（^4）可破例上行至 ^5！", mode: "chords", chords: [["C3","G3","C4","E4"], ["D3","G3","B3","F4"], ["E3","G3","C4","G4"]], meta1: "外声部平行十度：C–E → D–F → E–G", meta2: "和弦七音 F 破例上行至 G" },
        { name: "V4/2 → I⁶（低音七音下行）", tag: "第三转位必接 I⁶", desc: "和弦七音 ^4 位于低音，强制向下级进解决至 ^3，故 V4/2 常规只接 I⁶（此处为不完全辅助 I–V4/2–I⁶）。", mode: "chords", chords: [["C3","G3","C4","E4"], ["F3","G3","B3","D4"], ["E3","G3","C4","C4"]], meta1: "低音：^1 ↗ ^4 ↘ ^3", meta2: "高音导音或五音平稳解决" },
        { name: "规避终止（Evaded Cadence）", tag: "V – V4/2 – i⁶ 悬念", desc: "先听常规完满正格终止（V⁸⁻⁷–i），再听低音突然滑向七音形成 V–V4/2–i⁶——终止被抽走、乐思继续奔流！", mode: "chords", chords: [["C3","G3","C4","Eb4"], ["G2","G3","B3","D4"], ["G2","F3","B3","D4"], ["C3","Eb3","C4","C4"], ["C3","G3","C4","Eb4"], ["G3","G3","B3","D4"], ["F3","G3","B3","D4"], ["Eb3","G3","C4","C4"]], meta1: "前半段：标准 PAC 落定", meta2: "后半段：低音经过七音触发规避终止" },
        { name: "大调半减导七 viiø⁷ → I", tag: "自然调内七音 ^6", desc: "大调中采用自然 ^6（A♮）构成半减导七和弦 viiø⁷，常以原位作主和弦的柔美辅助和弦（注意避免平行五度）。", mode: "chords", chords: [["C3","G3","C4","E4"], ["B2","F3","D4","A4"], ["C3","E3","C4","G4"]], meta1: "C 大调：B–D–F–A → C–E–G", meta2: "将七音 A 置于五音 F 上方以避平行五度" },
      ],
    },
    "lab-9": {
      badge: "第 9 章 交互实验室",
      title: "属前功能、乐句模型（T–PD–D–T）与弗里吉亚半终止实验室",
      desc: "听辨 IV、ii⁶、ii°⁶ 与 IV–ii⁶ 组合如何构建完整乐句模型，并体验小调中标志性的弗里吉亚半终止（iv⁶–V）。",
      items: [
        { name: "完整乐句模型 I–IV–V–I", tag: "T → PD → D → T", desc: "下属和弦 IV 为主与属之间注入关键的属前推力；IV 到 V 时上方三声部须与低音反向进行以规避平行五八度。", mode: "chords", chords: [["C3","G3","C4","E4"], ["F3","A3","C4","F4"], ["G2","G3","B3","D4"], ["C3","G3","C4","C4"]], meta1: "低音 ^4 ↗ ^5，上方声部整体下行", meta2: "第二层次：T – PD(IV) – D – T" },
        { name: "上主六和弦 I–ii⁶–V⁷–I", tag: "最常用属前和弦", desc: "ii⁶ 与 IV 共享低音 ^4，却兼具与属和弦根音下行五度的强引力，是古典时期最具活力的属前选择。", mode: "chords", chords: [["C3","G3","C4","E4"], ["F3","A3","D4","F4"], ["G2","G3","B3","F4"], ["C3","G3","C4","E4"]], meta1: "ii⁶ 重复低音 ^4（F），声部平稳连接 V⁷", meta2: "第二层次：T – PD(ii⁶) – D – T" },
        { name: "小调上主六 i–ii°⁶–V–i", tag: "减三第一转位", desc: "小调中 ii° 为减三和弦，通常使用第一转位 ii°⁶（重复低音 ^4），避免原位减五度并平稳引向属和弦。", mode: "chords", chords: [["C3","G3","C4","Eb4"], ["F3","Ab3","D4","F4"], ["G2","G3","B3","D4"], ["C3","G3","C4","C4"]], meta1: "低音 ^4–^5，重复 ii°⁶ 低音 F", meta2: "第二层次：T – PD(ii°⁶) – D – T" },
        { name: "弗里吉亚半终止（iv⁶–V）", tag: "小调外声部反向扩展", desc: "低音由 ↓^6（A♭）半音下行至 ^5（G），高音同步由 ^4（F）全音上行至 ^5（G），形成极具张力的巴洛克半终止。", mode: "chords", chords: [["C3","G3","C4","Eb4"], ["Ab2","F3","C4","F4"], ["G2","G3","B3","G4"]], meta1: "外声部从大六度反向扩张至纯八度", meta2: "小调专属：i – iv⁶ – V（Phrygian HC）" },
        { name: "IV–ii⁶ 属前扩展（5–6 技法）", tag: "低音 ^4 不动", desc: "低音保持 ^4（F），上方声部由五度（C）级进上行至六度（D），将 IV 自然转化为 ii⁶，延长并强化属前推力。", mode: "chords", chords: [["C3","G3","C4","E4"], ["F3","A3","C4","F4"], ["F3","A3","D4","F4"], ["G2","G3","B3","D4"], ["C3","G3","C4","C4"]], meta1: "5–6 技法：F–C → F–D", meta2: "第二层次：T – [ PD: IV⁵⁻⁶ ] – D – T" },
      ],
    },
    "lab-10": {
      badge: "第 10 章 交互实验室",
      title: "强拍装饰音、半音装饰音与四大延留音（4–3/7–6/9–8/2–3）实验室",
      desc: "亲耳体验强拍经过/辅助音、倚音、逃逸音与延留音（预备—延留—解决三步骤）如何在重拍制造扣人心弦的不协和张力。",
      items: [
        { name: "4–3 延留音（四度→三度）", tag: "古典终止最常见", desc: "在 IV 中协和预备 C，跨越小节线在 V 上强拍延留为不协和四度，随即向下级进解决至三音 B。", mode: "chords", chords: [["C3","G3","C4","E4"], ["F3","A3","C4","F4"], ["G2","G3","C4","D4"], ["G2","G3","B3","D4"], ["C3","G3","C4","C4"]], meta1: "预备(C) → 延留(G上4度) → 解决(B)", meta2: "四声部标准 4–3 延留音" },
        { name: "7–6 延留音连锁（Chain）", tag: "连续下行级进链", desc: "一连串第一转位和弦上方叠加 7–6 延留音，前一个解决音立即成为下一个延留音的预备，连绵不断。", mode: "cp", upper: [["F5",1],["E5",1],["E5",1],["D5",1],["D5",1],["C5",2]], lower: [["G3",2],["F3",2],["E3",2]], meta1: "二声部：7–6 → 7–6 → 7–6", meta2: "常见于巴洛克哀歌低音与下行模进" },
        { name: "9–8 延留音（九度→八度）", tag: "切忌低音外提前重复", desc: "上方声部延留低音上方九度并下行至八度；注意解决音（八度）仅可在低音声部同时存在，避免内声部重复。", mode: "chords", chords: [["G2","G3","B3","D4"], ["C3","G3","E4","D5"], ["C3","G3","E4","C5"]], meta1: "预备(D) → 延留(C上9度) → 解决(C)", meta2: "高音 9–8 延留音" },
        { name: "2–3 低音延留音（Bass Susp.）", tag: "低音声部自身延留", desc: "唯一发生在低音声部的延留音：低音保持不动形成与上方声部的二度不协和，随后低音自身级进下行解决至三度。", mode: "cp", upper: [["E5",1],["D5",2],["C5",2]], lower: [["C4",2],["B3",1],["C4",2]], meta1: "低音 C 延留对 D 形成 2 度 → 低音下行至 B 构成 3 度", meta2: "低音延留音：2–3" },
        { name: "倚音（Appoggiatura）与半音辅助音", tag: "跳进强拍·级进解决", desc: "无须同音预备，直接跳进进入强拍不协和音，再反方向级进解决——极富浪漫派歌唱表现力。", mode: "chords", chords: [["C3","G3","C4","E4"], ["G2","G3","B3","F#4"], ["G2","G3","B3","G4"], ["G2","G3","B3","F4"], ["G2","G3","B3","E4"], ["C3","G3","C4","C4"]], meta1: "半音下辅助 F♯–G + 强拍倚音解决", meta2: "浪漫派咏叹调核心表现手段" },
      ],
    },
    "lab-11": {
      badge: "第 11 章 交互实验室",
      title: "四大四六和弦类型辨析与变格进行实验室",
      desc: "系统区分终止四六、经过四六、持续低音（辅助）四六与琶音四六的声部成因与标记规范，并体验变格进行（IV–I）与阿门终止。",
      items: [
        { name: "终止四六（V6/4–5/3）", tag: "双延留音·属功能", desc: "标记为 V6/4–5/3 而非 I6/4！低音 ^5 上方的六度（^3）与四度（^1）作为双延留音强拍装饰属和弦，随后双双下行解决至 ^2 与 ^7。", mode: "chords", chords: [["C3","G3","C4","E4"], ["F3","A3","D4","F4"], ["G2","G3","C4","E4"], ["G2","G3","B3","D4"], ["C3","G3","C4","C4"]], meta1: "6–5（E→D）与 4–3（C→B）同步下行", meta2: "唯一位于重拍且具属功能的四六和弦" },
        { name: "经过四六（I–V6/4–I⁶）", tag: "低音 ^1–^2–^3 经过", desc: "低音在主和弦原位与第一转位之间级进经过 ^2，构成经过性 V6/4（与 vii°⁶ 作用相似，重复低音 ^2）。", mode: "chords", chords: [["C3","G3","C4","E4"], ["D3","G3","B3","D4"], ["E3","G3","C4","C4"]], meta1: "外声部声部交换：^1–^2–^3 对 ^3–^2–^1", meta2: "第二层次：I – V6/4(P) – I⁶" },
        { name: "持续低音 / 辅助四六（I–IV6/4–I）", tag: "低音 ^1 静止不动", desc: "低音保持主音不动，上方两声部同时上行辅助再回归（^3–^4–^3、^5–^6–^5），形成柔和的 IV6/4 延长主和声。", mode: "chords", chords: [["C3","G3","C4","E4"], ["C3","A3","C4","F4"], ["C3","G3","C4","E4"]], meta1: "数字低音：5/3 – 6/4 – 5/3", meta2: "第二层次：I – IV6/4(N/Ped) – I" },
        { name: "琶音四六（I–I⁶–I6/4）", tag: "低音分解和弦", desc: "单和声内部低音依次弹奏根、三、五音（如圆舞曲伴奏），仅产生表层四六和弦，不改变底层和声功能。", mode: "chords", chords: [["C3","G3","C4","E4"], ["E3","G3","C4","E4"], ["G2","G3","C4","E4"], ["C3","G3","C4","E4"]], meta1: "低音持续分解同一主三和弦", meta2: "第二层次：单一 I 和声延长" },
        { name: "变格终止 / 阿门终止（PAC + IV–I）", tag: "赞美诗收束", desc: "在正格终止（V–I）确立调性之后，附加柔和庄严的 IV–I 变格进行扩展最终主和弦，常见于宗教赞美诗的“阿门”。", mode: "chords", chords: [["C3","G3","C4","E4"], ["G2","G3","B3","D4"], ["C3","G3","C4","E4"], ["F3","A3","C4","F4"], ["C3","G3","C4","E4"]], meta1: "共同音 ^1 保持，^4→^3、^6→^5 平稳落定", meta2: "V–I (PAC) + IV–I (Plagal extension)" },
      ],
    },
    "lab-12": {
      badge: "第 12 章 交互实验室",
      title: "属前七和弦（ii6/5、iiø6/5）与嵌入式乐句模型（EPM）实验室",
      desc: "听辨属前七和弦中七音（^1）的协和预备与级进下行解决（^1→^7），并剖析乐句内部嵌套子乐句模型（EPM）的层次结构。",
      items: [
        { name: "大调 I–ii6/5–V–I", tag: "最经典的属前七和弦", desc: "主和弦中的 ^1（C）留存为 ii6/5 的七音（构成温和不协和二度 C–D），随后级进下行解决至 V 的导音 B。", mode: "chords", chords: [["C3","G3","C4","E4"], ["F3","A3","C4","D4"], ["G2","G3","B3","D4"], ["C3","G3","C4","C4"]], meta1: "七音 C 预备 → 留存 → 下行至导音 B", meta2: "ii6/5 是最常见的大调属前七和弦" },
        { name: "小调 i–iiø6/5–V–i", tag: "浓郁半减七色彩", desc: "小调中 iiø6/5 为半减七和弦（F–A♭–C–D），兼具丰满低音 ^4 与极具表现力的减五度/小七度张力。", mode: "chords", chords: [["C3","G3","C4","Eb4"], ["F3","Ab3","C4","D4"], ["G2","G3","B3","D4"], ["C3","G3","C4","C4"]], meta1: "半减七和弦：七音 C ↘ B♮", meta2: "小调最常用的强力属前七和弦" },
        { name: "ii6/5 → V6/4–5/3 → I", tag: "延迟解决至终止四六", desc: "ii6/5 的七音 ^1（C）可先保持进入终止四六 V6/4 作为 4–3 延留音，再最终解决至导音 ^7（B）！", mode: "chords", chords: [["C3","G3","C4","E4"], ["F3","A3","C4","D4"], ["G2","G3","C4","E4"], ["G2","G3","B3","D4"], ["C3","G3","C4","C4"]], meta1: "七音 C 保持进入 V6/4 后再 4–3 下行解决", meta2: "古典奏鸣曲最常见的终止链" },
        { name: "嵌入式乐句模型（EPM）", tag: "小模型嵌套于主延长中", desc: "主延长区域内嵌套一个微型 T–PD–D–T（I–ii6/5–V4/3–I⁶），随后再进入乐句级真正的结构 PD–D–T！", mode: "chords", chords: [["C3","G3","C4","E4"], ["F3","A3","C4","D4"], ["D3","G3","B3","F4"], ["E3","G3","C4","E4"], ["F3","A3","C4","D4"], ["G2","G3","B3","D4"], ["C3","G3","C4","C4"]], meta1: "内层 EPM 使用转位和弦收于 I⁶", meta2: "外层：T [EPM] – PD(ii6/5) – D(V) – T(I)" },
        { name: "含属前七和弦的对位终止", tag: "ii4/2–V6/5–I", desc: "主音 ^1 在低音静止为 ii4/2 的七音，随即级进下行至 ^7（V6/5）再回 ^1，形成柔和流动的乐句中段收束。", mode: "chords", chords: [["C3","G3","C4","E4"], ["C3","A3","D4","F4"], ["B2","G3","D4","F4"], ["C3","G3","C4","E4"]], meta1: "低音：^1(I) – ^1(ii4/2) – ^7(V6/5) – ^1(I)", meta2: "对位终止（Contrapuntal Cadence）" },
      ],
    },
    "lab-13": {
      badge: "第 13 章 交互实验室",
      title: "下中和弦三大功能（PPD/阻碍/属前）与级进下行低音实验室",
      desc: "听辨下中三和弦（vi / VI）在三种语境中的变色龙角色，并对比直接级进下行（哀歌低音）与间接级进下行低音。",
      items: [
        { name: "前属前桥梁（PPD：I–vi–ii6/5–V–I）", tag: "下行五度根音推进", desc: "vi 与 I 共享 ^1、^3，平滑引入第一个小三和弦色彩，随后以强力下行五度根音衔接属前 ii6/5。", mode: "chords", chords: [["C3","G3","C4","E4"], ["A2","A3","C4","E4"], ["F3","A3","C4","D4"], ["G2","G3","B3","D4"], ["C3","G3","C4","C4"]], meta1: "共同音 C、E 保持，平滑过渡", meta2: "第二层次：T → PPD(vi) → PD(ii6/5) – D – T" },
        { name: "阻碍进行（V⁷–vi / V⁷–VI）", tag: "意外替代主和弦", desc: "原位 V⁷ 后未落入 I/i，而是意外转向原位 vi/VI！导音旋律上已解决至 ^1，故 vi/VI 必须重复和弦三音 ^1。", mode: "chords", chords: [["C3","G3","C4","E4"], ["G2","B3","D4","F4"], ["A2","C4","C4","E4"], ["C3","G3","C4","Eb4"], ["G2","B3","D4","F4"], ["Ab2","C4","C4","Eb4"]], meta1: "vi/VI 重复三音 ^1，避免增二度与平行五度", meta2: "阻碍进行（Deceptive Motion，非“假终止”）" },
        { name: "直充属前（vi–V / VI–V）", tag: "低音下行二度 ^6–^5", desc: "不经 IV 或 ii，vi/VI 直接下行二级进入属和弦，令上方声部得以昂扬上行作反向对位（如马勒《原光》）。", mode: "chords", chords: [["C3","G3","C4","E4"], ["A2","A3","C4","E4"], ["G2","B3","D4","G4"], ["C3","G3","C4","Eb4"], ["Ab2","C4","C4","Eb4"], ["G2","B3","D4","G4"]], meta1: "小调 VI–V 须重复三音 ^1 以避增二度", meta2: "第二层次：T – PD(vi/VI) – D" },
        { name: "直接级进下行 / 哀歌低音", tag: "i – v⁶ – iv⁶ – V", desc: "低音沿小调下行旋律音阶从 ^1 级进下滑四度至 ^5（C–B♭–A♭–G）；其中 v⁶ 含下主音，不具属功能。", mode: "chords", chords: [["C3","G3","C4","Eb4"], ["Bb2","G3","D4","G4"], ["Ab2","F3","C4","F4"], ["G2","G3","B3","D4"]], meta1: "低音 ♭^6–^5 半音牵引极富哀愁张力", meta2: "直接级进下行 / 哀歌低音（Lament Bass）" },
        { name: "间接级进下行（越过 ^5 至 ^4）", tag: "先落属前再折返 V", desc: "低音先以经过和弦越过 ^5、下行五度抵达 ^4 上的属前和弦，再上行折返夺回结构属和弦 ^5。", mode: "chords", chords: [["C3","G3","C4","E4"], ["B2","G3","D4","D4"], ["A2","A3","C4","E4"], ["G2","G3","C4","E4"], ["F2","A3","C4","F4"], ["G2","G3","B3","D4"], ["C3","G3","C4","C4"]], meta1: "首个 ^5 仅为弱拍经过音，不具属功能", meta2: "间接级进下行（Indirect Step Descent）" },
      ],
    },
    "lab-14": {
      badge: "第 14 章 交互实验室",
      title: "中和弦（iii / III）、副属和弦 V/III 与后联属和弦（BRD）实验室",
      desc: "听辨大调表观中和弦“iii”如何配 ^8–^7–^6–^5 下行、小调如何用副属和弦 V⁷/III 为 III 聚焦，以及后联属和弦（BRD）如何破解看似“反功能进行”的 V–ii。",
      items: [
        { name: "大调表观中和弦 I–“iii”–IV–I", tag: "替代 I⁶ · 配下行 ^7", desc: "结合低音琶音 I–I⁶ 与上方经过音 ^8–^7–^6–^5，表面构成“iii”；导音 ^7 在 iii 中失去上行倾向，流畅下行。", mode: "chords", chords: [["C3","G3","C4","C5"], ["E3","G3","E4","B4"], ["F3","A3","C4","A4"], ["C3","G3","C4","G4"]], meta1: "高音：^8–^7–^6–^5，导音平稳下行", meta2: "第一层：“iii” ｜ 第二层：替代 I⁶" },
        { name: "完整下行五度链 iii–vi–ii–V–I", tag: "延伸前属前动力", desc: "在 vi–ii–V–I 前再添一环 iii，形成五度根音连续下行的强力推进（如史蒂夫·汪达经典流行语汇）。", mode: "chords", chords: [["C3","G3","C4","E4"], ["E3","G3","B3","E4"], ["A2","A3","C4","E4"], ["D3","A3","D4","F4"], ["G2","G3","B3","D4"], ["C3","G3","C4","E4"]], meta1: "根音持续五度下行：E→A→D→G→C", meta2: "T – iii – vi(PPD) – ii(PD) – V – I" },
        { name: "小调副属聚焦 i–V⁷/III–III", tag: "关系大调希望之光", desc: "建立在下主音 ↓^7（B♭）上的属七和弦即为 III（E♭ 大三和弦）的副属和弦 V⁷/III，为小调打开明亮的大调视窗。", mode: "chords", chords: [["C3","G3","C4","Eb4"], ["Bb2","F3","Ab3","D4"], ["Eb3","G3","G3","Eb4"]], meta1: "临时导音 D ↗ E♭，七音 A♭ ↘ G", meta2: "副属和弦（Applied Chord）：V⁷/III → III" },
        { name: "级进低音入 III（i–V⁶/III–III）", tag: "平滑离调路径", desc: "使用第一转位副属三和弦 V⁶/III，令低音由 ^1（C）经 ^2（D）平滑级进上行至 ^3（E♭）。", mode: "chords", chords: [["C3","G3","C4","Eb4"], ["D3","F3","Bb3","F4"], ["Eb3","G3","Bb3","Eb4"]], meta1: "低音级进上行：C – D – E♭", meta2: "i – V⁶/III – III" },
        { name: "后联属和弦 BRD（I–V–ii⁷–V⁷–I）", tag: "破解看似 V–ii 反功能", desc: "第 2 个和弦 V 并非向前解决至 ii⁷，而是向后联系并装饰开头主和弦 I（BRD），底层骨架仍是标准的 I–ii⁷–V⁷–I！", mode: "chords", chords: [["Eb3","G3","Bb3","Bb4"], ["Bb2","F3","Bb3","D4"], ["F3","Ab3","C4","Ab4"], ["Bb2","F3","D4","Ab4"], ["Eb3","G3","Eb4","G4"]], meta1: "巴赫 BWV 876 骨架：B♭ → A♭ → G", meta2: "第二层次：[ T: I – V(BRD) ] – PD(ii⁷) – D(V⁷) – T" },
      ],
    },
    "lab-15": {
      badge: "第 15 章 交互实验室",
      title: "四大乐段调性结构与旋律设计对比实验室（Periods）",
      desc: "逐一听辨中断型、连续型（V 开头与 ii 开头）、收拢型乐段以及“单乐句非乐段”之间的和声与终止收束层次差异。",
      items: [
        { name: "平行中断型乐段（I→HC // I→PAC）", tag: "最经典的问与答", desc: "前句抵达半终止（^2）被打断，后句从主和弦重头再来（a′）并最终冲过 ^2 抵达完满正格终止（^1）。", mode: "chords", chords: [["Ab2","Eb3","Ab3","C5"], ["Db3","F3","Ab3","Db5"], ["Eb2","G3","Bb3","Bb4"], ["Ab2","Eb3","Ab3","C5"], ["Db3","F3","Ab3","Db5"], ["Eb2","G3","Bb3","Bb4"], ["Ab2","Eb3","C4","Ab4"]], meta1: "旋律中断轨迹：^3 → ^2 // ^3 → ^2 → ^1", meta2: "a（I → HC）// a′（I → PAC）" },
        { name: "连续型乐段：后句续接 V⁷", tag: "后句非主和弦开头", desc: "前句停于半终止 V，后句不返回主和弦，直接以 V⁷ 接续推动，整八小节构成一气呵成的单程推进。", mode: "chords", chords: [["C3","G3","C4","E4"], ["F3","A3","C4","F4"], ["G2","G3","B3","D4"], ["G2","G3","B3","F4"], ["C3","G3","C4","E4"], ["F3","A3","D4","F4"], ["G2","G3","B3","D4"], ["C3","G3","C4","C4"]], meta1: "一月到六月，接着从七月背到十二月", meta2: "a（I → HC）｜ b（V⁷ → PAC）" },
        { name: "连续型乐段：后句以 ii 开头", tag: "跨两乐句大型乐句模型", desc: "前句半终止充当后联属和弦（BRD），后句直接高移二度进入属前 ii，把全乐段熔铸为单一 T–PD–D–T！", mode: "chords", chords: [["D3","A3","D4","F#4"], ["A2","A3","C#4","E4"], ["E3","G3","B3","E4"], ["A2","G3","C#4","E4"], ["D3","A3","D4","D4"]], meta1: "高音连续下行：^3(F♯) → ^2(E) → ^1(D)", meta2: "a（I → HC[BRD]）｜ a′（ii → PAC）" },
        { name: "收拢型乐段（IAC → PAC）", tag: "两处正格终止强弱递进", desc: "前句已落于不完满正格终止（高音停 ^3），后句则以高音落 ^1 的完满正格终止实现更强的终结感。", mode: "chords", chords: [["Bb2","F3","Bb3","D4"], ["F2","F3","A3","C4"], ["Bb2","F3","Bb3","D4"], ["Bb2","F3","Bb3","D4"], ["Eb3","G3","Bb3","Eb4"], ["F2","F3","A3","C4"], ["Bb2","F3","Bb3","Bb4"]], meta1: "高音落点对比：前句 ^3（IAC） vs 后句 ^1（PAC）", meta2: "a（I → IAC）｜ a′（I → PAC）" },
      ],
    },
    "lab-16": {
      badge: "第 16 章 交互实验室",
      title: "句式结构（1+1+2）、复乐段与不对称乐段听觉实验室",
      desc: "听辨句式结构“短—短—长（重复 + 嵌套分裂强化 + 终止）”的能量加速，并体验复乐段四乐句骨架与规避终止催生的不对称乐段。",
      items: [
        { name: "标准句式结构（2+2+4 / 1+1+2）", tag: "重复 → 分裂强化 → 终止", desc: "前两小节呈示、后两小节重复，后半段通过加快和声节奏与嵌套 1+1+2 分裂把能量推向终止高潮。", mode: "chords", chords: [["C3","G3","C4","E4"], ["C3","G3","C4","E4"], ["G2","G3","B3","D4"], ["G2","G3","B3","D4"], ["F3","A3","C4","F4"], ["D3","A3","D4","F4"], ["G2","G3","B3","D4"], ["C3","G3","C4","C4"]], meta1: "和声节奏前慢后快，能量在后半段集中释放", meta2: "单乐句句式结构：1 + 1 + 2（含嵌套）" },
        { name: "三级跳式句式结构（海顿 Hob. XVI:23）", tag: "第三跳蓄势突破", desc: "后半段开头酷似第三次重复，但低音迅速开启级进下行（F–E♭–D♭–C），蓄势一跃直达属和弦。", mode: "chords", chords: [["F3","A3","C4","F4"], ["F3","A3","C4","F4"], ["F3","A3","C4","F4"], ["Eb3","A3","C4","F4"], ["Db3","Bb3","D4","F4"], ["C3","G3","C4","E4"]], meta1: "前两跳原地起势，第三跳以级进下行低音突破", meta2: "四小节句式结构（1 + 1 + 2，无嵌套）" },
        { name: "复乐段四乐句骨架（贝多芬 Op. 26）", tag: "弱 HC → 强 HC // 弱 HC → PAC", desc: "四条乐句构成两对：第 4、12 小节为弱拍轻半终止，第 8 小节为强拍重半终止，第 16 小节落定 PAC。", mode: "chords", chords: [["Ab2","Eb3","Ab3","C4"], ["Eb2","G3","Bb3","D4"], ["Ab2","Eb3","Ab3","C4"], ["Eb2","Eb3","G3","Bb3"], ["Ab2","Eb3","Ab3","C4"], ["Eb2","G3","Bb3","D4"], ["Db3","F3","Ab3","Db4"], ["Eb2","G3","Bb3","D4"], ["Ab2","Eb3","Ab3","Ab4"]], meta1: "前句组（4+4）与后句组（4+4）形成双层层级", meta2: "Double Period：ab（弱HC→强HC）// a′c（弱HC→PAC）" },
        { name: "不对称乐段：规避终止拉长后句", tag: "8 小节 + 12 小节（试错重试）", desc: "前句落于半终止，后句原本要收束却在终止前夕滑入 iv⁶（规避终止），被迫重新组织一轮终止才圆满落地！", mode: "chords", chords: [["C3","G3","C4","Eb4"], ["G2","G3","B3","D4"], ["C3","G3","C4","Eb4"], ["F3","Ab3","C4","D4"], ["G2","G3","C4","Eb4"], ["Ab2","F3","C4","F4"], ["F3","Ab3","D4","F4"], ["G2","G3","B3","D4"], ["C3","G3","C4","C4"]], meta1: "低音 ^5 规避转向 ^6(iv⁶)，延长后句篇幅", meta2: "Asymmetric Period（规避扩展型）" },
      ],
    },
    "lab-mi": {
      badge: "间奏篇 交互实验室",
      title: "音乐动机四大变换与展开技法听觉实验室（Musical Motives）",
      desc: "即时对比同一初始动机的调内移位、严格移位、倒影、逆行、逆行倒影、节奏扩大/减值与动机嵌套。",
      items: [
        { name: "调内移位 vs 严格移位", tag: "按音级 vs 按半音", desc: "先听 e 小调内按自然音阶移位的调内移位（留在调内、音程微变），再听精确保留半音数的严格移位（B–D–C♯ → C–E♭–D）。", mode: "cp", upper: [["E5",1],["F#5",1],["G5",1],["E5",1],["B4",1],["C5",1],["D5",1],["B4",1],["B4",1],["D5",1],["C#5",1],["C5",1],["Eb5",1],["D5",2]], lower: [["E3",4],["E3",4],["E3",3],["F3",4]], meta1: "调内移位保调性；严格移位保精确音程", meta2: "Tonal Transposition vs. Real Transposition" },
        { name: "四大轮廓变换（原形 / 移位 / 倒影 / 逆行 / RI）", tag: "P → T → I → R → RI", desc: "依次试听四音核心动机 C–E–D–G 的移位（高二度）、倒影（上下翻转）、逆行（倒放）与逆行倒影。", mode: "cp", upper: [["C5",1],["E5",1],["D5",1],["G5",2],["D5",1],["F#5",1],["E5",1],["A5",2],["C5",1],["Ab4",1],["Bb4",1],["F4",2],["G5",1],["D5",1],["E5",1],["C5",2]], lower: [["C3",5],["D3",5],["C3",5],["C3",5]], meta1: "原形上3下2上4 ｜ 倒影下3上2下4 ｜ 逆行首尾倒置", meta2: "Transposition / Inversion / Retrograde / RI" },
        { name: "节奏扩大与减值（Augmentation / Diminution）", tag: "慢放 2× vs 快放 0.5×", desc: "先听原速动机，再听所有时值拉长一倍的扩大版（沉稳庄重），最后听时值减半的减值版（紧张灵动）。", mode: "cp", upper: [["C5",2],["D5",1],["E5",1],["C5",2],["C5",4],["D5",2],["E5",2],["C5",4],["C5",1],["D5",1],["E5",1],["C5",1]], lower: [["C3",6],["C3",12],["C3",4]], meta1: "全音符时值按固定比例同步缩放", meta2: "原形 → 扩大（2×） → 减值（0.5×）" },
        { name: "重新配和声（舒伯特《幻日》原理）", tag: "旋律严格重复·调性色彩巨变", desc: "完全相同的旋律动机（C♯–B–C♯–D–C♯），先配明亮的 A 大调主和弦（C♯=^3），再配暗沉的 f♯ 小调（C♯=^5）！", mode: "chords", chords: [["A2","E3","A3","C#5"], ["A2","E3","A3","B4"], ["A2","E3","A3","C#5"], ["A2","E3","A3","D5"], ["A2","E3","A3","C#5"], ["F#2","C#3","A3","C#5"], ["F#2","C#3","A3","B4"], ["F#2","C#3","A3","C#5"], ["F#2","C#3","A3","D5"], ["F#2","C#3","A3","C#5"]], meta1: "同一旋律音高在不同和声语境中呈现明暗巨变", meta2: "Reharmonized Strict Repetition（A 大调 → f♯ 小调）" },
        { name: "动机嵌套（贝多芬 Op. 119 No. 2）", tag: "同一动机跨声部/跨尺度叠置", desc: "下方声部奏出慢速先上后下双辅助音（E–F–D–E），上方声部同步以其倒影减值形态（G–F♯–A–G）穿梭嵌套！", mode: "cp", upper: [["G5",1],["F#5",1],["A5",1],["G5",1],["G5",1],["F#5",1],["A5",1],["G5",1]], lower: [["E4",2],["F4",2],["D4",2],["E4",2]], meta1: "表层织体迥异，深层源自同一块动机材料", meta2: "Motivic Nesting（倒影 + 减值嵌套）" },
      ],
    },
    "lab-17": {
      badge: "第 17 章 交互实验室",
      title: "副属和弦、副导减七、离调半终止与对斜关系实验室",
      desc: "听辨转位副属和弦与副导减七和弦如何为任意大小三和弦打上“聚光灯”，对比自然阻碍终止与半音化阻碍终止，并警觉外声部对斜关系。",
      items: [
        { name: "平滑低音转位副属链", tag: "I – V6/5/IV – IV – V6/5/V – V – I", desc: "使用第一转位副属七和弦使低音呈平滑的半音级进上行（E–F–F♯–G），兼具强烈推进力与歌唱性。", mode: "chords", chords: [["C3","G3","C4","E4"], ["E3","G3","Bb3","C4"], ["F3","A3","C4","F4"], ["F#3","A3","C4","D4"], ["G3","B3","D4","G4"], ["C3","G3","C4","E4"]], meta1: "升音 F♯ 为 V 之临时导音；降音 B♭ 为 IV 之副属七音", meta2: "转位副属和弦（四音完整）" },
        { name: "副属 V6/5 vs 副导 vii°⁷ 对照", tag: "仅差一个半音·张力倍增", desc: "先听 V6/5/ii → ii 与 V6/5/V → V，再听将根音替换为小九度而成的副导减七 vii°⁷/ii → ii 与 vii°⁷/V → V。", mode: "chords", chords: [["C3","G3","C4","E4"], ["C#3","G3","A3","E4"], ["D3","F3","A3","D4"], ["C3","G3","C4","E4"], ["C#3","G3","Bb3","E4"], ["D3","F3","A3","D4"]], meta1: "同一低音 C♯，vii°⁷ 增加 B♭→A 半音倾向", meta2: "副属 V6/5⤻ vs 副导 vii°⁷⤻" },
        { name: "离调半终止（THC：V⁷/V → V）", tag: "属和弦获得解决感", desc: "普通半终止中 V 需要解决；而在离调半终止中，前接 V⁷/V 或 vii°⁷/V 使属和弦同时提供了稳固的解决感。", mode: "chords", chords: [["C3","G3","C4","E4"], ["F3","A3","C4","F4"], ["D3","F#3","C4","A4"], ["G2","G3","B3","G4"]], meta1: "升 ^4（F♯）强烈牵引至 ^5（G）", meta2: "Tonicized Half Cadence（THC）" },
        { name: "半音化阻碍终止（V – vii°⁷/vi – vi）", tag: "低音 G–G♯–A 半音填补", desc: "先听自然阻碍终止（V–vi），再听将属低音半音升高形成 vii°⁷/vi 强力聚焦 vi 的浓郁色彩。", mode: "chords", chords: [["C3","G3","C4","E4"], ["G2","G3","B3","D4"], ["A2","C4","C4","E4"], ["C3","G3","C4","E4"], ["G2","G3","C4","E4"], ["G#2","F3","B3","D4"], ["A2","E3","C4","E4"]], meta1: "G → G♯(vii°⁷/vi) → A(vi)", meta2: "Chromaticized Deceptive Cadence" },
        { name: "对斜关系警报（Cross Relation）", tag: "同声部预备（佳）vs 异声部跳进（忌）", desc: "前半段低音 C–C♯–D 同声部平滑半音经过；后半段低音 C 与高音 C♯ 分处两外声部产生刺耳对斜关系！", mode: "chords", chords: [["C3","G3","C4","E4"], ["C#3","G3","A3","E4"], ["D3","F3","A3","D4"], ["C3","G3","C4","E4"], ["A2","G3","A3","C#4"], ["D3","F3","A3","D4"]], meta1: "半音变化音应尽量由同一声部自然音预备", meta2: "同声部半音进行 vs 外声部对斜关系" },
      ],
    },
    "lab-18": {
      badge: "第 18 章 交互实验室",
      title: "近关系调、共同和弦转调与“登门槛技法”听觉实验室",
      desc: "听辨 G→D、a→C 与 E→B 经典近关系转调中共同和弦的无缝“换轨”，并学会精准分辨主调半终止（HC: I）与属调完满正格终止（PAC: V）。",
      items: [
        { name: "大调转属调（G 大调 I → D 大调 V）", tag: "共同和弦 vi = ii（属前）", desc: "e 小三和弦在 G 大调中为 vi，瞬间换轨成为 D 大调的属前和弦 ii，接终止四六与 PAC: V 无缝落定！", mode: "chords", chords: [["G2","G3","B3","D4"], ["E3","G3","B3","E4"], ["A2","A3","D4","F#4"], ["A2","A3","C#4","E4"], ["D3","A3","D4","D4"]], meta1: "新调特征音 C♯ 紧随共同和弦之后登场", meta2: "G: I – [vi / D: ii] – V6/4–5/3 – I (PAC: V)" },
        { name: "小调转关系大调（a 小调 i → C 大调 III）", tag: "共同和弦 VI = IV", desc: "F 大三和弦作为 a 小调的 VI 转化为 C 大调的属前 IV，随后 G♮ 取代 G♯ 并落定于明亮的 PAC: III。", mode: "chords", chords: [["A2","E3","A3","C4"], ["E2","E3","G#3","B3"], ["A2","E3","A3","C4"], ["F2","F3","A3","C4"], ["G2","G3","B3","D4"], ["C3","G3","C4","C4"]], meta1: "关键特征音：G♯（a 小调）让位于 G♮（C 大调）", meta2: "a: i – V – i – [VI / C: IV] – V – I (PAC: III)" },
        { name: "小调转小属调（a 小调 i → e 小调 v）", tag: "近关系调为小 v 非大 V", desc: "a 小调的 i 和弦本身即是 e 小调的属前 iv！引入 F♯ 与 D♯ 后顺势落于小属调 PAC: v。", mode: "chords", chords: [["A2","E3","A3","C4"], ["A2","E3","A3","C4"], ["B2","F#3","B3","D#4"], ["E2","E3","G3","E4"]], meta1: "小调近关系调为小属调 v（共享一升以内调号）", meta2: "a: [i / e: iv] – V – i (PAC: v)" },
        { name: "分辨 HC: I 与 PAC: V（莫扎特 K. 284）", tag: "属和弦 vs 属调性", desc: "前半段停在 D 大调的半终止（A 大三和弦作属和弦 V）；后半段经 G♯ 离调并稳稳落于 A 大调主和弦（PAC: V）！", mode: "chords", chords: [["D3","A3","D4","F#4"], ["G3","B3","D4","G4"], ["A2","A3","C#4","E4"], ["D3","A3","D4","F#4"], ["B2","F#3","B3","D4"], ["E3","G#3","B3","E4"], ["A2","A3","C#4","A4"]], meta1: "同样落于 A 大三和弦，前为属和弦、后为属调主和弦", meta2: "HC: I（m. 4） vs. PAC: V（m. 8）" },
        { name: "“登门槛技法”转调（EPM 先行确认）", tag: "共同和弦 → 新调 EPM → PAC", desc: "共同和弦之后先用转位嵌入式乐句模型（V4/2–I⁶）轻叩新调大门，再以原位完满正格终止一锤定音。", mode: "chords", chords: [["E3","G#3","B3","E4"], ["C#3","G#3","C#4","E4"], ["E3","F#3","A#3","C#4"], ["D#3","F#3","B3","B3"], ["E3","G#3","B3","E4"], ["F#2","F#3","A#3","C#4"], ["B2","F#3","B3","B3"]], meta1: "先提小请求（V4/2–I⁶），再提大请求（PAC: V）", meta2: "E: I – [vi / B: ii] – (V4/2–I⁶ EPM) – IV–V–I" },
      ],
    },
    "lab-19": {
      badge: "第 19 章 交互实验室",
      title: "四大自然音和声模进、连锁七和弦与副属模进实验室",
      desc: "一键对比 D2 (↓5,↑4)、D3 (↓4,↑2)、A2 (↓3,↑4)、A2 (↑5,↓4) 四大模进，并进阶聆听交替/连锁七和弦与副属和弦模进的炫彩升级。",
      items: [
        { name: "D2 (↓5,↑4) 下行五度循环", tag: "含第一转位平滑低音", desc: "最经典的巴洛克模进！每隔一个和弦用第一转位消除低音大跳，构成丰润的 10–6 外声部对位链。", mode: "chords", chords: [["C3","G3","C4","E4"], ["A2","F3","C4","F4"], ["B2","F3","B3","D4"], ["G2","E3","B3","E4"], ["A2","E3","A3","C4"], ["F2","D3","A3","D4"], ["G2","D3","G3","B3"], ["C3","E3","G3","C4"]], meta1: "每组原型低移自然二度，含一处三全音保调内", meta2: "D2 (↓5,↑4) with 6/3" },
        { name: "D3 (↓4,↑2) 帕赫贝尔 / 下行 5–6", tag: "级进下行三度链", desc: "巴洛克与流行音乐最脍炙人口的模进（I–V–vi–iii–IV–I–IV–V–I），转位后即构成级进低音的下行 5–6 模进。", mode: "chords", chords: [["C3","G3","C4","E4"], ["G2","G3","B3","D4"], ["A2","E3","A3","C4"], ["E2","E3","G3","B3"], ["F2","C3","F3","A3"], ["C3","C4","E4","G4"], ["F2","C3","F3","A3"], ["G2","D3","G3","B3"], ["C3","E3","G3","C4"]], meta1: "每组原型低移自然三度，高音成级进下行", meta2: "D3 (↓4,↑2)" },
        { name: "A2 (↓3,↑4) 上行 5–6 模进", tag: "低音步步攀升", desc: "每组原型高移自然二度；在静止低音上方作 5–6 运动即可避免平行五度，营造节节高升的昂扬张力。", mode: "chords", chords: [["C3","G3","C4","E4"], ["C3","A3","C4","E4"], ["D3","A3","D4","F4"], ["D3","B3","D4","F4"], ["E3","B3","E4","G4"], ["E3","C4","E4","G4"]], meta1: "低音 C–C–D–D–E–E 级进上行，上方 5–6 推进", meta2: "A2 (↓3,↑4) Ascending 5–6" },
        { name: "连锁七和弦 D2（《秋叶》原理）", tag: "全自然七和弦无缝咬合", desc: "除结尾主三和弦外，所有和弦均带自然音七音；两个上方声部交替承担“解决前七音 + 预备后七音”！", mode: "chords", chords: [["C3","G3","Bb3","Eb4"], ["F2","F3","A3","Eb4"], ["Bb2","F3","Ab3","D4"], ["Eb2","Eb3","G3","D4"], ["A2","Eb3","G3","C4"], ["D2","D3","F#3","C4"], ["G2","D3","G3","Bb3"]], meta1: "g 小调自然七和弦链：iv⁷–VII⁷–III⁷–VI⁷–iiø⁷–V⁷–i", meta2: "D2 (↓5,↑4) Interlocking Sevenths" },
        { name: "半音上行副属 A2 模进", tag: "低音 C–C♯–D–D♯–E", desc: "在 A2 (↓3,↑4) 上行模进的自然音支柱之间插入副属 V⁶ 和弦，把低音化作一条极具爆发力的半音攀升线！", mode: "chords", chords: [["C3","G3","C4","E4"], ["C#3","G3","A3","E4"], ["D3","F3","A3","D4"], ["D#3","A3","B3","F#4"], ["E3","G3","B3","E4"], ["G2","G3","B3","D4"], ["C3","G3","C4","E4"]], meta1: "半音经过低音充当临时导音逐级推进", meta2: "Applied-Chord Sequence: A2 with V⁶⤻" },
      ],
    },
    "lab-20": {
      badge: "第 20 章 交互实验室",
      title: "二部曲式结构推演与固定低音连续变奏实验室",
      desc: "听辨收拢性 vs 开放性二部曲式的调性闭环、再现二部曲式的“展开对比段→半终止→双重再现”戏剧弧线，以及巴洛克哀歌/恰空固定低音。",
      items: [
        { name: "收拢性 vs 开放性第一反复段", tag: "PAC: I（闭合）vs PAC: V（开放）", desc: "前半段停在主调完满正格终止（闭合→收拢性二部）；后半段转调停在属调 PAC: V（开放→开放性二部）。", mode: "chords", chords: [["C3","G3","C4","E4"], ["F3","A3","C4","F4"], ["G2","G3","B3","D4"], ["C3","G3","C4","C4"], ["C3","G3","C4","E4"], ["A2","A3","C4","E4"], ["D3","F#3","A3","D4"], ["G2","G3","B3","G4"]], meta1: "决定收拢性还是开放性的唯一路标：第一反复段末尾终止", meta2: "Sectional (PAC: I) vs. Continuous (PAC: V)" },
        { name: "再现二部曲式戏剧弧线", tag: "A → 展开对比段(HC: I) → 双重再现 A′", desc: "体验第一反复段转往属调、展开对比段悬停于主调半终止（积蓄期待），最后迎来旋律与主调的“双重再现”！", mode: "chords", chords: [["D3","A3","D4","F#4"], ["A2","A3","C#4","E4"], ["E3","G#3","B3","E4"], ["A2","A3","C#4","A4"], ["G3","B3","D4","G4"], ["E3","G3","B3","E4"], ["A2","A3","C#4","E4"], ["D3","A3","D4","F#4"], ["G3","B3","D4","G4"], ["A2","A3","C#4","E4"], ["D3","A3","D4","D4"]], meta1: "展开对比段必以主调 HC 收束以迎接双重再现", meta2: "Rounded Continuous Binary（|: A :||: B(HC) A′ :|）" },
        { name: "蒙特威尔第固定低音（哀歌低音）", tag: "A–G–F–E 连续变奏骨架", desc: "四小节下行小调哀歌低音循环往复，上方声部跨小节线自由呼吸、以正格终止缝合每轮变奏接缝。", mode: "chords", chords: [["A2","E3","A3","C4"], ["G2","E3","B3","D4"], ["F2","D3","A3","C4"], ["E2","E3","G#3","B3"], ["A2","E3","A3","C4"], ["G2","D3","B3","D4"], ["F2","C3","A3","C4"], ["E2","B2","G#3","B3"], ["A2","E3","A3","A3"]], meta1: "四音固定低音持续循环（Ground Bass）", meta2: "Continuous Variations on Ostinato" },
        { name: "贝多芬 WoO 80 恰空骨架", tag: "8 小节间接级进下行至 iv", desc: "c 小调低音经 C–B–B♭–A–A♭ 间接级进下行抵达 iv，接终止四六与 V–i，构成 32 段变奏坚不可摧的钢铁脊梁。", mode: "chords", chords: [["C3","G3","C4","Eb4"], ["B2","G3","D4","F4"], ["Bb2","G3","C4","E4"], ["A2","F3","C4","F4"], ["Ab2","F3","C4","F4"], ["G2","G3","C4","Eb4"], ["G2","G3","B3","D4"], ["C3","G3","C4","C4"]], meta1: "c 小调半音化间接级进下行固定和声", meta2: "Chaconne / Passacaglia（8-measure harmonic ostinato）" },
      ],
    },
    "lab-21": {
      badge: "第 21 章 交互实验室",
      title: "调式交替（♭^6 / ♭^3）、好莱坞终止与二级调式交替实验室",
      desc: "听辨大调借用同主音小调 ♭^6 与 ♭^3 形成的 iv、iiø6/5、♭VI、♭III、半音化级进下行低音与好莱坞变格终止，并区分二级调式交替 III♯/VI♯ 与副属和弦。",
      items: [
        { name: "属前调式交替（iv / iiø6/5）", tag: "♭^6 注入悲怆重力", desc: "先听自然音 I–IV–V–I，再听引入 ♭^6（A♭）的 I–iv–V–I 与 I–iiø6/5–V–I，感受 ♭^6 半音落向 ^5 的强烈牵引！", mode: "chords", chords: [["C3","G3","C4","E4"], ["F3","A3","C4","F4"], ["G2","G3","B3","D4"], ["C3","G3","C4","E4"], ["C3","G3","C4","E4"], ["F3","Ab3","C4","D4"], ["G2","G3","B3","D4"], ["C3","G3","C4","E4"]], meta1: "大调借用同主音小调 ♭^6（A♭ → G）", meta2: "T – PD(iv / iiø6/5) – D – T（调式交替）" },
        { name: "混合阻碍进行（V⁷ – ♭VI）", tag: "双降音级 ♭^6 与 ♭^3", desc: "V⁷ 意外落于降六级大三和弦 ♭VI（A♭–C–E♭），带来电影配乐般骤然深邃的色彩；♭VI 同样重复三音 ^1。", mode: "chords", chords: [["C3","G3","C4","E4"], ["G2","B3","D4","F4"], ["Ab2","C4","C4","Eb4"], ["F3","Ab3","C4","D4"], ["G2","G3","B3","D4"], ["C3","G3","C4","C4"]], meta1: "大调中同时引入 ♭^6 与 ♭^3，随后无缝接 iiø6/5", meta2: "V⁷ – ♭VI（混合阻碍进行）– iiø6/5 – V – I" },
        { name: "好莱坞终止（I – IV – iv – I）", tag: "^6 – ♭^6 – ^5 半音柔落", desc: "大调下属 IV 经由小下属 iv 落回主和弦，内声部 A–A♭–G 半音轻叹，是浪漫派与银幕配乐最催泪的变格柔情。", mode: "chords", chords: [["C3","G3","C4","E4"], ["F3","A3","C4","F4"], ["F3","Ab3","C4","F4"], ["C3","G3","C4","E4"]], meta1: "共同音 ^1 保持，^6–♭^6–^5 半音滑落", meta2: "Plagal Motion with Modal Mixture（IV–iv–I）" },
        { name: "大调半音化低音下行", tag: "I – V⁶ – vi – iv⁶ – V", desc: "在自然级进下行低音 ^1–^7–^6–^5 中插入 ♭^6（iv⁶），令大调也拥有弗里吉亚式的半音低音推进力！", mode: "chords", chords: [["C3","G3","C4","E4"], ["B2","G3","D4","G4"], ["A2","A3","C4","E4"], ["Ab2","F3","C4","F4"], ["G2","G3","B3","D4"], ["C3","G3","C4","C4"]], meta1: "低音 C–B–A–A♭–G 兼顾平滑与紧张度", meta2: "Chromaticized Step-Descent Bass in Major" },
        { name: "二级调式交替：III♯ vs 副属 V/vi", tag: "解决方向决定身份", desc: "同为 E 大三和弦：前半段解决至 vi（A 小调）故为副属 V/vi；后半段直接接 IV（F 大调）则为二级调式交替 III♯！", mode: "chords", chords: [["C3","G3","C4","E4"], ["E3","G#3","B3","E4"], ["A2","A3","C4","E4"], ["C3","G3","C4","E4"], ["E3","G#3","B3","E4"], ["F3","A3","C4","F4"]], meta1: "III♯（G♯ 并非导音，直接进行至 IV）", meta2: "V/vi → vi vs. III♯ → IV（Secondary Mixture）" },
      ],
    },
    "lab-22": {
      badge: "第 22 章 交互实验室",
      title: "变化共同和弦转调、半音共同音转调与等音 ♭VI 实验室",
      desc: "体验如何借助调式交替跨越近关系调边界，一键对比“变化共同和弦转调”与直接靠单音悬桥切换调性的“半音共同音转调”。",
      items: [
        { name: "变化共同和弦转调（A 大调 → C 大调 ♭III）", tag: "A: iv = C: ii（单向变化枢纽）", desc: "在 A 大调中借用调式交替小下属 iv（d 小三和弦），它瞬间成为远关系调 C 大调的自然音 ii，随即 V⁷–I 圆满落定！", mode: "chords", chords: [["A2","E3","A3","C#4"], ["D3","F3","A3","D4"], ["G2","G3","B3","F4"], ["C3","G3","C4","E4"]], meta1: "共同和弦在旧调为混合和弦，在新调为自然属前", meta2: "A: I – [iv / C: ii] – V⁷ – I（Chromatic Pivot）" },
        { name: "半音共同音转调（E 大调 → C 大调 ♭VI）", tag: "共同音 E 独挑大梁", desc: "E 大调主和弦（E–G♯–B）与 C 大调主和弦（C–E–G）无共同和弦，但紧扣共同音 E（旧调 ^1 = 新调 ^3）骤然变色！", mode: "chords", chords: [["E3","G#3","B3","E4"], ["E3","G#3","B3","E4"], ["C3","G3","C4","E4"], ["F3","A3","C4","F4"], ["G2","G3","B3","D4"], ["C3","G3","C4","C4"]], meta1: "三度关系调性（Chromatic Mediants）瞬间换景", meta2: "E: I ——(共同音 E)—— C: I – IV – V – I" },
        { name: "等音记谱的 ♭VI（E 大调 → C 大调 / B 大调 → G 大调）", tag: "避免多降号改用等音调", desc: "若原调已有多个升号（如 E 大调四个升号），转往 ♭VI 时用简洁的 C 大调而非十个降号的 D♭♭/C♭ 体系，听觉同样震撼。", mode: "chords", chords: [["B2","F#3","B3","D#4"], ["B2","F#3","B3","D#4"], ["G2","G3","B3","D4"], ["C3","G3","C4","E4"], ["D2","F#3","A3","D4"], ["G2","G3","B3","G4"]], meta1: "B 大调（5 升）借共同音 B 直接转入 G 大调（1 升）", meta2: "Enharmonically Spelled ♭VI（B → G）" },
        { name: "同主音调式色彩对比（笑与泪）", tag: "大小调交替刻画词乐双面", desc: "如同舒伯特《笑与泪》：完全相同的旋律轮廓在 A♭ 大调（欢笑）与 a♭ 小调（泪水）间来回切换，精准映射歌词情感。", mode: "chords", chords: [["Ab2","Eb3","Ab3","C4"], ["Eb2","G3","Bb3","Eb4"], ["Ab2","Eb3","Ab3","C4"], ["Ab2","Eb3","Ab3","Cb4"], ["Eb2","G3","Bb3","Eb4"], ["Ab2","Eb3","Ab3","Cb4"]], meta1: "仅改 ^3 与 ^6 两个音级，情绪瞬间由明转暗", meta2: "Text–Music Relations via Parallel Mode Mixture" },
      ],
    },
    "lab-23": {
      badge: "第 23 章 交互实验室",
      title: "拿波里六和弦（♭II⁶）、声部进行禁忌与等音转调实验室",
      desc: "听辨拿波里六和弦（♭II⁶）与自然 ii°⁶ 的强烈色彩反差，掌握 ♭^2 减三度下行至导音 ^7 的标志性旋律线条，并演练离调扩展与拿波里共同和弦转调。",
      items: [
        { name: "对比：自然 ii°⁶ vs 拿波里 ♭II⁶", tag: "仅降半音 ^2→♭^2", desc: "先听 c 小调自然属前 ii°⁶（F–A♭–D），再听将 D 降为 D♭ 构成大三和弦色彩的 ♭II⁶（F–A♭–D♭）——哀婉而高贵！", mode: "chords", chords: [["C3","G3","C4","Eb4"], ["F3","Ab3","D4","F4"], ["G2","G3","B3","D4"], ["C3","G3","C4","C4"], ["C3","G3","C4","Eb4"], ["F3","Ab3","Db4","F4"], ["G2","G3","B3","D4"], ["C3","G3","C4","C4"]], meta1: "♭II⁶ 重复低音 ^4（F），高音 D♭ ↘ B♮（减三度）", meta2: "i – ii°⁶ – V – i vs. i – ♭II⁶ – V – i" },
        { name: "♭II⁶ → V6/4–5/3 → i（巧避平行五度）", tag: "让 ♭^2 先经 ^1 再落 ^7", desc: "插入终止四六和弦 V6/4（C 音居间过渡），不仅令音响更宏阔，而且让 ♭^2（D♭）平滑级进下行 D♭–C–B♮，彻底化解减三度！", mode: "chords", chords: [["C3","G3","C4","Eb4"], ["F3","Ab3","Db4","F4"], ["G2","G3","C4","Eb4"], ["G2","G3","B3","D4"], ["C3","G3","C4","C4"]], meta1: "高音或内声部切勿出现 ♭^2–^1 伴低音 ^4–^5 形成平行五度", meta2: "i – ♭II⁶ – V6/4–5/3 – i" },
        { name: "♭II⁶ → vii°⁷/V → V → i", tag: "低音 F–F♯–G 半音爬升", desc: "在 ♭II⁶ 与属和弦之间插入副导减七 vii°⁷/V，让低音呈 ^4–♯^4–^5 半音推进，同时将 D♭ 留作减七和弦的 E♭/C 色彩过渡。", mode: "chords", chords: [["C3","G3","C4","Eb4"], ["F3","Ab3","Db4","F4"], ["F#3","A3","C4","Eb4"], ["G2","G3","B3","D4"], ["C3","G3","C4","C4"]], meta1: "低音 ^4(F) – ♯^4(F♯) – ^5(G) 凌厉半音推进", meta2: "i – ♭II⁶ – vii°⁷/V – V – i" },
        { name: "离调扩展原位拿波里（V6/5/♭II → ♭II）", tag: "远方孤岛般的原位 ♭II", desc: "用副属和弦 V6/5/♭II 为 ♭II 打上聚光灯，使拿波里得以稳固的原位形态登场，随后再转入第一转位 ♭II⁶ 回归属和弦。", mode: "chords", chords: [["C3","G3","C4","Eb4"], ["C3","Gb3","Ab3","Eb4"], ["Db3","F3","Ab3","Db4"], ["F3","Ab3","Db4","F4"], ["G2","G3","B3","D4"], ["C3","G3","C4","C4"]], meta1: "原位 ♭II 借副属离调获短暂“主和弦”地位", meta2: "i – [V6/5/♭II – ♭II] – ♭II⁶ – V – i" },
        { name: "拿波里共同和弦转调（c 小调 → D♭ 大调）", tag: "旧调 ♭II = 新调 I（半音上移）", desc: "正如舒伯特《四重奏乐章》D. 703：c 小调的 ♭II（D♭ 大三和弦）直接充当共同和弦，将全曲戏剧性地推入上方半音的 D♭ 大调！", mode: "chords", chords: [["C3","G3","C4","Eb4"], ["F3","Ab3","Db4","F4"], ["Ab2","Ab3","C4","Gb4"], ["Db3","F3","Ab3","Db4"]], meta1: "旧调变化属前 ♭II⁶ = 新调 I⁶，一步跨入远关系调", meta2: "c: i – [♭II⁶ / D♭: I⁶] – V⁷ – I" },
      ],
    },
    "lab-24": {
      badge: "第 24 章 交互实验室",
      title: "三种增六和弦、半音声部交换与 Ger6/5 ↔ V⁷ 等音双关实验室",
      desc: "逐层体会增六和弦融合调式交替（♭^6↘^5）与离调（♯^4↗^5）的双重动力，听辨 It⁶、Fr4/3、Ger6/5 与 Ger⁷，并亲耳解锁最迷人的音乐双关：Ger6/5 ↔ V⁷ 等音转换！",
      items: [
        { name: "四步进阶生成大调增六和弦", tag: "IV⁶ → vii°⁶/V → iv⁶ → It⁶", desc: "依次聆听：①双全音 IV⁶–V；②高音半音 vii°⁶/V–V；③低音半音 iv⁶–V；④双向半音夹击的增六和弦 It⁶–V！", mode: "chords", chords: [["A2","F3","C4","F4"], ["G2","G3","B3","G4"], ["A2","F#3","C4","F#4"], ["G2","G3","B3","G4"], ["Ab2","F3","C4","F4"], ["G2","G3","B3","G4"], ["Ab2","C4","C4","F#4"], ["G2","B3","D4","G4"]], meta1: "♭^6 ↘ ^5 与 ♯^4 ↗ ^5 反向向外扩张至 ^5 纯八度", meta2: "融合调式交替与副属离调的最强属前和弦" },
        { name: "三种风味对照：It⁶ / Fr4/3 / Ger6/5", tag: "重复 ^1 ｜ 加 ^2 ｜ 加 ♭^3", desc: "均含 ♭^6–^1–♯^4：① It⁶ 简洁锐利（重 ^1）；② Fr4/3 加入 ^2 产生大二度辛辣撞击；③ Ger6/5 加入 ♭^3 丰满醇厚（需接 V6/4 避平行五度）。", mode: "chords", chords: [["Ab2","C4","C4","F#4"], ["G2","B3","D4","G4"], ["Ab2","C4","D4","F#4"], ["G2","B3","D4","G4"], ["Ab2","C4","Eb4","F#4"], ["G2","C4","Eb4","G4"], ["G2","B3","D4","G4"]], meta1: "小调仅 1 个变音；大调 It⁶/Fr4/3 需 2 个，Ger6/5 需 3 个", meta2: "It⁶ → V ｜ Fr4/3 → V ｜ Ger6/5 → V6/4–5/3" },
        { name: "半音声部交换与德国减三度 Ger⁷", tag: "Ger6/5 – P6/4 – Ger⁷ – V", desc: "将 Ger6/5 的外声部 ♭^6 与 ♯^4 经由经过四六和弦上下互换，得到低音为 ♯^4 的德国减三度和弦 Ger⁷，大幅拉伸属前悬念！", mode: "chords", chords: [["Ab2","C4","Eb4","F#4"], ["G2","C4","Eb4","G4"], ["F#2","C4","Eb4","Ab4"], ["G2","B3","D4","G4"]], meta1: "增六度（A♭–F♯）转位为减三度（F♯–A♭）", meta2: "Ger6/5 – P6/4 – Ger⁷ – V（增六度↔减三度声部交换）" },
        { name: "等音音乐双关：Ger6/5 ↔ V⁷（c 小调 ↔ D♭ 大调）", tag: "同一音响·两种命运", desc: "完全相同的四个琴键（A♭–C–E♭–F♯/G♭）：前半段按 F♯↗G 解决为 c 小调属和弦；后半段改写为 G♭↘F，魔术般跃入拿波里调 D♭ 大调！", mode: "chords", chords: [["C3","G3","C4","Eb4"], ["Ab2","C4","Eb4","F#4"], ["G2","C4","Eb4","G4"], ["G2","B3","D4","G4"], ["C3","G3","C4","Eb4"], ["Ab2","C4","Eb4","Gb4"], ["Db3","Db4","F4","F4"]], meta1: "F♯ 向上半音解决至 G（增六） vs. G♭ 向下级进解决至 F（七音）", meta2: "Enharmonic Reinterpretation：c: Ger6/5 = D♭: V⁷" },
      ],
    },
    "lab-25": {
      badge: "第 25 章 交互实验室",
      title: "三部曲式收拢类型、结缔组织（连接/再连接/尾声）与复三部实验室",
      desc: "听辨三部曲式 B 段如何以独立调性与性格区别于再现二部曲式的离题段，并体验小尾声、连接部、再连接部与尾声的调性职能。",
      items: [
        { name: "三部曲式 A→B 调性明暗对比", tag: "g 小调（i）→ 同主音 G 大调（I）", desc: "如同海伦娜·塔姆《钢琴小品》No. 2：A 段稳居 g 小调，B 段切换至同主音 G 大调并改变织体与性格，构成真正独立的大段。", mode: "chords", chords: [["G2","G3","Bb3","D4"], ["C3","G3","C4","Eb4"], ["D2","F#3","A3","D4"], ["G2","G3","Bb3","G4"], ["G2","G3","B3","D4"], ["C3","G3","C4","E4"], ["D2","F#3","A3","D4"], ["G2","G3","B3","G4"]], meta1: "大调 B 段常见 IV/vi/iv/♭VI/i；小调常见 III/iv/VI/I", meta2: "Composite Ternary Form（A – B – A′）" },
        { name: "小尾声（主持续音）→ 连接部（转离主调）", tag: "先巩固 G 大调，再引向 e 小调 V⁷", desc: "先在正格终止后以主持续音（G–C6/4–G）消化能量构成小尾声；随后不稳定化并推向 B⁷（e 小调属七），搭建通往 B 段的桥梁！", mode: "chords", chords: [["G2","G3","B3","D4"], ["G2","G3","C4","E4"], ["G2","G3","B3","D4"], ["A2","F#3","C4","E4"], ["B2","F#3","A3","D#4"], ["E2","G3","B3","E4"]], meta1: "小尾声必在正格终止之后；连接部必离开主调", meta2: "PAC: I → Codetta（稳）→ Transition（离）→ B（vi）" },
        { name: "再连接部（非主调 → 主调属持续音）", tag: "从 e 小调折返 G 大调 D⁷", desc: "B 段在 e 小调高潮消退后转向主调 G 大调的属持续音（D⁷），宛如拉紧弓弦，强烈预告 A′ 段即将满载归来！", mode: "chords", chords: [["E2","G3","B3","E4"], ["A#2","G3","C4","E4"], ["B2","G3","B3","E4"], ["D2","A3","C4","F#4"], ["D2","A3","C4","F#4"], ["G2","G3","B3","D4"]], meta1: "再连接部只可能出现在 B 段与最终 A/A′ 段之间", meta2: "B（vi）→ Retransition（V⁷ of I）→ A′（I）" },
        { name: "完全收拢（A॥B॥A॥）vs 部分收拢（A॥BA॥）", tag: "双竖线 ॥ = 本段 PAC 收拢", desc: "前半段小步舞曲—三声中部曲式中 A、B 均自成完满收拢（A॥B॥A॥）；后半段 B 段悬停于属和弦开放接入再现（A॥BA॥）。", mode: "chords", chords: [["C3","G3","C4","E4"], ["G2","G3","B3","D4"], ["C3","G3","C4","C4"], ["F3","A3","C4","F4"], ["C3","G3","Bb3","E4"], ["F3","A3","C4","F4"], ["F3","A3","C4","F4"], ["G2","G3","B3","D4"], ["C3","G3","C4","E4"]], meta1: "小步舞曲—三声中部曲式几乎总是复完全收拢性三部曲式", meta2: "Fully Sectional（A॥B॥A॥）vs. Partly Sectional（A॥BA॥）" },
      ],
    },
    "lab-26": {
      badge: "第 26 章 交互实验室",
      title: "五部与七部回旋曲式调性拱桥与叠句/插部交替实验室",
      desc: "听辨五部回旋曲（ABACA）与七部回旋曲（ABACABA）的调性交替规律，感受 B₂ 在七部回旋中回归主调的奏鸣式和解魅力。",
      items: [
        { name: "五部古回旋曲轨迹（库普兰 g 小调）", tag: "A₁(i) – B(III) – A₂(i) – C(VII→v) – A₃(i)", desc: "三个叠句稳锚主调 g 小调，第一插部奔向明亮关系大调 B♭（III），第二插部途经 F（VII）与 d 小调（v），最后回归 g 小调。", mode: "chords", chords: [["G2","G3","Bb3","D4"], ["Bb2","F3","Bb3","D4"], ["G2","G3","Bb3","D4"], ["F2","F3","A3","C4"], ["D2","F3","A3","D4"], ["G2","G3","Bb3","G4"]], meta1: "叠句锚定主调，插部游历不同非主调", meta2: "Five-Part Rondo（A₁BA₂CA₃）" },
        { name: "19 世纪五部回旋曲轨迹（I – IV – I – V – I）", tag: "鲜明性格与调性反差", desc: "A₁ 主调沉吟、B 段转入明朗下属调 IV、A₂ 回归主调、C 段跃入属调 V，最终 A₃ 圆满归家。", mode: "chords", chords: [["C3","G3","C4","E4"], ["F3","A3","C4","F4"], ["C3","G3","C4","E4"], ["G2","G3","B3","D4"], ["C3","G3","C4","C4"]], meta1: "阿尔瓦雷斯《黄昏之歌》经典大调五部布局", meta2: "I → IV → I → V → I" },
        { name: "七部回旋曲对称拱桥（ABA–C–ABA）", tag: "B₁(V) → C(vi) → B₂(I 主调和解！)", desc: "以厚重的 C 段为拱顶石，关键特征是第二次登场的插部 B₂ 不再留在 V 级调，而是回归主调 I——埋下奏鸣原则的伏笔！", mode: "chords", chords: [["C3","G3","C4","E4"], ["G2","G3","B3","D4"], ["C3","G3","C4","E4"], ["A2","E3","A3","C4"], ["C3","G3","C4","E4"], ["C3","G3","C4","E4"], ["C3","G3","C4","C4"]], meta1: "七部回旋独有特征：B₁（非主调）→ B₂（回归主调）", meta2: "Seven-Part Rondo：A₁B₁A₂ C A₃B₂A₄" },
      ],
    },
    "lab-27": {
      badge: "第 27 章 交互实验室",
      title: "奏鸣原则调性和解、假再现、下属调再现与尾声未竟之业实验室",
      desc: "一键听遍奏鸣曲式“确立冲突（呈示部）→ 升级张力（展开部）→ 调性和解（再现部）”的核心戏剧弧线，并体验海顿、莫扎特与贝多芬的三大奏鸣曲奇招！",
      items: [
        { name: "小调奏鸣曲完整弧线（贝多芬 Op. 49 No. 1）", tag: "呈示(i→III) → 展开(VI→iv→V) → 再现(i→i)", desc: "呈示部在 g 小调与关系大调 B♭ 间确立冲突；展开部借 E♭、c 小调与增六和弦冲向属持续音；再现部将 STA 主题转入幽暗的 g 小调达成和解！", mode: "chords", chords: [["G2","G3","Bb3","D4"], ["Bb2","F3","Bb3","D4"], ["Eb3","G3","Bb3","Eb4"], ["C3","G3","C4","Eb4"], ["Eb3","G3","Bb3","C#4"], ["D2","F#3","A3","D4"], ["G2","G3","Bb3","D4"], ["D2","F#3","C4","D4"], ["G2","G3","Bb3","G4"]], meta1: "小调奏鸣原则：呈示部 III（大调）→ 再现部 i（小调）", meta2: "Exposition(i→III) | Development(→V) | Recapitulation(i→i)" },
        { name: "海顿式“假再现”（Op. 33 No. 1）", tag: "b 小调乐曲中冒牌 A 大调闯入", desc: "展开部先在 f♯ 小调属和弦上佯装再连接，随后竟冒出一个错误主音且错误调式的 A 大调假再现！最后才由真正再连接部导回 b 小调。", mode: "chords", chords: [["B2","F#3","B3","D4"], ["C#3","G#3","B3","E#4"], ["A2","E3","A3","C#4"], ["F#2","F#3","A#3","C#4"], ["B2","F#3","B3","D4"]], meta1: "假再现在展开部中途用错误调性提前奏响 FTA 主题", meta2: "False Recapitulation（V/v → VII 大调冒牌 → 真 V → i）" },
        { name: "莫扎特“下属调再现”（K. 545）", tag: "呈示 I→V（↑5）｜ 再现 IV→I（↑5）", desc: "呈示部从 C 大调上行五度至 G 大调；再现部打破常规从下属调 F 大调（IV）起步，保持完全对称的“上行五度”最终令 STA 落回主调 C！", mode: "chords", chords: [["C3","G3","C4","E4"], ["G2","G3","B3","D4"], ["F3","A3","C4","F4"], ["G2","G3","B3","D4"], ["C3","G3","C4","C4"]], meta1: "既增添调性变化，又完美遵守奏鸣原则（STA 仍在主调）", meta2: "Subdominant Return：Exp(I→V) ｜ Recap(IV→I)" },
        { name: "贝多芬《华尔斯坦》再现部奇招与尾声和解", tag: "E(III♯)下移五度得 A(VI♯)→vi→C(I)", desc: "呈示部 STA 位于罕见的 E 大调（III♯），再现部下移五度意外落到 A 大调（VI♯），靠后句转 a 小调才千钧一发滑回 C 大调 PAC，由尾声补全和解！", mode: "chords", chords: [["C3","G3","C4","E4"], ["E3","G#3","B3","E4"], ["A2","E3","A3","C#4"], ["A2","E3","A3","C4"], ["F3","A3","D4","F4"], ["G2","G3","B3","D4"], ["C3","G3","C4","C4"]], meta1: "尾声不再只是“尾巴”，而是了结未竟之业的关键章节", meta2: "Waldstein：Exp(I→III♯) ｜ Recap(I→VI♯→vi→I) ｜ Coda(完整 STA in I)" },
      ],
    },
    "lab-28": {
      badge: "第 28 章 交互实验室",
      title: "减七和弦四向等音解决、互逆过程与共同音/变化属和弦实验室",
      desc: "亲耳体验同一个减七和弦如何以四种不同拼法奔向四个调性，分辨“f 小调 i–V vs C 大调 iv–I”的互逆模糊，以及 CT°⁷、V♯⁵⁷、FrV4/3 与增三和弦。",
      items: [
        { name: "同一减七和弦的四向等音解决", tag: "B–D–F–A♭ → C / A / F♯ / E♭", desc: "四个完全相同的琴键，仅因各自被视作不同导音，便能顺畅奔向相距小三度的四个调性（C、A、F♯、E♭）！", mode: "chords", chords: [["B2","D4","F4","Ab4"], ["C3","E4","G4","C5"], ["B2","D4","F4","G#4"], ["A2","C#4","E4","A4"], ["B2","D4","E#4","G#4"], ["A#2","C#4","F#4","A#4"], ["Cb3","D4","F4","Ab4"], ["Bb2","Eb4","G4","Bb4"]], meta1: "减七和弦均分八度为 4 个小三度，全音域仅 3 种独立音级组合", meta2: "Enharmonic Diminished Seventh（4-Way Resolution）" },
        { name: "互逆过程（肖邦《革命》结尾原理）", tag: "f 小调 i–V（HC）vs C 大调 iv–I（PC）", desc: "先听孤立的 Fm–C 二和弦，再先后置入 f 小调语境（听作半终止）与 C 大调语境（听作调式交替变格终止）！", mode: "chords", chords: [["F3","Ab3","C4","F4"], ["C3","G3","C4","E4"], ["F3","Ab3","C4","F4"], ["Bb2","Db4","F4","Bb4"], ["C3","G3","C4","E4"], ["C3","G3","C4","E4"], ["G2","G3","B3","D4"], ["F3","Ab3","C4","F4"], ["C3","G3","C4","E4"]], meta1: "同一进行在两种听法间彻底互换 T/PD/D 功能", meta2: "Reciprocal Process（f: i–V ↔ C: iv–I）" },
        { name: "共同音减七 CT°⁷ vs 副导 vii°⁷/ii", tag: "保持解决和弦根音 vs 四声部全动", desc: "前半段减七包含 E 并保持不动解决至 E 属和弦（CT°⁷）；后半段同一减七四声部全动解决至 b 小调（vii°⁷/ii）！", mode: "chords", chords: [["A2","E3","A3","C#4"], ["A#2","E3","G3","C#4"], ["B2","E3","G#3","D4"], ["A2","E3","A3","C#4"], ["A#2","E3","G3","C#4"], ["B2","D3","F#3","B3"]], meta1: "切勿把 vii°⁷/V → V6/4–5/3 误判为 CT°⁷（四六为延留音）", meta2: "CT°⁷ → V4/3 vs. vii°⁷/ii → ii" },
        { name: "变化属七和弦：V♯⁵⁷ 与 FrV4/3 → I", tag: "赋予 V⁷ 第三个半音倾向音", desc: "先听升五音 V♯⁵⁷（D♯ ↗ E，主和弦重三音），再听降五音第二转位 FrV4/3（D♭ ↘ C，增六度直入主和弦）！", mode: "chords", chords: [["C3","G3","C4","E4"], ["G2","B3","D#4","F4"], ["C3","C4","E4","E4"], ["C3","G3","C4","E4"], ["Db3","G3","B3","F4"], ["C3","G3","C4","E4"]], meta1: "FrV4/3 与法国增六同构，但解决至主和弦而非属和弦", meta2: "Altered Dominants：V♯⁵⁷ → I ｜ FrV4/3 → I" },
        { name: "李斯特《灰云》半音下行增三和弦", tag: "对称正三角形瓦解调性", desc: "增三和弦均分八度为 3 个大三度（全音域仅 4 种独立形态），连续半音滑行令调性中心彻底云雾化！", mode: "chords", chords: [["G3","B3","D#4"], ["F#3","A#3","D4"], ["F3","A3","C#4"], ["E3","G#3","C4"], ["Eb3","G3","B3"]], meta1: "对称和弦脱离功能语境后即消解主音引力", meta2: "Pervasive Augmented Triads（Symmetry → Ambiguity）" },
      ],
    },
    "lab-29": {
      badge: "第 29 章 交互实验室",
      title: "半音模进、公共马车进行（Omnibus）与八度均分（Giant Steps）实验室",
      desc: "对比不对称自然音模进与对称半音模进，亲耳乘上“公共马车进行（Omnibus）”，并体验约翰·科尔特兰《巨步》的大三度八度均分架构！",
      items: [
        { name: "自然音 D3 vs 半音模进 DM2", tag: "锚定 G 大调 vs 螺旋脱离调性", desc: "先听自然音 D3 (↓4,↑2)（大小三和弦随调内自动调整），再听严格精确移位的半音 DM2 (↓P4,↑m3)（清一色大三和弦不断滑离原调）！", mode: "chords", chords: [["G2","G3","B3","D4"], ["D3","F#3","A3","D4"], ["E3","G3","B3","E4"], ["B2","F#3","B3","D4"], ["G2","G3","B3","D4"], ["D3","F#3","A3","D4"], ["F2","F3","A3","C4"], ["C3","E3","G3","C4"], ["Eb2","Eb3","G3","Bb3"], ["Bb2","D3","F3","Bb3"]], meta1: "半音模进的移位音程与和弦性质均保持绝对精确", meta2: "Diatonic D3 vs. Chromatic DM2 (↓P4,↑m3)" },
        { name: "公共马车进行（The Omnibus）", tag: "每隔三和弦遇原位 V⁷（小三度均分）", desc: "利用半音声部交换的不协和延长，每隔三个和弦接连驶过 C⁷、E♭⁷、G♭⁷、A⁷ 最终绕回 C⁷，将八度完美均分为四个小三度！", mode: "chords", chords: [["C3","G3","Bb3","E4"], ["B2","G3","B3","F4"], ["Bb2","G3","C4","F#4"], ["Eb3","G3","Db4","Bb4"], ["D3","Ab3","D4","Bb4"], ["Db3","A3","Eb4","Bb4"], ["Gb3","Bb3","E4","Db5"], ["C3","G3","Bb3","E4"]], meta1: "声部反向半音展开，两声部保持共同音", meta2: "Omnibus Progression（Equal Minor-Third Division）" },
        { name: "大三度八度均分：科尔特兰《巨步》", tag: "B → G → E♭ → G → B（3 × 4 = 12）", desc: "调号相差四个升降号的远关系调性以大三度（巨步）均分八度，每个调性均由前置的 ii⁷–V⁷ 闪电聚焦！", mode: "chords", chords: [["B2","F#3","B3","D#4"], ["D3","F#3","C4","A4"], ["G2","G3","B3","D4"], ["Bb2","F3","Ab3","D4"], ["Eb2","G3","Bb3","Eb4"], ["A2","G3","C4","E4"], ["D3","F#3","C4","A4"], ["G2","G3","B3","D4"], ["F#2","E3","A#3","C#4"], ["B2","F#3","B3","D#4"]], meta1: "三组大三度绕开传统属/下属不对称框架", meta2: "Equal Major-Third Division（Coltrane Changes）" },
        { name: "小三度八度均分模进（C–E♭–F♯–A–C）", tag: "4 × 3 = 12（四个小三度）", desc: "每组以 V⁷→I 确立调性后，借经过减三度和弦以双外声部半音平滑滑入上方小三度的新调属和弦，绕行四步归位！", mode: "chords", chords: [["C3","G3","C4","E4"], ["Bb2","F3","Ab3","D4"], ["Eb3","G3","Bb3","Eb4"], ["C#3","G#3","B3","E#4"], ["F#3","A#3","C#4","F#4"], ["E3","G#3","B3","D4"], ["A2","A3","C#4","E4"], ["G2","G3","B3","F4"], ["C3","G3","C4","E4"]], meta1: "八度五大均分：2×6 / 3×4 / 4×3 / 6×2 / 12×1", meta2: "Sequential Progression（Minor-Third Cycle）" },
      ],
    },
    "lab-30": {
      badge: "第 30 章 交互实验室",
      title: "扩展三度/四五度叠置音响与五大音阶集合（教会调式/五声/全音/六声/八声）实验室",
      desc: "一键听遍 20 世纪后调性色彩库：拉威尔高叠延伸和弦、升九度分裂三音、四/五度叠置和声，以及自然调式、五声、全音阶、六声音阶与八声音阶集合！",
      items: [
        { name: "扩展三度、加六度与升九度和弦", tag: "9/11/13 音 · add6 · 7♯9 分裂三音", desc: "依次聆听：① C 大加六（马勒终曲色彩）；② G13 满载延伸属和弦；③ C7♯9 升九度和弦（E 与 D♯/E♭ 分裂三音共鸣）！", mode: "chords", chords: [["C3","E3","G3","A3"], ["G2","F3","A3","B3","E4"], ["C3","E3","Bb3","D#4"], ["C3","E3","G3","C4"]], meta1: "附加六度直接附于三和弦；十三音须叠于七和弦之上", meta2: "Extended Tertian / Added-Sixth / Sharp-Ninth" },
        { name: "非三度叠置：四度叠置 vs 五度叠置", tag: "Quartal（E–A–D–G–C）vs Quintal（B♭–F–C）", desc: "先听塔尼亚·莱昂式通透宏阔的五度叠置和声，再听巴托克式棱角清新的四度叠置和声——五个纯五度叠置恰构成五声音阶集合！", mode: "chords", chords: [["Bb3","F4","C5"], ["Ab3","Eb4","Bb4"], ["Ab2","Eb3","Bb3","F4","C5"], ["G3","C4","F4"], ["E3","A3","D4","G4","C5"]], meta1: "脱离三度叠置束缚，开启现代清澈空灵音色", meta2: "Non-Tertian Sonorities（Quintal & Quartal）" },
        { name: "全音阶集合 WT_even（{02468t}）", tag: "两全音间距增三和弦合璧·仅 2 种", desc: "全由全音构成，不含任何半音、纯四度与纯五度，极度对称且无法旋转出新调式（如贝尔格《夜》朦胧迷雾）。", mode: "cp", upper: [["C4",1],["D4",1],["E4",1],["F#4",1],["G#4",1],["A#4",1],["C5",2]], lower: [["C3",4],["D3",4]], meta1: "仅有 WT_even（偶数音级）与 WT_odd（奇数音级）两种", meta2: "Whole-Tone Collection（6-Note Symmetrical）" },
        { name: "六声音阶集合 HEX0,1（{014589}）", tag: "两半音间距增三和弦合璧·含 6 三和弦", desc: "半音与小三度交替（1–3–1–3–1–3），全音域共 4 种；每个 HEX 集合内竟藏着 3 个大三和弦与 3 个小三和弦！", mode: "chords", chords: [["C4","E4","G#4"], ["C#4","F4","A4"], ["A3","C#4","E4"], ["A3","C4","E4"], ["F3","A3","C4"], ["F3","Ab3","C4"], ["Db3","F3","Ab3"], ["C#3","E3","G#3"]], meta1: "共有 HEX0,1 / HEX1,2 / HEX2,3 / HEX3,4 四种", meta2: "Hexatonic Collection（6-Note Symmetrical）" },
        { name: "八声音阶集合 OCT0,1（{0134679t}）", tag: "两减七和弦合璧·半全交替·仅 3 种", desc: "每小三度自我重合一次，内含 4 大三、4 小三、4 属七、4 法国增六和弦（如梅西安与丽贝卡·克拉克的三全音对峙大三和弦）！", mode: "chords", chords: [["C4","Eb4","Gb4","A4"], ["C#4","E4","G4","Bb4"], ["C4","E4","G4"], ["F#4","A#4","C#5"], ["Eb4","G4","Bb4"], ["A4","C#5","E5"]], meta1: "共有 OCT0,1 / OCT1,2 / OCT2,3 三种", meta2: "Octatonic Collection（8-Note Symmetrical）" },
      ],
    },
    "lab-31": {
      badge: "第 31 章 交互实验室",
      title: "音级集合、镜像倒影、不变量与原型形式 (0146) 听觉实验室",
      desc: "听辨韦伯恩半音对四音组、巴托克围绕隐形轴 E4 的音高空间镜像倒影，以及露丝·克劳福德《第九前奏曲》中穿梭全曲的 (0146) 集合类！",
      items: [
        { name: "韦伯恩 Op. 5 两震音四音组对比", tag: "{B,C,E,F} (0156) vs {B,C,F,F♯} (0167)", desc: "两个幽冷震音和弦均由一对半音构成：前者两半音相距纯四度，后者仅拉宽半音至三全音，且 [0167] 构成回文对称（1–5–1）！", mode: "chords", chords: [["B3","C4","E4","F4"], ["B3","C4","F4","F#4"], ["B3","C4","E4","F4"], ["B3","C4","F4","F#4"]], meta1: "[0167] 具备倒影对称性，仅有 6 种独立变换而非 24 种", meta2: "Pitch-Class Sets：(0156) vs. (0167)" },
        { name: "音高空间镜像倒影（巴托克《主题与倒影》）", tag: "以隐形音高 E4 为对称轴", desc: "右手上行多少半音，左手便以 E4 为镜精准下行同样多半音（OPI 全部反号）——试听这种严丝合缝的镜面扩张！", mode: "cp", upper: [["F4",1],["G4",1],["A4",1],["B4",1],["A4",1],["G4",1],["F4",2]], lower: [["Eb4",1],["Db4",1],["B3",1],["A3",1],["B3",1],["Db4",1],["Eb4",2]], meta1: "F4/E♭4(±1) → G4/D♭4(±3) → A4/B3(±5) → B4/A3(±7)", meta2: "Mirror Inversion in Pitch Space（Axis = E4）" },
        { name: "音级空间倒影与原型形式 (0146)", tag: "克劳福德 [9t13] ↔ I4 [1367]", desc: "两个四音组均由左手大二度（IC2）与右手大七度（IC1）叠置而成，经 I4 倒影彼此互换，同归“全音程向量 <111111>”的集合类 (0146)！", mode: "chords", chords: [["A2","B2","C#4","D#4"], ["C#3","D#3","F#4","G4"], ["A2","B2","Eb4","E4"], ["C#3","D#3","G4","G#4"]], meta1: "(0146) 为全音程四音组：IC 向量 <111111>，6 种音程类各占 1 个", meta2: "Set Class (0146)：[9t13] —I4→ [1367]" },
      ],
    },
    "lab-32": {
      badge: "第 32 章 交互实验室",
      title: "十二音序列（P/I/R/RI）、贝尔格/韦伯恩传奇序列与复节拍实验室",
      desc: "听辨四大二十世纪里程碑式十二音序列——贝尔格《小提琴协奏曲》三和弦序列、勋伯格《圆舞曲》、韦伯恩 Op. 24 全衍生 (014) 序列与贝尔格《抒情组曲》全音程对称序列！",
      items: [
        { name: "贝尔格《小提琴协奏曲》序列", tag: "四组交替大小三和弦 + 全音尾", desc: "最富抒情调性回响的十二音序列：依次串联 g 小三、D 大三、a 小三、E 大三，最后以四个全音（B–C♯–E♭–F）滑入巴赫众赞歌！", mode: "cp", upper: [["G3",1],["Bb3",1],["D4",1],["F#4",1],["A4",1],["C5",1],["E5",1],["G#5",1],["B5",1],["C#5",1],["Eb5",1],["F5",2]], lower: [["G2",3],["D3",3],["A2",3],["B2",4]], meta1: "兼顾全十二音无重复与浓郁调性三和弦联想", meta2: "Alban Berg, Violin Concerto（1935）Row" },
        { name: "勋伯格《圆舞曲》Op. 23 No. 5 序列", tag: "WT_odd(1–4) + WT_even(5–9) + 五声(10–12)", desc: "历史上最早的完整十二音作品之一！序列前四音属奇数全音阶，中五音属偶数全音阶，末三音属五声音阶局部。", mode: "cp", upper: [["C#4",1],["A4",1],["B4",1],["G4",1],["Ab4",1],["Gb4",1],["Bb4",1],["D4",1],["E4",1],["Eb4",1],["C4",1],["F4",2]], lower: [["C#3",4],["Ab2",5],["C3",4]], meta1: "左右手交错循环陈述，四小节内竟呈示四次完整序列", meta2: "Schoenberg, Op. 23 No. 5（1923）Row" },
        { name: "韦伯恩 Op. 24 全衍生 (014) 序列", tag: "四个 (014) 三音组 · 四种不同轮廓", desc: "四个三音组全属集合类 (014)，分别以 P、RI、R、I 四种轮廓排布，由双簧管、长笛、小号、单簧管首尾无缝接力！", mode: "cp", upper: [["B4",1],["Bb4",1],["D5",1],["Eb5",1],["G4",1],["F#4",1],["G#4",1],["E4",1],["F4",1],["C4",1],["C#4",1],["A3",2]], lower: [["B2",3],["Eb3",3],["G#2",3],["C3",4]], meta1: "极致的晶格内聚：12 音由同一 (014) 细胞精密复制", meta2: "Webern, Concerto Op. 24（1934）Derived Row" },
        { name: "贝尔格《抒情组曲》全音程对称序列", tag: "UPCI 回文对称 · 囊括 1–11 全部 OPCI", desc: "相邻音程囊括全部 11 种有向音级类音程（1 至 11 各一次），围绕中央三全音呈镜像回文，且六对叹息音程依次递增 1–3–5–7–9–11！", mode: "cp", upper: [["F4",1],["E4",1],["C5",1],["A4",1],["G5",1],["D5",1],["Ab5",1],["Db5",1],["Eb5",1],["Gb4",1],["Bb4",1],["B3",2]], lower: [["F3",2],["C3",2],["G3",2],["Ab3",2],["Eb3",2],["Bb2",3]], meta1: "前半段五度/四度上行，后半段四度/五度下行镜像呼应", meta2: "All-Interval Symmetrical Row（Berg, Lyric Suite）" },
      ],
    },
  };

  function mountHarmonicLab(container, labId) {
    const cfg = PART2_LAB_CONFIGS[labId];
    if (!cfg) return;
    let activeIdx = 0;

    function playItem(it, slow = false) {
      if (it.mode === "cp") {
        window.MusicAudio.playCounterpoint(it.upper, it.lower, slow ? 650 : 420);
      } else {
        window.MusicAudio.stopAll();
        const step = slow ? 1350 : 920;
        it.chords.forEach((ch, idx) => {
          window.MusicAudio.activeTimers.push(
            setTimeout(() => {
              window.MusicAudio.playChord(ch, slow ? 1.25 : 0.88, 0, 0.3);
              if (window.LaitzApp && window.LaitzApp.piano) {
                window.LaitzApp.piano.highlightMidis(ch.map((n) => window.MusicAudio.noteToMidi(n)));
              }
            }, idx * step)
          );
        });
      }
    }

    function render() {
      const it = cfg.items[activeIdx];
      container.innerHTML = `
        <div class="lab-card">
          <div class="lab-header">
            <div>
              <span class="lab-badge">${cfg.badge}</span>
              <h3>${cfg.title}</h3>
              <p class="lab-desc">${cfg.desc}</p>
            </div>
          </div>
          <div class="meter-preset-bar">
            ${cfg.items.map((x, i) => `<button class="preset-pill ${i === activeIdx ? "active" : ""}" data-pidx="${i}">${x.name}</button>`).join("")}
          </div>
          <div class="interval-result-box">
            <div class="int-big"><strong>${it.name}</strong> <span class="int-code">${it.tag}</span></div>
            <p class="tr-desc" style="margin:8px 0 12px">${it.desc}</p>
            <div class="int-meta">
              <span><strong>声部要点：</strong>${it.meta1}</span>
              <span><strong>分析标记：</strong>${it.meta2}</span>
            </div>
          </div>
          <div class="scale-btn-group">
            <button class="lab-btn primary" id="btn-hl-play">▶ 正常速度试听</button>
            <button class="lab-btn" id="btn-hl-slow">▶ 慢速逐和弦精听（同步高亮钢琴）</button>
            <button class="lab-btn ghost" id="btn-hl-piano">🎹 呼出仿真钢琴对照</button>
          </div>
        </div>
      `;

      container.querySelectorAll(".preset-pill").forEach((b) => {
        b.onclick = () => {
          activeIdx = parseInt(b.dataset.pidx, 10);
          render();
          playItem(cfg.items[activeIdx], false);
        };
      });
      container.querySelector("#btn-hl-play").onclick = () => playItem(it, false);
      container.querySelector("#btn-hl-slow").onclick = () => playItem(it, true);
      container.querySelector("#btn-hl-piano").onclick = () => {
        if (window.LaitzApp) window.LaitzApp.openPiano();
      };
    }
    render();
  }

  // =========================================================================
  // 5. INTERACTIVE CHAPTER QUIZZES (WITH EAR TRAINING!)
  // =========================================================================
  const QUIZZES = {
    "quiz-1a": {
      title: "第 1A 章 术语与听觉自测（音高、音阶与调性）",
      questions: [
        {
          q: "【听觉辨识】点击试听下方音阶，请问这是哪一种小调音阶？",
          audio: () => window.MusicAudio.playScale("D4", "harmonic_minor"),
          options: ["d 自然小调音阶", "d 和声小调音阶", "d 旋律小调音阶", "D 大调音阶"],
          ans: 1,
          exp: "第 6 音级（B♭）与升高后的导音第 7 音级（C♯）之间形成富有特征性的增二度（三个半音），这是和声小调音阶的标志音响。",
        },
        {
          q: "下列哪一组音高互为等音（enharmonic equivalents）且同属一个音级类？",
          options: ["E♯4 与 F♭4", "C♯4、D♭4 与 B𝄪3", "B♯3 与 C♭4", "G♯4 与 A♮4"],
          ans: 1,
          exp: "C♯4、D♭4 与 B𝄪3 在钢琴上对应同一个琴键，音响完全相同；而 E♯ 比 F♭ 高一个全音，B♯ 与 C♭ 同样不等音。",
        },
        {
          q: "某大调调号包含 4 个降号（B♭、E♭、A♭、D♭），请问它是哪个大调？它的关系小调（relative minor）是什么？",
          options: ["D♭ 大调 / b♭ 小调", "A♭ 大调 / f 小调", "E♭ 大调 / c 小调", "A♭ 大调 / a♭ 小调"],
          ans: 1,
          exp: "降号调倒数第二个降号即大调主音（A♭ 大调）；向下数三个半音得关系小调 f 小调（a♭ 小调是其同主音小调）。",
        },
        {
          q: "在大调音阶中，第 ^4 音级与第 ^6 音级的标准中文名称分别是？",
          options: ["中音、下中音", "下属音、下中音", "上主音、导音", "属音、下主音"],
          ans: 1,
          exp: "^1 主音、^2 上主音、^3 中音、^4 下属音（subdominant）、^5 属音、^6 下中音（submediant）、^7 导音。",
        },
        {
          q: "关于“三种小调音阶”，《全面音乐家》强调的核心观点是什么？",
          options: [
            "自然、和声、旋律小调是三个彼此独立的调性",
            "三种小调音阶只是教学模型，实际小调作品同属一个小调调性，视旋律语境灵活选用 ^6、^7 的不同形态",
            "小调作品只能严格使用和声小调",
            "带调号书写自然小调音阶必须额外添加临时升号",
          ],
          ans: 1,
          exp: "现实中并不存在“d 和声小调作品”，只有“d 小调作品”；三种音阶形式帮助理解 ^6 与 ^7 上行/下行时的半音倾向性。",
        },
      ],
    },
    "quiz-1b": {
      title: "第 1B 章 术语与听觉自测（节拍与节奏）",
      questions: [
        {
          q: "【听觉辨识】点击试听下方 2 小节节拍与节奏，听出它属于哪种现象？",
          audio: () => window.MusicAudio.playDemoById("1B.25A"),
          options: ["标准 4/4 单四拍子", "赫米奥拉节奏（Hemiola：三拍子中短暂叠置二拍律动）", "复四拍子 12/8", "5/8 不对称拍子"],
          ans: 1,
          exp: "前两小节为清晰的 3/4 拍（1-2-3 | 1-2-3），随后临时重音重组为两拍一组（1-2 | 1-2 | 1-2），最后回归主音落点——典型的赫米奥拉节奏。",
        },
        {
          q: "拍号 9/8 属于哪一类节拍？每小节有几拍，以何种音符为一拍？",
          options: ["单三拍子，3 拍，八分音符为一拍", "复三拍子，3 拍，附点四分音符为一拍", "复二拍子，2 拍，附点二分音符为一拍", "不对称拍子，4 拍"],
          ans: 1,
          exp: "复拍子拍号上方数字（9）表示拍分割数，9÷3=3 拍（复三拍子）；下方数字 8 表示拍分割为八分音符，3 个八分音符合成 1 个附点四分音符。",
        },
        {
          q: "“长即强（length creates strength）”用来记忆哪一种重音？",
          options: ["节拍重音（metrical accent）", "时值重音 / 节奏重音（agogic accent）", "音区重音（registral accent）", "奏法重音（articulative accent）"],
          ans: 1,
          exp: "音符时值比前后相邻音符更长所带来的自然强调称为时值重音（agogic accent）。",
        },
        {
          q: "5/8 拍（如 3+2 或 2+3）与 7/8 拍在《全面音乐家》中归类为？",
          options: ["复拍子（compound meter）", "不对称拍子 / 混合拍子（asymmetrical meter）", "变换拍子（changing meters）", "二连音（duplet）"],
          ans: 1,
          exp: "同一小节内同时混合了二分拍（单拍子）与三分拍（复拍子）的节拍称为不对称拍子（混合拍子）。",
        },
        {
          q: "下列关于延音线（tie）与乐句连线（phrasing slur）的区别，说法正确的是？",
          options: [
            "两者完全相同，只是名称不同",
            "延音线连接相同音高以合并时值；乐句连线连接不同音高以表示连贯乐思",
            "延音线只能用于休止符",
            "乐句连线仅用于钢琴曲",
          ],
          ans: 1,
          exp: "延音线将相邻相同音高合二为一（只起奏首音）；乐句连线连接不同音高，标示一口气或一弓的连贯乐句。",
        },
      ],
    },
    "quiz-1c": {
      title: "第 1C 章 术语与听觉自测（音程与移调乐器）",
      questions: [
        {
          q: "【听觉辨识】点击试听这个音程（先旋律后和声），听辨其具体性质：",
          audio: () => window.MusicAudio.playInterval("C4", "G4", "both"),
          options: ["大三度（M3）", "纯四度（P4）", "纯五度（P5）", "三全音（A4 / d5）"],
          ans: 2,
          exp: "音响空旷、极其稳定，为完全协和音程——纯五度（P5，7 个半音，C4–G4）。",
        },
        {
          q: "【听觉辨识】再试听一个音程，它属于哪种稳定性分类？",
          audio: () => window.MusicAudio.playInterval("C4", "F#4", "both"),
          options: ["完全协和音程（P5）", "不完全协和音程（M3 / m6）", "不协和音程（三全音 A4 / d5）", "纯八度（P8）"],
          ans: 2,
          exp: "C4 到 F♯4 相距 6 个半音（三个全音），是极具紧张感的三全音（增四度），属于不协和音程。",
        },
        {
          q: "将一个“大六度（M6）”作音程转位（interval inversion），得到什么音程？",
          options: ["大三度（M3）", "小三度（m3）", "小六度（m6）", "减三度（d3）"],
          ans: 1,
          exp: "音程转位级数之和恒为 9（6 + 3 = 9），大小性质互换（大 → 小），半音数之和为 12（9 + 3 = 12），故大六度转位为小三度。",
        },
        {
          q: "在传统对位语境中，纯四度（P4）属于哪一类音程？",
          options: ["完全协和音程", "不完全协和音程", "不协和音程", "仅在小调中协和"],
          ans: 2,
          exp: "第 1C 章特别提醒：完全协和音程仅含 P1、P5、P8 及其复音程；纯四度（在低音上方时）归入不协和音程。",
        },
        {
          q: "B♭ 调单簧管实际发音比记谱低一个大二度。若乐谱上记写为 E4，实际发出的音高是？",
          options: ["F♯4", "D4", "D♯4", "F4"],
          ans: 1,
          exp: "E4 向下移低一个大二度（两个半音）即为 D4。",
        },
      ],
    },
    "quiz-2": {
      title: "第 2 章 术语与听觉自测（旋律写作与一/二类对位）",
      questions: [
        {
          q: "【听觉辨识】点击试听这段二声部进行，它犯了哪一条严格的声部进行禁忌？",
          audio: () => window.MusicAudio.playDemoById("2.14"),
          options: ["连续平行三度", "平行五度（Parallel Fifths）", "反向声部交换", "弱拍经过音"],
          ans: 1,
          exp: "开头连续三个纯五度同向平行推进（C–G → D–A → E–B），使两声部失去独立性；后半段转为平行三度后听觉立刻丰满流畅。",
        },
        {
          q: "在创作单声部优美旋律时，遇到大跳（四度及以上的跳进）后应遵循哪条经典原则？",
          options: [
            "继续沿同一方向大跳以增强戏剧性",
            "按反向级进回收（leap and recovery），填补大跳留下的空间缺口",
            "必须立即休止一小节",
            "必须重复同一音高四次",
          ],
          ans: 1,
          exp: "大跳后以反向级进加以回收（反方向填补空缺），既平衡旋律轮廓，又使线条自然流畅。",
        },
        {
          q: "在第一类对位（1:1）中，以下哪一种声部进行方式最受推崇、最能保障双声部独立性？",
          options: ["平行进行（Parallel motion）", "反向进行（Contrary motion）", "同向进入纯八度", "两声部始终保持同度"],
          ans: 1,
          exp: "反向进行（一升一降）最能凸显两条旋律的独立性，也是合法进入完全协和音程（五度、八度）的首选方式。",
        },
        {
          q: "在第二类对位（2:1）中，不协和音（如二度、四度、七度）可以出现在什么位置？",
          options: [
            "强拍上，由跳进引入并跳进解决",
            "仅限弱拍，作为经过音（passing tone）由级进引入并沿同一方向级进解决至协和音",
            "可以任意出现在强拍和弱拍",
            "第二类对位完全禁止任何不协和音",
          ],
          ans: 1,
          exp: "第二类对位中强拍必须协和；不协和音仅能作为弱拍经过音，沿同一方向级进连接前后两个协和音。",
        },
        {
          q: "在小调二声部对位写作中，何时需要升高 ^6 与 ^7 音级？",
          options: [
            "全曲所有小节都必须一直升高 ^6 与 ^7",
            "仅在临近终止、上行导向主音（^1）时升高，其余场合通常保持自然小调的 ↓^6 与 ↓^7",
            "永远不要升高 ^7 音级",
            "仅在低音声部下行时升高 ^7",
          ],
          ans: 1,
          exp: "小调对位中仅在终止处使用导音（↑^7，必要时配 ↑^6 避免增二度）导向主音；乐句中段通常保持自然形态。",
        },
      ],
    },
    "quiz-3": {
      title: "第 3 章 术语与听觉自测（三和弦、七和弦与织体）",
      questions: [
        {
          q: "【听觉辨识】点击试听这个建于 C 上的三和弦，请听辨其性质：",
          audio: () => window.MusicAudio.playChordArpAndBlock(["C4", "Eb4", "Gb4"]),
          options: ["大三和弦（Major）", "小三和弦（Minor）", "减三和弦（Diminished）", "增三和弦（Augmented）"],
          ans: 2,
          exp: "C–E♭–G♭ 由连续两个小三度叠置而成，根音到五音为不协和的减五度（三全音），音响紧张收敛，为减三和弦。",
        },
        {
          q: "【听觉辨识】点击试听这个建于 G 上的七和弦，请听辨其性质：",
          audio: () => window.MusicAudio.playChordArpAndBlock(["G3", "B3", "D4", "F4"]),
          options: ["大七和弦（MM⁷）", "属七 / 大小七和弦（Mm⁷）", "小七和弦（mm⁷）", "减七和弦（°⁷）"],
          ans: 1,
          exp: "G–B–D 为大三和弦，G–F 为小七度，组合为最具解决倾向的大小七和弦（属七和弦，V⁷）。",
        },
        {
          q: "七和弦四个位置（原位、第一、第二、第三转位）的标准数字低音简写依次是？",
          options: ["7、6、6/4、4/2", "7、6/5、4/3、4/2", "7、5/3、6/3、6/4", "7、6/4、5/3、2"],
          ans: 1,
          exp: "从 7 倒数记忆法：7（原位）→ 6/5（第一转位，五六和弦）→ 4/3（第二转位，三四和弦）→ 4/2（第三转位，二和弦）。",
        },
        {
          q: "为何第一转位的减三和弦（如 vii°⁶）反而比原位减三和弦（vii°）听起来更温和、用途更广？",
          options: [
            "因为第一转位把减三和弦变成了大三和弦",
            "因为原位低音上方存在不协和的减五度，而第一转位低音上方发声的全是协和的三度与六度",
            "因为第一转位省略了五音",
            "因为减三和弦不能使用原位",
          ],
          ans: 1,
          exp: "低音对音响稳定性起决定作用：原位减三和弦在低音上方形成减五度，而第一转位仅在低音上方呈现小三度与大六度。",
        },
        {
          q: "在舒伯特降 G 大调《即兴曲》（Op. 90 No. 3）中，流动的六连音分解和弦与缓慢变化的和声构成了什么对比？",
          options: [
            "复调织体与单声部织体的对比",
            "急促的表层节奏（surface rhythm）与缓慢的和声节奏（harmonic rhythm）之间的对比",
            "不对称拍子与赫米奥拉的对比",
            "密集排列与阿尔贝蒂低音的对比",
          ],
          ans: 1,
          exp: "实际发声音符的速率称为表层节奏，底层和声更换的速率称为和声节奏；做和声缩谱（harmonic reduction）后，原曲的和声节奏即成为缩谱的表层节奏。",
        },
      ],
    },
    "quiz-4": {
      title: "第 4 章 术语与听觉自测（语境、装饰音与旋律形态）",
      questions: [
        {
          q: "【听觉辨识】试听 C 大调主和弦持续上方的一组装饰进行（C–B–D–C），它属于哪种装饰音？",
          audio: () => window.MusicAudio.playCounterpoint([["C5",1],["B4",1],["D5",1],["C5",2]], [["C3",5]], 420),
          options: ["经过音（PT）", "双经过音（DPT）", "双辅助音（Double Neighbor，DN）", "琶音进行（ARP）"],
          ans: 2,
          exp: "主音 C 先后由下辅助音 B 与上辅助音 D 紧接修饰后回到 C，称为双辅助音（double neighbor）。",
        },
        {
          q: "在 C 大调主三和弦（I）持续期间，旋律出现 G–A–B–C，其中 A 与低音 C 形成协和的大六度。如何界定 A？",
          options: ["和弦音", "协和经过音（Consonant Passing Tone，CPT）", "下辅助音", "不完全辅助音"],
          ans: 1,
          exp: "虽然 A 与低音 C 构成协和大六度，但它不属于 C 大三和弦且在 G 与 C 之间级进过渡，故为协和经过音（与 B 共同构成双经过音）。",
        },
        {
          q: "“单声部独奏旋律通过分解和弦与音区层次暗含多声部和声进行”这一现象称为？",
          options: ["主调织体（Homophony）", "独奏复调（Solo Polyphony）", "阿尔贝蒂低音", "柱式和弦音型"],
          ans: 1,
          exp: "如巴赫无伴奏小提琴奏鸣曲或吉他独奏曲中，单线条通过琶音与非相邻结构音织就隐含的多声部和声，称为独奏复调。",
        },
        {
          q: "在舒伯特《菩提树》分析示例中，仅看旋律容易误判第 11 小节的 F♯ 与 A 为装饰音，最终是什么要素揭示它们其实是和弦音？",
          options: ["谱号类型", "节拍重音线索以及伴奏中的属和声（V 与 V⁷）语境", "演奏者的速度标记", "调号中的升号数量"],
          ans: 1,
          exp: "第 11 小节和声转为属和声（B–D♯–F♯–A），因此 F♯ 是属和弦五音，A 虽与低音形成不协和七度却依然是属七和弦的和弦音。",
        },
        {
          q: "旋律大跳之后听众自然期待反方向级进填补其空隙，这一格式塔旋律原则称为？",
          options: ["旋律流畅性（Melodic Fluency）", "跳进填补（Gap-Fill）", "良好延续（Good Continuation）", "声部交换（Voice Exchange）"],
          ans: 1,
          exp: "大跳如同一张“音乐欠条”，反方向级进将其空缺逐步填满即跳进填补原则（gap-fill）。",
        },
      ],
    },
    "quiz-5": {
      title: "第 5 章 术语与听觉自测（主属功能、终止式与四部声部进行）",
      questions: [
        {
          q: "【听觉辨识】点击试听这段终止式，请问它属于哪一类终止？",
          audio: () => window.MusicAudio.playDemoById("5.1"),
          options: ["半终止（HC）", "完满正格终止（PAC）", "对位终止（CC）", "变格终止（PC）"],
          ans: 1,
          exp: "原位属和弦（F♯）解决至原位主和弦（b 小调），且最高声部抵达主音 B，属于完满正格终止（PAC）。",
        },
        {
          q: "在四部和声写作（SATB）中，关于重复音与排列间距的铁律，下列哪项完全正确？",
          options: [
            "可以自由重复导音以增强音响亮度",
            "严禁重复导音；女高与女低、女低与男高之间间距不得超过八度",
            "男低音与男高音之间绝不能超过八度",
            "省略三音比省略五音更常见",
          ],
          ans: 1,
          exp: "切勿重复导音；相邻上方声部（S–A、A–T）间距不可超过八度，但男低音与男高音可超过八度；必要时可省五音但绝不可省三音。",
        },
        {
          q: "在四部和声中，何种情形下的隐伏五度 / 隐伏八度（Direct 5ths / 8ves）必须严格避免？",
          options: [
            "任何内声部之间出现同向进入五八度",
            "外声部（女高音与男低音）之间且女高音作跳进进入纯五度或纯八度",
            "外声部之间女高音级进进入八度",
            "同一和弦内部声部保持不动",
          ],
          ans: 1,
          exp: "隐伏五八度仅在最刺耳的位置——外声部之间且上方女高音为跳进——需要严格避免。",
        },
        {
          q: "小调乐曲在最终终止处临时升高主三和弦的三音、使其变为大三和弦收束，这一传统手法称为？",
          options: ["导音受阻", "皮卡第三度（Picardy Third）", "对位终止", "声部超越"],
          ans: 1,
          exp: "小调末主和弦升高三音成为大三和弦称为皮卡第三度（Picardy third）。",
        },
        {
          q: "当男高音从上一个和弦跳进，越过了女低音在前一个和弦所唱的音高位置时，这属于什么错误？",
          options: ["声部交换（Voice Exchange）", "声部超越（Voice Overlap）", "声部交错（Voice Crossing）", "中性排列"],
          ans: 1,
          exp: "跳进越过相邻声部在前一和弦中的音高称为声部超越（voice overlap）；在同一和弦内下方声部高于上方声部才叫声部交错。",
        },
      ],
    },
    "quiz-6": {
      title: "第 6 章 术语与听觉自测（V⁷ 和弦与两层次分析法）",
      questions: [
        {
          q: "【听觉辨识】试听 V⁷ 解决至 I 的声部进行，关于 V⁷ 内部的两个倾向音，解决方向正确的是？",
          audio: () => window.MusicAudio.playChord(["G2","B3","D4","F4"], 0.9, 0, 0.3) || setTimeout(() => window.MusicAudio.playChord(["C3","C4","C4","E4"], 1.1, 0, 0.3), 900),
          options: [
            "导音（^7）下行，和弦七音（^4）上行",
            "导音（^7）在外声部上行解决至 ^1，和弦七音（^4）在任何声部均向下级进解决至 ^3",
            "两者都向上级进解决",
            "两者都保持不动",
          ],
          ans: 1,
          exp: "V⁷ 中的减五度/增四度由导音（^7 ↗ ^1）与和弦七音（^4 ↘ ^3）构成，二者反向解决。",
        },
        {
          q: "当原位完整 V⁷ 解决至原位 I，且导音与七音均正常解决时，主三和弦会出现什么状态？",
          options: ["省略三音", "不完整主和弦：省略五音，三重重复根音（3 根 + 1 三）", "自动变为 I⁶", "必须重复导音"],
          ans: 1,
          exp: "完整 V⁷ + 正常解决导音 → 不完整 I（三个根音、一个三音、无五音）；若要得到完整 I，则须用不完整 V⁷（省五音）或在内声部让导音受阻下行至 ^5。",
        },
        {
          q: "从 I 到 V⁷ 过程中，一对声部从纯五度平行进入减五度（P5 → d5），这在声部进行中是否合法？",
          options: ["绝对禁止，等同于平行五度", "完全合法，称为不等五度（Unequal Fifths），随后解决减五度即可", "仅允许在小调中使用", "仅允许在低音声部使用"],
          ans: 1,
          exp: "纯五度接减五度为不等五度（unequal fifths），完全合法，只需妥善解决该减五度即可。",
        },
        {
          q: "在两层次分析法（Two-Level Analysis）中，跨越数拍乃至数个小节、并常由支撑低音协和化的宏观装饰称为？",
          options: ["亚拍级装饰（Submetrical Embellishment）", "拍级装饰（Metrical Embellishment）", "超拍级装饰（Supermetrical Embellishment）", "中性排列"],
          ans: 2,
          exp: "如贝多芬《暴风雨》奏鸣曲第 1–8 小节中横跨四小节的经过音 E⁵，属于超拍级装饰。",
        },
        {
          q: "当高音声部的弱拍经过音或辅助音被配上 V 和弦，夹在强拍主和弦之间时，这些 V 和弦在第二层次分析中扮演什么角色？",
          options: ["结构性半终止", "延长主和弦的装饰和弦（Embellishing Chords）", "转调的共同和弦", "属前功能"],
          ans: 1,
          exp: "弱拍上为装饰音配和声的 V 和弦属于装饰和弦，它们整体服务于底层主和声的延长（prolongation）。",
        },
      ],
    },
    "quiz-7": {
      title: "第 7 章 术语与听觉自测（第一转位三和弦扩展主属功能）",
      questions: [
        {
          q: "【听觉辨识】点击试听这段进行（i⁶ – V⁶ – i），低音在从 ^3 到 ^7 时采用了哪一种富于戏剧性的音程？",
          audio: () => window.MusicAudio.playDemoById("7.6A"),
          options: ["纯五度跳进", "减四度下行跳进并随即向上半音级进回收", "增二度上行", "平行八度"],
          ans: 1,
          exp: "小调中的 i⁶–V⁶–i（不完全辅助和弦 V⁶）让低音由 ^3 下跳减四度至导音 ^7，再上行半音回收至 ^1，极富表现力。",
        },
        {
          q: "在键盘记谱法中书写 I⁶ 或 V⁶ 时，上方三声部仅含根音与五音、将三音独留给低音的配置称为？",
          options: ["开放排列（Open Position）", "中性排列（Neutral Position）", "密集排列", "声部交错"],
          ans: 1,
          exp: "上方声部不含和弦三音（防止重复低音三音、尤其是 V⁶ 的导音）称为中性排列（neutral position）。",
        },
        {
          q: "为低音在 ^1 与 ^3 之间的经过音 ^2 配和声（连接 I 与 I⁶），应当优先选用哪个和弦？其重复音原则是什么？",
          options: [
            "原位 ii 和弦，重复根音",
            "第一转位导三和弦 vii°⁶（属功能替代和弦），重复低音 ^2 以避免重复导音",
            "第二转位 V6/4，重复五音",
            "原位 V 和弦，重复导音",
          ],
          ans: 1,
          exp: "vii°⁶ 是连接 I 与 I⁶ 的标准经过和弦；因其根音为导音不可重复，故通常重复低音（和弦三音 ^2），不采用中性排列。",
        },
        {
          q: "当低音以远路（下行六度）从 I（^1）行至 I⁶（^3）且女高音作 ^3–^4–^5 上行经过时，通常用哪个和弦充当中继站？",
          options: ["V⁶", "IV⁶（小调中为 iv⁶）", "vii°⁶", "I6/4"],
          ans: 1,
          exp: "低音 ^1–^6–^3 配合高音 ^3–^4–^5 上行，由 IV⁶（或 iv⁶）将下行六度一分为二。",
        },
        {
          q: "关于第一转位和弦能否用于半终止（HC）或正格终止（PAC / IAC），下列哪项判断正确？",
          options: [
            "V⁶ 与 I⁶ 可以随时替换正格终止中的原位 V 与 I",
            "不能替代：半终止须落于原位 V，正格终止须由原位属和弦解决至原位主和弦",
            "仅 I⁶ 可用于完满正格终止",
            "仅 vii°⁶ 可用于半终止",
          ],
          ans: 1,
          exp: "第一转位三和弦用于乐句中段的对位流动与和声延长，不能替代正格终止与半终止中的原位支柱和声。",
        },
      ],
    },
    "quiz-8": {
      title: "第 8 章 术语与听觉自测（V⁷ 转位、规避终止与导七和弦）",
      questions: [
        {
          q: "【听觉辨识】试听两段对比进行：后半段在即将落地完满正格终止的瞬间，低音从 ^5 滑向 ^4 形成 V4/2–i⁶，这称为什么？",
          audio: () => window.MusicAudio.playDemoById("8.11B"),
          options: ["半终止（HC）", "规避终止（Evaded Cadence）", "完满正格终止（PAC）", "皮卡第三度"],
          ans: 1,
          exp: "低音出现经过七音将原位 V–i 替换为不稳定的 V4/2–i⁶，在最后一刻抽走终止感并延长主和声，称为规避终止（evaded cadence）。",
        },
        {
          q: "V4/2（属二和弦）的低音是和弦的哪一个音？它常规上必须紧接哪一个和弦？",
          options: [
            "低音是导音 ^7，紧接原位 I",
            "低音是和弦七音 ^4，必须向下级进解决至 ^3，常规只接 I⁶（或 i⁶）",
            "低音是五音 ^2，紧接原位 V",
            "低音是根音 ^5，紧接 IV⁶",
          ],
          ans: 1,
          exp: "V4/2 为第三转位，低音即极具下行倾向的和弦七音 ^4，必须级进解决至 ^3，因此常规唯一接续为 I⁶（或 i⁶）。",
        },
        {
          q: "在哪一种特定语境中，V⁷ 的和弦七音（^4）允许破例“上行”解决至 ^5？",
          options: [
            "原位 V⁷ 解决至 I 时",
            "I – V4/3 – I⁶ 上行经过进行中，受低音 ^1–^2–^3 平行十度支撑时",
            "V4/2 解决至 I⁶ 时",
            "任何时候都可以随意上行",
          ],
          ans: 1,
          exp: "当 V4/3 作为上行经过和弦连接 I 与 I⁶、高音与低音构成平行十度（^3–^4–^5 对 ^1–^2–^3）时，七音可破例上行至 ^5。",
        },
        {
          q: "与 V⁷ 各转位相比，减七和弦 vii°⁷ 及其转位作为属功能替代和弦共有几个倾向音？多出来的倾向音是什么？",
          options: [
            "2 个倾向音，与 V⁷ 完全相同",
            "3 个倾向音；除了 ^7↗^1 与 ^4↘^3，还多出 ♭^6 半音下行至 ^5",
            "4 个倾向音，全部音都必须半音解决",
            "只有 1 个倾向音（导音）",
          ],
          ans: 1,
          exp: "vii°⁷ 用 ♭^6 替换了 V⁷ 的根音 ^5，从而拥有三个倾向音（^7↗^1、^4↘^3、♭^6↘^5），唯有 ^2 不属于倾向音。",
        },
        {
          q: "在大调式中，直接采用自然调内第 ^6 音级构成的原位导七和弦属于什么性质，记作什么？",
          options: [
            "减七和弦，记作 vii°⁷",
            "半减七和弦（减小七和弦），记作 viiø⁷",
            "小七和弦，记作 vii⁷",
            "大七和弦，记作 VII⁷",
          ],
          ans: 1,
          exp: "大调中自然调内音构成的导七和弦（如 C 大调 B–D–F–A）为半减七和弦 viiø⁷，常以原位充当 I 的辅助和弦。",
        },
      ],
    },
    "quiz-9": {
      title: "第 9 章 术语与听觉自测（属前功能、乐句模型与弗里吉亚半终止）",
      questions: [
        {
          q: "【听觉辨识】点击试听这段小调终止式，低音由 ↓^6 半音下行至 ^5，高音由 ^4 全音上行至 ^5，它属于？",
          audio: () => window.MusicAudio.playDemoById("9.4A"),
          options: ["完满正格终止（PAC）", "弗里吉亚半终止（Phrygian Half Cadence，iv⁶–V）", "变格终止（PC）", "规避终止"],
          ans: 1,
          exp: "小调中 iv⁶–V 使低音 ↓^6–^5 半音下行、外声部反向扩张至纯八度，称为弗里吉亚半终止。",
        },
        {
          q: "标准乐句模型（Phrase Model）中三个基本和声功能的规范推进顺序是？",
          options: ["T → D → PD → T", "T → PD → D → T（主 → 属前 → 属 → 主）", "PD → T → D → PD", "D → T → PD"],
          ans: 1,
          exp: "完整乐句模型由主功能（T）出发，经属前功能（PD）积蓄推力，抵达属功能（D），最后回归主功能（T）。",
        },
        {
          q: "在四部和声写作中连接原位 IV 与原位 V（IV–V）时，防止出现平行五度与平行八度的最可靠方法是？",
          options: [
            "所有声部同向上行二度",
            "让上方三个声部全部与上行低音（^4–^5）作反向的下行进行",
            "在 V 中重复导音",
            "省略 V 和弦的三音",
          ],
          ans: 1,
          exp: "原位 IV–V 两和弦无共同音，让上方三声部均与低音反向向下移动即可彻底规避平行五八度。",
        },
        {
          q: "小调中的上主和弦（ii°）在充当属前和弦时，为何最常以第一转位（ii°⁶）出现？",
          options: [
            "因为原位 ii° 是增三和弦",
            "因为原位 ii° 低音上方含不协和减五度，而第一转位 ii°⁶ 低音为 ^4 且上方均为协和音程（通常重复低音 ^4）",
            "因为 ii°⁶ 可以充当主和弦",
            "因为小调不允许使用 IV 级和弦",
          ],
          ans: 1,
          exp: "ii°⁶ 既消除原位减五度不协和，又与 iv 共享 ^4 低音，并通常重复低音 ^4 以获稳固音响。",
        },
        {
          q: "将 IV 与 ii⁶ 串联为 IV–ii⁶（低音保持 ^4，上方声部由 ^1 级进上行至 ^2）所运用的对位手法称为？",
          options: ["4–3 延留音", "5–6 技法（5–6 Technique）", "声部交错", "皮卡第三度"],
          ans: 1,
          exp: "低音 ^4 不动、上方某声部由低音上方五度级进上行至六度（IV⁵⁻⁶），将 IV 平滑转化为 ii⁶。",
        },
      ],
    },
    "quiz-10": {
      title: "第 10 章 术语与听觉自测（强拍与半音装饰音、延留音）",
      questions: [
        {
          q: "【听觉辨识】试听这段四部和声进行，倒数第二个和弦强拍上的不协和音经由前和弦同音延留而来、随后下行级进解决，它是？",
          audio: () => window.MusicAudio.playDemoById("10.16"),
          options: ["倚音（Appoggiatura）", "4–3 延留音（Suspension）", "逃逸音（Escape Tone）", "先现音（Anticipation）"],
          ans: 1,
          exp: "经历“协和预备（P）→ 强拍不协和延留（S）→ 级进下行解决（R）”三步的强拍装饰音即为延留音（中国大陆标准称“延留音”，勿称“挂留音”）。",
        },
        {
          q: "下列哪一种延留音是唯一发生在“低音声部”的延留音，且其数字标记是由小变大？",
          options: ["4–3 延留音", "7–6 延留音", "9–8 延留音", "2–3 延留音（低音延留音）"],
          ans: 3,
          exp: "低音保持不动形成与上方声部的二度不协和，随后低音自身下行级进使音程扩大为三度，故记作 2–3 延留音。",
        },
        {
          q: "强拍上出现、由跳进进入且反向级进解决的“未预备延留音”称为什么？",
          options: ["先现音（Anticipation）", "倚音（Appoggiatura）", "持续音（Pedal Point）", "协和经过音"],
          ans: 1,
          exp: "跳进进入强拍不协和音、随即级进解决（常为反向）的装饰音称为倚音（appoggiatura）。",
        },
        {
          q: "与倚音相反，弱拍上由级进进入、随后反方向跳进离开的不完全辅助音称为？",
          options: ["逃逸音（Escape Tone，ET）", "双辅助音（DN）", "9–8 延留音", "半音经过音"],
          ans: 0,
          exp: "级进离开和弦音、随后跳进解决至下一和弦音（常见于终止前 ^2–^3↘^1）称为逃逸音（escape tone）。",
        },
        {
          q: "写作 4–3 或 7–6 等上方声部延留音时，关于“解决音的重复”，哪条规则必须遵守？",
          options: [
            "应当在另一个上方声部同时提前奏出解决音以提醒听众",
            "避免在延留音发声的同时于另一上方声部奏出其解决音（9–8 延留音中仅低音允许发解决音）",
            "延留音必须向上跳进解决",
            "延留音不能与任何和弦音同时发声",
          ],
          ans: 1,
          exp: "在其他上方声部同时奏出解决音会削弱延留音的解决冲击力，唯有 9–8 延留音的低音必然包含八度下方的解决音。",
        },
      ],
    },
    "quiz-11": {
      title: "第 11 章 术语与听觉自测（四六和弦与变格进行）",
      questions: [
        {
          q: "【听觉辨识】试听这段终止进行，强拍位于 ^5 低音上的四六和弦随后下行解决至原位属和弦，正确的罗马数字标记是？",
          audio: () => window.MusicAudio.playDemoById("11.10"),
          options: ["I6/4 – V – I", "V6/4–5/3 – I（终止四六和弦归属属功能）", "IV6/4 – V – I", "ii6/4 – V – I"],
          ans: 1,
          exp: "终止四六和弦本质是低音 ^5 上方的双延留音（6–5、4–3），在功能上属于属和声（D），故标记为 V6/4–5/3 而非 I6/4。",
        },
        {
          q: "在 I – IV6/4 – I 中，低音 ^1 保持静止不动，上方声部作 ^3–^4–^3 与 ^5–^6–^5 的同步上辅助进行。这个 IV6/4 属于哪类四六和弦？",
          options: ["终止四六和弦", "经过四六和弦", "持续低音四六 / 辅助四六和弦（Pedal / Neighboring Six-Four）", "琶音四六和弦"],
          ans: 2,
          exp: "低音静止保持、上方声部双辅助音形成的四六和弦称为持续低音四六（亦称辅助四六），用于延长单一和声。",
        },
        {
          q: "在 I – V6/4 – I⁶ 进行中，低音作 ^1–^2–^3 级进上行，这里的 V6/4 属于哪一类四六和弦？常规重复哪个音？",
          options: [
            "终止四六，重复根音",
            "经过四六和弦（Passing Six-Four），重复低音（即和弦五音 ^2）",
            "琶音四六，重复三音",
            "持续低音四六，重复导音",
          ],
          ans: 1,
          exp: "所有四六和弦（终止、经过、辅助、琶音）常规上都重复低音（五音），经过四六 V6/4 亦重复低音 ^2。",
        },
        {
          q: "为何教材强调变格进行（IV–I）通常被称为“变格扩展”或“变格终止”，而不等同于具完整主属张力的正格终止？",
          options: [
            "因为 IV 和弦不能出现在大调中",
            "因为 IV 不含导音，缺乏强烈的属向主解决张力；历史上它最常作为正格终止（V–I）之后的尾声扩展（如阿门终止）",
            "因为 IV–I 只能用于小调",
            "因为 IV–I 必须使用四六和弦",
          ],
          ans: 1,
          exp: "变格进行（IV–I）缺乏导音的牵引力，声音庄严温和，常紧随正格终止之后以扩展终结主和弦。",
        },
        {
          q: "四类四六和弦（终止、经过、持续低音/辅助、琶音）中，通常哪一类落在节拍重音（强拍）上？",
          options: ["经过四六和弦", "终止四六和弦（Cadential Six-Four）", "持续低音四六和弦", "所有四六和弦都必须在弱拍"],
          ans: 1,
          exp: "终止四六作为双延留音具有强拍重音特征；经过与辅助四六通常位于弱拍。",
        },
      ],
    },
    "quiz-12": {
      title: "第 12 章 术语与听觉自测（属前七和弦与嵌入式乐句模型）",
      questions: [
        {
          q: "【听觉辨识】试听小调乐句进行（i–iiø6/5–V–i），其中属前七和弦 iiø6/5 属于什么性质？",
          audio: () => window.MusicAudio.playDemoById("12.1C"),
          options: ["大七和弦（MM⁷）", "属七和弦（Mm⁷）", "半减七和弦（减小七和弦，ø⁷）", "减七和弦（°⁷）"],
          ans: 2,
          exp: "小调上主七和弦（如 c 小调 D–F–A♭–C）由减三和弦加小七度构成，为半减七和弦（iiø⁷ / iiø6/5）。",
        },
        {
          q: "在最常见的属前七和弦進行 I – ii6/5 – V 中，ii6/5 的和弦七音是哪个音级？它通常如何预备与解决？",
          options: [
            "七音是 ^6，跳进进入并上行解决",
            "七音是 ^1，由前一个主和弦作为共同音协和预备，随后向下级进解决至 V 的导音 ^7",
            "七音是 ^4，保持不动",
            "七音是 ^2，跳进至 ^5",
          ],
          ans: 1,
          exp: "主音 ^1 留存为 ii6/5 的七音，产生极富推动力的二度碰撞，随后平稳下行解决至属和弦三音（导音 ^7）。",
        },
        {
          q: "当 ii6/5 紧接终止四六和弦（ii6/5 – V6/4–5/3）时，ii6/5 的七音 ^1 应当如何处理？",
          options: [
            "立刻跳进至 ^5",
            "保持为共同音进入 V6/4（充当 4–3 延留音），随后再向下级进解决至导音 ^7",
            "直接升高半音变为 ♯^1",
            "必须由低音接管",
          ],
          ans: 1,
          exp: "属前七和弦的七音 ^1 在进入 V6/4 时延迟解决，完美衔接为终止四六的 4–3 延留音，随后在 5/3 处解决至 ^7。",
        },
        {
          q: "什么是嵌入式乐句模型（Embedded Phrase Model，EPM）？",
          options: [
            "一整首交响曲的总曲式",
            "完整乐句模型内部（常在主和声延长区）嵌套的一个微型 T–PD–D–T 进行，常采用转位和弦而不构成真正终止",
            "只包含主和弦与下属和弦的乐句",
            "把两个不同调性的乐句拼在一起",
          ],
          ans: 1,
          exp: "嵌入式乐句模型（EPM）在较大乐句的主延长内部走完一轮局部的 T–PD–D–T（常落于 I⁶ 或弱拍 I），随后再迈向乐句级的结构属前与属和弦。",
        },
        {
          q: "在 ii4/2 – V6/5 – I 对位终止范式中，ii4/2 的低音是哪个音？它如何解决？",
          options: [
            "低音是 ^2，跳进至 ^5",
            "低音是和弦七音 ^1，级进下行解决至 V6/5 的低音导音 ^7，再上行返回 ^1",
            "低音是 ^4，上行至 ^5",
            "低音是 ^6，下行至 ^5",
          ],
          ans: 1,
          exp: "ii4/2（第三转位）把七音 ^1 放在低音，必须级进下行至 ^7（V6/5），再回 ^1，构成流畅的对位终止。",
        },
      ],
    },
    "quiz-13": {
      title: "第 13 章 术语与听觉自测（下中和弦与级进下行低音）",
      questions: [
        {
          q: "【听觉辨识】试听这段进行（V⁷–vi 与 V⁷–VI），属和弦蓄满张力却未落于主和弦而意外转向原位下中和弦，这称为？",
          audio: () => window.MusicAudio.playDemoById("13.7"),
          options: ["完满正格终止（PAC）", "阻碍进行（Deceptive Motion）", "变格进行（Plagal Motion）", "弗里吉亚半终止"],
          ans: 1,
          exp: "原位 V(⁷) 意外转向原位 vi（或小调 VI）称为阻碍进行（deceptive motion；中国大陆标准称“阻碍进行/阻碍终止”，勿称“假终止”）。",
        },
        {
          q: "在四部和声书写阻碍进行 V(⁷)–vi 或 V(⁷)–VI 时，为了既遵守导音与七音解决、又避免平行五八度与增二度，vi/VI 应当重复哪个音？",
          options: ["重复根音（^6）", "重复三音（^1）", "重复五音（^3）", "省略三音"],
          ans: 1,
          exp: "阻碍进行中导音 ^7 旋律上行至 ^1，^2 下行至 ^1，故下中和弦必然重复和弦三音 ^1（低音独唱 ^6）。",
        },
        {
          q: "在 I – vi – ii(6/5) – V – I 进行中，下中和弦 vi 处于主功能与属前功能之间起桥梁作用，其在第二层分析中标记为？",
          options: ["D（属功能）", "PPD（前属前和弦，Pre-Pre-Dominant）", "BRD（后联属和弦）", "EPM"],
          ans: 1,
          exp: "vi 与 I 共享 ^1、^3，又与属前共享 ^6，桥梁于 T 与 PD 之间时记作 PPD（前属前和弦）。",
        },
        {
          q: "小调中低音沿下行旋律小调从 ^1 级进下滑四度至 ^5（i – v⁶ – iv⁶ – V）的经典格局称为？其中的 v⁶ 属于属功能吗？",
          options: [
            "间接级进下行；v⁶ 是结构属和弦",
            "哀歌低音（Lament Bass，直接级进下行）；v⁶ 含下主音 ↓^7 而非导音，仅为经过和弦，不具属功能",
            "弗里吉亚半终止；v⁶ 是主和弦",
            "阿尔贝蒂低音；v⁶ 是属前和弦",
          ],
          ans: 1,
          exp: "小调直接级进下行称为哀歌低音（lament bass）；小五级 v⁶ 缺乏导音，仅作纯对位经过和弦。",
        },
        {
          q: "直接级进下行（Direct Step Descent）与间接级进下行（Indirect Step Descent）的核心区别是？",
          options: [
            "直接型只用于大调，间接型只用于小调",
            "直接型低音直接下行四度抵达属和弦 ^5；间接型先用经过和弦越过 ^5 下行五度至 ^4 上的属前和弦，再折返抵达属和弦 ^5",
            "间接型禁止使用转位和弦",
            "直接型必须长达十六小节",
          ],
          ans: 1,
          exp: "直接型瞄准 ^5（^1–^7–^6–^5）；间接型越过 ^5 先落于 ^4（PD），再折返 recapturing ^5（D）。",
        },
      ],
    },
    "quiz-14": {
      title: "第 14 章 术语与听觉自测（中和弦与后联属和弦）",
      questions: [
        {
          q: "【听觉辨识】试听小调乐段（i – V⁷/III – III），第二个建立在下主音 ↓^7 上的属七和弦起什么作用？",
          audio: () => window.MusicAudio.playDemoById("14.7C"),
          options: [
            "主调的导七和弦 vii°⁷",
            "通往中三和弦 III 的副属和弦（V⁷/III），为其聚焦并带来关系大调的光明色彩",
            "后联属和弦（BRD）",
            "变格进行",
          ],
          ans: 1,
          exp: "建立在 ↓^7 上的大三和弦或属七和弦即为 III 的副属和弦（V/III 或 V⁷/III；大陆标准称“副属和弦”，勿称“附属和弦”）。",
        },
        {
          q: "大调中常见的 I – “iii” – IV – I 进行常用于为哪一条标志性旋律下行配和声？“iii”在第二层分析中代表什么？",
          options: [
            "配 ^1–^2–^3–^4 上行；代表 V",
            "配 ^8–^7–^6–^5 下行（导音 ^7 失去上行倾向）；本质是低音琶音与上方经过音合成的表观中和弦，替代 I⁶",
            "配 ^5–^6–^7–^8 上行；代表 IV",
            "配半音阶上行；代表 ii",
          ],
          ans: 1,
          exp: "大调表观中和弦“iii”让 ^7 得以自然下行至 ^6（^8–^7–^6–^5），在深层结构上替代 I⁶。",
        },
        {
          q: "如果在乐句分析中遇到原位 V 后紧跟着属前和弦 ii 或 IV（如巴赫 E♭ 大调前奏曲的 I – V – ii⁷ – V⁷ – I），这个 V 最可能是？",
          options: [
            "作曲家写错了的反功能进行",
            "后联属和弦（Back-Relating Dominant，BRD）：向后联系并装饰开头主和弦，而非向前解决至 ii⁷",
            "完满正格终止",
            "副属和弦 V/III",
          ],
          ans: 1,
          exp: "后联属和弦（BRD）延长先前已发声的主和弦而不向前解决，使表层看似 V–ii 的反功能进行在深层仍严守 I–ii⁷–V⁷–I 乐句模型。",
        },
        {
          q: "把第 13 章的下行五度链（vi–ii–V–I）再向前拓展一环纳入中和弦，得到的完整下行五度进行是？",
          options: ["I – IV – iii – V – I", "iii – vi – ii – V – I", "V – iii – IV – ii – I", "I – ii – iii – IV – V"],
          ans: 1,
          exp: "iii–vi–ii–V–I 连续以根音下行五度推进，在古典与流行爵士音乐中都极具前进动力。",
        },
        {
          q: "总结全书第 1–3 部所学的全部自然音和声，西方古典调性音乐最常遵循的三种基本根音进行方向是？",
          options: [
            "上行五度、下行二度、上行三度",
            "下行五度（如 V–I、ii–V）、上行二度（如 iii–IV、vii°⁷–i）、下行三度（如 I–vi–IV–ii）",
            "仅允许下行二度",
            "仅允许增四度跳进",
          ],
          ans: 1,
          exp: "下行五度（上行四度）、上行二度、下行三度构成了西方古典调性自然音和声前进的三大核心根音运动法则。",
        },
      ],
    },
    "quiz-15": {
      title: "第 15 章 术语与听觉自测（乐段与曲式图示）",
      questions: [
        {
          q: "【听觉辨识】试听下方两乐句骨架：前句停于半终止（^2），后句从主和弦重新启程并落于完满正格终止（^1），它属于？",
          audio: () => window.MusicAudio.playDemoById("15.4"),
          options: ["连续型乐段", "中断型乐段（Interrupted Period）", "收拢型乐段", "单乐句"],
          ans: 1,
          exp: "前句以半终止打断调性与旋律下行（^3→^2 //），后句在主和弦上重新出发完成 ^3→^2→^1 与 PAC，这是标准的中断型乐段。",
        },
        {
          q: "判断一段音乐是否构成“乐段（Period）”必须同时满足哪两个最核心条件？",
          options: [
            "必须正好八小节，且前后句旋律完全相同",
            "必须包含两个各自拥有终止式的乐句，且后句的终止式比前句更具收束力",
            "前句必须以 PAC 结束，后句必须以 HC 结束",
            "必须转调到属调",
          ],
          ans: 1,
          exp: "乐段的本质是“两乐句 + 延迟收束（后句终止强于前句）”；长度并非固定为 8 小节（如 16 小节乐段也很常见）。",
        },
        {
          q: "区分“中断型乐段”与“连续型乐段（Continuous Period）”的关键依据是？",
          options: [
            "旋律是否相似",
            "前句半终止之后，后句是回到主和弦重新开始（中断型），还是以非主和弦如 V⁷ 或 ii 接续推进（连续型）",
            "作品是声乐还是器乐",
            "拍号是单拍子还是复拍子",
          ],
          ans: 1,
          exp: "在连续型乐段中，后句以非主和弦（如 V⁷ 或 ii）开始，直接承接前句留下的和声势能而不重返主和弦起头。",
        },
        {
          q: "某乐段的前句以不完满正格终止（IAC）收束，后句以完满正格终止（PAC）收束，且前后句旋律开头相似。其完整名称是？",
          options: ["对比中断型乐段", "平行收拢型乐段（Parallel Sectional Period）", "对比连续型乐段", "开放转调乐段"],
          ans: 1,
          exp: "旋律相似（a + a′）= 平行（Parallel）；前句 IAC + 后句 PAC（两句皆收拢于主和弦而强弱递进）= 收拢型（Sectional）。",
        },
        {
          q: "为什么贝多芬《钢琴小品》WoO 82 虽然在中间第 4 小节有一处清晰停顿，却并不是一个乐段？",
          options: [
            "因为它是小调作品",
            "因为第 4 小节停顿落在属前和弦 ii6/4 上，并非终止式，全段只有一个终止式（第 8 小节），因此只是一个八小节单乐句",
            "因为第 8 小节是完满正格终止",
            "因为它没有使用终止四六和弦",
          ],
          ans: 1,
          exp: "仅有旋律休止停顿（caesura）而无和声终止式只能划分次乐句（subphrase），不能构成乐段所需的两个独立乐句。",
        },
      ],
    },
    "quiz-16": {
      title: "第 16 章 术语与听觉自测（句式结构、复乐段与不对称乐段）",
      questions: [
        {
          q: "【听觉辨识】试听这段四乐句曲式骨架（弱 HC → 强 HC // 弱 HC → PAC），它属于哪一种大型乐段结构？",
          audio: () => window.MusicAudio.playDemoById("16.6"),
          options: ["单乐句句式结构", "复乐段（Double Period）", "三乐句不对称乐段", "单二部曲式"],
          ans: 1,
          exp: "四个乐句分为两对，前句组与后句组各自被一个较弱的中间半终止一分为二，第 8 小节强 HC 与第 16 小节 PAC 遥相呼应，构成复乐段。",
        },
        {
          q: "一个标准的音乐“句式结构（Sentence，亦称乐句式）”必须具备哪四个要素？",
          options: [
            "两个独立终止式、四个乐句、转调、皮卡第三度",
            "1+1+2（短—短—长）比例、前两个短单位的重复、后半段的能量强化、以及末尾的一个终止式",
            "前句 HC + 后句 PAC + 必须 16 小节 + 必须含延留音",
            "四个完全相同的 2 小节乐句",
          ],
          ans: 1,
          exp: "句式结构是单一乐句：1+1+2 比例 + 初始乐思重复 + 后半段强化（加快节奏/和声/分裂/嵌套）+ 句末终止式（HC 或 AC）。",
        },
        {
          q: "为什么两个“句式结构（Sentences）”可以组合成一个“乐段（Period）”？",
          options: [
            "因为句式结构与乐段是同一个概念",
            "因为曲式可在多层次运作：句式结构组织的是“单个乐句”的内部比例，而乐段组织的是“一对乐句”的收束配对",
            "因为句式结构没有终止式",
            "因为乐段必须包含四个句式结构",
          ],
          ans: 1,
          exp: "一个 8 小节句式结构（落于 HC）+ 另一个 8 小节句式结构（落于 PAC）即可构成 16 小节平行中断型乐段——典型的“曲式中的曲式”。",
        },
        {
          q: "在 2+2+4 的句式结构中，后半段 4 小节内部再次采用 1+1+2 的比例进行分裂与强化，这一手法称为？",
          options: ["回声扩展", "嵌套（Nesting）", "声部交换", "后联属和弦"],
          ans: 1,
          exp: "句式结构后半段以缩小一半的 1+1+2 比例复现整体 2+2+4 格局，称为嵌套（nesting）。",
        },
        {
          q: "在路易丝·法朗克三重奏（Op. 45）的不对称乐段中，为什么后句从原本预期的 8 小节被拉长到了 12 小节？",
          options: [
            "因为作曲家忘记了前句长度",
            "因为第 16 小节预期落地的终止式被规避（低音 ^5 转向 ^6 配 iv⁶），后句被迫重新尝试一轮终止进行方才完成收束",
            "因为多写了一个前句",
            "因为速度标记突然减慢一倍",
          ],
          ans: 1,
          exp: "规避终止迫使后句重新蓄力完成终结，是古典与浪漫派作品中扩展乐句长度、制造不对称乐段的经典戏剧手法。",
        },
      ],
    },
    "quiz-mi": {
      title: "间奏篇 术语与听觉自测（音乐动机与变换技法）",
      questions: [
        {
          q: "【听觉辨识】试听两段移位对比：前半段留在自然调内、音程大小略变，后半段精确按半音数移动并带入变音记号。二者依次是？",
          audio: () => window.MusicAudio.playDemoById("MI.6A"),
          options: [
            "严格移位 vs 倒影",
            "调内移位（Tonal Transposition）vs 严格移位（Real Transposition）",
            "扩大 vs 减值",
            "逆行 vs 插入",
          ],
          ans: 1,
          exp: "调内移位按调内音阶音级移动以保持调性统一；严格移位按精确半音数移动以保持精确音程（常引入调外变音）。",
        },
        {
          q: "在舒伯特《幻日》中，动机旋律 C♯–B–C♯–D–C♯ 保持音高与节奏完全不变，但伴奏由明亮的 A 大调转为暗沉的 f♯ 小调。这属于？",
          options: ["动机分裂", "重新配和声（Reharmonization）的严格重复", "逆行倒影", "节奏扩大"],
          ans: 1,
          exp: "在不改动动机音高与节奏的前提下更换其底层和声语境，称为重新配和声（reharmonization），极富词乐表现力。",
        },
        {
          q: "将动机中所有音符的节奏时值按同一比例拉长（仿佛放慢演奏）与按同一比例缩短（仿佛加快演奏），分别称为？",
          options: [
            "倒影与逆行",
            "扩大（Augmentation）与减值（Diminution）",
            "插入与分裂",
            "模仿与嵌套",
          ],
          ans: 1,
          exp: "同步拉长全部时值为节奏扩大（augmentation）；同步缩短全部时值为节奏减值（diminution）。",
        },
        {
          q: "把动机的每个上行音程改为同等大小的下行音程（上下翻转），然后再从最后一个音倒着演奏到第一个音，这一复合变换称为？",
          options: ["调内移位", "逆行倒影（Retrograde Inversion，RI）", "动机嵌套", "展开性插入"],
          ans: 1,
          exp: "倒影（上下翻转）与逆行（首尾倒序）的组合称为逆行倒影（RI）；如普莱斯奏鸣曲中三音动机的 RI 保留了原动机的两个音程大小，仅反转了顺序。",
        },
        {
          q: "在贝多芬《钢琴小品》Op. 119 No. 2 中，右手奏出慢速双辅助音动机，而左手高音区同步以倒影和减值形式在其中演奏同一动机，这种跨尺度同源结构称为？",
          options: ["严格模仿", "动机嵌套（Motivic Nesting）", "收拢型乐段", "平行进行"],
          ans: 1,
          exp: "同一动机在不同结构尺度与声部中“大动机包裹小动机”同时发生，称为动机嵌套（motivic nesting）。",
        },
      ],
    },
    "quiz-17": {
      title: "第 17 章 术语与听觉自测（副属和弦、副导和弦与离调）",
      questions: [
        {
          q: "【听觉辨识】试听两段对比进行：后半段在 V 与 vi 之间加入低音半音经过音构成 vii°⁷/vi，显著强化了下中和弦的到达感。这是？",
          audio: () => window.MusicAudio.playDemoById("17.14"),
          options: ["普通半终止", "半音化阻碍终止（Chromaticized Deceptive Cadence）", "变格终止", "规避终止"],
          ans: 1,
          exp: "在 V–vi 的低音 ^5–^6 之间填入 ♯^5 构成 vii°⁷/vi，将阻碍目标 vi 临时主化，称为半音化阻碍终止。",
        },
        {
          q: "下列哪一个自然三和弦“无法”被副属和弦离调（临时主化）？",
          options: ["大调中的 ii 和弦", "小调中的 III 和弦", "大小调中的 vii° 和弦（以及小调中的 ii° 和弦）", "大调中的 vi 和弦"],
          ans: 2,
          exp: "减三和弦本身不稳定、无法充当临时主和弦，因此不存在 V/vii° 或小调中的 V/ii°。",
        },
        {
          q: "在大调中构筑 V⁷/IV（以及在小调中构筑 V⁷/VI）时，为何和弦七音是“必不可少”的？",
          options: [
            "因为它们必须包含两个升号",
            "因为若省略半音降低的和弦七音，仅剩的三和弦就与本调原有的自然主和弦/中三和弦完全相同，无法产生离调推动力",
            "因为大调没有 IV 和弦",
            "因为副属和弦永远不能用三和弦",
          ],
          ans: 1,
          exp: "大调的 V/IV 就是自然 I，小调的 V/VI 就是自然 III；唯有加入降低的和弦七音（♭^7 或 ♭^2）才能激发向 IV/VI 解决的属七张力。",
        },
        {
          q: "在 C 大调中，如果某个副属和弦 V⁷/vi（E 属七和弦）没有解决至 a 小三和弦（vi），而是意外解决至 F 大三和弦，这在分析中称作？",
          options: ["对斜关系", "副属和弦的阻碍解决（标记为 VI/vi，即 a 小调中的阻碍进行）", "离调半终止", "后联属和弦"],
          ans: 1,
          exp: "E⁷ → F 恰是临时主调 a 小调中的 V⁷–VI 阻碍进行，标记为 VI/vi 能准确传达其在语境中的听觉惊喜。",
        },
        {
          q: "当自然音高与其半音变化音（如 C 与 C♯）在相邻和弦中分别出现在两个“不同声部”（尤其是两外声部）时，产生的刺耳音响称为？",
          options: ["声部交换", "对斜关系（Cross Relation）", "皮卡第三度", "延留音"],
          ans: 1,
          exp: "半音变化音应尽量由同一声部内的自然音形态预备；分处两声部即产生对斜关系（cross relation），外声部之间尤为刺耳。",
        },
      ],
    },
    "quiz-18": {
      title: "第 18 章 术语与听觉自测（近关系调与自然音转调）",
      questions: [
        {
          q: "【听觉辨识】试听前后两段 D 大调选段：两处均落于 A 大三和弦，但前者为 D 大调半终止，后者经 G♯ 确立了 A 大调。二者的正确终止标记依次是？",
          audio: () => window.MusicAudio.playDemoById("18.10"),
          options: ["PAC: I 与 HC: V", "HC: I（主调属和弦）与 PAC: V（属调主和弦）", "IAC: I 与 HC: I", "PAC: IV 与 PAC: V"],
          ans: 1,
          exp: "区分属和弦与属调性是转调分析的核心：前者停在主调的 V（HC: I），后者已转入 A 大调并确认新主音（PAC: V）。",
        },
        {
          q: "离调（Tonicization）与转调（Modulation）之间最根本的判别标准是什么？",
          options: [
            "转调必须更改乐谱调号，离调不改调号",
            "离调是“一日游”，在原主调形成终止；转调是“在外过夜”，必须在新调性上形成明确的终止式以确立新主音",
            "离调只能用单个和弦，转调必须用十个和弦",
            "转调只能发生在大调乐曲中",
          ],
          ans: 1,
          exp: "新调性是否由终止式加以确立，是区分转调与（哪怕较长的）扩展离调的黄金准则。",
        },
        {
          q: "在 d 小调（1 个降号）中，它的五个近关系调（Closely Related Keys）包括下列哪一组？",
          options: [
            "F 大调、g 小调、A 大调（V）、B♭ 大调、C 大调",
            "F 大调（III）、g 小调（iv）、a 小调（小属调 v，非大 V）、B♭ 大调（VI）、C 大调（VII）",
            "D 大调、e 小调、G 大调、A 大调、b 小调",
            "c 小调、e♭ 小调、f 小调、g 小调、a 小调",
          ],
          ans: 1,
          exp: "小调近关系调依据自然小调音阶（调号相差不超过 1 个升降号）得出：III、iv、v（切记是小属调 v 而非大 V）、VI、VII。",
        },
        {
          q: "关于共同和弦（Pivot Chord，亦称枢纽和弦）的选择原则，下列哪项表述完全正确？",
          options: [
            "副属和弦因为色彩鲜明，是最好的共同和弦",
            "共同和弦必须在两个调性中均为自然音和弦，且在新调中充当属前和弦（ii 或 IV）时效果最强",
            "共同和弦必须总是第二转位四六和弦",
            "共同和弦总是出现在新调特征音出现之后",
          ],
          ans: 1,
          exp: "共同和弦必为两调共有的自然音和弦（副属和弦绝非共同和弦），通常紧邻新调特征音首次出现之前，并在新调中作属前功能最佳。",
        },
        {
          q: "在转调写作中，所谓“登门槛技法（Foot-in-the-Door Technique）”指的是什么？",
          options: [
            "直接从旧调主和弦跳进到新调主和弦",
            "在共同和弦之后，先用新调的嵌入式乐句模型（如 V4/2–I⁶）先行轻叩新调大门，随后再以完满正格终止正式确认",
            "连续使用五个副属和弦",
            "在乐句末尾省略终止式",
          ],
          ans: 1,
          exp: "先以局部嵌入式乐句模型（小请求）让耳朵自然习惯新主音，随后的正格终止（大请求）便显得顺理成章、极具说服力。",
        },
      ],
    },
    "quiz-19": {
      title: "第 19 章 术语与听觉自测（和声模进与副属/转调模进）",
      questions: [
        {
          q: "【听觉辨识】试听这段模进：每组原型逐次下行自然三度（I–V–vi–iii–IV–I），这属于四大基本和声模进中的哪一种？",
          audio: () => window.MusicAudio.playDemoById("19.7"),
          options: ["D2 (↓5,↑4) 下行五度循环", "D3 (↓4,↑2) 帕赫贝尔 / 下行 5–6 模进", "A2 (↓3,↑4) 上行 5–6 模进", "A2 (↑5,↓4) 上行模进"],
          ans: 1,
          exp: "每组两和弦单位比前一组低一个自然三度，根音按“下四度、上二度”交替，即 D3 (↓4,↑2) 模进。",
        },
        {
          q: "在分析乐句中的和声模进时，为什么教科书要求“只为模进的第一个和弦与最后一个和弦标注罗马数字”？",
          options: [
            "因为中间和弦都没有根音",
            "因为和声模进宛如“自动人行步道”，其内部由纯模式驱动，只有首尾两和弦真正参与乐句的功能和声推进",
            "因为和声模进不能超过四个和弦",
            "因为模进中全部都是副属和弦",
          ],
          ans: 1,
          exp: "模进作为整体装饰并连接首尾两个结构性和声；标出模进类型、括号划分原型与移位，并仅为首尾标罗马数字，最能清晰呈现其结构意义。",
        },
        {
          q: "在纯自然音的 D2 (↓5,↑4) 下行五度循环模进中，为何会出现一个“低音三全音跳进”与一个“原位减三和弦”？",
          options: [
            "这是作曲家的失误",
            "为了严格留在原调自然音阶内而不螺旋偏离调性，同时维系模进既定的根音循环模式",
            "因为 D2 模进只能在小调中使用",
            "为了制造转调",
          ],
          ans: 1,
          exp: "正是这处调内三全音（如 C 大调 IV–vii°）把五度循环拉回原调内部，而模进的强大惯性令原位减三和弦听来合情合理。",
        },
        {
          q: "在带“连锁七和弦（Interlocking Sevenths）”的四声部 D2 (↓5,↑4) 模进中（如《秋叶》原理），声部配置有什么特点？",
          options: [
            "所有七和弦都必须四音完整",
            "每隔一个七和弦需省略五音、重复根音；两个上方声部交替承担当前七音与预备下一七音的角色",
            "只能使用属七和弦一种性质",
            "和弦七音全部向上跳进解决",
          ],
          ans: 1,
          exp: "连锁七和弦在四声部中采取“完整七和弦”与“省五音、重根音七和弦”交替，且每个七音均具共同音预备与下行级进解决。",
        },
        {
          q: "在 A2 (↓3,↑4) 上行模进的自然音支柱之间插入副属 V⁶（或 V6/5）和弦，会在低音声部产生什么标志性线条？",
          options: [
            "完全静止的持续低音",
            "一条极具前进张力的半音阶上行低音（如 C–C♯–D–D♯–E）",
            "连续的下行五度大跳",
            "哀歌低音下行四度",
          ],
          ans: 1,
          exp: "副属 V⁶ / V6/5 的低音恰好是下一个自然音支柱的临时导音，从而把原本反复的级进低音连成凌厉的半音上行线条。",
        },
      ],
    },
    "quiz-20": {
      title: "第 20 章 术语与听觉自测（二部曲式与连续变奏）",
      questions: [
        {
          q: "【听觉辨识】试听这段四小节循环低音（A–G–F–E），它是蒙特威尔第《宁芙的哀歌》连续变奏的核心脊梁，这种重复低音称为？",
          audio: () => window.MusicAudio.playDemoById("20.11"),
          options: ["阿尔贝蒂低音", "固定低音 / 固定音型（Ground Bass / Ostinato）", "对位终止", "再现段"],
          ans: 1,
          exp: "反复循环的顽固低音线条称为固定低音（ground bass），是巴洛克连续变奏（恰空 / 帕萨卡利亚）的经典基础。",
        },
        {
          q: "区分“收拢性二部曲式（Sectional Binary）”与“开放性二部曲式（Continuous Binary）”的唯一核心判据是什么？",
          options: [
            "是否带有反复记号",
            "第一反复段末尾的终止式：落于主调主和弦（闭合，如 PAC: I）为收拢性；落于非主和弦（开放，如 HC: I 或 PAC: V）为开放性",
            "第二反复段是否比第一反复段长",
            "作品是否为小步舞曲",
          ],
          ans: 1,
          exp: "第一反复段是否和声闭合（收于主调主和弦）直接决定了二部曲式的调性类型（收拢性 vs 开放性）。",
        },
        {
          q: "在“再现二部曲式（Rounded Binary Form）”中，第二反复段被清晰划分为哪两个功能截然不同的次段落？",
          options: [
            "前句与后句",
            "展开对比段（Digression，常结束于主调半终止）与双重再现段（Return，带回开头旋律与主调）",
            "主题与尾声",
            "模进原型与模进移位",
          ],
          ans: 1,
          exp: "再现二部曲式的第二反复段先借展开对比段制造不稳定与对比，落于主调 HC 后迎来旋律与调性的“双重再现”。",
        },
        {
          q: "什么是“对称二部曲式（Balanced Binary Form）”？在开放性二部曲式中它如何处理结尾材料？",
          options: [
            "两个反复段小节数必须完全相等",
            "两个反复段以相同的旋律终止材料收尾；若属开放性二部，则将第一反复段末尾（如属调）的终止材料移位至主调重现于全曲结尾",
            "两个反复段必须完全相同",
            "仅限于大调乐曲",
          ],
          ans: 1,
          exp: "对称二部曲式的标志是两反复段“同尾”（rhyming endings）；开放性对称二部需将原非主调结尾移位至主调以完成收束（如莫扎特 K. 284）。",
        },
        {
          q: "如果一首二部曲式的第一反复段本身是一个“开放转调乐段（Progressive Period）”，那么这首二部曲式必然属于？",
          options: ["收拢性二部曲式", "开放性二部曲式（Continuous Binary Form）", "必然是单二部曲式", "必然是连续变奏套曲"],
          ans: 1,
          exp: "开放转调乐段终结于非主调性，因此该第一反复段在调性上是开放的，必然构成开放性二部曲式。",
        },
      ],
    },
    "quiz-21": {
      title: "第 21 章 术语与听觉自测（调式交替）",
      questions: [
        {
          q: "【听觉辨识】试听这段浪漫派变格进行（I – IV – iv – I），大调中借用小下属和弦产生 ^6–♭^6–^5 半音滑落，这种经典手法俗称？",
          audio: () => window.MusicAudio.playDemoById("21.20A"),
          options: ["弗里吉亚半终止", "融入调式交替的变格进行（好莱坞终止）", "阻碍终止", "皮卡第三度"],
          ans: 1,
          exp: "IV – iv – I（含 ^6–♭^6–^5 半音下行）是极具电影配乐温情色彩的调式交替变格进行（中国大陆标准称“调式交替”，勿称“调式互换”）。",
        },
        {
          q: "在大调中引入“调式交替（Modal Mixture）”时，哪一个变化音级是最核心、最常见、催生出 iv、ii°、iiø⁷ 与 vii°⁷ 的主力音级？",
          options: ["♯^4（升下属音）", "♭^6（降下中音，借自同主音小调）", "♭^2（降上主音）", "♯^1（升主音）"],
          ans: 1,
          exp: "借自同主音小调的 ♭^6 是调式交替最常见的音级，它自然产生 iv、ii°⁶、iiø6/5、vii°⁷ 等色彩浓郁的和弦。",
        },
        {
          q: "在大调中同时借用 ♭^6 与 ♭^3 形成的 ♭VI 和弦充当阻碍进行（V⁷ – ♭VI）时，声部进行上应如何处理重复音？",
          options: ["重复根音 ♭^6", "与自然阻碍进行一样重复和弦三音（主音 ^1）", "重复五音 ♭^3", "省略三音"],
          ans: 1,
          exp: "无论自然阻碍（V–vi）还是混合阻碍（V–♭VI），导音上行至 ^1 且 ^2 下行至 ^1，均应重复和弦三音 ^1 以免平行五八度与增二度。",
        },
        {
          q: "在 C 大调中出现 E 大三和弦（E–G♯–B），如何判断它是“副属和弦 V/vi”还是“二级调式交替和弦 III♯”？",
          options: [
            "只要出现 G♯ 就一定是副属和弦",
            "看其解决去向：若解决至 vi（a 小调）则为副属和弦 V/vi；若未解决至 vi（如直接接 IV 或回 I）则为二级调式交替 III♯",
            "取决于它是否采用第一转位",
            "取决于作品的速度标记",
          ],
          ans: 1,
          exp: "三级大三和弦（III♯）与六级大三和弦（VI♯）属于二级调式交替（改变自然小三和弦三音），只有不向预期的临时主和弦解决时才标记为 III♯ / VI♯。",
        },
        {
          q: "下列哪一项关于“调式交替（Modal Mixture）”的中国大陆音乐学院标准术语说法正确？",
          options: [
            "标准术语为“调式互换”",
            "标准术语为“调式交替”（或“同主音大小调交替”），指在主调框架内借用同主音异质调式的音级与和弦",
            "指从一个调永久转调到属调",
            "仅指小调借用大调的皮卡第三度，大调不能借用小调",
          ],
          ans: 1,
          exp: "大陆音乐学院规范称 Modal Mixture 为“调式交替”；大小调双向均可借用，其中大调向同主音小调借用最为丰富常见。",
        },
      ],
    },
    "quiz-22": {
      title: "第 22 章 术语与听觉自测（半音转调与词乐关系）",
      questions: [
        {
          q: "【听觉辨识】试听这段从 E 大调直接切换至远关系调 C 大调（♭VI）的进行，两主和弦之间仅靠单音 E 搭建悬桥，它属于哪类半音转调？",
          audio: () => window.MusicAudio.playDemoById("22.6A"),
          options: ["自然共同和弦转调", "半音共同音转调（Common-Tone Modulation）", "下行五度模进转调", "等音减七转调"],
          ans: 1,
          exp: "E 大调与 C 大调为三度关系的半音中音调，无共同和弦，而是借单一持续共同音 E（E: ^1 → C: ^3）直接切换调性，称为半音共同音转调。",
        },
        {
          q: "什么是“变化共同和弦转调（Chromatic Pivot-Chord Modulation）”？",
          options: [
            "两个调性中都是自然音和弦的转调",
            "共同和弦至少在其中一个调性里属于变化和弦（最常见是旧调的调式交替和弦，同时是新调的自然音属前和弦）",
            "完全不使用任何共同和弦的直接转调",
            "只能在近关系调之间使用",
          ],
          ans: 1,
          exp: "例如 A 大调的混合下属 iv（d 小三和弦）恰好是远关系调 C 大调（♭III）的自然音 ii，从而成为跨越远关系调边界的变化共同和弦。",
        },
        {
          q: "如何迅速找出一首大调乐曲（如 A 大调）最常见的半音关系远关系调？",
          options: [
            "只看比原调多 6 个升号的调",
            "先找出其同主音小调（a 小调）的所有近关系调（C/♭III、d/iv、e/v、F/♭VI、G/♭VII），这些正是原大调最常用的半音转调目标",
            "只能转往升四级调",
            "半音转调没有规律可循",
          ],
          ans: 1,
          exp: "原大调的同主音小调之近关系调（尤其 ♭III 与 ♭VI）恰好通过调式交替与原调紧密相连，构成最富戏剧性的半音转调家族。",
        },
        {
          q: "为何在多升号大调（如 B 大调或 E 大调）转往 ♭VI 调时，作曲家经常使用“等音记谱（Enharmonic Respelling）”？",
          options: [
            "为了故意提高视奏难度",
            "避免陷入极多降号或重降号的繁琐调号，改用调号简洁明了的等音调（如 B 大调的 ♭VI 记作 G 大调而非 A♭♭ 大调）",
            "因为钢琴上弹不出 ♭VI 的音高",
            "因为等音记谱会改变实际发出的音响",
          ],
          ans: 1,
          exp: "等音记谱不改变任何实际音响，却能极大减轻读谱负担，让乐手在多升号语境中清晰阅读 ♭VI 或 ♭III 调的乐段。",
        },
        {
          q: "在舒伯特《笑与泪》（D. 777）与《恶色》（D. 795）等艺术歌曲中，调式交替与半音转调如何服务于词乐关系？",
          options: [
            "仅仅是为了炫耀和声技巧，与歌词无关",
            "通过同主音大小调明暗切换或骤然转入远关系调，具象化歌词中的情感反转、记忆闪回、幻想破灭或双重心理矛盾",
            "只用于描绘自然风景，不表现人物心理",
            "必须每小节都转一次调",
          ],
          ans: 1,
          exp: "浪漫派艺术歌曲常以大/小调明暗对比与半音中音调转换映射“欢笑与泪水”“幻想与现实”的剧烈情感张力。",
        },
      ],
    },
    "quiz-23": {
      title: "第 23 章 术语与听觉自测（拿波里和弦）",
      questions: [
        {
          q: "【听觉辨识】试听前后两段小调终止进行：后半段在属和弦前引入一个低音为 ^4、色彩哀婉高贵的大三和弦，它是？",
          audio: () => window.MusicAudio.playDemoById("23.2A"),
          options: ["自然音 ii°⁶", "拿波里六和弦（Neapolitan Sixth Chord，♭II⁶）", "副属和弦 V/V", "法国增六和弦"],
          ans: 1,
          exp: "建立在降上主音 ♭^2 上的大三和弦、常以第一转位（低音 ^4）充当强力属前和弦，称为拿波里六和弦（♭II⁶）。",
        },
        {
          q: "四部和声中写作拿波里六和弦（♭II⁶）时，常规应重复哪一个音？其标志性声部进行 ♭^2 → ^7 构成什么旋律音程？",
          options: [
            "重复根音 ♭^2；上行增二度",
            "重复低音（和弦三音 ^4）；♭^2 向下行进减三度（diminished third）解决至属和弦的导音 ^7",
            "重复五音 ♭^6；保持不动",
            "省略三音 ^4",
          ],
          ans: 1,
          exp: "♭II⁶ 常规重复低音 ^4（稳固的调内自然音），切忌重复变化根音 ♭^2；由 ♭^2 直接下行减三度至导音 ^7 再上行回 ^1，是拿波里最动人的旋律线条。",
        },
        {
          q: "当 ♭II⁶ 经由终止四六和弦解决至属和弦（♭II⁶ – V6/4–5/3）时，为什么要警惕原声部排列中的平行五度？",
          options: [
            "因为 ♭II⁶ 包含增五度",
            "因为若 ♭^2 直接级进下行至 ^1（V6/4 的四度音）且位于 ♭^6（下行至 ^5）之上，就会与 ^4–^5 低音或内声部产生隐蔽平行五度——务必保持合理声部位置并善用 V6/4",
            "因为拿波里和弦绝不能接终止四六",
            "因为终止四六不能出现在小调中",
          ],
          ans: 1,
          exp: "在 ♭II⁶ → V6/4–5/3 中，确保 ♭^2（如 D♭）与 ♭^6（如 A♭）不以纯五度平行滑向 ^1（C）与 ^5（G），把 ♭^2 放在高于 ♭^6 的四度位置（或让低音/内声部避开纯五度）即可完美规避。",
        },
        {
          q: "在什么语境下，拿波里和弦最常以“原位（♭II）”而非第一转位（♭II⁶）出现？",
          options: [
            "作为全曲的第一个和弦",
            "当它被副属和弦（如 V⁷/♭II）短暂离调扩展、或作为共同和弦转调进入拿波里调（♭II 调）时",
            "每逢半终止都必须用原位 ♭II",
            "原位 ♭II 在音乐史上从未出现过",
          ],
          ans: 1,
          exp: "虽然属前功能中 ♭II⁶ 占绝对主流，但通过 V/♭II 离调聚焦或转调至 ♭II 调时，原位 ♭II 能展现厚重宏伟的独立主和弦气场。",
        },
        {
          q: "在舒伯特 c 小调《四重奏乐章》（D. 703）中，拿波里和弦如何充当“共同和弦”实现令人屏息的远关系转调？",
          options: [
            "作为 c 小调的 V 转入 G 大调",
            "c 小调的拿波里和弦（D♭ 大三和弦）直接被重新阐释为 D♭ 大调的主和弦 I（或反之将旧调 I 重新阐释为新调 ♭II）",
            "通过连续五个减七和弦转调",
            "拿波里和弦不能作共同和弦",
          ],
          ans: 1,
          exp: "拿波里和弦（大三和弦）可无缝与远关系调的 I、IV 或 V 等自然大三和弦互为等音/变化共同和弦，实现相差半音的惊艳转调。",
        },
      ],
    },
    "quiz-24": {
      title: "第 24 章 术语与听觉自测（增六和弦）",
      questions: [
        {
          q: "【听觉辨识】试听两组以完全相同的四个琴键起首的进行：前半段外声部反向扩张解决至 c 小调属和弦，后半段却落入 D♭ 大调主和弦！这种“音乐双关”运用了？",
          audio: () => window.MusicAudio.playDemoById("24.18"),
          options: ["自然共同和弦转调", "等音转换（Enharmonic Reinterpretation：Ger6/5 ↔ V⁷）", "皮卡第三度", "弗里吉亚半终止"],
          ans: 1,
          exp: "德国增六和弦（Ger6/5，如 A♭–C–E♭–F♯）与属七和弦（V⁷，如 A♭–C–E♭–G♭）音响完全等价，仅因 F♯↗G 与 G♭↘F 解决方向相反便能一步跨入拿波里等远关系调。",
        },
        {
          q: "所有三种标准增六和弦（It⁶、Fr4/3、Ger6/5）共同拥有的三个核心音级是什么？其核心张力如何解决？",
          options: [
            "^1、^3、^5，全部保持不动",
            "低音 ↓^6（大调为 ♭^6）、主音 ^1 与变化音 ♯^4；构成增六度的 ↓^6 与 ♯^4 反向半音向外扩张解决至属音 ^5 的纯八度",
            "^2、^4、^6，向内收缩解决至 ^3",
            "♭^2、^4、♭^6，直接跳进至 ^1",
          ],
          ans: 1,
          exp: "增六和弦将调式交替（♭^6 ↘ ^5）与离调（♯^4 ↗ ^5）融为一体，以双向半音将音乐强力推向属音 ^5。",
        },
        {
          q: "It⁶、Fr4/3 与 Ger6/5 这三种增六和弦在共有三音（♭^6、^1、♯^4）之外，各自添加的第四个声部音分别是什么？",
          options: [
            "It⁶ 加 ^5；Fr4/3 加 ^7；Ger6/5 加 ^4",
            "It⁶ 重复主音 ^1；Fr4/3 加入 ^2；Ger6/5 加入 ♭^3（小调自然 ^3）",
            "三者音高完全相同，只是低音转位不同",
            "It⁶ 加 ♭^2；Fr4/3 加 ♭^3；Ger6/5 加 ^6",
          ],
          ans: 1,
          exp: "速记口诀：意大利（It⁶）只有三音、重复 ^1；法国（Fr4/3）加 ^2（辛辣二度碰撞）；德国（Ger6/5）加 ♭^3（酷似属七和弦）。",
        },
        {
          q: "为何德国增六和弦（Ger6/5）通常先解决至终止四六和弦（V6/4–5/3），而非直接解决至原位 V？",
          options: [
            "因为 Ger6/5 不含 ♯^4",
            "因为若直接解决至原位 V，低音 ♭^6→^5 与上方 ♭^3→^2 会产生平行五度；先接终止四六让 ♭^3 保持延留后再下行，即可完美规避",
            "因为德国增六和弦只能在大调使用",
            "因为原位 V 不能跟在增六和弦后面",
          ],
          ans: 1,
          exp: "Ger6/5 直接接 V 会出现著名的“莫扎特五度”（低音 ♭^6–^5 与 ♭^3–^2 的平行五度）；先接 V6/4 是教科书中最规范、最优雅的化解方案。",
        },
        {
          q: "什么是“德国减三度和弦（German Diminished-Third Chord，Ger⁷）”？它常如何出现？",
          options: [
            "把德国增六和弦省略三音",
            "将 Ger6/5 转位使 ♯^4 位于低音、♭^6 位于上方（增六度转为减三度），常通过与 Ger6/5 的声部交换（Ger6/5 – P6/4 – Ger⁷）扩展属前张力",
            "用自然音组成的普通减七和弦",
            "仅存在于无调性音乐中",
          ],
          ans: 1,
          exp: "将 ♯^4 置于低音后，♯^4 与 ♭^6 构成减三度且上方含七度，记作 Ger⁷；与 V4/2 互为等音等价和弦（如柴可夫斯基《睡美人》选段）。",
        },
      ],
    },
    "quiz-25": {
      title: "第 25 章 术语与听觉自测（三部曲式）",
      questions: [
        {
          q: "【听觉辨识】试听这段乐曲的段落衔接：在主调正格终止后先出现稳固的主持续音段落，随后突然转为不稳定并推向新调的属七和弦，这两段结缔组织依次是？",
          audio: () => window.MusicAudio.playDemoById("25.3"),
          options: ["引子 → 尾声", "小尾声（Codetta）→ 连接部（Transition）", "再连接部 → 小尾声", "器乐叠奏 → 离题段"],
          ans: 1,
          exp: "正格终止后锚定当前主调的段落是小尾声（codetta）；随后离开主调、准备下一非主调段落的桥梁则是连接部（transition）。",
        },
        {
          q: "区分“三部曲式（ABA）”的 B 段与“再现二部曲式（a–离题段–a′）”的离题段，最核心的判据是什么？",
          options: [
            "是否有反复记号",
            "B 段拥有自身独立稳定的新调性（常以该调终止收束）与鲜明对比的旋律、织体和性格；而离题段不具独立调性，常在主调内作不稳定模进并落于主调半终止",
            "三部曲式只能用于声乐作品",
            "再现二部曲式不能超过 16 小节",
          ],
          ans: 1,
          exp: "三部曲式属于组合曲式，其 B 段具有高度的调性与主题独立性；再现二部曲式的离题段则依附于全曲的单一调性进程。",
        },
        {
          q: "在三部曲式分类记号 A॥BA॥ 中，双竖线（॥）代表什么？A॥BA॥ 属于哪一种三部曲式？",
          options: [
            "双竖线代表反复记号；属于开放性三部曲式",
            "双竖线代表该段以自身调性的完满正格终止（PAC）收拢；A॥BA॥ 属于部分收拢性三部曲式（A 收拢，B 开放）",
            "双竖线代表休止符；属于完全收拢性三部曲式",
            "双竖线代表转调；属于复二部曲式",
          ],
          ans: 1,
          exp: "A॥B॥A॥ 为完全收拢性三部曲式，A॥BA॥（常见）与 AB॥A॥（罕见）为部分收拢性三部曲式，ABA॥ 为开放性三部曲式。",
        },
        {
          q: "关于“连接部（Transition）”与“再连接部（Retransition）”的位置与方向，下列哪项完全正确？",
          options: [
            "两者可以随意互换使用",
            "连接部引向非主调（位于 A→B 之间）；再连接部从非主调返回主调（位于 B→A′ 之间，常呈现主调属持续音）",
            "再连接部位于尾声之后",
            "小步舞曲—三声中部曲式必然包含很长的连接部与再连接部",
          ],
          ans: 1,
          exp: "Transition 离开主调，Retransition（return transition）回归主调；小步舞曲与三声中部各自独立完满收拢，故通常不含连接部与再连接部。",
        },
        {
          q: "为什么海顿的《急板》（Hob. XVI:11）和典型的小步舞曲—三声中部乐章都被称为“复三部曲式（Compound Ternary Form）”？",
          options: [
            "因为它们使用了复拍子（如 6/8 拍）",
            "因为它们宏观三部结构（ABA）中的至少一个大型段落本身内部又嵌套了独立完整的二部曲式",
            "因为它们包含三个以上不同的乐章",
            "因为它们必须由三个乐手演奏",
          ],
          ans: 1,
          exp: "“曲式中的曲式”——当三部曲式（或回旋曲式）的大段落自身是完整的二部曲式时，即构成复三部曲式（compound ternary form）。",
        },
      ],
    },
    "quiz-26": {
      title: "第 26 章 术语与听觉自测（回旋曲式）",
      questions: [
        {
          q: "【听觉辨识】试听这段五部回旋曲的调性拱桥（I – IV – I – V – I），其中不断回归主调的核心主题段落称为？穿插其间的对比段落称为？",
          audio: () => window.MusicAudio.playDemoById("26.2"),
          options: ["呈示部与展开部", "叠句 / 主部（Refrains）与插部（Episodes）", "引子与尾声", "离题段与再连接部"],
          ans: 1,
          exp: "回旋曲式由反复重现于主调的叠句（refrains，A₁、A₂、A₃…）与位于非主调的对比插部（episodes，B、C…）交替构成。",
        },
        {
          q: "五部回旋曲式与七部回旋曲式的标准段落字母布局分别是？",
          options: [
            "ABAB 与 ABCDEFG",
            "五部：A₁BA₂CA₃（abaca）；七部：A₁B₁A₂CA₃B₂A₄（abacaba）",
            "ABA 与 ABAC",
            "AABBA 与 AABBCCA",
          ],
          ans: 1,
          exp: "记诵口诀“abaca”（五部）与“abacaba”（七部），对称清晰。",
        },
        {
          q: "在七部回旋曲式（A₁B₁A₂CA₃B₂A₄）中，哪一项独特特征令它与奏鸣曲式产生了深刻共鸣？",
          options: [
            "全曲只使用一个调性",
            "插部 B 出现两次，且第二次出现（B₂）不再停留在非主调，而是回归到了主调之中",
            "七部回旋曲必须没有反复记号",
            "C 段必须比所有 A 段都短",
          ],
          ans: 1,
          exp: "B₁ 最初呈现在非主调，随后 B₂ 回归主调重现——这正是第 27 章奏鸣曲式核心“奏鸣原则”的先声。",
        },
        {
          q: "由于回旋曲中叠句反复出现的次数较多，作曲家（如勒布伦与海顿）最常用哪两种策略来避免听觉乏味？",
          options: [
            "每次把叠句移到不同的远关系调，或干脆删掉所有插部",
            "精简后续叠句的篇幅（如仅重述复回旋首叠句的第一反复段），或对后续叠句进行华丽的旋律装饰变奏",
            "加快一倍速度演奏",
            "只用打击乐伴奏",
          ],
          ans: 1,
          exp: "精简（shortening，如勒布伦小提琴奏鸣曲）与装饰变奏（ornamenting，如海顿 Op. 33 No. 6）是古典回旋曲打破单调的两大法宝。",
        },
        {
          q: "阅读 18 世纪初法国古回旋曲（如库普兰 g 小调《温柔咏叹》）总谱时，为何有时会发现调号比现代小调少一个降号？",
          options: [
            "出版商漏印了降号",
            "18 世纪初小调作品仍常沿用多利亚调式调号记谱，其余变化音在谱面以临时变音记号标出",
            "因为作品实际是 F 大调",
            "因为古回旋曲不能使用降号调",
          ],
          ans: 1,
          exp: "巴洛克早期小调常采用“少一降号 / 多一升号”的多利亚调式调号，须结合终止主和弦与临时变音记号判断真实调性。",
        },
      ],
    },
    "quiz-27": {
      title: "第 27 章 术语与听觉自测（奏鸣曲式）",
      questions: [
        {
          q: "【听觉辨识】试听这段奏鸣曲奇招（贝多芬《华尔斯坦》再现部）：STA 从意外的 A 大调（VI♯）经同主音 a 小调（vi）才千钧一发滑回 C 大调 PAC！这种调性难题考验的是奏鸣曲式的哪条最高准则？",
          audio: () => window.MusicAudio.playDemoById("27.18"),
          options: ["五度循环原则", "奏鸣原则（Sonata Principle：呈示部非主调材料须在再现部回归主调和解）", "返始原则", "固定低音原则"],
          ans: 1,
          exp: "奏鸣原则是奏鸣曲式的灵魂：呈示部在非主调（STA）中确立冲突的材料，必须在再现部回归主调完成调性和解。",
        },
        {
          q: "与三部曲式、回旋曲式不同，奏鸣曲式并非“组合曲式”，它是由哪一种小型曲式直接扩展演化而来的？",
          options: [
            "单二部收拢性曲式",
            "再现开放性对称二部曲式（Rounded Continuous Balanced Binary Form）",
            "分段变奏曲式",
            "复乐段",
          ],
          ans: 1,
          exp: "第一反复段扩展为呈示部，离题段扩展为展开部，再现段（含移回主调的同尾材料）扩展为再现部。",
        },
        {
          q: "在奏鸣曲式呈示部中，关于“独立型连接部（ITr）”与“依附型连接部（DTr）”及“中段停顿（MC）”的描述，正确的是？",
          options: [
            "独立型连接部不复用 FTA 主题材料，依附型连接部借用 FTA 材料；连接部末尾常抵达 STA 调性的半终止并伴随中段停顿（MC）以拉开 STA 帷幕",
            "连接部只能出现在展开部末尾",
            "中段停顿一定发生在结束部之后",
            "呈示部中 STA 的核心目标是避免抵达完满正格终止",
          ],
          ans: 0,
          exp: "ITr 主题独立、DTr 借用 FTA 主题；二者均负责转离主调、经中段停顿（MC）引出 STA，并由 STA 的 PAC 正式确认调性冲突。",
        },
        {
          q: "以下哪一项最准确地解释了莫扎特 K. 545 中的“下属调再现（Subdominant Return）”？",
          options: [
            "再现部完全省略第一调性区，直接结束全曲",
            "再现部的 FTA 从下属调（IV）起步，既增添调性变化，又保持与呈示部（I→V）完全对称的上行五度关系（IV→I），令 STA 依然稳稳落回主调",
            "在展开部中途提前在错误调性奏出主部主题",
            "呈示部 FTA 与 STA 使用完全相同的主题",
          ],
          ans: 1,
          exp: "下属调再现（IV→I）巧妙复刻了呈示部（I→V）上行五度的对称路径，丝毫不违背奏鸣原则；C 项是假再现，D 项是单主题奏鸣曲式。",
        },
        {
          q: "为什么教材指出“奏鸣快板曲式（sonata-allegro form）”与“第一乐章曲式（first-movement form）”都是名不副实的误称？",
          options: [
            "因为奏鸣曲式只用于慢板乐章",
            "因为奏鸣曲式既可以用于任何速度（快板、行板、慢板皆可），也可以出现在多乐章套曲的任何乐章中（不仅限于第一乐章）",
            "因为奏鸣曲式只能用于钢琴独奏",
            "因为奏鸣曲式没有展开部",
          ],
          ans: 1,
          exp: "例如贝多芬 Op. 49 No. 1 的第一乐章速度就是行板（Andante），而交响曲与四重奏的慢乐章与末乐章也屡屡采用奏鸣曲式。",
        },
      ],
    },
    "quiz-28": {
      title: "第 28 章 术语与听觉自测（调性模糊与对称结构和声）",
      questions: [
        {
          q: "【听觉辨识】试听这段二和弦进行（Fm – C），既可听作 f 小调半终止（i–V），也可听作 C 大调调式交替变格终止（iv–I）。这种令 T/PD/D 功能彻底互换的模糊现象称为？",
          audio: () => window.MusicAudio.playDemoById("28.10A"),
          options: ["皮卡第三度", "互逆过程（Reciprocal Process）", "阻碍进行", "对位终止"],
          ans: 1,
          exp: "同一进行在两种调性听法间彻底翻转和声功能（f 小调 T–D ↔ C 大调 PD–T），如肖邦《革命》练习曲尾声，称为互逆过程。",
        },
        {
          q: "在等音等价前提下，全部十二个半音音级类中总共只有多少种独一无二的减七和弦？多少种独一无二的增三和弦？",
          options: ["各有 12 种", "3 种减七和弦（将八度均分为 4 个小三度），4 种增三和弦（将八度均分为 3 个大三度）", "4 种减七和弦，3 种增三和弦", "各只有 2 种"],
          ans: 1,
          exp: "12÷4=3 种独立减七和弦（每移动 3 半音即重合），12÷3=4 种独立增三和弦（每移动 4 半音即重合）。",
        },
        {
          q: "如何精准判定一个减七和弦究竟是“共同音减七和弦（CT°⁷）”还是“副导减七和弦（vii°⁷/X）”？",
          options: [
            "看它是否出现在爵士乐中",
            "看紧随其后的解决和弦：若减七包含解决和弦的根音并保持该共同音，则为 CT°⁷；若包含解决和弦根音的导音且四声部全动，则为副导减七（警惕 vii°⁷/V→V6/4 并非 CT°⁷）",
            "看它是否带有降号",
            "凡是第一转位减七和弦都是 CT°⁷",
          ],
          ans: 1,
          exp: "CT°⁷ 共享并保持解决和弦的根音（装饰延长）；而在 vii°⁷/V → V6/4–5/3 中，表面共同音实为延留音而非属和弦和弦音，绝非 CT°⁷。",
        },
        {
          q: "将 V⁷ 的五音（^2）降低半音（♭^2）并置于第二转位低音处形成的和弦（记作 FrV4/3）与法国增六和弦有何异同？",
          options: [
            "音响完全不同",
            "音响结构与法国增六和弦完全相同，但常规 Fr4/3 解决至属和弦 V，而 FrV4/3 直接解决至主和弦 I（亦能触发正格/半终止的互逆模糊）",
            "只能用于大调",
            "不含三全音",
          ],
          ans: 1,
          exp: "勃拉姆斯《第四交响曲》终曲开头便是经典例证：同一法国增六音响既可听作 E 调 FrV4/3–I，又可听作 a 小调 Fr4/3–V。",
        },
        {
          q: "关于“模糊性／多义性（Ambiguity）”与“含糊不清（Vagueness）”的区别，教材强调的核心观点是什么？",
          options: [
            "两者完全同义",
            "含糊不清指缺乏明确含义；而模糊性（多义性）恰恰蕴含两种或多种各自清晰无比、但彼此互斥的潜在解读（如内克尔立方体或减七和弦）",
            "模糊性是作曲失误",
            "调性音乐绝不出现模糊性",
          ],
          ans: 1,
          exp: "多义模糊并非细节不足，而是细节清晰支持多种互斥阐释（多稳态），从而在语境揭晓时制造出惊艳的戏剧张力。",
        },
      ],
    },
    "quiz-29": {
      title: "第 29 章 术语与听觉自测（半音模进与八度均分）",
      questions: [
        {
          q: "【听觉辨识】试听这段借半音声部交换扩展属七和弦的经典进行，每隔三个和弦便按小三度依次呈现原位 C⁷、E♭⁷、G♭⁷、A⁷，它称为？",
          audio: () => window.MusicAudio.playDemoById("29.15"),
          options: ["帕赫贝尔卡农模进", "公共马车进行 / 奥姆尼布斯进行（The Omnibus）", "哀歌低音", "变格扩展"],
          ans: 1,
          exp: "公共马车进行（omnibus）以半音声部交换制造不协和延长，每隔三个和弦遇一个原位属七和弦，将八度完美均分为四个小三度。",
        },
        {
          q: "为什么教材说传统调性音乐存在“不对称悖论（Paradox of Asymmetry）”？",
          options: [
            "因为大调音阶是对称的",
            "因为调性清晰度恰恰依托音阶（全全半全全全半）、和弦（大小三和弦与 V⁷）与纯五/纯四度关系的不对称性作路标；一旦结构高度对称，主音引力反而被削弱或瓦解",
            "因为小调没有主音",
            "因为自然界中不存在对称",
          ],
          ans: 1,
          exp: "大调音阶、大小三和弦与属七和弦皆呈不对称结构，故能唯一锚定主音；而全音阶、八声音阶、增三与减七和弦因高度对称而模糊中心。",
        },
        {
          q: "判断一条带有很多临时变音记号的模进究竟是“附副属和弦的自然音模进”还是真正的“半音模进（Chromatic Sequence）”，关键看什么？",
          options: [
            "只看谱面上变音记号的数量",
            "看被离调聚焦的支柱和弦是否留在原调自然音阶内、以及移位音程与和弦性质是否精确恒定：支柱仍在调内为附副属自然音模进；精确移位且螺旋脱离调性才是半音模进",
            "凡是有降号就是半音模进",
            "凡是上行模进都是半音模进",
          ],
          ans: 1,
          exp: "如普莱斯奏鸣曲中的副属模进虽有变音记号，但聚焦的和声（vi–I–ii–iii）全在 G 大调内，故仍属自然音模进；而精确按小二度/大二度/小三度移位的才属半音模进。",
        },
        {
          q: "约翰·科尔特兰经典名曲《巨步》（“Giant Steps”）以哪一种八度均分方案作为全曲核心调性架构？",
          options: [
            "两个三全音（2 × 6）",
            "三个大三度（3 × 4 = 12：B 大调、G 大调、E♭ 大调循环）",
            "四个小三度（4 × 3）",
            "六个全音（6 × 2）",
          ],
          ans: 1,
          exp: "B–G–E♭（每步相距大三度、调号相差四个升降号）三等分八度，辅以快速 ii⁷–V⁷ 离调，成就爵士史上著名的“科尔特兰和声进行”。",
        },
        {
          q: "在十二平均律中，能够将八度（12 个半音）均匀等分的全部五种音程方案分别是？",
          options: [
            "2 个纯五度、3 个纯四度、4 个大二度",
            "2 个三全音（6）、3 个大三度（4）、4 个小三度（3）、6 个全音（2）、12 个半音（1）",
            "只有全音与半音两种",
            "3 个小三度与 4 个大三度",
          ],
          ans: 1,
          exp: "12 的全部正约数（1、2、3、4、6）恰好对应五种八度均分方案。",
        },
      ],
    },
    "quiz-30": {
      title: "第 30 章 术语与听觉自测（中心音性、扩展音响与音阶集合）",
      questions: [
        {
          q: "【听觉辨识】试听这条半音与全音严格交替的对称八音集合，它在八度内每小三度自我重合一次，内含 4 个大三、4 个小三与 4 个属七和弦，它是？",
          audio: () => window.MusicAudio.playDemoById("30.23"),
          options: ["自然大调音阶", "全音阶集合（WT）", "八声音阶集合（Octatonic Collection，OCT）", "五声音阶集合"],
          ans: 2,
          exp: "八声音阶集合由两个不同的减七和弦合并而成，全音域仅有 OCT0,1、OCT1,2、OCT2,3 三种，极具对称色彩与丰富三和弦/七和弦子集。",
        },
        {
          q: "在后调性音乐中，“中心音性音乐（Centric Music）”的“中心音（Center）”与传统调性音乐的“主音（Tonic）”有何本质区别？",
          options: [
            "没有任何区别",
            "中心音不依赖传统功能和声进行或正格终止确立，而是借由固定音型（ostinato）、反复、低音音区重音、节拍重音、对称或织体收敛得以凸显",
            "中心音必须总是 C 音",
            "中心音性音乐绝不使用三和弦",
          ],
          ans: 1,
          exp: "如巴托克、德彪西与普罗科菲耶夫作品中，无须 V–I 功能终止，仅凭低音固定音型、音区与声部反向汇聚即可牢牢确立中心音。",
        },
        {
          q: "关于“附加六度和弦（Added-Sixth Chord）”与“十三和弦（Thirteenth Chord）”的区别，下列哪项正确？",
          options: [
            "两者完全相同",
            "附加六度直接附着于大/小三和弦之上（根–三–五–大六）；而十三音是建立在至少已包含七音（常兼九音）的高叠三度和弦之上的延伸音",
            "附加六度在小三和弦上必须是小六度",
            "十三和弦不能包含七音",
          ],
          ans: 1,
          exp: "无论大三还是小三和弦，附加六度均为大六度（如马勒《大地之歌》C–E–G–A）；十三和弦则属高叠延伸七和弦家族。",
        },
        {
          q: "将两个相距“全音”的增三和弦合并会生成哪种集合？将两个相距“半音”的增三和弦合并又会生成哪种集合？",
          options: [
            "均生成八声音阶集合",
            "相距全音生成全音阶集合（WT，共 2 种）；相距半音生成六声音阶集合（HEX，共 4 种，各含 3 大 3 小三和弦）",
            "相距全音生成五声音阶，相距半音生成自然音阶",
            "增三和弦无法合并为六音集合",
          ],
          ans: 1,
          exp: "四种独立增三和弦两两组合：对角（相距全音）成 2 种全音阶集合，相邻（相距半音）成 4 种六声音阶集合。",
        },
        {
          q: "如何从任意自然大调或自然小调音阶快速生成无半音五声音阶集合？它与五度叠置和声有何渊源？",
          options: [
            "删除主音与属音；与五度叠置无关",
            "剔除原自然音阶中构成三全音的那两个音级（如大调去 4̂、7̂）；任意五个纯五度连续叠置恰好生成一个五声音阶集合",
            "只保留前五个音",
            "把所有音升高半音",
          ],
          ans: 1,
          exp: "剔除三全音便消除全部半音，而连续五个纯五度（如 E♭–B♭–F–C–G）重排于八度内恰为大调五声音阶（如塔尼亚·莱昂《哦，叶曼雅》）。",
        },
      ],
    },
    "quiz-31": {
      title: "第 31 章 术语与听觉自测（集合分析法）",
      questions: [
        {
          q: "【听觉辨识】试听巴托克《主题与倒影》选段：双手节奏齐奏，右手向上走多少半音，左手便以隐形轴 E4 为镜精准向下走同样多半音，这属于？",
          audio: () => window.MusicAudio.playDemoById("31.10"),
          options: ["移调（Transposition）", "音高空间镜像倒影（Inversion in Pitch Space）", "节奏扩大", "和声模进"],
          ans: 1,
          exp: "音高空间倒影沿具体音高轴（此处为从未奏响的 E4）作精确上下镜像，使原旋律的所有有向音高音程（OPI）全部反号。",
        },
        {
          q: "在音级空间（PC Space）中，有向音级类音程（OPCI）与无向音级类音程（UPCI / 音程类 IC）的取值范围分别是？",
          options: [
            "均为 −12 到 +12",
            "OPCI 仅顺时针计量，取值 0–11；UPCI（IC）双向取最短路径，取值 0–6",
            "OPCI 取值 0–6；UPCI 取值 0–11",
            "两者均可以无限大",
          ],
          ans: 1,
          exp: "音级表盘上顺时针最远 11 格（OPCI 0–11），双向取最短路径最远 6 格（三全音，IC 0–6）。",
        },
        {
          q: "求取音级集合 [9t13] 在音级空间中按 I4 倒影后的新集合，正确结果是？（提示：配对两音模 12 之和等于 4）",
          options: ["[1257]", "[1367]（9+7=16≡4，t+6=16≡4，1+3=4，3+1=4）", "[0146]", "[458t]"],
          ans: 1,
          exp: "I4 倒影令每对音级之和模 12 等于 4，故 9→7、t→6、1→3、3→1，重排标准序即得 [1367]（正如露丝·克劳福德《第九前奏曲》）。",
        },
        {
          q: "已知某四音组标准序为 [9t13]，将其顺时针重新编号得 0146，逆时针重新编号得 0256。它的原型形式（Prime Form / 集合类）应记作什么？",
          options: ["(0256)", "(0146)（取开端堆积更紧密、第二位数字更小者，并置于圆括号内）", "[9t13]", "{0146}"],
          ans: 1,
          exp: "记号规范：无序集合用花括号 {}，标准序用方括号 []，原型形式 / 集合类用圆括号 () 且择第二位更紧凑者。",
        },
        {
          q: "关于音程类向量（IC Vector）预测移调不变量个数，哪一项特殊法则必须牢记？",
          options: [
            "向量中所有数字都要乘以 2",
            "除音程类 6 外，向量数字直接等于按该音程移调时的不变量个数；而音程类 6（三全音）须将该位数字乘以 2 才是 T6 的不变量个数",
            "音程类向量只能用于三音组",
            "按 T6 移调绝不会产生不变量",
          ],
          ans: 1,
          exp: "由于 T6 会让三全音（IC 6）的两个音级类彼此互换，一个三全音二音对在 T6 下会同时保留两个不变量，故须乘以 2。",
        },
      ],
    },
    "quiz-32": {
      title: "第 32 章 术语与听觉自测（节拍不规则性与十二音序列）",
      questions: [
        {
          q: "【听觉辨识】试听这条闻名乐史的十二音序列，它由交替上行的小三和弦与大三和弦连缀而成，兼具全十二音无重复与浓郁抒情回响，出自哪部杰作？",
          audio: () => window.MusicAudio.playDemoById("32.9A"),
          options: ["勋伯格《圆舞曲》Op. 23 No. 5", "阿尔班·贝尔格《小提琴协奏曲》（1935）", "韦伯恩《九件乐器协奏曲》Op. 24", "斯特拉文斯基《春之祭》"],
          ans: 1,
          exp: "贝尔格《小提琴协奏曲》序列串联了 g 小三、D 大三、a 小三、E 大三与全音尾（B–C♯–E♭–F），堪称 20 世纪最动人的序列设计。",
        },
        {
          q: "梅西安在《圣母的凝视》中将规整 3/8 小节末尾的十六分音符微微拉长为八分音符（产生 7/16 小节），从而制造出“近乎规整却微妙失衡”的技法称为？",
          options: ["复合节拍（Polymeter）", "附加节奏（Additive Rhythm）", "赫米奥拉节奏", "切分音"],
          ans: 1,
          exp: "通过微幅拉长某音符时值或插入额外短时值来扭曲规整节拍的技法称为附加节奏（additive rhythm）。",
        },
        {
          q: "由一条原始十二音序列经由移调（T）、倒影（I）与逆行（R）运算衍生出的完整序列族（Row Class）共有多少条序列？十二音矩阵的四个读向分别对应？",
          options: [
            "共 24 条；仅左到右与上到下",
            "共 48 条（P、I、R、RI 各 12 条）；左→右为原形 P，上→下为倒影 I，右→左为逆行 R，下→上为逆行倒影 RI",
            "共 12 条；全部从左向右读",
            "共 64 条",
          ],
          ans: 1,
          exp: "12 条原形 + 12 条倒影 + 12 条逆行 + 12 条逆行倒影 = 48 条序列，一举收纳于 12×12 十二音矩阵的四向读法中。",
        },
        {
          q: "在十二音序列命名惯例中，若原形序列 P9 始于音级 9（A）、终于音级 5（F），那么将它首尾倒序得到的逆行序列应如何命名？",
          options: ["R5", "R9（逆行与逆行倒影均按其最后一个音——即所倒读之 P/I 序列的首音——命名）", "I5", "RI9"],
          ans: 1,
          exp: "将 P9 的逆行记作 R9（而非 R5），能一目了然地标明它与 P9 同属一对原形/逆行组合，并与十二音矩阵左端标号完全一致。",
        },
        {
          q: "韦伯恩《九件乐器协奏曲》（Op. 24）与贝尔格《抒情组曲》的十二音序列各自最令人惊叹的结构特质是什么？",
          options: [
            "两者都只使用自然大调音阶",
            "韦伯恩 Op. 24 的四个三音组全部归属同一集合类 (014) 且分呈四种不同轮廓；贝尔格《抒情组曲》则是 UPCI 呈回文对称、囊括 1–11 全部 OPCI 的全音程对称序列",
            "两者都重复使用了主音三次",
            "两者都必须使用 4/4 拍演奏",
          ],
          ans: 1,
          exp: "尽管世上每条十二音序列的总音级内容皆为 [0123456789te]，但内部细胞衍生（韦伯恩）与音程回文对称（贝尔格）赋予每部作品截然不同的艺术灵魂。",
        },
      ],
    },
  };

  // Deterministically balance A/B/C/D option order across all 35 chapters (eliminates Option-B bias)
  (function balanceQuizOptions() {
    let globalIdx = 0;
    Object.keys(QUIZZES).forEach((qid) => {
      const qs = QUIZZES[qid].questions || [];
      qs.forEach((item, qi) => {
        if (!Array.isArray(item.options) || item.options.length < 2) return;
        const n = item.options.length;
        // Deterministic pseudo-random permutation seeded by (qid, qi, globalIdx)
        let seed = (globalIdx * 2654435761 + qi * 97 + qid.length * 31) >>> 0;
        const order = item.options.map((_, i) => i);
        for (let i = n - 1; i > 0; i--) {
          seed = (seed * 1664525 + 1013904223) >>> 0;
          const j = seed % (i + 1);
          const tmp = order[i];
          order[i] = order[j];
          order[j] = tmp;
        }
        // Guarantee balanced target slot rotation across A/B/C/D
        const targetSlot = globalIdx % n;
        const curAnsSlot = order.indexOf(item.ans);
        if (curAnsSlot !== targetSlot) {
          const tmp = order[targetSlot];
          order[targetSlot] = order[curAnsSlot];
          order[curAnsSlot] = tmp;
        }
        item.options = order.map((idx) => item.options[idx]);
        item.ans = targetSlot;
        globalIdx += 1;
      });
    });
  })();

  function mountQuiz(container, quizId) {
    const qData = QUIZZES[quizId];
    if (!qData) return;
    const answers = new Array(qData.questions.length).fill(null);

    function render() {
      const doneCount = answers.filter((a) => a !== null).length;
      const rightCount = answers.filter((a, i) => a === qData.questions[i].ans).length;

      container.innerHTML = `
        <div class="quiz-card" id="${quizId}">
          <div class="quiz-header">
            <div>
              <span class="badge-quiz">互动自测题库</span>
              <h3>${qData.title}</h3>
            </div>
            <div class="quiz-score">已完成 ${doneCount}/${qData.questions.length} · 正确 <strong>${rightCount}</strong> 题</div>
          </div>
          <div class="quiz-list">
            ${qData.questions
              .map((item, qi) => {
                const chosen = answers[qi];
                const isDone = chosen !== null;
                return `
                  <div class="quiz-item">
                    <div class="quiz-q"><strong>${qi + 1}.</strong> ${item.q}
                      ${item.audio ? `<button class="btn-quiz-audio" data-qi="${qi}">▶ 试听题目音频</button>` : ""}
                    </div>
                    <div class="quiz-opts">
                      ${item.options
                        .map((opt, oi) => {
                          let cls = "quiz-opt";
                          if (isDone) {
                            if (oi === item.ans) cls += " correct";
                            else if (oi === chosen) cls += " wrong";
                          }
                          return `<button class="${cls}" data-qi="${qi}" data-oi="${oi}" ${isDone ? "disabled" : ""}>${String.fromCharCode(65 + oi)}. ${opt}</button>`;
                        })
                        .join("")}
                    </div>
                    ${isDone ? `<div class="quiz-exp ${chosen === item.ans ? "ok" : "err"}">${chosen === item.ans ? "✓ 回答正确！" : "✕ 回答有误。"} ${item.exp}</div>` : ""}
                  </div>
                `;
              })
              .join("")}
          </div>
          ${doneCount > 0 ? '<div class="quiz-footer"><button class="lab-btn ghost" id="btn-quiz-reset">重置本组自测</button></div>' : ""}
        </div>
      `;

      container.querySelectorAll(".btn-quiz-audio").forEach((b) => {
        b.onclick = () => qData.questions[parseInt(b.dataset.qi, 10)].audio();
      });
      container.querySelectorAll(".quiz-opt").forEach((b) => {
        b.onclick = () => {
          const qi = parseInt(b.dataset.qi, 10);
          const oi = parseInt(b.dataset.oi, 10);
          answers[qi] = oi;
          if (window.LaitzApp && window.LaitzApp.recordQuizAnswer) {
            window.LaitzApp.recordQuizAnswer(quizId, qi, oi === qData.questions[qi].ans);
          }
          const doneNow = answers.filter((a) => a !== null).length;
          if (doneNow === qData.questions.length && window.LaitzApp && window.LaitzApp.recordQuizScore) {
            const rightNow = answers.filter((a, i) => a === qData.questions[i].ans).length;
            window.LaitzApp.recordQuizScore(quizId, rightNow, qData.questions.length);
          }
          render();
        };
      });
      const resetBtn = container.querySelector("#btn-quiz-reset");
      if (resetBtn) {
        resetBtn.onclick = () => {
          answers.fill(null);
          render();
        };
      }
    }

    render();
  }

  window.LaitzLabs = {
    PianoWidget,
    mountLab(labId, el) {
      if (labId === "lab-1a") mountLab1A(el);
      else if (labId === "lab-1b") mountLab1B(el);
      else if (labId === "lab-1c") mountLab1C(el);
      else if (labId === "lab-2") mountLab2(el);
      else if (labId === "lab-3") mountLab3(el);
      else if (labId in PART2_LAB_CONFIGS) mountHarmonicLab(el, labId);
    },
    mountQuiz,
    getQuizData(quizId) {
      return QUIZZES[quizId] || null;
    },
  };
})();
