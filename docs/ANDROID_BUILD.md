# Android Debug — AD ENVELOPE

## Architecture

- The existing web application remains the source of truth for screens, business logic and local data.
- The Android application is a native Java shell using Android WebView.
- Web assets are copied into the APK during Gradle's `syncWebAssets` task. No server, CDN or deployment is required at runtime.
- `WebViewAssetLoader` serves the packaged files from the HTTPS-like `appassets.androidplatform.net` origin.
- JavaScript and DOM storage are enabled for the existing application. File/content URL access and mixed content are disabled.
- The manifest declares INTERNET, ACCESS_FINE_LOCATION, ACCESS_COARSE_LOCATION and READ_PHONE_STATE. Location and phone-state permissions are requested at runtime only when radio/GPS diagnostics are used.
- The JavaScript bridge exposes explicit operations for reading Android cell information, requesting permissions, querying OpenCelliD and opening the Android share sheet.

## Build environment

- JDK 17
- Gradle 8.9
- Android Gradle Plugin 8.7.3
- Android compile SDK 35
- Minimum Android API 23 (Android 6.0)
- Debug variant: `assembleDebug`
- Debug certificate SHA-256: `05:EE:52:92:DE:67:11:A9:34:CA:CD:D4:49:2A:76:F8:C0:CE:77:AD:FC:99:B7:42:FD:D8:F2:13:53:99:E5:A5`

## Reproducible build

GitHub Actions workflow: `.github/workflows/android-debug.yml`.

It runs the Node.js tests and syntax checks before assembling:

```sh
cd android
gradle --no-daemon :app:assembleDebug
```

Output:

`android/app/build/outputs/apk/debug/app-debug.apk`

GitHub Actions restores the dedicated debug-only signing keystore from `android/ci-debug-keystore.b64`, builds the APK, verifies its Android signature with `apksigner`, and uploads the APK, checksum and signer report as `ad-envelope-android-debug` for 30 days. The signing certificate fingerprint is also displayed in the app Settings screen.

**Security boundary:** the keystore in this public prototype repository is intentionally a test-only debug key with a public password. It provides a stable installation/update identity for this debug prototype, but it is not secret and MUST NOT be used to sign a production release or a Play Store app. A production release requires a separate private signing key stored outside the repository (for example in protected GitHub Actions secrets). The workflow does not publish a release, deploy a website, or change repository visibility.

## Installation

Download the artifact from the successful **Build Android Debug APK** workflow run, extract the APK, then install it on an Android test device. Android may ask the user to allow installation from the chosen file manager/browser. Only enable that permission for the trusted app used to open the downloaded APK.

## Debug build limitations

- This is a debug build, not a Play Store release.
- It is not a signed production release and should not be distributed as a public production app.
- The APK contains the current prototype's local campaign manager, geographic estimates, voluntary sharing, simulator and local exports.
- The app does not transmit Cell Broadcast, control cellular towers, send SMS, discover nearby phones or connect to an operator network.
- A real Cell Broadcast integration remains outside the scope of this APK and requires operator-provided interfaces, contractual authorization and regulatory approval.
