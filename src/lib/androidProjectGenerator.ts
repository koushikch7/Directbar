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

DirectBar adds a fast **Call, SMS, WhatsApp, and WhatsApp Business** floating action bar to Android's system-wide text selection menu (\`ACTION_PROCESS_TEXT\`). It checks whether WhatsApp (\`com.whatsapp\`) and WhatsApp Business (\`com.whatsapp.w4b\`) are installed before showing their icons, and lets you choose the exact icon order.

## Pre-Configured Defaults (Baked From Your Studio Session)
- **Icon Order:** ${settings.iconOrder.join(' -> ')}
- **Default Country Code:** +${settings.defaultCountryCode}
- **Strip Leading Trunk Zero:** ${settings.stripTrunkZero ? 'Enabled' : 'Disabled'}
- **Starter Message:** ${settings.starterMessage ? `"${settings.starterMessage}"` : '(None)'}
- **Include Message in SMS:** ${settings.includeMessageInSms ? 'Enabled' : 'Disabled'}

## Compatibility
- **Minimum SDK:** Android 6.0 Marshmallow (API 23)
- **Target SDK:** Android 15 (API 35)
- **Works across:** Pixel, Samsung One UI, Xiaomi HyperOS, OnePlus/OxygenOS, Motorola, and Android tablets.
- **Android 11+ Package Visibility:** Declares explicit \`<queries>\` entries in \`AndroidManifest.xml\` for \`com.whatsapp\` and \`com.whatsapp.w4b\`.

## Option A: Get an Installable APK Without Installing Android Studio (Recommended)
This project includes a ready-to-run GitHub Actions workflow (\`.github/workflows/build-apk.yml\`).
1. Extract this ZIP archive.
2. Create a new free repository on **GitHub** (public or private) and upload all extracted files (make sure the \`.github\` folder is included).
3. Open the **Actions** tab in your GitHub repository — the **Build DirectBar Android APK** workflow runs automatically (~2 minutes).
4. Once it finishes with a green checkmark, click the workflow run and download **DirectBar-debug-apk** under **Artifacts**.
5. Unzip it on your Android phone, tap \`app-debug.apk\`, allow "Install unknown apps" when prompted, and install.

## Option B: Build APK Locally in Android Studio
1. Extract this ZIP folder anywhere on your computer.
2. Open **Android Studio** (Ladybug or newer) and select **Open**, then pick the extracted \`DirectBar-Android\` folder.
3. Wait for Gradle Sync to finish.
4. Connect your Android phone with **USB Debugging** enabled and press **Run**, or generate an APK via **Build -> Build Bundle(s) / APK(s) -> Build APK(s)**.

## How to Use on Your Phone
1. Highlight any phone number in Chrome, Gmail, Messages, PDF reader, or Notes.
2. Tap **DirectBar** in the floating text selection bar (on some devices, tap the three dots **⋮** overflow menu first).
3. DirectBar checks which WhatsApp apps are installed right now, hides any uninstalled one, and opens your custom-ordered icon bar instantly.
4. Open the **DirectBar** app icon anytime to reorder icons, change the default country code, edit your starter message, or view local recent history.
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
        versionCode = 1
        versionName = "1.0.0"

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

        <!-- Main settings & history activity -->
        <activity
            android:name=".MainActivity"
            android:exported="true"
            android:windowSoftInputMode="adjustResize">
            <intent-filter>
                <action android:name="android.intent.action.MAIN" />
                <category android:name="android.intent.category.LAUNCHER" />
            </intent-filter>
        </activity>

        <!-- Floats cleanly over any app when user selects a phone number -->
        <activity
            android:name=".ProcessTextActivity"
            android:excludeFromRecents="true"
            android:exported="true"
            android:label="@string/process_text_label"
            android:noHistory="true"
            android:taskAffinity=""
            android:theme="@style/Theme.DirectBar.Overlay">
            <intent-filter>
                <action android:name="android.intent.action.PROCESS_TEXT" />
                <category android:name="android.intent.category.DEFAULT" />
                <data android:mimeType="text/plain" />
            </intent-filter>
        </activity>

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

enum class ActionType(val id: String, val label: String, val packageName: String?) {
    CALL("call", "Call", null),
    SMS("sms", "SMS", null),
    WHATSAPP("whatsapp", "WhatsApp", "com.whatsapp"),
    WHATSAPP_BUSINESS("whatsapp_business", "Business", "com.whatsapp.w4b");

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
        private const val KEY_COUNTRY_CODE = "default_country_code"
        private const val KEY_STRIP_ZERO = "strip_trunk_zero"
        private const val KEY_STARTER_MESSAGE = "starter_message"
        private const val KEY_INCLUDE_SMS_MSG = "include_message_in_sms"

        // Pre-configured from your DirectBar Studio session
        private val DEFAULT_ORDER_LIST = listOf(${defaultOrderKotlin})
        private val DEFAULT_ORDER_CSV = DEFAULT_ORDER_LIST.joinToString(",")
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

import android.content.Context
import android.content.pm.PackageManager
import android.os.Build

object PackageChecker {
    const val WHATSAPP_PACKAGE = "com.whatsapp"
    const val WHATSAPP_BUSINESS_PACKAGE = "com.whatsapp.w4b"

    /**
     * Checks whether a given Android package is installed and enabled.
     * Works safely from Android 6.0 (API 23) through Android 15 (API 35)
     * when paired with <queries> in AndroidManifest.xml.
     */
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
     * Filters the user's custom icon order so uninstalled WhatsApp apps are hidden
     * while Call and SMS always remain visible.
     */
    fun getVisibleActions(context: Context, order: List<ActionType>): List<ActionType> {
        val hasWhatsApp = isAppInstalled(context, WHATSAPP_PACKAGE)
        val hasBusiness = isAppInstalled(context, WHATSAPP_BUSINESS_PACKAGE)

        return order.filter { action ->
            when (action) {
                ActionType.WHATSAPP -> hasWhatsApp
                ActionType.WHATSAPP_BUSINESS -> hasBusiness
                ActionType.CALL, ActionType.SMS -> true
            }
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
                    messageSent = if (action == ActionType.CALL || (action == ActionType.SMS && !prefs.includeMessageInSms)) "" else resolvedMsg,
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
      path: 'app/src/main/java/com/directbar/app/ProcessTextActivity.kt',
      language: 'kotlin',
      content: `package com.directbar.app

