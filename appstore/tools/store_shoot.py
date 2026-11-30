"""App Store screenshots, step 1: capture raw game screens (6 scenes x 6 languages) from index.html with a crafted mid-game save.
Usage: python3 appstore/tools/store_shoot.py [tr,en,...] [1,2,...]  then  python3 appstore/tools/store_compose.py
Needs Playwright + Chrome (/usr/bin/google-chrome) and fonts-noto-core (Noto Kufi Arabic) for the Arabic captions."""
import sys, json, time
from playwright.sync_api import sync_playwright
ROOT = __import__('pathlib').Path(__file__).resolve().parents[2]
URL = (ROOT / 'index.html').as_uri()
OUT = '/tmp/paty_shots_raw'; __import__('os').makedirs(OUT, exist_ok=True)
W, H = 430, 760   # css px; x3 = 1290 x 2280, caption band 516 on top -> 2796

NAMES = {
 'tr': ['Pamuk','Fındık','Fıstık','Nemo','Cikcik','Duman','Pofuduk','Boncuk','Tosbik','Diken','Kum','Tarçın','Bukle','Buz'],
 'en': ['Snowy','Biscuit','Peanut','Nemo','Kiwi','Smokey','Fluffy','Acorn','Shelly','Spike','Sandy','Ginger','Ziggy','Frost'],
 'ar': ['ثلج','بسكوت','فستق','نيمو','كيوي','دخان','قطن','بندق','صدفة','شوك','رمل','قرفة','زيزي','جليد'],
 'fr': ['Neige','Biscuit','Cacahuète','Nemo','Kiwi','Fumée','Plume','Noisette','Caillou','Piquant','Sable','Cannelle','Ziggy','Givre'],
 'de': ['Flocke','Keks','Erdnuss','Nemo','Kiwi','Rauchi','Wuschel','Eichel','Panzer','Stachel','Sandy','Zimt','Ziggy','Frost'],
 'es': ['Nieve','Galleta','Maní','Nemo','Kiwi','Humo','Pelusa','Bellota','Concha','Púas','Arena','Canela','Ziggy','Escarcha'],
}

ALBUM = r"""()=>{const P=__paty,S=P.S,SP=P.SP;
 const B={cat:['Sokak kedisi','Tekir','Sarman','Kara kedi','British Shorthair','Ankara kedisi','Siyam','Sfenks','Van kedisi'],
  dog:['Sokak köpeği','Golden','Karabaş','Beagle','Kangal','Husky','Pug','Dalmaçyalı'],hamster:['Suriye hamsteri','Cüce hamster','Panda hamster','Roborovski','Altın hamster'],
  fish:['Japon balığı','Lepistes','Palyaço balığı','Beta','Koi'],bird:['Muhabbet kuşu','Mavi muhabbet','Sultan papağanı','Cennet papağanı','Ara papağanı'],
  rabbit:['Hollanda tavşanı','Kahverengi tavşan','Aslan baş','Mini lop','Rex'],squirrel:['Kızıl sincap','Gri sincap','Kara sincap','Uçan sincap'],
  turtle:['Su kaplumbağası','Kara kaplumbağası','Yıldız kaplumbağası','Leopar kaplumbağası','Altın kaplumbağa']};
 const skip=new Set(['cat:Van kedisi','dog:Dalmaçyalı','dog:Pug','fish:Koi','bird:Ara papağanı','turtle:Altın kaplumbağa','squirrel:Uçan sincap']);
 Object.keys(B).forEach(k=>B[k].forEach((n,i)=>{const key=k+':'+n;if(!skip.has(key))S.album[key]=i%3===2?1:2;}));
 Object.keys(SP).filter(k=>!B[k]).forEach(k=>(SP[k].vn||[]).forEach((v,i)=>{if(i<2)S.album[k+':'+v]=i?1:2;}));
 S.pets.forEach(p=>{const n=p.breed.replace(/^.*\((.*)\)$/,'$1');S.album[p.kind+':'+n]=2;});
 ['cat','hamster','rabbit','fish'].forEach(k=>S.albumClaim[k]=1);
 P.ACH.forEach((a,i)=>{if(a.v()>=a.g)S.ach[a.id]=1;});
 const d=new Date(),m=d.getMonth();S.seasonLast=(d.getFullYear()+(m===11?1:0))*4+(m===11||m<2?0:m<5?1:m<8?2:3);
 S.albumNew=false;P.refresh();}"""

