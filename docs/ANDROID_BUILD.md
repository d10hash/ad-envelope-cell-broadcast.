# Android Debug — AD ENVELOPE

## Architecture

- The existing web application remains the source of truth for screens, business logic and local data.
- The Android application is a native Java shell using Android WebView.
- Web assets are copied into the APK during Gradle's `syncWebAssets` task. No server, CDN or deployment is required at runtime.
- `WebViewAssetLoader` serves the packaged files from the HTTPS-like `appassets.androidplatform.net` origin.
- JavaScript and DOM storage are enabled for the existing application. File/content URL access and mixed content are disabled.
- No Android network, SMS, location, telephony or radio permissions are declared.
- The JavaScript bridge exposes only an explicit Android share-sheet operation for user-requested campaign sharing and exports.

## Build environment

- JDK 17
- Gradle 8.9
- Android Gradle Plugin 8.7.3
- Android compile SDK 35
- Minimum Android API 23
- Debug variant: `assembleDebug`

## Reproducible build

GitHub Actions workflow: `.github/workflows/android-debug.yml`.

It runs the Node.js tests and syntax checks before assembling:

```sh
cd android
gradle --no-daemon :app:assembleDebug
```

Output:

`android/app/build/outputs/apk/debug/app-debug.apk`

GitHub Actions uploads the APK and its SHA-256 checksum as `ad-envelope-android-debug` for 30 days. The workflow does not publish a release, deploy a website, or change repository visibility.

## Installation

Download the artifact from the successful **Build Android Debug APK** workflow run, extract the APK, then install it on an Android test device. Android may ask the user to allow installation from the chosen file manager/browser. Only enable that permission for the trusted app used to open the downloaded APK.

## Debug build limitations

- This is a debug build, not a Play Store release.
- It is not a signed production release and should not be distributed as a public production app.
- The APK contains the current prototype's local campaign manager, geographic estimates, voluntary sharing, simulator and local exports.
- The app does not transmit Cell Broadcast, control cellular towers, send SMS, discover nearby phones or connect to an operator network.
- A real Cell Broadcast integration remains outside the scope of this APK and requires operator-provided interfaces, contractual authorization and regulatory approval.