import android.content.Intent
import android.os.Bundle
import android.view.Gravity
import android.view.LayoutInflater
import android.view.ViewGroup
import android.widget.ImageView
import android.widget.LinearLayout
import android.widget.TextView
import android.widget.Toast
import androidx.appcompat.app.AppCompatActivity

/**
 * Launched when the user highlights a phone number anywhere on Android
 * and selects "DirectBar" from the floating text selection toolbar.
 */
class ProcessTextActivity : AppCompatActivity() {

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        val selectedText = intent.getCharSequenceExtra(Intent.EXTRA_PROCESS_TEXT)?.toString().orEmpty()
        val prefs = AppPreferences(this)
        val parsed = PhoneNumberParser.parse(
            rawInput = selectedText,
            defaultCountryCode = prefs.defaultCountryCode,
            stripTrunkZero = prefs.stripTrunkZero
        )

        if (!parsed.valid) {
            Toast.makeText(this, parsed.error ?: "Invalid phone number", Toast.LENGTH_SHORT).show()
            finish()
            return
        }

        setContentView(R.layout.dialog_action_bar)
        window?.setLayout(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT)
        window?.setGravity(Gravity.BOTTOM)
        setFinishOnTouchOutside(true)

        findViewById<TextView>(R.id.tvPhoneNumber).text = parsed.e164
        findViewById<TextView>(R.id.btnDismiss).setOnClickListener { finish() }

        val container = findViewById<LinearLayout>(R.id.actionRow)
        val historyStore = HistoryStore(this)
        val visibleActions = PackageChecker.getVisibleActions(this, prefs.iconOrder)

        val inflater = LayoutInflater.from(this)
        visibleActions.forEach { action ->
            val tile = inflater.inflate(R.layout.item_action_tile, container, false)
            val icon = tile.findViewById<ImageView>(R.id.actionIcon)
            val label = tile.findViewById<TextView>(R.id.actionLabel)

            label.text = action.label
            icon.setImageResource(
                when (action) {
                    ActionType.CALL -> R.drawable.ic_action_call
                    ActionType.SMS -> R.drawable.ic_action_sms
                    ActionType.WHATSAPP -> R.drawable.ic_action_whatsapp
                    ActionType.WHATSAPP_BUSINESS -> R.drawable.ic_action_whatsapp_business
                }
            )

            tile.setOnClickListener {
                ActionExecutor.launch(this, action, parsed, prefs, historyStore)
                finish()
            }

            container.addView(tile)
        }
    }
}
`,
    },
    {
      path: 'app/src/main/java/com/directbar/app/MainActivity.kt',
      language: 'kotlin',
      content: `package com.directbar.app

