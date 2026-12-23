#!/usr/bin/env bash
# Verify the actual signed package before creating any public metadata.
set -euo pipefail
apk="${1:?Pass the path to EasyDebut.apk}"
tools="${ANDROID_HOME:?}/build-tools/36.0.0"
certificate=4f09ae4f9669584d405e659bc4801bc97b17aca6cfe3b2bfc943a6f4af2836a7
details=$("$tools/apksigner" verify --verbose --print-certs "$apk")
grep -Fxq 'Number of signers: 1' <<<"$details"
grep -Fxq "Signer #1 certificate SHA-256 digest: $certificate" <<<"$details"
"$tools/zipalign" -c -P 16 4 "$apk"
badging=$("$tools/aapt" dump badging "$apk")
version=$(node -p "require('./app.json').expo.version")
code=$(node -p "require('./app.json').expo.android.versionCode")
grep -Fq "package: name='com.zipri.easydebut' versionCode='$code' versionName='$version'" <<<"$badging"
grep -Fq "native-code: 'arm64-v8a'" <<<"$badging"
grep -Fq "android.permission.REQUEST_INSTALL_PACKAGES" <<<"$badging"
echo "Verified EasyDebut $version ($code)"
