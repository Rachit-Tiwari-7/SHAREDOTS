package cn.crossdesk.mobile;

import android.app.Application;
import android.content.Context;
import android.content.res.Configuration;
import java.util.Locale;

/** Initialize localization before any activity, background service or model. */
public final class CrossDeskApplication extends Application {
    @Override protected void attachBaseContext(Context base) {
        Locale.setDefault(Locale.ENGLISH);
        Configuration config = new Configuration(base.getResources().getConfiguration());
        config.setLocale(Locale.ENGLISH);
        super.attachBaseContext(base.createConfigurationContext(config));
    }

    @Override public void onCreate() {
        super.onCreate();
        Locale.setDefault(Locale.ENGLISH);
        L10n.initialize(this);
    }
}
