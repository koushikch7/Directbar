package com.directbar.app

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
