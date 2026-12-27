#!/bin/bash
# Baut KoenigKO.apk. Braucht: apt install aapt apksigner zipalign dalvik-exchange libandroid-23-java
set -e; cd "$(dirname "$0")/.."; J=/usr/lib/android-sdk/platforms/android-23/android.jar; A=apk/assets; B=apk/build
rm -rf $B/* $A/*; cp site/*.js $A/; cp -r site/v $A/v
cp node_modules/@fontsource/lilita-one/files/lilita-one-latin-400-normal.woff2 $A/lilita.woff2
for w in 600 800; do cp node_modules/@fontsource/nunito/files/nunito-latin-$w-normal.woff2 $A/nunito$w.woff2; done
python3 - <<'P'
import re
s=open('site/index.html').read()
s=re.sub(r'<link rel="preconnect"[^>]*>\n','',s)
f="".join("@font-face{font-family:%s;font-weight:%s;src:url(%s.woff2)}"%x for x in[('"Lilita One"',400,'lilita'),('Nunito',600,'nunito600'),('Nunito',800,'nunito800')])
s,n=re.subn(r'<link href="https://fonts[^>]*>','<style>'+f+'</style>',s);assert n==1
s=s.replace('<script src="engine.js">','<script>window.KO_SERVER="wss://koenig-ko-production.up.railway.app/ws"</script>\n<script src="engine.js">');assert 'KO_SERVER' in s and 'https://' not in s
open('apk/assets/index.html','w').write(s)
P
mkdir $B/c; javac -nowarn -source 8 -target 8 -bootclasspath $J -d $B/c $(find apk/src -name '*.java') 2>&1 | grep -v -i -e picked -e warning || true
dalvik-exchange --dex --min-sdk-version=26 --output=$B/classes.dex $B/c
aapt package -f -M apk/AndroidManifest.xml -S apk/res -A $A -I $J -F $B/u.apk
(cd $B && aapt add u.apk classes.dex >/dev/null); zipalign -f -p 4 $B/u.apk $B/a.apk
apksigner sign --ks apk/koenigko.keystore --ks-pass file:apk/keystore-passwort.txt --out out/KoenigKO.apk $B/a.apk
