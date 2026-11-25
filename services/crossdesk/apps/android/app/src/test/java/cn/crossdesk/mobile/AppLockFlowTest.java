package cn.crossdesk.mobile;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.parallel.Execution;
import org.junit.jupiter.api.parallel.ExecutionMode;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicBoolean;

import static org.junit.jupiter.api.Assertions.*;

@Execution(ExecutionMode.CONCURRENT)
class AppLockFlowTest {

    private static final class MemoryStore implements AppLockCore.Store {
        private final Map<String, Object> data = new ConcurrentHashMap<>();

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
    }

    private static final class RecordingHost implements AppLockCore.Host {
        boolean active = true;
        boolean biometricSupported = true;
        final List<String> events = new ArrayList<>();
        Runnable pendingEnableCallback;

        @Override public boolean isActive() { return active; }
        @Override public boolean isBiometricSupported() { return biometricSupported; }
        @Override public void showSetupPin(boolean isChange) { events.add("setupPin:" + isChange); }
        @Override public void showBiometricOptIn() { events.add("biometricOptIn"); }
        @Override public void showVerifyPin() { events.add("verifyPin"); }
        @Override public void showChangePinVerify() { events.add("changePinVerify"); }
        @Override public void promptBiometricForUnlock() { events.add("promptBiometricUnlock"); }
        @Override public void promptBiometricToEnable(Runnable onStateChanged) {
            events.add("promptBiometricEnable");
            pendingEnableCallback = onStateChanged;
        }
        @Override public void dismissAll() { events.add("dismissAll"); }
    }

    @Test
    void firstLaunchPromptsPinSetupThenBiometricOptInAndEnablesAfterScan() {
        MemoryStore store = new MemoryStore();
        RecordingHost host = new RecordingHost();
        AppLockCore core = new AppLockCore(store, host);

        // 1. First launch -> must prompt PIN setup, NOT biometrics.
        core.ensureUnlocked();
        assertEquals(List.of("setupPin:false"), host.events);
        assertFalse(core.isUnlocked());

        // 2. User sets invalid PIN first, then valid PIN.
        assertEquals(AppLockCore.PinValidationResult.MISMATCH, core.submitNewPin("1234", "9999", false));
        assertFalse(core.hasPin());
        assertEquals(AppLockCore.PinValidationResult.OK, core.submitNewPin("2580", "2580", false));
        assertTrue(core.isUnlocked());
        assertTrue(core.hasPin());
        assertEquals(List.of("setupPin:false", "biometricOptIn"), host.events);

        // 3. User taps "Enable" on opt-in -> must scan biometric before enabling.
        core.onBiometricOptInChoice(true);
        assertFalse(core.isBiometricEnabled());
        assertEquals(List.of("setupPin:false", "biometricOptIn", "promptBiometricEnable"), host.events);

        // 4. Biometric scan succeeds -> now enabled!
        core.onBiometricEnableResult(true, host.pendingEnableCallback);
        assertTrue(core.isBiometricEnabled());

        // 5. Next cold launch -> prompts biometrics FIRST.
        RecordingHost nextHost = new RecordingHost();
        AppLockCore nextLaunch = new AppLockCore(store, nextHost);
        nextLaunch.ensureUnlocked();
        assertFalse(nextLaunch.isUnlocked());
        assertEquals(List.of("promptBiometricUnlock"), nextHost.events);

        // 6. Biometric succeeds -> unlocked & dismissed.
        nextLaunch.onBiometricUnlockSucceeded();
        assertTrue(nextLaunch.isUnlocked());
        assertEquals(List.of("promptBiometricUnlock", "dismissAll"), nextHost.events);
    }

    @Test
    void optInDeclinedOrCancelledLeavesBiometricsDisabledAndNextLaunchUsesPin() {
        MemoryStore store = new MemoryStore();
        RecordingHost host = new RecordingHost();
        AppLockCore core = new AppLockCore(store, host);

        core.ensureUnlocked();
        core.submitNewPin("1357", "1357", false);
        core.onBiometricOptInChoice(false);
        assertFalse(core.isBiometricEnabled());

        // Next launch -> goes straight to custom App PIN, never biometrics.
        RecordingHost nextHost = new RecordingHost();
        AppLockCore nextLaunch = new AppLockCore(store, nextHost);
        nextLaunch.ensureUnlocked();
        assertEquals(List.of("verifyPin"), nextHost.events);

        assertFalse(nextLaunch.submitUnlockPin("0000"));
        assertFalse(nextLaunch.isUnlocked());
        assertTrue(nextLaunch.submitUnlockPin("1357"));
        assertTrue(nextLaunch.isUnlocked());
    }

