"""Compose App Store screenshots: localized caption band (top) + raw game capture. 1290x2796 PNG."""
import re, sys, json, pathlib
from PIL import Image
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parents[2]
RAW = pathlib.Path('/tmp/paty_shots_raw'); OUT = ROOT / 'appstore' / 'screenshots'
CAP = {
 'tr': ['Dostlarına bak, Flix hep yanında!', 'Barınakta nadir dostlar seni bekliyor', 'Koltukta kestirir, birlikte TV izler', 'Dostunla oyna: Mama Yağmuru ve dahası', "Yıldız Avı'nda kayan yıldızları yakala", 'Kirpi, fennek, kızıl panda ve dahası'],
 'en': ['Care for your pets with Flix!', 'Rare pets wait at the shelter', 'Pets nap on the sofa and watch TV', 'Play with your pet: Treat Rain & more', 'Catch falling stars in Star Catch', 'Hedgehogs, fennecs, red pandas & more'],
 'ar': ['اعتنِ بأصدقائك مع فليكس!', 'حيوانات نادرة تنتظرك في الملجأ', 'يغفون على الأريكة ويشاهدون التلفاز', 'العب مع صديقك: مطر الطعام والمزيد', 'التقط النجوم في لعبة صيد النجوم', 'قنفذ وفنك وباندا حمراء والمزيد'],
 'fr': ['Prends soin de tes amis avec Flix !', "Des animaux rares t'attendent au refuge", 'Sieste sur le canapé, soirée télé', 'Joue avec ton ami : Pluie de croquettes', 'Attrape les étoiles filantes !', 'Hérissons, fennecs, pandas roux et plus'],
 'de': ['Pflege deine Tiere mit Flix!', 'Seltene Tiere warten im Tierheim', 'Nickerchen auf dem Sofa, Fernsehabend', 'Spiel mit deinem Tier: Leckerli-Regen', 'Fang Sternschnuppen beim Sternenfang', 'Igel, Fenneks, Rote Pandas und mehr'],
 'es': ['¡Cuida a tus mascotas con Flix!', 'Mascotas raras te esperan en el refugio', 'Siestas en el sofá y tardes de tele', 'Juega con tu mascota: Lluvia de premios', '¡Atrapa estrellas fugaces!', 'Erizos, fenecs, pandas rojos y más'],
}
html_game = (ROOT / 'index.html').read_text(encoding='utf-8')
faces = ''.join(re.findall(r"@font-face\{font-family:'Pixelify Sans'[^}]*\}", html_game))
PAGE = """<!doctype html><html><head><meta charset="utf-8"><style>%s
html,body{margin:0;width:430px;height:172px;overflow:hidden}
body{background:linear-gradient(#5d275d,#3e1a3e);display:flex;align-items:center;justify-content:center}
#c{width:390px;text-align:center;color:#ffcd75;font-family:'Pixelify Sans',monospace;font-weight:700;line-height:1.18;
 font-variant-ligatures:none;font-feature-settings:"liga" 0,"clig" 0,"dlig" 0;letter-spacing:.5px;
 text-shadow:0 3px 0 #1a1c2c,2px 0 0 #1a1c2c,-2px 0 0 #1a1c2c,0 -2px 0 #1a1c2c;text-wrap:balance}
[dir=rtl] #c{font-family:'Noto Kufi Arabic',sans-serif;line-height:1.5;letter-spacing:0;font-feature-settings:normal;font-variant-ligatures:normal}
</style></head><body><div id="c"></div></body></html>""" % faces
FIT = """t=>{const c=document.getElementById('c');c.textContent=t;let s=document.dir==='rtl'?34:40;c.style.fontSize=s+'px';
 const lh=()=>parseFloat(getComputedStyle(c).lineHeight);
 while(s>20&&(c.getBoundingClientRect().height>lh()*2+2||c.scrollWidth>390)){s--;c.style.fontSize=s+'px';}return [s,Math.round(c.getBoundingClientRect().height/lh())];}"""
def main(langs):
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        pg = b.new_page(viewport={'width':430,'height':172}, device_scale_factor=3)
        for lang in langs:
            pg.set_content(PAGE.replace('<html>', '<html lang="%s"%s>' % (lang, ' dir="rtl"' if lang=='ar' else '')))
            pg.evaluate('document.fonts.ready')
            for i, cap in enumerate(CAP[lang], 1):
                size, lines = pg.evaluate(FIT, cap); pg.wait_for_timeout(50)
                pg.screenshot(path='/tmp/cap.png')
                band = Image.open('/tmp/cap.png').convert('RGB'); game = Image.open(RAW/('%s_%d.png'%(lang,i))).convert('RGB')
                assert band.size == (1290,516) and game.size == (1290,2280), (band.size, game.size)
                out = Image.new('RGB', (1290,2796)); out.paste(band,(0,0)); out.paste(game,(0,516))
                out.save(OUT/('%s_%d.png'%(lang,i)), optimize=True)
                print(lang, i, size, lines)
        b.close()
if __name__ == '__main__':
    main(sys.argv[1].split(',') if len(sys.argv)>1 else list(CAP))
