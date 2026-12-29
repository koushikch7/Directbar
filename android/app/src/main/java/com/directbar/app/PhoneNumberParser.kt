package com.directbar.app

data class ParsedNumber(
    val valid: Boolean,
    val rawText: String,
    val e164: String = "",
    val waDigits: String = "",
    val error: String? = null
)

object PhoneNumberParser {
    fun parse(
        rawInput: String,
        defaultCountryCode: String,
        stripTrunkZero: Boolean
    ): ParsedNumber {
        val trimmed = rawInput.trim()
        val hasPlus = trimmed.startsWith("+")
        val hasDoubleZero = trimmed.startsWith("00")
        val digitsOnly = trimmed.filter { it.isDigit() }

        if (digitsOnly.length < 7) {
            return ParsedNumber(
                valid = false,
                rawText = trimmed,
                error = "Selected text does not contain a valid phone number."
            )
        }

        var normalized = digitsOnly

        when {
            hasPlus -> normalized = digitsOnly
            hasDoubleZero && digitsOnly.length > 2 -> normalized = digitsOnly.drop(2)
            else -> {
                val cc = defaultCountryCode.filter { it.isDigit() }
                if (cc.isNotEmpty()) {
                    if (stripTrunkZero && normalized.startsWith("0")) {
                        normalized = normalized.trimStart('0')
                    }
                    if (normalized.startsWith("0") || normalized.length <= 10) {
                        normalized = cc + normalized
                    }
                }
            }
        }

        if (normalized.length !in 7..15) {
            return ParsedNumber(
                valid = false,
                rawText = trimmed,
                error = "Phone number must be between 7 and 15 digits."
            )
        }

        return ParsedNumber(
            valid = true,
            rawText = trimmed,
            e164 = "+$normalized",
            waDigits = normalized
        )
    }
}
