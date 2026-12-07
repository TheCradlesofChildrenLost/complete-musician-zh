/**
 * Zero-Dependency Standard MIDI File (.mid, Format 1) & MusicXML 3.1 (.musicxml) Exporter
 * Lets conservatory students export their SATB, Figured Bass, and Species Counterpoint exercises
 * directly into MuseScore, Sibelius, Dorico, Finale, or Logic Pro.
 */
(function () {
  const SHARP_STEPS = [
    ["C", 0], ["C", 1], ["D", 0], ["D", 1], ["E", 0], ["F", 0],
    ["F", 1], ["G", 0], ["G", 1], ["A", 0], ["A", 1], ["B", 0],
  ];
  const FLAT_STEPS = [
    ["C", 0], ["D", -1], ["D", 0], ["E", -1], ["E", 0], ["F", 0],
    ["G", -1], ["G", 0], ["A", -1], ["A", 0], ["B", -1], ["B", 0],
  ];

  function encodeVLQ(val) {
    let v = Math.max(0, Math.floor(val));
    const bytes = [v & 0x7f];
    v >>= 7;
    while (v > 0) {
      bytes.unshift((v & 0x7f) | 0x80);
      v >>= 7;
    }
    return bytes;
  }

  function uint16BE(v) {
    return [(v >> 8) & 0xff, v & 0xff];
  }

  function uint32BE(v) {
    return [(v >> 24) & 0xff, (v >> 16) & 0xff, (v >> 8) & 0xff, v & 0xff];
  }

  function strBytes(s) {
    const out = [];
    for (let i = 0; i < s.length; i++) out.push(s.charCodeAt(i) & 0x7f);
    return out;
  }

  /**
   * Build a valid binary SMF Format 1 MIDI file from voice tracks.
   * @param {Array<{name: string, notes: Array<{midi: number|null, startBeat: number, durBeats: number}>}>} tracks
   * @param {number} bpm
   * @returns {Uint8Array}
   */
  function buildMidiBytes(tracks, bpm = 84) {
    const tpq = 480;
    const tempoUs = Math.round(60000000 / Math.max(30, bpm));
    const chunks = [];

    // Header MThd (Format 1, N+1 tracks including tempo track)
    const numTracks = tracks.length + 1;
    chunks.push(
      ...strBytes("MThd"),
      ...uint32BE(6),
      ...uint16BE(1),
      ...uint16BE(numTracks),
      ...uint16BE(tpq)
    );

    // Track 0: Tempo & Time Signature (4/4)
    const metaEv = [
      0x00, 0xff, 0x58, 0x04, 0x04, 0x02, 0x18, 0x08, // 4/4
      0x00, 0xff, 0x51, 0x03, (tempoUs >> 16) & 0xff, (tempoUs >> 8) & 0xff, tempoUs & 0xff,
      0x00, 0xff, 0x2f, 0x00, // End of track
    ];
    chunks.push(...strBytes("MTrk"), ...uint32BE(metaEv.length), ...metaEv);

    // Voice tracks
    tracks.forEach((tr, chIdx) => {
      const ch = chIdx % 16;
      const evs = [];
      for (const n of tr.notes) {
        if (n.midi === null || n.midi === undefined) continue;
        const startTick = Math.round(n.startBeat * tpq);
        const endTick = Math.max(startTick + 60, Math.round((n.startBeat + n.durBeats) * tpq) - 10);
        evs.push({ tick: startTick, bytes: [0x90 | ch, n.midi & 0x7f, 84] });
        evs.push({ tick: endTick, bytes: [0x80 | ch, n.midi & 0x7f, 0] });
      }
      evs.sort((a, b) => a.tick - b.tick || a.bytes[0] - b.bytes[0]);

      const tBytes = [];
      // Track Name meta event
      const nameAscii = (tr.name || `Voice ${chIdx + 1}`).replace(/[^\x20-\x7e]/g, "");
      if (nameAscii) {
        tBytes.push(0x00, 0xff, 0x03, nameAscii.length, ...strBytes(nameAscii));
      }
      // Acoustic Grand Piano program change (0)
      tBytes.push(0x00, 0xc0 | ch, 0x00);

      let prevTick = 0;
      for (const e of evs) {
        const delta = Math.max(0, e.tick - prevTick);
        tBytes.push(...encodeVLQ(delta), ...e.bytes);
        prevTick = e.tick;
      }
      tBytes.push(0x00, 0xff, 0x2f, 0x00);
      chunks.push(...strBytes("MTrk"), ...uint32BE(tBytes.length), ...tBytes);
    });

    return new Uint8Array(chunks);
  }

  /**
   * Build valid MusicXML 3.1 (score-partwise) for SATB or 2-voice Counterpoint.
   * Each measure in `measures` contains voice arrays of `{ midi: number|null, beats: number }`.
   */
  function buildMusicXML({ title = "Complete Musician Exercise", preferFlat = false, parts }) {
    const divisions = 2; // 1 beat (quarter) = 2 divisions; whole=8, half=4, quarter=2
    const stepTbl = preferFlat ? FLAT_STEPS : SHARP_STEPS;

    function durType(beats) {
      if (beats >= 4) return "whole";
      if (beats >= 2) return "half";
      if (beats >= 1) return "quarter";
      return "eighth";
    }

    function noteXml(item, voiceNum, stemDir) {
      const dur = Math.max(1, Math.round(item.beats * divisions));
      const typ = durType(item.beats);
      if (item.midi === null || item.midi === undefined) {
        return `        <note><rest/><duration>${dur}</duration><voice>${voiceNum}</voice><type>${typ}</type></note>`;
      }
      const oct = Math.floor(item.midi / 12) - 1;
      const pc = ((item.midi % 12) + 12) % 12;
      const [step, alter] = stepTbl[pc];
      const alterXml = alter !== 0 ? `<alter>${alter}</alter>` : "";
      const stemXml = stemDir ? `<stem>${stemDir}</stem>` : "";
      return `        <note><pitch><step>${step}</step>${alterXml}<octave>${oct}</octave></pitch><duration>${dur}</duration><voice>${voiceNum}</voice><type>${typ}</type>${stemXml}</note>`;
    }

    const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    const partList = parts
      .map((p, idx) => `    <score-part id="P${idx + 1}"><part-name>${esc(p.name)}</part-name></score-part>`)
      .join("\n");

    const partsXml = parts
      .map((p, pIdx) => {
        const clefSign = p.clef === "F" ? "F" : "G";
        const clefLine = p.clef === "F" ? "4" : "2";
        const mXml = p.measures
          .map((mVoices, mIdx) => {
            const attr =
              mIdx === 0
                ? `      <attributes><divisions>${divisions}</divisions><key><fifths>0</fifths></key><time><beats>4</beats><beat-type>4</beat-type></time><clef><sign>${clefSign}</sign><line>${clefLine}</line></clef></attributes>\n`
                : "";
            const voicesXml = mVoices
              .map((vNotes, vIdx) => {
                const backup = vIdx > 0 ? `      <backup><duration>${4 * divisions}</duration></backup>\n` : "";
                const stem = mVoices.length > 1 ? (vIdx === 0 ? "up" : "down") : "";
                return backup + vNotes.map((n) => noteXml(n, vIdx + 1, stem)).join("\n");
              })
              .join("\n");
            return `    <measure number="${mIdx + 1}">\n${attr}${voicesXml}\n    </measure>`;
          })
          .join("\n");
        return `  <part id="P${pIdx + 1}">\n${mXml}\n  </part>`;
      })
      .join("\n");

    return `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE score-partwise PUBLIC "-//Recordare//DTD MusicXML 3.1 Partwise//EN" "http://www.musicxml.org/dtds/partwise.dtd">
<score-partwise version="3.1">
  <work><work-title>${esc(title)}</work-title></work>
  <identification><encoding><software>The Complete Musician 5e Interactive ZH</software></encoding></identification>
  <part-list>
${partList}
  </part-list>
${partsXml}
</score-partwise>
`;
  }

  function triggerDownload(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function exportSATBMidi(chords, filename = "SATB_和声作业.mid", bpm = 80) {
    const names = ["Soprano", "Alto", "Tenor", "Bass"];
    const tracks = names.map((name, vi) => ({
      name,
      notes: chords.map((ch, ci) => ({ midi: ch[vi], startBeat: ci * 2, durBeats: 2 })),
    }));
    const bytes = buildMidiBytes(tracks, bpm);
    triggerDownload(new Blob([bytes], { type: "audio/midi" }), filename);
  }

  function exportSATBMusicXML(chords, title = "SATB 四部和声作业", preferFlat = false, filename = "SATB_和声作业.musicxml") {
    // Pair chords 2 per 4/4 measure (half notes)
    const trebleMeasures = [];
    const bassMeasures = [];
    for (let i = 0; i < chords.length; i += 2) {
      const c1 = chords[i];
      const c2 = chords[i + 1];
      const beats = c2 ? 2 : 4;
      trebleMeasures.push([
        c2 ? [{ midi: c1[0], beats }, { midi: c2[0], beats }] : [{ midi: c1[0], beats }],
        c2 ? [{ midi: c1[1], beats }, { midi: c2[1], beats }] : [{ midi: c1[1], beats }],
      ]);
      bassMeasures.push([
        c2 ? [{ midi: c1[2], beats }, { midi: c2[2], beats }] : [{ midi: c1[2], beats }],
        c2 ? [{ midi: c1[3], beats }, { midi: c2[3], beats }] : [{ midi: c1[3], beats }],
      ]);
    }
    const xml = buildMusicXML({
      title,
      preferFlat,
      parts: [
        { name: "Soprano & Alto", clef: "G", measures: trebleMeasures },
        { name: "Tenor & Bass", clef: "F", measures: bassMeasures },
      ],
    });
    triggerDownload(new Blob([xml], { type: "application/vnd.recordare.musicxml+xml;charset=utf-8" }), filename);
  }

  function exportCounterpointMidi(cf, cp, species, filename = "严格对位作业.mid") {
    const cfNotes = cf.map((m, i) => ({ midi: m, startBeat: i * 4, durBeats: 4 }));
    const cpNotes = [];
    cf.forEach((_, i) => {
      if (species === "sp1") {
        cpNotes.push({ midi: cp[i], startBeat: i * 4, durBeats: 4 });
      } else {
        const bar = cp[i];
        if (bar.length === 1) {
          cpNotes.push({ midi: bar[0], startBeat: i * 4, durBeats: 4 });
        } else {
          if (bar[0] !== null) cpNotes.push({ midi: bar[0], startBeat: i * 4, durBeats: 2 });
          cpNotes.push({ midi: bar[1], startBeat: i * 4 + 2, durBeats: 2 });
        }
      }
    });
    const bytes = buildMidiBytes(
      [
        { name: "Counterpoint", notes: cpNotes },
        { name: "Cantus Firmus", notes: cfNotes },
      ],
      96
    );
    triggerDownload(new Blob([bytes], { type: "audio/midi" }), filename);
  }

  function exportCounterpointMusicXML(cf, cp, species, title = "严格对位作业", filename = "严格对位作业.musicxml") {
    const cpMeasures = cf.map((_, i) => {
      if (species === "sp1") return [[{ midi: cp[i], beats: 4 }]];
      const bar = cp[i];
      if (bar.length === 1) return [[{ midi: bar[0], beats: 4 }]];
      return [[{ midi: bar[0], beats: 2 }, { midi: bar[1], beats: 2 }]];
    });
    const cfMeasures = cf.map((m) => [[{ midi: m, beats: 4 }]]);
    const xml = buildMusicXML({
      title,
      preferFlat: false,
      parts: [
        { name: "Counterpoint", clef: "G", measures: cpMeasures },
        { name: "Cantus Firmus", clef: "G", measures: cfMeasures },
      ],
    });
    triggerDownload(new Blob([xml], { type: "application/vnd.recordare.musicxml+xml;charset=utf-8" }), filename);
  }

  window.ScoreExport = {
    buildMidiBytes,
    buildMusicXML,
    exportSATBMidi,
    exportSATBMusicXML,
    exportCounterpointMidi,
    exportCounterpointMusicXML,
  };
})();
