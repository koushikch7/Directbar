package com.directbar.app

import android.accessibilityservice.AccessibilityService
import android.content.res.ColorStateList
import android.graphics.Color
import android.graphics.PixelFormat
import android.graphics.Rect
import android.os.Handler
import android.os.Looper
import android.view.Gravity
import android.view.LayoutInflater
import android.view.View
import android.view.WindowManager
import android.view.accessibility.AccessibilityEvent
import android.view.accessibility.AccessibilityNodeInfo
import android.widget.ImageButton
import android.widget.LinearLayout
import androidx.core.view.ViewCompat
import java.lang.ref.WeakReference

/**
 * Displays a compact dark inline floating pill containing all enabled & installed actions
 * (Call, Contact, Message, WhatsApp, WhatsApp Business) in the user's exact order
 * right above any selected phone number — with no overflow menu or bottom-sheet popup.
 */
class DirectBarAccessibilityService : AccessibilityService() {

    private var windowManager: WindowManager? = null
    private var overlayView: View? = null
    private var lastShownNumber: String? = null
    private var lastAnchorPackage: String? = null
    private val mainHandler = Handler(Looper.getMainLooper())
    private var pendingCheck: Runnable? = null

    override fun onServiceConnected() {
        super.onServiceConnected()
        windowManager = getSystemService(WINDOW_SERVICE) as WindowManager
        activeInstance = WeakReference(this)
    }

    override fun onAccessibilityEvent(event: AccessibilityEvent?) {
        event ?: return
        val pkg = event.packageName?.toString().orEmpty()

        when (event.eventType) {
            AccessibilityEvent.TYPE_WINDOW_STATE_CHANGED -> {
                // Ignore system popups and the SAME app's own FloatingToolbar popup window
                // (Android fires TYPE_WINDOW_STATE_CHANGED right when opening Copy/Share/⋮ bar).
                if (
                    pkg.isEmpty() ||
                    pkg == lastAnchorPackage ||
                    pkg == packageName ||
                    pkg == "android" ||
                    pkg == "com.android.systemui"
                ) {
                    return
                }
                hideOverlay()
            }

            AccessibilityEvent.TYPE_VIEW_TEXT_SELECTION_CHANGED -> {
                if (pkg == packageName) {
                    hideOverlay()
                    return
                }
                val candidate = extractSelection(event)
                if (candidate != null) {
                    scheduleEval(candidate.first, candidate.second, pkg)
                } else {
                    // Debounce briefly because drag-handles emit transient empty selection events
                    scheduleRootRecheck(pkg)
                }
            }

            AccessibilityEvent.TYPE_WINDOW_CONTENT_CHANGED -> {
                // Re-check active focused input when selection handles move or text clears
                if (pkg == packageName || pkg == "android" || pkg == "com.android.systemui") return
                if (overlayView != null && pkg == lastAnchorPackage) {
                    scheduleRootRecheck(pkg)
                }
            }
        }
    }

    private fun extractSelection(event: AccessibilityEvent): Pair<String, Rect>? {
        val anchor = Rect()
        val source = event.source

        // 1. Prefer AccessibilityNodeInfo textSelectionStart/End (most accurate on ColorOS/OneUI/Pixel)
        if (source != null) {
            try {
                val nodeText = source.text?.toString().orEmpty()
                val start = source.textSelectionStart
                val end = source.textSelectionEnd
                if (nodeText.isNotEmpty() && start >= 0 && end > start && end <= nodeText.length) {
                    source.getBoundsInScreen(anchor)
                    return nodeText.substring(start, end).trim() to anchor
                }
            } catch (_: Exception) {
                // Ignore stale node
            }
        }

        // 2. Fallback to event.text + event.fromIndex/toIndex (joined without extra spaces)
        val joined = event.text.joinToString("")
        val from = event.fromIndex
        val to = event.toIndex
        if (joined.isNotEmpty() && from >= 0 && to > from && to <= joined.length) {
            try {
                source?.getBoundsInScreen(anchor)
            } catch (_: Exception) {
                // Ignore stale node
            }
            return joined.substring(from, to).trim() to anchor
        }

        return null
    }

    private fun extractFromFocusedNode(): Pair<String, Rect>? {
        val root = rootInActiveWindow ?: return null
        val focused = try {
            root.findFocus(AccessibilityNodeInfo.FOCUS_INPUT)
        } catch (_: Exception) {
            null
        } ?: return null

        return try {
            val nodeText = focused.text?.toString().orEmpty()
            val start = focused.textSelectionStart
            val end = focused.textSelectionEnd
            if (nodeText.isNotEmpty() && start >= 0 && end > start && end <= nodeText.length) {
                val anchor = Rect()
                focused.getBoundsInScreen(anchor)
                nodeText.substring(start, end).trim() to anchor
            } else {
                null
            }
        } catch (_: Exception) {
            null
        }
    }

