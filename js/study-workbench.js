/**
 * Conservatory Study Workbench for The Complete Musician (5th ed.)
 * 1. Interactive Pitch-Class Set Analyzer (Ch 31: Normal Order, Prime Form, Interval-Class Vector)
 * 2. Interactive 12x12 Twelve-Tone Matrix Generator & Live Web Audio Row Player (Ch 32)
 * 3. Active-Recall 501-Term Flashcards Engine with Mastery Persistence
 */
(function () {
  const PC_NAMES_SHARP = ["C", "C♯", "D", "D♯", "E", "F", "F♯", "G", "G♯", "A", "A♯", "B"];
  const PC_NAMES_FLAT = ["C", "D♭", "D", "E♭", "E", "F", "G♭", "G", "A♭", "A", "B♭", "B"];
  const PC_LABELS_INT = ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9", "T", "E"];
  const FLASH_STORAGE_KEY = "complete_musician_5e_zh_flash_mastered_v1";

  function mod12(n) {
    return ((n % 12) + 12) % 12;
  }

  function pcStr(n, mode = "int") {
    const m = mod12(n);
    if (mode === "sharp") return PC_NAMES_SHARP[m];
    if (mode === "flat") return PC_NAMES_FLAT[m];
    return PC_LABELS_INT[m];
  }

  // ================= EXACT STRAUS / LAITZ SET THEORY ALGORITHMS =================
  function computeNormalOrder(pcs) {
    const uniq = Array.from(new Set(pcs.map(mod12))).sort((a, b) => a - b);
    const n = uniq.length;
    if (n <= 1) return uniq;

    const rotations = [];
    for (let i = 0; i < n; i++) {
      const rot = [];
      for (let j = 0; j < n; j++) {
        rot.push(uniq[(i + j) % n]);
      }
      rotations.push(rot);
    }

    // Compare rotations: smallest outer interval, then smallest (rot[k] - rot[0]) from k = n-2 down to 1
    let candidates = rotations;
    for (let k = n - 1; k >= 1; k--) {
      let minSpan = 12;
      for (const r of candidates) {
        const span = mod12(r[k] - r[0]);
        if (span < minSpan) minSpan = span;
      }
      candidates = candidates.filter((r) => mod12(r[k] - r[0]) === minSpan);
      if (candidates.length === 1) break;
    }
    // Tie-break: lowest first pitch class
    candidates.sort((a, b) => a[0] - b[0]);
    return candidates[0];
  }

  function transposeToZero(arr) {
    if (!arr.length) return [];
    const base = arr[0];
    return arr.map((x) => mod12(x - base));
  }

  function comparePackedLeft(a, b) {
    for (let i = a.length - 1; i >= 0; i--) {
      if (a[i] !== b[i]) return a[i] - b[i];
    }
    return 0;
  }

  function computePrimeForm(pcs) {
    const norm = computeNormalOrder(pcs);
    if (norm.length <= 1) return transposeToZero(norm);
    const t0 = transposeToZero(norm);
    const inv = norm.map((x) => mod12(12 - x));
    const invNorm = computeNormalOrder(inv);
    const invT0 = transposeToZero(invNorm);
    return comparePackedLeft(t0, invT0) <= 0 ? t0 : invT0;
  }

  function computeICV(pcs) {
    const uniq = Array.from(new Set(pcs.map(mod12)));
    const icv = [0, 0, 0, 0, 0, 0];
    for (let i = 0; i < uniq.length; i++) {
      for (let j = i + 1; j < uniq.length; j++) {
        const d = mod12(uniq[j] - uniq[i]);
        const ic = Math.min(d, 12 - d);
        if (ic >= 1 && ic <= 6) icv[ic - 1]++;
      }
    }
    return icv;
  }

  const FAMOUS_PRIME_NAMES = {
    "(014)": "3-3 · 大小三度核心（韦伯恩常用）",
    "(015)": "3-4 · 半音+纯四度三音集",
    "(016)": "3-5 · 维也纳三音集（三全音+纯四）",
    "(025)": "3-7 · 五声核三音集",
    "(027)": "3-9 · 四度/五度叠置和弦（Quartal）",
    "(036)": "3-10 · 减三和弦",
    "(037)": "3-11 · 大/小三和弦（互为倒影同构）",
    "(048)": "3-12 · 增三和弦（对称三等分八度）",
    "(0123)": "4-1 · 半音音簇四音集",
    "(0148)": "4-19 · 大七/小大七核心（增三+半音）",
    "(0158)": "4-20 · 大七和弦",
    "(0167)": "4-9 · 维也纳四音和弦（高度对称）",
    "(0235)": "4-10 · 教会调式四音核",
    "(0258)": "4-27 · 属七 / 半减七和弦（互为倒影）",
    "(0268)": "4-25 · 法国增六和弦（全音对称）",
    "(0358)": "4-26 · 小七和弦",
    "(0369)": "4-28 · 减七和弦（四等分八度）",
    "(02479)": "5-35 · 五声音阶集合（零半音/零三全音）",
    "(02468T)": "6-35 · 全音阶集合（纯偶数音程）",
    "(013568T)": "7-35 · 自然大调/教会调式七音集",
    "(0134679T)": "8-28 · 八音阶（减音阶）集合",
  };

  const SET_PRESETS = [
    { name: "大三和弦", pcs: [0, 4, 7] },
    { name: "属七/半减七", pcs: [0, 4, 7, 10] },
    { name: "法国增六", pcs: [0, 2, 6, 8] },
    { name: "维也纳四音", pcs: [0, 1, 6, 7] },
    { name: "四度叠置", pcs: [0, 5, 10] },
    { name: "五声音阶", pcs: [0, 2, 4, 7, 9] },
    { name: "全音阶", pcs: [0, 2, 4, 6, 8, 10] },
    { name: "八音阶", pcs: [0, 1, 3, 4, 6, 7, 9, 10] },
  ];

  const ROW_PRESETS = [
    { name: "韦伯恩 Op. 27（经典对称序列）", row: [3, 11, 10, 2, 1, 0, 6, 4, 7, 5, 9, 8] },
    { name: "勋伯格《钢琴组曲》Op. 25", row: [4, 5, 7, 1, 6, 3, 8, 2, 11, 0, 9, 10] },
    { name: "贝尔格《小提琴协奏曲》（三和弦+全音）", row: [7, 10, 2, 6, 9, 0, 4, 8, 11, 1, 3, 5] },
    { name: "半音阶基准序列", row: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11] },
  ];

  function parseRowInput(str) {
    const tokens = String(str || "")
      .trim()
      .toUpperCase()
      .replace(/,/g, " ")
      .replace(/♯/g, "#")
      .replace(/♭/g, "B")
      .split(/\s+/)
      .filter(Boolean);
    const mapNote = {
      C: 0, "C#": 1, DB: 1, D: 2, "D#": 3, EB: 3, E: 4,
      F: 5, "F#": 6, GB: 6, G: 7, "G#": 8, AB: 8, A: 9, "A#": 10, BB: 10, B: 11,
      T: 10, A10: 10, E11: 11,
    };
    const pcs = [];
    for (const tok of tokens) {
      if (/^\d+$/.test(tok)) {
        const v = parseInt(tok, 10);
        if (v >= 0 && v <= 11) pcs.push(v);
      } else if (tok === "T") {
        pcs.push(10);
      } else if (tok === "E" && tokens.some((x) => /^\d+$/.test(x) || x === "T")) {
        pcs.push(11);
      } else if (mapNote[tok] !== undefined) {
        pcs.push(mapNote[tok]);
      }
    }
    const uniq = Array.from(new Set(pcs));
    return uniq.length === 12 ? uniq : null;
  }

  function buildTwelveToneMatrix(p0) {
    const i0 = p0.map((x) => mod12(2 * p0[0] - x));
    const grid = [];
    for (let r = 0; r < 12; r++) {
      const shift = mod12(i0[r] - p0[0]);
      grid.push(p0.map((x) => mod12(x + shift)));
    }
    return grid;
  }

  function mountPostTonalTools(container, defaultTab = "set") {
    if (!container) return;
    let activeTab = defaultTab; // "set" | "matrix"
    let selectedPcs = new Set([0, 4, 7]);
    let currentRow = ROW_PRESETS[0].row.slice();
    let matrixDisplay = "int"; // "int" | "sharp"
    let activeHighlight = null; // { type: "P"|"I"|"R"|"RI", idx: 0..11 }

    function render() {
      const pcsArr = Array.from(selectedPcs).sort((a, b) => a - b);
      const norm = computeNormalOrder(pcsArr);
      const prime = computePrimeForm(pcsArr);
      const icv = computeICV(pcsArr);
      const primeKey = `(${prime.map((x) => PC_LABELS_INT[x]).join("")})`;
      const famousLabel = FAMOUS_PRIME_NAMES[primeKey] || (pcsArr.length ? `${pcsArr.length} 音集合` : "点击钟面音级开始分析");

      const matrix = buildTwelveToneMatrix(currentRow);

      // Clock SVG nodes
      const cx = 130, cy = 130, rad = 96;
      const clockNodes = Array.from({ length: 12 }, (_, pc) => {
        const ang = (pc * 30 - 90) * (Math.PI / 180);
        const x = cx + rad * Math.cos(ang);
        const y = cy + rad * Math.sin(ang);
        const isOn = selectedPcs.has(pc);
        return `
          <g class="pc-clock-node ${isOn ? "active" : ""}" data-pc="${pc}" transform="translate(${x.toFixed(1)}, ${y.toFixed(1)})">
            <circle r="19" class="pc-clock-dot"></circle>
            <text y="-1" text-anchor="middle" class="pc-clock-int">${PC_LABELS_INT[pc]}</text>
            <text y="11" text-anchor="middle" class="pc-clock-name">${PC_NAMES_SHARP[pc]}</text>
          </g>
        `;
      }).join("");

      // Polygon connecting selected pitch classes in sorted clock order
      const polyPts = pcsArr
        .map((pc) => {
          const ang = (pc * 30 - 90) * (Math.PI / 180);
          return `${(cx + rad * Math.cos(ang)).toFixed(1)},${(cy + rad * Math.sin(ang)).toFixed(1)}`;
        })
        .join(" ");

      container.innerHTML = `
        <div class="lab-card workbench-card">
          <div class="wb-head">
            <div>
              <span class="lab-badge">进阶交互计算工坊 · Ch 31 &amp; Ch 32</span>
              <h3>音级集合分析器 &amp; 12×12 十二音矩阵生成器</h3>
            </div>
            <div class="seg-control wb-tabs">
              <button class="seg-btn ${activeTab === "set" ? "active" : ""}" data-wb-tab="set">🔢 音级集合分析器</button>
              <button class="seg-btn ${activeTab === "matrix" ? "active" : ""}" data-wb-tab="matrix">🎛 十二音矩阵工坊</button>
            </div>
          </div>

          ${
            activeTab === "set"
              ? `
            <div class="wb-presets">
              ${SET_PRESETS.map(
                (p, i) => `<button class="preset-pill" data-set-preset="${i}">${p.name}</button>`
              ).join("")}
              <button class="preset-pill" data-set-clear="1">清空</button>
            </div>
            <div class="wb-set-grid">
              <div class="pc-clock-wrap">
                <svg viewBox="0 0 260 260" class="pc-clock-svg" role="img" aria-label="12音级钟面">
                  <circle cx="130" cy="130" r="96" class="cof-ring"></circle>
                  ${pcsArr.length >= 2 ? `<polygon points="${polyPts}" class="pc-clock-poly"></polygon>` : ""}
                  <text x="130" y="126" text-anchor="middle" class="cof-center-title">${pcsArr.length} 音集</text>
                  <text x="130" y="143" text-anchor="middle" class="cof-center-sub">点击音级即响</text>
                  ${clockNodes}
                </svg>
              </div>
              <div class="wb-set-results">
                <div class="wb-metric-grid">
                  <div class="wb-metric">
                    <span class="wb-m-lbl">所选音级（PC Set）</span>
                    <strong class="wb-m-val">${pcsArr.length ? `{ ${pcsArr.map((x) => `${PC_LABELS_INT[x]}(${PC_NAMES_SHARP[x]})`).join(", ")} }` : "—"}</strong>
                  </div>
                  <div class="wb-metric">
                    <span class="wb-m-lbl">标准序（Normal Order）</span>
                    <strong class="wb-m-val">${norm.length ? `[ ${norm.map((x) => PC_LABELS_INT[x]).join(", ")} ]` : "—"}</strong>
                  </div>
                  <div class="wb-metric accent">
                    <span class="wb-m-lbl">原型形式（Prime Form）</span>
                    <strong class="wb-m-val">${prime.length ? primeKey : "—"}</strong>
                    <span class="wb-m-sub">${famousLabel}</span>
                  </div>
                  <div class="wb-metric">
                    <span class="wb-m-lbl">音程级向量（ICV &lt;ic1..ic6&gt;）</span>
                    <strong class="wb-m-val">&lt;${icv.join(" ")}&gt;</strong>
                    <span class="wb-m-sub">m2:${icv[0]} · M2:${icv[1]} · m3:${icv[2]} · M3:${icv[3]} · P4:${icv[4]} · TT:${icv[5]}</span>
                  </div>
                </div>
                <div class="wb-actions">
                  <button class="lab-btn primary" id="wb-play-chord" ${pcsArr.length ? "" : "disabled"}>▶ 柱式和声试听</button>
                  <button class="lab-btn" id="wb-play-arp" ${pcsArr.length ? "" : "disabled"}>♪ 分解旋律试听</button>
                </div>
              </div>
            </div>
          `
              : `
            <div class="wb-presets">
              ${ROW_PRESETS.map(
                (p, i) => `<button class="preset-pill" data-row-preset="${i}">${p.name}</button>`
              ).join("")}
              <button class="preset-pill" id="wb-row-random">🎲 随机生成 12 音序列</button>
            </div>
            <div class="wb-row-input-bar">
              <input type="text" id="wb-row-input" value="${currentRow.map((x) => PC_LABELS_INT[x]).join(" ")}" placeholder="输入 12 个不重复音级（如 0 1 9 2 T E 4 3 8 7 5 6 或 C C# A ...）" />
              <button class="lab-btn primary" id="wb-row-apply">生成矩阵</button>
              <button class="lab-btn" id="wb-row-toggle-disp">${matrixDisplay === "int" ? "切换为音名 (C–B)" : "切换为整数 (0–E)"}</button>
            </div>
            <div class="wb-matrix-hint">💡 点击任意 <strong>Pₙ / Iₙ / Rₙ / RIₙ</strong> 表头，即可高亮并直接用 Web Audio 试听该十二音序列形态！</div>
            <div class="wb-matrix-scroll">
              <table class="tt-matrix">
                <thead>
                  <tr>
                    <th class="tt-corner">P \ I</th>
                    ${matrix[0]
                      .map(
                        (v, c) =>
                          `<th><button class="tt-hdr-btn ${activeHighlight && activeHighlight.type === "I" && activeHighlight.idx === c ? "active" : ""}" data-tt-play="I" data-tt-idx="${c}">I<sub>${PC_LABELS_INT[v]}</sub></button></th>`
                      )
                      .join("")}
                    <th class="tt-corner">R</th>
                  </tr>
                </thead>
                <tbody>
                  ${matrix
                    .map((row, r) => {
                      const pLbl = PC_LABELS_INT[row[0]];
                      const rLbl = PC_LABELS_INT[row[0]];
                      return `
                        <tr>
                          <th><button class="tt-hdr-btn ${activeHighlight && activeHighlight.type === "P" && activeHighlight.idx === r ? "active" : ""}" data-tt-play="P" data-tt-idx="${r}">P<sub>${pLbl}</sub></button></th>
                          ${row
                            .map((val, c) => {
                              const hl =
                                activeHighlight &&
                                (((activeHighlight.type === "P" || activeHighlight.type === "R") && activeHighlight.idx === r) ||
                                  ((activeHighlight.type === "I" || activeHighlight.type === "RI") && activeHighlight.idx === c));
                              return `<td class="${r === c ? "tt-diag" : ""} ${hl ? "tt-hl" : ""}">${pcStr(val, matrixDisplay)}</td>`;
                            })
                            .join("")}
                          <th><button class="tt-hdr-btn ${activeHighlight && activeHighlight.type === "R" && activeHighlight.idx === r ? "active" : ""}" data-tt-play="R" data-tt-idx="${r}">R<sub>${rLbl}</sub></button></th>
                        </tr>
                      `;
                    })
                    .join("")}
                </tbody>
                <tfoot>
                  <tr>
                    <th class="tt-corner">RI</th>
                    ${matrix[0]
                      .map(
                        (v, c) =>
                          `<th><button class="tt-hdr-btn ${activeHighlight && activeHighlight.type === "RI" && activeHighlight.idx === c ? "active" : ""}" data-tt-play="RI" data-tt-idx="${c}">RI<sub>${PC_LABELS_INT[v]}</sub></button></th>`
                      )
                      .join("")}
                    <th class="tt-corner"></th>
                  </tr>
                </tfoot>
              </table>
            </div>
          `
          }
        </div>
      `;

      // Bind tab switch
      container.querySelectorAll("[data-wb-tab]").forEach((b) => {
        b.onclick = () => {
          activeTab = b.dataset.wbTab;
          render();
        };
      });

      if (activeTab === "set") {
        container.querySelectorAll(".pc-clock-node").forEach((g) => {
          g.onclick = () => {
            const pc = parseInt(g.dataset.pc, 10);
            if (selectedPcs.has(pc)) {
              selectedPcs.delete(pc);
            } else {
              selectedPcs.add(pc);
              if (window.MusicAudio) window.MusicAudio.playNote(60 + pc, 0.55, 0, 0.4);
            }
            render();
          };
        });
        container.querySelectorAll("[data-set-preset]").forEach((b) => {
          b.onclick = () => {
            const p = SET_PRESETS[parseInt(b.dataset.setPreset, 10)];
            selectedPcs = new Set(p.pcs);
            render();
            if (window.MusicAudio) window.MusicAudio.playChord(p.pcs.map((x) => 60 + x), 1.0, 0, 0.28);
          };
        });
        const clr = container.querySelector("[data-set-clear]");
        if (clr) {
          clr.onclick = () => {
            selectedPcs.clear();
            render();
          };
        }
        const playCh = container.querySelector("#wb-play-chord");
        if (playCh) {
          playCh.onclick = () => {
            if (window.MusicAudio && pcsArr.length) {
              window.MusicAudio.playChord(pcsArr.map((x) => 60 + x), 1.3, 0, 0.26);
            }
          };
        }
        const playArp = container.querySelector("#wb-play-arp");
        if (playArp) {
          playArp.onclick = () => {
            if (window.MusicAudio && norm.length) {
              const rate = window.MusicAudio.playbackRate || 1;
              let prev = 59;
              const midis = norm.map((pc) => {
                let m = 60 + pc;
                while (m <= prev) m += 12;
                prev = m;
                return m;
              });
              window.MusicAudio.playSequence(midis, Math.round(300 / rate), 0.5);
            }
          };
        }
      } else {
        container.querySelectorAll("[data-row-preset]").forEach((b) => {
          b.onclick = () => {
            currentRow = ROW_PRESETS[parseInt(b.dataset.rowPreset, 10)].row.slice();
            activeHighlight = null;
            render();
          };
        });
        const rndBtn = container.querySelector("#wb-row-random");
        if (rndBtn) {
          rndBtn.onclick = () => {
            const arr = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
            for (let i = arr.length - 1; i > 0; i--) {
              const j = Math.floor(Math.random() * (i + 1));
              [arr[i], arr[j]] = [arr[j], arr[i]];
            }
            currentRow = arr;
            activeHighlight = null;
            render();
          };
        }
        const applyBtn = container.querySelector("#wb-row-apply");
        if (applyBtn) {
          applyBtn.onclick = () => {
            const parsed = parseRowInput(container.querySelector("#wb-row-input").value);
            if (!parsed) {
              alert("请输入 12 个互不重复的音级（支持 0–11、T/E 或 C–B 音名，用空格分隔）。");
              return;
            }
            currentRow = parsed;
            activeHighlight = null;
            render();
          };
        }
        const dispBtn = container.querySelector("#wb-row-toggle-disp");
        if (dispBtn) {
          dispBtn.onclick = () => {
            matrixDisplay = matrixDisplay === "int" ? "sharp" : "int";
            render();
          };
        }
        container.querySelectorAll("[data-tt-play]").forEach((btn) => {
          btn.onclick = () => {
            const type = btn.dataset.ttPlay;
            const idx = parseInt(btn.dataset.ttIdx, 10);
            activeHighlight = { type, idx };
            render();
            let seq = [];
            if (type === "P") seq = matrix[idx].slice();
            else if (type === "R") seq = matrix[idx].slice().reverse();
            else if (type === "I") seq = matrix.map((r) => r[idx]);
            else if (type === "RI") seq = matrix.map((r) => r[idx]).reverse();
            if (window.MusicAudio) {
              const rate = window.MusicAudio.playbackRate || 1;
              window.MusicAudio.playSequence(
                seq.map((pc) => 60 + pc),
                Math.round(280 / rate),
                0.45
              );
            }
          };
        });
      }
    }

    render();
  }

  // ================= 501-TERM FLASHCARDS ENGINE =================
  function loadMasteredSet() {
    try {
      return new Set(JSON.parse(localStorage.getItem(FLASH_STORAGE_KEY) || "[]"));
    } catch (_) {
      return new Set();
    }
  }

  function saveMasteredSet(set) {
    try {
      localStorage.setItem(FLASH_STORAGE_KEY, JSON.stringify(Array.from(set)));
    } catch (_) {}
  }

  let flashMastered = loadMasteredSet();
  let flashDeck = [];
  let flashIdx = 0;
  let flashFlipped = false;
  let flashOnlyUnmastered = false;
  let flashPromptMode = "en2zh"; // "en2zh" | "zh2def"

  function renderFlashcards(container, items) {
    if (!container) return;
    const pool = flashOnlyUnmastered ? items.filter((it) => !flashMastered.has(it.id)) : items.slice();
    // Sync deck if pool changed materially
    const poolIds = pool.map((x) => x.id).join(",");
    if (container.dataset.poolSig !== poolIds) {
      container.dataset.poolSig = poolIds;
      flashDeck = pool.slice();
      flashIdx = 0;
      flashFlipped = false;
    }

    const totalMastered = items.filter((it) => flashMastered.has(it.id)).length;
    const card = flashDeck[flashIdx];

    if (!card) {
      container.innerHTML = `
        <div class="flash-stage">
          <div class="flash-topbar">
            <span>当前筛选范围已掌握：<strong>${totalMastered} / ${items.length}</strong> 条</span>
            <button class="lab-btn" id="fc-show-all">显示全部词条继续复习</button>
          </div>
          <div class="study-empty" style="padding:44px 16px;">🎉 太棒了！当前筛选条件下的术语已全部标记为「已掌握」。</div>
        </div>
      `;
      const allBtn = container.querySelector("#fc-show-all");
      if (allBtn) {
        allBtn.onclick = () => {
          flashOnlyUnmastered = false;
          container.dataset.poolSig = "";
          renderFlashcards(container, items);
        };
      }
      return;
    }

    const isMastered = flashMastered.has(card.id);
    const frontMain = flashPromptMode === "en2zh" ? card.term_en : card.term_zh;
    const frontSub = flashPromptMode === "en2zh" ? "请回忆对应的中国大陆音乐学院标准中文译名与核心含义" : "请回忆对应的英文原词与乐理定义";

    container.innerHTML = `
      <div class="flash-stage">
        <div class="flash-topbar">
          <div class="flash-stats">
            <span>卡片 <strong>${flashIdx + 1} / ${flashDeck.length}</strong></span>
            <span class="flash-dot">·</span>
            <span>本组已掌握 <strong>${totalMastered} / ${items.length}</strong></span>
          </div>
          <div class="flash-controls">
            <button class="cat-pill ${flashPromptMode === "en2zh" ? "active" : ""}" id="fc-mode-en">英文 → 中文</button>
            <button class="cat-pill ${flashPromptMode === "zh2def" ? "active" : ""}" id="fc-mode-zh">中文 → 释义</button>
            <label class="flash-check"><input type="checkbox" id="fc-only-new" ${flashOnlyUnmastered ? "checked" : ""} /> 仅练待巩固</label>
            <button class="lab-btn ghost" id="fc-shuffle">🔀 洗牌</button>
          </div>
        </div>

        <div class="flash-card ${flashFlipped ? "flipped" : ""}" id="fc-card-box" role="button" tabindex="0" title="点击翻转查看释义">
          <div class="flash-card-top">
            <span class="gloss-cat-tag">${card.category}</span>
            ${isMastered ? '<span class="flash-mastered-tag">✓ 已掌握</span>' : '<span class="flash-todo-tag">待巩固</span>'}
          </div>
          ${
            !flashFlipped
              ? `
            <div class="flash-front-body">
              <div class="flash-front-term">${frontMain}</div>
              <div class="flash-front-hint">${frontSub}</div>
              <div class="flash-tap-tip">点击卡片翻转查看标准译名与释义 ↻</div>
            </div>
          `
              : `
            <div class="flash-back-body">
              <div class="flash-back-zh">${card.term_zh}</div>
              <div class="flash-back-en">${card.term_en}</div>
              <div class="flash-back-def">${card.def_html_zh}</div>
            </div>
          `
          }
        </div>

        <div class="flash-action-bar">
          <button class="lab-btn ghost" id="fc-prev" ${flashIdx <= 0 ? "disabled" : ""}>← 上一张</button>
          <button class="lab-btn" id="fc-review">↻ 标记待巩固并下一张</button>
          <button class="lab-btn primary" id="fc-master">✓ 已掌握并下一张</button>
          <button class="lab-btn ghost" id="fc-next" ${flashIdx >= flashDeck.length - 1 ? "disabled" : ""}>下一张 →</button>
        </div>
      </div>
    `;

    container.querySelector("#fc-card-box").onclick = () => {
      flashFlipped = !flashFlipped;
      renderFlashcards(container, items);
    };
    container.querySelector("#fc-mode-en").onclick = () => {
      flashPromptMode = "en2zh";
      flashFlipped = false;
      renderFlashcards(container, items);
    };
    container.querySelector("#fc-mode-zh").onclick = () => {
      flashPromptMode = "zh2def";
      flashFlipped = false;
      renderFlashcards(container, items);
    };
    container.querySelector("#fc-only-new").onchange = (e) => {
      flashOnlyUnmastered = e.target.checked;
      container.dataset.poolSig = "";
      renderFlashcards(container, items);
    };
    container.querySelector("#fc-shuffle").onclick = () => {
      for (let i = flashDeck.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [flashDeck[i], flashDeck[j]] = [flashDeck[j], flashDeck[i]];
      }
      flashIdx = 0;
      flashFlipped = false;
      renderFlashcards(container, items);
    };
    container.querySelector("#fc-prev").onclick = () => {
      if (flashIdx > 0) {
        flashIdx--;
        flashFlipped = false;
        renderFlashcards(container, items);
      }
    };
    container.querySelector("#fc-next").onclick = () => {
      if (flashIdx < flashDeck.length - 1) {
        flashIdx++;
        flashFlipped = false;
        renderFlashcards(container, items);
      }
    };
    container.querySelector("#fc-review").onclick = () => {
      flashMastered.delete(card.id);
      saveMasteredSet(flashMastered);
      if (flashIdx < flashDeck.length - 1) flashIdx++;
      else flashIdx = 0;
      flashFlipped = false;
      renderFlashcards(container, items);
    };
    container.querySelector("#fc-master").onclick = () => {
      flashMastered.add(card.id);
      saveMasteredSet(flashMastered);
      if (flashOnlyUnmastered) {
        container.dataset.poolSig = "";
      } else if (flashIdx < flashDeck.length - 1) {
        flashIdx++;
      } else {
        flashIdx = 0;
      }
      flashFlipped = false;
      renderFlashcards(container, items);
    };
  }

  // ================= SATB FOUR-PART VOICE-LEADING CHECKER (Ch 5–24 · TONAL & MIDI CAPTURE) =================
  const VOICE_NAMES = ["S 女高", "A 女低", "T 男高", "B 男低"];
  const VOICE_RANGES = [
    [60, 79], // S: C4..G5
    [55, 74], // A: G3..D5
    [48, 67], // T: C3..G4
    [40, 62], // B: E2..D4
  ];

  const SATB_KEYS = [
    { id: "C", label: "C 大调", tonic: 0, mode: "major", flat: false },
    { id: "G", label: "G 大调 (1♯)", tonic: 7, mode: "major", flat: false },
    { id: "D", label: "D 大调 (2♯)", tonic: 2, mode: "major", flat: false },
    { id: "F", label: "F 大调 (1♭)", tonic: 5, mode: "major", flat: true },
    { id: "Bb", label: "B♭ 大调 (2♭)", tonic: 10, mode: "major", flat: true },
    { id: "Eb", label: "E♭ 大调 (3♭)", tonic: 3, mode: "major", flat: true },
    { id: "a", label: "a 小调", tonic: 9, mode: "minor", flat: false },
    { id: "c", label: "c 小调 (3♭)", tonic: 0, mode: "minor", flat: true },
    { id: "d", label: "d 小调 (1♭)", tonic: 2, mode: "minor", flat: true },
    { id: "g", label: "g 小调 (2♭)", tonic: 7, mode: "minor", flat: true },
  ];

  const SATB_PRESETS = [
    {
      name: "✓ 标准乐句模型 I – IV – V⁷ – I",
      keyId: "C",
      chords: [
        [72, 64, 55, 48],
        [72, 65, 57, 53],
        [71, 65, 55, 43],
        [72, 64, 55, 48],
      ],
    },
    {
      name: "✕ 错误示范（平行五/八度 + 重复导音 + 七音未解决）",
      keyId: "C",
      chords: [
        [76, 67, 60, 48],
        [77, 69, 62, 50], // parallel P5 & P8
        [71, 65, 59, 43], // doubled leading tone B + F(7th)
        [76, 67, 60, 48], // unresolved 7th F->G & S B->E
      ],
    },
    {
      name: "✓ 拿波里进行 i – N⁶ – V – i（c 小调）",
      keyId: "c",
      chords: [
        [72, 63, 55, 48],
        [73, 65, 56, 53],
        [71, 62, 55, 43],
        [72, 63, 55, 48],
      ],
    },
    {
      name: "✓ 德国增六解决 i – Ger⁺⁶ – V⁶₄ – V（c 小调）",
      keyId: "c",
      chords: [
        [72, 63, 55, 48],
        [72, 66, 63, 56],
        [72, 67, 63, 55],
        [71, 67, 62, 55],
      ],
    },
  ];

  function midiNameSimple(m, preferFlat = false) {
    const oct = Math.floor(m / 12) - 1;
    const arr = preferFlat ? PC_NAMES_FLAT : PC_NAMES_SHARP;
    return `${arr[mod12(m)]}${oct}`;
  }

  function analyzeRomanNumeral(chord, keyObj = SATB_KEYS[0]) {
    const t = keyObj.tonic;
    const isMin = keyObj.mode === "minor";
    const rels = new Set(chord.map((m) => mod12(m - t)));
    const bass = mod12(chord[3] - t);
    const has = (x) => rels.has(x);
    const hasAll = (arr) => arr.every((x) => rels.has(x));

    // Chromatic harmonies first
    if (hasAll([8, 0, 3, 6])) return "Ger⁺⁶";
    if (hasAll([8, 0, 2, 6])) return "Fr⁺⁶";
    if (hasAll([8, 0, 6]) && rels.size === 3) return "It⁺⁶";
    if (hasAll([1, 5, 8]) && rels.size <= 3) return bass === 5 ? "N⁶" : bass === 1 ? "N" : "N⁶₄";
    if (hasAll([0, 3, 6, 9])) return "ct°⁷";

    // Dominant seventh (7, 11, 5, optional 2)
    if (hasAll([7, 11, 5]) && !has(0)) {
      if (bass === 7) return "V⁷";
      if (bass === 11) return "V⁶₅";
      if (bass === 2) return "V⁴₃";
      if (bass === 5) return "V⁴₂";
    }
    // Leading-tone seventh (11, 2, 5, 8 or 9)
    if (hasAll([11, 2, 5, 8])) return bass === 11 ? "vii°⁷" : "vii°";
    if (hasAll([11, 2, 5, 9])) return bass === 11 ? "viiø⁷" : "viiø";
    // Supertonic seventh
    if (hasAll([2, 5, 9, 0])) return bass === 5 ? "ii⁶₅" : bass === 2 ? "ii⁷" : "ii⁴₃";
    if (hasAll([2, 5, 8, 0])) return bass === 5 ? "iiø⁶₅" : "iiø⁷";

    // Triads & inversions
    const invTriad = (root, third, fifth, sym) => {
      if (bass === root) return sym;
      if (bass === third) return `${sym}⁶`;
      if (bass === fifth) return `${sym}⁶₄`;
      return sym;
    };

    if (hasAll([0, 4, 7]) && rels.size === 3) return invTriad(0, 4, 7, "I");
    if (hasAll([0, 3, 7]) && rels.size === 3) return bass === 7 ? "Cad⁶₄" : invTriad(0, 3, 7, "i");
    if (hasAll([7, 11, 2]) && rels.size === 3) return invTriad(7, 11, 2, "V");
    if (hasAll([7, 11]) && rels.size === 2) return "V";
    if (hasAll([5, 9, 0]) && rels.size === 3) return invTriad(5, 9, 0, "IV");
    if (hasAll([5, 8, 0]) && rels.size === 3) return invTriad(5, 8, 0, "iv");
    if (hasAll([2, 5, 9]) && rels.size === 3) return invTriad(2, 5, 9, "ii");
    if (hasAll([2, 5, 8]) && rels.size === 3) return invTriad(2, 5, 8, "ii°");
    if (hasAll([9, 0, 4]) && rels.size === 3) return invTriad(9, 0, 4, "vi");
    if (hasAll([8, 0, 3]) && rels.size === 3) return invTriad(8, 0, 3, "VI");
    if (hasAll([4, 7, 11]) && rels.size === 3) return invTriad(4, 7, 11, "iii");
    if (hasAll([3, 7, 10]) && rels.size === 3) return invTriad(3, 7, 10, "III");
    if (hasAll([11, 2, 5]) && rels.size === 3) return invTriad(11, 2, 5, "vii°");
    return isMin ? "和弦" : "和弦";
  }

  function checkSATB(chords, keyObj = SATB_KEYS[0]) {
    const issues = []; // { type: "err"|"warn", chordIdx, voices: [v1, v2], msg }
    const pairs = [
      [0, 1], [0, 2], [0, 3],
      [1, 2], [1, 3], [2, 3],
    ];
    const t = keyObj ? keyObj.tonic : 0;
    const romans = chords.map((ch) => analyzeRomanNumeral(ch, keyObj));

    for (let c = 0; c < chords.length; c++) {
      const ch = chords[c];
      const rn = romans[c];
      // 1. Voice crossing & spacing
      for (let v = 0; v < 3; v++) {
        if (ch[v] < ch[v + 1]) {
          issues.push({
            type: "err",
            chordIdx: c,
            voices: [v, v + 1],
            msg: `第 ${c + 1} 和弦（${rn}）：${VOICE_NAMES[v]} 低于 ${VOICE_NAMES[v + 1]}（声部交叉）`,
          });
        }
      }
      if (ch[0] - ch[1] > 12) {
        issues.push({
          type: "err",
          chordIdx: c,
          voices: [0, 1],
          msg: `第 ${c + 1} 和弦（${rn}）：女高与女低间距超过八度（${ch[0] - ch[1]} 半音）`,
        });
      }
      if (ch[1] - ch[2] > 12) {
        issues.push({
          type: "err",
          chordIdx: c,
          voices: [1, 2],
          msg: `第 ${c + 1} 和弦（${rn}）：女低与男高间距超过八度（${ch[1] - ch[2]} 半音）`,
        });
      }

      // 2. Tonal Doubling check: Doubled Leading Tone (7^ = rel 11) in V / V7 / vii°
      if (/^(V|vii)/.test(rn)) {
        const ltVoices = [];
        for (let v = 0; v < 4; v++) {
          if (mod12(ch[v] - t) === 11) ltVoices.push(v);
        }
        if (ltVoices.length >= 2) {
          issues.push({
            type: "err",
            chordIdx: c,
            voices: ltVoices.slice(0, 2),
            msg: `第 ${c + 1} 和弦（${rn}）：${ltVoices.map((v) => VOICE_NAMES[v]).join(" 与 ")}【重复导音 7̂】（倾向音不可重复）`,
          });
        }
      }

      // 3. Vocal range check
      for (let v = 0; v < 4; v++) {
        const [lo, hi] = VOICE_RANGES[v];
        if (ch[v] < lo || ch[v] > hi) {
          issues.push({
            type: "warn",
            chordIdx: c,
            voices: [v],
            msg: `第 ${c + 1} 和弦：${VOICE_NAMES[v]}（${midiNameSimple(ch[v], keyObj.flat)}）超出常规人声音域`,
          });
        }
      }

      // 4. Pairwise transitions c -> c+1
      if (c < chords.length - 1) {
        const nx = chords[c + 1];
        const nextRn = romans[c + 1];

        // Tonal Tendency-Tone Resolutions:
        // (a) Outer-voice (Soprano) Leading Tone 7^ -> 1^ on V/V7/vii° -> I/i/vi/VI
        if (/^(V|vii)/.test(rn) && /^(I|i|vi|VI)/.test(nextRn) && !/^ii/.test(nextRn)) {
          if (mod12(ch[0] - t) === 11 && nx[0] - ch[0] !== 1) {
            issues.push({
              type: "err",
              chordIdx: c,
              voices: [0],
              msg: `第 ${c + 1}→${c + 2} 和弦（${rn}→${nextRn}）：女高音导音 7̂ 未半音上行解决至主音 1̂`,
            });
          }
        }
        // (b) Dominant Seventh chordal 7th (4^ = rel 5) -> 3^ (rel 4 or 3) downward step on V7 -> I/i
        if (/^V(⁷|⁶₅|⁴₃|⁴₂)/.test(rn) && /^(I|i)(?!i)/.test(nextRn)) {
          for (let v = 0; v < 4; v++) {
            if (mod12(ch[v] - t) === 5) {
              const step = nx[v] - ch[v];
              if (step !== -1 && step !== -2) {
                issues.push({
                  type: "err",
                  chordIdx: c,
                  voices: [v],
                  msg: `第 ${c + 1}→${c + 2} 和弦（${rn}→${nextRn}）：${VOICE_NAMES[v]}的属七和弦七音（4̂）未下行级进解决至 3̂`,
                });
              }
            }
          }
        }

        // Voice overlap check
        for (let v = 0; v < 3; v++) {
          if (nx[v] < ch[v + 1] || nx[v + 1] > ch[v]) {
            issues.push({
              type: "warn",
              chordIdx: c,
              voices: [v, v + 1],
              msg: `第 ${c + 1}→${c + 2} 和弦：${VOICE_NAMES[v]} 与 ${VOICE_NAMES[v + 1]} 发生声部超越（Voice Overlap）`,
            });
          }
        }
        for (const [v1, v2] of pairs) {
          const d1 = nx[v1] - ch[v1];
          const d2 = nx[v2] - ch[v2];
          const iv1 = Math.abs(ch[v1] - ch[v2]) % 12;
          const iv2 = Math.abs(nx[v1] - nx[v2]) % 12;
          if (d1 === 0 && d2 === 0) continue;

          const sameDir = (d1 > 0 && d2 > 0) || (d1 < 0 && d2 < 0);
          const oppDir = (d1 > 0 && d2 < 0) || (d1 < 0 && d2 > 0);

          if (iv1 === 7 && iv2 === 7 && sameDir) {
            issues.push({
              type: "err",
              chordIdx: c,
              voices: [v1, v2],
              pairTransition: true,
              msg: `第 ${c + 1}→${c + 2} 和弦：${VOICE_NAMES[v1]} 与 ${VOICE_NAMES[v2]} 出现【平行五度】`,
            });
          } else if (iv1 === 0 && iv2 === 0 && sameDir) {
            issues.push({
              type: "err",
              chordIdx: c,
              voices: [v1, v2],
              pairTransition: true,
              msg: `第 ${c + 1}→${c + 2} 和弦：${VOICE_NAMES[v1]} 与 ${VOICE_NAMES[v2]} 出现【平行八度 / 同度】`,
            });
          } else if (iv1 === 7 && iv2 === 7 && oppDir) {
            issues.push({
              type: "err",
              chordIdx: c,
              voices: [v1, v2],
              pairTransition: true,
              msg: `第 ${c + 1}→${c + 2} 和弦：${VOICE_NAMES[v1]} 与 ${VOICE_NAMES[v2]} 出现【反向五度】`,
            });
          } else if (iv1 === 0 && iv2 === 0 && oppDir) {
            issues.push({
              type: "err",
              chordIdx: c,
              voices: [v1, v2],
              pairTransition: true,
              msg: `第 ${c + 1}→${c + 2} 和弦：${VOICE_NAMES[v1]} 与 ${VOICE_NAMES[v2]} 出现【反向八度】`,
            });
          } else if (v1 === 0 && v2 === 3 && sameDir && (iv2 === 7 || iv2 === 0) && Math.abs(d1) > 2) {
            issues.push({
              type: "warn",
              chordIdx: c,
              voices: [0, 3],
              pairTransition: true,
              msg: `第 ${c + 1}→${c + 2} 和弦：外声部同向跳进进入${iv2 === 7 ? "五度" : "八度"}（隐伏${iv2 === 7 ? "五度" : "八度"}）`,
            });
          }
        }
      }
    }
    return issues;
  }

  function renderSATBGrandStaffSVG(chords, issues, keyObj = SATB_KEYS[0]) {
    const stepMapSharp = [0, 0, 1, 1, 2, 3, 3, 4, 4, 5, 5, 6];
    const stepMapFlat = [0, 1, 1, 2, 2, 3, 4, 4, 5, 5, 6, 6];
    const accMap = [0, 1, 0, 1, 0, 0, 1, 0, 1, 0, 1, 0];
    const stepMap = keyObj.flat ? stepMapFlat : stepMapSharp;
    const accGlyph = keyObj.flat ? "♭" : "♯";
    const trebleLines = [26, 36, 46, 56, 66];
    const bassLines = [96, 106, 116, 126, 136];
    const xs = [110, 210, 310, 410];

    function voiceY(midi, vIdx) {
      const oct = Math.floor(midi / 12) - 1;
      const pc = mod12(midi);
      const diat = oct * 7 + stepMap[pc];
      const inTreble = vIdx <= 1;
      return inTreble ? 66 - (diat - 30) * 5 : 136 - (diat - 18) * 5;
    }

    let svg = "";
    trebleLines.forEach((y) => (svg += `<line x1="20" y1="${y}" x2="465" y2="${y}" class="gs-line"/>`));
    bassLines.forEach((y) => (svg += `<line x1="20" y1="${y}" x2="465" y2="${y}" class="gs-line"/>`));
    svg += `<line x1="20" y1="26" x2="20" y2="136" class="gs-bar"/>`;
    svg += `<line x1="465" y1="26" x2="465" y2="136" class="gs-bar"/>`;
    svg += `<text x="27" y="61" class="gs-clef treble">𝄞</text>`;
    svg += `<text x="28" y="125" class="gs-clef bass">𝄢</text>`;
    svg += `<text x="24" y="168" class="satb-key-lbl">${keyObj.label}：</text>`;

    issues.forEach((is) => {
      if (is.pairTransition && is.voices.length === 2) {
        const c = is.chordIdx;
        const [v1, v2] = is.voices;
        const y1a = voiceY(chords[c][v1], v1);
        const y1b = voiceY(chords[c + 1][v1], v1);
        const y2a = voiceY(chords[c][v2], v2);
        const y2b = voiceY(chords[c + 1][v2], v2);
        const cls = is.type === "err" ? "satb-err-line" : "satb-warn-line";
        svg += `<line x1="${xs[c]}" y1="${y1a}" x2="${xs[c + 1]}" y2="${y1b}" class="${cls}"/>`;
        svg += `<line x1="${xs[c]}" y1="${y2a}" x2="${xs[c + 1]}" y2="${y2b}" class="${cls}"/>`;
      }
    });

    chords.forEach((ch, c) => {
      const rn = analyzeRomanNumeral(ch, keyObj);
      svg += `<text x="${xs[c]}" y="168" text-anchor="middle" class="satb-rn-lbl">${rn}</text>`;
      ch.forEach((m, v) => {
        const y = voiceY(m, v);
        const pc = mod12(m);
        const stemUp = v === 0 || v === 2;
        const x = xs[c];
        const oct = Math.floor(m / 12) - 1;
        const diat = oct * 7 + stepMap[pc];
        if (v <= 1 && diat <= 28) {
          for (let d = 28; d >= diat; d -= 2) {
            const ly = 66 - (d - 30) * 5;
            svg += `<line x1="${x - 11}" y1="${ly}" x2="${x + 11}" y2="${ly}" class="gs-ledger"/>`;
          }
        } else if (v >= 2 && diat >= 28) {
          for (let d = 28; d <= diat; d += 2) {
            const ly = 136 - (d - 18) * 5;
            svg += `<line x1="${x - 11}" y1="${ly}" x2="${x + 11}" y2="${ly}" class="gs-ledger"/>`;
          }
        }
        if (accMap[pc]) {
          svg += `<text x="${x - 15}" y="${y + 4}" class="gs-acc">${accGlyph}</text>`;
        }
        svg += `<ellipse cx="${x}" cy="${y}" rx="6.2" ry="4.5" transform="rotate(-18 ${x} ${y})" class="gs-note"/>`;
        const sx = stemUp ? x + 5.5 : x - 5.5;
        const sy2 = stemUp ? y - 26 : y + 26;
        svg += `<line x1="${sx}" y1="${y}" x2="${sx}" y2="${sy2}" class="gs-stem"/>`;
      });
    });

    return `<svg viewBox="0 0 485 180" class="satb-staff-svg" role="img" aria-label="SATB 四部和声大谱表">${svg}</svg>`;
  }

  let activeSatbMidiHandler = null;

  function mountSATBChecker(container) {
    let chords = SATB_PRESETS[0].chords.map((r) => r.slice());
    let keyId = SATB_PRESETS[0].keyId;
    let recordingChordIdx = -1;
    let captureBuf = [];
    let voiceEnabled = [true, true, true, true]; // S, A, T, B Solo/Mute

    activeSatbMidiHandler = (midi, isFromMidi, heldSet) => {
      if (recordingChordIdx < 0 || !container.isConnected) return;
      if (isFromMidi && heldSet && heldSet.size >= 4) {
        const four = Array.from(heldSet).sort((a, b) => b - a).slice(0, 4);
        chords[recordingChordIdx] = four;
        recordingChordIdx = -1;
        captureBuf = [];
        render();
        return;
      }
      if (!captureBuf.includes(midi)) captureBuf.push(midi);
      if (captureBuf.length >= 4) {
        chords[recordingChordIdx] = captureBuf.slice(0, 4).sort((a, b) => b - a);
        recordingChordIdx = -1;
        captureBuf = [];
        render();
      } else {
        render();
      }
    };

    function render() {
      const keyObj = SATB_KEYS.find((k) => k.id === keyId) || SATB_KEYS[0];
      const issues = checkSATB(chords, keyObj);
      const errCount = issues.filter((i) => i.type === "err").length;
      const warnCount = issues.filter((i) => i.type === "warn").length;

      container.innerHTML = `
        <div class="wb-presets">
          <select id="satb-key-select" class="piano-ctrl-btn" title="选择分析调性（自动识别罗马数字、升降记谱与倾向音解决）">
            ${SATB_KEYS.map((k) => `<option value="${k.id}" ${k.id === keyId ? "selected" : ""}>调性：${k.label}</option>`).join("")}
          </select>
          ${SATB_PRESETS.map((p, i) => `<button class="preset-pill" data-satb-preset="${i}">${p.name}</button>`).join("")}
          <button class="lab-btn primary" id="satb-play-all">▶ 试听整段四部和声</button>
          <button class="lab-btn" id="satb-exp-mid" title="导出四部和声标准 MIDI (.mid)">⬇ MIDI</button>
          <button class="lab-btn" id="satb-exp-xml" title="导出 MusicXML 至打谱软件">⬇ MusicXML</button>
        </div>

        <div class="solo-mute-bar">
          <span>分声部独奏 / 静音：</span>
          ${VOICE_NAMES.map((vn, vi) => `<label><input type="checkbox" data-satb-vchk="${vi}" ${voiceEnabled[vi] ? "checked" : ""} /> ${vn}</label>`).join("")}
          <button class="piano-ctrl-btn" id="satb-outer-only">仅听外声部 (S+B)</button>
          <button class="piano-ctrl-btn" id="satb-all-voices">全部声部</button>
        </div>

        ${
          recordingChordIdx >= 0
            ? `<div class="piano-drill-bar">
                <span>🎹 正在为 <strong>和弦 ${recordingChordIdx + 1}</strong> 录入四部音高：请在蓝牙 MIDI 电钢齐奏 4 音（或在下方钢琴依次点 4 个音），已收 <strong>${captureBuf.length}/4</strong> 音</span>
                <button class="piano-ctrl-btn" id="satb-cancel-rec">取消录入</button>
              </div>`
            : ""
        }

        <div class="satb-staff-box">
          ${renderSATBGrandStaffSVG(chords, issues, keyObj)}
        </div>

        <div class="satb-editor-grid">
          ${chords
            .map((ch, ci) => {
              const rn = analyzeRomanNumeral(ch, keyObj);
              const isRec = recordingChordIdx === ci;
              return `
              <div class="satb-col ${isRec ? "recording" : ""}">
                <div class="satb-col-head">
                  <strong>和弦 ${ci + 1} <span class="satb-rn-chip">${rn}</span></strong>
                  <div style="display:flex;gap:4px;">
                    <button class="piano-ctrl-btn ${isRec ? "active" : ""}" data-satb-rec="${ci}" title="用蓝牙 MIDI / 屏幕钢琴录入本和弦四音">🎹</button>
                    <button class="piano-ctrl-btn" data-satb-play-one="${ci}" title="单听此和弦">▶</button>
                  </div>
                </div>
                ${ch
                  .map(
                    (m, vi) => `
                  <div class="satb-voice-row">
                    <span class="satb-v-lbl">${VOICE_NAMES[vi]}</span>
                    <button class="satb-step-btn" data-sc="${ci}" data-sv="${vi}" data-sd="-1">−</button>
                    <span class="satb-pitch-val">${midiNameSimple(m, keyObj.flat)}</span>
                    <button class="satb-step-btn" data-sc="${ci}" data-sv="${vi}" data-sd="1">+</button>
                  </div>
                `
                  )
                  .join("")}
              </div>
            `;
            })
            .join("")}
        </div>

        <div class="satb-report ${errCount === 0 ? "ok" : "has-err"}">
          <div class="satb-report-head">
            ${
              errCount === 0 && warnCount === 0
                ? `✓ ${keyObj.label} 四部和声声部进行与倾向音解决全部规范！`
                : `【${keyObj.label}】检出 <strong>${errCount}</strong> 处严重违规 · <strong>${warnCount}</strong> 处预警`
            }
          </div>
          ${
            issues.length
              ? `<ul class="satb-issue-list">${issues
                  .map((it) => `<li class="${it.type}">${it.type === "err" ? "✕" : "⚠"} ${it.msg}</li>`)
                  .join("")}</ul>`
              : ""
          }
        </div>
      `;

      container.querySelector("#satb-key-select").onchange = (e) => {
        keyId = e.target.value;
        render();
      };
      container.querySelectorAll("[data-satb-preset]").forEach((b) => {
        b.onclick = () => {
          const p = SATB_PRESETS[parseInt(b.dataset.satbPreset, 10)];
          chords = p.chords.map((r) => r.slice());
          keyId = p.keyId;
          recordingChordIdx = -1;
          captureBuf = [];
          render();
        };
      });
      container.querySelectorAll("[data-satb-rec]").forEach((b) => {
        b.onclick = () => {
          const ci = parseInt(b.dataset.satbRec, 10);
          recordingChordIdx = recordingChordIdx === ci ? -1 : ci;
          captureBuf = [];
          if (recordingChordIdx >= 0 && window.LaitzApp && window.LaitzApp.openPiano) {
            window.LaitzApp.openPiano();
          }
          render();
        };
      });
      const cancelRec = container.querySelector("#satb-cancel-rec");
      if (cancelRec) {
        cancelRec.onclick = () => {
          recordingChordIdx = -1;
          captureBuf = [];
          render();
        };
      }
      container.querySelectorAll(".satb-step-btn").forEach((b) => {
        b.onclick = () => {
          const ci = parseInt(b.dataset.sc, 10);
          const vi = parseInt(b.dataset.sv, 10);
          const sd = parseInt(b.dataset.sd, 10);
          chords[ci][vi] = Math.max(36, Math.min(84, chords[ci][vi] + sd));
          if (window.MusicAudio) window.MusicAudio.playChord(chords[ci], 0.85, 0, 0.25);
          render();
        };
      });
      container.querySelectorAll("[data-satb-vchk]").forEach((chk) => {
        chk.onchange = (e) => {
          voiceEnabled[parseInt(chk.dataset.satbVchk, 10)] = e.target.checked;
        };
      });
      const outerBtn = container.querySelector("#satb-outer-only");
      if (outerBtn) outerBtn.onclick = () => { voiceEnabled = [true, false, false, true]; render(); };
      const allVBtn = container.querySelector("#satb-all-voices");
      if (allVBtn) allVBtn.onclick = () => { voiceEnabled = [true, true, true, true]; render(); };

      const filterEnabledNotes = (ch) => ch.filter((_, vi) => voiceEnabled[vi]);

      container.querySelectorAll("[data-satb-play-one]").forEach((b) => {
        b.onclick = () => {
          const ci = parseInt(b.dataset.satbPlayOne, 10);
          const notes = filterEnabledNotes(chords[ci]);
          if (window.MusicAudio && notes.length) window.MusicAudio.playChord(notes, 1.15, 0, 0.26);
        };
      });
      const playAll = container.querySelector("#satb-play-all");
      if (playAll) {
        playAll.onclick = () => {
          if (!window.MusicAudio) return;
          window.MusicAudio.stopAll();
          const rate = window.MusicAudio.playbackRate || 1;
          const stepMs = Math.round(1150 / rate);
          chords.forEach((ch, idx) => {
            const notes = filterEnabledNotes(ch);
            window.MusicAudio.activeTimers.push(
              setTimeout(() => {
                if (notes.length) window.MusicAudio.playChord(notes, 1.05 / rate, 0, 0.26);
              }, idx * stepMs)
            );
          });
        };
      }
      const expMid = container.querySelector("#satb-exp-mid");
      if (expMid) expMid.onclick = () => window.ScoreExport && window.ScoreExport.exportSATBMidi(chords, `SATB_${keyObj.id}.mid`);
      const expXml = container.querySelector("#satb-exp-xml");
      if (expXml) expXml.onclick = () => window.ScoreExport && window.ScoreExport.exportSATBMusicXML(chords, `SATB 四部和声（${keyObj.label}）`, keyObj.flat, `SATB_${keyObj.id}.musicxml`);
    }

    render();
  }

  // ================= INFINITE RANDOM EAR-TRAINING STUDIO =================
  const EAR_STORAGE_KEY = "complete_musician_5e_zh_ear_stats_v1";
  function loadEarStats() {
    try {
      return JSON.parse(localStorage.getItem(EAR_STORAGE_KEY) || "null") || { total: 0, right: 0, streak: 0, bestStreak: 0 };
    } catch (_) {
      return { total: 0, right: 0, streak: 0, bestStreak: 0 };
    }
  }
  function saveEarStats(st) {
    try {
      localStorage.setItem(EAR_STORAGE_KEY, JSON.stringify(st));
    } catch (_) {}
  }

  const EAR_TOPICS = {
    intervals: {
      label: "音程听辨（12 音程）",
      items: [
        { name: "小二度 (m2)", semi: 1 }, { name: "大二度 (M2)", semi: 2 },
        { name: "小三度 (m3)", semi: 3 }, { name: "大三度 (M3)", semi: 4 },
        { name: "纯四度 (P4)", semi: 5 }, { name: "三全音 (TT)", semi: 6 },
        { name: "纯五度 (P5)", semi: 7 }, { name: "小六度 (m6)", semi: 8 },
        { name: "大六度 (M6)", semi: 9 }, { name: "小七度 (m7)", semi: 10 },
        { name: "大七度 (M7)", semi: 11 }, { name: "纯八度 (P8)", semi: 12 },
      ],
    },
    triads: {
      label: "三和弦性质",
      items: [
        { name: "大三和弦 (M)", pcs: [0, 4, 7] },
        { name: "小三和弦 (m)", pcs: [0, 3, 7] },
        { name: "减三和弦 (°)", pcs: [0, 3, 6] },
        { name: "增三和弦 (+)", pcs: [0, 4, 8] },
      ],
    },
    sevenths: {
      label: "七和弦性质",
      items: [
        { name: "大七和弦 (MM⁷)", pcs: [0, 4, 7, 11] },
        { name: "属七和弦 (Mm⁷)", pcs: [0, 4, 7, 10] },
        { name: "小七和弦 (mm⁷)", pcs: [0, 3, 7, 10] },
        { name: "半减七和弦 (ø⁷)", pcs: [0, 3, 6, 10] },
        { name: "减七和弦 (°⁷)", pcs: [0, 3, 6, 9] },
      ],
    },
    cadences: {
      label: "经典终止式",
      items: [
        { name: "完满正格终止 (PAC)", seq: [[0, 4, 7, 12], [5, 9, 12, 17], [-5, 7, 11, 14], [0, 4, 7, 12]] },
        { name: "不完满正格终止 (IAC)", seq: [[0, 4, 7, 12], [5, 9, 12, 17], [-5, 7, 11, 14], [0, 7, 12, 16]] },
        { name: "半终止 (HC)", seq: [[0, 4, 7, 12], [5, 9, 12, 17], [2, 5, 9, 14], [-5, 7, 11, 14]] },
        { name: "阻碍终止 (DC: V → vi)", seq: [[0, 4, 7, 12], [5, 9, 12, 17], [-5, 7, 11, 14], [-3, 4, 7, 12]] },
        { name: "变格终止 (PC: IV → I)", seq: [[0, 4, 7, 12], [-7, 5, 9, 12], [0, 4, 7, 12]] },
      ],
    },
    chromatic: {
      label: "半音色彩和弦",
      items: [
        { name: "拿波里六和弦 (N⁶)", seq: [[0, 3, 7, 12], [5, 8, 13, 17], [-5, 7, 11, 14], [0, 3, 7, 12]] },
        { name: "意大利增六 (It⁺⁶ → V)", seq: [[0, 3, 7, 12], [-4, 0, 6, 12], [-5, 2, 7, 11]] },
        { name: "法国增六 (Fr⁺⁶ → V)", seq: [[0, 3, 7, 12], [-4, 0, 2, 6], [-5, 2, 7, 11]] },
        { name: "德国增六 (Ger⁺⁶ → V⁶₄ → V)", seq: [[0, 3, 7, 12], [-4, 0, 3, 6], [-5, 0, 3, 7], [-5, 2, 7, 11]] },
        { name: "共同音减七 (ct°⁷ → I)", seq: [[0, 4, 7, 12], [0, 3, 6, 9], [0, 4, 7, 12]] },
      ],
    },
  };

  function mountEarTrainer(container) {
    let topicKey = "intervals";
    let stats = loadEarStats();
    let currentQ = null;
    let answered = null;

    function generateQ() {
      answered = null;
      const t = EAR_TOPICS[topicKey];
      const ansIdx = Math.floor(Math.random() * t.items.length);
      const item = t.items[ansIdx];
      const root = 55 + Math.floor(Math.random() * 12); // G3..F#4
      // Build 4 options (or all if <= 5)
      let optIndices = t.items.map((_, i) => i);
      if (optIndices.length > 6) {
        const others = optIndices.filter((i) => i !== ansIdx).sort(() => Math.random() - 0.5).slice(0, 5);
        optIndices = [ansIdx, ...others].sort((a, b) => a - b);
      }
      currentQ = { topicKey, ansIdx, item, root, optIndices };
      playCurrentQ();
      render();
    }

    function playCurrentQ() {
      if (!currentQ || !window.MusicAudio) return;
      const { topicKey: tk, item, root } = currentQ;
      const rate = window.MusicAudio.playbackRate || 1;
      window.MusicAudio.stopAll();
      if (tk === "intervals") {
        window.MusicAudio.playInterval(root, root + item.semi, "both");
      } else if (tk === "triads" || tk === "sevenths") {
        window.MusicAudio.playChordArpAndBlock(item.pcs.map((p) => root + p));
      } else if (item.seq) {
        const stepMs = Math.round(920 / rate);
        item.seq.forEach((ch, idx) => {
          window.MusicAudio.activeTimers.push(
            setTimeout(() => window.MusicAudio.playChord(ch.map((o) => root + o), 0.85 / rate, 0, 0.25), idx * stepMs)
          );
        });
      }
    }

    function render() {
      const acc = stats.total ? Math.round((stats.right / stats.total) * 100) : 0;
      const t = EAR_TOPICS[topicKey];
      container.innerHTML = `
        <div class="wb-presets">
          ${Object.entries(EAR_TOPICS)
            .map(
              ([k, v]) =>
                `<button class="preset-pill ${topicKey === k ? "active" : ""}" data-ear-topic="${k}">${v.label}</button>`
            )
            .join("")}
        </div>
        <div class="ear-stats-bar">
          <span>累计作答：<strong>${stats.total}</strong> 题</span>
          <span>正确率：<strong>${acc}%</strong></span>
          <span>当前连对：<strong>${stats.streak}</strong>（最高 ${stats.bestStreak}）</span>
        </div>
        ${
          !currentQ
            ? `<div class="ear-start-box">
                <p>选择上方练耳专题后，点击开始即可无限随机移调出题，支持反复重听与错题即时解析。</p>
                <button class="lab-btn primary" id="ear-start-btn">🎧 开始随机练耳</button>
              </div>`
            : `<div class="ear-q-box">
                <div class="ear-q-head">
                  <strong>当前专题：${t.label}</strong>（基准主音已随机移调）
                  <button class="lab-btn primary" id="ear-replay">▶ 重听本题音响</button>
                </div>
                <div class="ear-opts-grid">
                  ${currentQ.optIndices
                    .map((oi) => {
                      const opt = t.items[oi];
                      let cls = "quiz-opt";
                      if (answered !== null) {
                        if (oi === currentQ.ansIdx) cls += " correct";
                        else if (oi === answered) cls += " wrong";
                      }
                      return `<button class="${cls}" data-ear-opt="${oi}" ${answered !== null ? "disabled" : ""}>${opt.name}</button>`;
                    })
                    .join("")}
                </div>
                ${
                  answered !== null
                    ? `<div class="quiz-exp ${answered === currentQ.ansIdx ? "ok" : "err"}" style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;">
                        <span>${answered === currentQ.ansIdx ? "✓ 听辨准确！" : `✕ 正确答案是：${currentQ.item.name}`}</span>
                        <button class="lab-btn primary" id="ear-next">下一题 →</button>
                      </div>`
                    : ""
                }
              </div>`
        }
      `;

      container.querySelectorAll("[data-ear-topic]").forEach((b) => {
        b.onclick = () => {
          topicKey = b.dataset.earTopic;
          generateQ();
        };
      });
      const startBtn = container.querySelector("#ear-start-btn");
      if (startBtn) startBtn.onclick = generateQ;
      const repBtn = container.querySelector("#ear-replay");
      if (repBtn) repBtn.onclick = playCurrentQ;
      const nextBtn = container.querySelector("#ear-next");
      if (nextBtn) nextBtn.onclick = generateQ;
      container.querySelectorAll("[data-ear-opt]").forEach((b) => {
        b.onclick = () => {
          answered = parseInt(b.dataset.earOpt, 10);
          stats.total++;
          if (answered === currentQ.ansIdx) {
            stats.right++;
            stats.streak++;
            stats.bestStreak = Math.max(stats.bestStreak, stats.streak);
          } else {
            stats.streak = 0;
          }
          saveEarStats(stats);
          render();
        };
      });
    }

    render();
  }

  // ================= LIVE MIDI / PIANO PLAY-TO-ANSWER CHALLENGE =================
  let activeMidiChallengeHandler = null;

  function mountMidiChallenge(container) {
    let mode = "chromatic"; // "interval" | "triad" | "seventh" | "chromatic"
    let target = null;
    let streak = 0;
    let feedback = "";
    let feedbackOk = true;
    let bufferPcs = new Set();

    const CHALLENGES = {
      interval: [
        { label: "C4 上方的大三度（E4）", root: 60, reqPcs: [4] },
        { label: "D4 上方的纯五度（A4）", root: 62, reqPcs: [9] },
        { label: "E4 上方的纯四度（A4）", root: 64, reqPcs: [9] },
        { label: "F4 上方的增四度 / 三全音（B4）", root: 65, reqPcs: [11] },
        { label: "G4 上方的小六度（E♭5）", root: 67, reqPcs: [3] },
        { label: "A3 上方的小七度（G4）", root: 57, reqPcs: [7] },
      ],
      triad: [
        { label: "D 大三和弦（D–F♯–A）", root: 62, reqPcs: [2, 6, 9] },
        { label: "c 小三和弦（C–E♭–G）", root: 60, reqPcs: [0, 3, 7] },
        { label: "E♭ 大三和弦（E♭–G–B♭）", root: 63, reqPcs: [3, 7, 10] },
        { label: "b 减三和弦（B–D–F）", root: 59, reqPcs: [11, 2, 5] },
        { label: "C 增三和弦（C–E–G♯）", root: 60, reqPcs: [0, 4, 8] },
      ],
      seventh: [
        { label: "G 属七和弦 V⁷（G–B–D–F）", root: 67, reqPcs: [7, 11, 2, 5] },
        { label: "D 属七和弦 V⁷（D–F♯–A–C）", root: 62, reqPcs: [2, 6, 9, 0] },
        { label: "B 半减七和弦 viiø⁷（B–D–F–A）", root: 59, reqPcs: [11, 2, 5, 9] },
        { label: "B 减七和弦 vii°⁷（B–D–F–A♭）", root: 59, reqPcs: [11, 2, 5, 8] },
        { label: "C 大七和弦 MM⁷（C–E–G–B）", root: 60, reqPcs: [0, 4, 7, 11] },
      ],
      chromatic: [
        { label: "C 调 拿波里和弦 N（D♭–F–A♭）", root: 61, reqPcs: [1, 5, 8] },
        { label: "C 调 意大利增六 It⁺⁶（A♭–C–F♯）", root: 56, reqPcs: [8, 0, 6] },
        { label: "C 调 法国增六 Fr⁺⁶（A♭–C–D–F♯）", root: 56, reqPcs: [8, 0, 2, 6] },
        { label: "C 调 德国增六 Ger⁺⁶（A♭–C–E♭–F♯）", root: 56, reqPcs: [8, 0, 3, 6] },
        { label: "C 调 共同音减七 ct°⁷（C–D♯–F♯–A）", root: 60, reqPcs: [0, 3, 6, 9] },
      ],
    };

    function nextChallenge() {
      const list = CHALLENGES[mode];
      target = list[Math.floor(Math.random() * list.length)];
      bufferPcs.clear();
      feedback = "等待蓝牙 MIDI 电钢或底部仿真钢琴输入…";
      feedbackOk = true;
      if (window.LaitzApp && window.LaitzApp.openPiano) window.LaitzApp.openPiano();
      render();
    }

    activeMidiChallengeHandler = (midi) => {
      if (!target || !container.isConnected) return;
      const pc = mod12(midi);
      const reqSet = new Set(target.reqPcs);
      if (reqSet.has(pc)) {
        bufferPcs.add(pc);
        if (bufferPcs.size === reqSet.size) {
          streak++;
          feedback = `🏆 完美命中！${target.label}（连对 ${streak} 题）`;
          feedbackOk = true;
          render();
          setTimeout(nextChallenge, 1100);
        } else {
          feedback = `✓ 命中正确音 ${PC_NAMES_SHARP[pc]}（进度 ${bufferPcs.size}/${reqSet.size}）`;
          feedbackOk = true;
          render();
        }
      } else {
        streak = 0;
        bufferPcs.clear();
        feedback = `✕ 弹了 ${PC_NAMES_SHARP[pc]}（不在目标和弦内），请重新弹奏！`;
        feedbackOk = false;
        render();
      }
    };

    function render() {
      container.innerHTML = `
        <div class="wb-presets">
          <button class="preset-pill ${mode === "interval" ? "active" : ""}" data-mc-mode="interval">1C 构弹音程</button>
          <button class="preset-pill ${mode === "triad" ? "active" : ""}" data-mc-mode="triad">3 构弹三和弦</button>
          <button class="preset-pill ${mode === "seventh" ? "active" : ""}" data-mc-mode="seventh">6/8 构弹七和弦</button>
          <button class="preset-pill ${mode === "chromatic" ? "active" : ""}" data-mc-mode="chromatic">23/24 构弹拿波里/增六</button>
        </div>
        ${
          !target
            ? `<div class="ear-start-box">
                <p>连接蓝牙 MIDI 电钢（或直接使用底部仿真钢琴），根据题目要求实弹目标音程与和弦，系统实时判分！</p>
                <button class="lab-btn primary" id="mc-start">🎹 开启实弹闯关（并展开钢琴）</button>
              </div>`
            : `<div class="ear-q-box">
                <div class="mc-target-title">请弹奏：<strong>${target.label}</strong></div>
                <div class="mc-progress-pills">
                  ${target.reqPcs
                    .map((pc) => `<span class="mc-pc-pill ${bufferPcs.has(pc) ? "hit" : ""}">${bufferPcs.has(pc) ? "✓ " + PC_NAMES_SHARP[pc] : "?"}</span>`)
                    .join("")}
                </div>
                <div class="quiz-exp ${feedbackOk ? "ok" : "err"}" style="margin-top:10px;">${feedback}</div>
                <div class="wb-actions" style="margin-top:12px;">
                  <button class="lab-btn" id="mc-hint-play">▶ 试听目标音响提示</button>
                  <button class="lab-btn ghost" id="mc-skip">换一题 →</button>
                </div>
              </div>`
        }
      `;
      container.querySelectorAll("[data-mc-mode]").forEach((b) => {
        b.onclick = () => {
          mode = b.dataset.mcMode;
          nextChallenge();
        };
      });
      const st = container.querySelector("#mc-start");
      if (st) st.onclick = nextChallenge;
      const sk = container.querySelector("#mc-skip");
      if (sk) sk.onclick = nextChallenge;
      const hp = container.querySelector("#mc-hint-play");
      if (hp && target) {
        hp.onclick = () => {
          if (window.MusicAudio) {
            const notes = mode === "interval" ? [target.root, 60 + target.reqPcs[0]] : target.reqPcs.map((p) => 60 + p);
            window.MusicAudio.playChord(notes, 1.0, 0, 0.28);
          }
        };
      }
    }

    render();
  }

  // ================= UNIFIED 8-TAB CONSERVATORY STUDIO =================
  function mountConservatoryWorkbench(container, defaultTab = "satb") {
    if (!container) return;
    let tab = defaultTab;

    function renderShell() {
      container.innerHTML = `
        <div class="lab-card workbench-card">
          <div class="wb-head">
            <div>
              <span class="lab-badge">音乐学院综合实操中心 · 8 合 1 专业工坊</span>
              <h3>对位写作 · 数字低音 · SATB 检错 · 视唱练耳 · 两层次曲式 · 12 调键盘和声 · 集合矩阵</h3>
            </div>
          </div>
          <div class="seg-control wb-master-tabs" style="margin-bottom:16px;">
            <button class="seg-btn ${tab === "cp" ? "active" : ""}" data-cw-tab="cp">🎶 严格对位</button>
            <button class="seg-btn ${tab === "fb" ? "active" : ""}" data-cw-tab="fb">✍️ 数字低音/配和声</button>
            <button class="seg-btn ${tab === "satb" ? "active" : ""}" data-cw-tab="satb">🎼 SATB 检错</button>
            <button class="seg-btn ${tab === "aural" ? "active" : ""}" data-cw-tab="aural">🎯 音级与听写</button>
            <button class="seg-btn ${tab === "ear" ? "active" : ""}" data-cw-tab="ear">🎧 和声练耳</button>
            <button class="seg-btn ${tab === "form" ? "active" : ""}" data-cw-tab="form">🧩 两层次/曲式</button>
            <button class="seg-btn ${tab === "kh" ? "active" : ""}" data-cw-tab="kh">🎹 12调键盘和声</button>
            <button class="seg-btn ${tab === "midi" ? "active" : ""}" data-cw-tab="midi">📡 MIDI 闯关</button>
            <button class="seg-btn ${tab === "posttonal" ? "active" : ""}" data-cw-tab="posttonal">🔢 集合/矩阵</button>
          </div>
          <div id="cw-body"></div>
        </div>
      `;

      container.querySelectorAll("[data-cw-tab]").forEach((b) => {
        b.onclick = () => {
          tab = b.dataset.cwTab;
          renderShell();
        };
      });

      const body = container.querySelector("#cw-body");
      if (tab === "cp" && window.LaitzPedagogy) window.LaitzPedagogy.mountCounterpointLab(body);
      else if (tab === "fb" && window.LaitzPedagogy) window.LaitzPedagogy.mountFiguredBassLab(body);
      else if (tab === "satb") mountSATBChecker(body);
      else if (tab === "aural" && window.LaitzPedagogy) window.LaitzPedagogy.mountAuralSkillsLab(body);
      else if (tab === "ear") mountEarTrainer(body);
      else if (tab === "form" && window.LaitzPedagogy) window.LaitzPedagogy.mountAnalysisFormLab(body);
      else if (tab === "kh" && window.LaitzPedagogy) window.LaitzPedagogy.mountKeyboardHarmonyLab(body);
      else if (tab === "midi") mountMidiChallenge(body);
      else mountPostTonalTools(body, "set");
    }

    renderShell();
  }

  window.LaitzWorkbench = {
    mountConservatoryWorkbench,
    mountPostTonalTools,
    mountSATBChecker,
    mountEarTrainer,
    mountMidiChallenge,
    handleLiveMidiInput(midi, isFromMidi, heldSet) {
      if (activeSatbMidiHandler) activeSatbMidiHandler(midi, isFromMidi, heldSet);
      if (activeMidiChallengeHandler) activeMidiChallengeHandler(midi, isFromMidi, heldSet);
    },
    renderFlashcards,
    checkSATB,
    analyzeRomanNumeral,
    SATB_KEYS,
    computeNormalOrder,
    computePrimeForm,
    computeICV,
    buildTwelveToneMatrix,
  };
})();
