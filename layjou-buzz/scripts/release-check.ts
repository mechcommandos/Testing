/**
 * Step 11 (from Layjou World): checks before a store build (Android and iOS). Run `npm run release:check`.
 * `--sync` first copies the package.json version to Xcode (MARKETING_VERSION) and the Android
 * versionCode to Xcode (CURRENT_PROJECT_VERSION), so both stores get the same numbers.
 *
 * Kids apps (Apple Kids category, Google Play Families): no advertising identifier, no ads or
 * analytics SDK, a privacy manifest, the export-compliance key, and both languages complete.
 */
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const root = new URL('..', import.meta.url).pathname;
const read = (p: string) => readFileSync(join(root, p), 'utf8');
const errors: string[] = [];
const notes: string[] = [];
const fail = (m: string) => errors.push(m);

const pkg = JSON.parse(read('package.json')) as { version: string; dependencies: Record<string, string> };
const gradle = read('android/app/build.gradle');
const versionName = /versionName "([^"]+)"/.exec(gradle)?.[1];
const versionCode = Number(/versionCode (\d+)/.exec(gradle)?.[1]);
if (versionName !== pkg.version) fail(`android versionName ${versionName} ≠ package.json ${pkg.version}`);

// iOS versions: synced from package.json and the Android versionCode.
const pbxPath = 'ios/App/App.xcodeproj/project.pbxproj';
let pbx = read(pbxPath);
if (process.argv.includes('--sync')) {
  pbx = pbx.replace(/MARKETING_VERSION = [^;]+;/g, `MARKETING_VERSION = ${pkg.version};`).replace(/CURRENT_PROJECT_VERSION = [^;]+;/g, `CURRENT_PROJECT_VERSION = ${versionCode};`);
  writeFileSync(join(root, pbxPath), pbx);
  notes.push(`iOS version set to ${pkg.version} (${versionCode})`);
}
for (const m of pbx.matchAll(/MARKETING_VERSION = ([^;]+);/g)) if (m[1] !== pkg.version) fail(`iOS MARKETING_VERSION ${m[1]} ≠ ${pkg.version} (run with --sync)`);
for (const m of pbx.matchAll(/CURRENT_PROJECT_VERSION = ([^;]+);/g)) if (Number(m[1]) !== versionCode) fail(`iOS CURRENT_PROJECT_VERSION ${m[1]} ≠ versionCode ${versionCode} (run with --sync)`);

// iOS privacy manifest and Info.plist keys.
if (!existsSync(join(root, 'ios/App/App/PrivacyInfo.xcprivacy'))) fail('ios/App/App/PrivacyInfo.xcprivacy is missing');
if (!/PrivacyInfo\.xcprivacy in Resources/.test(pbx)) fail('PrivacyInfo.xcprivacy is not in the Xcode Resources phase');
const plist = read('ios/App/App/Info.plist');
const plistTrue = (key: string) => new RegExp(`<key>${key}</key>\\s*<true/>`).test(plist);
const plistFalse = (key: string) => new RegExp(`<key>${key}</key>\\s*<false/>`).test(plist);
if (!plistFalse('ITSAppUsesNonExemptEncryption')) fail('Info.plist: ITSAppUsesNonExemptEncryption must be false');
if (!plistTrue('UIRequiresFullScreen')) fail('Info.plist: UIRequiresFullScreen must be true (landscape only on iPad)');
if (/armv7/.test(plist)) fail('Info.plist: armv7 is obsolete, require arm64');
if (/NSUserTrackingUsageDescription|NSCameraUsageDescription|NSMicrophoneUsageDescription|NSLocation\w*UsageDescription|NSContactsUsageDescription/.test(plist))
  fail('Info.plist asks for a permission the game never needs (tracking, camera, micro, location, contacts)');

// No ads, analytics or crash SDK with an identifier.
const banned = /admob|google-mobile-ads|firebase|analytics|amplitude|mixpanel|segment|appsflyer|adjust|sentry|bugsnag|crashlytics|facebook|unity-ads|applovin|ironsource/i;
for (const dep of Object.keys(pkg.dependencies)) if (banned.test(dep)) fail(`dependency ${dep} is an ads/analytics/crash SDK: not allowed in a kids app`);

