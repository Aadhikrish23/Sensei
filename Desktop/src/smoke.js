// A quick self-check, run with: npm run smoke
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export async function run(window) {
  const page = (code) => window.webContents.executeJavaScript(`(async () => { ${code} })()`, true);
  const results = {};
  try {
    await sleep(4000);
    results.pageLoaded = await page("return document.querySelector('h1')?.textContent ?? ''");
    results.bridge = await page("return typeof window.senseiDesktop?.speak");
    results.noNode = await page("return typeof process + ' ' + typeof module");

    const started = Date.now();
    results.speech = await page(`
      const audio = await window.senseiDesktop.speak('This is a test of the desktop voice.', 'af_heart', 1);
      return { bytes: audio.byteLength, header: String.fromCharCode(...new Uint8Array(audio).slice(0, 4)) };`);
    results.speechSeconds = (Date.now() - started) / 1000;

    // What Kokoro says, Whisper should write down again.
    const heardAt = Date.now();
    results.heard = await page(`
      const wav = await window.senseiDesktop.speak('We deployed the service with Docker.', 'af_heart', 1);
      const decoder = new OfflineAudioContext(1, 1, 16000);
      const audio = await decoder.decodeAudioData(new Uint8Array(wav).buffer);
      return await window.senseiDesktop.transcribe(audio.getChannelData(0).slice());`);
    results.heardSeconds = (Date.now() - heardAt) / 1000;

    results.badAudio = await page(`
      try { await window.senseiDesktop.transcribe([1, 2, 3]); return 'accepted'; } catch { return 'refused'; }`);

    results.badRequest = await page(`
      try { await window.senseiDesktop.speak('x', 'nobody', 1); return 'accepted'; } catch { return 'refused'; }`);

    // A sandboxed frame, as used for practice code, must not see the bridge.
    results.frameSeesBridge = await page(`
      const frame = document.createElement('iframe');
      frame.setAttribute('sandbox', 'allow-scripts');
      frame.srcdoc = '<script>parent.postMessage(typeof window.senseiDesktop, "*")<\\/script>';
      const answer = new Promise((resolve) => addEventListener('message', (e) => e.source === frame.contentWindow && resolve(e.data)));
      document.body.appendChild(frame);
      return await answer;`);
  } catch (error) {
    results.error = String(error?.message ?? error);
  }
  console.log("SMOKE " + JSON.stringify(results));
  return (
    !results.error &&
    results.bridge === "function" &&
    results.noNode === "undefined undefined" &&
    results.speech?.header === "RIFF" &&
    results.badRequest === "refused" &&
    results.badAudio === "refused" &&
    /docker/i.test(results.heard ?? "") &&
    results.frameSeesBridge === "undefined"
  );
}
