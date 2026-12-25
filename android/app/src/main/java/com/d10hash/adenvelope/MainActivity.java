package com.d10hash.adenvelope;

import android.Manifest;
import android.app.Activity;
import android.content.Intent;
import android.content.pm.PackageInfo;
import android.content.pm.PackageManager;
import android.content.pm.Signature;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.telephony.CellInfo;
import android.telephony.CellInfoGsm;
import android.telephony.CellInfoLte;
import android.telephony.CellInfoNr;
import android.telephony.CellInfoWcdma;
import android.telephony.CellIdentity;
import android.telephony.TelephonyManager;
import android.webkit.JavascriptInterface;
import android.webkit.WebResourceRequest;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.webkit.WebChromeClient;
import android.webkit.GeolocationPermissions;
import androidx.webkit.WebViewAssetLoader;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.io.BufferedReader;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.net.HttpURLConnection;
import java.net.URL;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.List;
import java.util.Locale;

public final class MainActivity extends Activity {
    private static final String APP_HOST = "appassets.androidplatform.net";
    private static final int CELL_PERMISSION_REQUEST = 7101;
    private static final String[] CELL_PERMISSIONS = new String[] {
            Manifest.permission.ACCESS_FINE_LOCATION,
            Manifest.permission.READ_PHONE_STATE
    };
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
        webView.getSettings().setGeolocationEnabled(true);
        webView.setWebChromeClient(new WebChromeClient() {
            @Override
            public void onGeolocationPermissionsShowPrompt(String origin, GeolocationPermissions.Callback callback) {
                callback.invoke(origin, hasCellPermissions(), false);
            }
        });
        webView.addJavascriptInterface(new NativeBridge(), "AndroidBridge");

