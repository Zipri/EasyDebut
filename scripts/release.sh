#!/usr/bin/env bash
# Run from the repository root with JDK 17 and the Android SDK installed.
set -euo pipefail
: "${ANDROID_HOME:?Set ANDROID_HOME to the Android SDK directory}"
: "${KEYSTORE:?Set KEYSTORE to the absolute path of the EasyDebut PKCS12 key}"
test -f "$KEYSTORE"
export NODE_ENV=production
npm run check
npm test
npx expo prebuild --platform android --no-install
(cd android && ./gradlew :app:assembleRelease -PreactNativeArchitectures=arm64-v8a)
version=$(node -p "require('./app.json').expo.version")
output="EasyDebut-$version.apk"
tools="$ANDROID_HOME/build-tools/36.0.0"
# Replace the prebuild template's development signature before distribution.
"$tools/apksigner" sign --ks "$KEYSTORE" --ks-key-alias easydebut --out "$output" android/app/build/outputs/apk/release/app-release.apk
"$tools/apksigner" verify --verbose --print-certs "$output"
"$tools/zipalign" -c -P 16 4 "$output"
bash scripts/verify-release.sh "$output"
