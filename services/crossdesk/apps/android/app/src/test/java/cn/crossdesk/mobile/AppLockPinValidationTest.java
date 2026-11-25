package cn.crossdesk.mobile;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.parallel.Execution;
import org.junit.jupiter.api.parallel.ExecutionMode;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.junit.jupiter.params.provider.NullAndEmptySource;
import org.junit.jupiter.params.provider.ValueSource;

import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

import static org.junit.jupiter.api.Assertions.*;

@Execution(ExecutionMode.CONCURRENT)
class AppLockPinValidationTest {

    private static AppLockCore.Store memoryStore() {
        Map<String, Object> data = new ConcurrentHashMap<>();
        return new AppLockCore.Store() {
            @Override public String getString(String key, String def) {
                Object v = data.get(key);
                return v instanceof String ? (String) v : def;
            }
            @Override public void putString(String key, String value) { data.put(key, value); }
            @Override public boolean getBoolean(String key, boolean def) {
                Object v = data.get(key);
                return v instanceof Boolean ? (Boolean) v : def;
            }
            @Override public void putBoolean(String key, boolean value) { data.put(key, value); }
        };
    }

    private static final AppLockCore.Host NOOP_HOST = new AppLockCore.Host() {
        @Override public boolean isActive() { return true; }
        @Override public boolean isBiometricSupported() { return false; }
        @Override public void showSetupPin(boolean isChange) {}
        @Override public void showBiometricOptIn() {}
        @Override public void showVerifyPin() {}
        @Override public void showChangePinVerify() {}
        @Override public void promptBiometricForUnlock() {}
        @Override public void promptBiometricToEnable(Runnable onStateChanged) {}
        @Override public void dismissAll() {}
    };

    @ParameterizedTest
    @NullAndEmptySource
    @ValueSource(strings = {" ", "1", "12", "123", "   123   "})
    void rejectsTooShortPins(String pin) {
        assertEquals(
                AppLockCore.PinValidationResult.TOO_SHORT,
                AppLockCore.validateNewPin(pin, pin));
    }

    @Test
    void rejectsOverMaxLengthPin() {
        String pin33 = "1".repeat(33);
        assertEquals(
                AppLockCore.PinValidationResult.TOO_LONG,
                AppLockCore.validateNewPin(pin33, pin33));

        String pin32 = "9".repeat(32);
        assertEquals(
                AppLockCore.PinValidationResult.OK,
                AppLockCore.validateNewPin(pin32, pin32));
    }

    @ParameterizedTest
    @ValueSource(strings = {"abcd", "12a4", "12 4", "12-34", "1234!", "١٢٣٤"})
    void rejectsNonNumericPins(String pin) {
        assertEquals(
                AppLockCore.PinValidationResult.NON_NUMERIC,
                AppLockCore.validateNewPin(pin, pin));
    }

    @ParameterizedTest
    @CsvSource({
            "1234, 1235",
            "0000, 00000",
            "2580, ''"
    })
    void rejectsMismatchedConfirmation(String pin, String confirm) {
        assertEquals(
                AppLockCore.PinValidationResult.MISMATCH,
                AppLockCore.validateNewPin(pin, confirm));
    }

    @Test
    void preservesLeadingZerosAndTrimsOuterWhitespace() {
        AppLockCore core = new AppLockCore(memoryStore(), NOOP_HOST);
        assertEquals(
                AppLockCore.PinValidationResult.OK,
                core.submitNewPin(" 0070 ", "0070", false));
        assertTrue(core.verifyPin("0070"));
        assertFalse(core.verifyPin("70"));
        assertFalse(core.verifyPin("00700"));
    }

    @Test
    void usesUniqueSaltPerSaveSoIdenticalPinsProduceDifferentHashes() {
        AppLockCore.Store s1 = memoryStore();
        AppLockCore.Store s2 = memoryStore();
        new AppLockCore(s1, NOOP_HOST).savePin("4321");
        new AppLockCore(s2, NOOP_HOST).savePin("4321");

        assertNotEquals(
                s1.getString(AppLockCore.KEY_PIN_SALT, ""),
                s2.getString(AppLockCore.KEY_PIN_SALT, ""));
        assertNotEquals(
                s1.getString(AppLockCore.KEY_PIN_HASH, ""),
                s2.getString(AppLockCore.KEY_PIN_HASH, ""));
    }

    @Test
    void corruptOrMissingSaltOrHashFailsClosed() {
        AppLockCore.Store store = memoryStore();
        AppLockCore core = new AppLockCore(store, NOOP_HOST);
        core.savePin("2580");
        assertTrue(core.verifyPin("2580"));

        // Corrupt salt
        store.putString(AppLockCore.KEY_PIN_SALT, "");
        assertFalse(core.hasPin());
        assertFalse(core.verifyPin("2580"));

        // Restore salt, corrupt hash
        store.putString(AppLockCore.KEY_PIN_SALT, "abcd");
        store.putString(AppLockCore.KEY_PIN_HASH, "");
        assertFalse(core.hasPin());
        assertFalse(core.verifyPin("2580"));

        // Null or empty candidate
        core.savePin("2580");
        assertFalse(core.verifyPin(null));
        assertFalse(core.verifyPin(""));
    }
}
