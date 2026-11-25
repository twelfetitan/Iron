@echo off
set "JAVA_HOME=C:\Users\Mode\.gradle\jdks\eclipse_adoptium-17-amd64-windows.2"
set "ANDROID_SDK=C:\Users\Mode\AppData\Local\Android\Sdk"
set "PATH=%JAVA_HOME%\bin;%ANDROID_SDK%\platform-tools;%ANDROID_SDK%\emulator;%PATH%"
cd /d c:\development\GymPulse\android
call gradlew.bat assembleDebug -x lint -x test 2>&1
