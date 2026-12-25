package com.d10hash.adenvelope;

import android.content.Intent;
import android.content.pm.PackageInfo;
import android.content.pm.PackageManager;
import android.content.pm.Signature;
import android.os.Build;
import android.net.Uri;
import android.os.Bundle;
import android.webkit.JavascriptInterface;
import android.webkit.WebResourceRequest;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import java.security.MessageDigest;
import java.util.Locale;

import android.app.Activity;
import androidx.webkit.WebViewAssetLoader;

public final class MainActivity extends Activity {
    private static final String APP_HOST = "appassets.androidplatform.net";
    private WebView webView;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        webView = new WebView(this);
        webView.setBackgroundColor(0xFF101827);
        webView.getSettings().setJavaScriptEnabled(true);
        webView.getSettings().setDomStorageEnabled(true);
        webView.getSettings().setDatabaseEnabled(true);
        webView.getSettings().setAllowFileAccess(false);
        webView.getSettings().setAllowContentAccess(false);
        webView.getSettings().setMixedContentMode(android.webkit.WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        webView.addJavascriptInterface(new NativeBridge(), "AndroidBridge");

        WebViewAssetLoader assetLoader = new WebViewAssetLoader.Builder()
                .addPathHandler("/assets/", new WebViewAssetLoader.AssetsPathHandler(this))
                .build();

        webView.setWebViewClient(new WebViewClient() {
            @Override
            public android.webkit.WebResourceResponse shouldInterceptRequest(
                    WebView view, WebResourceRequest request) {
                return assetLoader.shouldInterceptRequest(request.getUrl());
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri uri = request.getUrl();
                if (APP_HOST.equals(uri.getHost())) return false;
                if ("https".equals(uri.getScheme()) || "http".equals(uri.getScheme())) {
                    try {
                        startActivity(new Intent(Intent.ACTION_VIEW, uri));
                    } catch (Exception ignored) {
                        // No compatible browser is available.
                    }
                }
                return true;
            }
        });

        setContentView(webView);
        webView.loadUrl("https://" + APP_HOST + "/assets/index.html");

        if (BuildConfig.DEBUG) WebView.setWebContentsDebuggingEnabled(true);
    }

    private final class NativeBridge {
        @JavascriptInterface
        public String getSigningCertificateSha256() {
            try {
                PackageManager manager = getPackageManager();
                PackageInfo info;
                Signature[] signatures;
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
                    info = manager.getPackageInfo(getPackageName(), PackageManager.GET_SIGNING_CERTIFICATES);
                    signatures = info.signingInfo == null ? null : info.signingInfo.getApkContentsSigners();
                } else {
                    info = manager.getPackageInfo(getPackageName(), PackageManager.GET_SIGNATURES);
                    signatures = info.signatures;
                }
                if (signatures == null || signatures.length == 0) return "Indisponible";
                byte[] digest = MessageDigest.getInstance("SHA-256").digest(signatures[0].toByteArray());
                StringBuilder fingerprint = new StringBuilder();
                for (byte value : digest) {
                    if (fingerprint.length() > 0) fingerprint.append(':');
                    fingerprint.append(String.format(Locale.US, "%02X", value & 0xFF));
                }
                return fingerprint.toString();
            } catch (Exception error) {
                return "Indisponible";
            }
        }

        @JavascriptInterface
        public void shareText(String title, String text, String mimeType) {
            runOnUiThread(() -> {
                String safeType = ("text/csv".equals(mimeType) || "application/json".equals(mimeType))
                        ? mimeType : "text/plain";
                Intent send = new Intent(Intent.ACTION_SEND);
                send.setType(safeType);
                send.putExtra(Intent.EXTRA_SUBJECT, title == null ? "AD ENVELOPE" : title);
                send.putExtra(Intent.EXTRA_TEXT, text == null ? "" : text);
                startActivity(Intent.createChooser(send, "Partager avec"));
            });
        }
    }

    @Override
    public void onBackPressed() {
        if (webView != null && webView.canGoBack()) webView.goBack();
        else super.onBackPressed();
    }

    @Override
    protected void onDestroy() {
        if (webView != null) {
            webView.removeJavascriptInterface("AndroidBridge");
            webView.destroy();
            webView = null;
        }
        super.onDestroy();
    }
}
