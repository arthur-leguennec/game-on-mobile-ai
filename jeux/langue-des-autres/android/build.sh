#!/usr/bin/env bash
# APK de La Langue des Autres, sans gradle : aapt2 -> javac -> d8 -> zipalign -> apksigner.
#   android/build.sh                        -> android/build/langue-des-autres.apk
#   VERSION_CODE=2 VERSION_NAME=1.1 android/build.sh
# Signature : KEYSTORE, KEY_ALIAS, KEYSTORE_PASS (KEY_PASS si different).
# Sans KEYSTORE_PASS, le mot de passe jetable "langue-dev" sert a une cle de test locale,
# jamais versionnee. Garder la MEME cle d'une version a l'autre, sinon Android refuse la mise a jour.
set -euo pipefail
export LC_ALL=C.UTF-8
HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
GAME="$HERE/../game"
OUT="$HERE/build"
TMP="$OUT/tmp"
SDK="${ANDROID_SDK_ROOT:-${ANDROID_HOME:-/opt/sdk}}"
BT="$SDK/build-tools/${BUILD_TOOLS:-35.0.0}"
JAR="$SDK/platforms/android-35/android.jar"
VERSION_CODE="${VERSION_CODE:-1}"
VERSION_NAME="${VERSION_NAME:-1.0}"
KEYSTORE="${KEYSTORE:?indiquer KEYSTORE=/chemin/hors/du/depot/cle.keystore}"
KEY_ALIAS="${KEY_ALIAS:-langue}"
export KEYSTORE_PASS="${KEYSTORE_PASS:-langue-dev}"
export KEY_PASS="${KEY_PASS:-$KEYSTORE_PASS}"

[ -f "$GAME/index.html" ] || { echo "game/index.html introuvable" >&2; exit 1; }
rm -rf "$TMP" "$OUT/langue-des-autres.apk"
mkdir -p "$TMP/assets/game" "$TMP/classes" "$TMP/gen" "$TMP/dex"
cp -R "$GAME/." "$TMP/assets/game/"
find "$TMP/assets" -name '.*' ! -path "$TMP/assets" -prune -exec rm -rf {} +

"$BT/aapt2" compile --dir "$HERE/res" -o "$TMP/res.zip"
"$BT/aapt2" link -o "$TMP/base.apk" -I "$JAR" --manifest "$HERE/AndroidManifest.xml" \
    --java "$TMP/gen" -A "$TMP/assets" --auto-add-overlay \
    --min-sdk-version 24 --target-sdk-version 35 \
    --version-code "$VERSION_CODE" --version-name "$VERSION_NAME" "$TMP/res.zip"

find "$HERE/src" "$TMP/gen" -name '*.java' > "$TMP/sources"
javac -nowarn -Xlint:-options -encoding UTF-8 -source 8 -target 8 \
    -bootclasspath "$JAR:$BT/core-lambda-stubs.jar" -d "$TMP/classes" "@$TMP/sources"
find "$TMP/classes" -name '*.class' > "$TMP/classlist"
"$BT/d8" --release --min-api 24 --lib "$JAR" --output "$TMP/dex" "@$TMP/classlist"

python3 - "$TMP/base.apk" "$TMP/dex/classes.dex" "$TMP/assets" <<'PY'
import os, sys, zipfile
apk, dex, assets = sys.argv[1:]
with zipfile.ZipFile(apk, 'a', zipfile.ZIP_DEFLATED) as z:
    z.write(dex, 'classes.dex')
    want = {}
    for d, _, fs in os.walk(assets):
        for f in fs:
            p = os.path.join(d, f)
            want['assets/' + os.path.relpath(p, assets)] = p
    have = {n for n in z.namelist() if n.startswith('assets/')}
    bad = have ^ set(want) or {n for n, p in want.items() if z.read(n) != open(p, 'rb').read()}
    if bad:
        sys.exit('assets incomplets : %s' % sorted(bad))
    print('assets verifies : %d fichiers' % len(want))
PY
"$BT/zipalign" -f -p 4 "$TMP/base.apk" "$TMP/aligned.apk"

if [ ! -f "$KEYSTORE" ]; then
    echo "nouvelle cle : $KEYSTORE"
    keytool -genkeypair -keystore "$KEYSTORE" -storetype PKCS12 -alias "$KEY_ALIAS" \
        -storepass:env KEYSTORE_PASS -keypass:env KEY_PASS -keyalg RSA -keysize 3072 -validity 10950 -dname "CN=La Langue des Autres"
fi
"$BT/apksigner" sign --ks "$KEYSTORE" --ks-key-alias "$KEY_ALIAS" \
    --ks-pass env:KEYSTORE_PASS --key-pass env:KEY_PASS --v4-signing-enabled false \
    --out "$TMP/signed.apk" "$TMP/aligned.apk"
"$BT/apksigner" verify --min-sdk-version 24 "$TMP/signed.apk"
mv "$TMP/signed.apk" "$OUT/langue-des-autres.apk"
rm -rf "$TMP"
echo "OK : $OUT/langue-des-autres.apk ($(stat -c %s "$OUT/langue-des-autres.apk") octets, v$VERSION_NAME/$VERSION_CODE)"
