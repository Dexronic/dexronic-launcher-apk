package com.dexronic.launcher;

import android.annotation.SuppressLint;
import android.content.Intent;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Message;
import android.view.View;
import android.view.Window;
import android.view.WindowManager;
import android.webkit.CookieManager;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.ProgressBar;
import android.widget.TextView;
import androidx.appcompat.app.AppCompatActivity;
import androidx.core.graphics.Insets;
import androidx.core.view.OnApplyWindowInsetsListener;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowInsetsCompat;

public class MainActivity extends AppCompatActivity {
    private static final String HOME_URL = "https://dexronicgames.com/launcher";

    // Every address the store answers on. Navigating inside these stays in the
    // app; anything else opens in the phone's own browser.
    private static final String[] OWN_HOSTS = {
            "dexronicgames.com",
            "www.dexronicgames.com",
            "base44.app",
            "base44.com"
    };

    // Sign-in providers. A provider refuses a flow that continues in a different
    // browser tab, so these addresses must stay inside this WebView: the session
    // the provider sets is then the session the launcher is signed in with.
    // Sending them to the phone's browser is what used to break Google sign-in.
    private static final String[] AUTH_HOSTS = {
            "accounts.google.com",
            "google.com",
            "googleusercontent.com",
            "gstatic.com",
            "facebook.com",
            "microsoftonline.com",
            "live.com",
            "apple.com"
    };

    private WebView webView;
    private ProgressBar progressBar;
    private TextView errorText;

    @SuppressLint("SetJavaScriptEnabled")
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        setTheme(R.style.AppTheme);
        super.onCreate(savedInstanceState);
        enterFullscreen();
        setContentView(R.layout.activity_main);

        progressBar = findViewById(R.id.progressBar);
        errorText = findViewById(R.id.errorText);
        webView = findViewById(R.id.webView);

        WebSettings ws = webView.getSettings();
        ws.setJavaScriptEnabled(true);
        ws.setDomStorageEnabled(true);
        ws.setDatabaseEnabled(true);
        ws.setUseWideViewPort(true);
        ws.setLoadWithOverviewMode(true);
        ws.setSupportZoom(false);
        ws.setMediaPlaybackRequiresUserGesture(false);
        ws.setJavaScriptCanOpenWindowsAutomatically(true);
        ws.setSupportMultipleWindows(true);
        // A normal Chrome agent: Google refuses its sign-in page inside a WebView
        // that identifies itself as one.
        ws.setUserAgentString("Mozilla/5.0 (Linux; Android 13; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36");

        CookieManager cookies = CookieManager.getInstance();
        cookies.setAcceptCookie(true);
        cookies.setAcceptThirdPartyCookies(webView, true);

        webView.setBackgroundColor(Color.parseColor("#000000"));
        webView.setOverScrollMode(View.OVER_SCROLL_NEVER);

        // Keep the page clear of the notch and the gesture bar. The system bars are
        // hidden, so their insets are reported as 0 by getInsets(); the ignoring-
        // visibility variant still returns the real notch / status bar height.
        ViewCompat.setOnApplyWindowInsetsListener(webView, new OnApplyWindowInsetsListener() {
            @Override
            public WindowInsetsCompat onApplyWindowInsets(View view, WindowInsetsCompat insets) {
                Insets bars = insets.getInsetsIgnoringVisibility(WindowInsetsCompat.Type.systemBars());
                Insets cutout = insets.getInsetsIgnoringVisibility(WindowInsetsCompat.Type.displayCutout());
                int top = Math.max(bars.top, cutout.top);
                int bottom = Math.max(bars.bottom, cutout.bottom);
                int left = Math.max(bars.left, cutout.left);
                int right = Math.max(bars.right, cutout.right);
                if (view.getPaddingTop() != top || view.getPaddingBottom() != bottom
                        || view.getPaddingLeft() != left || view.getPaddingRight() != right) {
                    view.setPadding(left, top, right, bottom);
                }
                return insets;
            }
        });

        // Sign-in windows opened by the page (Google and the other providers use
        // one) run in this same WebView, so the sign-in finishes where it started.
        webView.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onCreateWindow(WebView view, boolean isDialog, boolean isUserGesture, Message resultMsg) {
                WebView.WebViewTransport transport = (WebView.WebViewTransport) resultMsg.obj;
                transport.setWebView(view);
                resultMsg.sendToTarget();
                return true;
            }
        });

        webView.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri uri = request.getUrl();
                String host = uri.getHost() == null ? "" : uri.getHost();
                if (isOwnHost(host) || isAuthHost(host)) return false;
                try {
                    startActivity(new Intent(Intent.ACTION_VIEW, uri));
                } catch (Exception ignored) { }
                return true;
            }

            @Override
            public void onPageStarted(WebView view, String url, android.graphics.Bitmap favicon) {
                errorText.setVisibility(View.GONE);
            }

            @Override
            public void onPageFinished(WebView view, String url) {
                progressBar.setVisibility(View.GONE);
                // Keeps the signed-in session after the app is closed.
                CookieManager.getInstance().flush();
                ViewCompat.requestApplyInsets(view);
            }

            @Override
            public void onReceivedError(WebView view, WebResourceRequest request, WebResourceError error) {
                if (request.isForMainFrame()) {
                    progressBar.setVisibility(View.GONE);
                    errorText.setText("No connection. Check your network and reopen the launcher.");
                    errorText.setVisibility(View.VISIBLE);
                }
            }
        });

        webView.loadUrl(HOME_URL);
    }

    private static boolean isOwnHost(String host) {
        return matches(host, OWN_HOSTS);
    }

    private static boolean isAuthHost(String host) {
        return matches(host, AUTH_HOSTS);
    }

    private static boolean matches(String host, String[] list) {
        if (host == null || host.isEmpty()) return false;
        for (String domain : list) {
            if (host.equals(domain) || host.endsWith("." + domain)) return true;
        }
        return false;
    }

    private void enterFullscreen() {
        Window window = getWindow();
        window.setFlags(WindowManager.LayoutParams.FLAG_FULLSCREEN, WindowManager.LayoutParams.FLAG_FULLSCREEN);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
            WindowManager.LayoutParams params = window.getAttributes();
            params.layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
            window.setAttributes(params);
        }
        window.getDecorView().setSystemUiVisibility(
                View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
                        | View.SYSTEM_UI_FLAG_LAYOUT_STABLE
                        | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION
                        | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN
                        | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                        | View.SYSTEM_UI_FLAG_FULLSCREEN);
    }

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) {
            enterFullscreen();
            ViewCompat.requestApplyInsets(webView);
        }
    }

    @Override
    public void onBackPressed() {
        if (webView != null && webView.canGoBack()) {
            webView.goBack();
            return;
        }
        super.onBackPressed();
    }
}
