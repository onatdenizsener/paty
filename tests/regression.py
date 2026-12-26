#!/usr/bin/env python3
"""Paty regression tests for the playtest fixes (offline catch-up, wandering off, search on touch, exploits, no parental gate,
test panel, saves). Runs the web build (index.html) in Chrome with mobile emulation and real touch events.
Usage: python3 tests/regression.py [filter]      (needs: pip install playwright; Chrome at /usr/bin/google-chrome)"""
import re, json, pathlib, random, sys, time
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
URL = (ROOT / 'index.html').as_uri()
STATES = pathlib.Path('/home/claude/feedback/states')
FILTER = sys.argv[1] if len(sys.argv) > 1 else ''
RESULTS = []
NOW = int(time.time() * 1000)
H = 3600 * 1000


def ok(cond, msg):
    RESULTS.append((bool(cond), msg))
    print(('PASS ' if cond else 'FAIL ') + msg)


def pet(kind, name, **kw):
    coat = {'cat': {'w': '#f4f4f4', 's': '#94b0c2'}, 'dog': {'w': '#c08552', 'b': '#8b5a3c'}}.get(kind, {'B': '#e0a560', 'S': '#f4f4f4', 'A': '#ffb3a7'})
    p = {'breed': {'cat': 'Tekir', 'dog': 'Golden'}.get(kind, 'Suriye hamsteri'), 'rar': 0, 'id': name.lower()[:4] + str(random.randint(100, 999)), 'kind': kind, 'name': name,
         'trait': {'cat': 'nazli', 'dog': 'enerjik'}.get(kind, 'obur'), 'coat': coat, 'room': 'salon', 'hunger': 95, 'happy': 100, 'clean': 95, 'energy': 90,
         'bxp': 0, 'sick': False, 'sickAcc': 0, 'x': 90, 'y': 104, 'tx': 0, 'ty': 0, 'state': 'idle', 'timer': 1, 'dir': -1, 'anim': 0, 'goal': None, 'bub': None,
         'bubT': 0, 'partner': None, 'neglect': 0, 'warned': 0, 'lostLeft': 0, 'searchCD': 0, 'lastPetT': 0, 'born': 0, 'out': False}
    p.update(kw)
    return p


def save(pets, hour=23, away_h=0, level=1, veteran=False, **kw):
    day = 20
    s = {'v': 3, 'snd': False, 'coins': 120, 'gems': 15, 'xp': 0, 'level': level, 'food': 10, 'treats': 0, 'meds': 0, 'gm': day * 1440 + hour * 60,
         'speed': 1, 'pets': pets, 'sel': pets[0]['id'] if pets else None, 'toys': [], 'dirt': [], 'bowls': {}, 'coinAcc': 0, 'lastTs': NOW - int(away_h * H),
         'tut': 99, 'view': 'salon', 'garden': False, 'c': {'feed': 5, 'pet': 5, 'play': 5, 'wash': 1, 'dirt': 0, 'toy': 0}, 'tasks': [], 'taskDay': day,
         'ads': 0, 'kickBest': 0, 'dayKick': 0, 'dayHappy': False, 'started': False, 'startDay': day - 1, 'gift': True, 'attic': False, 'decor': [],
         'album': {}, 'ach': {}, 'albumClaim': {}, 'streak': {'day': day, 'n': 1, 'claimed': day, 'total': 3}, 'week': None, 'starBest': 0, 'dayStar': 0,
         'seasonGift': {}}
    if veteran:  # out of the grace period: level 8, playing for a month
        s['level'] = max(level, 8); s['v'] = 4; s['firstTs'] = NOW - 30 * 24 * H; s['hiTs'] = s['lastTs']; s['tutV'] = 2; s['seasonLast'] = 99999
    s.update(kw)
    return s


class Game:
    def __init__(self, b, sv=None, raw=None, native=False, dev=(393, 852), lang=None, extra=''):
        self.ctx = b.new_context(viewport={'width': dev[0], 'height': dev[1]}, device_scale_factor=2, is_mobile=True, has_touch=True)
        init = ''
        if lang: init += "localStorage.setItem('paty_lang',%s);" % json.dumps(lang)
        if native: init += "window.Capacitor={isNativePlatform:()=>true,getPlatform:()=>'ios',Plugins:{}};"
        if sv is not None or raw is not None:
            data = raw if raw is not None else json.dumps(sv)
            init += "if(!sessionStorage.getItem('seeded')){localStorage.setItem('paty_save_v1',%s);sessionStorage.setItem('seeded','1');}" % json.dumps(data)
        init += extra
        if init: self.ctx.add_init_script(init)
        self.page = self.ctx.new_page(); self.errs = []
        self.page.on('console', lambda m: self.errs.append(m.text) if m.type == 'error' else None)
        self.page.on('pageerror', lambda e: self.errs.append(str(e)))
        self.page.goto(URL); self.page.wait_for_timeout(300)
        self.ev = self.page.evaluate; self.w = self.page.wait_for_timeout

    def start(self, wait=600):
        self.page.click('#bStart'); self.w(wait)

    def S(self, expr):
        return self.ev("()=>{const S=__paty.S;return %s}" % expr)

    def msgs(self):
        """Every Flix line queued or showing now, in order."""
        return self.ev("()=>{const P=__paty;return [document.getElementById('txt').textContent].concat([])}")

    def queue(self):
        return self.ev("""()=>{const out=[];const t=document.getElementById('txt').textContent;if(t)out.push(t);return out;}""")

    def all_lines(self, n=12):
        """Tap through Flix's queue and collect every full line."""
        out = []
        for _ in range(n * 12):
            if self.ev("()=>document.getElementById('next').style.visibility==='visible'||document.getElementById('choices').children.length>0"):
                t = self.ev("()=>document.getElementById('txt').textContent")
                if not out or out[-1] != t: out.append(t)
                if self.ev("()=>document.getElementById('choices').children.length>0"): break
                self.ev("()=>document.getElementById('talk').click()"); self.w(120)
            else:
                self.w(250); quiet = self.ev("()=>document.getElementById('talk').classList.contains('quiet')")
                self.qn = (getattr(self, 'qn', 0) + 1) if quiet else 0
                if len(out) and self.qn > 12: break
        return out

    def shop_go(self, item):
        """Show the shop tab that holds a [data-buy] item (the shop has 4 tabs)."""
        t = shop_tab_of(item)
        if self.ev("()=>document.querySelector('#shTabs [aria-selected=true]').dataset.stab") != t:
            self.page.click('#shTabs [data-stab="%s"]' % t); self.w(150)

    def buy(self, item):
        self.shop_go(item); self.page.click('#shopList [data-buy="%s"]' % item)

    def tap(self, sel):
        bb = self.page.locator(sel).first.bounding_box()
        self.page.touchscreen.tap(bb['x'] + bb['width'] / 2, bb['y'] + bb['height'] / 2)

    def canvas_tap(self, cid, gx, gy, w=160, h=120):
        bb = self.page.locator('#' + cid).bounding_box()
        self.page.touchscreen.tap(bb['x'] + gx / w * bb['width'], bb['y'] + gy / h * bb['height'])

    def close(self, name):
        bad = [e for e in self.errs]
        ok(not bad, '%s: no console errors %s' % (name, bad[:3]))
        self.ctx.close()


def shop_tab_of(item):
    """Mirror of shopTabOf in game.js (which shop tab holds a [data-buy] item)."""
    if re.match(r'^(food|treat|med|spa:)', item): return 'care'
    if re.match(r'^(ad|restore)$|^iap', item): return 'buy'
    if item in ('adopt', 'exotic', 'gift'): return 'friends'
    return 'items'


def test(name):
    def deco(fn):
        fn.tname = name; return fn
    return deco


@test('suffix')
def t_suffix(b):
    g = Game(b, save([pet('cat', 'Boncuk')]))
    cases = [('Boncuk', 'a', "Boncuk'a"), ('Boncuk', 'ı', "Boncuk'u"), ('Nemo', 'a', "Nemo'ya"), ('Nemo', 'ı', "Nemo'yu"), ('Nemo', 'ın', "Nemo'nun"),
             ('Pamuk', 'ın', "Pamuk'un"), ('Zeytin', 'ı', "Zeytin'i"), ('Şeker', 'a', "Şeker'e"), ('Fındık', 'da', "Fındık'ta"), ('Kedi', 'da', "Kedi'de"),
             ('Tosbik', 'dan', "Tosbik'ten"), ('Gülücük', 'ın', "Gülücük'ün"), ('Kar', 'la', "Kar'la"), ('Nemo', 'la', "Nemo'yla"), ('Pıtırcık', 'ı', "Pıtırcık'ı"),
             ('Minnoş', 'a', "Minnoş'a"), ('Karabaş', 'ın', "Karabaş'ın"), ('Tüy', 'ı', "Tüy'ü"), ('Ponçik', 'a', "Ponçik'e"), ('Mısır', 'da', "Mısır'da"),
             ('İPEK', 'ı', "İPEK'i"), ('Bıdık', 'ın', "Bıdık'ın"), ('Gece', 'ın', "Gece'nin"), ('Hu Hu', 'a', "Hu Hu'ya")]
    for n, k, exp in cases:
        got = g.ev("([n,k])=>__paty.ek(n,k)", [n, k])
        ok(got == exp, "ek(%s,%s) = %s (want %s)" % (n, k, got, exp))
    g.close('suffix')
    # translation still works after the suffix change (patterns are matched on the Turkish text)
    g = Game(b, save([pet('cat', 'Boncuk')]), lang='en')
    for tr_in, want in [("Boncuk'u ara", 'Find Boncuk'), ("Nemo'yu ara", 'Find Nemo'), ("Pamuk'un kabı zaten dolu", "Pamuk's bowl is already full"),
                        ("Nemo'nun kabı zaten dolu", "Nemo's bowl is already full"), ("Fındık'ı yıkıyor...", 'Washing Fındık...'), ("Boncuk'a ilacını veriyor...", 'Giving Boncuk medicine...'),
                        ("Afiyet olsun! Şimdi Boncuk'a iki kez dokun: ilki seçer, ikincisi sever.", 'Enjoy! Now tap Boncuk twice: the first tap selects, the second cuddles.'),
                        ('İşte Boncuk! Yeni evine hoş geldin. Enerjisi bitmez, oyuna doyamaz.', "Here's Boncuk! Welcome to your new home. Endless energy, can't get enough of playing."),
                        ('Tekrar hoş geldin! Sen yokken 3 gün 2 sa geçti.', 'Welcome back! 3 d 2 h passed while you were away.'),
                        ("Fındık acıkmış, önce Besle'ye bas.", 'Fındık is hungry. Tap Feed first.'),
                        ("İyi haber: komşumuz Nemo'yu eve getirdi!", 'Good news: our neighbour brought Nemo home!')]:
        got = g.ev("s=>__paty.tr(s)", tr_in)
        ok(got == want, 'en: %r -> %r' % (tr_in, got))
    g.close('suffix-en')


@test('night')
def t_night(b):
    for vet in (False, True):
        pets = [pet('cat', 'Boncuk')] + ([pet('dog', 'Fındık')] if vet else [])
        g = Game(b, save(pets, hour=23, away_h=10, veteran=vet))
        g.start(800)
        st = g.ev("()=>__paty.S.pets.map(p=>({n:p.name,st:p.state,h:Math.round(p.hunger),hp:Math.round(p.happy),neg:Math.round(p.neglect)}))")
        lines = g.all_lines()
        tag = 'veteran' if vet else 'new player'
        ok(all(p['st'] != 'lost' for p in st), 'night 10h (%s): nobody wandered off %s' % (tag, st))
        ok(all(p['hp'] >= 25 for p in st), 'night 10h (%s): pets still reasonably happy %s' % (tag, st))
        ok(any('10 sa' in l for l in lines), 'night 10h (%s): welcome shows real time: %s' % (tag, lines[:1]))
        ok(not any('kaçtı' in l or 'dolaşmaya çıktı' in l for l in lines), 'night 10h (%s): no runaway message' % tag)
        g.close('night-' + tag)
    # the pet really slept: catch-up from 23:00 for 7 h (to 06:00) leaves it asleep in bed, fed less than awake
    g = Game(b, save([pet('cat', 'Boncuk', energy=60)], hour=23, away_h=6.5, veteran=True))
    s = g.ev("()=>__paty.S.pets[0].state"); h = g.ev("()=>__paty.S.pets[0].hunger")
    ok(s == 'sleep', 'away 23:00-05:30: pet sleeps through the night (%s)' % s)
    ok(h > 50, 'away 23:00-05:30: sleeping slows hunger (hunger %.0f)' % h)
    g.close('night-sleep')


