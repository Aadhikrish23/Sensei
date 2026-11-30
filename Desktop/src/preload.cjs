// The only things the page can ask the computer to do. Code typed into the
// practice sandbox runs in frames that never see this.
const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("senseiDesktop", {
  // A 16-bit WAV of one sentence.
  speak: (text, voice, speed) => ipcRenderer.invoke("voice:speak", { text, voice, speed }),
  // Called with a percentage while the voice downloads, the first time only.
  onVoiceDownload: (listener) => {
    const receive = (_event, percent) => listener(percent);
    ipcRenderer.on("voice:download", receive);
    return () => ipcRenderer.removeListener("voice:download", receive);
  },
});
