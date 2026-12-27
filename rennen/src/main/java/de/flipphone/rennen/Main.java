package de.flipphone.rennen;

import android.app.Activity;
import android.os.Build;
import android.os.Bundle;
import android.view.DisplayCutout;
import android.view.View;
import android.view.WindowManager;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

/** Testversion des Rennens: zeigt assets/index.html im Vollbild. */
public class Main extends Activity {
    private static final int FULLSCREEN = View.SYSTEM_UI_FLAG_LAYOUT_STABLE
            | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION
            | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN
            | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
            | View.SYSTEM_UI_FLAG_FULLSCREEN
            | View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY;

    WebView web;
    /** Höhe der Kamera-Aussparung in CSS-Pixeln. */
    private int notch;

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        web = new WebView(this);
        WebSettings settings = web.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setMediaPlaybackRequiresUserGesture(false);
        settings.setTextZoom(100);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        web.setWebViewClient(new WebViewClient() {
            @Override
            public void onPageFinished(WebView view, String url) {
                applyNotch();
            }
        });
        // Bis an den oberen Rand zeichnen statt eines schwarzen Balkens neben der Kamera.
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
            WindowManager.LayoutParams window = getWindow().getAttributes();
            window.layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
            getWindow().setAttributes(window);
            web.setOnApplyWindowInsetsListener((view, insets) -> {
                DisplayCutout cutout = insets.getDisplayCutout();
                notch = cutout == null ? 0 : Math.round(cutout.getSafeInsetTop() / getResources().getDisplayMetrics().density);
                applyNotch();
                return view.onApplyWindowInsets(insets);
            });
        }
        setContentView(web);
        web.setSystemUiVisibility(FULLSCREEN);
        web.loadUrl("file:///android_asset/index.html");
    }

    /** Sagt dem Spiel, wie viel Platz es oben für die Kamera freihalten muss. */
    private void applyNotch() {
        web.evaluateJavascript("document.documentElement.style.setProperty('--st','" + notch + "px')", null);
    }

    @Override
    public void onBackPressed() {
        web.evaluateJavascript("window.appBack?appBack():true", close -> {
            if ("true".equals(close)) finish();
        });
    }

    @Override
    protected void onPause() {
        super.onPause();
        if (web != null) web.onPause();
    }

    @Override
    protected void onResume() {
        super.onResume();
        if (web == null) return;
        web.onResume();
        web.setSystemUiVisibility(FULLSCREEN);
    }
}