BUILD = r"""([names])=>{
 const P=__paty,SP=P.SP;
 const now=Date.now(),day=Math.floor(now/864e5);
 let n=0;const id=()=>'p'+(n++)+Math.random().toString(36).slice(2,6);
 const pet=(kind,name,breed,coat,rar,trait,room,o)=>Object.assign({breed,rar,id:id(),kind,name,trait,coat,room,hunger:80,happy:88,clean:85,energy:80,bxp:300,sick:false,sickAcc:0,
   x:40+Math.random()*90,y:96+Math.random()*18,tx:0,ty:0,state:'idle',timer:1+Math.random()*2,dir:Math.random()<.5?-1:1,anim:0,goal:null,bub:null,bubT:0,partner:null,neglect:0,warned:0,lostLeft:0,searchCD:0,lastPetT:0,born:0,out:false},o||{});
 const ex=(k,i)=>SP[k].coats[i||0];
 const pets=[
  pet('cat',names[0],'Tekir',{w:'#c08552',s:'#8b5a3c'},0,'nazli','salon',{hunger:42,x:60,y:104}),
  pet('dog',names[1],'Golden',{w:'#e8b45a',b:'#c08552'},0,'enerjik','salon',{x:110,y:108}),
  pet('hamster',names[2],'Panda hamster',{B:'#f4f4f4',S:'#ffe9d6',A:'#ffb3a7'},1,'oyuncu','salon',{x:84,y:114}),
  pet('fish',names[3],'Beta',{B:'#b55088',S:'#73eff7',A:'#5d275d'},2,'sakin','salon'),
  pet('bird',names[4],'Cennet papağanı',{B:'#ef7d57',S:'#ffcd75',A:'#38b764'},2,'sosyal','salon'),
  pet('cat',names[5],'Siyam',{w:'#f0e0c8',s:'#5a3a26',e:'#41a6f6'},2,'merakli','salon',{x:134,y:100}),
  pet('rabbit',names[6],'Mini lop',{B:'#c2d3dd',S:'#f4f4f4',A:'#ffb3a7'},2,'oyuncu','cati',{x:70,y:108}),
  pet('squirrel',names[7],'Uçan sincap',{B:'#94b0c2',S:'#f4f4f4',A:'#ffb3a7'},3,'merakli','cati',{x:116,y:110}),
  pet('hedgehog',names[9],SP.hedgehog.n+' ('+SP.hedgehog.vn[0]+')',ex('hedgehog'),0,'utangac','bahce',{x:46,y:112}),
  pet('fennec',names[10],SP.fennec.n+' ('+SP.fennec.vn[0]+')',ex('fennec'),0,'enerjik','bahce',{x:84,y:104}),
  pet('redpanda',names[11],SP.redpanda.n+' ('+SP.redpanda.vn[0]+')',ex('redpanda'),0,'oyuncu','bahce',{x:122,y:110}),
 ];
 const album={};const keys=[];Object.keys(SP).forEach(k=>{});
 const s={v:4,snd:false,coins:1240,gems:46,xp:120,level:24,food:18,treats:4,meds:1,gm:41*1440+14*60+10,speed:1,pets,sel:pets[0].id,
  toys:[{id:'ball',room:'salon',x:60,y:98,slot:0},{id:'post',room:'salon',x:86,y:116,slot:1},{id:'wheel',room:'salon',x:146,y:116,slot:2},
        {id:'castle',room:'salon',x:0,y:0,slot:-1},{id:'bell',room:'salon',x:0,y:0,slot:-1},{id:'rock',room:'salon',x:0,y:0,slot:-1},
        {id:'plush',room:'cati',x:52,y:100,slot:0},{id:'tunnel',room:'cati',x:136,y:104,slot:2},{id:'frisbee',room:'bahce',x:100,y:96,slot:2},{id:'bone',room:'bahce',x:128,y:112,slot:3}],
  dirt:[],bowls:{},coinAcc:0,lastTs:now,hiTs:now,firstTs:now-40*864e5,tut:99,tutV:2,view:'salon',garden:true,
  c:{feed:420,pet:900,play:260,wash:120,dirt:140,toy:300,task:70,star:30,adopt:16,found:2,kickTotal:400,claimW:6},tasks:[],taskDay:-1,ads:0,kickBest:41,dayKick:0,dayHappy:false,started:true,
  attic:true,decor:['plant','shelf','sofa','flowers','pond','swing','birdhouse','cushions','lights','telescope','chest'],album:{},ach:{},albumClaim:{},
  streak:{day:-9,n:4,claimed:-1,total:38},week:null,starBest:52,dayStar:0,seasonGift:{},seasonLast:null,dayGameCoins:0,startDay:0,gift:true};
 return JSON.stringify(s);}"""

