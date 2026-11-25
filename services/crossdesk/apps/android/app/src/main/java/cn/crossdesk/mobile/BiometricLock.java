package cn.crossdesk.mobile;

import android.app.Activity;
import android.app.AlertDialog;
import android.app.KeyguardManager;
import android.content.Context;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.hardware.biometrics.BiometricManager;
import android.hardware.biometrics.BiometricPrompt;
import android.os.Build;
import android.os.CancellationSignal;
import android.text.InputType;
import android.text.method.PasswordTransformationMethod;
import android.view.Gravity;
import android.widget.EditText;
import android.widget.LinearLayout;
import android.widget.TextView;
import android.widget.Toast;

/**
 * Custom App PIN + optional Biometric unlock gate for Sharedots Remote on Android.
 * Delegates state transitions and cryptographic PIN handling to {@link AppLockCore}.
 */
final class BiometricLock implements AppLockCore.Host {
    private final Activity activity;
    private final AppLockCore core;
    private boolean prompting;
    private AlertDialog activeDialog;
    private CancellationSignal cancellationSignal;

    BiometricLock(Activity activity, SharedPreferences preferences) {
        this.activity = activity;
        this.core = new AppLockCore(new AppLockCore.Store() {
            @Override
            public String getString(String key, String defaultValue) {
                return preferences.getString(key, defaultValue);
            }

            @Override
            public void putString(String key, String value) {
                preferences.edit().putString(key, value).apply();
            }

            @Override
            public boolean getBoolean(String key, boolean defaultValue) {
                return preferences.getBoolean(key, defaultValue);
            }

            @Override
            public void putBoolean(String key, boolean value) {
                preferences.edit().putBoolean(key, value).apply();
            }
        }, this);
    }

    boolean isBiometricEnabled() {
        return core.isBiometricEnabled();
    }

