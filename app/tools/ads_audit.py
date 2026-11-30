#!/usr/bin/env python3
"""Reklam ve yayın kontrolü (TestFlight / build check iş akışlarında, tools/ios_setup.py'den SONRA çalışır).
Uygulamaya giren son ayarları okur (ios/App/App/Info.plist, public/ads-config.js, ads.js, project.pbxproj,
<dil>.lproj/InfoPlist.strings, PrivacyInfo.xcprivacy, AdMob eklentisinin kurulu sürümü) ve Actions özetine
GEÇTİ / UYARI / KALDI tablosu yazar. README'deki "Önceki Flix oyunlarından alınan dersler" maddelerinin her biri
burada bir satırdır.
- KALDI olan bir madde varsa çıkış kodu 1'dir: build durur (yanlış/eksik ATT metni, iPad, eski AdMob eklentisi...).
- Gerçek/test reklam kimliği UYARI'dır (TestFlight'ta test reklamı normaldir). ADS_REQUIRE_REAL=1 ile KALDI olur.
- Uygulama kimliği TEST iken reklam birimi gerçekse (reklam hiç gelmezdi) birimler test birimine çevrilir.
Kullanım: python3 tools/ads_audit.py   (app/ klasöründen)"""
import json, os, pathlib, plistlib, re, sys

app = pathlib.Path(__file__).resolve().parent.parent
ios = app / 'ios' / 'App'
TEST_APP = 'ca-app-pub-3940256099942544~1458002511'
APP_RE, UNIT_RE = r'ca-app-pub-\d{16}~\d{10}', r'ca-app-pub-\d{16}/\d{10}'
LANGS = ['tr', 'en', 'ar', 'fr', 'de', 'es']
ADMOB_PIN = '8.3.0'
rows = []  # (status, check, detail)


def check(ok, name, detail='', warn_only=False):
    rows.append(('PASS' if ok else ('WARN' if warn_only else 'FAIL'), name, detail))
    return ok


plist_path, cfg_path, pbx_path = ios / 'App' / 'Info.plist', ios / 'App' / 'public' / 'ads-config.js', ios / 'App.xcodeproj' / 'project.pbxproj'
if not plist_path.exists() or not cfg_path.exists() or not pbx_path.exists():
    print('::error title=Reklam kontrolü::iOS projesi yok (önce npx cap add ios + tools/ios_setup.py)'); sys.exit(1)
pl = plistlib.load(open(plist_path, 'rb'))
cfg = cfg_path.read_text(encoding='utf-8')
ads_js = (ios / 'App' / 'public' / 'ads.js').read_text(encoding='utf-8')
pbx = pbx_path.read_text(encoding='utf-8')

# ---- AdMob ids: real or test
app_id = pl.get('GADApplicationIdentifier', '')
check(bool(re.fullmatch(APP_RE, app_id)), 'GADApplicationIdentifier biçimi doğru', app_id or 'YOK')
real_app = bool(re.fullmatch(APP_RE, app_id)) and app_id != TEST_APP
force = re.search(r'forceTestAds:\s*true', cfg) is not None
units = {k: v.strip() for k, v in re.findall(r"\b(IOS_[A-Z_]+):\s*'([^']*)'", cfg) if k not in ('IOS_APP_ID', 'IOS_BANNER')}
real = {k: bool(re.fullmatch(UNIT_RE, v)) and not force for k, v in units.items()}
fixed = []
if not real_app and any(real.values()):
    for k, r in real.items():
        if r: cfg = re.sub(r"(\b%s:\s*)'[^']*'" % k, r"\1''", cfg); fixed.append(k)
    cfg_path.write_text(cfg, encoding='utf-8')
    real = {k: False for k in real}
need_real = os.environ.get('ADS_REQUIRE_REAL') == '1'
check(real_app, 'AdMob uygulama kimliği GERÇEK', app_id if real_app else 'TEST kimliği (Google test reklamı)', warn_only=not need_real)
for k, r in real.items():
    check(r, 'Reklam birimi %s GERÇEK' % k[4:].lower(), units[k] if r else ('test birimine çevrildi: uygulama kimliği test' if k in fixed else 'TEST'), warn_only=not need_real)
check(not force, 'forceTestAds kapalı', 'forceTestAds: true' if force else '', warn_only=not need_real)