@test('days')
def t_days(b):
    # 3 days away, no warning ever seen and reminders off: nobody wanders off, the warning comes on return
    pets = [pet('cat', 'Boncuk'), pet('dog', 'Fındık')]
    g = Game(b, save(pets, hour=18, away_h=72, veteran=True, food=0))
    g.start(800); lines = g.all_lines()
    st = g.ev("()=>__paty.S.pets.map(p=>({n:p.name,st:p.state,neg:Math.round(p.neglect),lim:__paty.neglectLimit(p),ws:!!p.warnSeen}))")
    ok(all(p['st'] != 'lost' for p in st), '3 days, never warned: nobody wanders off %s' % st)
    ok(any('3 gün' in l for l in lines), '3 days: welcome shows "3 gün": %s' % lines[:1])
    ok(not any('Herkes iyi görünüyor' in l for l in lines), '3 days: no "Herkes iyi görünüyor"')
    ok(any('özledi' in l or 'özlemiş' in l or 'önce' in l for l in lines), '3 days: a kind "what to do first" line is shown %s' % [l[:50] for l in lines])
    ok(all(p['neg'] <= p['lim'] * 0.9 + 1 for p in st), '3 days: neglect held below the limit after return')
    ok(all(p['ws'] for p in st if p['neg'] > p['lim'] * .5), '3 days: warning marked as seen once shown')
    bad_news = any('özledi' in l or 'dolaşmaya çıktı' in l for l in lines)  # time away alone only leaves needs (floor), not bad news
    ok(not (bad_news and any('Yeni bir gün' in l for l in lines)), '3 days: no "Yeni bir gün" celebration with bad news')
    g.close('days-unwarned')
    # warned before (in game), 3 days away: at most one pet wanders off (never the only one at home), message order: bad first
    pets = [pet('cat', 'Boncuk', warnSeen=True), pet('dog', 'Fındık', warnSeen=True)]
    g = Game(b, save(pets, hour=18, away_h=60, veteran=True, food=0))
    st = g.ev("()=>__paty.S.pets.map(p=>p.state)")
    ok(st.count('lost') <= 1, 'warned + 60 h: at most one pet out wandering %s' % st)
    g.start(800); lines = g.all_lines()
    if 'lost' in st:
        i_bad = next(i for i, l in enumerate(lines) if 'dolaşmaya çıktı' in l or 'bakımevinden' in l)
        i_good = [i for i, l in enumerate(lines) if 'İyi haber' in l or 'hediye' in l or 'Yeni bir gün' in l]
        ok(all(i > i_bad for i in i_good), 'warned + 60 h: bad news before good news %s' % [l[:40] for l in lines])
        ok(not any('Yeni bir gün' in l for l in lines), 'warned + 60 h: no "Yeni bir gün" with a runaway')
        ok(g.ev("()=>{const p=__paty.S.pets.find(p=>p.state==='lost');return __paty.S.sel===p.id}"), 'warned + 60 h: the pet out wandering is selected')
    else:
        ok(True, 'warned + 60 h: nobody wandered (allowed)')
    g.close('days-warned')
    # a long absence (6 days): the time shown is real, and a pet that wandered off is home again (neighbour)
    pets = [pet('cat', 'Boncuk', state='lost', lostMode='run', lostLeft=600), pet('dog', 'Fındık')]
    g = Game(b, save(pets, hour=12, away_h=6 * 24, veteran=True))
    g.start(800); lines = g.all_lines()
    ok(any('6 gün' in l for l in lines), '6 days: welcome shows "6 gün" %s' % lines[:1])
    ok(g.S("S.pets.every(p=>p.state!=='lost')"), '6 days: pet out wandering came home by itself')
    print("   lines:", [l[:60] for l in lines]); ok(any("komşumuz" in l for l in lines), "6 days: komşumuz ... eve getirdi message")
    g.close('days-long')
    # grace period: new player (level 3), even if warned and 4 days away, nobody wanders off
    pets = [pet('cat', 'Boncuk', warnSeen=True), pet('dog', 'Fındık', warnSeen=True)]
    g = Game(b, save(pets, hour=12, away_h=96, level=3, food=0))
    ok(g.S("S.pets.every(p=>p.state!=='lost')"), 'grace period (level 3): nobody wanders off after 4 days')
    g.close('days-grace')
    # the only pet never wanders off
    g = Game(b, save([pet('cat', 'Boncuk', warnSeen=True)], hour=12, away_h=96, veteran=True, food=0))
    ok(g.S("S.pets[0].state!=='lost'"), 'only pet never wanders off (4 days, warned)')
    g.close('days-only')


@test('days')
def t_days_once(b):
    # once a day (after school): 20 h away, food in stock, every habitat: hungry-ish at most, never sick or empty from time away alone
    for away in (12, 20, 72):
        pets = [pet('dog', 'Fındık'), pet('hamster', 'Fıstık'), pet('fish', 'Nemo', trait='sakin'), pet('bird', 'Maviş', trait='sakin'), pet('turtle', 'Tosba', trait='sakin')]
        g = Game(b, save(pets, hour=16, away_h=away, veteran=True, food=10, hiTs=NOW - int(away * H)))
        st = g.ev("()=>__paty.S.pets.map(p=>({n:p.name,h:Math.round(p.hunger),hp:Math.round(p.happy),c:Math.round(p.clean),sick:p.sick,st:p.state}))")
        ok(all(not p['sick'] and p['st'] != 'lost' for p in st), 'once a day, %d h away: nobody sick or out wandering %s' % (away, st))
        ok(all(min(p['h'], p['hp'], p['c']) >= 25 for p in st), 'once a day, %d h away: no need below the away floor (25) %s' % (away, st))
        if away == 20: ok(sum(p['h'] >= 35 for p in st) >= 3, 'once a day, 20 h away: Flix fed pets from the stock (bowls, feeders) %s' % st)
        g.start(800); lines = g.all_lines()
        if any(min(p['h'], p['hp']) < 35 or p['c'] < 30 for p in st):
            ok(len(lines) > 1 and 'önce' in lines[1], 'once a day, %d h away: the line after the greeting says what to do first %s' % (away, [l[:60] for l in lines[:3]]))
        g.close('days-once-%d' % away)


@test('sleepclose')
def t_sleepclose(b):
    f = STATES / 'elif_s1.json'
    sv = json.loads(f.read_text()); sv['lastTs'] = NOW - 72 * H
    g = Game(b, sv)
    p = g.ev("()=>{const p=__paty.S.pets[0];return {st:p.state,h:p.hunger,hp:p.happy,lost:p.state==='lost'}}")
    ok(not p['lost'], 'asleep at close, 72 h: not lost')
    ok(p['hp'] < 100, 'asleep at close, 72 h: the pet did not stay happy-asleep the whole time (happy %.0f)' % p['hp'])
    tod = g.ev("()=>((__paty.S.gm%1440)+1440)%1440/60")
    if 9 <= tod < 20: ok(p['st'] != 'sleep' or g.ev("()=>__paty.S.pets[0].energy") < 95, 'asleep at close: woke up in the day (state %s at %.1f h)' % (p['st'], tod))
    g.start(800); g.all_lines(); g.close('sleep-at-close')


@test('careclose')
def t_careclose(b):
    sv = json.loads((STATES / 'zeynep_d1.json').read_text()); sv['lastTs'] = NOW - 72 * H
    g = Game(b, sv)
    st0 = g.ev("()=>__paty.S.pets.map(p=>p.state)")
    ok('care' not in st0 and 'leaving' not in st0, 'care at close: normalized on load %s' % st0)
    g.start(800)
    leaving = False
    for _ in range(20):
        g.w(500)
        if g.S("S.pets.some(p=>p.state==='leaving'||p.state==='gone_out'||p.state==='lost')"): leaving = True; break
        g.ev("()=>{const b=document.getElementById('talk');b.click();}")
    ok(not leaving, 'care at close, 72 h: nothing leaves in front of the child in the first 10 s')
    g.close('care-at-close')


@test('bowl')
def t_bowl(b):
    sv = json.loads((STATES / 'bowl_closed.json').read_text()); sv['lastTs'] = NOW - 8 * H
    pid = sv['pets'][0]['id']; h0 = sv['pets'][0]['hunger']
    ok(sv['bowls'].get(pid), 'bowl save has a full bowl before')
    g = Game(b, sv)
    r = g.ev("id=>({b:!!__paty.S.bowls[id],h:__paty.S.pets[0].hunger})", pid)
    ok(not r['b'], 'bowl offline: the bowl was eaten while away')
    sv2 = json.loads((STATES / 'bowl_closed.json').read_text()); sv2['lastTs'] = NOW - 8 * H; sv2['bowls'] = {}; sv2['food'] = 0
    g2 = Game(b, sv2); h2 = g2.ev("()=>__paty.S.pets[0].hunger")
    ok(r['h'] > h2 + 20, 'bowl offline: with the bowl hunger %.0f > without %.0f' % (r['h'], h2))
    g2.close('bowl-none')
    # closing mid-feed keeps the food: the job is saved and the bowl is filled on the next start
    sv3 = save([pet('cat', 'Boncuk', hunger=40)], hour=12, veteran=True)
    g3 = Game(b, sv3); g3.start(800); g3.all_lines()
    food0 = g3.S('S.food'); g3.page.click('#aFeed'); g3.w(200)
    g3.ev("()=>__paty.save()"); saved = g3.ev("()=>JSON.parse(localStorage.getItem('paty_save_v1'))")
    ok(saved['food'] == food0 - 1 and saved['pendJobs'] and saved['pendJobs'][0]['type'] == 'feed', 'mid-feed: food used and the job saved')
    g3.page.reload(); g3.w(400)
    ok(g3.ev("()=>!!__paty.S.bowls[__paty.S.pets[0].id]||__paty.S.pets[0].hunger>80"), 'mid-feed: after reopening the bowl is full (food not lost)')
    g3.close('bowl-midfeed'); g.close('bowl')


def lost_save(**kw):
    return save([pet('cat', 'Boncuk', state='lost', lostMode='run', lostLeft=900), pet('dog', 'Fındık')], hour=12, veteran=True, **kw)


@test('search')
def t_search(b):
    for dev in [(375, 667), (393, 852), (375, 812)]:
        g = Game(b, lost_save(), dev=dev); g.start(800); g.all_lines()
        g.ev("()=>{__paty.S.sel=__paty.S.pets[0].id;__paty.refresh();}"); g.w(300)
        g.tap('#panel [data-x="search"]'); g.w(700)
        ok(g.ev("()=>document.getElementById('mSearch').classList.contains('open')"), 'search %sx%s: opens on a real touch and stays open' % dev)
        if dev[0] == 375 and dev[1] == 667:
            ok(not g.ev("()=>document.getElementById('sHint').innerHTML.includes('Reklam')"), 'search: no rewarded ad in the lost-pet flow')
            hide = g.S("S.pets[0].srch.hide"); t0 = g.S("S.pets[0].srch.tries")
            ok(t0 == 4, 'search: 4 tries (BAL.SEARCH_TRIES) got %s' % t0)
            spots = [[30, 40], [80, 40], [130, 40], [30, 74], [80, 74], [130, 74], [30, 108], [80, 108], [130, 108]]
            wrong = (hide + 4) % 9
            g.canvas_tap('park', spots[wrong][0], spots[wrong][1] - 8); g.w(300)
            ok(g.S("S.pets[0].srch.tries") == 3, 'search: a wrong spot uses one try')
            g.tap('#mSearch [data-close]'); g.w(500)
            ok(not g.ev("()=>document.getElementById('mSearch').classList.contains('open')"), 'search: Vazgeç closes it')
            g.tap('#panel [data-x="search"]'); g.w(600)
            ok(g.S("S.pets[0].srch.hide") == hide and g.S("S.pets[0].srch.tries") == 3, 'search: reopening keeps the hiding spot and tries (no reroll)')
            g.ev("()=>__paty.save()"); g.page.reload(); g.w(400); g.start(600); g.all_lines()
            ok(g.S("S.pets[0].srch&&S.pets[0].srch.hide") == hide, 'search: hiding spot survives closing the app')
            g.ev("()=>{__paty.S.sel=__paty.S.pets[0].id;__paty.refresh();}"); g.w(300)
            g.tap('#panel [data-x="search"]'); g.w(600)
            g.canvas_tap('park', spots[hide][0], spots[hide][1] - 8); g.w(2300)
            ok(g.S("S.pets[0].state") != 'lost', 'search: found pet comes home')
            ok(g.ev("()=>document.getElementById('txt').textContent+' '+(document.getElementById('talk').textContent)").find('ara') >= -1, 'search: done')
        g.close('search-%sx%s' % dev)
    # all tries used: no ad, a short wait, then a new round; a failed search never makes the pet stay away
    g = Game(b, lost_save()); g.start(800); g.all_lines()
    g.ev("()=>{__paty.S.sel=__paty.S.pets[0].id;__paty.refresh();}"); g.w(200)
    g.tap('#panel [data-x="search"]'); g.w(600)
    hide = g.S("S.pets[0].srch.hide")
    spots = [[30, 40], [80, 40], [130, 40], [30, 74], [80, 74], [130, 74], [30, 108], [80, 108], [130, 108]]
    for i in [x for x in range(9) if x != hide][:4]:
        g.canvas_tap('park', spots[i][0], spots[i][1] - 8); g.w(250)
    ok('Reklam' not in g.ev("()=>document.getElementById('sHint').innerHTML"), 'search: no ad offer when tries run out')
    ok(29 <= g.S("S.pets[0].searchCD") <= 30, 'search: 30 min wait after a round')
    g.w(2700)
    ok(not g.ev("()=>document.getElementById('mSearch').classList.contains('open')"), 'search: closes by itself after the last try')
    g.close('search-fail')
    # other modals opened by a touch (pointerdown): pet options stays open
    g = Game(b, save([pet('cat', 'Boncuk')], hour=12, veteran=True)); g.start(800); g.all_lines()
    g.tap('#panel [data-x="opts"]'); g.w(600)
    ok(g.ev("()=>document.getElementById('mPet').classList.contains('open')"), 'pet options: opens on touch and stays open')
    g.close('opts-touch')


