package com.directbar.app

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
        tvInstallStatus.text = "WhatsApp: ${if (waInstalled) "Installed" else "Not installed"}  ·  Business: ${if (waBizInstalled) "Installed" else "Not installed"}"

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
            row.findViewById<TextView>(R.id.tvActionName).text = "${index + 1}. ${action.label}"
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
