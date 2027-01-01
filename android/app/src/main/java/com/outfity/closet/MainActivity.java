package com.outfity.closet;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.graphics.Bitmap;
import android.net.Uri;
import android.os.Bundle;
import android.provider.MediaStore;
import android.view.Gravity;
import android.view.View;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Button;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.TextView;
import android.widget.Toast;

import androidx.activity.ComponentActivity;
import androidx.activity.EdgeToEdge;
import androidx.activity.OnBackPressedCallback;
import androidx.activity.SystemBarStyle;
import androidx.activity.result.ActivityResult;
import androidx.activity.result.ActivityResultLauncher;
import androidx.activity.result.contract.ActivityResultContracts;
import androidx.core.content.FileProvider;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowInsetsCompat;

import java.io.File;
import java.util.UUID;

/** Shows the outfity website, and connects it to the phone's camera, files and back button. */
public class MainActivity extends ComponentActivity {
    private static final String[] PHOTO_TYPES = {"image/jpeg", "image/png", "image/webp"};

    private WebView web;
    private View offline;
    private Uri site;
    private boolean loadFailed;

    /** The website's pending request for a photo. It must always be answered, even with null. */
    private ValueCallback<Uri[]> photoRequest;
    /** Where the camera app is writing, or null while the file picker is open. */
    private File cameraPhoto;

    private final ActivityResultLauncher<Intent> photoSource = registerForActivityResult(
            new ActivityResultContracts.StartActivityForResult(), this::onPhotoResult);

    private final OnBackPressedCallback back = new OnBackPressedCallback(false) {
        @Override
        public void handleOnBackPressed() {
            web.goBack();
        }
    };

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        // The website is always light, so the system bars keep dark icons.
        int background = getColor(R.color.background);
        EdgeToEdge.enable(this, SystemBarStyle.light(background, background),
                SystemBarStyle.light(background, background));
        site = Uri.parse(getString(R.string.site_url));

