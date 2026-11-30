// The only things the page can ask the computer to do. Code typed into the
// practice sandbox runs in frames that never see this.
const { contextBridge, ipcRenderer } = require("electron");

// Percentages while a model downloads, the first time only.
const progress = (channel) => (listener) => {
  const receive = (_event, percent) => listener(percent);
  ipcRenderer.on(channel, receive);
  return () => ipcRenderer.removeListener(channel, receive);
};

contextBridge.exposeInMainWorld("senseiDesktop", {
  // A 16-bit WAV of one sentence.
  speak: (text, voice, speed) => ipcRenderer.invoke("voice:speak", { text, voice, speed }),
  onVoiceDownload: progress("voice:download"),
  // The words in up to 30 seconds of 16 kHz speech.
  transcribe: (samples) => ipcRenderer.invoke("listen:transcribe", samples),
  onListenDownload: progress("listen:download"),
});