import android.os.Bundle
import android.widget.Button
import android.widget.CheckBox
import android.widget.EditText
import android.widget.LinearLayout
import android.widget.TextView
import android.widget.Toast
import androidx.appcompat.app.AppCompatActivity
import java.util.Collections

class MainActivity : AppCompatActivity() {

    private lateinit var prefs: AppPreferences
    private lateinit var historyStore: HistoryStore
    private lateinit var workingOrder: MutableList<ActionType>
    private lateinit var tvInstallStatus: TextView
    private lateinit var tvHistorySummary: TextView

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContentView(R.layout.activity_main)

        prefs = AppPreferences(this)
        historyStore = HistoryStore(this)
        workingOrder = prefs.iconOrder.toMutableList()

        val etCountryCode = findViewById<EditText>(R.id.etCountryCode)
        val cbStripZero = findViewById<CheckBox>(R.id.cbStripZero)
        val etStarterMsg = findViewById<EditText>(R.id.etStarterMessage)
        val cbIncludeSms = findViewById<CheckBox>(R.id.cbIncludeSms)
        tvInstallStatus = findViewById(R.id.tvInstallStatus)
        tvHistorySummary = findViewById(R.id.tvHistorySummary)

        etCountryCode.setText(prefs.defaultCountryCode)
        cbStripZero.isChecked = prefs.stripTrunkZero
        etStarterMsg.setText(prefs.starterMessage)
        cbIncludeSms.isChecked = prefs.includeMessageInSms

        renderOrderList()
        refreshStatusAndHistory()

