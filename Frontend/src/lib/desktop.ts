// What the desktop app lends the website. Absent in a browser.
type Desktop = {
  speak: (text: string, voice: string, speed: number) => Promise<Uint8Array>;
  onVoiceDownload: (listener: (percent: number) => void) => () => void;
};

export const desktop = (
  window as unknown as { senseiDesktop?: Desktop }
).senseiDesktop;
