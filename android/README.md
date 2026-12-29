# DirectBar — Native Android Project

DirectBar adds a fast **Call, SMS, WhatsApp, and WhatsApp Business** floating action bar to Android's system-wide text selection menu (`ACTION_PROCESS_TEXT`). It checks whether WhatsApp (`com.whatsapp`) and WhatsApp Business (`com.whatsapp.w4b`) are installed before showing their icons, and lets you choose the exact icon order.

## Pre-Configured Defaults (Baked From Your Studio Session)
- **Icon Order:** call -> sms -> whatsapp -> whatsapp_business
- **Default Country Code:** +91
- **Strip Leading Trunk Zero:** Enabled
- **Starter Message:** "Hi, I am reaching out regarding your inquiry."
- **Include Message in SMS:** Disabled

## Compatibility
- **Minimum SDK:** Android 6.0 Marshmallow (API 23)
- **Target SDK:** Android 15 (API 35)
- **Works across:** Pixel, Samsung One UI, Xiaomi HyperOS, OnePlus/OxygenOS, Motorola, and Android tablets.
- **Android 11+ Package Visibility:** Declares explicit `<queries>` entries in `AndroidManifest.xml` for `com.whatsapp` and `com.whatsapp.w4b`.

## Option A: Get an Installable APK Without Installing Android Studio (Recommended)
This project includes a ready-to-run GitHub Actions workflow (`.github/workflows/build-apk.yml`).
1. Extract this ZIP archive.
2. Create a new free repository on **GitHub** (public or private) and upload all extracted files (make sure the `.github` folder is included).
3. Open the **Actions** tab in your GitHub repository — the **Build DirectBar Android APK** workflow runs automatically (~2 minutes).
4. Once it finishes with a green checkmark, click the workflow run and download **DirectBar-debug-apk** under **Artifacts**.
5. Unzip it on your Android phone, tap `app-debug.apk`, allow "Install unknown apps" when prompted, and install.

## Option B: Build APK Locally in Android Studio
1. Extract this ZIP folder anywhere on your computer.
2. Open **Android Studio** (Ladybug or newer) and select **Open**, then pick the extracted `DirectBar-Android` folder.
3. Wait for Gradle Sync to finish.
4. Connect your Android phone with **USB Debugging** enabled and press **Run**, or generate an APK via **Build -> Build Bundle(s) / APK(s) -> Build APK(s)**.

## How to Use on Your Phone
1. Highlight any phone number in Chrome, Gmail, Messages, PDF reader, or Notes.
2. Tap **DirectBar** in the floating text selection bar (on some devices, tap the three dots **⋮** overflow menu first).
3. DirectBar checks which WhatsApp apps are installed right now, hides any uninstalled one, and opens your custom-ordered icon bar instantly.
4. Open the **DirectBar** app icon anytime to reorder icons, change the default country code, edit your starter message, or view local recent history.
