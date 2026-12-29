package com.directbar.app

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
