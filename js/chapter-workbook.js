/**
 * Chapter-Parallel Interactive Workbook Engine (全书 35 章同步交互式习题册)
 * Tailored 1:1 to The Complete Musician (5th ed., Laitz & Callahan) — Mainland China Conservatory Standard
 *
 * Modalities:
 *   1. keyboard    — Interactive 2-octave piano + live SVG Grand Staff + Bluetooth/USB MIDI capture
 *   2. progression — 4-part harmonic progression playback + clickable Roman numeral / function slot builder
 *   3. audit       — Multi-measure SVG Grand Staff + audio + click-measure & rule-diagnosis error spotting
 *   4. builder     — Multi-blank structured conservatory analysis / calculation (key sigs, meters, inversions, pivot chords, sets, rows)
 *   5. aural       — Chapter-synchronized ear training drill
 *   6. procedural  — Chapter-specific infinite randomized generator ("🎲 无限随机变体")
 */
(function () {
  const STORAGE_KEY = "complete_musician_5e_zh_workbook_v1";

  const SHARP_PC = ["C", "C♯", "D", "D♯", "E", "F", "F♯", "G", "G♯", "A", "A♯", "B"];
  const FLAT_PC = ["C", "D♭", "D", "E♭", "E", "F", "G♭", "G", "A♭", "A", "B♭", "B"];
  const IS_BLACK = [false, true, false, true, false, false, true, false, true, false, true, false];

  function midiName(m, preferFlat = false) {
    const pc = ((m % 12) + 12) % 12;
    const oct = Math.floor(m / 12) - 1;
    return (preferFlat ? FLAT_PC[pc] : SHARP_PC[pc]) + oct;
  }

  function pcName(pc, preferFlat = false) {
    const p = ((pc % 12) + 12) % 12;
    return preferFlat ? FLAT_PC[p] : SHARP_PC[p];
  }

  function esc(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function randChoice(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
  }

  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  // =========================================================================
  // PERSISTENCE (Per-Chapter Solved Tasks + Procedural Mastery)
  // =========================================================================
  function loadStore() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === "object") {
          parsed.solved = parsed.solved || {};
          parsed.proc = parsed.proc || {};
          return parsed;
        }
      }
    } catch (_) {}
    return { solved: {}, proc: {} };
  }

  let store = loadStore();

  function saveStore() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
    } catch (_) {}
  }

  function markTaskSolved(chId, taskId) {
    if (!store.solved[chId]) store.solved[chId] = [];
    if (!store.solved[chId].includes(taskId)) {
      store.solved[chId].push(taskId);
      saveStore();
    }
  }

  function recordProcResult(chId, isCorrect) {
    if (!store.proc[chId]) store.proc[chId] = { total: 0, correct: 0 };
    store.proc[chId].total += 1;
    if (isCorrect) store.proc[chId].correct += 1;
    saveStore();
  }

  // =========================================================================
  // AUDIO PLAYBACK HELPERS
  // =========================================================================
  function playChordsSeq(chords, stepMs = 950) {
    if (!window.MusicAudio) return;
    window.MusicAudio.stopAll();
    chords.forEach((notes, idx) => {
      const t = setTimeout(() => {
        window.MusicAudio.playChord(notes, Math.max(0.75, (stepMs / 1000) * 0.92), 0, 0.28);
      }, idx * stepMs);
      window.MusicAudio.activeTimers.push(t);
    });
  }

  function playMelody(notes, stepMs = 420) {
    if (!window.MusicAudio) return;
    window.MusicAudio.playSequence(notes, stepMs, Math.max(0.4, (stepMs / 1000) * 0.9));
  }

  function playMeterClicks(pattern, bpm = 108) {
    if (!window.MusicAudio) return;
    window.MusicAudio.stopAll();
    const stepMs = Math.round((60000 / bpm) * (pattern.subdivScale || 0.5));
    pattern.clicks.forEach((lvl, idx) => {
      const t = setTimeout(() => {
        window.MusicAudio.playClick(lvl);
      }, idx * stepMs);
      window.MusicAudio.activeTimers.push(t);
    });
  }

  // =========================================================================
  // SVG GRAND STAFF RENDERER (Multi-Measure / Single-Chord / Error-Audit)
  // =========================================================================
  function renderMultiStaffSVG(columns, opts = {}) {
    // columns: [{ notes: [midi...], label?: "小节 1", sub?: "I", highlight?: "err"|"ok"|"sel" }]
    const preferFlat = !!opts.preferFlat;
    const trebleOnly = !!opts.trebleOnly;
    const stepMap = preferFlat
      ? [0, 1, 1, 2, 2, 3, 4, 4, 5, 5, 6, 6]
      : [0, 0, 1, 1, 2, 3, 3, 4, 4, 5, 5, 6];
    const isAcc = [0, 1, 0, 1, 0, 0, 1, 0, 1, 0, 1, 0];
    const accGlyph = preferFlat ? "♭" : "♯";

    const colW = opts.colWidth || (columns.length <= 4 ? 92 : 74);
    const leftPad = 56;
    const width = Math.max(260, leftPad + columns.length * colW + 24);
    const height = trebleOnly ? 96 : 158;

    const trebleLines = [22, 30, 38, 46, 54];
    const bassLines = [82, 90, 98, 106, 114];
    let svg = "";

    trebleLines.forEach((y) => {
      svg += `<line x1="12" y1="${y}" x2="${width - 12}" y2="${y}" class="wb-st-line"/>`;
    });
    if (!trebleOnly) {
      bassLines.forEach((y) => {
        svg += `<line x1="12" y1="${y}" x2="${width - 12}" y2="${y}" class="wb-st-line"/>`;
      });
      svg += `<line x1="12" y1="22" x2="12" y2="114" class="wb-st-bar"/>`;
      svg += `<line x1="${width - 12}" y1="22" x2="${width - 12}" y2="114" class="wb-st-bar"/>`;
    } else {
      svg += `<line x1="12" y1="22" x2="12" y2="54" class="wb-st-bar"/>`;
      svg += `<line x1="${width - 12}" y1="22" x2="${width - 12}" y2="54" class="wb-st-bar"/>`;
    }

    svg += `<text x="16" y="51" class="wb-st-clef">𝄞</text>`;
    if (!trebleOnly) {
      svg += `<text x="17" y="106" class="wb-st-clef bass">𝄢</text>`;
    }

    columns.forEach((col, ci) => {
      const cx = leftPad + ci * colW + colW * 0.5;
      if (ci > 0 && opts.barlines !== false) {
        const bx = leftPad + ci * colW;
        svg += `<line x1="${bx}" y1="22" x2="${bx}" y2="${trebleOnly ? 54 : 114}" class="wb-st-barline"/>`;
      }
      if (col.highlight) {
        const cls = col.highlight === "err" ? "wb-st-hl-err" : col.highlight === "ok" ? "wb-st-hl-ok" : "wb-st-hl-sel";
        svg += `<rect x="${leftPad + ci * colW + 3}" y="8" width="${colW - 6}" height="${height - 14}" rx="6" class="${cls}"/>`;
      }

      const sorted = Array.from(new Set(col.notes || [])).sort((a, b) => a - b);
      sorted.forEach((m, ni) => {
        const oct = Math.floor(m / 12) - 1;
        const pc = ((m % 12) + 12) % 12;
        const diat = oct * 7 + stepMap[pc];
        const inTreble = trebleOnly ? true : m >= 60;
        const y = inTreble ? 54 - (diat - 30) * 4 : 114 - (diat - 18) * 4;
        const cy = Math.max(8, Math.min(height - 26, y));
        const prev = ni > 0 ? sorted[ni - 1] : -99;
        const nx = m - prev <= 2 ? cx + 10 : cx;

        if (inTreble && diat <= 28) {
          for (let d = 28; d >= diat; d -= 2) {
            const ly = 54 - (d - 30) * 4;
            svg += `<line x1="${nx - 10}" y1="${ly}" x2="${nx + 10}" y2="${ly}" class="wb-st-ledger"/>`;
          }
        } else if (inTreble && diat >= 40) {
          for (let d = 40; d <= diat; d += 2) {
            const ly = 54 - (d - 30) * 4;
            svg += `<line x1="${nx - 10}" y1="${ly}" x2="${nx + 10}" y2="${ly}" class="wb-st-ledger"/>`;
          }
        } else if (!inTreble && diat >= 28) {
          for (let d = 28; d <= diat; d += 2) {
            const ly = 114 - (d - 18) * 4;
            svg += `<line x1="${nx - 10}" y1="${ly}" x2="${nx + 10}" y2="${ly}" class="wb-st-ledger"/>`;
          }
        } else if (!inTreble && diat <= 16) {
          for (let d = 16; d >= diat; d -= 2) {
            const ly = 114 - (d - 18) * 4;
            svg += `<line x1="${nx - 10}" y1="${ly}" x2="${nx + 10}" y2="${ly}" class="wb-st-ledger"/>`;
          }
        }

        if (isAcc[pc]) {
          svg += `<text x="${nx - 14}" y="${cy + 4}" class="wb-st-acc">${accGlyph}</text>`;
        }
        svg += `<ellipse cx="${nx}" cy="${cy}" rx="5.5" ry="4" transform="rotate(-18 ${nx} ${cy})" class="wb-st-note"/>`;
      });

      if (col.label) {
        svg += `<text x="${cx}" y="${trebleOnly ? 74 : 134}" text-anchor="middle" class="wb-st-lbl">${esc(col.label)}</text>`;
      }
      if (col.sub) {
        svg += `<text x="${cx}" y="${trebleOnly ? 90 : 150}" text-anchor="middle" class="wb-st-sub">${esc(col.sub)}</text>`;
      }
    });

    return `<svg viewBox="0 0 ${width} ${height}" class="wb-staff-svg" role="img" aria-label="交互习题乐谱">${svg}</svg>`;
  }

  // Interactive 1.5-octave or 2-octave mini keyboard (C4=60 .. C6=84 or C3=48 .. C5=72)
  function renderMiniPiano(selectedMidis, startMidi = 60, endMidi = 79, preferFlat = false) {
    const selSet = new Set(selectedMidis);
    const whites = [];
    for (let m = startMidi; m <= endMidi; m++) {
      if (!IS_BLACK[((m % 12) + 12) % 12]) whites.push(m);
    }
    const wPct = 100 / whites.length;
    let whiteHtml = "";
    let blackHtml = "";
    whites.forEach((m, idx) => {
      const sel = selSet.has(m);
      const lbl = midiName(m, preferFlat);
      whiteHtml += `<button type="button" class="wb-pk-w ${sel ? "sel" : ""}" data-midi="${m}" style="width:${wPct.toFixed(4)}%"><span>${lbl}</span></button>`;
      const next = m + 1;
      if (next <= endMidi && IS_BLACK[((next % 12) + 12) % 12]) {
        const bSel = selSet.has(next);
        const leftPct = (idx + 0.68) * wPct;
        const bwPct = wPct * 0.64;
        blackHtml += `<button type="button" class="wb-pk-b ${bSel ? "sel" : ""}" data-midi="${next}" style="left:${leftPct.toFixed(4)}%;width:${bwPct.toFixed(4)}%"><span>${pcName(next % 12, preferFlat)}</span></button>`;
      }
    });
    return `<div class="wb-piano-wrap"><div class="wb-piano-whites">${whiteHtml}</div><div class="wb-piano-blacks">${blackHtml}</div></div>`;
  }

  // =========================================================================
  // POST-TONAL MATH HELPERS (for Ch31 & Ch32 Exact Algorithmic Grading!)
  // =========================================================================
  function computeNormalOrder(rawPcs) {
    const uniq = Array.from(new Set(rawPcs.map((x) => ((x % 12) + 12) % 12))).sort((a, b) => a - b);
    if (uniq.length <= 1) return uniq;
    const rots = [];
    for (let i = 0; i < uniq.length; i++) {
      const r = uniq.slice(i).concat(uniq.slice(0, i).map((x) => x + 12));
      rots.push(r);
    }
    rots.sort((a, b) => {
      const spanA = a[a.length - 1] - a[0];
      const spanB = b[b.length - 1] - b[0];
      if (spanA !== spanB) return spanA - spanB;
      // Tie-break: most packed to the left (compare a[k]-a[0] for k = len-2 down to 1)
      for (let k = a.length - 2; k >= 1; k--) {
        const d = (a[k] - a[0]) - (b[k] - b[0]);
        if (d !== 0) return d;
      }
      return a[0] - b[0];
    });
    return rots[0].map((x) => x % 12);
  }

  function toZero(no) {
    if (!no.length) return [];
    const base = no[0];
    return no.map((x) => ((x - base) % 12 + 12) % 12);
  }

  function computePrimeForm(rawPcs) {
    const no = computeNormalOrder(rawPcs);
    const a = toZero(no);
    const inv = computeNormalOrder(rawPcs.map((x) => (12 - (x % 12)) % 12));
    const b = toZero(inv);
    for (let i = a.length - 1; i >= 0; i--) {
      if (a[i] !== b[i]) return a[i] < b[i] ? a : b;
    }
    return a;
  }

  function computeICV(rawPcs) {
    const uniq = Array.from(new Set(rawPcs.map((x) => ((x % 12) + 12) % 12)));
    const icv = [0, 0, 0, 0, 0, 0];
    for (let i = 0; i < uniq.length; i++) {
      for (let j = i + 1; j < uniq.length; j++) {
        let d = Math.abs(uniq[i] - uniq[j]) % 12;
        if (d > 6) d = 12 - d;
        if (d >= 1 && d <= 6) icv[d - 1] += 1;
      }
    }
    return icv;
  }

  function fmtPCSet(arr, brackets = "[]") {
    const s = arr.map((x) => (x === 10 ? "t" : x === 11 ? "e" : String(x))).join("");
    return brackets[0] + s + brackets[1];
  }

  // =========================================================================
  // CURATED CHAPTER-PARALLEL WORKBOOK BANK (ALL 35 CHAPTERS: 140 INTERACTIVE TASKS!)
  // =========================================================================
  const WORKBOOK_BANK = {
    ch1a: {
      subtitle: "音高拼写、调号推导、三种小调音阶与音级倾向",
      tasks: [
        {
          id: "w1a-kb1", type: "keyboard", badge: "🎹 音阶构筑",
          prompt: "在下方键盘（或连接蓝牙 MIDI）上构建 <strong>d 和声小调</strong> 上行音阶（从 D4 到 D5，共 8 个音，注意升高导音 ^7 = C♯5）。",
          startMidi: 60, endMidi: 77, preferFlat: true, exactMidi: false,
          targetPcs: [2, 4, 5, 7, 9, 10, 1],
          hint: "d 自然小调含 1 个降号（B♭），和声小调需将第 7 音 C 升高为 C♯。",
          exp: "d 和声小调音级为 D–E–F–G–A–B♭–C♯–D，^6（B♭）与 ^7（C♯）之间形成标志性的增二度。",
        },
        {
          id: "w1a-b1", type: "builder", badge: "⌨ 调号与关系调",
          prompt: "已知某调号为 <strong>4 个降号（B♭, E♭, A♭, D♭）</strong>，请完成下列关系调与同主音调推导：",
          blanks: [
            { label: "对应大调", options: ["A♭ 大调", "D♭ 大调", "E♭ 大调", "F 大调"], ans: "A♭ 大调" },
            { label: "关系小调", options: ["f 小调", "c 小调", "a♭ 小调", "b♭ 小调"], ans: "f 小调" },
            { label: "同主音小调", options: ["a♭ 小调（7降）", "f 小调（4降）", "c 小调（3降）", "g♯ 小调（5升）"], ans: "a♭ 小调（7降）" },
          ],
          exp: "降号大调看倒数第二个降号得 A♭ 大调；向下小三度得关系小调 f 小调；主音相同的同主音小调为 a♭ 小调（7 个降号）。",
        },
        {
          id: "w1a-kb2", type: "keyboard", badge: "🎹 调性主音与导音",
          prompt: "在键盘上同时点亮 <strong>E 大调</strong> 的主音（^1）、下属音（^4）、属音（^5）与导音（^7）四个骨干音级。",
          startMidi: 60, endMidi: 76, preferFlat: false, exactMidi: false,
          targetPcs: [4, 9, 11, 3],
          hint: "E 大调有 4 个升号（F♯, C♯, G♯, D♯），导音 ^7 为 D♯。",
          exp: "E 大调骨干音级：^1=E，^4=A，^5=B，导音 ^7=D♯（向上半音强烈倾向 E）。",
        },
        {
          id: "w1a-a1", type: "aural", badge: "🎧 小调形态听辨",
          prompt: "点击试听下方以 G4 为主音的音阶，辨别它属于哪一种音阶形态：",
          play: () => window.MusicAudio && window.MusicAudio.playScale("G4", "melodic_minor"),
          options: ["g 自然小调", "g 和声小调", "g 旋律小调（上行升 ^6 ^7，下行还原）", "G 大调"],
          ans: 2,
          exp: "上行经过 E♮–F♯ 顺滑推进至主音 G，下行则还原为 F♮–E♭ 回归自然小调色彩，这是典型的旋律小调。",
        },
      ],
    },

    ch1b: {
      subtitle: "单拍子/复拍子/不对称拍子判别、拍分割与赫米奥拉",
      tasks: [
        {
          id: "w1b-b1", type: "builder", badge: "⌨ 拍号解构",
          prompt: "分析拍号 <strong>12/8</strong> 的节拍分类、每小节拍数与单位拍时值：",
          blanks: [
            { label: "节拍大类", options: ["复四拍子", "单四拍子", "复三拍子", "不对称拍子"], ans: "复四拍子" },
            { label: "每小节拍数", options: ["4 拍", "12 拍", "3 拍", "6 拍"], ans: "4 拍" },
            { label: "单位拍时值", options: ["附点四分音符", "八分音符", "四分音符", "附点二分音符"], ans: "附点四分音符" },
          ],
          exp: "分子 12 能被 3 整除（12÷3=4 拍），故为复四拍子；每拍包含 3 个八分音符，合成 1 个附点四分音符。",
        },
        {
          id: "w1b-a1", type: "aural", badge: "🎧 拍型听辨",
          prompt: "试听下方节拍重音律动（高音为强拍、中音为拍点、轻音为分割），判断所属节拍类型：",
          play: () => playMeterClicks({ subdivScale: 0.38, clicks: ["downbeat", "division", "division", "beat", "division", "division", "downbeat", "division", "division", "beat", "division", "division"] }, 118),
          options: ["单二拍子（2/4）", "复二拍子（6/8）", "单三拍子（3/4）", "不对称拍子（5/8）"],
          ans: 1,
          exp: "每小节 2 个主拍，每拍清晰三分（强-弱-弱 | 次强-弱-弱），即 6/8 复二拍子。",
        },
        {
          id: "w1b-b2", type: "builder", badge: "⌨ 不对称拍子与切分",
          prompt: "识别下列节拍与节奏现象的专业分类：",
          blanks: [
            { label: "7/8 拍（2+2+3）", options: ["不对称/混合拍子", "复三拍子", "单七拍子", "赫米奥拉"], ans: "不对称/混合拍子" },
            { label: "3/4 连续两小节改按 2+2+2 重音分组", options: ["赫米奥拉（Hemiola）", "三连音", "弱起小节", "复拍子"], ans: "赫米奥拉（Hemiola）" },
            { label: "弱拍起奏并延留过强拍的重音移位", options: ["切分音（Syncopation）", "时值重音", "延长记号", "变拍子"], ans: "切分音（Syncopation）" },
          ],
          exp: "7/8 混合二分拍与三分拍属不对称拍子；三拍子中叠置 3:2 二拍律动为赫米奥拉；弱拍延至强拍形成切分。",
        },
        {
          id: "w1b-a2", type: "aural", badge: "🎧 不对称拍听辨",
          prompt: "试听下方 5/8 拍型，判断其内部拍组划分顺序：",
          play: () => playMeterClicks({ subdivScale: 0.42, clicks: ["downbeat", "division", "division", "beat", "division", "downbeat", "division", "division", "beat", "division"] }, 132),
          options: ["3 + 2（长拍在前，短拍在后）", "2 + 3（短拍在前，长拍在后）", "均匀 4/4 拍", "均匀 6/8 拍"],
          ans: 0,
          exp: "强拍后跟两个轻分割（1-2-3），随后次强拍跟一个轻分割（1-2），构成 3+2 型 5/8 拍。",
        },
      ],
    },

    ch1c: {
      subtitle: "音程性质计算、转位规律、移调乐器与协和度分类",
      tasks: [
        {
          id: "w1c-kb1", type: "keyboard", badge: "🎹 音程构筑",
          prompt: "以 <strong>F4</strong> 为根音，在键盘上同时点亮 <strong>F4 及其上方增四度（A4，三全音）</strong>。",
          startMidi: 60, endMidi: 76, preferFlat: false, exactMidi: true,
          targetMidis: [65, 71],
          hint: "F 到 B 共跨 4 个音名且为 6 个半音，构成增四度（F4–B4）。",
          exp: "F4（MIDI 65）与 B4（MIDI 71）跨度 6 个半音且为四度拼写，构成自然大调内唯一的三全音——增四度。",
        },
        {
          id: "w1c-b1", type: "builder", badge: "⌨ 音程转位与移调乐器",
          prompt: "运用「度数之和 = 9，性质大↔小、增↔减、纯↔纯」及移调乐器规则填空：",
          blanks: [
            { label: "大六度（M6）的转位音程", options: ["小三度（m3）", "大三度（M3）", "纯四度（P4）", "小六度（m6）"], ans: "小三度（m3）" },
            { label: "增二度（A2）的转位音程", options: ["减七度（d7）", "小七度（m7）", "增七度（A7）", "大七度（M7）"], ans: "减七度（d7）" },
            { label: "B♭ 单簧管记谱写 D4，实际发音为", options: ["C4（低大二度）", "E4（高大二度）", "B♭3（低大三度）", "G3（低纯五度）"], ans: "C4（低大二度）" },
          ],
          exp: "9-6=3（M↔m 得 m3）；9-2=7（A↔d 得 d7）；B♭ 调乐器记谱 C 发 B♭，故实际发音比记谱低一个大二度，写 D4 发 C4。",
        },
        {
          id: "w1c-kb2", type: "keyboard", badge: "🎹 下行音程构筑",
          prompt: "以 <strong>E5（MIDI 76）</strong> 为上方音，向下构建一个<strong>小六度（m6）</strong>，同时点亮这两个音。",
          startMidi: 60, endMidi: 79, preferFlat: false, exactMidi: true,
          targetMidis: [68, 76],
          hint: "向上大三度再降八度（转位法）：E 向上大三度为 G♯，故 E5 下方小六度为 G♯4。",
          exp: "G♯4（68）至 E5（76）共 8 个半音、6 个音级，准确构成小六度。",
        },
        {
          id: "w1c-a1", type: "aural", badge: "🎧 音程协和度听辨",
          prompt: "试听下方旋律与和声音程，判断其音程名称及协和性分类：",
          play: () => window.MusicAudio && window.MusicAudio.playInterval("D4", "B4", "both"),
          options: ["大六度（M6）· 不完全协和音程", "纯五度（P5）· 完全协和音程", "小七度（m7）· 不协和音程", "小六度（m6）· 不完全协和音程"],
          ans: 0,
          exp: "D4–B4 为 9 个半音的大六度（M6）；三度与六度在调性对位中归为不完全协和音程。",
        },
      ],
    },

    ch2: {
      subtitle: "第一/二/四类严格对位法则、反向进行与律动收束",
      tasks: [
        {
          id: "w2-au1", type: "audit", badge: "🔍 一类对位排错",
          prompt: "下方是一段 4 小节第一类对位（C 大调，固定低音在下），请先试听，再找出存在<strong>平行五度</strong>违规的小节位置（即形成平行五度的到达小节）：",
          columns: [
            { notes: [48, 60], label: "小节 1", sub: "P8" },
            { notes: [50, 57], label: "小节 2", sub: "P5" },
            { notes: [52, 59], label: "小节 3", sub: "P5 !" },
            { notes: [48, 60], label: "小节 4", sub: "P8" },
          ],
          play: () => playChordsSeq([[48, 60], [50, 57], [52, 59], [48, 60]], 800),
          targetCol: 2,
          ruleOptions: ["平行五度（D–A 同向进行至 E–B）", "增二度旋律跳进", "小节 1 不协和起音", "声部交叉"],
          ansRule: 0,
          exp: "小节 2（D3–A3，纯五度）到小节 3（E3–B3，纯五度）两声部同向上行构成严格对位禁用的平行五度，应将小节 3 上声部改为 C4（m6）或 G3（m3）。",
        },
        {
          id: "w2-b1", type: "builder", badge: "⌨ 分类对位法则匹配",
          prompt: "请将下列对位特征与所属对位类别准确配对：",
          blanks: [
            { label: "1:1 全音符对全音符，只允许协和音程", options: ["第一类对位", "第二类对位", "第三类对位", "第四类对位"], ans: "第一类对位" },
            { label: "2:1 弱拍可引入级进经过音（PT）", options: ["第二类对位", "第一类对位", "第四类对位", "第五类对位"], ans: "第二类对位" },
            { label: "切分延留音：弱拍预备 → 强拍不协和 → 级进下行解决", options: ["第四类对位", "第一类对位", "第二类对位", "复对位"], ans: "第四类对位" },
          ],
          exp: "富克斯与莱茨体系中：一类 1:1 全协和，二类 2:1 弱拍经过音，四类切分延留音（上声部常见 7–6、4–3、9–8）。",
        },
        {
          id: "w2-kb1", type: "keyboard", badge: "🎹 终止式对位收束",
          prompt: "C 大调第一类对位倒数第 2 小节低音为 <strong>D3（^2）</strong>，请在键盘上点亮上声部标准导音收束音 <strong>B4（^7）</strong> 及其下一小节解决主音 <strong>C5（^1）</strong>。",
          startMidi: 60, endMidi: 76, preferFlat: false, exactMidi: true,
          targetMidis: [71, 72],
          hint: "C 大调上声部标准终止式为大六度（D–B）反向扩张至纯八度（C–C）。",
          exp: "低音 ^2→^1（D→C）配高音 ^7→^1（B→C）形成 M6→P8 反向扩张终止，是二声部对位的核心骨架。",
        },
        {
          id: "w2-a1", type: "aural", badge: "🎧 延留音对位听辨",
          prompt: "试听下方二声部四类对位片段，听出强拍处反复出现的典型上声部延留音数字组合：",
          play: () => window.MusicAudio && window.MusicAudio.playCounterpoint([["C5", 2], ["B4", 1], ["A4", 2], ["G4", 1], ["G4", 1], ["F#4", 1], ["G4", 2]], [["C4", 1], ["D4", 2], ["C4", 2], ["B3", 1], ["A3", 2], ["G3", 2]], 480),
          options: ["7–6 延留音链（强拍七度延留，级进下行至六度）", "2–3 低音延留音", "纯第一类 1:1 协和对位", "平行八度进行"],
          ans: 0,
          exp: "上声部跨小节延留形成 7–6 级进下行延留链，是巴洛克与古典对位最具歌唱性的推进手法。",
        },
      ],
    },

    ch3: {
      subtitle: "三和弦/七和弦拼写、转位数字低音与调内罗马数字",
      tasks: [
        {
          id: "w3-kb1", type: "keyboard", badge: "🎹 七和弦转位构筑",
          prompt: "在键盘上构筑 <strong>G 属七和弦第一转位（G⁷ 的 6/5 形态，低音为 B3）</strong> 的全部 4 个音（B3–D4–F4–G4）。",
          startMidi: 55, endMidi: 74, preferFlat: false, exactMidi: true,
          targetMidis: [59, 62, 65, 67],
          hint: "G7 含 G–B–D–F；第一转位（6/5）以三音 B 为低音，即 B3、D4、F4、G4。",
          exp: "G–B–D–F 第一转位低音为 B3，上方音程为小三度 D4、减五度 F4、小六度 G4，数字低音简写为 6/5。",
        },
        {
          id: "w3-b1", type: "builder", badge: "⌨ 数字低音与罗马数字",
          prompt: "请准确填写下列和弦转位数字低音简写及调内罗马数字：",
          blanks: [
            { label: "三和弦第一转位简写", options: ["6", "6/4", "6/5", "4/3"], ans: "6" },
            { label: "七和弦第三转位（七音在低音）简写", options: ["4/2", "6/5", "4/3", "7"], ans: "4/2" },
            { label: "e 小调中 F♯–A–C–E 的罗马数字", options: ["iiø⁷", "ii⁷", "vii°⁷", "IV⁷"], ans: "iiø⁷" },
          ],
          exp: "三和弦一转简记 6；七和弦三转（低音到根音为二度、到三音为四度）记作 4/2；小调自然 ii⁷ 为半减七和弦 iiø⁷。",
        },
        {
          id: "w3-kb2", type: "keyboard", badge: "🎹 半减七和弦拼写",
          prompt: "在键盘上以 <strong>B3</strong> 为根音构筑原位<strong>半减七和弦（Bø⁷）</strong>。",
          startMidi: 55, endMidi: 74, preferFlat: false, exactMidi: true,
          targetMidis: [59, 62, 65, 69],
          hint: "半减七 = 减三和弦（B–D–F）+ 小七度（A）。",
          exp: "B–D–F–A 构成半减七和弦（ø⁷），它既是大调的 viiø⁷，也是 a 小调的 iiø⁷。",
        },
        {
          id: "w3-a1", type: "aural", badge: "🎧 七和弦性质听辨",
          prompt: "试听下方分解与柱式七和弦，辨别其和弦结构性质：",
          play: () => window.MusicAudio && window.MusicAudio.playChordArpAndBlock(["C4", "E4", "G4", "B4"]),
          options: ["大七和弦（MM⁷）", "属七和弦（Mm⁷）", "小七和弦（mm⁷）", "减七和弦（°⁷）"],
          ans: 0,
          exp: "大三和弦叠加大七度，音响澄澈舒展，是常见于 I⁷、IV⁷ 的大七和弦（MM⁷）。",
        },
      ],
    },

    ch4: {
      subtitle: "弱拍装饰音分类（经过音、辅助音、延留音、先现音）与旋律缩减",
      tasks: [
        {
          id: "w4-b1", type: "builder", badge: "⌨ 装饰音形态诊断",
          prompt: "根据进入与离去方式，判断以下四种经典和声外音（NCT）：",
          blanks: [
            { label: "级进进入，同方向级进离去", options: ["经过音（PT）", "辅助音（NT）", "延留音（SUS）", "倚音（APP）"], ans: "经过音（PT）" },
            { label: "级进进入，反方向级进回到原音", options: ["辅助音（NT）", "经过音（PT）", "逸音（ET）", "先现音（ANT）"], ans: "辅助音（NT）" },
            { label: "同音保持进入，强拍不协和后级进下行解决", options: ["延留音（SUS）", "先现音（ANT）", "倚音（APP）", "换音（NTG）"], ans: "延留音（SUS）" },
            { label: "提前预告下一个和弦音并保持进入", options: ["先现音（ANT）", "延留音（SUS）", "经过音（PT）", "持续音（PED）"], ans: "先现音（ANT）" },
          ],
          exp: "进入方式与离去方向是区分一切装饰音的核心坐标：经过音单向贯通、辅助音折返原音、延留音保持滞后、先现音提前预告。",
        },
        {
          id: "w4-au1", type: "audit", badge: "🔍 外音与骨干音识别",
          prompt: "下方是 C 大调主和弦（C–E–G）持续下的旋律片断（C5–D5–E5–G5），请点击找出其中的<strong>非和弦经过音（PT）</strong>所在拍：",
          trebleOnly: true,
          columns: [
            { notes: [72], label: "第 1 拍", sub: "C5" },
            { notes: [74], label: "第 2 拍", sub: "D5" },
            { notes: [76], label: "第 3 拍", sub: "E5" },
            { notes: [79], label: "第 4 拍", sub: "G5" },
          ],
          play: () => playChordsSeq([[48, 60, 72], [48, 60, 74], [48, 60, 76], [48, 60, 79]], 520),
          targetCol: 1,
          ruleOptions: ["级进经过音（PT，连接 C5 与 E5）", "下辅助音（LNT）", "4–3 延留音（SUS）", "先现音（ANT）"],
          ansRule: 0,
          exp: "D5 不属于 C 大三和弦，级进连接主和弦根音 C5 与三音 E5，属于典型的弱拍经过音（PT）。",
        },
        {
          id: "w4-kb1", type: "keyboard", badge: "🎹 旋律缩减还原",
          prompt: "在 C 大调主和弦背景下，旋律奏出 <code>E5–F5–E5–D5–C5</code>（其中 F5 为上辅助音，D5 为经过音）。请在键盘上仅点亮缩减后的 <strong>2 个核心骨干音（E5 与 C5）</strong>。",
          startMidi: 60, endMidi: 79, preferFlat: false, exactMidi: true,
          targetMidis: [72, 76],
          hint: "剥离装饰性上辅助音 F5 与经过音 D5，只留和弦骨干音 C5、E5。",
          exp: "旋律缩减（Reduction）剥去表层辅助音与经过音后，显露出 E5→C5 的主和弦骨干下行线条。",
        },
        {
          id: "w4-a1", type: "aural", badge: "🎧 4–3 延留音听辨",
          prompt: "试听下方终止进行，感受最后一个主和弦上方的装饰音张力并识别其类型：",
          play: () => playChordsSeq([[43, 55, 62, 71], [48, 55, 60, 65], [48, 55, 60, 64]], 900),
          options: ["4–3 延留音（F4 滞留于 C 和弦上方后下行解决至 E4）", "先现音（提前出现 E4）", "下辅助音", "低音持续音"],
          ans: 0,
          exp: "属和弦中的 F4 延留至主和弦强拍形成纯四度紧张，随后级进下行至三音 E4，即经典的 4–3 延留音。",
        },
      ],
    },

    ch5: {
      subtitle: "SATB 排列法、I–V–I 声部进行原则、导音解决与平行五八度禁忌",
      tasks: [
        {
          id: "w5-au1", type: "audit", badge: "🔍 SATB 声部排错",
          prompt: "下方是 C 大调四部和声进行 I → V → I，请先试听，再点击存在<strong>导音重复及平行八度</strong>错误的第 2/3 拍交接处（点击违规和弦第 3 拍）：",
          columns: [
            { notes: [48, 55, 64, 72], label: "和弦 1", sub: "I" },
            { notes: [43, 59, 62, 71], label: "和弦 2", sub: "V（重复B!）" },
            { notes: [48, 60, 64, 72], label: "和弦 3", sub: "I（平行8!）" },
          ],
          play: () => playChordsSeq([[48, 55, 64, 72], [43, 59, 62, 71], [48, 60, 64, 72]], 950),
          targetCol: 2,
          ruleOptions: ["重复导音导致男高音与女高音形成平行八度（B3/B4 → C4/C5）", "声部间距超过八度", "低音跳进九度", "省略和弦三音"],
          ansRule: 0,
          exp: "和弦 2 的 V 和弦重复了导音 B（T=B3、S=B4），两者同时上行至 C4/C5 必然酿成平行八度；原位 V 应重复根音 G。",
        },
        {
          id: "w5-p1", type: "progression", badge: "🎼 正格与半终止分析",
          prompt: "试听下方 C 大调四部和声短句，按顺序填入缺失的罗马数字：",
          chords: [[48, 55, 64, 72], [43, 55, 62, 71], [48, 55, 64, 72], [43, 55, 62, 71]],
          labels: ["1", "2", "3", "4"],
          given: ["I", null, null, null],
          answers: ["V", "I", "V"],
          palette: ["I", "V", "IV", "ii", "vi", "I⁶"],
          exp: "进行为 I – V – I – V，以原位 V 结束构成典型的半终止（HC）。",
        },
        {
          id: "w5-kb1", type: "keyboard", badge: "🎹 密集排列 SATB 构筑",
          prompt: "已知低音为 <strong>C3（48）</strong>，请在键盘上方构筑 <strong>C 大调主和弦密集排列</strong>的上方三声部：<strong>E4（64）、G4（67）、C5（72）</strong>（根音旋律位置）。",
          startMidi: 60, endMidi: 76, preferFlat: false, exactMidi: true,
          targetMidis: [64, 67, 72],
          hint: "密集排列要求 S–A–T 总跨度不超过八度：T=E4、A=G4、S=C5。",
          exp: "T=E4、A=G4、S=C5 紧邻排列在八度内，重复根音 C，是标准稳定的密集排列主和弦。",
        },
        {
          id: "w5-b1", type: "builder", badge: "⌨ 四部和声间距与重复法则",
          prompt: "检验 SATB 声部写作核心规范：",
          blanks: [
            { label: "原位大/小三和弦首选重复音", options: ["根音", "三音（导音）", "七音", "任意音"], ans: "根音" },
            { label: "相邻上方声部（S–A、A–T）最大间距", options: ["不超过纯八度", "不超过纯五度", "不超过大三度", "无限制"], ans: "不超过纯八度" },
            { label: "外声部导音 ^7 在 V→I 中必须", options: ["级进上行至 ^1", "下行跳至 ^5", "保持不变", "随意跳进"], ans: "级进上行至 ^1" },
          ],
          exp: "原位三和弦首选重复根音；S–A 与 A–T 间距不得超纯八度（T–B 可超八度）；外声部导音必须向上解决至主音。",
        },
      ],
    },

    ch6: {
      subtitle: "原位 V⁷ 声部解决（^7→^1, ^4→^3）、不完全和弦与两层次分析法",
      tasks: [
        {
          id: "w6-kb1", type: "keyboard", badge: "🎹 V⁷ 倾向音解决",
          prompt: "在 C 大调 <strong>V⁷（G–B–D–F）</strong> 中，导音 B4 与七音 F4 构成减五度。请在键盘上点亮它们向主和弦 I <strong>规范解决后的两个目标音</strong>（E4 与 C5）。",
          startMidi: 60, endMidi: 76, preferFlat: false, exactMidi: true,
          targetMidis: [64, 72],
          hint: "导音 ^7（B4）上行半音至 ^1（C5）；属七音 ^4（F4）下行半音至 ^3（E4）。",
          exp: "减五度（B4–F4）向内收束至大三度（C5–E4），这是调性音乐中最具驱动力的核心声部进行。",
        },
        {
          id: "w6-au1", type: "audit", badge: "🔍 V⁷ 七音未解决排错",
          prompt: "试听下方 G 大调 V⁷ → I 进行，点击存在<strong>七音上行违规</strong>的解决和弦（和弦 2）：",
          columns: [
            { notes: [50, 57, 60, 66], label: "和弦 1", sub: "V⁷ (D-A-C-F♯)" },
            { notes: [43, 55, 62, 67], label: "和弦 2", sub: "I (G-G-D-G)" },
          ],
          play: () => playChordsSeq([[50, 57, 60, 66], [43, 55, 62, 67]], 1000),
          targetCol: 1,
          ruleOptions: ["属七音 C4 违规上行至 D4（且缺失主和弦三音 B3）", "低音五度跳进错误", "女高音导音 F♯ 未解决", "重复了主音"],
          ansRule: 0,
          exp: "D⁷ 的七音 C4（^4）必须级进下行解决到 B3（^3），本例中却上行至 D4，既违背七音下行律又令主和弦失去三音。",
        },
        {
          id: "w6-b1", type: "builder", badge: "⌨ 完全 vs. 不完全 V⁷ 配对",
          prompt: "在原位 V⁷ → I 严格声部进行中，解决后完全/不完全和弦的取舍规则：",
          blanks: [
            { label: "完全原位 V⁷（含根三五七）严格解决后得到", options: ["不完全 I（三根一三，省五音）", "完全 I（双根一三一五）", "第一转位 I⁶", "减三和弦"], ans: "不完全 I（三根一三，省五音）" },
            { label: "若想得到完全原位 I，可采用", options: ["省五音双根音的 V⁷（或内声部导音下行至 ^5）", "省略 V⁷ 的三音", "省略 V⁷ 的七音", "平行五度解决"], ans: "省五音双根音的 V⁷（或内声部导音下行至 ^5）" },
          ],
          exp: "原位 V⁷ 绝不可省三音（导音）或七音，但可省五音重复根音，从而流畅进入完全主和弦。",
        },
        {
          id: "w6-a1", type: "aural", badge: "🎧 V vs. V⁷ 听觉对比",
          prompt: "试听下方主—属—主进行，听辨其中属和弦是否包含特征性的属七音 ^4：",
          play: () => playChordsSeq([[48, 55, 64, 72], [43, 53, 62, 71], [48, 52, 60, 72]], 900),
          options: ["包含属七音（I – V⁷ – I）", "纯属三和弦（I – V – I）", "属前下属和弦（I – IV – I）", "减七和弦（I – vii°⁷ – I）"],
          ans: 0,
          exp: "男高音中的 F3 与女高音 B4 形成增四度张力并向外/向内收束至 E3 与 C5，清晰展现 V⁷ 的属七倾向。",
        },
      ],
    },

    ch7: {
      subtitle: "I⁶、V⁶、vii°⁶ 与声部交换（Voice Exchange）扩展主属功能",
      tasks: [
        {
          id: "w7-p1", type: "progression", badge: "🎼 主功能扩展进行",
          prompt: "试听下方 C 大调主功能扩展乐句（低音级进经过：C → D → E），填入缺失罗马数字：",
          chords: [[48, 55, 64, 72], [50, 59, 65, 74], [52, 55, 60, 72], [43, 55, 62, 71], [48, 55, 64, 72]],
          labels: ["1", "2", "3", "4", "5"],
          given: ["I", null, null, "V", "I"],
          answers: ["vii°⁶", "I⁶"],
          palette: ["vii°⁶", "I⁶", "V⁶", "ii⁶", "IV", "V⁴₃"],
          exp: "I – vii°⁶ – I⁶ 利用经过性导三和弦第一转位（vii°⁶）在低音与高音间构成顺滑的反向声部交换，完美扩展主功能。",
        },
        {
          id: "w7-kb1", type: "keyboard", badge: "🎹 vii°⁶ 正确重复音",
          prompt: "在 C 大调中，导三和弦第一转位 <strong>vii°⁶</strong> 以 D 为低音，标准重复音为低音（三音 D）。请在键盘上点亮 <strong>D4、F4、B4</strong> 三个构成音。",
          startMidi: 60, endMidi: 76, preferFlat: false, exactMidi: true,
          targetMidis: [62, 65, 71],
          hint: "C 大调 vii° 由 B–D–F 构成，第一转位低音为 D，绝对避免重复导音 B。",
          exp: "vii°⁶ 永远不重复导音（根音 B），通常重复低音（三音 D）以缓和减五度张力。",
        },
        {
          id: "w7-b1", type: "builder", badge: "⌨ 声部交换与转位功能",
          prompt: "辨析第一转位和弦扩展主/属功能的分析原则：",
          blanks: [
            { label: "高音 ^3→^1 与低音 ^1→^3 交叉互换称为", options: ["声部交换（Voice Exchange）", "阻碍进行", "赫米奥拉", "平行进行"], ans: "声部交换（Voice Exchange）" },
            { label: "连接 I 与 I⁶ 之间最常用的经过性属功能三和弦是", options: ["vii°⁶", "原位 vii°", "IV", "vi"], ans: "vii°⁶" },
            { label: "I – V⁶ – I 中低音线条为", options: ["^1 – ^7 – ^1（下辅助音）", "^1 – ^5 – ^1", "^1 – ^4 – ^1", "^1 – ^2 – ^3"], ans: "^1 – ^7 – ^1（下辅助音）" },
          ],
          exp: "V⁶ 以导音 ^7 为低音构成低音下辅助音扩展；vii°⁶ 作为经过和弦连接 I 与 I⁶ 实现声部交换。",
        },
        {
          id: "w7-a1", type: "aural", badge: "🎧 I–V⁶–I vs. I–V–I 听辨",
          prompt: "试听下方三和弦连接，倾听低音声部的线条特征并识别该进行：",
          play: () => playChordsSeq([[48, 60, 64, 67], [47, 55, 62, 67], [48, 60, 64, 67]], 900),
          options: ["I – V⁶ – I（低音 ^1–^7–^1 辅助扩展）", "I – V – I（低音 ^1–^5–^1 五度跳进）", "I – vii°⁶ – I⁶（低音级进上行）", "I – IV – I（变格辅助）"],
          ans: 0,
          exp: "低音从 C3 向下半音移至 B2 再回到 C3，轻盈地扩展了主功能，即 I – V⁶ – I。",
        },
      ],
    },

    ch8: {
      subtitle: "V⁶₅、V⁴₃、V⁴₂ 的低音解决路径与导七和弦（viiø⁷ / vii°⁷）",
      tasks: [
        {
          id: "w8-b1", type: "builder", badge: "⌨ V⁷ 转位解决路径配对",
          prompt: "将三种转位属七和弦与它们的标准解决目标和弦精准配对：",
          blanks: [
            { label: "V⁶₅（导音 ^7 在低音）解决至", options: ["I（原位）", "I⁶（第一转位）", "vi", "IV"], ans: "I（原位）" },
            { label: "V⁴₂（七音 ^4 在低音）必然解决至", options: ["I⁶（第一转位，低音 ^4→^3）", "I（原位）", "V", "ii⁶"], ans: "I⁶（第一转位，低音 ^4→^3）" },
            { label: "V⁴₃（五音 ^2 在低音）常作经过和弦连接", options: ["I 与 I⁶（^1–^2–^3 或 ^3–^2–^1）", "IV 与 V", "vi 与 ii", "V 与 vi"], ans: "I 与 I⁶（^1–^2–^3 或 ^3–^2–^1）" },
          ],
          exp: "V⁶₅ 低音 ^7 上行至 ^1（I）；V⁴₂ 低音七音 ^4 必须下行至 ^3（I⁶）；V⁴₃ 低音 ^2 级进连接 I 与 I⁶。",
        },
        {
          id: "w8-p1", type: "progression", badge: "🎼 转位属七扩展进行",
          prompt: "试听下方 C 大调主功能扩展进行（低音：C → D → E → F → E），填入两个转位属七和弦：",
          chords: [[48, 55, 64, 72], [50, 55, 65, 71], [52, 55, 64, 72], [53, 55, 62, 71], [52, 55, 60, 72]],
          labels: ["1", "2", "3", "4", "5"],
          given: ["I", null, "I⁶", null, "I⁶"],
          answers: ["V⁴₃", "V⁴₂"],
          palette: ["V⁶₅", "V⁴₃", "V⁴₂", "V⁷", "vii°⁷", "I"],
          exp: "第 2 和弦低音 D（^2）为经过性 V⁴₃；第 4 和弦低音 F（^4）作为七音上辅助并下行至 E（I⁶），为典型 V⁴₂。",
        },
        {
          id: "w8-kb1", type: "keyboard", badge: "🎹 减导七和弦构筑",
          prompt: "在 <strong>c 小调</strong> 中构筑原位<strong>导减七和弦（vii°⁷）</strong>：B3–D4–F4–A♭4。",
          startMidi: 58, endMidi: 74, preferFlat: true, exactMidi: true,
          targetMidis: [59, 62, 65, 68],
          hint: "c 小调导音为 B♮，上叠小三度 D、减五度 F、减七度 A♭。",
          exp: "vii°⁷ 包含两对三全音（B–F 与 D–A♭），在大、小调中都具有极强的向心解决力。",
        },
        {
          id: "w8-au1", type: "audit", badge: "🔍 V⁴₂ 解决排错",
          prompt: "试听下方 F 大调进行，点击存在<strong>V⁴₂ 低音七音解决错误</strong>的和弦：",
          columns: [
            { notes: [53, 60, 65, 69], label: "和弦 1", sub: "I" },
            { notes: [58, 60, 64, 67], label: "和弦 2", sub: "V⁴₂ (低音B♭)" },
            { notes: [53, 60, 65, 69], label: "和弦 3", sub: "I (低音F!)" },
          ],
          play: () => playChordsSeq([[53, 60, 65, 69], [58, 60, 64, 67], [53, 60, 65, 69]], 950),
          targetCol: 2,
          ruleOptions: ["V⁴₂ 低音七音 B♭ 未级进下行至 A（I⁶），违规跳至原位 I", "声部间距过宽", "省略了属和弦根音", "平行五度"],
          ansRule: 0,
          exp: "V⁴₂ 的低音即为属七音 ^4（B♭），必须向下半音级进解决至 ^3（A），因此后接和弦必为 I⁶。",
        },
      ],
    },

    ch9: {
      subtitle: "属前功能（PD：IV, ii, ii⁶）与 T → PD → D → T 标准乐句模型",
      tasks: [
        {
          id: "w9-p1", type: "progression", badge: "🎼 乐句模型（T–PD–D–T）",
          prompt: "试听下方 C 大调完整乐句模型（低音 C → F → G → C），在强属前位置填入最经典的 <strong>ii⁶</strong> 与终止进行：",
          chords: [[48, 55, 64, 72], [53, 57, 62, 74], [43, 55, 62, 71], [48, 55, 64, 72]],
          labels: ["T", "PD", "D", "T"],
          given: ["I", null, null, "I"],
          answers: ["ii⁶", "V"],
          palette: ["ii⁶", "IV", "V", "V⁷", "vi", "I⁶"],
          exp: "I – ii⁶ – V – I 是古典乐句模型的黄金模板：ii⁶ 低音为 ^4（F），既具 ^4→^5 低音强进行，又与 V 形成根音下行五度动力。",
        },
        {
          id: "w9-au1", type: "audit", badge: "🔍 IV → V 平行五八度排错",
          prompt: "在原位 IV → V（低音相邻上行 ^4→^5）中极易出现平行五八度！试听并找出下方违规到达的和弦：",
          columns: [
            { notes: [48, 55, 64, 72], label: "和弦 1", sub: "I" },
            { notes: [41, 53, 57, 60], label: "和弦 2", sub: "IV (F-F-A-C)" },
            { notes: [43, 55, 59, 62], label: "和弦 3", sub: "V (G-G-B-D!)" },
            { notes: [48, 55, 64, 72], label: "和弦 4", sub: "I" },
          ],
          play: () => playChordsSeq([[48, 55, 64, 72], [41, 53, 57, 60], [43, 55, 59, 62], [48, 55, 64, 72]], 900),
          targetCol: 2,
          ruleOptions: ["IV→V 全部上方三声部随低音同向上行，引发平行八度与平行五度", "导音重复", "七音未解决", "低音超域"],
          ansRule: 0,
          exp: "原位 IV→V（或 ii→V）相邻根音上行时，上方三声部必须与低音<strong>反向</strong>下行至 V 的最近和弦音，方能避免平行五八度。",
        },
        {
          id: "w9-b1", type: "builder", badge: "⌨ 属前功能强弱排序与小调形态",
          prompt: "完成下列属前功能（Pre-Dominant）核心理论填空：",
          blanks: [
            { label: "小调中 ii 级三和弦的自然性质与首选转位", options: ["ii°⁶（减三和弦第一转位）", "原位 II", "原位 ii°", "ii⁺"], ans: "ii°⁶（减三和弦第一转位）" },
            { label: "扩展属前功能的典型渐强顺序", options: ["IV → ii⁶（低音保持 ^4，上方声部 5–6 技法）", "V → IV", "I → iii", "vii° → IV"], ans: "IV → ii⁶（低音保持 ^4，上方声部 5–6 技法）" },
            { label: "乐句模型（Phrase Model）的标准功能骨架", options: ["T → PD → D → T", "D → PD → T", "PD → T → D", "T → D → PD"], ans: "T → PD → D → T" },
          ],
          exp: "小调 ii° 通常用第一转位 ii°⁶（重复低音 ^4）规避原位减五度；IV→ii⁶ 借 5–6 技法自然增强属前推力。",
        },
        {
          id: "w9-kb1", type: "keyboard", badge: "🎹 小调 ii°⁶ 构筑",
          prompt: "在 <strong>a 小调</strong> 中构筑 <strong>ii°⁶</strong> 的全部构成音（低音为 ^4 = D4，另含 F4、B4）。",
          startMidi: 60, endMidi: 76, preferFlat: false, exactMidi: true,
          targetMidis: [62, 65, 71],
          hint: "a 小调 ii° = B–D–F，第一转位以 D 为低音。",
          exp: "D4–F4–B4 在 a 小调中作为 ii°⁶ 强烈推向 E 属和弦（V），构成小调乐句的核心属前支柱。",
        },
      ],
    },

    ch10: {
      subtitle: "强拍装饰音（倚音、延留音 9-8/7-6/4-3/2-3、强拍经过/辅助音）与半音装饰音",
      tasks: [
        {
          id: "w10-b1", type: "builder", badge: "⌨ 延留音数字命名",
          prompt: "在四部和声中，根据延留音与低音（或上方声部）的音程变化写出准确数字记号：",
          blanks: [
            { label: "低音停留在上方延留音之下，强拍九度解决至八度", options: ["9–8 延留音", "4–3 延留音", "7–6 延留音", "2–3 延留音"], ans: "9–8 延留音" },
            { label: "低音声部自身延留并下行解决，与上方声部由二度扩至三度", options: ["2–3 低音延留音", "4–3 延留音", "9–8 延留音", "7–6 延留音"], ans: "2–3 低音延留音" },
            { label: "强拍跳进进入、级进解决的富有表现力外音", options: ["倚音（Appoggiatura, APP）", "经过音（PT）", "逸音（ET）", "持续音（PED）"], ans: "倚音（Appoggiatura, APP）" },
          ],
          exp: "上方声部延留记作 9–8、7–6、4–3（数字递减）；低音延留记作 2–3（数字递增）；跳入级出的强拍外音即倚音。",
        },
        {
          id: "w10-au1", type: "audit", badge: "🔍 强拍倚音定位",
          prompt: "试听下方 C 大调终止乐句，在最后一小节主和弦强拍处出现了一个情感饱满的<strong>强拍倚音（A5→G5）</strong>，请点击该强拍所在列：",
          columns: [
            { notes: [48, 64, 72], label: "拍 1", sub: "I (C5)" },
            { notes: [43, 62, 71], label: "拍 2", sub: "V (B4)" },
            { notes: [48, 64, 81], label: "拍 3", sub: "I + A5!" },
            { notes: [48, 64, 79], label: "拍 4", sub: "I (G5)" },
          ],
          play: () => playChordsSeq([[48, 64, 72], [43, 62, 71], [48, 64, 81], [48, 64, 79]], 720),
          targetCol: 2,
          ruleOptions: ["强拍倚音（APP：由 B4 跳入 A5，再级进下行解决至和弦音 G5）", "弱拍先现音（ANT）", "低音持续音（PED）", "和弦音转位"],
          ansRule: 0,
          exp: "女高音从 B4 向上大跳至强拍不协和音 A5，随后温柔级进下行至主和弦五音 G5，是古典抒情慢板最经典的倚音。",
        },
        {
          id: "w10-kb1", type: "keyboard", badge: "🎹 半音下辅助音构筑",
          prompt: "在 C 大调主和弦中，为五音 <strong>G4（67）</strong> 配上半音下辅助音 <strong>F♯4（66）</strong>，请在键盘上同时点亮这两个音。",
          startMidi: 60, endMidi: 74, preferFlat: false, exactMidi: true,
          targetMidis: [66, 67],
          hint: "半音下辅助音位于核心和弦音下方一个小二度（1 个半音）。",
          exp: "G4–F♯4–G4 借半音下辅助音赋予主和弦五音短暂的“导音化”微张力，却不改变底层和声功能。",
        },
        {
          id: "w10-a1", type: "aural", badge: "🎧 强拍倚音 vs. 延留音",
          prompt: "试听下方小调乐句，感受高音由下方大跳而上并在强拍制造尖锐不协和随后级进下行，识别此装饰音：",
          play: () => playChordsSeq([[45, 57, 64, 69], [40, 56, 62, 71], [45, 57, 64, 77], [45, 57, 64, 76]], 780),
          options: ["强拍倚音（APP，跳进至 ♭^6 F5 后半音下行至 ^5 E5）", "经过音（PT）", "先现音（ANT）", "2–3 低音延留音"],
          ans: 0,
          exp: "a 小调中由 B4 跳至强拍 F5（♭^6）再半音叹息下行至 E5，是巴赫与莫扎特标志性的“叹息倚音”。",
        },
      ],
    },

    ch11: {
      subtitle: "四大四六和弦（终止、经过、辅助、琶音）与变格进行（I–IV–I）",
      tasks: [
        {
          id: "w11-b1", type: "builder", badge: "⌨ 四大四六和弦功能鉴别",
          prompt: "根据语境与低音运动，精确区分四种四六和弦：",
          blanks: [
            { label: "强拍位于属低音 ^5 上，6→5、4→3 下行解决至 V", options: ["终止四六和弦（Cad⁶₄ / V⁶⁻⁵₄⁻₃）", "经过四六和弦（P⁶₄）", "辅助四六和弦（Ped⁶₄）", "琶音四六和弦（Arp⁶₄）"], ans: "终止四六和弦（Cad⁶₄ / V⁶⁻⁵₄⁻₃）" },
            { label: "弱拍低音级进 ^1–^2–^3 连接 I 与 I⁶ 的 V⁶₄", options: ["经过四六和弦（P⁶₄）", "终止四六和弦（Cad⁶₄）", "辅助四六和弦（Ped⁶₄）", "琶音四六和弦（Arp⁶₄）"], ans: "经过四六和弦（P⁶₄）" },
            { label: "低音保持 ^1 不动，上方 ^3–^4–^3 与 ^5–^6–^5 形成 I–IV⁶₄–I", options: ["辅助/持续低音四六和弦（Ped⁶₄）", "终止四六和弦（Cad⁶₄）", "经过四六和弦（P⁶₄）", "变格终止"], ans: "辅助/持续低音四六和弦（Ped⁶₄）" },
          ],
          exp: "莱茨强调：终止四六和弦本质是属功能的双装饰音延迟（属和弦而非主和弦），必须重复低音 ^5。",
        },
        {
          id: "w11-p1", type: "progression", badge: "🎼 终止四六完全进行",
          prompt: "试听下方经典的 C 大调终止进行，填入缺失的属前与终止四六标记：",
          chords: [[48, 55, 64, 72], [53, 57, 62, 74], [43, 55, 64, 72], [43, 55, 62, 71], [48, 55, 64, 72]],
          labels: ["1", "2", "3", "4", "5"],
          given: ["I", null, null, "V", "I"],
          answers: ["ii⁶", "Cad⁶₄"],
          palette: ["ii⁶", "Cad⁶₄", "P⁶₄", "Ped⁶₄", "IV", "V⁷"],
          exp: "I – ii⁶ – Cad⁶₄ – V – I：第 3 和弦在低音 G 上叠置 E 与 C（6–4），随后同步级进下行至 D 与 B（5–3），构成古典音乐最具仪式感的终止。",
        },
        {
          id: "w11-au1", type: "audit", badge: "🔍 终止四六解决排错",
          prompt: "试听下方终止四六进行，点击存在<strong>四度音 C 未下行解决至导音 B</strong> 的违规和弦：",
          columns: [
            { notes: [53, 57, 62, 69], label: "和弦 1", sub: "ii⁶" },
            { notes: [43, 55, 64, 72], label: "和弦 2", sub: "Cad⁶₄" },
            { notes: [43, 55, 62, 74], label: "和弦 3", sub: "V (缺导音B!)" },
            { notes: [48, 55, 64, 72], label: "和弦 4", sub: "I" },
          ],
          play: () => playChordsSeq([[53, 57, 62, 69], [43, 55, 64, 72], [43, 55, 62, 74], [48, 55, 64, 72]], 950),
          targetCol: 2,
          ruleOptions: ["Cad⁶₄ 的四度音 C5 违规上行至 D5，破坏 4→3 解决且丢失属和弦导音 B", "重复了低音 G", "低音跳进错误", "平行八度"],
          ansRule: 0,
          exp: "终止四六和弦的 6（E）必须下行至 5（D），4（C）必须下行至 3（B），绝不可将四度音上行逃逸。",
        },
        {
          id: "w11-a1", type: "aural", badge: "🎧 经过四六 vs. 辅助四六听辨",
          prompt: "试听下方主功能扩展片段，倾听低音是保持不动还是级进穿过，判断所用四六和弦类型：",
          play: () => playChordsSeq([[48, 55, 64, 72], [48, 57, 65, 72], [48, 55, 64, 72]], 920),
          options: ["辅助四六和弦（I – IV⁶₄ – I，低音持续 ^1）", "经过四六和弦（I – V⁶₄ – I⁶，低音级进）", "终止四六和弦（Cad⁶₄ – V）", "琶音四六和弦"],
          ans: 0,
          exp: "低音 C3 稳固不动，上方声部 E→F→E 与 G→A→G 温柔起伏，这是变格色彩浓厚的辅助/持续低音四六和弦（Ped⁶₄）。",
        },
      ],
    },

    ch12: {
      subtitle: "属前七和弦（ii⁷ / ii⁶₅ / IV⁷）与嵌入式乐句模型",
      tasks: [
        {
          id: "w12-kb1", type: "keyboard", badge: "🎹 ii⁶₅ 构筑与七音预备",
          prompt: "在 <strong>C 大调</strong> 中构筑最强属前七和弦 <strong>ii⁶₅（低音 F3，上方 A3、C4、D4）</strong>，注意七音 C4 可由主和弦保持预备！",
          startMidi: 53, endMidi: 72, preferFlat: false, exactMidi: true,
          targetMidis: [53, 57, 60, 62],
          hint: "C 大调 ii⁷ = D–F–A–C；第一转位 ii⁶₅ 低音为 F3，含 F3、A3、C4、D4。",
          exp: "ii⁶₅ 兼具 ^4 低音、根音下行五度推力以及可与主和弦同音保持预备的七音 C（^1），是古典终止前最常用的属前和弦。",
        },
        {
          id: "w12-p1", type: "progression", badge: "🎼 ii⁶₅ → Cad⁶₄ → V⁷ → I",
          prompt: "试听下方饱满的古典终止进行，填入缺失的属前七和弦与属七和弦：",
          chords: [[48, 55, 64, 72], [53, 57, 62, 72], [43, 55, 64, 72], [43, 53, 62, 71], [48, 52, 60, 72]],
          labels: ["1", "2", "3", "4", "5"],
          given: ["I", null, "Cad⁶₄", null, "I"],
          answers: ["ii⁶₅", "V⁷"],
          palette: ["ii⁶₅", "iiø⁶₅", "IV⁷", "V⁷", "V", "vi"],
          exp: "I – ii⁶₅ – Cad⁶₄ – V⁷ – I 中，ii⁶₅ 的七音 C5 在 Cad⁶₄ 中被延留悬置，直至 V⁷ 才下行解决至 B4，丝滑无比。",
        },
        {
          id: "w12-b1", type: "builder", badge: "⌨ 嵌入式乐句模型与属前七",
          prompt: "回答下列关于属前七和弦与嵌入式乐句模型（Embedded Phrase Model）的核心要点：",
          blanks: [
            { label: "小调中 iiø⁶₅ 的七音（^1）向 V 解决的方向", options: ["级进下行半音至导音 ^7", "上行至 ^2", "跳进至 ^5", "保持不动"], ans: "级进下行半音至导音 ^7" },
            { label: "在 I – (ii⁶–V⁴₃) – I⁶ 的主功能内部嵌套小型 T–PD–D–T 称为", options: ["嵌入式乐句模型（EPM）", "阻碍终止", "变格扩充", "模进"], ans: "嵌入式乐句模型（EPM）" },
            { label: "IV⁷ 直接进行至原位 V 时最需防范", options: ["平行五度（^4–^1 到 ^5–^2）", "增二度跳进", "导音重复", "低音交叉"], ans: "平行五度（^4–^1 到 ^5–^2）" },
          ],
          exp: "ii⁶₅ 七音（^1）可直接下行解决至 V 的导音 ^7，或先停留在 Cad⁶₄ 中延迟解决；IV⁷→V 需经 Cad⁶₄ 或转为 ii⁶₅ 规避平行五度。",
        },
        {
          id: "w12-a1", type: "aural", badge: "🎧 大调 ii⁶₅ vs. 小调 iiø⁶₅",
          prompt: "试听下方属前七和弦向终止四六与属和弦的推进，听辨它属于大调 ii⁶₅ 还是小调 iiø⁶₅：",
          play: () => playChordsSeq([[48, 55, 63, 72], [53, 56, 62, 72], [43, 55, 63, 72], [43, 55, 62, 71], [48, 55, 63, 72]], 880),
          options: ["小调半减属前七和弦（iiø⁶₅）", "大调小七属前和弦（ii⁶₅）", "属七和弦（V⁷）", "大七和弦（IV⁷）"],
          ans: 0,
          exp: "c 小调中的 F–A♭–D–C（iiø⁶₅）带有鲜明的半减七忧郁张力，推向小调终止四六与 V。",
        },
      ],
    },

    ch13: {
      subtitle: "下中和弦（vi / VI）、阻碍进行（V→vi）与级进下行低音（^1–^7–^6–^5）",
      tasks: [
        {
          id: "w13-p1", type: "progression", badge: "🎼 阻碍终止（Deceptive Cadence）",
          prompt: "试听下方 C 大调乐句，第 4 和弦没有如期落回主和弦，而是制造了经典的意外转折，请填入缺失和弦：",
          chords: [[48, 55, 64, 72], [53, 57, 62, 74], [43, 53, 62, 71], [45, 52, 60, 72]],
          labels: ["1", "2", "3", "4"],
          given: ["I", "ii⁶", null, null],
          answers: ["V⁷", "vi"],
          palette: ["V⁷", "V", "vi", "I", "IV", "iii"],
          exp: "V⁷ → vi 构成阻碍进行/阻碍终止：低音 ^5→^6 上行，导音 ^7→^1 上行，七音 ^4→^3 与五音 ^2→^3 下行，导致 vi 必然重复三音（C）！",
        },
        {
          id: "w13-au1", type: "audit", badge: "🔍 V→vi 重复音排错",
          prompt: "在原位 V → vi 进行中，若将 vi 强行按常规重复根音 A，会导致平行五八度或增二度！请点击下方存在违规的解决和弦：",
          columns: [
            { notes: [43, 55, 62, 71], label: "和弦 1", sub: "V (G-G-D-B)" },
            { notes: [45, 57, 64, 72], label: "和弦 2", sub: "vi (A-A-E-C!)" },
          ],
          play: () => playChordsSeq([[43, 55, 62, 71], [45, 57, 64, 72]], 1000),
          targetCol: 1,
          ruleOptions: ["V→vi 未重复三音 C，酿成低/男高平行八度（G→A）与男高/女中平行五度（G/D→A/E）", "女高音导音未解决", "缺少三音", "声部交叉"],
          ansRule: 0,
          exp: "V→vi（及小调 V→VI）中，为避免平行五八度与增二度，除导音外其余上方声部须与低音反向落向三音，故阻碍进行中的 vi/VI 必须重复三音！",
        },
        {
          id: "w13-b1", type: "builder", badge: "⌨ 下中和弦三大功能角色",
          prompt: "匹配下中和弦（vi / VI）在不同语境下的结构功能：",
          blanks: [
            { label: "I – vi – IV – V 中 vi 充当", options: ["主功能延伸并过渡至属前（T→PD 桥梁）", "纯属功能", "变格终止", "副属和弦"], ans: "主功能延伸并过渡至属前（T→PD 桥梁）" },
            { label: "V → vi 阻碍进行中 vi 的标准重复音", options: ["三音（^1，主音）", "根音（^6）", "五音（^3）", "七音"], ans: "三音（^1，主音）" },
            { label: "帕赫贝尔卡农级进下行低音框架 ^1–^7–^6–^5 常配和弦", options: ["I – V⁶ – vi – iii（或 I⁶）", "I – IV – V – I", "I – ii – V – I", "I – vi – ii – V"], ans: "I – V⁶ – vi – iii（或 I⁶）" },
          ],
          exp: "vi 与 I 共享两个音（^1, ^3），既可延伸主功能（I–vi–ii⁶–V），又可在阻碍终止中替代 I（且必重复三音 ^1）。",
        },
        {
          id: "w13-a1", type: "aural", badge: "🎧 正格 vs. 阻碍终止听辨",
          prompt: "试听下方小调终止片段，听辨最后一拍是落回稳定主和弦还是转向明亮意外的阻碍和弦：",
          play: () => playChordsSeq([[45, 57, 64, 72], [50, 57, 65, 71], [40, 56, 62, 71], [41, 57, 60, 72]], 900),
          options: ["小调阻碍终止（V⁷ → VI，色彩骤然转明）", "小调完全正格终止（V⁷ → i）", "半终止（ii°⁶ → V）", "变格终止（iv → i）"],
          ans: 0,
          exp: "a 小调中 V⁷ 意外解决至大三和弦 VI（F–A–C–C），由阴郁骤然转向宏大明亮，是浪漫派最钟爱的阻碍终止。",
        },
      ],
    },

    ch14: {
      subtitle: "中和弦（iii / III）、小调自然七级（VII）与后联属和弦（Back-Relating V）",
      tasks: [
        {
          id: "w14-p1", type: "progression", badge: "🎼 小调 III 与 VII 的关系大调倾向",
          prompt: "试听下方 a 小调经典进行（i – VII – III – V – i，低音 A→G→C→E→A），填入缺失罗马数字：",
          chords: [[45, 57, 64, 72], [43, 55, 62, 71], [48, 55, 64, 72], [40, 56, 64, 71], [45, 57, 64, 69]],
          labels: ["1", "2", "3", "4", "5"],
          given: ["i", null, null, "V", "i"],
          answers: ["VII", "III"],
          palette: ["VII", "III", "vii°", "VI", "iv", "ii°⁶"],
          exp: "小调中自然下主音和弦 VII（G 大三）像关系大调的属和弦一样自然推向 III（C 大三），随后经 V 返回主调 i。",
        },
        {
          id: "w14-b1", type: "builder", badge: "⌨ 中和弦与后联属和弦辨析",
          prompt: "准确区分中和弦（iii / III）与后联属和弦（Back-Relating Dominant）：",
          blanks: [
            { label: "小调中 VII → III 的听觉效果宛如", options: ["关系大调的 V → I", "同主音大调的 IV → I", "阻碍终止", "拿波里进行"], ans: "关系大调的 V → I" },
            { label: "大调下行线条 I – iii – IV 中，iii 的主要作用是", options: ["以导音 ^7 经由高音 ^1–^7–^6 平滑过渡（避免直接 I→IV）", "充当强属和弦", "替代终止四六", "制造增六度"], ans: "以导音 ^7 经由高音 ^1–^7–^6 平滑过渡（避免直接 I→IV）" },
            { label: "「后联属和弦」是指前句半终止的 V 与后句起首和弦之间", options: ["在结构上向后归属前句的属终点，并不直接解决到后句开头的非主和弦", "必须解决到 I⁶", "必须转为 V⁷", "构成平行五度"], ans: "在结构上向后归属前句的属终点，并不直接解决到后句开头的非主和弦" },
          ],
          exp: "理解后联属和弦能避免在跨乐句分界线（如半终止 V || IV 或 V || ii⁶）处误判为“属→属前逆向进行”。",
        },
        {
          id: "w14-kb1", type: "keyboard", badge: "🎹 小调自然 VII 构筑",
          prompt: "在 <strong>d 小调</strong> 中，导三和弦为 C♯–E–G（vii°），而自然下主音三和弦 <strong>VII</strong> 以自然 ^7 为根音。请在键盘上构筑 d 小调的 <strong>VII（C–E–G）</strong>。",
          startMidi: 60, endMidi: 76, preferFlat: true, exactMidi: false,
          targetPcs: [0, 4, 7],
          hint: "d 小调自然第 7 音为 C♮，其大三和弦 C–E–G 直接指向关系大调主和弦 F（III）。",
          exp: "d 小调的 VII（C 大三）指向 III（F 大三），是巴洛克与浪漫派小调中常见的明亮侧翼扩展。",
        },
        {
          id: "w14-a1", type: "aural", badge: "🎧 大调 I–iii–IV 抒情线条",
          prompt: "试听下方进行，注意女高音从主音级进下行经过 ^7 再落至 ^6，识别此中和弦进行：",
          play: () => playChordsSeq([[48, 55, 64, 72], [52, 55, 64, 71], [53, 57, 60, 69], [43, 55, 62, 71], [48, 55, 64, 72]], 880),
          options: ["I – iii – IV – V – I（中和弦承接高音 ^1–^7–^6）", "I – V – vi – IV – I", "I – ii⁶ – Cad⁶₄ – V – I", "i – VII – III – V – i"],
          ans: 0,
          exp: "大调 iii 和弦温和地托住高音下行经过的导音 ^7（B4），再柔顺落向 IV 和弦的 ^6（A4）。",
        },
      ],
    },

    ch15: {
      subtitle: "完全/不完全正格终止（PAC/IAC）、半终止与平行/对比乐段（Period）",
      tasks: [
        {
          id: "w15-b1", type: "builder", badge: "⌨ 终止式与乐段类型诊断",
          prompt: "根据前后乐句终止强度与旋律材料关系，判断乐段结构：",
          blanks: [
            { label: "原位 V→I 且高音落于 ^1 的最强终止", options: ["完全正格终止（PAC）", "不完全正格终止（IAC）", "半终止（HC）", "阻碍终止（DC）"], ans: "完全正格终止（PAC）" },
            { label: "前句 4 小节停于 HC，后句 4 小节以相同开头旋律收于 PAC", options: ["平行乐段（Parallel Period）", "对比乐段（Contrasting Period）", "句式（Sentence）", "独立单乐句"], ans: "平行乐段（Parallel Period）" },
            { label: "前句收于弱终止（IAC）且后句以全新对比动机收于 PAC", options: ["对比乐段（Contrasting Period）", "平行乐段（Parallel Period）", "变奏曲", "三部曲式"], ans: "对比乐段（Contrasting Period）" },
          ],
          exp: "乐段（Period）的核心是“问—答”式终止强弱递进（前句弱 HC/IAC → 后句强 PAC）；前两小节旋律同源即平行乐段，异源即对比乐段。",
        },
        {
          id: "w15-p1", type: "progression", badge: "🎼 平行乐段双句终止骨架",
          prompt: "试听下方简化版 4 步乐段骨架（前句收于半终止，后句收于完全正格终止），补全两处终止和弦：",
          chords: [[48, 55, 64, 72], [43, 55, 62, 71], [48, 55, 64, 72], [43, 53, 62, 71], [48, 52, 64, 72]],
          labels: ["前句起", "前句止", "后句起", "属七", "后句止"],
          given: ["I", null, "I", "V⁷", null],
          answers: ["V", "I"],
          palette: ["I", "I⁶", "V", "V⁶", "vi", "IV"],
          exp: "前句以原位 V（HC）开放设问，后句经原位 V⁷ 收于高音落 ^1 的原位 I（PAC），构成标准闭合乐段。",
        },
        {
          id: "w15-au1", type: "audit", badge: "🔍 PAC vs. IAC 识别",
          prompt: "下方是一段正格终止，请观察并试听最后一和弦高音（落于 E5 = ^3 而非 C5 = ^1），点击确定它是<strong>不完全正格终止（IAC）</strong>的落点和弦：",
          columns: [
            { notes: [48, 55, 64, 72], label: "和弦 1", sub: "I" },
            { notes: [53, 57, 62, 74], label: "和弦 2", sub: "ii⁶" },
            { notes: [43, 53, 62, 71], label: "和弦 3", sub: "V⁷" },
            { notes: [48, 55, 60, 76], label: "和弦 4", sub: "I (高音E5)" },
          ],
          play: () => playChordsSeq([[48, 55, 64, 72], [53, 57, 62, 74], [43, 53, 62, 71], [48, 55, 60, 76]], 900),
          targetCol: 3,
          ruleOptions: ["高音落于 ^3（E5）而非 ^1（C5），属不完全正格终止（IAC）", "属于半终止（HC）", "属于阻碍终止（DC）", "属于完全正格终止（PAC）"],
          ansRule: 0,
          exp: "完全正格终止（PAC）必须同时满足三条件：原位 V(⁷)、原位 I、最高声部落于主音 ^1。高音落 ^3 或 ^5 即降格为 IAC。",
        },
        {
          id: "w15-a1", type: "aural", badge: "🎧 终止式听辨（PAC vs. HC）",
          prompt: "试听下方 4 和弦乐句结尾，判断它带来的是悬而未决的“逗号”还是彻底完结的“句号”：",
          play: () => playChordsSeq([[48, 55, 64, 72], [53, 57, 60, 69], [50, 57, 65, 74], [43, 55, 62, 71]], 850),
          options: ["半终止（HC，停于属和弦 V，期待下文）", "完全正格终止（PAC）", "阻碍终止（DC）", "变格终止（PC）"],
          ans: 0,
          exp: "乐句经 I – IV – ii 停驻在开放的属和弦 V 上，形成强烈的问答期待感，是典型的半终止。",
        },
      ],
    },

    ch16: {
      subtitle: "句式结构（1+1+2 Sentence）、复乐段（Double Period）与不对称乐段",
      tasks: [
        {
          id: "w16-b1", type: "builder", badge: "⌨ 句式（Sentence）结构解剖",
          prompt: "拆解贝多芬 Op. 2 No. 1 等古典名作中标准的 8 小节<strong>句式（Sentence）</strong>结构：",
          blanks: [
            { label: "小节 1–2（原样陈述基本乐思 b.i.）", options: ["呈示段前半（Basic Idea）", "展开尾声", "对比中段", "后句"], ans: "呈示段前半（Basic Idea）" },
            { label: "小节 3–4（常以属和声答复或模进重复 b.i.）", options: ["基本乐思重复（构成 2+2 呈示段）", "终止段", "插部", "再现部"], ans: "基本乐思重复（构成 2+2 呈示段）" },
            { label: "小节 5–8（分裂缩减 1+1 + 和声加速 + 终止）", options: ["继续段（Continuation，含 Fragmentation + Cadence）", "重复呈示段", "连接部", "引子"], ans: "继续段（Continuation，含 Fragmentation + Cadence）" },
          ],
          exp: "古典句式呈现黄金比例 2+2+4（呈示 2+2，继续段经分裂 1+1 与和声节奏加速推向第 8 小节终止）。",
        },
        {
          id: "w16-b2", type: "builder", badge: "⌨ 复乐段与不对称乐段",
          prompt: "辨识以下两类扩展型曲式结构：",
          blanks: [
            { label: "4 个乐句共 16 小节，终止序列为 IAC – HC || IAC – PAC", options: ["复乐段（Double Period）", "单一句式（Sentence）", "三乐句不对称乐段", "回旋曲"], ans: "复乐段（Double Period）" },
            { label: "3 个乐句（如 4+4+4）形成“前+前+后”或“前+后+后”", options: ["三乐句不对称乐段（Three-Phrase Period）", "标准平行乐段", "复乐段", "奏鸣曲"], ans: "三乐句不对称乐段（Three-Phrase Period）" },
          ],
          exp: "复乐段由 4 乐句构成大尺度前段（第 2 句止于 HC）与大尺度后段（第 4 句止于 PAC）；3 乐句则为不对称乐段。",
        },
        {
          id: "w16-a1", type: "aural", badge: "🎧 句式加速分裂听辨",
          prompt: "试听下方模仿古典句式（Sentence）的旋律节奏加速（长乐思 → 重复 → 缩短分裂冲向终止），感受其结构特征：",
          play: () => playMelody([60, 64, 67, 72, 62, 65, 67, 71, 72, 74, 71, 72, 69, 71, 72], 290),
          options: ["呈示（2+2）→ 分裂加速（1+1）→ 冲向终止的句式（Sentence）", "前后对称的对比乐段", "无终止模进", "12 音序列"],
          ans: 0,
          exp: "先以主和弦琶音陈述基本乐思，再以属和弦作答，后半段动机缩短分裂并加速推向主音，直观呈现句式张力。",
        },
        {
          id: "w16-kb1", type: "keyboard", badge: "🎹 呈示段主→属应答和弦",
          prompt: "在 C 大调句式的呈示段中，第 1–2 小节建立主和弦，第 3–4 小节常以 <strong>V⁷</strong> 作和声应答。请在键盘上构筑 <strong>G⁷（G3–B3–D4–F4）</strong>。",
          startMidi: 55, endMidi: 72, preferFlat: false, exactMidi: true,
          targetMidis: [55, 59, 62, 65],
          hint: "呈示段经典和声配对：I（第 1–2 小节）→ V⁷（第 3–4 小节）。",
          exp: "主→属对偶（Statement–Response）是古典句式呈示段最具辨识度的调性锚定方式。",
        },
      ],
    },

    mi: {
      subtitle: "动机发展技法（移位、倒影、逆行、扩张、紧缩、节奏变形）与潜藏重复",
      tasks: [
        {
          id: "wmi-b1", type: "builder", badge: "⌨ 动机变形技法辨识",
          prompt: "假设原动机为上行音型 <code>C4 – D4 – F4</code>（+2, +3 半音），识别下列变体所用动机发展技法：",
          blanks: [
            { label: "D4 – E4 – G4（整体上移二度）", options: ["调内移位/模进（Transposition / Sequence）", "倒影（Inversion）", "逆行（Retrograde）", "时值扩张"], ans: "调内移位/模进（Transposition / Sequence）" },
            { label: "C5 – B♭4 – G4（上行翻转为下行）", options: ["倒影（Inversion）", "逆行（Retrograde）", "分裂（Fragmentation）", "减值"], ans: "倒影（Inversion）" },
            { label: "F4 – D4 – C4（由尾向首倒读）", options: ["逆行（Retrograde）", "倒影（Inversion）", "紧缩（Diminution）", "扩张"], ans: "逆行（Retrograde）" },
            { label: "所有音符时值加倍（八分→四分）", options: ["时值扩张（Augmentation）", "时值紧缩（Diminution）", "倒影", "切分"], ans: "时值扩张（Augmentation）" },
          ],
          exp: "移位、倒影、逆行、扩张与紧缩构成跨时代的动机发展核心工具箱，从巴赫赋格贯通至贝多芬奏鸣曲。",
        },
        {
          id: "wmi-kb1", type: "keyboard", badge: "🎹 音高倒影动手构建",
          prompt: "原动机以 <strong>G4（67）</strong> 为轴心向上走半音与大三度：<code>G4 → G♯4 → C5</code>（+1, +4）。请在键盘上点亮以 G4 为轴心的<strong>严格倒影</strong>三音：<code>G4 → F♯4 → D4</code>（-1, -4）。",
          startMidi: 60, endMidi: 76, preferFlat: false, exactMidi: true,
          targetMidis: [62, 66, 67],
          hint: "G4(67) 向下 1 半音 = F♯4(66)，再向下 4 半音 = D4(62)。",
          exp: "精准镜像翻转每个音程方向，即得到严格音高倒影 D4–F♯4–G4。",
        },
        {
          id: "wmi-a1", type: "aural", badge: "🎧 动机时值紧缩听辨",
          prompt: "试听下方乐思：同一四音动机先以稳重速度陈述，随后速度加倍密集推进，识别这种发展手法：",
          play: () => {
            if (!window.MusicAudio) return;
            window.MusicAudio.stopAll();
            const seq = [[67, 0], [67, 500], [67, 1000], [63, 1500], [65, 2400], [65, 2640], [65, 2880], [62, 3120]];
            seq.forEach(([m, t]) => window.MusicAudio.activeTimers.push(setTimeout(() => window.MusicAudio.playNote(m, 0.35, 0, 0.38), t)));
          },
          options: ["时值紧缩（Diminution）+ 下行模进", "时值扩张（Augmentation）", "逆行（Retrograde）", "调式交替"],
          ans: 0,
          exp: "后半句将原动机时值减半并向下移位，制造出紧迫戏剧张力（时值紧缩）。",
        },
        {
          id: "wmi-b2", type: "builder", badge: "⌨ 潜藏重复（Concealed Repetition）",
          prompt: "关于海因里希·申克尔与莱茨强调的“潜藏重复 / 跨层次动机平行（Motivic Parallelism）”：",
          blanks: [
            { label: "表层快速三音动机（如 ^3–^4–^5）同时扩大隐藏在整段乐句的低音或高音骨干中", options: ["潜藏重复（Concealed Repetition）", "阻碍终止", "调性游移", "节奏切分"], ans: "潜藏重复（Concealed Repetition）" },
          ],
          exp: "同一核心动机同时统治表层细节与深层和声骨干，正是经典杰作高度有机统一的秘密所在。",
        },
      ],
    },

    ch17: {
      subtitle: "副属和弦（V/x, V⁷/x）、副导和弦（vii°⁷/x）与离调（Tonicization）",
      tasks: [
        {
          id: "w17-kb1", type: "keyboard", badge: "🎹 副属七和弦拼写",
          prompt: "在 <strong>C 大调</strong> 中构筑最常用的重属七和弦 <strong>V⁷/V（即 D⁷：D4–F♯4–A4–C5）</strong>。",
          startMidi: 60, endMidi: 76, preferFlat: false, exactMidi: true,
          targetMidis: [62, 66, 69, 72],
          hint: "C 大调的 V 为 G，G 的属七和弦为 D–F♯–A–C（含临时变音 F♯ = ♯^4）。",
          exp: "V⁷/V 引入 ♯^4（F♯）充当属音 G 的临时导音，强烈推进至 V 或 Cad⁶₄。",
        },
        {
          id: "w17-p1", type: "progression", badge: "🎼 离调进行标注",
          prompt: "试听下方 C 大调半音色彩乐句（含 F♯ 临时导音与 B♭ 临时七音），补全两个副属和弦：",
          chords: [[48, 55, 64, 72], [48, 58, 64, 72], [41, 57, 65, 72], [42, 57, 60, 74], [43, 55, 59, 74]],
          labels: ["1", "2", "3", "4", "5"],
          given: ["I", null, "IV", null, "V"],
          answers: ["V⁷/IV", "V⁶₅/V"],
          palette: ["V⁷/IV", "V⁶₅/V", "V⁷/ii", "V⁷/vi", "vii°⁷/V", "ii⁶"],
          exp: "和弦 2 在 C 上加 B♭ 构成 V⁷/IV 推向 IV；和弦 4 以 F♯ 为低音（F♯–A–C–D）构成 V⁶₅/V 半音上行推向 V！",
        },
        {
          id: "w17-b1", type: "builder", badge: "⌨ 副属/副导和弦快速定位",
          prompt: "在 <strong>G 大调</strong> 中，识别下列带临时变音的和弦应标为何种副属/副导和弦：",
          blanks: [
            { label: "A–C♯–E–G（推向 D 和弦）", options: ["V⁷/V", "V⁷/ii", "V⁷/IV", "vii°⁷/V"], ans: "V⁷/V" },
            { label: "D♯–F♯–A–C（推向 e 小三和弦）", options: ["vii°⁷/vi", "V⁷/vi", "vii°⁷/V", "V⁷/iii"], ans: "vii°⁷/vi" },
            { label: "G–B–D–F♮（推向 C 大三和弦）", options: ["V⁷/IV", "V⁷/V", "I⁷", "V⁷/ii"], ans: "V⁷/IV" },
          ],
          exp: "识别口诀：找升高的新临时导音（如 C♯→D=V，D♯→E=vi）或降低的属七音（F♮→E 属 IV 的三音）即可秒定目标和弦。",
        },
        {
          id: "w17-a1", type: "aural", badge: "🎧 副属离调听觉色彩",
          prompt: "试听下方进行，感受第 2 和弦中骤然亮起的临时升音将音乐推向属调半终止，判断该和弦：",
          play: () => playChordsSeq([[48, 55, 64, 72], [50, 57, 66, 72], [43, 55, 67, 71]], 920),
          options: ["I – V⁷/V – V（重属离调半终止）", "I – ii – V（纯自然音半终止）", "I – V⁷/IV – IV", "I – vi – V"],
          ans: 0,
          exp: "F♯4 如舞台聚光灯般照亮随后的 G 大三和弦，使半终止具有强烈的离调辉煌感。",
        },
      ],
    },

    ch18: {
      subtitle: "近关系调、共同和弦转调（Pivot-Chord Modulation）与直接转调",
      tasks: [
        {
          id: "w18-b1", type: "builder", badge: "⌨ 共同和弦双调标注",
          prompt: "由 <strong>C 大调转入属调 G 大调</strong>，请为下列三个常用共同和弦写出双调罗马数字：",
          blanks: [
            { label: "a 小三和弦（A–C–E）作为共同和弦", options: ["C: vi = G: ii", "C: ii = G: vi", "C: IV = G: I", "C: iii = G: vi"], ans: "C: vi = G: ii" },
            { label: "C 大三和弦（C–E–G）作为共同和弦", options: ["C: I = G: IV", "C: IV = G: I", "C: V = G: I", "C: I = G: V"], ans: "C: I = G: IV" },
            { label: "e 小三和弦（E–G–B）作为共同和弦", options: ["C: iii = G: vi", "C: vi = G: iii", "C: ii = G: V", "C: I = G: vi"], ans: "C: iii = G: vi" },
          ],
          exp: "极佳共同和弦在新调中通常充当属前功能（PD，如 ii 或 IV），紧接新调的 V(⁷)–I 以 PAC 巩固新主调。",
        },
        {
          id: "w18-p1", type: "progression", badge: "🎼 完整转调流程分析",
          prompt: "试听下方由 <strong>C 大调经共同和弦转入 G 大调</strong> 的进行，补全共同和弦与新调确认终止：",
          chords: [[48, 55, 64, 72], [45, 57, 64, 72], [50, 57, 66, 72], [43, 55, 67, 71]],
          labels: ["C: 1", "共同和弦", "G: 属七", "G: 主"],
          given: ["C: I", null, null, "G: I"],
          answers: ["vi = G: ii", "V⁷"],
          palette: ["vi = G: ii", "IV = G: I", "V⁷", "V⁶₅", "ii⁶", "vi"],
          exp: "a 小三和弦在 C 调中为 vi，随即在新调 G 调中转身成为属前 ii，紧接 G 调 V⁷（D⁷）与 I（PAC）稳固新调。",
        },
        {
          id: "w18-b2", type: "builder", badge: "⌨ 近关系调群判定",
          prompt: "确定 <strong>D 大调（2 升）</strong> 的 5 个近关系调（调号相差不超过 1 个升降号）：",
          blanks: [
            { label: "同调号关系小调（2 升）", options: ["b 小调", "d 小调", "e 小调", "f♯ 小调"], ans: "b 小调" },
            { label: "属调及其关系小调（3 升）", options: ["A 大调 / f♯ 小调", "G 大调 / e 小调", "E 大调 / c♯ 小调", "F 大调 / d 小调"], ans: "A 大调 / f♯ 小调" },
            { label: "下属调及其关系小调（1 升）", options: ["G 大调 / e 小调", "A 大调 / f♯ 小调", "C 大调 / a 小调", "B♭ 大调 / g 小调"], ans: "G 大调 / e 小调" },
          ],
          exp: "任意调的 5 个近关系调恰好对应其调内全部大、小三和弦（不含减三和弦）：D 调为 ii(e), iii(f♯), IV(G), V(A), vi(b)。",
        },
        {
          id: "w18-a1", type: "aural", badge: "🎧 转调 vs. 短暂离调听辨",
          prompt: "试听下方乐句（C 大调起 → 经 a 小三 → D⁷ → G 大调清晰收束），听出其调性重心是否发生稳固迁移：",
          play: () => playChordsSeq([[48, 55, 64, 72], [45, 57, 64, 72], [50, 57, 66, 72], [43, 55, 62, 71], [48, 57, 64, 72], [50, 57, 66, 72], [43, 55, 67, 71]], 720),
          options: ["真正转调至属调 G 大调（以新调完全正格终止稳固落脚）", "停留在原调 C 大调未转调", "转调至下属调 F 大调", "半音下三度远关系转调"],
          ans: 0,
          exp: "乐句不仅引入 F♯，更在新调 G 上完成了 IV–V⁷–I 的稳固终止，调性重心已彻底迁移至属调。",
        },
      ],
    },

    ch19: {
      subtitle: "和声模进（下行五度、上行 5–6、下行三度帕赫贝尔、半音离调模进）",
      tasks: [
        {
          id: "w19-p1", type: "progression", badge: "🎼 下行五度自然模进",
          prompt: "试听下方巴洛克最经典的 <strong>C 大调下行五度模进</strong>（低音 I–IV–vii°–iii–vi–ii–V–I 片段），填入缺失和弦：",
          chords: [[48, 55, 64, 72], [41, 57, 65, 72], [47, 57, 62, 71], [40, 55, 64, 71], [45, 55, 60, 69], [50, 53, 62, 69]],
          labels: ["1", "2", "3", "4", "5", "6"],
          given: ["I", "IV", null, null, "vi", "ii"],
          answers: ["vii°", "iii"],
          palette: ["vii°", "iii", "V", "ii⁶", "V/vi", "IV⁶"],
          exp: "模进规则可豁免常规原位 vii° 禁忌，低音按纯五度下行、纯四度上行循环推进，形成不可阻挡的推动力。",
        },
        {
          id: "w19-b1", type: "builder", badge: "⌨ 四大模进类型诊断",
          prompt: "根据和弦根音运动方向与经典别名，精准匹配四种核心和声模进：",
          blanks: [
            { label: "I – IV – vii° – iii – vi – ii – V – I（根音交替 -5 / +4）", options: ["下行五度模进（D5）", "上行 5–6 模进（A5-6）", "下行三度帕赫贝尔模进", "上行五度模进"], ans: "下行五度模进（D5）" },
            { label: "I – V⁶ – vi – iii⁶ – IV – I⁶（低音阶梯下行）", options: ["下行三度/帕赫贝尔模进（D3）", "下行五度模进（D5）", "上行 5–6 模进", "半音模进"], ans: "下行三度/帕赫贝尔模进（D3）" },
            { label: "I – vi⁶ – ii – vii°⁶ – iii（每步升高二度、规避平行五度）", options: ["上行 5–6 模进（A5-6）", "下行五度模进", "下行 5–6 模进", "变格模进"], ans: "上行 5–6 模进（A5-6）" },
          ],
          exp: "D5（下行五度）、D3（帕赫贝尔）与 A5-6（上行 5–6）是巴洛克协奏曲与古典展开部最常用的三大模进引擎。",
        },
        {
          id: "w19-kb1", type: "keyboard", badge: "🎹 半音化下行五度离调链",
          prompt: "将 C 大调自然下行五度 <code>vi – ii – V – I</code> 升级为副属七链 <code>V⁷/ii – V⁷/V – V⁷ – I</code>。请在键盘上构筑首和弦 <strong>V⁷/ii（A⁷：A3–C♯4–E4–G4）</strong>。",
          startMidi: 55, endMidi: 72, preferFlat: false, exactMidi: true,
          targetMidis: [57, 61, 64, 67],
          hint: "C 大调 ii 为 d 小调，其属七和弦为 A–C♯–E–G。",
          exp: "A⁷ → D⁷ → G⁷ → C 连续以属七和弦牵引下行五度，七音与三音交替下行半音，构成极富动力的半音模进链。",
        },
        {
          id: "w19-a1", type: "aural", badge: "🎧 模进方向听辨",
          prompt: "试听下方和声模进（低音呈阶梯状稳步向上攀升），判断模进类型：",
          play: () => playChordsSeq([[48, 55, 64, 72], [48, 57, 64, 72], [50, 57, 65, 74], [50, 59, 65, 74], [52, 59, 67, 76]], 720),
          options: ["上行 5–6 模进（A5-6，低音级进上行，声部 5–6 交替）", "下行五度模进（D5）", "下行三度帕赫贝尔模进（D3）", "原地终止四六"],
          ans: 0,
          exp: "每个低音上先响 5/3 再抬升至 6/3，借 5–6 技法完美避免平行五度，营造昂扬递增的张力。",
        },
      ],
    },

    ch20: {
      subtitle: "二部曲式（简单、再现、平衡二部）与主题变奏曲",
      tasks: [
        {
          id: "w20-b1", type: "builder", badge: "⌨ 三大二部曲式鉴别",
          prompt: "根据 B 段是否回归 A 段开头主题或仅回归 A 段结尾材料，精准区分三类二部曲式（Binary Form）：",
          blanks: [
            { label: "||: A :||: B + A' :||（后半部在原调完整再现 A 开头主题）", options: ["再现二部曲式（Rounded Binary）", "简单二部曲式（Simple Binary）", "平衡二部曲式（Balanced Binary）", "三部曲式（Ternary）"], ans: "再现二部曲式（Rounded Binary）" },
            { label: "||: A(…x) :||: B(…x') :||（B 结尾照搬 A 结尾半句在原调收束，但不再现 A 开头）", options: ["平衡二部曲式（Balanced Binary）", "再现二部曲式（Rounded Binary）", "简单二部曲式", "回旋曲式"], ans: "平衡二部曲式（Balanced Binary）" },
            { label: "||: A :||: B :||（B 段持续衍生而不明确回归 A 段主题）", options: ["简单二部曲式（Simple Binary）", "再现二部曲式", "平衡二部曲式", "奏鸣曲式"], ans: "简单二部曲式（Simple Binary）" },
          ],
          exp: "再现二部（Rounded Binary）是奏鸣曲式的直接前身；平衡二部（Balanced Binary）在巴洛克斯卡拉蒂奏鸣曲与巴赫组曲中最为常见。",
        },
        {
          id: "w20-b2", type: "builder", badge: "⌨ 连续 vs. 分段二部与变奏类型",
          prompt: "核查二部曲式的调性闭合度与变奏曲分类：",
          blanks: [
            { label: "A 段结束于属调 PAC 或原调 HC（调性未闭合）称为", options: ["连续二部曲式（Continuous Binary）", "分段二部曲式（Sectional Binary）", "固定低音变奏", "三部曲式"], ans: "连续二部曲式（Continuous Binary）" },
            { label: "围绕不断重复的 4–8 小节低音线条展开的巴洛克变奏曲（如帕萨卡利亚/恰空）", options: ["连续变奏曲（Continuous / Ground Bass Variations）", "装饰性主题变奏曲", "性格变奏曲", "奏鸣回旋曲"], ans: "连续变奏曲（Continuous / Ground Bass Variations）" },
          ],
          exp: "区分 Sectional（A 段收于原调 PAC）与 Continuous（A 段收于 V 或属调/关系大调）是分析古典舞曲曲式的第一步。",
        },
        {
          id: "w20-p1", type: "progression", badge: "🎼 连续二部曲式调性布局",
          prompt: "试听下方微缩版连续再现二部曲式调性骨架（原调 C → 转属调 G → 经 V⁷ 返回原调 C），填入核心调性枢轴：",
          chords: [[48, 55, 64, 72], [50, 57, 66, 72], [43, 55, 62, 71], [43, 53, 62, 71], [48, 55, 64, 72]],
          labels: ["A 起", "A 离调", "A 止(V)", "B 返主属", "A' 止(I)"],
          given: ["I", null, "V (G调)", null, "I"],
          answers: ["V⁷/V", "V⁷"],
          palette: ["V⁷/V", "V⁷", "IV", "vi", "N⁶", "ii⁶"],
          exp: "A 段由主调推向属调 V，B 段末尾借还原本调 ^4（F♮）的属七和弦 V⁷ 将音乐拉回原调实现再现收束。",
        },
        {
          id: "w20-a1", type: "aural", badge: "🎧 固定低音变奏（恰空）听辨",
          prompt: "试听下方反复出现的 4 音下行四度低音（A–G–F–E，拉门特低音 Lament Bass），识别此类变奏根基：",
          play: () => playChordsSeq([[45, 57, 64, 72], [43, 55, 62, 71], [41, 57, 60, 69], [40, 56, 59, 68], [45, 57, 64, 72]], 750),
          options: ["小调哀歌固定低音（Lament Bass：^1–♭^7–♭^6–^5）", "大调上行 5–6 模进", "变格扩展", "十二音列"],
          ans: 0,
          exp: "从蒙特威尔第、珀塞尔到巴赫《恰空》，下行四度哀歌低音是连续变奏曲最具标志性的和声地基。",
        },
      ],
    },

    ch21: {
      subtitle: "调式交替（Modal Mixture：iv, ii°⁶, ♭VI, ♭III, ♭VII）与皮卡第三度",
      tasks: [
        {
          id: "w21-kb1", type: "keyboard", badge: "🎹 借用 ♭VI 大三和弦构筑",
          prompt: "在 <strong>C 大调</strong> 中，从同主音 c 小调借用极具浪漫戏剧色彩的 <strong>♭VI 和弦（A♭–C–E♭）</strong>。请在键盘上点亮这三个音。",
          startMidi: 60, endMidi: 75, preferFlat: true, exactMidi: false,
          targetPcs: [8, 0, 3],
          hint: "C 大调自然 vi 为 A–C–E，降低 ^6 与 ^3 得 ♭VI = A♭–C–E♭。",
          exp: "♭VI（A♭ 大三）引入 ♭^6 与 ♭^3，在大调阻碍进行 V→♭VI 中制造出宏伟而梦幻的浪漫派色彩突变。",
        },
        {
          id: "w21-p1", type: "progression", badge: "🎼 大调调式交替进行",
          prompt: "试听下方 C 大调由明亮骤然染上忧郁薄雾的进行（I – IV – iv – I 与 V⁷ – ♭VI），填入两个借用和弦：",
          chords: [[48, 55, 64, 72], [53, 57, 60, 69], [53, 56, 60, 68], [48, 55, 64, 72], [43, 53, 62, 71], [44, 56, 60, 72]],
          labels: ["1", "2", "3", "4", "5", "6"],
          given: ["I", "IV", null, "I", "V⁷", null],
          answers: ["iv", "♭VI"],
          palette: ["iv", "♭VI", "ii°⁶", "♭III", "♭VII", "vi"],
          exp: "第 3 和弦将 A 降为 A♭ 形成小下属 iv（^6→♭^6→^5 半音哀叹）；第 6 和弦 V⁷→♭VI 为调式交替阻碍进行。",
        },
        {
          id: "w21-b1", type: "builder", badge: "⌨ 调式交替借用来源配对",
          prompt: "判定以下调式交替和弦的核心特征音与功能：",
          blanks: [
            { label: "C 大调中引入 ♭^6（A♭）即可生成的属前借用和弦", options: ["iv、ii°⁶、iiø⁷（均含 ♭^6）", "V、V⁷", "iii、vi", "I⁶"], ans: "iv、ii°⁶、iiø⁷（均含 ♭^6）" },
            { label: "小调乐曲尾声突然将主和弦三音升高为大三和弦（I）称为", options: ["皮卡第三度（Picardy Third）", "阻碍终止", "拿波里六和弦", "增六和弦"], ans: "皮卡第三度（Picardy Third）" },
            { label: "大调借用 ♭VI 时，♭^6（A♭）的强烈倾向解决方向为", options: ["级进下行半音至 ^5（G）", "上行至 ^7", "跳进至 ^2", "保持不变"], ans: "级进下行半音至 ^5（G）" },
          ],
          exp: "♭^6→^5 的半音下行引力是所有属前调式交替和弦（iv, iiø⁶₅, ♭VI）共同的声部发动机。",
        },
        {
          id: "w21-a1", type: "aural", badge: "🎧 IV→iv→I 浪漫哀叹听辨",
          prompt: "试听下方大调尾声扩充，听出中声部由大下属转为小下属的半音色彩软化：",
          play: () => playChordsSeq([[48, 55, 64, 72], [41, 57, 60, 69], [41, 56, 60, 68], [48, 55, 64, 67]], 980),
          options: ["I – IV – iv – I（大下属转为借用小下属的变格哀叹）", "I – ii⁶ – V – I", "I – V⁷/V – V", "I – vi – ii – V"],
          ans: 0,
          exp: "A4 → A♭4 → G4 的内声部半音下行，是舒伯特、勃拉姆斯与电影配乐中最动人的调式交替尾声。",
        },
      ],
    },

    ch22: {
      subtitle: "半音中音关系、混合共同和弦转调、等音转调与艺术歌曲词乐关系",
      tasks: [
        {
          id: "w22-b1", type: "builder", badge: "⌨ 半音转调机制判别",
          prompt: "分析浪漫派音乐中突破近关系调疆界的三种核心半音转调路径：",
          blanks: [
            { label: "C 大调经借用 ♭VI（A♭ 大三）当作新调主和弦 I 直接转入 A♭ 大调", options: ["调式交替共同和弦转调（C: ♭VI = A♭: I）", "近关系属调转调", "五度圈自然转调", "无转调"], ans: "调式交替共同和弦转调（C: ♭VI = A♭: I）" },
            { label: "C 大调的 E 大三和弦（III♯）与 C 主和弦根音相距大三度、同为大三性质", options: ["半音中音关系（Chromatic Mediant）", "近关系属调", "下属关系", "等音关系"], ans: "半音中音关系（Chromatic Mediant）" },
            { label: "仅保留单一共同音（如 C 大调的 E 成为 E 大调的 ^1 或 A♭ 大调的 ♭^6）串联远关系调", options: ["共同音转调（Common-Tone Modulation）", "平行五度转调", "阻碍转调", "自然音模进"], ans: "共同音转调（Common-Tone Modulation）" },
          ],
          exp: "借用和弦枢轴（♭VI, ♭III）与共同音桥接让舒伯特、肖邦能在眨眼间飞跃至降大三度或升大三度远关系调。",
        },
        {
          id: "w22-kb1", type: "keyboard", badge: "🎹 半音中音和弦构筑",
          prompt: "在 <strong>C 大调</strong> 中构筑明亮的升中音半音中音和弦 <strong>E 大三和弦（E4–G♯4–B4）</strong>（与 C–E–G 共享共同音 E）。",
          startMidi: 60, endMidi: 76, preferFlat: false, exactMidi: true,
          targetMidis: [64, 68, 71],
          hint: "半音中音保留 1 个共同音（E），其余音半音移位（C→B，G→G♯）。",
          exp: "C 大三到 E 大三的丝滑滑行（C→B、G→G♯、E 保持），瞬间开启神圣璀璨的远关系色彩空间。",
        },
        {
          id: "w22-p1", type: "progression", badge: "🎼 经 ♭VI 转入降六级远关系调",
          prompt: "试听下方由 <strong>C 大调经共同和弦 ♭VI 转入 A♭ 大调</strong> 的浪漫进行，补全双调枢轴与新调属七：",
          chords: [[48, 55, 64, 72], [44, 56, 63, 72], [51, 55, 61, 70], [44, 56, 63, 72]],
          labels: ["C: I", "枢轴", "A♭: 属七", "A♭: 主"],
          given: ["C: I", null, null, "A♭: I"],
          answers: ["♭VI = A♭: I", "V⁷"],
          palette: ["♭VI = A♭: I", "vi = A♭: ii", "V⁷", "iv", "N⁶", "Ger⁺⁶"],
          exp: "共同音 C5 稳住高音，低音滑向 A♭ 构成 C: ♭VI = A♭: I，紧接 E♭⁷（A♭: V⁷）彻底完成降大三度远关系转调。",
        },
        {
          id: "w22-a1", type: "aural", badge: "🎧 半音中音色彩听辨",
          prompt: "试听下方两个大三和弦的直接并置（C 大三 → A♭ 大三 → C 大三），感受其电影史诗般的三度色彩转换：",
          play: () => playChordsSeq([[48, 55, 64, 72], [44, 56, 63, 72], [48, 55, 64, 72]], 1050),
          options: ["降六级半音中音色彩（I – ♭VI – I，共同音 C 维系）", "标准正格进行（I – V – I）", "下属变格进行（I – IV – I）", "副属重属进行（I – V/V – V）"],
          ans: 0,
          exp: "保留高音 C5 不动，下三声部半音平移至 A♭ 大三，产生强烈的浪漫主义时空切换感。",
        },
      ],
    },

    ch23: {
      subtitle: "拿波里六和弦（N⁶ / ♭II⁶）的拼写、减三度声部进行与离调转调",
      tasks: [
        {
          id: "w23-kb1", type: "keyboard", badge: "🎹 拿波里六和弦拼写",
          prompt: "在 <strong>c 小调</strong> 中构筑标准第一转位<strong>拿波里六和弦（N⁶ = D♭ 大三和弦第一转位：F3–A♭3–D♭4）</strong>。",
          startMidi: 53, endMidi: 72, preferFlat: true, exactMidi: true,
          targetMidis: [53, 56, 61],
          hint: "拿波里和弦建立在降低的 ♭^2（D♭）上，是大三和弦（D♭–F–A♭），通常以三音 ^4（F）为低音。",
          exp: "N⁶ 低音为 ^4（F），在四部和声中首选重复低音 ^4（F），避免重复强烈倾向的 ♭^2（D♭）。",
        },
        {
          id: "w23-au1", type: "audit", badge: "🔍 N⁶ → V 声部进行审校",
          prompt: "在 c 小调 N⁶ → V 进行中，♭^2（D♭）下行<strong>减三度</strong>至导音 ^7（B♮）是<strong>完全允许且极具特色</strong>的！而下方示例第 2 拍却犯了真正的大忌——请找出错误和弦：",
          columns: [
            { notes: [53, 56, 61, 73], label: "和弦 1", sub: "N⁶ (双D♭!)" },
            { notes: [55, 59, 62, 71], label: "和弦 2", sub: "V (平行8!)" },
          ],
          play: () => playChordsSeq([[53, 56, 61, 73], [55, 59, 62, 71]], 1000),
          targetCol: 0,
          ruleOptions: ["N⁶ 违规重复了倾向音 ♭^2（D♭4 与 D♭5），应重复低音 ^4（F）", "减三度 D♭→B♮ 是禁止跳进", "N⁶ 不可用于小调", "低音 F→G 错误"],
          ansRule: 0,
          exp: "N⁶ 必须重复低音（三音 ^4），绝不可重复根音 ♭^2；此外 N⁶ 直接进 V 时，♭^2→^7（D♭→B♮）的减三度下行反而正是其标志魅力。",
        },
        {
          id: "w23-p1", type: "progression", badge: "🎼 拿波里终止进行",
          prompt: "试听下方 c 小调充满悲剧张力的终止乐句（贝多芬《月光》式），填入缺失的属前与终止四六标记：",
          chords: [[48, 55, 63, 72], [53, 56, 65, 73], [43, 55, 63, 72], [43, 53, 62, 71], [48, 55, 63, 72]],
          labels: ["1", "2", "3", "4", "5"],
          given: ["i", null, null, "V⁷", "i"],
          answers: ["N⁶", "Cad⁶₄"],
          palette: ["N⁶", "Cad⁶₄", "ii°⁶", "iv", "Ger⁺⁶", "V⁷/V"],
          exp: "i – N⁶ – Cad⁶₄ – V⁷ – i 借 Cad⁶₄ 缓冲了 N⁶ 的 ♭^2→^1→^7（D♭→C→B♮）下行，丝滑消除跨关系。",
        },
        {
          id: "w23-a1", type: "aural", badge: "🎧 N⁶ vs. ii°⁶ 听辨",
          prompt: "试听下方 c 小调属前进行，辨别第 2 和弦是自然小调减三 ii°⁶ 还是骤然明亮却深沉的拿波里六和弦 N⁶：",
          play: () => playChordsSeq([[48, 55, 63, 72], [53, 56, 65, 73], [43, 55, 62, 71], [48, 55, 63, 72]], 950),
          options: ["拿波里六和弦（N⁶，大三和弦色彩与 ♭^2 悲剧张力）", "自然 ii°⁶（减三和弦）", "下属小三和弦（iv）", "属七和弦（V⁷）"],
          ans: 0,
          exp: "D♭ 大三和弦第一转位在阴郁小调中闪现奇异的大调光晕，紧接减三度落向导音 B♮，辨识度极高。",
        },
      ],
    },

    ch24: {
      subtitle: "三种增六和弦（It⁺⁶, Fr⁺⁶, Ger⁺⁶）拼写、向属音扩张解决与等音转调",
      tasks: [
        {
          id: "w24-kb1", type: "keyboard", badge: "🎹 德国增六和弦拼写",
          prompt: "在 <strong>c 小调 / C 大调</strong> 中构筑色彩最丰满的<strong>德国增六和弦（Ger⁺⁶：A♭3–C4–E♭4–F♯4）</strong>，注意外声部 A♭3 与 F♯4 构成增六度！",
          startMidi: 55, endMidi: 72, preferFlat: true, exactMidi: true,
          targetMidis: [56, 60, 63, 66],
          hint: "三大增六和弦共用骨架 ♭^6（A♭）+ ^1（C）+ ♯^4（F♯）；Ger⁺⁶ 额外加 ♭^3（E♭）。",
          exp: "Ger⁺⁶（A♭–C–E♭–F♯）听觉上与 A♭⁷ 等音，但增六度 A♭–F♯ 必须向外双向扩张半音至八度 G–G（经 Cad⁶₄ 避免平行五度）。",
        },
        {
          id: "w24-b1", type: "builder", badge: "⌨ 意/法/德增六和弦第四音区分",
          prompt: "在统一骨架 <code>♭^6 – ^1 – ♯^4</code> 之上，精确区分三大增六和弦的特征音及解决策略：",
          blanks: [
            { label: "意大利增六和弦（It⁺⁶）四声部写法", options: ["仅 3 个音级，重复主音 ^1", "加 ^2（全音色彩）", "加 ♭^3（似属七）", "重复 ♯^4"], ans: "仅 3 个音级，重复主音 ^1" },
            { label: "法国增六和弦（Fr⁺⁶）独有的特征音", options: ["^2（与 ♭^6、♯^4 形成双三全音）", "♭^3", "♮^3", "^5"], ans: "^2（与 ♭^6、♯^4 形成双三全音）" },
            { label: "Ger⁺⁶ 规避直接解决到原位 V 产生平行五度的标准桥梁", options: ["先解决至终止四六和弦 Cad⁶₄（再进 V）", "省略 ♯^4", "让低音上行", "转为 vi"], ans: "先解决至终止四六和弦 Cad⁶₄（再进 V）" },
          ],
          exp: "口诀：It 重复 ^1、Fr 加 ^2、Ger 加 ♭^3；Ger⁺⁶ 进 Cad⁶₄（或先改写为 ♯^2 即瑞士增六）即可彻底消除莫扎特五度。",
        },
        {
          id: "w24-p1", type: "progression", badge: "🎼 德国增六经典终止",
          prompt: "试听下方 c 小调极富戏剧张力的半音终止（低音 C → A♭ → G → C），填入增六与终止四六标记：",
          chords: [[48, 55, 63, 72], [56, 60, 63, 66], [55, 60, 63, 67], [55, 59, 62, 67], [48, 55, 63, 72]],
          labels: ["1", "2", "3", "4", "5"],
          given: ["i", null, null, "V", "i"],
          answers: ["Ger⁺⁶", "Cad⁶₄"],
          palette: ["It⁺⁶", "Fr⁺⁶", "Ger⁺⁶", "Cad⁶₄", "N⁶", "V⁷/V"],
          exp: "Ger⁺⁶（A♭–C–E♭–F♯）中外声部 A♭→G 与 F♯→G 双向扩张至八度 G，内声部 C、E♭ 保持形成 Cad⁶₄，再安全进入 V。",
        },
        {
          id: "w24-a1", type: "aural", badge: "🎧 Fr⁺⁶ vs. Ger⁺⁶ 色彩听辨",
          prompt: "试听下方增六和弦→终止四六进行，留意那股带全音阶悬浮感的尖锐大二度碰撞，判断属于哪国增六和弦：",
          play: () => playChordsSeq([[56, 60, 62, 66], [55, 59, 62, 67]], 1250),
          options: ["法国增六和弦（Fr⁺⁶：含 ^2 D4 与 C4 尖锐二度及双三全音）", "德国增六和弦（Ger⁺⁶：似饱满属七）", "意大利增六和弦（It⁺⁶：仅三音）", "拿波里六和弦（N⁶）"],
          ans: 0,
          exp: "Fr⁺⁶（A♭–C–D–F♯）由两对三全音叠加而成（全音阶子集），音响通透犀利，极易与丰腴的 Ger⁺⁶ 区分。",
        },
      ],
    },

    ch25: {
      subtitle: "三部曲式（ABA 复合三部、小步舞曲与三声中部、性格小品）",
      tasks: [
        {
          id: "w25-b1", type: "builder", badge: "⌨ 三部曲式 vs. 再现二部曲式",
          prompt: "准确区分真正独立的三部曲式（Ternary ABA）与再现二部曲式（Rounded Binary ||: A :||: B A' :||）：",
          blanks: [
            { label: "独立三部曲式 A 段结尾通常具备的调性条件", options: ["调性闭合（原调 PAC），独立成章", "必须以半终止开放结尾", "必须转入远关系调", "不可重复"], ans: "调性闭合（原调 PAC），独立成章" },
            { label: "古典交响曲中「小步舞曲 — 三声中部 — 小步舞曲（Minuet–Trio–Minuet）」整体属", options: ["复三部曲式（Compound Ternary，各部内部本身又为二部曲式）", "简单二部曲式", "回旋曲式", "单乐段"], ans: "复三部曲式（Compound Ternary，各部内部本身又为二部曲式）" },
            { label: "连接 B 段末尾与 A' 再现的属准备过渡通道称为", options: ["再过渡（Retransition）", "尾声（Coda）", "引子（Introduction）", "呈示部"], ans: "再过渡（Retransition）" },
          ],
          exp: "三部曲式的 A 与 B 各自独立闭合、对比鲜明（调性/织体/性格转换），并在 B 尾常借属持续音再过渡引出 A'。",
        },
        {
          id: "w25-p1", type: "progression", badge: "🎼 三部曲式大尺度调性框架",
          prompt: "试听下方微缩版浪漫派三部曲式（C 大调 A → c 同主音小调对比 B → 属持续音再过渡 → C 大调 A'），填入中段与再过渡：",
          chords: [[48, 55, 64, 72], [48, 55, 63, 72], [53, 56, 62, 72], [43, 53, 62, 71], [48, 55, 64, 72]],
          labels: ["A 段", "B 段(对比)", "B 属前", "再过渡", "A' 再现"],
          given: ["C: I", null, "c: iiø⁶₅", null, "C: I"],
          answers: ["c: i", "V⁷"],
          palette: ["c: i", "a: i", "V⁷", "IV", "♭VI", "Ger⁺⁶"],
          exp: "同主音小调（C → c）是浪漫派夜曲、即兴曲三部曲式 B 段最具戏剧张力的对比调性选择。",
        },
        {
          id: "w25-b2", type: "builder", badge: "⌨ 声部对比与再现变奏",
          prompt: "判断肖邦夜曲与勃拉姆斯间奏曲中常见三部曲式写作技巧：",
          blanks: [
            { label: "A' 再现时织体加密、旋律华彩化或缩短精简称为", options: ["装饰性/压缩再现（Varied / Abridged Recapitulation）", "平衡二部", "赋格密接和应", "回旋插部"], ans: "装饰性/压缩再现（Varied / Abridged Recapitulation）" },
          ],
          exp: "浪漫派作曲家极少机械复制 A 段，而是在 A' 中通过变奏装饰或和声升华令再现焕发新生。",
        },
        {
          id: "w25-a1", type: "aural", badge: "🎧 属持续音再过渡听辨",
          prompt: "试听下方典型 B→A' 过渡段落：低音稳固停留在属音 G 上不断积累张力，最终豁然开朗回归主调 C：",
          play: () => playChordsSeq([[43, 55, 63, 72], [43, 54, 60, 69], [43, 53, 62, 71], [48, 55, 64, 72]], 880),
          options: ["属持续音再过渡（Dominant Pedal Retransition）引出 A' 再现", "阻碍终止", "变格尾声", "无调性过渡"],
          ans: 0,
          exp: "低音 G 持续作为属准备（Standing on the Dominant），是三部、回旋与奏鸣曲式迎接主题回归的万能桥梁。",
        },
      ],
    },

    ch26: {
      subtitle: "五部与七部回旋曲式（ABACA / ABACABA）、插部（Episode）与奏鸣回旋曲",
      tasks: [
        {
          id: "w26-b1", type: "builder", badge: "⌨ 回旋曲式结构图谱",
          prompt: "精准区分五部回旋曲、七部回旋曲与奏鸣回旋曲的核心标记：",
          blanks: [
            { label: "五部回旋曲式的标准段落字母序列", options: ["A B A C A", "A B A C A B A", "A B A", "A A' A'' A'''"], ans: "A B A C A" },
            { label: "七部回旋曲（ABACABA）中总以原调反复回归的主干主题称", options: ["叠部 / 主部（Refrain, A）", "插部（Episode）", "展开部", "连接部"], ans: "叠部 / 主部（Refrain, A）" },
            { label: "奏鸣回旋曲（Sonata-Rondo）与普通七部回旋曲最关键的标志区别", options: ["第二个 B 在原调再现，且中央 C 段常呈现展开部特征", "没有叠部 A", "只有三个段落", "始终不转调"], ans: "第二个 B 在原调再现，且中央 C 段常呈现展开部特征" },
          ],
          exp: "七部回旋曲（ABACABA）若将首个 B 置属调、C 作展开、末 B 移回原调，便自然进化为古典协奏曲与奏鸣曲末乐章最爱的奏鸣回旋曲。",
        },
        {
          id: "w26-b2", type: "builder", badge: "⌨ 过渡（TR）与再过渡（RT）分工",
          prompt: "区分回旋曲中两类桥段的功能方向：",
          blanks: [
            { label: "将音乐从原调叠部 A 引导至新调插部 B 的调制桥段", options: ["过渡段（Transition, TR）", "再过渡段（Retransition, RT）", "尾声（Coda）", "引子"], ans: "过渡段（Transition, TR）" },
            { label: "在插部 B 结束后准备回归原调叠部 A（常落于原调 V）", options: ["再过渡段（Retransition, RT）", "过渡段（Transition, TR）", "叠部", "呈现部"], ans: "再过渡段（Retransition, RT）" },
          ],
          exp: "TR 离开主调奔向新调插部，RT 回归原调属和弦呼唤叠部归来。",
        },
        {
          id: "w26-p1", type: "progression", badge: "🎼 五部回旋曲调性路线",
          prompt: "试听下方 C 大调五部回旋曲（ABACA）五段主和弦调性缩略：C(I) → G(V) → C(I) → a(vi) → C(I)，补全两个插部调性：",
          chords: [[48, 55, 64, 72], [43, 55, 62, 71], [48, 55, 64, 72], [45, 57, 64, 72], [48, 55, 64, 72]],
          labels: ["A (主)", "B (插部1)", "A (主)", "C (插部2)", "A (主)"],
          given: ["I (C)", null, "I (C)", null, "I (C)"],
          answers: ["V (G)", "vi (a)"],
          palette: ["V (G)", "vi (a)", "IV (F)", "ii (d)", "♭VI (A♭)", "I (C)"],
          exp: "大调回旋曲 B 插部最常设于属调（V），C 插部常转向关系小调（vi）或下属调（IV）以拓展调性对比。",
        },
        {
          id: "w26-a1", type: "aural", badge: "🎧 假再现 / 回旋叠部回归感",
          prompt: "试听下方片段：经过紧张的属准备停顿后，活泼轻快的原调主主题焕然回归，体会回旋曲“回家”的听觉锚点：",
          play: () => playMelody([67, 67, 67, 65, 62, 67, 60, 64, 67, 72, 71, 72], 280),
          options: ["经属准备（G–F–D–G）明确回归 C 大调主叠部（A）", "陷入无调性游移", "以半终止结束", "转入远关系调"],
          ans: 0,
          exp: "回旋叠部（Refrain）往往结构方整、记忆点鲜明，每次借属准备重返原调皆能瞬间唤醒听众的整体曲式地图。",
        },
      ],
    },

    ch27: {
      subtitle: "奏鸣曲式（呈示部 P–TR–MC–S–C、展开部、再现部调性解决与尾声）",
      tasks: [
        {
          id: "w27-b1", type: "builder", badge: "⌨ 奏鸣曲式呈示部标准组件",
          prompt: "按 Hepokoski/Darcy 与 Laitz 现代奏鸣曲式理论，顺序匹配呈示部四大核心环节：",
          blanks: [
            { label: "确立原调主调性的第一主题区", options: ["主部主题（Primary Theme, P）", "副部主题（S）", "结束部（C）", "中间休止（MC）"], ans: "主部主题（Primary Theme, P）" },
            { label: "驱动离调能量并在副调半终止处突然留白的戏剧性停顿", options: ["中间休止（Medial Caesura, MC）", "基本结构终止（EEC）", "再过渡（RT）", "引子"], ans: "中间休止（Medial Caesura, MC）" },
            { label: "副调中出现的首个令人满意的完全正格终止，宣告副部完成", options: ["呈示部本质终止（EEC）", "中间休止（MC）", "属准备", "假再现"], ans: "呈示部本质终止（EEC）" },
          ],
          exp: "P → TR → MC → S → EEC → C 勾勒出古典奏鸣曲式呈示部充满戏剧呼吸感的标准航道。",
        },
        {
          id: "w27-b2", type: "builder", badge: "⌨ 大小调奏鸣曲式副部调性规划",
          prompt: "检验古典奏鸣曲式呈示部与再现部的核心调性原则：",
          blanks: [
            { label: "大调奏鸣曲式呈示部 S 通常建立在", options: ["属调（V）", "下属调（IV）", "关系小调（vi）", "同主音小调"], ans: "属调（V）" },
            { label: "小调奏鸣曲式呈示部 S 最经典的目标调性", options: ["关系大调（III，次选小属调 v）", "大属调（V）", "下属调（iv）", "拿波里调"], ans: "关系大调（III，次选小属调 v）" },
            { label: "再现部（Recapitulation）最核心的戏剧使命", options: ["通过改写 TR 将 S 与 C 全部移回原调完成调性解决（ESC）", "继续远离主调", "省略主部 P", "重复展开部"], ans: "通过改写 TR 将 S 与 C 全部移回原调完成调性解决（ESC）" },
          ],
          exp: "“双重回归”（主部主题回归 + 原调回归）与副部在原调的调性和解（Crux 之后的改写）是奏鸣曲式真正的灵魂。",
        },
        {
          id: "w27-p1", type: "progression", badge: "🎼 小调奏鸣曲宏观调性弧线",
          prompt: "试听下方 c 小调奏鸣曲宏观调性里程碑（c 小调 P → E♭ 大调 S → 展开部属准备 V → c 小调再现），填入缺失调性区：",
          chords: [[48, 55, 63, 72], [51, 58, 63, 70], [43, 53, 62, 71], [48, 55, 63, 72]],
          labels: ["P (呈示)", "S (呈示)", "展开尾(RT)", "再现(P+S)"],
          given: ["c: i", null, null, "c: i"],
          answers: ["E♭: I (III)", "c: V⁷"],
          palette: ["E♭: I (III)", "G: I (V)", "c: V⁷", "f: i (iv)", "A♭: I (VI)", "c: i"],
          exp: "小调奏鸣曲以 i → III 的明暗冲突为呈示部主线，展开部借原调 V⁷ 强力拉回，再现部将全盘材料统摄于原调 c 小调。",
        },
        {
          id: "w27-a1", type: "aural", badge: "🎧 中间休止（MC）听觉识别",
          prompt: "试听下方过渡段冲向新调属和弦的干脆锤击停顿（随后留白迎接新主题），辨别该奏鸣曲式里程碑：",
          play: () => playChordsSeq([[48, 55, 64, 72], [50, 57, 66, 72], [50, 57, 66, 74], [50, 57, 66, 74]], 580),
          options: ["中间休止（Medial Caesura, MC：新调属和弦锤击后留白）", "完全正格终止（PAC）", "阻碍终止（DC）", "变格尾声"],
          ans: 0,
          exp: "过渡段积蓄能量并以“三连锤击”（Hammer Blows）刹停在副调属和弦（V/V）上，为副部主题（S）拉开舞台帷幕。",
        },
      ],
    },

    ch28: {
      subtitle: "调性模糊、增三和弦/减七和弦对称性、共同音减七（ct°⁷）与非功能三度循环",
      tasks: [
        {
          id: "w28-kb1", type: "keyboard", badge: "🎹 共同音减七和弦（ct°⁷）构筑",
          prompt: "在 <strong>C 大调</strong> 中，构筑围绕主音 C（共同音）装饰主和弦的<strong>共同音减七和弦（ct°⁷：C4–D♯4–F♯4–A4）</strong>。",
          startMidi: 60, endMidi: 74, preferFlat: false, exactMidi: true,
          targetMidis: [60, 63, 66, 69],
          hint: "ct°⁷ 保留目标和弦根音 C（^1），其余三音（D♯, F♯, A）半音包夹 E 与 G。",
          exp: "与导减七（vii°⁷）不同，共同音减七（ct°⁷）包含目标主和弦根音本身，作色彩性半音装饰（I – ct°⁷ – I）。",
        },
        {
          id: "w28-b1", type: "builder", badge: "⌨ 对称和弦等音解构",
          prompt: "利用减七和弦与增三和弦的完全对称性回答下列晚期浪漫派和声问题：",
          blanks: [
            { label: "十二平均律中共存在几组彼此音级不同的减七和弦", options: ["仅 3 组（每组含 4 个等音转位）", "12 组", "4 组", "6 组"], ans: "仅 3 组（每组含 4 个等音转位）" },
            { label: "将减七和弦任意一个音向下移动半音，必然变成", options: ["一个属七和弦（Mm⁷，共 4 种解）", "一个大七和弦", "一个增三和弦", "一个纯五度"], ans: "一个属七和弦（Mm⁷，共 4 种解）" },
            { label: "增三和弦将八度均分为三个大三度（4+4+4），全键盘共", options: ["仅 4 组音级集合", "12 组", "3 组", "6 组"], ans: "仅 4 组音级集合" },
          ],
          exp: "减七（3+3+3+3）与增三（4+4+4）的对称性令其失去单一根音重心，成为李斯特、瓦格纳实现四向等音转调的万能枢纽。",
        },
        {
          id: "w28-p1", type: "progression", badge: "🎼 共同音减七装饰主和弦",
          prompt: "试听下方柴可夫斯基/舒伯特式的优雅主功能彩饰（C 大三 → ct°⁷ → C 大三），填入缺失和弦：",
          chords: [[48, 55, 64, 72], [48, 57, 63, 66], [48, 55, 64, 72]],
          labels: ["1", "2", "3"],
          given: ["I", null, "I"],
          answers: ["ct°⁷"],
          palette: ["ct°⁷", "vii°⁷", "V⁷", "Ger⁺⁶", "iv", "N⁶"],
          exp: "低音 C3 稳固保持，上方三音 D♯→E、F♯→G、A→G 优雅贴合主和弦，毫无属功能张力却色彩迷人。",
        },
        {
          id: "w28-a1", type: "aural", badge: "🎧 减七等音四向转调听辨",
          prompt: "试听下方减七和弦经半音下行“变身”属七并滑入远关系 F♯ 大调的魔术过程：",
          play: () => playChordsSeq([[48, 55, 64, 72], [50, 56, 59, 65], [49, 56, 59, 65], [42, 54, 58, 61]], 1050),
          options: ["减七和弦 D–F–A♭–B 将 D 降半音为 C♯，化为 C♯⁷ 瞬间转入三全音远关系 F♯ 大调", "标准 C → G 属调转调", "自然音下行五度模进", "变格终止"],
          ans: 0,
          exp: "只需把减七和弦中一个音降半音即可直达任意四个相距小三度的目标调，这是 19 世纪调性边界消融的关键钥匙。",
        },
      ],
    },

    ch29: {
      subtitle: "半音模进、八度均分（EDO：小三度循环/大三度循环/全音循环）与新黎曼转换",
      tasks: [
        {
          id: "w29-kb1", type: "keyboard", badge: "🎹 大三度循环三主音构筑",
          prompt: "大三度循环（Hexatonic / 大三度均分八度）以每步 4 个半音均分八度。请在键盘上点亮从 <strong>C4</strong> 出发的全部 <strong>3 个循环节点音（C4、E4、A♭4/G♯4）</strong>。",
          startMidi: 60, endMidi: 75, preferFlat: true, exactMidi: false,
          targetPcs: [0, 4, 8],
          hint: "C → (+4) E → (+4) A♭ → (+4) C，三步回到起点。",
          exp: "C–E–A♭ 构成大三度对称循环（如李斯特、勃拉姆斯与舒伯特三度调性布局），三点本身正是一个增三和弦。",
        },
        {
          id: "w29-b1", type: "builder", badge: "⌨ 八度均分与新黎曼三变换（P / L / R）",
          prompt: "掌握晚期浪漫派与当代电影配乐的核心三和弦半音变换（Neo-Riemannian PLR）：",
          blanks: [
            { label: "C 大三（C–E–G）→ c 小三（C–E♭–G）：同主音变换", options: ["P（Parallel 同主音变换）", "L（Leading-Tone 导音变换）", "R（Relative 关系调变换）", "T6 移位"], ans: "P（Parallel 同主音变换）" },
            { label: "C 大三（C–E–G）→ e 小三（E–G–B）：根音下半音", options: ["L（Leading-Tone 导音变换）", "P（Parallel）", "R（Relative）", "D5"], ans: "L（Leading-Tone 导音变换）" },
            { label: "C 大三（C–E–G）→ a 小三（A–C–E）：五音上全音", options: ["R（Relative 关系调变换）", "P（Parallel）", "L（Leading-Tone）", "N⁶"], ans: "R（Relative 关系调变换）" },
          ],
          exp: "P、L、R 三种最简声部进行变换均保留两个共同音、仅移动一个声部 1–2 半音，解释了非功能三和弦链的丝滑连接。",
        },
        {
          id: "w29-p1", type: "progression", badge: "🎼 大三度三和弦循环（LP 链）",
          prompt: "试听下方奇幻史诗般的大三度下降循环（C 大三 → A♭ 大三 → E 大三 → C 大三），补全中间两和弦：",
          chords: [[48, 55, 64, 72], [44, 56, 63, 72], [40, 56, 64, 71], [48, 55, 64, 72]],
          labels: ["1", "2", "3", "4"],
          given: ["C 大三", null, null, "C 大三"],
          answers: ["A♭ 大三", "E 大三"],
          palette: ["A♭ 大三", "E 大三", "G 大三", "F 大三", "a 小三", "F♯ 大三"],
          exp: "C → A♭ → E → C 每次下行大三度（4 半音），三步刚好走完一个八度（3×4=12），彻底摆脱五度功能重力。",
        },
        {
          id: "w29-a1", type: "aural", badge: "🎧 极简半音 PLR 转换听辨",
          prompt: "试听下方“塔尼斯/瓦格纳魔幻转换”（C 大三 → a♭ 小三，三声部同时仅移动半音），辨别其色彩特征：",
          play: () => playChordsSeq([[48, 55, 64, 72], [44, 56, 63, 71], [48, 55, 64, 72]], 1100),
          options: ["六声极点转换（Hexatonic Pole：C 大三 ↔ g♯/a♭ 小三，无共同音却全半音滑行）", "普通正格进行", "自然关系调转换", "下行五度模进"],
          ans: 0,
          exp: "C–E–G 与 A♭–C♭(B)–E♭ 虽无共同音，但每个音仅移半音（C→B, E→E♭, G→A♭），是电影与歌剧表现超自然奇迹的招牌和声。",
        },
      ],
    },

    ch30: {
      subtitle: "调式音阶（Dorian/Phrygian/Lydian/Mixolydian）、五声/全音/八声音阶与四度和声",
      tasks: [
        {
          id: "w30-kb1", type: "keyboard", badge: "🎹 全音阶（WT₀）构筑",
          prompt: "在键盘上构筑从 <strong>C4</strong> 起的全音阶 <strong>WT₀</strong>（相邻皆全音：C–D–E–F♯–G♯–A♯，共 6 个音级）。",
          startMidi: 60, endMidi: 74, preferFlat: false, exactMidi: false,
          targetPcs: [0, 2, 4, 6, 8, 10],
          hint: "全音阶每步 +2 半音，只包含偶数音级类 {0, 2, 4, 6, 8, t}。",
          exp: "WT₀（偶数全音阶）与 WT₁（奇数全音阶）毫无半音导音倾向，营造出德彪西式的漂浮无重印象派空间。",
        },
        {
          id: "w30-b1", type: "builder", badge: "⌨ 教会调式特征音速判",
          prompt: "以大/小调为参照，精准匹配四种现代作品高频中古调式的核心特征音：",
          blanks: [
            { label: "自然小调升高第 6 音（♮^6，如 D–E–F–G–A–B–C）", options: ["多利亚调式（Dorian）", "弗里吉亚调式（Phrygian）", "利底亚调式（Lydian）", "混合利底亚（Mixolydian）"], ans: "多利亚调式（Dorian）" },
            { label: "自然大调升高第 4 音（♯^4，如 F–G–A–B–C–D–E）", options: ["利底亚调式（Lydian）", "多利亚调式（Dorian）", "混合利底亚（Mixolydian）", "弗里吉亚调式（Phrygian）"], ans: "利底亚调式（Lydian）" },
            { label: "自然小调降低第 2 音（♭^2，如 E–F–G–A–B–C–D）", options: ["弗里吉亚调式（Phrygian）", "多利亚调式（Dorian）", "洛克利亚调式（Locrian）", "利底亚调式"], ans: "弗里吉亚调式（Phrygian）" },
            { label: "自然大调降低第 7 音（♭^7，如 G–A–B–C–D–E–F）", options: ["混合利底亚调式（Mixolydian）", "利底亚调式（Lydian）", "多利亚调式", "弗里吉亚调式"], ans: "混合利底亚调式（Mixolydian）" },
          ],
          exp: "记忆锚点：小调 + ♮^6 = Dorian，小调 + ♭^2 = Phrygian；大调 + ♯^4 = Lydian，大调 + ♭^7 = Mixolydian。",
        },
        {
          id: "w30-kb2", type: "keyboard", badge: "🎹 纯四度叠置和弦（Quartal）",
          prompt: "打破三度叠置传统！以 <strong>D4（62）</strong> 为底，连续向上叠加两个纯四度，构筑四度和弦 <strong>D4–G4–C5</strong>。",
          startMidi: 60, endMidi: 76, preferFlat: false, exactMidi: true,
          targetMidis: [62, 67, 72],
          hint: "D4(62) +5 = G4(67)，G4(67) +5 = C5(72)。",
          exp: "四度和弦（Quartal Harmony）常见于德彪西、兴德米特与现代爵士钢琴（如 Bill Evans 的 So What 和弦），开放而现代。",
        },
        {
          id: "w30-a1", type: "aural", badge: "🎧 八声音阶（Octatonic）听辨",
          prompt: "试听下方半音与全音严格交替的 8 音对称音阶（C–C♯–D♯–E–F♯–G–A–B♭–C），辨别该集合：",
          play: () => playMelody([60, 61, 63, 64, 66, 67, 69, 70, 72], 260),
          options: ["八声音阶（Octatonic Collection OCT₀,₁：半-全交替对称）", "全音阶（Whole-Tone）", "五声音阶（Pentatonic）", "自然大调音阶"],
          ans: 0,
          exp: "八声音阶（斯特拉文斯基、巴托克与梅西安第二有限移位调式）半全交替，全键盘仅有 3 种独立移位（OCT₀,₁ / OCT₁,₂ / OCT₂,₃）。",
        },
      ],
    },

    ch31: {
      subtitle: "音级集合（PC Set）、标准序（Normal Order）、原型形式（Prime Form）与音程类向量（ICV）",
      tasks: [
        {
          id: "w31-b1", type: "builder", badge: "⌨ 音级集合完整运算",
          prompt: "对乐谱抽取的音高集合 <strong>{D, F, A} = {2, 5, 9}</strong> 执行标准后调性集合分析：",
          blanks: [
            { label: "标准序（Normal Order）", options: ["[2, 5, 9]", "[5, 9, 2]", "[9, 2, 5]", "[0, 3, 7]"], ans: "[2, 5, 9]" },
            { label: "原型形式（Prime Form）", options: ["(037)", "(047)", "(027)", "(014)"], ans: "(037)" },
            { label: "音程类向量（ICV <ic1..ic6>）", options: ["<001110>", "<101100>", "<010101>", "<002001>"], ans: "<001110>" },
          ],
          exp: "[2,5,9] 跨度 7 最小（[5,9,14] 跨 9，[9,14,17] 跨 8）；归零得 [0,3,7]，与倒影 [0,4,7] 相比左侧更紧密故原型为 (037)，含 m3/M3/P5 各一即 <001110>。",
        },
        {
          id: "w31-kb1", type: "keyboard", badge: "🎹 (014) 韦伯恩/勋伯格核心细胞构筑",
          prompt: "集合类 <strong>(014)</strong> 是第二维也纳乐派标志性细胞（如 C4–C♯4–E4）。请在键盘上点亮以 <strong>C4</strong> 起步的 <strong>[0, 1, 4]</strong> 三音组。",
          startMidi: 60, endMidi: 74, preferFlat: false, exactMidi: false,
          targetPcs: [0, 1, 4],
          hint: "0=C，1=C♯/D♭，4=E；同时包含小二度、小三度与大三度。",
          exp: "(014) 兼融半音尖锐度与大小三度残影（ICV=<101100>），是勋伯格 Op. 11 与韦伯恩 Op. 24 的结构基因。",
        },
        {
          id: "w31-b2", type: "builder", badge: "⌨ 移调 Tₙ 与倒影 TₙI 计算",
          prompt: "对标准序 <strong>[1, 3, 7]</strong> 实施下列音级运算（模 12，t=10, e=11）：",
          blanks: [
            { label: "T₅([1, 3, 7])（全部 +5 mod 12）", options: ["[6, 8, 0]", "[5, 7, e]", "[6, 9, 0]", "[0, 2, 6]"], ans: "[6, 8, 0]" },
            { label: "I₀([1, 3, 7]) 按标准序排列（各取 12-x mod 12）", options: ["[5, 9, e]", "[e, 9, 5]", "[1, 5, 7]", "[0, 4, 6]"], ans: "[5, 9, e]" },
          ],
          exp: "1+5=6, 3+5=8, 7+5=12≡0 → [6,8,0]；倒影 12-1=e, 12-3=9, 12-7=5，重排标准序为 [5,9,e]（跨度 6）。",
        },
        {
          id: "w31-a1", type: "aural", badge: "🎧 (014) vs. (027) 音响色彩对比",
          prompt: "试听下方三音组（C–D–G），体会其清澈空灵、毫无半音摩擦的五度/四度框架，辨别集合类：",
          play: () => window.MusicAudio && window.MusicAudio.playChordArpAndBlock(["C4", "D4", "G4"]),
          options: ["(027)（ICV <010020>，含两个纯四/五度与一个大二度）", "(012)（半音音簇）", "(014)（维也纳半音三度细胞）", "(048)（增三和弦）"],
          ans: 0,
          exp: "(027) 零半音、双纯五度，广泛见于巴托克、斯特拉文斯基与现代极简音乐。",
        },
      ],
    },

    ch32: {
      subtitle: "非对称复节拍/节拍调制与十二音序列（P/I/R/RI 命名、12×12 矩阵、六音组互补）",
      tasks: [
        {
          id: "w32-b1", type: "builder", badge: "⌨ 十二音序列四大变换与命名",
          prompt: "设某十二音原形序列 <strong>P₀</strong> 开头四音为 <code>⟨0, 1, 4, 3, ...⟩</code>，末尾音为 <code>8</code>：",
          blanks: [
            { label: "P₅ 的开头四音（整体 +5 mod 12）", options: ["⟨5, 6, 9, 8, ...⟩", "⟨5, 4, 1, 2, ...⟩", "⟨0, 5, 9, 8, ...⟩", "⟨5, 7, t, 9, ...⟩"], ans: "⟨5, 6, 9, 8, ...⟩" },
            { label: "I₀ 的开头四音（每个音取 12-x mod 12）", options: ["⟨0, e, 8, 9, ...⟩", "⟨0, 1, 4, 3, ...⟩", "⟨8, ..., 3, 4, 1, 0⟩", "⟨0, t, 7, 8, ...⟩"], ans: "⟨0, e, 8, 9, ...⟩" },
            { label: "将 P₀ 首尾倒读得到的逆行序列标准命名为", options: ["R₀（按所倒读之 P 序列首音命名）", "R₈", "I₈", "RI₀"], ans: "R₀（按所倒读之 P 序列首音命名）" },
          ],
          exp: "记住序列矩阵铁律：Pₙ 与 Iₙ 按首音编号，Rₙ 与 RIₙ 按尾音（即所对应 P/I 的首音）编号；四类共 48 条变换。",
        },
        {
          id: "w32-kb1", type: "keyboard", badge: "🎹 韦伯恩 Op. 24 衍生三音组构筑",
          prompt: "韦伯恩 Op. 24 十二音列由 4 个 (014) 细胞拼接而成，首三音为 <strong>B3–B♭3–D4（e–t–2）</strong>。请在键盘上点亮这三个起始音。",
          startMidi: 57, endMidi: 72, preferFlat: true, exactMidi: false,
          targetPcs: [11, 10, 2],
          hint: "B(11)、B♭(10)、D(2) 标准化即为原型 (014)。",
          exp: "将 12 音拆成 4 个互为倒影/逆行的 (014) 三音组，称为“衍生序列（Derived Row）”，赋予作品惊人的统一性。",
        },
        {
          id: "w32-b2", type: "builder", badge: "⌨ 节拍调制（Metric Modulation）与集合互补",
          prompt: "检验 20 世纪节奏技法与勋伯格六音组组合性：",
          blanks: [
            { label: "埃利奥特·卡特将旧拍中的三连音时值变为新拍的基准拍，从而平滑换速称为", options: ["节拍调制（Metric Modulation）", "赫米奥拉", "切分音", "自由速度"], ans: "节拍调制（Metric Modulation）" },
            { label: "一条序列前 6 音与另一变换形式前 6 音无重复、恰好拼满 12 个半音称", options: ["六音组组合性（Hexachordal Combinatoriality）", "复调倒影", "全音程序列", "等节奏"], ans: "六音组组合性（Hexachordal Combinatoriality）" },
          ],
          exp: "六音组组合性允许作曲家把两条序列纵向叠加却不致产生局部音级重复，是勋伯格成熟十二音织体的核心秘诀。",
        },
        {
          id: "w32-a1", type: "aural", badge: "🎧 十二音原形 vs. 倒影轮廓听辨",
          prompt: "试听下方六音原形（先大跳下行再上行）紧接其镜像倒影（先大跳上行再下行），辨识该序列配对：",
          play: () => playMelody([69, 60, 64, 63, 67, 68, 63, 72, 68, 69, 65, 64], 290),
          options: ["前 6 音为原形 P，后 6 音为轮廓完全镜像的倒影 I", "完全相同的移位重复", "自然大调音阶上下行", "五声音阶琶音"],
          ans: 0,
          exp: "听觉追踪十二音作品时，抓住特征音程轮廓（大跳方向翻转）即可清晰辨出原形与倒影的对话。",
        },
      ],
    },
  };

  // =========================================================================
  // CHAPTER-SPECIFIC INFINITE PROCEDURAL GENERATORS ("🎲 无限随机变体")
  // Every single one of the 35 chapters generates fresh randomized drills!
  // =========================================================================
  const MAJOR_KEYS_12 = [
    { name: "C 大调", rel: "a 小调", sig: "无升降号", pc: 0, flat: false },
    { name: "G 大调", rel: "e 小调", sig: "1 个升号（F♯）", pc: 7, flat: false },
    { name: "D 大调", rel: "b 小调", sig: "2 个升号（F♯, C♯）", pc: 2, flat: false },
    { name: "A 大调", rel: "f♯ 小调", sig: "3 个升号（F♯, C♯, G♯）", pc: 9, flat: false },
    { name: "E 大调", rel: "c♯ 小调", sig: "4 个升号（F♯, C♯, G♯, D♯）", pc: 4, flat: false },
    { name: "B 大调", rel: "g♯ 小调", sig: "5 个升号", pc: 11, flat: false },
    { name: "F 大调", rel: "d 小调", sig: "1 个降号（B♭）", pc: 5, flat: true },
    { name: "B♭ 大调", rel: "g 小调", sig: "2 个降号（B♭, E♭）", pc: 10, flat: true },
    { name: "E♭ 大调", rel: "c 小调", sig: "3 个降号（B♭, E♭, A♭）", pc: 3, flat: true },
    { name: "A♭ 大调", rel: "f 小调", sig: "4 个降号（B♭, E♭, A♭, D♭）", pc: 8, flat: true },
    { name: "D♭ 大调", rel: "b♭ 小调", sig: "5 个降号", pc: 1, flat: true },
  ];

  const INTERVAL_POOL = [
    { name: "小二度（m2）", semi: 1, inv: "大七度（M7）" },
    { name: "大二度（M2）", semi: 2, inv: "小七度（m7）" },
    { name: "小三度（m3）", semi: 3, inv: "大六度（M6）" },
    { name: "大三度（M3）", semi: 4, inv: "小六度（m6）" },
    { name: "纯四度（P4）", semi: 5, inv: "纯五度（P5）" },
    { name: "增四度（A4）", semi: 6, inv: "减五度（d5）" },
    { name: "纯五度（P5）", semi: 7, inv: "纯四度（P4）" },
    { name: "小六度（m6）", semi: 8, inv: "大三度（M3）" },
    { name: "大六度（M6）", semi: 9, inv: "小三度（m3）" },
    { name: "小七度（m7）", semi: 10, inv: "大二度（M2）" },
    { name: "大七度（M7）", semi: 11, inv: "小二度（m2）" },
  ];

  function genProcedural(chId) {
    // 1. Key signatures & scale degrees (ch1a)
    if (chId === "ch1a") {
      const k = randChoice(MAJOR_KEYS_12);
      const askRel = Math.random() < 0.5;
      if (askRel) {
        const distractors = shuffle(MAJOR_KEYS_12.filter((x) => x.rel !== k.rel)).slice(0, 3).map((x) => x.rel);
        const opts = shuffle([k.rel, ...distractors]);
        return {
          mode: "mcq",
          badge: "🎲 随机调号/关系调",
          prompt: `调号为 <strong>${k.sig}</strong>，其对应的大调为 ${k.name}，请问它的<strong>关系小调</strong>是？`,
          play: () => window.MusicAudio && window.MusicAudio.playScale(midiName(60 + k.pc, k.flat), "major"),
          options: opts,
          ans: opts.indexOf(k.rel),
          exp: `${k.name} 向下数三个半音（小三度）即为关系小调 ${k.rel}。`,
        };
      }
      const degs = [
        { deg: "^2 上主音", semi: 2 }, { deg: "^3 中音", semi: 4 }, { deg: "^4 下属音", semi: 5 },
        { deg: "^5 属音", semi: 7 }, { deg: "^6 下中音", semi: 9 }, { deg: "^7 导音", semi: 11 },
      ];
      const d = randChoice(degs);
      const ansPc = (k.pc + d.semi) % 12;
      const ansName = pcName(ansPc, k.flat);
      const others = shuffle([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].filter((p) => p !== ansPc)).slice(0, 3).map((p) => pcName(p, k.flat));
      const opts = shuffle([ansName, ...others]);
      return {
        mode: "mcq",
        badge: "🎲 随机音级速算",
        prompt: `在 <strong>${k.name}</strong> 中，第 <strong>${d.deg}</strong> 是哪一个音？`,
        play: () => window.MusicAudio && window.MusicAudio.playInterval(60 + k.pc, 60 + k.pc + d.semi, "melodic"),
        options: opts,
        ans: opts.indexOf(ansName),
        exp: `${k.name} 以 ${pcName(k.pc, k.flat)} 为主音，向上 ${d.semi} 个半音为 ${ansName}（${d.deg}）。`,
      };
    }

    // 2. Meters (ch1b)
    if (chId === "ch1b") {
      const meters = [
        { sig: "2/4", ans: "单二拍子 · 四分音符为一拍", exp: "2 拍，每拍二分（2 个八分音符）。" },
        { sig: "3/4", ans: "单三拍子 · 四分音符为一拍", exp: "3 拍，每拍二分。" },
        { sig: "4/4", ans: "单四拍子 · 四分音符为一拍", exp: "4 拍，每拍二分。" },
        { sig: "2/2", ans: "单二拍子 · 二分音符为一拍", exp: "二二拍（Alla breve），以二分音符为一拍。" },
        { sig: "6/8", ans: "复二拍子 · 附点四分音符为一拍", exp: "6÷3=2 拍，3 个八分音符合成附点四分音符。" },
        { sig: "9/8", ans: "复三拍子 · 附点四分音符为一拍", exp: "9÷3=3 拍，每拍为附点四分音符。" },
        { sig: "12/8", ans: "复四拍子 · 附点四分音符为一拍", exp: "12÷3=4 拍，每拍为附点四分音符。" },
        { sig: "6/4", ans: "复二拍子 · 附点二分音符为一拍", exp: "6÷3=2 拍，3 个四分音符合成附点二分音符。" },
        { sig: "5/8", ans: "不对称拍子 · 3+2 或 2+3 混合拍", exp: "同时包含二分拍与三分拍的不对称拍子。" },
        { sig: "7/8", ans: "不对称拍子 · 2+2+3 或 3+2+2 混合拍", exp: "7 个八分音符组成两个短拍与一个长拍。" },
      ];
      const m = randChoice(meters);
      const opts = shuffle([m.ans, ...shuffle(meters.filter((x) => x.sig !== m.sig)).slice(0, 3).map((x) => x.ans)]);
      return {
        mode: "mcq",
        badge: "🎲 随机拍号分类",
        prompt: `拍号 <strong>${m.sig}</strong> 属于哪一类节拍，且单位拍时值是什么？`,
        options: opts,
        ans: opts.indexOf(m.ans),
        exp: `${m.sig}：${m.exp}`,
      };
    }

    // 3. Intervals & inversions (ch1c)
    if (chId === "ch1c") {
      const iv = randChoice(INTERVAL_POOL);
      const root = 60 + Math.floor(Math.random() * 8);
      if (Math.random() < 0.5) {
        const opts = shuffle([iv.inv, ...shuffle(INTERVAL_POOL.filter((x) => x.inv !== iv.inv)).slice(0, 3).map((x) => x.inv)]);
        return {
          mode: "mcq",
          badge: "🎲 随机音程转位",
          prompt: `请问 <strong>${iv.name}</strong> 转位之后得到的音程是？`,
          play: () => window.MusicAudio && window.MusicAudio.playInterval(root, root + iv.semi, "both"),
          options: opts,
          ans: opts.indexOf(iv.inv),
          exp: `音程转位定律：度数相加等于 9，性质大↔小、增↔减、纯↔纯，故 ${iv.name} 转位为 ${iv.inv}。`,
        };
      }
      const opts = shuffle([iv.name, ...shuffle(INTERVAL_POOL.filter((x) => x.name !== iv.name)).slice(0, 3).map((x) => x.name)]);
      return {
        mode: "mcq",
        badge: "🎲 随机音程听辨与计算",
        prompt: `试听下方音程（由 ${midiName(root)} 向上至 ${midiName(root + iv.semi)}，共 ${iv.semi} 个半音），辨别其名称：`,
        play: () => window.MusicAudio && window.MusicAudio.playInterval(root, root + iv.semi, "both"),
        options: opts,
        ans: opts.indexOf(iv.name),
        exp: `${midiName(root)} 到 ${midiName(root + iv.semi)} 跨度 ${iv.semi} 个半音，为 ${iv.name}。`,
      };
    }

    // 4. Chords & inversions (ch3)
    if (chId === "ch3") {
      const types = [
        { name: "大三和弦", pcs: [0, 4, 7] },
        { name: "小三和弦", pcs: [0, 3, 7] },
        { name: "减三和弦", pcs: [0, 3, 6] },
        { name: "增三和弦", pcs: [0, 4, 8] },
        { name: "属七和弦（Mm⁷）", pcs: [0, 4, 7, 10] },
        { name: "大七和弦（MM⁷）", pcs: [0, 4, 7, 11] },
        { name: "小七和弦（mm⁷）", pcs: [0, 3, 7, 10] },
        { name: "半减七和弦（ø⁷）", pcs: [0, 3, 6, 10] },
        { name: "减七和弦（°⁷）", pcs: [0, 3, 6, 9] },
      ];
      const t = randChoice(types);
      const root = 60 + Math.floor(Math.random() * 8);
      const notes = t.pcs.map((p) => root + p);
      const opts = shuffle([t.name, ...shuffle(types.filter((x) => x.name !== t.name)).slice(0, 3).map((x) => x.name)]);
      return {
        mode: "mcq",
        badge: "🎲 随机和弦拼写与听辨",
        prompt: `试听并分析下方和弦音高 <strong>${notes.map((n) => midiName(n)).join(" – ")}</strong>，判断其和弦性质：`,
        play: () => window.MusicAudio && window.MusicAudio.playChordArpAndBlock(notes),
        options: opts,
        ans: opts.indexOf(t.name),
        exp: `根音 ${midiName(root)} 叠加半音结构 [${t.pcs.join(",")}]，准确构成 ${t.name}。`,
      };
    }

    // 5. Applied dominants in any key (ch17)
    if (chId === "ch17") {
      const k = randChoice(MAJOR_KEYS_12.slice(0, 9));
      const targets = [
        { rn: "V", semi: 7, label: "V/V（重属）" },
        { rn: "ii", semi: 2, label: "V/ii" },
        { rn: "IV", semi: 5, label: "V/IV" },
        { rn: "vi", semi: 9, label: "V/vi" },
        { rn: "iii", semi: 4, label: "V/iii" },
      ];
      const tg = randChoice(targets);
      const secRootPc = (k.pc + tg.semi + 7) % 12; // fifth above target
      const chordPcs = [secRootPc, (secRootPc + 4) % 12, (secRootPc + 7) % 12, (secRootPc + 10) % 12];
      const notes = [60 + secRootPc, 60 + secRootPc + 4, 60 + secRootPc + 7, 60 + secRootPc + 10];
      const ans = `V⁷/${tg.rn}`;
      const opts = shuffle([ans, ...shuffle(targets.filter((x) => x.rn !== tg.rn)).slice(0, 3).map((x) => `V⁷/${x.rn}`)]);
      return {
        mode: "mcq",
        badge: "🎲 随机全调副属七识别",
        prompt: `在 <strong>${k.name}</strong> 中，出现属七和弦 <strong>${chordPcs.map((p) => pcName(p, k.flat)).join("–")}</strong>，请辨别其副属标记：`,
        play: () => playChordsSeq([notes, [60 + ((k.pc + tg.semi) % 12), 64 + ((k.pc + tg.semi) % 12), 67 + ((k.pc + tg.semi) % 12)]], 900),
        options: opts,
        ans: opts.indexOf(ans),
        exp: `${pcName(secRootPc, k.flat)}⁷ 的下方五度目标为 ${pcName((k.pc + tg.semi) % 12, k.flat)}，即 ${k.name} 的 ${tg.rn} 级，故标为 ${ans}。`,
      };
    }

    // 6. Pivot-chord modulation calculator (ch18)
    if (chId === "ch18") {
      const pairs = [
        { from: "C 大调", to: "G 大调（属调）", chord: "a 小三和弦（A–C–E）", ans: "C: vi = G: ii", dist: ["C: ii = G: vi", "C: IV = G: I", "C: iii = G: ii"] },
        { from: "G 大调", to: "D 大调（属调）", chord: "e 小三和弦（E–G–B）", ans: "G: vi = D: ii", dist: ["G: iii = D: ii", "G: ii = D: vi", "G: IV = D: V"] },
        { from: "F 大调", to: "C 大调（属调）", chord: "d 小三和弦（D–F–A）", ans: "F: vi = C: ii", dist: ["F: ii = C: vi", "F: iii = C: IV", "F: I = C: V"] },
        { from: "C 大调", to: "a 小调（关系小调）", chord: "F 大三和弦（F–A–C）", ans: "C: IV = a: VI", dist: ["C: vi = a: IV", "C: V = a: VII", "C: ii = a: iv"] },
        { from: "C 大调", to: "F 大调（下属调）", chord: "d 小三和弦（D–F–A）", ans: "C: ii = F: vi", dist: ["C: vi = F: ii", "C: IV = F: V", "C: iii = F: vi"] },
        { from: "D 大调", to: "b 小调（关系小调）", chord: "G 大三和弦（G–B–D）", ans: "D: IV = b: VI", dist: ["D: V = b: VI", "D: vi = b: IV", "D: ii = b: iv"] },
        { from: "B♭ 大调", to: "F 大调（属调）", chord: "g 小三和弦（G–B♭–D）", ans: "B♭: vi = F: ii", dist: ["B♭: ii = F: vi", "B♭: IV = F: I", "B♭: iii = F: vi"] },
      ];
      const p = randChoice(pairs);
      const opts = shuffle([p.ans, ...p.dist]);
      return {
        mode: "mcq",
        badge: "🎲 随机共同和弦计算",
        prompt: `由 <strong>${p.from}</strong> 转调至 <strong>${p.to}</strong>，采用 <strong>${p.chord}</strong> 作为共同和弦，应如何标注？`,
        options: opts,
        ans: opts.indexOf(p.ans),
        exp: `在旧调与新调中分别计算该三和弦音级，可得双调枢轴 ${p.ans}。`,
      };
    }

    // 7. Neapolitan & Augmented 6ths in any key (ch23 / ch24)
    if (chId === "ch23" || chId === "ch24") {
      const k = randChoice(MAJOR_KEYS_12.slice(0, 9));
      if (chId === "ch23") {
        const b2 = (k.pc + 1) % 12;
        const p4 = (k.pc + 5) % 12;
        const b6 = (k.pc + 8) % 12;
        const ans = `${pcName(b2, true)} 大三和弦（低音 ${pcName(p4, true)}）`;
        const opts = shuffle([
          ans,
          `${pcName((k.pc + 2) % 12, k.flat)} 减三和弦（低音 ${pcName(p4, true)}）`,
          `${pcName(b6, true)} 大三和弦（低音 ${pcName(k.pc, true)}）`,
          `${pcName((k.pc + 7) % 12, k.flat)} 属七和弦`,
        ]);
        const notes = [53 + p4 - 5, 53 + b6 - 5, 60 + b2];
        return {
          mode: "mcq",
          badge: "🎲 全调拿波里六和弦速拼",
          prompt: `在以 <strong>${pcName(k.pc, k.flat)}</strong> 为主音的小调中，拿波里六和弦（N⁶）的构成与低音应是？`,
          play: () => playChordsSeq([notes, [55 + ((k.pc + 7) % 12) - 7, 59 + ((k.pc + 7) % 12) - 7, 62 + ((k.pc + 7) % 12) - 7]], 950),
          options: opts,
          ans: opts.indexOf(ans),
          exp: `拿波里六和弦为建立在降低 ♭^2（${pcName(b2, true)}）上的大三和弦，第一转位以 ^4（${pcName(p4, true)}）为低音。`,
        };
      } else {
        const kinds = [
          { name: "意大利增六（It⁺⁶）", extra: [], desc: "♭^6 – ^1 – ♯^4" },
          { name: "法国增六（Fr⁺⁶）", extra: [2], desc: "♭^6 – ^1 – ^2 – ♯^4" },
          { name: "德国增六（Ger⁺⁶）", extra: [3], desc: "♭^6 – ^1 – ♭^3 – ♯^4" },
        ];
        const kind = randChoice(kinds);
        const b6 = (k.pc + 8) % 12;
        const s4 = (k.pc + 6) % 12;
        const pcs = [b6, k.pc, ...kind.extra.map((e) => (k.pc + e) % 12), s4];
        const spelling = pcs.map((p, idx) => pcName(p, idx !== pcs.length - 1)).join(" – ");
        const notes = [56 + (b6 - 8), 60 + k.pc, ...kind.extra.map((e) => 60 + k.pc + e), 66 + (s4 - 6)];
        const opts = shuffle(["意大利增六（It⁺⁶）", "法国增六（Fr⁺⁶）", "德国增六（Ger⁺⁶）", "拿波里六和弦（N⁶）"]);
        return {
          mode: "mcq",
          badge: "🎲 全调增六和弦辨识",
          prompt: `在主音为 <strong>${pcName(k.pc, k.flat)}</strong> 的调性中，试听并分析构成音 <strong>${spelling}</strong>，它属于哪种增六和弦？`,
          play: () => window.MusicAudio && window.MusicAudio.playChordArpAndBlock(notes),
          options: opts,
          ans: opts.indexOf(kind.name),
          exp: `由音级骨架 ${kind.desc} 立即判定为 ${kind.name}。`,
        };
      }
    }

    // 8. Exact Algorithmic Pitch-Class Set Generator (ch31)
    if (chId === "ch31") {
      const trichords = [
        [0, 1, 2], [0, 1, 3], [0, 1, 4], [0, 1, 5], [0, 1, 6],
        [0, 2, 4], [0, 2, 5], [0, 2, 6], [0, 2, 7], [0, 3, 6], [0, 3, 7], [0, 4, 8],
      ];
      const base = randChoice(trichords);
      const t = Math.floor(Math.random() * 12);
      const doInv = Math.random() < 0.5;
      const raw = shuffle(base.map((x) => (((doInv ? 12 - x : x) + t) % 12 + 12) % 12));
      const no = computeNormalOrder(raw);
      const pf = computePrimeForm(raw);
      const icv = computeICV(raw);
      const ansPf = fmtPCSet(pf, "()");
      const distPfs = shuffle(trichords.map((x) => fmtPCSet(x, "()")).filter((s) => s !== ansPf)).slice(0, 3);
      const opts = shuffle([ansPf, ...distPfs]);
      return {
        mode: "mcq",
        badge: "🎲 随机音级集合原型计算",
        prompt: `已知无序音级集合 <strong>{${raw.map((x) => (x === 10 ? "t" : x === 11 ? "e" : x)).join(", ")}}</strong>（对应音名 ${raw.map((x) => pcName(x)).join(", ")}），请问它的<strong>原型形式（Prime Form）</strong>是？`,
        play: () => window.MusicAudio && window.MusicAudio.playChordArpAndBlock(no.map((x, i) => 60 + x + (i > 0 && x < no[0] ? 12 : 0))),
        options: opts,
        ans: opts.indexOf(ansPf),
        exp: `标准序为 ${fmtPCSet(no, "[]")} → 归零并与倒影择最左紧凑得原型形式 ${ansPf}，音程类向量 ICV = <${icv.join("")}>。`,
      };
    }

    // 9. Exact Algorithmic Twelve-Tone Row Transform Generator (ch32)
    if (chId === "ch32") {
      const row = shuffle([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);
      const head = row.slice(0, 4);
      const n = 1 + Math.floor(Math.random() * 11);
      const isInv = Math.random() < 0.5;
      const fmt4 = (a) => "⟨" + a.map((x) => (x === 10 ? "t" : x === 11 ? "e" : x)).join(", ") + "⟩";
      const diff = ((n - row[0]) % 12 + 12) % 12;
      const target = isInv
        ? head.map((x) => ((n - (x - row[0])) % 12 + 12) % 12)
        : head.map((x) => (x + diff) % 12);
      const ans = fmt4(target);
      const fake1 = fmt4(head.map((x) => (x + ((diff + 1) % 12)) % 12));
      const fake2 = fmt4(head.map((x) => ((n - (x - row[0]) + 2) % 12 + 12) % 12));
      const fake3 = fmt4(target.slice().reverse());
      const opts = shuffle(Array.from(new Set([ans, fake1, fake2, fake3])));
      while (opts.length < 4) opts.push(fmt4(head.map((x) => (x + opts.length + 3) % 12)));
      const opLabel = isInv ? `I${n === 10 ? "t" : n === 11 ? "e" : n}` : `P${n === 10 ? "t" : n === 11 ? "e" : n}`;
      return {
        mode: "mcq",
        badge: "🎲 随机十二音列变换计算",
        prompt: `已知原形序列前 4 音为 <strong>${fmt4(head)}</strong>，请求出变换序列 <strong>${opLabel}</strong> 的前 4 个音级：`,
        play: () => playMelody(target.map((x) => 60 + x), 320),
        options: opts,
        ans: opts.indexOf(ans),
        exp: isInv
          ? `${opLabel} 以 ${n} 起首并翻转每个音程方向，计算得 ${ans}。`
          : `${opLabel} 将原序列整体平移 +${diff}（mod 12），得 ${ans}。`,
      };
    }

    // 10. Modal / Post-tonal scales (ch30 / ch28 / ch29)
    if (chId === "ch30" || chId === "ch28" || chId === "ch29") {
      const modes = [
        { name: "多利亚调式（Dorian）", ints: [0, 2, 3, 5, 7, 9, 10, 12], desc: "自然小调升高第 6 音" },
        { name: "弗里吉亚调式（Phrygian）", ints: [0, 1, 3, 5, 7, 8, 10, 12], desc: "自然小调降低第 2 音" },
        { name: "利底亚调式（Lydian）", ints: [0, 2, 4, 6, 7, 9, 11, 12], desc: "自然大调升高第 4 音" },
        { name: "混合利底亚调式（Mixolydian）", ints: [0, 2, 4, 5, 7, 9, 10, 12], desc: "自然大调降低第 7 音" },
        { name: "全音阶（Whole-Tone）", ints: [0, 2, 4, 6, 8, 10, 12], desc: "相邻皆大二度，无半音" },
        { name: "八声音阶（Octatonic）", ints: [0, 1, 3, 4, 6, 7, 9, 10, 12], desc: "半音与全音严格交替" },
      ];
      const m = randChoice(modes);
      const root = 60 + Math.floor(Math.random() * 6);
      const opts = shuffle([m.name, ...shuffle(modes.filter((x) => x.name !== m.name)).slice(0, 3).map((x) => x.name)]);
      return {
        mode: "mcq",
        badge: "🎲 随机调式与对称音阶听辨",
        prompt: `点击试听以 <strong>${midiName(root)}</strong> 为中心音的音阶，辨识其调式或对称音阶集合：`,
        play: () => playMelody(m.ints.map((s) => root + s), 270),
        options: opts,
        ans: opts.indexOf(m.name),
        exp: `${m.name} 的核心特征是：${m.desc}。`,
      };
    }

    // 11. Diatonic / Chromatic Harmonic Progression Ear + Function Generator (ch2, ch4..ch16, mi, ch19..ch22, ch25..ch27)
    const key = randChoice(MAJOR_KEYS_12.slice(0, 7));
    const rootM = 48 + key.pc;
    const harmonicScenarios = [
      {
        tag: "ch5,ch6,ch15",
        name: "完全正格终止（I – V⁷ – I）",
        chords: [[rootM, rootM + 7, rootM + 16, rootM + 24], [rootM + 7, rootM + 17, rootM + 26, rootM + 23], [rootM, rootM + 16, rootM + 19, rootM + 24]],
        exp: "原位 V⁷ 解决至高音落主音 ^1 的原位 I，构成闭合度最高的完全正格终止（PAC）。",
      },
      {
        tag: "ch7,ch8",
        name: "主功能经过扩展（I – V⁴₃ – I⁶）",
        chords: [[rootM, rootM + 7, rootM + 16, rootM + 24], [rootM + 2, rootM + 7, rootM + 17, rootM + 23], [rootM + 4, rootM + 7, rootM + 16, rootM + 24]],
        exp: "低音级进上行 ^1–^2–^3，以二转属七 V⁴₃ 流畅连接 I 与 I⁶。",
      },
      {
        tag: "ch9,ch12",
        name: "完整乐句模型（I – ii⁶₅ – V – I）",
        chords: [[rootM, rootM + 7, rootM + 16, rootM + 24], [rootM + 5, rootM + 9, rootM + 14, rootM + 24], [rootM + 7, rootM + 11, rootM + 14, rootM + 23], [rootM, rootM + 12, rootM + 16, rootM + 24]],
        exp: "典型 T → PD(ii⁶₅) → D(V) → T 乐句模型。",
      },
      {
        tag: "ch11",
        name: "终止四六进行（ii⁶ – Cad⁶₄ – V – I）",
        chords: [[rootM + 5, rootM + 9, rootM + 14, rootM + 26], [rootM + 7, rootM + 16, rootM + 19, rootM + 24], [rootM + 7, rootM + 14, rootM + 19, rootM + 23], [rootM, rootM + 16, rootM + 19, rootM + 24]],
        exp: "属低音上 6–4 下行解决至 5–3，呈现极具仪式感的终止四六和弦。",
      },
      {
        tag: "ch13,ch14",
        name: "阻碍进行（I – ii⁶ – V⁷ – vi）",
        chords: [[rootM, rootM + 7, rootM + 16, rootM + 24], [rootM + 5, rootM + 9, rootM + 14, rootM + 26], [rootM + 7, rootM + 17, rootM + 14, rootM + 23], [rootM + 9, rootM + 16, rootM + 12, rootM + 24]],
        exp: "V⁷ 意外落向重复三音的 vi，制造出延缓完结的阻碍终止。",
      },
      {
        tag: "ch21,ch22",
        name: "调式交替变格进行（I – IV – iv – I）",
        chords: [[rootM, rootM + 7, rootM + 16, rootM + 24], [rootM + 5, rootM + 12, rootM + 17, rootM + 21], [rootM + 5, rootM + 12, rootM + 17, rootM + 20], [rootM, rootM + 12, rootM + 16, rootM + 19]],
        exp: "大下属 IV 经半音下行转为借用小下属 iv，温柔收束回主和弦。",
      },
    ];
    const picked = randChoice(harmonicScenarios);
    const opts = shuffle([picked.name, ...shuffle(harmonicScenarios.filter((x) => x.name !== picked.name)).slice(0, 3).map((x) => x.name)]);
    return {
      mode: "mcq",
      badge: `🎲 随机全调和声实战（${key.name}）`,
      prompt: `点击试听下方移调至 <strong>${key.name}</strong> 的四部和声片段，听辨其进行结构与和声功能：`,
      play: () => playChordsSeq(picked.chords, 880),
      options: opts,
      ans: opts.indexOf(picked.name),
      exp: `${key.name}：${picked.exp}`,
    };
  }

  // =========================================================================
  // WORKBOOK MOUNTING & INTERACTIVE RENDERING ENGINE
  // =========================================================================
  let activeMidiHandler = null;

  function mountWorkbook(container, chId, opts = {}) {
    if (!container) return;
    const bank = WORKBOOK_BANK[chId];
    if (!bank) {
      container.innerHTML = "";
      return;
    }

    const compact = !!opts.compact;
    const quizId = chId === "mi" ? "quiz-mi" : chId.replace(/^ch/, "quiz-");
    let activeTab = opts.initialTab || "all"; // "all" | "hands" | "aural" | "proc"
    let procItem = genProcedural(chId);
    let procChosen = null;

    // Per-task ephemeral interaction state
    const taskState = {};
    bank.tasks.forEach((t) => {
      if (t.type === "keyboard") {
        taskState[t.id] = { selected: [], checked: false, ok: false };
      } else if (t.type === "progression") {
        taskState[t.id] = { filled: new Array(t.answers.length).fill(null), activeSlot: 0, checked: false, ok: false };
      } else if (t.type === "audit") {
        taskState[t.id] = { col: null, rule: null, checked: false, ok: false };
      } else if (t.type === "builder") {
        taskState[t.id] = { chosen: new Array(t.blanks.length).fill(null), checked: false, ok: false };
      } else if (t.type === "aural") {
        taskState[t.id] = { chosen: null, ok: false };
      }
    });

    function getSolvedCount() {
      const s = store.solved[chId] || [];
      return bank.tasks.filter((t) => s.includes(t.id)).length;
    }

    function renderTaskCard(t, idx) {
      const st = taskState[t.id];
      const alreadyDone = (store.solved[chId] || []).includes(t.id);
      const doneTag = alreadyDone ? `<span class="wb-done-pill">✓ 已掌握</span>` : "";

      if (t.type === "keyboard") {
        const staffCols = [{ notes: st.selected, label: st.selected.length ? st.selected.map((m) => midiName(m, t.preferFlat)).join(" ") : "点击下方琴键或弹奏 MIDI" }];
        return `
          <div class="wb-task-card" data-tid="${t.id}">
            <div class="wb-task-top">
              <span class="wb-type-badge">${t.badge}</span>
              ${doneTag}
            </div>
            <div class="wb-task-prompt"><strong>练习 ${idx + 1}：</strong>${t.prompt}</div>
            <div class="wb-kb-stage">
              <div class="wb-kb-staff">${renderMultiStaffSVG(staffCols, { preferFlat: t.preferFlat, barlines: false, colWidth: 220 })}</div>
              ${renderMiniPiano(st.selected, t.startMidi, t.endMidi, t.preferFlat)}
            </div>
            <div class="wb-task-actions">
              <button type="button" class="lab-btn primary" data-kb-check="${t.id}">✓ 核验答案</button>
              <button type="button" class="lab-btn" data-kb-play="${t.id}">▶ 试听已选音</button>
              <button type="button" class="lab-btn ghost" data-kb-clear="${t.id}">清空重写</button>
              <button type="button" class="lab-btn ghost" data-kb-hint="${t.id}">💡 提示</button>
            </div>
            <div class="wb-hint-box hidden" id="hint-${opts.prefix || "main"}-${t.id}">${t.hint}</div>
            ${st.checked ? `<div class="quiz-exp ${st.ok ? "ok" : "err"}">${st.ok ? "✓ 完全正确！" : "✕ 音高尚未完全匹配，请对照提示调整后重试。"} ${st.ok ? t.exp : ""}</div>` : ""}
          </div>
        `;
      }

      if (t.type === "progression") {
        let blankIdx = 0;
        const slotsHtml = t.given
          .map((g, ci) => {
            if (g !== null) {
              return `<div class="wb-prog-slot fixed"><span class="wb-prog-lbl">${esc(t.labels[ci])}</span><strong>${esc(g)}</strong></div>`;
            }
            const bi = blankIdx++;
            const val = st.filled[bi];
            let cls = "wb-prog-slot blank";
            if (st.activeSlot === bi && !st.checked) cls += " active";
            if (st.checked) cls += val === t.answers[bi] ? " ok" : " err";
            return `<button type="button" class="${cls}" data-prog-slot="${t.id}" data-bi="${bi}"><span class="wb-prog-lbl">${esc(t.labels[ci])}</span><strong>${val ? esc(val) : "？"}</strong></button>`;
          })
          .join(`<span class="wb-prog-arrow">→</span>`);

        const staffCols = t.chords.map((c, ci) => ({ notes: c, label: t.labels[ci] }));
        return `
          <div class="wb-task-card" data-tid="${t.id}">
            <div class="wb-task-top">
              <span class="wb-type-badge">${t.badge}</span>
              ${doneTag}
            </div>
            <div class="wb-task-prompt"><strong>练习 ${idx + 1}：</strong>${t.prompt}</div>
            <div class="wb-staff-scroll">${renderMultiStaffSVG(staffCols, { colWidth: 74 })}</div>
            <div class="wb-prog-row">${slotsHtml}</div>
            <div class="wb-palette-row">
              ${t.palette.map((sym) => `<button type="button" class="wb-sym-btn" data-prog-sym="${t.id}" data-sym="${esc(sym)}">${esc(sym)}</button>`).join("")}
            </div>
            <div class="wb-task-actions">
              <button type="button" class="lab-btn" data-prog-play="${t.id}">▶ 试听四部进行</button>
              <button type="button" class="lab-btn primary" data-prog-check="${t.id}">✓ 核验进行</button>
              <button type="button" class="lab-btn ghost" data-prog-clear="${t.id}">重置填空</button>
            </div>
            ${st.checked ? `<div class="quiz-exp ${st.ok ? "ok" : "err"}">${st.ok ? "✓ 进行分析完全准确！" : `✕ 部分槽位有误（参考答案：${t.answers.join(" → ")}）。`} ${t.exp}</div>` : ""}
          </div>
        `;
      }

      if (t.type === "audit") {
        const cols = t.columns.map((c, ci) => {
          let hl = null;
          if (st.checked) {
            if (ci === t.targetCol) hl = "ok";
            else if (ci === st.col) hl = "err";
          } else if (ci === st.col) {
            hl = "sel";
          }
          return { ...c, highlight: hl };
        });
        return `
          <div class="wb-task-card" data-tid="${t.id}">
            <div class="wb-task-top">
              <span class="wb-type-badge">${t.badge}</span>
              ${doneTag}
            </div>
            <div class="wb-task-prompt"><strong>练习 ${idx + 1}：</strong>${t.prompt}</div>
            <div class="wb-staff-scroll">${renderMultiStaffSVG(cols, { trebleOnly: !!t.trebleOnly, colWidth: 88 })}</div>
            <div class="wb-audit-step">
              <div class="wb-audit-lbl">第一步：点选存在违规/目标现象的谱例位置</div>
              <div class="wb-audit-cols">
                ${t.columns.map((c, ci) => `<button type="button" class="wb-sym-btn ${st.col === ci ? "sel" : ""}" data-aud-col="${t.id}" data-ci="${ci}">${esc(c.label)}</button>`).join("")}
              </div>
            </div>
            <div class="wb-audit-step">
              <div class="wb-audit-lbl">第二步：选择对应的乐理规则诊断</div>
              <div class="quiz-opts">
                ${t.ruleOptions.map((r, ri) => {
                  let cls = "quiz-opt";
                  if (st.checked) {
                    if (ri === t.ansRule) cls += " correct";
                    else if (ri === st.rule) cls += " wrong";
                  } else if (st.rule === ri) cls += " selected-opt";
                  return `<button type="button" class="${cls}" data-aud-rule="${t.id}" data-ri="${ri}">${String.fromCharCode(65 + ri)}. ${r}</button>`;
                }).join("")}
              </div>
            </div>
            <div class="wb-task-actions">
              <button type="button" class="lab-btn" data-aud-play="${t.id}">▶ 试听乐谱片段</button>
              <button type="button" class="lab-btn primary" data-aud-check="${t.id}">✓ 提交诊断</button>
              <button type="button" class="lab-btn ghost" data-aud-reset="${t.id}">重置</button>
            </div>
            ${st.checked ? `<div class="quiz-exp ${st.ok ? "ok" : "err"}">${st.ok ? "✓ 定位与规则诊断全部命中！" : `✕ 正确定位为「${t.columns[t.targetCol].label}」，请对照规则复盘。`} ${t.exp}</div>` : ""}
          </div>
        `;
      }

      if (t.type === "builder") {
        return `
          <div class="wb-task-card" data-tid="${t.id}">
            <div class="wb-task-top">
              <span class="wb-type-badge">${t.badge}</span>
              ${doneTag}
            </div>
            <div class="wb-task-prompt"><strong>练习 ${idx + 1}：</strong>${t.prompt}</div>
            <div class="wb-builder-rows">
              ${t.blanks.map((bl, bi) => {
                const chosen = st.chosen[bi];
                const rowStatus = st.checked ? (chosen === bl.ans ? "ok" : "err") : "";
                return `
                  <div class="wb-builder-row ${rowStatus}">
                    <div class="wb-builder-lbl">${esc(bl.label)}</div>
                    <div class="wb-builder-opts">
                      ${bl.options.map((op) => {
                        let cls = "wb-sym-btn";
                        if (st.checked) {
                          if (op === bl.ans) cls += " ok";
                          else if (op === chosen) cls += " err";
                        } else if (op === chosen) cls += " sel";
                        return `<button type="button" class="${cls}" data-bld-tid="${t.id}" data-bi="${bi}" data-val="${esc(op)}">${esc(op)}</button>`;
                      }).join("")}
                    </div>
                  </div>
                `;
              }).join("")}
            </div>
            <div class="wb-task-actions">
              <button type="button" class="lab-btn primary" data-bld-check="${t.id}">✓ 核验全部填空</button>
              <button type="button" class="lab-btn ghost" data-bld-reset="${t.id}">重置</button>
            </div>
            ${st.checked ? `<div class="quiz-exp ${st.ok ? "ok" : "err"}">${st.ok ? "✓ 全部推导准确无误！" : "✕ 存在错漏，绿色高亮项为标准答案。"} ${t.exp}</div>` : ""}
          </div>
        `;
      }

      // aural
      return `
        <div class="wb-task-card" data-tid="${t.id}">
          <div class="wb-task-top">
            <span class="wb-type-badge">${t.badge}</span>
            ${doneTag}
          </div>
          <div class="wb-task-prompt"><strong>练习 ${idx + 1}：</strong>${t.prompt}
            <button type="button" class="btn-quiz-audio" data-aur-play="${t.id}">▶ 试听本章音响</button>
          </div>
          <div class="quiz-opts">
            ${t.options.map((op, oi) => {
              let cls = "quiz-opt";
              if (st.chosen !== null) {
                if (oi === t.ans) cls += " correct";
                else if (oi === st.chosen) cls += " wrong";
              }
              return `<button type="button" class="${cls}" data-aur-tid="${t.id}" data-oi="${oi}" ${st.chosen !== null ? "disabled" : ""}>${String.fromCharCode(65 + oi)}. ${op}</button>`;
            }).join("")}
          </div>
          ${st.chosen !== null ? `<div class="quiz-exp ${st.ok ? "ok" : "err"}">${st.ok ? "✓ 听辨准确！" : "✕ 听辨有误，可再次试听对比。"} ${t.exp}</div>` : ""}
        </div>
      `;
    }

    function renderProceduralCard() {
      const pStats = store.proc[chId] || { total: 0, correct: 0 };
      const isDone = procChosen !== null;
      return `
        <div class="wb-task-card wb-proc-card">
          <div class="wb-task-top">
            <span class="wb-type-badge proc">${procItem.badge}</span>
            <span class="wb-proc-stat">本章随机刷题累计：${pStats.correct} / ${pStats.total} 正确</span>
          </div>
          <div class="wb-task-prompt">${procItem.prompt}
            ${procItem.play ? `<button type="button" class="btn-quiz-audio" id="btn-proc-play-${opts.prefix || "main"}">▶ 试听本题示范</button>` : ""}
          </div>
          <div class="quiz-opts">
            ${procItem.options.map((op, oi) => {
              let cls = "quiz-opt";
              if (isDone) {
                if (oi === procItem.ans) cls += " correct";
                else if (oi === procChosen) cls += " wrong";
              }
              return `<button type="button" class="${cls}" data-proc-oi="${oi}" ${isDone ? "disabled" : ""}>${String.fromCharCode(65 + oi)}. ${op}</button>`;
            }).join("")}
          </div>
          ${isDone ? `<div class="quiz-exp ${procChosen === procItem.ans ? "ok" : "err"}">${procChosen === procItem.ans ? "✓ 回答正确！" : "✕ 回答有误。"} ${procItem.exp}</div>` : ""}
          <div class="wb-task-actions">
            <button type="button" class="lab-btn primary" data-proc-next="1">🎲 生成下一道新变体</button>
          </div>
        </div>
      `;
    }

    function render() {
      const solved = getSolvedCount();
      const total = bank.tasks.length;
      const pct = Math.round((solved / total) * 100);
      const filtered = bank.tasks
        .map((t, i) => ({ t, i }))
        .filter(({ t }) => {
          if (activeTab === "all") return true;
          if (activeTab === "hands") return t.type !== "aural";
          if (activeTab === "aural") return t.type === "aural";
          return false;
        });

      container.innerHTML = `
        <div class="wb-card ${compact ? "compact" : ""}">
          <div class="wb-card-head">
            <div>
              <span class="lab-badge">与本章正文 1:1 同步 · 多模态互动练习册</span>
              <h3>📝 本章同步交互式习题册</h3>
              <div class="wb-subtitle">${esc(bank.subtitle)}</div>
            </div>
            <div class="wb-progress-box">
              <div class="wb-prog-nums">已掌握 <strong>${solved}/${total}</strong> 实操题 (${pct}%)</div>
              <div class="wb-prog-bar"><div class="wb-prog-fill" style="width:${pct}%"></div></div>
            </div>
          </div>

          <div class="wb-tab-bar">
            <button type="button" class="wb-tab ${activeTab === "all" ? "active" : ""}" data-wbtab="all">全部实操 (${total})</button>
            <button type="button" class="wb-tab ${activeTab === "hands" ? "active" : ""}" data-wbtab="hands">🎹 构筑 / 分析 / 排错</button>
            <button type="button" class="wb-tab ${activeTab === "aural" ? "active" : ""}" data-wbtab="aural">🎧 本章听辨</button>
            <button type="button" class="wb-tab ${activeTab === "proc" ? "active" : ""}" data-wbtab="proc">🎲 无限随机变体</button>
            ${!compact ? `<button type="button" class="wb-tab ghost-jump" data-wb-jump-quiz="1">↓ 章节概念自测 (5题)</button>` : ""}
          </div>

          <div class="wb-task-list">
            ${activeTab === "proc"
              ? renderProceduralCard()
              : filtered.map(({ t, i }) => renderTaskCard(t, i)).join("") + (activeTab === "all" ? renderProceduralCard() : "")
            }
          </div>
        </div>
      `;

      // Register active MIDI handler for the first visible keyboard task
      const firstKb = bank.tasks.find((t) => t.type === "keyboard");
      if (firstKb) {
        activeMidiHandler = (midi) => {
          const st = taskState[firstKb.id];
          if (!st) return;
          if (!container.isConnected) return;
          const idx = st.selected.indexOf(midi);
          if (idx >= 0) st.selected.splice(idx, 1);
          else st.selected.push(midi);
          st.checked = false;
          render();
        };
      }

      // Bind tabs
      container.querySelectorAll("[data-wbtab]").forEach((b) => {
        b.onclick = () => {
          activeTab = b.dataset.wbtab;
          render();
        };
      });
      const jumpQ = container.querySelector("[data-wb-jump-quiz]");
      if (jumpQ) {
        jumpQ.onclick = () => {
          if (window.LaitzApp && window.LaitzApp.scrollToQuiz) {
            window.LaitzApp.scrollToQuiz(quizId);
          }
        };
      }

      // Bind mini-piano keys
      container.querySelectorAll(".wb-task-card").forEach((card) => {
        const tid = card.dataset.tid;
        if (!tid) return;
        const task = bank.tasks.find((x) => x.id === tid);
        if (!task || task.type !== "keyboard") return;
        const st = taskState[tid];
        card.querySelectorAll("[data-midi]").forEach((keyBtn) => {
          keyBtn.onclick = () => {
            const m = parseInt(keyBtn.dataset.midi, 10);
            if (window.MusicAudio) window.MusicAudio.playNote(m, 0.7, 0, 0.36);
            const idx = st.selected.indexOf(m);
            if (idx >= 0) st.selected.splice(idx, 1);
            else st.selected.push(m);
            st.checked = false;
            render();
          };
        });
      });

      container.querySelectorAll("[data-kb-play]").forEach((b) => {
        b.onclick = () => {
          const st = taskState[b.dataset.kbPlay];
          if (st && st.selected.length && window.MusicAudio) {
            window.MusicAudio.playChordArpAndBlock(st.selected.slice().sort((a, b) => a - b));
          }
        };
      });
      container.querySelectorAll("[data-kb-clear]").forEach((b) => {
        b.onclick = () => {
          const st = taskState[b.dataset.kbClear];
          if (st) {
            st.selected = [];
            st.checked = false;
            render();
          }
        };
      });
      container.querySelectorAll("[data-kb-hint]").forEach((b) => {
        b.onclick = () => {
          const el = container.querySelector(`#hint-${opts.prefix || "main"}-${b.dataset.kbHint}`);
          if (el) el.classList.toggle("hidden");
        };
      });
      container.querySelectorAll("[data-kb-check]").forEach((b) => {
        b.onclick = () => {
          const tid = b.dataset.kbCheck;
          const task = bank.tasks.find((x) => x.id === tid);
          const st = taskState[tid];
          if (!task || !st) return;
          let ok = false;
          if (task.exactMidi && task.targetMidis) {
            const a = Array.from(new Set(st.selected)).sort((x, y) => x - y);
            const target = task.targetMidis.slice().sort((x, y) => x - y);
            ok = a.length === target.length && a.every((v, i) => v === target[i]);
          } else if (task.targetPcs) {
            const a = Array.from(new Set(st.selected.map((m) => ((m % 12) + 12) % 12))).sort((x, y) => x - y);
            const target = Array.from(new Set(task.targetPcs)).sort((x, y) => x - y);
            ok = a.length === target.length && a.every((v, i) => v === target[i]);
          }
          st.checked = true;
          st.ok = ok;
          if (ok) {
            markTaskSolved(chId, tid);
            if (window.MusicAudio && st.selected.length) {
              window.MusicAudio.playChordArpAndBlock(st.selected.slice().sort((a, b) => a - b));
            }
          }
          render();
          if (opts.onProgressChange) opts.onProgressChange();
        };
      });

      // Bind progression exercises
      container.querySelectorAll("[data-prog-slot]").forEach((b) => {
        b.onclick = () => {
          const st = taskState[b.dataset.progSlot];
          if (!st) return;
          st.activeSlot = parseInt(b.dataset.bi, 10);
          st.checked = false;
          render();
        };
      });
      container.querySelectorAll("[data-prog-sym]").forEach((b) => {
        b.onclick = () => {
          const tid = b.dataset.progSym;
          const st = taskState[tid];
          if (!st) return;
          st.filled[st.activeSlot] = b.dataset.sym;
          st.checked = false;
          const nextEmpty = st.filled.findIndex((v) => v === null);
          if (nextEmpty >= 0) st.activeSlot = nextEmpty;
          render();
        };
      });
      container.querySelectorAll("[data-prog-play]").forEach((b) => {
        b.onclick = () => {
          const task = bank.tasks.find((x) => x.id === b.dataset.progPlay);
          if (task) playChordsSeq(task.chords, 900);
        };
      });
      container.querySelectorAll("[data-prog-clear]").forEach((b) => {
        b.onclick = () => {
          const st = taskState[b.dataset.progClear];
          if (st) {
            st.filled.fill(null);
            st.activeSlot = 0;
            st.checked = false;
            render();
          }
        };
      });
      container.querySelectorAll("[data-prog-check]").forEach((b) => {
        b.onclick = () => {
          const tid = b.dataset.progCheck;
          const task = bank.tasks.find((x) => x.id === tid);
          const st = taskState[tid];
          if (!task || !st) return;
          const ok = task.answers.every((ans, i) => st.filled[i] === ans);
          st.checked = true;
          st.ok = ok;
          if (ok) markTaskSolved(chId, tid);
          render();
          if (opts.onProgressChange) opts.onProgressChange();
        };
      });

      // Bind audit exercises
      container.querySelectorAll("[data-aud-col]").forEach((b) => {
        b.onclick = () => {
          const st = taskState[b.dataset.audCol];
          if (!st) return;
          st.col = parseInt(b.dataset.ci, 10);
          st.checked = false;
          render();
        };
      });
      container.querySelectorAll("[data-aud-rule]").forEach((b) => {
        b.onclick = () => {
          const st = taskState[b.dataset.audRule];
          if (!st) return;
          st.rule = parseInt(b.dataset.ri, 10);
          st.checked = false;
          render();
        };
      });
      container.querySelectorAll("[data-aud-play]").forEach((b) => {
        b.onclick = () => {
          const task = bank.tasks.find((x) => x.id === b.dataset.audPlay);
          if (task && task.play) task.play();
        };
      });
      container.querySelectorAll("[data-aud-reset]").forEach((b) => {
        b.onclick = () => {
          const st = taskState[b.dataset.audReset];
          if (st) {
            st.col = null;
            st.rule = null;
            st.checked = false;
            render();
          }
        };
      });
      container.querySelectorAll("[data-aud-check]").forEach((b) => {
        b.onclick = () => {
          const tid = b.dataset.audCheck;
          const task = bank.tasks.find((x) => x.id === tid);
          const st = taskState[tid];
          if (!task || !st) return;
          const ok = st.col === task.targetCol && st.rule === task.ansRule;
          st.checked = true;
          st.ok = ok;
          if (ok) markTaskSolved(chId, tid);
          render();
          if (opts.onProgressChange) opts.onProgressChange();
        };
      });

      // Bind builder exercises
      container.querySelectorAll("[data-bld-tid]").forEach((b) => {
        b.onclick = () => {
          const st = taskState[b.dataset.bldTid];
          if (!st) return;
          st.chosen[parseInt(b.dataset.bi, 10)] = b.dataset.val;
          st.checked = false;
          render();
        };
      });
      container.querySelectorAll("[data-bld-reset]").forEach((b) => {
        b.onclick = () => {
          const st = taskState[b.dataset.bldReset];
          if (st) {
            st.chosen.fill(null);
            st.checked = false;
            render();
          }
        };
      });
      container.querySelectorAll("[data-bld-check]").forEach((b) => {
        b.onclick = () => {
          const tid = b.dataset.bldCheck;
          const task = bank.tasks.find((x) => x.id === tid);
          const st = taskState[tid];
          if (!task || !st) return;
          const ok = task.blanks.every((bl, i) => st.chosen[i] === bl.ans);
          st.checked = true;
          st.ok = ok;
          if (ok) markTaskSolved(chId, tid);
          render();
          if (opts.onProgressChange) opts.onProgressChange();
        };
      });

      // Bind chapter aural tasks
      container.querySelectorAll("[data-aur-play]").forEach((b) => {
        b.onclick = () => {
          const task = bank.tasks.find((x) => x.id === b.dataset.aurPlay);
          if (task && task.play) task.play();
        };
      });
      container.querySelectorAll("[data-aur-tid]").forEach((b) => {
        b.onclick = () => {
          const tid = b.dataset.aurTid;
          const task = bank.tasks.find((x) => x.id === tid);
          const st = taskState[tid];
          if (!task || !st) return;
          const oi = parseInt(b.dataset.oi, 10);
          st.chosen = oi;
          st.ok = oi === task.ans;
          if (st.ok) markTaskSolved(chId, tid);
          render();
          if (opts.onProgressChange) opts.onProgressChange();
        };
      });

      // Bind procedural generator card
      const procPlayBtn = container.querySelector(`#btn-proc-play-${opts.prefix || "main"}`);
      if (procPlayBtn && procItem.play) {
        procPlayBtn.onclick = () => procItem.play();
      }
      container.querySelectorAll("[data-proc-oi]").forEach((b) => {
        b.onclick = () => {
          const oi = parseInt(b.dataset.procOi, 10);
          procChosen = oi;
          recordProcResult(chId, oi === procItem.ans);
          render();
          if (opts.onProgressChange) opts.onProgressChange();
        };
      });
      const procNextBtn = container.querySelector("[data-proc-next]");
      if (procNextBtn) {
        procNextBtn.onclick = () => {
          procItem = genProcedural(chId);
          procChosen = null;
          render();
        };
      }
    }

    render();
  }

  function getChapterProgress(chId) {
    const bank = WORKBOOK_BANK[chId];
    if (!bank) return null;
    const total = bank.tasks.length;
    const done = (store.solved[chId] || []).filter((id) => bank.tasks.some((t) => t.id === id)).length;
    const p = store.proc[chId] || { total: 0, correct: 0 };
    return { done, total, procTotal: p.total, procCorrect: p.correct };
  }

  function getGlobalStats() {
    const chIds = Object.keys(WORKBOOK_BANK);
    let totalTasks = 0;
    let solvedTasks = 0;
    let masteredChapters = 0;
    let procTotal = 0;
    let procCorrect = 0;
    chIds.forEach((cid) => {
      const p = getChapterProgress(cid);
      totalTasks += p.total;
      solvedTasks += p.done;
      if (p.done >= p.total) masteredChapters += 1;
      procTotal += p.procTotal;
      procCorrect += p.procCorrect;
    });
    return {
      chapterCount: chIds.length,
      totalTasks,
      solvedTasks,
      masteredChapters,
      procTotal,
      procCorrect,
    };
  }

  window.ChapterWorkbook = {
    mountWorkbook,
    getChapterProgress,
    getGlobalStats,
    hasChapter(chId) {
      return !!WORKBOOK_BANK[chId];
    },
    getChapterIds() {
      return Object.keys(WORKBOOK_BANK);
    },
    handleMidiInput(midi) {
      if (typeof activeMidiHandler === "function") {
        activeMidiHandler(midi);
      }
    },
    exportState() {
      return JSON.parse(JSON.stringify(store));
    },
    importState(data) {
      if (data && typeof data === "object") {
        store = {
          solved: data.solved && typeof data.solved === "object" ? data.solved : {},
          proc: data.proc && typeof data.proc === "object" ? data.proc : {},
        };
        saveStore();
      }
    },
    // Expose math & procedural helpers for unit testing
    _test: {
      computeNormalOrder,
      computePrimeForm,
      computeICV,
      genProcedural,
      WORKBOOK_BANK,
    },
  };
})();
