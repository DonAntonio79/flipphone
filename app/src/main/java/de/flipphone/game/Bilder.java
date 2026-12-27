package de.flipphone.game;

import android.net.Uri;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebView;

/** Öffnet die Bildauswahl für eigene Board-Designs. */
class Bilder extends WebChromeClient {
    private final Main main;

    Bilder(Main main) {
        this.main = main;
    }

    @Override
    public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> callback, FileChooserParams params) {
        main.cb = callback;
        main.startActivityForResult(params.createIntent(), 1);
        return true;
    }
}
