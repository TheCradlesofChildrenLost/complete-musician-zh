/**
 * Professional Conservatory Interactive Pedagogy Engines for The Complete Musician (5th ed.)
 * 1. Species Counterpoint Workshop (1st, 2nd & 4th Species with real Fux/Laitz rules engine)
 * 2. Figured Bass Realization & Melody Harmonization Homework Studio
 * 3. Aural Skills Dual-Core: Scale-Degree Ear Training (1^-7^) & Melodic Dictation
 * 4. Two-Level Analysis (Surface vs. Reduction A/B Toggle) & Musical Form Timeline Builder
 * 5. 12-Key Keyboard Harmony Practice Coach (RH/LH voicing, Solo/Mute voices, 12-key tracker)
 */
(function () {
  const PC_SHARP = ["C", "C♯", "D", "D♯", "E", "F", "F♯", "G", "G♯", "A", "A♯", "B"];
  const PC_FLAT = ["C", "D♭", "D", "E♭", "E", "F", "G♭", "G", "A♭", "A", "B♭", "B"];
  const KH_STORAGE_KEY = "complete_musician_5e_zh_kh_keys_v1";

  function mod12(n) {
    return ((n % 12) + 12) % 12;
  }

  function noteLabel(m, flat = false) {
    const oct = Math.floor(m / 12) - 1;
    return `${(flat ? PC_FLAT : PC_SHARP)[mod12(m)]}${oct}`;
  }

  function simpleIntervalName(semi) {
    const abs = Math.abs(semi);
    const mod = abs % 12;
    if (abs === 0) return "1";
    if (mod === 0) return "8";
    const map = { 1: "m2", 2: "M2", 3: "m3", 4: "M3", 5: "P4", 6: "TT", 7: "P5", 8: "m6", 9: "M6", 10: "m7", 11: "M7" };
    return map[mod] || String(mod);
  }

  function isConsonant(semi) {
    const mod = Math.abs(semi) % 12;
    return mod === 0 || mod === 3 || mod === 4 || mod === 7 || mod === 8 || mod === 9;
  }

  function isPerfectCons(semi) {
    const mod = Math.abs(semi) % 12;
    return mod === 0 || mod === 7;
  }

  // =========================================================================
  // ENGINE 1: SPECIES COUNTERPOINT WORKSHOP (1st, 2nd, 4th Species)
  // =========================================================================
  const CF_EXERCISES = {
    sp1: {
      title: "第一类对位（1:1 音对音）· C 大调固定旋律",
      cf: [60, 62, 65, 64, 67, 65, 62, 60], // C4 D4 F4 E4 G4 F4 D4 C4
      model: [67, 65, 69, 72, 71, 74, 71, 72], // G4 F4 A4 C5 B4 D5 B4 C5 (P5-m3-M3-m6-M3-M6-M6-P8!)
      bad: [72, 74, 72, 71, 74, 72, 74, 72], // parallel 8ve + dissonance + unresolved cadence
    },
    sp2: {
      title: "第二类对位（2:1 二对一）· 含弱拍经过音",
      cf: [60, 62, 64, 65, 64, 62, 60], // 7 bars
      model: [
        [67, 69], // G4(P5) - A4(M6) over C4
        [71, 69], // B4(M6) - A4(P5) over D4
        [72, 71], // C5(m6) - B4(P5) over E4
        [69, 71], // A4(M3) - B4(TT PT!) over F4 -> resolves up to C5!
        [72, 71], // C5(m6) - B4(P5) over E4
        [69, 71], // A4(P5) - B4(M6) over D4
        [72],     // C5(P8) over C4
      ],
      bad: [
        [67, 69],
        [69, 71], // P5 on consecutive strong beats!
        [74, 77], // D5 strong-beat dissonance + leap off dissonance!
        [72, 74],
        [71, 72],
        [71, 74],
        [72],
      ],
    },
    sp4: {
      title: "第四类对位（切分延留音：7–6 / 4–3 / 9–8）",
      cf: [60, 62, 64, 65, 64, 62, 60], // C4 D4 E4 F4 E4 D4 C4
      // Each bar has [strongBeat(tied from prev weak), weakBeat(prepares next)], last bar [final]
      model: [
        [null, 72], // rest + C5 (prepares 7th over D4!)
        [72, 71],   // C5(m7 sus!) -> B4(M6 res!) over D4 [7-6 suspension!]
        [71, 72],   // B4(P5 cons) -> C5(m6 prep) over E4
        [72, 71],   // C5(P5) -> wait: let's do 4-3 or 7-6! Over F4: D5(M6) or C5(P5)->B4? Let's craft textbook 7-6 & 4-3 below!
        [71, 69],
        [69, 71],
        [72],
      ],
      bad: [
        [null, 72],
        [72, 74], // 7th resolves UP instead of DOWN!
        [71, 72],
        [71, 74], // unprepared dissonance on downbeat!
        [72, 71],
        [69, 71],
        [72],
      ],
    },
  };
  // Refine model sp2 bar 2 (E4 in CF): [72, 71] (C5 m6 -> B4 P5), bar 3 (F4): [69, 71] (A4 M3 -> B4 TT PT -> C5)
  CF_EXERCISES.sp2.model[2] = [72, 71];
  // Refine model sp4 (classic Fux 7-6 chain + 7-6 cadence over descending CF: C4 D4 F4 E4 D4 C4 -> 6 bars!)
  CF_EXERCISES.sp4.cf = [60, 62, 65, 64, 62, 60];
  CF_EXERCISES.sp4.model = [
    [null, 72], // bar 1 (C4): rest, C5 (P8 prep)
    [72, 71],   // bar 2 (D4): C5(m7 sus) -> B4(M6 res) => 7–6!
    [71, 69],   // bar 3 (F4): B4(TT? No! Over E4=64 B4 is P5, over F4=65 C5 is P5). Let's make bar 3 CF=E4(64) -> D4(62)!
    [69, 67],
    [71, 71],
    [72],
  ];
  // Pure textbook 7-6 & 4-3 chain: CF = [C4(60), D4(62), E4(64), D4(62), C4(60)] (5 bars) + [C4, F4, E4, D4, C4] (5 bars!)
  // Check [C4(60), F4(65), E4(64), D4(62), C4(60)]:
  // bar 0 (C4=60): [null, 72(C5, P8)]
  // bar 1 (F4=65): [72(C5, P5 cons), 74(D5, M6 prep)]
  // bar 2 (E4=64): [74(D5, m7 sus!), 72(C5, m6 res!)] -> 7–6 suspension!
  // bar 3 (D4=62): [72(C5, m7 sus!), 71(B4, M6 res!)] -> 7–6 suspension!
  // bar 4 (C4=60): [72(C5, P8)]!
  CF_EXERCISES.sp4.cf = [60, 65, 64, 62, 60];
  CF_EXERCISES.sp4.model = [
    [null, 72],
    [72, 74],
    [74, 72], // 7–6 suspension!
    [72, 71], // 7–6 suspension!
    [72],     // P8 cadence!
  ];
  CF_EXERCISES.sp4.bad = [
    [null, 72],
    [72, 74],
    [74, 76], // 7th resolves UP instead of down!
    [71, 74], // unprepared leap
    [72],
  ];

  function checkCounterpoint(cf, cp, species = "sp1") {
    const issues = []; // { type: "err"|"warn"|"ok", bar, msg }
    const n = cf.length;

    if (species === "sp1") {
      // Start & end
      if (!isPerfectCons(cp[0] - cf[0])) {
        issues.push({ type: "err", bar: 0, msg: "第 1 小节：开端必须使用完全协和音程（同度、纯五度或纯八度）。" });
      }
      if (Math.abs(cp[n - 1] - cf[n - 1]) % 12 !== 0) {
        issues.push({ type: "err", bar: n - 1, msg: `第 ${n} 小节：终止必须收束于纯八度或同度。` });
      }
      // Vertical consonance + parallel/direct 5/8 + voice crossing
      for (let i = 0; i < n; i++) {
        const iv = cp[i] - cf[i];
        if (iv < 0) issues.push({ type: "err", bar: i, msg: `第 ${i + 1} 小节：对位声部低于固定旋律（声部交叉）。` });
        if (!isConsonant(iv)) {
          issues.push({
            type: "err",
            bar: i,
            msg: `第 ${i + 1} 小节：第一类对位不允许纵向不协和音程（当前为 ${simpleIntervalName(iv)}）。`,
          });
        }
        if (i > 0) {
          const prevIv = cp[i - 1] - cf[i - 1];
          const dCp = cp[i] - cp[i - 1];
          const dCf = cf[i] - cf[i - 1];
          const sameDir = (dCp > 0 && dCf > 0) || (dCp < 0 && dCf < 0);
          const m1 = Math.abs(prevIv) % 12;
          const m2 = Math.abs(iv) % 12;
          if (sameDir && m1 === 7 && m2 === 7) {
            issues.push({ type: "err", bar: i, msg: `第 ${i}→${i + 1} 小节：出现【平行五度】。` });
          } else if (sameDir && m1 === 0 && m2 === 0) {
            issues.push({ type: "err", bar: i, msg: `第 ${i}→${i + 1} 小节：出现【平行八度 / 同度】。` });
          } else if (sameDir && (m2 === 0 || m2 === 7) && Math.abs(dCp) > 2) {
            issues.push({ type: "warn", bar: i, msg: `第 ${i}→${i + 1} 小节：同向跳进进入完全协和音程（隐伏五/八度）。` });
          }
          // Melodic leap recovery check
          if (Math.abs(dCp) === 6 || Math.abs(dCp) > 9) {
            issues.push({ type: "warn", bar: i, msg: `第 ${i}→${i + 1} 小节：旋律出现难以演唱的增/减或超大跳进（${Math.abs(dCp)} 半音）。` });
          }
          if (i >= 2) {
            const prevLeap = cp[i - 1] - cp[i - 2];
            if (Math.abs(prevLeap) >= 7 && Math.sign(dCp) === Math.sign(prevLeap) && dCp !== 0) {
              issues.push({ type: "warn", bar: i, msg: `第 ${i}→${i + 1} 小节：大跳后建议反向级进回收（Law of Recovery）。` });
            }
          }
        }
      }
      // Cadential step approach
      if (n >= 2 && Math.abs(cp[n - 1] - cp[n - 2]) > 2) {
        issues.push({ type: "warn", bar: n - 1, msg: `第 ${n - 1}→${n} 小节：终止音宜由级进（如 7̂→1̂）导入。` });
      }
      // Single climax check
      const maxP = Math.max(...cp);
      const climaxCnt = cp.filter((x) => x === maxP).length;
      if (climaxCnt > 2) {
        issues.push({ type: "warn", bar: 0, msg: `旋律最高音（${noteLabel(maxP)}）重复 ${climaxCnt} 次，建议保持单一清晰高潮。` });
      }
    } else if (species === "sp2") {
      for (let i = 0; i < n; i++) {
        const bar = cp[i];
        const strong = bar[0];
        const ivS = strong - cf[i];
        if (!isConsonant(ivS)) {
          issues.push({ type: "err", bar: i, msg: `第 ${i + 1} 小节强拍：必须为协和音程（当前为 ${simpleIntervalName(ivS)}）。` });
        }
        if (i === 0 && !isPerfectCons(ivS)) {
          issues.push({ type: "err", bar: 0, msg: "第 1 小节强拍：必须以完全协和音程开端。" });
        }
        if (i > 0) {
          const prevS = cp[i - 1][0] - cf[i - 1];
          const m1 = Math.abs(prevS) % 12;
          const m2 = Math.abs(ivS) % 12;
          if ((m1 === 7 && m2 === 7) || (m1 === 0 && m2 === 0)) {
            if (cp[i][0] !== cp[i - 1][0]) {
              issues.push({ type: "err", bar: i, msg: `第 ${i}→${i + 1} 小节：连续强拍出现${m2 === 7 ? "五度" : "八度"}框架。` });
            }
          }
        }
        // Weak beat check
        if (bar.length >= 2) {
          const weak = bar[1];
          const ivW = weak - cf[i];
          if (!isConsonant(ivW)) {
            const nextStrong = i < n - 1 ? cp[i + 1][0] : weak;
            const dIn = weak - strong;
            const dOut = nextStrong - weak;
            const isPT = Math.abs(dIn) <= 2 && Math.abs(dOut) <= 2 && dIn !== 0 && dOut !== 0 && Math.sign(dIn) === Math.sign(dOut);
            if (!isPT) {
              issues.push({
                type: "err",
                bar: i,
                msg: `第 ${i + 1} 小节弱拍：不协和音（${simpleIntervalName(ivW)}）必须作为同向级进的【经过音】处理！`,
              });
            }
          }
        }
      }
    } else if (species === "sp4") {
      let validSusCount = 0;
      for (let i = 0; i < n; i++) {
        const bar = cp[i];
        const strong = bar[0];
        if (strong !== null && strong !== undefined) {
          const ivS = strong - cf[i];
          if (!isConsonant(ivS)) {
            // Check preparation from previous bar's weak beat
            const prevWeak = i > 0 ? cp[i - 1][cp[i - 1].length - 1] : null;
            const prepared = prevWeak === strong && isConsonant(prevWeak - cf[i - 1]);
            const weak = bar.length >= 2 ? bar[1] : null;
            const dRes = weak !== null ? weak - strong : 0;
            const resolvedDownStep = weak !== null && (dRes === -1 || dRes === -2) && isConsonant(weak - cf[i]);
            if (!prepared) {
              issues.push({ type: "err", bar: i, msg: `第 ${i + 1} 小节强拍：不协和延留音（${simpleIntervalName(ivS)}）未由前一小节弱拍同音协和【预备】！` });
            }
            if (!resolvedDownStep) {
              issues.push({ type: "err", bar: i, msg: `第 ${i + 1} 小节：延留不协和音（${simpleIntervalName(ivS)}）必须在本小节弱拍【下行级进解决】至协和音！` });
            }
            if (prepared && resolvedDownStep) {
              validSusCount++;
            }
          }
        }
        if (bar.length >= 2) {
          const weak = bar[1];
          if (!isConsonant(weak - cf[i])) {
            issues.push({ type: "err", bar: i, msg: `第 ${i + 1} 小节弱拍：第四类对位弱拍必须协和（以预备下一小节延留音）。` });
          }
        }
      }
      if (validSusCount === 0 && issues.length === 0) {
        issues.push({ type: "warn", bar: 0, msg: "目前全部为协和切分，尚未构成真正的不协和延留音（如 7–6 或 4–3）。" });
      }
    }
    return issues;
  }

  function renderCounterpointStaffSVG(cf, cp, species, issues) {
    const stepMap = [0, 0, 1, 1, 2, 3, 3, 4, 4, 5, 5, 6];
    const sharpMap = [0, 1, 0, 1, 0, 0, 1, 0, 1, 0, 1, 0];
    const n = cf.length;
    const barW = 76;
    const totalW = 68 + n * barW;
    const trebleLines = [26, 36, 46, 56, 66];
    const cfLines = [104, 114, 124, 134, 144]; // also treble clef for clarity around C4-G4

    const noteY = (midi, isUpper) => {
      const oct = Math.floor(midi / 12) - 1;
      const diat = oct * 7 + stepMap[mod12(midi)];
      return (isUpper ? 66 : 144) - (diat - 30) * 5;
    };

    const errBars = new Set(issues.filter((x) => x.type === "err").map((x) => x.bar));

    let svg = "";
    trebleLines.forEach((y) => (svg += `<line x1="18" y1="${y}" x2="${totalW - 10}" y2="${y}" class="gs-line"/>`));
    cfLines.forEach((y) => (svg += `<line x1="18" y1="${y}" x2="${totalW - 10}" y2="${y}" class="gs-line"/>`));
    svg += `<line x1="18" y1="26" x2="18" y2="144" class="gs-bar"/>`;
    svg += `<text x="24" y="61" class="gs-clef treble">𝄞</text>`;
    svg += `<text x="24" y="139" class="gs-clef treble">𝄞</text>`;

    for (let i = 0; i < n; i++) {
      const x1 = 76 + i * barW;
      const xBar = x1 + barW - 18;
      svg += `<line x1="${xBar}" y1="26" x2="${xBar}" y2="144" class="gs-line" style="opacity:0.4;"/>`;
      // CF note (whole note hollow)
      const yCf = noteY(cf[i], false);
      if (cf[i] <= 60) svg += `<line x1="${x1 - 11}" y1="${noteY(60, false)}" x2="${x1 + 11}" y2="${noteY(60, false)}" class="gs-ledger"/>`;
      svg += `<ellipse cx="${x1}" cy="${yCf}" rx="6.5" ry="4.5" fill="var(--bg)" stroke="var(--ink)" stroke-width="1.8"/>`;

      // CP notes
      const drawCpNote = (m, xPos, isHollow, isTieFromPrev) => {
        if (m === null || m === undefined) {
          svg += `<rect x="${xPos - 5}" y="42" width="10" height="4" fill="var(--ink-muted)"/>`;
          return;
        }
        const yCp = noteY(m, true);
        if (sharpMap[mod12(m)]) svg += `<text x="${xPos - 15}" y="${yCp + 4}" class="gs-acc">♯</text>`;
        const fill = isHollow ? "var(--bg)" : errBars.has(i) ? "#d93025" : "var(--accent)";
        const stroke = errBars.has(i) ? "#d93025" : "var(--accent)";
        svg += `<ellipse cx="${xPos}" cy="${yCp}" rx="6" ry="4.3" transform="rotate(-16 ${xPos} ${yCp})" fill="${fill}" stroke="${stroke}" stroke-width="1.8"/>`;
        if (species !== "sp1") {
          svg += `<line x1="${xPos + 5.2}" y1="${yCp}" x2="${xPos + 5.2}" y2="${yCp - 24}" stroke="${stroke}" stroke-width="1.5"/>`;
        }
        if (isTieFromPrev) {
          const xPrev = xPos - barW / 2;
          svg += `<path d="M ${xPrev + 4} ${yCp + 6} Q ${(xPrev + xPos) / 2} ${yCp + 16} ${xPos - 4} ${yCp + 6}" fill="none" stroke="var(--gold)" stroke-width="1.8"/>`;
        }
        // Interval number between staves
        const iv = m - cf[i];
        const ivTxt = simpleIntervalName(iv);
        const ivColor = isConsonant(iv) ? "var(--ok)" : species === "sp1" ? "#d93025" : "var(--gold)";
        svg += `<text x="${xPos}" y="89" text-anchor="middle" style="font-size:11px;font-weight:700;fill:${ivColor};">${ivTxt}</text>`;
      };

      if (species === "sp1") {
        drawCpNote(cp[i], x1, true, false);
      } else {
        const bar = cp[i];
        const isTie = species === "sp4" && i > 0 && bar[0] !== null && bar[0] === cp[i - 1][cp[i - 1].length - 1];
        drawCpNote(bar[0], x1, true, isTie);
        if (bar.length >= 2) {
          drawCpNote(bar[1], x1 + barW / 2 - 4, true, false);
        }
      }
    }

    return `<svg viewBox="0 0 ${totalW} 166" class="satb-staff-svg" role="img" aria-label="严格对位五线谱">${svg}</svg>`;
  }

  function mountCounterpointLab(container) {
    let species = "sp1";
    let cp = CF_EXERCISES.sp1.model.map((x) => x);
    let muteCf = false;
    let muteCp = false;

    function loadSpec(sp, useBad = false) {
      species = sp;
      const src = useBad ? CF_EXERCISES[sp].bad : CF_EXERCISES[sp].model;
      cp = src.map((x) => (Array.isArray(x) ? x.slice() : x));
      render();
    }

    function render() {
      const ex = CF_EXERCISES[species];
      const issues = checkCounterpoint(ex.cf, cp, species);
      const errCnt = issues.filter((x) => x.type === "err").length;
      const warnCnt = issues.filter((x) => x.type === "warn").length;

      container.innerHTML = `
        <div class="wb-presets">
          <button class="preset-pill ${species === "sp1" ? "active" : ""}" data-cp-sp="sp1">第一类对位 (1:1)</button>
          <button class="preset-pill ${species === "sp2" ? "active" : ""}" data-cp-sp="sp2">第二类对位 (2:1 经过音)</button>
          <button class="preset-pill ${species === "sp4" ? "active" : ""}" data-cp-sp="sp4">第四类对位 (切分延留音)</button>
          <button class="lab-btn ghost" id="cp-load-model">✨ 载入典范答案</button>
          <button class="lab-btn ghost" id="cp-load-bad">✕ 错误示范</button>
          <button class="lab-btn primary" id="cp-play">▶ 试听二声部对位</button>
          <button class="lab-btn" id="cp-exp-mid" title="导出标准 MIDI 文件">⬇ MIDI</button>
          <button class="lab-btn" id="cp-exp-xml" title="导出 MusicXML 至 MuseScore / Sibelius / Dorico">⬇ MusicXML</button>
        </div>

        <div class="solo-mute-bar">
          <span>分声部听辨：</span>
          <label><input type="checkbox" id="cp-chk-cp" ${!muteCp ? "checked" : ""} /> 上方对位声部</label>
          <label><input type="checkbox" id="cp-chk-cf" ${!muteCf ? "checked" : ""} /> 下方固定旋律 (CF)</label>
        </div>

        <div class="satb-staff-box">
          ${renderCounterpointStaffSVG(ex.cf, cp, species, issues)}
        </div>

        <div class="cp-bars-grid">
          ${ex.cf
            .map((cfNote, i) => {
              if (species === "sp1") {
                return `
                  <div class="satb-col">
                    <div class="satb-col-head"><strong>第 ${i + 1} 小节</strong><span class="satb-rn-chip">${simpleIntervalName(cp[i] - cfNote)}</span></div>
                    <div class="satb-voice-row">
                      <span class="satb-v-lbl">对位</span>
                      <button class="satb-step-btn" data-cp-i="${i}" data-cp-b="-1" data-cp-d="-1">−</button>
                      <span class="satb-pitch-val">${noteLabel(cp[i])}</span>
                      <button class="satb-step-btn" data-cp-i="${i}" data-cp-b="-1" data-cp-d="1">+</button>
                    </div>
                    <div class="satb-voice-row"><span class="satb-v-lbl">CF</span><span class="satb-pitch-val" style="color:var(--ink-muted);">${noteLabel(cfNote)}</span></div>
                  </div>
                `;
              }
              const bar = cp[i];
              return `
                <div class="satb-col">
                  <div class="satb-col-head"><strong>第 ${i + 1} 小节</strong><span class="satb-rn-chip">CF ${noteLabel(cfNote)}</span></div>
                  ${bar
                    .map((m, bi) =>
                      m === null
                        ? `<div class="satb-voice-row"><span class="satb-v-lbl">强拍</span><span class="satb-pitch-val">休止</span></div>`
                        : `<div class="satb-voice-row">
                            <span class="satb-v-lbl">${bi === 0 ? "强拍" : "弱拍"}</span>
                            <button class="satb-step-btn" data-cp-i="${i}" data-cp-b="${bi}" data-cp-d="-1">−</button>
                            <span class="satb-pitch-val">${noteLabel(m)}</span>
                            <button class="satb-step-btn" data-cp-i="${i}" data-cp-b="${bi}" data-cp-d="1">+</button>
                          </div>`
                    )
                    .join("")}
                </div>
              `;
            })
            .join("")}
        </div>

        <div class="satb-report ${errCnt === 0 ? "ok" : "has-err"}">
          <div class="satb-report-head">
            ${
              errCnt === 0 && warnCnt === 0
                ? `✓ ${ex.title}：全部纵向协和、旋律线与对位法则完美通过！`
                : `检出 <strong>${errCnt}</strong> 处对位违规 · <strong>${warnCnt}</strong> 处优化建议`
            }
          </div>
          ${issues.length ? `<ul class="satb-issue-list">${issues.map((it) => `<li class="${it.type}">${it.type === "err" ? "✕" : "⚠"} ${it.msg}</li>`).join("")}</ul>` : ""}
        </div>
      `;

      container.querySelectorAll("[data-cp-sp]").forEach((b) => {
        b.onclick = () => loadSpec(b.dataset.cpSp, false);
      });
      container.querySelector("#cp-load-model").onclick = () => loadSpec(species, false);
      container.querySelector("#cp-load-bad").onclick = () => loadSpec(species, true);
      container.querySelector("#cp-exp-mid").onclick = () => {
        if (window.ScoreExport) window.ScoreExport.exportCounterpointMidi(ex.cf, cp, species, `严格对位_${species}.mid`);
      };
      container.querySelector("#cp-exp-xml").onclick = () => {
        if (window.ScoreExport) window.ScoreExport.exportCounterpointMusicXML(ex.cf, cp, species, ex.title, `严格对位_${species}.musicxml`);
      };
      container.querySelector("#cp-chk-cp").onchange = (e) => { muteCp = !e.target.checked; };
      container.querySelector("#cp-chk-cf").onchange = (e) => { muteCf = !e.target.checked; };

      container.querySelectorAll(".satb-step-btn").forEach((b) => {
        b.onclick = () => {
          const i = parseInt(b.dataset.cpI, 10);
          const bi = parseInt(b.dataset.cpB, 10);
          const d = parseInt(b.dataset.cpD, 10);
          if (bi < 0) {
            cp[i] = Math.max(58, Math.min(84, cp[i] + d));
            if (window.MusicAudio) window.MusicAudio.playChord([ex.cf[i], cp[i]], 0.7, 0, 0.3);
          } else {
            cp[i][bi] = Math.max(58, Math.min(84, cp[i][bi] + d));
            if (window.MusicAudio) window.MusicAudio.playChord([ex.cf[i], cp[i][bi]], 0.7, 0, 0.3);
          }
          render();
        };
      });

      container.querySelector("#cp-play").onclick = () => {
        if (!window.MusicAudio) return;
        window.MusicAudio.stopAll();
        const rate = window.MusicAudio.playbackRate || 1;
        const barMs = Math.round((species === "sp1" ? 780 : 960) / rate);
        ex.cf.forEach((cfNote, i) => {
          window.MusicAudio.activeTimers.push(
            setTimeout(() => {
              if (!muteCf) window.MusicAudio.playNote(cfNote, (barMs / 1000) * 0.92, 0, 0.34);
              if (!muteCp) {
                if (species === "sp1") {
                  window.MusicAudio.playNote(cp[i], (barMs / 1000) * 0.92, 0, 0.38);
                } else {
                  const bar = cp[i];
                  if (bar[0] !== null) {
                    const tiedFromPrev = species === "sp4" && i > 0 && bar[0] === cp[i - 1][cp[i - 1].length - 1];
                    if (!tiedFromPrev) window.MusicAudio.playNote(bar[0], (barMs / 1000) * (bar.length === 1 ? 0.92 : 0.48), 0, 0.38);
                  }
                  if (bar.length >= 2) {
                    const tiedNext = species === "sp4" && i < ex.cf.length - 1 && cp[i + 1][0] === bar[1];
                    window.MusicAudio.playNote(bar[1], (barMs / 1000) * (tiedNext ? 0.96 : 0.48), barMs / 2000, 0.38);
                  }
                }
              }
            }, i * barMs)
          );
        });
      };
    }

    render();
  }

  // =========================================================================
  // ENGINE 2: FIGURED BASS REALIZATION & MELODY HARMONIZATION STUDIO
  // =========================================================================
  const FB_EXERCISES = [
    {
      id: "fb_basic",
      title: "数字低音基础：I – I⁶ – IV – V – I（C 大调）",
      keyId: "C",
      slots: [
        { bass: 48, fig: "5/3", reqPcs: [0, 4, 7], label: "I", model: [72, 64, 55, 48] },
        { bass: 52, fig: "6", reqPcs: [0, 4, 7], label: "I⁶", model: [72, 67, 60, 52] },
        { bass: 53, fig: "5/3", reqPcs: [5, 9, 0], label: "IV", model: [72, 65, 57, 53] },
        { bass: 55, fig: "7", reqPcs: [7, 11, 5], label: "V⁷", model: [71, 65, 62, 55] },
      ],
      startUpper: [
        [72, 64, 55],
        [72, 67, 55], // missing C -> prompts student!
        [72, 65, 57],
        [71, 67, 62], // missing F(7th) -> prompts student!
      ],
    },
    {
      id: "fb_cad64",
      title: "终止四六与属前六五：I – ii⁶₅ – V⁶₄ – V⁷（C 大调）",
      keyId: "C",
      slots: [
        { bass: 48, fig: "5/3", reqPcs: [0, 4, 7], label: "I", model: [72, 64, 55, 48] },
        { bass: 53, fig: "6/5", reqPcs: [2, 5, 9, 0], label: "ii⁶₅", model: [72, 62, 57, 53] },
        { bass: 55, fig: "6/4", reqPcs: [0, 4, 7], label: "Cad⁶₄", model: [72, 64, 60, 55] },
        { bass: 55, fig: "7", reqPcs: [7, 11, 5], label: "V⁷", model: [71, 65, 62, 55] },
      ],
      startUpper: [
        [72, 64, 55],
        [74, 69, 57], // missing C -> prompts student!
        [72, 67, 64],
        [71, 65, 62],
      ],
    },
    {
      id: "fb_chromatic",
      title: "半音和声作业：i – N⁶ – Ger⁺⁶ – V⁶₄（c 小调）",
      keyId: "c",
      slots: [
        { bass: 48, fig: "5/3", reqPcs: [0, 3, 7], label: "i", model: [72, 63, 55, 48] },
        { bass: 53, fig: "♭6", reqPcs: [1, 5, 8], label: "N⁶", model: [73, 65, 56, 53] },
        { bass: 56, fig: "♯6/5", reqPcs: [8, 0, 3, 6], label: "Ger⁺⁶", model: [72, 66, 63, 56] },
        { bass: 55, fig: "6/4", reqPcs: [0, 3, 7], label: "Cad⁶₄", model: [72, 67, 63, 55] },
      ],
      startUpper: [
        [72, 63, 55],
        [74, 65, 56], // D natural instead of Db!
        [72, 66, 63],
        [72, 67, 63],
      ],
    },
  ];

  const HARM_EXERCISES = [
    {
      title: "给定高音旋律配和声：C 大调经典上行乐句（E5–F5–D5–C5）",
      soprano: [76, 77, 74, 72],
      choices: [
        { label: "I (C)", func: "T", bass: 48, inner: [67, 60] },
        { label: "vi (a)", func: "T", bass: 45, inner: [69, 60] },
        { label: "IV (F)", func: "PD", bass: 53, inner: [69, 60] },
        { label: "ii⁶ (d)", func: "PD", bass: 53, inner: [69, 62] },
        { label: "V (G)", func: "D", bass: 43, inner: [71, 67] },
        { label: "V⁷ (G⁷)", func: "D", bass: 43, inner: [71, 65] },
      ],
      // Which chord indexes harmonize each soprano note cleanly
      validForSlot: [
        [0, 1], // E5 fits I, vi
        [2, 3, 5], // F5 fits IV, ii6, V7
        [3, 4, 5], // D5 fits ii6, V, V7
        [0, 1, 2], // C5 fits I, vi, IV
      ],
      recommended: [0, 2, 4, 0], // I - IV - V - I (T-PD-D-T!)
    },
  ];

  function checkFiguredBass(exercise, chords) {
    const issues = [];
    const keys = (window.LaitzWorkbench && window.LaitzWorkbench.SATB_KEYS) || [{ id: "C", tonic: 0, mode: "major", flat: false }];
    const keyObj = keys.find((k) => k.id === exercise.keyId) || keys[0];

    exercise.slots.forEach((slot, idx) => {
      const ch = chords[idx];
      const pcs = new Set(ch.map(mod12));
      const missing = slot.reqPcs.filter((p) => !pcs.has(p));
      if (missing.length) {
        issues.push({
          type: "err",
          msg: `第 ${idx + 1} 和弦（数字低音 ${slot.fig} / ${slot.label}）：缺少必需和弦音 ${missing.map((p) => (keyObj.flat ? PC_FLAT : PC_SHARP)[p]).join("、")}！`,
        });
      }
    });

    if (window.LaitzWorkbench && window.LaitzWorkbench.checkSATB) {
      const vlIssues = window.LaitzWorkbench.checkSATB(chords, keyObj);
      vlIssues.forEach((it) => issues.push(it));
    }
    const errCnt = issues.filter((x) => x.type === "err").length;
    const warnCnt = issues.filter((x) => x.type === "warn").length;
    const score = Math.max(0, 100 - errCnt * 22 - warnCnt * 8);
    return { score, issues };
  }

  function mountFiguredBassLab(container) {
    let subMode = "fb"; // "fb" | "harm"
    let exIdx = 0;
    let upper = FB_EXERCISES[0].startUpper.map((r) => r.slice());
    let harmPicked = [0, 2, 4, 0];

    function loadEx(idx, useModel = false) {
      exIdx = idx;
      const ex = FB_EXERCISES[exIdx];
      upper = useModel ? ex.slots.map((s) => s.model.slice(0, 3)) : ex.startUpper.map((r) => r.slice());
      render();
    }

    function render() {
      const ex = FB_EXERCISES[exIdx];
      const chords = ex.slots.map((s, i) => [upper[i][0], upper[i][1], upper[i][2], s.bass]);
      const fbRes = checkFiguredBass(ex, chords);
      const isFlat = ex.keyId === "c";

      const hx = HARM_EXERCISES[0];
      const harmChords = hx.soprano.map((sop, i) => {
        const c = hx.choices[harmPicked[i]];
        return [sop, c.inner[0], c.inner[1], c.bass];
      });
      const harmMsgs = [];
      harmPicked.forEach((ci, i) => {
        if (!hx.validForSlot[i].includes(ci)) {
          harmMsgs.push({ type: "err", msg: `第 ${i + 1} 拍：高音 ${noteLabel(hx.soprano[i])} 不是所选和弦 ${hx.choices[ci].label} 的和弦音！` });
        }
        if (i > 0) {
          const prevF = hx.choices[harmPicked[i - 1]].func;
          const curF = hx.choices[ci].func;
          if (prevF === "D" && curF === "PD") {
            harmMsgs.push({ type: "warn", msg: `第 ${i}→${i + 1} 拍：属功能 (D) 退回属前 (PD) 属于逆功能进行（Retrogression）。` });
          }
        }
      });
      if (hx.choices[harmPicked[harmPicked.length - 1]].func !== "T") {
        harmMsgs.push({ type: "warn", msg: "末和弦建议解决至主功能（I）形成完整正格终止。" });
      }

      container.innerHTML = `
        <div class="wb-presets">
          <button class="preset-pill ${subMode === "fb" ? "active" : ""}" data-fb-sub="fb">✍️ 数字低音实现（锁定低音）</button>
          <button class="preset-pill ${subMode === "harm" ? "active" : ""}" data-fb-sub="harm">🎵 旋律配和声（锁定高音）</button>
        </div>

        ${
          subMode === "fb"
            ? `
          <div class="wb-presets">
            ${FB_EXERCISES.map((e, i) => `<button class="preset-pill ${i === exIdx ? "active" : ""}" data-fb-ex="${i}">${e.title}</button>`).join("")}
            <button class="lab-btn ghost" id="fb-show-model">✨ 查看标准范解</button>
            <button class="lab-btn primary" id="fb-play">▶ 试听我的实现</button>
            <button class="lab-btn" id="fb-exp-mid">⬇ MIDI</button>
            <button class="lab-btn" id="fb-exp-xml">⬇ MusicXML</button>
          </div>
          <div class="satb-editor-grid">
            ${ex.slots
              .map(
                (slot, ci) => `
              <div class="satb-col">
                <div class="satb-col-head">
                  <strong>和弦 ${ci + 1}</strong>
                  <span class="satb-rn-chip">低音 ${noteLabel(slot.bass, isFlat)} · ${slot.fig}</span>
                </div>
                ${["S 女高", "A 女低", "T 男高"]
                  .map(
                    (vn, vi) => `
                  <div class="satb-voice-row">
                    <span class="satb-v-lbl">${vn}</span>
                    <button class="satb-step-btn" data-fbc="${ci}" data-fbv="${vi}" data-fbd="-1">−</button>
                    <span class="satb-pitch-val">${noteLabel(upper[ci][vi], isFlat)}</span>
                    <button class="satb-step-btn" data-fbc="${ci}" data-fbv="${vi}" data-fbd="1">+</button>
                  </div>
                `
                  )
                  .join("")}
                <div class="satb-voice-row" style="opacity:0.75;">
                  <span class="satb-v-lbl">🔒 B 低音</span>
                  <span class="satb-pitch-val">${noteLabel(slot.bass, isFlat)}</span>
                  <span class="satb-rn-chip">${slot.label}</span>
                </div>
              </div>
            `
              )
              .join("")}
          </div>
          <div class="satb-report ${fbRes.score === 100 ? "ok" : "has-err"}">
            <div class="satb-report-head">
              实时作业评分：<strong>${fbRes.score} / 100</strong>
              ${fbRes.score === 100 ? " — 🏆 完美符合数字低音与四部和声规范！" : ""}
            </div>
            ${fbRes.issues.length ? `<ul class="satb-issue-list">${fbRes.issues.map((it) => `<li class="${it.type}">${it.type === "err" ? "✕" : "⚠"} ${it.msg}</li>`).join("")}</ul>` : ""}
          </div>
        `
            : `
          <div class="wb-presets">
            <span style="font-size:13px;font-weight:700;">${hx.title}</span>
            <button class="lab-btn primary" id="harm-play">▶ 试听我的配和声</button>
          </div>
          <div class="satb-editor-grid">
            ${hx.soprano
              .map(
                (sop, i) => `
              <div class="satb-col">
                <div class="satb-col-head"><strong>第 ${i + 1} 拍</strong><span class="satb-rn-chip">🔒 旋律 ${noteLabel(sop)}</span></div>
                <select class="piano-ctrl-btn" style="width:100%;margin-bottom:8px;" data-harm-slot="${i}">
                  ${hx.choices.map((c, ci) => `<option value="${ci}" ${harmPicked[i] === ci ? "selected" : ""}>${c.label} [${c.func}]</option>`).join("")}
                </select>
                <div style="font-size:12px;color:var(--ink-muted);">功能：<strong>${hx.choices[harmPicked[i]].func}</strong> · 低音 ${noteLabel(hx.choices[harmPicked[i]].bass)}</div>
              </div>
            `
              )
              .join("")}
          </div>
          <div class="satb-report ${harmMsgs.length === 0 ? "ok" : "has-err"}">
            <div class="satb-report-head">
              功能路径：<strong>${harmPicked.map((ci) => hx.choices[ci].func).join(" → ")}</strong>
              ${harmMsgs.length === 0 ? " — ✓ 规范的 T–PD–D–T 乐句功能模型！" : ""}
            </div>
            ${harmMsgs.length ? `<ul class="satb-issue-list">${harmMsgs.map((it) => `<li class="${it.type}">${it.type === "err" ? "✕" : "⚠"} ${it.msg}</li>`).join("")}</ul>` : ""}
          </div>
        `
        }
      `;

      container.querySelectorAll("[data-fb-sub]").forEach((b) => {
        b.onclick = () => {
          subMode = b.dataset.fbSub;
          render();
        };
      });
      container.querySelectorAll("[data-fb-ex]").forEach((b) => {
        b.onclick = () => loadEx(parseInt(b.dataset.fbEx, 10), false);
      });
      const showM = container.querySelector("#fb-show-model");
      if (showM) showM.onclick = () => loadEx(exIdx, true);
      container.querySelectorAll(".satb-step-btn").forEach((b) => {
        b.onclick = () => {
          const ci = parseInt(b.dataset.fbc, 10);
          const vi = parseInt(b.dataset.fbv, 10);
          const d = parseInt(b.dataset.fbd, 10);
          upper[ci][vi] = Math.max(48, Math.min(84, upper[ci][vi] + d));
          if (window.MusicAudio) window.MusicAudio.playChord([upper[ci][0], upper[ci][1], upper[ci][2], ex.slots[ci].bass], 0.8, 0, 0.25);
          render();
        };
      });
      const fbPlay = container.querySelector("#fb-play");
      if (fbPlay) {
        fbPlay.onclick = () => {
          if (!window.MusicAudio) return;
          window.MusicAudio.stopAll();
          const rate = window.MusicAudio.playbackRate || 1;
          chords.forEach((ch, idx) => {
            window.MusicAudio.activeTimers.push(setTimeout(() => window.MusicAudio.playChord(ch, 1.0 / rate, 0, 0.26), idx * Math.round(1050 / rate)));
          });
        };
      }
      const fbMid = container.querySelector("#fb-exp-mid");
      if (fbMid) fbMid.onclick = () => window.ScoreExport && window.ScoreExport.exportSATBMidi(chords, `数字低音_${ex.id}.mid`);
      const fbXml = container.querySelector("#fb-exp-xml");
      if (fbXml) fbXml.onclick = () => window.ScoreExport && window.ScoreExport.exportSATBMusicXML(chords, ex.title, isFlat, `数字低音_${ex.id}.musicxml`);
      container.querySelectorAll("[data-harm-slot]").forEach((sel) => {
        sel.onchange = (e) => {
          harmPicked[parseInt(sel.dataset.harmSlot, 10)] = parseInt(e.target.value, 10);
          render();
        };
      });
      const harmPlay = container.querySelector("#harm-play");
      if (harmPlay) {
        harmPlay.onclick = () => {
          if (!window.MusicAudio) return;
          window.MusicAudio.stopAll();
          const rate = window.MusicAudio.playbackRate || 1;
          harmChords.forEach((ch, idx) => {
            window.MusicAudio.activeTimers.push(setTimeout(() => window.MusicAudio.playChord(ch, 0.95 / rate, 0, 0.26), idx * Math.round(980 / rate)));
          });
        };
      }
    }

    render();
  }

  // =========================================================================
  // ENGINE 3: AURAL SKILLS DUAL-CORE (SCALE-DEGREE 1^-7^ & MELODIC DICTATION)
  // =========================================================================
  const SCALE_DEGREES = [
    { deg: "1̂", semi: 0, tip: "主音（Tonic）：最稳定的调性中心，所有倾向音的归宿。" },
    { deg: "2̂", semi: 2, tip: "上主音（Supertonic）：常倾向于下行回落至 1̂ 或上行至 3̂。" },
    { deg: "3̂", semi: 4, tip: "中音（Mediant）：决定大调明亮色彩的稳定三音。" },
    { deg: "4̂", semi: 5, tip: "下属音（Subdominant）：强烈要求半音下行解决至 3̂。" },
    { deg: "5̂", semi: 7, tip: "属音（Dominant）：仅次于主音的骨干支撑音。" },
    { deg: "6̂", semi: 9, tip: "下中音（Submediant）：常倾向于下行归向属音 5̂。" },
    { deg: "7̂", semi: 11, tip: "导音（Leading Tone）：最强烈的半音上行引力，直指主音 1̂！" },
  ];
  const CHROMATIC_DEGREES = [
    ...SCALE_DEGREES,
    { deg: "♭2̂", semi: 1, tip: "降二级（拿波里特色音）：强烈下行半音倾向主音 1̂。" },
    { deg: "♯4̂", semi: 6, tip: "升四级（V/V 或增六核心）：强烈半音上行直指属音 5̂。" },
    { deg: "♭6̂", semi: 8, tip: "降六级（调式交替 / 增六低音）：强烈半音下行拉向属音 5̂。" },
  ];

  const DICTATION_PATTERNS = [
    { name: "级进与主和弦骨架（4 音）", degs: [0, 2, 4, 0] },       // 1-2-3-1 (in scale idx: 0,1,2,0 -> let's use scale index 0..6!)
    { name: "上行四度折返（4 音）", degs: [0, 2, 3, 2] },           // 1-3-4-3
    { name: "导音解决经典句（5 音）", degs: [4, 3, 2, 1, 0] },      // 5-4-3-2-1
    { name: "属到主跳进与回收（5 音）", degs: [0, 4, 5, 4, 2] },    // 1-5-6-5-3
    { name: "导音向上收束（5 音）", degs: [2, 3, 4, 6, 0] },        // 3-4-5-7-1
    { name: "完整六音调性短句（6 音）", degs: [0, 1, 2, 4, 3, 2] }, // 1-2-3-5-4-3
  ];

  function mountAuralSkillsLab(container) {
    let subMode = "sd"; // "sd" | "dict"
    let includeChromatic = false;
    let sdQ = null;
    let sdAns = null;
    let sdStreak = 0;

    let dictQ = null;
    let dictInput = [];
    let dictChecked = false;

    function playCadenceAndNote(tonic, targetSemi) {
      if (!window.MusicAudio) return;
      window.MusicAudio.stopAll();
      const rate = window.MusicAudio.playbackRate || 1;
      const step = Math.round(520 / rate);
      const cad = [
        [tonic, tonic + 4, tonic + 7],
        [tonic, tonic + 5, tonic + 9],
        [tonic - 1, tonic + 2, tonic + 7],
        [tonic, tonic + 4, tonic + 7],
      ];
      cad.forEach((ch, idx) => {
        window.MusicAudio.activeTimers.push(setTimeout(() => window.MusicAudio.playChord(ch, 0.45 / rate, 0, 0.22), idx * step));
      });
      window.MusicAudio.activeTimers.push(
        setTimeout(() => window.MusicAudio.playNote(tonic + targetSemi, 1.15 / rate, 0, 0.45), cad.length * step + 260)
      );
    }

    function newScaleDegQ() {
      const pool = includeChromatic ? CHROMATIC_DEGREES : SCALE_DEGREES;
      const idx = Math.floor(Math.random() * pool.length);
      const tonic = 57 + Math.floor(Math.random() * 8); // A3..E4
      sdQ = { pool, idx, item: pool[idx], tonic };
      sdAns = null;
      playCadenceAndNote(tonic, sdQ.item.semi);
      render();
    }

    function playDictationQ() {
      if (!dictQ || !window.MusicAudio) return;
      window.MusicAudio.stopAll();
      const rate = window.MusicAudio.playbackRate || 1;
      const t = dictQ.tonic;
      window.MusicAudio.playChord([t, t + 4, t + 7], 0.85 / rate, 0, 0.25);
      const step = Math.round(480 / rate);
      dictQ.degs.forEach((dIdx, i) => {
        const m = t + SCALE_DEGREES[dIdx].semi;
        window.MusicAudio.activeTimers.push(setTimeout(() => window.MusicAudio.playNote(m, 0.48 / rate, 0, 0.44), 950 + i * step));
      });
    }

    function newDictationQ() {
      const pat = DICTATION_PATTERNS[Math.floor(Math.random() * DICTATION_PATTERNS.length)];
      const tonic = 60 + Math.floor(Math.random() * 6); // C4..F4
      dictQ = { name: pat.name, degs: pat.degs.slice(), tonic };
      dictInput = [];
      dictChecked = false;
      playDictationQ();
      render();
    }

    function render() {
      container.innerHTML = `
        <div class="wb-presets">
          <button class="preset-pill ${subMode === "sd" ? "active" : ""}" data-as-sub="sd">🎯 调内音级听辨（1̂–7̂）</button>
          <button class="preset-pill ${subMode === "dict" ? "active" : ""}" data-as-sub="dict">✍️ 调性旋律听写（Melodic Dictation）</button>
        </div>

        ${
          subMode === "sd"
            ? `
          <div class="ear-stats-bar">
            <label style="cursor:pointer;"><input type="checkbox" id="sd-chk-chr" ${includeChromatic ? "checked" : ""} /> 包含半音倾向音（♭2̂ / ♯4̂ / ♭6̂）</label>
            <span>当前连对：<strong>${sdStreak}</strong> 题</span>
          </div>
          ${
            !sdQ
              ? `<div class="ear-start-box"><p>系统会先演奏一段 <strong>I–IV–V–I</strong> 确立调性中心，再弹出一个目标音。请仅凭调内功能引力听出它是第几音级！</p><button class="lab-btn primary" id="sd-start">🎧 开始调内音级听辨</button></div>`
              : `<div class="ear-q-box">
                  <div class="ear-q-head">
                    <strong>基准调：${PC_SHARP[mod12(sdQ.tonic)]} 大调</strong>（先听终止确立调性，再辨单音）
                    <button class="lab-btn primary" id="sd-replay">▶ 重听调性与目标音</button>
                  </div>
                  <div class="sd-btn-grid">
                    ${sdQ.pool
                      .map((p, i) => {
                        let cls = "quiz-opt";
                        if (sdAns !== null) {
                          if (i === sdQ.idx) cls += " correct";
                          else if (i === sdAns) cls += " wrong";
                        }
                        return `<button class="${cls}" style="text-align:center;font-weight:700;font-size:15px;" data-sd-pick="${i}" ${sdAns !== null ? "disabled" : ""}>${p.deg}</button>`;
                      })
                      .join("")}
                  </div>
                  ${
                    sdAns !== null
                      ? `<div class="quiz-exp ${sdAns === sdQ.idx ? "ok" : "err"}" style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;">
                          <span>${sdAns === sdQ.idx ? "✓ 精准命中！" : `✕ 正确答案是 ${sdQ.item.deg}。`} ${sdQ.item.tip}</span>
                          <button class="lab-btn primary" id="sd-next">下一题 →</button>
                        </div>`
                      : ""
                  }
                </div>`
          }
        `
            : `
          ${
            !dictQ
              ? `<div class="ear-start-box"><p>先听主三和弦确立调性，再听 4–6 音调性旋律，点击下方音级按钮（1̂–7̂）逐音还原听写并核对！</p><button class="lab-btn primary" id="dict-start">✍️ 开始旋律听写训练</button></div>`
              : `<div class="ear-q-box">
                  <div class="ear-q-head">
                    <strong>${dictQ.name}</strong>（共 ${dictQ.degs.length} 音 · 主音 ${PC_SHARP[mod12(dictQ.tonic)]} 大调）
                    <div style="display:flex;gap:6px;">
                      <button class="lab-btn primary" id="dict-replay">▶ 重听旋律</button>
                      <button class="lab-btn ghost" id="dict-new">换一题</button>
                    </div>
                  </div>
                  <div class="dict-slots">
                    ${dictQ.degs
                      .map((ansDeg, i) => {
                        const entered = dictInput[i];
                        let cls = "dict-slot";
                        if (dictChecked) cls += entered === ansDeg ? " ok" : " err";
                        return `<div class="${cls}">
                          <span class="dict-slot-idx">#${i + 1}</span>
                          <strong>${entered !== undefined ? SCALE_DEGREES[entered].deg : "—"}</strong>
                          ${dictChecked && entered !== ansDeg ? `<span class="dict-ans-hint">正: ${SCALE_DEGREES[ansDeg].deg}</span>` : ""}
                        </div>`;
                      })
                      .join("")}
                  </div>
                  <div class="sd-btn-grid" style="margin-top:12px;">
                    ${SCALE_DEGREES.map((d, i) => `<button class="lab-btn" data-dict-in="${i}" ${dictChecked || dictInput.length >= dictQ.degs.length ? "disabled" : ""}>${d.deg} (${PC_SHARP[mod12(dictQ.tonic + d.semi)]})</button>`).join("")}
                  </div>
                  <div class="wb-actions" style="margin-top:12px;">
                    <button class="lab-btn ghost" id="dict-back" ${dictChecked || !dictInput.length ? "disabled" : ""}>⌫ 退格</button>
                    <button class="lab-btn primary" id="dict-check" ${dictChecked || dictInput.length < dictQ.degs.length ? "disabled" : ""}>✓ 提交核对</button>
                  </div>
                  ${
                    dictChecked
                      ? `<div class="quiz-exp ${dictInput.every((v, i) => v === dictQ.degs[i]) ? "ok" : "err"}" style="margin-top:10px;">
                          ${
                            dictInput.every((v, i) => v === dictQ.degs[i])
                              ? "🏆 全部音高听写 100% 精准！"
                              : `正确序列为：${dictQ.degs.map((d) => SCALE_DEGREES[d].deg).join(" – ")}（可调至 0.75× 慢速重听对比）`
                          }
                        </div>`
                      : ""
                  }
                </div>`
          }
        `
        }
      `;

      container.querySelectorAll("[data-as-sub]").forEach((b) => {
        b.onclick = () => {
          subMode = b.dataset.asSub;
          render();
        };
      });
      const chkChr = container.querySelector("#sd-chk-chr");
      if (chkChr) {
        chkChr.onchange = (e) => {
          includeChromatic = e.target.checked;
          if (sdQ) newScaleDegQ();
        };
      }
      const sdStart = container.querySelector("#sd-start");
      if (sdStart) sdStart.onclick = newScaleDegQ;
      const sdRep = container.querySelector("#sd-replay");
      if (sdRep) sdRep.onclick = () => playCadenceAndNote(sdQ.tonic, sdQ.item.semi);
      const sdNext = container.querySelector("#sd-next");
      if (sdNext) sdNext.onclick = newScaleDegQ;
      container.querySelectorAll("[data-sd-pick]").forEach((b) => {
        b.onclick = () => {
          sdAns = parseInt(b.dataset.sdPick, 10);
          if (sdAns === sdQ.idx) sdStreak++;
          else sdStreak = 0;
          render();
        };
      });

      const dictStart = container.querySelector("#dict-start");
      if (dictStart) dictStart.onclick = newDictationQ;
      const dictNew = container.querySelector("#dict-new");
      if (dictNew) dictNew.onclick = newDictationQ;
      const dictRep = container.querySelector("#dict-replay");
      if (dictRep) dictRep.onclick = playDictationQ;
      container.querySelectorAll("[data-dict-in]").forEach((b) => {
        b.onclick = () => {
          const dIdx = parseInt(b.dataset.dictIn, 10);
          dictInput.push(dIdx);
          if (window.MusicAudio) window.MusicAudio.playNote(dictQ.tonic + SCALE_DEGREES[dIdx].semi, 0.4, 0, 0.38);
          render();
        };
      });
      const dBack = container.querySelector("#dict-back");
      if (dBack) dBack.onclick = () => { dictInput.pop(); render(); };
      const dCheck = container.querySelector("#dict-check");
      if (dCheck) dCheck.onclick = () => { dictChecked = true; render(); };
    }

    render();
  }

  // =========================================================================
  // ENGINE 4: TWO-LEVEL ANALYSIS (SURFACE VS REDUCTION) & FORM TIMELINE BUILDER
  // =========================================================================
  const TWO_LEVEL_CASES = [
    {
      title: "案例 1：古典乐句（Ch 6/9/10）· 经过音与 4–3 延留音装饰",
      desc: "一键切换「表层装饰」与「深层骨干」，感受表层丰富的旋律外音如何归结为纯粹的 T – PD – D – T 乐句模型。",
      reduction: [
        { rn: "I (T)", notes: [48, 55, 64, 72], tag: "主功能确立" },
        { rn: "ii⁶ (PD)", notes: [53, 57, 62, 74], tag: "属前推进" },
        { rn: "V (D)", notes: [43, 55, 62, 71], tag: "属功能张力" },
        { rn: "I (T)", notes: [48, 55, 64, 72], tag: "完满正格解决" },
      ],
      surface: [
        { rn: "I", notes: [48, 55, 64, 72], tag: "主和弦" },
        { rn: "+ PT", notes: [48, 55, 64, 74], tag: "上行经过音 D5" },
        { rn: "ii⁶", notes: [53, 57, 62, 76], tag: "倚音 E5 (APP)" },
        { rn: "ii⁶ 解决", notes: [53, 57, 62, 74], tag: "倚音解决至 D5" },
        { rn: "V⁴⁻³", notes: [43, 55, 62, 72], tag: "4–3 延留音 C5 (SUS)" },
        { rn: "V 解决", notes: [43, 55, 62, 71], tag: "延留解决至导音 B4" },
        { rn: "I", notes: [48, 55, 64, 72], tag: "PAC 解决" },
      ],
    },
    {
      title: "案例 2：浪漫派半音色彩（Ch 23/24）· 拿波里与德国增六扩展",
      desc: "观察表层充满张力的半音外音与终止四六如何在深层简化中清晰对应「T – 属前扩展 (N⁶→Ger⁺⁶) – D – T」。",
      reduction: [
        { rn: "i (T)", notes: [48, 55, 63, 72], tag: "c 小调主功能" },
        { rn: "PD (♭II/⁺⁶)", notes: [53, 56, 65, 73], tag: "半音属前核心" },
        { rn: "V (D)", notes: [43, 55, 62, 71], tag: "属和弦" },
        { rn: "i (T)", notes: [48, 55, 63, 72], tag: "主和弦收束" },
      ],
      surface: [
        { rn: "i", notes: [48, 55, 63, 72], tag: "c 小调主和弦" },
        { rn: "N⁶", notes: [53, 56, 65, 73], tag: "拿波里六和弦 (D♭)" },
        { rn: "Ger⁺⁶", notes: [56, 60, 63, 66], tag: "德国增六和弦 (A♭–F♯)" },
        { rn: "Cad⁶₄", notes: [55, 60, 63, 72], tag: "终止四六防平行五度" },
        { rn: "V⁷", notes: [43, 55, 65, 71], tag: "属七强张力" },
        { rn: "i", notes: [48, 55, 63, 72], tag: "完满正格解决" },
      ],
    },
  ];

  const FORM_TIMELINE_CASES = [
    {
      title: "曲式实战 1：平行乐段（Parallel Period · Ch 15）",
      options: ["前乐句（以 HC 半终止收束）", "后乐句（同材料变化再现，以 PAC 收束）", "呈示部副部", "展开部模进"],
      segs: [
        { label: "第 1–4 小节", desc: "以主和弦动机起步，第 4 小节停留在属和弦 V 上形成开放停顿。", ans: 0, chords: [[48,60,64,67],[53,60,65,69],[55,59,62,67]] },
        { label: "第 5–8 小节", desc: "开头两小节与第 1–2 小节相同，末尾改用 V⁷→I 落于主音 1̂ 完成闭合。", ans: 1, chords: [[48,60,64,67],[53,62,65,69],[43,59,65,71],[48,60,64,72]] },
      ],
    },
    {
      title: "曲式实战 2：古典奏鸣曲式全景（Sonata Form · Ch 27）",
      options: ["主部主题（Primary Theme, 主调）", "连接部（Transition, 转往属调/V）", "副部主题（Secondary Theme, 属调）", "展开部（Development, 模进/不稳定）", "再现部（Recapitulation, 副部回归主调）"],
      segs: [
        { label: "区块 A", desc: "稳固确立 C 大调主调，性格果断清晰。", ans: 0, chords: [[48,60,64,72],[43,59,62,71],[48,60,64,72]] },
        { label: "区块 B", desc: "出现 F♯ 离调并加速，最终抵达属调 G 大调的属准备（MC 半终止）。", ans: 1, chords: [[48,60,64,72],[50,62,66,69],[50,60,66,69]] },
        { label: "区块 C", desc: "在 G 大调上呈现歌唱性抒情新主题，并以 G 大调 PAC 确立新调。", ans: 2, chords: [[55,62,67,71],[50,60,66,69],[55,62,67,74]] },
        { label: "区块 D", desc: "拆解主部动机，经小调与下行五度半音模进制造高度调性张力。", ans: 3, chords: [[57,60,64,69],[50,57,62,65],[43,55,59,65]] },
        { label: "区块 E", desc: "主部与抒情副部双双回归原主调 C 大调，解决全曲调性冲突！", ans: 4, chords: [[48,60,64,72],[53,60,65,69],[43,59,65,71],[48,60,64,72]] },
      ],
    },
  ];

  function mountAnalysisFormLab(container) {
    let subMode = "twolevel"; // "twolevel" | "form"
    let tlIdx = 0;
    let tlView = "surface"; // "surface" | "reduction"
    let fmIdx = 0;
    let fmPicks = FORM_TIMELINE_CASES[0].segs.map(() => 0);
    let fmChecked = false;

    function render() {
      const tl = TWO_LEVEL_CASES[tlIdx];
      const steps = tlView === "surface" ? tl.surface : tl.reduction;
      const fm = FORM_TIMELINE_CASES[fmIdx];

      container.innerHTML = `
        <div class="wb-presets">
          <button class="preset-pill ${subMode === "twolevel" ? "active" : ""}" data-af-sub="twolevel">🧩 两层次对比（表层 vs. 骨干）</button>
          <button class="preset-pill ${subMode === "form" ? "active" : ""}" data-af-sub="form">🏛 曲式结构互动标注（Ch 15–27）</button>
        </div>

        ${
          subMode === "twolevel"
            ? `
          <div class="wb-presets">
            ${TWO_LEVEL_CASES.map((c, i) => `<button class="preset-pill ${i === tlIdx ? "active" : ""}" data-tl-case="${i}">${c.title}</button>`).join("")}
          </div>
          <p class="lab-desc" style="margin-bottom:12px;">${tl.desc}</p>
          <div class="wb-presets">
            <button class="lab-btn ${tlView === "surface" ? "primary" : ""}" id="tl-mode-surf">🎵 A · 表层装饰（含外音）</button>
            <button class="lab-btn ${tlView === "reduction" ? "primary" : ""}" id="tl-mode-red">🦴 B · 深层骨干（T–PD–D–T）</button>
            <button class="lab-btn primary" id="tl-play">▶ 试听当前层次</button>
          </div>
          <div class="tl-strip">
            ${steps
              .map(
                (st, i) => `
              <button class="tl-step-card ${tlView === "surface" && (st.rn.includes("PT") || st.rn.includes("⁴⁻³") || st.tag.includes("倚音")) ? "is-embellish" : ""}" data-tl-one="${i}">
                <div class="tl-rn">${st.rn}</div>
                <div class="tl-tag">${st.tag}</div>
              </button>
            `
              )
              .join("")}
          </div>
        `
            : `
          <div class="wb-presets">
            ${FORM_TIMELINE_CASES.map((c, i) => `<button class="preset-pill ${i === fmIdx ? "active" : ""}" data-fm-case="${i}">${c.title}</button>`).join("")}
          </div>
          <div class="fm-timeline">
            ${fm.segs
              .map((seg, si) => {
                const ok = fmChecked && fmPicks[si] === seg.ans;
                const bad = fmChecked && fmPicks[si] !== seg.ans;
                return `
                  <div class="fm-seg-card ${ok ? "ok" : bad ? "err" : ""}">
                    <div class="fm-seg-head">
                      <strong>${seg.label}</strong>
                      <button class="piano-ctrl-btn" data-fm-play="${si}">▶ 试听本段</button>
                    </div>
                    <p class="fm-seg-desc">${seg.desc}</p>
                    <select class="piano-ctrl-btn" style="width:100%;" data-fm-sel="${si}">
                      ${fm.options.map((op, oi) => `<option value="${oi}" ${fmPicks[si] === oi ? "selected" : ""}>${op}</option>`).join("")}
                    </select>
                    ${bad ? `<div style="font-size:12px;color:var(--accent);margin-top:6px;">正确答案：${fm.options[seg.ans]}</div>` : ""}
                  </div>
                `;
              })
              .join("")}
          </div>
          <div class="wb-actions" style="margin-top:12px;">
            <button class="lab-btn primary" id="fm-check">✓ 核对曲式标注</button>
          </div>
        `
        }
      `;

      container.querySelectorAll("[data-af-sub]").forEach((b) => {
        b.onclick = () => { subMode = b.dataset.afSub; render(); };
      });
      container.querySelectorAll("[data-tl-case]").forEach((b) => {
        b.onclick = () => { tlIdx = parseInt(b.dataset.tlCase, 10); render(); };
      });
      const mSurf = container.querySelector("#tl-mode-surf");
      if (mSurf) mSurf.onclick = () => { tlView = "surface"; render(); };
      const mRed = container.querySelector("#tl-mode-red");
      if (mRed) mRed.onclick = () => { tlView = "reduction"; render(); };
      const tlPlay = container.querySelector("#tl-play");
      if (tlPlay) {
        tlPlay.onclick = () => {
          if (!window.MusicAudio) return;
          window.MusicAudio.stopAll();
          const rate = window.MusicAudio.playbackRate || 1;
          const stepMs = Math.round((tlView === "surface" ? 650 : 1050) / rate);
          steps.forEach((st, i) => {
            window.MusicAudio.activeTimers.push(setTimeout(() => window.MusicAudio.playChord(st.notes, (stepMs / 1000) * 0.92, 0, 0.26), i * stepMs));
          });
        };
      }
      container.querySelectorAll("[data-tl-one]").forEach((b) => {
        b.onclick = () => {
          const st = steps[parseInt(b.dataset.tlOne, 10)];
          if (window.MusicAudio && st) window.MusicAudio.playChord(st.notes, 0.9, 0, 0.28);
        };
      });

      container.querySelectorAll("[data-fm-case]").forEach((b) => {
        b.onclick = () => {
          fmIdx = parseInt(b.dataset.fmCase, 10);
          fmPicks = FORM_TIMELINE_CASES[fmIdx].segs.map(() => 0);
          fmChecked = false;
          render();
        };
      });
      container.querySelectorAll("[data-fm-sel]").forEach((sel) => {
        sel.onchange = (e) => {
          fmPicks[parseInt(sel.dataset.fmSel, 10)] = parseInt(e.target.value, 10);
          fmChecked = false;
        };
      });
      container.querySelectorAll("[data-fm-play]").forEach((b) => {
        b.onclick = () => {
          if (!window.MusicAudio) return;
          window.MusicAudio.stopAll();
          const seg = fm.segs[parseInt(b.dataset.fmPlay, 10)];
          const rate = window.MusicAudio.playbackRate || 1;
          seg.chords.forEach((ch, i) => {
            window.MusicAudio.activeTimers.push(setTimeout(() => window.MusicAudio.playChord(ch, 0.72 / rate, 0, 0.26), i * Math.round(760 / rate)));
          });
        };
      });
      const fmCheck = container.querySelector("#fm-check");
      if (fmCheck) fmCheck.onclick = () => { fmChecked = true; render(); };
    }

    render();
  }

  // =========================================================================
  // ENGINE 5: 12-KEY KEYBOARD HARMONY COACH (RH/LH VOICING + SOLO/MUTE)
  // =========================================================================
  const COF_12 = [
    { id: "C", label: "C", semi: 0, flat: false },
    { id: "G", label: "G", semi: 7, flat: false },
    { id: "D", label: "D", semi: 2, flat: false },
    { id: "A", label: "A", semi: 9, flat: false },
    { id: "E", label: "E", semi: 4, flat: false },
    { id: "B", label: "B", semi: 11, flat: false },
    { id: "Gb", label: "G♭/F♯", semi: 6, flat: true },
    { id: "Db", label: "D♭", semi: 1, flat: true },
    { id: "Ab", label: "A♭", semi: 8, flat: true },
    { id: "Eb", label: "E♭", semi: 3, flat: true },
    { id: "Bb", label: "B♭", semi: 10, flat: true },
    { id: "F", label: "F", semi: 5, flat: true },
  ];

  const KH_PATTERNS = [
    {
      id: "kh_basic",
      name: "大调基本乐句：I – IV – V⁷ – I",
      // Base C major keyboard style: [bass, rh1, rh2, rh3]
      chords: [
        { rn: "I", bass: 48, rh: [60, 64, 67] },
        { rn: "IV", bass: 53, rh: [60, 65, 69] },
        { rn: "V⁷", bass: 43, rh: [59, 65, 67] },
        { rn: "I", bass: 48, rh: [60, 64, 67] },
      ],
    },
    {
      id: "kh_cad64",
      name: "大调终止四六：I – ii⁶ – Cad⁶₄ – V⁷ – I",
      chords: [
        { rn: "I", bass: 48, rh: [60, 64, 67] },
        { rn: "ii⁶", bass: 53, rh: [62, 65, 69] },
        { rn: "Cad⁶₄", bass: 55, rh: [64, 67, 72] },
        { rn: "V⁷", bass: 43, rh: [62, 65, 71] },
        { rn: "I", bass: 48, rh: [64, 67, 72] },
      ],
    },
    {
      id: "kh_neap",
      name: "小调拿波里：i – N⁶ – V⁷ – i",
      chords: [
        { rn: "i", bass: 48, rh: [60, 63, 67] },
        { rn: "N⁶", bass: 53, rh: [61, 65, 68] },
        { rn: "V⁷", bass: 43, rh: [59, 65, 67] },
        { rn: "i", bass: 48, rh: [60, 63, 67] },
      ],
    },
    {
      id: "kh_ger6",
      name: "小调德国增六：i – Ger⁺⁶ – Cad⁶₄ – V⁷ – i",
      chords: [
        { rn: "i", bass: 48, rh: [60, 63, 67] },
        { rn: "Ger⁺⁶", bass: 56, rh: [60, 63, 66] },
        { rn: "Cad⁶₄", bass: 55, rh: [60, 63, 67] },
        { rn: "V⁷", bass: 43, rh: [59, 62, 65] },
        { rn: "i", bass: 48, rh: [60, 63, 67] },
      ],
    },
  ];

  function loadKhDone() {
    try {
      return new Set(JSON.parse(localStorage.getItem(KH_STORAGE_KEY) || "[]"));
    } catch (_) {
      return new Set();
    }
  }
  function saveKhDone(set) {
    try {
      localStorage.setItem(KH_STORAGE_KEY, JSON.stringify(Array.from(set)));
    } catch (_) {}
  }

  function mountKeyboardHarmonyLab(container) {
    let patIdx = 0;
    let keyIdx = 0;
    let playRH = true;
    let playLH = true;
    let doneSet = loadKhDone();

    function render() {
      const pat = KH_PATTERNS[patIdx];
      const key = COF_12[keyIdx];
      const shift = key.semi > 6 ? key.semi - 12 : key.semi; // keep comfortable keyboard register!
      const transposed = pat.chords.map((c) => ({
        rn: c.rn,
        bass: c.bass + shift,
        rh: c.rh.map((n) => n + shift),
      }));
      const doneKey = `${pat.id}::${key.id}`;
      const isDone = doneSet.has(doneKey);
      const patDoneCount = COF_12.filter((k) => doneSet.has(`${pat.id}::${k.id}`)).length;

      container.innerHTML = `
        <div class="wb-presets">
          ${KH_PATTERNS.map((p, i) => `<button class="preset-pill ${i === patIdx ? "active" : ""}" data-kh-pat="${i}">${p.name}</button>`).join("")}
        </div>

        <div class="kh-cof-bar">
          <div style="font-size:12px;color:var(--ink-muted);margin-bottom:6px;">
            五度圈十二调一键移调通关（本范式已通关 <strong>${patDoneCount} / 12</strong> 调）：
          </div>
          <div class="kh-key-pills">
            ${COF_12.map((k, i) => {
              const kDone = doneSet.has(`${pat.id}::${k.id}`);
              return `<button class="kh-key-btn ${i === keyIdx ? "active" : ""} ${kDone ? "done" : ""}" data-kh-key="${i}">${k.label}${kDone ? " ✓" : ""}</button>`;
            }).join("")}
          </div>
        </div>

        <div class="solo-mute-bar">
          <span>分声部伴奏模式（可静音一只手，用蓝牙 MIDI 电钢亲自弹奏！）：</span>
          <label><input type="checkbox" id="kh-chk-rh" ${playRH ? "checked" : ""} /> 右手三声部 (RH)</label>
          <label><input type="checkbox" id="kh-chk-lh" ${playLH ? "checked" : ""} /> 左手低音 (LH)</label>
        </div>

        <div class="tl-strip">
          ${transposed
            .map(
              (c, i) => `
            <button class="tl-step-card" data-kh-one="${i}">
              <div class="tl-rn">${c.rn}</div>
              <div class="tl-tag">右手：${c.rh.map((n) => noteLabel(n, key.flat)).join(" ")}</div>
              <div class="tl-tag">左手：<strong>${noteLabel(c.bass, key.flat)}</strong></div>
            </button>
          `
            )
            .join("")}
        </div>

        <div class="wb-actions" style="margin-top:14px;">
          <button class="lab-btn primary" id="kh-play-all">▶ 陪练播放（${key.label} 调 · 亮键+大谱表同步）</button>
          <button class="lab-btn" id="kh-open-piano">🎹 展开底部钢琴跟弹</button>
          <button class="lab-btn ${isDone ? "primary" : ""}" id="kh-mark-done">${isDone ? "✓ 本调已通关（点击取消）" : "○ 标记本调已在琴上通关"}</button>
        </div>
      `;

      container.querySelectorAll("[data-kh-pat]").forEach((b) => {
        b.onclick = () => { patIdx = parseInt(b.dataset.khPat, 10); render(); };
      });
      container.querySelectorAll("[data-kh-key]").forEach((b) => {
        b.onclick = () => { keyIdx = parseInt(b.dataset.khKey, 10); render(); };
      });
      container.querySelector("#kh-chk-rh").onchange = (e) => { playRH = e.target.checked; };
      container.querySelector("#kh-chk-lh").onchange = (e) => { playLH = e.target.checked; };
      container.querySelector("#kh-open-piano").onclick = () => {
        if (window.LaitzApp && window.LaitzApp.openPiano) window.LaitzApp.openPiano();
      };
      container.querySelector("#kh-mark-done").onclick = () => {
        if (doneSet.has(doneKey)) doneSet.delete(doneKey);
        else doneSet.add(doneKey);
        saveKhDone(doneSet);
        render();
      };
      container.querySelectorAll("[data-kh-one]").forEach((b) => {
        b.onclick = () => {
          const c = transposed[parseInt(b.dataset.khOne, 10)];
          const notes = [...(playLH ? [c.bass] : []), ...(playRH ? c.rh : [])];
          if (window.MusicAudio && notes.length) window.MusicAudio.playChord(notes, 1.0, 0, 0.28);
        };
      });
      container.querySelector("#kh-play-all").onclick = () => {
        if (!window.MusicAudio) return;
        if (window.LaitzApp && window.LaitzApp.openPiano) window.LaitzApp.openPiano();
        window.MusicAudio.stopAll();
        const rate = window.MusicAudio.playbackRate || 1;
        const step = Math.round(1150 / rate);
        transposed.forEach((c, i) => {
          const notes = [...(playLH ? [c.bass] : []), ...(playRH ? c.rh : [])];
          window.MusicAudio.activeTimers.push(
            setTimeout(() => {
              if (notes.length) window.MusicAudio.playChord(notes, 1.05 / rate, 0, 0.26);
            }, i * step)
          );
        });
      };
    }

    render();
  }

  window.LaitzPedagogy = {
    mountCounterpointLab,
    mountFiguredBassLab,
    mountAuralSkillsLab,
    mountAnalysisFormLab,
    mountKeyboardHarmonyLab,
    checkCounterpoint,
    checkFiguredBass,
    CF_EXERCISES,
    FB_EXERCISES,
  };
})();
