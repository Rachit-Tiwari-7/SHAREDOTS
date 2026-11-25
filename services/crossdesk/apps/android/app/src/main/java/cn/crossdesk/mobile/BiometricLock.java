package cn.crossdesk.mobile;

import android.app.Activity;
import android.app.Dialog;
import android.app.KeyguardManager;
import android.content.Context;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.hardware.biometrics.BiometricManager;
import android.hardware.biometrics.BiometricPrompt;
import android.os.Build;
import android.os.CancellationSignal;
import android.text.InputType;
import android.text.method.PasswordTransformationMethod;
import android.view.Gravity;
import android.view.View;
import android.view.Window;
import android.view.WindowManager;
import android.widget.EditText;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;
import android.widget.Toast;

/**
 * Custom App MPIN + optional Biometric unlock gate for Remote-Dots on Android.
 * Delegates state transitions and cryptographic PIN handling to {@link AppLockCore}.
 */
final class BiometricLock implements AppLockCore.Host {
    private static final int SURFACE_BG = 0xFFFFFFFF;
    private static final int FIELD_BG = 0xFFF4F4F5;
    private static final int FIELD_BORDER = 0xFFE4E4E7;
    private static final int TEXT_PRIMARY = 0xFF09090B;
    private static final int TEXT_SECONDARY = 0xFF71717A;
    private static final int ACCENT_BLACK = 0xFF000000;
    private static final int ERROR_RED = 0xFFDC2626;

    private final Activity activity;
    private final AppLockCore core;
    private boolean prompting;
    private Dialog activeDialog;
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
        LinearLayout card = themedCard();
        addHeader(
                card,
                "REMOTE-DOTS",
                isChange
                        ? (L10n.isChinese() ? "修改应用 MPIN" : "Change App MPIN")
                        : (L10n.isChinese() ? "设置应用 MPIN" : "Set App MPIN"),
                L10n.isChinese()
                        ? "请设置一个仅用于 Remote-Dots 的自定义 MPIN（与锁屏密码独立）。"
                        : "Create a 4+ digit MPIN to protect Remote-Dots on this device.");

        PinFieldHolder pinField = themedPinField(L10n.isChinese() ? "输入新 MPIN（至少 4 位）" : "Enter new MPIN (min 4 digits)");
        PinFieldHolder confirmField = themedPinField(L10n.isChinese() ? "确认新 MPIN" : "Confirm new MPIN");
        card.addView(pinField.row);
        gap(card, 10);
        card.addView(confirmField.row);

        TextView errorView = errorText();
        card.addView(errorView);
        gap(card, 16);

        Dialog dialog = buildCardDialog(card, isChange);
        TextView saveBtn = primaryButton(L10n.isChinese() ? "保存 MPIN" : "Save MPIN", () -> {
            AppLockCore.PinValidationResult result = core.submitNewPin(
                    pinField.input.getText().toString(),
                    confirmField.input.getText().toString(),
                    isChange);
            if (result == AppLockCore.PinValidationResult.OK) {
                dialog.dismiss();
                activeDialog = null;
                if (isChange) {
                    toast(L10n.isChinese() ? "应用 MPIN 已更新" : "App MPIN updated");
                }
                return;
            }
            errorView.setText(validationMessage(result));
            errorView.setVisibility(View.VISIBLE);
        });
        card.addView(saveBtn);

        if (isChange) {
            gap(card, 8);
            card.addView(secondaryButton(L10n.isChinese() ? "取消" : "Cancel", () -> {
                dialog.dismiss();
                activeDialog = null;
            }));
        }

