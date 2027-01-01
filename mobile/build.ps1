$ErrorActionPreference = "Stop"
Set-Location (Split-Path $PSScriptRoot)
function Invoke-BuildTool($program) {
  & $program @args
  if ($LASTEXITCODE -ne 0) { throw "$program failed" }
}
$tools = "$env:ANDROID_HOME\build-tools\36.0.0"
$platform = "$env:ANDROID_HOME\platforms\android-36\android.jar"
$stage = ".android-build/" + [guid]::NewGuid().ToString()
New-Item -ItemType Directory -Path "$stage/classes","$stage/dex" -Force | Out-Null
Invoke-BuildTool npm.cmd run android:assets
Invoke-BuildTool "$tools/aapt2.exe" compile --dir mobile/res -o "$stage/res.zip"
Invoke-BuildTool "$tools/aapt2.exe" link -I $platform --manifest mobile/AndroidManifest.xml -A dist -o "$stage/base.apk" "$stage/res.zip"
Invoke-BuildTool javac --release 17 -classpath $platform -d "$stage/classes" mobile/MainActivity.java mobile/Updater.java mobile/UpdateProvider.java
Invoke-BuildTool jar cf "$stage/classes.jar" -C "$stage/classes" .
Invoke-BuildTool java -cp "$tools/lib/d8.jar" com.android.tools.r8.D8 --lib $platform --min-api 26 --output "$stage/dex" "$stage/classes.jar"
Invoke-BuildTool jar uf "$stage/base.apk" -C "$stage/dex" classes.dex
Invoke-BuildTool "$tools/zipalign.exe" -f 4 "$stage/base.apk" "$stage/aligned.apk"
$key = ".signing/goals.p12"
$pass = ".signing/password"
if (!(Test-Path $key)) {
  New-Item -ItemType Directory -Path .signing -Force | Out-Null
  $random = New-Object byte[] 32
  [Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($random)
  [Convert]::ToBase64String($random) | Set-Content -Encoding ASCII $pass
  Invoke-BuildTool keytool -genkeypair -storetype PKCS12 -keystore $key "-storepass:file" $pass -alias goals -keyalg RSA -keysize 3072 -validity 10000 -dname "CN=Goals"
}
Invoke-BuildTool java -jar "$tools/lib/apksigner.jar" sign --ks $key --ks-pass "file:$pass" --v4-signing-enabled false --out Goals.apk "$stage/aligned.apk"
Invoke-BuildTool java -jar "$tools/lib/apksigner.jar" verify --verbose Goals.apk


