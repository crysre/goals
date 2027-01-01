package com.crysre.goals;

import android.app.Activity;
import android.content.res.Configuration;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.view.WindowInsets;
import android.webkit.*;
import java.io.IOException;

public final class MainActivity extends Activity {
    private static final String ROOT = "https://appassets.androidplatform.net/";
    private WebView web;
    private Updater updater;
    private ValueCallback<Uri[]> pending;

    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        web = new WebView(this);
        android.widget.FrameLayout frame = new android.widget.FrameLayout(this);
        frame.addView(web);
        setContentView(frame);
        applyTheme();
        web.addJavascriptInterface(new DeviceTheme(), "DeviceTheme");
        if (android.os.Build.VERSION.SDK_INT >= 30) {
            getWindow().setDecorFitsSystemWindows(false);
            frame.setOnApplyWindowInsetsListener((v, insets) -> {
                android.graphics.Insets edges = insets.getInsets(WindowInsets.Type.systemBars()
                    | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
                v.setPadding(edges.left,edges.top,edges.right,edges.bottom);
                return WindowInsets.CONSUMED;
            });
        }
        WebSettings settings = web.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        web.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest req) {
                return !req.getUrl().toString().startsWith(ROOT);
            }
            @Override public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest req) {
                String url = req.getUrl().toString();
                if (!url.startsWith(ROOT)) return new WebResourceResponse("text/plain","UTF-8",null);
                String file = url.substring(ROOT.length());
                if (file.isEmpty()) file = "index.html";
                String type = file.endsWith(".js") ? "application/javascript"
                    : file.endsWith(".css") ? "text/css" : "text/html";
                try {
                    return new WebResourceResponse(type,"UTF-8",getAssets().open(file));
                } catch (IOException e) {
                    return new WebResourceResponse("text/plain","UTF-8",null);
                }
            }
        });
        web.setWebChromeClient(new WebChromeClient() {
            @Override public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> result,
                    FileChooserParams params) {
                if (pending != null) pending.onReceiveValue(null);
                pending = result;
                Intent picker = new Intent(Intent.ACTION_OPEN_DOCUMENT)
                    .addCategory(Intent.CATEGORY_OPENABLE).setType(java.util.Arrays.asList(params.getAcceptTypes()).contains("image/*") ? "image/*" : "*/*");
                startActivityForResult(picker,1);
                return true;
            }
        });
        web.addJavascriptInterface(new BackupWriter(), "GoalsWriter");
        updater = new Updater(this,web);
        web.addJavascriptInterface(updater,"GoalsUpdater");
        web.loadUrl(ROOT);
    }

    private volatile boolean night;
    public final class DeviceTheme {
        @JavascriptInterface public boolean isDark() { return night; }
        @JavascriptInterface public String choice() {
            return getSharedPreferences("appearance",0).getString("choice","System");
        }
        @JavascriptInterface public void saveChoice(String value) {
            if (!"System".equals(value) && !"Light".equals(value) && !"Dark".equals(value)) return;
            getSharedPreferences("appearance",0).edit().putString("choice",value).apply();
            runOnUiThread(MainActivity.this::applyTheme);
        }
    }

    private void applyTheme() {
        night = (getResources().getConfiguration().uiMode & Configuration.UI_MODE_NIGHT_MASK)
            == Configuration.UI_MODE_NIGHT_YES;
        String choice = new DeviceTheme().choice();
        boolean dark = "System".equals(choice) ? night : "Dark".equals(choice);
        Configuration override = new Configuration(getResources().getConfiguration());
        override.uiMode = (override.uiMode & ~Configuration.UI_MODE_NIGHT_MASK)
            | (dark ? Configuration.UI_MODE_NIGHT_YES : Configuration.UI_MODE_NIGHT_NO);
        android.util.TypedValue background = new android.util.TypedValue();
        getTheme().resolveAttribute(android.R.attr.windowBackground, background, true);
        int color = background.resourceId != 0 ? createConfigurationContext(override).getColor(background.resourceId) : background.data;
        web.setBackgroundColor(color);
        getWindow().setBackgroundDrawable(new android.graphics.drawable.ColorDrawable(color));
        if (android.os.Build.VERSION.SDK_INT >= 30) {
            int bars = android.view.WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS
                | android.view.WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS;
            android.view.WindowInsetsController controller = getWindow().getInsetsController();
            if (controller != null) controller.setSystemBarsAppearance(dark ? 0 : bars, bars);
        }
    }

    @Override public void onConfigurationChanged(Configuration config) {
        super.onConfigurationChanged(config);
        applyTheme();
        web.evaluateJavascript("window.dispatchEvent(new Event('device-theme'))", null);
    }

    private volatile Uri destination;
    private java.io.OutputStream output;

    public final class BackupWriter {
        @JavascriptInterface public void choose() {
            runOnUiThread(() -> {
                Intent save = new Intent(Intent.ACTION_CREATE_DOCUMENT)
                    .addCategory(Intent.CATEGORY_OPENABLE).setType("application/octet-stream")
                    .putExtra(Intent.EXTRA_TITLE, "Goals-" + java.time.LocalDate.now() + ".goals");
                startActivityForResult(save, 2);
            });
        }
        @JavascriptInterface public synchronized boolean write(String base64) {
            try {
                if (output == null) {
                    if (destination == null) return false;
                    output = getContentResolver().openOutputStream(destination, "wt");
                    destination = null;
                }
                if (output == null) return false;
                output.write(android.util.Base64.decode(base64, android.util.Base64.DEFAULT));
                return true;
            } catch (Exception e) { return false; }
        }
        @JavascriptInterface public synchronized boolean finish() {
            destination = null;
            try {
                if (output == null) return false;
                output.close();
                return true;
            } catch (IOException e) { return false; }
            finally { output = null; }
        }
    }

    @Override protected void onActivityResult(int request,int result,Intent data) {
        super.onActivityResult(request,result,data);
        if (request == 3) updater.permissionResult();
        if (request == 2) {
            destination = result == RESULT_OK && data != null ? data.getData() : null;
            web.evaluateJavascript("window.dispatchEvent(new CustomEvent('backup-target',{detail:" + (destination != null) + "}))", null);
        }
        if (request == 1 && pending != null) {
            Uri uri = result == RESULT_OK && data != null ? data.getData() : null;
            pending.onReceiveValue(uri != null && "content".equals(uri.getScheme()) ? new Uri[]{uri} : null);
            pending = null;
        }
    }

    @Override public void onBackPressed() {
        if (web.canGoBack()) web.goBack();
        else super.onBackPressed();
    }
}






