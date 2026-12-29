package com.directbar.app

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
        val expected = "$packageName/${DirectBarAccessibilityService::class.java.name}"
        val shortExpected = "$packageName/.DirectBarAccessibilityService"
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
        tvInstallStatus.text = "WhatsApp: ${if (waInstalled) "Installed" else "Not installed"}  ·  Business: ${if (waBizInstalled) "Installed" else "Not installed"}"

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
            items.take(12).joinToString("\n") { item ->
                "${item.e164}  ·  ${ActionType.fromId(item.actionId)?.label ?: item.actionId}"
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
            row.findViewById<TextView>(R.id.tvActionName).text = "${index + 1}. ${action.label}"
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
