/**
 * Dedicated Standalone Aural Skills Conservatory Studio (视唱练耳中心)
 * 1. Real-Time Microphone Sight-Singing Pitch Detector (YIN Fundamental Frequency Estimator)
 * 2. Rhythm Sight-Reading & Millisecond Tapping Evaluator (Spacebar / Touch / Bluetooth MIDI)
 * 3. Four-Part Harmonic Dictation (Dual-Track Bass Line + Roman Numerals with Bass-Solo Listening)
 * 4. Tonal Melodic Dictation with Live SVG Staff & Bluetooth MIDI / Piano Entry
 * 5. Scale-Degree Functional Ear Training (Major/Minor + Chromatic Tendency Resolutions)
 * 6. Harmonic Color & Inversion Trainer (Intervals, Triads, Triad Inversions, 7ths, Cadences, Chromatic)
 */
(function () {
  const AURAL_STORE_KEY = "complete_musician_5e_zh_aural_v2";
  const PC_SHARP = ["C", "C♯", "D", "D♯", "E", "F", "F♯", "G", "G♯", "A", "A♯", "B"];
  const SOLFEGE_MAJ = { 0: "do", 1: "ra", 2: "re", 3: "me", 4: "mi", 5: "fa", 6: "fi", 7: "sol", 8: "le", 9: "la", 10: "te", 11: "ti" };
  const DEG_MAJ = { 0: "1̂", 1: "♭2̂", 2: "2̂", 3: "♭3̂", 4: "3̂", 5: "4̂", 6: "♯4̂", 7: "5̂", 8: "♭6̂", 9: "6̂", 10: "♭7̂", 11: "7̂" };

  function mod12(n) {
    return ((n % 12) + 12) % 12;
  }

  function loadAuralStats() {
    const def = {
      total: 0,
      right: 0,
      streak: 0,
      bestStreak: 0,
      bySkill: {
        sight: { total: 0, right: 0 },
        rhythm: { total: 0, right: 0 },
        harmonic: { total: 0, right: 0 },
        melodic: { total: 0, right: 0 },
        scaledeg: { total: 0, right: 0 },
        harmony: { total: 0, right: 0 },
      },
    };
    try {
      const saved = JSON.parse(localStorage.getItem(AURAL_STORE_KEY) || "null");
      if (saved) {
        return Object.assign(def, saved, {
          bySkill: Object.assign(def.bySkill, saved.bySkill || {}),
        });
      }
    } catch (_) {}
    return def;
  }

  function saveAuralStats(st) {
    try {
      localStorage.setItem(AURAL_STORE_KEY, JSON.stringify(st));
    } catch (_) {}
  }

  function recordAuralResult(skill, isRight) {
    const st = loadAuralStats();
    st.total++;
    if (!st.bySkill[skill]) st.bySkill[skill] = { total: 0, right: 0 };
    st.bySkill[skill].total++;
    if (isRight) {
      st.right++;
      st.bySkill[skill].right++;
      st.streak++;
      st.bestStreak = Math.max(st.bestStreak, st.streak);
    } else {
      st.streak = 0;
    }
    saveAuralStats(st);
    return st;
  }

  // =========================================================================
  // PURE-JS YIN FUNDAMENTAL FREQUENCY ESTIMATOR (SIGHT-SINGING MICROPHONE)
  // =========================================================================
  function detectPitchYIN(buf, sampleRate) {
    const n = buf.length;
    // RMS silence gate
    let rms = 0;
    for (let i = 0; i < n; i++) rms += buf[i] * buf[i];
    rms = Math.sqrt(rms / n);
    if (rms < 0.012) return null;

    const half = Math.floor(n / 2);
    const minLag = Math.max(20, Math.floor(sampleRate / 1050)); // ~1050 Hz (C6)
    const maxLag = Math.min(half - 1, Math.floor(sampleRate / 65)); // ~65 Hz (C2)
    if (maxLag <= minLag) return null;

    const diff = new Float32Array(maxLag + 1);
    for (let tau = 1; tau <= maxLag; tau++) {
      let sum = 0;
      for (let i = 0; i < half; i++) {
        const d = buf[i] - buf[i + tau];
        sum += d * d;
      }
      diff[tau] = sum;
    }

    const cmndf = new Float32Array(maxLag + 1);
    cmndf[0] = 1;
    let runningSum = 0;
    for (let tau = 1; tau <= maxLag; tau++) {
      runningSum += diff[tau];
      cmndf[tau] = runningSum > 0 ? (diff[tau] * tau) / runningSum : 1;
    }

    const threshold = 0.16;
    let tauEstimate = -1;
    for (let tau = minLag; tau <= maxLag; tau++) {
      if (cmndf[tau] < threshold) {
        while (tau + 1 <= maxLag && cmndf[tau + 1] < cmndf[tau]) tau++;
        tauEstimate = tau;
        break;
      }
    }
    if (tauEstimate < 0) return null;

    // Parabolic interpolation for sub-sample accuracy
    const x0 = tauEstimate > 1 ? tauEstimate - 1 : tauEstimate;
    const x2 = tauEstimate + 1 <= maxLag ? tauEstimate + 1 : tauEstimate;
    let betterTau = tauEstimate;
    if (x0 !== tauEstimate && x2 !== tauEstimate) {
      const s0 = cmndf[x0], s1 = cmndf[tauEstimate], s2 = cmndf[x2];
      const denom = 2 * (2 * s1 - s2 - s0);
      if (Math.abs(denom) > 1e-6) betterTau = tauEstimate + (s2 - s0) / denom;
    }

    const freq = sampleRate / betterTau;
    if (!isFinite(freq) || freq < 65 || freq > 1050) return null;
    const midiFloat = 69 + 12 * Math.log2(freq / 440);
    const midi = Math.round(midiFloat);
    const cents = Math.round((midiFloat - midi) * 100);
    return { freq, midi, cents, clarity: 1 - cmndf[tauEstimate] };
  }

  // =========================================================================
  // PURE-JS RHYTHM TAPPING EVALUATOR (MILLISECOND ACCURACY)
  // =========================================================================
  function scoreRhythmTaps(expectedMs, actualMs, goodWin = 75, okWin = 145) {
    const used = new Set();
    const results = expectedMs.map((exp) => {
      let bestIdx = -1;
      let bestAbs = Infinity;
      let bestDiff = 0;
      for (let i = 0; i < actualMs.length; i++) {
        if (used.has(i)) continue;
        const diff = actualMs[i] - exp;
        const abs = Math.abs(diff);
        if (abs < bestAbs && abs <= okWin + 60) {
          bestAbs = abs;
          bestDiff = diff;
          bestIdx = i;
        }
      }
      if (bestIdx >= 0) {
        used.add(bestIdx);
        const grade = bestAbs <= goodWin ? "good" : bestAbs <= okWin ? "ok" : "miss";
        return { exp, diff: Math.round(bestDiff), grade };
      }
      return { exp, diff: null, grade: "miss" };
    });
    const extraTaps = Math.max(0, actualMs.length - used.size);
    const pts = results.reduce((s, r) => s + (r.grade === "good" ? 1 : r.grade === "ok" ? 0.65 : 0), 0);
    const rawPct = expectedMs.length ? Math.round((pts / expectedMs.length) * 100) : 0;
    const score = Math.max(0, rawPct - extraTaps * 8);
    return { score, results, extraTaps };
  }

  // =========================================================================
  // SHARED SVG MELODY TREBLE STAFF RENDERER
  // =========================================================================
  function renderMelodyStaffSVG(midis, { tonic = 60, activeIdx = -1, doneCount = 0, wrongIndices = null, showSolfege = true } = {}) {
    const stepMap = [0, 0, 1, 1, 2, 3, 3, 4, 4, 5, 5, 6];
    const sharpMap = [0, 1, 0, 1, 0, 0, 1, 0, 1, 0, 1, 0];
    const n = Math.max(4, midis.length);
    const gap = 58;
    const w = 74 + n * gap;
    const lines = [26, 36, 46, 56, 66];

    const yFor = (m) => {
      const oct = Math.floor(m / 12) - 1;
      const diat = oct * 7 + stepMap[mod12(m)];
      return 66 - (diat - 30) * 5;
    };

    let svg = "";
    lines.forEach((y) => (svg += `<line x1="16" y1="${y}" x2="${w - 10}" y2="${y}" class="gs-line"/>`));
    svg += `<line x1="16" y1="26" x2="16" y2="66" class="gs-bar"/>`;
    svg += `<line x1="${w - 10}" y1="26" x2="${w - 10}" y2="66" class="gs-bar"/>`;
    svg += `<text x="22" y="61" class="gs-clef treble">𝄞</text>`;

    midis.forEach((m, i) => {
      const x = 76 + i * gap;
      if (m === null || m === undefined) {
        svg += `<text x="${x}" y="52" text-anchor="middle" style="font-size:16px;fill:var(--ink-muted);">?</text>`;
        return;
      }
      const y = Math.max(10, Math.min(86, yFor(m)));
      const pc = mod12(m);
      const oct = Math.floor(m / 12) - 1;
      const diat = oct * 7 + stepMap[pc];
      if (diat <= 28) {
        for (let d = 28; d >= diat; d -= 2) {
          const ly = 66 - (d - 30) * 5;
          svg += `<line x1="${x - 10}" y1="${ly}" x2="${x + 10}" y2="${ly}" class="gs-ledger"/>`;
        }
      }
      let fill = "var(--ink)";
      if (wrongIndices && wrongIndices.has(i)) fill = "#d93025";
      else if (i < doneCount) fill = "var(--ok)";
      else if (i === activeIdx) fill = "var(--accent)";

      if (i === activeIdx) {
        svg += `<rect x="${x - 16}" y="12" width="32" height="74" rx="6" fill="var(--accent-soft)" opacity="0.65"/>`;
      }
      if (sharpMap[pc]) svg += `<text x="${x - 15}" y="${y + 4}" class="gs-acc" style="fill:${fill};">♯</text>`;
      svg += `<ellipse cx="${x}" cy="${y}" rx="6.2" ry="4.5" transform="rotate(-18 ${x} ${y})" fill="${fill}"/>`;
      const stemUp = y >= 46;
      const sx = stemUp ? x + 5.5 : x - 5.5;
      svg += `<line x1="${sx}" y1="${y}" x2="${sx}" y2="${stemUp ? y - 24 : y + 24}" stroke="${fill}" stroke-width="1.5"/>`;

      if (showSolfege) {
        const rel = mod12(m - tonic);
        svg += `<text x="${x}" y="102" text-anchor="middle" style="font-size:11px;font-weight:700;fill:${fill};">${DEG_MAJ[rel] || ""} ${SOLFEGE_MAJ[rel] || ""}</text>`;
      }
    });

    return `<svg viewBox="0 0 ${w} 112" class="satb-staff-svg" role="img" aria-label="视唱与听写五线谱">${svg}</svg>`;
  }

  // =========================================================================
  // MODULE 1: SIGHT-SINGING MICROPHONE PITCH TRACKER
  // =========================================================================
  const SIGHT_EXERCISES = {
    1: [
      { title: "基础 1：大调级进拱形", tonic: 60, notes: [60, 62, 64, 65, 64, 62, 60] },
      { title: "基础 2：主三和弦分解与级进", tonic: 60, notes: [60, 64, 67, 65, 64, 62, 60] },
      { title: "基础 3：G 大调上行五度回收", tonic: 67, notes: [67, 69, 71, 74, 72, 71, 69, 67] },
    ],
    2: [
      { title: "进阶 1：大调属七跳进与导音解决", tonic: 60, notes: [60, 64, 67, 65, 62, 59, 60] },
      { title: "进阶 2：a 和声小调导音 G♯", tonic: 69, notes: [69, 71, 72, 74, 72, 71, 68, 69] },
      { title: "进阶 3：F 大调六度跳进回收", tonic: 65, notes: [65, 69, 74, 72, 70, 69, 67, 65] },
    ],
    3: [
      { title: "考级 1：含升四级 ♯4̂ 离调乐句", tonic: 60, notes: [60, 64, 66, 67, 65, 64, 62, 60] },
      { title: "考级 2：小调降六级与增二度规避", tonic: 62, notes: [62, 65, 69, 70, 69, 67, 65, 64, 62] },
    ],
  };

  // =========================================================================
  // MODULE 2: RHYTHM SIGHT-READING PATTERNS
  // =========================================================================
  const RHYTHM_PATTERNS = {
    1: [
      { title: "4/4 基础四分与八分", meter: "4/4", beats: 4, bpm: 84, onsets: [0, 1, 2, 2.5, 3] },
      { title: "3/4 圆舞曲附点节奏", meter: "3/4", beats: 3, bpm: 88, onsets: [0, 1.5, 2] },
      { title: "4/4 含第三拍休止", meter: "4/4", beats: 4, bpm: 84, onsets: [0, 0.5, 1, 3, 3.5] },
    ],
    2: [
      { title: "4/4 经典切分节奏（Syncopation）", meter: "4/4", beats: 4, bpm: 82, onsets: [0, 0.5, 1.5, 2.5, 3] },
      { title: "6/8 复二拍子律动（以八分计 6 拍）", meter: "6/8", beats: 6, bpm: 132, onsets: [0, 2, 3, 4, 5] },
      { title: "4/4 附点四分 + 八分连续推进", meter: "4/4", beats: 4, bpm: 84, onsets: [0, 1.5, 2, 3, 3.5] },
    ],
    3: [
      { title: "3/4 赫米奥拉（Hemiola 3:2 跨拍）", meter: "3/4×2", beats: 6, bpm: 96, onsets: [0, 1, 2, 3, 4.5] },
      { title: "4/4 三连音与均分切换（Ch 32）", meter: "4/4", beats: 4, bpm: 78, onsets: [0, 1, 1.333, 1.667, 2, 3, 3.5] },
    ],
  };

  // =========================================================================
  // MODULE 3: FOUR-PART HARMONIC DICTATION (BASS + ROMAN NUMERALS)
  // =========================================================================
  const HARMONIC_DICT_BANK = {
    1: [
      {
        title: "自然音基础 1：I – IV – V – I",
        mode: "major",
        bassOpts: ["1̂", "2̂", "3̂", "4̂", "5̂", "6̂"],
        rnOpts: ["I", "I⁶", "ii⁶", "IV", "V", "V⁷", "vi"],
        chords: [
          { bassDeg: "1̂", rn: "I", offsets: [0, 12, 16, 19] },
          { bassDeg: "4̂", rn: "IV", offsets: [5, 12, 17, 21] },
          { bassDeg: "5̂", rn: "V", offsets: [-5, 11, 14, 19] },
          { bassDeg: "1̂", rn: "I", offsets: [0, 12, 16, 19] },
        ],
        exp: "最基础的 T – PD – D – T 乐句模型，低音走 1̂ – 4̂ – 5̂ – 1̂ 原位根音进行。",
      },
      {
        title: "自然音基础 2：I – I⁶ – IV – V⁷ – I",
        mode: "major",
        bassOpts: ["1̂", "2̂", "3̂", "4̂", "5̂", "6̂"],
        rnOpts: ["I", "I⁶", "ii⁶", "IV", "V", "V⁷", "vi"],
        chords: [
          { bassDeg: "1̂", rn: "I", offsets: [0, 12, 16, 19] },
          { bassDeg: "3̂", rn: "I⁶", offsets: [4, 12, 19, 24] },
          { bassDeg: "4̂", rn: "IV", offsets: [5, 12, 17, 21] },
          { bassDeg: "5̂", rn: "V⁷", offsets: [-5, 11, 17, 23] },
          { bassDeg: "1̂", rn: "I", offsets: [0, 12, 16, 24] },
        ],
        exp: "I⁶ 以 3̂ 作低音平滑级进至 4̂（IV），随后进入属七和弦 V⁷ 解决至 I。",
      },
      {
        title: "自然音基础 3：I – vi – IV – V – I",
        mode: "major",
        bassOpts: ["1̂", "2̂", "3̂", "4̂", "5̂", "6̂"],
        rnOpts: ["I", "I⁶", "ii⁶", "IV", "V", "V⁷", "vi"],
        chords: [
          { bassDeg: "1̂", rn: "I", offsets: [0, 12, 16, 19] },
          { bassDeg: "6̂", rn: "vi", offsets: [-3, 12, 16, 21] },
          { bassDeg: "4̂", rn: "IV", offsets: [-7, 12, 17, 21] },
          { bassDeg: "5̂", rn: "V", offsets: [-5, 11, 14, 19] },
          { bassDeg: "1̂", rn: "I", offsets: [0, 12, 16, 19] },
        ],
        exp: "主功能向下三度扩展至 vi（6̂），再三度下行至 IV（4̂），形成经典抒情进行。",
      },
    ],
    2: [
      {
        title: "进阶 1：I – ii⁶ – Cad⁶₄ – V⁷ – I",
        mode: "major",
        bassOpts: ["1̂", "2̂", "3̂", "4̂", "5̂", "6̂"],
        rnOpts: ["I", "I⁶", "ii⁶", "ii⁶₅", "IV", "Cad⁶₄", "V⁷"],
        chords: [
          { bassDeg: "1̂", rn: "I", offsets: [0, 12, 16, 19] },
          { bassDeg: "4̂", rn: "ii⁶", offsets: [5, 14, 17, 21] },
          { bassDeg: "5̂", rn: "Cad⁶₄", offsets: [7, 12, 16, 24] },
          { bassDeg: "5̂", rn: "V⁷", offsets: [-5, 11, 17, 23] },
          { bassDeg: "1̂", rn: "I", offsets: [0, 12, 16, 24] },
        ],
        exp: "注意低音 4̂ 上方是小三和弦第一转位 ii⁶，随后 5̂ 持续低音承载 Cad⁶₄ → V⁷ 装饰解决！",
      },
      {
        title: "进阶 2：i – iv⁶ – V⁷ – i（小调）",
        mode: "minor",
        bassOpts: ["1̂", "3̂", "4̂", "5̂", "♭6̂", "7̂"],
        rnOpts: ["i", "i⁶", "iv", "iv⁶", "V", "V⁷", "VI"],
        chords: [
          { bassDeg: "1̂", rn: "i", offsets: [0, 12, 15, 19] },
          { bassDeg: "♭6̂", rn: "iv⁶", offsets: [8, 12, 17, 24] },
          { bassDeg: "5̂", rn: "V⁷", offsets: [7, 11, 17, 23] },
          { bassDeg: "1̂", rn: "i", offsets: [0, 12, 15, 24] },
        ],
        exp: "小调经典半音低音下行 ♭6̂ → 5̂（iv⁶ → V⁷），张力集中而强烈。",
      },
    ],
    3: [
      {
        title: "考级 1：i – N⁶ – V⁷ – i（拿波里六和弦）",
        mode: "minor",
        bassOpts: ["1̂", "3̂", "4̂", "5̂", "♭6̂"],
        rnOpts: ["i", "iv", "N⁶", "Ger⁺⁶", "Cad⁶₄", "V⁷"],
        chords: [
          { bassDeg: "1̂", rn: "i", offsets: [0, 12, 15, 19] },
          { bassDeg: "4̂", rn: "N⁶", offsets: [5, 13, 17, 20] },
          { bassDeg: "5̂", rn: "V⁷", offsets: [-5, 11, 17, 19] },
          { bassDeg: "1̂", rn: "i", offsets: [0, 12, 15, 19] },
        ],
        exp: "低音在 4̂ 上听出明亮的 ♭II 大三和弦色彩（含降二级 ♭2̂），直落 V⁷ 解决至 i。",
      },
      {
        title: "考级 2：i – Ger⁺⁶ – Cad⁶₄ – V⁷ – i（德国增六）",
        mode: "minor",
        bassOpts: ["1̂", "4̂", "5̂", "♭6̂"],
        rnOpts: ["i", "N⁶", "It⁺⁶", "Fr⁺⁶", "Ger⁺⁶", "Cad⁶₄", "V⁷"],
        chords: [
          { bassDeg: "1̂", rn: "i", offsets: [0, 12, 15, 19] },
          { bassDeg: "♭6̂", rn: "Ger⁺⁶", offsets: [8, 12, 15, 18] },
          { bassDeg: "5̂", rn: "Cad⁶₄", offsets: [7, 12, 15, 19] },
          { bassDeg: "5̂", rn: "V⁷", offsets: [-5, 11, 14, 17] },
          { bassDeg: "1̂", rn: "i", offsets: [0, 12, 15, 19] },
        ],
        exp: "♭6̂ 低音与 ♯4̂ 形成增六度向外扩张至属音八度，先经 Cad⁶₄ 避免平行五度，再进 V⁷→i。",
      },
      {
        title: "考级 3：I – V⁶₅/V – V – I（副属离调）",
        mode: "major",
        bassOpts: ["1̂", "2̂", "4̂", "♯4̂", "5̂"],
        rnOpts: ["I", "ii⁶", "IV", "V/V", "V⁶₅/V", "V", "V⁷"],
        chords: [
          { bassDeg: "1̂", rn: "I", offsets: [0, 12, 16, 19] },
          { bassDeg: "♯4̂", rn: "V⁶₅/V", offsets: [6, 12, 14, 21] },
          { bassDeg: "5̂", rn: "V", offsets: [7, 11, 14, 19] },
          { bassDeg: "1̂", rn: "I", offsets: [0, 12, 16, 19] },
        ],
        exp: "低音出现 ♯4̂ 半音上行直指 5̂，构成极典型的属调副属五六和弦 V⁶₅/V → V！",
      },
    ],
  };

  // =========================================================================
  // MODULE 4: MELODIC DICTATION BANK
  // =========================================================================
  const MELODIC_DICT_BANK = {
    1: [
      { title: "基础 4 音：主三和弦与级进", mode: "major", degs: [0, 2, 4, 0] },
      { title: "基础 4 音：下行收束", mode: "major", degs: [4, 3, 2, 0] },
      { title: "基础 5 音：上行折返", mode: "major", degs: [0, 1, 2, 3, 2] },
    ],
    2: [
      { title: "进阶 6 音：大调拱形与导音", mode: "major", degs: [0, 2, 4, 5, 4, 2] },
      { title: "进阶 6 音：导音向上解决", mode: "major", degs: [2, 3, 4, 2, 6, 0] },
      { title: "进阶 6 音：小调抒情短句", mode: "minor", degs: [0, 2, 3, 4, 2, 0] },
    ],
    3: [
      { title: "考级 6 音：大跳后反向回收", mode: "major", degs: [0, 5, 4, 3, 2, 0] },
      { title: "考级 7 音：和声小调导音收束", mode: "minor", degs: [0, 2, 4, 3, 2, 6, 0] },
    ],
  };
  const MAJ_SCALE = [0, 2, 4, 5, 7, 9, 11];
  const MIN_HARM_SCALE = [0, 2, 3, 5, 7, 8, 11];

  // =========================================================================
  // MODULE 6: HARMONIC COLOR & TRIAD INVERSIONS BANK
  // =========================================================================
  const HARMONY_DRILLS = {
    intervals: {
      label: "12 音程",
      items: [
        { name: "小二度 m2", semi: 1 }, { name: "大二度 M2", semi: 2 },
        { name: "小三度 m3", semi: 3 }, { name: "大三度 M3", semi: 4 },
        { name: "纯四度 P4", semi: 5 }, { name: "三全音 TT", semi: 6 },
        { name: "纯五度 P5", semi: 7 }, { name: "小六度 m6", semi: 8 },
        { name: "大六度 M6", semi: 9 }, { name: "小七度 m7", semi: 10 },
        { name: "大七度 M7", semi: 11 }, { name: "纯八度 P8", semi: 12 },
      ],
    },
    triad_inv: {
      label: "三和弦转位 (5/3 · 6 · 6/4)",
      items: [
        { name: "大三原位 (5/3)", pcs: [0, 4, 7] },
        { name: "大三第一转位 (6)", pcs: [4, 7, 12] },
        { name: "大三第二转位 (6/4)", pcs: [7, 12, 16] },
        { name: "小三原位 (5/3)", pcs: [0, 3, 7] },
        { name: "小三第一转位 (6)", pcs: [3, 7, 12] },
        { name: "小三第二转位 (6/4)", pcs: [7, 12, 15] },
      ],
    },
    sevenths: {
      label: "五类七和弦",
      items: [
        { name: "大七 MM⁷", pcs: [0, 4, 7, 11] },
        { name: "属七 Mm⁷", pcs: [0, 4, 7, 10] },
        { name: "小七 mm⁷", pcs: [0, 3, 7, 10] },
        { name: "半减七 ø⁷", pcs: [0, 3, 6, 10] },
        { name: "减七 °⁷", pcs: [0, 3, 6, 9] },
      ],
    },
    cadences: {
      label: "五大终止式",
      items: [
        { name: "完满正格 PAC", seq: [[0,4,7,12],[5,9,12,17],[-5,7,11,14],[0,4,7,12]] },
        { name: "不完满正格 IAC", seq: [[0,4,7,12],[5,9,12,17],[-5,7,11,14],[0,7,12,16]] },
        { name: "半终止 HC", seq: [[0,4,7,12],[5,9,12,17],[2,5,9,14],[-5,7,11,14]] },
        { name: "阻碍终止 DC (V→vi)", seq: [[0,4,7,12],[5,9,12,17],[-5,7,11,14],[-3,4,7,12]] },
        { name: "变格终止 PC (IV→I)", seq: [[0,4,7,12],[-7,5,9,12],[0,4,7,12]] },
      ],
    },
    chromatic: {
      label: "半音色彩和弦",
      items: [
        { name: "拿波里六和弦 N⁶", seq: [[0,3,7,12],[5,8,13,17],[-5,7,11,14],[0,3,7,12]] },
        { name: "意大利增六 It⁺⁶", seq: [[0,3,7,12],[-4,0,6,12],[-5,2,7,11]] },
        { name: "法国增六 Fr⁺⁶", seq: [[0,3,7,12],[-4,0,2,6],[-5,2,7,11]] },
        { name: "德国增六 Ger⁺⁶", seq: [[0,3,7,12],[-4,0,3,6],[-5,0,3,7],[-5,2,7,11]] },
        { name: "共同音减七 ct°⁷", seq: [[0,4,7,12],[0,3,6,9],[0,4,7,12]] },
      ],
    },
  };

  // =========================================================================
  // MAIN STANDALONE AURAL SKILLS CONSERVATORY MOUNT
  // =========================================================================
  let liveMidiHook = null;

  function mountAuralStudio(container) {
    if (!container) return;
    let activeMod = "sight"; // sight | rhythm | harmonic | melodic | scaledeg | harmony
    let level = 1; // 1 | 2 | 3

    // Sight-singing mic state
    let micStream = null;
    let micCtx = null;
    let micRaf = null;
    let sightIdx = 0;
    let sightStep = 0;
    let sightHoldStart = 0;
    let sightShowSolfege = true;
    let sightCompleted = false;
    let sightMicErr = "";

    // Rhythm tapping state
    let rhyIdx = 0;
    let rhyRunning = false;
    let rhyBpm = 84;
    let rhyStartTs = 0;
    let rhyTaps = [];
    let rhyScoreRes = null;
    let rhyTimers = [];
    let rhyCountLabel = "";

    // Harmonic dictation state
    let hdQ = null;
    let hdBass = [];
    let hdRn = [];
    let hdChecked = false;

    // Melodic dictation state
    let mdQ = null;
    let mdEntered = []; // scale degree indices 0..6
    let mdChecked = false;

    // Scale-degree state
    let sdMode = "major";
    let sdIncludeChr = false;
    let sdQ = null;
    let sdAns = null;

    // Harmony color state
    let hmTopic = "triad_inv";
    let hmQ = null;
    let hmAns = null;

    function stopMic() {
      if (micRaf) { cancelAnimationFrame(micRaf); micRaf = null; }
      if (micStream) { micStream.getTracks().forEach((t) => t.stop()); micStream = null; }
      if (micCtx) { try { micCtx.close(); } catch (_) {} micCtx = null; }
    }

    function stopRhythmTimers() {
      rhyTimers.forEach((t) => clearTimeout(t));
      rhyTimers = [];
      rhyRunning = false;
    }

    function renderAll() {
      const stats = loadAuralStats();
      const overallAcc = stats.total ? Math.round((stats.right / stats.total) * 100) : 0;

      const SKILL_TABS = [
        { id: "sight", icon: "🎤", label: "麦克风视唱测音" },
        { id: "rhythm", icon: "🥁", label: "节奏视奏拍打" },
        { id: "harmonic", icon: "✍️", label: "四部和声听写" },
        { id: "melodic", icon: "🎼", label: "SVG 旋律听写" },
        { id: "scaledeg", icon: "🎯", label: "音级功能听辨" },
        { id: "harmony", icon: "🎹", label: "和声与转位听辨" },
      ];

      container.innerHTML = `
        <header class="pane-hero aural-hero">
          <div class="aural-hero-top">
            <div>
              <span class="lab-badge">音乐学院视唱练耳独立训练中心 · Aural Skills Conservatory</span>
              <h1>视唱练耳综合训练室（耳 · 口 · 手三轨联动）</h1>
              <p>完整覆盖音乐学院视唱练耳 6 大核心考纲：麦克风实时视唱测音、毫秒级节奏拍打、四部和声双轨听写、调性旋律听写、大小调音级引力与和声转位听辨。</p>
            </div>
            <div class="aural-level-box">
              <div class="settings-label">训练难度分级</div>
              <div class="seg-control">
                <button class="seg-btn ${level === 1 ? "active" : ""}" data-alvl="1">基础 Theory I</button>
                <button class="seg-btn ${level === 2 ? "active" : ""}" data-alvl="2">进阶 II–III</button>
                <button class="seg-btn ${level === 3 ? "active" : ""}" data-alvl="3">考级 IV</button>
              </div>
            </div>
          </div>
          <div class="aural-kpi-strip">
            <span>累计完成：<strong>${stats.total}</strong> 题</span>
            <span>综合正确率：<strong>${stats.total ? overallAcc + "%" : "—"}</strong></span>
            <span>当前连对：<strong>${stats.streak}</strong>（最高 ${stats.bestStreak}）</span>
          </div>
        </header>

        <div class="aural-nav-grid">
          ${SKILL_TABS.map((t) => {
            const sk = stats.bySkill[t.id] || { total: 0, right: 0 };
            const pct = sk.total ? `${Math.round((sk.right / sk.total) * 100)}%` : "未练";
            return `
              <button class="aural-mod-card ${activeMod === t.id ? "active" : ""}" data-amod="${t.id}">
                <span class="aural-mod-icon">${t.icon}</span>
                <span class="aural-mod-name">${t.label}</span>
                <span class="aural-mod-stat">${pct}</span>
              </button>
            `;
          }).join("")}
        </div>

        <div id="aural-stage" class="lab-card aural-stage"></div>
      `;

      container.querySelectorAll("[data-alvl]").forEach((b) => {
        b.onclick = () => {
          level = parseInt(b.dataset.alvl, 10);
          sightIdx = 0; sightStep = 0; sightCompleted = false;
          rhyIdx = 0; rhyScoreRes = null;
          hdQ = null; mdQ = null;
          renderAll();
        };
      });

      container.querySelectorAll("[data-amod]").forEach((b) => {
        b.onclick = () => {
          stopMic();
          stopRhythmTimers();
          activeMod = b.dataset.amod;
          liveMidiHook = null;
          renderAll();
        };
      });

      const stage = container.querySelector("#aural-stage");
      if (activeMod === "sight") renderSightModule(stage);
      else if (activeMod === "rhythm") renderRhythmModule(stage);
      else if (activeMod === "harmonic") renderHarmonicDictModule(stage);
      else if (activeMod === "melodic") renderMelodicDictModule(stage);
      else if (activeMod === "scaledeg") renderScaleDegModule(stage);
      else renderHarmonyColorModule(stage);
    }

    // ---------- 1. SIGHT-SINGING PITCH DETECTOR ----------
    function renderSightModule(stage) {
      const bank = SIGHT_EXERCISES[level] || SIGHT_EXERCISES[1];
      const ex = bank[sightIdx % bank.length];
      const targetMidi = ex.notes[Math.min(sightStep, ex.notes.length - 1)];
      const micOn = !!micStream;

      // Also allow Bluetooth MIDI / Piano verification in quiet rooms!
      liveMidiHook = (midi) => {
        if (sightCompleted) return;
        if (mod12(midi) === mod12(targetMidi)) {
          sightStep++;
          if (sightStep >= ex.notes.length) {
            sightCompleted = true;
            recordAuralResult("sight", true);
          }
          renderSightModule(stage);
        }
      };

      stage.innerHTML = `
        <div class="wb-head">
          <div>
            <span class="lab-badge">🎤 实时基频测音（YIN 算法 · 支持男女八度自适应）</span>
            <h3>${ex.title}（${PC_SHARP[mod12(ex.tonic)]} 调）</h3>
          </div>
          <div class="wb-actions">
            <label style="font-size:12.5px;display:inline-flex;align-items:center;gap:5px;cursor:pointer;">
              <input type="checkbox" id="sight-chk-sol" ${sightShowSolfege ? "checked" : ""} /> 显示首调唱名
            </label>
            <button class="lab-btn ghost" id="sight-next-ex">换一首视唱曲 →</button>
          </div>
        </div>

        <div class="satb-staff-box">
          ${renderMelodyStaffSVG(ex.notes, { tonic: ex.tonic, activeIdx: sightCompleted ? -1 : sightStep, doneCount: sightStep, showSolfege: sightShowSolfege })}
        </div>

        <div class="tuner-panel">
          <div class="tuner-readout">
            <div>目标音：<strong>${PC_SHARP[mod12(targetMidi)]}（${DEG_MAJ[mod12(targetMidi - ex.tonic)]} ${SOLFEGE_MAJ[mod12(targetMidi - ex.tonic)]}）</strong></div>
            <div id="tuner-live-note">实时检测：<strong>${micOn ? "请对着麦克风清唱…" : "未开启麦克风"}</strong></div>
          </div>
          <div class="tuner-gauge">
            <span class="tuner-edge">偏低 -50¢</span>
            <div class="tuner-track">
              <div class="tuner-sweetspot"></div>
              <div id="tuner-needle" class="tuner-needle" style="left:50%;"></div>
            </div>
            <span class="tuner-edge">+50¢ 偏高</span>
          </div>
        </div>

        ${sightMicErr ? `<div class="midi-error-box">${sightMicErr}</div>` : ""}
        ${
          sightCompleted
            ? `<div class="quiz-exp ok" style="margin:12px 0;">🏆 视唱全曲音准通关！点击「换一首视唱曲」或「重唱本曲」继续训练。</div>`
            : ""
        }

        <div class="wb-actions" style="margin-top:14px;">
          <button class="lab-btn" id="sight-ref-tonic">🔊 给主音起调</button>
          <button class="lab-btn" id="sight-play-demo">▶ 听标准范唱</button>
          <button class="lab-btn primary" id="sight-mic-toggle">${micOn ? "⏹ 停止麦克风测音" : "🎤 开启麦克风实时视唱"}</button>
          <button class="lab-btn ghost" id="sight-reset">↺ 重唱本曲</button>
        </div>
      `;

      stage.querySelector("#sight-chk-sol").onchange = (e) => {
        sightShowSolfege = e.target.checked;
        renderSightModule(stage);
      };
      stage.querySelector("#sight-next-ex").onclick = () => {
        sightIdx = (sightIdx + 1) % bank.length;
        sightStep = 0; sightCompleted = false; sightHoldStart = 0;
        renderSightModule(stage);
      };
      stage.querySelector("#sight-reset").onclick = () => {
        sightStep = 0; sightCompleted = false; sightHoldStart = 0;
        renderSightModule(stage);
      };
      stage.querySelector("#sight-ref-tonic").onclick = () => {
        if (!window.MusicAudio) return;
        const t = ex.tonic;
        window.MusicAudio.playChord([t, t + 4, t + 7], 0.85, 0, 0.25);
        window.MusicAudio.playNote(ex.notes[0], 0.9, 0.9, 0.45);
      };
      stage.querySelector("#sight-play-demo").onclick = () => {
        if (!window.MusicAudio) return;
        const rate = window.MusicAudio.playbackRate || 1;
        window.MusicAudio.playSequence(ex.notes, Math.round(520 / rate), 0.52 / rate);
      };
      stage.querySelector("#sight-mic-toggle").onclick = async () => {
        if (micStream) {
          stopMic();
          renderSightModule(stage);
          return;
        }
        sightMicErr = "";
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
          sightMicErr = "当前浏览器不支持麦克风权限（请在 HTTPS 或 localhost 下使用 Chrome / Safari / Edge，或直接用蓝牙电钢/下方钢琴校验）。";
          renderSightModule(stage);
          return;
        }
        try {
          micStream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
          const AudioCtx = window.AudioContext || window.webkitAudioContext;
          micCtx = new AudioCtx();
          const src = micCtx.createMediaStreamSource(micStream);
          const analyser = micCtx.createAnalyser();
          analyser.fftSize = 2048;
          src.connect(analyser);
          const buf = new Float32Array(analyser.fftSize);
          renderSightModule(stage);

          const loop = () => {
            if (!micStream || !stage.isConnected) { stopMic(); return; }
            analyser.getFloatTimeDomainData(buf);
            const res = detectPitchYIN(buf, micCtx.sampleRate);
            const liveEl = stage.querySelector("#tuner-live-note");
            const needle = stage.querySelector("#tuner-needle");
            if (res && liveEl && needle) {
              const oct = Math.floor(res.midi / 12) - 1;
              const nm = `${PC_SHARP[mod12(res.midi)]}${oct}`;
              const pct = Math.max(4, Math.min(96, 50 + res.cents));
              needle.style.left = `${pct}%`;
              liveEl.innerHTML = `实时检测：<strong>${nm}</strong>（${res.freq.toFixed(1)} Hz · ${res.cents >= 0 ? "+" : ""}${res.cents}¢）`;

              if (!sightCompleted) {
                const curTgt = ex.notes[sightStep];
                const match = mod12(res.midi) === mod12(curTgt) && Math.abs(res.cents) <= 38;
                if (match) {
                  if (!sightHoldStart) sightHoldStart = performance.now();
                  else if (performance.now() - sightHoldStart >= 260) {
                    sightHoldStart = 0;
                    sightStep++;
                    if (sightStep >= ex.notes.length) {
                      sightCompleted = true;
                      recordAuralResult("sight", true);
                    }
                    renderSightModule(stage);
                    return;
                  }
                } else {
                  sightHoldStart = 0;
                }
              }
            }
            micRaf = requestAnimationFrame(loop);
          };
          micRaf = requestAnimationFrame(loop);
        } catch (err) {
          stopMic();
          sightMicErr = `无法打开麦克风：${err && err.message ? err.message : "权限被拒绝"}。你也可以在静音环境下直接用底部钢琴或蓝牙 MIDI 校验视唱曲。`;
          renderSightModule(stage);
        }
      };
    }

    // ---------- 2. RHYTHM SIGHT-READING & MILLISECOND TAPPING ----------
    function renderRhythmModule(stage) {
      const bank = RHYTHM_PATTERNS[level] || RHYTHM_PATTERNS[1];
      const pat = bank[rhyIdx % bank.length];
      if (!rhyRunning && !rhyScoreRes) rhyBpm = pat.bpm;

      const recordTap = () => {
        if (!rhyRunning) return;
        const rel = performance.now() - rhyStartTs;
        if (rel >= -180) {
          rhyTaps.push(rel);
          if (window.MusicAudio) window.MusicAudio.playClick("hemiola");
          const pad = stage.querySelector("#rhy-tap-pad");
          if (pad) {
            pad.classList.add("hit");
            setTimeout(() => pad.classList.remove("hit"), 110);
          }
        }
      };

      liveMidiHook = () => recordTap();

      const w = 520;
      const padL = 44, padR = 24;
      const span = w - padL - padR;
      let rhySvg = `<line x1="${padL}" y1="54" x2="${w - padR}" y2="54" class="gs-line" style="stroke-width:2;"/>`;
      for (let b = 0; b <= pat.beats; b++) {
        const bx = padL + (b / pat.beats) * span;
        rhySvg += `<line x1="${bx}" y1="38" x2="${bx}" y2="70" class="gs-line" style="opacity:0.45;"/>`;
        if (b < pat.beats) rhySvg += `<text x="${bx + 4}" y="84" style="font-size:11px;fill:var(--ink-muted);">${b + 1}</text>`;
      }
      pat.onsets.forEach((on, i) => {
        const x = padL + (on / pat.beats) * span;
        const gr = rhyScoreRes && rhyScoreRes.results[i] ? rhyScoreRes.results[i].grade : null;
        const fill = gr === "good" ? "var(--ok)" : gr === "ok" ? "var(--gold)" : gr === "miss" ? "#d93025" : "var(--accent)";
        rhySvg += `<ellipse cx="${x}" cy="54" rx="6.5" ry="4.8" transform="rotate(-18 ${x} 54)" fill="${fill}"/>`;
        rhySvg += `<line x1="${x + 5.5}" y1="54" x2="${x + 5.5}" y2="24" stroke="${fill}" stroke-width="1.8"/>`;
        if (rhyScoreRes && rhyScoreRes.results[i] && rhyScoreRes.results[i].diff !== null) {
          const d = rhyScoreRes.results[i].diff;
          rhySvg += `<text x="${x}" y="18" text-anchor="middle" style="font-size:10px;font-weight:700;fill:${fill};">${d >= 0 ? "+" : ""}${d}ms</text>`;
        }
      });

      stage.innerHTML = `
        <div class="wb-head">
          <div>
            <span class="lab-badge">🥁 毫秒级节奏视奏拍打（支持空格键 / 触屏 / 蓝牙电钢任意键）</span>
            <h3>${pat.title}（拍号 ${pat.meter} · 共 ${pat.onsets.length} 个击拍点）</h3>
          </div>
          <div class="wb-actions">
            <label style="font-size:12.5px;">速度 ${rhyBpm} BPM <input type="range" id="rhy-bpm" min="60" max="140" value="${rhyBpm}" style="vertical-align:middle;" /></label>
            <button class="lab-btn ghost" id="rhy-next">换一条节奏 →</button>
          </div>
        </div>

        <div class="satb-staff-box">
          <svg viewBox="0 0 ${w} 94" class="satb-staff-svg" role="img" aria-label="节奏视奏图">${rhySvg}</svg>
        </div>

        <div class="rhy-action-wrap">
          <button class="lab-btn" id="rhy-demo">▶ 听标准节奏示范</button>
          <button class="lab-btn primary" id="rhy-start">${rhyRunning ? "⏹ 停止拍打" : "🎬 预备拍并开始拍打"}</button>
          <button class="rhy-tap-pad" id="rhy-tap-pad" ${rhyRunning ? "" : "disabled"}>
            ${rhyRunning ? (rhyCountLabel || "👆 按空格键 / 点击此处 / 敲电钢拍打！") : "点击「预备拍并开始拍打」启动"}
          </button>
        </div>

        ${
          rhyScoreRes
            ? `<div class="quiz-exp ${rhyScoreRes.score >= 80 ? "ok" : "err"}" style="margin-top:12px;">
                节奏准确度：<strong>${rhyScoreRes.score} / 100</strong>（精准 ${rhyScoreRes.results.filter((r) => r.grade === "good").length} / ${rhyScoreRes.results.length} 拍，多余抢拍 ${rhyScoreRes.extraTaps} 次）
              </div>`
            : ""
        }
      `;

      stage.querySelector("#rhy-bpm").oninput = (e) => {
        rhyBpm = parseInt(e.target.value, 10);
        renderRhythmModule(stage);
      };
      stage.querySelector("#rhy-next").onclick = () => {
        stopRhythmTimers();
        rhyIdx = (rhyIdx + 1) % bank.length;
        rhyScoreRes = null;
        renderRhythmModule(stage);
      };
      stage.querySelector("#rhy-demo").onclick = () => {
        if (!window.MusicAudio) return;
        stopRhythmTimers();
        const beatMs = 60000 / rhyBpm;
        for (let b = 0; b < pat.beats; b++) {
          rhyTimers.push(setTimeout(() => window.MusicAudio.playClick(b === 0 ? "downbeat" : "division"), b * beatMs));
        }
        pat.onsets.forEach((on) => {
          rhyTimers.push(setTimeout(() => window.MusicAudio.playNote(67, 0.22, 0, 0.42), on * beatMs));
        });
      };
      stage.querySelector("#rhy-tap-pad").onpointerdown = (e) => {
        e.preventDefault();
        recordTap();
      };
      stage.querySelector("#rhy-start").onclick = () => {
        if (rhyRunning) {
          stopRhythmTimers();
          renderRhythmModule(stage);
          return;
        }
        stopRhythmTimers();
        rhyScoreRes = null;
        rhyTaps = [];
        rhyRunning = true;
        const beatMs = 60000 / rhyBpm;
        const countBeats = pat.beats <= 3 ? 3 : 4;
        rhyCountLabel = "预备拍… 1";
        renderRhythmModule(stage);

        for (let c = 0; c < countBeats; c++) {
          rhyTimers.push(
            setTimeout(() => {
              if (window.MusicAudio) window.MusicAudio.playClick(c === 0 ? "downbeat" : "beat");
              const pad = stage.querySelector("#rhy-tap-pad");
              if (pad) pad.textContent = `预备拍… ${c + 1}`;
            }, c * beatMs)
          );
        }
        const goAt = countBeats * beatMs;
        rhyTimers.push(
          setTimeout(() => {
            rhyStartTs = performance.now();
            const pad = stage.querySelector("#rhy-tap-pad");
            if (pad) pad.textContent = "🔥 开始拍打！（空格 / 点击 / MIDI）";
          }, goAt)
        );
        for (let b = 0; b < pat.beats; b++) {
          rhyTimers.push(setTimeout(() => window.MusicAudio && window.MusicAudio.playClick(b === 0 ? "downbeat" : "division"), goAt + b * beatMs));
        }
        rhyTimers.push(
          setTimeout(() => {
            rhyRunning = false;
            const expectedMs = pat.onsets.map((o) => o * beatMs);
            rhyScoreRes = scoreRhythmTaps(expectedMs, rhyTaps);
            recordAuralResult("rhythm", rhyScoreRes.score >= 80);
            renderAll();
          }, goAt + pat.beats * beatMs + 320)
        );
      };

      // Bind Spacebar while rhythm mode is active
      if (!window.__rhySpaceBound) {
        window.__rhySpaceBound = true;
        window.addEventListener("keydown", (e) => {
          if (e.code === "Space" && rhyRunning) {
            e.preventDefault();
            recordTap();
          }
        });
      }
    }

    // ---------- 3. FOUR-PART HARMONIC DICTATION ----------
    function renderHarmonicDictModule(stage) {
      const bank = HARMONIC_DICT_BANK[level] || HARMONIC_DICT_BANK[1];
      if (!hdQ) {
        const pick = bank[Math.floor(Math.random() * bank.length)];
        const tonic = 48 + Math.floor(Math.random() * 7); // C3..F#3 bass center
        hdQ = { ...pick, tonic };
        hdBass = pick.chords.map(() => pick.bassOpts[0]);
        hdRn = pick.chords.map(() => pick.rnOpts[0]);
        hdChecked = false;
      }

      const playHD = (mode = "all") => {
        if (!window.MusicAudio || !hdQ) return;
        window.MusicAudio.stopAll();
        const rate = window.MusicAudio.playbackRate || 1;
        const step = Math.round(1080 / rate);
        hdQ.chords.forEach((c, i) => {
          const allNotes = c.offsets.map((o) => hdQ.tonic + o);
          const notes = mode === "bass" ? [allNotes[0]] : mode === "outer" ? [allNotes[0], allNotes[allNotes.length - 1]] : allNotes;
          window.MusicAudio.activeTimers.push(setTimeout(() => window.MusicAudio.playChord(notes, 1.0 / rate, 0, mode === "bass" ? 0.42 : 0.25), i * step));
        });
      };

      let bassRight = 0, rnRight = 0;
      if (hdChecked) {
        hdQ.chords.forEach((c, i) => {
          if (hdBass[i] === c.bassDeg) bassRight++;
          if (hdRn[i] === c.rn) rnRight++;
        });
      }

      stage.innerHTML = `
        <div class="wb-head">
          <div>
            <span class="lab-badge">✍️ 音乐学院压轴题型 · 低音线条 + 罗马数字双轨听写</span>
            <h3>${hdQ.mode === "minor" ? PC_SHARP[mod12(hdQ.tonic)].toLowerCase() + " 小调" : PC_SHARP[mod12(hdQ.tonic)] + " 大调"} · 共 ${hdQ.chords.length} 个和弦</h3>
          </div>
          <div class="wb-actions">
            <button class="lab-btn primary" id="hd-play-all">▶ 听完整四部和声</button>
            <button class="lab-btn" id="hd-play-bass">🎸 仅听低音声部</button>
            <button class="lab-btn" id="hd-play-outer">🎵 仅听外声部 (S+B)</button>
            <button class="lab-btn ghost" id="hd-new">换一题 →</button>
          </div>
        </div>

        <div class="satb-editor-grid">
          ${hdQ.chords
            .map((c, i) => {
              const bOk = hdChecked && hdBass[i] === c.bassDeg;
              const bBad = hdChecked && hdBass[i] !== c.bassDeg;
              const rOk = hdChecked && hdRn[i] === c.rn;
              const rBad = hdChecked && hdRn[i] !== c.rn;
              return `
                <div class="satb-col">
                  <div class="satb-col-head"><strong>和弦 ${i + 1}</strong>${i === 0 ? '<span class="satb-rn-chip">主和弦起步</span>' : ""}</div>
                  <div style="font-size:11.5px;color:var(--ink-muted);margin-bottom:4px;">1. 低音音级：</div>
                  <select class="piano-ctrl-btn ${bOk ? "ans-ok" : bBad ? "ans-err" : ""}" style="width:100%;margin-bottom:8px;" data-hd-b="${i}" ${hdChecked ? "disabled" : ""}>
                    ${hdQ.bassOpts.map((op) => `<option value="${op}" ${hdBass[i] === op ? "selected" : ""}>${op}</option>`).join("")}
                  </select>
                  <div style="font-size:11.5px;color:var(--ink-muted);margin-bottom:4px;">2. 罗马数字与转位：</div>
                  <select class="piano-ctrl-btn ${rOk ? "ans-ok" : rBad ? "ans-err" : ""}" style="width:100%;" data-hd-r="${i}" ${hdChecked ? "disabled" : ""}>
                    ${hdQ.rnOpts.map((op) => `<option value="${op}" ${hdRn[i] === op ? "selected" : ""}>${op}</option>`).join("")}
                  </select>
                  ${hdChecked && (bBad || rBad) ? `<div style="font-size:11.5px;color:var(--accent);margin-top:6px;">正解：低音 <strong>${c.bassDeg}</strong> · <strong>${c.rn}</strong></div>` : ""}
                </div>
              `;
            })
            .join("")}
        </div>

        <div class="wb-actions">
          <button class="lab-btn primary" id="hd-check" ${hdChecked ? "disabled" : ""}>✓ 提交双轨评分</button>
        </div>

        ${
          hdChecked
            ? `<div class="quiz-exp ${bassRight === hdQ.chords.length && rnRight === hdQ.chords.length ? "ok" : "err"}" style="margin-top:12px;">
                低音准确：<strong>${bassRight}/${hdQ.chords.length}</strong> · 罗马数字准确：<strong>${rnRight}/${hdQ.chords.length}</strong>。<br/>
                <strong>解析（${hdQ.title}）：</strong>${hdQ.exp}
              </div>`
            : ""
        }
      `;

      stage.querySelector("#hd-play-all").onclick = () => playHD("all");
      stage.querySelector("#hd-play-bass").onclick = () => playHD("bass");
      stage.querySelector("#hd-play-outer").onclick = () => playHD("outer");
      stage.querySelector("#hd-new").onclick = () => { hdQ = null; renderHarmonicDictModule(stage); playHD("all"); };
      stage.querySelectorAll("[data-hd-b]").forEach((s) => { s.onchange = (e) => { hdBass[parseInt(s.dataset.hdB, 10)] = e.target.value; }; });
      stage.querySelectorAll("[data-hd-r]").forEach((s) => { s.onchange = (e) => { hdRn[parseInt(s.dataset.hdR, 10)] = e.target.value; }; });
      stage.querySelector("#hd-check").onclick = () => {
        hdChecked = true;
        const allOk = hdQ.chords.every((c, i) => hdBass[i] === c.bassDeg && hdRn[i] === c.rn);
        recordAuralResult("harmonic", allOk);
        renderAll();
      };
    }

    // ---------- 4. SVG TONAL MELODIC DICTATION ----------
    function renderMelodicDictModule(stage) {
      const bank = MELODIC_DICT_BANK[level] || MELODIC_DICT_BANK[1];
      if (!mdQ) {
        const pick = bank[Math.floor(Math.random() * bank.length)];
        const tonic = 60 + Math.floor(Math.random() * 6);
        const scale = pick.mode === "minor" ? MIN_HARM_SCALE : MAJ_SCALE;
        mdQ = { ...pick, tonic, scale, midis: pick.degs.map((d) => tonic + scale[d]) };
        mdEntered = [];
        mdChecked = false;
      }

      const playMD = () => {
        if (!window.MusicAudio) return;
        window.MusicAudio.stopAll();
        const rate = window.MusicAudio.playbackRate || 1;
        const t = mdQ.tonic;
        window.MusicAudio.playChord([t, t + (mdQ.mode === "minor" ? 3 : 4), t + 7], 0.8 / rate, 0, 0.25);
        mdQ.midis.forEach((m, i) => {
          window.MusicAudio.activeTimers.push(setTimeout(() => window.MusicAudio.playNote(m, 0.48 / rate, 0, 0.44), 920 + i * Math.round(480 / rate)));
        });
      };

      // Accept Bluetooth MIDI / screen piano direct note entry!
      liveMidiHook = (midi) => {
        if (mdChecked || mdEntered.length >= mdQ.degs.length) return;
        const rel = mod12(midi - mdQ.tonic);
        const idx = mdQ.scale.indexOf(rel);
        if (idx >= 0) {
          mdEntered.push(idx);
          renderMelodicDictModule(stage);
        }
      };

      const staffMidis = mdQ.degs.map((_, i) => (mdEntered[i] !== undefined ? mdQ.tonic + mdQ.scale[mdEntered[i]] : null));
      const wrongSet = new Set();
      if (mdChecked) {
        mdQ.degs.forEach((ans, i) => { if (mdEntered[i] !== ans) wrongSet.add(i); });
      }

      stage.innerHTML = `
        <div class="wb-head">
          <div>
            <span class="lab-badge">🎼 SVG 五线谱旋律听写（支持按钮 / 屏幕钢琴 / 蓝牙电钢直录）</span>
            <h3>${mdQ.title}（${PC_SHARP[mod12(mdQ.tonic)]} ${mdQ.mode === "minor" ? "和声小调" : "大调"} · ${mdQ.degs.length} 音）</h3>
          </div>
          <div class="wb-actions">
            <button class="lab-btn primary" id="md-play">▶ 播放旋律</button>
            <button class="lab-btn ghost" id="md-new">换一题 →</button>
          </div>
        </div>

        <div class="satb-staff-box">
          ${renderMelodyStaffSVG(staffMidis, { tonic: mdQ.tonic, activeIdx: mdChecked ? -1 : mdEntered.length, doneCount: mdChecked ? mdQ.degs.length : 0, wrongIndices: wrongSet, showSolfege: true })}
        </div>

        <div class="sd-btn-grid">
          ${mdQ.scale
            .map((semi, i) => `<button class="lab-btn" data-md-in="${i}" ${mdChecked || mdEntered.length >= mdQ.degs.length ? "disabled" : ""}>${i + 1}̂ (${PC_SHARP[mod12(mdQ.tonic + semi)]})</button>`)
            .join("")}
        </div>
        <div class="wb-actions" style="margin-top:12px;">
          <button class="lab-btn ghost" id="md-back" ${mdChecked || !mdEntered.length ? "disabled" : ""}>⌫ 退格</button>
          <button class="lab-btn primary" id="md-check" ${mdChecked || mdEntered.length < mdQ.degs.length ? "disabled" : ""}>✓ 提交听写核对</button>
        </div>

        ${
          mdChecked
            ? `<div class="quiz-exp ${wrongSet.size === 0 ? "ok" : "err"}" style="margin-top:12px;">
                ${wrongSet.size === 0 ? "🏆 全部音高 100% 精准听写！" : `共错 ${wrongSet.size} 音（五线谱已标红）。正确音级序列：<strong>${mdQ.degs.map((d) => (d + 1) + "̂").join(" – ")}</strong>`}
              </div>`
            : ""
        }
      `;

      stage.querySelector("#md-play").onclick = playMD;
      stage.querySelector("#md-new").onclick = () => { mdQ = null; renderMelodicDictModule(stage); playMD(); };
      stage.querySelectorAll("[data-md-in]").forEach((b) => {
        b.onclick = () => {
          const i = parseInt(b.dataset.mdIn, 10);
          mdEntered.push(i);
          if (window.MusicAudio) window.MusicAudio.playNote(mdQ.tonic + mdQ.scale[i], 0.4, 0, 0.4);
          renderMelodicDictModule(stage);
        };
      });
      stage.querySelector("#md-back").onclick = () => { mdEntered.pop(); renderMelodicDictModule(stage); };
      stage.querySelector("#md-check").onclick = () => {
        mdChecked = true;
        const ok = mdQ.degs.every((d, i) => mdEntered[i] === d);
        recordAuralResult("melodic", ok);
        renderAll();
      };
    }

    // ---------- 5. SCALE-DEGREE FUNCTIONAL EAR TRAINING ----------
    function renderScaleDegModule(stage) {
      const majPool = [
        { deg: "1̂", semi: 0, res: 0, tip: "主音：稳定中心" },
        { deg: "2̂", semi: 2, res: 0, tip: "上主音：常下行回落 1̂" },
        { deg: "3̂", semi: 4, res: 4, tip: "中音：明亮三音" },
        { deg: "4̂", semi: 5, res: 4, tip: "下属音：强烈半音下行趋向 3̂" },
        { deg: "5̂", semi: 7, res: 7, tip: "属音：骨干支撑" },
        { deg: "6̂", semi: 9, res: 7, tip: "下中音：常下行归向 5̂" },
        { deg: "7̂", semi: 11, res: 12, tip: "导音：最强半音上行直指主音 1̂！" },
      ];
      const minPool = [
        { deg: "1̂", semi: 0, res: 0, tip: "小调主音" },
        { deg: "2̂", semi: 2, res: 0, tip: "上主音：趋向 1̂" },
        { deg: "♭3̂", semi: 3, res: 3, tip: "小三度中音：小调核心色彩" },
        { deg: "4̂", semi: 5, res: 3, tip: "下属音：下行趋向 ♭3̂" },
        { deg: "5̂", semi: 7, res: 7, tip: "属音：骨干支撑" },
        { deg: "♭6̂", semi: 8, res: 7, tip: "降六级：强烈半音下行拉向 5̂！" },
        { deg: "7̂", semi: 11, res: 12, tip: "和声小调导音：强烈半音上行趋向 1̂！" },
      ];
      const chrExtra = [
        { deg: "♭2̂", semi: 1, res: 0, tip: "拿波里降二级：半音下行直指 1̂" },
        { deg: "♯4̂", semi: 6, res: 7, tip: "升四级（V/V / 增六）：半音上行直指 5̂" },
      ];
      const basePool = sdMode === "minor" ? minPool : majPool;
      const pool = sdIncludeChr ? basePool.concat(chrExtra) : basePool;

      const playSD = () => {
        if (!sdQ || !window.MusicAudio) return;
        window.MusicAudio.stopAll();
        const t = sdQ.tonic;
        const third = sdMode === "minor" ? 3 : 4;
        const sub = sdMode === "minor" ? 8 : 9;
        const cad = [[t, t + third, t + 7], [t, t + 5, t + sub], [t - 1, t + 2, t + 7], [t, t + third, t + 7]];
        cad.forEach((c, i) => window.MusicAudio.activeTimers.push(setTimeout(() => window.MusicAudio.playChord(c, 0.45, 0, 0.22), i * 480)));
        window.MusicAudio.activeTimers.push(setTimeout(() => window.MusicAudio.playNote(t + sdQ.item.semi, 1.1, 0, 0.46), 2150));
      };

      const newSD = () => {
        const idx = Math.floor(Math.random() * pool.length);
        const tonic = 57 + Math.floor(Math.random() * 8);
        sdQ = { pool, idx, item: pool[idx], tonic };
        sdAns = null;
        renderScaleDegModule(stage);
        playSD();
      };

      stage.innerHTML = `
        <div class="wb-presets">
          <button class="preset-pill ${sdMode === "major" ? "active" : ""}" data-sdm="major">大调式</button>
          <button class="preset-pill ${sdMode === "minor" ? "active" : ""}" data-sdm="minor">和声小调式</button>
          <label style="font-size:12.5px;display:inline-flex;align-items:center;gap:5px;cursor:pointer;">
            <input type="checkbox" id="asd-chr" ${sdIncludeChr ? "checked" : ""} /> 加入变音倾向音（♭2̂ / ♯4̂）
          </label>
        </div>
        ${
          !sdQ
            ? `<div class="ear-start-box"><p>系统先演奏完整终止确立大小调性，再弹出单音，训练你的调内功能音级直觉！</p><button class="lab-btn primary" id="asd-start">🎯 开始音级听辨</button></div>`
            : `<div class="ear-q-box">
                <div class="ear-q-head">
                  <strong>基准调：${PC_SHARP[mod12(sdQ.tonic)]} ${sdMode === "minor" ? "小调" : "大调"}</strong>
                  <div style="display:flex;gap:6px;">
                    <button class="lab-btn primary" id="asd-rep">▶ 重听调性与目标音</button>
                    ${sdAns !== null ? `<button class="lab-btn" id="asd-res">▶ 听倾向解决</button>` : ""}
                  </div>
                </div>
                <div class="sd-btn-grid">
                  ${sdQ.pool
                    .map((p, i) => {
                      let cls = "quiz-opt";
                      if (sdAns !== null) {
                        if (i === sdQ.idx) cls += " correct";
                        else if (i === sdAns) cls += " wrong";
                      }
                      return `<button class="${cls}" style="text-align:center;font-weight:700;" data-asd-pick="${i}" ${sdAns !== null ? "disabled" : ""}>${p.deg}</button>`;
                    })
                    .join("")}
                </div>
                ${
                  sdAns !== null
                    ? `<div class="quiz-exp ${sdAns === sdQ.idx ? "ok" : "err"}" style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-top:12px;">
                        <span>${sdAns === sdQ.idx ? "✓ 命中！" : `✕ 正解：${sdQ.item.deg}。`} ${sdQ.item.tip}</span>
                        <button class="lab-btn primary" id="asd-next">下一题 →</button>
                      </div>`
                    : ""
                }
              </div>`
        }
      `;

      stage.querySelectorAll("[data-sdm]").forEach((b) => { b.onclick = () => { sdMode = b.dataset.sdm; sdQ = null; renderScaleDegModule(stage); }; });
      stage.querySelector("#asd-chr").onchange = (e) => { sdIncludeChr = e.target.checked; sdQ = null; renderScaleDegModule(stage); };
      const stB = stage.querySelector("#asd-start");
      if (stB) stB.onclick = newSD;
      const rpB = stage.querySelector("#asd-rep");
      if (rpB) rpB.onclick = playSD;
      const nxB = stage.querySelector("#asd-next");
      if (nxB) nxB.onclick = newSD;
      const rsB = stage.querySelector("#asd-res");
      if (rsB) {
        rsB.onclick = () => {
          if (window.MusicAudio) window.MusicAudio.playSequence([sdQ.tonic + sdQ.item.semi, sdQ.tonic + sdQ.item.res], 480, 0.7);
        };
      }
      stage.querySelectorAll("[data-asd-pick]").forEach((b) => {
        b.onclick = () => {
          sdAns = parseInt(b.dataset.asdPick, 10);
          recordAuralResult("scaledeg", sdAns === sdQ.idx);
          renderAll();
        };
      });
    }

    // ---------- 6. HARMONIC COLOR & TRIAD INVERSIONS ----------
    function renderHarmonyColorModule(stage) {
      const t = HARMONY_DRILLS[hmTopic];
      const playHM = () => {
        if (!hmQ || !window.MusicAudio) return;
        window.MusicAudio.stopAll();
        const { topic, item, root } = hmQ;
        if (topic === "intervals") window.MusicAudio.playInterval(root, root + item.semi, "both");
        else if (item.pcs) window.MusicAudio.playChordArpAndBlock(item.pcs.map((p) => root + p));
        else if (item.seq) {
          item.seq.forEach((c, i) => window.MusicAudio.activeTimers.push(setTimeout(() => window.MusicAudio.playChord(c.map((o) => root + o), 0.85, 0, 0.25), i * 880)));
        }
      };
      const newHM = () => {
        const idx = Math.floor(Math.random() * t.items.length);
        const root = 55 + Math.floor(Math.random() * 11);
        let opts = t.items.map((_, i) => i);
        if (opts.length > 6) {
          const others = opts.filter((i) => i !== idx).sort(() => Math.random() - 0.5).slice(0, 5);
          opts = [idx, ...others].sort((a, b) => a - b);
        }
        hmQ = { topic: hmTopic, idx, item: t.items[idx], root, opts };
        hmAns = null;
        renderHarmonyColorModule(stage);
        playHM();
      };

      stage.innerHTML = `
        <div class="wb-presets">
          ${Object.entries(HARMONY_DRILLS)
            .map(([k, v]) => `<button class="preset-pill ${hmTopic === k ? "active" : ""}" data-hmt="${k}">${v.label}</button>`)
            .join("")}
        </div>
        ${
          !hmQ
            ? `<div class="ear-start-box"><p>涵盖 12 音程、三和弦原位/六/四六转位、五类七和弦、五大终止式与拿波里/增六色彩听辨。</p><button class="lab-btn primary" id="hm-start">🎹 开始和声色彩听辨</button></div>`
            : `<div class="ear-q-box">
                <div class="ear-q-head">
                  <strong>专题：${t.label}</strong>
                  <button class="lab-btn primary" id="hm-rep">▶ 重听本题</button>
                </div>
                <div class="ear-opts-grid">
                  ${hmQ.opts
                    .map((oi) => {
                      let cls = "quiz-opt";
                      if (hmAns !== null) {
                        if (oi === hmQ.idx) cls += " correct";
                        else if (oi === hmAns) cls += " wrong";
                      }
                      return `<button class="${cls}" data-hm-pick="${oi}" ${hmAns !== null ? "disabled" : ""}>${t.items[oi].name}</button>`;
                    })
                    .join("")}
                </div>
                ${
                  hmAns !== null
                    ? `<div class="quiz-exp ${hmAns === hmQ.idx ? "ok" : "err"}" style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-top:12px;">
                        <span>${hmAns === hmQ.idx ? "✓ 听辨精准！" : `✕ 正确答案：${hmQ.item.name}`}</span>
                        <button class="lab-btn primary" id="hm-next">下一题 →</button>
                      </div>`
                    : ""
                }
              </div>`
        }
      `;

      stage.querySelectorAll("[data-hmt]").forEach((b) => { b.onclick = () => { hmTopic = b.dataset.hmt; hmQ = null; newHM(); }; });
      const stB = stage.querySelector("#hm-start");
      if (stB) stB.onclick = newHM;
      const rpB = stage.querySelector("#hm-rep");
      if (rpB) rpB.onclick = playHM;
      const nxB = stage.querySelector("#hm-next");
      if (nxB) nxB.onclick = newHM;
      stage.querySelectorAll("[data-hm-pick]").forEach((b) => {
        b.onclick = () => {
          hmAns = parseInt(b.dataset.hmPick, 10);
          recordAuralResult("harmony", hmAns === hmQ.idx);
          renderAll();
        };
      });
    }

    renderAll();
  }

  window.AuralStudio = {
    mountAuralStudio,
    detectPitchYIN,
    scoreRhythmTaps,
    loadAuralStats,
    handleMidiInput(midi) {
      if (liveMidiHook) liveMidiHook(midi);
    },
  };
})();
