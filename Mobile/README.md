# Sensei for Android

The website packaged with Capacitor. Questions are read with the phone's voice and
spoken answers use the phone's speech recognition; sign-in, data and AI calls go
to the Sensei server.

## Build

Needs the Android SDK and Java 21 (Android Studio's own works). Set `JAVA_HOME`
and `ANDROID_HOME` first.

```bash
cd Frontend && npm install
cd ../Mobile && npm install
```

**To try it on your phone with the server on this computer:**

1. Start the backend and AI service.
2. Turn on USB debugging on the phone and connect it.
3. ```bash
   npm run apk:local
   adb install -r android/app/build/outputs/apk/debug/app-debug.apk
   adb reverse tcp:5000 tcp:5000
   ```

`adb reverse` lets the phone reach the computer's server; run it again after
reconnecting the cable.

**Against a deployed server** (it must be https):

```bash
VITE_API_BASE_URL=https://api.example.com npm run apk
```

Both make a debug build, for your own phone, not for a store. A deployed server
already allows the app's `https://localhost` origin.

## Not here yet

- Kokoro on the phone: it needs a speed test on a real device first.
- Saving the PDF report.
- A signed release build and a store listing.
