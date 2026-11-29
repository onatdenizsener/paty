#!/usr/bin/env python3
"""Prepares the iOS project after `npx cap add ios` / `npx cap sync ios`. Works on Mac, Linux and GitHub Actions.
- locks Paty to portrait and makes it an iPhone-only app (no iPad screenshots needed)
- hides the status bar, declares no non-exempt encryption (skips the export-compliance question on every upload)
- lets ProMotion iPhones run at 120 Hz
- copies the app icon (store/icon-1024.png) and launch screen (store/acilis_ekrani.png)
- AdMob: app id, tracking prompt text, SKAdNetwork ids. Ids come from www/ads-config.js; the env variables
  ADMOB_APP_ID / ADMOB_REWARDED_ID / ADMOB_INTERSTITIAL_ID / ADMOB_BANNER_ID (GitHub secrets) override them and are
  written into the app's copy of ads-config.js. Missing or malformed ids fall back to Google's TEST ids.
- optional env BUILD_NUMBER / APP_VERSION set the build number and version shown in the App Store"""
import json, os, plistlib, subprocess, pathlib, re, shutil
app = pathlib.Path(__file__).resolve().parent.parent
ios = app / 'ios' / 'App'
pl_path = ios / 'App' / 'Info.plist'
with open(pl_path, 'rb') as f: pl = plistlib.load(f)
pl['UISupportedInterfaceOrientations'] = ['UIInterfaceOrientationPortrait']
pl.pop('UISupportedInterfaceOrientations~ipad', None)
pl['UIRequiresFullScreen'] = True
pl['UIStatusBarHidden'] = True
pl['UIViewControllerBasedStatusBarAppearance'] = False
pl['ITSAppUsesNonExemptEncryption'] = False
pl['CADisableMinimumFrameDurationOnPhone'] = True
pl['CFBundleDisplayName'] = 'Paty'
pl['CFBundleDevelopmentRegion'] = 'tr'
# AdMob ids: env (GitHub secrets) first, then www/ads-config.js. A malformed app id would crash the app at launch, so it is checked.
ads_cfg = (app / 'www' / 'ads-config.js').read_text(encoding='utf-8')
def cfg_id(key):
    m = re.search(r"\b%s:\s*'([^']*)'" % key, ads_cfg)
    return m.group(1).strip() if m else ''
env_units = {k: (os.environ.get('ADMOB_%s_ID' % k) or '').strip() for k in ('REWARDED', 'INTERSTITIAL', 'BANNER')}
units = {k: env_units[k] or cfg_id('IOS_' + k) for k in env_units}
TEST_APP_ID = 'ca-app-pub-3940256099942544~1458002511'
app_id = (os.environ.get('ADMOB_APP_ID') or '').strip() or cfg_id('IOS_APP_ID')
if app_id and not re.fullmatch(r'ca-app-pub-\d{16}~\d{10}', app_id):
    print('WARNING: AdMob app id %r is not in the ca-app-pub-XXXXXXXXXXXXXXXX~XXXXXXXXXX form, using the TEST app id' % app_id); app_id = ''
