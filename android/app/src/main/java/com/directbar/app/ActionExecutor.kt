package com.directbar.app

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
            ActionType.CALL -> Intent(Intent.ACTION_DIAL, Uri.parse("tel:${parsed.e164}"))

            ActionType.CONTACT -> Intent(Intent.ACTION_INSERT).apply {
                type = ContactsContract.Contacts.CONTENT_TYPE
                putExtra(ContactsContract.Intents.Insert.PHONE, parsed.e164)
            }

            ActionType.SMS -> {
                val smsUri = Uri.parse("smsto:${parsed.e164}")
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
                    Toast.makeText(context, "${action.label} is not installed.", Toast.LENGTH_SHORT).show()
                    return false
                }
                val encodedMsg = if (resolvedMsg.isNotEmpty()) {
                    "&text=" + URLEncoder.encode(resolvedMsg, "UTF-8").replace("+", "%20")
                } else {
                    ""
                }
                val uri = Uri.parse("https://api.whatsapp.com/send?phone=${parsed.waDigits}$encodedMsg")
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
            Toast.makeText(context, "No compatible app found for ${action.label}.", Toast.LENGTH_SHORT).show()
            false
        }
    }
}
