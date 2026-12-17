package com.fongmi.android.tv.ui.activity;

import android.app.Activity;
import android.content.Intent;
import android.os.Bundle;
import android.webkit.JavascriptInterface;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

public class GrowthActivity extends Activity {
    private WebView web;
    @Override protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        web = new WebView(this);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        web.setWebViewClient(new WebViewClient());
        web.addJavascriptInterface(new Object() {
            @JavascriptInterface public void openPlayer() {
                runOnUiThread(() -> startActivity(new Intent(GrowthActivity.this, HomeActivity.class)));
            }
            @JavascriptInterface public void openInApp(String url) {
                runOnUiThread(() -> startActivity(new Intent(GrowthActivity.this, HomeActivity.class)));
            }
            @JavascriptInterface public void setLandscape(boolean on) {}
            @JavascriptInterface public void setChildLock(boolean on) {}
            @JavascriptInterface public String httpGet(String url) {
                try {
                    java.net.HttpURLConnection c = (java.net.HttpURLConnection) new java.net.URL(url).openConnection();
                    c.setRequestProperty("User-Agent", "Mozilla/5.0");
                    c.setRequestProperty("Referer", "https://www.bilibili.com/");
                    c.setConnectTimeout(8000); c.setReadTimeout(8000);
                    java.io.InputStream in = c.getInputStream();
                    java.io.ByteArrayOutputStream out = new java.io.ByteArrayOutputStream();
                    byte[] buf = new byte[8192]; int n;
                    while ((n = in.read(buf)) > 0) out.write(buf, 0, n);
                    return out.toString("UTF-8");
                } catch (Exception e) { return ""; }
            }
            @JavascriptInterface public void shareText(String title, String text) {
                runOnUiThread(() -> {
                    Intent i = new Intent(Intent.ACTION_SEND);
                    i.setType("text/plain"); i.putExtra(Intent.EXTRA_TEXT, text);
                    startActivity(Intent.createChooser(i, title));
                });
            }
        }, "AndroidBridge");
        setContentView(web);
        web.loadUrl("file:///android_asset/growth/index.html");
    }
    @Override public void onBackPressed() {
        if (web.canGoBack()) web.goBack(); else super.onBackPressed();
    }
}