real_units = [k for k, v in units.items() if re.fullmatch(r'ca-app-pub-\d{16}/\d{10}', v)]
if real_units and not app_id: print('WARNING: real ad units (%s) but no real AdMob app id: ads will not fill. Set IOS_APP_ID / ADMOB_APP_ID.' % ', '.join(real_units))
if app_id and not real_units: print('NOTE: real AdMob app id but no real ad units: the app shows Google test ads.')
pl['GADApplicationIdentifier'] = app_id or TEST_APP_ID
# Apple's tracking question, in all six game languages: Info.plist holds the Turkish text (development region tr),
# <lang>.lproj/InfoPlist.strings (added to the Xcode project below) hold the translations. iOS shows the one that
# matches the phone's language.
ATT_TEXT = {
    'tr': 'Reklamları sana daha uygun göstermek için kullanılır. Hayır dersen oyun aynı şekilde çalışır.',
    'en': 'This is used to show you more relevant ads. If you say no, the game works exactly the same.',
    'ar': 'يُستخدم هذا لعرض إعلانات أكثر ملاءمة لك. إذا رفضت، تعمل اللعبة بالطريقة نفسها تمامًا.',
    'fr': 'Cela sert à vous montrer des publicités plus pertinentes. Si vous refusez, le jeu fonctionne exactement de la même façon.',
    'de': 'Damit wird dir passendere Werbung angezeigt. Wenn du ablehnst, funktioniert das Spiel genau gleich.',
    'es': 'Se usa para mostrarte anuncios más relevantes. Si dices que no, el juego funciona exactamente igual.',
}
LANGS = list(ATT_TEXT)
pl['NSUserTrackingUsageDescription'] = ATT_TEXT['tr']
pl['CFBundleLocalizations'] = LANGS
# Google's SKAdNetwork list for AdMob (developers.google.com/admob/ios/3p-skadnetworks, updated 30 Jan 2026: 50 ids),
# plus pwa73g5rt2 from the earlier list (an extra id does no harm). Re-check the page before each major release.
SKAN = ['cstr6suwn9', '4fzdc2evr5', '2fnua5tdw4', 'ydx93a7ass', 'p78axxw29g', 'v72qych5uu', 'ludvb6z3bs', 'cp8zw746q7',
        '3sh42y64q3', 'c6k4g5qg8m', 's39g8k73mm', 'wg4vff78zm', '3qy4746246', 'f38h382jlk', 'hs6bdukanm', 'mlmmfzh3r3',
        'v4nxqhlyqp', 'wzmmz9fp6w', 'su67r6k2v3', 'yclnxrl5pm', 't38b2kh725', '7ug5zh24hu', 'gta9lk7p23', 'vutu7akeur',
        'y5ghdn5j9k', 'v9wttpbfk9', 'n38lu8286q', '47vhws6wlr', 'kbd757ywx3', '9t245vhmpl', 'a2p9lx4jpn', '22mmun2rn5',
        '44jx6755aq', 'k674qkevps', '4468km3ulz', '2u9pt9hc89', '8s468mfl3y', 'klf5c3l5u5', 'ppxm28t8ap', 'kbmxgpxpgc',
        'uw77j35x4d', '578prtvx9j', '4dzt52r2t5', 'tl55sbb4fm', 'c3frkrj4fj', 'e5fvkxwrpn', '8c4e2ghe7u', '3rd42ekr43',
        '97r2b46745', '3qcr597p9d', 'pwa73g5rt2']
pl['SKAdNetworkItems'] = [{'SKAdNetworkIdentifier': i + '.skadnetwork'} for i in SKAN]
with open(pl_path, 'wb') as f: plistlib.dump(pl, f)
for lang, text in ATT_TEXT.items():
    d = ios / 'App' / ('%s.lproj' % lang); d.mkdir(exist_ok=True)
    esc = lambda t: t.replace('\\', '\\\\').replace('"', '\\"')
    (d / 'InfoPlist.strings').write_text('"NSUserTrackingUsageDescription" = "%s";\n"CFBundleDisplayName" = "Paty";\n' % esc(text), encoding='utf-8')