        web = new WebView(this);
        web.setBackgroundColor(background);
        WebSettings settings = web.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true); // keeps the user signed in
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        web.setWebViewClient(new SiteClient());
        web.setWebChromeClient(new PhotoClient());
        offline = offlineView();

        FrameLayout root = new FrameLayout(this);
        root.addView(web);
        root.addView(offline);
        setContentView(root);
        ViewCompat.setOnApplyWindowInsetsListener(root, (view, insets) -> {
            Insets bars = insets.getInsets(WindowInsetsCompat.Type.systemBars()
                    | WindowInsetsCompat.Type.displayCutout() | WindowInsetsCompat.Type.ime());
            view.setPadding(bars.left, bars.top, bars.right, bars.bottom);
            return WindowInsetsCompat.CONSUMED;
        });
        getOnBackPressedDispatcher().addCallback(this, back);

        if (state == null || web.restoreState(state) == null) {
            deleteOldPhotos();
            web.loadUrl(site.toString());
        }
    }

    @Override
    protected void onSaveInstanceState(Bundle state) {
        super.onSaveInstanceState(state);
        web.saveState(state);
    }

    @Override
    protected void onDestroy() {
        web.destroy();
        super.onDestroy();
    }

    private View offlineView() {
        float density = getResources().getDisplayMetrics().density;
        int padding = Math.round(32 * density);
        TextView message = new TextView(this);
        message.setText(R.string.offline_message);
        message.setTextSize(16);
        message.setGravity(Gravity.CENTER);
        message.setPadding(0, 0, 0, padding / 2);
        Button retry = new Button(this);
        retry.setText(R.string.retry);
        retry.setOnClickListener(view -> web.reload());

        LinearLayout layout = new LinearLayout(this);
        layout.setOrientation(LinearLayout.VERTICAL);
        layout.setGravity(Gravity.CENTER);
        layout.setPadding(padding, padding, padding, padding);
        layout.setBackgroundColor(getColor(R.color.background));
        layout.setClickable(true); // keeps touches away from the page underneath
        layout.addView(message);
        layout.addView(retry, new LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.WRAP_CONTENT, LinearLayout.LayoutParams.WRAP_CONTENT));
        layout.setVisibility(View.GONE);
        return layout;
    }

    private void onPhotoResult(ActivityResult result) {
        ValueCallback<Uri[]> request = photoRequest;
        File taken = cameraPhoto;
        photoRequest = null;
        cameraPhoto = null;
        if (request == null) return;
        Uri photo = null;
        if (result.getResultCode() == Activity.RESULT_OK) {
            if (taken != null) photo = taken.length() > 0 ? shareable(taken) : null;
            else if (result.getData() != null) photo = result.getData().getData();
        }
        request.onReceiveValue(photo == null ? null : new Uri[] {photo});
    }

    private Uri shareable(File photo) {
        return FileProvider.getUriForFile(this, getPackageName() + ".photos", photo);
    }

    private File photoFolder() {
        return new File(getCacheDir(), "photos");
    }

    private void deleteOldPhotos() {
        File[] photos = photoFolder().listFiles();
        if (photos == null) return;
        for (File photo : photos) photo.delete();
    }

    private void openOutside(Uri link) {
        String scheme = link.getScheme();
        if (!"https".equals(scheme) && !"http".equals(scheme) && !"mailto".equals(scheme)) return;
        try {
            startActivity(new Intent(Intent.ACTION_VIEW, link));
        } catch (ActivityNotFoundException e) {
            Toast.makeText(this, R.string.no_app, Toast.LENGTH_LONG).show();
        }
    }

    private class SiteClient extends WebViewClient {
        @Override
        public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
            Uri link = request.getUrl();
            boolean ours = site.getScheme().equals(link.getScheme())
                    && site.getAuthority().equals(link.getAuthority());
            if (ours || !request.isForMainFrame()) return false;
            openOutside(link); // shop links open in the browser
            return true;
        }

        @Override
        public void onPageStarted(WebView view, String url, Bitmap favicon) {
            loadFailed = false;
        }

        @Override
        public void onReceivedError(
                WebView view, WebResourceRequest request, WebResourceError error) {
            if (!request.isForMainFrame()) return;
            loadFailed = true;
            offline.setVisibility(View.VISIBLE);
        }

        @Override
        public void onPageFinished(WebView view, String url) {
            if (!loadFailed) offline.setVisibility(View.GONE);
        }

        @Override
        public void doUpdateVisitedHistory(WebView view, String url, boolean isReload) {
            back.setEnabled(view.canGoBack());
        }

        @Override
        public boolean onRenderProcessGone(WebView view, RenderProcessGoneDetail detail) {
            recreate(); // Android may stop the page to free memory; start it again
            return true;
        }
    }

    private class PhotoClient extends WebChromeClient {
        @Override
        public boolean onShowFileChooser(
                WebView view, ValueCallback<Uri[]> callback, FileChooserParams params) {
            if (photoRequest != null) photoRequest.onReceiveValue(null);
            photoRequest = callback;
            Intent source;
            if (params.isCaptureEnabled()) {
                photoFolder().mkdirs();
                cameraPhoto = new File(photoFolder(), UUID.randomUUID() + ".jpg");
                source = new Intent(MediaStore.ACTION_IMAGE_CAPTURE)
                        .putExtra(MediaStore.EXTRA_OUTPUT, shareable(cameraPhoto))
                        .addFlags(Intent.FLAG_GRANT_WRITE_URI_PERMISSION
                                | Intent.FLAG_GRANT_READ_URI_PERMISSION);
            } else {
                cameraPhoto = null;
                source = new Intent(Intent.ACTION_GET_CONTENT)
                        .addCategory(Intent.CATEGORY_OPENABLE)
                        .setType("image/*")
                        .putExtra(Intent.EXTRA_MIME_TYPES, PHOTO_TYPES);
            }
            try {
                photoSource.launch(source);
            } catch (ActivityNotFoundException e) {
                photoRequest = null;
                cameraPhoto = null;
                Toast.makeText(MainActivity.this, R.string.no_app, Toast.LENGTH_LONG).show();
                callback.onReceiveValue(null);
            }
            return true;
        }
    }
}
