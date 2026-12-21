plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

// Each build on GitHub gets a higher number, so a new APK installs over the old one.
val build = (System.getenv("VERSION_CODE") ?: "1").toInt()

android {
    namespace = "com.clashofthebeasts.game"
    compileSdk = 35

    defaultConfig {
        applicationId = "com.clashofthebeasts.game"
        minSdk = 24
        targetSdk = 34
        versionCode = build
        versionName = "1.0.$build"
    }

    // The key never goes into this public repository: the build (GitHub Actions) passes it in the environment, either the
    // real one from the repository's Secrets or a throwaway one made for that build (test APK).
    val keyFile = System.getenv("KEYSTORE_FILE")
    signingConfigs {
        if (keyFile != null) {
            create("release") {
                storeFile = file(keyFile)
                storePassword = System.getenv("KEYSTORE_PASSWORD")
                keyAlias = System.getenv("KEY_ALIAS")
                keyPassword = System.getenv("KEY_PASSWORD")
            }
        }
    }

    buildTypes {
        release {
            isMinifyEnabled = false
            if (keyFile != null) signingConfig = signingConfigs.getByName("release")
        }
    }

    // The game's pictures, sounds and videos are already compressed: stored as they are, they open without unpacking
    // and a sound or video can be read from the middle.
    androidResources {
        noCompress += listOf("webp", "png", "jpg", "jpeg", "mp3", "m4a", "ogg", "wav", "mp4", "webm", "woff2", "gif")
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    buildFeatures {
        buildConfig = true
    }

    kotlinOptions {
        jvmTarget = "17"
    }
}

dependencies {
    implementation("androidx.activity:activity-ktx:1.9.3")
    implementation("androidx.core:core-ktx:1.13.1")
    implementation("androidx.webkit:webkit:1.12.1")
}
