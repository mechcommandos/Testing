import java.util.Properties

plugins {
    id("com.android.application")
    // The Flutter Gradle Plugin must be applied after the Android and Kotlin Gradle plugins.
    id("dev.flutter.flutter-gradle-plugin")
}

// Signature release (App Bundle Google Play) : même clé d'envoi que les autres jeux Layjou
// (layjou-upload-key.jks, alias layjou-upload). Au choix, comme dans les autres jeux :
//  - android/keystore.properties (non versionné) : storeFile, storePassword, keyAlias, keyPassword
//  - variables d'environnement : LAYJOU_KEYSTORE, LAYJOU_KEYSTORE_PASSWORD, LAYJOU_KEY_ALIAS, LAYJOU_KEY_PASSWORD
val keyProps = Properties().apply {
    val f = rootProject.file("keystore.properties")
    if (f.exists()) f.inputStream().use { load(it) }
}
fun signingValue(prop: String, env: String): String? = keyProps.getProperty(prop) ?: System.getenv(env)
val releaseStore = signingValue("storeFile", "LAYJOU_KEYSTORE")

// Un App Bundle pour le Play Store ne doit jamais partir signé avec la clé de debug.
if (releaseStore == null && gradle.startParameter.taskNames.any { it.contains("bundleRelease", ignoreCase = true) }) {
    throw GradleException(
        "Signature manquante : créez android/keystore.properties ou définissez LAYJOU_KEYSTORE (voir README).",
    )
}

android {
    namespace = "com.layjou.ball"
    compileSdk = flutter.compileSdkVersion
    ndkVersion = flutter.ndkVersion

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    defaultConfig {
        applicationId = "com.layjou.ball"
        // You can update the following values to match your application needs.
        // For more information, see: https://flutter.dev/to/review-gradle-config.
        minSdk = flutter.minSdkVersion
        targetSdk = flutter.targetSdkVersion
        // Uses the version code from pubspec.yaml. When using split APKs, 1000 * ABI_VERSION
        // is added automatically by Flutter. (https://developer.android.com/studio/build/configure-apk-splits#configure-APK-versions)
        // You can force using the value of versionCode by specifying the `-P force-version-code-ignoring-abi=true`
        // flag during build.
        versionCode = flutter.versionCode
        versionName = flutter.versionName
    }

    signingConfigs {
        if (releaseStore != null) {
            create("release") {
                storeFile = file(releaseStore)
                storePassword = signingValue("storePassword", "LAYJOU_KEYSTORE_PASSWORD")
                keyAlias = signingValue("keyAlias", "LAYJOU_KEY_ALIAS") ?: "layjou-upload"
                keyPassword = signingValue("keyPassword", "LAYJOU_KEY_PASSWORD")
            }
        }
    }

    buildTypes {
        release {
            // sans clé : signature de debug, uniquement pour l'APK de démonstration
            signingConfig = if (releaseStore != null) signingConfigs.getByName("release") else signingConfigs.getByName("debug")
            isMinifyEnabled = false
            isShrinkResources = false
        }
    }
}

kotlin {
    compilerOptions {
        jvmTarget = org.jetbrains.kotlin.gradle.dsl.JvmTarget.JVM_17
    }
}

flutter {
    source = "../.."
}
