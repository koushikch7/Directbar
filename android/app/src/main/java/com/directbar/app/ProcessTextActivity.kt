package com.directbar.app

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
