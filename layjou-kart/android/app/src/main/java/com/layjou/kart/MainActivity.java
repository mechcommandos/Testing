package com.layjou.kart;

import android.os.Bundle;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebView;
import com.getcapacitor.BridgeActivity;
import com.getcapacitor.WebViewListener;

public class MainActivity extends BridgeActivity {

    @Override
    public void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        if (getBridge() == null) return;
        // Tablettes : la page agrandit sa mise en page avec la balise viewport (voir index.html)
        getBridge().getWebView().getSettings().setUseWideViewPort(true);
        // Si Android arrête le moteur de rendu de la WebView (manque de mémoire, pilote graphique…),
        // Capacitor laisse le système fermer toute l'application. On relance l'écran à la place :
        // la progression est déjà enregistrée sur l'appareil, le joueur revient simplement au menu.
        getBridge().addWebViewListener(new WebViewListener() {
            @Override
            public boolean onRenderProcessGone(WebView view, RenderProcessGoneDetail detail) {
                runOnUiThread(MainActivity.this::recreate);
                return true;
            }
        });
    }
}
