#!/bin/bash
# Builds "Parlor Pigskin.app" into ./dist
set -euo pipefail
cd "$(dirname "$0")"
swift build -c release
BIN=.build/release/ParlorPigskin
APP="dist/Parlor Pigskin.app"
rm -rf dist && mkdir -p "$APP/Contents/MacOS" "$APP/Contents/Resources" dist/tmp/icon.iconset
cp "$BIN" "$APP/Contents/MacOS/ParlorPigskin"
"$BIN" --snapshot dist/tmp >/dev/null
for s in 16 32 128 256 512; do
  sips -z $s $s dist/tmp/icon.png --out dist/tmp/icon.iconset/icon_${s}x${s}.png >/dev/null
  sips -z $((s*2)) $((s*2)) dist/tmp/icon.png --out dist/tmp/icon.iconset/icon_${s}x${s}@2x.png >/dev/null
done
iconutil -c icns dist/tmp/icon.iconset -o "$APP/Contents/Resources/AppIcon.icns"
cat > "$APP/Contents/Info.plist" <<PLIST
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
  <key>CFBundleName</key><string>Parlor Pigskin</string>
  <key>CFBundleDisplayName</key><string>Parlor Pigskin</string>
  <key>CFBundleIdentifier</key><string>local.parlor-pigskin</string>
  <key>CFBundleExecutable</key><string>ParlorPigskin</string>
  <key>CFBundleIconFile</key><string>AppIcon</string>
  <key>CFBundlePackageType</key><string>APPL</string>
  <key>CFBundleShortVersionString</key><string>1.0</string>
  <key>CFBundleVersion</key><string>1</string>
  <key>LSMinimumSystemVersion</key><string>14.0</string>
  <key>LSApplicationCategoryType</key><string>public.app-category.sports-games</string>
  <key>NSHighResolutionCapable</key><true/>
</dict></plist>
PLIST
codesign --force --sign - "$APP" >/dev/null 2>&1
echo "built $APP"