# ---- consent and tracking (Apple 5.1.1(iv) and 2.1 rejections)
i0 = ads_js.find('async function init()')
i_ump, i_att, i_init = ads_js.find('A.requestConsentInfo(', i0), ads_js.find('await askTracking()', i0), ads_js.find('A.initialize(', i0)
check(-1 < i0 < i_ump < i_att < i_init, 'İzin sırası: Google UMP → Apple ATT → AdMob başlatma', 'ads.js')
check('whenActive()' in ads_js and "document.readyState !== 'complete'" in ads_js, 'ATT uygulama tam açıldıktan sonra soruluyor', 'whenActive()')
check(bool(pl.get('NSUserTrackingUsageDescription')), 'ATT metni Info.plist\'te (TR)', pl.get('NSUserTrackingUsageDescription', 'YOK')[:60])
missing = [l for l in LANGS if 'NSUserTrackingUsageDescription' not in ((ios / 'App' / ('%s.lproj' % l) / 'InfoPlist.strings').read_text(encoding='utf-8') if (ios / 'App' / ('%s.lproj' % l) / 'InfoPlist.strings').exists() else '')]
registered = [l for l in LANGS if ('path = %s.lproj/InfoPlist.strings;' % l) in pbx]
check(not missing and len(registered) == len(LANGS), 'ATT metni 6 dilde (InfoPlist.strings, Xcode projesinde kayıtlı)',
      'eksik: %s' % ', '.join(sorted(set(missing) | (set(LANGS) - set(registered)))) if missing or len(registered) != len(LANGS) else ', '.join(LANGS))
skan = [x.get('SKAdNetworkIdentifier', '') for x in pl.get('SKAdNetworkItems', [])]
check(len(skan) >= 50 and 'cstr6suwn9.skadnetwork' in skan and len(set(skan)) == len(skan), 'SKAdNetworkItems: Google listesi (≥50, tekrarsız)', '%d kimlik' % len(skan))

# ---- ad rules (README "Reklamlar")
check("'onRewardedVideoAdReward'" in ads_js and "r.rewarded ? 'rewarded'" in ads_js, 'Ödüllü reklam yalnızca AdMob ödül sinyaliyle ödül veriyor')
check('Promise.resolve(A.addListener(' in ads_js, 'addListener Promise.resolve ile sarılı (yüklenen reklam gösterilebiliyor)')
check(re.search(r'bannerEnabled:\s*false', cfg) is not None, 'Banner kapalı (şirket politikası: banner yok)')
check("if (removed || !started" in ads_js and "kind === 'inter' && (removed" in ads_js, '"Reklamsız" alınınca ara reklam yüklenmiyor ve gösterilmiyor')
m = re.search(r"maxAdContentRating:\s*'(\w+)'", cfg)
check(bool(m) and m.group(1) == 'General' and 'maxAdContentRating: CFG.maxAdContentRating' in ads_js, 'Reklam içerik sınırı G (General)', m.group(1) if m else 'YOK')
check(re.search(r'tagForChildDirectedTreatment:\s*false', cfg) is not None, 'Çocuklara yönelik değil (genel kitle) – TFCD kapalı, politika ile uyumlu')

# ---- plugin pin (8.4.0 broke the TestFlight build)
try: admob_v = json.loads((app / 'node_modules' / '@capacitor-community' / 'admob' / 'package.json').read_text())['version']
except Exception: admob_v = '?'
pkg_pin = json.loads((app / 'package.json').read_text())['dependencies'].get('@capacitor-community/admob')
check(admob_v == ADMOB_PIN and pkg_pin == ADMOB_PIN, 'AdMob eklentisi %s\'a sabit' % ADMOB_PIN, 'kurulu %s, package.json %s' % (admob_v, pkg_pin))

# ---- iOS / release (README "iOS ve TestFlight")
fams = re.findall(r'TARGETED_DEVICE_FAMILY\s*=\s*([^;]+);', pbx)
check(bool(fams) and all(f.strip().strip('"') == '1' for f in fams), 'Yalnızca iPhone (TARGETED_DEVICE_FAMILY = 1)', ', '.join(sorted(set(fams))))
check(pl.get('UISupportedInterfaceOrientations') == ['UIInterfaceOrientationPortrait'] and 'UISupportedInterfaceOrientations~ipad' not in pl, 'Yalnızca dikey')
check(pl.get('ITSAppUsesNonExemptEncryption') is False, 'ITSAppUsesNonExemptEncryption = NO')
pm = ios / 'App' / 'PrivacyInfo.xcprivacy'
check(pm.exists() and 'path = PrivacyInfo.xcprivacy;' in pbx, 'PrivacyInfo.xcprivacy uygulamada (Xcode projesinde kayıtlı)')
ver = re.findall(r'MARKETING_VERSION = ([^;]+);', pbx); bn = re.findall(r'CURRENT_PROJECT_VERSION = ([^;]+);', pbx)
check(bool(bn) and all(re.fullmatch(r'\d+', b.strip()) for b in bn), 'Build numarası düz sayı', 'sürüm %s, build %s' % (','.join(sorted(set(ver))), ','.join(sorted(set(bn)))))

