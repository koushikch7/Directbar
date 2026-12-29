import JSZip from 'jszip';
import { AppSettings, GeneratedFile } from '../types/directbar';

function escapeKotlinString(value: string): string {
  return value.replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/\n/g, '\\n');
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function generateAndroidProjectFiles(settings: AppSettings): GeneratedFile[] {
  const defaultOrderKotlin = settings.iconOrder.map((a) => `"${a}"`).join(', ');
  const defaultEnabledKotlin = settings.enabledActions.map((a) => `"${a}"`).join(', ');
  const defaultCcKotlin = escapeKotlinString(settings.defaultCountryCode || '91');
  const defaultMsgKotlin = escapeKotlinString(settings.starterMessage);

  return [
    {
      path: '.github/workflows/build-apk.yml',
      language: 'properties',
      content: `name: Build DirectBar Android APK

on:
  workflow_dispatch:
  push: {}

jobs:
  build:
    runs-on: ubuntu-latest

    steps:
      - name: Checkout repository
        uses: actions/checkout@v4

      - name: Set up JDK 17
        uses: actions/setup-java@v4
        with:
          distribution: temurin
          java-version: '17'

      - name: Accept Android SDK licenses
        run: |
          if [ -n "$ANDROID_HOME" ] && [ -d "$ANDROID_HOME/cmdline-tools" ]; then
            yes | "$ANDROID_HOME"/cmdline-tools/latest/bin/sdkmanager --licenses >/dev/null 2>&1 || true
          fi

      - name: Set up Gradle
        uses: gradle/actions/setup-gradle@v4
        with:
          gradle-version: '8.9'

      - name: Build Debug APK
        run: gradle assembleDebug --no-daemon --stacktrace

      - name: Upload APK artifact
        uses: actions/upload-artifact@v4
        with:
          name: DirectBar-debug-apk
          path: app/build/outputs/apk/debug/app-debug.apk
          if-no-files-found: error
          retention-days: 30
`,
    },
    {
      path: 'README.md',
      language: 'markdown',
      highlightsSettings: true,
      content: `# DirectBar — Native Android Project

DirectBar puts **Call, Contact, Message, WhatsApp, and WhatsApp Business** together in a **single inline floating icon pill** right above your selected phone number — in your exact custom order, automatically hiding WhatsApp or WhatsApp Business when not installed.

## Pre-Configured Defaults (Baked From Your Studio Session)
- **Icon Order:** ${settings.iconOrder.join(' -> ')}
- **Visible Actions:** ${settings.enabledActions.join(', ')}
- **Default Country Code:** +${settings.defaultCountryCode}
- **Strip Leading Trunk Zero:** ${settings.stripTrunkZero ? 'Enabled' : 'Disabled'}
- **Starter Message:** ${settings.starterMessage ? `"${settings.starterMessage}"` : '(None)'}
- **Include Message in SMS:** ${settings.includeMessageInSms ? 'Enabled' : 'Disabled'}

## Why an Inline Accessibility Pill?
Android restricts third-party apps from reordering or injecting colored icons directly into the OS's built-in \`FloatingToolbar\`. DirectBar solves this with two complementary modes:
1. **Inline Floating Pill (Recommended, zero popup & zero ⋮ menu):** Powered by \`DirectBarAccessibilityService\` (\`TYPE_ACCESSIBILITY_OVERLAY\`, no extra overlay permission needed). The moment you highlight a phone number (e.g. in the Dialer, Messages, or other input fields), DirectBar displays a sleek dark pill with your ordered **Call, Contact, Message, WhatsApp, and WhatsApp Business** icons right above the number.
2. **One-Tap Overflow Shortcuts (zero popup fallback):** Individual \`ACTION_PROCESS_TEXT\` entries labeled **WhatsApp** and **WhatsApp Business** (auto-enabled/disabled depending on which apps are installed). Tapping them opens the direct chat immediately without showing any popup sheet.

## Enabling the Inline Floating Pill (One-Time Setup)
1. Install \`app-debug.apk\` and open **DirectBar**.
2. Tap **Enable Inline Floating Bar** to open Android Accessibility Settings.
3. On **Android 13/14/15** with a sideloaded APK, if the DirectBar switch is grayed out ("Restricted setting"):
   - Go to **Settings -> Apps -> DirectBar -> ⋮ (top right) -> Allow restricted settings**.
   - Return to **Accessibility -> Downloaded apps -> DirectBar** and toggle it **On**.

## Compatibility
- **Minimum SDK:** Android 6.0 Marshmallow (API 23)
- **Target SDK:** Android 15 (API 35)
- **Android 11+ Package Visibility:** Declares explicit \`<queries>\` entries for \`com.whatsapp\`, \`com.whatsapp.w4b\`, \`ACTION_DIAL\`, \`ACTION_INSERT\`, and \`ACTION_SENDTO\`.

## Building the APK
- **GitHub Actions (Cloud, no Android Studio needed):** Push to GitHub and download **DirectBar-debug-apk** from the **Actions** tab.
- **Android Studio (Local):** Open the project, wait for Gradle Sync, and select **Build -> Build Bundle(s) / APK(s) -> Build APK(s)**.
`,
    },
    {
      path: 'settings.gradle.kts',
      language: 'gradle',
      content: `pluginManagement {
    repositories {
        google()
        mavenCentral()
        gradlePluginPortal()
    }
}

dependencyResolutionManagement {
    repositoriesMode.set(RepositoriesMode.FAIL_ON_PROJECT_REPOS)
    repositories {
        google()
        mavenCentral()
    }
}

rootProject.name = "DirectBar"
include(":app")
`,
    },
    {
      path: 'build.gradle.kts',
      language: 'gradle',
      content: `plugins {
    id("com.android.application") version "8.7.2" apply false
    id("org.jetbrains.kotlin.android") version "2.0.21" apply false
}
`,
    },
    {
      path: 'gradle.properties',
      language: 'properties',
      content: `org.gradle.jvmargs=-Xmx2048m -Dfile.encoding=UTF-8
android.useAndroidX=true
kotlin.code.style=official
android.nonTransitiveRClass=true
`,
    },
    {
      path: 'app/proguard-rules.pro',
      language: 'properties',
      content: `# DirectBar ProGuard rules
-keep class com.directbar.app.** { *; }
`,
    },
    {
      path: 'app/build.gradle.kts',
      language: 'gradle',
      content: `plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

android {
    namespace = "com.directbar.app"
    compileSdk = 35

    defaultConfig {
        applicationId = "com.directbar.app"
        minSdk = 23
        targetSdk = 35
        versionCode = 4
        versionName = "1.3.0"

        vectorDrawables {
            useSupportLibrary = true
        }
    }

    buildTypes {
        release {
            isMinifyEnabled = true
            proguardFiles(
                getDefaultProguardFile("proguard-android-optimize.txt"),
                "proguard-rules.pro"
            )
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    kotlinOptions {
        jvmTarget = "17"
    }

    buildFeatures {
        viewBinding = false
    }
}

dependencies {
    implementation("androidx.core:core-ktx:1.15.0")
    implementation("androidx.appcompat:appcompat:1.7.0")
    implementation("com.google.android.material:material:1.12.0")
    implementation("androidx.constraintlayout:constraintlayout:2.2.0")
}
`,
    },
    {
      path: 'app/src/main/AndroidManifest.xml',
      language: 'xml',
      content: `<?xml version="1.0" encoding="utf-8"?>
<manifest xmlns:android="http://schemas.android.com/apk/res/android">

    <!-- Required on Android 11+ (API 30+) so PackageChecker can detect installed apps -->
    <queries>
        <package android:name="com.whatsapp" />
        <package android:name="com.whatsapp.w4b" />
        <intent>
            <action android:name="android.intent.action.DIAL" />
            <data android:scheme="tel" />
        </intent>
        <intent>
            <action android:name="android.intent.action.INSERT" />
            <data android:mimeType="vnd.android.cursor.dir/contact" />
        </intent>
        <intent>
            <action android:name="android.intent.action.SENDTO" />
            <data android:scheme="smsto" />
        </intent>
        <intent>
            <action android:name="android.intent.action.VIEW" />
            <data android:scheme="https" android:host="api.whatsapp.com" />
        </intent>
    </queries>

    <application
        android:allowBackup="true"
        android:icon="@drawable/ic_launcher"
        android:label="@string/app_name"
        android:roundIcon="@drawable/ic_launcher"
        android:supportsRtl="true"
        android:theme="@style/Theme.DirectBar">

        <!-- Main settings, icon ordering & Accessibility setup activity -->
        <activity
            android:name=".MainActivity"
            android:exported="true"
            android:windowSoftInputMode="adjustResize">
            <intent-filter>
                <action android:name="android.intent.action.MAIN" />
                <category android:name="android.intent.category.LAUNCHER" />
            </intent-filter>
        </activity>

        <!-- One-tap direct WhatsApp overflow entry (auto-hidden when WhatsApp is not installed) -->
        <activity
            android:name=".DirectWhatsAppActivity"
            android:excludeFromRecents="true"
            android:exported="true"
            android:label="@string/action_whatsapp"
            android:noHistory="true"
            android:taskAffinity=""
            android:theme="@android:style/Theme.NoDisplay">
            <intent-filter>
                <action android:name="android.intent.action.PROCESS_TEXT" />
                <category android:name="android.intent.category.DEFAULT" />
                <data android:mimeType="text/plain" />
            </intent-filter>
        </activity>

        <!-- One-tap direct WhatsApp Business overflow entry (auto-hidden when not installed) -->
        <activity
            android:name=".DirectBusinessActivity"
            android:excludeFromRecents="true"
            android:exported="true"
            android:label="@string/action_whatsapp_business"
            android:noHistory="true"
            android:taskAffinity=""
            android:theme="@android:style/Theme.NoDisplay">
            <intent-filter>
                <action android:name="android.intent.action.PROCESS_TEXT" />
                <category android:name="android.intent.category.DEFAULT" />
                <data android:mimeType="text/plain" />
            </intent-filter>
        </activity>

        <!-- Inline floating icon bar right above selected phone numbers (no popup sheet, no ⋮ menu) -->
        <service
            android:name=".DirectBarAccessibilityService"
            android:exported="false"
            android:label="@string/app_name"
            android:permission="android.permission.BIND_ACCESSIBILITY_SERVICE">
            <intent-filter>
                <action android:name="android.accessibilityservice.AccessibilityService" />
            </intent-filter>
            <meta-data
                android:name="android.accessibilityservice"
                android:resource="@xml/accessibility_service_config" />
        </service>

    </application>
</manifest>
`,
    },
    {
      path: 'app/src/main/java/com/directbar/app/AppPreferences.kt',
      language: 'kotlin',
      highlightsSettings: true,
      content: `package com.directbar.app

import android.content.Context

enum class ActionType(val id: String, val label: String, val colorHex: Int, val packageName: String?) {
    CALL("call", "Call", 0xFF16A34A.toInt(), null),
    CONTACT("contact", "Contact", 0xFF0284C7.toInt(), null),
    SMS("sms", "Message", 0xFF2563EB.toInt(), null),
    WHATSAPP("whatsapp", "WhatsApp", 0xFF16A34A.toInt(), "com.whatsapp"),
    WHATSAPP_BUSINESS("whatsapp_business", "Business", 0xFF0D9488.toInt(), "com.whatsapp.w4b");

    companion object {
        fun fromId(id: String): ActionType? = entries.firstOrNull { it.id == id }
    }
}

class AppPreferences(context: Context) {
    private val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)

    var iconOrder: List<ActionType>
        get() {
            val saved = prefs.getString(KEY_ICON_ORDER, DEFAULT_ORDER_CSV) ?: DEFAULT_ORDER_CSV
            val parsed = saved.split(",").mapNotNull { ActionType.fromId(it.trim()) }.distinct().toMutableList()
            ActionType.entries.forEach { if (it !in parsed) parsed.add(it) }
            return parsed
        }
        set(value) {
            prefs.edit().putString(KEY_ICON_ORDER, value.distinct().joinToString(",") { it.id }).apply()
        }

    var enabledActions: Set<ActionType>
        get() {
            val saved = prefs.getString(KEY_ENABLED_ACTIONS, DEFAULT_ENABLED_CSV) ?: DEFAULT_ENABLED_CSV
            val parsed = saved.split(",").mapNotNull { ActionType.fromId(it.trim()) }.toSet()
            return parsed.ifEmpty { ActionType.entries.toSet() }
        }
        set(value) {
            val safe = value.ifEmpty { setOf(ActionType.WHATSAPP) }
            prefs.edit().putString(KEY_ENABLED_ACTIONS, safe.joinToString(",") { it.id }).apply()
        }

    var defaultCountryCode: String
        get() = prefs.getString(KEY_COUNTRY_CODE, DEFAULT_COUNTRY_CODE) ?: DEFAULT_COUNTRY_CODE
        set(value) {
            val digits = value.filter { it.isDigit() }.take(4)
            prefs.edit().putString(KEY_COUNTRY_CODE, digits.ifEmpty { DEFAULT_COUNTRY_CODE }).apply()
        }

    var stripTrunkZero: Boolean
        get() = prefs.getBoolean(KEY_STRIP_ZERO, DEFAULT_STRIP_ZERO)
        set(value) = prefs.edit().putBoolean(KEY_STRIP_ZERO, value).apply()

    var starterMessage: String
        get() = prefs.getString(KEY_STARTER_MESSAGE, DEFAULT_STARTER_MESSAGE) ?: DEFAULT_STARTER_MESSAGE
        set(value) = prefs.edit().putString(KEY_STARTER_MESSAGE, value).apply()

    var includeMessageInSms: Boolean
        get() = prefs.getBoolean(KEY_INCLUDE_SMS_MSG, DEFAULT_INCLUDE_SMS_MSG)
        set(value) = prefs.edit().putBoolean(KEY_INCLUDE_SMS_MSG, value).apply()

    companion object {
        private const val PREFS_NAME = "directbar_prefs"
        private const val KEY_ICON_ORDER = "icon_order"
        private const val KEY_ENABLED_ACTIONS = "enabled_actions"
        private const val KEY_COUNTRY_CODE = "default_country_code"
        private const val KEY_STRIP_ZERO = "strip_trunk_zero"
        private const val KEY_STARTER_MESSAGE = "starter_message"
        private const val KEY_INCLUDE_SMS_MSG = "include_message_in_sms"

        // Pre-configured from your DirectBar Studio session
        private val DEFAULT_ORDER_LIST = listOf(${defaultOrderKotlin})
        private val DEFAULT_ORDER_CSV = DEFAULT_ORDER_LIST.joinToString(",")
        private val DEFAULT_ENABLED_LIST = listOf(${defaultEnabledKotlin})
        private val DEFAULT_ENABLED_CSV = DEFAULT_ENABLED_LIST.joinToString(",")
        const val DEFAULT_COUNTRY_CODE = "${defaultCcKotlin}"
        const val DEFAULT_STRIP_ZERO = ${settings.stripTrunkZero}
        const val DEFAULT_STARTER_MESSAGE = "${defaultMsgKotlin}"
        const val DEFAULT_INCLUDE_SMS_MSG = ${settings.includeMessageInSms}
    }
}
`,
    },
    {
      path: 'app/src/main/java/com/directbar/app/PackageChecker.kt',
      language: 'kotlin',
      content: `package com.directbar.app

import android.content.ComponentName
import android.content.Context
import android.content.pm.PackageManager
import android.os.Build

object PackageChecker {
    const val WHATSAPP_PACKAGE = "com.whatsapp"
    const val WHATSAPP_BUSINESS_PACKAGE = "com.whatsapp.w4b"

    fun isAppInstalled(context: Context, packageName: String): Boolean {
        return try {
            val pm = context.packageManager
            val info = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                pm.getApplicationInfo(packageName, PackageManager.ApplicationInfoFlags.of(0))
            } else {
                @Suppress("DEPRECATION")
                pm.getApplicationInfo(packageName, 0)
            }
            info.enabled
        } catch (_: PackageManager.NameNotFoundException) {
            false
        }
    }

    /**
     * Returns only actions that are both enabled by the user AND installed on the device,
     * preserving the user's custom order.
     */
    fun getVisibleActions(context: Context, prefs: AppPreferences): List<ActionType> {
        val enabled = prefs.enabledActions
        val hasWhatsApp = isAppInstalled(context, WHATSAPP_PACKAGE)
        val hasBusiness = isAppInstalled(context, WHATSAPP_BUSINESS_PACKAGE)

        return prefs.iconOrder.filter { action ->
            if (action !in enabled) return@filter false
            when (action) {
                ActionType.WHATSAPP -> hasWhatsApp
                ActionType.WHATSAPP_BUSINESS -> hasBusiness
                ActionType.CALL, ActionType.CONTACT, ActionType.SMS -> true
            }
        }
    }

    /**
     * Shows or hides the direct one-tap ACTION_PROCESS_TEXT entries in Android's text menu
     * so uninstalled or user-hidden WhatsApp apps never appear in the overflow menu either.
     */
    fun syncDirectProcessTextEntries(context: Context, prefs: AppPreferences) {
        val pm = context.packageManager
        val enabled = prefs.enabledActions
        val waVisible = ActionType.WHATSAPP in enabled && isAppInstalled(context, WHATSAPP_PACKAGE)
        val wabVisible = ActionType.WHATSAPP_BUSINESS in enabled && isAppInstalled(context, WHATSAPP_BUSINESS_PACKAGE)

        val waState = if (waVisible) {
            PackageManager.COMPONENT_ENABLED_STATE_ENABLED
        } else {
            PackageManager.COMPONENT_ENABLED_STATE_DISABLED
        }
        val wabState = if (wabVisible) {
            PackageManager.COMPONENT_ENABLED_STATE_ENABLED
        } else {
            PackageManager.COMPONENT_ENABLED_STATE_DISABLED
        }

        try {
            pm.setComponentEnabledSetting(
                ComponentName(context, DirectWhatsAppActivity::class.java),
                waState,
                PackageManager.DONT_KILL_APP
            )
            pm.setComponentEnabledSetting(
                ComponentName(context, DirectBusinessActivity::class.java),
                wabState,
                PackageManager.DONT_KILL_APP
            )
        } catch (_: Exception) {
            // Safe ignore on restricted profiles
        }
    }
}
`,
    },
    {
      path: 'app/src/main/java/com/directbar/app/PhoneNumberParser.kt',
      language: 'kotlin',
      content: `package com.directbar.app

data class ParsedNumber(
    val valid: Boolean,
    val rawText: String,
    val e164: String = "",
    val waDigits: String = "",
    val error: String? = null
)

object PhoneNumberParser {
    fun parse(
        rawInput: String,
        defaultCountryCode: String,
        stripTrunkZero: Boolean
    ): ParsedNumber {
        val trimmed = rawInput.trim()
        val hasPlus = trimmed.startsWith("+")
        val hasDoubleZero = trimmed.startsWith("00")
        val digitsOnly = trimmed.filter { it.isDigit() }

        if (digitsOnly.length < 7) {
            return ParsedNumber(
                valid = false,
                rawText = trimmed,
                error = "Selected text does not contain a valid phone number."
            )
        }

        var normalized = digitsOnly

        when {
            hasPlus -> normalized = digitsOnly
            hasDoubleZero && digitsOnly.length > 2 -> normalized = digitsOnly.drop(2)
            else -> {
                val cc = defaultCountryCode.filter { it.isDigit() }
                if (cc.isNotEmpty()) {
                    if (stripTrunkZero && normalized.startsWith("0")) {
                        normalized = normalized.trimStart('0')
                    }
                    if (normalized.startsWith("0") || normalized.length <= 10) {
                        normalized = cc + normalized
                    }
                }
            }
        }

        if (normalized.length !in 7..15) {
            return ParsedNumber(
                valid = false,
                rawText = trimmed,
                error = "Phone number must be between 7 and 15 digits."
            )
        }

        return ParsedNumber(
            valid = true,
            rawText = trimmed,
            e164 = "+$normalized",
            waDigits = normalized
        )
    }
}
`,
    },
    {
      path: 'app/src/main/java/com/directbar/app/ActionExecutor.kt',
      language: 'kotlin',
      content: `package com.directbar.app

import android.content.ActivityNotFoundException
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.provider.ContactsContract
import android.widget.Toast
import java.net.URLEncoder

object ActionExecutor {
    fun resolveTemplate(template: String, e164: String): String {
        val trimmed = template.trim()
        if (trimmed.isEmpty()) return ""
        return trimmed.replace("{number}", e164, ignoreCase = true)
    }

    fun launch(
        context: Context,
        action: ActionType,
        parsed: ParsedNumber,
        prefs: AppPreferences,
        historyStore: HistoryStore
    ): Boolean {
        val resolvedMsg = resolveTemplate(prefs.starterMessage, parsed.e164)

        val intent = when (action) {
            ActionType.CALL -> Intent(Intent.ACTION_DIAL, Uri.parse("tel:\${parsed.e164}"))

            ActionType.CONTACT -> Intent(Intent.ACTION_INSERT).apply {
                type = ContactsContract.Contacts.CONTENT_TYPE
                putExtra(ContactsContract.Intents.Insert.PHONE, parsed.e164)
            }

            ActionType.SMS -> {
                val smsUri = Uri.parse("smsto:\${parsed.e164}")
                Intent(Intent.ACTION_SENDTO, smsUri).apply {
                    if (prefs.includeMessageInSms && resolvedMsg.isNotEmpty()) {
                        putExtra("sms_body", resolvedMsg)
                    }
                }
            }

            ActionType.WHATSAPP, ActionType.WHATSAPP_BUSINESS -> {
                val pkg = if (action == ActionType.WHATSAPP) {
                    PackageChecker.WHATSAPP_PACKAGE
                } else {
                    PackageChecker.WHATSAPP_BUSINESS_PACKAGE
                }
                if (!PackageChecker.isAppInstalled(context, pkg)) {
                    Toast.makeText(context, "\${action.label} is not installed.", Toast.LENGTH_SHORT).show()
                    return false
                }
                val encodedMsg = if (resolvedMsg.isNotEmpty()) {
                    "&text=" + URLEncoder.encode(resolvedMsg, "UTF-8").replace("+", "%20")
                } else {
                    ""
                }
                val uri = Uri.parse("https://api.whatsapp.com/send?phone=\${parsed.waDigits}\$encodedMsg")
                Intent(Intent.ACTION_VIEW, uri).apply {
                    setPackage(pkg)
                }
            }
        }

        return try {
            intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            context.startActivity(intent)
            historyStore.add(
                HistoryItem(
                    rawText = parsed.rawText,
                    e164 = parsed.e164,
                    actionId = action.id,
                    messageSent = if (
                        action == ActionType.CALL ||
                        action == ActionType.CONTACT ||
                        (action == ActionType.SMS && !prefs.includeMessageInSms)
                    ) "" else resolvedMsg,
                    timestampMs = System.currentTimeMillis()
                )
            )
            true
        } catch (_: ActivityNotFoundException) {
            Toast.makeText(context, "No compatible app found for \${action.label}.", Toast.LENGTH_SHORT).show()
            false
        }
    }
}
`,
    },
    {
      path: 'app/src/main/java/com/directbar/app/HistoryStore.kt',
      language: 'kotlin',
      content: `package com.directbar.app

import android.content.Context
import org.json.JSONArray
import org.json.JSONObject

data class HistoryItem(
    val rawText: String,
    val e164: String,
    val actionId: String,
    val messageSent: String,
    val timestampMs: Long
)

class HistoryStore(context: Context) {
    private val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)

    fun loadAll(): List<HistoryItem> {
        val raw = prefs.getString(KEY_ITEMS, "[]") ?: "[]"
        val arr = JSONArray(raw)
        val result = mutableListOf<HistoryItem>()
        for (i in 0 until arr.length()) {
            val obj = arr.optJSONObject(i) ?: continue
            result.add(
                HistoryItem(
                    rawText = obj.optString("rawText"),
                    e164 = obj.optString("e164"),
                    actionId = obj.optString("actionId"),
                    messageSent = obj.optString("messageSent"),
                    timestampMs = obj.optLong("timestampMs")
                )
            )
        }
        return result
    }

    fun add(item: HistoryItem) {
        val updated = (listOf(item) + loadAll()).take(MAX_ITEMS)
        save(updated)
    }

    fun clear() {
        prefs.edit().remove(KEY_ITEMS).apply()
    }

    private fun save(items: List<HistoryItem>) {
        val arr = JSONArray()
        items.forEach { item ->
            arr.put(
                JSONObject().apply {
                    put("rawText", item.rawText)
                    put("e164", item.e164)
                    put("actionId", item.actionId)
                    put("messageSent", item.messageSent)
                    put("timestampMs", item.timestampMs)
                }
            )
        }
        prefs.edit().putString(KEY_ITEMS, arr.toString()).apply()
    }

    companion object {
        private const val PREFS_NAME = "directbar_history"
        private const val KEY_ITEMS = "items"
        private const val MAX_ITEMS = 100
    }
}
`,
    },
    {
      path: 'app/src/main/java/com/directbar/app/DirectWhatsAppActivity.kt',
      language: 'kotlin',
      content: `package com.directbar.app

import android.app.Activity
import android.content.Intent
import android.os.Bundle
import android.widget.Toast

/**
 * Zero-popup direct ACTION_PROCESS_TEXT shortcut for standard WhatsApp.
 * Automatically hidden by PackageChecker.syncDirectProcessTextEntries() if uninstalled.
 */
class DirectWhatsAppActivity : Activity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        val raw = intent.getCharSequenceExtra(Intent.EXTRA_PROCESS_TEXT)?.toString().orEmpty()
        val prefs = AppPreferences(this)
        val parsed = PhoneNumberParser.parse(raw, prefs.defaultCountryCode, prefs.stripTrunkZero)
        if (!parsed.valid) {
            Toast.makeText(this, parsed.error ?: "Invalid phone number", Toast.LENGTH_SHORT).show()
        } else {
            ActionExecutor.launch(this, ActionType.WHATSAPP, parsed, prefs, HistoryStore(this))
        }
        finish()
    }
}
`,
    },
    {
      path: 'app/src/main/java/com/directbar/app/DirectBusinessActivity.kt',
      language: 'kotlin',
      content: `package com.directbar.app

import android.app.Activity
import android.content.Intent
import android.os.Bundle
import android.widget.Toast

/**
 * Zero-popup direct ACTION_PROCESS_TEXT shortcut for WhatsApp Business.
 * Automatically hidden by PackageChecker.syncDirectProcessTextEntries() if uninstalled.
 */
class DirectBusinessActivity : Activity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        val raw = intent.getCharSequenceExtra(Intent.EXTRA_PROCESS_TEXT)?.toString().orEmpty()
        val prefs = AppPreferences(this)
        val parsed = PhoneNumberParser.parse(raw, prefs.defaultCountryCode, prefs.stripTrunkZero)
        if (!parsed.valid) {
            Toast.makeText(this, parsed.error ?: "Invalid phone number", Toast.LENGTH_SHORT).show()
        } else {
            ActionExecutor.launch(this, ActionType.WHATSAPP_BUSINESS, parsed, prefs, HistoryStore(this))
        }
        finish()
    }
}
`,
    },
    {
      path: 'app/src/main/java/com/directbar/app/DirectBarAccessibilityService.kt',
      language: 'kotlin',
      content: `package com.directbar.app

import android.accessibilityservice.AccessibilityService
import android.content.res.ColorStateList
import android.graphics.Color
import android.graphics.PixelFormat
import android.graphics.Rect
import android.os.Handler
import android.os.Looper
import android.view.Gravity
import android.view.LayoutInflater
import android.view.View
import android.view.WindowManager
import android.view.accessibility.AccessibilityEvent
import android.view.accessibility.AccessibilityNodeInfo
import android.widget.ImageButton
import android.widget.LinearLayout
import androidx.core.view.ViewCompat
import java.lang.ref.WeakReference

/**
 * Displays a compact dark inline floating pill containing all enabled & installed actions
 * (Call, Contact, Message, WhatsApp, WhatsApp Business) in the user's exact order
 * right above any selected phone number — with no overflow menu or bottom-sheet popup.
 */
class DirectBarAccessibilityService : AccessibilityService() {

    private var windowManager: WindowManager? = null
    private var overlayView: View? = null
    private var lastShownNumber: String? = null
    private var lastAnchorPackage: String? = null
    private val mainHandler = Handler(Looper.getMainLooper())
    private var pendingCheck: Runnable? = null

    override fun onServiceConnected() {
        super.onServiceConnected()
        windowManager = getSystemService(WINDOW_SERVICE) as WindowManager
        activeInstance = WeakReference(this)
    }

    override fun onAccessibilityEvent(event: AccessibilityEvent?) {
        event ?: return
        val pkg = event.packageName?.toString().orEmpty()

        when (event.eventType) {
            AccessibilityEvent.TYPE_WINDOW_STATE_CHANGED -> {
                // Ignore system popups and the SAME app's own FloatingToolbar popup window
                // (Android fires TYPE_WINDOW_STATE_CHANGED right when opening Copy/Share/⋮ bar).
                if (
                    pkg.isEmpty() ||
                    pkg == lastAnchorPackage ||
                    pkg == packageName ||
                    pkg == "android" ||
                    pkg == "com.android.systemui"
                ) {
                    return
                }
                hideOverlay()
            }

            AccessibilityEvent.TYPE_VIEW_TEXT_SELECTION_CHANGED -> {
                if (pkg == packageName) {
                    hideOverlay()
                    return
                }
                val candidate = extractSelection(event)
                if (candidate != null) {
                    scheduleEval(candidate.first, candidate.second, pkg)
                } else {
                    // Debounce briefly because drag-handles emit transient empty selection events
                    scheduleRootRecheck(pkg)
                }
            }

            AccessibilityEvent.TYPE_WINDOW_CONTENT_CHANGED -> {
                // Re-check active focused input when selection handles move or text clears
                if (pkg == packageName || pkg == "android" || pkg == "com.android.systemui") return
                if (overlayView != null && pkg == lastAnchorPackage) {
                    scheduleRootRecheck(pkg)
                }
            }
        }
    }

    private fun extractSelection(event: AccessibilityEvent): Pair<String, Rect>? {
        val anchor = Rect()
        val source = event.source

        // 1. Prefer AccessibilityNodeInfo textSelectionStart/End (most accurate on ColorOS/OneUI/Pixel)
        if (source != null) {
            try {
                val nodeText = source.text?.toString().orEmpty()
                val start = source.textSelectionStart
                val end = source.textSelectionEnd
                if (nodeText.isNotEmpty() && start >= 0 && end > start && end <= nodeText.length) {
                    source.getBoundsInScreen(anchor)
                    return nodeText.substring(start, end).trim() to anchor
                }
            } catch (_: Exception) {
                // Ignore stale node
            }
        }

        // 2. Fallback to event.text + event.fromIndex/toIndex (joined without extra spaces)
        val joined = event.text.joinToString("")
        val from = event.fromIndex
        val to = event.toIndex
        if (joined.isNotEmpty() && from >= 0 && to > from && to <= joined.length) {
            try {
                source?.getBoundsInScreen(anchor)
            } catch (_: Exception) {
                // Ignore stale node
            }
            return joined.substring(from, to).trim() to anchor
        }

        return null
    }

    private fun extractFromFocusedNode(): Pair<String, Rect>? {
        val root = rootInActiveWindow ?: return null
        val focused = try {
            root.findFocus(AccessibilityNodeInfo.FOCUS_INPUT)
        } catch (_: Exception) {
            null
        } ?: return null

        return try {
            val nodeText = focused.text?.toString().orEmpty()
            val start = focused.textSelectionStart
            val end = focused.textSelectionEnd
            if (nodeText.isNotEmpty() && start >= 0 && end > start && end <= nodeText.length) {
                val anchor = Rect()
                focused.getBoundsInScreen(anchor)
                nodeText.substring(start, end).trim() to anchor
            } else {
                null
            }
        } catch (_: Exception) {
            null
        }
    }

    private fun scheduleEval(rawSelection: String, anchor: Rect, sourcePkg: String) {
        pendingCheck?.let { mainHandler.removeCallbacks(it) }
        val task = Runnable {
            val prefs = AppPreferences(this)
            val parsed = PhoneNumberParser.parse(
                rawInput = rawSelection,
                defaultCountryCode = prefs.defaultCountryCode,
                stripTrunkZero = prefs.stripTrunkZero
            )
            if (!parsed.valid) {
                hideOverlay()
                return@Runnable
            }
            lastAnchorPackage = sourcePkg
            showOverlay(parsed, anchor, prefs)
        }
        pendingCheck = task
        mainHandler.postDelayed(task, 50L)
    }

    private fun scheduleRootRecheck(sourcePkg: String) {
        pendingCheck?.let { mainHandler.removeCallbacks(it) }
        val task = Runnable {
            val fallback = extractFromFocusedNode()
            if (fallback == null) {
                hideOverlay()
                return@Runnable
            }
            val prefs = AppPreferences(this)
            val parsed = PhoneNumberParser.parse(
                rawInput = fallback.first,
                defaultCountryCode = prefs.defaultCountryCode,
                stripTrunkZero = prefs.stripTrunkZero
            )
            if (!parsed.valid) {
                hideOverlay()
                return@Runnable
            }
            lastAnchorPackage = sourcePkg
            showOverlay(parsed, fallback.second, prefs)
        }
        pendingCheck = task
        mainHandler.postDelayed(task, 120L)
    }

    fun showPreviewPill() {
        val prefs = AppPreferences(this)
        val previewParsed = ParsedNumber(
            valid = true,
            rawText = "98765 43210",
            e164 = "+\${prefs.defaultCountryCode}9876543210",
            waDigits = "\${prefs.defaultCountryCode}9876543210"
        )
        lastAnchorPackage = packageName
        hideOverlay()
        showOverlay(previewParsed, Rect(), prefs, forceShow = true)
    }

    private fun showOverlay(
        parsed: ParsedNumber,
        anchor: Rect,
        prefs: AppPreferences,
        forceShow: Boolean = false
    ) {
        if (!forceShow && overlayView != null && lastShownNumber == parsed.e164) return
        hideOverlay()

        val wm = windowManager ?: return
        val visibleActions = PackageChecker.getVisibleActions(this, prefs)
        if (visibleActions.isEmpty()) return

        val density = resources.displayMetrics.density
        val pill = LayoutInflater.from(this).inflate(R.layout.overlay_inline_bar, null)
        val row = pill.findViewById<LinearLayout>(R.id.pillIconRow)
        val historyStore = HistoryStore(this)

        val sizePx = (38 * density).toInt()
        val gapPx = (7 * density).toInt()
        val padPx = (8 * density).toInt()

        visibleActions.forEachIndexed { idx, action ->
            val btn = ImageButton(this).apply {
                layoutParams = LinearLayout.LayoutParams(sizePx, sizePx).apply {
                    if (idx > 0) marginStart = gapPx
                }
                setBackgroundResource(R.drawable.bg_icon_circle)
                ViewCompat.setBackgroundTintList(this, ColorStateList.valueOf(action.colorHex))
                setImageResource(
                    when (action) {
                        ActionType.CALL -> R.drawable.ic_action_call
                        ActionType.CONTACT -> R.drawable.ic_action_contact
                        ActionType.SMS -> R.drawable.ic_action_sms
                        ActionType.WHATSAPP -> R.drawable.ic_action_whatsapp
                        ActionType.WHATSAPP_BUSINESS -> R.drawable.ic_action_whatsapp_business
                    }
                )
                setColorFilter(Color.WHITE)
                setPadding(padPx, padPx, padPx, padPx)
                scaleType = android.widget.ImageView.ScaleType.FIT_CENTER
                contentDescription = action.label
                setOnClickListener {
                    hideOverlay()
                    ActionExecutor.launch(
                        context = this@DirectBarAccessibilityService,
                        action = action,
                        parsed = parsed,
                        prefs = prefs,
                        historyStore = historyStore
                    )
                }
            }
            row.addView(btn)
        }

        pill.findViewById<ImageButton>(R.id.btnDismissPill).setOnClickListener {
            hideOverlay()
        }

        val spec = View.MeasureSpec.makeMeasureSpec(0, View.MeasureSpec.UNSPECIFIED)
        pill.measure(spec, spec)
        val pillWidth = pill.measuredWidth
        val pillHeight = pill.measuredHeight

        val screenWidth = resources.displayMetrics.widthPixels
        val marginPx = (16 * density).toInt()
        val statusBarResId = resources.getIdentifier("status_bar_height", "dimen", "android")
        val statusBarPx = if (statusBarResId > 0) {
            resources.getDimensionPixelSize(statusBarResId)
        } else {
            (36 * density).toInt()
        }
        val minTopPx = statusBarPx + (12 * density).toInt()
        // Sit cleanly above Android's native FloatingToolbar (~76-88dp above selection rect)
        val clearanceAboveSystemToolbarPx = (86 * density).toInt()

        val posX = ((screenWidth - pillWidth) / 2).coerceAtLeast(marginPx)
        val posY = if (!anchor.isEmpty) {
            (anchor.top - pillHeight - clearanceAboveSystemToolbarPx).coerceAtLeast(minTopPx)
        } else {
            (resources.displayMetrics.heightPixels * 0.24f).toInt().coerceAtLeast(minTopPx)
        }

        val params = WindowManager.LayoutParams(
            WindowManager.LayoutParams.WRAP_CONTENT,
            WindowManager.LayoutParams.WRAP_CONTENT,
            WindowManager.LayoutParams.TYPE_ACCESSIBILITY_OVERLAY,
            WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE or
                WindowManager.LayoutParams.FLAG_NOT_TOUCH_MODAL or
                WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN,
            PixelFormat.TRANSLUCENT
        ).apply {
            gravity = Gravity.TOP or Gravity.START
            x = posX
            y = posY
        }

        try {
            wm.addView(pill, params)
            overlayView = pill
            lastShownNumber = parsed.e164
        } catch (_: Exception) {
            overlayView = null
            lastShownNumber = null
        }
    }

    private fun hideOverlay() {
        val view = overlayView ?: return
        try {
            windowManager?.removeView(view)
        } catch (_: Exception) {
            // View already detached
        } finally {
            overlayView = null
            lastShownNumber = null
        }
    }

    override fun onInterrupt() {
        pendingCheck?.let { mainHandler.removeCallbacks(it) }
        hideOverlay()
    }

    override fun onUnbind(intent: android.content.Intent?): Boolean {
        activeInstance = null
        pendingCheck?.let { mainHandler.removeCallbacks(it) }
        hideOverlay()
        return super.onUnbind(intent)
    }

    override fun onDestroy() {
        activeInstance = null
        pendingCheck?.let { mainHandler.removeCallbacks(it) }
        hideOverlay()
        super.onDestroy()
    }

    companion object {
        private var activeInstance: WeakReference<DirectBarAccessibilityService>? = null

        fun showPreview(): Boolean {
            val service = activeInstance?.get() ?: return false
            service.showPreviewPill()
            return true
        }
    }
}
`,
    },
    {
      path: 'app/src/main/java/com/directbar/app/MainActivity.kt',
      language: 'kotlin',
      content: `package com.directbar.app

import android.content.Intent
import android.os.Bundle
import android.provider.Settings
import android.text.TextUtils
import android.widget.Button
import android.widget.CheckBox
import android.widget.EditText
import android.widget.LinearLayout
import android.widget.ScrollView
import android.widget.TextView
import android.widget.Toast
import androidx.appcompat.app.AppCompatActivity
import androidx.core.view.ViewCompat
import androidx.core.view.WindowInsetsCompat
import java.util.Collections

class MainActivity : AppCompatActivity() {

    private lateinit var prefs: AppPreferences
    private lateinit var historyStore: HistoryStore
    private lateinit var workingOrder: MutableList<ActionType>
    private lateinit var workingEnabled: MutableSet<ActionType>
    private lateinit var tvInstallStatus: TextView
    private lateinit var tvAccessibilityStatus: TextView
    private lateinit var tvHistorySummary: TextView

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContentView(R.layout.activity_main)

        // Android 15 edge-to-edge safe padding so title never overlaps status bar clock
        val rootScroll = findViewById<ScrollView>(R.id.rootScrollView)
        val basePad = (20 * resources.displayMetrics.density).toInt()
        ViewCompat.setOnApplyWindowInsetsListener(rootScroll) { view, insets ->
            val bars = insets.getInsets(WindowInsetsCompat.Type.systemBars() or WindowInsetsCompat.Type.displayCutout())
            view.setPadding(
                basePad + bars.left,
                basePad + bars.top,
                basePad + bars.right,
                basePad + bars.bottom
            )
            insets
        }

        prefs = AppPreferences(this)
        historyStore = HistoryStore(this)
        workingOrder = prefs.iconOrder.toMutableList()
        workingEnabled = prefs.enabledActions.toMutableSet()

        val etCountryCode = findViewById<EditText>(R.id.etCountryCode)
        val cbStripZero = findViewById<CheckBox>(R.id.cbStripZero)
        val etStarterMsg = findViewById<EditText>(R.id.etStarterMessage)
        val cbIncludeSms = findViewById<CheckBox>(R.id.cbIncludeSms)
        tvInstallStatus = findViewById(R.id.tvInstallStatus)
        tvAccessibilityStatus = findViewById(R.id.tvAccessibilityStatus)
        tvHistorySummary = findViewById(R.id.tvHistorySummary)

        etCountryCode.setText(prefs.defaultCountryCode)
        cbStripZero.isChecked = prefs.stripTrunkZero
        etStarterMsg.setText(prefs.starterMessage)
        cbIncludeSms.isChecked = prefs.includeMessageInSms

        renderOrderList()
        refreshStatusAndHistory()

        findViewById<Button>(R.id.btnEnableOverlay).setOnClickListener {
            try {
                startActivity(Intent(Settings.ACTION_ACCESSIBILITY_SETTINGS))
            } catch (_: Exception) {
                Toast.makeText(this, "Open Settings -> Accessibility -> DirectBar", Toast.LENGTH_LONG).show()
            }
        }

        findViewById<Button>(R.id.btnPreviewPill).setOnClickListener {
            val shown = DirectBarAccessibilityService.showPreview()
            if (!shown) {
                Toast.makeText(this, "Enable Inline Floating Bar in Accessibility first.", Toast.LENGTH_SHORT).show()
            }
        }

        findViewById<Button>(R.id.btnSave).setOnClickListener {
            prefs.iconOrder = workingOrder
            prefs.enabledActions = workingEnabled
            prefs.defaultCountryCode = etCountryCode.text.toString()
            etCountryCode.setText(prefs.defaultCountryCode)
            prefs.stripTrunkZero = cbStripZero.isChecked
            prefs.starterMessage = etStarterMsg.text.toString()
            prefs.includeMessageInSms = cbIncludeSms.isChecked
            PackageChecker.syncDirectProcessTextEntries(this, prefs)
            Toast.makeText(this, "DirectBar settings saved.", Toast.LENGTH_SHORT).show()
        }

        findViewById<Button>(R.id.btnClearHistory).setOnClickListener {
            historyStore.clear()
            refreshStatusAndHistory()
            Toast.makeText(this, "Recent history cleared.", Toast.LENGTH_SHORT).show()
        }
    }

    override fun onResume() {
        super.onResume()
        if (::prefs.isInitialized && ::historyStore.isInitialized) {
            PackageChecker.syncDirectProcessTextEntries(this, prefs)
            refreshStatusAndHistory()
        }
    }

    private fun isAccessibilityEnabled(): Boolean {
        val enabledServices = Settings.Secure.getString(
            contentResolver,
            Settings.Secure.ENABLED_ACCESSIBILITY_SERVICES
        ) ?: return false
        val splitter = TextUtils.SimpleStringSplitter(':')
        splitter.setString(enabledServices)
        val expected = "\$packageName/\${DirectBarAccessibilityService::class.java.name}"
        val shortExpected = "\$packageName/.DirectBarAccessibilityService"
        while (splitter.hasNext()) {
            val service = splitter.next()
            if (service.equals(expected, ignoreCase = true) || service.equals(shortExpected, ignoreCase = true)) {
                return true
            }
        }
        return false
    }

    private fun persistActionsNow() {
        prefs.iconOrder = workingOrder
        prefs.enabledActions = workingEnabled
        PackageChecker.syncDirectProcessTextEntries(this, prefs)
    }

    private fun refreshStatusAndHistory() {
        val waInstalled = PackageChecker.isAppInstalled(this, PackageChecker.WHATSAPP_PACKAGE)
        val waBizInstalled = PackageChecker.isAppInstalled(this, PackageChecker.WHATSAPP_BUSINESS_PACKAGE)
        tvInstallStatus.text = "WhatsApp: \${if (waInstalled) "Installed" else "Not installed"}  ·  Business: \${if (waBizInstalled) "Installed" else "Not installed"}"

        val overlayActive = isAccessibilityEnabled()
        tvAccessibilityStatus.text = if (overlayActive) {
            "Inline Floating Bar: Enabled"
        } else {
            "Inline Floating Bar: Off (enable to show your custom icons directly above selected numbers)"
        }

        val items = historyStore.loadAll()
        tvHistorySummary.text = if (items.isEmpty()) {
            "No recent direct chats yet."
        } else {
            items.take(12).joinToString("\\n") { item ->
                "\${item.e164}  ·  \${ActionType.fromId(item.actionId)?.label ?: item.actionId}"
            }
        }
    }

    private fun renderOrderList() {
        val list = findViewById<LinearLayout>(R.id.orderContainer)
        list.removeAllViews()

        workingOrder.forEachIndexed { index, action ->
            val row = layoutInflater.inflate(R.layout.item_action_order, list, false)
            val cbEnabled = row.findViewById<CheckBox>(R.id.cbActionEnabled)
            cbEnabled.isChecked = action in workingEnabled
            cbEnabled.setOnClickListener {
                if (cbEnabled.isChecked) {
                    workingEnabled.add(action)
                    persistActionsNow()
                } else {
                    if (workingEnabled.size <= 1) {
                        cbEnabled.isChecked = true
                        Toast.makeText(this, "Keep at least 1 action enabled.", Toast.LENGTH_SHORT).show()
                    } else {
                        workingEnabled.remove(action)
                        persistActionsNow()
                    }
                }
            }
            row.findViewById<TextView>(R.id.tvActionName).text = "\${index + 1}. \${action.label}"
            row.findViewById<Button>(R.id.btnUp).apply {
                isEnabled = index > 0
                setOnClickListener {
                    Collections.swap(workingOrder, index, index - 1)
                    persistActionsNow()
                    renderOrderList()
                }
            }
            row.findViewById<Button>(R.id.btnDown).apply {
                isEnabled = index < workingOrder.lastIndex
                setOnClickListener {
                    Collections.swap(workingOrder, index, index + 1)
                    persistActionsNow()
                    renderOrderList()
                }
            }
            list.addView(row)
        }
    }
}
`,
    },
    {
      path: 'app/src/main/res/layout/activity_main.xml',
      language: 'xml',
      content: `<?xml version="1.0" encoding="utf-8"?>
<ScrollView xmlns:android="http://schemas.android.com/apk/res/android"
    android:id="@+id/rootScrollView"
    android:layout_width="match_parent"
    android:layout_height="match_parent"
    android:background="#F6F7F9"
    android:clipToPadding="false"
    android:padding="20dp">

    <LinearLayout
        android:layout_width="match_parent"
        android:layout_height="wrap_content"
        android:orientation="vertical">

        <TextView
            android:layout_width="wrap_content"
            android:layout_height="wrap_content"
            android:text="@string/app_name"
            android:textColor="#0F172A"
            android:textSize="26sp"
            android:textStyle="bold" />

        <TextView
            android:id="@+id/tvInstallStatus"
            android:layout_width="wrap_content"
            android:layout_height="wrap_content"
            android:layout_marginTop="6dp"
            android:textColor="#475569"
            android:textSize="13sp" />

        <TextView
            android:id="@+id/tvAccessibilityStatus"
            android:layout_width="match_parent"
            android:layout_height="wrap_content"
            android:layout_marginTop="16dp"
            android:textColor="#0F172A"
            android:textSize="14sp"
            android:textStyle="bold" />

        <TextView
            android:layout_width="match_parent"
            android:layout_height="wrap_content"
            android:layout_marginTop="4dp"
            android:text="Android 13+ sideloaded APK tip: if grayed out, open App Info -> 3 dots -> Allow restricted settings first."
            android:textColor="#475569"
            android:textSize="12sp" />

        <LinearLayout
            android:layout_width="match_parent"
            android:layout_height="wrap_content"
            android:layout_marginTop="10dp"
            android:orientation="horizontal">

            <Button
                android:id="@+id/btnEnableOverlay"
                style="?attr/materialButtonOutlinedStyle"
                android:layout_width="0dp"
                android:layout_height="46dp"
                android:layout_weight="1"
                android:text="Accessibility Settings"
                android:textSize="12sp" />

            <Button
                android:id="@+id/btnPreviewPill"
                android:layout_width="wrap_content"
                android:layout_height="46dp"
                android:layout_marginStart="8dp"
                android:backgroundTint="#0F766E"
                android:text="Preview Pill"
                android:textColor="#FFFFFF"
                android:textSize="12sp" />
        </LinearLayout>

        <TextView
            android:layout_width="wrap_content"
            android:layout_height="wrap_content"
            android:layout_marginTop="24dp"
            android:text="Action Icon Order"
            android:textColor="#0F172A"
            android:textSize="16sp"
            android:textStyle="bold" />

        <LinearLayout
            android:id="@+id/orderContainer"
            android:layout_width="match_parent"
            android:layout_height="wrap_content"
            android:layout_marginTop="8dp"
            android:orientation="vertical" />

        <TextView
            android:layout_width="wrap_content"
            android:layout_height="wrap_content"
            android:layout_marginTop="20dp"
            android:text="Default Country Code (digits only)"
            android:textColor="#0F172A"
            android:textSize="14sp" />

        <EditText
            android:id="@+id/etCountryCode"
            android:layout_width="match_parent"
            android:layout_height="48dp"
            android:layout_marginTop="6dp"
            android:hint="91"
            android:inputType="number"
            android:textColor="#0F172A"
            android:textColorHint="#64748B" />

        <CheckBox
            android:id="@+id/cbStripZero"
            android:layout_width="match_parent"
            android:layout_height="wrap_content"
            android:layout_marginTop="8dp"
            android:text="Strip leading trunk zero when adding country code"
            android:textColor="#0F172A" />

        <TextView
            android:layout_width="wrap_content"
            android:layout_height="wrap_content"
            android:layout_marginTop="16dp"
            android:text="Starter Message Template (optional)"
            android:textColor="#0F172A"
            android:textSize="14sp" />

        <EditText
            android:id="@+id/etStarterMessage"
            android:layout_width="match_parent"
            android:layout_height="wrap_content"
            android:layout_marginTop="6dp"
            android:hint="Hi, reaching out regarding..."
            android:minLines="2"
            android:textColor="#0F172A"
            android:textColorHint="#64748B" />

        <CheckBox
            android:id="@+id/cbIncludeSms"
            android:layout_width="match_parent"
            android:layout_height="wrap_content"
            android:layout_marginTop="6dp"
            android:text="Include starter message in SMS"
            android:textColor="#0F172A" />

        <Button
            android:id="@+id/btnSave"
            android:layout_width="match_parent"
            android:layout_height="48dp"
            android:layout_marginTop="16dp"
            android:backgroundTint="#0F766E"
            android:text="Save Settings"
            android:textColor="#FFFFFF" />

        <TextView
            android:layout_width="wrap_content"
            android:layout_height="wrap_content"
            android:layout_marginTop="28dp"
            android:text="Recent Direct Chats"
            android:textColor="#0F172A"
            android:textSize="16sp"
            android:textStyle="bold" />

        <TextView
            android:id="@+id/tvHistorySummary"
            android:layout_width="match_parent"
            android:layout_height="wrap_content"
            android:layout_marginTop="8dp"
            android:textColor="#475569"
            android:textSize="13sp" />

        <Button
            android:id="@+id/btnClearHistory"
            style="?attr/materialButtonOutlinedStyle"
            android:layout_width="wrap_content"
            android:layout_height="wrap_content"
            android:layout_marginTop="10dp"
            android:text="Clear History" />

    </LinearLayout>
</ScrollView>
`,
    },
    {
      path: 'app/src/main/res/layout/overlay_inline_bar.xml',
      language: 'xml',
      content: `<?xml version="1.0" encoding="utf-8"?>
<LinearLayout xmlns:android="http://schemas.android.com/apk/res/android"
    android:layout_width="wrap_content"
    android:layout_height="wrap_content"
    android:background="@drawable/bg_floating_pill"
    android:elevation="10dp"
    android:gravity="center_vertical"
    android:orientation="horizontal"
    android:paddingStart="10dp"
    android:paddingTop="8dp"
    android:paddingEnd="8dp"
    android:paddingBottom="8dp">

    <LinearLayout
        android:id="@+id/pillIconRow"
        android:layout_width="wrap_content"
        android:layout_height="wrap_content"
        android:gravity="center_vertical"
        android:orientation="horizontal" />

    <View
        android:layout_width="1dp"
        android:layout_height="24dp"
        android:layout_marginStart="8dp"
        android:layout_marginEnd="4dp"
        android:background="#33FFFFFF" />

    <ImageButton
        android:id="@+id/btnDismissPill"
        android:layout_width="34dp"
        android:layout_height="34dp"
        android:background="?android:attr/selectableItemBackgroundBorderless"
        android:contentDescription="Dismiss"
        android:padding="7dp"
        android:src="@drawable/ic_close" />

</LinearLayout>
`,
    },
    {
      path: 'app/src/main/res/layout/item_action_order.xml',
      language: 'xml',
      content: `<?xml version="1.0" encoding="utf-8"?>
<LinearLayout xmlns:android="http://schemas.android.com/apk/res/android"
    android:layout_width="match_parent"
    android:layout_height="wrap_content"
    android:layout_marginBottom="6dp"
    android:background="#FFFFFF"
    android:gravity="center_vertical"
    android:orientation="horizontal"
    android:paddingHorizontal="12dp"
    android:paddingVertical="8dp">

    <CheckBox
        android:id="@+id/cbActionEnabled"
        android:layout_width="wrap_content"
        android:layout_height="wrap_content"
        android:minWidth="0dp"
        android:paddingEnd="6dp" />

    <TextView
        android:id="@+id/tvActionName"
        android:layout_width="0dp"
        android:layout_height="wrap_content"
        android:layout_weight="1"
        android:textColor="#0F172A"
        android:textSize="14sp" />

    <Button
        android:id="@+id/btnUp"
        style="?attr/materialButtonOutlinedStyle"
        android:layout_width="44dp"
        android:layout_height="40dp"
        android:insetLeft="0dp"
        android:insetRight="0dp"
        android:minWidth="0dp"
        android:padding="0dp"
        android:text="↑" />

    <Button
        android:id="@+id/btnDown"
        style="?attr/materialButtonOutlinedStyle"
        android:layout_width="44dp"
        android:layout_height="40dp"
        android:layout_marginStart="6dp"
        android:insetLeft="0dp"
        android:insetRight="0dp"
        android:minWidth="0dp"
        android:padding="0dp"
        android:text="↓" />

</LinearLayout>
`,
    },
    {
      path: 'app/src/main/res/xml/accessibility_service_config.xml',
      language: 'xml',
      content: `<?xml version="1.0" encoding="utf-8"?>
<accessibility-service xmlns:android="http://schemas.android.com/apk/res/android"
    android:accessibilityEventTypes="typeViewTextSelectionChanged|typeWindowContentChanged|typeWindowStateChanged"
    android:accessibilityFeedbackType="feedbackGeneric"
    android:accessibilityFlags="flagDefault|flagRetrieveInteractiveWindows"
    android:canRetrieveWindowContent="true"
    android:description="@string/accessibility_service_description"
    android:notificationTimeout="80" />
`,
    },
    {
      path: 'app/src/main/res/values/strings.xml',
      language: 'xml',
      highlightsSettings: true,
      content: `<resources>
    <string name="app_name">DirectBar</string>
    <string name="action_whatsapp">WhatsApp</string>
    <string name="action_whatsapp_business">WhatsApp Business</string>
    <string name="default_starter_message">${escapeXml(settings.starterMessage)}</string>
    <string name="accessibility_service_description">Shows a compact inline floating bar with your custom-ordered Call, Contact, Message, WhatsApp, and WhatsApp Business icons when you select a phone number.</string>
</resources>
`,
    },
    {
      path: 'app/src/main/res/values/themes.xml',
      language: 'xml',
      content: `<resources>
    <style name="Theme.DirectBar" parent="Theme.Material3.Light.NoActionBar">
        <item name="colorPrimary">#0F766E</item>
        <item name="colorOnPrimary">#FFFFFF</item>
        <item name="android:windowBackground">#F6F7F9</item>
        <item name="android:statusBarColor">#F6F7F9</item>
        <item name="android:windowLightStatusBar">true</item>
    </style>
</resources>
`,
    },
    {
      path: 'app/src/main/res/drawable/bg_floating_pill.xml',
      language: 'xml',
      content: `<?xml version="1.0" encoding="utf-8"?>
<shape xmlns:android="http://schemas.android.com/apk/res/android"
    android:shape="rectangle">
    <solid android:color="#F01E232B" />
    <stroke
        android:width="1dp"
        android:color="#26FFFFFF" />
    <corners android:radius="999dp" />
</shape>
`,
    },
    {
      path: 'app/src/main/res/drawable/bg_icon_circle.xml',
      language: 'xml',
      content: `<?xml version="1.0" encoding="utf-8"?>
<shape xmlns:android="http://schemas.android.com/apk/res/android"
    android:shape="oval">
    <solid android:color="#0F766E" />
</shape>
`,
    },
    {
      path: 'app/src/main/res/drawable/ic_close.xml',
      language: 'xml',
      content: `<vector xmlns:android="http://schemas.android.com/apk/res/android"
    android:width="24dp"
    android:height="24dp"
    android:viewportWidth="24"
    android:viewportHeight="24">
    <path
        android:fillColor="#CBD5E1"
        android:pathData="M19,6.41L17.59,5 12,10.59 6.41,5 5,6.41 10.59,12 5,17.59 6.41,19 12,13.41 17.59,19 19,17.59 13.41,12z" />
</vector>
`,
    },
    {
      path: 'app/src/main/res/drawable/ic_launcher.xml',
      language: 'xml',
      content: `<vector xmlns:android="http://schemas.android.com/apk/res/android"
    android:width="48dp"
    android:height="48dp"
    android:viewportWidth="48"
    android:viewportHeight="48">
    <path
        android:fillColor="#0F766E"
        android:pathData="M12,4h24a8,8 0 0,1 8,8v24a8,8 0 0,1 -8,8H12a8,8 0 0,1 -8,-8V12a8,8 0 0,1 8,-8z" />
    <path
        android:fillColor="#FFFFFF"
        android:pathData="M15,15h18a3,3 0 0,1 3,3v11a3,3 0 0,1 -3,3H21l-6,5v-5h0a3,3 0 0,1 -3,-3V18a3,3 0 0,1 3,-3z" />
</vector>
`,
    },
    {
      path: 'app/src/main/res/drawable/ic_action_call.xml',
      language: 'xml',
      content: `<vector xmlns:android="http://schemas.android.com/apk/res/android"
    android:width="24dp"
    android:height="24dp"
    android:viewportWidth="24"
    android:viewportHeight="24">
    <path
        android:fillColor="#FFFFFF"
        android:pathData="M6.62,10.79a15.05,15.05 0 0,0 6.59,6.59l2.2,-2.2c0.27,-0.27 0.67,-0.36 1.02,-0.24 1.12,0.37 2.33,0.57 3.57,0.57 0.55,0 1,0.45 1,1V20c0,0.55 -0.45,1 -1,1C10.61,21 3,13.39 3,4c0,-0.55 0.45,-1 1,-1h3.5c0.55,0 1,0.45 1,1 0,1.25 0.2,2.45 0.57,3.57 0.11,0.35 0.03,0.74 -0.25,1.02l-2.2,2.2z" />
</vector>
`,
    },
    {
      path: 'app/src/main/res/drawable/ic_action_contact.xml',
      language: 'xml',
      content: `<vector xmlns:android="http://schemas.android.com/apk/res/android"
    android:width="24dp"
    android:height="24dp"
    android:viewportWidth="24"
    android:viewportHeight="24">
    <path
        android:fillColor="#FFFFFF"
        android:pathData="M15,12c2.21,0 4,-1.79 4,-4s-1.79,-4 -4,-4 -4,1.79 -4,4 1.79,4 4,4zM6,10V7H4v3H1v2h3v3h2v-3h3v-2H6zM15,14c-2.67,0 -8,1.34 -8,4v2h16v-2c0,-2.66 -5.33,-4 -8,-4z" />
</vector>
`,
    },
    {
      path: 'app/src/main/res/drawable/ic_action_sms.xml',
      language: 'xml',
      content: `<vector xmlns:android="http://schemas.android.com/apk/res/android"
    android:width="24dp"
    android:height="24dp"
    android:viewportWidth="24"
    android:viewportHeight="24">
    <path
        android:fillColor="#FFFFFF"
        android:pathData="M20,2H4C2.9,2 2,2.9 2,4v18l4,-4h14c1.1,0 2,-0.9 2,-2V4C22,2.9 21.1,2 20,2zM9,11H7V9h2V11zM13,11h-2V9h2V11zM17,11h-2V9h2V11z" />
</vector>
`,
    },
    {
      path: 'app/src/main/res/drawable/ic_action_whatsapp.xml',
      language: 'xml',
      content: `<vector xmlns:android="http://schemas.android.com/apk/res/android"
    android:width="24dp"
    android:height="24dp"
    android:viewportWidth="24"
    android:viewportHeight="24">
    <path
        android:fillColor="#FFFFFF"
        android:pathData="M12.04,2C6.58,2 2.13,6.45 2.13,11.91c0,1.75 0.46,3.45 1.32,4.95L2.05,22l5.25,-1.38c1.45,0.79 3.08,1.21 4.74,1.21 5.46,0 9.91,-4.45 9.91,-9.91S17.5,2 12.04,2zM17.46,15.89c-0.23,0.65 -1.35,1.25 -1.87,1.33 -0.49,0.07 -1.11,0.1 -1.79,-0.12 -0.41,-0.13 -0.94,-0.3 -1.62,-0.59 -2.85,-1.23 -4.71,-4.11 -4.85,-4.3 -0.14,-0.19 -1.15,-1.53 -1.15,-2.92s0.73,-2.07 0.99,-2.35c0.26,-0.28 0.56,-0.35 0.75,-0.35h0.54c0.17,0 0.4,-0.06 0.63,0.48 0.23,0.56 0.79,1.93 0.86,2.07 0.07,0.14 0.12,0.3 0.02,0.49 -0.09,0.19 -0.14,0.3 -0.28,0.47 -0.14,0.16 -0.29,0.36 -0.42,0.49 -0.14,0.14 -0.28,0.29 -0.12,0.56 0.16,0.28 0.73,1.2 1.56,1.94 1.07,0.96 1.98,1.25 2.26,1.39 0.28,0.14 0.44,0.12 0.61,-0.07 0.16,-0.19 0.7,-0.82 0.89,-1.1 0.19,-0.28 0.37,-0.23 0.63,-0.14 0.26,0.09 1.63,0.77 1.91,0.91 0.28,0.14 0.47,0.21 0.54,0.33 0.07,0.12 0.07,0.68 -0.16,1.33z" />
</vector>
`,
    },
    {
      path: 'app/src/main/res/drawable/ic_action_whatsapp_business.xml',
      language: 'xml',
      content: `<vector xmlns:android="http://schemas.android.com/apk/res/android"
    android:width="24dp"
    android:height="24dp"
    android:viewportWidth="24"
    android:viewportHeight="24">
    <path
        android:fillColor="#FFFFFF"
        android:pathData="M12.04,2C6.58,2 2.13,6.45 2.13,11.91c0,1.75 0.46,3.45 1.32,4.95L2.05,22l5.25,-1.38c1.45,0.79 3.08,1.21 4.74,1.21 5.46,0 9.91,-4.45 9.91,-9.91S17.5,2 12.04,2zM13.3,16.2H9.2V7.8h3.7c1.6,0 2.7,0.85 2.7,2.2 0,0.88 -0.45,1.5 -1.12,1.82 0.88,0.28 1.45,0.96 1.45,1.98 0,1.52 -1.08,2.4 -2.63,2.4zM11.1,9.3v1.8h1.55c0.64,0 1.04,-0.34 1.04,-0.9s-0.4,-0.9 -1.04,-0.9H11.1zM11.1,12.5v2.15h1.85c0.72,0 1.15,-0.38 1.15,-1.08 0,-0.69 -0.45,-1.07 -1.18,-1.07H11.1z" />
</vector>
`,
    },
  ];
}

export async function downloadProjectZip(settings: AppSettings): Promise<number> {
  const zip = new JSZip();
  const root = zip.folder('DirectBar-Android');
  const files = generateAndroidProjectFiles(settings);

  for (const file of files) {
    root?.file(file.path, file.content);
  }

  const blob = await zip.generateAsync({ type: 'blob' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = 'DirectBar-Android.zip';
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return files.length;
}