def shoot(lang, scenes):
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox','--font-render-hinting=none'])
        ctx = b.new_context(viewport={'width': W, 'height': H}, device_scale_factor=3, is_mobile=True, has_touch=True, locale={'ar':'ar-EG','en':'en-US'}.get(lang, lang))
        ctx.add_init_script("localStorage.setItem('paty_lang', %s);localStorage.setItem('paty_big','0');" % json.dumps(lang))
        pg = ctx.new_page(); errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.goto(URL); pg.wait_for_timeout(300)
        save = pg.evaluate(BUILD, [NAMES[lang]])
        for _ in range(4):   # the page may save its own (empty) state while unloading: retry until the crafted save is loaded
            pg.evaluate("s=>{localStorage.setItem('paty_save_v1',s);localStorage.removeItem('paty_save_v1_bak');}", save)
            pg.reload(); pg.wait_for_timeout(500)
            if pg.evaluate("()=>__paty.S&&__paty.S.pets&&__paty.S.pets.length")==11: break
        pg.click('#bStart'); pg.wait_for_timeout(1500)
        # quiet the talk box: advance any queued Flix messages
        for _ in range(8):
            if not pg.evaluate("()=>{const t=document.getElementById('talk');return !!(t&&t.classList.contains('more'))}"): break
            pg.click('#talk'); pg.wait_for_timeout(200)
        pg.evaluate(ALBUM)
        for sc in scenes:
            globals()['scene%d' % sc](pg, lang)
            pg.screenshot(path='%s/%s_%d.png' % (OUT, lang, sc))
        if errs: print(lang, 'ERRORS', errs)
        b.close()

def flush(pg):
    for _ in range(25):
        if pg.evaluate("()=>document.getElementById('talk').classList.contains('quiet')"): break
        pg.click('#talk'); pg.wait_for_timeout(120)

def flix_says(pg, text):
    flush(pg)
    pg.evaluate("t=>__paty.say(t,{urgent:true})", text)
    pg.wait_for_timeout(600)
    for _ in range(30):
        if pg.evaluate("()=>!document.getElementById('talk').classList.contains('quiet')"): break
        pg.wait_for_timeout(150)
    pg.click('#talk'); pg.wait_for_timeout(250)   # finish typing at once

def close_all(pg):
    pg.evaluate("()=>document.querySelectorAll('.modal.open').forEach(m=>m.classList.remove('open'))")

def scene1(pg, lang):
    close_all(pg)
    pg.evaluate("()=>{const S=__paty.S;S.view='salon';S.sel=S.pets[0].id;S.pets[0].hunger=28;__paty.refresh();}")
    pg.wait_for_timeout(300)
    pg.wait_for_timeout(1500)
    nm = pg.evaluate("()=>__paty.S.pets[0].name")
    flix_says(pg, 'Sanırım %s acıkmış. "Besle"ye bas, mamasını ben koyayım!' % nm)

def scene2(pg, lang):
    close_all(pg)
    pg.evaluate(r"""()=>{const S=__paty.S;window._allPets=S.pets;S.pets=S.pets.slice(0,8);
      S.shelter=[{id:'s1',kind:'cat',breed:'Van kedisi',rar:3,coat:{w:'#ffffff',s:'#ffcd75',e:'#41a6f6'},trait:'merakli'},
                 {id:'s2',kind:'dog',breed:'Dalmaçyalı',rar:3,coat:{w:'#ffffff',b:'#1a1c2c'},trait:'enerjik'},
                 {id:'s3',kind:'bird',breed:'Ara papağanı',rar:3,coat:{B:'#e22511',S:'#ffcd75',A:'#41a6f6'},trait:'sosyal'},
                 {id:'s4',kind:'cat',breed:'Sfenks',rar:2,coat:{w:'#e8b4a0',s:'#c98c7a',p:'#b13e53'},trait:'nazli'},
                 {id:'s5',kind:'hamster',breed:'Altın hamster',rar:3,coat:{B:'#ffcd75',S:'#fff2b0',A:'#ef7d57'},trait:'oyuncu'},
                 {id:'s6',kind:'rabbit',breed:'Rex',rar:3,coat:{B:'#333c57',S:'#566c86',A:'#ffb3a7'},trait:'utangac'}];}""")
    pg.click('#bShop'); pg.wait_for_timeout(400)
    pg.click('[data-buy="adopt"]'); pg.wait_for_timeout(700)

