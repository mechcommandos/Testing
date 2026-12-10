package com.layjou.blocks;

import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    // Tablettes : la page agrandit sa mise en page avec la balise viewport (voir index.html)
    @Override
    public void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        if (getBridge() != null) getBridge().getWebView().getSettings().setUseWideViewPort(true);
    }
}