        WebViewAssetLoader assetLoader = new WebViewAssetLoader.Builder()
                .addPathHandler("/assets/", new WebViewAssetLoader.AssetsPathHandler(this))
                .build();
        webView.setWebViewClient(new WebViewClient() {
            @Override
            public android.webkit.WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                return assetLoader.shouldInterceptRequest(request.getUrl());
            }
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri uri = request.getUrl();
                if (APP_HOST.equals(uri.getHost())) return false;
                if ("https".equals(uri.getScheme()) || "http".equals(uri.getScheme())) {
                    try { startActivity(new Intent(Intent.ACTION_VIEW, uri)); }
                    catch (Exception ignored) { }
                }
                return true;
            }
        });
        setContentView(webView);
        webView.loadUrl("https://" + APP_HOST + "/assets/index.html");
        if (BuildConfig.DEBUG) WebView.setWebContentsDebuggingEnabled(true);
    }

    private boolean hasCellPermissions() {
        return checkSelfPermission(Manifest.permission.ACCESS_FINE_LOCATION) == PackageManager.PERMISSION_GRANTED
                && checkSelfPermission(Manifest.permission.READ_PHONE_STATE) == PackageManager.PERMISSION_GRANTED;
    }

    private void notifyWebPermissions(boolean granted) {
        if (webView != null) webView.post(() -> webView.evaluateJavascript(
                "window.onCellPermissionsResult && window.onCellPermissionsResult(" + granted + ")", null));
    }

    @Override
    public void onRequestPermissionsResult(int requestCode, String[] permissions, int[] grantResults) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults);
        if (requestCode == CELL_PERMISSION_REQUEST) notifyWebPermissions(hasCellPermissions());
    }

    private static String radioName(CellInfo info) {
        if (info instanceof CellInfoLte) return "LTE";
        if (info instanceof CellInfoGsm) return "GSM";
        if (info instanceof CellInfoWcdma) return "UMTS";
        if (Build.VERSION.SDK_INT >= 29 && info instanceof CellInfoNr) return "NR";
        return "UNKNOWN";
    }

    private static String mcc(CellIdentity identity) {
        if (Build.VERSION.SDK_INT >= 28) {
            if (identity instanceof android.telephony.CellIdentityLte) return ((android.telephony.CellIdentityLte) identity).getMccString();
            if (identity instanceof android.telephony.CellIdentityGsm) return ((android.telephony.CellIdentityGsm) identity).getMccString();
            if (identity instanceof android.telephony.CellIdentityWcdma) return ((android.telephony.CellIdentityWcdma) identity).getMccString();
            if (Build.VERSION.SDK_INT >= 29 && identity instanceof android.telephony.CellIdentityNr) return ((android.telephony.CellIdentityNr) identity).getMccString();
        }
        return "";
    }

    private static String mnc(CellIdentity identity) {
        if (Build.VERSION.SDK_INT >= 28) {
            if (identity instanceof android.telephony.CellIdentityLte) return ((android.telephony.CellIdentityLte) identity).getMncString();
            if (identity instanceof android.telephony.CellIdentityGsm) return ((android.telephony.CellIdentityGsm) identity).getMncString();
            if (identity instanceof android.telephony.CellIdentityWcdma) return ((android.telephony.CellIdentityWcdma) identity).getMncString();
            if (Build.VERSION.SDK_INT >= 29 && identity instanceof android.telephony.CellIdentityNr) return ((android.telephony.CellIdentityNr) identity).getMncString();
        }
        return "";
    }

    private static long areaCode(CellIdentity identity) {
        if (identity instanceof android.telephony.CellIdentityLte) return ((android.telephony.CellIdentityLte) identity).getTac();
        if (identity instanceof android.telephony.CellIdentityGsm) return ((android.telephony.CellIdentityGsm) identity).getLac();
        if (identity instanceof android.telephony.CellIdentityWcdma) return ((android.telephony.CellIdentityWcdma) identity).getLac();
        if (Build.VERSION.SDK_INT >= 29 && identity instanceof android.telephony.CellIdentityNr) return ((android.telephony.CellIdentityNr) identity).getTac();
        return -1;
    }

    private static long cellId(CellIdentity identity) {
        if (identity instanceof android.telephony.CellIdentityLte) return ((android.telephony.CellIdentityLte) identity).getCi();
        if (identity instanceof android.telephony.CellIdentityGsm) return ((android.telephony.CellIdentityGsm) identity).getCid();
        if (identity instanceof android.telephony.CellIdentityWcdma) return ((android.telephony.CellIdentityWcdma) identity).getCid();
        if (Build.VERSION.SDK_INT >= 29 && identity instanceof android.telephony.CellIdentityNr) return ((android.telephony.CellIdentityNr) identity).getNci();
        return -1;
    }

    private static int physicalId(CellIdentity identity) {
        if (identity instanceof android.telephony.CellIdentityLte) return ((android.telephony.CellIdentityLte) identity).getPci();
        if (identity instanceof android.telephony.CellIdentityGsm) return Build.VERSION.SDK_INT >= 24 ? ((android.telephony.CellIdentityGsm) identity).getBsic() : -1;
        if (identity instanceof android.telephony.CellIdentityWcdma) return ((android.telephony.CellIdentityWcdma) identity).getPsc();
        if (Build.VERSION.SDK_INT >= 29 && identity instanceof android.telephony.CellIdentityNr) return ((android.telephony.CellIdentityNr) identity).getPci();
        return -1;
    }

    private String readCells() {
        JSONObject result = new JSONObject();
        JSONArray cells = new JSONArray();
        try {
            if (!hasCellPermissions()) {
                result.put("ok", false);
                result.put("error", "PERMISSION_REQUIRED");
                result.put("message", "Autorisation de localisation précise et accès à l'état du téléphone requis.");
                return result.toString();
            }
            TelephonyManager manager = (TelephonyManager) getSystemService(TELEPHONY_SERVICE);
            List<CellInfo> infos = manager == null ? null : manager.getAllCellInfo();
            if (infos == null) infos = java.util.Collections.emptyList();
            for (CellInfo info : infos) {
                CellIdentity identity = info.getCellIdentity();
                String radio = radioName(info);
                long cid = cellId(identity);
                long area = areaCode(identity);
                JSONObject cell = new JSONObject();
                cell.put("radio", radio);
                cell.put("registered", info.isRegistered());
                cell.put("mcc", mcc(identity) == null ? "" : mcc(identity));
                cell.put("mnc", mnc(identity) == null ? "" : mnc(identity));
                cell.put("area", area);
                cell.put("cellId", cid);
                cell.put("physicalId", physicalId(identity));
                cell.put("dbm", info.getCellSignalStrength().getDbm());
                cell.put("asu", info.getCellSignalStrength().getAsuLevel());
                cell.put("timestampNanos", info.getTimeStamp());
                cells.put(cell);
            }
            result.put("ok", true);
            result.put("count", cells.length());
            result.put("cells", cells);
            result.put("capturedAt", System.currentTimeMillis());
            result.put("note", "Données modem Android mises en cache; la liste dépend du téléphone et de l'opérateur.");
        } catch (SecurityException error) {
            try { result.put("ok", false); result.put("error", "PERMISSION_DENIED"); result.put("message", error.getMessage()); }
            catch (JSONException ignored) { }
        } catch (Exception error) {
            try { result.put("ok", false); result.put("error", "CELL_READ_FAILED"); result.put("message", error.getClass().getSimpleName()); }
            catch (JSONException ignored) { }
        }
        return result.toString();
    }

    private static String lookupOpenCellId(String key, String radio, String mcc, String mnc, String area, String cellId) {
        HttpURLConnection connection = null;
        try {
            if (key == null || key.trim().isEmpty()) return "{\"ok\":false,\"error\":\"API_KEY_REQUIRED\"}";
            String[] values = {mcc, mnc, area, cellId};
            for (String value : values) if (value == null || !value.matches("[0-9]{1,18}")) return "{\"ok\":false,\"error\":\"INVALID_CELL_ID\"}";
            String query = "key=" + URLEncoder.encode(key.trim(), "UTF-8")
                    + "&mcc=" + mcc + "&mnc=" + mnc + "&lac=" + area
                    + "&cellid=" + cellId + "&radio=" + URLEncoder.encode(radio, "UTF-8") + "&format=json";
            URL url = new URL("https://opencellid.org/cell/get?" + query);
            connection = (HttpURLConnection) url.openConnection();
            connection.setRequestMethod("GET");
            connection.setConnectTimeout(12000);
            connection.setReadTimeout(12000);
            connection.setRequestProperty("Accept", "application/json");
            int status = connection.getResponseCode();
            InputStream stream = status >= 200 && status < 400 ? connection.getInputStream() : connection.getErrorStream();
            if (stream == null) return "{\"ok\":false,\"error\":\"HTTP_" + status + "\"}";
            BufferedReader reader = new BufferedReader(new InputStreamReader(stream, StandardCharsets.UTF_8));
            StringBuilder body = new StringBuilder();
            String line;
            while ((line = reader.readLine()) != null) body.append(line);
            reader.close();
            JSONObject response = new JSONObject(body.toString());
            response.put("httpStatus", status);
            double latitudeResult = response.optDouble("lat", Double.NaN);
            double longitudeResult = response.optDouble("lon", Double.NaN);
            response.put("ok", status == 200 && !Double.isNaN(latitudeResult) && !Double.isInfinite(latitudeResult)
                    && !Double.isNaN(longitudeResult) && !Double.isInfinite(longitudeResult));
            return response.toString();
        } catch (Exception error) {
            JSONObject failed = new JSONObject();
            try { failed.put("ok", false); failed.put("error", "LOOKUP_FAILED"); failed.put("message", error.getClass().getSimpleName()); }
            catch (JSONException ignored) { }
            return failed.toString();
        } finally {
            if (connection != null) connection.disconnect();
        }
    }


    private static String errorResponse(String code) {
        JSONObject failed = new JSONObject();
        try { failed.put("ok", false); failed.put("error", code); }
        catch (JSONException ignored) { }
        return failed.toString();
    }

    private static String lookupOpenCellIdArea(String key, double latitude, double longitude, double radiusKm, String mcc) {
        HttpURLConnection connection = null;
        try {
            if (key == null || key.trim().isEmpty()) return errorResponse("API_KEY_REQUIRED");
            if (Double.isNaN(latitude) || Double.isInfinite(latitude) || Double.isNaN(longitude) || Double.isInfinite(longitude)
                    || latitude < -90 || latitude > 90 || longitude < -180 || longitude > 180
                    || Double.isNaN(radiusKm) || Double.isInfinite(radiusKm) || radiusKm <= 0 || radiusKm > 30)
                return errorResponse("INVALID_AREA");
            double latDelta = radiusKm / 111.32;
            double lonDelta = radiusKm / (111.32 * Math.max(0.1, Math.cos(Math.toRadians(latitude))));
            String bbox = (latitude - latDelta) + "," + (longitude - lonDelta) + "," + (latitude + latDelta) + "," + (longitude + lonDelta);
            String query = "key=" + URLEncoder.encode(key.trim(), "UTF-8")
                    + "&BBOX=" + URLEncoder.encode(bbox, "UTF-8")
                    + "&mcc=" + URLEncoder.encode(mcc == null ? "" : mcc, "UTF-8")
                    + "&limit=50&offset=0&format=json";
            URL url = new URL("https://opencellid.org/cell/getInArea?" + query);
            connection = (HttpURLConnection) url.openConnection();
            connection.setRequestMethod("GET");
            connection.setConnectTimeout(15000);
            connection.setReadTimeout(15000);
            connection.setRequestProperty("Accept", "application/json");
            int status = connection.getResponseCode();
            InputStream stream = status >= 200 && status < 400 ? connection.getInputStream() : connection.getErrorStream();
            if (stream == null) return errorResponse("HTTP_" + status);
            BufferedReader reader = new BufferedReader(new InputStreamReader(stream, StandardCharsets.UTF_8));
            StringBuilder body = new StringBuilder();
            String line;
            while ((line = reader.readLine()) != null) body.append(line);
            reader.close();
            JSONObject response = new JSONObject(body.toString());
            response.put("ok", status == 200 && response.has("cells"));
            response.put("httpStatus", status);
            response.put("queryLatitude", latitude);
            response.put("queryLongitude", longitude);
            response.put("queryRadiusKm", radiusKm);
            return response.toString();
        } catch (Exception error) {
            JSONObject failed = new JSONObject();
            try {
                failed.put("ok", false);
                failed.put("error", "AREA_LOOKUP_FAILED");
                failed.put("message", error.getClass().getSimpleName());
            } catch (JSONException ignored) { }
            return failed.toString();
        } finally {
            if (connection != null) connection.disconnect();
        }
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
            } catch (Exception error) { return "Indisponible"; }
        }

        @JavascriptInterface
        public void requestCellPermissions() {
            runOnUiThread(() -> {
                if (hasCellPermissions()) notifyWebPermissions(true);
                else requestPermissions(CELL_PERMISSIONS, CELL_PERMISSION_REQUEST);
            });
        }

        @JavascriptInterface
        public String getCellSnapshot() { return readCells(); }

        @JavascriptInterface
        public String lookupCell(String key, String radio, String mcc, String mnc, String area, String cellId) {
            return lookupOpenCellId(key, radio, mcc, mnc, area, cellId);
        }

        @JavascriptInterface
        public String lookupArea(String key, double latitude, double longitude, double radiusKm, String mcc) {
            return lookupOpenCellIdArea(key, latitude, longitude, radiusKm, mcc);
        }

        @JavascriptInterface
        public void shareText(String title, String text, String mimeType) {
            runOnUiThread(() -> {
                String safeType = ("text/csv".equals(mimeType) || "application/json".equals(mimeType)) ? mimeType : "text/plain";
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
        if (webView == null) {
            super.onBackPressed();
            return;
        }
        // Close the mobile navigation drawer before navigating back or leaving the app.
        webView.evaluateJavascript(
                "(function(){return !!(window.__aeCloseSidebar && window.__aeCloseSidebar());})()",
                handled -> {
                    if ("true".equals(handled)) return;
                    if (webView != null && webView.canGoBack()) webView.goBack();
                    else finish();
                }
        );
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
