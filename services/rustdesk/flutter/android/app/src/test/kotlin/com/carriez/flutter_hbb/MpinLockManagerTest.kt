package com.carriez.flutter_hbb

import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotEquals
import org.junit.Assert.assertTrue
import org.junit.Test

private class InMemoryKeyValueStore : KeyValueStore {
    private val strings = mutableMapOf<String, String?>()
    private val booleans = mutableMapOf<String, Boolean>()

    override fun getString(key: String): String? = strings[key]

    override fun putString(key: String, value: String?) {
        if (value == null) {
            strings.remove(key)
        } else {
            strings[key] = value
        }
    }

    override fun getBoolean(key: String, defaultValue: Boolean): Boolean =
        booleans[key] ?: defaultValue

    override fun putBoolean(key: String, value: Boolean) {
        booleans[key] = value
    }
}

class MpinLockManagerTest {
    @Test
    fun rejectsShortOrNonNumericPins() {
        assertFalse(MpinLockManager.isValidPin(""))
        assertFalse(MpinLockManager.isValidPin("123"))
        assertFalse(MpinLockManager.isValidPin("12a4"))
        assertFalse(MpinLockManager.isValidPin("12 4"))
        assertTrue(MpinLockManager.isValidPin("1234"))
        assertTrue(MpinLockManager.isValidPin("123456"))
    }

    @Test
    fun setAndVerifyPinWithPerPinSalt() {
        val store = InMemoryKeyValueStore()
        val manager = MpinLockManager(store)

        assertFalse(manager.hasPin())
        assertFalse(manager.setPin("12"))
        assertTrue(manager.setPin("2580"))
        assertTrue(manager.hasPin())
        assertTrue(manager.verifyPin("2580"))
        assertFalse(manager.verifyPin("0000"))

        val firstSalt = store.getString("mpin_salt_b64")
        val firstHash = store.getString("mpin_hash_b64")

        // Setting the same PIN again must generate a new random salt and different hash.
        assertTrue(manager.setPin("2580"))
        val secondSalt = store.getString("mpin_salt_b64")
        val secondHash = store.getString("mpin_hash_b64")
        assertNotEquals(firstSalt, secondSalt)
        assertNotEquals(firstHash, secondHash)
        assertTrue(manager.verifyPin("2580"))
    }

    @Test
    fun clearPinAndBiometricPreference() {
        val store = InMemoryKeyValueStore()
        val manager = MpinLockManager(store)

        manager.setBiometricEnabled(true)
        assertFalse(manager.isBiometricEnabled())

        assertTrue(manager.setPin("4321"))
        manager.setBiometricEnabled(true)
        assertTrue(manager.isBiometricEnabled())

        manager.clearPin()
        assertFalse(manager.hasPin())
        assertFalse(manager.isBiometricEnabled())
        assertFalse(manager.verifyPin("4321"))
    }
}