def scene3(pg, lang):
    # interactive furniture: sofa + TV in the living room, pets watching TV on the sofa and the rug
    close_all(pg)
    pg.evaluate(r"""()=>{const P=__paty,S=P.S;if(window._allPets)S.pets=window._allPets;
      if(!S.decor.includes('tv'))S.decor.push('tv');if(!S.decor.includes('sofa'))S.decor.push('sofa');P.furFixToys();
      S.view='salon';S._tvT=600;P.refresh();
      const fl=S.pets.filter(p=>['cat','dog'].includes(p.kind));fl.forEach(p=>{p.room='salon';});
      fl.forEach(p=>{p.state='idle';p.goal=null;p.fur=null;p.fsp=null;p.happy=95;p.energy=90;p.hunger=85;});
      fl.forEach(p=>P.furGo(p,'tv',true));S.sel=fl[0].id;P.refresh();}""")
    pg.wait_for_timeout(5500)
    pg.evaluate("()=>{const F=__paty.F;F._tvRoll=false;F.state='off';F.x=-30;}")
    flix_says(pg, 'Dostlar başına toplanıp çizgi film izler. Açmak için dokun.')

def scene4(pg, lang):
    # pet mini-game: Mama Yağmuru (Treat Rain) mid-round
    close_all(pg)
    pg.evaluate("()=>{const S=__paty.S;S.view='salon';S.sel=S.pets[1].id;S.pets[1].energy=90;__paty.refresh();__paty.mgOpen('treat');}")
    pg.wait_for_timeout(400)
    box = pg.locator('#mgc').bounding_box()
    cx, cy = box['x'] + box['width']/2, box['y'] + box['height']*0.85
    pg.mouse.click(cx, cy); pg.wait_for_timeout(300)
    import math
    pg.mouse.move(cx, cy); pg.mouse.down()
    for i in range(110):
        m = pg.evaluate("()=>{const m=__paty.MG;if(!m||!m.items)return null;const g=m.items.filter(o=>o.k!==m.bad&&o.y<110).sort((a,b)=>b.y-a.y)[0];return g?g.x:null}")
        x = box['x'] + box['width']*(0.5+0.3*math.sin(i/7)) if m is None else box['x'] + box['width']*m/160
        pg.mouse.move(x, cy, steps=3); pg.wait_for_timeout(60)
    pg.mouse.up()

def scene5(pg, lang):
    close_all(pg)
    pg.evaluate("()=>{__paty.openStar();}"); pg.wait_for_timeout(400)
    box = pg.locator('#star').bounding_box()
    cx, cy = box['x'] + box['width']/2, box['y'] + box['height']*0.8
    pg.mouse.click(cx, cy); pg.wait_for_timeout(300)
    pg.mouse.move(cx, cy); pg.mouse.down()
    import math
    for i in range(70):
        x = box['x'] + box['width']*(0.5+0.35*math.sin(i/6))
        pg.mouse.move(x, cy, steps=2); pg.wait_for_timeout(60)

def scene6(pg, lang):
    close_all(pg)
    pg.evaluate("()=>{const S=__paty.S;S.view='bahce';S.sel=S.pets.find(p=>p.kind==='redpanda').id;__paty.refresh();}")
    pg.wait_for_timeout(2500)
    flix_says(pg, 'Kocaman kulaklı çöl tilkisi. Bahçede kazıp altın bulur.')

if __name__ == '__main__':
    langs = sys.argv[1].split(',') if len(sys.argv) > 1 else ['tr','en','ar','fr','de','es']
    scenes = [int(x) for x in sys.argv[2].split(',')] if len(sys.argv) > 2 else [1,2,3,4,5,6]
    for l in langs: shoot(l, scenes)