# App privacy manifest. The app's own code collects nothing and does not track; Google Mobile Ads / UMP ship their
# own PrivacyInfo.xcprivacy (tracking domains and collected data), Capacitor too. UserDefaults (CA92.1: the app's
# own settings) is declared so a plugin that stores a setting is always covered; declaring it does no harm.
privacy = {
    'NSPrivacyTracking': False,
    'NSPrivacyTrackingDomains': [],
    'NSPrivacyCollectedDataTypes': [],
    'NSPrivacyAccessedAPITypes': [
        {'NSPrivacyAccessedAPIType': 'NSPrivacyAccessedAPICategoryUserDefaults', 'NSPrivacyAccessedAPITypeReasons': ['CA92.1']},
    ],
}
with open(ios / 'App' / 'PrivacyInfo.xcprivacy', 'wb') as f: plistlib.dump(privacy, f)
xc = ios / 'App' / 'Assets.xcassets'
shutil.copy(app / 'store' / 'icon-1024.png', xc / 'AppIcon.appiconset' / 'AppIcon-512@2x.png')
splash = app / 'store' / 'acilis_ekrani.png'
if splash.exists():
    # one launch image instead of three large copies (keeps the app download small)
    si = xc / 'Splash.imageset'
    for f in si.glob('*.png'): f.unlink()
    try:
        from PIL import Image
        Image.open(splash).convert('RGB').save(si / 'splash.jpg', quality=88, optimize=True); name = 'splash.jpg'
    except ImportError:
        name = 'splash.jpg'
        if shutil.which('sips'):  # macOS built-in image tool
            subprocess.run(['sips', '-s', 'format', 'jpeg', '-s', 'formatOptions', '88', str(splash), '--out', str(si / name)], check=True, capture_output=True)
        else:
            shutil.copy(splash, si / 'splash.png'); name = 'splash.png'
    (si / 'Contents.json').write_text(json.dumps({'images': [{'idiom': 'universal', 'filename': name}], 'info': {'author': 'xcode', 'version': 1}}, indent=2))
# ad units from the env go into the app's copy of ads-config.js (the copy in www/ stays as it is)
ac = ios / 'App' / 'public' / 'ads-config.js'
if ac.exists():
    t = ac.read_text(encoding='utf-8')
    for k, v in env_units.items():
        if v: t = re.sub(r"(\bIOS_%s:\s*)'[^']*'" % k, lambda m: m.group(1) + "'%s'" % v.replace("'", ''), t)
    ac.write_text(t, encoding='utf-8')
elif any(env_units.values()):
    print('WARNING: ios/App/App/public/ads-config.js not found, run npx cap sync ios first')
pbx = ios / 'App.xcodeproj' / 'project.pbxproj'
s = pbx.read_text()
# Register the InfoPlist.strings translations and PrivacyInfo.xcprivacy as app resources. Capacitor creates a fresh
# Xcode project on CI, which knows nothing about these files: without this they would not be copied into the app.
# Fixed object ids make this safe to run again (an existing entry is left as it is).
def add_resources(s):
    if 'FA11C0DE0000000000000002' in s: return s
    ids = {lang: 'FA11C0DE00000000000001%02d' % i for i, lang in enumerate(LANGS)}
    build = ('\t\tFA11C0DE0000000000000001 /* InfoPlist.strings in Resources */ = {isa = PBXBuildFile; fileRef = FA11C0DE0000000000000002 /* InfoPlist.strings */; };\n'
             '\t\tFA11C0DE0000000000000003 /* PrivacyInfo.xcprivacy in Resources */ = {isa = PBXBuildFile; fileRef = FA11C0DE0000000000000004 /* PrivacyInfo.xcprivacy */; };\n')
    refs = ''.join('\t\t%s /* %s */ = {isa = PBXFileReference; lastKnownFileType = text.plist.strings; name = %s; path = %s.lproj/InfoPlist.strings; sourceTree = "<group>"; };\n' % (i, l, l, l) for l, i in ids.items())
    refs += '\t\tFA11C0DE0000000000000004 /* PrivacyInfo.xcprivacy */ = {isa = PBXFileReference; lastKnownFileType = text.xml; path = PrivacyInfo.xcprivacy; sourceTree = "<group>"; };\n'
    variant = ('\t\tFA11C0DE0000000000000002 /* InfoPlist.strings */ = {\n\t\t\tisa = PBXVariantGroup;\n\t\t\tchildren = (\n'
               + ''.join('\t\t\t\t%s /* %s */,\n' % (i, l) for l, i in ids.items())
               + '\t\t\t);\n\t\t\tname = InfoPlist.strings;\n\t\t\tsourceTree = "<group>";\n\t\t};\n')
    def ins(s, marker, text, after=True):
        k = s.find(marker)
        if k < 0: raise RuntimeError('project.pbxproj: %r not found' % marker)
        k = k + len(marker) if after else k
        return s[:k] + text + s[k:]
    s = ins(s, '/* Begin PBXBuildFile section */\n', build)
    s = ins(s, '/* Begin PBXFileReference section */\n', refs)
    if '/* Begin PBXVariantGroup section */\n' in s: s = ins(s, '/* Begin PBXVariantGroup section */\n', variant)
    else: s = ins(s, '/* Begin XCBuildConfiguration section */', '/* Begin PBXVariantGroup section */\n' + variant + '/* End PBXVariantGroup section */\n\n', after=False)
    m = re.search(r'/\* App \*/ = \{\s*isa = PBXGroup;\s*children = \(\n', s)
    if not m: raise RuntimeError('project.pbxproj: App group not found')
    s = s[:m.end()] + '\t\t\t\tFA11C0DE0000000000000002 /* InfoPlist.strings */,\n\t\t\t\tFA11C0DE0000000000000004 /* PrivacyInfo.xcprivacy */,\n' + s[m.end():]
    m = re.search(r'isa = PBXResourcesBuildPhase;\s*buildActionMask = \d+;\s*files = \(\n', s)
    if not m: raise RuntimeError('project.pbxproj: Resources build phase not found')
    s = s[:m.end()] + '\t\t\t\tFA11C0DE0000000000000001 /* InfoPlist.strings in Resources */,\n\t\t\t\tFA11C0DE0000000000000003 /* PrivacyInfo.xcprivacy in Resources */,\n' + s[m.end():]
    return s
