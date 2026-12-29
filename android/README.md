# DirectBar — Native Android Project

DirectBar puts **Call, Contact, Message, WhatsApp, and WhatsApp Business** together in a **single inline floating icon pill** right above your selected phone number — in your exact custom order, automatically hiding WhatsApp or WhatsApp Business when not installed.

## Pre-Configured Defaults (Baked From Your Studio Session)
- **Icon Order:** call -> contact -> sms -> whatsapp -> whatsapp_business
- **Visible Actions:** call, contact, sms, whatsapp, whatsapp_business
- **Default Country Code:** +91
- **Strip Leading Trunk Zero:** Enabled
- **Starter Message:** "Hi, I am reaching out regarding your inquiry."
- **Include Message in SMS:** Disabled

## Why an Inline Accessibility Pill?
Android restricts third-party apps from reordering or injecting colored icons directly into the OS's built-in `FloatingToolbar`. DirectBar solves this with two complementary modes:
1. **Inline Floating Pill (Recommended, zero popup & zero ⋮ menu):** Powered by `DirectBarAccessibilityService` (`TYPE_ACCESSIBILITY_OVERLAY`, no extra overlay permission needed). The moment you highlight a phone number (e.g. in the Dialer, Messages, or other input fields), DirectBar displays a sleek dark pill with your ordered **Call, Contact, Message, WhatsApp, and WhatsApp Business** icons right above the number.
2. **One-Tap Overflow Shortcuts (zero popup fallback):** Individual `ACTION_PROCESS_TEXT` entries labeled **WhatsApp** and **WhatsApp Business** (auto-enabled/disabled depending on which apps are installed). Tapping them opens the direct chat immediately without showing any popup sheet.

## Enabling the Inline Floating Pill (One-Time Setup)
1. Install `app-debug.apk` and open **DirectBar**.
2. Tap **Enable Inline Floating Bar** to open Android Accessibility Settings.
3. On **Android 13/14/15** with a sideloaded APK, if the DirectBar switch is grayed out ("Restricted setting"):
   - Go to **Settings -> Apps -> DirectBar -> ⋮ (top right) -> Allow restricted settings**.
   - Return to **Accessibility -> Downloaded apps -> DirectBar** and toggle it **On**.

## Compatibility
- **Minimum SDK:** Android 6.0 Marshmallow (API 23)
- **Target SDK:** Android 15 (API 35)
- **Android 11+ Package Visibility:** Declares explicit `<queries>` entries for `com.whatsapp`, `com.whatsapp.w4b`, `ACTION_DIAL`, `ACTION_INSERT`, and `ACTION_SENDTO`.

## Building the APK
- **GitHub Actions (Cloud, no Android Studio needed):** Push to GitHub and download **DirectBar-debug-apk** from the **Actions** tab.
- **Android Studio (Local):** Open the project, wait for Gradle Sync, and select **Build -> Build Bundle(s) / APK(s) -> Build APK(s)**.
