// Builds the Android app into release/. The android folder is made from scratch each time, so there is nothing in it to edit.
// Set ANDROID_KEYSTORE and ANDROID_KEYSTORE_PASSWORD to sign it. Without them it is a test version.
import { execFileSync } from 'node:child_process'
import { copyFileSync, globSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { APP_HEADERS } from '../server/static.ts'

const { version } = JSON.parse(readFileSync('package.json', 'utf8')), [major, minor, patch] = version.split('.').map(Number)
const { ANDROID_HOME, ANDROID_KEYSTORE: keystore, ANDROID_KEYSTORE_PASSWORD: password } = process.env
if (!ANDROID_HOME) throw new Error('Set ANDROID_HOME to the folder of the Android SDK.')
const windows = process.platform === 'win32'
const run = (file, args, cwd) => execFileSync(file, args, { cwd, stdio: 'inherit' })
const cap = (...args) => run(process.execPath, ['node_modules/@capacitor/cli/bin/capacitor', ...args])
const edit = (path, change) => { const old = readFileSync(path, 'utf8'), text = change(old); if (text === old) throw new Error(`${path} is not as expected`); writeFileSync(path, text) }

rmSync('android', { recursive: true, force: true })
cap('add', 'android')
const java = 'android/app/src/main/java/io/github/yagniktrivedi/damngoodtoolkit'
copyFileSync('scripts/WorkPlugin.java', `${java}/WorkPlugin.java`)
edit(`${java}/MainActivity.java`, (s) => s.replace('super.onCreate(', 'registerPlugin(WorkPlugin.class);\n        super.onCreate('))
edit('android/app/src/main/AndroidManifest.xml', (s) => s.replace('</application>', '    <service android:name=".WorkPlugin$WorkService" android:exported="false" android:foregroundServiceType="dataSync" />\n    </application>'))
edit('android/app/src/main/AndroidManifest.xml', (s) => s.replace('</manifest>', `    <uses-permission android:name="android.permission.RECORD_AUDIO" />
    <uses-permission android:name="android.permission.FOREGROUND_SERVICE" />
    <uses-permission android:name="android.permission.FOREGROUND_SERVICE_DATA_SYNC" />
    <uses-permission android:name="android.permission.POST_NOTIFICATIONS" />
    <uses-permission android:name="android.permission.WAKE_LOCK" />
    <uses-permission android:name="android.permission.MODIFY_AUDIO_SETTINGS" />
    <uses-permission android:name="android.permission.READ_EXTERNAL_STORAGE" android:maxSdkVersion="29" />
    <uses-permission android:name="android.permission.WRITE_EXTERNAL_STORAGE" android:maxSdkVersion="29" />
    <uses-feature android:name="android.hardware.microphone" android:required="false" />
</manifest>`))
// The computer app gets these rules from its server. Here the page has to carry them, so that nothing can send files away.
const rules = APP_HEADERS['content-security-policy'].replace(/; frame-ancestors [^;]*/, '') // not allowed in a page
edit('android/app/src/main/assets/public/index.html', (s) => s.replace(/<meta charset="utf-8" ?\/?>/i, `$&<meta http-equiv="Content-Security-Policy" content="${rules}">`))
// Settings stay on this phone too, instead of in the owner's online backup.
edit('android/app/src/main/AndroidManifest.xml', (s) => s.replace('android:allowBackup="true"', 'android:allowBackup="false"'))
edit('android/app/build.gradle', (s) => s.replace(/versionCode .*/, `versionCode ${major * 10_000 + minor * 100 + patch}`).replace(/versionName .*/, `versionName "${version}"`))
rmSync('android/app/src/main/res/mipmap-anydpi-v26', { recursive: true, force: true })
for (const icon of globSync('android/app/src/main/res/mipmap-*/ic_launcher*.png')) copyFileSync('public/icon-192.png', icon)

const kind = keystore ? 'release' : 'debug'
run(windows ? 'cmd' : './gradlew', [...(windows ? ['/c', resolve('android/gradlew.bat')] : []), `assemble${keystore ? 'Release' : 'Debug'}`, '--console=plain', '-q'], 'android')
mkdirSync('release', { recursive: true })
const out = `release/damn-good-toolkit-${version}${keystore ? '' : '-test'}.apk`, built = globSync(`android/app/build/outputs/apk/${kind}/*.apk`)[0]
if (keystore) {
  const tools = globSync(`${ANDROID_HOME.replaceAll('\\', '/')}/build-tools/*`).sort((a, b) => a.localeCompare(b, 'en', { numeric: true })).at(-1)
  run(join(tools, `zipalign${windows ? '.exe' : ''}`), ['-f', '-p', '4', built, 'android/aligned.apk'])
  // Called through Java, because Windows cannot start .bat files directly.
  run(process.env.JAVA_HOME ? join(process.env.JAVA_HOME, 'bin', 'java') : 'java', ['-jar', join(tools, 'lib', 'apksigner.jar'), 'sign', '--ks', keystore, '--ks-pass', 'env:ANDROID_KEYSTORE_PASSWORD', '--out', out, 'android/aligned.apk'])
  rmSync(`${out}.idsig`, { force: true })
} else copyFileSync(built, out)
console.log(out)