// Android: merged release manifest (after a release build or `./gradlew :app:processReleaseMainManifest`).
const mergedDir = join(root, 'android/app/build/intermediates/merged_manifest/release');
const findManifest = (dir: string): string | null => {
  if (!existsSync(dir)) return null;
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) {
      const f = findManifest(p);
      if (f) return f;
    } else if (e.name === 'AndroidManifest.xml') return p;
  }
  return null;
};
const merged = findManifest(mergedDir);
const allowed = new Set([
  'android.permission.INTERNET',
  'android.permission.ACCESS_NETWORK_STATE',
  'android.permission.VIBRATE',
  'com.android.vending.BILLING',
  'com.layjou.buzz.DYNAMIC_RECEIVER_NOT_EXPORTED_PERMISSION',
]);
if (!merged) notes.push('android: no merged release manifest yet (run `cd android && ./gradlew :app:processReleaseMainManifest`), permissions not checked');
else {
  const xml = readFileSync(merged, 'utf8');
  for (const m of xml.matchAll(/<uses-permission[^>]*android:name="([^"]+)"([^>]*)>/g)) {
    if (/tools:node="remove"/.test(m[2] ?? '')) continue;
    if (!allowed.has(m[1]!)) fail(`android permission ${m[1]} is not on the kids allowlist`);
  }
  if (/AD_ID/.test(xml.replace(/<uses-permission[^>]*AD_ID[^>]*tools:node="remove"[^>]*>/g, ''))) fail('android: AD_ID permission present');
  const target = Number(/targetSdkVersion = (\d+)/.exec(read('android/variables.gradle'))?.[1]);
  if (target < 36) fail(`android targetSdk ${target} < 36 (Google Play requirement since 31 August 2026)`);
}

// Both languages complete.
const fr = Object.keys(JSON.parse(read('src/i18n/ui.fr.json')));
const en = new Set(Object.keys(JSON.parse(read('src/i18n/ui.en.json'))));
for (const k of fr) if (!en.has(k)) fail(`i18n: ${k} missing in English`);
for (const k of en) if (!fr.includes(k)) fail(`i18n: ${k} missing in French`);

// iOS before 18.4 has no Ogg Vorbis: every Buzz sound needs its AAC twin (scripts/make-aac.sh, M-01).
const oggs = (dir: string): string[] =>
  readdirSync(join(root, dir), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? oggs(join(dir, e.name)) : e.name.endsWith('.ogg') ? [join(dir, e.name)] : []));
for (const ogg of oggs('public/assets/buzz')) if (!existsSync(join(root, `${ogg.slice(0, -4)}.aac`))) fail(`${ogg} has no .aac twin: run scripts/make-aac.sh`);

// Android's WebView always decodes Ogg: the AAC twins stay out of the Android app, and so do the
// pipeline sounds that Galaxy's pack replaces (D40). Checked on the APKs once they are built.
const apks = ['debug', 'release'].flatMap((kind) => {
  const dir = join(root, 'android/app/build/outputs/apk', kind);
  return existsSync(dir) ? readdirSync(dir).filter((f) => f.endsWith('.apk')).map((f) => join(dir, f)) : [];
});
if (!apks.length) notes.push('android: no APK built yet, its sound files are not checked');
for (const apk of apks) {
  const bytes = readFileSync(apk);
  const name = apk.slice(root.length);
  if (!bytes.includes('buzz/sound/music/pastelia-day.ogg')) fail(`${name}: Galaxy's music is missing`);
  if (bytes.includes('buzz/sound/music/pastelia-day.aac')) fail(`${name}: AAC twins are packaged (ignoreAssetsPattern in android/app/build.gradle)`);
  if (bytes.includes('buzz/prairie/audio/night.ogg')) fail(`${name}: a replaced pipeline sound is packaged (vite.config.ts leaves them out of dist)`);
}

// Public keys only: the client never holds a RevenueCat secret key.
for (const f of ['.env', '.env.production', '.env.local']) {
  if (existsSync(join(root, f)) && /sk_[A-Za-z0-9]/.test(read(f))) fail(`${f} holds a RevenueCat secret key (sk_…): use the public SDK keys only`);
}

// Store texts (docs/store-listing.md): App Store and Google Play length limits.
const limits: Record<string, number> = {
  Nom: 30, Name: 30,
  'Sous-titre (App Store)': 30, 'Subtitle (App Store)': 30,
  'Texte promotionnel (App Store)': 170, 'Promotional text (App Store)': 170,
  'Mots-clés (App Store)': 100, 'Keywords (App Store)': 100,
  'Description courte (Google Play)': 80, 'Short description (Google Play)': 80,
  'Description complète': 4000, 'Full description': 4000,
};
const listing = read('docs/store-listing.md');
let checked = 0;
for (const part of listing.split(/^### /m).slice(1)) {
  const nl = part.indexOf('\n');
  const title = part.slice(0, nl).trim();
  const body = part.slice(nl + 1).split(/^## /m)[0]!.trim();
  const max = limits[title];
  if (!max) continue;
  checked++;
  const len = [...body].length;
  if (len > max) fail(`store listing "${title}": ${len} characters > ${max}`);
}
if (checked !== Object.keys(limits).length) fail(`store listing: ${checked} of ${Object.keys(limits).length} texts found in docs/store-listing.md`);

for (const n of notes) console.log(`· ${n}`);
if (errors.length) {
  for (const e of errors) console.error(`✗ ${e}`);
  process.exit(1);
}
console.log(`✓ release check passed (${pkg.version}, versionCode ${versionCode})`);
