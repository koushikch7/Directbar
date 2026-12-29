package com.directbar.app

import android.accessibilityservice.AccessibilityService
import android.content.res.ColorStateList
import android.graphics.Color
import android.graphics.PixelFormat
import android.graphics.Rect
import android.view.Gravity
import android.view.LayoutInflater
import android.view.View
import android.view.WindowManager
import android.view.accessibility.AccessibilityEvent
import android.widget.ImageButton
import android.widget.LinearLayout
import androidx.core.view.ViewCompat

/**
 * Displays a compact dark inline floating pill containing all visible actions
 * (Call, Contact, Message, WhatsApp, WhatsApp Business) in the user's exact order
 * right above any selected phone number — with no overflow menu or bottom-sheet popup.
 */
class DirectBarAccessibilityService : AccessibilityService() {

    private var windowManager: WindowManager? = null
    private var overlayView: View? = null
    private var lastShownNumber: String? = null

    override fun onServiceConnected() {
        super.onServiceConnected()
        windowManager = getSystemService(WINDOW_SERVICE) as WindowManager
    }

    override fun onAccessibilityEvent(event: AccessibilityEvent?) {
        event ?: return

        when (event.eventType) {
            AccessibilityEvent.TYPE_WINDOW_STATE_CHANGED -> {
                val pkg = event.packageName?.toString().orEmpty()
                if (pkg == packageName) return
                hideOverlay()
            }

            AccessibilityEvent.TYPE_VIEW_TEXT_SELECTION_CHANGED -> {
                val pkg = event.packageName?.toString().orEmpty()
                if (pkg == packageName) {
                    hideOverlay()
                    return
                }

                val fullText = event.text.joinToString(" ").ifEmpty {
                    event.source?.text?.toString().orEmpty()
                }
                val from = event.fromIndex
                val to = event.toIndex

                if (from < 0 || to <= from || to > fullText.length) {
                    hideOverlay()
                    return
                }

                val selected = fullText.substring(from, to).trim()
                val prefs = AppPreferences(this)
                val parsed = PhoneNumberParser.parse(
                    rawInput = selected,
                    defaultCountryCode = prefs.defaultCountryCode,
                    stripTrunkZero = prefs.stripTrunkZero
                )

                if (!parsed.valid) {
                    hideOverlay()
                    return
                }

                val anchor = Rect()
                event.source?.getBoundsInScreen(anchor)
                showOverlay(parsed, anchor, prefs)
            }
        }
    }

    private fun showOverlay(parsed: ParsedNumber, anchor: Rect, prefs: AppPreferences) {
        if (overlayView != null && lastShownNumber == parsed.e164) return
        hideOverlay()

        val wm = windowManager ?: return
        val visibleActions = PackageChecker.getVisibleActions(this, prefs)
        if (visibleActions.isEmpty()) return

        val density = resources.displayMetrics.density
        val pill = LayoutInflater.from(this).inflate(R.layout.overlay_inline_bar, null)
        val row = pill.findViewById<LinearLayout>(R.id.pillIconRow)
        val historyStore = HistoryStore(this)

        val sizePx = (40 * density).toInt()
        val gapPx = (8 * density).toInt()
        val padPx = (9 * density).toInt()

        visibleActions.forEachIndexed { idx, action ->
            val btn = ImageButton(this).apply {
                layoutParams = LinearLayout.LayoutParams(sizePx, sizePx).apply {
                    if (idx > 0) marginStart = gapPx
                }
                setBackgroundResource(R.drawable.bg_icon_circle)
                ViewCompat.setBackgroundTintList(this, ColorStateList.valueOf(action.colorHex))
                setImageResource(
                    when (action) {
                        ActionType.CALL -> R.drawable.ic_action_call
                        ActionType.CONTACT -> R.drawable.ic_action_contact
                        ActionType.SMS -> R.drawable.ic_action_sms
                        ActionType.WHATSAPP -> R.drawable.ic_action_whatsapp
                        ActionType.WHATSAPP_BUSINESS -> R.drawable.ic_action_whatsapp_business
                    }
                )
                setColorFilter(Color.WHITE)
                setPadding(padPx, padPx, padPx, padPx)
                scaleType = android.widget.ImageView.ScaleType.FIT_CENTER
                contentDescription = action.label
                setOnClickListener {
                    hideOverlay()
                    ActionExecutor.launch(
                        context = this@DirectBarAccessibilityService,
                        action = action,
                        parsed = parsed,
                        prefs = prefs,
                        historyStore = historyStore
                    )
                }
            }
            row.addView(btn)
        }

        pill.findViewById<ImageButton>(R.id.btnDismissPill).setOnClickListener {
            hideOverlay()
        }

        // Measure to position cleanly above the selected phone number
        val spec = View.MeasureSpec.makeMeasureSpec(0, View.MeasureSpec.UNSPECIFIED)
        pill.measure(spec, spec)
        val pillWidth = pill.measuredWidth
        val pillHeight = pill.measuredHeight

        val screenWidth = resources.displayMetrics.widthPixels
        val marginPx = (16 * density).toInt()
        val offsetAbovePx = (64 * density).toInt()
        val minTopPx = (48 * density).toInt()

        val posX = ((screenWidth - pillWidth) / 2).coerceAtLeast(marginPx)
        val posY = if (!anchor.isEmpty) {
            (anchor.top - pillHeight - offsetAbovePx).coerceAtLeast(minTopPx)
        } else {
            (resources.displayMetrics.heightPixels * 0.28f).toInt()
        }

        val params = WindowManager.LayoutParams(
            WindowManager.LayoutParams.WRAP_CONTENT,
            WindowManager.LayoutParams.WRAP_CONTENT,
            WindowManager.LayoutParams.TYPE_ACCESSIBILITY_OVERLAY,
            WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE or
                WindowManager.LayoutParams.FLAG_NOT_TOUCH_MODAL or
                WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN,
            PixelFormat.TRANSLUCENT
        ).apply {
            gravity = Gravity.TOP or Gravity.START
            x = posX
            y = posY
        }

        try {
            wm.addView(pill, params)
            overlayView = pill
            lastShownNumber = parsed.e164
        } catch (_: Exception) {
            overlayView = null
            lastShownNumber = null
        }
    }

    private fun hideOverlay() {
        val view = overlayView ?: return
        try {
            windowManager?.removeView(view)
        } catch (_: Exception) {
            // View already detached
        } finally {
            overlayView = null
            lastShownNumber = null
        }
    }

    override fun onInterrupt() {
        hideOverlay()
    }

    override fun onDestroy() {
        hideOverlay()
        super.onDestroy()
    }
}
