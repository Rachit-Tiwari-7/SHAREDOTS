package com.carriez.flutter_hbb

import android.content.Context
import android.content.SharedPreferences
import java.security.MessageDigest
import java.security.SecureRandom
import java.util.Base64

interface KeyValueStore {
    fun getString(key: String): String?
    fun putString(key: String, value: String?)
    fun getBoolean(key: String, defaultValue: Boolean): Boolean
    fun putBoolean(key: String, value: Boolean)
}

class SharedPrefsKeyValueStore(private val prefs: SharedPreferences) : KeyValueStore {
    override fun getString(key: String): String? = prefs.getString(key, null)

    override fun putString(key: String, value: String?) {
        val editor = prefs.edit()
        if (value == null) {
            editor.remove(key)
        } else {
            editor.putString(key, value)
        }
        editor.apply()
    }

    override fun getBoolean(key: String, defaultValue: Boolean): Boolean =
        prefs.getBoolean(key, defaultValue)

    override fun putBoolean(key: String, value: Boolean) {
        prefs.edit().putBoolean(key, value).apply()
    }
}

class MpinLockManager(
    private val store: KeyValueStore,
    private val random: SecureRandom = SecureRandom()
) {
    companion object {
        private const val PREFS_NAME = "remote_dots_mpin_prefs"
        private const val KEY_SALT = "mpin_salt_b64"
        private const val KEY_HASH = "mpin_hash_b64"
        private const val KEY_BIOMETRIC_ENABLED = "mpin_biometric_enabled"
        private const val SALT_BYTES = 16
        const val MIN_PIN_LENGTH = 4

        fun create(context: Context): MpinLockManager {
            val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
            return MpinLockManager(SharedPrefsKeyValueStore(prefs))
        }

        fun isValidPin(pin: String): Boolean {
            return pin.length >= MIN_PIN_LENGTH && pin.all { it in '0'..'9' }
        }

        internal fun hashPin(salt: ByteArray, pin: String): String {
            val digest = MessageDigest.getInstance("SHA-256")
            digest.update(salt)
            digest.update(pin.toByteArray(Charsets.UTF_8))
            return Base64.getEncoder().encodeToString(digest.digest())
        }

        internal fun constantTimeEquals(a: String, b: String): Boolean {
            if (a.length != b.length) return false
            var diff = 0
            for (i in a.indices) {
                diff = diff or (a[i].code xor b[i].code)
            }
            return diff == 0
        }
    }

    fun hasPin(): Boolean {
        val salt = store.getString(KEY_SALT)
        val hash = store.getString(KEY_HASH)
        return !salt.isNullOrEmpty() && !hash.isNullOrEmpty()
    }

    fun setPin(pin: String): Boolean {
        if (!isValidPin(pin)) return false
        val salt = ByteArray(SALT_BYTES)
        random.nextBytes(salt)
        val saltB64 = Base64.getEncoder().encodeToString(salt)
        val hashB64 = hashPin(salt, pin)
        store.putString(KEY_SALT, saltB64)
        store.putString(KEY_HASH, hashB64)
        return true
    }

    fun verifyPin(pin: String): Boolean {
        val saltB64 = store.getString(KEY_SALT) ?: return false
        val expectedHash = store.getString(KEY_HASH) ?: return false
        if (saltB64.isEmpty() || expectedHash.isEmpty()) return false
        return try {
            val salt = Base64.getDecoder().decode(saltB64)
            val actualHash = hashPin(salt, pin)
            constantTimeEquals(actualHash, expectedHash)
        } catch (_: IllegalArgumentException) {
            false
        }
    }

    fun clearPin() {
        store.putString(KEY_SALT, null)
        store.putString(KEY_HASH, null)
        store.putBoolean(KEY_BIOMETRIC_ENABLED, false)
    }

    fun isBiometricEnabled(): Boolean {
        return hasPin() && store.getBoolean(KEY_BIOMETRIC_ENABLED, false)
    }

    fun setBiometricEnabled(enabled: Boolean) {
        store.putBoolean(KEY_BIOMETRIC_ENABLED, enabled && hasPin())
    }
}
