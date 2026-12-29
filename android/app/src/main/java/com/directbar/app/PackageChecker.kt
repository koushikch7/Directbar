package com.directbar.app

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
