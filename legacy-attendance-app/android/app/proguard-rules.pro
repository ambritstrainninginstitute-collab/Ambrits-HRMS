# React Native
-keep class com.facebook.react.** { *; }
-keep class com.facebook.hermes.** { *; }

# Firebase
-keep class com.google.firebase.** { *; }
-keep class com.google.android.gms.** { *; }

# BLE Advertiser
-keep class com.attendanceapp.BLEAdvertiserModule { *; }
-keep class com.attendanceapp.BLEAdvertiserPackage { *; }

# Security: Preserve auth and sensitive classes
-keep class com.attendanceapp.services.** { *; }
-keep class com.attendanceapp.auth.** { *; }

# Remove logging in production builds
-assumenosideeffects class android.util.Log {
    public static *** d(...);
    public static *** v(...);
    public static *** i(...);
}

# Preserve line numbers for crash reporting
-keepattributes SourceFile,LineNumberTable
-renamesourcefileattribute SourceFile
