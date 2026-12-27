package de.donantonio.koenigko;

import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.view.WindowManager;
import android.webkit.*;
import java.io.*;
import java.util.*;

/** Hülle um das Spiel: lädt alle Dateien aus der App selbst, ohne Internet. */
public class Main extends Activity {
  static final String HOST = "appassets.androidplatform.net";
  WebView web;

  @Override protected void onCreate(Bundle b) {
    super.onCreate(b);
    getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
    web = new WebView(this);
    web.setBackgroundColor(0xfff5661f);
    WebSettings s = web.getSettings();
    s.setJavaScriptEnabled(true);
    s.setDomStorageEnabled(true);
    s.setAllowFileAccess(false);
    s.setAllowContentAccess(false);
    s.setTextZoom(100);
    s.setMediaPlaybackRequiresUserGesture(false);
    web.setOverScrollMode(WebView.OVER_SCROLL_NEVER);
    web.setWebViewClient(new WebViewClient() {
      @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
        Uri u = r.getUrl();
        if (!HOST.equals(u.getHost())) return null;
        String p = u.getPath() == null || u.getPath().equals("/") ? "index.html" : u.getPath().substring(1);
        String t = p.endsWith(".html") ? "text/html" : p.endsWith(".js") ? "text/javascript" : p.endsWith(".css") ? "text/css" : p.endsWith(".mp3") ? "audio/mpeg" : "font/woff2";
        try {
          return new WebResourceResponse(t, t.startsWith("text") ? "utf-8" : null, getAssets().open(p));
        } catch (IOException e) {
          return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found", new HashMap<String, String>(), new ByteArrayInputStream(new byte[0]));
        }
      }
      public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
        return !HOST.equals(r.getUrl().getHost());
      }
    });
    web.addJavascriptInterface(new Bridge(), "KOApp");
    setContentView(web);
    web.loadUrl("https://" + HOST + "/");
  }

  /** Vom Spiel aus: Link teilen oder kopieren. */
  class Bridge {
    @JavascriptInterface public void share(final String text) {
      runOnUiThread(new Runnable() { @Override public void run() {
        Intent i = new Intent(Intent.ACTION_SEND);
        i.setType("text/plain");
        i.putExtra(Intent.EXTRA_TEXT, text);
        startActivity(Intent.createChooser(i, "Einladung schicken"));
      } });
    }
    @JavascriptInterface public void copy(final String text) {
      runOnUiThread(new Runnable() { @Override public void run() {
        ((android.content.ClipboardManager) getSystemService(CLIPBOARD_SERVICE)).setPrimaryClip(android.content.ClipData.newPlainText("König K.O.", text));
      } });
    }
  }

  @Override public void onBackPressed() {
    web.evaluateJavascript("window.KO&&KO.back()?1:0", new ValueCallback<String>() {
      @Override public void onReceiveValue(String v) { if (!"1".equals(v)) moveTaskToBack(true); }
    });
  }
  @Override protected void onPause() { super.onPause(); web.onPause(); }
  @Override protected void onResume() { super.onResume(); web.onResume(); }
  @Override protected void onDestroy() { web.destroy(); super.onDestroy(); }
}