        findViewById<Button>(R.id.btnSave).setOnClickListener {
            prefs.iconOrder = workingOrder
            prefs.defaultCountryCode = etCountryCode.text.toString()
            etCountryCode.setText(prefs.defaultCountryCode)
            prefs.stripTrunkZero = cbStripZero.isChecked
            prefs.starterMessage = etStarterMsg.text.toString()
            prefs.includeMessageInSms = cbIncludeSms.isChecked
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
            refreshStatusAndHistory()
        }
    }

    private fun refreshStatusAndHistory() {
        val waInstalled = PackageChecker.isAppInstalled(this, PackageChecker.WHATSAPP_PACKAGE)
        val waBizInstalled = PackageChecker.isAppInstalled(this, PackageChecker.WHATSAPP_BUSINESS_PACKAGE)
        tvInstallStatus.text = "WhatsApp: \${if (waInstalled) "Installed" else "Not installed"}  ·  Business: \${if (waBizInstalled) "Installed" else "Not installed"}"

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
            row.findViewById<TextView>(R.id.tvActionName).text = "\${index + 1}. \${action.label}"
            row.findViewById<Button>(R.id.btnUp).apply {
                isEnabled = index > 0
                setOnClickListener {
                    Collections.swap(workingOrder, index, index - 1)
                    renderOrderList()
                }
            }
            row.findViewById<Button>(R.id.btnDown).apply {
                isEnabled = index < workingOrder.lastIndex
                setOnClickListener {
                    Collections.swap(workingOrder, index, index + 1)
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
    android:layout_width="match_parent"
    android:layout_height="match_parent"
    android:background="#F6F7F9"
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
            android:inputType="number" />

        <CheckBox
            android:id="@+id/cbStripZero"
            android:layout_width="match_parent"
            android:layout_height="wrap_content"
            android:layout_marginTop="8dp"
            android:text="Strip leading trunk zero when adding country code" />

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
            android:minLines="2" />

        <CheckBox
            android:id="@+id/cbIncludeSms"
            android:layout_width="match_parent"
            android:layout_height="wrap_content"
            android:layout_marginTop="6dp"
            android:text="Include starter message in SMS" />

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
      path: 'app/src/main/res/layout/dialog_action_bar.xml',
      language: 'xml',
      content: `<?xml version="1.0" encoding="utf-8"?>
<LinearLayout xmlns:android="http://schemas.android.com/apk/res/android"
    android:layout_width="match_parent"
    android:layout_height="wrap_content"
    android:background="@drawable/bg_bottom_sheet"
    android:elevation="12dp"
    android:orientation="vertical"
    android:padding="20dp">

    <LinearLayout
        android:layout_width="match_parent"
        android:layout_height="wrap_content"
        android:gravity="center_vertical"
        android:orientation="horizontal">

        <TextView
            android:id="@+id/tvPhoneNumber"
            android:layout_width="0dp"
            android:layout_height="wrap_content"
            android:layout_weight="1"
            android:fontFamily="monospace"
            android:textColor="#0F172A"
            android:textSize="17sp"
            android:textStyle="bold" />

        <TextView
            android:id="@+id/btnDismiss"
            android:layout_width="wrap_content"
            android:layout_height="wrap_content"
            android:padding="8dp"
            android:text="Close"
            android:textColor="#64748B"
            android:textSize="13sp" />
    </LinearLayout>

    <LinearLayout
        android:id="@+id/actionRow"
        android:layout_width="match_parent"
        android:layout_height="wrap_content"
        android:layout_marginTop="16dp"
        android:gravity="center"
        android:orientation="horizontal" />

</LinearLayout>
`,
    },
    {
      path: 'app/src/main/res/layout/item_action_tile.xml',
      language: 'xml',
      content: `<?xml version="1.0" encoding="utf-8"?>
<LinearLayout xmlns:android="http://schemas.android.com/apk/res/android"
    android:layout_width="0dp"
    android:layout_height="wrap_content"
    android:layout_weight="1"
    android:background="?attr/selectableItemBackgroundBorderless"
    android:clickable="true"
    android:focusable="true"
    android:gravity="center"
    android:minHeight="68dp"
    android:orientation="vertical"
    android:padding="8dp">

    <ImageView
        android:id="@+id/actionIcon"
        android:layout_width="36dp"
        android:layout_height="36dp"
        android:contentDescription="Action icon" />

    <TextView
        android:id="@+id/actionLabel"
        android:layout_width="wrap_content"
        android:layout_height="wrap_content"
        android:layout_marginTop="6dp"
        android:maxLines="1"
        android:textColor="#0F172A"
        android:textSize="12sp" />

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
      path: 'app/src/main/res/values/strings.xml',
      language: 'xml',
      highlightsSettings: true,
      content: `<resources>
    <string name="app_name">DirectBar</string>
    <string name="process_text_label">DirectBar</string>
    <string name="default_starter_message">${escapeXml(settings.starterMessage)}</string>
</resources>
`,
    },
    {
      path: 'app/src/main/res/values/themes.xml',
      language: 'xml',
      content: `<resources>
    <style name="Theme.DirectBar" parent="Theme.Material3.DayNight.NoActionBar">
        <item name="colorPrimary">#0F766E</item>
    </style>

    <style name="Theme.DirectBar.Overlay" parent="Theme.Material3.DayNight.Dialog">
        <item name="android:windowIsTranslucent">true</item>
        <item name="android:windowBackground">@android:color/transparent</item>
        <item name="android:backgroundDimEnabled">true</item>
        <item name="android:backgroundDimAmount">0.35</item>
        <item name="windowNoTitle">true</item>
        <item name="android:windowNoTitle">true</item>
    </style>
</resources>
`,
    },
    {
      path: 'app/src/main/res/drawable/bg_bottom_sheet.xml',
      language: 'xml',
      content: `<?xml version="1.0" encoding="utf-8"?>
<shape xmlns:android="http://schemas.android.com/apk/res/android"
    android:shape="rectangle">
    <solid android:color="#FFFFFF" />
    <corners
        android:topLeftRadius="24dp"
        android:topRightRadius="24dp" />
</shape>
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
        android:fillColor="#2563EB"
        android:pathData="M6.62,10.79a15.05,15.05 0 0,0 6.59,6.59l2.2,-2.2c0.27,-0.27 0.67,-0.36 1.02,-0.24 1.12,0.37 2.33,0.57 3.57,0.57 0.55,0 1,0.45 1,1V20c0,0.55 -0.45,1 -1,1C10.61,21 3,13.39 3,4c0,-0.55 0.45,-1 1,-1h3.5c0.55,0 1,0.45 1,1 0,1.25 0.2,2.45 0.57,3.57 0.11,0.35 0.03,0.74 -0.25,1.02l-2.2,2.2z" />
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
        android:fillColor="#4F46E5"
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
        android:fillColor="#16A34A"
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
        android:fillColor="#0D9488"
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
