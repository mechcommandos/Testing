# Rules for the store build (R8: minifyEnabled true). The web game lives in assets/public and is not
# touched by R8; only the Java side is shrunk, so what the WebView calls by name must stay.

# Capacitor: the bridge finds the plugins and their @PluginMethod methods by name and annotation.
# (capacitor-android already ships keep rules for plugin classes; these are kept on purpose, the library is small.)
-keep class com.getcapacitor.** { *; }
-keep @com.getcapacitor.annotation.CapacitorPlugin public class * { *; }
-keep public class * extends com.getcapacitor.Plugin { *; }
-keepclassmembers class * {
    @com.getcapacitor.PluginMethod <methods>;
    @com.getcapacitor.annotation.PermissionCallback <methods>;
    @com.getcapacitor.annotation.ActivityCallback <methods>;
}

# The web page talks to the app through @JavascriptInterface methods.
-keepclassmembers class * {
    @android.webkit.JavascriptInterface <methods>;
}

# Plugins we use (text-to-speech, haptics, preferences, app, screen orientation) and the store (RevenueCat).
-keep class com.getcapacitor.community.** { *; }
-keep class com.revenuecat.** { *; }

# Annotations and generic signatures are read at run time (plugin registration, JSON conversion).
-keepattributes *Annotation*,Signature,InnerClasses,EnclosingMethod

# Readable crash reports: keep the line numbers, hide the file names. The mapping file is in
# android/app/build/outputs/mapping/release/mapping.txt: keep it for every build that is published.
-keepattributes SourceFile,LineNumberTable
-renamesourcefileattribute SourceFile
