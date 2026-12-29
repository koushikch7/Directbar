package com.directbar.app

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