s = add_resources(s)
# every game language is a known region (Xcode then lists the app as localized in these languages)
m = re.search(r'knownRegions = \(([^)]*)\);', s)
if m:
    have = [x.strip().strip('"') for x in m.group(1).split(',') if x.strip()]
    want = have + [l for l in LANGS if l not in have]
    s = s[:m.start()] + 'knownRegions = (\n' + ''.join('\t\t\t\t%s,\n' % x for x in want) + '\t\t\t);' + s[m.end():]
print('Registered InfoPlist.strings (%s) and PrivacyInfo.xcprivacy in the Xcode project' % ', '.join(LANGS))
# Capacitor regenerates the Xcode project for each CI build. Set every target's device family to iPhone only,
# whether Xcode writes the value quoted or not, and fail the build if any iPad family is left (Apple then reviews
# on iPad as an iPad app: FLIX Kick Up was rejected for this, Guideline 4).
s, device_family_count = re.subn(r'TARGETED_DEVICE_FAMILY\s*=\s*(?:"[^"]*"|[^;]*);', 'TARGETED_DEVICE_FAMILY = 1;', s)
if device_family_count == 0:
    raise RuntimeError('No TARGETED_DEVICE_FAMILY build setting found in project.pbxproj')
if any(v.strip().strip('"') != '1' for v in re.findall(r'TARGETED_DEVICE_FAMILY\s*=\s*([^;]+);', s)):
    raise RuntimeError('iPhone-only device family validation failed')
print('Validated iPhone-only TARGETED_DEVICE_FAMILY for', device_family_count, 'Xcode build configurations')
if os.environ.get('BUILD_NUMBER'): s = re.sub(r'CURRENT_PROJECT_VERSION = [^;]+;', 'CURRENT_PROJECT_VERSION = %s;' % os.environ['BUILD_NUMBER'], s)
if os.environ.get('APP_VERSION'): s = re.sub(r'MARKETING_VERSION = [^;]+;', 'MARKETING_VERSION = %s;' % os.environ['APP_VERSION'], s)
pbx.write_text(s)
print('iOS project ready: portrait, iPhone only, icon, launch screen, AdMob app id', pl['GADApplicationIdentifier'], '| real ad units:', ', '.join(real_units) or 'none (test ads)')