    @Test
    void biometricFallbackToCustomAppPinAndRetryBiometrics() {
        MemoryStore store = new MemoryStore();
        RecordingHost setupHost = new RecordingHost();
        AppLockCore setup = new AppLockCore(store, setupHost);
        setup.submitNewPin("4455", "4455", false);
        setup.onBiometricOptInChoice(true);
        setup.onBiometricEnableResult(true, null);

        RecordingHost host = new RecordingHost();
        AppLockCore core = new AppLockCore(store, host);
        core.ensureUnlocked();
        assertEquals(List.of("promptBiometricUnlock"), host.events);

        // User taps "Use App PIN" -> shows Verify PIN dialog.
        core.onBiometricUnlockFallbackToPin();
        assertEquals(List.of("promptBiometricUnlock", "verifyPin"), host.events);

        // User taps "Use Biometrics" from PIN screen -> re-prompts biometrics.
        core.onRequestBiometricFromPinScreen();
        assertEquals(List.of("promptBiometricUnlock", "verifyPin", "promptBiometricUnlock"), host.events);

        // Fallback again and unlock with custom App PIN.
        core.onBiometricUnlockFallbackToPin();
        assertFalse(core.submitUnlockPin("9999"));
        assertTrue(core.submitUnlockPin("4455"));
        assertTrue(core.isUnlocked());
    }

    @Test
    void gracefullyFallsBackToPinIfBiometricsRemovedInDeviceSettings() {
        MemoryStore store = new MemoryStore();
        RecordingHost setupHost = new RecordingHost();
        AppLockCore setup = new AppLockCore(store, setupHost);
        setup.submitNewPin("7788", "7788", false);
        setup.onBiometricOptInChoice(true);
        setup.onBiometricEnableResult(true, null);

        // User later removes all fingerprints in Android Settings.
        RecordingHost host = new RecordingHost();
        host.biometricSupported = false;
        AppLockCore core = new AppLockCore(store, host);
        core.ensureUnlocked();

        assertEquals(List.of("verifyPin"), host.events);
        assertTrue(core.submitUnlockPin("7788"));
        assertTrue(core.isUnlocked());
    }

    @Test
    void settingsToggleRequiresScanToEnableAndAllowsImmediateDisable() {
        MemoryStore store = new MemoryStore();
        RecordingHost host = new RecordingHost();
        AppLockCore core = new AppLockCore(store, host);
        core.submitNewPin("1122", "1122", false);

        AtomicBoolean callbackRan = new AtomicBoolean(false);
        core.toggleBiometrics(true, () -> callbackRan.set(true));
        assertEquals("promptBiometricEnable", host.events.get(host.events.size() - 1));

        // User cancels scan -> stays disabled.
        core.onBiometricEnableResult(false, host.pendingEnableCallback);
        assertTrue(callbackRan.get());
        assertFalse(core.isBiometricEnabled());

        // User completes scan -> enabled.
        callbackRan.set(false);
        core.toggleBiometrics(true, () -> callbackRan.set(true));
        core.onBiometricEnableResult(true, host.pendingEnableCallback);
        assertTrue(callbackRan.get());
        assertTrue(core.isBiometricEnabled());

        // Disabling does not require scan.
        callbackRan.set(false);
        core.toggleBiometrics(false, () -> callbackRan.set(true));
        assertTrue(callbackRan.get());
        assertFalse(core.isBiometricEnabled());
    }

    @Test
    void changePinVerifiesOldPinInvalidatesOldPinAndPreservesBiometrics() {
        MemoryStore store = new MemoryStore();
        RecordingHost host = new RecordingHost();
        AppLockCore core = new AppLockCore(store, host);
        core.submitNewPin("1234", "1234", false);
        core.onBiometricOptInChoice(true);
        core.onBiometricEnableResult(true, null);

        core.requestChangePin();
        assertEquals("changePinVerify", host.events.get(host.events.size() - 1));

        assertFalse(core.submitCurrentPinForChange("0000"));
        assertTrue(core.submitCurrentPinForChange("1234"));
        assertEquals("setupPin:true", host.events.get(host.events.size() - 1));

        assertEquals(AppLockCore.PinValidationResult.OK, core.submitNewPin("9876", "9876", true));
        assertFalse(core.verifyPin("1234"));
        assertTrue(core.verifyPin("9876"));
        assertTrue(core.isBiometricEnabled());
    }

    @Test
    void inactiveHostOrAlreadyUnlockedIsNoOp() {
        MemoryStore store = new MemoryStore();
        RecordingHost host = new RecordingHost();
        host.active = false;
        AppLockCore core = new AppLockCore(store, host);

        core.ensureUnlocked();
        assertTrue(host.events.isEmpty());

        host.active = true;
        core.submitNewPin("5678", "5678", false);
        host.events.clear();
        core.ensureUnlocked();
        assertTrue(host.events.isEmpty());
    }
}
