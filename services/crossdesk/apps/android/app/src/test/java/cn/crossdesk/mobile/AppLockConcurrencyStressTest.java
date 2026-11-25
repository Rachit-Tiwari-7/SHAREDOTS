package cn.crossdesk.mobile;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.parallel.Execution;
import org.junit.jupiter.api.parallel.ExecutionMode;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.concurrent.Callable;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.TimeUnit;

import static org.junit.jupiter.api.Assertions.*;

@Execution(ExecutionMode.CONCURRENT)
class AppLockConcurrencyStressTest {

    @Test
    void parallelPinAndBiometricSessionsDoNotInterfere() throws Exception {
        int threads = 16;
        int iterations = 128;
        ExecutorService pool = Executors.newFixedThreadPool(threads);
        try {
            List<Callable<Void>> tasks = new ArrayList<>(iterations);
            for (int i = 0; i < iterations; i++) {
                final int idx = i;
                tasks.add(() -> {
                    Map<String, Object> map = new ConcurrentHashMap<>();
                    AppLockCore.Store store = new AppLockCore.Store() {
                        @Override public String getString(String k, String d) {
                            Object v = map.get(k);
                            return v instanceof String ? (String) v : d;
                        }
                        @Override public void putString(String k, String v) { map.put(k, v); }
                        @Override public boolean getBoolean(String k, boolean d) {
                            Object v = map.get(k);
                            return v instanceof Boolean ? (Boolean) v : d;
                        }
                        @Override public void putBoolean(String k, boolean v) { map.put(k, v); }
                    };
                    AppLockCore.Host host = new AppLockCore.Host() {
                        @Override public boolean isActive() { return true; }
                        @Override public boolean isBiometricSupported() { return true; }
                        @Override public void showSetupPin(boolean isChange) {}
                        @Override public void showBiometricOptIn() {}
                        @Override public void showVerifyPin() {}
                        @Override public void showChangePinVerify() {}
                        @Override public void promptBiometricForUnlock() {}
                        @Override public void promptBiometricToEnable(Runnable cb) {}
                        @Override public void dismissAll() {}
                    };

                    String initialPin = String.format("%04d", 1000 + (idx % 9000));
                    String rotatedPin = String.format("%04d", 9999 - (idx % 9000));
                    AppLockCore setup = new AppLockCore(store, host);
                    assertEquals(AppLockCore.PinValidationResult.OK,
                            setup.submitNewPin(initialPin, initialPin, false));
                    setup.onBiometricOptInChoice(true);
                    setup.onBiometricEnableResult(true, null);

                    AppLockCore relaunch = new AppLockCore(store, host);
                    relaunch.ensureUnlocked();
                    assertFalse(relaunch.isUnlocked());
                    assertFalse(relaunch.submitUnlockPin("0000"));
                    assertTrue(relaunch.submitUnlockPin(initialPin));
                    assertTrue(relaunch.isUnlocked());

                    assertTrue(relaunch.submitCurrentPinForChange(initialPin));
                    assertEquals(AppLockCore.PinValidationResult.OK,
                            relaunch.submitNewPin(rotatedPin, rotatedPin, true));
                    assertFalse(relaunch.verifyPin(initialPin));
                    assertTrue(relaunch.verifyPin(rotatedPin));
                    return null;
                });
            }

            List<Future<Void>> results = pool.invokeAll(tasks);
            for (Future<Void> f : results) {
                f.get(15, TimeUnit.SECONDS);
            }
        } finally {
            pool.shutdownNow();
            assertTrue(pool.awaitTermination(5, TimeUnit.SECONDS));
        }
    }
}