# ---- in-app purchases (README "Satın almalar" / "İnceleme"): the same product ids everywhere, consumables never restored,
# no random reward bought with coins or gems (coins and gems can both be bought, so that would be a loot box)
pub = ios / 'App' / 'public'
bridge = (pub / 'native-bridge.js').read_text(encoding='utf-8') if (pub / 'native-bridge.js').exists() else ''
game = (pub / 'index.html').read_text(encoding='utf-8') if (pub / 'index.html').exists() else ''
try: meta = json.loads((app.parent / 'appstore' / 'metadata.json').read_text(encoding='utf-8'))
except Exception: meta = {'iaps': []}
def lst(name):
    m = re.search(r'const %s = \[([^\]]*)\]' % name, bridge)
    return re.findall(r"'(paty_\w+)'", m.group(1)) if m else []
cons, noncons = lst('CONSUMABLE'), lst('NON_CONSUMABLE')
m_cons = sorted(p['productId'] for p in meta['iaps'] if p.get('type') == 'CONSUMABLE')
m_non = sorted(p['productId'] for p in meta['iaps'] if p.get('type') == 'NON_CONSUMABLE')
check(sorted(cons) == m_cons and sorted(noncons) == m_non, 'IAP kimlikleri: native-bridge.js = metadata.json',
      'tüketilebilir %s, tüketilemez %s' % (', '.join(sorted(cons)), ', '.join(noncons)) if sorted(cons) == m_cons and sorted(noncons) == m_non else 'bridge %s / %s, metadata %s / %s' % (cons, noncons, m_cons, m_non))
in_game = sorted(set(re.findall(r'\b(paty_(?:coins|gems)_\d+|paty_noads)\b', game)))
check(in_game == sorted(m_cons + m_non), 'IAP kimlikleri oyunda (PRODUCTS) tanımlı', ', '.join(x for x in m_cons + m_non if x not in in_game) or '%d ürün' % len(in_game))
check(any(x.startswith('paty_coins_') for x in cons), 'Altın paketleri tüketilebilir olarak kayıtlı', ', '.join(x for x in cons if x.startswith('paty_coins_')) or 'YOK')
check('return NON_CONSUMABLE.filter(id => realOwned(id));' in bridge, 'Geri yükleme yalnızca tüketilemez ürünleri verir (altın/elmas paketi tekrar verilmez)')
check("startsWith('virtual.')" in bridge and 'if (deliver(t)) t.verify();' in bridge, 'realOwned (virtual.* sayılmaz) ve önce teslim, sonra finish')
bad_meta = [p['productId'] for p in meta['iaps'] for loc in ('tr', 'en-US', 'ar-SA', 'fr-FR', 'de-DE', 'es-ES')
            if loc not in p or len(p[loc]['name']) > 30 or len(p[loc]['description']) > 45]
shots = [p.get('reviewScreenshot', 'appstore/iap_review.png') for p in meta['iaps']]
check(not bad_meta and all((app.parent / f).exists() for f in shots), 'IAP metinleri 6 dilde (ad ≤30, açıklama ≤45) ve inceleme görselleri var', ', '.join(sorted(set(bad_meta))) or '%d ürün' % len(meta['iaps']))
check(game.count('data-ad="reroll"') > 0 and 'Barınağı yenile · Ücretsiz' in game and 'Barınağı yenile · ${coinImg}' not in game,
      'Ganimet kutusu yok: barınak yenileme ücretsiz (altın/elmasla rastgele dost yok)')

icon = {'PASS': '✅', 'WARN': '⚠️', 'FAIL': '❌'}
fails = [r for r in rows if r[0] == 'FAIL']; warns = [r for r in rows if r[0] == 'WARN']
summary = 'AdMob — App ID: %s | %s' % ('GERÇEK' if real_app else 'TEST', ' | '.join('%s: %s' % (k[4:].lower(), 'GERÇEK' if r else 'TEST') for k, r in real.items()))
for st, name, det in rows: print('%s %-4s %s%s' % (icon[st], st, name, (' — ' + det) if det else ''))
print('::notice title=Reklam kontrolü::%s ; %d geçti, %d uyarı, %d kaldı' % (summary, len(rows) - len(fails) - len(warns), len(warns), len(fails)))
for st, name, det in warns: print('::warning title=Reklam kontrolü::%s %s' % (name, det))
for st, name, det in fails: print('::error title=Reklam kontrolü::%s %s' % (name, det))
if os.environ.get('GITHUB_STEP_SUMMARY'):
    with open(os.environ['GITHUB_STEP_SUMMARY'], 'a', encoding='utf-8') as f:
        f.write('### Reklam ve yayın kontrolü\n\n%s\n\n| | Kontrol | Ayrıntı |\n|---|---|---|\n' % summary)
        for st, name, det in rows: f.write('| %s %s | %s | %s |\n' % (icon[st], st, name, det.replace('|', '/')))
        f.write('\n')
sys.exit(1 if fails else 0)
