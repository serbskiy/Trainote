#!/usr/bin/env bash
# Disposable CI checkout only: never sign, upload to a store, or use real auth config.
set -euo pipefail
cd "$(dirname "$0")/.."
test "${CI:-}" = true
test "${EXPO_PUBLIC_LOCAL_ACCEPTANCE:-}" = true
test "${EXPO_PUBLIC_IOS_QA_BUILD:-}" = true
test "${EXPO_NO_DOTENV:-}" = 1
test -z "${EXPO_PUBLIC_SUPABASE_URL:-}"
test -z "${EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY:-}"
node <<'NODE'
const fs=require('node:fs');
const config=JSON.parse(fs.readFileSync('app.json','utf8'));
config.expo.name='Trainote QA';
config.expo.slug='trainote-qa';
config.expo.scheme='trainote-qa';
config.expo.ios.bundleIdentifier='com.trainote.qa';
config.expo.ios.buildNumber=String(process.env.GITHUB_RUN_NUMBER||'1');
fs.writeFileSync('app.json',JSON.stringify(config,null,2)+'\n');
NODE
npx --no-install expo prebuild --platform ios --clean --no-install
(cd ios && pod install)
workspace="$(find ios -maxdepth 1 -name '*.xcworkspace' -print -quit)"
test -n "$workspace"
scheme="$(basename "$workspace" .xcworkspace)"
xcodebuild -workspace "$workspace" -list
xcodebuild -workspace "$workspace" -scheme "$scheme" -configuration Release \
  -sdk iphoneos -destination 'generic/platform=iOS' \
  -derivedDataPath "$PWD/dist/ios-qa-derived" \
  CODE_SIGNING_ALLOWED=NO CODE_SIGNING_REQUIRED=NO CODE_SIGN_IDENTITY="" \
  ARCHS=arm64 ONLY_ACTIVE_ARCH=NO build
products="$PWD/dist/ios-qa-derived/Build/Products/Release-iphoneos"
app="$(find "$products" -maxdepth 1 -type d -name '*.app' -print -quit)"
test -n "$app"
id="$(/usr/libexec/PlistBuddy -c 'Print CFBundleIdentifier' "$app/Info.plist")"
test "$id" = com.trainote.qa
executable="$(/usr/libexec/PlistBuddy -c 'Print CFBundleExecutable' "$app/Info.plist")"
lipo -archs "$app/$executable" | grep -w arm64
test -s "$app/main.jsbundle"
test ! -e "$app/embedded.mobileprovision"
mkdir -p dist/ios-qa-package/Payload dist/ios-qa-artifact
ditto "$app" "dist/ios-qa-package/Payload/$(basename "$app")"
(cd dist/ios-qa-package && ditto -c -k --keepParent Payload ../ios-qa-artifact/Trainote-QA.ipa)
unzip -tq dist/ios-qa-artifact/Trainote-QA.ipa
(cd dist/ios-qa-artifact && shasum -a 256 Trainote-QA.ipa > SHA256SUMS.txt)
{ git rev-parse HEAD; xcodebuild -version; echo "Bundle: $id"; echo "Unsigned local QA; no Metro or backend; synthetic records only."; } > dist/ios-qa-artifact/BUILD.txt