        activeDialog = dialog;
        dialog.show();
        pinField.input.requestFocus();
    }

    @Override
    public void showBiometricOptIn() {
        LinearLayout card = themedCard();
        addHeader(
                card,
                "BIOMETRICS",
                L10n.isChinese() ? "开启生物识别解锁？" : "Enable Biometric Unlock?",
                L10n.isChinese()
                        ? "以后打开 Remote-Dots 时优先使用指纹或面容解锁（也可随时使用 MPIN）。"
                        : "Use your fingerprint or face first whenever you open Remote-Dots (with MPIN fallback).");

        Dialog dialog = buildCardDialog(card, false);
        card.addView(primaryButton(L10n.isChinese() ? "开启" : "Enable Biometrics", () -> {
            dialog.dismiss();
            activeDialog = null;
            core.onBiometricOptInChoice(true);
        }));
        gap(card, 8);
        card.addView(secondaryButton(L10n.isChinese() ? "暂不" : "Not Now", () -> {
            dialog.dismiss();
            activeDialog = null;
            core.onBiometricOptInChoice(false);
        }));

        activeDialog = dialog;
        dialog.show();
    }

    @Override
    public void showVerifyPin() {
        if (activeDialog != null && activeDialog.isShowing()) {
            return;
        }
        LinearLayout card = themedCard();
        addHeader(
                card,
                "REMOTE-DOTS",
                L10n.isChinese() ? "输入 MPIN 解锁" : "Unlock Remote-Dots",
                L10n.isChinese() ? "输入您的应用 MPIN 以继续。" : "Enter your App MPIN to continue.");

        PinFieldHolder pinField = themedPinField(L10n.isChinese() ? "输入应用 MPIN" : "Enter App MPIN");
        card.addView(pinField.row);

        TextView errorView = errorText();
        card.addView(errorView);
        gap(card, 16);

        Dialog dialog = buildCardDialog(card, false);
        card.addView(primaryButton(L10n.isChinese() ? "解锁" : "Unlock", () -> {
            if (core.submitUnlockPin(pinField.input.getText().toString())) {
                dialog.dismiss();
                activeDialog = null;
            } else {
                errorView.setText(L10n.isChinese() ? "MPIN 错误，请重试" : "Incorrect MPIN. Try again.");
                errorView.setVisibility(View.VISIBLE);
                pinField.input.setText("");
            }
        }));

        if (core.isBiometricEnabled() && isSupported(activity)) {
            gap(card, 8);
            card.addView(secondaryButton(L10n.isChinese() ? "使用生物识别" : "Use Biometrics", () -> {
                dialog.dismiss();
                activeDialog = null;
                core.onRequestBiometricFromPinScreen();
            }));
        }

        activeDialog = dialog;
        dialog.show();
        pinField.input.requestFocus();
    }

    @Override
    public void showChangePinVerify() {
        LinearLayout card = themedCard();
        addHeader(
                card,
                "SECURITY",
                L10n.isChinese() ? "验证当前 MPIN" : "Verify Current MPIN",
                L10n.isChinese() ? "输入当前应用 MPIN 以继续修改。" : "Enter your current App MPIN to set a new one.");

        PinFieldHolder pinField = themedPinField(L10n.isChinese() ? "输入当前应用 MPIN" : "Enter current MPIN");
        card.addView(pinField.row);

        TextView errorView = errorText();
        card.addView(errorView);
        gap(card, 16);

        Dialog dialog = buildCardDialog(card, true);
        card.addView(primaryButton(L10n.isChinese() ? "继续" : "Continue", () -> {
            if (core.submitCurrentPinForChange(pinField.input.getText().toString())) {
                dialog.dismiss();
                activeDialog = null;
            } else {
                errorView.setText(L10n.isChinese() ? "MPIN 错误" : "Incorrect MPIN.");
                errorView.setVisibility(View.VISIBLE);
            }
        }));
        gap(card, 8);
        card.addView(secondaryButton(L10n.isChinese() ? "取消" : "Cancel", () -> {
            dialog.dismiss();
            activeDialog = null;
        }));

        activeDialog = dialog;
        dialog.show();
        pinField.input.requestFocus();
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
                .setTitle(L10n.isChinese() ? "解锁 Remote-Dots" : "Unlock Remote-Dots")
                .setSubtitle(L10n.isChinese() ? "使用生物识别解锁" : "Verify with fingerprint or face")
                .setNegativeButton(
                        L10n.isChinese() ? "使用 MPIN" : "Use MPIN",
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

    private LinearLayout themedCard() {
        LinearLayout card = new LinearLayout(activity);
        card.setOrientation(LinearLayout.VERTICAL);
        card.setPadding(dp(24), dp(24), dp(24), dp(20));
        GradientDrawable bg = new GradientDrawable();
        bg.setColor(SURFACE_BG);
        bg.setCornerRadius(dp(24));
        bg.setStroke(dp(1), FIELD_BORDER);
        card.setBackground(bg);
        card.setClipToOutline(true);
        return card;
    }

    private void addHeader(LinearLayout card, String badgeText, String titleText, String subtitleText) {
        TextView badge = new TextView(activity);
        badge.setText(badgeText);
        badge.setTextColor(Color.WHITE);
        badge.setTextSize(10);
        badge.setTypeface(Typeface.DEFAULT_BOLD);
        badge.setLetterSpacing(0.12f);
        badge.setPadding(dp(10), dp(4), dp(10), dp(4));
        GradientDrawable pill = new GradientDrawable();
        pill.setColor(ACCENT_BLACK);
        pill.setCornerRadius(dp(999));
        badge.setBackground(pill);
        LinearLayout.LayoutParams badgeLp = new LinearLayout.LayoutParams(-2, -2);
        card.addView(badge, badgeLp);
        gap(card, 14);

        TextView title = new TextView(activity);
        title.setText(titleText);
        title.setTextColor(TEXT_PRIMARY);
        title.setTextSize(20);
        title.setTypeface(Typeface.DEFAULT_BOLD);
        card.addView(title);
        gap(card, 6);

        TextView subtitle = new TextView(activity);
        subtitle.setText(subtitleText);
        subtitle.setTextColor(TEXT_SECONDARY);
        subtitle.setTextSize(13);
        subtitle.setLineSpacing(dp(3), 1f);
        card.addView(subtitle);
        gap(card, 18);
    }

    private static final class PinFieldHolder {
        final LinearLayout row;
        final EditText input;

        PinFieldHolder(LinearLayout row, EditText input) {
            this.row = row;
            this.input = input;
        }
    }

    private PinFieldHolder themedPinField(String hint) {
        LinearLayout row = new LinearLayout(activity);
        row.setOrientation(LinearLayout.HORIZONTAL);
        row.setGravity(Gravity.CENTER_VERTICAL);
        row.setPadding(dp(14), 0, dp(8), 0);
        GradientDrawable bg = new GradientDrawable();
        bg.setColor(FIELD_BG);
        bg.setCornerRadius(dp(14));
        bg.setStroke(dp(1), FIELD_BORDER);
        row.setBackground(bg);

        EditText input = new EditText(activity);
        input.setHint(hint);
        input.setHintTextColor(0xFFA1A1AA);
        input.setTextColor(TEXT_PRIMARY);
        input.setTextSize(16);
        input.setTypeface(Typeface.MONOSPACE, Typeface.BOLD);
        input.setLetterSpacing(0.15f);
        input.setBackgroundColor(Color.TRANSPARENT);
        input.setInputType(InputType.TYPE_CLASS_NUMBER | InputType.TYPE_NUMBER_VARIATION_PASSWORD);
        input.setTransformationMethod(PasswordTransformationMethod.getInstance());
        input.setGravity(Gravity.CENTER_VERTICAL);
        input.setSingleLine(true);
        input.setOnFocusChangeListener((v, hasFocus) -> {
            GradientDrawable focused = new GradientDrawable();
            focused.setColor(FIELD_BG);
            focused.setCornerRadius(dp(14));
            focused.setStroke(dp(hasFocus ? 2 : 1), hasFocus ? ACCENT_BLACK : FIELD_BORDER);
            row.setBackground(focused);
        });
        row.addView(input, new LinearLayout.LayoutParams(0, dp(50), 1f));

        TextView toggle = new TextView(activity);
        toggle.setText(L10n.isChinese() ? "显示" : "Show");
        toggle.setTextColor(TEXT_SECONDARY);
        toggle.setTextSize(12);
        toggle.setTypeface(Typeface.DEFAULT_BOLD);
        toggle.setPadding(dp(10), dp(10), dp(10), dp(10));
        toggle.setOnClickListener(v -> {
            boolean hidden = input.getTransformationMethod() != null;
            input.setTransformationMethod(hidden ? null : PasswordTransformationMethod.getInstance());
            input.setSelection(input.length());
            toggle.setText(hidden
                    ? (L10n.isChinese() ? "隐藏" : "Hide")
                    : (L10n.isChinese() ? "显示" : "Show"));
        });
        row.addView(toggle);

        return new PinFieldHolder(row, input);
    }

    private TextView errorText() {
        TextView errorView = new TextView(activity);
        errorView.setTextColor(ERROR_RED);
        errorView.setTextSize(12);
        errorView.setPadding(dp(2), dp(8), dp(2), 0);
        errorView.setVisibility(View.GONE);
        return errorView;
    }

    private TextView primaryButton(String label, Runnable onClick) {
        TextView btn = new TextView(activity);
        btn.setText(label);
        btn.setTextColor(Color.WHITE);
        btn.setTextSize(15);
        btn.setTypeface(Typeface.DEFAULT_BOLD);
        btn.setGravity(Gravity.CENTER);
        btn.setMinHeight(dp(48));
        GradientDrawable bg = new GradientDrawable();
        bg.setColor(ACCENT_BLACK);
        bg.setCornerRadius(dp(14));
        btn.setBackground(bg);
        btn.setClickable(true);
        btn.setFocusable(true);
        btn.setOnClickListener(v -> onClick.run());
        btn.setLayoutParams(new LinearLayout.LayoutParams(-1, dp(48)));
        return btn;
    }

    private TextView secondaryButton(String label, Runnable onClick) {
        TextView btn = new TextView(activity);
        btn.setText(label);
        btn.setTextColor(TEXT_SECONDARY);
        btn.setTextSize(14);
        btn.setTypeface(Typeface.DEFAULT_BOLD);
        btn.setGravity(Gravity.CENTER);
        btn.setMinHeight(dp(42));
        btn.setClickable(true);
        btn.setFocusable(true);
        btn.setOnClickListener(v -> onClick.run());
        btn.setLayoutParams(new LinearLayout.LayoutParams(-1, dp(42)));
        return btn;
    }

    @SuppressWarnings("deprecation")
    private Dialog buildCardDialog(LinearLayout card, boolean cancelable) {
        Dialog dialog = new Dialog(activity);
        dialog.requestWindowFeature(Window.FEATURE_NO_TITLE);
        dialog.setCancelable(cancelable);
        dialog.setCanceledOnTouchOutside(cancelable);
        ScrollView scroll = new ScrollView(activity);
        scroll.addView(card);
        dialog.setContentView(scroll);
        Window window = dialog.getWindow();
        if (window != null) {
            window.setBackgroundDrawableResource(android.R.color.transparent);
            window.setSoftInputMode(WindowManager.LayoutParams.SOFT_INPUT_ADJUST_RESIZE);
            window.setDimAmount(0.45f);
            int widthDp = activity.getResources().getConfiguration().screenWidthDp;
            window.setLayout(dp(Math.min(380, Math.max(280, widthDp - 40))), -2);
            window.setGravity(Gravity.CENTER);
        }
        return dialog;
    }

    private void gap(LinearLayout parent, int heightDp) {
        parent.addView(new View(activity), new LinearLayout.LayoutParams(1, dp(heightDp)));
    }

    private String validationMessage(AppLockCore.PinValidationResult result) {
        switch (result) {
            case TOO_SHORT:
                return L10n.isChinese() ? "MPIN 至少需要 4 位数字" : "MPIN must be at least 4 digits.";
            case TOO_LONG:
                return L10n.isChinese() ? "MPIN 不能超过 32 位" : "MPIN must be at most 32 digits.";
            case NON_NUMERIC:
                return L10n.isChinese() ? "MPIN 只能包含数字" : "MPIN must contain digits only.";
            case MISMATCH:
                return L10n.isChinese() ? "两次输入的 MPIN 不一致" : "MPINs do not match.";
            default:
                return "";
        }
    }

    private int dp(float value) {
        return Math.round(value * activity.getResources().getDisplayMetrics().density);
    }

    private void toast(String msg) {
        Toast.makeText(activity, msg, Toast.LENGTH_SHORT).show();
    }
}