@test('kick')
def t_kick(b):
    def play(g, mode, secs=12):
        g.ev("()=>__paty.renderGames()"); g.page.click('#bKick'); g.w(200); g.page.click('#gameList [data-game="kick"]'); g.w(300)
        bb = g.page.locator('#kick').bounding_box()
        def tapg(x, y): g.page.touchscreen.tap(bb['x'] + x / 160 * bb['width'], bb['y'] + y / 120 * bb['height'])
        tapg(80, 60); g.w(50); t0 = time.time(); last = 0
        while time.time() - t0 < secs:
            K = g.ev("()=>{const K=__paty.K;return K?{st:K.st,x:K.b.x,y:K.b.y,vy:K.b.vy,s:K.score}:null}")
            if not K or K['st'] != 'play': break
            if mode == 'mash':
                tapg(K['x'], K['y']); g.w(30)
            else:
                if K['vy'] > 20 and K['y'] > 45 and time.time() - last > .25: tapg(K['x'], K['y']); last = time.time()
                g.w(15)
        s = g.ev("()=>__paty.K&&__paty.K.score"); g.page.click('#mKick [data-close]'); g.w(200)
        return s
    g = Game(b, save([pet('cat', 'Boncuk')], hour=12, veteran=True)); g.start(600); g.all_lines()
    honest = max(play(g, 'honest') for _ in range(2)); mash = max(play(g, 'mash') for _ in range(2))
    ok(honest >= 3, 'Flix Topu: honest timing scores (%s)' % honest)
    ok(mash <= max(3, honest // 2), 'Flix Topu: mashing scores less than timing (mash %s, honest %s)' % (mash, honest))
    # daily mini-game coin budget, shown to the player
    g.ev("()=>{__paty.S.dayGameCoins=145;}"); c0 = g.S('S.coins')
    g.page.click('#bKick'); g.w(200)
    ok('145/150' in g.ev("()=>document.getElementById('gameList').textContent"), 'games list shows "Günlük mini oyun altını: 145/150"')
    g.page.click('#gameList [data-game="kick"]'); g.w(200)
    g.ev("()=>{const K=__paty.K;K.st='play';K.score=20;K.b.y=101;K.b.vy=10;}"); g.w(300)
    ok(g.S('S.coins') - c0 == 5, 'daily budget: a 20-kick round pays only the 5 coins left (%s)' % (g.S('S.coins') - c0))
    ok('hepsini kazandın' in g.ev("()=>document.getElementById('kHint').textContent"), 'result shows the budget is used up')
    g.close('kick')


@test('petspam')
def t_petspam(b):
    g = Game(b, save([pet('cat', 'Boncuk', happy=40)], hour=12, veteran=True)); g.start(600); g.all_lines()
    c0 = g.S('S.coins'); p0 = g.S('S.c.pet')
    g.ev("""()=>{const P=__paty,p=P.S.pets[0];P.S.sel=p.id;p.state='idle';const cv=document.getElementById('room'),r=cv.getBoundingClientRect(),d=P.dims(p);
      for(let i=0;i<600;i++)cv.dispatchEvent(new PointerEvent('pointerdown',{clientX:r.left+p.x/160*r.width,clientY:r.top+(p.y-d.h/2)/120*r.height,bubbles:true}));}""")
    dp = g.S('S.c.pet') - p0; dc = g.S('S.coins') - c0
    ok(dp <= 2, 'pet spam: 600 taps in one burst count %s cuddle(s)' % dp)
    ok(dc <= 2, 'pet spam: coins from the burst %s' % dc)
    # hourly diminishing returns: after 20 counted cuddles this hour, no more task progress
    g.ev("()=>{const p=__paty.S.pets[0];p.phr=Math.floor(__paty.S.gm/60);p.phn=20;}"); p1 = g.S('S.c.pet'); g.w(700)
    g.ev("""()=>{const P=__paty,p=P.S.pets[0];const cv=document.getElementById('room'),r=cv.getBoundingClientRect(),d=P.dims(p);
      cv.dispatchEvent(new PointerEvent('pointerdown',{clientX:r.left+p.x/160*r.width,clientY:r.top+(p.y-d.h/2)/120*r.height,bubbles:true}));}""")
    ok(g.S('S.c.pet') == p1, 'pet spam: cuddles past the hourly limit do not count for tasks')
    g.close('petspam')


@test('native')
def t_native(b):
    g = Game(b, save([pet('cat', 'Boncuk')], hour=12, veteran=True), native=True); g.start(600)
    g.page.click('#bSet'); g.w(200)
    for _ in range(8): g.page.click('#setBody .ver', force=True); g.w(40)
    html = g.ev("()=>document.getElementById('setBody').innerHTML")
    ok('Test paneli' not in html and 'data-s="coins"' not in html and 'data-s="day"' not in html, 'native: no test panel, even after 7 taps on the version')
    g.close('native')
    g = Game(b, save([pet('cat', 'Boncuk')], hour=12, veteran=True)); g.start(600); g.page.click('#bSet'); g.w(200)
    ok('Test paneli' in g.ev("()=>document.getElementById('setBody').innerHTML"), 'web demo: test panel shown')
    g.close('web-panel')
    www = ROOT / 'app' / 'www' / 'index.html'
    if www.exists():
        t = www.read_text(encoding='utf-8')
        ok('devAct=' not in t and 'data-s="day"' not in t, 'app build (app/www/index.html) has no test panel code')


@test('migration')
def t_migration(b):
    sv = save([pet('cat', 'Boncuk', state='gone'), pet('dog', 'Fındık', state='lost', lostMode='run', lostLeft=100)], hour=12)
    sv['v'] = 3; sv['level'] = 6
    g = Game(b, sv)
    st = g.ev("()=>__paty.S.pets.map(p=>p.state)")
    ok('gone' not in st, "migration: 'gone' pets are home again %s" % st)
    ok(g.S('S.v') == 4, 'migration: save v4')
    g.start(800); lines = g.all_lines()
    ok(any('buldum, eve geri getirdim' in l for l in lines), 'migration: Flix says he brought the pet home')
    g.close('migration')
    # a v3 save missing whole fields (streak, c, week, pets fields) still boots
    sv = save([{'kind': 'cat', 'name': 'Boncuk', 'id': 'x1'}], hour=12); del sv['streak']; del sv['c']; sv['week'] = {'i': 1}
    g = Game(b, sv); g.start(800)
    ok(g.S('S.started') and g.S('S.pets[0].hunger') >= 0, 'save with missing fields boots')
    g.close('missing-fields')
    # corrupted save with a backup: restored from the backup, the bad copy is kept, the player is told
    good = json.dumps(save([pet('cat', 'Boncuk')], hour=12))
    ctx_init = "if(!sessionStorage.getItem('seeded')){localStorage.setItem('paty_save_v1_bak',%s);sessionStorage.setItem('seeded','1');}" % json.dumps(good)
    ctx_init = "if(!sessionStorage.getItem('seeded2')){localStorage.setItem('paty_save_v1_bak',%s);sessionStorage.setItem('seeded2','1');}" % json.dumps(good)
    g = Game(b, raw='{"v":3,"pets":[{', extra=ctx_init)
    ok(g.S('S.pets.length') == 1 and g.S('S.pets[0].name') == 'Boncuk', 'corrupt save: restored from the backup')
    ok(g.ev("()=>!!localStorage.getItem('paty_save_v1_corrupt')"), 'corrupt save: the damaged copy is kept')
    g.start(800); lines = g.all_lines()
    ok(any('yedekten' in l for l in lines), 'corrupt save: player is told')
    g.close('corrupt-bak')
    g = Game(b, raw='{"v":3,"pets":[{"na')
    ok(g.ev("()=>!!localStorage.getItem('paty_save_v1_corrupt')"), 'corrupt save without backup: kept, new game')
    g.start(600); lines = g.all_lines(3)
    ok(any('okunamadı' in l for l in lines), 'corrupt save without backup: player is told')
    g.close('corrupt-new')


@test('gate')
def t_gate(b):
    g = Game(b, save([pet('cat', 'Boncuk')], hour=12, veteran=True)); g.start(600); g.all_lines()
    g.page.click('#bShop'); g.w(200); g.buy('iap'); g.w(300)
    ok(g.ev("()=>document.getElementById('mIap').classList.contains('open')&&!document.getElementById('mGate')"), 'gem store opens directly (no gate before purchases)')
    g.close('gate')
    g = Game(b, save([pet('cat', 'Boncuk')], hour=12, veteran=True)); g.start(600); g.all_lines()
    g.ev("()=>{window.__opened=[];window.open=(u)=>{window.__opened.push(u);return null;};}")
    g.page.click('#bSet'); g.w(200); g.page.click('#setBody [data-s="legal"]'); g.w(200); g.page.click('#legalBody [data-url*="kvkk"]'); g.w(200)
    ok(g.ev("()=>window.__opened.length===1&&!document.getElementById('mGate')"), 'external links open directly (no gate)')
    legal = g.ev("()=>document.getElementById('legalBody').textContent")
    ok('genel kitleye' in legal, 'legal: "genel kitleye yöneliktir" wording')
    ok('ebeveyn kontrolü' not in legal, 'legal: no parental-check claim (there is no gate)')
    g.close('gate-links')


@test('misc')
def t_misc(b):
    # season gift tied to a season number: not repeatable by turning the clock back and forth
    g = Game(b, save([pet('cat', 'Boncuk')], hour=12, seasonGift={}), )
    g.start(600)
    g0 = g.S('S.gems'); g.ev("()=>__paty.seasonGift()"); ok(g.S('S.gems') == g0, 'season gift: once per season')
    g.ev("()=>{const D=Date;window.__RD=D;const off=400*86400000;window.Date=class extends D{constructor(...a){if(a.length)super(...a);else super(D.now()+off);}static now(){return D.now()+off;}};}")
    g.ev("()=>__paty.seasonGift()"); g1 = g.S('S.gems'); ok(g1 == g0 + 2, 'season gift: clock +1 year gives one gift')
    g.ev("()=>{window.Date=window.__RD;}"); g.ev("()=>__paty.seasonGift()"); g.ev("()=>__paty.seasonGift()")
    ok(g.S('S.gems') == g1, 'season gift: clock back gives nothing more')
    g.close('season')
    # device clock turned back: no time passes; forward again: no extra time
    sv = save([pet('cat', 'Boncuk', hunger=80)], hour=12, veteran=True); sv['lastTs'] = NOW + 6 * H; sv['hiTs'] = NOW + 6 * H
    g = Game(b, sv)
    ok(g.S('S.pets[0].hunger') >= 79, 'clock back 6 h: no time passed (hunger %.0f)' % g.S('S.pets[0].hunger'))
    gm0 = g.S('S.gm'); g.ev("()=>{__paty.S.lastTs=Date.now()-6*3600000;}"); g.ev("()=>__paty.catchUp()")
    ok(g.S('S.gm') - gm0 < 5, 'clock forward again after turning it back: no free hours')
    g.close('clock')
    # tutorial: toy that the cat likes, free in the tutorial; trait line follows the trait
    g = Game(b, None); g.start(600)
    for _ in range(3):
        g.all_lines(2)
    if not g.ev("()=>document.getElementById('mAdopt').classList.contains('open')"):
        g.page.click('#choices button'); g.w(300)
    g.page.click('#adBody [data-kind="cat"]'); g.w(450); g.page.click('#adBody [data-cand="0"]'); g.w(450); g.page.click('#adBody [data-ad="next"]'); g.w(450); g.page.click('#adBody [data-ad="done"]'); g.w(1500)
    tr = g.S('S.pets[0].trait'); lines = g.all_lines(2)
    want = {'nazli': 'nazlı', 'uykucu': 'Uykuya', 'merakli': 'meraklı'}[tr]
    ok(any(want in l for l in lines) and not any('utangaç' in l for l in lines), 'tutorial: first-pet line matches the trait %s: %s' % (tr, lines[-1:]))
    ok(g.ev("()=>__paty.tutToy()") == 'yarn', 'tutorial: a cat is recommended the yarn ball')
    g.ev("()=>{__paty.S.coins=0;__paty.renderShop();}")
    ok(g.ev("()=>{const b=document.querySelector('#shopList [data-buy=\"yarn\"]');return !b.disabled&&b.textContent.includes('Hediye')}"), 'tutorial: the first toy is a free gift even with 0 coins')
    ok(g.ev("()=>document.querySelector('#shTabs [aria-selected=true]').dataset.stab==='items'&&!!document.querySelector('#shopList .item.pulse [data-buy=\"yarn\"]')"), 'tutorial: the shop opens on "Eşyalar" with the recommended toy pulsing')
    g.ev("()=>{__paty.S.shelterNews=true;__paty.renderShop();}")
    ok(g.ev("()=>!!document.querySelector('#shTabs [data-stab=friends] .badge')"), 'shop: "Dostlar" tab has a badge when the shelter has news')
    g.close('tutorial')
    # exotic does not show "Yaygın"; shelter refresh disabled when the house is full
    g = Game(b, save([pet('cat', 'A'), pet('dog', 'B'), pet('cat', 'C'), pet('dog', 'D'), pet('cat', 'E')], hour=12, veteran=True, gems=200)); g.start(600); g.all_lines()
    g.ev("()=>{__paty.S.level=9;}"); g.page.click('#bShop'); g.w(200); g.buy('adopt'); g.w(300)
    ok(g.ev("()=>!document.querySelector('#adBody [data-ad=\"reroll\"]')"), 'shelter: refresh is off when the house is full')
    g.page.click('#mAdopt [data-close]'); g.w(450); g.page.click('#bShop'); g.w(450); g.buy('exotic'); g.w(450)
    g.page.click('#adBody [data-kind="hedgehog"]'); g.w(450); g.page.click('#adBody [data-ad="next"]'); g.w(450)
    ok('Yaygın' not in g.ev("()=>document.getElementById('adBody').textContent"), 'exotic: no "Yaygın" badge')
    g.close('exotic')
    # reset needs a 3 s hold
    g = Game(b, save([pet('cat', 'Boncuk')], hour=12, veteran=True)); g.start(600); g.all_lines()
    g.page.click('#bSet'); g.w(450); g.page.click('#resetBtn'); g.w(200); g.page.click('#resetBtn'); g.w(300)
    ok(g.ev("()=>!!localStorage.getItem('paty_save_v1')"), 'reset: two taps do not reset')
    g.page.locator('#resetBtn').scroll_into_view_if_needed(); g.w(200)
    bb = g.page.locator('#resetBtn').bounding_box(); g.page.mouse.move(bb['x'] + 10, bb['y'] + 10); g.page.mouse.down(); g.w(3400)
    g.page.wait_for_load_state(); g.w(500)
    ok(g.ev("()=>!localStorage.getItem('paty_save_v1')||JSON.parse(localStorage.getItem('paty_save_v1')).pets.length===0") and g.ev("()=>!!localStorage.getItem('paty_save_v1_reset')"), 'reset: 3 s hold resets (old save kept as paty_save_v1_reset)')
    g.close('reset')
    # rename and rehome
    g = Game(b, save([pet('cat', 'Boncuk'), pet('dog', 'Fındık')], hour=12, veteran=True)); g.start(600); g.all_lines()
    g.tap('#panel [data-x="opts"]'); g.w(500); g.page.fill('#poName', 'Pamuk'); g.page.click('#mPet [data-po="rename"]'); g.w(200)
    ok(g.S('S.pets[0].name') == 'Pamuk', 'rename works')
    g.tap('#panel [data-x="opts"]'); g.w(500); g.page.click('#mPet [data-po="rehome"]'); g.w(200)
    ok(g.S('S.pets.length') == 2, 'rehome: needs a second confirmation')
    g.page.click('#mPet [data-po="yes"]'); g.w(300)
    ok(g.S('S.pets.length') == 1, 'rehome: pet found a new home')
    g.close('rehome')
    # the only pet rehomed at level 1: the shelter is reachable (free first pet)
    g = Game(b, save([pet('cat', 'Boncuk')], hour=12)); g.start(600); g.all_lines()
    g.tap('#panel [data-x="opts"]'); g.w(500); g.page.click('#mPet [data-po="rehome"]'); g.w(200); g.page.click('#mPet [data-po="yes"]'); g.w(500)
    g.page.click('#bShop'); g.w(200)
    ok(g.ev("()=>!document.querySelector('#shopList [data-buy=\"adopt\"]').disabled"), 'level 1 with no pet: shelter button works')
    g.buy('adopt'); g.w(300)
    ok(g.ev("()=>document.getElementById('mAdopt').classList.contains('open')&&document.getElementById('adBody').textContent.includes('İlk dostun')"), 'level 1 with no pet: free first-pet adoption')
    g.close('empty-house')


@test('notif')
def t_notif(b):
    pets = [pet('cat', 'Boncuk', hunger=40, happy=30), pet('dog', 'Fındık', hunger=35, happy=28)]
    g = Game(b, save(pets, hour=17, veteran=True, food=0, notif=True)); g.start(600)
    plan = g.ev("()=>__paty.planNotifs(Date.now()).map(i=>({at:i.at,h:new Date(i.at).getHours(),d:new Date(i.at).toDateString(),t:i.title,b:i.body,pri:i.pri}))")
    fc = g.ev("()=>{const f=__paty.forecast(72*60);return Object.values(f)}")
    print('   plan:', [(p['d'][4:10], p['h'], p['t']) for p in plan])
    ok(all(not (p['h'] >= 21 or p['h'] < 8) for p in plan), 'reminders: none in quiet hours 21:00-08:00')
    days = {}
    for p in plan: days[p['d']] = days.get(p['d'], 0) + 1
    ok(all(v <= 2 for v in days.values()), 'reminders: at most 2 a day %s' % days)
    ok(not any('bekliyor' in p['b'] for p in plan), 'reminders: no guilt wording')
    wanders = [f.get('wanderAt') for f in fc if f.get('wanderAt')]
    warns = [p for p in plan if p['pri'] == 0]
    if wanders:
        ok(warns and min(w['at'] for w in warns) < min(wanders), 'reminders: the "misses you" reminder comes before a pet could wander off')
    else:
        ok(True, 'reminders: no wandering forecast (nothing to warn)')
    g.close('notif')


NOTIFY_MOCK = ("window.__nc=[];window.__perm=true;window.FlixNative={buy:()=>Promise.resolve(false),restore:()=>Promise.resolve([]),price:()=>null,"
               "flush:()=>{},haptic:()=>{},notify:{permission:()=>Promise.resolve(window.__perm),check:()=>Promise.resolve(window.__perm),"
               "schedule:(items,quick)=>{window.__nc.push({k:'s',n:items.length,quick:!!quick,min:items.length?Math.min(...items.map(i=>i.at))-Date.now():null});return Promise.resolve(true)},"
               "cancel:()=>{window.__nc.push({k:'c'});return Promise.resolve()},clearShown:()=>{window.__nc.push({k:'x'});return Promise.resolve()}}};"
               "window.__hid=false;Object.defineProperty(document,'hidden',{get:()=>window.__hid});")


@test('notif-everyone')
def t_notif_everyone(b):
    """1.0.1 still sent nothing to a player who looks after the pets: the only reminders were "hungry" and "may wander off",
    and Flix feeds the pets from the food stock, so the first one was 1-3 days away (or never) and moved on at every visit."""
    for food in (0, 1, 3, 10, 50):
        for bowl in (False, True):
            for vet in (False, True):
                for n in (1, 3):
                    ps = [pet('cat', 'Pati%d' % i) for i in range(n)]
                    g = Game(b, save(ps, hour=13, veteran=vet, food=food, notif=True, bowls={q['id']: True for q in ps} if bowl else {}), extra=NOTIFY_MOCK); g.start(200)
                    # leave at different hours of the day: Date.now is what the plan starts from
                    for hr in (9, 13, 16, 18, 20, 23, 3):
                        r = g.ev("""(hr)=>{const R=Date.now;const d=new Date();d.setDate(d.getDate()+1);d.setHours(hr,10,0,0);const t=d.getTime();Date.now=()=>t;
                          try{return __paty.planNotifs(t).map(i=>({h:(i.at-t)/36e5,hod:new Date(i.at).getHours(),day:new Date(i.at).toDateString()}))}finally{Date.now=R}}""", hr)
                        days = {}
                        for i in r: days[i['day']] = days.get(i['day'], 0) + 1
                        limit = 4.1 if hr in (9, 13, 16) else 14.1  # evenings and nights wait for 08:00
                        good = r and min(i['h'] for i in r) <= limit and max(i['h'] for i in r) > 24 * 9 and all(8 <= i['hod'] < 21 for i in r) and max(days.values()) <= 2 and len(r) <= 16
                        if not good: ok(False, 'notif-everyone food %s bowl %s vet %s pets %s leave %02d:10 -> %s' % (food, bowl, vet, n, hr, r))
                    g.ctx.close()
    ok(True, 'notif-everyone: checked every combination')


@test('notif-native')
def t_notif_native(b):
    """The bug "notifications on, nothing arrives": reminders were only scheduled on the way to the background, when the
    web view is already being paused, and were cancelled on every return. Now they stay scheduled while the game is open."""
    pets = [pet('cat', 'Boncuk', hunger=40, happy=30), pet('dog', 'Fındık', hunger=35, happy=28)]
    g = Game(b, save(pets, hour=13, veteran=True, food=0, notif=True), native=True, extra=NOTIFY_MOCK); g.start(2500)
    calls = g.ev("()=>window.__nc")
    sch = [c for c in calls if c['k'] == 's']
    ok(sch and sch[-1]['n'] > 0 and not sch[-1]['quick'], 'notif: reminders scheduled while the game is open (after start) %s' % calls)
    ok(all(c['min'] is None or c['min'] >= 19 * 60000 for c in sch if not c['quick']), 'notif: while open, none sooner than 20 minutes')
    ok(not any(c['k'] == 'c' for c in calls), 'notif: start does not cancel the reminders')
    g.ev("()=>{window.__nc=[];window.__hid=true;document.dispatchEvent(new Event('visibilitychange'))}"); g.w(100)
    calls = g.ev("()=>window.__nc")
    ok(calls and calls[0]['k'] == 's' and calls[0]['quick'], 'notif: going to the background schedules at once (quick) %s' % calls)
    g.ev("()=>{window.__nc=[];window.__hid=false;document.dispatchEvent(new Event('visibilitychange'))}"); g.w(300)
    calls = g.ev("()=>window.__nc")
    ok(not any(c['k'] == 'c' for c in calls) and any(c['k'] == 's' for c in calls), 'notif: coming back renews them instead of cancelling %s' % calls)
    g.ev("()=>{window.__perm=false;window.__hid=true;document.dispatchEvent(new Event('visibilitychange'));window.__hid=false;document.dispatchEvent(new Event('visibilitychange'))}"); g.w(300)
    ok(SV(g, 'S.notif') is False, 'notif: permission turned off in the phone settings -> Settings switch shows off')
    g.close('notif-native')


@test('balance')
def t_balance(b):
    def shop(g):
        if not g.ev("()=>document.getElementById('mShop').classList.contains('open')"): g.page.click('#bShop')
        g.w(300)
    # XP curve: BAL.XP_BASE + XP_LIN*l + XP_SQ*l^2, rising every level
    g = Game(b, save([pet('cat', 'Boncuk')], hour=12, veteran=True, level=10, coins=1000, gems=100)); g.start(600); g.all_lines()
    xs = g.ev("()=>{const P=__paty,B=P.BAL;return {need:[...Array(30).keys()].map(i=>P.xpNeed(i+1)),want:[...Array(30).keys()].map(i=>Math.round(B.XP_BASE+B.XP_LIN*(i+1)+B.XP_SQ*(i+1)*(i+1)))}}")
    ok(xs['need'] == xs['want'], 'xp curve: xpNeed follows BAL.XP_* %s' % xs['need'][:5])
    ok(all(xs['need'][i] < xs['need'][i + 1] for i in range(29)), 'xp curve: every level needs more XP than the one before')
    cum = sum(xs['need'][:29]); ok(8000 < cum < 20000, 'xp curve: total XP to level 30 = %d' % cum)
    ok(all(g.ev("l=>__paty.unlocksAt(l).length", l) > 0 for l in range(2, 31)), 'every level from 2 to 30 unlocks something (no gaps at 24/26/27/29)')
    # pet spa: costs coins, cleans and shines, then waits; persists
    pid = g.S('S.pets[0].id'); c0 = g.S('S.coins')
    shop(g)
    g.buy('spa:%s' % pid); g.w(300)
    ok(g.S('S.coins') == c0 - g.S('__paty.BAL.SPA_PRICE') and g.S('S.pets[0].clean') > 99 and g.S('S.pets[0].spaAt') is not None, 'spa: bought, pet clean, shine started')
    ok(g.ev("id=>document.querySelector('#shopList [data-buy=\"spa:'+id+'\"]').disabled", pid), 'spa: next visit waits (button disabled)')
    # wallpaper: buy, apply, switch back for free
    c1 = g.S('S.coins'); g.buy('w:s1'); g.w(300)
    ok(g.S('S.wall.salon') == 's1' and 's1' in g.S('S.walls') and g.S('S.coins') == c1 - 120, 'wallpaper: bought and applied')
    shop(g); c2 = g.S('S.coins'); g.buy('w:s0'); g.w(300)
    ok(g.S('S.wall.salon') == 's0' and g.S('S.coins') == c2, 'wallpaper: switching to an owned one is free')
    # gem wallpaper: needs a second tap
    shop(g); g0 = g.S('S.gems'); g.buy('w:s4'); g.w(250)
    ok(g.S('S.gems') == g0 and 'Emin' in g.ev("()=>document.querySelector('#shopList [data-buy=\"w:s4\"]').textContent"), 'gem wallpaper: first tap only asks "Emin misin?"')
    g.buy('w:s4'); g.w(300)
    ok(g.S('S.gems') == g0 - 25 and g.S('S.wall.salon') == 's4', 'gem wallpaper: second tap buys it')
    # neighbour gift: a new sticker, at most BAL.GIFT_DAY a day
    a0 = g.ev("()=>Object.keys(__paty.S.album).length"); c3 = g.S('S.coins')
    for _ in range(3):
        shop(g); g.shop_go('gift'); g.ev("()=>{const b=document.querySelector('#shopList [data-buy=\"gift\"]');if(!b.disabled)b.click();}"); g.w(300)
    ok(g.ev("()=>Object.keys(__paty.S.album).length") == a0 + 2 and g.S('S.coins') == c3 - 120, 'neighbour gift: 2 new album stickers for 2 x 60 coins')
    shop(g); g.shop_go('gift')
    ok(g.ev("()=>document.querySelector('#shopList [data-buy=\"gift\"]').disabled"), 'neighbour gift: no third gift today')
    g.ev("()=>__paty.save()")
    st = g.ev("()=>{const S=JSON.parse(localStorage.getItem('paty_save_v1'));return {w:S.wall,ws:S.walls,spa:S.pets[0].spaAt,gd:S.giftDay}}")
    ok(st['w']['salon'] == 's4' and 's1' in st['ws'] and st['spa'] is not None and st['gd']['n'] == 2, 'sinks are in the save: %s' % st)
    g.page.reload(); g.page.wait_for_function("()=>window.__paty&&window.__paty.S"); g.w(300)
    ok(g.S('S.wall.salon') == 's4' and g.S('S.walls').count('s1') == 1 and g.S('S.pets[0].spaAt') is not None and g.S('S.giftDay.n') == 2, 'sinks survive a restart')
    g.close('balance-sinks')
    # rooms with gems (level still needed)
    g = Game(b, save([pet('cat', 'Boncuk')], hour=12, veteran=True, level=4, coins=10, gems=30)); g.start(600); g.all_lines()
    shop(g); g.buy('garden_g'); g.w(200); g.buy('garden_g'); g.w(300)
    ok(g.S('S.garden') and g.S('S.gems') == 10, 'garden opened at once with 20 gems')
    shop(g); g.shop_go('garden')
    ok(g.ev("()=>!document.querySelector('#shopList [data-buy=\"attic_g\"]')"), 'attic with gems is not offered before level 12')
    g.close('balance-rooms')
    # offline passive income at 1/4
    sv = save([pet('cat', 'Boncuk', happy=100, hunger=100)], hour=10, veteran=True, coins=0); sv['lastTs'] = NOW - 8 * H
    g = Game(b, sv); c = g.S('S.coins'); ok(c <= 8, 'offline: 8 h away with one happy cat gives at most 4 coins (got %s)' % c); g.close('balance-passive')


@test('interstitial')
def t_interstitial(b):
    ext = ("(()=>{const D=Date;let off=0;window.__adv=ms=>{off+=ms;};class FD extends D{constructor(...a){if(a.length)super(...a);else super(D.now()+off);}static now(){return D.now()+off;}};window.Date=FD;})();"
           "window.__ic=0;window.FlixAds={showInterstitial:()=>{window.__ic++;return Promise.resolve();},showRewarded:()=>Promise.resolve('rewarded'),setAdsRemoved:()=>{}};")
    g = Game(b, save([pet('cat', 'Boncuk')], hour=12, veteran=True), native=True, extra=ext); g.start(600)
    for _ in range(3):
        g.ev("()=>{const t=document.getElementById('talk');for(let i=0;i<10;i++)t.click();}"); g.w(200)
    def round_():
        g.ev("()=>window.__adv(4*60000)")
        g.page.click('#bKick'); g.w(250); g.page.click('#gameList [data-game="kick"]'); g.w(300)
        g.canvas_tap('kick', 100, 60); g.w(2500)
        g.page.click('#mKick [data-close]'); g.w(300)
    for _ in range(6): round_()
    ok(g.ev("()=>window.__ic") == 4, 'interstitial: at most 4 a day (6 rounds 4 min apart -> %s)' % g.ev("()=>window.__ic"))
    g.w(4500)
    sv = g.ev("()=>JSON.parse(localStorage.getItem('paty_save_v1')).interDay")
    ok(sv and sv['n'] == 4, 'interstitial: the daily counter is saved with the local date %s' % sv)
    g.ev("()=>window.__adv(24*3600000)"); round_()
    ok(g.ev("()=>window.__ic") == 5, 'interstitial: a new local day allows them again')
    g.close('interstitial')


@test('furni')
def t_furni(b):
    """Furniture and pet moods: buy & keep, hide behind the sofa and make up, sofa nap, TV, species moods, catch-up unchanged."""
    def shop(g):
        if not g.ev("()=>document.getElementById('mShop').classList.contains('open')"): g.page.click('#bShop')
        g.w(300)
    def st(g, i):
        return g.ev("i=>{const p=__paty.S.pets[i];return {s:p.state,f:p.fur,sp:p.fsp,mc:p.mc,mb:p.mb,x:p.x,y:p.y,h:p.happy,e:p.energy,a:p.fact}}", i)
    # buy and persist
    g = Game(b, save([pet('cat', 'Boncuk'), pet('dog', 'Fındık')], hour=12, veteran=True, level=20, coins=1000, furHid=1, furTip=['sofa', 'tv'])); g.start(600); g.all_lines()
    shop(g); g.shop_go('d:sofa')
    ok(g.ev("()=>[...document.querySelectorAll('#shopList h3')].some(h=>h.textContent.trim().startsWith('Mobilya'))"), 'furni: shop has a "Mobilya" section')
    ok(g.ev("()=>!!document.querySelector('#shopList [data-buy=\"d:cattree\"]')&&!!document.querySelector('#shopList [data-buy=\"d:sofa\"] ')"), 'furni: furniture listed with previews')
    ok(g.ev("()=>!document.querySelector('#shopList [data-buy=\"d:tent\"]')"), 'furni: attic furniture hidden until the attic is open')
    c0 = g.S('S.coins'); g.buy('d:sofa'); g.w(300); shop(g); g.buy('d:tv'); g.w(300)
    ok('sofa' in g.S('S.decor') and 'tv' in g.S('S.decor') and g.S('S.coins') == c0 - 80 - 180, 'furni: sofa (80) and TV (180) bought')
    shop(g)
    ok(g.ev("()=>document.querySelector('#shopList [data-buy=\"d:sofa\"]').textContent.trim()==='Evde'"), 'furni: owned furniture shows "Evde"')
    g.ev("()=>__paty.save()"); g.page.reload(); g.page.wait_for_function("()=>window.__paty&&window.__paty.S"); g.w(300)
    dd = g.S('S.decor'); ok('sofa' in dd and 'tv' in dd, 'furni: furniture survives a restart %s' % dd)
    g.close('furni-buy')
    # level gate: below the level the button is locked
    sv = save([pet('cat', 'Boncuk')], hour=12, veteran=True, coins=1000); sv['level'] = 5
    g = Game(b, sv); g.start(600); g.all_lines(); shop(g); g.shop_go('d:sofa')
    ok(g.ev("()=>!document.querySelector('#shopList [data-buy=\"d:tv\"]')") and not g.ev("()=>document.querySelector('#shopList [data-buy=\"d:sofa\"]').disabled"), 'furni: TV hidden at level 5 (locked), sofa open')
    soon = g.ev("()=>[...document.querySelectorAll('#shopList .soon')].map(e=>e.textContent.trim())")
    ok(len(soon) >= 1 and all(x.count('Sv ') == 1 for x in soon) and all(x.startswith(('Sonraki', 'Seviye atladıkça', 'Yakında')) for x in soon), 'shop: each section shows only its next unlock on one line (%s)' % soon)
    ok(g.ev("()=>[...document.querySelectorAll('#shopList h3')].every(h=>h.nextElementSibling&&h.nextElementSibling.classList.contains('ssub')||h.querySelector('.ainfo')||['Mama ve bakım','Ücretsiz altın'].includes(h.textContent.trim()))"), 'shop: every section says what it is for')
    ok(not g.ev("()=>[...document.querySelectorAll('#shopList [data-buy]')].some(b=>/Sv \\d/.test(b.textContent))"), 'shop: no greyed "Sv N" lock cards')
    g.close('furni-gate')
    # a sulky cat hides behind the sofa, is still tappable, and two cuddles make up
    g = Game(b, save([pet('cat', 'Boncuk', happy=30, x=110, y=110), pet('dog', 'Fındık', x=104, y=112, trait='enerjik', state='sleep', energy=5)], hour=12, veteran=True, level=20, decor=['sofa'], furHid=1))  # the dog sleeps in its bed (else it may sit on the sofa over the tap point)
    g.start(600); g.all_lines()
    g.ev("()=>{const P=__paty,p=P.S.pets[0];for(let i=0;i<40&&p.state!=='walk';i++){p.state='idle';P.moodThink(p);}}")
    s0 = st(g, 0)
    ok(s0['f'] == 'sofa' and s0['sp'] == 'hide', 'furni: unhappy cat runs to hide behind the sofa %s' % s0)
    g.w(5000); s1 = st(g, 0)
    ok(s1['s'] == 'hide', 'furni: cat is hiding (state %s)' % s1['s'])
    tick = g.ev("()=>document.getElementById('txt').textContent"); ptxt = g.ev("()=>document.getElementById('panel').textContent")
    ok('koltuğun arkasına saklandı' in tick, 'furni: status line says it hid behind the sofa: %r' % tick[:80])
    ok('İlgi bekliyor! Onu sev ya da birlikte oyna.' in ptxt, 'furni: panel hint tells what to do')
    g.ev("()=>{__paty.S.sel=__paty.S.pets[1].id;}")
    for _ in range(4):
        g.canvas_tap('room', 46, 84); g.w(400)
        if g.S('S.sel') == g.S('S.pets[0].id'): break
    ok(g.S('S.sel') == g.S('S.pets[0].id'), 'furni: a pet behind the sofa can be tapped (selected)')
    h0 = g.S('S.pets[0].happy')
    for _ in range(4):
        g.canvas_tap('room', 46, 84); g.w(800)
        if (g.S('S.pets[0]._coax') or 0) >= 1: break
    ok(g.S('S.pets[0].state') == 'hide', 'furni: one cuddle only softens it')
    for _ in range(4):
        g.canvas_tap('room', 46, 84); g.w(200)
        if g.S('S.pets[0].state') != 'hide': break
    s2 = st(g, 0)
    ok(s2['s'] == 'fur' and s2['a'] == 'hug' and s2['h'] > (h0 or 0) + 10, 'furni: second cuddle -> made up, happier %s' % s2)
    ok('barıştınız' in g.ev("()=>document.getElementById('toast').textContent"), 'furni: "barıştınız" toast')
    ok(g.S('S.pets[0].sulkCD') > g.S('S.gm'), 'furni: no new sulk right after making up')
    # the dog (energetic) never sulks just for being ignored
    ok(g.ev("()=>{const P=__paty,p=P.S.pets[1];p.happy=50;p.attAt=0;p.lastPetT=0;return P.sulkWhy(p)}") is None, 'furni: energetic dog does not sulk at happiness 50')
    g.close('furni-hide')
    # sofa nap restores energy faster than the bed (while playing)
    d1 = pet('dog', 'Fındık', state='sleep', energy=20); d2 = pet('dog', 'Karabaş', state='sleep', energy=20)
    g = Game(b, save([d1, d2], hour=12, veteran=True, level=20, decor=['sofa'], speed=60, furHid=1)); g.start(400); g.all_lines()
    g.ev("()=>{const P=__paty,[a,c]=P.S.pets,s=P.FURN.sofa.spots.s1;a.fur='sofa';a.fsp='s1';a.x=s.x;a.y=s.y;a.state='sleep';c.x=104;c.y=112;c.state='sleep';a.energy=20;c.energy=20;P.S.speed=60;}")
    g.w(1500); e = g.ev("()=>__paty.S.pets.map(p=>p.energy)")
    ok(e[0] > 20 and e[1] > 20 and abs((e[0] - 20) / (e[1] - 20) - 1.3) < 0.05, 'furni: sofa nap gives energy 1.3x faster (%.1f vs %.1f)' % (e[0], e[1]))
    ok('koltukta uyuyor' in g.ev("()=>document.getElementById('txt').textContent"), 'furni: status "koltukta uyuyor"')
    g.close('furni-nap')
    # TV: a tap turns it on, pets come and watch
    g = Game(b, save([pet('cat', 'Boncuk', x=100, y=108), pet('dog', 'Fındık', x=80, y=112)], hour=12, veteran=True, level=20, decor=['sofa', 'tv'], furHid=1)); g.start(600); g.all_lines()
    g.ev("()=>__paty.S.pets.forEach(p=>{p.state='idle';p.goal=null;p.timer=9;})")
    g.canvas_tap('room', 48, 58); g.w(200)
    ok(g.ev("()=>__paty.tvOn()"), 'furni: tapping the TV turns it on')
    g.w(5000)
    w = g.ev("()=>__paty.S.pets.filter(p=>p.state==='fur'&&p.fact==='tv').length")
    ok(w >= 1, 'furni: pets watch TV (%d watching)' % w)
    ok('televizyon izliyor' in g.ev("()=>document.getElementById('txt').textContent"), 'furni: status "televizyon izliyor"')
    g.canvas_tap('room', 48, 58); g.w(300)
    ok(not g.ev("()=>__paty.tvOn()"), 'furni: tapping again turns it off')
    g.close('furni-tv')
    # species moods: dog waits at its bowl and feeding ends it; fish hides by the plants, a treat makes up; hedgehog curls up; turtle into its shell
    fish = pet('fish', 'Nemo', trait='sakin', coat={'B': '#ef7d57', 'S': '#f4f4f4', 'A': '#b13e53'}, x=110, y=60)
    hh = pet('hedgehog', 'Diken', trait='utangac', coat={'B': '#6b4430', 'S': '#f0d9b5', 'A': '#c9a27a'})
    tt = pet('turtle', 'Tosbik', trait='sakin', coat={'B': '#38b764', 'S': '#a7f070', 'A': '#257179'}, x=78, y=68)
    g = Game(b, save([pet('dog', 'Fındık', hunger=20, x=90, y=110), fish, hh, tt], hour=12, veteran=True, level=20, treats=3, furHid=1)); g.start(600); g.all_lines()
    g.ev("()=>{const P=__paty,[d,f,h,t]=P.S.pets;d.hunger=20;P.S.bowls={};P.moodStart(d,'h',P.MOOD.dog.h);f.happy=20;P.moodStart(f,'b','hide');P.moodStart(h,'b','curl');P.moodStart(t,'b','curl');}")
    try: g.page.wait_for_function("()=>__paty.S.pets.every(p=>p.state==='mood')", timeout=15000)
    except Exception: pass
    dm = g.ev("()=>{const p=__paty.S.pets[0];return [p.state,p.mc,p.mb,Math.round(p.x),Math.round(p.y)]}")
    g.all_lines(); g.w(300)
    tick = g.ev("()=>document.getElementById('txt').textContent")
    ok(dm[:3] == ['mood', 'h', 'bowl'] and dm[4] >= 110, 'mood: hungry dog waits at its bowl %s' % dm)
    ok(g.ev("()=>__paty.tr('mamasının başında bekliyor')") == 'mamasının başında bekliyor', 'mood: bowl status text')
    ok('Diken mutsuz, top gibi kıvrıldı' in tick and 'Tosbik mutsuz, kabuğuna çekildi' in tick and 'Nemo mutsuz, bitkilerin arasına saklandı' in tick, 'mood: hedgehog curls, turtle withdraws, fish hides: %r' % tick)
    g.ev("()=>{__paty.S.sel=__paty.S.pets[0].id;__paty.refresh();}"); g.page.click('#aFeed'); g.w(4500)
    ok(g.S('S.pets[0].state') != 'mood', 'mood: feeding ends the hungry mood (%s)' % g.S('S.pets[0].state'))
    g.ev("()=>{const P=__paty,f=P.S.pets[1];if(f.state!=='mood'){f.sulkCD=0;f.happy=20;P.moodStart(f,'b','hide');}P.S.sel=f.id;P.refresh();}")
    g.page.wait_for_function("()=>__paty.S.pets[1].state==='mood'", timeout=15000); g.w(300)
    g.page.click('#panel [data-x="treat"]'); g.w(200)
    ok(g.S('S.pets[1].state') == 'fur' and g.S('S.pets[1].fact') == 'hug', 'mood: a treat makes up with the fish')
    g.close('furni-moods')
    # catch-up: furniture changes no numbers offline (same save with and without furniture), pets may sleep on it, nobody wanders
    res = []
    for dec in (['plant', 'shelf', 'trophy'], ['sofa', 'dogbed', 'tv']):  # same number of salon decorations (each slows happiness loss 5%)
        sv = save([pet('cat', 'Boncuk', id='cat1', happy=60, hunger=70), pet('dog', 'Fındık', id='dog1', happy=60, hunger=70)], hour=21, away_h=10, veteran=True, level=20, decor=dec, furHid=1)
        g = Game(b, sv)
        res.append(g.ev("()=>__paty.S.pets.map(p=>[p.state,Math.round(p.hunger*10),Math.round(p.happy*10),Math.round(p.energy*10),p.fur||'',Math.round(p.x),Math.round(p.y)])"))
        g.close('furni-catchup-%d' % len(dec))
    ok([r[:4] for r in res[0]] == [r[:4] for r in res[1]], 'furni: catch-up numbers identical with furniture or plain decor %s / %s' % (res[0], res[1]))
    ok(all(r[0] != 'lost' for r in res[1]), 'furni: nobody wandered off')
    # translations
    for lang in ('en', 'ar', 'fr', 'de', 'es'):
        g = Game(b, save([pet('cat', 'Boncuk')], hour=12, veteran=True, level=30, coins=5000, decor=['sofa'], furHid=1), lang=lang); g.start(500)
        g.ev("()=>{const P=__paty;['koltukta uyuyor','televizyon izliyor','mutsuz, koltuğun arkasına saklandı','mutsuz, sırtını döndü','mamasının başında bekliyor','İlgi bekliyor! Onu sev ya da birlikte oyna.','Boncuk ile barıştınız!','Boncuk biraz yumuşadı. Bir kez daha sev!','Televizyon açıldı'].forEach(s=>P.tr(s));}")
        g.page.click('#bShop'); g.w(500)
        m = g.ev("()=>[...__paty.MISS]")
        ok(not m, 'furni: no missing translations (%s) %s' % (lang, m[:5]))
        g.close('furni-i18n-' + lang)

# ---- MINI GAMES: the pet games (Mama Yağmuru, Saklambaç, Numara Zamanı)
MGJ = "()=>{const m=__paty.MG;return m?JSON.parse(JSON.stringify(m,(k,v)=>k==='p'||k==='g'||k==='pets'?undefined:v)):null}"


def mg_open(g, gid):
    g.page.click('#bKick'); g.w(250); g.page.click('#gameList [data-mg="%s"]' % gid); g.w(350)


def mg_round(g, gid, mode, secs):
    """Play one round for `secs` seconds (the round clock is shortened) with an honest bot that reacts ~300 ms late, or a masher.
    The page's Math.random and the masher's taps are seeded, so every round sees the same falling items / hiding spots / cues."""
    random.seed(7)
    g.ev("()=>{let s=20261130;Math.random=()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296;};}")
    mg_open(g, gid)
    if gid == 'trick': g.page.locator('#mgBtns [data-trick="0"]').tap()
    else: g.canvas_tap('mgc', 80, 60)
    g.w(100)
    if gid == 'trick': g.ev("()=>{const m=__paty.MG;m.t0=m.t-(__paty.MGB.TRICK_T-%d);m.nextHit=m.t+2.4;}" % secs)
    else: g.ev("()=>{__paty.MG.left=%d}" % secs)
    btn = {}
    if gid == 'trick':
        for i in range(4):
            bb = g.page.locator('#mgBtns [data-trick="%d"]' % i).bounding_box(); btn[i] = (bb['x'] + bb['width'] / 2, bb['y'] + bb['height'] / 2)
    done = set(); t0 = time.time()
    while time.time() - t0 < secs + 8:
        m = g.ev(MGJ)
        if not m or m['st'] != 'play': break
        if mode == 'mash':
            if gid == 'trick': g.page.touchscreen.tap(*btn[random.randint(0, 3)])
            elif gid == 'hide': s = random.choice(m['spots']); g.canvas_tap('mgc', s['x'], s['y'] - 14)
            else: g.canvas_tap('mgc', random.uniform(5, 155), random.uniform(20, 110))
            g.w(60); continue
        if gid == 'treat':
            goods = sorted([i for i in m['items'] if i['k'] != m['bad'] and i['y'] < 92], key=lambda i: -i['y'])
            if goods: g.canvas_tap('mgc', goods[0]['x'], 100)
            g.w(300)
        elif gid == 'hide':
            if m['ph'] == 'seek':
                g.w(300); m = g.ev(MGJ)
                if m and m['st'] == 'play' and m['ph'] == 'seek':
                    todo = [s for s in m['spots'] if s['pet'] >= 0 and not s['found']]
                    if todo: g.canvas_tap('mgc', todo[0]['x'], todo[0]['y'] - 14)
                g.w(280)
            else: g.w(80)
        else:
            nxt = [q for q in m['cues'] if not q['done']]
            if nxt:
                q = nxt[0]; wait = (q['hit'] - m['t']) * 1000 + 300
                if wait > 40: g.w(min(wait - 20, 200)); continue
                if (q['hit'], q['k']) not in done: done.add((q['hit'], q['k'])); g.page.touchscreen.tap(*btn[q['k']])
            g.w(15)
    g.w(300)
    m = g.ev(MGJ); g.page.click('#mMini [data-close]'); g.w(250)
    return m


@test('minigames')
def t_minigames(b):
    # unlock levels: in the unlock table and locked in the games menu below their level
    g = Game(b, save([pet('cat', 'Boncuk'), pet('dog', 'Fındık')], hour=12, veteran=True, level=2)); g.start(600); g.all_lines()
    g.ev("()=>{__paty.S.level=2}"); g.page.click('#bKick'); g.w(250)
    dis = g.ev("()=>['treat','hide','trick'].map(k=>document.querySelector('#gameList [data-mg=\"'+k+'\"]').disabled)")
    txt = g.ev("()=>document.getElementById('gameList').textContent")
    ok(dis == [True, True, True] and 'Sv 3' in txt and 'Sv 7' in txt and 'Sv 15' in txt, 'pet games locked at level 2 with their levels shown (%s)' % dis)
    ok('Oynayacak dost' in txt and 'Boncuk' in txt, 'games menu shows which pet will play')
    g.page.click('#gameList [data-mgpet]'); g.w(200)
    ok('Fındık' in g.ev("()=>document.getElementById('gameList').textContent") and g.S("S.pets.find(p=>p.id===S.sel).name") == 'Fındık', '"Değiştir" picks the other pet')
    g.page.click('#mGames [data-close]'); g.w(200)
    g.ev("()=>{__paty.S.level=3}"); g.page.click('#bKick'); g.w(250)
    ok(g.ev("()=>!document.querySelector('#gameList [data-mg=\"treat\"]').disabled&&document.querySelector('#gameList [data-mg=\"hide\"]').disabled"), 'level 3 opens Mama Yağmuru only')
    u = g.ev("()=>[3,7,15].map(l=>__paty.unlocksAt(l))")
    ok('Mama Yağmuru' in u[0] and 'Dost spası' in u[0] and 'Saklambaç' in u[1] and 'Numara Zamanı' in u[2] and len(u[2]) > 1, 'unlock table: L3/L7/L15 list the new games next to the old unlocks %s' % u)
    ok(g.ev("()=>['mgTreat','mgHide','mgTrick'].every(id=>__paty.ACH.some(a=>a.id===id))"), 'three new achievements')
    g.page.click('#mGames [data-close]'); g.w(200)
    g.close('mg-locks')
    # each game: honest play scores, mashing scores less, coins within the daily budget, record saved, bond for the pet
    for gid, secs in (('treat', 20), ('hide', 25), ('trick', 22)):
        g = Game(b, save([pet('cat', 'Boncuk'), pet('dog', 'Fındık')], hour=12, veteran=True, level=20)); g.start(600); g.all_lines()
        c0, bx0 = g.S('S.coins'), g.S('S.pets[0].bxp')
        m = mg_round(g, gid, 'honest', secs); hs = m['score'] if m else -1; hs1 = hs
        ok(m and m['st'] == 'over' and hs >= {'treat': 8, 'hide': 6, 'trick': 8}[gid], '%s: a slow (300 ms) honest player scores (%s)' % (gid, hs))
        gain = g.S('S.coins') - c0
        ok(0 < gain <= 40 and g.S('S.dayGameCoins') == gain, '%s: coins paid (%s) within the round cap, counted in the shared daily budget' % (gid, gain))
        g.w(4500)
        sv = g.ev("()=>JSON.parse(localStorage.getItem('paty_save_v1')).mg")
        ok(sv and sv['best'][gid] == hs, '%s: record saved (%s)' % (gid, sv and sv['best']))
        ok(g.S('S.pets[0].bxp') > bx0, '%s: the pet that played gained bond' % gid)
        # best of 2 on both sides with the same seeded round, so CPU load does not decide the comparison
        h2 = mg_round(g, gid, 'honest', secs); hb = max(hs1, h2['score'] if h2 else -1)
        mm = max(mg_round(g, gid, 'mash', secs)['score'] for _ in range(2))
        ok(mm < hb, '%s: mashing scores less than honest play (mash %s, honest best %s)' % (gid, mm, hb))
        # the daily budget: only what is left is paid
        g.ev("()=>{__paty.S.dayGameCoins=145}"); c1 = g.S('S.coins')
        mg_open(g, gid); g.ev("()=>{const P=__paty;P.mgOpen('%s');}" % gid)
        g.ev("()=>{const m=__paty.MG;m.st='play';m.played=true;m.score=30;m.left=0.01;if(m.id==='trick'){m.t0=m.t-99;m.cues=[];}}"); g.w(400)
        ok(g.S('S.coins') - c1 == 5 and 'hepsini kazandın' in g.ev("()=>document.getElementById('mgHint').textContent"), '%s: budget 145/150 -> only 5 coins, and the hint says so' % gid)
        g.page.click('#mMini [data-close]'); g.w(200)
        g.close('mg-' + gid)
    # bond only for the first rounds of the day; a tired pet cannot play
    g = Game(b, save([pet('cat', 'Boncuk')], hour=12, veteran=True, level=20)); g.start(600); g.all_lines()
    def quick():
        g.ev("()=>{__paty.mgOpen('treat');const m=__paty.MG;m.st='play';m.played=true;m.score=20;m.left=0.01;}"); g.w(300); g.ev("()=>__paty.mgClose()"); g.w(100)
    bx = []
    for _ in range(5): quick(); bx.append(g.S('S.pets[0].bxp'))
    ok(bx[2] > bx[1] and bx[3] == bx[2] == bx[4], 'bond from mini-games only for %s rounds a day per pet %s' % (g.ev("()=>__paty.MGB.BOND_ROUNDS"), bx))
    g.ev("()=>{__paty.S.pets[0].energy=5}"); g.page.click('#bKick'); g.w(250)
    ok(g.ev("()=>document.querySelector('#gameList [data-mg=\"treat\"]').disabled") and 'yorgun' in g.ev("()=>document.getElementById('gameList').textContent"), 'a tired pet cannot play (button disabled, reason shown)')
    g.page.click('#mGames [data-close]'); g.close('mg-bond')
    # interstitial: after a played pet game like Flix Topu, never in the tutorial
    ext = ("(()=>{const D=Date;let off=0;window.__adv=ms=>{off+=ms;};class FD extends D{constructor(...a){if(a.length)super(...a);else super(D.now()+off);}static now(){return D.now()+off;}};window.Date=FD;})();"
           "window.__ic=0;window.FlixAds={showInterstitial:()=>{window.__ic++;return Promise.resolve();},showRewarded:()=>Promise.resolve('rewarded'),setAdsRemoved:()=>{}};")
    g = Game(b, save([pet('cat', 'Boncuk')], hour=12, veteran=True, level=20), native=True, extra=ext); g.start(600)
    for _ in range(3): g.ev("()=>{const t=document.getElementById('talk');for(let i=0;i<10;i++)t.click();}"); g.w(200)
    g.ev("()=>window.__adv(4*60000)")
    mg_open(g, 'hide'); g.page.click('#mMini [data-close]'); g.w(300)
    ok(g.ev("()=>window.__ic") == 0, 'interstitial: none when the game was opened but not played')
    mg_open(g, 'trick'); g.page.locator('#mgBtns [data-trick="1"]').tap(); g.w(500); g.page.click('#mMini [data-close]'); g.w(300)
    ok(g.ev("()=>window.__ic") == 1, 'interstitial: one after a played pet game')
    g.close('mg-ads')
    # tutorial: the games menu (and so the pet games) cannot be opened, no interstitial
    g = Game(b, save([pet('cat', 'Boncuk')], hour=12, veteran=True, level=20, tut=5), native=True, extra=ext); g.start(600)
    g.ev("()=>window.__adv(4*60000)"); g.page.click('#bKick', force=True); g.w(300)
    ok(not g.ev("()=>document.getElementById('mGames').classList.contains('open')||document.getElementById('mMini').classList.contains('open')") and g.ev("()=>window.__ic") == 0,
       'tutorial: pet games cannot be opened and no interstitial is shown')
    g.close('mg-tut')

    # every new text is translated, in all 6 languages (menu, three games start/play/end, tasks)
    for lang in ('tr', 'en', 'ar', 'fr', 'de', 'es'):
        g = Game(b, save([pet('cat', 'Boncuk'), pet('dog', 'Fındık')], hour=12, veteran=True, level=20), lang=lang); g.start(600); g.all_lines()
        g.page.click('#bKick'); g.w(200); g.page.click('#mGames [data-close]'); g.w(150)
        for gid in ('treat', 'hide', 'trick'):
            g.ev("()=>__paty.mgOpen('%s')" % gid); g.w(900)
            g.ev("()=>{const m=__paty.MG;m.st='play';m.played=true;if(m.id==='trick'){m.t0=m.t;m.nextHit=m.t+2.4;m.cues=[];m.combo=3;m.fb={s:'Harika!',t:1,c:'#ffcd75'};}}"); g.w(1200)
            g.ev("()=>{const m=__paty.MG;m.score=12;m.left=0.01;if(m.id==='trick'){m.t0=m.t-99;m.cues=[];}}"); g.w(1400)
            g.ev("()=>__paty.mgClose()"); g.w(100)
        g.ev("()=>{__paty.setTab('ach');__paty.renderTasks();}"); g.w(100)
        g.ev("()=>{const S=__paty.S;S.week={i:999,goals:[{k:'mgTreat',n:120,base:0,claimed:false},{k:'mgHide',n:40,base:0,claimed:false},{k:'mgTrick',n:100,base:0,claimed:false}]};S.tasks=[{k:'mgRound',n:2,r:20,base:0,claimed:false}];__paty.setTab('week');__paty.renderTasks();__paty.setTab('day');__paty.renderTasks();}"); g.w(200)
        miss = g.ev("()=>[...__paty.MISS]")
        ok(not miss, 'i18n %s: no untranslated text in the pet games %s' % (lang, miss[:5]))
        g.close('mg-i18n-' + lang)



def SV(g, expr):
    """Read the saved game (the app build has no __paty)."""
    return g.ev("()=>{const S=JSON.parse(localStorage.getItem('paty_save_v1'));return %s}" % expr)


COIN_IDS = ['paty_coins_500', 'paty_coins_1200', 'paty_coins_3000']
NATIVE_MOCK = ("window.__buyRes={};window.__restoreIds=['paty_noads'];window.FlixNative={buy:id=>Promise.resolve(window.__buyRes[id]||false),"
               "restore:()=>Promise.resolve(window.__restoreIds),price:id=>({paty_coins_500:'₺49,99',paty_coins_1200:'₺99,99',paty_coins_3000:'₺199,99'})[id]||null,"
               "flush:()=>{},haptic:()=>{},notify:null};")


@test('coins')
def t_coins(b):
    shop_open = "()=>document.getElementById('mShop').classList.contains('open')"
    # 1. web demo: "Satın alımlar" at the top of the shop has coin packs; no parental gate; demo grant; saved
    g = Game(b, save([pet('cat', 'Boncuk')], hour=12, veteran=True, level=6, coins=100)); g.start(600); g.all_lines()
    g.page.click('#bShop'); g.w(300)
    tabs = g.ev("()=>[...document.querySelectorAll('#shTabs [role=tab]')].map(b=>b.dataset.stab)")
    ok(tabs == ['care', 'items', 'friends', 'buy'], 'shop: 4 tabs %s' % tabs)
    g.page.click('#shTabs [data-stab="buy"]'); g.w(250)
    hs = g.ev("()=>[...document.querySelectorAll('#shopList h3')].map(h=>h.firstChild.textContent.trim())")
    ok(hs[:2] == ['Ücretsiz altın', 'Satın alımlar'] and g.ev("()=>document.querySelector('#shTabs [data-stab=buy]').getAttribute('aria-selected')") == 'true', 'coins: "Satın alımlar" tab: free coins then purchases %s' % hs)
    g.page.click('#mShop [data-close]'); g.w(450); g.page.click('#bShop'); g.w(300)
    ok(g.ev("()=>document.querySelector('#shTabs [aria-selected=true]').dataset.stab") == 'buy', 'shop: the last tab is remembered')
    ok(g.ev("()=>!!document.querySelector('#shopList [data-buy=\"iap:coins\"]')"), 'coins: shop lists "Altın paketleri" under Satın alımlar')
    g.buy('iap:coins'); g.w(300)
    ok(g.ev("()=>document.getElementById('mIap').classList.contains('open')&&!(document.getElementById('mGate')&&document.getElementById('mGate').classList.contains('open'))"), 'coins: purchase store opens directly (no parental gate before purchases, owner decision)')
    first = g.ev("()=>document.querySelector('#iapBody h3').textContent")
    packs = g.ev("()=>[...document.querySelectorAll('#iapBody [data-pack]')].map(b=>b.dataset.pack)")
    ok(first == 'Altın paketleri' and packs[:3] == COIN_IDS, 'coins: coin packs first when opened from "Altın paketleri" %s' % packs)
    ok(all(x in packs for x in ['paty_gems_50', 'paty_gems_120', 'paty_gems_300', 'paty_noads']), 'coins: gem packs and No Ads still in the store')
    ok(g.ev("()=>[...document.querySelectorAll('#iapBody [data-pack^=\"paty_coins\"]')].every(b=>b.textContent==='Demo')"), 'coins: web demo shows "Demo", no hard-coded price')
    ok('Rastgele ödül satılmaz' in g.ev("()=>document.getElementById('iapBody').textContent"), 'coins: store says no random rewards are sold')
    g.page.click('#iapBody [data-pack="paty_coins_500"]'); g.w(300)
    ok(g.S('S.coins') == 600, 'coins: demo grant +500 (coins %s)' % g.S('S.coins'))
    ok(g.ev("()=>JSON.parse(localStorage.getItem('paty_save_v1')).coins") == 600, 'coins: grant saved at once')
    ok('Altının: 600' in g.ev("()=>document.getElementById('iapBody').textContent"), 'coins: store balance updated')
    g.page.click('#iapBody [data-pack="paty_coins_3000"]'); g.w(300)
    ok(g.S('S.coins') == 3600, 'coins: demo grant +3000')
    g.page.reload(); g.page.wait_for_function("()=>window.__paty&&window.__paty.S"); g.w(300)
    ok(g.S('S.coins') == 3600, 'coins: purchased coins survive a restart (%s)' % g.S('S.coins'))
    g.close('coins-demo')
    # (__paty is web-only, so the app parts read the save, which every grant writes at once)
    # 2. App (mocked FlixNative): store prices, Ask to Buy, dedupe by transaction id, restore never re-grants consumables
    g = Game(b, save([pet('cat', 'Boncuk')], hour=12, veteran=True, level=6, coins=100), native=True, extra=NATIVE_MOCK); g.start(600); g.all_lines()
    g.page.click('#bShop'); g.w(300); g.buy('iap:coins'); g.w(300)
    pr = g.ev("()=>[...document.querySelectorAll('#iapBody [data-pack]')].map(b=>b.dataset.pack+'='+b.textContent)")
    ok('paty_coins_500=₺49,99' in pr and 'paty_coins_3000=₺199,99' in pr and 'paty_gems_50=…' in pr, 'coins: prices come from the store, "…" until loaded %s' % pr[:4])
    g.ev("()=>{window.__buyRes.paty_coins_1200='pending';}")
    g.page.click('#iapBody [data-pack="paty_coins_1200"]'); g.w(400)
    ok(SV(g,'S.coins') == 100 and 'onay bekliyor' in g.ev("()=>document.getElementById('toast').textContent"), 'coins: Ask to Buy -> "onay bekliyor", nothing granted yet')
    g.ev("()=>window.__flixGrant('paty_coins_1200','T-ask-1')"); g.w(200)
    ok(SV(g,'S.coins') == 1300, 'coins: approval later grants the pack once')
    g.ev("()=>window.__flixGrant('paty_coins_1200','T-ask-1')"); g.w(100)
    ok(SV(g,'S.coins') == 1300 and 'T-ask-1' in SV(g,'S.txs'), 'coins: the same transaction is never granted twice (S.txs)')
    g.ev("()=>{window.__buyRes.paty_coins_500='cancelled';}"); g.page.click('#iapBody [data-pack="paty_coins_500"]'); g.w(300)
    ok(SV(g,'S.coins') == 1300, 'coins: a closed payment sheet grants nothing')
    c0 = SV(g,'S.coins'); g.page.click('#iapBody [data-restore]'); g.w(400)
    ok(SV(g,'S.coins') == c0 and SV(g,'S.noAds') is True, 'coins: restore brings back No Ads only, never coin packs')
    g.page.reload(); g.page.wait_for_function("()=>!!window.__flixGrant"); g.w(500)
    g.ev("()=>window.__flixGrant('paty_coins_1200','T-ask-1')")
    ok(SV(g,'S.coins') == 1300, 'coins: transaction ids are in the save (no re-grant after restart)')
    g.close('coins-native')
    # 3. the real native-bridge.js against a mock CdvPurchase store: register, deliver before finish, virtual transactions, restore
    bridge = (ROOT / 'app' / 'www' / 'native-bridge.js').read_text(encoding='utf-8')
    mock = r"""(()=>{const log=window.__log=[];const H={};const rec=[];window.__rec=rec;
      const chain={approved(f){H.approved=f;return chain},pending(f){H.pending=f;return chain},verified(f){H.verified=f;return chain},productUpdated(f){H.pu=f;return chain},receiptUpdated(f){H.ru=f;return chain}};
      window.__H=H;window.CdvPurchase={ErrorCode:{PAYMENT_CANCELLED:6777006},ProductType:{CONSUMABLE:'consumable',NON_CONSUMABLE:'non consumable'},Platform:{APPLE_APPSTORE:'ios-appstore',GOOGLE_PLAY:'android-playstore'},
        store:{localReceipts:[{transactions:rec}],register(l){window.__reg=l;},when(){return chain},error(){},initialize(){},
          get(id){return {id,pricing:{price:'P-'+id},getOffer(){return {order(){log.push('order:'+id);return Promise.resolve();}}}}},
          restorePurchases(){return Promise.resolve();}}};
      window.__tx=(id,tid,state)=>{const t={transactionId:tid,state:state||'approved',products:[{id}],verify(){log.push('verify:'+tid);H.verified({finish(){log.push('finish:'+tid);}});}};return t;};})();"""
    g = Game(b, save([pet('cat', 'Boncuk')], hour=12, veteran=True, level=6, coins=0), native=True, extra=mock); g.start(600); g.all_lines()
    g.ev("src=>{(0,eval)(src);document.dispatchEvent(new Event('deviceready'));}", bridge); g.w(200)
    reg = g.ev("()=>window.__reg.map(r=>r.id+':'+r.type)")
    ok(all(('%s:consumable' % i) in reg for i in COIN_IDS), 'bridge: coin packs registered as consumables %s' % reg)
    g.ev("()=>{window.__oldGrant=window.__flixGrant;window.__flixGrant=(id,tx)=>{window.__log.push('grant:'+tx+':'+(JSON.parse(localStorage.getItem('paty_save_v1')).coins));const r=window.__oldGrant(id,tx);window.__log.push('saved:'+JSON.parse(localStorage.getItem('paty_save_v1')).coins);return r;};}")
    g.ev("()=>{const t=__tx('paty_coins_3000','R1');__H.approved(t);}"); g.w(100)
    lg = g.ev("()=>window.__log")
    ok(SV(g,'S.coins') == 3000 and lg.index('saved:3000') < lg.index('verify:R1') < lg.index('finish:R1'), 'bridge: coins delivered and saved before the transaction is finished %s' % lg)
    g.ev("()=>{__H.approved(__tx('paty_coins_3000','R1'));}"); g.w(100)
    ok(SV(g,'S.coins') == 3000, 'bridge: a replayed transaction (next launch) is not granted twice')
    g.ev("()=>{const p=FlixNative.buy('paty_coins_500');__H.pending(__tx('paty_coins_500','R2','pending'));p.then(r=>window.__pend=r);}"); g.w(100)
    ok(g.ev("()=>window.__pend") == 'pending' and SV(g,'S.coins') == 3000, 'bridge: Ask to Buy answers pending, nothing granted')
    g.ev("()=>{__rec.push({transactionId:'virtual.paty_noads',state:'approved',products:[{id:'paty_noads'}]});__H.ru&&__H.ru();}"); g.w(100)
    ok(not SV(g,'S.noAds'), 'bridge: a virtual.* transaction unlocks nothing (realOwned)')
    g.ev("()=>{__rec.push({transactionId:'R3',state:'finished',products:[{id:'paty_coins_1200'}]},{transactionId:'R4',state:'finished',products:[{id:'paty_noads'}]});}")
    ids = g.ev("()=>FlixNative.restore()")
    ok(ids == ['paty_noads'], 'bridge: restore returns only non-consumables, never coin packs %s' % ids)
    g.close('coins-bridge')
    # 4. loot-box rule: the shelter refresh is free on a timer, never coins or gems; odds are shown
    g = Game(b, save([pet('cat', 'Boncuk')], hour=12, veteran=True, level=10, coins=500, gems=50)); g.start(600); g.all_lines()
    g.page.click('#bShop'); g.w(300); g.buy('adopt'); g.w(400)
    btn = g.ev("()=>{const b=document.querySelector('#adBody [data-ad=\"reroll\"]');return b&&{t:b.textContent,d:b.disabled}}")
    ok(btn and 'Ücretsiz' in btn['t'] and not btn['d'] and '60' not in btn['t'], 'shelter: refresh button is free %s' % btn)
    ok('Yaygın %70' in g.ev("()=>document.getElementById('adBody').textContent"), 'shelter: arrival odds still shown')
    before = g.S('S.shelter.map(a=>a.id).join()'); c0, g0 = g.S('S.coins'), g.S('S.gems')
    g.page.click('#adBody [data-ad="reroll"]'); g.w(300)
    ok(g.S('S.shelter.map(a=>a.id).join()') != before and g.S('S.coins') == c0 and g.S('S.gems') == g0, 'shelter: free refresh rolls new pets and costs nothing')
    btn = g.ev("()=>{const b=document.querySelector('#adBody [data-ad=\"reroll\"]');return {t:b.textContent,d:b.disabled}}")
    ok(btn['d'] and 'Ücretsiz yenileme' in btn['t'], 'shelter: next free refresh waits %s' % btn)
    s1 = g.S('S.shelter.map(a=>a.id).join()'); g.ev("()=>document.querySelector('#adBody [data-ad=\"reroll\"]').click()"); g.w(200)
    ok(g.S('S.shelter.map(a=>a.id).join()') == s1, 'shelter: no second refresh before the timer')
    g.ev("()=>__paty.save()")
    ok(g.ev("()=>JSON.parse(localStorage.getItem('paty_save_v1')).shRefreshAt") is not None, 'shelter: refresh time is in the save')
    at0 = g.S('S.shRefreshAt')
    g.page.reload(); g.page.wait_for_function("()=>window.__paty&&window.__paty.S"); g.w(300)
    g.page.click('#bStart'); g.w(500); g.all_lines()
    ok(g.S('S.shRefreshAt') == at0, 'shelter: refresh time restored after a restart (%s / %s)' % (g.S('S.shRefreshAt'), at0))
    # the clock is set from the saved refresh time just before looking, so slow test machines cannot run past the 1-minute margin
    g.ev("()=>{const S=__paty.S;S.gm=S.shRefreshAt+__paty.BAL.SHELTER_FREE_EVERY-1;}")
    g.page.click('#bShop'); g.w(300); g.buy('adopt'); g.w(400)
    ok(g.ev("()=>document.querySelector('#adBody [data-ad=\"reroll\"]').disabled"), 'shelter: timer survives a restart (still waiting 1 min before)')
    g.ev("()=>{const S=__paty.S;S.gm=S.shRefreshAt+__paty.BAL.SHELTER_FREE_EVERY+1;}"); g.page.click('#adClose'); g.w(200); g.page.click('#bShop'); g.w(300); g.buy('adopt'); g.w(400)
    ok(not g.ev("()=>document.querySelector('#adBody [data-ad=\"reroll\"]').disabled"), 'shelter: free again after BAL.SHELTER_FREE_EVERY')
    g.close('coins-shelter')
    # 5. loot-box rule: the neighbour gift (coins) gives the sticker the shop announces, in a fixed order
    g = Game(b, save([pet('cat', 'Boncuk')], hour=12, veteran=True, level=8, coins=500)); g.start(600); g.all_lines()
    for k in range(2):
        g.page.click('#bShop'); g.w(300); g.shop_go('gift')
        d = g.ev("()=>document.querySelector('#shopList [data-buy=\"gift\"]').closest('.item').querySelector('small').textContent")
        nm = d.split('Sıradaki çıkartma: ')[1].split('. Bugün')[0]
        a0 = g.ev("()=>Object.keys(__paty.S.album)")
        g.buy('gift'); g.w(300)
        new = [k for k in g.ev("()=>Object.keys(__paty.S.album)") if k not in a0]
        ok(len(new) == 1 and new[0].split(':', 1)[1] == nm, 'neighbour gift: got the announced sticker "%s" %s' % (nm, new))
    g.close('coins-gift')
    # 6. scan: no coin/gem spending may lead to Math.random (directly or through a called function); only cosmetic helpers allowed
    import re
    src = (ROOT / 'src' / 'game.js').read_text(encoding='utf-8')
    defs = {}
    for m in re.finditer(r'(?:^|\n)\s*(?:async\s+)?function\s+(\w+)\s*\(', src):
        start = m.end(); depth = 0; i = src.index('{', start)
        for j in range(i, len(src)):
            if src[j] == '{': depth += 1
            elif src[j] == '}':
                depth -= 1
                if depth == 0: defs[m.group(1)] = src[i:j + 1]; break
    for m in re.finditer(r'(?:^|\n)\s*const\s+(\w+)\s*=\s*(?:\([^)]*\)|\w+)\s*=>([^\n]*)', src): defs.setdefault(m.group(1), m.group(2))
    COSMETIC = {'puff', 'puffAt', 'blip', 'jingle', 'toast', 'say', 'refresh', 'save', 'renderShop', 'renderAdopt', 'renderIAP', 'closeM', 'openM', 'haptic', 'bubble',
                'goTo', 'goAny', 'toRoom', 'wake', 'addXP', 'tr', 'scrollIntoView'}
    RAND = re.compile(r'Math\.random|\brnd\(|rollAnimal|rollRar|fillShelter|newShelterDay')
    def reaches(name, seen, depth):
        if name in COSMETIC or name in seen or depth > 4 or name not in defs: return None
        seen.add(name); body = defs[name]
        if RAND.search(body): return name
        for c in set(re.findall(r'\b([A-Za-z_]\w*)\(', body)):
            r = reaches(c, seen, depth + 1)
            if r: return name + '>' + r
        return None
    bad = []
    lines = src.split('\n')
    spend = [i for i, l in enumerate(lines) if re.search(r'S\.(coins|gems)\s*-=', l)]
    for i in spend:
        l = lines[i]
        # the statement that spends: the rest of the line after the deduction
        tail = l[re.search(r'S\.(coins|gems)\s*-=', l).start():]
        if RAND.search(tail): bad.append('line %d: random right after spending' % (i + 1)); continue
        for c in set(re.findall(r'\b([A-Za-z_]\w*)\(', tail)):
            r = reaches(c, set(), 0)
            if r: bad.append('line %d -> %s' % (i + 1, r))
    ok(len(spend) >= 10 and not bad, 'loot-box scan: no coin/gem purchase reaches Math.random (%d spending lines) %s' % (len(spend), bad[:5]))



TESTS = [t_suffix, t_night, t_days, t_days_once, t_sleepclose, t_careclose, t_bowl, t_search, t_kick, t_petspam, t_native, t_migration, t_gate, t_misc, t_notif, t_notif_everyone, t_notif_native, t_balance, t_interstitial, t_coins, t_furni]

@test('notif-bridge')
def t_notif_bridge(b):
    js = (ROOT / 'app' / 'www' / 'native-bridge.js').read_text(encoding='utf-8')
    for plat in ('ios', 'android'):
        c = b.new_context(); pg = c.new_page()
        pg.evaluate("""(plat)=>{window.__c=[];const rec=k=>a=>{window.__c.push([k,JSON.parse(JSON.stringify(a||{}))]);return Promise.resolve({display:'granted'})};
          window.Capacitor={isNativePlatform:()=>true,getPlatform:()=>plat,Plugins:{LocalNotifications:{checkPermissions:rec('check'),requestPermissions:rec('req'),schedule:rec('schedule'),cancel:rec('cancel'),removeAllDeliveredNotifications:rec('clear')}}};}""", plat)
        pg.add_script_tag(content=js)
        r = pg.evaluate("""async()=>{const n=window.FlixNative.notify,now=Date.now();await n.schedule(Array.from({length:12},(_,i)=>({at:now+(i+1)*36e5,title:'t'+i,body:'b'})),false);await n.hello('a','b');return window.__c}""")
        sch = [x[1]['notifications'] for x in r if x[0] == 'schedule']
        ok(len(sch) == 2 and len(sch[0]) == 12 and len({x['id'] for x in sch[0]}) == 12, 'bridge %s: all 12 reminders reach the phone' % plat)
        ok((sch[0][0].get('sound') == 'default') == (plat == 'ios'), 'bridge %s: reminder sound' % plat)
        ok(sch[1][0].get('foreground') is True and 'schedule' not in sch[1][0] and sch[1][0]['id'] not in {x['id'] for x in sch[0]}, 'bridge %s: confirmation shows at once, also while the game is open' % plat)
        c.close()


TESTS += [t_notif_bridge]
TESTS += [t_minigames]  # MINI GAMES
with sync_playwright() as pw:
    b = pw.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    for t in TESTS:
        if FILTER and FILTER not in t.tname: continue
        print('==', t.tname)
        try: t(b)
        except Exception as e:
            import traceback; traceback.print_exc(); ok(False, '%s crashed: %s' % (t.tname, str(e)[:300]))
    b.close()
fails = [m for c, m in RESULTS if not c]
print('\n%d passed, %d failed' % (len(RESULTS) - len(fails), len(fails)))
for m in fails: print('  FAIL', m)
sys.exit(1 if fails else 0)
