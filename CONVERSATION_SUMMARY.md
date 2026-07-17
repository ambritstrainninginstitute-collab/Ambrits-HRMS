Conversation summary — troubleshooting and fixes

This document summarizes the interaction, issues encountered, diagnostics performed, fixes applied, and final outcomes. It has 50 short paragraphs covering the entire session.

1. The session began with an Android app crash during startup when running a build on the device.

2. The initial investigation focused on native libraries and Android packaging.

3. I inspected the app's Android Gradle and gradle.properties for configuration details.

4. The project uses React Native 0.81.5 with Hermes enabled by default in gradle.properties.

5. I searched node_modules for references to the missing native library and feature flags.

6. The code in react-native includes a C++/JNI library mapping for react_featureflagsjni.

7. The app attempted to load `react_featureflagsjni` via SoLoader, but the library was merged into libreactnative.so.

8. This mismatch caused an UnsatisfiedLinkError when the app tried to call external native methods.

9. I located OpenSourceMergedSoMapping in ReactAndroid which maps many so names to `reactnative`.

10. The app's MainApplication previously initialized SoLoader without the merged mapping.

11. To fix the library lookup, I updated MainApplication.kt to initialize SoLoader with OpenSourceMergedSoMapping.

12. The patch imports OpenSourceMergedSoMapping and calls SoLoader.init(this, OpenSourceMergedSoMapping).

13. After applying the change, I rechecked the repo files to confirm the edit was applied.

14. I inspected the APK contents to list native libraries packaged before and after changes.

15. The APK contained the merged `libreactnative.so` which holds multiple JNI entrypoints.

16. The merged mapping ensures SoLoader can find and call JNI_OnLoad for the mapped libraries.

17. With that change, the native library loading issue was resolved in principle.

18. Next, I helped the user debug run the app over USB using Metro and `run-android`.

19. The user encountered Metro port conflicts (8081/8082/8083) during development runs.

20. I guided how to pick a port, start Metro with `--port`, and use `adb reverse` or `--port` for `run-android`.

21. The user had trouble uninstalling the previous app; `adb uninstall` reported internal delete failures.

22. I suggested force-stopping, clearing, using `pm uninstall --user 0`, and manual uninstall from Android Settings.

23. The workspace had a warning about metro config extending `@react-native/metro-config`; I noted it but focused on immediate runs.

24. The CLI warning about `@react-native-community/cli` came from running in the wrong folder; I instructed to run from Attendance-App root.

25. I advised running `npm install` in the app root so `npx react-native` finds required devDeps.

26. The user started Metro and saw bundling progress at percentages like 45% and 70%; I explained that is normal bundling.

27. I provided commands to kill processes on ports 8080/8081/8082 using `Get-NetTCPConnection` or `netstat` + `taskkill` on Windows.

28. After killing conflicting processes, the user started Metro on 8083 and proceeded.

29. The conversation included performance observations: initial native builds are slow due to cold NDK/Hermes builds and multiple ABIs.

30. I recommended limiting ABIs for development, moving repo off OneDrive, enabling Gradle caching, and increasing JVM memory.

31. The user asked about project choices; I assessed React Native + Hermes + BLE + background services as industry standard.

32. We agreed to ignore Firebase in further cost/performance discussion per the user's request.

33. The user wanted to change the app launcher icon to the project's logo image.

34. I located adaptive icon XMLs and the drawable-nodpi foreground image used by the icon.

35. I replaced `android/app/src/main/res/drawable-nodpi/ic_launcher_foreground_image.png` with the provided `src/assets/logo.png`.

36. I explained that launcher icons are cached by Android and require uninstall/reinstall to reflect changes.

37. The user asked for the exact commands to uninstall and reinstall; I provided full `adb uninstall` and `npx react-native run-android` commands run from the app root.

38. The user also wanted the login screen logo changed to a specific image asset.

39. I updated `src/screens/auth/LoginScreen.js` to use `ambrits_attendance_logo_1779281498186.png` in the header Image component.

40. I noted that changing the in-app image does not require rebuilding the native APK — a simple JS reload (or fast refresh) is sufficient.

41. I searched the codebase for BLE usage and found both service and advertiser code in `src/config` and native Android modules.

42. The BLE service UUIDs are defined in `src/config/beaconConfig.js` and `src/utils/constants.js`.

43. Native advertiser modules exist under `android/app/src/main/java/com/attendanceapp`, including `BLEAdvertiserModule.kt` and `BeaconForegroundService.kt`.

44. The advertiser code takes a service UUID string, converts to ParcelUuid, and adds it to advertising data.

45. The user requested building and installing the APK via USB; I ran a debug build and installed it with ADB.

46. The debug `assembleDebug` completed successfully and I installed the generated `app-debug.apk` with `adb install -r`.

47. The APK installed successfully and the user was asked to confirm the icon and login logo on the device home screen and login screen.

48. Throughout the session I provided step-by-step commands, explained failures, and suggested further improvements (ABI limits, move off OneDrive, Gradle settings).

49. All primary issues (native library loading and icon/logo updates) were addressed: SoLoader mapping fix was applied, icon file was replaced, login image updated, and debug APK built & installed.

50. Next steps recommended: verify the app on device, test BLE advertiser and scanner flows, consider release signing and CI automation, and optionally revert Hermes if desired.

End of summary.