    private fun scheduleEval(rawSelection: String, anchor: Rect, sourcePkg: String) {
        pendingCheck?.let { mainHandler.removeCallbacks(it) }
        val task = Runnable {
            val prefs = AppPreferences(this)
            val parsed = PhoneNumberParser.parse(
                rawInput = rawSelection,
                defaultCountryCode = prefs.defaultCountryCode,
                stripTrunkZero = prefs.stripTrunkZero
            )
            if (!parsed.valid) {
                hideOverlay()
                return@Runnable
            }
            lastAnchorPackage = sourcePkg
            showOverlay(parsed, anchor, prefs)
        }
        pendingCheck = task
        mainHandler.postDelayed(task, 50L)
    }

    private fun scheduleRootRecheck(sourcePkg: String) {
        pendingCheck?.let { mainHandler.removeCallbacks(it) }
        val task = Runnable {
            val fallback = extractFromFocusedNode()
            if (fallback == null) {
                hideOverlay()
                return@Runnable
            }
            val prefs = AppPreferences(this)
            val parsed = PhoneNumberParser.parse(
                rawInput = fallback.first,
                defaultCountryCode = prefs.defaultCountryCode,
                stripTrunkZero = prefs.stripTrunkZero
            )
            if (!parsed.valid) {
                hideOverlay()
                return@Runnable
            }
            lastAnchorPackage = sourcePkg
            showOverlay(parsed, fallback.second, prefs)
        }
        pendingCheck = task
        mainHandler.postDelayed(task, 120L)
    }

    fun showPreviewPill() {
        val prefs = AppPreferences(this)
        val previewParsed = ParsedNumber(
            valid = true,
            rawText = "98765 43210",
            e164 = "+${prefs.defaultCountryCode}9876543210",
            waDigits = "${prefs.defaultCountryCode}9876543210"
        )
        lastAnchorPackage = packageName
        hideOverlay()
        showOverlay(previewParsed, Rect(), prefs, forceShow = true)
    }

    private fun showOverlay(
        parsed: ParsedNumber,
        anchor: Rect,
        prefs: AppPreferences,
        forceShow: Boolean = false
    ) {
        if (!forceShow && overlayView != null && lastShownNumber == parsed.e164) return
        hideOverlay()

        val wm = windowManager ?: return
        val visibleActions = PackageChecker.getVisibleActions(this, prefs)
        if (visibleActions.isEmpty()) return

        val density = resources.displayMetrics.density
        val pill = LayoutInflater.from(this).inflate(R.layout.overlay_inline_bar, null)
        val row = pill.findViewById<LinearLayout>(R.id.pillIconRow)
        val historyStore = HistoryStore(this)

        val sizePx = (38 * density).toInt()
        val gapPx = (7 * density).toInt()
        val padPx = (8 * density).toInt()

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

        val spec = View.MeasureSpec.makeMeasureSpec(0, View.MeasureSpec.UNSPECIFIED)
        pill.measure(spec, spec)
        val pillWidth = pill.measuredWidth
        val pillHeight = pill.measuredHeight

        val screenWidth = resources.displayMetrics.widthPixels
        val marginPx = (16 * density).toInt()
        val statusBarResId = resources.getIdentifier("status_bar_height", "dimen", "android")
        val statusBarPx = if (statusBarResId > 0) {
            resources.getDimensionPixelSize(statusBarResId)
        } else {
            (36 * density).toInt()
        }
        val minTopPx = statusBarPx + (12 * density).toInt()
        // Sit cleanly above Android's native FloatingToolbar (~76-88dp above selection rect)
        val clearanceAboveSystemToolbarPx = (86 * density).toInt()

        val posX = ((screenWidth - pillWidth) / 2).coerceAtLeast(marginPx)
        val posY = if (!anchor.isEmpty) {
            (anchor.top - pillHeight - clearanceAboveSystemToolbarPx).coerceAtLeast(minTopPx)
        } else {
            (resources.displayMetrics.heightPixels * 0.24f).toInt().coerceAtLeast(minTopPx)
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
        pendingCheck?.let { mainHandler.removeCallbacks(it) }
        hideOverlay()
    }

    override fun onUnbind(intent: android.content.Intent?): Boolean {
        activeInstance = null
        pendingCheck?.let { mainHandler.removeCallbacks(it) }
        hideOverlay()
        return super.onUnbind(intent)
    }

    override fun onDestroy() {
        activeInstance = null
        pendingCheck?.let { mainHandler.removeCallbacks(it) }
        hideOverlay()
        super.onDestroy()
    }

    companion object {
        private var activeInstance: WeakReference<DirectBarAccessibilityService>? = null

        fun showPreview(): Boolean {
            val service = activeInstance?.get() ?: return false
            service.showPreviewPill()
            return true
        }
    }
}
