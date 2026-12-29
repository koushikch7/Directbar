package com.directbar.app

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
        private val DEFAULT_ORDER_LIST = listOf("call", "sms", "whatsapp", "whatsapp_business")
        private val DEFAULT_ORDER_CSV = DEFAULT_ORDER_LIST.joinToString(",")
        const val DEFAULT_COUNTRY_CODE = "91"
        const val DEFAULT_STRIP_ZERO = true
        const val DEFAULT_STARTER_MESSAGE = "Hi, I am reaching out regarding your inquiry."
        const val DEFAULT_INCLUDE_SMS_MSG = false
    }
}
