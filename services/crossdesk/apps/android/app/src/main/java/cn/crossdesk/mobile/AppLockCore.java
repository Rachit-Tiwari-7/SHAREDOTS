package cn.crossdesk.mobile;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.SecureRandom;

/**
 * Pure-Java state machine and cryptographic PIN store for {@link BiometricLock}.
 * Kept free of Android framework dependencies so every state transition and edge case
 * can be exercised directly in parallel JVM unit tests.
 */
final class AppLockCore {
    static final String KEY_BIOMETRIC_ENABLED = "biometricLockEnabled";
    static final String KEY_PIN_HASH = "appPinHash";
    static final String KEY_PIN_SALT = "appPinSalt";
    static final int MIN_PIN_LENGTH = 4;
    static final int MAX_PIN_LENGTH = 32;

    interface Store {
        String getString(String key, String defaultValue);
        void putString(String key, String value);
        boolean getBoolean(String key, boolean defaultValue);
        void putBoolean(String key, boolean value);
    }

    interface Host {
        boolean isActive();
        boolean isBiometricSupported();
        void showSetupPin(boolean isChange);
        void showBiometricOptIn();
        void showVerifyPin();
        void showChangePinVerify();
        void promptBiometricForUnlock();
        void promptBiometricToEnable(Runnable onStateChanged);
        void dismissAll();
    }

    enum PinValidationResult {
        OK,
        TOO_SHORT,
        TOO_LONG,
        NON_NUMERIC,
        MISMATCH
    }

    private final Store store;
    private final Host host;
    private final SecureRandom random = new SecureRandom();
    private boolean unlocked;

    AppLockCore(Store store, Host host) {
        this.store = store;
        this.host = host;
    }

    boolean isUnlocked() {
        return unlocked;
    }

    boolean hasPin() {
        return !store.getString(KEY_PIN_HASH, "").isEmpty()
                && !store.getString(KEY_PIN_SALT, "").isEmpty();
    }

    boolean isBiometricEnabled() {
        return store.getBoolean(KEY_BIOMETRIC_ENABLED, false);
    }

    void ensureUnlocked() {
        if (unlocked || !host.isActive()) {
            return;
        }
        if (!hasPin()) {
            host.showSetupPin(false);
            return;
        }
        if (isBiometricEnabled() && host.isBiometricSupported()) {
            host.promptBiometricForUnlock();
        } else {
            host.showVerifyPin();
        }
    }

    static PinValidationResult validateNewPin(String pin, String confirm) {
        String p = pin == null ? "" : pin.trim();
        String c = confirm == null ? "" : confirm.trim();
        if (p.length() < MIN_PIN_LENGTH) {
            return PinValidationResult.TOO_SHORT;
        }
        if (p.length() > MAX_PIN_LENGTH) {
            return PinValidationResult.TOO_LONG;
        }
        for (int i = 0; i < p.length(); i++) {
            char ch = p.charAt(i);
            if (ch < '0' || ch > '9') {
                return PinValidationResult.NON_NUMERIC;
            }
        }
        if (!p.equals(c)) {
            return PinValidationResult.MISMATCH;
        }
        return PinValidationResult.OK;
    }

    PinValidationResult submitNewPin(String pin, String confirm, boolean isChange) {
        PinValidationResult result = validateNewPin(pin, confirm);
        if (result != PinValidationResult.OK) {
            return result;
        }
        savePin(pin.trim());
        unlocked = true;
        if (!isChange && host.isBiometricSupported()) {
            host.showBiometricOptIn();
        }
        return PinValidationResult.OK;
    }

    void onBiometricOptInChoice(boolean accept) {
        if (!accept) {
            store.putBoolean(KEY_BIOMETRIC_ENABLED, false);
            return;
        }
        if (!host.isBiometricSupported()) {
            store.putBoolean(KEY_BIOMETRIC_ENABLED, false);
            return;
        }
        host.promptBiometricToEnable(null);
    }

    boolean submitUnlockPin(String enteredPin) {
        if (verifyPin(enteredPin == null ? "" : enteredPin.trim())) {
            unlocked = true;
            return true;
        }
        return false;
    }

    void onBiometricUnlockSucceeded() {
        unlocked = true;
        host.dismissAll();
    }

    void onBiometricUnlockFallbackToPin() {
        if (!unlocked && host.isActive()) {
            host.showVerifyPin();
        }
    }

    void onRequestBiometricFromPinScreen() {
        if (!unlocked && host.isActive() && isBiometricEnabled() && host.isBiometricSupported()) {
            host.promptBiometricForUnlock();
        }
    }

    void toggleBiometrics(boolean enable, Runnable onStateChanged) {
        if (!enable) {
            store.putBoolean(KEY_BIOMETRIC_ENABLED, false);
            if (onStateChanged != null) {
                onStateChanged.run();
            }
            return;
        }
        if (!host.isBiometricSupported()) {
            store.putBoolean(KEY_BIOMETRIC_ENABLED, false);
            if (onStateChanged != null) {
                onStateChanged.run();
            }
            return;
        }
        host.promptBiometricToEnable(onStateChanged);
    }

    void onBiometricEnableResult(boolean succeeded, Runnable onStateChanged) {
        store.putBoolean(KEY_BIOMETRIC_ENABLED, succeeded);
        if (onStateChanged != null) {
            onStateChanged.run();
        }
    }

    void requestChangePin() {
        if (!hasPin()) {
            host.showSetupPin(false);
            return;
        }
        host.showChangePinVerify();
    }

    boolean submitCurrentPinForChange(String currentPin) {
        if (verifyPin(currentPin == null ? "" : currentPin.trim())) {
            host.showSetupPin(true);
            return true;
        }
        return false;
    }

    void savePin(String pin) {
        byte[] saltBytes = new byte[16];
        random.nextBytes(saltBytes);
        String salt = toHex(saltBytes);
        String hash = hashPin(salt, pin);
        store.putString(KEY_PIN_SALT, salt);
        store.putString(KEY_PIN_HASH, hash);
    }

    boolean verifyPin(String pin) {
        String salt = store.getString(KEY_PIN_SALT, "");
        String expected = store.getString(KEY_PIN_HASH, "");
        if (salt.isEmpty() || expected.isEmpty() || pin == null || pin.isEmpty()) {
            return false;
        }
        byte[] actualBytes = hashPin(salt, pin).getBytes(StandardCharsets.UTF_8);
        byte[] expectedBytes = expected.getBytes(StandardCharsets.UTF_8);
        return MessageDigest.isEqual(actualBytes, expectedBytes);
    }

    static String hashPin(String salt, String pin) {
        try {
            MessageDigest md = MessageDigest.getInstance("SHA-256");
            md.update((salt + ":" + pin).getBytes(StandardCharsets.UTF_8));
            return toHex(md.digest());
        } catch (Exception e) {
            throw new IllegalStateException(e);
        }
    }

    private static String toHex(byte[] bytes) {
        StringBuilder sb = new StringBuilder(bytes.length * 2);
        for (byte b : bytes) {
            sb.append(String.format("%02x", b & 0xff));
        }
        return sb.toString();
    }
}
