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

  window.LaitzWorkbench = {
    mountPostTonalTools,
    renderFlashcards,
    computeNormalOrder,
    computePrimeForm,
    computeICV,
    buildTwelveToneMatrix,
  };
})();
