/**
 * Main Application Controller for The Complete Musician (5th ed.) Interactive Chinese Web App
 * Enhanced Reading Experience, Study Tools, Smart Search, Score Lightbox & MIDI Integration
 */
(function () {
  const BOOK = window.BOOK_DATA;
  const GLOSS = window.GLOSSARY_DATA;
  const STORAGE_KEY = "complete_musician_5e_zh_state_v2";
  const LEGACY_KEY = "complete_musician_5e_zh_state_v1";

  const FONT_SIZES = {
    sm: { px: "15px", lh: "1.82", label: "15px" },
    md: { px: "16.5px", lh: "1.86", label: "16.5px" },
    lg: { px: "18.5px", lh: "1.9", label: "18.5px" },
    xl: { px: "20.5px", lh: "1.92", label: "20.5px" },
  };
  const WIDTH_MODES = {
    normal: "820px",
    wide: "1040px",
  };
  const PART_LABELS = [
    { key: "all", label: "全部 (35)" },
    { key: "1", label: "第 1 部 · 基础篇 (5)" },
    { key: "2", label: "第 2 部 · 旋律和声对位 (5)" },
    { key: "3", label: "第 3 部 · 乐句模型 (6)" },
    { key: "4", label: "第 4 部 · 小型曲式 (3)" },
    { key: "5", label: "第 5 部 · 半音色彩 (8)" },
    { key: "6", label: "第 6 部 · 大型曲式 (3)" },
    { key: "7", label: "第 7 部 · 调性边界与集合 (5)" },
  ];

  let state = {
    view: "reader",
    chapterId: "ch1a",
    readChapters: [],
    bookmarks: [],
    notes: {},
    quizScores: {},
    wrongQuestions: [],
    highlights: {},
    scrollPos: {},
    openParts: [],
    theme: "light", // light | sepia | dark
    fontSize: "md", // sm | md | lg | xl
    widthMode: "normal", // normal | wide
    dimScores: true,
    focusMode: false,
    standMode: false,
    audioRate: 1,
    volume: 72,
  };

  // Load saved state (migrating v1 if needed)
  try {
    const saved =
      JSON.parse(localStorage.getItem(STORAGE_KEY) || "null") ||
      JSON.parse(localStorage.getItem(LEGACY_KEY) || "null");
    if (saved) state = Object.assign(state, saved);
    if (!state.quizScores) state.quizScores = {};
    if (!Array.isArray(state.wrongQuestions)) state.wrongQuestions = [];
    if (!state.highlights || typeof state.highlights !== "object") state.highlights = {};
  } catch (_) {}

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (_) {}
  }

  // Runtime state
  let pianoInstance = null;
  let sidebarMode = "toc"; // toc | study
  let sidebarFilterQuery = "";
  let glossaryActiveCat = "全部";
  let glossaryActiveLetter = "全部";
  let glossaryMode = "grid"; // grid | flash
  let labsActivePart = "all";
  let postTonalHubMounted = false;
  const mountedLabIds = new Set();
  let currentPopoverEntry = null;

  // Pre-indexed plain text for ultra-fast, accurate full-text search
  const searchPlainIndex = [];
  let searchSelectedIdx = -1;
  let currentSearchHits = [];

  // Lightbox gallery state
  let lightboxItems = [];
  let lightboxIndex = 0;
  let lightboxZoom = 1;

  // Scroll-spy & timers
  let activeSectionId = null;
  let toastTimer = null;
  let noteSaveTimer = null;
  let scrollSaveTimer = null;

  // ================= HELPERS =================
  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function stripHtml(html) {
    const tmp = document.createElement("div");
    tmp.innerHTML = html;
    return (tmp.textContent || tmp.innerText || "").replace(/\s+/g, " ").trim();
  }

  function highlightMatch(text, query) {
    const safe = escapeHtml(text);
    if (!query) return safe;
    const escQ = query.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    return safe.replace(new RegExp(`(${escQ})`, "ig"), "<mark>$1</mark>");
  }

  function showToast(msg) {
    const el = document.getElementById("toast");
    if (!el) return;
    el.textContent = msg;
    el.classList.remove("hidden");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.add("hidden"), 2000);
  }

  function isMobileViewport() {
    return window.innerWidth <= 920;
  }

  function closeMobileSidebar() {
    document.getElementById("sidebar").classList.remove("mobile-open");
    document.getElementById("sidebar-backdrop").classList.add("hidden");
  }

  function isTypingInField(e) {
    const tag = (e.target && e.target.tagName) || "";
    return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || (e.target && e.target.isContentEditable);
  }

  function getChapterById(id) {
    return BOOK.chapters.find((c) => c.id === id) || BOOK.chapters[0];
  }

  // ================= PER-CHAPTER LAZY LOADER (WORKS ON HTTPS:// AND FILE://) =================
  const chapterLoadPromises = new Map();
  let chapterRenderSeq = 0;

  function loadChapterSections(chId) {
    window.__CM_CHAPTER_CACHE__ = window.__CM_CHAPTER_CACHE__ || {};
    if (window.__CM_CHAPTER_CACHE__[chId]) {
      return Promise.resolve(window.__CM_CHAPTER_CACHE__[chId].sections);
    }
    if (chapterLoadPromises.has(chId)) {
      return chapterLoadPromises.get(chId);
    }
    const p = new Promise((resolve, reject) => {
      const sc = document.createElement("script");
      sc.src = `data/chapters/${chId}.js`;
      sc.async = true;
      sc.onload = () => {
        const entry = window.__CM_CHAPTER_CACHE__ && window.__CM_CHAPTER_CACHE__[chId];
        if (entry && entry.sections) resolve(entry.sections);
        else reject(new Error(`Chapter payload missing for ${chId}`));
      };
      sc.onerror = () => reject(new Error(`Failed to load data/chapters/${chId}.js`));
      document.head.appendChild(sc);
    });
    chapterLoadPromises.set(chId, p);
    return p;
  }

  function prefetchChapter(chId) {
    if (!chId) return;
    window.__CM_CHAPTER_CACHE__ = window.__CM_CHAPTER_CACHE__ || {};
    if (window.__CM_CHAPTER_CACHE__[chId] || chapterLoadPromises.has(chId)) return;
    loadChapterSections(chId).catch(() => {});
  }

  let fullSearchPromise = null;
  let fullSearchLoaded = false;

  function ensureFullSearchIndex() {
    if (fullSearchLoaded && Array.isArray(window.__CM_FULL_SEARCH__)) {
      return Promise.resolve(searchPlainIndex);
    }
    if (fullSearchPromise) return fullSearchPromise;
    fullSearchPromise = new Promise((resolve) => {
      const sc = document.createElement("script");
      sc.src = "data/search-index.js";
      sc.async = true;
      sc.onload = () => {
        if (Array.isArray(window.__CM_FULL_SEARCH__)) {
          searchPlainIndex.length = 0;
          for (const item of window.__CM_FULL_SEARCH__) searchPlainIndex.push(item);
          fullSearchLoaded = true;
        }
        resolve(searchPlainIndex);
      };
      sc.onerror = () => resolve(searchPlainIndex);
      document.head.appendChild(sc);
    });
    return fullSearchPromise;
  }

  function highlightAndScrollMatch(secId, query) {
    if (!query || !secId) return;
    const sec = document.getElementById(secId);
    if (!sec) return;
    const qLower = query.trim().toLowerCase();
    if (!qLower) return;

    const walker = document.createTreeWalker(sec, NodeFilter.SHOW_TEXT, null);
    let node;
    while ((node = walker.nextNode())) {
      const pTag = node.parentElement && node.parentElement.tagName;
      if (pTag === "SCRIPT" || pTag === "STYLE" || pTag === "MARK") continue;
      const idx = node.nodeValue.toLowerCase().indexOf(qLower);
      if (idx >= 0) {
        const range = document.createRange();
        range.setStart(node, idx);
        range.setEnd(node, idx + qLower.length);
        const mark = document.createElement("mark");
        mark.className = "search-jump-mark";
        try {
          range.surroundContents(mark);
          mark.scrollIntoView({ behavior: "smooth", block: "center" });
          return;
        } catch (_) {}
      }
    }
    scrollToId(secId);
  }

  function applyChapterHighlights(chId) {
    const list = (state.highlights && state.highlights[chId]) || [];
    if (!list.length) return;
    for (const hl of list) {
      const sec = document.getElementById(hl.secId);
      if (!sec || !hl.text) continue;
      const walker = document.createTreeWalker(sec, NodeFilter.SHOW_TEXT, null);
      let node;
      while ((node = walker.nextNode())) {
        if (node.parentElement && node.parentElement.closest("mark, script, style, button")) continue;
        const idx = node.nodeValue.indexOf(hl.text);
        if (idx >= 0) {
          const range = document.createRange();
          range.setStart(node, idx);
          range.setEnd(node, idx + hl.text.length);
          const mark = document.createElement("mark");
          mark.className = "user-hl";
          mark.dataset.hlId = hl.id;
          mark.title = "点击可移除此荧光高亮";
          try {
            range.surroundContents(mark);
            mark.onclick = (e) => {
              e.stopPropagation();
              removeHighlight(chId, hl.id);
              const parent = mark.parentNode;
              if (parent) {
                parent.replaceChild(document.createTextNode(mark.textContent), mark);
                parent.normalize();
              }
            };
          } catch (_) {}
          break;
        }
      }
    }
  }

  function removeHighlight(chId, hlId) {
    if (!state.highlights || !state.highlights[chId]) return;
    state.highlights[chId] = state.highlights[chId].filter((h) => h.id !== hlId);
    saveState();
    showToast("已移除该处荧光高亮");
  }

  function buildSearchIndex() {
    if (searchPlainIndex.length > 0) return;
    for (const ch of BOOK.chapters) {
      for (const s of ch.sections) {
        searchPlainIndex.push({
          chId: ch.id,
          chCode: ch.code,
          chTitle: ch.title,
          secId: s.id,
          secTitle: s.title,
          plain: s.plain !== undefined ? s.plain : stripHtml(s.html || ""),
        });
      }
    }
  }

  // ================= PREFERENCES & THEME =================
  function applyPreferences() {
    const root = document.documentElement;
    root.setAttribute("data-theme", state.theme);
    root.setAttribute("data-dim-scores", state.dimScores ? "true" : "false");

    const fs = FONT_SIZES[state.fontSize] || FONT_SIZES.md;
    root.style.setProperty("--reader-font-size", fs.px);
    root.style.setProperty("--reader-line-height", fs.lh);
    root.style.setProperty("--reader-max-width", WIDTH_MODES[state.widthMode] || WIDTH_MODES.normal);

    document.body.classList.toggle("focus-mode", !!state.focusMode);
    document.body.classList.toggle("stand-mode", !!state.standMode);

    // Sync audio engine
    if (window.MusicAudio) {
      window.MusicAudio.setPlaybackRate(state.audioRate);
      window.MusicAudio.setMasterVolume(state.volume / 100);
    }

    // Sync settings popover controls
    document.querySelectorAll("#seg-theme .seg-btn").forEach((b) =>
      b.classList.toggle("active", b.dataset.val === state.theme)
    );
    document.querySelectorAll("#seg-font-size .seg-btn").forEach((b) =>
      b.classList.toggle("active", b.dataset.val === state.fontSize)
    );
    document.querySelectorAll("#seg-width .seg-btn").forEach((b) =>
      b.classList.toggle("active", b.dataset.val === state.widthMode)
    );
    document.querySelectorAll("#seg-audio-rate .seg-btn").forEach((b) =>
      b.classList.toggle("active", Number(b.dataset.val) === Number(state.audioRate))
    );

    const lblFs = document.getElementById("lbl-font-size");
    if (lblFs) lblFs.textContent = fs.label;
    const lblVol = document.getElementById("lbl-volume");
    if (lblVol) lblVol.textContent = `${state.volume}%`;
    const rngVol = document.getElementById("range-volume");
    if (rngVol) rngVol.value = state.volume;
    const chkDim = document.getElementById("chk-dim-scores");
    if (chkDim) chkDim.checked = !!state.dimScores;
    const chkFocus = document.getElementById("chk-focus-mode");
    if (chkFocus) chkFocus.checked = !!state.focusMode;
    const chkStand = document.getElementById("chk-stand-mode");
    if (chkStand) chkStand.checked = !!state.standMode;
  }

  function exportLearningProfile() {
    const bundle = {
      schema: "complete_musician_5e_zh_backup_v1",
      exportedAt: new Date().toISOString(),
      state,
      flashMastered: JSON.parse(localStorage.getItem("complete_musician_5e_zh_flash_mastered_v1") || "[]"),
      earStats: JSON.parse(localStorage.getItem("complete_musician_5e_zh_ear_stats_v1") || "null"),
      auralStats: JSON.parse(localStorage.getItem("complete_musician_5e_zh_aural_v2") || "null"),
      workbookStats: window.ChapterWorkbook ? window.ChapterWorkbook.exportState() : null,
      khKeys: JSON.parse(localStorage.getItem("complete_musician_5e_zh_kh_keys_v1") || "[]"),
    };
    const blob = new Blob([JSON.stringify(bundle, null, 2)], { type: "application/json;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `全面音乐家_学习档案_${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast("✓ 已导出全量学习档案（进度 / 笔记 / 测验 / 闪卡）");
  }

  function importLearningProfile(file) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || ""));
        if (!parsed || !parsed.state) throw new Error("格式无效");
        state = Object.assign(state, parsed.state);
        saveState();
        if (Array.isArray(parsed.flashMastered)) {
          localStorage.setItem("complete_musician_5e_zh_flash_mastered_v1", JSON.stringify(parsed.flashMastered));
        }
        if (parsed.earStats && typeof parsed.earStats === "object") {
          localStorage.setItem("complete_musician_5e_zh_ear_stats_v1", JSON.stringify(parsed.earStats));
        }
        if (parsed.auralStats && typeof parsed.auralStats === "object") {
          localStorage.setItem("complete_musician_5e_zh_aural_v2", JSON.stringify(parsed.auralStats));
        }
        if (parsed.workbookStats && typeof parsed.workbookStats === "object" && window.ChapterWorkbook) {
          window.ChapterWorkbook.importState(parsed.workbookStats);
        }
        if (Array.isArray(parsed.khKeys)) {
          localStorage.setItem("complete_musician_5e_zh_kh_keys_v1", JSON.stringify(parsed.khKeys));
        }
        applyPreferences();
        renderSidebar();
        openChapter(state.chapterId);
        showToast("✓ 已成功导入恢复全部学习进度、笔记与成绩！");
      } catch (_) {
        showToast("✕ 导入失败：请选择本学习站导出的 .json 档案文件");
      }
    };
    reader.readAsText(file, "utf-8");
  }

  function setupSettingsPopover() {
    const btn = document.getElementById("btn-reader-settings");
    const pop = document.getElementById("settings-popover");
    const closeBtn = document.getElementById("btn-settings-close");

    btn.onclick = (e) => {
      e.stopPropagation();
      const willOpen = pop.classList.contains("hidden");
      pop.classList.toggle("hidden", !willOpen);
      btn.classList.toggle("active", willOpen);
    };
    closeBtn.onclick = () => {
      pop.classList.add("hidden");
      btn.classList.remove("active");
    };

    document.querySelectorAll("#seg-theme .seg-btn").forEach((b) => {
      b.onclick = () => {
        state.theme = b.dataset.val;
        saveState();
        applyPreferences();
      };
    });
    document.querySelectorAll("#seg-font-size .seg-btn").forEach((b) => {
      b.onclick = () => {
        state.fontSize = b.dataset.val;
        saveState();
        applyPreferences();
      };
    });
    document.querySelectorAll("#seg-width .seg-btn").forEach((b) => {
      b.onclick = () => {
        state.widthMode = b.dataset.val;
        saveState();
        applyPreferences();
      };
    });
    document.querySelectorAll("#seg-audio-rate .seg-btn").forEach((b) => {
      b.onclick = () => {
        state.audioRate = Number(b.dataset.val);
        saveState();
        applyPreferences();
        showToast(`示范音频倍速已设为 ${state.audioRate}×`);
      };
    });
    document.getElementById("range-volume").oninput = (e) => {
      state.volume = Number(e.target.value);
      saveState();
      applyPreferences();
    };
    document.getElementById("chk-dim-scores").onchange = (e) => {
      state.dimScores = e.target.checked;
      saveState();
      applyPreferences();
    };
    document.getElementById("chk-focus-mode").onchange = (e) => {
      state.focusMode = e.target.checked;
      saveState();
      applyPreferences();
    };
    document.getElementById("chk-stand-mode").onchange = (e) => {
      state.standMode = e.target.checked;
      saveState();
      applyPreferences();
      if (state.standMode) {
        setPianoOpen(true);
        showToast("🎹 已开启 iPad 琴架大键演奏模式");
      }
    };
    document.getElementById("btn-export-profile").onclick = exportLearningProfile;
    const impInput = document.getElementById("input-import-profile");
    document.getElementById("btn-import-profile").onclick = () => impInput.click();
    impInput.onchange = (e) => {
      importLearningProfile(e.target.files && e.target.files[0]);
      e.target.value = "";
    };
    document.getElementById("btn-open-shortcuts").onclick = () => {
      pop.classList.add("hidden");
      btn.classList.remove("active");
      document.getElementById("shortcuts-modal").classList.remove("hidden");
    };
  }

  // ================= SIDEBAR (COLLAPSIBLE PARTS + BOOKMARKS/NOTES) =================
  function updateProgressUI() {
    const readCount = state.readChapters.length;
    const total = BOOK.chapters.length;
    const pct = total ? Math.round((readCount / total) * 100) : 0;
    const badge = document.getElementById("progress-badge");
    if (badge) badge.textContent = `${readCount}/${total} 已读 (${pct}%)`;
    const fill = document.getElementById("sidebar-progress-fill");
    if (fill) fill.style.width = `${pct}%`;

    const notesCount = Object.values(state.notes || {}).filter((v) => v && v.trim()).length;
    const studyTotal = (state.bookmarks || []).length + notesCount;
    const sbCount = document.getElementById("sb-study-count");
    if (sbCount) sbCount.textContent = studyTotal;
  }

  function renderSidebar() {
    updateProgressUI();
    const nav = document.getElementById("sidebar-nav");
    const studyPane = document.getElementById("sidebar-study");
    const filterWrap = document.getElementById("sidebar-filter-wrap");

    document.querySelectorAll(".sb-tab").forEach((t) =>
      t.classList.toggle("active", t.dataset.sb === sidebarMode)
    );
    nav.classList.toggle("hidden", sidebarMode !== "toc");
    filterWrap.classList.toggle("hidden", sidebarMode !== "toc");
    studyPane.classList.toggle("hidden", sidebarMode !== "study");

    if (sidebarMode === "study") {
      renderSidebarStudy();
      return;
    }

    const q = sidebarFilterQuery.trim().toLowerCase();
    const activeCh = getChapterById(state.chapterId);
    if (activeCh && !state.openParts.includes(activeCh.part)) {
      state.openParts.push(activeCh.part);
    }

    // Group chapters by part preserving book order
    const groups = [];
    const byPart = new Map();
    for (const ch of BOOK.chapters) {
      if (!byPart.has(ch.part)) {
        const g = { part: ch.part, chapters: [] };
        byPart.set(ch.part, g);
        groups.push(g);
      }
      byPart.get(ch.part).chapters.push(ch);
    }

    const htmlParts = [];
    for (const g of groups) {
      const matchedChapters = g.chapters.filter((ch) => {
        if (!q) return true;
        if (
          ch.code.toLowerCase().includes(q) ||
          ch.title.toLowerCase().includes(q) ||
          (ch.en_title || "").toLowerCase().includes(q) ||
          ch.part.toLowerCase().includes(q)
        ) {
          return true;
        }
        return ch.sections.some((s) => s.title.toLowerCase().includes(q));
      });
      if (matchedChapters.length === 0) continue;

      const partRead = g.chapters.filter((c) => state.readChapters.includes(c.id)).length;
      const allDone = partRead === g.chapters.length && g.chapters.length > 0;
      const isOpen = !!q || state.openParts.includes(g.part);

      const chHtml = matchedChapters
        .map((ch) => {
          const isActive = state.view === "reader" && state.chapterId === ch.id;
          const isRead = state.readChapters.includes(ch.id);
          const isStar = (state.bookmarks || []).includes(ch.id);
          const hasNote = !!(state.notes && state.notes[ch.id] && state.notes[ch.id].trim());
          const qScore = ch.quiz && state.quizScores && state.quizScores[ch.quiz];
          const secs = ch.sections
            .filter((s, idx) => idx > 0 || ch.id === "front")
            .map(
              (s) =>
                `<a class="nav-sec-link ${activeSectionId === s.id ? "spy-active" : ""}" href="#${s.id}" data-ch="${ch.id}" data-sec="${s.id}">${escapeHtml(s.title.slice(0, 34))}</a>`
            )
            .join("");

          return `
            <div class="nav-chapter ${isActive ? "active" : ""}" data-ch-wrap="${ch.id}">
              <button class="nav-ch-btn" data-ch="${ch.id}">
                <span class="nav-ch-code">${escapeHtml(ch.code)}</span>
                <span class="nav-ch-title">${escapeHtml(ch.title)}</span>
                <span class="nav-ch-badges">
                  ${qScore ? `<span class="nav-ch-quiz-badge ${qScore.best === qScore.total ? "perfect" : ""}" title="自测最佳成绩：${qScore.best}/${qScore.total}">${qScore.best}/${qScore.total}</span>` : ""}
                  ${isStar ? '<span class="nav-ch-star" title="已收藏书签">★</span>' : ""}
                  ${hasNote ? '<span class="nav-ch-note-dot" title="有学习笔记">📝</span>' : ""}
                  ${isRead ? '<span class="nav-ch-check" title="已学完">✓</span>' : ""}
                </span>
              </button>
              <div class="nav-sec-list">
                ${secs}
                ${ch.lab ? `<a class="nav-sec-link" href="#mount-${ch.lab}" data-ch="${ch.id}" data-sec="mount-${ch.lab}">🎛 本章交互实验室</a>` : ""}
                ${ch.quiz ? `<a class="nav-sec-link" href="#mount-${ch.quiz}" data-ch="${ch.id}" data-sec="mount-${ch.quiz}">📝 本章听觉自测</a>` : ""}
              </div>
            </div>
          `;
        })
        .join("");

      htmlParts.push(`
        <div class="nav-part-group ${isOpen ? "open" : ""}" data-part="${escapeHtml(g.part)}">
          <button class="nav-part-head" data-part-toggle="${escapeHtml(g.part)}">
            <span class="nav-part-left">
              <span class="nav-part-arrow">▸</span>
              <span class="nav-part-name">${escapeHtml(g.part)}</span>
            </span>
            <span class="nav-part-stat ${allDone ? "all-done" : ""}">${partRead}/${g.chapters.length}</span>
          </button>
          <div class="nav-part-body">${chHtml}</div>
        </div>
      `);
    }

    nav.innerHTML = htmlParts.length
      ? htmlParts.join("")
      : `<div class="study-empty">未找到包含“${escapeHtml(sidebarFilterQuery)}”的章节。</div>`;

    nav.querySelectorAll(".nav-part-head").forEach((btn) => {
      btn.onclick = () => {
        const p = btn.dataset.partToggle;
        const grp = btn.closest(".nav-part-group");
        const nowOpen = !grp.classList.contains("open");
        grp.classList.toggle("open", nowOpen);
        const idx = state.openParts.indexOf(p);
        if (nowOpen && idx < 0) state.openParts.push(p);
        if (!nowOpen && idx >= 0) state.openParts.splice(idx, 1);
        saveState();
      };
    });

    nav.querySelectorAll(".nav-ch-btn").forEach((btn) => {
      btn.onclick = () => {
        switchView("reader", true);
        openChapter(btn.dataset.ch);
        if (isMobileViewport()) closeMobileSidebar();
      };
    });

    nav.querySelectorAll(".nav-sec-link").forEach((a) => {
      a.onclick = (e) => {
        e.preventDefault();
        switchView("reader", true);
        const targetCh = a.dataset.ch;
        const targetSec = a.dataset.sec;
        if (state.chapterId !== targetCh) {
          openChapter(targetCh, targetSec);
        } else {
          scrollToId(targetSec);
        }
        if (isMobileViewport()) closeMobileSidebar();
      };
    });

    // Smoothly keep active chapter visible in sidebar when not filtering
    if (!q && state.view === "reader") {
      const activeEl = nav.querySelector(".nav-chapter.active");
      if (activeEl) {
        const navRect = nav.getBoundingClientRect();
        const elRect = activeEl.getBoundingClientRect();
        if (elRect.top < navRect.top || elRect.bottom > navRect.bottom) {
          activeEl.scrollIntoView({ block: "nearest" });
        }
      }
    }
  }

  function renderSidebarStudy() {
    const box = document.getElementById("sidebar-study");
    const bms = (state.bookmarks || []).map((id) => getChapterById(id)).filter(Boolean);
    const noteEntries = Object.entries(state.notes || {})
      .filter(([, text]) => text && text.trim())
      .map(([id, text]) => ({ ch: getChapterById(id), text: text.trim() }));

    if (bms.length === 0 && noteEntries.length === 0) {
      box.innerHTML = `
        <div class="study-empty">
          还没有收藏书签或学习笔记。<br /><br />
          点击章节顶部的 <strong>☆ 收藏</strong>（快捷键 <code>B</code>）或右下角 <strong>📝 笔记</strong>（快捷键 <code>N</code>）即可开始沉淀个人学习记录。
        </div>
      `;
      return;
    }

    let html = "";
    if (bms.length > 0) {
      html += `<div class="study-section-title">★ 收藏章节 (${bms.length})</div>`;
      html += bms
        .map(
          (ch) => `
          <div class="study-card" data-jump-ch="${ch.id}">
            <div class="study-card-title">${escapeHtml(ch.code)} · ${escapeHtml(ch.title)}</div>
            <div class="study-card-preview">${escapeHtml(ch.part)}</div>
          </div>
        `
        )
        .join("");
    }
    if (noteEntries.length > 0) {
      html += `<div class="study-section-title">📝 章节笔记 (${noteEntries.length})</div>`;
      html += noteEntries
        .map(
          ({ ch, text }) => `
          <div class="study-card" data-open-note-ch="${ch.id}">
            <div class="study-card-title">${escapeHtml(ch.code)} · ${escapeHtml(ch.title)}</div>
            <div class="study-card-preview">${escapeHtml(text)}</div>
          </div>
        `
        )
        .join("");
      html += `<button id="btn-sb-export-notes" class="lab-btn" style="width:100%;margin-top:8px;">⬇ 导出全部笔记 (.md)</button>`;
    }

    box.innerHTML = html;
    box.querySelectorAll("[data-jump-ch]").forEach((el) => {
      el.onclick = () => {
        switchView("reader", true);
        openChapter(el.dataset.jumpCh);
        if (isMobileViewport()) closeMobileSidebar();
      };
    });
    box.querySelectorAll("[data-open-note-ch]").forEach((el) => {
      el.onclick = () => {
        switchView("reader", true);
        openChapter(el.dataset.openNoteCh);
        openNotesDrawer();
        if (isMobileViewport()) closeMobileSidebar();
      };
    });
    const expBtn = document.getElementById("btn-sb-export-notes");
    if (expBtn) expBtn.onclick = exportAllNotesMarkdown;
  }

  function scrollToId(id) {
    if (!id) return;
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }

  // ================= VIEW SWITCHING & LABS HUB FILTERING =================
  function switchView(viewName, skipScrollRestore = false) {
    // Save current reader scroll before leaving reader
    if (state.view === "reader" && viewName !== "reader") {
      state.scrollPos[state.chapterId] = Math.round(window.scrollY);
      saveState();
    }

    state.view = viewName;
    saveState();
    document.querySelectorAll(".top-tab").forEach((t) => t.classList.toggle("active", t.dataset.view === viewName));
    document.querySelectorAll(".view-pane").forEach((p) => p.classList.toggle("active", p.id === `view-${viewName}`));
    document.getElementById("floating-tools").classList.toggle("hidden", viewName !== "reader");

    if (viewName !== "reader") {
      const fill = document.getElementById("reading-progress-fill");
      if (fill) fill.style.width = "0%";
      closeNotesDrawer();
      closeWorkbookDrawer();
      document.getElementById("mini-toc-popover").classList.add("hidden");
    }

    renderSidebar();

    if (viewName === "reader") {
      if (!skipScrollRestore) {
        const savedY = state.scrollPos[state.chapterId] || 0;
        window.scrollTo({ top: savedY, behavior: "instant" });
        updateReadingProgressAndSpy();
      }
    } else {
      window.scrollTo({ top: 0, behavior: "instant" });
    }

    if (viewName === "aural" && window.AuralStudio) {
      window.AuralStudio.mountAuralStudio(document.getElementById("aural-studio-root"));
    }
    if (viewName === "labs") {
      renderLabsHub();
    }
    if (viewName === "glossary") {
      renderGlossaryView();
    }
    if (viewName === "dashboard") {
      renderDashboardView();
    }
  }

  // ================= LEARNING OVERVIEW DASHBOARD & WRONG-QUESTIONS BANK =================
  function renderDashboardView() {
    const root = document.getElementById("dashboard-root");
    if (!root) return;

    const totalUnits = BOOK.chapters.length;
    const readUnits = state.readChapters.length;
    const readPct = totalUnits ? Math.round((readUnits / totalUnits) * 100) : 0;

    const quizUnits = BOOK.chapters.filter((c) => c.quiz).length;
    const scoredQuizzes = Object.values(state.quizScores || {});
    const passedQuizzes = scoredQuizzes.filter((q) => q.best >= Math.ceil(q.total * 0.6)).length;

    let flashMasteredCount = 0;
    try {
      flashMasteredCount = JSON.parse(localStorage.getItem("complete_musician_5e_zh_flash_mastered_v1") || "[]").length;
    } catch (_) {}
    const totalTerms = GLOSS.official.length + GLOSS.extra.length;

    let earStats = { total: 0, right: 0, bestStreak: 0 };
    try {
      const auralV2 = JSON.parse(localStorage.getItem("complete_musician_5e_zh_aural_v2") || "null");
      const earV1 = JSON.parse(localStorage.getItem("complete_musician_5e_zh_ear_stats_v1") || "null");
      if (auralV2 && auralV2.total) {
        earStats = {
          total: auralV2.total + (earV1 ? earV1.total : 0),
          right: auralV2.right + (earV1 ? earV1.right : 0),
          bestStreak: Math.max(auralV2.bestStreak || 0, earV1 ? earV1.bestStreak || 0 : 0),
        };
      } else if (earV1) {
        earStats = earV1;
      }
    } catch (_) {}
    const earAcc = earStats.total ? Math.round((earStats.right / earStats.total) * 100) : 0;

    // Group 7 Parts progress
    const partsMap = new Map();
    for (const ch of BOOK.chapters) {
      if (ch.id === "front" || ch.id === "credits") continue;
      if (!partsMap.has(ch.part)) partsMap.set(ch.part, []);
      partsMap.get(ch.part).push(ch);
    }
    const partRowsHtml = Array.from(partsMap.entries())
      .map(([partName, chs]) => {
        const done = chs.filter((c) => state.readChapters.includes(c.id)).length;
        const pct = Math.round((done / chs.length) * 100);
        const nextUnread = chs.find((c) => !state.readChapters.includes(c.id)) || chs[0];
        return `
          <div class="dash-part-row">
            <strong>${escapeHtml(partName)}</strong>
            <div class="dash-part-bar"><div class="dash-part-fill" style="width:${pct}%"></div></div>
            <span style="color:var(--ink-muted);text-align:right;">${done}/${chs.length} (${pct}%)</span>
            <button class="lab-btn ghost" data-dash-jump="${nextUnread.id}" style="padding:4px 8px;font-size:12px;">${done === chs.length ? "重温" : "继续学"}</button>
          </div>
        `;
      })
      .join("");

    // Wrong Questions Bank
    const wrongList = (state.wrongQuestions || [])
      .map((key) => {
        const [quizId, qIdxStr] = key.split("::");
        const qIdx = parseInt(qIdxStr, 10);
        const qData = window.LaitzLabs && window.LaitzLabs.getQuizData && window.LaitzLabs.getQuizData(quizId);
        if (!qData || !qData.questions[qIdx]) return null;
        return { key, quizId, qIdx, title: qData.title, item: qData.questions[qIdx] };
      })
      .filter(Boolean);

    const wrongHtml = wrongList.length
      ? wrongList
          .map(
            (w, wi) => `
          <div class="quiz-item" data-wq-row="${wi}">
            <div class="quiz-q">
              <span class="gloss-cat-tag" style="margin-right:6px;">${escapeHtml(w.title.slice(0, 18))}</span>
              <strong>${wi + 1}.</strong> ${w.item.q}
              ${w.item.audio ? `<button class="btn-quiz-audio" data-wq-audio="${wi}">▶ 试听题目音频</button>` : ""}
            </div>
            <div class="quiz-opts">
              ${w.item.options
                .map((opt, oi) => `<button class="quiz-opt" data-wq-i="${wi}" data-wq-o="${oi}">${String.fromCharCode(65 + oi)}. ${opt}</button>`)
                .join("")}
            </div>
            <div class="quiz-exp hidden" id="wq-exp-${wi}"></div>
          </div>
        `
          )
          .join("")
      : `<div class="study-empty">🎉 当前错题本为空！你在各章自测中答错的题目会自动汇总到这里，答对后自动移出。</div>`;

    // All highlights across book
    const allHls = [];
    for (const [cid, arr] of Object.entries(state.highlights || {})) {
      const ch = getChapterById(cid);
      for (const h of arr || []) {
        allHls.push({ ch, ...h });
      }
    }
    const hlsHtml = allHls.length
      ? allHls
          .map(
            (h) => `
          <div class="dash-hl-item">
            <div>
              <div class="dash-hl-quote">“${escapeHtml(h.text)}”</div>
              <div class="dash-hl-meta">${escapeHtml(h.ch.code)} · ${escapeHtml(h.ch.title)}</div>
            </div>
            <div style="display:flex;gap:6px;flex-shrink:0;">
              <button class="lab-btn ghost" data-hl-jump-ch="${h.ch.id}" data-hl-jump-sec="${h.secId}" data-hl-q="${escapeHtml(h.text.slice(0, 20))}" style="padding:4px 9px;font-size:12px;">定位</button>
              <button class="lab-btn ghost" data-hl-del-ch="${h.ch.id}" data-hl-del-id="${h.id}" style="padding:4px 8px;font-size:12px;">✕</button>
            </div>
          </div>
        `
          )
          .join("")
      : `<div class="study-empty">还没有划词荧光标注。阅读正文时用鼠标拖选任意句子，点击「🖍 荧光标亮」或「📝 摘录进笔记」即可沉淀复习金句。</div>`;

    const wbGlobal = window.ChapterWorkbook ? window.ChapterWorkbook.getGlobalStats() : { chapterCount: 35, totalTasks: 140, solvedTasks: 0, masteredChapters: 0, procTotal: 0, procCorrect: 0 };
    const wbMatrixHtml = window.ChapterWorkbook
      ? BOOK.chapters
          .filter((c) => window.ChapterWorkbook.hasChapter(c.id))
          .map((c) => {
            const p = window.ChapterWorkbook.getChapterProgress(c.id);
            const full = p && p.done >= p.total;
            const started = p && p.done > 0 && !full;
            const cls = full ? "wb-cell done" : started ? "wb-cell partial" : "wb-cell";
            return `<button class="${cls}" data-dash-wb="${c.id}" title="${escapeHtml(c.code)} ${escapeHtml(c.title)}：实操 ${p.done}/${p.total}，随机刷题 ${p.procCorrect}/${p.procTotal}"><strong>${escapeHtml(c.code.replace(/第\s*|\s*章/g, ""))}</strong><span>${p.done}/${p.total}</span></button>`;
          })
          .join("")
      : "";

    root.innerHTML = `
      <header class="pane-hero">
        <span class="lab-badge">全书学习分析与错题强化</span>
        <h1>《全面音乐家》个人学习总览</h1>
        <p>实时汇聚你的阅读完成度、35 章同步交互习题册掌握度、35 章听觉自测错题本、501 词闪卡掌握度、视唱练耳正确率与全书荧光摘录，并支持在右上角 Aa 设置中一键导出跨设备备份。</p>
      </header>

      <div class="dash-kpi-grid">
        <div class="dash-kpi-card">
          <div class="dash-kpi-lbl">📖 全书阅读进度</div>
          <div class="dash-kpi-val">${readPct}%</div>
          <div class="dash-kpi-sub">已读 ${readUnits} / ${totalUnits} 单元</div>
        </div>
        <div class="dash-kpi-card">
          <div class="dash-kpi-lbl">✍ 章节同步习题册</div>
          <div class="dash-kpi-val">${wbGlobal.solvedTasks} / ${wbGlobal.totalTasks}</div>
          <div class="dash-kpi-sub">通关 ${wbGlobal.masteredChapters}/${wbGlobal.chapterCount} 章 · 随机刷题 ${wbGlobal.procCorrect}/${wbGlobal.procTotal}</div>
        </div>
        <div class="dash-kpi-card">
          <div class="dash-kpi-lbl">🏆 章节自测达标</div>
          <div class="dash-kpi-val">${passedQuizzes} / ${quizUnits}</div>
          <div class="dash-kpi-sub">待攻克错题：${wrongList.length} 题</div>
        </div>
        <div class="dash-kpi-card">
          <div class="dash-kpi-lbl">🃏 术语闪卡掌握</div>
          <div class="dash-kpi-val">${flashMasteredCount} / ${totalTerms}</div>
          <div class="dash-kpi-sub">大陆音乐学院标准词库</div>
        </div>
        <div class="dash-kpi-card">
          <div class="dash-kpi-lbl">🎧 视唱练耳正确率</div>
          <div class="dash-kpi-val">${earStats.total ? earAcc + "%" : "—"}</div>
          <div class="dash-kpi-sub">累计 ${earStats.total} 题 · 最高连对 ${earStats.bestStreak}</div>
        </div>
      </div>

      <div class="dash-card">
        <h3><span>✍ 全书 35 章同步交互习题册掌握矩阵</span><span style="font-size:12px;font-weight:400;color:var(--ink-muted);">点击任意章节直达该章习题册</span></h3>
        <div class="wb-matrix-grid">${wbMatrixHtml}</div>
      </div>

      <div class="dash-card">
        <h3><span>📚 全书第 1–7 部进度分布</span></h3>
        ${partRowsHtml}
      </div>

      <div class="dash-card">
        <h3><span>🔥 章节自测错题本（${wrongList.length} 题）</span><span style="font-size:12px;font-weight:400;color:var(--ink-muted);">答对后自动移出错题本</span></h3>
        ${wrongHtml}
      </div>

      <div class="dash-card">
        <h3><span>🖍 全书荧光高亮摘录（${allHls.length} 条）</span></h3>
        ${hlsHtml}
      </div>
    `;

    root.querySelectorAll("[data-dash-jump]").forEach((b) => {
      b.onclick = () => {
        switchView("reader", true);
        openChapter(b.dataset.dashJump);
      };
    });
    root.querySelectorAll("[data-dash-wb]").forEach((b) => {
      b.onclick = () => {
        const cid = b.dataset.dashWb;
        switchView("reader", true);
        openChapter(cid, `mount-workbook-${cid}`);
      };
    });
    root.querySelectorAll("[data-wq-audio]").forEach((b) => {
      b.onclick = () => {
        const w = wrongList[parseInt(b.dataset.wqAudio, 10)];
        if (w && w.item.audio) w.item.audio();
      };
    });
    root.querySelectorAll("[data-wq-i]").forEach((b) => {
      b.onclick = () => {
        const wi = parseInt(b.dataset.wqI, 10);
        const oi = parseInt(b.dataset.wqO, 10);
        const w = wrongList[wi];
        if (!w) return;
        const ok = oi === w.item.ans;
        const row = root.querySelector(`[data-wq-row="${wi}"]`);
        row.querySelectorAll(".quiz-opt").forEach((optBtn, idx) => {
          optBtn.disabled = true;
          if (idx === w.item.ans) optBtn.classList.add("correct");
          else if (idx === oi) optBtn.classList.add("wrong");
        });
        const expEl = document.getElementById(`wq-exp-${wi}`);
        expEl.classList.remove("hidden");
        expEl.className = `quiz-exp ${ok ? "ok" : "err"}`;
        expEl.innerHTML = ok
          ? `✓ 攻克成功！已自动移出错题本。${w.item.exp}`
          : `✕ 仍需巩固。${w.item.exp}`;
        if (ok) {
          window.LaitzApp.recordQuizAnswer(w.quizId, w.qIdx, true);
        }
      };
    });
    root.querySelectorAll("[data-hl-jump-ch]").forEach((b) => {
      b.onclick = () => {
        switchView("reader", true);
        openChapter(b.dataset.hlJumpCh, b.dataset.hlJumpSec, b.dataset.hlQ);
      };
    });
    root.querySelectorAll("[data-hl-del-id]").forEach((b) => {
      b.onclick = () => {
        removeHighlight(b.dataset.hlDelCh, b.dataset.hlDelId);
        renderDashboardView();
      };
    });
  }

  function renderLabsHub() {
    if (!postTonalHubMounted && window.LaitzWorkbench) {
      postTonalHubMounted = true;
      window.LaitzWorkbench.mountConservatoryWorkbench(document.getElementById("labs-posttonal-workbench"), "satb");
    }
    const pillsWrap = document.getElementById("labs-part-pills");
    const jumpWrap = document.getElementById("labs-jump-strip");
    const mounts = Array.from(document.querySelectorAll("#labs-hub-list .lab-mount"));

    pillsWrap.innerHTML = PART_LABELS.map(
      (p) =>
        `<button class="cat-pill ${labsActivePart === p.key ? "active" : ""}" data-lab-part="${p.key}">${p.label}</button>`
    ).join("");

    pillsWrap.querySelectorAll(".cat-pill").forEach((btn) => {
      btn.onclick = () => {
        labsActivePart = btn.dataset.labPart;
        renderLabsHub();
      };
    });

    const visibleMounts = [];
    mounts.forEach((el) => {
      const match = labsActivePart === "all" || el.dataset.part === labsActivePart;
      el.classList.toggle("hidden", !match);
      if (match) {
        visibleMounts.push(el);
        const key = el.id.replace("labs-hub-", "");
        const labId = `lab-${key}`;
        if (!mountedLabIds.has(labId)) {
          mountedLabIds.add(labId);
          window.LaitzLabs.mountLab(labId, el);
        }
      }
    });

    jumpWrap.innerHTML = visibleMounts
      .map(
        (el) => `<button class="jump-chip" data-jump-lab="${el.id}">${escapeHtml(el.dataset.label || el.id)}</button>`
      )
      .join("");

    jumpWrap.querySelectorAll(".jump-chip").forEach((btn) => {
      btn.onclick = () => scrollToId(btn.dataset.jumpLab);
    });
  }

  // ================= READER RENDERER (ASYNC LAZY PER-CHAPTER LOADER) =================
  function openChapter(chId, anchorId = null, highlightQuery = null) {
    const chIdx = BOOK.chapters.findIndex((c) => c.id === chId);
    const ch = BOOK.chapters[chIdx >= 0 ? chIdx : 0];
    const reqSeq = ++chapterRenderSeq;

    // Save previous chapter scroll position
    if (state.chapterId && state.chapterId !== ch.id && state.view === "reader") {
      state.scrollPos[state.chapterId] = Math.round(window.scrollY);
    }

    state.chapterId = ch.id;
    activeSectionId = ch.sections[0] ? ch.sections[0].id : null;
    saveState();

    // Sync clean URL hash for shareable chapter links
    const targetHash = anchorId ? `#${ch.id}/${anchorId}` : `#${ch.id}`;
    if (window.location.hash !== targetHash && window.history && window.history.replaceState) {
      try {
        window.history.replaceState(null, "", targetHash);
      } catch (_) {}
    }

    renderSidebar();
    renderMiniToc(ch);
    syncNotesDrawerToChapter();
    syncWorkbookDrawerToChapter();

    const article = document.getElementById("reader-article");
    const cached = window.__CM_CHAPTER_CACHE__ && window.__CM_CHAPTER_CACHE__[ch.id];
    if (!cached) {
      article.innerHTML = `<div class="chapter-loading-box">正在按需加载 <strong>${escapeHtml(ch.code)} · ${escapeHtml(ch.title)}</strong>…</div>`;
    }

    loadChapterSections(ch.id)
      .then((loadedSections) => {
        if (reqSeq !== chapterRenderSeq) return;
        renderLoadedChapter(ch, chIdx, loadedSections, anchorId, highlightQuery);
        const nextCh = chIdx < BOOK.chapters.length - 1 ? BOOK.chapters[chIdx + 1] : null;
        if (nextCh) setTimeout(() => prefetchChapter(nextCh.id), 700);
      })
      .catch(() => {
        if (reqSeq !== chapterRenderSeq) return;
        article.innerHTML = `<div class="chapter-loading-box">加载本章节失败，请检查网络连接后刷新重试。</div>`;
      });
  }

  function renderLoadedChapter(ch, chIdx, loadedSections, anchorId, highlightQuery = null) {
    const isRead = state.readChapters.includes(ch.id);
    const isStar = (state.bookmarks || []).includes(ch.id);
    const hasNote = !!(state.notes && state.notes[ch.id] && state.notes[ch.id].trim());
    const qScore = ch.quiz && state.quizScores && state.quizScores[ch.quiz];
    const prevCh = chIdx > 0 ? BOOK.chapters[chIdx - 1] : null;
    const nextCh = chIdx < BOOK.chapters.length - 1 ? BOOK.chapters[chIdx + 1] : null;

    const estMin = (ch.stats && ch.stats.estMin) || 8;
    const scoreCount = (ch.stats && ch.stats.scoreCount) || 0;
    const demoCount = (ch.stats && ch.stats.demoCount) || 0;

    const article = document.getElementById("reader-article");
    const sectionsHtml = loadedSections
      .map((s) => `<div class="reader-section" id="${s.id}">${s.html}</div>`)
      .join("");

    const showCpInline = ["ch2", "ch4", "ch10"].includes(ch.id);
    const showFbInline = ["ch3", "ch9", "ch11", "ch12", "ch14"].includes(ch.id);
    const showSatbInline = ["ch5", "ch6", "ch7", "ch8", "ch23", "ch24"].includes(ch.id);
    const showFormInline = ["ch15", "ch16", "ch20", "ch25", "ch26", "ch27"].includes(ch.id);
    const showPostTonalInline = ch.id === "ch31" || ch.id === "ch32";
    const hasWorkbook = !!(window.ChapterWorkbook && window.ChapterWorkbook.hasChapter(ch.id));
    const wbProg = hasWorkbook ? window.ChapterWorkbook.getChapterProgress(ch.id) : null;

    article.innerHTML = `
      <div class="chapter-hero-banner">
        <div>
          <div class="hero-kicker">
            <span>${escapeHtml(ch.part)} · ${escapeHtml(ch.code)}</span>
            <span class="hero-meta-chip">约 ${estMin} 分钟</span>
            ${scoreCount ? `<span class="hero-meta-chip">${scoreCount} 幅谱例</span>` : ""}
            ${demoCount ? `<span class="hero-meta-chip">${demoCount} 段试听</span>` : ""}
            ${wbProg ? `<span class="hero-meta-chip wb-chip" id="hero-wb-chip">✍ 习题册 ${wbProg.done}/${wbProg.total}</span>` : ""}
            ${qScore ? `<span class="hero-meta-chip quiz-chip" id="hero-quiz-chip">🏆 自测 ${qScore.best}/${qScore.total}</span>` : `<span class="hero-meta-chip quiz-chip hidden" id="hero-quiz-chip"></span>`}
          </div>
          <h1 class="hero-title">${escapeHtml(ch.title)}</h1>
          <div class="hero-en">${escapeHtml(ch.en_title)}</div>
        </div>
        <div class="hero-actions">
          <div class="hero-action-row">
            <button id="btn-toggle-read" class="btn-mark-read ${isRead ? "done" : ""}">${isRead ? "✓ 已学完" : "○ 标记已读"}</button>
            <button id="btn-toggle-bookmark" class="btn-bookmark ${isStar ? "active" : ""}" title="收藏/取消收藏本章 (B)">${isStar ? "★ 已收藏" : "☆ 收藏"}</button>
          </div>
          <div class="hero-action-row">
            <button id="btn-banner-notes" class="btn-bookmark ${hasNote ? "active" : ""}" title="打开本章学习笔记 (N)">${hasNote ? "📝 查看笔记" : "📝 记笔记"}</button>
            <button id="btn-print-chapter" class="btn-bookmark" title="打印本章或导出为干净 A4 PDF 讲义">🖨 打印讲义</button>
            ${hasWorkbook ? `<button class="lab-btn primary" id="btn-open-workbook" style="flex:1;" title="展开右侧并行习题抽屉，边读正文边做题 (E)">✍ 边读边练</button>` : ""}
            ${ch.lab ? `<button class="lab-btn" id="btn-jump-lab" style="flex:1;">🎛 实验室</button>` : ""}
          </div>
        </div>
      </div>

      ${sectionsHtml}

      ${ch.lab ? `<div class="lab-mount" id="mount-${ch.lab}"></div>` : ""}
      ${showCpInline ? `<div class="lab-mount" id="mount-cp-inline"></div>` : ""}
      ${showFbInline ? `<div class="lab-mount" id="mount-fb-inline"></div>` : ""}
      ${showSatbInline ? `<div class="lab-mount" id="mount-satb-inline"></div>` : ""}
      ${showFormInline ? `<div class="lab-mount" id="mount-form-inline"></div>` : ""}
      ${showPostTonalInline ? `<div class="lab-mount" id="mount-posttonal-inline"></div>` : ""}
      ${hasWorkbook ? `<div class="lab-mount" id="mount-workbook-${ch.id}"></div>` : ""}
      ${ch.quiz ? `<div class="lab-mount" id="mount-${ch.quiz}"></div>` : ""}

      <div class="chapter-pager">
        ${prevCh ? `<button class="pager-btn prev" data-nav="${prevCh.id}"><span class="pager-dir">← 上一单元 ( [ )</span><span class="pager-name">${escapeHtml(prevCh.code)} ${escapeHtml(prevCh.title)}</span></button>` : "<div></div>"}
        ${nextCh ? `<button class="pager-btn next" data-nav="${nextCh.id}"><span class="pager-dir">下一单元 ( ] ) →</span><span class="pager-name">${escapeHtml(nextCh.code)} ${escapeHtml(nextCh.title)}</span></button>` : "<div></div>"}
      </div>
    `;

    // Wrap wide tables in horizontal scroll containers
    article.querySelectorAll(".reader-section table").forEach((tbl) => {
      if (!tbl.parentElement.classList.contains("table-scroll-wrap")) {
        const wrap = document.createElement("div");
        wrap.className = "table-scroll-wrap";
        tbl.parentNode.insertBefore(wrap, tbl);
        wrap.appendChild(tbl);
      }
    });

    // Mount chapter lab, optional SATB / post-tonal workbench & quiz
    if (ch.lab) {
      window.LaitzLabs.mountLab(ch.lab, document.getElementById(`mount-${ch.lab}`));
    }
    if (showCpInline && window.LaitzPedagogy) {
      const h = document.getElementById("mount-cp-inline");
      h.innerHTML = `<div class="lab-card"><div class="wb-head"><div><span class="lab-badge">本章配套实操 · 严格对位工坊</span><h3>二声部严格对位写作与判错台（1 / 2 / 4 类对位）</h3></div></div><div id="cp-inline-inner"></div></div>`;
      window.LaitzPedagogy.mountCounterpointLab(h.querySelector("#cp-inline-inner"));
    }
    if (showFbInline && window.LaitzPedagogy) {
      const h = document.getElementById("mount-fb-inline");
      h.innerHTML = `<div class="lab-card"><div class="wb-head"><div><span class="lab-badge">本章配套实操 · 作业实战台</span><h3>数字低音实现 &amp; 给定旋律配和声</h3></div></div><div id="fb-inline-inner"></div></div>`;
      window.LaitzPedagogy.mountFiguredBassLab(h.querySelector("#fb-inline-inner"));
    }
    if (showSatbInline && window.LaitzWorkbench) {
      const satbHost = document.getElementById("mount-satb-inline");
      satbHost.innerHTML = `<div class="lab-card"><div class="wb-head"><div><span class="lab-badge">本章配套实操 · SATB 检错</span><h3>调性四部和声声部进行实时检错器（含分声部静音 &amp; 蓝牙 MIDI 录和弦）</h3></div></div><div id="satb-inline-inner"></div></div>`;
      window.LaitzWorkbench.mountSATBChecker(satbHost.querySelector("#satb-inline-inner"));
    }
    if (showFormInline && window.LaitzPedagogy) {
      const h = document.getElementById("mount-form-inline");
      h.innerHTML = `<div class="lab-card"><div class="wb-head"><div><span class="lab-badge">本章配套实操 · 两层次与曲式</span><h3>表层 vs. 骨干两层次对比 &amp; 曲式结构互动标注</h3></div></div><div id="form-inline-inner"></div></div>`;
      window.LaitzPedagogy.mountAnalysisFormLab(h.querySelector("#form-inline-inner"));
    }
    if (showPostTonalInline && window.LaitzWorkbench) {
      window.LaitzWorkbench.mountPostTonalTools(
        document.getElementById("mount-posttonal-inline"),
        ch.id === "ch32" ? "matrix" : "set"
      );
    }
    if (hasWorkbook && window.ChapterWorkbook) {
      window.ChapterWorkbook.mountWorkbook(
        document.getElementById(`mount-workbook-${ch.id}`),
        ch.id,
        {
          prefix: "inline",
          onProgressChange: () => updateHeroWorkbookChip(ch.id),
        }
      );
    }
    if (ch.quiz) {
      window.LaitzLabs.mountQuiz(document.getElementById(`mount-${ch.quiz}`), ch.quiz);
    }

    // Bind hero actions IN-PLACE (zero scroll reset, zero DOM reload!)
    document.getElementById("btn-toggle-read").onclick = () => toggleChapterRead(ch.id);
    document.getElementById("btn-toggle-bookmark").onclick = () => toggleChapterBookmark(ch.id);
    document.getElementById("btn-banner-notes").onclick = () => openNotesDrawer();
    document.getElementById("btn-print-chapter").onclick = () => window.print();
    const openWbBtn = document.getElementById("btn-open-workbook");
    if (openWbBtn) openWbBtn.onclick = () => openWorkbookDrawer();
    const jumpLab = document.getElementById("btn-jump-lab");
    if (jumpLab) jumpLab.onclick = () => scrollToId(`mount-${ch.lab}`);

    // Bind pager
    article.querySelectorAll(".pager-btn").forEach((b) => {
      b.onclick = () => {
        openChapter(b.dataset.nav);
        window.scrollTo({ top: 0, behavior: "smooth" });
      };
    });

    // Bind SPA internal links
    article.querySelectorAll("a.spa-link").forEach((a) => {
      a.onclick = (e) => {
        e.preventDefault();
        openChapter(a.dataset.navCh, a.dataset.navAnchor);
      };
    });

    // Bind clickable Glossary Terms
    article.querySelectorAll(".glossary-term").forEach((span) => {
      span.title = "点击查看大陆音乐学院标准术语释义";
      span.onclick = (e) => {
        e.stopPropagation();
        const tid = span.getAttribute("data-href");
        showTermPopover(tid, span);
      };
    });

    // Collect & bind clickable score figures for Gallery Lightbox (with audio & lazy loading!)
    lightboxItems = [];
    article.querySelectorAll("figure.fig img.scaled").forEach((img, imgIdx) => {
      if (imgIdx >= 2) img.loading = "lazy";
      img.decoding = "async";
      const box = img.closest(".boxed-text.examples");
      const cap = box ? box.querySelector(".caption.examples") : null;
      const figCap = img.closest("figure") ? img.closest("figure").querySelector("figcaption") : null;
      const demoBtn = box ? box.querySelector(".btn-audio-demo") : null;
      const demoId = demoBtn ? demoBtn.getAttribute("data-demo-id") : null;
      const caption =
        ((cap ? cap.textContent.trim() : "") + (figCap ? " — " + figCap.textContent.trim() : "")) || img.alt || "";

      const idx = lightboxItems.length;
      lightboxItems.push({
        src: img.getAttribute("src"),
        caption,
        demoId,
      });

      img.dataset.lbIdx = String(idx);
      img.title = "点击放大高清谱例（支持左右翻页、缩放与直接试听）";
      img.onclick = () => openLightboxAt(idx);
    });

    // Wire all 328 restored "放大高清谱例" buttons to their nearest score figure in Lightbox
    article.querySelectorAll(".btn-zoom-score").forEach((btn) => {
      btn.onclick = () => {
        const fig = btn.closest("figure") || btn.closest(".boxed-text.examples") || btn.closest(".reader-section");
        const img = fig ? fig.querySelector("img.scaled[data-lb-idx]") : null;
        if (img) {
          openLightboxAt(parseInt(img.dataset.lbIdx, 10));
        } else if (lightboxItems.length > 0) {
          openLightboxAt(0);
        }
      };
    });

    renderSidebar();
    renderMiniToc(ch);
    syncNotesDrawerToChapter();
    applyChapterHighlights(ch.id);

    if (anchorId) {
      setTimeout(() => {
        if (highlightQuery) highlightAndScrollMatch(anchorId, highlightQuery);
        else scrollToId(anchorId);
        updateReadingProgressAndSpy();
      }, 60);
    } else {
      const savedY = state.scrollPos[ch.id] || 0;
      window.scrollTo({ top: savedY, behavior: "instant" });
      updateReadingProgressAndSpy();
    }
  }

  function toggleChapterRead(chId) {
    const idx = state.readChapters.indexOf(chId);
    const nowDone = idx < 0;
    if (nowDone) state.readChapters.push(chId);
    else state.readChapters.splice(idx, 1);
    saveState();

    const btn = document.getElementById("btn-toggle-read");
    if (btn && state.chapterId === chId) {
      btn.classList.toggle("done", nowDone);
      btn.textContent = nowDone ? "✓ 已学完" : "○ 标记已读";
    }
    renderSidebar();
    showToast(nowDone ? "✓ 已标记本单元学完" : "已取消学完标记");
  }

  function toggleChapterBookmark(chId) {
    if (!Array.isArray(state.bookmarks)) state.bookmarks = [];
    const idx = state.bookmarks.indexOf(chId);
    const nowStar = idx < 0;
    if (nowStar) state.bookmarks.push(chId);
    else state.bookmarks.splice(idx, 1);
    saveState();

    const btn = document.getElementById("btn-toggle-bookmark");
    if (btn && state.chapterId === chId) {
      btn.classList.toggle("active", nowStar);
      btn.textContent = nowStar ? "★ 已收藏" : "☆ 收藏";
    }
    renderSidebar();
    showToast(nowStar ? "★ 已加入书签收藏" : "已移除书签");
  }

  // ================= SCROLL-SPY, READING PROGRESS & MINI-TOC =================
  function renderMiniToc(ch) {
    const list = document.getElementById("mini-toc-list");
    if (!list) return;
    const items = ch.sections.map((s) => ({ id: s.id, label: s.title }));
    if (ch.lab) items.push({ id: `mount-${ch.lab}`, label: "🎛 本章交互实验室" });
    if (ch.quiz) items.push({ id: `mount-${ch.quiz}`, label: "📝 本章听觉自测" });

    list.innerHTML = items
      .map(
        (it) =>
          `<button class="mini-toc-item ${activeSectionId === it.id ? "active" : ""}" data-sec-jump="${it.id}">${escapeHtml(it.label)}</button>`
      )
      .join("");

    list.querySelectorAll(".mini-toc-item").forEach((btn) => {
      btn.onclick = () => {
        scrollToId(btn.dataset.secJump);
        document.getElementById("mini-toc-popover").classList.add("hidden");
      };
    });
  }

  function updateReadingProgressAndSpy() {
    if (state.view !== "reader") return;
    const docH = document.documentElement.scrollHeight - window.innerHeight;
    const pct = docH > 0 ? Math.max(0, Math.min(100, (window.scrollY / docH) * 100)) : 0;
    const fill = document.getElementById("reading-progress-fill");
    if (fill) fill.style.width = `${pct.toFixed(1)}%`;

    const fabTop = document.getElementById("fab-top");
    if (fabTop) fabTop.classList.toggle("hidden", window.scrollY < 320);

    // Scroll-spy active section
    const sections = document.querySelectorAll("#reader-article .reader-section, #reader-article .lab-mount");
    let current = activeSectionId;
    const threshold = 130;
    for (const sec of sections) {
      const rect = sec.getBoundingClientRect();
      if (rect.top <= threshold) {
        current = sec.id;
      } else {
        break;
      }
    }
    if (current && current !== activeSectionId) {
      activeSectionId = current;
      document.querySelectorAll("#sidebar-nav .nav-sec-link").forEach((a) => {
        a.classList.toggle("spy-active", a.dataset.sec === current);
      });
      document.querySelectorAll("#mini-toc-list .mini-toc-item").forEach((b) => {
        b.classList.toggle("active", b.dataset.secJump === current);
      });
    }

    // Throttled scroll memory save
    clearTimeout(scrollSaveTimer);
    scrollSaveTimer = setTimeout(() => {
      state.scrollPos[state.chapterId] = Math.round(window.scrollY);
      saveState();
    }, 350);
  }

  // ================= CHAPTER STUDY NOTES DRAWER =================
  function syncNotesDrawerToChapter() {
    const ch = getChapterById(state.chapterId);
    const titleEl = document.getElementById("notes-chapter-title");
    const ta = document.getElementById("notes-textarea");
    const fab = document.getElementById("fab-notes");
    if (!ch || !titleEl || !ta) return;

    const noteVal = (state.notes && state.notes[ch.id]) || "";
    titleEl.textContent = `${ch.code} · ${ch.title}`;
    ta.value = noteVal;

    const hasNote = !!noteVal.trim();
    if (fab) fab.classList.toggle("has-note", hasNote);
    const bannerBtn = document.getElementById("btn-banner-notes");
    if (bannerBtn) {
      bannerBtn.classList.toggle("active", hasNote);
      bannerBtn.textContent = hasNote ? "📝 查看笔记" : "📝 记笔记";
    }
  }

  function openNotesDrawer() {
    syncNotesDrawerToChapter();
    document.getElementById("notes-drawer").classList.remove("hidden");
    document.getElementById("notes-textarea").focus();
  }

  function closeNotesDrawer() {
    document.getElementById("notes-drawer").classList.add("hidden");
  }

  // ================= PARALLEL CHAPTER WORKBOOK DRAWER (边读边练) =================
  function updateHeroWorkbookChip(chId) {
    if (!window.ChapterWorkbook) return;
    const prog = window.ChapterWorkbook.getChapterProgress(chId);
    const chip = document.getElementById("hero-wb-chip");
    if (chip && prog) {
      chip.textContent = `✍ 习题册 ${prog.done}/${prog.total}`;
    }
  }

  function syncWorkbookDrawerToChapter() {
    const drawer = document.getElementById("workbook-drawer");
    const fab = document.getElementById("fab-workbook");
    const ch = getChapterById(state.chapterId);
    const hasWb = !!(ch && window.ChapterWorkbook && window.ChapterWorkbook.hasChapter(ch.id));
    if (fab) fab.classList.toggle("hidden", !hasWb);
    if (!drawer || drawer.classList.contains("hidden")) return;
    if (!hasWb) {
      closeWorkbookDrawer();
      return;
    }
    const titleEl = document.getElementById("workbook-drawer-title");
    const bodyEl = document.getElementById("workbook-drawer-body");
    if (titleEl) titleEl.textContent = `${ch.code} · ${ch.title}`;
    if (bodyEl) {
      window.ChapterWorkbook.mountWorkbook(bodyEl, ch.id, {
        compact: true,
        prefix: "drawer",
        onProgressChange: () => {
          updateHeroWorkbookChip(ch.id);
          // Also keep inline workbook badge synced if visible
          const inlineMount = document.getElementById(`mount-workbook-${ch.id}`);
          if (inlineMount && window.ChapterWorkbook) {
            window.ChapterWorkbook.mountWorkbook(inlineMount, ch.id, {
              prefix: "inline",
              onProgressChange: () => updateHeroWorkbookChip(ch.id),
            });
          }
        },
      });
    }
  }

  function openWorkbookDrawer() {
    const ch = getChapterById(state.chapterId);
    if (!ch || !window.ChapterWorkbook || !window.ChapterWorkbook.hasChapter(ch.id)) {
      showToast("本辅助单元暂无同步习题，请切换至第 1A–32 章或《音乐动机》");
      return;
    }
    closeNotesDrawer();
    const drawer = document.getElementById("workbook-drawer");
    drawer.classList.remove("hidden");
    document.body.classList.add("workbook-open");
    syncWorkbookDrawerToChapter();
  }

  function closeWorkbookDrawer() {
    const drawer = document.getElementById("workbook-drawer");
    if (drawer) drawer.classList.add("hidden");
    document.body.classList.remove("workbook-open");
  }

  function exportAllNotesMarkdown() {
    const lines = ["# 《全面音乐家（第 5 版）》个人学习笔记", ""];
    let count = 0;
    for (const ch of BOOK.chapters) {
      const txt = (state.notes && state.notes[ch.id] || "").trim();
      if (txt) {
        count++;
        lines.push(`## ${ch.code} ${ch.title}（${ch.en_title}）`, "", txt, "");
      }
    }
    if (count === 0) {
      showToast("当前还没有可导出的笔记内容");
      return;
    }
    const blob = new Blob([lines.join("\n")], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "全面音乐家_学习笔记.md";
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast(`已导出 ${count} 章笔记为 Markdown 文件`);
  }

  // ================= TERM POPOVER =================
  function showTermPopover(termId, anchorEl) {
    const entry = GLOSS.by_id[termId];
    if (!entry) return;
    currentPopoverEntry = entry;
    const pop = document.getElementById("term-popover");
    document.getElementById("popover-zh").textContent = entry.term_zh;
    document.getElementById("popover-en").textContent = entry.term_en;
    document.getElementById("popover-cat").textContent = entry.category;
    document.getElementById("popover-def").innerHTML = entry.def_html_zh;

    pop.classList.remove("hidden");
    const rect = anchorEl.getBoundingClientRect();
    const popRect = pop.getBoundingClientRect();
    const popW = popRect.width || 360;
    const popH = popRect.height || 240;

    let left = Math.max(12, Math.min(rect.left, window.innerWidth - popW - 12));
    let top = rect.bottom + 8;
    if (top + popH > window.innerHeight - 12) {
      top = Math.max(68, rect.top - popH - 8);
    }
    pop.style.left = `${left}px`;
    pop.style.top = `${top}px`;
  }

  function hideTermPopover() {
    document.getElementById("term-popover").classList.add("hidden");
  }

  // ================= ENHANCED GALLERY LIGHTBOX =================
  function applyLightboxZoom() {
    const stage = document.getElementById("lightbox-stage");
    const img = document.getElementById("lightbox-img");
    const resetBtn = document.getElementById("lightbox-zoom-reset");
    stage.classList.toggle("zoomed", lightboxZoom > 1);
    if (lightboxZoom <= 1) {
      img.style.width = "";
    } else {
      const baseW = Math.min(window.innerWidth * 0.85, 980);
      img.style.width = `${Math.round(baseW * lightboxZoom)}px`;
    }
    resetBtn.textContent = `${Math.round(lightboxZoom * 100)}%`;
  }

  function renderLightboxItem() {
    const item = lightboxItems[lightboxIndex];
    if (!item) return;
    const img = document.getElementById("lightbox-img");
    const cap = document.getElementById("lightbox-caption");
    const counter = document.getElementById("lightbox-counter");
    const prevBtn = document.getElementById("lightbox-prev");
    const nextBtn = document.getElementById("lightbox-next");
    const playBtn = document.getElementById("lightbox-play");

    lightboxZoom = 1;
    img.src = item.src;
    cap.textContent = item.caption || "";
    counter.textContent = `本章谱例 ${lightboxIndex + 1} / ${lightboxItems.length}`;
    prevBtn.disabled = lightboxIndex <= 0;
    nextBtn.disabled = lightboxIndex >= lightboxItems.length - 1;
    applyLightboxZoom();

    playBtn.classList.remove("playing");
    playBtn.textContent = "▶ 试听本谱例";
    playBtn.dataset.origLabel = "▶ 试听本谱例";
    if (item.demoId) {
      playBtn.classList.remove("hidden");
      playBtn.onclick = () => window.LaitzApp.playDemo(item.demoId, playBtn);
    } else {
      playBtn.classList.add("hidden");
      playBtn.onclick = null;
    }
  }

  function openLightboxAt(idx) {
    if (!lightboxItems.length) return;
    lightboxIndex = Math.max(0, Math.min(idx, lightboxItems.length - 1));
    renderLightboxItem();
    document.getElementById("lightbox").classList.remove("hidden");
  }

  function closeLightbox() {
    const lb = document.getElementById("lightbox");
    if (!lb.classList.contains("hidden")) {
      lb.classList.add("hidden");
      if (window.MusicAudio) window.MusicAudio.stopAll();
    }
  }

  // ================= GLOSSARY VIEW =================
  function renderGlossaryView() {
    const allItems = GLOSS.official.concat(
      GLOSS.extra.map((ex, i) => ({
        id: `extra-${i}`,
        term_zh: ex.term_zh,
        term_en: ex.term_en,
        category: ex.category,
        def_html_zh: ex.def_plain_zh,
        def_plain_zh: ex.def_plain_zh,
      }))
    );

    const cats = ["全部", ...Array.from(new Set(allItems.map((x) => x.category)))];
    const pillBox = document.getElementById("glossary-cat-pills");
    pillBox.innerHTML = cats
      .map((c) => `<button class="cat-pill ${c === glossaryActiveCat ? "active" : ""}" data-cat="${escapeHtml(c)}">${escapeHtml(c)}</button>`)
      .join("");

    pillBox.querySelectorAll(".cat-pill").forEach((p) => {
      p.onclick = () => {
        glossaryActiveCat = p.dataset.cat;
        renderGlossaryView();
      };
    });

    // A-Z quick bar
    const letters = ["全部", ..."ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("")];
    const azBar = document.getElementById("glossary-az-bar");
    azBar.innerHTML = letters
      .map((l) => `<button class="az-btn ${l === glossaryActiveLetter ? "active" : ""}" data-az="${l}">${l}</button>`)
      .join("");
    azBar.querySelectorAll(".az-btn").forEach((b) => {
      b.onclick = () => {
        glossaryActiveLetter = b.dataset.az;
        renderGlossaryView();
      };
    });

    const inp = document.getElementById("glossary-filter-input");
    const q = (inp.value || "").trim().toLowerCase();
    const clearBtn = document.getElementById("btn-glossary-clear");
    clearBtn.classList.toggle("hidden", !q && glossaryActiveCat === "全部" && glossaryActiveLetter === "全部");

    const filtered = allItems.filter((it) => {
      if (glossaryActiveCat !== "全部" && it.category !== glossaryActiveCat) return false;
      if (glossaryActiveLetter !== "全部") {
        const first = (it.term_en || "").trim().charAt(0).toUpperCase();
        if (first !== glossaryActiveLetter) return false;
      }
      if (!q) return true;
      return (
        it.term_zh.toLowerCase().includes(q) ||
        it.term_en.toLowerCase().includes(q) ||
        it.def_plain_zh.toLowerCase().includes(q)
      );
    });

    document.getElementById("glossary-count-line").textContent = `当前显示 ${filtered.length} / ${allItems.length} 条标准术语`;
    const gridEl = document.getElementById("glossary-grid");
    const flashEl = document.getElementById("glossary-flashcards");
    document.querySelectorAll("#glossary-mode-seg .seg-btn").forEach((b) =>
      b.classList.toggle("active", b.dataset.gmode === glossaryMode)
    );

    if (glossaryMode === "flash" && window.LaitzWorkbench) {
      gridEl.classList.add("hidden");
      flashEl.classList.remove("hidden");
      window.LaitzWorkbench.renderFlashcards(flashEl, filtered);
    } else {
      flashEl.classList.add("hidden");
      gridEl.classList.remove("hidden");
      gridEl.innerHTML = filtered.length
        ? filtered
            .map(
              (it) => `
              <div class="gloss-card">
                <div class="gloss-card-head">
                  <span class="gloss-zh">${highlightMatch(it.term_zh, q)}</span>
                  <span class="gloss-cat-tag">${escapeHtml(it.category)}</span>
                </div>
                <div class="gloss-en">${highlightMatch(it.term_en, q)}</div>
                <div class="gloss-def">${it.def_html_zh}</div>
              </div>
            `
            )
            .join("")
        : `<div class="study-empty" style="grid-column:1/-1;">未找到匹配的术语，请尝试更换关键词或清空筛选条件。</div>`;
    }
  }

  // ================= UPGRADED GLOBAL SEARCH =================
  function setupSearch() {
    buildSearchIndex();
    const wrap = document.getElementById("global-search-wrap");
    const inp = document.getElementById("global-search");
    const drop = document.getElementById("search-dropdown");
    const mobileBtn = document.getElementById("btn-mobile-search");

    function closeSearch() {
      drop.classList.add("hidden");
      wrap.classList.remove("mobile-open");
      searchSelectedIdx = -1;
    }

    mobileBtn.onclick = (e) => {
      e.stopPropagation();
      wrap.classList.toggle("mobile-open");
      if (wrap.classList.contains("mobile-open")) {
        inp.focus();
      }
    };

    function renderHits(query) {
      const q = query.trim().toLowerCase();
      if (!q) {
        drop.classList.add("hidden");
        currentSearchHits = [];
        searchSelectedIdx = -1;
        return;
      }

      const hits = [];

      // 1. Matching chapters
      for (const ch of BOOK.chapters) {
        if (
          ch.code.toLowerCase().includes(q) ||
          ch.title.toLowerCase().includes(q) ||
          (ch.en_title || "").toLowerCase().includes(q)
        ) {
          hits.push({
            type: ch.code,
            badgeClass: "",
            title: `${ch.title}`,
            sub: `${ch.part} · ${ch.en_title}`,
            action: () => {
              switchView("reader", true);
              openChapter(ch.id);
            },
          });
          if (hits.length >= 4) break;
        }
      }

      // 2. Matching glossary terms
      let gCount = 0;
      for (const g of GLOSS.official) {
        if (g.term_zh.toLowerCase().includes(q) || g.term_en.toLowerCase().includes(q)) {
          hits.push({
            type: "术语",
            badgeClass: "is-gloss",
            title: `${g.term_zh}（${g.term_en}）`,
            sub: g.def_plain_zh.slice(0, 62) + "…",
            action: () => {
              switchView("glossary");
              document.getElementById("glossary-filter-input").value = g.term_zh;
              glossaryActiveCat = "全部";
              glossaryActiveLetter = "全部";
              renderGlossaryView();
            },
          });
          if (++gCount >= 5) break;
        }
      }

      // 3. Matching interactive labs
      let lCount = 0;
      document.querySelectorAll("#labs-hub-list .lab-mount").forEach((el) => {
        if (lCount >= 3) return;
        const lbl = el.dataset.label || "";
        if (lbl.toLowerCase().includes(q)) {
          hits.push({
            type: "实验室",
            badgeClass: "is-lab",
            title: `第 ${lbl} 交互实验室`,
            sub: "跳转至交互实验室总汇直接体验",
            action: () => {
              labsActivePart = "all";
              switchView("labs");
              setTimeout(() => scrollToId(el.id), 60);
            },
          });
          lCount++;
        }
      });

      // 4. Plain-text section content matches with contextual snippet
      for (const item of searchPlainIndex) {
        if (hits.length >= 16) break;
        const inTitle = item.secTitle.toLowerCase().includes(q);
        const pos = item.plain.toLowerCase().indexOf(q);
        if (inTitle || pos >= 0) {
          let snippet = item.chTitle;
          if (pos >= 0) {
            const start = Math.max(0, pos - 24);
            const end = Math.min(item.plain.length, pos + q.length + 44);
            snippet = (start > 0 ? "…" : "") + item.plain.slice(start, end) + (end < item.plain.length ? "…" : "");
          }
          hits.push({
            type: item.chCode,
            badgeClass: "",
            title: item.secTitle,
            sub: snippet,
            action: () => {
              switchView("reader", true);
              openChapter(item.chId, item.secId, query);
            },
          });
        }
      }

      currentSearchHits = hits;
      searchSelectedIdx = hits.length > 0 ? 0 : -1;

      if (hits.length === 0) {
        drop.innerHTML = `<div class="search-hit"><div class="search-hit-sub">未找到与“${escapeHtml(query)}”匹配的内容</div></div>`;
      } else {
        drop.innerHTML =
          hits
            .map(
              (h, i) => `
              <div class="search-hit ${i === 0 ? "selected" : ""}" data-hi="${i}" role="option">
                <div class="search-hit-head">
                  <span class="search-hit-type ${h.badgeClass}">${escapeHtml(h.type)}</span>
                  <span class="search-hit-title">${highlightMatch(h.title, query)}</span>
                </div>
                <div class="search-hit-sub">${highlightMatch(h.sub, query)}</div>
              </div>
            `
            )
            .join("") +
          `<div class="search-footer-hint"><span>共 ${hits.length} 条精选结果</span><span>↑↓ 选择 · Enter 跳转 · Esc 关闭</span></div>`;

        drop.querySelectorAll(".search-hit").forEach((el) => {
          el.onclick = () => {
            const idx = parseInt(el.dataset.hi, 10);
            if (currentSearchHits[idx]) currentSearchHits[idx].action();
            closeSearch();
          };
        });
      }
      drop.classList.remove("hidden");
    }

    let debounceT = null;
    inp.addEventListener("focus", () => {
      ensureFullSearchIndex().then(() => {
        if (inp.value.trim()) renderHits(inp.value);
      });
    });
    inp.addEventListener("input", () => {
      ensureFullSearchIndex().then(() => {
        clearTimeout(debounceT);
        debounceT = setTimeout(() => renderHits(inp.value), 70);
      });
    });

    inp.addEventListener("keydown", (e) => {
      if (drop.classList.contains("hidden") || !currentSearchHits.length) return;
      if (e.key === "ArrowDown") {
        e.preventDefault();
        searchSelectedIdx = (searchSelectedIdx + 1) % currentSearchHits.length;
        updateSearchSelection();
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        searchSelectedIdx = (searchSelectedIdx - 1 + currentSearchHits.length) % currentSearchHits.length;
        updateSearchSelection();
      } else if (e.key === "Enter" && searchSelectedIdx >= 0) {
        e.preventDefault();
        currentSearchHits[searchSelectedIdx].action();
        closeSearch();
        inp.blur();
      } else if (e.key === "Escape") {
        closeSearch();
        inp.blur();
      }
    });

    function updateSearchSelection() {
      drop.querySelectorAll(".search-hit").forEach((el, i) => {
        el.classList.toggle("selected", i === searchSelectedIdx);
        if (i === searchSelectedIdx) el.scrollIntoView({ block: "nearest" });
      });
    }

    document.addEventListener("click", (e) => {
      if (!e.target.closest(".global-search-wrap") && !e.target.closest("#btn-mobile-search")) {
        closeSearch();
      }
      if (!e.target.closest("#term-popover") && !e.target.closest(".glossary-term")) {
        hideTermPopover();
      }
      if (!e.target.closest("#settings-popover") && !e.target.closest("#btn-reader-settings")) {
        document.getElementById("settings-popover").classList.add("hidden");
        document.getElementById("btn-reader-settings").classList.remove("active");
      }
      if (!e.target.closest("#mini-toc-popover") && !e.target.closest("#fab-toc")) {
        document.getElementById("mini-toc-popover").classList.add("hidden");
      }
    });
  }

  // ================= PIANO DRAWER & PUBLIC API =================
  function ensurePiano() {
    if (!pianoInstance) {
      pianoInstance = new window.LaitzLabs.PianoWidget(document.getElementById("piano-mount"));
    }
    return pianoInstance;
  }

  function setPianoOpen(open) {
    ensurePiano();
    document.getElementById("piano-drawer").classList.toggle("open", open);
    document.body.classList.toggle("piano-open", open);
  }

  function showNowPlaying(label) {
    const bar = document.getElementById("now-playing-bar");
    const lbl = document.getElementById("np-label");
    const rateBtn = document.getElementById("np-rate");
    if (!bar) return;
    if (lbl) lbl.textContent = label || "正在播放谱例示范";
    if (rateBtn) rateBtn.textContent = `${state.audioRate}×`;
    bar.classList.remove("hidden");
  }

  function hideNowPlaying() {
    const bar = document.getElementById("now-playing-bar");
    if (bar) bar.classList.add("hidden");
  }

  function stopAllDemos() {
    if (window.MusicAudio) window.MusicAudio.stopAll();
    document.querySelectorAll(".btn-audio-demo.playing, #lightbox-play.playing").forEach((b) => {
      b.classList.remove("playing");
      if (b.dataset.origLabel) b.textContent = b.dataset.origLabel;
    });
    hideNowPlaying();
  }

  window.LaitzApp = {
    get piano() {
      return ensurePiano();
    },
    openPiano() {
      setPianoOpen(true);
    },
    togglePiano() {
      const isOpen = document.getElementById("piano-drawer").classList.contains("open");
      setPianoOpen(!isOpen);
    },
    scrollToQuiz(quizId) {
      scrollToId(quizId.startsWith("mount-") ? quizId : `mount-${quizId}`);
    },
    onPianoInput(midi, isFromMidi, heldSet) {
      if (window.AuralStudio && window.AuralStudio.handleMidiInput) {
        window.AuralStudio.handleMidiInput(midi);
      }
      if (window.ChapterWorkbook && window.ChapterWorkbook.handleMidiInput) {
        window.ChapterWorkbook.handleMidiInput(midi);
      }
      if (window.LaitzWorkbench && window.LaitzWorkbench.handleLiveMidiInput) {
        window.LaitzWorkbench.handleLiveMidiInput(midi, isFromMidi, heldSet);
      }
    },
    recordQuizAnswer(quizId, qIdx, isRight) {
      if (!Array.isArray(state.wrongQuestions)) state.wrongQuestions = [];
      const key = `${quizId}::${qIdx}`;
      const pos = state.wrongQuestions.indexOf(key);
      if (!isRight && pos < 0) {
        state.wrongQuestions.push(key);
        saveState();
      } else if (isRight && pos >= 0) {
        state.wrongQuestions.splice(pos, 1);
        saveState();
      }
    },
    recordQuizScore(quizId, right, total) {
      if (!state.quizScores) state.quizScores = {};
      const prev = state.quizScores[quizId];
      const best = prev ? Math.max(prev.best, right) : right;
      state.quizScores[quizId] = { best, last: right, total };
      saveState();
      const chip = document.getElementById("hero-quiz-chip");
      if (chip) {
        chip.textContent = `🏆 自测 ${best}/${total}`;
        chip.classList.remove("hidden");
      }
      renderSidebar();
      showToast(right === total ? `🏆 满分通过本章自测（${right}/${total}）！` : `自测完成：${right}/${total}（历史最佳 ${best}/${total}）`);
    },
    playDemo(demoId, btnEl) {
      if (btnEl && btnEl.classList.contains("playing")) {
        stopAllDemos();
        return;
      }
      stopAllDemos();
      const demo = BOOK.demos && BOOK.demos[demoId];
      if (btnEl) {
        if (!btnEl.dataset.origLabel) btnEl.dataset.origLabel = btnEl.textContent;
        btnEl.classList.add("playing");
        btnEl.textContent = "⏹ 正在播放…";
      }
      showNowPlaying(demo ? `${demoId} · ${demo.label}` : `谱例 ${demoId}`);
      window.MusicAudio.playDemoById(demoId, () => {
        if (btnEl) {
          btnEl.classList.remove("playing");
          btnEl.textContent = btnEl.dataset.origLabel;
        }
        hideNowPlaying();
      });
    },
  };

  // ================= MIDI MODAL & LIVE STATUS =================
  function setupMidiUI() {
    const modal = document.getElementById("midi-modal");
    const openBtn = document.getElementById("btn-midi-open");
    const closeBtn = document.getElementById("midi-modal-close");
    const bleBtn = document.getElementById("btn-connect-ble");
    const bleDiscBtn = document.getElementById("btn-disconnect-ble");
    const webMidiBtn = document.getElementById("btn-connect-webmidi");
    const statusBox = document.getElementById("midi-status-box");
    const errBox = document.getElementById("midi-error-box");
    const chkSound = document.getElementById("chk-midi-sound");
    const chkAutoPiano = document.getElementById("chk-midi-auto-piano");

    const openModal = () => modal.classList.remove("hidden");
    const closeModal = () => modal.classList.add("hidden");

    openBtn.onclick = openModal;
    closeBtn.onclick = closeModal;
    modal.onclick = (e) => {
      if (e.target === modal) closeModal();
    };

    chkSound.onchange = () => {
      window.MusicAudio.midiLocalSound = chkSound.checked;
    };

    function refreshMidiStatus(st) {
      const parts = [];
      if (st.bleConnected) parts.push(`蓝牙 MIDI：${st.bleName}`);
      if (st.webMidiConnected) parts.push(`系统/USB MIDI：${st.webMidiDevices.join("、")}`);

      if (parts.length > 0) {
        statusBox.textContent = `✓ 已连接 — ${parts.join(" ｜ ")}`;
        statusBox.classList.add("ok");
        openBtn.classList.add("connected");
        openBtn.innerHTML = `📡 <span class="btn-label">MIDI 已连</span>`;
      } else {
        statusBox.textContent = "当前未连接 MIDI 设备";
        statusBox.classList.remove("ok");
        openBtn.classList.remove("connected");
        openBtn.innerHTML = `📡 <span class="btn-label">蓝牙 MIDI</span>`;
      }

      bleDiscBtn.classList.toggle("hidden", !st.bleConnected);

      if (st.lastError) {
        errBox.textContent = st.lastError;
        errBox.classList.remove("hidden");
      } else {
        errBox.classList.add("hidden");
      }
    }

    if (window.MidiEngine) {
      window.MidiEngine.on("status", refreshMidiStatus);
      bleBtn.onclick = async () => {
        const ok = await window.MidiEngine.connectBluetooth();
        if (ok && chkAutoPiano.checked) {
          window.LaitzApp.openPiano();
          closeModal();
        }
      };
      bleDiscBtn.onclick = () => window.MidiEngine.disconnectBluetooth();
      webMidiBtn.onclick = async () => {
        const ok = await window.MidiEngine.connectWebMidi();
        if (ok && window.MidiEngine.status.webMidiConnected && chkAutoPiano.checked) {
          window.LaitzApp.openPiano();
          closeModal();
        }
      };
    }
  }

  // ================= GLOBAL SHORTCUTS =================
  function setupKeyboardShortcuts() {
    document.addEventListener("keydown", (e) => {
      const lbOpen = !document.getElementById("lightbox").classList.contains("hidden");

      // Cmd/Ctrl + K always focuses search
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        const wrap = document.getElementById("global-search-wrap");
        if (isMobileViewport()) wrap.classList.add("mobile-open");
        document.getElementById("global-search").focus();
        return;
      }

      if (e.key === "Escape") {
        hideTermPopover();
        closeLightbox();
        closeNotesDrawer();
        closeWorkbookDrawer();
        closeMobileSidebar();
        document.getElementById("midi-modal").classList.add("hidden");
        document.getElementById("shortcuts-modal").classList.add("hidden");
        document.getElementById("settings-popover").classList.add("hidden");
        document.getElementById("btn-reader-settings").classList.remove("active");
        document.getElementById("mini-toc-popover").classList.add("hidden");
        return;
      }

      // Lightbox keyboard controls
      if (lbOpen) {
        if (e.key === "ArrowLeft" && lightboxIndex > 0) {
          e.preventDefault();
          lightboxIndex--;
          renderLightboxItem();
        } else if (e.key === "ArrowRight" && lightboxIndex < lightboxItems.length - 1) {
          e.preventDefault();
          lightboxIndex++;
          renderLightboxItem();
        } else if (e.key === "+" || e.key === "=") {
          e.preventDefault();
          lightboxZoom = Math.min(2.25, lightboxZoom + 0.25);
          applyLightboxZoom();
        } else if (e.key === "-") {
          e.preventDefault();
          lightboxZoom = Math.max(1, lightboxZoom - 0.25);
          applyLightboxZoom();
        } else if (e.key === "0") {
          e.preventDefault();
          lightboxZoom = 1;
          applyLightboxZoom();
        } else if (e.key === " ") {
          const playBtn = document.getElementById("lightbox-play");
          if (playBtn && !playBtn.classList.contains("hidden")) {
            e.preventDefault();
            playBtn.click();
          }
        }
        return;
      }

      if (isTypingInField(e) || e.metaKey || e.ctrlKey || e.altKey) return;

      if (e.key === "/") {
        e.preventDefault();
        const wrap = document.getElementById("global-search-wrap");
        if (isMobileViewport()) wrap.classList.add("mobile-open");
        document.getElementById("global-search").focus();
      } else if (e.key.toLowerCase() === "s") {
        document.getElementById("btn-sidebar-toggle").click();
      } else if (e.key.toLowerCase() === "p") {
        window.LaitzApp.togglePiano();
      } else if (e.key.toLowerCase() === "e" && state.view === "reader") {
        const wd = document.getElementById("workbook-drawer");
        if (wd && wd.classList.contains("hidden")) openWorkbookDrawer();
        else closeWorkbookDrawer();
      } else if (e.key.toLowerCase() === "n" && state.view === "reader") {
        const d = document.getElementById("notes-drawer");
        if (d.classList.contains("hidden")) openNotesDrawer();
        else closeNotesDrawer();
      } else if (e.key.toLowerCase() === "b" && state.view === "reader") {
        toggleChapterBookmark(state.chapterId);
      } else if (e.key.toLowerCase() === "t") {
        const order = ["light", "sepia", "dark"];
        const labels = { light: "☀ 象牙纸主题", sepia: "📜 暖羊皮护眼主题", dark: "🌙 夜间深色主题" };
        state.theme = order[(order.indexOf(state.theme) + 1) % order.length];
        saveState();
        applyPreferences();
        showToast(`已切换至 ${labels[state.theme]}`);
      } else if (e.key === "[" && state.view === "reader") {
        const idx = BOOK.chapters.findIndex((c) => c.id === state.chapterId);
        if (idx > 0) {
          openChapter(BOOK.chapters[idx - 1].id);
          window.scrollTo({ top: 0, behavior: "smooth" });
        }
      } else if (e.key === "]" && state.view === "reader") {
        const idx = BOOK.chapters.findIndex((c) => c.id === state.chapterId);
        if (idx >= 0 && idx < BOOK.chapters.length - 1) {
          openChapter(BOOK.chapters[idx + 1].id);
          window.scrollTo({ top: 0, behavior: "smooth" });
        }
      } else if (e.key === "?") {
        document.getElementById("shortcuts-modal").classList.toggle("hidden");
      }
    });
  }

  // ================= TEXT-SELECTION HIGHLIGHT & EXCERPT TOOLBAR =================
  function setupTextSelectionTools() {
    const bar = document.getElementById("selection-toolbar");
    const btnHl = document.getElementById("btn-sel-highlight");
    const btnEx = document.getElementById("btn-sel-excerpt");
    const btnGl = document.getElementById("btn-sel-glossary");
    let lastSel = null;

    function hideBar() {
      bar.classList.add("hidden");
      lastSel = null;
    }

    document.addEventListener("mouseup", () => {
      setTimeout(() => {
        if (state.view !== "reader") return hideBar();
        const sel = window.getSelection();
        if (!sel || sel.isCollapsed || !sel.rangeCount) return hideBar();
        const text = sel.toString().trim();
        if (text.length < 2 || text.length > 260) return hideBar();
        const range = sel.getRangeAt(0);
        const container = range.commonAncestorContainer;
        const el = container.nodeType === 1 ? container : container.parentElement;
        const sec = el && el.closest("#reader-article .reader-section");
        if (!sec) return hideBar();

        const rect = range.getBoundingClientRect();
        if (!rect || (rect.width === 0 && rect.height === 0)) return hideBar();

        lastSel = { text, secId: sec.id };
        bar.classList.remove("hidden");
        const barW = bar.offsetWidth || 250;
        const left = Math.max(12, Math.min(rect.left + rect.width / 2 - barW / 2, window.innerWidth - barW - 12));
        const top = Math.max(66, rect.top - 44);
        bar.style.left = `${left}px`;
        bar.style.top = `${top}px`;
      }, 15);
    });

    document.addEventListener("mousedown", (e) => {
      if (!e.target.closest("#selection-toolbar")) hideBar();
    });

    btnHl.onclick = () => {
      if (!lastSel) return;
      const chId = state.chapterId;
      if (!state.highlights) state.highlights = {};
      if (!Array.isArray(state.highlights[chId])) state.highlights[chId] = [];
      const hl = { id: `hl_${Date.now()}`, secId: lastSel.secId, text: lastSel.text };
      state.highlights[chId].push(hl);
      saveState();
      applyChapterHighlights(chId);
      window.getSelection().removeAllRanges();
      hideBar();
      showToast("🖍 已添加荧光高亮（点击高亮文字可随时取消）");
    };

    btnEx.onclick = () => {
      if (!lastSel) return;
      const chId = state.chapterId;
      if (!state.notes) state.notes = {};
      const prev = (state.notes[chId] || "").trim();
      const quote = `> 「${lastSel.text}」`;
      state.notes[chId] = prev ? `${prev}\n\n${quote}` : quote;
      saveState();
      syncNotesDrawerToChapter();
      renderSidebar();
      window.getSelection().removeAllRanges();
      hideBar();
      openNotesDrawer();
      showToast("📝 已摘录至本章学习笔记");
    };

    btnGl.onclick = () => {
      if (!lastSel) return;
      const q = lastSel.text.slice(0, 24);
      window.getSelection().removeAllRanges();
      hideBar();
      switchView("glossary");
      document.getElementById("glossary-filter-input").value = q;
      glossaryActiveCat = "全部";
      glossaryActiveLetter = "全部";
      glossaryMode = "grid";
      renderGlossaryView();
    };
  }

  // ================= BOOTSTRAP =================
  function init() {
    applyPreferences();
    setupSettingsPopover();
    setupSearch();
    setupTextSelectionTools();
    setupMidiUI();
    setupKeyboardShortcuts();

    // Top view tabs
    document.querySelectorAll(".top-tab").forEach((btn) => {
      btn.onclick = () => switchView(btn.dataset.view);
    });
    document.getElementById("brand-home").onclick = () => {
      switchView("reader", true);
      openChapter("front");
    };

    // Sidebar toggle (desktop collapse vs mobile drawer)
    document.getElementById("btn-sidebar-toggle").onclick = () => {
      const sb = document.getElementById("sidebar");
      const bd = document.getElementById("sidebar-backdrop");
      if (isMobileViewport()) {
        const open = !sb.classList.contains("mobile-open");
        sb.classList.toggle("mobile-open", open);
        bd.classList.toggle("hidden", !open);
      } else {
        if (state.focusMode) {
          state.focusMode = false;
          saveState();
          applyPreferences();
          sb.classList.remove("collapsed");
        } else {
          sb.classList.toggle("collapsed");
        }
      }
    };
    document.getElementById("sidebar-backdrop").onclick = closeMobileSidebar;

    // Sidebar mode tabs & quick filter
    document.querySelectorAll(".sb-tab").forEach((t) => {
      t.onclick = () => {
        sidebarMode = t.dataset.sb;
        renderSidebar();
      };
    });
    document.getElementById("sidebar-filter").addEventListener("input", (e) => {
      sidebarFilterQuery = e.target.value;
      renderSidebar();
    });

    // Piano drawer controls
    document.getElementById("btn-piano-toggle").onclick = () => window.LaitzApp.togglePiano();
    document.getElementById("btn-piano-close").onclick = () => setPianoOpen(false);

    // Popover & Glossary link
    document.getElementById("popover-close").onclick = hideTermPopover;
    document.getElementById("popover-open-gloss").onclick = () => {
      if (!currentPopoverEntry) return;
      const zh = currentPopoverEntry.term_zh;
      hideTermPopover();
      switchView("glossary");
      document.getElementById("glossary-filter-input").value = zh;
      glossaryActiveCat = "全部";
      glossaryActiveLetter = "全部";
      renderGlossaryView();
    };

    // Lightbox controls
    document.getElementById("lightbox-close").onclick = closeLightbox;
    document.getElementById("lightbox-prev").onclick = () => {
      if (lightboxIndex > 0) {
        lightboxIndex--;
        renderLightboxItem();
      }
    };
    document.getElementById("lightbox-next").onclick = () => {
      if (lightboxIndex < lightboxItems.length - 1) {
        lightboxIndex++;
        renderLightboxItem();
      }
    };
    document.getElementById("lightbox-zoom-in").onclick = () => {
      lightboxZoom = Math.min(2.25, lightboxZoom + 0.25);
      applyLightboxZoom();
    };
    document.getElementById("lightbox-zoom-out").onclick = () => {
      lightboxZoom = Math.max(1, lightboxZoom - 0.25);
      applyLightboxZoom();
    };
    document.getElementById("lightbox-zoom-reset").onclick = () => {
      lightboxZoom = 1;
      applyLightboxZoom();
    };
    document.getElementById("lightbox-img").onclick = () => {
      lightboxZoom = lightboxZoom > 1 ? 1 : 1.6;
      applyLightboxZoom();
    };
    document.getElementById("lightbox").onclick = (e) => {
      if (e.target.id === "lightbox" || e.target.id === "lightbox-stage") closeLightbox();
    };

    // Floating tools (Workbook, Notes, Mini-TOC, Back to Top)
    document.getElementById("fab-workbook").onclick = () => {
      const wd = document.getElementById("workbook-drawer");
      if (wd.classList.contains("hidden")) openWorkbookDrawer();
      else closeWorkbookDrawer();
    };
    document.getElementById("btn-workbook-close").onclick = closeWorkbookDrawer;
    document.getElementById("btn-workbook-jump-full").onclick = () => {
      closeWorkbookDrawer();
      scrollToId(`mount-workbook-${state.chapterId}`);
    };
    document.getElementById("fab-notes").onclick = () => {
      const d = document.getElementById("notes-drawer");
      if (d.classList.contains("hidden")) openNotesDrawer();
      else closeNotesDrawer();
    };
    document.getElementById("fab-toc").onclick = (e) => {
      e.stopPropagation();
      document.getElementById("mini-toc-popover").classList.toggle("hidden");
    };
    document.getElementById("btn-mini-toc-close").onclick = () => {
      document.getElementById("mini-toc-popover").classList.add("hidden");
    };
    document.getElementById("fab-top").onclick = () => {
      window.scrollTo({ top: 0, behavior: "smooth" });
    };

    // Notes drawer auto-save & export
    document.getElementById("btn-notes-close").onclick = closeNotesDrawer;
    document.getElementById("btn-export-notes").onclick = exportAllNotesMarkdown;
    document.getElementById("notes-textarea").addEventListener("input", (e) => {
      const val = e.target.value;
      const hint = document.getElementById("notes-save-hint");
      hint.textContent = "保存中…";
      clearTimeout(noteSaveTimer);
      noteSaveTimer = setTimeout(() => {
        if (!state.notes) state.notes = {};
        state.notes[state.chapterId] = val;
        saveState();
        hint.textContent = "✓ 已自动保存至本地";
        syncNotesDrawerToChapter();
        renderSidebar();
      }, 280);
    });

    // Shortcuts modal
    document.getElementById("shortcuts-modal-close").onclick = () => {
      document.getElementById("shortcuts-modal").classList.add("hidden");
    };
    document.getElementById("shortcuts-modal").onclick = (e) => {
      if (e.target.id === "shortcuts-modal") {
        document.getElementById("shortcuts-modal").classList.add("hidden");
      }
    };

    // Glossary filter, mode toggle & clear
    document.getElementById("glossary-filter-input").addEventListener("input", renderGlossaryView);
    document.querySelectorAll("#glossary-mode-seg .seg-btn").forEach((b) => {
      b.onclick = () => {
        glossaryMode = b.dataset.gmode;
        renderGlossaryView();
      };
    });
    document.getElementById("btn-glossary-clear").onclick = () => {
      document.getElementById("glossary-filter-input").value = "";
      glossaryActiveCat = "全部";
      glossaryActiveLetter = "全部";
      renderGlossaryView();
    };

    // Floating Now-Playing Audio Mini-Bar controls
    document.getElementById("np-stop").onclick = stopAllDemos;
    document.getElementById("np-rate").onclick = () => {
      const rates = [0.75, 1, 1.25];
      const next = rates[(rates.indexOf(Number(state.audioRate)) + 1) % rates.length];
      state.audioRate = next;
      saveState();
      applyPreferences();
      document.getElementById("np-rate").textContent = `${next}×`;
      showToast(`下次播放倍速：${next}×`);
    };

    // URL Hash deep-link helper (#ch27 or #ch14/sec-id)
    function openFromHash() {
      const rawHash = (window.location.hash || "").replace(/^#/, "");
      if (!rawHash) return false;
      const [hCh, hSec] = rawHash.split("/");
      if (BOOK.chapters.some((c) => c.id === hCh)) {
        state.view = "reader";
        switchView("reader", true);
        openChapter(hCh, hSec || null);
        return true;
      }
      return false;
    }
    window.addEventListener("hashchange", () => {
      openFromHash();
    });

    // Scroll listener (rAF throttled)
    let scrollTicking = false;
    window.addEventListener(
      "scroll",
      () => {
        if (!scrollTicking) {
          scrollTicking = true;
          requestAnimationFrame(() => {
            updateReadingProgressAndSpy();
            scrollTicking = false;
          });
        }
      },
      { passive: true }
    );

    if (!openFromHash()) {
      openChapter(state.chapterId);
      if (state.view !== "reader") switchView(state.view);
    }

    // Register PWA Service Worker for offline practice-room caching (HTTPS / localhost)
    if ("serviceWorker" in navigator && (window.location.protocol === "https:" || window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1")) {
      navigator.serviceWorker.register("./sw.js").catch(() => {});
    }
  }

  document.addEventListener("DOMContentLoaded", init);
})();