    static boolean isSupported(Context context) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
            BiometricManager manager = context.getSystemService(BiometricManager.class);
            if (manager == null) {
                return false;
            }
            int authenticators = BiometricManager.Authenticators.BIOMETRIC_STRONG
                    | BiometricManager.Authenticators.BIOMETRIC_WEAK;
            return manager.canAuthenticate(authenticators) == BiometricManager.BIOMETRIC_SUCCESS;
        }
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
            PackageManager pm = context.getPackageManager();
            boolean hasBiometric = pm.hasSystemFeature(PackageManager.FEATURE_FINGERPRINT)
                    || (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q
                    && (pm.hasSystemFeature(PackageManager.FEATURE_FACE)
                    || pm.hasSystemFeature(PackageManager.FEATURE_IRIS)));
            KeyguardManager km = context.getSystemService(KeyguardManager.class);
            return hasBiometric && km != null && km.isDeviceSecure();
        }
        return false;
    }

    void ensureUnlocked() {
        core.ensureUnlocked();
    }

    void toggleBiometrics(boolean enable, Runnable onStateChanged) {
        if (enable && !isSupported(activity)) {
            toast(L10n.isChinese() ? "当前设备未设置生物识别" : "No biometrics enrolled on this device");
        }
        core.toggleBiometrics(enable, onStateChanged);
    }

    void changePin() {
        core.requestChangePin();
    }

    void dismiss() {
        dismissAll();
    }

    @Override
    public boolean isActive() {
        return !activity.isFinishing() && !activity.isDestroyed();
    }

    @Override
    public boolean isBiometricSupported() {
        return isSupported(activity);
    }

    @Override
    public void dismissAll() {
        if (cancellationSignal != null) {
            cancellationSignal.cancel();
            cancellationSignal = null;
        }
        prompting = false;
        if (activeDialog != null) {
            activeDialog.dismiss();
            activeDialog = null;
        }
    }

    @Override
    public void showSetupPin(boolean isChange) {
        if (activeDialog != null && activeDialog.isShowing()) {
            return;
        }
        int pad = dp(20);
        LinearLayout container = new LinearLayout(activity);
        container.setOrientation(LinearLayout.VERTICAL);
        container.setPadding(pad, dp(12), pad, 0);

        EditText pinInput = pinField(L10n.isChinese() ? "输入新 PIN (至少4位)" : "Enter new PIN (min 4 digits)");
        EditText confirmInput = pinField(L10n.isChinese() ? "确认新 PIN" : "Confirm new PIN");
        TextView errorView = new TextView(activity);
        errorView.setTextColor(0xFFDC2626);
        errorView.setTextSize(12);
        errorView.setPadding(0, dp(8), 0, 0);

        container.addView(pinInput);
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(-1, -2);
        lp.topMargin = dp(10);
        container.addView(confirmInput, lp);
        container.addView(errorView);

        String title = isChange
                ? (L10n.isChinese() ? "修改应用 PIN" : "Change App PIN")
                : (L10n.isChinese() ? "设置应用 PIN" : "Set App PIN");
        String msg = L10n.isChinese()
                ? "请设置一个仅用于 Sharedots Remote 的自定义 PIN 码（与锁屏密码独立）。"
                : "Create a custom App PIN for Sharedots Remote (separate from your phone lock screen).";

        AlertDialog.Builder builder = new AlertDialog.Builder(activity)
                .setTitle(title)
                .setMessage(msg)
                .setView(container)
                .setCancelable(isChange)
                .setPositiveButton(L10n.isChinese() ? "保存" : "Save PIN", null);
        if (isChange) {
            builder.setNegativeButton(L10n.isChinese() ? "取消" : "Cancel", null);
        }

        AlertDialog dialog = builder.create();
        dialog.setOnShowListener(d -> dialog.getButton(AlertDialog.BUTTON_POSITIVE).setOnClickListener(v -> {
            AppLockCore.PinValidationResult result = core.submitNewPin(
                    pinInput.getText().toString(),
                    confirmInput.getText().toString(),
                    isChange);
            if (result == AppLockCore.PinValidationResult.OK) {
                dialog.dismiss();
                activeDialog = null;
                if (isChange) {
                    toast(L10n.isChinese() ? "应用 PIN 已更新" : "App PIN updated");
                }
                return;
            }
            errorView.setText(validationMessage(result));
        }));
        activeDialog = dialog;
        dialog.show();
    }

    @Override
    public void showBiometricOptIn() {
        String title = L10n.isChinese() ? "开启生物识别解锁？" : "Enable Biometric Unlock?";
        String msg = L10n.isChinese()
                ? "以后打开 Sharedots Remote 时优先使用指纹或面容解锁（也可随时切换为应用 PIN）。"
                : "Use your fingerprint or face first whenever you open Sharedots Remote (with App PIN as fallback).";
        activeDialog = new AlertDialog.Builder(activity)
                .setTitle(title)
                .setMessage(msg)
                .setCancelable(false)
                .setNegativeButton(L10n.isChinese() ? "暂不" : "Not Now", (d, w) -> {
                    activeDialog = null;
                    core.onBiometricOptInChoice(false);
                })
                .setPositiveButton(L10n.isChinese() ? "开启" : "Enable", (d, w) -> {
                    activeDialog = null;
                    core.onBiometricOptInChoice(true);
                })
                .create();
        activeDialog.show();
    }

    @Override
    public void showVerifyPin() {
        if (activeDialog != null && activeDialog.isShowing()) {
            return;
        }
        int pad = dp(20);
        LinearLayout container = new LinearLayout(activity);
        container.setOrientation(LinearLayout.VERTICAL);
        container.setPadding(pad, dp(12), pad, 0);

        EditText pinInput = pinField(L10n.isChinese() ? "输入应用 PIN" : "Enter App PIN");
        TextView errorView = new TextView(activity);
        errorView.setTextColor(0xFFDC2626);
        errorView.setTextSize(12);
        errorView.setPadding(0, dp(8), 0, 0);
        container.addView(pinInput);
        container.addView(errorView);

        AlertDialog.Builder builder = new AlertDialog.Builder(activity)
                .setTitle(L10n.isChinese() ? "输入应用 PIN 解锁" : "Unlock with App PIN")
                .setView(container)
                .setCancelable(false)
                .setPositiveButton(L10n.isChinese() ? "解锁" : "Unlock", null);

        if (core.isBiometricEnabled() && isSupported(activity)) {
            builder.setNeutralButton(L10n.isChinese() ? "使用生物识别" : "Use Biometrics", (d, w) -> {
                activeDialog = null;
                core.onRequestBiometricFromPinScreen();
            });
        }

        AlertDialog dialog = builder.create();
        dialog.setOnShowListener(d -> dialog.getButton(AlertDialog.BUTTON_POSITIVE).setOnClickListener(v -> {
            if (core.submitUnlockPin(pinInput.getText().toString())) {
                dialog.dismiss();
                activeDialog = null;
            } else {
                errorView.setText(L10n.isChinese() ? "PIN 错误，请重试" : "Incorrect PIN. Try again.");
                pinInput.setText("");
            }
        }));
        activeDialog = dialog;
        dialog.show();
    }

    @Override
    public void showChangePinVerify() {
        int pad = dp(20);
        LinearLayout container = new LinearLayout(activity);
        container.setOrientation(LinearLayout.VERTICAL);
        container.setPadding(pad, dp(12), pad, 0);

        EditText pinInput = pinField(L10n.isChinese() ? "输入当前应用 PIN" : "Enter current App PIN");
        TextView errorView = new TextView(activity);
        errorView.setTextColor(0xFFDC2626);
        errorView.setTextSize(12);
        errorView.setPadding(0, dp(8), 0, 0);
        container.addView(pinInput);
        container.addView(errorView);

        AlertDialog dialog = new AlertDialog.Builder(activity)
                .setTitle(L10n.isChinese() ? "验证当前 PIN" : "Verify Current PIN")
                .setView(container)
                .setNegativeButton(L10n.isChinese() ? "取消" : "Cancel", null)
                .setPositiveButton(L10n.isChinese() ? "继续" : "Continue", null)
                .create();
        dialog.setOnShowListener(d -> dialog.getButton(AlertDialog.BUTTON_POSITIVE).setOnClickListener(v -> {
            if (core.submitCurrentPinForChange(pinInput.getText().toString())) {
                dialog.dismiss();
                activeDialog = null;
            } else {
                errorView.setText(L10n.isChinese() ? "PIN 错误" : "Incorrect PIN.");
            }
        }));
        activeDialog = dialog;
        dialog.show();
    }

    @Override
    @SuppressWarnings("deprecation")
    public void promptBiometricForUnlock() {
        if (prompting || Build.VERSION.SDK_INT < Build.VERSION_CODES.P || !isActive()) {
            return;
        }
        prompting = true;
        cancellationSignal = new CancellationSignal();

        BiometricPrompt.Builder builder = new BiometricPrompt.Builder(activity)
                .setTitle(L10n.isChinese() ? "解锁 Sharedots Remote" : "Unlock Sharedots Remote")
                .setSubtitle(L10n.isChinese() ? "使用生物识别解锁" : "Verify with fingerprint or face")
                .setNegativeButton(
                        L10n.isChinese() ? "使用应用 PIN" : "Use App PIN",
                        activity.getMainExecutor(),
                        (dialog, which) -> {
                            prompting = false;
                            cancellationSignal = null;
                            core.onBiometricUnlockFallbackToPin();
                        });

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
            builder.setAllowedAuthenticators(
                    BiometricManager.Authenticators.BIOMETRIC_STRONG
                            | BiometricManager.Authenticators.BIOMETRIC_WEAK);
        }

        builder.build().authenticate(
                cancellationSignal,
                activity.getMainExecutor(),
                new BiometricPrompt.AuthenticationCallback() {
                    @Override
                    public void onAuthenticationSucceeded(BiometricPrompt.AuthenticationResult result) {
                        prompting = false;
                        cancellationSignal = null;
                        core.onBiometricUnlockSucceeded();
                    }

                    @Override
                    public void onAuthenticationError(int errorCode, CharSequence errString) {
                        prompting = false;
                        cancellationSignal = null;
                        core.onBiometricUnlockFallbackToPin();
                    }

                    @Override
                    public void onAuthenticationFailed() {
                        // System prompt remains open for retry.
                    }
                });
    }

    @Override
    @SuppressWarnings("deprecation")
    public void promptBiometricToEnable(Runnable onStateChanged) {
        if (prompting || Build.VERSION.SDK_INT < Build.VERSION_CODES.P || !isActive()) {
            if (onStateChanged != null) {
                onStateChanged.run();
            }
            return;
        }
        prompting = true;
        cancellationSignal = new CancellationSignal();

        BiometricPrompt.Builder builder = new BiometricPrompt.Builder(activity)
                .setTitle(L10n.isChinese() ? "确认开启生物识别" : "Confirm Biometric Unlock")
                .setSubtitle(L10n.isChinese() ? "验证指纹或面容以开启" : "Scan fingerprint or face to enable")
                .setNegativeButton(
                        L10n.isChinese() ? "取消" : "Cancel",
                        activity.getMainExecutor(),
                        (dialog, which) -> {
                            prompting = false;
                            cancellationSignal = null;
                            core.onBiometricEnableResult(false, onStateChanged);
                        });

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
            builder.setAllowedAuthenticators(
                    BiometricManager.Authenticators.BIOMETRIC_STRONG
                            | BiometricManager.Authenticators.BIOMETRIC_WEAK);
        }

        builder.build().authenticate(
                cancellationSignal,
                activity.getMainExecutor(),
                new BiometricPrompt.AuthenticationCallback() {
                    @Override
                    public void onAuthenticationSucceeded(BiometricPrompt.AuthenticationResult result) {
                        prompting = false;
                        cancellationSignal = null;
                        toast(L10n.isChinese() ? "已开启生物识别解锁" : "Biometric Unlock enabled");
                        core.onBiometricEnableResult(true, onStateChanged);
                    }

                    @Override
                    public void onAuthenticationError(int errorCode, CharSequence errString) {
                        prompting = false;
                        cancellationSignal = null;
                        core.onBiometricEnableResult(false, onStateChanged);
                    }
                });
    }

    private String validationMessage(AppLockCore.PinValidationResult result) {
        switch (result) {
            case TOO_SHORT:
                return L10n.isChinese() ? "PIN 至少需要 4 位数字" : "PIN must be at least 4 digits.";
            case TOO_LONG:
                return L10n.isChinese() ? "PIN 不能超过 32 位" : "PIN must be at most 32 digits.";
            case NON_NUMERIC:
                return L10n.isChinese() ? "PIN 只能包含数字" : "PIN must contain digits only.";
            case MISMATCH:
                return L10n.isChinese() ? "两次输入的 PIN 不一致" : "PINs do not match.";
            default:
                return "";
        }
    }

    private EditText pinField(String hint) {
        EditText input = new EditText(activity);
        input.setHint(hint);
        input.setInputType(InputType.TYPE_CLASS_NUMBER | InputType.TYPE_NUMBER_VARIATION_PASSWORD);
        input.setTransformationMethod(PasswordTransformationMethod.getInstance());
        input.setGravity(Gravity.CENTER_VERTICAL);
        input.setSingleLine(true);
        return input;
    }

    private int dp(float value) {
        return Math.round(value * activity.getResources().getDisplayMetrics().density);
    }

    private void toast(String msg) {
        Toast.makeText(activity, msg, Toast.LENGTH_SHORT).show();
    }
}
