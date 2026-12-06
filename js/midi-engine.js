/**
 * Dual-Mode Bluetooth MIDI (Web Bluetooth BLE-MIDI 1.0) & Web MIDI API Engine
 * Includes real-time interval/chord recognition and Practice Room MIDI Drills.
 */
(function () {
  const BLE_MIDI_SERVICE_UUID = "03b80e5a-ede8-4b33-a751-6ce34ec4c700";
  const BLE_MIDI_CHAR_UUID = "7772e5db-3868-4112-a1a9-f2669d106bf3";

  const PC_NAMES = ["C", "C♯/D♭", "D", "D♯/E♭", "E", "F", "F♯/G♭", "G", "G♯/A♭", "A", "A♯/B♭", "B"];
  const INTERVAL_NAMES = [
    "纯一度（P1）", "小二度（m2）", "大二度（M2）", "小三度（m3）",
    "大三度（M3）", "纯四度（P4）", "三全音（A4/d5）", "纯五度（P5）",
    "小六度（m6）", "大六度（M6）", "小七度（m7）", "大七度（M7）", "纯八度（P8）"
  ];

  const CHORD_PATTERNS = [
    { ints: "0,4,7", name: "大三和弦（原位）" },
    { ints: "0,3,8", name: "大三和弦（第一转位 · 六和弦）", rootOffset: 8 },
    { ints: "0,5,9", name: "大三和弦（第二转位 · 四六和弦）", rootOffset: 5 },
    { ints: "0,3,7", name: "小三和弦（原位）" },
    { ints: "0,4,9", name: "小三和弦（第一转位 · 六和弦）", rootOffset: 9 },
    { ints: "0,5,8", name: "小三和弦（第二转位 · 四六和弦）", rootOffset: 5 },
    { ints: "0,3,6", name: "减三和弦（原位）" },
    { ints: "0,3,9", name: "减三和弦（第一转位 · vii°6）", rootOffset: 9 },
    { ints: "0,4,8", name: "增三和弦（对称结构）" },
    { ints: "0,4,7,10", name: "大小七和弦 / 属七和弦（V7）" },
    { ints: "0,4,7,11", name: "大七和弦（MM7）" },
    { ints: "0,3,7,10", name: "小七和弦（mm7）" },
    { ints: "0,3,6,10", name: "半减七和弦（ø7）" },
    { ints: "0,3,6,9", name: "减七和弦（°7）" },
  ];

  class MidiEngine {
    constructor() {
      this.bleDevice = null;
      this.bleServer = null;
      this.bleChar = null;
      this.midiAccess = null;
      this.webMidiInputs = [];
      this.heldNotes = new Set(); // Currently physically pressed MIDI note numbers
      this.listeners = {
        noteOn: [],
        noteOff: [],
        status: [],
        analysis: [],
      };
      this.status = {
        bleConnected: false,
        bleName: "",
        webMidiConnected: false,
        webMidiDevices: [],
        lastError: "",
      };
    }

    on(evt, fn) {
      if (this.listeners[evt]) this.listeners[evt].push(fn);
    }

    emit(evt, payload) {
      (this.listeners[evt] || []).forEach((fn) => {
        try {
          fn(payload);
        } catch (e) {
          console.error("MIDI listener error:", e);
        }
      });
    }

    isSecureForBluetooth() {
      return window.isSecureContext && !!navigator.bluetooth;
    }

    // =========================================================================
    // 1. DIRECT WEB BLUETOOTH (BLE-MIDI 1.0)
    // =========================================================================
    async connectBluetooth() {
      this.status.lastError = "";
      if (!window.isSecureContext) {
        this.status.lastError =
          "当前为本地 file:// 打开模式，浏览器出于安全限制已屏蔽蓝牙 API。请双击网页目录中的「启动本地服务.command」（通过 http://localhost:8765 打开），即可一键连接蓝牙 MIDI！";
        this.emit("status", this.status);
        return false;
      }
      if (!navigator.bluetooth) {
        this.status.lastError =
          "当前浏览器不支持 Web Bluetooth API（请使用桌面版 Chrome 或 Edge，或通过 macOS「音频 MIDI 设置」配对后点击下方“连接系统/USB MIDI”）。";
        this.emit("status", this.status);
        return false;
      }

      try {
        const device = await navigator.bluetooth.requestDevice({
          filters: [{ services: [BLE_MIDI_SERVICE_UUID] }],
        });
        this.bleDevice = device;
        device.addEventListener("gattserverdisconnected", () => {
          this.status.bleConnected = false;
          this.status.bleName = "";
          this.heldNotes.clear();
          this.emit("status", this.status);
        });

        const server = await device.gatt.connect();
        this.bleServer = server;
        const service = await server.getPrimaryService(BLE_MIDI_SERVICE_UUID);
        const characteristic = await service.getCharacteristic(BLE_MIDI_CHAR_UUID);
        this.bleChar = characteristic;

        await characteristic.startNotifications();
        characteristic.addEventListener("characteristicvaluechanged", (e) => {
          this._parseBleMidiPacket(e.target.value);
        });

        this.status.bleConnected = true;
        this.status.bleName = device.name || "蓝牙 MIDI 设备";
        this.status.lastError = "";
        this.emit("status", this.status);
        return true;
      } catch (err) {
        if (err && err.name === "NotFoundError") {
          this.status.lastError = "已取消蓝牙设备选择。请确认电钢/键盘已开启蓝牙 MIDI 广播。";
        } else {
          this.status.lastError = `蓝牙连接失败：${err ? err.message : err}`;
        }
        this.emit("status", this.status);
        return false;
      }
    }

    disconnectBluetooth() {
      if (this.bleDevice && this.bleDevice.gatt && this.bleDevice.gatt.connected) {
        this.bleDevice.gatt.disconnect();
      }
      this.status.bleConnected = false;
      this.status.bleName = "";
      this.emit("status", this.status);
    }

    /**
     * Full MMA BLE-MIDI 1.0 packet decoder:
     * Format: [Header (1xxxxxxx)] [TimestampLow (1xxxxxxx)] [Status (1xxxxxxx)] [Data1] [Data2] ...
     * Supports running status and multiple MIDI messages per BLE notification.
     */
    _parseBleMidiPacket(dataView) {
      const len = dataView.byteLength;
      if (len < 3) return;

      let i = 1; // Skip byte 0 (BLE-MIDI header)
      let runningStatus = 0;

      while (i < len) {
        const b = dataView.getUint8(i);

        // Skip timestamp byte (MSB = 1) before status or running-status data
        if ((b & 0x80) !== 0) {
          i++;
          if (i >= len) break;
          const next = dataView.getUint8(i);
          if ((next & 0x80) !== 0) {
            // New MIDI status byte
            if (next === 0xf0) {
              // SysEx: skip until 0xf7
              while (i < len && dataView.getUint8(i) !== 0xf7) i++;
              i++;
              continue;
            }
            if (next >= 0xf8) {
              // System Real-Time (1 byte)
              i++;
              continue;
            }
            runningStatus = next;
            i++;
          }
          // Else: next is data byte using runningStatus
        }

        const msgType = runningStatus & 0xf0;
        if (msgType === 0x80 || msgType === 0x90 || msgType === 0xa0 || msgType === 0xb0 || msgType === 0xe0) {
          if (i + 1 >= len) break;
          const d1 = dataView.getUint8(i);
          const d2 = dataView.getUint8(i + 1);
          i += 2;
          this._handleMidiMessage(runningStatus, d1, d2);
        } else if (msgType === 0xc0 || msgType === 0xd0) {
          if (i >= len) break;
          i += 1;
        } else {
          i++;
        }
      }
    }

    // =========================================================================
    // 2. SYSTEM / USB / MACOS AUDIO-MIDI-SETUP BRIDGE (Web MIDI API)
    // =========================================================================
    async connectWebMidi() {
      this.status.lastError = "";
      if (!navigator.requestMIDIAccess) {
        this.status.lastError =
          "当前浏览器不支持 Web MIDI API（建议使用 Chrome / Edge；Safari 暂不支持 Web MIDI）。";
        this.emit("status", this.status);
        return false;
      }

      try {
        const access = await navigator.requestMIDIAccess({ sysex: false });
        this.midiAccess = access;
        this._bindWebMidiInputs();
        access.onstatechange = () => this._bindWebMidiInputs();
        return true;
      } catch (err) {
        this.status.lastError = `系统 MIDI 访问被拒绝或不可用：${err ? err.message : err}`;
        this.emit("status", this.status);
        return false;
      }
    }

    _bindWebMidiInputs() {
      if (!this.midiAccess) return;
      const names = [];
      this.webMidiInputs = [];
      for (const input of this.midiAccess.inputs.values()) {
        if (input.state === "connected") {
          names.push(input.name || "MIDI 输入设备");
          this.webMidiInputs.push(input);
          input.onmidimessage = (e) => {
            const [st, d1 = 0, d2 = 0] = e.data;
            this._handleMidiMessage(st, d1, d2);
          };
        }
      }
      this.status.webMidiConnected = names.length > 0;
      this.status.webMidiDevices = names;
      if (names.length === 0) {
        this.status.lastError =
          "未检测到已连接的系统 MIDI 设备。请先连接 USB MIDI 线，或在 macOS「音频 MIDI 设置 → 窗口 → 显示 MIDI 工作室 → 蓝牙」中配对蓝牙电钢，再点击刷新。";
      } else {
        this.status.lastError = "";
      }
      this.emit("status", this.status);
    }

    // =========================================================================
    // 3. UNIFIED MIDI DISPATCH + LIVE INTERVAL & CHORD RECOGNIZER
    // =========================================================================
    _handleMidiMessage(statusByte, d1, d2) {
      const cmd = statusByte & 0xf0;
      if (cmd === 0x90 && d2 > 0) {
        // Note On
        this.heldNotes.add(d1);
        window.MusicAudio.noteOn(d1, d2);
        this.emit("noteOn", { midi: d1, velocity: d2, held: Array.from(this.heldNotes).sort((a, b) => a - b) });
        this._emitLiveAnalysis();
      } else if (cmd === 0x80 || (cmd === 0x90 && d2 === 0)) {
        // Note Off
        this.heldNotes.delete(d1);
        window.MusicAudio.noteOff(d1);
        this.emit("noteOff", { midi: d1, held: Array.from(this.heldNotes).sort((a, b) => a - b) });
        this._emitLiveAnalysis();
      } else if (cmd === 0xb0 && d1 === 64) {
        // Sustain pedal (CC 64)
        window.MusicAudio.setSustain(d2 >= 64);
      }
    }

    _emitLiveAnalysis() {
      const notes = Array.from(this.heldNotes).sort((a, b) => a - b);
      if (notes.length === 0) {
        this.emit("analysis", null);
        return;
      }
      const names = notes.map((m) => window.MusicAudio.midiToName(m));
      let desc = "";

      if (notes.length === 1) {
        const m = notes[0];
        const freq = window.MusicAudio.midiToFreq(m).toFixed(1);
        desc = `单音：<strong>${PC_NAMES[m % 12]}<sup>${Math.floor(m / 12) - 1}</sup></strong>（${freq} Hz · 音级类 ${m % 12}）`;
      } else if (notes.length === 2) {
        const diff = notes[1] - notes[0];
        const simple = diff <= 12 ? INTERVAL_NAMES[diff] : `复音程（${diff} 半音，相当于八度 + ${INTERVAL_NAMES[diff % 12]}）`;
        desc = `和声音程：<strong>${names[0]} – ${names[1]}</strong> → <span class="midi-tag">${simple}</span>`;
      } else {
        // Recognize unique pitch classes relative to lowest bass note
        const bass = notes[0];
        const pcs = Array.from(new Set(notes.map((m) => ((m - bass) % 12 + 12) % 12))).sort((a, b) => a - b);
        const key = pcs.join(",");
        const match = CHORD_PATTERNS.find((p) => p.ints === key);
        if (match) {
          const rootPc = (bass + (match.rootOffset || 0)) % 12;
          desc = `和弦识别：<strong>${PC_NAMES[rootPc]} ${match.name}</strong>（${names.join(" - ")}）`;
        } else {
          desc = `多音组合（${notes.length} 音）：<strong>${names.join(" - ")}</strong>`;
        }
      }
      this.emit("analysis", { notes, names, html: desc });
    }
  }

  window.MidiEngine = new MidiEngine();
})();
