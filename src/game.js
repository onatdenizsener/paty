(()=>{
'use strict';
const VERSION='1.0';
const NATIVE=!!(window.Capacitor&&window.Capacitor.isNativePlatform&&window.Capacitor.isNativePlatform());
const NAT=()=>window.FlixNative||null;
const ANDROID=NATIVE&&window.Capacitor.getPlatform&&window.Capacitor.getPlatform()==='android';
const haptic=ms=>{try{const n=NAT();if(n&&n.haptic)n.haptic(ms);}catch(e){}};
// ================= LANGUAGES =================
// The game is written in Turkish (default). Other languages translate the finished text: exact phrases and patterns
// from src/i18n.js (window.PATY_I18N), at the text sinks (Flix's speech, toasts, canvas) and on every DOM text node.
const LANGS=[['tr','Türkçe'],['en','English'],['ar','العربية'],['fr','Français'],['de','Deutsch'],['es','Español']];
let LANG='tr';try{const l=localStorage.getItem('paty_lang');if(LANGS.some(x=>x[0]===l))LANG=l;}catch(e){}
const I18N=window.PATY_I18N||{words:{},pats:[]};
const LI={en:0,ar:1,fr:2,de:3,es:4}[LANG];
const PATS=(I18N.pats||[]).map(([src,...o])=>[new RegExp('^'+src+'$'),o]);
const trCache=new Map(),TR_OUT=new Set(),MISS=new Set(),TR_DONE=new WeakMap();
function tr(s){if(LANG==='tr'||s==null)return s;s=String(s);if(trCache.has(s))return trCache.get(s);const r=tr0(s,true);trCache.set(s,r);if(r!==s)TR_OUT.add(r.trim());return r;}
function trq(s){if(LANG==='tr'||!s)return s;const w=I18N.words[s];if(w&&w[LI]!=null)return w[LI];return tr0(s,false);}
function tr0(s,log){
  const m=s.match(/^(\s*)([\s\S]*?)(\s*)$/),lead=m[1],core=m[2],trail=m[3];
  if(!core||TR_OUT.has(core))return s;if(!/[A-Za-zÇĞİÖŞÜçğıöşü]/.test(core)){const w0=I18N.words[core];return w0&&w0[LI]!=null?lead+w0[LI]+trail:s;}
  const w=I18N.words[core];if(w&&w[LI]!=null)return lead+w[LI]+trail;
  for(const [re,o] of PATS){const mm=core.match(re);if(mm){const out=o[LI];if(out==null)break;return lead+plur(out,mm).replace(/\$(\d)/g,(_,i)=>trq(mm[+i]||''))+trail;}}
  if(core.includes(' · '))return lead+core.split(' · ').map(x=>tr0(x,log)).join(' · ')+trail;
  const dm=core.match(/^(·\s*)([\s\S]+?)(\s*·)?$|^([\s\S]+?)(\s*·)$/);if(dm){const a=dm[1]||'',mid=dm[2]||dm[4],b=dm[3]||dm[5]||'';const t=tr0(mid,log);if(t!==mid)return lead+a+t+b+trail;}
  if(log)MISS.add(core);return s;
}
// Plural forms in i18n patterns: {2|one=gem|other=gems} picks the form for the number in group 2 (CLDR integer rules).
function plCat(n){n=Math.abs(n);if(LANG==='ar'){const h=n%100;return n===0?'zero':n===1?'one':n===2?'two':h>=3&&h<=10?'few':h>=11?'many':'other';}
  if(LANG==='fr')return n<2?'one':'other';return n===1?'one':'other';}
function plur(out,mm){return out.indexOf('{')<0?out:out.replace(/\{(\d)\|([^{}]*)\}/g,(_,i,body)=>{const f={};body.split('|').forEach(x=>{const k=x.indexOf('=');if(k>0)f[x.slice(0,k)]=x.slice(k+1);});
  const n=parseFloat(String(mm[+i]||'').replace(',','.'));const c=isNaN(n)?'other':plCat(n);return f[c]!=null?f[c]:f.other!=null?f.other:'';});}
function trNode(n){
  if(LANG==='tr'||!n)return;
  if(n.nodeType===3){const p=n.parentElement;if(!p||p.closest('[data-noi18n],[data-flixprivacy],script,style'))return;if(TR_DONE.get(n)===n.nodeValue)return;const v=n.nodeValue,t=tr(v);if(t!==v)n.nodeValue=t;TR_DONE.set(n,n.nodeValue);return;}
  if(n.nodeType!==1||n.closest('[data-noi18n],script,style'))return;
  const w=document.createTreeWalker(n,NodeFilter.SHOW_TEXT),list=[];let x;while((x=w.nextNode()))list.push(x);list.forEach(trNode);
  [n,...n.querySelectorAll('[placeholder],[title],[aria-label]')].forEach(e=>['placeholder','title','aria-label'].forEach(a=>{if(e.hasAttribute(a)&&!e.closest('[data-noi18n]'))e.setAttribute(a,tr(e.getAttribute(a)));}));
}
function setLang(l){try{localStorage.setItem('paty_lang',l);}catch(e){}location.reload();}
document.documentElement.lang=LANG;
if(LANG==='ar')document.documentElement.dir='rtl';
if(LANG!=='tr'){
  new MutationObserver(ms=>{for(const m of ms){if(m.type==='characterData')trNode(m.target);else m.addedNodes.forEach(trNode);}})
    .observe(document.body,{subtree:true,childList:true,characterData:true});
  trNode(document.body);
}
// ================= SPRITES (hand-drawn) =================
const FX_A=["..o.....o....o..","..oo...oro..oo..","..oro..oro.oro..","..orro.orroorro.","...orrorrrorrro.","...orrrrhrrrro..","....orrrhrrro...","....orrrrrrro...","...oohhrrrrroo..","..orkkrrrrkkro..",".orreeerreeerro.","yorrekerrekerroy","yorreeerreeerroy","korrrrrrrrrrrrok"];
const SPR={
 catA:["........o...o.",".......owo.owo",".......owwwwwo","o......owewewo","so.....owwpwwo",".sooooooowwwo.","..owwwwwwwwwo.","..owsswwwwwso.","..owo...owo...","..oo....oo...."],
 catB:["........o...o.",".......owo.owo",".......owwwwwo","o......owewewo","so.....owwpwwo",".sooooooowwwo.","..owwwwwwwwwo.","..owsswwwwwso.","...owo...owo..","...oo.....oo.."],
 catZ:["..............","..............","........o...o.",".......owo.owo",".......owwwwwo","o......owswswo","so.....owwpwwo",".sooooooowwwwo","..owsswwwwwwso","..oooooooooooo"],
 dogA:["..........oooo...",".........owwwwo..","........obwwewwoo","........obwwwwwwn","o.......obbwwwwto","wo.......owwwoo..",".wooooooowwwwo...",".owwwwwwwwwwwo...",".owbwwwwwwwwwo...","..owo.....owo....","..oo......oo....."],
 dogB:["..........oooo...",".........owwwwo..","........obwwewwoo","........obwwwwwwn","o.......obbwwwwto","wo.......owwwoo..",".wooooooowwwwo...",".owwwwwwwwwwwo...",".owbwwwwwwwwwo...","...owo.....owo...","...oo......oo...."],
 dogZ:[".................",".................","..........oooo...",".........owwwwo..","........obwwswwoo","o.......obwwwwwwn","wo......obbwwwwoo",".wooooooowwwwwo..",".owwwwwwwwwwwwo..",".owbwwwwwwwwwwo..",".ooooooooooooooo."],
 flixA:FX_A.concat(["worrmmmmmmmmrrow","w.orrmmppmmrro.w","...oorrrrrroo...",".....oooooo.....","......k..k......","......k..k......",".....ss..ss....."]),
 flixB:FX_A.concat(["worrmmmmmmmmrrow","w.orrmmppmmrro.w","...oorrrrrroo...",".....oooooo.....",".....k....k.....","....k......k....","...ss......ss..."]),
 flixT:FX_A.concat(["worrrmmmmmmrrrow","w.orrmppppmrro.w","...oorrrrrroo...",".....oooooo.....","......k..k......","......k..k......",".....ss..ss....."]),
 heart:[".rr.rr.","rrrrrrr","rrrrrrr",".rrrrr.","..rrr..","...r..."],
 heartG:[".rr.rr.","r..r..r","r.....r",".r...r.","..r.r..","...r..."],
 broken:[".rr.rr.","rrr.rrr","rr.rrrr",".rr.rr.","..r.r..","...r..."],
 bowl:[".......","..kkk..",".kkkkk.","bbbbbbb",".bbbbb.","..bbb.."],
 drop:["...c...","..ccc..",".ccccc.",".ccwcc.","..ccc.."],
 zzz:["zzzz...","...z...","..z....",".z.....","zzzz..."],
 anger:["r.r.r","rr.rr",".....","rr.rr","r.r.r"],
 alert:["..r..","..r..","..r..",".....","..r.."],
 coin:[".ooo.","oyyyo","oywyo","oyyyo",".ooo."],
 sick:[".ggggg.","gkgggkg","ggggggg","gkkkkkg","ggggggg",".ggggg."],
 star:["...y...","..yyy..","yyyyyyy",".yyyyy.","..yyy..",".yy.yy.","y.....y"],
 list:["bbbbbbb","bwwwwwb","bwkkkwb","bwwwwwb","bwkkkwb","bwwwwwb","bbbbbbb"],
 gear:[".k.k.k.","kkkkkkk",".kk.kk.","kk...kk",".kk.kk.","kkkkkkk",".k.k.k."],
 kball:["b..g..y","bb.g.yy",".bbgyy.","..bgy..","..oco..",".orrro.","orrrrro",".ooooo."],
 pill:["..rrww..",".rrrwww.",".rrrwww.","..rrww.."],
 treat:["k.....k","kkkkkkk","k.....k"],
 lock:[".kkk.","k...k","yyyyy","yykyy","yyyyy"],
 note:["..oo","..o.","..o.","ooo.","oo.."],
 bag:["..o..",".ooo.","oyyyo","oyryo","oyyyo","ooooo"],
 sponge:["yyyyyy","ysyysy","yyyyyy","ysysyy"],
 spray:[".kk..","kkkk.",".bb..","bbbb.","bbbb.","bbbb."],
 ball:[".rrr.","rwrrr","rrrrr","rrrrr",".rrr."],
 yarn:[".yyyy..","yzyyzy.","yyzzyy.","yzyyzy.",".yyyy.z","......z"],
 bone:["ww.....ww",".wwwwwww.",".wwwwwww.","ww.....ww"],
 mouse:["......o","..ggg.o",".gggggo","ggkgggg",".gggg.."],
 post:["ppppppp","ppppppp","..tst..","..sts..","..tst..","..sts..","..tst..","..sts..","..tst..","..sts..","..tst..","..sts..","ppppppp"],
 plush:["r..r..r.",".rr.rr..","..oooo..",".orrrro.","oekrekro","orrrrrro","ormmmmro",".oooooo."],
 wheel:["..ooooo..",".o.....o.","o..o.o..o","o...o...o","o..o.o..o",".o.....o.","..ooooo..","...k.k...","..kkkkk.."],
 bell:[".k.",".y.","yyy","yyy","yky"],
 castle:["p.p.p","ppppp","pkpkp","ppppp","pp.pp","pp.pp"],
 house:["...r...","..rrr..",".rrrrr.","rrrrrrr",".wwwww.",".wbwdw.",".wwwdw."],
 tunnel:["..oooooo..",".obbbbbbo.","obbkkkkbbo","obk....kbo","obk....kbo","obk....kbo"],
 rock:[".kkkk.","kkkkkk","kskkks"],
 mirror:[".ooo.","occco","ocwco","occco",".ooo.","..o..","..o.."],
 box:["kk......kk",".kkkkkkkk.","kssssssssk","kssssssssk","ksskkkkssk","kssssssssk","kkkkkkkkkk"],
 frisbee:[".rrrrr.","rrwwwrr",".rrrrr."],
 feather:[".....pp.","....pyyp","....ppy.","...k.p..","..k.....",".k......","k.......","kk......"],
 tv:["o.....o",".o...o.","ooooooo","osssso.","osssso.","ooooooo"],
};
const MAPS={
 cat:{o:'#1a1c2c',w:'#f4f4f4',s:'#94b0c2',p:'#b13e53',e:'#1a1c2c'},
 dog:{o:'#1a1c2c',w:'#c08552',b:'#8b5a3c',e:'#1a1c2c',n:'#1a1c2c',t:'#b13e53'},
 flix:{o:'#1a1c2c',r:'#e22511',h:'#ff7a5c',k:'#15121c',e:'#f4f4f4',m:'#5a0f18',p:'#ff6f86',y:'#ffd41f',w:'#f4f4f4',s:'#c81e10'},
 icon:{r:'#b13e53',k:'#8b5a3c',b:'#3b5dc9',c:'#41a6f6',w:'#f4f4f4',z:'#29366f',o:'#1a1c2c',y:'#ffcd75',s:'#73eff7',d:'#8b5a3c',g:'#38b764'},
 grey:{r:'#566c86'},
 kball:{o:'#1a1c2c',b:'#e22511',g:'#ffd41f',y:'#ef7d57',c:'#ffd41f',r:'#e22511'},
 ball:{r:'#b13e53',w:'#f4f4f4'},yarn:{y:'#b55088',z:'#5d275d'},bone:{w:'#f4f4f4'},mouse:{g:'#94b0c2',k:'#1a1c2c',o:'#b13e53'},
 post:{p:'#8b5a3c',t:'#d9a066',s:'#b5784a'},plush:{o:'#1a1c2c',r:'#e22511',e:'#f4f4f4',k:'#15121c',m:'#5a0f18'},
 wheel:{o:'#94b0c2',k:'#566c86'},bell:{y:'#ffcd75',k:'#1a1c2c'},castle:{p:'#c2d3dd',k:'#1a1c2c'},
 tunnel:{o:'#1a1c2c',b:'#3b5dc9',k:'#29366f'},rock:{k:'#8b5a3c',s:'#ef7d57'},mirror:{o:'#d9a066',c:'#73eff7',w:'#f4f4f4'},
 box:{k:'#8b5a3c',s:'#d9a066'},frisbee:{r:'#b13e53',w:'#ffcd75'},feather:{k:'#8b5a3c',p:'#b55088',y:'#ffcd75'},
 pill:{r:'#b13e53',w:'#f4f4f4'},treat:{k:'#d9a066'},lock:{k:'#566c86',y:'#ffcd75'},gear:{k:'#333c57'},list:{b:'#3b5dc9',w:'#f4f4f4',k:'#566c86'},
 note:{o:'#1a1c2c'},bag:{o:'#8b5a3c',y:'#d9a066',r:'#e22511'},sponge:{y:'#ffcd75',s:'#d9a066'},spray:{k:'#1a1c2c',b:'#41a6f6'},
};
const CAT_COATS=[{w:'#f4f4f4',s:'#94b0c2'},{w:'#ef7d57',s:'#b13e53'},{w:'#566c86',s:'#333c57'},{w:'#ffcd75',s:'#d9a066'},{w:'#333c57',s:'#1a1c2c',o:'#0e0f18',e:'#ffcd75'}];
const DOG_COATS=[{w:'#c08552',b:'#8b5a3c'},{w:'#333c57',b:'#1a1c2c',o:'#0e0f18',e:'#f4f4f4'},{w:'#ffcd75',b:'#c08552'},{w:'#f4f4f4',b:'#94b0c2'},{w:'#8b5a3c',b:'#5a3a26'}];

// ================= GENERATED SPRITES (other species) =================
const E=(cx,cy,rx,ry,c)=>['e',cx,cy,rx,ry,c],Rr=(x,y,w,h,c)=>['r',x,y,w,h,c],P=(x,y,c)=>['p',x,y,c],X=(x,y,w,h)=>['x',x,y,w,h];
const EYE=f=>f==='Z'?'#566c86':'#15121c';
const GEN={
 hamster:{w:12,h:8,lh:1,parts:f=>[E(5.5,4.5,5,3.3,'B'),E(7,5.6,3,1.9,'S'),E(8.2,1.4,1.1,1.1,'B'),E(4.8,1.6,1.1,1.1,'B'),
   ...(f==='Z'?[]:f==='A'?[Rr(3,7,1,1,'A'),Rr(8,7,1,1,'A')]:[Rr(4,7,1,1,'A'),Rr(9,7,1,1,'A')])],
   det:f=>[P(8,1,'A'),P(9,3,EYE(f)),P(11,4,'A'),P(9,5,'#ffb3a7')]},
 rabbit:{w:13,h:12,lh:1,parts:f=>[E(5,8,4.5,3,'B'),E(9.5,5.6,2.8,2.6,'B'),E(8.4,2.2,.95,2.6,'B'),E(10.6,2.2,.95,2.6,'B'),E(1,7,1.4,1.4,'#f4f4f4'),E(5.5,9,2.6,1.5,'S'),
   ...(f==='Z'?[]:f==='A'?[Rr(3,11,2,1,'B'),Rr(7,11,2,1,'B')]:[Rr(2,11,2,1,'B'),Rr(8,11,2,1,'B')])],
   det:f=>[P(8,1,'A'),P(8,2,'A'),P(10,1,'A'),P(10,2,'A'),P(10,5,EYE(f)),P(12,6,'A')]},
 squirrel:{w:14,h:12,lh:1,parts:f=>[E(3,5,2.8,4.6,'B'),E(3.2,5,1.4,3.4,'S'),E(8,8,3.2,3,'B'),E(10.5,4.6,2.6,2.4,'B'),E(10,1.6,.9,1.3,'B'),E(9,8.6,1.6,2,'S'),
   ...(f==='Z'?[]:f==='A'?[Rr(7,11,1,1,'B'),Rr(10,11,1,1,'B')]:[Rr(6,11,1,1,'B'),Rr(11,11,1,1,'B')])],
   det:f=>[P(11,4,EYE(f)),P(13,5,'#15121c'),P(10,1,'A')]},
 hedgehog:{w:14,h:9,lh:1,parts:f=>[E(6,5,5.6,3.6,'B'),P(2,1,'B'),P(4,0,'B'),P(6,0,'B'),P(8,0,'B'),P(10,1,'B'),P(1,3,'B'),E(11.2,6,2.4,1.8,'S'),
   ...(f==='Z'?[]:f==='A'?[Rr(4,8,1,1,'S'),Rr(9,8,1,1,'S')]:[Rr(5,8,1,1,'S'),Rr(10,8,1,1,'S')])],
   det:f=>[P(3,2,'A'),P(5,1,'A'),P(7,1,'A'),P(9,2,'A'),P(4,4,'A'),P(7,3,'A'),P(12,5,EYE(f)),P(13,6,'#15121c')]},
 fennec:{w:16,h:12,lh:2,parts:f=>[E(2.6,7.5,2.4,1.6,'B'),P(0,7,'S'),P(0,8,'S'),E(7.5,8,4.3,2.4,'B'),E(12,6,2.4,2.2,'B'),E(10.6,2.4,1,2.6,'B'),E(13.3,2.4,1,2.6,'B'),E(14.3,6.9,1.3,.9,'B'),E(8,9,2.6,1,'S'),
   ...(f==='Z'?[]:f==='A'?[Rr(4,10,1,2,'B'),Rr(9,10,1,2,'B')]:[Rr(5,10,1,2,'B'),Rr(10,10,1,2,'B')])],
   det:f=>[P(10,2,'A'),P(10,3,'A'),P(13,2,'A'),P(13,3,'A'),P(12,5,EYE(f)),P(15,7,'#15121c')]},
 chameleon:{w:16,h:10,lh:2,parts:f=>[E(2.5,6.5,2.1,2.1,'B'),X(2,6,1,1),Rr(3,4,3,2,'B'),E(8,5,4.5,2.8,'B'),E(12.8,4.6,2.4,2.3,'B'),P(12,1,'B'),P(11,2,'B'),
   ...(f==='Z'?[]:f==='A'?[Rr(6,8,1,2,'B'),Rr(10,8,1,2,'B')]:[Rr(5,8,1,2,'B'),Rr(11,8,1,2,'B')])],
   det:f=>[P(13,3,'S'),P(14,3,'S'),P(13,4,'S'),P(14,4,EYE(f)),P(6,4,'S'),P(8,3,'S'),P(10,4,'S'),P(7,6,'A'),P(9,6,'A'),P(14,6,'#15121c')]},
 redpanda:{w:15,h:11,lh:2,parts:f=>[E(2.3,6.5,2.3,1.9,'B'),E(7,7,4.5,2.6,'B'),E(11.5,4.6,2.6,2.5,'B'),E(10,2,1,1,'B'),E(13,2,1,1,'B'),E(7,8.6,3,1,'#3a2420'),
   ...(f==='Z'?[]:f==='A'?[Rr(5,9,1,2,'#3a2420'),Rr(9,9,1,2,'#3a2420')]:[Rr(4,9,1,2,'#3a2420'),Rr(10,9,1,2,'#3a2420')])],
   det:f=>[P(1,6,'S'),P(3,6,'S'),P(2,7,'S'),P(10,2,'A'),P(13,2,'A'),P(11,5,'A'),P(13,5,'A'),P(12,6,'A'),P(12,4,EYE(f)),P(14,5,'#15121c')]},
 bird:{w:10,h:9,lh:0,parts:f=>[Rr(0,6,2,1,'B'),Rr(0,7,1,1,'B'),E(4.5,5,3.3,2.7,'B'),E(6.6,2.6,2,2,'S'),f==='B'?E(3.4,2.6,2,1.3,'A'):E(3.6,5,2,1.3,'A'),
   ...(f==='Z'?[]:[Rr(4,8,1,1,'#ef7d57'),Rr(6,8,1,1,'#ef7d57')])],
   det:f=>[P(9,3,'#ef7d57'),P(7,2,EYE(f))]},
 tarantula:{w:14,h:7,lh:2,parts:f=>[E(4,3.5,3.2,2.4,'B'),E(9,4,2.2,1.8,'B'),
   ...(f==='Z'?[]:f==='A'?[Rr(5,5,1,2,'S'),Rr(7,5,1,2,'S'),Rr(9,5,1,2,'S'),Rr(11,5,1,2,'S'),P(4,6,'S'),P(12,4,'S'),P(13,5,'S'),P(13,6,'S')]:[Rr(6,5,1,2,'S'),Rr(8,5,1,2,'S'),Rr(10,5,1,2,'S'),Rr(12,5,1,2,'S'),P(3,6,'S'),P(12,3,'S'),P(13,4,'S')])],
   det:f=>[P(10,3,f==='Z'?'#566c86':'#e22511'),P(11,3,f==='Z'?'#566c86':'#e22511'),P(3,2,'A'),P(5,2,'A'),P(4,4,'A'),P(6,5,'A'),P(10,6,'A')]},
 snake:{w:16,h:6,lh:0,parts:f=>{const ys=f==='B'?[3.5,4,3.5,3]:[4,3.4,4,3];return [E(3,ys[0],3,1.5,'B'),E(7,ys[1],3,1.5,'B'),E(11,ys[2],2.6,1.5,'B'),E(14,ys[3],1.8,1.5,'B')];},
   det:f=>{const ys=f==='B'?[3,4,3,3]:[4,3,4,3];return [P(2,ys[0],'S'),P(6,ys[1],'S'),P(8,ys[1],'S'),P(11,ys[2],'S'),P(4,ys[0]-1,'A'),P(10,ys[2]-1,'A'),P(14,ys[3]-1,EYE(f)),...(f==='A'?[P(16,3,'#e22511')]:[])];}},
 shark:{w:16,h:7,lh:0,parts:f=>[...(f==='B'?[Rr(0,2,2,3,'B')]:[Rr(0,1,1,2,'B'),Rr(0,4,1,2,'B'),Rr(1,2,1,3,'B')]),E(8,3.5,6,2.4,'B'),E(9,4.6,4.5,1.2,'S'),P(7,0,'B'),Rr(6,1,3,1,'B'),P(9,6,'B')],
   det:f=>[P(12,3,EYE(f)),P(10,3,'A'),P(10,4,'A'),P(13,5,'A')]},
 turtle:{w:14,h:8,lh:1,parts:f=>[E(6,4,5,3.3,'B'),Rr(1,6,10,1,'S'),E(12,5,1.9,1.6,'S'),
   ...(f==='Z'?[]:f==='A'?[Rr(2,7,2,1,'S'),Rr(8,7,2,1,'S')]:[Rr(3,7,2,1,'S'),Rr(9,7,2,1,'S')])],
   det:f=>[P(4,2,'A'),P(7,2,'A'),P(5,4,'A'),P(8,4,'A'),P(3,4,'A'),P(6,3,'A'),P(13,4,EYE(f))]},
 owl:{w:10,h:11,lh:0,parts:f=>[E(5,6.4,4,4.4,'B'),E(5,7.6,2.4,2.8,'S'),P(1,1,'B'),P(8,1,'B'),Rr(1,2,8,2,'B'),
   ...(f==='B'?[Rr(0,4,1,4,'A'),Rr(9,4,1,4,'A')]:[]),...(f==='Z'?[]:[Rr(3,10,1,1,'#ef7d57'),Rr(6,10,1,1,'#ef7d57')])],
   det:f=>f==='Z'?[Rr(2,4,2,1,'#15121c'),Rr(6,4,2,1,'#15121c'),P(4,5,'#ef7d57'),P(5,5,'#ef7d57')]:[P(2,3,'#ffcd75'),P(3,3,'#ffcd75'),P(2,4,'#ffcd75'),P(3,4,'#15121c'),P(6,3,'#ffcd75'),P(7,3,'#ffcd75'),P(6,4,'#15121c'),P(7,4,'#ffcd75'),P(4,5,'#ef7d57'),P(5,5,'#ef7d57'),P(4,7,'A'),P(6,8,'A')]},
 axolotl:{w:14,h:7,lh:0,parts:f=>[...(f==='B'?[Rr(0,2,2,2,'B')]:[Rr(0,3,2,2,'B')]),E(6.5,4,4.6,1.9,'B'),E(11,3.4,2.5,2.3,'B'),P(9,0,'A'),P(9,1,'A'),P(13,0,'A'),P(13,1,'A'),P(11,0,'A'),
   ...(f==='A'?[Rr(4,6,1,1,'B'),Rr(8,6,1,1,'B')]:[Rr(5,6,1,1,'B'),Rr(9,6,1,1,'B')])],
   det:f=>[P(12,3,EYE(f)),P(11,4,'S'),P(12,4,'S'),P(5,3,'S'),P(7,3,'S')]},
 fish:{w:11,h:6,lh:0,parts:f=>[...(f==='B'?[Rr(0,2,1,2,'A'),Rr(1,1,1,4,'A')]:[Rr(0,1,1,1,'A'),Rr(0,2,2,2,'A'),Rr(0,4,1,1,'A')]),E(5.6,3,3.8,2.3,'B'),P(5,0,'A'),Rr(5,1,1,4,'S')],
   det:f=>[P(8,2,EYE(f))]},
};
const SP={
 cat:{n:'Kedi',lv:1,hab:'floor',price:150,spd:20,sc:2,tr:['nazli','uykucu','merakli'],d:'Bağımsız ve nazlı. Banyoyu sevmez.',r:{c:.8},coats:CAT_COATS,names:['Pamuk','Minnoş','Tarçın','Duman','Boncuk','Zeytin','Mırmır','Şeker']},
 dog:{n:'Köpek',lv:1,hab:'floor',price:150,spd:26,sc:2,tr:['enerjik','obur','sakin'],d:'Sadık ve enerjik. Bahçeye bayılır.',r:{c:1.2},coats:DOG_COATS,names:['Fındık','Karabaş','Çomar','Paşa','Kömür','Limon','Zıpzıp','Bulut']},
 hamster:{n:'Hamster',lv:2,hab:'floor',price:90,spd:15,sc:2,tr:['obur','uykucu','oyuncu'],d:'Minik ve tombul. Çarkta koşmaya bayılır.',r:{h:1.2},
   coats:[{B:'#e0a560',S:'#f4f4f4',A:'#ffb3a7'},{B:'#f4f4f4',S:'#ffe9d6',A:'#ffb3a7'},{B:'#8b5a3c',S:'#d9a066',A:'#ffb3a7'},{B:'#94b0c2',S:'#f4f4f4',A:'#ffb3a7'}],names:['Fıstık','Tombik','Mısır','Bıdık','Ponçik','Nohut']},
 fish:{n:'Balık',lv:3,hab:'tank',price:60,sc:1,tr:['sakin','merakli','sosyal'],d:'Akvaryumda yaşar. Suyu temiz tutmak lazım.',r:{h:.7,c:1.3,e:.5,hp:.7},
   coats:[{B:'#ef7d57',S:'#f4f4f4',A:'#b13e53'},{B:'#41a6f6',S:'#ffcd75',A:'#29366f'},{B:'#ffcd75',S:'#ef7d57',A:'#d9a066'},{B:'#b55088',S:'#73eff7',A:'#5d275d'}],names:['Nemo','Pulcuk','Dalga','Kabarcık','Mercan','Yüzgeç']},
 bird:{n:'Muhabbet kuşu',lv:5,hab:'cage',price:120,sc:1,tr:['sosyal','oyuncu','nazli'],d:'Kafeste yaşar, mutluyken odada uçar.',r:{c:.7,hp:1.1},
   coats:[{B:'#38b764',S:'#ffcd75',A:'#257179'},{B:'#41a6f6',S:'#f4f4f4',A:'#29366f'},{B:'#ffcd75',S:'#fff2b0',A:'#d9a066'},{B:'#f4f4f4',S:'#c2d3dd',A:'#94b0c2'}],names:['Cikcik','Maviş','Limoncu','Tüy','Şakrak','Pıtır']},
 rabbit:{n:'Tavşan',lv:7,hab:'floor',price:150,spd:18,sc:2,tr:['utangac','obur','oyuncu'],d:'Yumuşacık ve utangaç. Bahçede çok mutlu.',r:{},
   coats:[{B:'#f4f4f4',S:'#ffe9d6',A:'#ffb3a7'},{B:'#c08552',S:'#ffcd75',A:'#ffb3a7'},{B:'#566c86',S:'#94b0c2',A:'#ffb3a7'},{B:'#333c57',S:'#566c86',A:'#ffb3a7'}],names:['Pofuduk','Havuç','Kar','Bıcır','Pamukçuk','Zıpır']},
 squirrel:{n:'Sincap',lv:10,hab:'floor',price:180,spd:30,sc:2,tr:['enerjik','merakli','obur'],d:'Yerinde duramaz, her şeyi merak eder.',r:{e:1.2},
   coats:[{B:'#c0532d',S:'#ffcd75',A:'#ffb3a7'},{B:'#8b5a3c',S:'#d9a066',A:'#ffb3a7'},{B:'#566c86',S:'#c2d3dd',A:'#ffb3a7'}],names:['Fındıkkıran','Ceviz','Palamut','Çıtır','Kozalak']},
 turtle:{n:'Kaplumbağa',lv:14,hab:'terra',price:220,sc:1,tr:['sakin','uykucu','utangac'],d:'Teraryumda ağır ağır gezer. Çok sabırlıdır, ihmale uzun dayanır.',r:{h:.6,c:.7,e:.6,hp:.6},
   coats:[{B:'#38b764',S:'#a7f070',A:'#257179'}],names:['Tosbik','Yavaş','Kabuk','Leblebi','Taşbebek']},
 hedgehog:{n:'Kirpi',lv:6,ex:1,gem:40,hab:'floor',price:300,spd:12,sc:2,tr:['utangac','gece','sakin'],d:'Dikenli ama tatlı. Geceleri daha hareketli.',r:{},
   coats:[{B:'#6b4430',S:'#f0d9b5',A:'#c9a27a'},{B:'#94b0c2',S:'#f4f4f4',A:'#f4f4f4'},{B:'#8b5a3c',S:'#ffe9d6',A:'#d9a066'}],vn:['Orman','Kar','Kestane'],names:['Diken','İğneli','Topik','Kestane']},
 fennec:{n:'Fennek tilkisi',lv:11,ex:1,gem:60,hab:'floor',price:400,spd:32,sc:2,tr:['enerjik','merakli','gece'],d:'Kocaman kulaklı çöl tilkisi. Bahçede kazıp altın bulur.',r:{h:1.1},
   coats:[{B:'#e8c27a',S:'#fff2d9',A:'#ffb3a7'},{B:'#f0d9b5',S:'#ffffff',A:'#ffb3a7'},{B:'#d9a066',S:'#ffe9d6',A:'#ffb3a7'}],vn:['Çöl','Kar','Bal'],names:['Kum','Serap','Kulakçık','Vaha']},
 tarantula:{n:'Tarantula',lv:9,ex:1,gem:50,hab:'terra',sc:1,tr:['sakin','gece','utangac'],d:'Teraryumda yaşar. Sessiz, sakin ve tüylü.',r:{h:.6,c:.8,e:.7,hp:.8},
   coats:[{B:'#3a2420',S:'#5a3a26',A:'#ef7d57'},{B:'#1a1c2c',S:'#333c57',A:'#41a6f6'},{B:'#5d275d',S:'#7a3a7a',A:'#ffcd75'}],vn:['Kahverengi','Kobalt mavisi','Mor'],names:['Sekizbacak','Tüylü','Ağcı','Gece']},
 snake:{n:'Mısır yılanı',lv:13,ex:1,gem:70,hab:'terra',sc:1,tr:['sakin','merakli','gece'],d:'Teraryumda kıvrılır. Az yer ama düzenli beslenmeli.',r:{h:.7,c:.8,e:.7,hp:.8},
   coats:[{B:'#ef7d57',S:'#b13e53',A:'#ffcd75'},{B:'#38b764',S:'#257179',A:'#a7f070'},{B:'#f4f4f4',S:'#ffcd75',A:'#ffb3a7'}],vn:['Mısır','Zümrüt','Albino'],names:['Kıvrık','Tıslak','Spagetti','Zigzag']},
 shark:{n:'Bambu köpek balığı',lv:19,ex:1,gem:90,hab:'tank',sc:1,tr:['enerjik','obur','sakin'],d:'Akvaryumun yeni patronu! Balıklar ondan çekinir, kale onları korur.',r:{h:1.4,c:1.2,e:.8,hp:.9},
   coats:[{B:'#566c86',S:'#f4f4f4',A:'#333c57'},{B:'#94b0c2',S:'#f4f4f4',A:'#566c86'},{B:'#c2a070',S:'#fff2d9',A:'#8b5a3c'}],vn:['Gri','Buz','Kum'],names:['Dişli','Jaws','Yüzgeç','Kaptan']},
 chameleon:{n:'Bukalemun',lv:16,ex:1,gem:75,hab:'floor',price:500,spd:7,sc:2,tr:['sakin','utangac','merakli'],d:'Ruh haline göre renk değiştirir: yeşilse mutlu!',r:{h:.8},
   coats:[{B:'#38b764',S:'#a7f070',A:'#257179'}],vn:['Peçeli'],names:['Kamuflaj','Gökkuşağı','Yeşilim','Renkli']},
 owl:{n:'Baykuş',lv:22,ex:1,gem:100,hab:'cage',sc:1,tr:['gece','sakin','merakli'],d:'Gece uyanır, gündüz kafesinde uyuklar. Çatı katını çok sever.',r:{c:.7,hp:.9},
   coats:[{B:'#c08552',S:'#f4f4f4',A:'#8b5a3c'},{B:'#f4f4f4',S:'#ffffff',A:'#94b0c2'},{B:'#8b5a3c',S:'#d9a066',A:'#5a3a26'}],vn:['Peçeli','Kar','Boynuzlu'],names:['Bilge','Hu Hu','Gececi','Fıstık']},
 axolotl:{n:'Aksolotl',lv:28,ex:1,gem:130,hab:'tank',sc:1,tr:['sakin','oyuncu','utangac'],d:'Hep gülümseyen su ejderhası. Çok nadir, akvaryumun yıldızı!',r:{h:.8,c:1.1,e:.7,hp:.8},
   coats:[{B:'#ffb3c8',S:'#e8829e',A:'#e22511'},{B:'#ffcd75',S:'#d9a066',A:'#ef7d57'},{B:'#333c57',S:'#566c86',A:'#b55088'}],vn:['Pembe','Altın','Gece'],names:['Gülücük','Ejder','Pembiş','Vak']},
 redpanda:{n:'Kızıl panda',lv:25,ex:1,gem:120,hab:'floor',price:700,spd:16,sc:2,tr:['uykucu','oyuncu','sosyal'],d:'Çok nadir ve çok sevimli. Bağı hızla güçlenir.',r:{},bondX:1.6,
   coats:[{B:'#c0532d',S:'#8e3a1e',A:'#f4f4f4'},{B:'#d9693a',S:'#9c4424',A:'#f4f4f4'},{B:'#b5452a',S:'#7a2e18',A:'#ffe9d6'}],vn:['Himalaya','Ateş','Bambu'],names:['Kiraz','Bambu','Alev','Pançi']},
};
const RAR=[{n:'Yaygın',c:'#94b0c2',w:70,x:1},{n:'Sıradışı',c:'#38b764',w:22,x:1.5},{n:'Nadir',c:'#41a6f6',w:7,x:2.5},{n:'Efsanevi',c:'#ffcd75',w:1,x:4}];
const BREEDS={
 cat:[{n:'Sokak kedisi',r:0,coat:{w:'#f4f4f4',s:'#94b0c2'}},{n:'Tekir',r:0,coat:{w:'#c08552',s:'#8b5a3c'}},{n:'Sarman',r:0,coat:{w:'#ef7d57',s:'#b13e53'}},
   {n:'Kara kedi',r:0,coat:{w:'#333c57',s:'#1a1c2c',o:'#0e0f18',e:'#ffcd75'}},{n:'British Shorthair',r:1,coat:{w:'#7d8fa3',s:'#566c86',e:'#ef7d57'}},
   {n:'Ankara kedisi',r:1,coat:{w:'#ffffff',s:'#c2d3dd',e:'#d9a066'}},{n:'Siyam',r:2,coat:{w:'#f0e0c8',s:'#5a3a26',e:'#41a6f6'}},
   {n:'Sfenks',r:2,coat:{w:'#e8b4a0',s:'#c98c7a',p:'#b13e53'}},{n:'Van kedisi',r:3,coat:{w:'#ffffff',s:'#ffcd75',e:'#41a6f6'}}],
 dog:[{n:'Sokak köpeği',r:0,coat:{w:'#c08552',b:'#8b5a3c'}},{n:'Golden',r:0,coat:{w:'#e8b45a',b:'#c08552'}},{n:'Karabaş',r:0,coat:{w:'#333c57',b:'#1a1c2c',o:'#0e0f18',e:'#f4f4f4'}},
   {n:'Beagle',r:1,coat:{w:'#f4f4f4',b:'#8b5a3c'}},{n:'Kangal',r:1,coat:{w:'#d9b98a',b:'#1a1c2c'}},{n:'Husky',r:2,coat:{w:'#c2d3dd',b:'#566c86',e:'#41a6f6'}},
   {n:'Pug',r:2,coat:{w:'#e8c890',b:'#1a1c2c'}},{n:'Dalmaçyalı',r:3,coat:{w:'#ffffff',b:'#1a1c2c'}}],
 hamster:[{n:'Suriye hamsteri',r:0,coat:{B:'#e0a560',S:'#f4f4f4',A:'#ffb3a7'}},{n:'Cüce hamster',r:0,coat:{B:'#94b0c2',S:'#f4f4f4',A:'#ffb3a7'}},
   {n:'Panda hamster',r:1,coat:{B:'#f4f4f4',S:'#ffe9d6',A:'#ffb3a7'}},{n:'Roborovski',r:2,coat:{B:'#d9a066',S:'#fff2d9',A:'#ffb3a7'}},{n:'Altın hamster',r:3,coat:{B:'#ffcd75',S:'#fff2b0',A:'#ef7d57'}}],
 fish:[{n:'Japon balığı',r:0,coat:{B:'#ef7d57',S:'#ffcd75',A:'#b13e53'}},{n:'Lepistes',r:0,coat:{B:'#41a6f6',S:'#ffcd75',A:'#29366f'}},
   {n:'Palyaço balığı',r:1,coat:{B:'#ef7d57',S:'#f4f4f4',A:'#b13e53'}},{n:'Beta',r:2,coat:{B:'#b55088',S:'#73eff7',A:'#5d275d'}},{n:'Koi',r:3,coat:{B:'#f4f4f4',S:'#e22511',A:'#ffcd75'}}],
 bird:[{n:'Muhabbet kuşu',r:0,coat:{B:'#38b764',S:'#ffcd75',A:'#257179'}},{n:'Mavi muhabbet',r:0,coat:{B:'#41a6f6',S:'#f4f4f4',A:'#29366f'}},
   {n:'Sultan papağanı',r:1,coat:{B:'#c2d3dd',S:'#ffcd75',A:'#566c86'}},{n:'Cennet papağanı',r:2,coat:{B:'#ef7d57',S:'#ffcd75',A:'#38b764'}},{n:'Ara papağanı',r:3,coat:{B:'#e22511',S:'#ffcd75',A:'#41a6f6'}}],
 rabbit:[{n:'Hollanda tavşanı',r:0,coat:{B:'#f4f4f4',S:'#ffe9d6',A:'#ffb3a7'}},{n:'Kahverengi tavşan',r:0,coat:{B:'#c08552',S:'#ffcd75',A:'#ffb3a7'}},
   {n:'Aslan baş',r:1,coat:{B:'#ffcd75',S:'#fff2d9',A:'#ffb3a7'}},{n:'Mini lop',r:2,coat:{B:'#c2d3dd',S:'#f4f4f4',A:'#ffb3a7'}},{n:'Rex',r:3,coat:{B:'#333c57',S:'#566c86',A:'#ffb3a7'}}],
 squirrel:[{n:'Kızıl sincap',r:0,coat:{B:'#c0532d',S:'#ffcd75',A:'#ffb3a7'}},{n:'Gri sincap',r:1,coat:{B:'#566c86',S:'#c2d3dd',A:'#ffb3a7'}},
   {n:'Kara sincap',r:2,coat:{B:'#333c57',S:'#566c86',A:'#ffb3a7'}},{n:'Uçan sincap',r:3,coat:{B:'#94b0c2',S:'#f4f4f4',A:'#ffb3a7'}}],
 turtle:[{n:'Su kaplumbağası',r:0,coat:{B:'#38b764',S:'#a7f070',A:'#257179'}},{n:'Kara kaplumbağası',r:0,coat:{B:'#8b5a3c',S:'#d9a066',A:'#5a3a26'}},
   {n:'Yıldız kaplumbağası',r:1,coat:{B:'#333c57',S:'#ffcd75',A:'#ffcd75'}},{n:'Leopar kaplumbağası',r:2,coat:{B:'#e8c27a',S:'#d9a066',A:'#3a2420'}},{n:'Altın kaplumbağa',r:3,coat:{B:'#ffcd75',S:'#fff2b0',A:'#ef7d57'}}],
};
const TR={
 nazli:{n:'Nazlı',d:'Sevilmezse çabuk küser, sevgiye çok iyi karşılık verir.',m:{petJoy:1.8,happyDecay:1.25}},
 uykucu:{n:'Uykucu',d:'Enerjisi yavaş biter, uykuya bayılır.',m:{energyDecay:.6,sleepGain:1.3}},
 merakli:{n:'Meraklı',d:'Oyuncaklara bayılır, oyuncakla daha çok mutlu olur.',m:{toyJoy:1.7}},
 enerjik:{n:'Enerjik',d:'Oyuna doyamaz, enerjisi hızlı biter.',m:{energyDecay:1.35,playJoy:1.5}},
 obur:{n:'Obur',d:'Çabuk acıkır ama yemek onu çok mutlu eder.',m:{hungerDecay:1.3,foodJoy:2.2}},
 sakin:{n:'Sakin',d:'Kolay huysuzlanmaz, ihmale daha uzun dayanır.',m:{happyDecay:.75,patience:1.4}},
 oyuncu:{n:'Oyuncu',d:'Seninle ve oyuncaklarla oynamaya bayılır.',m:{playJoy:1.5,toyJoy:1.3}},
 utangac:{n:'Utangaç',d:'Sevgiye yavaş ısınır ama bağı çok güçlüdür.',m:{petJoy:.8,bondGain:1.6}},
 sosyal:{n:'Sosyal',d:'Başka dostlarla vakit geçirmeyi çok sever.',m:{socialJoy:2,happyDecay:.9}},
 gece:{n:'Gece kuşu',d:'Geceleri uyumaz, gündüz şekerleme yapar.',m:{energyDecay:.85}},
};
const TOYS={
 ball:{n:'Top',p:30,lv:1,likes:['dog','fennec','redpanda'],d:'Peşinden koşulacak bir top.'},
 yarn:{n:'Yün yumağı',p:30,lv:1,likes:['cat'],d:'Kediler için klasik.'},
 wheel:{n:'Koşu çarkı',p:40,lv:2,likes:['hamster','squirrel','hedgehog'],d:'Küçük dostlar için sonsuz koşu.'},
 castle:{n:'Akvaryum kalesi',p:40,lv:3,likes:['fish','axolotl'],hab:'tank',d:'Balıklar saklanır; köpek balığından korur.'},
 bone:{n:'Kemik',p:45,lv:4,likes:['dog'],d:'Uzun süre oyalar.'},
 bell:{n:'Kuş zili',p:40,lv:5,likes:['bird','owl'],hab:'cage',d:'Kafeste çınlayan neşe.'},
 mouse:{n:'Oyuncak fare',p:45,lv:6,likes:['cat','fennec'],d:'Avcı ruhunu uyandırır.'},
 post:{n:'Tırmalama direği',p:70,lv:8,likes:['cat','squirrel','redpanda','chameleon'],d:'Tırmanmayı sevenler için.'},
 tunnel:{n:'Oyun tüneli',p:60,lv:9,likes:['hamster','rabbit','hedgehog','fennec'],d:'Saklanmaya ve koşturmaya birebir.'},
 plush:{n:'Flix peluş',p:90,lv:12,likes:'floor',d:'Herkesin favorisi.'},
 rock:{n:'Isı taşı',p:55,lv:13,likes:['tarantula','snake','turtle'],hab:'terra',d:'Teraryumdakiler üstünde ısınmaya bayılır.'},
 mirror:{n:'Kuş aynası',p:50,lv:15,likes:['bird','owl'],hab:'cage',d:'Kuşlar aynadaki arkadaşıyla saatlerce sohbet eder.'},
 box:{n:'Karton kutu',p:35,lv:17,likes:['cat','fennec','redpanda','hedgehog'],d:'Pahalı oyuncaklardan bile daha çok sevilir!'},
 frisbee:{n:'Frizbi',p:70,lv:20,likes:['dog','fennec','squirrel'],d:'Havada yakalamak için. Bahçede çok eğlenceli.'},
 feather:{n:'Tüylü olta',p:60,lv:26,likes:['cat','fennec','hedgehog','redpanda'],d:'Ucundaki tüy uçuştukça avcılar zıplar.'},
};
// Decorations: one of each per room. Every decoration in a room makes the pets there lose happiness 5% slower (max 4).
const DECOR={
 plant:{n:'Saksı çiçeği',room:'salon',lv:3,p:60,d:'Salona biraz yeşillik.'},
 shelf:{n:'Kitaplık',room:'salon',lv:8,p:150,d:'Flix\'in macera kitapları burada.'},
 sofa:{n:'Koltuk',room:'salon',lv:2,p:80,fur:1,d:'Dostlar üstünde kestirir. Mutsuz bir kedi arkasına saklanabilir.'},
 trophy:{n:'Flix kupası',room:'salon',lv:30,p:0,d:'30. seviyenin ödülü: usta bakıcı kupası!'},
 flowers:{n:'Çiçek tarhı',room:'bahce',lv:5,p:80,d:'Rengarenk çiçekler.'},
 pond:{n:'Süs havuzu',room:'bahce',lv:10,p:180,d:'Küçük bir havuz, kurbağalı.'},
 swing:{n:'Salıncak',room:'bahce',lv:18,p:200,d:'Ağaca asılı tahta salıncak.'},
 birdhouse:{n:'Kuş evi',room:'bahce',lv:21,p:150,d:'Serçeler misafir olur.'},
 cushions:{n:'Minder yığını',room:'cati',lv:12,p:120,d:'Çatı katında şekerleme keyfi.'},
 lights:{n:'Yıldız lambaları',room:'cati',lv:15,p:160,d:'Tavana asılı ışıl ışıl lambalar.'},
 telescope:{n:'Teleskop',room:'cati',lv:20,p:300,d:'Yıldız Avı\'nda altın yıldızlar iki kat sık düşer.'},
 chest:{n:'Oyuncak sandığı',room:'cati',lv:23,p:250,d:'Eski oyuncaklarla dolu bir sandık.'},
 hammock:{n:'Hamak',room:'bahce',lv:24,p:220,d:'İki direk arasında sallanan bir hamak.'},
 gramophone:{n:'Gramofon',room:'cati',lv:27,p:260,d:'Eski plaklardan neşeli şarkılar çalar.'},
 statue:{n:'Flix heykeli',room:'bahce',lv:29,p:300,d:'Bahçenin ortasında taştan bir Flix!'},
};
// Wallpaper and floor themes per room (cosmetic). Bought once, switched for free. A few special ones cost gems.
const WALLS={
 salon:[{id:'s0',n:'Klasik mavi',lv:1,p:0,w:'#29366f',a:'#2f3d78',pat:'stripe',f:'#d9a066',l:'#b5784a',fp:'boards'},
  {id:'s1',n:'Nane yeşili',lv:3,p:120,w:'#257179',a:'#38b764',pat:'dots',f:'#c2d3dd',l:'#94b0c2',fp:'tiles'},
  {id:'s2',n:'Şeker pembe',lv:7,p:150,w:'#b55088',a:'#e8829e',pat:'hearts',f:'#f4f4f4',l:'#c2d3dd',fp:'check'},
  {id:'s4',n:'Gökkuşağı',lv:8,g:25,w:'#f4f4f4',a:'#f4f4f4',pat:'rainbow',f:'#c2d3dd',l:'#94b0c2',fp:'check'},
  {id:'s3',n:'Güneşli sarı',lv:11,p:180,w:'#ffcd75',a:'#ef7d57',pat:'stripe',f:'#8b5a3c',l:'#5a3a26',fp:'boards'},
  {id:'s7',n:'Uzay',lv:15,g:40,w:'#1a1c2c',a:'#73eff7',pat:'space',f:'#566c86',l:'#333c57',fp:'tiles'},
  {id:'s5',n:'Gece gökyüzü',lv:24,p:220,w:'#29366f',a:'#ffcd75',pat:'stars',f:'#333c57',l:'#1a1c2c',fp:'boards'},
  {id:'s6',n:'Altın yıldızlar',lv:29,p:300,w:'#b13e53',a:'#ffcd75',pat:'stars',f:'#ffcd75',l:'#d9a066',fp:'tiles'}],
 cati:[{id:'c0',n:'Ahşap',lv:12,p:0,w:'#6b4430',a:'#5a3a26',pat:'planks',f:'#a86b45',l:'#8b5a3c',fp:'boards'},
  {id:'c3',n:'Deniz dalgası',lv:12,g:30,w:'#3b5dc9',a:'#73eff7',pat:'waves',f:'#ffcd75',l:'#d9a066',fp:'boards'},
  {id:'c1',n:'Lavanta',lv:13,p:140,w:'#5d275d',a:'#b55088',pat:'dots',f:'#c2d3dd',l:'#94b0c2',fp:'tiles'},
  {id:'c2',n:'Orman',lv:18,p:160,w:'#257179',a:'#38b764',pat:'stripe',f:'#8b5a3c',l:'#5a3a26',fp:'boards'},
  {id:'c4',n:'Kar taneleri',lv:26,p:200,w:'#94b0c2',a:'#f4f4f4',pat:'snow',f:'#f4f4f4',l:'#c2d3dd',fp:'check'}]};
const wallOf=r=>{const L=WALLS[r];if(!L)return null;const id=S.wall&&S.wall[r];return L.find(w=>w.id===id)||L[0];};
const wallOwned=w=>(!w.p&&!w.g)||S.walls.includes(w.id);
// one fill function for the room and for the shop picture
function drawWallPat(Q,w,x0,y0,W,H){Q(x0,y0,W,H,w.w);const a=w.a;
  if(w.pat==='stripe')for(let x=2;x<W;x+=8)Q(x0+x,y0,2,H,a);
  else if(w.pat==='planks')for(let x=3;x<W;x+=9)Q(x0+x,y0,1,H,a);
  else if(w.pat==='dots')for(let y=4;y<H;y+=8)for(let x=((y/8|0)%2?2:6);x<W;x+=8)Q(x0+x,y0+y,2,2,a);
  else if(w.pat==='hearts')for(let y=4;y<H-2;y+=10)for(let x=((y/10|0)%2?3:8);x<W-2;x+=10){Q(x0+x,y0+y,1,1,a);Q(x0+x+2,y0+y,1,1,a);Q(x0+x,y0+y+1,3,1,a);Q(x0+x+1,y0+y+2,1,1,a);}
  else if(w.pat==='rainbow'){const cs=['#e8829e','#ffcd75','#a7f070','#73eff7','#b3a4f0'];for(let x=0,i=0;x<W;x+=4,i++)Q(x0+x,y0,4,H,cs[i%5]);}
  else if(w.pat==='stars'||w.pat==='space'||w.pat==='snow'){for(let y=3;y<H-2;y+=9)for(let x=((y/9|0)%2?4:9)+((y*7)%3);x<W-2;x+=11){
      if(w.pat==='snow'){Q(x0+x,y0+y,1,3,a);Q(x0+x-1,y0+y+1,3,1,a);}else if((x+y)%3){Q(x0+x,y0+y,1,1,a);}else{Q(x0+x,y0+y,1,1,a);Q(x0+x-1,y0+y+1,3,1,a);Q(x0+x,y0+y+2,1,1,a);}}
    if(w.pat==='space'&&W>40){Q(x0+70,y0+48,6,6,'#ef7d57');Q(x0+71,y0+47,4,8,'#ef7d57');Q(x0+66,y0+51,14,1,'#ffcd75');Q(x0+104,y0+56,4,4,'#a7f070');Q(x0+105,y0+55,2,6,'#a7f070');}
    else if(w.pat==='space'){Q(x0+W-10,y0+4,4,4,'#ef7d57');Q(x0+W-12,y0+6,8,1,'#ffcd75');}}
  else if(w.pat==='waves')for(let y=6;y<H;y+=9)for(let x=0;x<W;x+=6){Q(x0+x,y0+y+((x/6|0)%2),4,1,a);}}
function drawFloorPat(Q,w,x0,y0,W,H,step){Q(x0,y0,W,H,w.f);const l=w.l;
  if(w.fp==='tiles'){for(let y=step-1;y<H;y+=step)Q(x0,y0+y,W,1,l);for(let x=0;x<W;x+=12)Q(x0+x,y0,1,H,l);}
  else if(w.fp==='check'){for(let y=0;y<H;y+=step)for(let x=((y/step|0)%2)*8;x<W;x+=16)Q(x0+x,y0+y,8,Math.min(step,H-y),l);}
  else for(let y=step-2;y<H;y+=step){Q(x0,y0+y,W,1,l);const off=((y0+y)/step|0)%2?0:18;for(let x=off;x<W;x+=36)Q(x0+x,y0+y-step+1,1,step-1,l);}}
const ROOMS={salon:{n:'Salon',lv:1,p:0},bahce:{n:'Bahçe',lv:4,p:250},cati:{n:'Çatı katı',lv:12,p:900}};
const ROOM_TO={salon:'Salona götür',bahce:'Bahçeye çıkar',cati:'Çatıya çıkar'};
const roomOpen=r=>r==='salon'||(r==='bahce'?!!S.garden:!!S.attic);
const openRooms=()=>Object.keys(ROOMS).filter(roomOpen);
const FEAT={2:'Barınak',3:'Dost spası',5:'Komşu hediyesi',6:'Egzotik dükkan'};
// everything that opens at a level (used for the level-up message and the shop)
function unlocksAt(l){const u=[];if(FEAT[l])u.push(FEAT[l]);Object.keys(ROOMS).forEach(k=>{if(ROOMS[k].lv===l&&l>1)u.push(ROOMS[k].n);});
  Object.keys(SP).forEach(k=>{if(SP[k].lv===l&&l>1)u.push(SP[k].n);});Object.keys(TOYS).forEach(k=>{if(TOYS[k].lv===l&&l>1)u.push(TOYS[k].n);});
  Object.keys(DECOR).forEach(k=>{if(DECOR[k].lv===l)u.push(DECOR[k].n);});if(l===12)u.push('Yıldız Avı');
  Object.keys(WALLS).forEach(r=>WALLS[r].forEach(w=>{if(w.lv===l&&(w.p||w.g))u.push('Duvar kâğıdı: '+w.n);}));return u;}
const BOX={tank:{x:96,y:42,w:28,h:28},terra:{x:64,y:48,w:28,h:22}};
const isBox=h=>h==='tank'||h==='terra';
const boxOf=p=>BOX[SP[p.kind].hab];
Object.keys(BREEDS).forEach(k=>{SP[k].coats=BREEDS[k].map(b=>b.coat);});
const SLOTS={salon:[[60,98],[86,116],[146,116],[78,90],[50,110],[132,98]],bahce:[[44,102],[74,114],[100,96],[128,112],[60,90],[92,118]],cati:[[52,100],[80,116],[136,104],[66,90],[100,96],[34,112]]};

function drawSpr(c,rows,map,x,y,flip,k=1){
  const h=rows.length,w=rows[0].length;
  for(let r=0;r<h;r++){const row=rows[r];for(let i=0;i<w;i++){const ch=row[i];if(ch==='.')continue;const col=map[ch];if(!col)continue;
    c.fillStyle=col;c.fillRect(Math.round(x+(flip?w-1-i:i)*k),Math.round(y+r*k),k,k);}}
}
function genSpr(kind,coat,f){
  const D=GEN[kind],W=D.w+2,H=D.h+2;let g=[...Array(H)].map(()=>Array(W).fill(null));
  const C=c=>coat[c]||c;
  const run=(list,tg)=>list.forEach(q=>{const t=q[0];const put=(x,y,c)=>{if(x>=0&&y>=0&&x<W&&y<H)tg[y][x]=c;};
    if(t==='e'){const[,cx,cy,rx,ry,c]=q;for(let y=-1;y<=D.h;y++)for(let x=-1;x<=D.w;x++){const dx=(x+.5-cx)/rx,dy=(y+.5-cy)/ry;if(dx*dx+dy*dy<=1)put(x+1,y+1,C(c));}}
    else if(t==='r'){const[,x0,y0,w,h,c]=q;for(let y=y0;y<y0+h;y++)for(let x=x0;x<x0+w;x++)put(x+1,y+1,C(c));}
    else if(t==='p')put(q[1]+1,q[2]+1,C(q[3]));
    else if(t==='x'){const[,x0,y0,w,h]=q;for(let y=y0;y<y0+h;y++)for(let x=x0;x<x0+w;x++)put(x+1,y+1,null);}});
  run(D.parts(f),g);
  const o=g.map(r=>r.slice());
  for(let y=0;y<H;y++)for(let x=0;x<W;x++)if(!g[y][x]&&[[1,0],[-1,0],[0,1],[0,-1]].some(([a,b])=>g[y+b]&&g[y+b][x+a]))o[y][x]='#1a1c2c';
  run(D.det(f),o);
  if(f==='Z'&&D.lh){for(let i=0;i<D.lh;i++){o.pop();o.unshift(Array(W).fill(null));}}
  const chars='abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ',map={},rev={};let n=0;
  const rows=o.map(r=>r.map(c=>{if(!c)return '.';if(!rev[c]){rev[c]=chars[n++];map[rev[c]]=c;}return rev[c];}).join(''));
  return {rows,map};
}
const GC={};
function sprOf(kind,coat,f){
  if(kind==='cat'||kind==='dog')return {rows:SPR[kind+f],map:Object.assign({},MAPS[kind],coat||{})};
  const k=kind+JSON.stringify(coat)+f;return GC[k]||(GC[k]=genSpr(kind,coat||SP[kind].coats[0],f));
}
function chamCoat(p){return p.happy>60?{B:'#38b764',S:'#a7f070',A:'#257179'}:p.happy>30?{B:'#d9b13b',S:'#ffe28a',A:'#8b6a1c'}:{B:'#8b5a3c',S:'#b13e53',A:'#5a3a26'};}
function petSpr(p,f){return sprOf(p.kind,p.kind==='chameleon'?chamCoat(p):p.coat,f);}
const scOf=p=>SP[p.kind].sc||2;
function dims(p,f='A'){const s=petSpr(p,f),k=scOf(p);return {w:s.rows[0].length*k,h:s.rows.length*k};}
function url(rows,map,scale=4,pad=0){const w=rows[0].length,h=rows.length,cv=document.createElement('canvas');cv.width=(w+pad*2)*scale;cv.height=(h+pad*2)*scale;
  drawSpr(cv.getContext('2d'),rows,map,pad*scale,pad*scale,false,scale);return cv.toDataURL();}
const IC={};
['heart','broken','bowl','drop','coin','house','tv','sick','star'].forEach(k=>IC[k]=url(SPR[k],MAPS.icon));
IC.zzz=url(SPR.zzz,{z:'#73eff7'});IC.heartG=url(SPR.heartG,{r:'#94b0c2'});IC.heartY=url(SPR.heart,{r:'#ffcd75'});IC.trophy=url(["y.yyy.y","yyyyyyy",".yyyyy.","..yyy..","...y...",".ooooo."],{y:'#ffcd75',o:'#8b5a3c'});
IC.album=url(["bbbbbbb","bwwbwwb","bwrbwyb","bwwbwwb","bbbbbbb"],{b:'#b13e53',w:'#f4f4f4',r:'#e22511',y:'#ffcd75'});IC.cal=url(["r.r.r.r","rrrrrrr","wwwwwww","wkwkwkw","wwwwwww","wkwkwww"],{r:'#b13e53',w:'#f4f4f4',k:'#566c86'});IC.starI=url(["...y...","..yyy..","yyyyyyy",".yyyyy.",".y...y."],{y:'#ffcd75'});IC.ball=url(SPR.ball,MAPS.ball);IC.kball=url(SPR.kball,MAPS.kball);IC.list=url(SPR.list,MAPS.list);
IC.gem=url(["..w..",".wcw.","wcccw",".ccc.","..c.."],{w:'#f4f4f4',c:'#73eff7'});IC.gear=url(SPR.gear,MAPS.gear);IC.pill=url(SPR.pill,MAPS.pill);IC.treat=url(SPR.treat,MAPS.treat);IC.lock=url(SPR.lock,MAPS.lock);
document.querySelectorAll('img[data-ic]').forEach(i=>i.src=IC[i.dataset.ic]);
document.getElementById('icCoin').src=IC.coin;document.getElementById('icStar').src=IC.star;
document.getElementById('titleImg').src=url(SPR.flixA,MAPS.flix,5);
const coinImg=`<img src="${IC.coin}" alt="">`,gemImg=`<img src="${IC.gem}" alt="">`;
document.getElementById('icGem').src=IC.gem;
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

// ================= AUDIO =================
let AC=null;
function blip(f=660,d=.07,type='square',v=.05){if(!S||!S.snd)return;try{AC=AC||new (window.AudioContext||window.webkitAudioContext)();
  const o=AC.createOscillator(),g=AC.createGain();o.type=type;o.frequency.value=f;g.gain.value=v;o.connect(g);g.connect(AC.destination);
  const t=AC.currentTime;o.start(t);g.gain.exponentialRampToValueAtTime(.0001,t+d);o.stop(t+d+.02);}catch(e){}}
const jingle=ns=>ns.forEach((n,i)=>setTimeout(()=>blip(n,.09),i*90));

// ================= BALANCE =================
// Every tuning number for care, absence, wandering off, search, petting, mini-games, notifications and the clock lives here.
// Times are game minutes (= real minutes at normal speed) unless the name says MS (milliseconds).
const BAL={
  CATCHUP_STEP:5,           // offline simulation step
  CATCHUP_SIM_MAX:72*60,    // the longest absence simulated step by step; a longer one only moves the clock (pets keep their state)
  OFFLINE_COINS_MAX:60,     // the most passive coins one absence can bring (also caps device clock jumps)
  SLEEP_HUNGER:.08,AWAKE_HUNGER:.2, // hunger lost per minute asleep / awake
  SLEEP_CLEAN:.4,           // sleeping pets get dirty this much slower
  AWAY_HAPPY:.5,            // happiness drops this much slower while the game is closed
  AWAY_DRAIN:.5,            // hunger and cleanliness drop this much slower while the game is closed
  AWAY_FLOOR:25,            // time away alone never takes hunger, happiness or cleanliness below this (a need already lower stays where it was)
  SICK_AFTER:120,           // minutes awake and very dirty (while you play) before a pet gets sick; time away never makes a pet sick
  SITTER_EVERY:4*60,        // while you are away Flix fills an empty bowl / feeder from your food stock at most this often per pet (0 = never)
  SITTER_HUNGER:40,         // ...when the pet's hunger is below this
  NEGLECT_LIMIT:36*60,      // minutes of real neglect (unhappy AND hungry/dirty/sick) before a pet may wander off (x trait patience)
  NEGLECT_BOND:60,          // extra minutes per bond level above 1 (bond perk "1 saat daha uzun dayanır")
  NEGLECT_HOLD:.9,          // after an absence and whenever wandering is not allowed, neglect is held at this share of the limit
  WARN1:.5,WARN2:.8,        // in-game warnings at these shares of the limit
  GRACE_DAYS:7,GRACE_LEVEL:5, // no pet wanders off before the player has played GRACE_DAYS days AND reached GRACE_LEVEL
  RETURN_AFTER:24*60,       // a pet that wandered off is brought home by a neighbour after this, for free
  SEARCH_TRIES:4,SEARCH_CD:30, // search: tries per round (+1 with bond 3), wait after a round without luck
  NOTIF_HORIZON:72*60,      // how far ahead the reminders are planned
  NOTIF_WARN_LEAD:6*60,     // the gentle "misses you" reminder comes at least this long before a pet could wander off
  NOTIF_FIRST:4*60,         // the first "let's play" reminder after the game is closed, whatever the pets need
  NOTIF_DAYS:[1,2,3,5,7,10,14],NOTIF_EVENING:[18,30], // then one on the evening of these days of absence
  NOTIF_GAP:3*60,           // those reminders keep this distance from any other
  NOTIF_MAX_DAY:2,QUIET_FROM:21,QUIET_TO:8, // at most 2 reminders a day, none between 21:00 and 08:00
  NOTIF_OPEN_LEAD:20,       // while the game is open, reminders are kept at least this many minutes ahead
  PET_GAP_MS:600,           // a pet counts one cuddle per 0.6 s (hearts still show for every tap)
  PET_HOUR_FULL:20,         // cuddles per pet per hour that give full joy, coins and task progress
  PET_LATE_JOY:.25,PET_COIN_CHANCE:.2,
  KICK_TAP_CD_MS:180,KICK_MISS_LOCK_MS:250,KICK_RISE_VY:-30, // Flix Topu: tap cooldown, lockout after a mashed/missed tap, ball must be falling
  KICK_ROUND_MAX:40,STAR_ROUND_MAX:50,GAME_COIN_DAY:150, // mini-game coins per round and per day (both games together)
  CLOCK_BACK_RESET:3*1440,  // if the device clock is this far behind the latest time seen, trust the device clock again
  INTER_SENSITIVE_MS:5*60000, // no interstitial this long after a pet wandered off or came home
  RESET_HOLD_MS:3000,
  // ---- economy (balance pass, tuned with the 10,000-player simulation) ----
  XP_BASE:35,XP_LIN:12,XP_SQ:.85, // XP to go from level l to l+1: XP_BASE + XP_LIN*l + XP_SQ*l*l
  PASSIVE_EVERY:30,         // a happy pet earns 1 coin per this many minutes while you play (x2 exotic, x1.5 bond 4+)...
  PASSIVE_AWAY:.25,         // ...and this share of it while the game is closed
  INTER_MAX_DAY:4,          // at most this many interstitials per local calendar day
  MAX_PETS:10,              // home slots: 2 + level/3 up to this, +2 with the attic
  SPA_LV:3,SPA_PRICE:40,SPA_CD:12*60,SPA_LAST:8*60,SPA_JOY:.7, // pet spa: price, wait per pet, how long the shine lasts, happiness drops this much slower
  GIFT_LV:5,GIFT_PRICE:60,GIFT_DAY:2, // neighbour gift: a new album sticker (1 gem once the album is complete), this many per day
  GARDEN_GEMS:20,ATTIC_GEMS:60, // open a room at once with gems instead of coins (the level is still needed)
  // ---- coins (coin packs can be bought): nothing bought with coins or gems may be random (no loot box) ----
  SHELTER_FREE_EVERY:4*60,  // the shelter can be refreshed for free this often (minutes); it never costs coins or gems
};

// ================= TURKISH SUFFIXES =================
// ek(name,'a') Boncuk'a / Nemo'ya · 'ı' Boncuk'u / Nemo'yu · 'ın' Boncuk'un / Nemo'nun · 'da' Boncuk'ta / Nemo'da · 'dan' · 'la' Boncuk'la / Nemo'yla
// Vowel harmony follows the last vowel; d becomes t after a voiceless consonant (f s t k ç ş h p); a name that ends in a vowel takes y/n.
const TR_V='aıoueiöüAIOUEİÖÜâîûÂÎÛ';
function ek(name,kind){
  const s=String(name||'').trim(),low=s.replace(/I/g,'ı').replace(/İ/g,'i').toLowerCase();
  let v='e';for(let i=low.length-1;i>=0;i--){const c=low[i];if('aıoueiöüâîû'.includes(c)){v=c==='â'?'a':c==='î'?'i':c==='û'?'u':c;break;}}
  const back='aıou'.includes(v),four=v==='a'||v==='ı'?'ı':v==='e'||v==='i'?'i':v==='o'||v==='u'?'u':'ü',two=back?'a':'e';
  const last=low.slice(-1),vowelEnd=!!last&&'aıoueiöüâîû'.includes(last),hard=!!last&&'fstkçşhp'.includes(last);
  const sfx={a:(vowelEnd?'y':'')+two,ı:(vowelEnd?'y':'')+four,ın:(vowelEnd?'n':'')+four+'n',da:(hard?'t':'d')+two,dan:(hard?'t':'d')+two+'n',la:(vowelEnd?'y':'')+'l'+two}[kind];
  return s+"'"+(sfx||'');
}

// ================= STATE =================
const KEY='paty_save_v1',KEY_BAK='paty_save_v1_bak',KEY_BAD='paty_save_v1_corrupt';
let S=null;
function fresh(){const n=new Date();
  return {v:4,snd:true,coins:20,gems:5,xp:0,level:1,food:10,treats:0,meds:0,gm:n.getHours()*60+n.getMinutes(),speed:1,pets:[],sel:null,toys:[],dirt:[],bowls:{},
    coinAcc:0,lastTs:Date.now(),hiTs:Date.now(),firstTs:Date.now(),tut:0,tutV:2,view:'salon',garden:false,c:{feed:0,pet:0,play:0,wash:0,dirt:0,toy:0},tasks:[],taskDay:-1,ads:0,kickBest:0,dayKick:0,dayHappy:false,started:false,
    attic:false,decor:[],album:{},ach:{},albumClaim:{},streak:{day:-9,n:0,claimed:-1,total:0},week:null,starBest:0,dayStar:0,seasonGift:{},seasonLast:null,dayGameCoins:0,interDay:{d:'',n:0},walls:[],wall:{salon:'s0',cati:'c0'},giftDay:{d:-1,n:0}};}
const PET_DEF={breed:'',rar:0,room:'salon',hunger:55,happy:70,clean:80,energy:75,bxp:0,sick:false,sickAcc:0,x:90,y:100,tx:0,ty:0,state:'idle',timer:1,dir:-1,anim:0,goal:null,bub:null,bubT:0,
  partner:null,neglect:0,warned:0,lostLeft:0,searchCD:0,lastPetT:0,born:0,out:false};
const num=(v,d)=>typeof v==='number'&&isFinite(v)?v:d;
// Any save (v2, v3, v4 or one with missing fields) is completed with defaults, so a missing field never stops the game from starting.
// v2 saves (1.0) are migrated in place: everything the player owns stays (pets, toys, garden, level, coins, gems).
function migrate(s){
  const f=fresh(),was=s.v,had={tutV:s.tutV,firstTs:s.firstTs,seasonLast:s.seasonLast,hiTs:s.hiTs};
  if(was!==3&&was!==4){s.v=3;s.attic=!!s.attic;s._migrated=true;}
  for(const k in f)if(s[k]===undefined||(s[k]===null&&f[k]!==null))s[k]=f[k];
  ['decor','pets','toys','dirt','tasks'].forEach(k=>{if(!Array.isArray(s[k]))s[k]=[];});
  ['album','ach','albumClaim','seasonGift','bowls'].forEach(k=>{if(!s[k]||typeof s[k]!=='object'||Array.isArray(s[k]))s[k]={};});
  if(!Array.isArray(s.walls))s.walls=[];s.wall=Object.assign({salon:'s0',cati:'c0'},s.wall&&typeof s.wall==='object'?s.wall:{});
  ['interDay','giftDay'].forEach(k=>{if(!s[k]||typeof s[k]!=='object')s[k]=f[k];});
  ['coins','gems','xp','food','treats','meds','gm','coinAcc','ads','kickBest','dayKick','starBest','dayStar','dayGameCoins'].forEach(k=>{s[k]=Math.max(0,num(s[k],f[k]));});
  if(!isFinite(s.lastTs))s.lastTs=Date.now();if(!isFinite(had.hiTs))s.hiTs=s.lastTs;
  s.streak=Object.assign({day:-9,n:0,claimed:-1,total:0},s.streak&&typeof s.streak==='object'?s.streak:{});
  s.c=Object.assign({feed:0,pet:0,play:0,wash:0,dirt:0,toy:0},s.c&&typeof s.c==='object'?s.c:{});
  ['task','star','adopt','found','kickTotal','claimW'].forEach(k=>{if(s.c[k]==null)s.c[k]=0;});
  if(s.week&&(!Array.isArray(s.week.goals)))s.week=null;
  s.tasks=s.tasks.filter(t=>t&&TASK_POOL.some(x=>x.k===t.k));
  s.pets=s.pets.filter(p=>p&&typeof p==='object').map(p=>{p=Object.assign({},PET_DEF,p);
    if(!SP[p.kind])p.kind='cat';if(!TR[p.trait])p.trait=SP[p.kind].tr[0];if(!p.id)p.id=Math.random().toString(36).slice(2,9);
    if(!p.name)p.name=SP[p.kind].names[0];if(!p.coat||typeof p.coat!=='object')p.coat=SP[p.kind].coats[0];if(!p.breed)p.breed=SP[p.kind].n;
    ['hunger','happy','clean','energy'].forEach(k=>{p[k]=clamp(num(p[k],PET_DEF[k]));});['bxp','neglect','lostLeft','searchCD','sickAcc'].forEach(k=>{p[k]=Math.max(0,num(p[k],0));});
    delete p._pt;delete p.toyRef;return p;});
  s.c.adopt=Math.max(s.c.adopt,s.pets.length);
  if(was!==3&&was!==4)s.pets.forEach(p=>{const k=albumKey(p.kind,p.breed);if(k)s.album[k]=2;});
  s.level=clamp(s.level|0,1,MAXLV);s.xp=Math.max(0,Math.min(s.xp|0,xpNeed(s.level)-1));
  if(was!==4){
    // 1.1: pets are never lost for good. A pet that "didn't come back" in an old save is home again; Flix tells the player.
    s.pets.forEach(p=>{if(p.state==='gone'){s._backHome=(s._backHome||[]).concat(p.name);Object.assign(p,{state:'idle',hunger:70,happy:70,clean:70,energy:70,neglect:0,warned:0,lostLeft:0,sick:false,room:'salon',out:false});}});
    if(!had.firstTs){const days=Math.max(0,(s.gm/1440|0)-(s.startDay==null?(s.gm/1440|0):s.startDay));s.firstTs=Date.now()-days*864e5;}
    if(had.seasonLast==null){const id=seasonId();s.seasonLast=Object.keys(s.seasonGift||{}).length?(s.seasonGift[season()+new Date().getFullYear()]?id:id-1):null;}
    if(!had.tutV){if(s.tut>=11&&s.tut<99)s.tut++;s.tutV=2;} // one tutorial line was added after the toy step
    s.v=4;}
  return s;}
// Load the save. A save that cannot be read is never silently replaced: it is kept under KEY_BAD, the last good copy (KEY_BAK, written
// at every start) is used if there is one, and Flix tells the player what happened.
let LOAD_NOTE=null;
function parseSave(r){const s=JSON.parse(r);if(!s||typeof s!=='object'||Array.isArray(s)||!(s.v>=2&&s.v<=4))throw new Error('bad save');return migrate(s);}
function load(){let r=null;try{r=localStorage.getItem(KEY);}catch(e){return null;}if(!r)return null;
  try{const s=parseSave(r);try{localStorage.setItem(KEY_BAK,r);}catch(e){}return s;}
  catch(e){try{localStorage.setItem(KEY_BAD,r);}catch(e2){}
    try{const b=localStorage.getItem(KEY_BAK);if(b){const s=parseSave(b);LOAD_NOTE='bak';return s;}}catch(e3){}
    LOAD_NOTE='new';return null;}}
const saveJSON=()=>JSON.stringify(S,(k,v)=>k==='toyRef'||(k[0]==='_'&&k!=='_backHome')?undefined:v);
function save(){if(!S)return;const now=Date.now();S.lastTs=now;S.hiTs=Math.max(S.hiTs||0,now);
  S.pendJobs=(F.job?[F.job]:[]).concat(F.jobs).filter(j=>j.type==='feed'||j.type==='med').map(j=>({type:j.type,pet:j.pet}));
  try{localStorage.setItem(KEY,saveJSON());}catch(e){}}

const clamp=(v,a=0,b=100)=>Math.max(a,Math.min(b,v));
const rnd=a=>a[Math.floor(Math.random()*a.length)];
const dayIdx=()=>Math.floor(S.gm/1440);
const tod=()=>((S.gm%1440)+1440)%1440;
const isNight=()=>tod()<6*60||tod()>=21*60;
const isEve=()=>tod()>=18*60&&tod()<21*60;
const alive=p=>p&&!['lost','gone','leaving','gone_out'].includes(p.state);
const home=p=>p&&p.state!=='gone';
const sel=()=>S.pets.find(p=>p.id===S.sel);
const hab=p=>SP[p.kind].hab;
const trait=p=>TR[p.trait]||TR.sakin;
const tm=(p,k)=>trait(p).m[k]||1;
const rate=(p,k)=>(SP[p.kind].r||{})[k]||1;
// Bond 1-5 (hearts) plus 6 "Can dostu" (golden hearts). Perks: see BOND_PERKS.
const BOND_T=[0,30,80,160,280,450];
const bondLv=p=>{let l=1;BOND_T.forEach((v,i)=>{if(p.bxp>=v)l=i+1;});return l;};
const BOND_PERKS=['','','İhmale 1 saat daha uzun dayanır','Kaybolursa aramada +1 hak','Mutluyken 1,5 kat altın kazandırır','Mutluluğu %15 daha yavaş azalır','Can dostu: her gün ilk sevgide 1 elmas'];
// XP curve (BAL.XP_*): a daily player reaches level 10 in about a week, 20 in about a month, 30 in two to three months.
const xpNeed=l=>Math.round(BAL.XP_BASE+BAL.XP_LIN*l+BAL.XP_SQ*l*l);
const MAXLV=30;
const maxPets=()=>Math.min(BAL.MAX_PETS,2+Math.floor(S.level/3))+(S.attic?2:0);
function addXP(n){if(S.level>=MAXLV){S.xp=0;return;}S.xp+=n;while(S.level<MAXLV&&S.xp>=xpNeed(S.level)){S.xp-=xpNeed(S.level);S.level++;const r=15+S.level*10;S.coins+=r;
  const gm=S.level%5===0?15:5;S.gems=(S.gems||0)+gm;
  jingle([523,659,784,1046,1318]);haptic(80);toast(`SEVİYE ${S.level}! +${r} altın, +${gm} elmas`);
  if(S.level===MAXLV&&!S.decor.includes('trophy'))S.decor.push('trophy');
  const un=unlocksAt(S.level);
  say(tr(`Tebrikler, ${S.level}. seviyeye ulaştın! ${r} altın ve ${gm} elmas kazandın.`)+(un.length?' '+tr(`Yeni açılanlar: ${un.join(' · ')}`)+'.':'')+(S.level===MAXLV?' '+tr('En yüksek seviyeye ulaştın! Flix kupası salonda.'):''),{raw:true});if(S.shelter)fillShelter(1,true);}
  if(S.level>=MAXLV)S.xp=0;}
function bond(p,n){const b=bondLv(p);p.bxp+=n*tm(p,'bondGain')*(SP[p.kind].bondX||1);const nb=bondLv(p);if(nb>b){toast(`${p.name} ile bağın güçlendi!`);puffAt(p,'heart',3);
  if(p.room===S.view)say(nb===6?`${p.name} artık senin can dostun! Kalpleri altın oldu. Her gün ilk sevgide sana 1 elmas getirir.`:
    tr(`${p.name} sana daha çok bağlandı (bağ ${nb}/5).`)+' '+tr('Yeni yetenek:')+' '+tr(BOND_PERKS[nb])+'.',{raw:nb<6});}}
function mkPet(kind,name,traitId,coat,breed,rar){
  return {breed:breed||SP[kind].n,rar:rar||0,id:Math.random().toString(36).slice(2,9),kind,name,trait:traitId,coat,room:'salon',hunger:55,happy:70,clean:80,energy:75,bxp:0,sick:false,sickAcc:0,
    x:139,y:90,tx:0,ty:0,state:'idle',timer:1,dir:-1,anim:0,goal:null,bub:null,bubT:0,partner:null,neglect:0,warned:0,lostLeft:0,searchCD:0,lastPetT:0,born:S.gm,out:false};
}

// ================= TOAST / PARTICLES =================
const toastEl=document.getElementById('toast');let toastT=0;
function toast(t,raw){toastEl.textContent=raw?t:tr(t);placeToast();toastEl.classList.add('on');toastT=Math.min(5,Math.max(2.2,toastEl.textContent.length/16));}
const parts=[];
function puff(x,y,kind,n=1,o={}){for(let i=0;i<n;i++)parts.push(Object.assign({x:x+(Math.random()*10-5),y:y-i*3,vx:0,vy:-10-Math.random()*6,g:0,t:1.2,kind,room:o.room||S.view},o));}
function puffAt(p,kind,n){const d=dims(p);puff(p.x,p.y-d.h-4,kind,n,{room:p.room});}

// ================= HABITATS =================
const TANK=BOX.tank,TERRA=BOX.terra;
const CAGE={x:58,y:12,w:26,h:28,perchY:31};
const BED={x:104,y:112},BEDA={x:120,y:112};
const EXIT={salon:{garden:[14,92],front:[139,90]},bahce:{garden:[10,94],front:[150,94]},cati:{garden:[16,98],front:[16,98]}};
const WINDOW={x:43,y:24};
const hasHab=h=>S.pets.some(p=>home(p)&&hab(p)===h&&p.state!=='lost')||S.toys.some(t=>TOYS[t.id].hab===h);
function floorPets(){return S.pets.filter(p=>home(p)&&hab(p)==='floor');}
function bowlPos(p){const i=floorPets().indexOf(p);return [28+Math.max(0,i)*20,118];}
function perchPos(p){const b=S.pets.filter(q=>home(q)&&hab(q)==='cage');const i=Math.max(0,b.indexOf(p));return [CAGE.x+6+(i%3)*7,CAGE.perchY];}
function goTo(p,x,y,goal){p.tx=clamp(x,14,148);p.ty=clamp(y,86,118);p.state='walk';p.goal=goal||null;}
function goAny(p,x,y,goal){p.tx=x;p.ty=y;p.state='walk';p.goal=goal||null;}
function toRoom(p,room,then){if(p.room===room){if(then)then();return;}const [ex,ey]=EXIT[p.room].garden;goTo(p,ex,ey,{room,then});}
function wake(p){if(p.state==='sleep'){p.state='idle';p.timer=.5;}}
function bubble(p,k,t=2.5){p.bub=k;p.bubT=t;}
function goEat(p){toRoom(p,'salon',()=>{const [bx,by]=bowlPos(p);goTo(p,bx+8+dims(p).w/2+2,by-2,'eat');});}
function goSleep(p){
  if(furSleepGo(p))return; // furni
  if(isBox(hab(p))){const b=boxOf(p);goAny(p,b.x+8+Math.random()*(b.w-14),b.y+b.h-2,'sleep');return;}
  if(hab(p)==='cage'){const [x,y]=perchPos(p);goAny(p,x,y,'home_sleep');return;}
  if(p.room==='cati'){goTo(p,BEDA.x+(Math.random()*12-6),BEDA.y,'sleep');return;}
  toRoom(p,'salon',()=>goTo(p,BED.x+(Math.random()*12-6),BED.y,'sleep'));}
const decorIn=r=>S.decor.filter(k=>DECOR[k]&&DECOR[k].room===r).length;
// ---- album (collection book): every breed / colour of every species. 1 = seen, 2 = adopted.
function albumList(kind){const sp=SP[kind];if(BREEDS[kind])return BREEDS[kind].map(b=>({n:b.n,coat:b.coat,r:b.r,key:kind+':'+b.n}));
  return (sp.vn||[]).map((v,i)=>({n:`${sp.n} (${v})`,coat:sp.coats[i],r:0,key:kind+':'+v}));}
function albumKey(kind,breed){if(!SP[kind])return null;const l=albumList(kind);const e=l.find(x=>x.n===breed)||(l.length===1?l[0]:null);return e?e.key:null;}
function seeAlbum(kind,breed,own){const k=albumKey(kind,breed);if(!k)return;const v=S.album[k]||0;const nv=own?2:Math.max(1,v);if(nv>v){S.album[k]=nv;if(!v&&S.started&&!own)S.albumNew=true;}}
const albumCount=lvl=>Object.values(S.album).filter(v=>v>=lvl).length;
const albumTotal=()=>Object.keys(SP).reduce((a,k)=>a+albumList(k).length,0);
const likes=(id,p)=>{const L=TOYS[id].likes;return L==='floor'?hab(p)==='floor':L.includes(p.kind);};

// ================= FLIX NPC + DIALOGUE =================
const F={state:'off',x:-20,y:100,tx:60,ty:96,dir:1,anim:0,linger:0,room:'salon',job:null,jobs:[]};
const D={q:[],cur:null,shown:0,done:0,choicesShown:false};
const talkEl=document.getElementById('talk'),whoEl=document.getElementById('who'),txtEl=document.getElementById('txt'),chEl=document.getElementById('choices'),nextEl=document.getElementById('next');
const faceC=document.getElementById('face').getContext('2d');
function say(text,o={}){const m=Object.assign({text},o);if(o.urgent)D.q.unshift(m);else{if(D.q.some(x=>x.text===text))return;D.q.push(m);}}
function msgText(m){return typeof m.text==='function'?m.text():m.text;}
function clearHL(){document.querySelectorAll('.pulse').forEach(e=>e.classList.remove('pulse'));}
function advance(){if(!D.cur)return;const m=D.cur;D.cur=null;clearHL();chEl.innerHTML='';if(m.after)m.after();}
function flixWants(){return D.q.length>0||!!D.cur||(S.tut>0&&S.tut<99)||!!F.job||F.jobs.length>0;}
// Flix waits at the spot farthest from the pets in the room, so he never stands in front of them while he talks.
function idleSpot(){
  const y=S.view==='salon'?94:98,cands=S.view==='salon'?(hasF('sofa')||hasF('tv')?[74,96,118]:[24,62,112]):[22,74,128]; // furni: not behind the sofa / in front of the TV
  const ps=S.pets.filter(p=>alive(p)&&p.room===S.view&&(hab(p)==='floor'||(hab(p)==='cage'&&p.out)));
  if(!ps.length)return [cands[1]+Math.random()*8,y];
  let best=cands[0],bd=-1;cands.forEach(cx=>{const d=Math.min(...ps.map(p=>Math.abs(p.x-cx)));if(d>bd){bd=d;best=cx;}});
  return [best+Math.random()*6-3,y];}
function flixEnter(room){F.room=room;F.x=-18;F.y=100;F.dir=1;F.state='walk';[F.tx,F.ty]=idleSpot();blip(880,.04);setTimeout(()=>blip(1175,.05),70);}
function moveF(dt,sp=46){const dx=F.tx-F.x,dy=F.ty-F.y,d=Math.hypot(dx,dy),s=sp*dt;if(Math.abs(dx)>.5)F.dir=dx>0?1:-1;
  if(d<=s){F.x=F.tx;F.y=F.ty;return true;}F.x+=dx/d*s;F.y+=dy/d*s;return false;}
function flixTick(dt){
  F.anim+=dt;const want=flixWants();
  if(furFlix(dt,want))return; // furni
  if(!F.job&&F.state!=='off'&&F.room!==S.view)F.state='off';
  if(F.state==='off'&&want&&S.started&&!F.jobs.length)flixEnter(S.view);
  if(F.state==='out'&&want){F.state='walk';[F.tx,F.ty]=idleSpot();}
  if(!F.job&&F.jobs.length&&S.started)startJob(F.jobs.shift());
  if(F.job){jobTick(dt);return;}
  if(F.state==='walk'){if(moveF(dt)){F.state='idle';F.linger=0;}}
  else if(F.state==='idle'){if(!want){F.linger+=dt;if(F.linger>2.2){F.state='out';F.dir=1;}}else{F.linger=0;
      F.look=(F.look||0)+dt;if(F.look>1.5){F.look=0;if(S.pets.some(p=>alive(p)&&p.room===S.view&&hab(p)==='floor'&&Math.abs(p.x-F.x)<18)){const [nx,ny]=idleSpot();if(Math.abs(nx-F.x)>20){F.tx=nx;F.ty=ny;F.state='walk';}}}}}
  else if(F.state==='out'){F.x+=50*dt;F.dir=1;if(F.x>180)F.state='off';}
}

// ---------- Flix care jobs ----------
const JOB_DUR={feed:1.7,wash:2.6,play:2.1,med:1.3};
function flixDo(type,p){
  if((F.job&&F.job.pet===p.id&&F.job.type===type)||F.jobs.some(j=>j.pet===p.id&&j.type===type)){toast('Flix zaten geliyor!');return false;}
  F.jobs.push({type,pet:p.id});return true;}
function jobRoom(j,p){return j.type==='feed'?'salon':p.room;}
function startJob(j){
  const p=S.pets.find(q=>q.id===j.pet);if(!p||!alive(p))return;
  const room=jobRoom(j,p);if(S.view!==room)S.view=room;
  if(F.state==='off'||F.room!==room)flixEnter(room);
  F.job=j;j.phase='go';j.t=0;j.fx=0;F.state='job';
  if(j.type!=='feed'){furCoax(p,j.type);wake(p);
    if(hab(p)==='floor'){p.state='care';p.goal=null;}
    else if(hab(p)==='cage'){const [x,y]=perchPos(p);goAny(p,x,y,'care');}
    else {p.state='care';}}
}
function jobTarget(j,p){
  const h=hab(p);
  if(h==='tank')return [TANK.x+TANK.w+12,104];
  if(h==='terra')return [TERRA.x-14,104];
  if(h==='cage')return [CAGE.x+CAGE.w/2,94];
  if(j.type==='feed'){const [bx,by]=bowlPos(p);return [bx+34,116];}
  const side=p.x>80?-1:1;return [clamp(p.x+side*(j.type==='play'?40:24),16,150),clamp(p.y,88,118)];
}
function endJob(){F.job=null;F.state='idle';F.linger=0;}
function jobTick(dt){
  const j=F.job,p=S.pets.find(q=>q.id===j.pet);
  if(!p||!alive(p)){endJob();return;}
  if(j.phase==='go'){[F.tx,F.ty]=jobTarget(j,p);if(moveF(dt,52)){j.phase='work';j.t=0;
      const h=hab(p);F.dir=h==='tank'?-1:h==='terra'?1:h==='cage'?-1:(j.type==='feed'?-1:(p.x>F.x?1:-1));blip(700,.04);}
    return;}
  j.t+=dt;j.fx-=dt;const h=hab(p),T=j.t,room=F.room;
  if(j.type==='feed'){
    if(j.fx<=0){j.fx=.07;
      if(h==='tank')parts.push({x:TANK.x+6+Math.random()*16,y:TANK.y+5,vx:0,vy:4,g:0,t:1.6,kind:'flake',room});
      else if(h==='terra')parts.push({x:TERRA.x+8+Math.random()*12,y:TERRA.y+2,vx:0,vy:0,g:90,t:.4,kind:'bug',room});
      else if(h==='cage')parts.push({x:CAGE.x+CAGE.w-5+Math.random()*2,y:CAGE.perchY-6,vx:0,vy:10,g:40,t:.35,kind:'seed',room});
      else{const [bx,by]=bowlPos(p);parts.push({x:bx+5+Math.random()*6,y:by-20,vx:(Math.random()-.5)*6,vy:0,g:160,t:.32,kind:'kib',room});}
      blip(400+Math.random()*200,.02,'square',.02);}
  } else if(j.type==='wash'){
    if(j.fx<=0){j.fx=.06;
      if(isBox(h)){const b=BOX[h];parts.push({x:b.x+3+Math.random()*(b.w-6),y:b.y+b.h-2,vx:0,vy:-14,g:0,t:1.1,kind:h==='tank'?'bub':'spark',room});}
      else if(h==='cage')parts.push({x:CAGE.x+Math.random()*CAGE.w,y:CAGE.y+Math.random()*10,vx:(Math.random()-.5)*10,vy:10,g:60,t:.6,kind:'drop',room});
      else{const d=dims(p);parts.push({x:p.x+(Math.random()-.5)*d.w,y:p.y-Math.random()*d.h,vx:(Math.random()-.5)*16,vy:-14,g:0,t:.8,kind:'bub',room});
        if(Math.random()<.5)parts.push({x:p.x+(Math.random()-.5)*d.w,y:p.y-d.h,vx:(Math.random()-.5)*20,vy:-10,g:120,t:.6,kind:'drop',room});}
      if(Math.random()<.3)blip(1200+Math.random()*400,.03,'sine',.03);}
  } else if(j.type==='play'){
    if(h==='floor'){p.hop=(T>.6&&T<1.3)?Math.sin((T-.6)/.7*Math.PI):0;if(T>1.25&&!j.h1){j.h1=1;puffAt(p,'heart',2);blip(1046,.06);}}
    else if(j.fx<=0){j.fx=.3;parts.push({x:F.x+F.dir*10,y:F.y-30,vx:(Math.random()-.5)*10,vy:-14,g:0,t:1.2,kind:'note',room});
      if(h==='cage')parts.push({x:p.x,y:p.y-10,vx:(Math.random()-.5)*10,vy:-12,g:0,t:1.2,kind:'note',room});
      if(h==='tank'){p.tx=TANK.x+TANK.w-4;p.ty=clamp(TANK.y+14+Math.sin(T*4)*5,TANK.y+12,TANK.y+TANK.h-2);p.x+=(p.tx-p.x)*dt*3;p.y+=(p.ty-p.y)*dt*3;p.dir=1;}
      if(h==='terra'){p.x+=(TERRA.x+6-p.x)*dt*2;p.dir=-1;}
      blip(660+Math.random()*500,.05,'triangle',.04);}
  } else if(j.type==='med'){
    if(!j.h1&&T>.5){j.h1=1;puffAt(p,'spark',6);}
  }
  if(T>=JOB_DUR[j.type])finishJob(j,p);
}
function finishJob(j,p){
  const h=hab(p);
  if(j.type==='feed'){S.bowls[p.id]=true;if(h==='floor'&&p.state!=='sleep'&&alive(p))goEat(p);}
  else if(j.type==='wash'){
    const group=h==='floor'?[p]:S.pets.filter(q=>alive(q)&&hab(q)===h);
    group.forEach(q=>{q.clean=100;});S.c.wash++;addXP(3);
    if(p.kind==='cat'){p.happy=clamp(p.happy-4);bubble(p,'anger',2);toast('Kediler banyoyu pek sevmez!');bond(p,1);}
    else{p.happy=clamp(p.happy+5);bubble(p,'heart',2);bond(p,2);}
    if(h==='floor')S.dirt=S.dirt.filter((d,i)=>!(d.room===p.room&&i<3));
    puffAt(p,'spark',8);if(h==='tank')toast('Akvaryum pırıl pırıl!');if(h==='terra')toast('Teraryum tertemiz!');if(h==='cage')toast('Kafes tertemiz!');
  } else if(j.type==='play'){
    p.happy=clamp(p.happy+18*tm(p,'playJoy'));p.energy=clamp(p.energy-9);p.hunger=clamp(p.hunger-3);p.lastPetT=S.gm;p.hop=0;
    puffAt(p,'heart',2);jingle([523,659,784]);S.c.play++;addXP(4);bond(p,3);
  } else if(j.type==='med'){p.sick=false;p.happy=clamp(p.happy+5);bubble(p,'heart');jingle([523,784]);toast(`${p.name} iyileşti!`);addXP(4);bond(p,3);}
  if(p.state==='care'){p.state='idle';p.timer=1;}
  endJob();refresh();
}
function drawJobFX(){
  const j=F.job;if(!j||j.phase!=='work'||F.room!==S.view)return;const p=S.pets.find(q=>q.id===j.pet);if(!p)return;
  const h=hab(p),T=j.t;
  if(j.type==='feed'){let x,y;
    if(isBox(h)){const b=BOX[h];x=b.x+8;y=b.y-10;}else if(h==='cage'){x=CAGE.x+CAGE.w-6;y=CAGE.perchY-14;}else{const [bx,by]=bowlPos(p);x=bx+5;y=by-30;}
    ctx.save();ctx.translate(x+5,y+6);ctx.rotate(Math.min(1.9,T*4));drawSpr(ctx,SPR.bag,MAPS.bag,-5,-6,false,2);ctx.restore();}
  else if(j.type==='wash'){
    if(isBox(h)){const b=BOX[h],sx=b.x+2+((Math.sin(T*3)+1)/2)*(b.w-14),sy=b.y+6+Math.abs(Math.sin(T*7))*(b.h-14);drawSpr(ctx,SPR.sponge,MAPS.sponge,sx,sy,false,2);}
    else if(h==='cage'){drawSpr(ctx,SPR.spray,MAPS.spray,CAGE.x+CAGE.w+2,CAGE.y+12+Math.sin(T*8)*2,false,2);}
    else{const d=dims(p);drawSpr(ctx,SPR.sponge,MAPS.sponge,p.x-6+Math.sin(T*12)*7,p.y-d.h*0.6+Math.cos(T*9)*3,false,2);}}
  else if(j.type==='play'&&h==='floor'){
    const hx=F.x+F.dir*14,hy=F.y-24,d=dims(p),px=p.x,py=p.y-d.h-4;let bx,by;
    if(T<.6){const u=T/.6;bx=hx+(px-hx)*u;by=hy+(py-hy)*u-Math.sin(u*Math.PI)*22;}
    else if(T<1.3){bx=px;by=py-(p.hop||0)*10;}
    else{const u=Math.min(1,(T-1.3)/.6);bx=px+(hx-px)*u;by=py+(hy-py)*u-Math.sin(u*Math.PI)*22;}
    drawSpr(ctx,SPR.kball,MAPS.kball,bx-7,by-8,false,2);}
  else if(j.type==='med'&&T<.5){const d=dims(p),u=T/.5,hx=F.x+F.dir*14,hy=F.y-24;drawSpr(ctx,SPR.pill,MAPS.pill,hx+(p.x-hx)*u-4,hy+(p.y-d.h/2-hy)*u-Math.sin(u*Math.PI)*12,false,1);}
}

function dlgTick(dt){
  const canTalk=F.state==='idle'||(F.state==='job'&&F.job&&F.job.phase==='work');
  if(!D.cur&&D.q.length&&canTalk){D.cur=D.q.shift();D.shown=0;D.done=0;D.choicesShown=false;D.txt=D.cur.raw?msgText(D.cur):tr(msgText(D.cur));chEl.innerHTML='';
    if(D.cur.onShow)D.cur.onShow();if(D.cur.hl)document.querySelectorAll(D.cur.hl).forEach(e=>e.classList.add('pulse'));}
  if(D.cur){
    talkEl.classList.remove('quiet');whoEl.textContent='Flix';
    if(D.shown<D.txt.length){const b=Math.floor(D.shown);D.shown+=dt*42;if(Math.floor(D.shown)!==b&&b%3===0)blip(990,.02,'square',.015);}
    else{D.done+=dt;
      if(D.cur.choices&&!D.choicesShown){D.choicesShown=true;chEl.innerHTML=D.cur.choices.map((c,i)=>`<button data-ch="${i}">${esc(c.l)}</button>`).join('');}
      if(D.cur&&D.cur.wait&&D.cur.wait())advance();
      else if(D.cur&&!D.cur.hold&&!D.cur.wait&&!D.cur.choices&&D.done>7)advance();}
    if(D.cur){const typing=D.shown<D.txt.length;txtEl.textContent=D.txt.slice(0,Math.floor(D.shown));if(typing)txtEl.scrollTop=txtEl.scrollHeight;nextEl.style.visibility=(D.shown>=D.txt.length&&!D.cur.wait&&!D.cur.choices)?'visible':'hidden';}
  } else {
    talkEl.classList.add('quiet');nextEl.style.visibility='hidden';
    if(F.job){const p=S.pets.find(q=>q.id===F.job.pet);whoEl.textContent='Flix';
      txtEl.textContent=p?tr({feed:`${p.name} için mama hazırlıyor...`,wash:hab(p)==='tank'?'Akvaryumu temizliyor...':hab(p)==='terra'?'Teraryumu temizliyor...':hab(p)==='cage'?'Kafesi temizliyor...':`${ek(p.name,'ı')} yıkıyor...`,play:`${p.name} ile oynuyor...`,med:`${ek(p.name,'a')} ilacını veriyor...`}[F.job.type]):'';}
    else if(F.state==='walk'){whoEl.textContent='Flix';txtEl.textContent=tr('Flix geliyor...');}
    else{whoEl.textContent=tr(S.view==='salon'?'Salon':'Bahçe');txtEl.textContent=ticker();}
  }
  faceC.clearRect(0,0,16,12);const talking=D.cur&&D.shown<D.txt.length&&Math.floor(F.anim*8)%2;
  if(D.cur||F.state==='walk'||F.state==='job')drawSpr(faceC,(talking?SPR.flixT:SPR.flixA).slice(6,18),MAPS.flix,0,0,false);
  else drawSpr(faceC,SPR.house,MAPS.icon,4,2,false);
}
talkEl.addEventListener('click',e=>{const b=e.target.closest('[data-ch]');
  if(b&&D.cur&&D.cur.choices){const c=D.cur.choices[+b.dataset.ch];blip(880,.05);if(c.fn)c.fn();if(!D.cur.wait)advance();return;}
  if(!D.cur)return;if(D.shown<D.txt.length){D.shown=D.txt.length;return;}
  if(!D.cur.wait&&!D.cur.choices){blip(700,.03);advance();}
});
function ticker(){
  const ps=S.pets.filter(p=>p.room===S.view&&alive(p));
  if(!S.pets.length)return tr('Ev çok sessiz...');
  if(!ps.length)return tr(S.view==='bahce'?'Bahçede kimse yok.':'Salonda kimse yok.');
  return ps.map(p=>`${p.name} ${tr(statusText(p))}`).join(' · ');
}
function statusText(p){
  if(p.sick)return 'hasta görünüyor';const h=hab(p);const fs=furStatus(p);if(fs)return fs;
  if(p.state==='walk'){if(h==='tank')return 'yüzüyor';if(h==='terra')return p.kind==='snake'?'kıvrılarak geziniyor':'geziniyor';if(h==='cage')return p.out?'odada uçuyor':'kafeste zıplıyor';}
  return {sleep:'uyuyor',eat:'mamasını yiyor',toy:'oyuncakla oynuyor',care:'Flix ile',bath:'banyoda',dig:'toprağı kazıyor',stare:'kuşu izliyor',
    social:p.partner==='fight'?'kavga ediyor':'arkadaşıyla oynaşıyor',walk:p.hunger<30?'aç aç geziniyor':p.happy<30?'surat asmış geziniyor':'geziniyor',
    leaving:h==='cage'?'pencereye uçuyor':'kapıya doğru gidiyor',gone_out:'gitti'}[p.state]||(p.happy>70?'keyifli':p.happy<30?'mutsuz':h==='tank'?'süzülüyor':h==='terra'?'ısı lambasının altında':'etrafı izliyor');
}

// ================= SIMULATION =================
// ---- wandering off: generous, warned, never permanent, never the only pet ----
// pet spa: the shine lasts BAL.SPA_LAST minutes, the next visit is possible after BAL.SPA_CD minutes
const spaOn=p=>p.spaAt!=null&&S.gm-p.spaAt<BAL.SPA_LAST;
const spaLeft=p=>p.spaAt==null?0:Math.max(0,BAL.SPA_CD-(S.gm-p.spaAt));
const neglectLimit=p=>BAL.NEGLECT_LIMIT*tm(p,'patience')+BAL.NEGLECT_BOND*(bondLv(p)-1);
const inGrace=()=>S.level<BAL.GRACE_LEVEL||Date.now()-(S.firstTs||Date.now())<BAL.GRACE_DAYS*864e5;
const othersHome=p=>S.pets.some(q=>q!==p&&home(q)&&q.state!=='lost');
// A pet may wander off only after the player was warned about it (in the game, or by a reminder), never in the grace period,
// and never if it is the only pet at home.
const canWander=p=>!inGrace()&&!!p.warnSeen&&othersHome(p);
function warnPet(p,lvl){const h=hab(p);
  if(S.ev)return; // during an absence the warning is shown in the welcome-back messages instead
  say(lvl<2?`${p.name} biraz üzgün, seni özledi. Ona mama koyup biraz sevgi verelim mi?`:
    isBox(h)?`${p.name} çok üzgün, yuvası da bakım istiyor. Ona hemen bakalım, yoksa bakımevinden yardım isteyeceğim.`:
    h==='cage'?`${p.name} durmadan pencereye bakıyor. Ona hemen bakalım, yoksa dolaşmaya çıkabilir!`:
    `${p.name} çok üzgün, kapıya bakıp duruyor. Ona hemen bakalım, yoksa dolaşmaya çıkabilir!`,{urgent:true,onShow:()=>{p.warnSeen=true;}});
  blip(220,.25,'triangle',.07);}
function wanderOff(p){const h=hab(p);
  p.state='lost';p.lostLeft=BAL.RETURN_AFTER;p.room='salon';p.out=false;p.lostMode=isBox(h)?'shelter':'run';p.srch=null;p.searchCD=0;p.goal=null;S.sensT=Date.now();
  if(S.ev){S.ev.push({k:p.lostMode,p});return;}
  if(S.sel!==p.id)S.sel=p.id;
  say(isBox(h)?`${p.name} için bakımevinden yardım istedim, orada iyi bakılıyor. Panelden ücretsiz geri getirebilirsin.`:
    `${p.name} dolaşmaya çıktı! Merak etme, birlikte bulacağız: panelde "Mahallede ara"ya bas. Bulamazsak komşular onu yarın getirir.`,{urgent:true});
  jingle([523,440,392]);}
// A pet comes home: found in the search, brought back from the care centre, or (when time runs out) brought by a neighbour. Always free.
function comeHome(p,how){const h=hab(p);
  Object.assign(p,{state:'idle',timer:1,room:'salon',hunger:Math.max(p.hunger,how==='found'?45:60),happy:Math.max(p.happy,60),clean:Math.max(p.clean,how==='found'?45:60),energy:Math.max(p.energy,55),
    neglect:0,warned:0,warnSeen:false,lostLeft:0,searchCD:0,srch:null,goal:null,out:false});delete p.lostMode;S.sensT=Date.now();
  if(isBox(h)){const b=boxOf(p);p.x=b.x+b.w/2;p.y=b.y+b.h-3;}
  else if(!S.ev&&h==='cage'){p.out=true;p.x=WINDOW.x;p.y=WINDOW.y;const [x,y]=perchPos(p);goAny(p,x,y,'home');S.winOpen=1.5;}
  else if(!S.ev){p.x=EXIT.salon.front[0];p.y=EXIT.salon.front[1];goTo(p,86,104,null);S.doorOpen=1.6;S.doorRoom='salon';}
  if(S.ev){S.ev.push({k:'back',p});return;}
  if(how==='neighbor'){say(isBox(h)?`İyi haber: bakımevi ${ek(p.name,'ı')} eve getirdi!`:`İyi haber: komşumuz ${ek(p.name,'ı')} eve getirdi!`,{urgent:true});jingle([523,659,784]);}
}
// Pets sleep through the night (a night owl wakes at night once rested); by day they wake up rested.
const wakeOk=p=>p.trait==='gece'?(isNight()?p.energy>=60:p.energy>=99):(!isNight()&&p.energy>=95);
function decay(p,gm){
  if(!alive(p))return;
  const sl=p.state==='sleep',gard=p.room==='bahce',h=hab(p);
  const aw=S.ev?BAL.AWAY_DRAIN:1; // while the game is closed needs drop slower
  p.hunger=clamp(p.hunger-gm*aw*(sl?BAL.SLEEP_HUNGER:BAL.AWAKE_HUNGER)*tm(p,'hungerDecay')*rate(p,'h'));
  p.clean=clamp(p.clean-gm*aw*.09*rate(p,'c')*(gard?1.3:1)*(sl?BAL.SLEEP_CLEAN:1));
  p.energy=clamp(p.energy+(sl?gm*.42*tm(p,'sleepGain')*furSleepX(p):-gm*.13*tm(p,'energyDecay')*rate(p,'e')*(p.sick?1.5:1)));
  let hd=.1;if(p.hunger<30)hd+=.15;if(p.clean<30)hd+=.08;if(p.energy<15)hd+=.06;if(p.sick)hd+=.15;
  if(h==='floor')hd+=S.dirt.filter(d=>d.room===p.room).length*.02;
  if(p.trait==='nazli'&&S.gm-p.lastPetT>180)hd*=1.3;
  if(S.toys.some(t=>likes(t.id,p)&&(TOYS[t.id].hab||t.room===p.room)))hd*=.8;
  if(p.trait==='sosyal'&&S.pets.filter(q=>q!==p&&alive(q)&&q.room===p.room).length)hd*=.7;
  if(p.kind==='fish'&&S.pets.some(q=>q.kind==='shark'&&alive(q))&&!S.toys.some(t=>t.id==='castle'))hd*=1.4;
  if(gard)hd*=['dog','rabbit','fennec','squirrel'].includes(p.kind)?.7:.9;
  if(p.room==='cati')hd*=(p.trait==='gece'||p.kind==='owl')?.7:.9;
  hd*=Math.pow(.95,Math.min(4,decorIn(isBox(h)||h==='cage'?'salon':p.room)));
  if(bondLv(p)>=5)hd*=.85;
  if(spaOn(p))hd*=BAL.SPA_JOY;
  hd*=tm(p,'happyDecay')*rate(p,'hp');
  if(S.ev)hd*=BAL.AWAY_HAPPY; // while the game is closed pets miss you, but gently
  if(!sl)p.happy=clamp(p.happy-gm*hd);
  if(S.ev&&p._fl){p.hunger=Math.max(p.hunger,p._fl.h);p.happy=Math.max(p.happy,p._fl.hp);p.clean=Math.max(p.clean,p._fl.c);} // the away floor
  if(p.clean<15&&!p.sick&&!sl&&!S.ev){p.sickAcc+=gm;if(p.sickAcc>BAL.SICK_AFTER){p.sick=true;p.sickAcc=0;
    say(`${p.name} hastalandı! Uzun süre kirli kaldı. Mağazadan ilaç alalım, ben veririm.`,{urgent:true});}}
  else if(p.clean>=15)p.sickAcc=Math.max(0,p.sickAcc-gm);
  const bad=p.happy<25&&(p.hunger<25||p.clean<25||p.sick);
  p.neglect=bad?p.neglect+gm:Math.max(0,p.neglect-gm*3);
  const limit=neglectLimit(p);
  if(p.neglect>limit*BAL.WARN1&&p.warned<1){p.warned=1;warnPet(p,1);}
  if(p.neglect>limit*BAL.WARN2&&p.warned<2){p.warned=2;warnPet(p,2);}
  if(p.neglect<10){p.warned=0;p.warnSeen=false;}
  if(p.neglect>limit){
    if(sl||p.state==='care'||!canWander(p))p.neglect=limit*BAL.NEGLECT_HOLD; // sad but safe at home
    else if(isBox(h)||S.ev)wanderOff(p);
    else if(h==='cage'){p.out=true;goAny(p,WINDOW.x,WINDOW.y,'leave');p.state='leaving';}
    else{const [x,y]=EXIT[p.room].front;goTo(p,x,y,'leave');p.state='leaving';}
  }
}
function simGame(gm){
  S.gm+=gm;if(S.tut<99)return;
  S.pets.forEach(p=>{decay(p,gm);
    if(p.state==='lost'){p.lostLeft-=gm;if(p.searchCD>0)p.searchCD-=gm;if(p.lostLeft<=0)comeHome(p,'neighbor');}
  });
  const hp=S.pets.filter(p=>alive(p)&&p.happy>60).reduce((a,p)=>a+(SP[p.kind].ex?2:1)*(bondLv(p)>=4?1.5:1),0);
  S.coinAcc+=gm*hp/BAL.PASSIVE_EVERY*(S.ev?BAL.PASSIVE_AWAY:1);if(S.coinAcc>=1){const n=Math.floor(S.coinAcc);S.coins+=n;S.coinAcc-=n;}
  S.pets.filter(p=>alive(p)&&hab(p)==='floor'&&p.clean<50).forEach(p=>{if(S.dirt.length<8&&Math.random()<gm*.008)S.dirt.push({x:24+Math.random()*112,y:94+Math.random()*22,room:p.room});});
  const al=S.pets.filter(alive);if(al.length&&al.every(p=>p.happy>=80))S.dayHappy=true;
}
function likedToy(p){const l=S.toys.filter(t=>!TOYS[t.id].hab&&t.room===p.room&&likes(t.id,p));return l.length?rnd(l):null;}
function sleepy(p){return p.energy<20||(isNight()&&p.trait!=='gece'&&p.energy<70)||(p.trait==='gece'&&!isNight()&&p.energy<45);}
function think(p){
  const h=hab(p);
  if(p.sick)bubble(p,'sick');
  if(moodThink(p))return; // furni: moods
  if(h==='terra'){
    if(sleepy(p)){goSleep(p);return;}
    const fy=TERRA.y+TERRA.h-2;
    if(S.bowls[p.id]&&p.hunger<95){goAny(p,TERRA.x+TERRA.w/2,fy,'eat');return;}
    if(p.hunger<30)bubble(p,'bowl');else if(p.clean<30)bubble(p,'drop');
    goAny(p,TERRA.x+8+Math.random()*(TERRA.w-14),fy,null);return;}
  if(h==='tank'){
    if(sleepy(p)){goSleep(p);return;}
    if(p.kind==='fish'){const sh=S.pets.find(q=>q.kind==='shark'&&alive(q));if(sh&&Math.abs(sh.x-p.x)<10&&Math.random()<.5){bubble(p,'alert',1.5);goAny(p,sh.x<TANK.x+14?TANK.x+TANK.w-5:TANK.x+6,p.y,null);return;}}
    if(S.bowls[p.id]&&p.hunger<95){goAny(p,TANK.x+8+Math.random()*12,TANK.y+12,'eat');return;}
    if(p.hunger<30)bubble(p,'bowl');else if(p.clean<30)bubble(p,'drop');
    if(Math.random()<.3)puff(p.x+p.dir*6,p.y-6,'bub',1,{room:'salon',vy:-8,t:1.4});
    goAny(p,TANK.x+8+Math.random()*(TANK.w-14),TANK.y+12+Math.random()*(TANK.h-14),null);return;}
  if(h==='cage'){
    const [px,py]=perchPos(p);
    if(sleepy(p)){goSleep(p);return;}
    if(S.bowls[p.id]&&p.hunger<95){goAny(p,CAGE.x+CAGE.w-8,py,'eat');p.out=false;return;}
    if(p.hunger<30)bubble(p,'bowl');else if(p.happy<30)bubble(p,'broken');
    if(!p.out&&p.happy>45&&Math.random()<.3&&S.view==='salon'){p.out=true;goAny(p,14+Math.random()*130,16+Math.random()*58,null);return;}
    if(p.out){if(Math.random()<.4)goAny(p,px,py,'home');else goAny(p,14+Math.random()*130,16+Math.random()*58,null);return;}
    if(Math.random()<.3)puff(p.x,p.y-12,'note',1,{room:'salon',vy:-10});
    goAny(p,px+(Math.random()*6-3),py,null);return;}
  if(sleepy(p)){goSleep(p);return;}
  if(p.hunger<60&&S.bowls[p.id]){goEat(p);return;}
  if(!p.sick){if(p.hunger<30&&!S.bowls[p.id])bubble(p,'bowl');else if(p.clean<30)bubble(p,'drop');else if(p.happy<30)bubble(p,'broken');}
  const r=Math.random();
  if(furThink(p))return; // furni
  if(p.room==='bahce'&&['dog','fennec','squirrel','rabbit'].includes(p.kind)&&r<.16){p.state='dig';p.timer=2.4;return;}
  if(p.kind==='cat'&&p.room==='salon'&&r<.1&&S.pets.some(q=>alive(q)&&hab(q)==='cage'&&!q.out)){goTo(p,CAGE.x+CAGE.w/2,88,'stare');return;}
  const other=openRooms().filter(x=>x!==p.room);
  if(other.length&&r<(p.kind==='dog'||p.kind==='rabbit'||p.trait==='gece'?.18:.08)){
    let to=rnd(other);if(other.includes('bahce')&&['dog','rabbit','fennec'].includes(p.kind)&&Math.random()<.6)to='bahce';if(other.includes('cati')&&p.trait==='gece'&&Math.random()<.6)to='cati';
    toRoom(p,to,()=>{p.state='idle';p.timer=1;});return;}
  if(r<.42){const t=likedToy(p);if(t){goTo(p,t.x+(Math.random()<.5?-18:18),t.y,{toy:t.id});return;}}
  const others=S.pets.filter(o=>o!==p&&o.room===p.room&&o.state==='idle'&&hab(o)==='floor');
  if(r<.62&&others.length){const o=rnd(others);const mx=(p.x+o.x)/2,my=(p.y+o.y)/2;goTo(p,mx-16,my,{meet:o.id});goTo(o,mx+16,my,{meet:p.id});return;}
  if(p.neglect>60&&Math.random()<.5){const [x,y]=EXIT[p.room].front;goTo(p,x-18,y,null);return;}
  const [wx,wy]=furFree(18+Math.random()*124,90+Math.random()*26,p.room);goTo(p,wx,wy,null);
}
function arrive(p){
  const g=p.goal;p.goal=null;
  if(g&&g.fur){furArrive(p,g);return;} // furni
  if(g&&g.mood){moodBegin(p);return;}
  if(g==='leave'){p.state='gone_out';p.timer=1.6;if(hab(p)==='cage')S.winOpen=2;else{S.doorOpen=1.8;S.doorRoom=p.room;}blip(196,.25,'triangle',.07);return;}
  if(g&&g.room){p.room=g.room;const [ex,ey]=EXIT[g.room].garden;p.x=ex;p.y=ey;p.state='idle';p.timer=.6;if(g.then)g.then();return;}
  if(g==='eat'){if(S.bowls[p.id]){p.state='eat';p.timer=hab(p)==='floor'?3:2;p.dir=hab(p)==='cage'?1:-1;}else{p.state='idle';p.timer=1;}return;}
  if(g==='sleep'){p.state='sleep';return;}
  if(g==='home_sleep'){p.out=false;p.state='sleep';return;}
  if(g==='home'){p.out=false;p.state='idle';p.timer=2+Math.random()*3;return;}
  if(g==='care'){p.out=false;p.state='care';return;}
  if(g==='stare'){p.state='stare';p.timer=2.6;p.dir=1;bubble(p,'alert',2.4);const b=S.pets.find(q=>alive(q)&&hab(q)==='cage'&&!q.out);if(b){bubble(b,'anger',2.4);blip(1500,.04);}return;}
  if(g&&g.toy){const t=S.toys.find(x=>x.id===g.toy);if(t){p.state='toy';p.timer=3.2;p.toyRef=t;p.dir=t.x>p.x?1:-1;}else{p.state='idle';p.timer=1;}return;}
  if(g&&g.meet){const o=S.pets.find(q=>q.id===g.meet);
    if(o&&o.room===p.room&&(o.state==='idle'||o.state==='walk')&&Math.abs(o.x-p.x)<46){
      const fight=(p.happy<35||o.happy<35)||(p.kind!==o.kind&&Math.random()<.25&&(p.trait==='nazli'||o.trait==='nazli'));
      [p,o].forEach(q=>{q.state='social';q.timer=2.6;q.partner=fight?'fight':'love';q.dir=(q===p?(o.x>p.x?1:-1):(p.x>o.x?1:-1));
        q.happy=clamp(q.happy+(fight?-6:8*tm(q,'socialJoy')));bubble(q,fight?'anger':'heart',2.4);q.goal=null;});
      if(p.room===S.view)blip(fight?180:990,.08);
    } else {p.state='idle';p.timer=1;}
    return;}
  p.state='idle';p.timer=hab(p)==='floor'?2+Math.random()*4:1+Math.random()*2.5;
}
function updatePet(p,dt){
  p.anim+=dt;if(p.bubT>0){p.bubT-=dt;if(p.bubT<=0)p.bub=null;}
  if(furUpdate(p,dt))return; // furni
  const vis=p.room===S.view,h=hab(p);
  switch(p.state){
    case 'walk':case 'leaving':{const dx=p.tx-p.x,dy=p.ty-p.y,d=Math.hypot(dx,dy);
      const sp=(h==='tank'?(p.kind==='shark'?16:11):h==='terra'?(p.kind==='snake'?6:4):h==='cage'?(p.out||p.state==='leaving'?42:16):(p.state==='leaving'?12:SP[p.kind].spd))*dt;
      if(Math.abs(dx)>.5)p.dir=dx>0?1:-1;if(d<=sp){p.x=p.tx;p.y=p.ty;arrive(p);}else{p.x+=dx/d*sp;p.y+=dy/d*sp;}break;}
    case 'idle':p.timer-=dt;if(p.timer<=0)think(p);break;
    case 'eat':p.timer-=dt;if(vis&&Math.random()<dt*2)blip(500+Math.random()*100,.03,'square',.02);
      if(p.timer<=0){p.hunger=clamp(p.hunger+50);p.happy=clamp(p.happy+5*tm(p,'foodJoy'));S.bowls[p.id]=false;p.state='idle';p.timer=1;bubble(p,'heart',1.5);}break;
    case 'toy':p.timer-=dt;if(p.timer<=0){p.happy=clamp(p.happy+12*tm(p,'toyJoy'));p.energy=clamp(p.energy-4);p.state='idle';p.timer=1;bubble(p,'heart',1.5);S.c.toy++;
      if(Math.random()<.4){S.coins++;if(vis)puffAt(p,'coin',1);}}break;
    case 'dig':p.timer-=dt;if(vis&&Math.random()<dt*10)puff(p.x+p.dir*8,p.y-2,'dirt',1,{vy:-16,g:80,t:.5,room:p.room});
      if(p.timer<=0){const c=p.kind==='fennec'?3:1;if(Math.random()<.6){S.coins+=c;puffAt(p,'coin',1);if(vis)blip(1200,.05);}p.happy=clamp(p.happy+5);p.state='idle';p.timer=1.5;}break;
    case 'social':case 'treat':case 'stare':p.timer-=dt;if(p.timer<=0){p.state='idle';p.timer=1.5+Math.random()*2;}break;
    case 'care':p.dir=hab(p)==='floor'?(F.x>p.x?1:-1):p.dir;if(!F.job||F.job.pet!==p.id){if(!F.jobs.some(j=>j.pet===p.id)){p.state='idle';p.timer=1;}}break;
    case 'sleep':if(wakeOk(p)){p.state='idle';p.timer=1;}break;
    case 'gone_out':p.timer-=dt;if(p.timer<=0)wanderOff(p);break;
  }
}

// ================= RENDER =================
const cv=document.getElementById('room'),ctx=cv.getContext('2d');
const R=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(x,y,w,h);};
function line(x0,y0,x1,y1,c){const n=Math.max(Math.abs(x1-x0),Math.abs(y1-y0),1);for(let i=0;i<=n;i++)R(Math.round(x0+(x1-x0)*i/n),Math.round(y0+(y1-y0)*i/n),1,1,c);}
function skyCol(){return isNight()?'#1a1c2c':isEve()?'#ef7d57':'#41a6f6';}
function drawSalon(){
  const wl=wallOf('salon');drawWallPat(R,wl,0,0,160,76);R(0,0,160,3,'#1a1c2c');
  drawFloorPat(R,wl,0,76,160,44,7);
  R(0,73,160,4,'#1a1c2c');R(0,74,160,2,'#566c86');
  for(let r=0;r<12;r++){const w=Math.round(Math.sqrt(1-((r-6)/6.5)**2)*40);R(70-w,97+r,w*2,1,r===0||r===11?'#5d275d':'#b13e53');}
  for(let r=2;r<10;r++){const w=Math.round(Math.sqrt(1-((r-6)/6.5)**2)*32);R(70-w,97+r,1,1,'#ffcd75');R(70+w,97+r,1,1,'#ffcd75');}
  R(2,24,22,52,'#1a1c2c');
  if(S.garden){R(4,26,18,48,skyCol());R(4,56,18,18,'#38b764');R(4,52,18,4,'#d9a066');R(12,26,2,48,'#8b5a3c');R(4,48,18,2,'#8b5a3c');R(18,50,2,3,'#ffcd75');}
  else{R(4,26,18,48,'#b13e53');for(let x=5;x<22;x+=3)R(x,26,1,48,'#8e2f42');R(4,26,18,3,'#5d275d');}
  // window
  const sky=skyCol(),wo=S.winOpen>0;R(27,9,32,29,'#f4f4f4');R(29,11,28,25,sky);
  if(wo){R(29,11,4,25,'#f4f4f4');R(53,11,4,25,'#f4f4f4');}else{R(42,11,2,25,'#f4f4f4');R(29,22,28,2,'#f4f4f4');}
  if(isNight()){[[32,14],[38,19],[50,15],[54,30],[33,32],[47,28]].forEach(([x,y])=>R(x,y,1,1,'#ffcd75'));R(50,17,4,4,'#f4f4f4');R(51,17,3,3,'#1a1c2c');}
  else if(!isEve()){R(31,15,9,3,'#f4f4f4');R(33,13,5,2,'#f4f4f4');R(46,29,8,3,'#f4f4f4');}else R(48,28,6,6,'#ffcd75');
  R(25,38,36,3,'#94b0c2');
  // picture
  R(94,10,28,20,'#ffcd75');R(96,12,24,16,'#73eff7');R(96,22,24,6,'#38b764');R(100,17,8,5,'#257179');R(102,15,4,2,'#257179');R(110,19,8,3,'#257179');R(113,14,3,3,'#ffcd75');
  // clock above door
  R(131,6,15,15,'#1a1c2c');R(132,7,13,13,'#ffcd75');R(133,8,11,11,'#f4f4f4');
  const t=tod(),hA=((t/60)%12)/12*Math.PI*2,mA=(t%60)/60*Math.PI*2;
  line(138,13,138+Math.round(Math.sin(hA)*3),13-Math.round(Math.cos(hA)*3),'#1a1c2c');line(138,13,138+Math.round(Math.sin(mA)*4),13-Math.round(Math.cos(mA)*4),'#b13e53');
  // front door
  const open=S.doorOpen>0&&S.doorRoom==='salon';
  R(126,24,26,52,'#1a1c2c');
  if(open){R(128,26,22,50,'#38b764');R(128,26,22,12,sky);R(128,58,22,18,'#257179');R(128,26,5,50,'#8b5a3c');}
  else{R(128,26,22,50,'#b13e53');R(131,29,16,18,'#8e2f42');R(131,53,16,18,'#8e2f42');R(145,50,3,3,'#ffcd75');}
  // "have you seen me?" posters on the door while a pet is out wandering
  let li=0;
  S.pets.forEach(p=>{
    if(p.state==='lost'&&p.lostMode!=='shelter'&&li<2&&!open){const px=130,py=29+li*24;R(px,py,18,22,'#f4f4f4');R(px+2,py+2,14,3,'#b13e53');
      const s=petSpr(p,'A'),k=s.rows[0].length>14?.75:1;ctx.save();ctx.translate(px+9-s.rows[0].length*k/2,py+19-s.rows.length*k);ctx.scale(k,k);drawSpr(ctx,s.rows,s.map,0,0,false);ctx.restore();li++;}
  });
  R(BED.x-20,BED.y-7,40,9,'#5d275d');R(BED.x-17,BED.y-5,34,5,'#b55088');R(BED.x-20,BED.y+2,40,2,'#3e1a3e');R(BED.x-20,BED.y-9,40,2,'#7a3a7a');
  // lamp
  R(84,0,1,5,'#1a1c2c');R(80,5,9,4,'#ffcd75');R(79,9,11,1,'#ef7d57');
}
function drawDresser(){
  if(!hasHab('tank')&&!hasHab('terra'))return;
  R(60,70,68,20,'#8b5a3c');R(62,72,64,16,'#a86b45');R(93,72,2,16,'#8b5a3c');[70,84,104,118].forEach(x=>R(x,79,3,2,'#ffcd75'));R(60,70,68,2,'#5a3a26');
}
function drawTerraBack(){
  if(!hasHab('terra'))return;const T=TERRA;
  R(T.x-1,T.y-1,T.w+2,T.h+2,'#1a1c2c');R(T.x,T.y,T.w,T.h,'#4a3a30');R(T.x,T.y+T.h-5,T.w,5,'#d9a066');R(T.x+2,T.y+T.h-4,2,1,'#b5784a');R(T.x+16,T.y+T.h-3,3,1,'#b5784a');
  R(T.x+T.w-9,T.y+T.h-9,7,5,'#566c86');R(T.x+T.w-8,T.y+T.h-10,5,1,'#94b0c2');
  line(T.x+2,T.y+T.h-6,T.x+14,T.y+8,'#8b5a3c');line(T.x+3,T.y+T.h-6,T.x+15,T.y+8,'#6b4430');R(T.x+12,T.y+7,3,2,'#38b764');
  R(T.x+T.w/2-4,T.y-3,8,3,'#333c57');R(T.x+T.w/2-2,T.y,4,1,'#e22511');
  ctx.fillStyle='rgba(239,125,87,.12)';ctx.beginPath();ctx.moveTo(T.x+T.w/2-2,T.y);ctx.lineTo(T.x+T.w/2+2,T.y);ctx.lineTo(T.x+T.w/2+10,T.y+T.h);ctx.lineTo(T.x+T.w/2-10,T.y+T.h);ctx.closePath();ctx.fill();
  if(S.pets.some(p=>hab(p)==='terra'&&S.bowls[p.id])){R(T.x+12,T.y+T.h-6,2,1,'#38b764');R(T.x+16,T.y+T.h-6,2,1,'#38b764');}
}
function drawTerraFront(){
  if(!hasHab('terra'))return;const T=TERRA;
  const ps=S.pets.filter(p=>alive(p)&&hab(p)==='terra'),dirty=ps.length?Math.min(...ps.map(p=>p.clean)):100;
  if(dirty<70){ctx.fillStyle=`rgba(110,80,50,${(70-dirty)/120})`;ctx.fillRect(T.x,T.y,T.w,T.h);}
  R(T.x+2,T.y+3,1,6,'rgba(255,255,255,.4)');
}
function drawTankBack(){
  if(!hasHab('tank'))return;
  const T=TANK;
  R(T.x-1,T.y-1,T.w+2,T.h+2,'#1a1c2c');R(T.x,T.y,T.w,T.h,'#c2d3dd');R(T.x,T.y+4,T.w,T.h-4,'#41a6f6');R(T.x,T.y+4,T.w,2,'#73eff7');
  R(T.x,T.y+T.h-4,T.w,4,'#ffcd75');R(T.x+3,T.y+T.h-3,2,1,'#d9a066');R(T.x+20,T.y+T.h-2,3,1,'#d9a066');
  [[T.x+5,10],[T.x+9,7],[T.x+T.w-7,12]].forEach(([x,hh])=>{for(let i=0;i<hh;i++)R(x+(i%3===0?1:0),T.y+T.h-4-i,1,1,'#38b764');});
  if(S.toys.some(t=>t.id==='castle'))drawSpr(ctx,SPR.castle,MAPS.castle,T.x+T.w-13,T.y+T.h-4-12,false,2);
  if(S.pets.some(p=>hab(p)==='tank'&&S.bowls[p.id]))for(let i=0;i<5;i++)R(T.x+5+i*4,T.y+5+(i%2),1,1,'#ffcd75');
}
function drawTankFront(){
  if(!hasHab('tank'))return;const T=TANK;
  const fishes=S.pets.filter(p=>alive(p)&&hab(p)==='tank'),dirty=fishes.length?Math.min(...fishes.map(p=>p.clean)):100;
  if(dirty<70){ctx.fillStyle=`rgba(56,140,60,${(70-dirty)/140})`;ctx.fillRect(T.x,T.y+4,T.w,T.h-4);}
  R(T.x+2,T.y+6,1,8,'rgba(255,255,255,.5)');R(T.x+4,T.y+6,1,3,'rgba(255,255,255,.5)');
}
function drawCageBack(){
  if(!hasHab('cage'))return;const C=CAGE;
  R(C.x+C.w/2,0,1,C.y-2,'#1a1c2c');R(C.x+C.w/2-2,C.y-3,5,2,'#ffcd75');
  for(let i=0;i<4;i++)R(C.x+4+i*2,C.y-1-i,C.w-8-i*4,1,'#ffcd75');
  R(C.x+2,C.perchY,C.w-4,1,'#8b5a3c');
  R(C.x+C.w-8,C.perchY+1,6,4,'#94b0c2');if(S.pets.some(p=>hab(p)==='cage'&&S.bowls[p.id]))R(C.x+C.w-7,C.perchY+1,4,2,'#ffcd75');
  if(S.toys.some(t=>t.id==='bell'))drawSpr(ctx,SPR.bell,MAPS.bell,C.x+5,C.y+2,false,1);
}
function drawCageFront(){
  if(!hasHab('cage'))return;const C=CAGE;
  for(let x=C.x;x<=C.x+C.w;x+=4)R(x,C.y,1,C.h,'#ffcd75');R(C.x,C.y,C.w+1,1,'#ffcd75');R(C.x-1,C.y+C.h,C.w+3,3,'#d9a066');
  const birds=S.pets.filter(p=>alive(p)&&hab(p)==='cage');
  if(birds.length&&birds.every(p=>p.state==='sleep'&&!p.out)){R(C.x-2,C.y-4,C.w+5,C.h+2,'#5d275d');for(let x=C.x;x<C.x+C.w;x+=5)R(x,C.y-4,2,C.h+2,'#7a3a7a');R(C.x-2,C.y+C.h-4,C.w+5,2,'#3e1a3e');}
}
// ---- seasons (real calendar) and small events
function season(){const m=new Date().getMonth();return m===11||m<2?'winter':m<5?'spring':m<8?'summer':'autumn';}
// A number that grows by 1 every season (December belongs to the next year's winter). The season gift is tied to it.
function seasonId(){const d=new Date(),m=d.getMonth();return (d.getFullYear()+(m===11?1:0))*4+(m===11||m<2?0:m<5?1:m<8?2:3);}
function seasonEvent(){const d=new Date(),m=d.getMonth(),day=d.getDate();if((m===11&&day>=15)||(m===0&&day<=6))return 'newyear';if((m===9&&day>=24)||(m===10&&day<=2))return 'halloween';return null;}
function weather(t,c,x0,y0,w,h){const se=season();c=c||ctx;
  if(se==='winter')for(let i=0;i<26;i++){const x=x0+((i*37+t*6*(1+i%3))%w),y=y0+((i*53+t*(12+i%4*3))%h);c.fillStyle='#f4f4f4';c.fillRect(Math.round(x),Math.round(y),1,1);}
  if(se==='autumn')for(let i=0;i<7;i++){const y=y0+((i*41+t*9)%h),x=x0+((i*29+Math.sin(t*2+i)*6+t*4)%w);c.fillStyle=i%2?'#ef7d57':'#b13e53';c.fillRect(Math.round(x),Math.round(y),2,1);}
  if(se==='spring')for(let i=0;i<6;i++){const y=y0+((i*47+t*7)%h),x=x0+((i*31+Math.sin(t+i)*5)%w);c.fillStyle='#ffb3c8';c.fillRect(Math.round(x),Math.round(y),1,1);}}
function drawAttic(t){
  const wl=wallOf('cati');drawWallPat(R,wl,0,0,160,78);
  for(let y=0;y<62;y++){const w=Math.round((62-y)*1.25);R(0,y,w,1,'#3a2420');R(160-w,y,w,1,'#3a2420');R(w,y,2,1,'#8b5a3c');R(158-w,y,2,1,'#8b5a3c');}
  R(78,0,4,8,'#8b5a3c');
  // round window
  const sky=skyCol();for(let yy=-12;yy<=12;yy++){const w=Math.round(Math.sqrt(144-yy*yy));R(80-w,30+yy,w*2,1,'#1a1c2c');}
  for(let yy=-10;yy<=10;yy++){const w=Math.round(Math.sqrt(100-yy*yy));R(80-w,30+yy,w*2,1,sky);}
  if(isNight()){[[74,24],[84,22],[78,34],[86,31],[73,31]].forEach(([x,y])=>R(x,y,1,1,'#ffcd75'));R(83,25,3,3,'#f4f4f4');if(Math.floor(t*.4)%6===0){const u=(t*.4%1);R(Math.round(72+u*14),Math.round(22+u*6),2,1,'#fff2b0');}}
  else if(isEve())R(80,32,5,5,'#ffcd75');else{R(73,28,8,2,'#f4f4f4');R(76,26,4,2,'#f4f4f4');}
  ctx.save();ctx.beginPath();ctx.arc(80,30,10,0,Math.PI*2);ctx.clip();weather(t,ctx,70,20,20,20);ctx.restore();
  R(79,19,2,22,'#8b5a3c');R(69,29,22,2,'#8b5a3c');
  R(0,75,160,3,'#3a2420');
  drawFloorPat(R,wl,0,78,160,42,6);
  // floor hatch with ladder (to the salon)
  R(4,94,26,12,'#1a1c2c');R(6,96,22,8,'#333c57');R(9,94,2,12,'#d9a066');R(23,94,2,12,'#d9a066');R(9,98,16,1,'#d9a066');R(9,102,16,1,'#d9a066');
  // big floor cushion bed
  R(BEDA.x-20,BEDA.y-7,40,9,'#257179');R(BEDA.x-17,BEDA.y-5,34,5,'#38b764');R(BEDA.x-20,BEDA.y+2,40,2,'#1a4a50');R(BEDA.x-20,BEDA.y-9,40,2,'#73eff7');
  // old trunk + hanging bulb
  R(140,62,16,14,'#5a3a26');R(140,62,16,3,'#3a2420');R(147,67,2,3,'#ffcd75');
  R(110,0,1,14,'#1a1c2c');R(108,14,5,4,'#ffcd75');
}
const DECOR_DRAW={
 plant:(c,x,y)=>{const Q=(a,b,w,h,col)=>{c.fillStyle=col;c.fillRect(x+a,y+b,w,h);};Q(1,12,8,7,'#b13e53');Q(0,11,10,2,'#8e2f42');Q(4,2,2,10,'#257179');Q(0,4,4,3,'#38b764');Q(6,1,4,3,'#38b764');Q(2,0,3,2,'#a7f070');Q(5,6,4,3,'#38b764');},
 shelf:(c,x,y)=>{const Q=(a,b,w,h,col)=>{c.fillStyle=col;c.fillRect(x+a,y+b,w,h);};Q(0,6,26,2,'#8b5a3c');Q(2,0,3,6,'#b13e53');Q(5,1,3,5,'#3b5dc9');Q(8,0,2,6,'#ffcd75');Q(10,2,3,4,'#38b764');Q(15,1,3,5,'#e22511');Q(18,3,6,3,'#73eff7');},
 sofa:(c,x,y)=>{const Q=(a,b,w,h,col)=>{c.fillStyle=col;c.fillRect(x+a,y+b,w,h);};Q(0,0,26,8,'#3b5dc9');Q(0,8,26,7,'#41a6f6');Q(-2,4,4,12,'#29366f');Q(24,4,4,12,'#29366f');Q(2,15,2,3,'#1a1c2c');Q(22,15,2,3,'#1a1c2c');Q(4,9,8,4,'#73eff7');},
 trophy:(c,x,y)=>{const Q=(a,b,w,h,col)=>{c.fillStyle=col;c.fillRect(x+a,y+b,w,h);};Q(1,0,8,5,'#ffcd75');Q(0,1,1,3,'#ffcd75');Q(9,1,1,3,'#ffcd75');Q(3,5,4,2,'#d9a066');Q(4,7,2,1,'#d9a066');Q(2,8,6,2,'#8b5a3c');Q(4,1,2,2,'#e22511');},
 flowers:(c,x,y)=>{const Q=(a,b,w,h,col)=>{c.fillStyle=col;c.fillRect(x+a,y+b,w,h);};Q(0,6,30,5,'#8b5a3c');[[2,'#b13e53'],[7,'#ffcd75'],[12,'#f4f4f4'],[17,'#b55088'],[22,'#ef7d57'],[27,'#41a6f6']].forEach(([d,col])=>{Q(d,2,1,4,'#257179');Q(d-1,0,3,2,col);});},
 pond:(c,x,y)=>{for(let yy=0;yy<10;yy++){const w=Math.round(Math.sqrt(1-((yy-4.5)/5)**2)*14);c.fillStyle=yy===0||yy===9?'#94b0c2':'#3b5dc9';c.fillRect(x+14-w,y+yy,w*2,1);}c.fillStyle='#73eff7';c.fillRect(x+6,y+3,5,1);c.fillStyle='#38b764';c.fillRect(x+18,y+5,4,2);c.fillRect(x+19,y+4,1,1);},
 swing:(c,x,y)=>{const Q=(a,b,w,h,col)=>{c.fillStyle=col;c.fillRect(x+a,y+b,w,h);};Q(0,0,1,20,'#f4f4f4');Q(11,0,1,20,'#f4f4f4');Q(-2,20,16,2,'#8b5a3c');},
 birdhouse:(c,x,y)=>{const Q=(a,b,w,h,col)=>{c.fillStyle=col;c.fillRect(x+a,y+b,w,h);};Q(5,10,2,24,'#8b5a3c');Q(1,3,10,8,'#ffcd75');Q(0,1,12,2,'#b13e53');Q(2,0,8,1,'#b13e53');Q(5,5,2,3,'#1a1c2c');},
 cushions:(c,x,y)=>{const Q=(a,b,w,h,col)=>{c.fillStyle=col;c.fillRect(x+a,y+b,w,h);};Q(0,6,14,6,'#b13e53');Q(10,7,14,5,'#ffcd75');Q(4,1,12,6,'#3b5dc9');Q(6,2,3,2,'#73eff7');Q(13,8,3,2,'#fff2b0');},
 lights:(c,x,y,t)=>{const cols=['#e22511','#ffcd75','#38b764','#41a6f6','#b55088'];for(let i=0;i<14;i++){const xx=x+i*9,yy=y+(i%2?4:0);c.fillStyle='#1a1c2c';c.fillRect(xx,yy,9,1);
   c.fillStyle=Math.floor((t||0)*2+i)%3?cols[i%5]:'#f4f4f4';c.fillRect(xx+4,yy+1,2,2);}},
 telescope:(c,x,y)=>{const Q=(a,b,w,h,col)=>{c.fillStyle=col;c.fillRect(x+a,y+b,w,h);};Q(4,10,1,8,'#1a1c2c');Q(9,10,1,8,'#1a1c2c');Q(6,10,2,8,'#1a1c2c');
   for(let i=0;i<10;i++)Q(2+i,9-i*.7,3,3,'#566c86');Q(11,1,3,3,'#94b0c2');},
 hammock:(c,x,y,t)=>{const Q=(a,b,w,h,col)=>{c.fillStyle=col;c.fillRect(x+a,y+b,w,h);};Q(0,0,2,19,'#8b5a3c');Q(26,0,2,19,'#8b5a3c');Q(0,0,2,1,'#5a3a26');Q(26,0,2,1,'#5a3a26');
   const sw=Math.round(Math.sin((t||0)*1.5)*.6);for(let i=0;i<24;i++){const sag=Math.round(Math.sin(i/23*Math.PI)*5);Q(2+i,2+sag+sw,1,1,'#1a1c2c');Q(2+i,3+sag+sw,1,3,i%6<3?'#ef7d57':'#ffcd75');Q(2+i,6+sag+sw,1,1,'#8e2f42');}Q(5,4+sw,4,2,'#f4f4f4');
   Q(2,2,2,1,'#f4f4f4');Q(24,2,2,1,'#f4f4f4');},
 gramophone:(c,x,y,t)=>{const Q=(a,b,w,h,col)=>{c.fillStyle=col;c.fillRect(x+a,y+b,w,h);};Q(1,10,12,6,'#8b5a3c');Q(1,10,12,1,'#5a3a26');Q(2,16,2,2,'#3a2420');Q(10,16,2,2,'#3a2420');Q(3,9,8,1,'#1a1c2c');Q(6,4,2,6,'#94b0c2');
   Q(4,0,8,2,'#ffcd75');Q(8,2,6,3,'#ffcd75');Q(11,-1,3,8,'#ffcd75');Q(12,0,2,6,'#d9a066');
   const k=(t||0)*.8%1;if(Math.floor((t||0)*.8)%2===0){c.fillStyle='#1a1c2c';const nx=x+15+Math.round(k*4),ny=y-2-Math.round(k*8);c.fillRect(nx,ny,1,4);c.fillRect(nx-2,ny+3,2,2);c.fillRect(nx+1,ny,2,1);}},
 statue:(c,x,y)=>{const Q=(a,b,w,h,col)=>{c.fillStyle=col;c.fillRect(x+a,y+b,w,h);};
   drawSpr(c,SPR.flixA,{o:'#333c57',r:'#94b0c2',h:'#c2d3dd',k:'#566c86',e:'#f4f4f4',m:'#566c86',p:'#c2d3dd',y:'#c2d3dd',w:'#94b0c2',s:'#566c86'},x,y,false,1);
   Q(-2,21,20,2,'#c2d3dd');Q(-1,23,18,4,'#94b0c2');Q(-1,26,18,1,'#566c86');Q(3,24,10,1,'#c2d3dd');},
 chest:(c,x,y)=>{const Q=(a,b,w,h,col)=>{c.fillStyle=col;c.fillRect(x+a,y+b,w,h);};Q(0,3,20,12,'#b5784a');Q(0,0,20,4,'#8b5a3c');Q(0,7,20,1,'#5a3a26');Q(9,6,3,4,'#ffcd75');Q(2,-2,4,3,'#e22511');Q(14,-3,3,4,'#41a6f6');},
};
const DECOR_POS={plant:[26,57],shelf:[95,30],sofa:[2,92],trophy:[46,28],flowers:[56,108],pond:[90,78],swing:[50,46],birdhouse:[100,40],cushions:[38,100],lights:[16,8],telescope:[94,58],chest:[124,84],hammock:[62,74],gramophone:[58,60],statue:[20,90]};
function drawDecor(t){
  S.decor.forEach(k=>{const d=DECOR[k];if(!d||d.room!==S.view||d.fur)return;const [x,y]=DECOR_POS[k];DECOR_DRAW[k](ctx,x,y,t);});
  const ev=seasonArt();
  if(S.view==='salon'&&ev==='lights')drawWinterLights(t);
  if(S.view==='salon'&&ev==='tree'){const x=34,y=26;for(let i=0;i<5;i++)R(x-i,y+2+i*2,1+i*2,2,'#257179');R(x,y+12,1,2,'#8b5a3c');R(x,y,1,2,'#ffcd75');
    [[x-2,y+6,'#e22511'],[x+2,y+9,'#41a6f6'],[x-3,y+10,'#ffcd75']].forEach(([a,b,c])=>R(a,b,1,1,Math.floor(t*2)%2?c:'#f4f4f4'));}
  if(ev==='pumpkin'&&(S.view==='salon'||S.view==='bahce')){const [x,y]=S.view==='salon'?[30,32]:[66,104];R(x,y+1,8,5,'#ef7d57');R(x+1,y,6,7,'#ef7d57');R(x+3,y-1,2,2,'#38b764');
    if(isNight()||isEve()){R(x+2,y+2,1,1,'#ffcd75');R(x+5,y+2,1,1,'#ffcd75');R(x+2,y+4,4,1,'#ffcd75');}}
}
// ================= FURNITURE (furni) =================
// Interactive furniture. Every piece is a DECOR entry with fur:1 (shop section "Mobilya", one fixed place per room) and is drawn
// in depth order with the pets, so a pet can sit on it, sleep on it, stand in it or hide behind it. Pets choose furniture in think()
// (species preferences, FPREF) and goSleep(); a sulky cat or shy pet hides behind the sofa (or in the attic tent) until it is cuddled
// twice, played with, given a treat or fed. While the game is closed pets only fall asleep on furniture: no number changes offline,
// so the catch-up and the wandering rules stay exactly as they were (the faster nap on furniture counts only while you play).
Object.assign(BAL,{
  FUR_USE:.22,              // chance per idle "think" that a floor pet goes to use a piece of furniture in its room
  FUR_SLEEP:.6,             // chance that a sleepy pet naps on furniture it likes instead of the bed
  FUR_SLEEP_GAIN:1.3,       // energy comes back this much faster when napping on furniture (while playing; the attic's 1.5 is not added)
  SULK_HAPPY:35,            // a cat / shy / fussy pet below this happiness may sulk and hide
  SULK_IGNORE:8*60,SULK_IGNORE_HAPPY:60, // ...or after this many minutes without a cuddle or play while below this happiness (once a day)
  SULK_CD:3*60,SULK_CD_SELF:60, // no new sulk this long after making up / after coming out by itself
  SULK_MAX_S:60,            // seconds a pet stays hidden at most (then it comes out by itself)
  SULK_COAX:2,              // cuddles that bring it out (play, a treat or food bring it out at once)
  TV_TAP_S:30,              // a tap on the TV turns it on for this many seconds
});
Object.assign(DECOR,{
 dogbed:{n:'Köpek yatağı',room:'salon',lv:4,p:60,fur:1,d:'Yumuşacık bir sepet. Köpekler bayılır, içinde uyuyan çabuk dinlenir.'},
 tv:{n:'Televizyon',room:'salon',lv:7,p:180,fur:1,d:'Dostlar başına toplanıp çizgi film izler. Açmak için dokun.'},
 cattree:{n:'Kedi ağacı',room:'salon',lv:9,p:150,fur:1,d:'Kediler tepesine tırmanır, direğinde tırnak biler.'},
 bench:{n:'Bahçe bankı',room:'bahce',lv:14,p:160,fur:1,d:'Dostlar güneşte oturup dinlenir.'},
 pool:{n:'Şişme havuz',room:'bahce',lv:16,p:200,fur:1,d:'Köpekler su sıçratmaya bayılır. Kediler pek yaklaşmaz!'},
 beanbag:{n:'Armut koltuk',room:'cati',lv:17,p:180,fur:1,d:'İçine gömülüp mışıl mışıl uyumalık.'},
 tent:{n:'Oyun çadırı',room:'cati',lv:19,p:220,fur:1,d:'Utangaç dostların gizli kalesi. Küsen dost içine saklanır.'},
});
// Place (x,y = top left, w,h), depth: z = drawn like something standing at that y; zf = a front part (rim) drawn over a pet inside.
// Spots: where a pet stands (x,y) and how far its picture is lifted (lift) or where its top is (top, hiding); acts it can do there.
const FURN={
 sofa:{x:7,y:83,w:45,h:24,z:105,spots:{s1:{x:21,y:107,lift:-10,dir:1,acts:['sit','sleep','tv']},s2:{x:37,y:107,lift:-10,dir:-1,acts:['sit','sleep','tv']},
   hide:{x:40,y:95,top:78,dir:1,acts:['hide']}}},
 tv:{x:37,y:44,w:23,h:37,z:80,spots:{r1:{x:66,y:104,dir:-1,acts:['tv']},r2:{x:84,y:110,dir:-1,acts:['tv']},r3:{x:98,y:99,dir:-1,acts:['tv']}}},
 cattree:{x:132,y:66,w:26,h:51,z:117,spots:{top:{x:146,y:118,lift:-44,dir:-1,acts:['climb','sleep']},mid:{x:139,y:118,lift:-20,dir:-1,acts:['climb']},
   claw:{x:128,y:118,dir:1,acts:['scratch']}}},
 dogbed:{x:97,y:85,w:33,h:15,z:87,zf:100.5,spots:{b:{x:113,y:100,lift:0,dir:-1,acts:['sit','sleep']}}},
 bench:{x:120,y:94,w:37,h:23,z:117,spots:{b1:{x:129,y:118,lift:-12,dir:1,acts:['sit']},b2:{x:147,y:118,lift:-12,dir:-1,acts:['sit']}}},
 pool:{x:88,y:97,w:34,h:16,z:98,zf:111.5,spots:{w:{x:105,y:109,lift:2,dir:1,acts:['splash']}}},
 beanbag:{x:64,y:93,w:26,h:20,z:112,spots:{b:{x:77,y:113,lift:-9,dir:-1,acts:['sit','sleep']}}},
 tent:{x:20,y:62,w:38,h:34,z:93,zf:95.5,spots:{in:{x:46,y:94,lift:1,dir:-1,acts:['sit','sleep','hide']}}},
};
// How much each species likes each piece (0 / missing = never by itself). Hamsters, fish, birds and terrarium pets keep to their homes.
const FPREF={cat:{sofa:2,tv:1.5,cattree:5,dogbed:.3,bench:1,beanbag:3,tent:3},dog:{sofa:4,tv:2,dogbed:5,bench:2,pool:5,beanbag:2,tent:.5},
 rabbit:{sofa:1,tv:.5,dogbed:1,bench:1,beanbag:1,tent:2},hedgehog:{tent:3,beanbag:1,dogbed:1},fennec:{sofa:2,tv:1,dogbed:2,bench:1,tent:2,cattree:1},
 squirrel:{cattree:4,bench:2,sofa:.5},redpanda:{cattree:3,sofa:2,beanbag:2,tv:1,tent:1},chameleon:{cattree:2},hamster:{}};
const SIT_ANY=['sofa','bench','beanbag','dogbed','tent','tv']; // anyone sits here when you send it (tap the furniture)
const FURN_HINT={sofa:'Koltuk geldi! Dostların üstünde kestirir. Küsen bir kedi arkasına saklanırsa onu iki kez sev, hemen barışırsınız.',
 tv:'Televizyon hazır! Ekrana dokun, dostlar başına toplansın. Mobilyaya dokunursan seçili dostun oraya gider.',
 cattree:'Kedi ağacı kuruldu! Kediler tepesine tırmanır, direğinde tırnak biler.',dogbed:'Köpek yatağı yerinde! Köpekler burada daha çabuk dinlenir.',
 bench:'Bahçe bankı yerleşti! Dostlar güneşte oturmaya gelir.',pool:'Havuzu doldurdum! Köpekler su sıçratmaya bayılır.',
 beanbag:'Armut koltuk çatı katında! İçine gömülüp uyumaya bayılırlar.',tent:'Oyun çadırı kuruldu! Utangaç dostlar içinde saklanmayı sever.'};
const hasF=k=>S.decor.includes(k)&&!!FURN[k];
const furIn=r=>Object.keys(FURN).filter(k=>hasF(k)&&DECOR[k].room===r);
const fpref=(p,k)=>(FPREF[p.kind]||{})[k]||0;
// A pet is "on" furniture while it uses, sleeps on or hides at one of its spots (and stands exactly there).
function onFur(p){if(!p.fur||!hasF(p.fur)||DECOR[p.fur].room!==p.room||!['fur','sleep','hide','mood'].includes(p.state))return null;
  const s=FURN[p.fur].spots[p.fsp];if(!s||Math.abs(p.x-s.x)>1||Math.abs(p.y-s.y)>1)return null;return s;}
function claims(q,k,sk){return q.fur===k&&q.fsp===sk&&alive(q)&&(['fur','sleep','hide','mood'].includes(q.state)||(q.state==='walk'&&q.goal&&q.goal.fur===k));}
const spotFree=(k,sk,p)=>!S.pets.some(q=>q!==p&&claims(q,k,sk));
function furTarget(p){if(p.state==='mood'&&p._toy){const o=S.toys.find(t=>t.id===p._toy&&t.room===p.room);if(o&&Math.abs(p.x-o.x)<1)return (o.y-SPR[o.id].length*2+3)-(p.y-dims(p).h);}
  const s=onFur(p);if(!s)return 0;
  if(s.top!=null){const hh=dims(p).h;return s.top-(p.y-hh)-(p.state==='hide'&&p._peekT>0?5:0);}return s.lift||0;}
function furBob(p){if(p.state==='mood')return p.mb==='groom'?Math.floor(p.anim*8)%2:0;if(p.state!=='fur')return 0;const a=p.fact;
  if(a==='hug')return p._mk==='play'?-Math.abs(Math.round(Math.sin(p.anim*8)*7)):p._mk==='treat'||p._mk==='food'?Math.floor(p.anim*12)%2:-Math.abs(Math.round(Math.sin(p.anim*10)*4));if(a==='splash')return -Math.abs(Math.round(Math.sin(p.anim*9)*2));
  if(a==='scratch')return Math.floor(p.anim*10)%2;if(a==='tv'&&p._laugh>0)return -Math.abs(Math.round(Math.sin(p.anim*14)*2));return 0;}
function furLift(p){return Math.round((p._fl!=null?p._fl:furTarget(p))+furBob(p));}
const furSleepX=p=>Math.max(p.room==='cati'?1.5:1,!S.ev&&p.state==='sleep'&&onFur(p)?BAL.FUR_SLEEP_GAIN:1);
const tvWatchers=()=>S.pets.filter(p=>p.state==='fur'&&p.fact==='tv'&&onFur(p));
const tvOn=()=>hasF('tv')&&((S._tvT||0)>0||tvWatchers().length>0);
// random walk targets never end inside furniture (they go in front of it)
function furFree(x,y,room){room=room||S.view;furIn(room).forEach(k=>{const F=FURN[k];if(k==='tv')return;if(x>F.x-6&&x<F.x+F.w+6&&y>=F.y&&y<=F.z+2)y=Math.min(118,F.z+4);});return [x,y];}
// ---- choosing and going
function pickW(c){const tot=c.reduce((a,e)=>a+e.w,0);let r=Math.random()*tot;for(const e of c){r-=e.w;if(r<=0)return e;}return c[c.length-1];}
function furSpots(k,p,act){const out=[];
  if(act==='tv'){Object.keys(FURN.tv.spots).forEach(sk=>out.push(['tv',sk]));if(hasF('sofa'))['s1','s2'].forEach(sk=>out.push(['sofa',sk]));}
  else Object.entries(FURN[k].spots).forEach(([sk,s])=>{if(act?s.acts.includes(act):s.acts.some(a=>a!=='sleep'&&a!=='hide'))out.push([k,sk]);});
  return out.filter(([kk,sk])=>spotFree(kk,sk,p));}
function furAct(k,sk,p){const a=FURN[k].spots[sk].acts.filter(x=>x!=='sleep'&&x!=='hide');if(k==='sofa'&&tvOn())return 'tv';return a.includes('sit')?'sit':a[0];}
// send a pet to a piece of furniture (k='tv' means: watch TV, on the floor or on the sofa)
function furGo(p,k,force){if(hab(p)!=='floor'||!hasF(k)||DECOR[k].room!==p.room)return false;
  if(!fpref(p,k)&&!(force&&SIT_ANY.includes(k)))return false;
  let act=k==='tv'?'tv':null;if(k==='cattree')act=p.kind==='cat'&&Math.random()<.35?'scratch':'climb';
  let c=furSpots(k,p,act);if(!c.length&&k==='cattree'){act='climb';c=furSpots(k,p,act);}if(!c.length)return false;
  const [kk,sk]=rnd(c);const s=FURN[kk].spots[sk];act=act||furAct(kk,sk,p);
  p.fur=kk;p.fsp=sk;goTo(p,s.x,s.y,{fur:kk,sp:sk,act});return true;}
function pickFur(p){const c=furIn(p.room).map(k=>({k,w:fpref(p,k)*(k==='tv'&&tvOn()?3:1)})).filter(e=>e.w>0);return c.length?pickW(c).k:null;}
function sleepSpots(p,room){const c=[];furIn(room).forEach(k=>{const w=fpref(p,k);if(!w)return;
  Object.entries(FURN[k].spots).forEach(([sk,s])=>{if(s.acts.includes('sleep')&&spotFree(k,sk,p))c.push({k,sk,w});});});return c;}
function furSleepGo(p){if(hab(p)!=='floor'||S.tut<99||Math.random()>BAL.FUR_SLEEP)return false;const c=sleepSpots(p,p.room);if(!c.length)return false;
  const e=pickW(c),s=FURN[e.k].spots[e.sk];p.fur=e.k;p.fsp=e.sk;goTo(p,s.x,s.y,{fur:e.k,sp:e.sk,act:'sleep'});return true;}
// offline: a pet that falls asleep may curl up on furniture it likes (only where it sleeps; no numbers change)
function furSleepOff(p){if(hab(p)!=='floor'||p.room==='bahce'||Math.random()>BAL.FUR_SLEEP)return;const c=sleepSpots(p,p.room);if(!c.length)return;
  const e=pickW(c),s=FURN[e.k].spots[e.sk];p.fur=e.k;p.fsp=e.sk;p.x=s.x;p.y=s.y;p.dir=s.dir;}
const furKeep=p=>!!onFur(p);
// ---- sulking: gentle, short, always fixable
function hideSpot(p){if(p.room==='cati'&&hasF('tent')&&spotFree('tent','in',p))return ['tent','in'];if(hasF('sofa')&&spotFree('sofa','hide',p))return ['sofa','hide'];return null;}
function attAt(p){if(p.attAt==null)p.attAt=S.gm;return Math.max(p.attAt,p.lastPetT||0);}
// shy and fussy pets sulk sooner, calm ones later, playful/energetic/social ones only when really unhappy (and never just for being ignored)
const MOOD_T={utangac:[45,.6],nazli:[45,.6],sakin:[25,1.6],enerjik:[20,0],oyuncu:[20,0],sosyal:[20,0]};
function sulkWhy(p){
  if(S.tut<99||!alive(p)||p.sick||p.hunger<30||p.energy<20||S.gm<(p.sulkCD||0))return null;const [th,ig]=MOOD_T[p.trait]||[BAL.SULK_HAPPY,1];
  if(p.happy<th)return 'sad';
  if(ig&&S.gm-attAt(p)>BAL.SULK_IGNORE*ig&&p.happy<BAL.SULK_IGNORE_HAPPY&&p.sulkDay!==dayIdx())return 'ignored';return null;}
function furHide(p){const hs=hideSpot(p);if(!hs)return false;const [k,sk]=hs,s=FURN[k].spots[sk];if(sulkWhy(p)==='ignored')p.sulkDay=dayIdx();
  p.fur=k;p.fsp=sk;bubble(p,'anger',2);const go=()=>{p.fur=k;p.fsp=sk;goTo(p,s.x,s.y,{fur:k,sp:sk,act:'hide'});};
  if(DECOR[k].room===p.room)go();else toRoom(p,DECOR[k].room,go);return true;}
function furThink(p){
  if(S.tut<99||hab(p)!=='floor')return false;
  if(tvOn()&&p.room==='salon'&&fpref(p,'tv')&&Math.random()<.5&&furGo(p,'tv'))return true;
  if(Math.random()<BAL.FUR_USE){const k=pickFur(p);if(k&&furGo(p,k))return true;}
  return false;}
function furArrive(p,g){const s=hasF(g.fur)&&FURN[g.fur].spots[g.sp];
  if(!s||S.pets.some(q=>q!==p&&q.fur===g.fur&&q.fsp===g.sp&&['fur','sleep','hide','mood'].includes(q.state))){p.state='idle';p.timer=1;return;}
  p.fur=g.fur;p.fsp=g.sp;p.x=s.x;p.y=s.y;const a=g.act,vis=p.room===S.view;
  p.dir=a==='tv'?(p.x<48?1:-1):s.dir;
  if(a==='sleep'){p.state='sleep';return;}
  if(a==='mood'){moodBegin(p);return;}
  if(a==='hide'){p.state='hide';p.timer=BAL.SULK_MAX_S*(.7+Math.random()*.3);p._coax=0;p._hb=1;
    if(vis)blip(196,.15,'triangle',.05);
    if(!S.furHid&&vis){S.furHid=1;say(`${p.name} ilgi görmeyince mutsuz oldu ve saklandı! Onu iki kez sev ya da birlikte oyna, hemen barışırsınız.`,{urgent:true});}return;}
  p.state='fur';p.fact=a;p._laugh=0;p.timer={sit:6+Math.random()*3,tv:10+Math.random()*4,climb:7+Math.random()*3,scratch:2.6,splash:4.5}[a]||5;
  if(a==='climb'&&vis)[523,659,784].forEach((n,i)=>setTimeout(()=>blip(n,.04),i*70));
  if(a==='splash'&&vis)blip(300,.12,'sine',.05);
  if(a==='climb')bubble(p,'star',1.4);}
// made up: a hop out in front, hearts, happier; no new sulk for a while
function furOut(p){const k=p.fur,F=FURN[k]||FURN.sofa,oldTop=p.y-dims(p).h+furLift(p);const nx=k==='tent'?F.x+F.w/2+6:F.x+F.w+8,ny=k==='tent'?F.z+10:F.z+4;
  p.x=clamp(nx,16,146);p.y=clamp(ny,88,118);p._fl=Math.min(0,oldTop-(p.y-dims(p).h));p._peekT=0;p.fur=null;p.fsp=null;p.goal=null;}
function furMakeUp(p,how){if(p.state==='hide')furOut(p);else{p.fur=null;p.fsp=null;p._toy=null;p.goal=null;}p._mk=how;p.mc=null;p.moodCD=S.gm+20;p.state='fur';p.fact='hug';p.timer=1.8;p.dir=hab(p)==='floor'?(p.x<80?1:-1):p.dir;p.attAt=S.gm;p.sulkCD=S.gm+BAL.SULK_CD;p._coax=0;
  p.happy=clamp(p.happy+12*tm(p,'petJoy'));bond(p,2);puffAt(p,'heart',3);bubble(p,'heart',2);toast(`${p.name} ile barıştınız!`);jingle([659,784,988,1318]);}
function furUnhide(p){furOut(p);p.state='idle';p.timer=1+Math.random();p.sulkCD=S.gm+BAL.SULK_CD_SELF;p.happy=clamp(p.happy+3);bubble(p,'broken',1.5);}
// called on every cuddle / play / treat / Flix job: brings a hiding pet out (cuddles: the second one); otherwise counts as attention
function furCoax(p,how){if(!p)return false;
  if(p.state==='mood'&&p.mc!=='b'){if(how==='treat')furMakeUp(p,how);else if(how!=='pet')moodEnd(p);return false;} // hungry / dirty: the matching care fixes it
  if(p.state!=='hide'&&p.state!=='mood'){if(['pet','play','treat'].includes(how))p.attAt=S.gm;return false;}
  if(how==='pet'){p._coax=(p._coax||0)+1;if(p._coax<BAL.SULK_COAX){p._peekT=1.6;p._hb=2.5;bubble(p,'broken',1.6);toast(`${p.name} biraz yumuşadı. Bir kez daha sev!`);return true;}}
  if(['pet','play','treat','food'].includes(how))furMakeUp(p,how);else if(p.state==='mood')moodEnd(p);else furUnhide(p);return true;}
function furUpdate(p,dt){
  const tg=furTarget(p);if(p._fl==null)p._fl=tg;else{p._fl+=(tg-p._fl)*Math.min(1,dt*8);if(Math.abs(tg-p._fl)<.4)p._fl=tg;}
  if(p._peekT>0)p._peekT-=dt;
  const vis=p.room===S.view;
  if(p.state==='hide'){
    if(!onFur(p)){p.state='idle';p.timer=1;return true;}
    p.timer-=dt;p._hb-=dt;if(p._hb<=0){p._hb=3+Math.random()*2.5;p._peekT=1.1;bubble(p,'anger',1.6);if(vis)blip(220,.05,'triangle',.03);}
    if(S.bowls[p.id]&&p.hunger<60){furMakeUp(p,'food');return true;}
    if(p.timer<=0||p.energy<12||p.sick||p.hunger<20)furUnhide(p);
    return true;}
  if(p.state==='mood'){moodUpdate(p,dt,vis);return true;}
  if(p.state!=='fur')return false;
  const a=p.fact;p.timer-=dt;
  if(a==='tv'){if(p._laugh>0)p._laugh-=dt;else if(Math.random()<dt*.25){p._laugh=.8;if(vis)puffAt(p,Math.random()<.5?'heart':'note',1);}
    if(!tvOn())p.timer=Math.min(p.timer,.1);}
  if(a==='scratch'&&vis&&Math.random()<dt*12)parts.push({x:p.x+12,y:p.y-8-Math.random()*8,vx:4+Math.random()*8,vy:-6,g:60,t:.5,kind:'dirt',room:p.room});
  if(a==='splash'&&vis&&Math.random()<dt*14)parts.push({x:p.x+(Math.random()-.5)*20,y:p.y-4,vx:(Math.random()-.5)*30,vy:-26-Math.random()*14,g:120,t:.7,kind:'drop',room:p.room});
  if(a==='sit'&&p.fur==='beanbag'&&vis&&Math.random()<dt*.3)puffAt(p,'heart',1);
  if(S.bowls[p.id]&&p.hunger<60&&a!=='hug')p.timer=0;
  if(p.timer<=0){const j=tm(p,'toyJoy'),like=fpref(p,p.fur)>=3?1.3:1;
    if(a==='sit'){p.happy=clamp(p.happy+6*j*like);p.energy=clamp(p.energy+3);bubble(p,'heart',1.4);}
    else if(a==='tv'){p.happy=clamp(p.happy+(10+(tvWatchers().length>1?3:0))*j);bubble(p,'heart',1.4);}
    else if(a==='climb'||a==='scratch'){p.happy=clamp(p.happy+(a==='climb'?10:6)*j*like);p.energy=clamp(p.energy-2);bubble(p,'heart',1.4);}
    else if(a==='splash'){p.happy=clamp(p.happy+12*j);p.energy=clamp(p.energy-4);bubble(p,'heart',1.4);}
    p.state='idle';p.timer=1.5+Math.random()*2;p.fact=null;}
  return true;}
// ---- taps on furniture: the TV turns on/off; anything else: the selected pet goes there
function furHideBox(p){const F=FURN[p.fur];return {x0:F.x,x1:F.x+F.w,y0:Math.min(F.y,p.y-dims(p).h+furLift(p))-2,y1:F.z+2};}
function inFur(k,x,y){const F=FURN[k];return x>=F.x&&x<=F.x+F.w&&y>=F.y&&y<=Math.max(F.z,F.zf||0)+2;}
function tvSwitch(on){if(on){S._tvT=BAL.TV_TAP_S;toast('Televizyon açıldı');jingle([523,784]);F._tvRoll=Math.random()<.7;
    S.pets.filter(p=>alive(p)&&p.room==='salon'&&hab(p)==='floor'&&['idle','walk'].includes(p.state)&&!p.goal&&fpref(p,'tv')&&Math.random()<.85).forEach(p=>furGo(p,'tv'));}
  else{S._tvT=0;tvWatchers().forEach(p=>{p.state='idle';p.timer=1;p.fact=null;});toast('Televizyon kapandı');blip(330,.08);}}
function furTap(x,y){const k=furIn(S.view).find(k=>inFur(k,x,y));if(!k)return false;
  if(k==='tv'){tvSwitch(!tvOn());return true;}
  const p=sel();if(!p||!alive(p)||hab(p)!=='floor'||p.room!==S.view||['sleep','care','hide','eat'].includes(p.state))return false;
  if(furGo(p,k,true))blip(600,.03);else{bubble(p,'anger',1.2);toast(`${p.name} oraya gitmek istemiyor`);}
  return true;}
// right after buying, a pet that likes it tries it out (no randomness after a purchase: the first free spot, the first pet that likes it)
function furSend(p,k){const act=k==='tv'?'tv':k==='cattree'?'climb':null,c=furSpots(k,p,act);if(!c.length)return;const [kk,sk]=c[0],s=FURN[kk].spots[sk];
  p.goal=null;p.fur=kk;p.fsp=sk;goTo(p,s.x,s.y,{fur:kk,sp:sk,act:act||furAct(kk,sk,p)});}
function furBought(k){furFixToys();const c=S.pets.filter(p=>alive(p)&&p.room===DECOR[k].room&&hab(p)==='floor'&&!['sleep','care','eat','hide','mood'].includes(p.state)&&fpref(p,k));
  if(k==='tv'){S._tvT=BAL.TV_TAP_S;F._tvRoll=true;c.forEach(p=>furSend(p,'tv'));}
  else{const p=c.find(q=>q.id===S.sel)||c[0];if(p)furSend(p,k);}
  if(FURN_HINT[k]&&!(S.furTip||[]).includes(k)){S.furTip=(S.furTip||[]).concat(k);say(FURN_HINT[k]);}}
// toys standing where furniture now is move to a free place
function furFixToys(){Object.keys(ROOMS).forEach(r=>{const fs=furIn(r).filter(k=>k!=='tv');if(!fs.length)return;
  const bad=(x,y)=>fs.some(k=>{const F=FURN[k];return x>F.x-10&&x<F.x+F.w+10&&y>=F.y-2&&y<=F.z+12;})||(r==='salon'&&y>=104&&x<28+floorPets().length*20+10);
  S.toys.filter(o=>o.room===r&&!TOYS[o.id].hab).forEach(o=>{if(!bad(o.x,o.y))return;
    const cand=SLOTS[r].concat([[60,92],[72,112],[90,92],[118,104],[64,116],[100,116],[40,92],[120,92]]);
    const c=cand.find(([x,y])=>!bad(x,y)&&!S.toys.some(q=>q!==o&&q.room===r&&Math.abs(q.x-x)<16&&Math.abs(q.y-y)<10));if(c){o.x=c[0];o.y=c[1];}});});}
// ---- Flix joins when the TV is on
function furFlix(dt,want){
  if(F.state==='tv'){
    if(want||!tvOn()||S.view!=='salon'||F.room!=='salon'){F._go=false;if(want&&F.room===S.view){F.state='idle';F.linger=0;}else{F.state='out';F.dir=1;}return false;}
    if(F._go){if(moveF(dt,40))F._go=false;}else{F.dir=-1;if(Math.random()<dt*.35)puff(F.x-8,F.y-46,'note',1,{room:'salon'});}
    return true;}
  if(F.state==='off'&&!want&&S.started&&S.view==='salon'&&F._tvRoll&&tvWatchers().length&&!F.job&&!F.jobs.length){
    F._tvRoll=false;F.room='salon';F.x=-18;F.y=112;F.dir=1;F.state='tv';F._go=true;F.tx=94;F.ty=92;return true;}
  return false;}
// ---- status line and panel hint
function furStatus(p){
  if(p.state==='hide')return p.fur==='tent'?'mutsuz, çadıra saklandı':'mutsuz, koltuğun arkasına saklandı';
  if(p.state==='mood')return moodStatus(p);
  if(p.state==='fur'&&p.fact==='hug')return 'barıştı, çok mutlu';
  if(!onFur(p))return null;const k=p.fur,sl=p.state==='sleep',a=p.fact;
  if(a==='tv'&&!sl)return 'televizyon izliyor';
  if(k==='sofa')return sl?'koltukta uyuyor':'koltukta keyif yapıyor';
  if(k==='cattree')return sl?'kedi ağacında uyuyor':a==='scratch'?'tırnaklarını biliyor':p.fsp==='top'?'kedi ağacının tepesinde':'kedi ağacına tırmandı';
  if(k==='dogbed')return sl?'köpek yatağında uyuyor':'köpek yatağında dinleniyor';
  if(k==='bench')return 'bankta oturuyor';if(k==='pool')return 'havuzda su sıçratıyor';
  if(k==='beanbag')return sl?'armut koltukta uyuyor':'armut koltukta keyif yapıyor';
  if(k==='tent')return sl?'çadırda uyuyor':'çadırda dinleniyor';return null;}
// ---- moods ("trip atma"): what an unhappy pet does depends on WHY and on its species, as real pets do.
// One small table, reused behaviours, the same care buttons fix them (hungry → Besle, dirty → Yıka, sulking → Sev twice / Oyna / Ödül).
//  species      hungry (h)                  dirty (d)               sulking (b)
//  cat          waits and meows at its bowl grooms over and over    climbs high (cat tree), hides in an enclosed spot (sofa, tent, box), turns its back
//  dog          sits staring at its bowl    scratches               lies on its bed, head down, sighing (no eye contact)
//  rabbit       waits at the bowl           grooms                  thumps a hind foot, then hides in a tunnel/box or turns its back ("bunny shun")
//  hamster      waits at the bowl           grooms                  retreats into its tunnel/box nest and freezes
//  hedgehog     waits at the bowl           grooms                  curls into a prickly ball
//  fennec       waits at the bowl           grooms                  retreats into a den (tent, box) or turns its back
//  squirrel     waits at the bowl           grooms                  climbs high, or turns its back
//  red panda    waits at the bowl           grooms                  climbs high and curls up
//  chameleon    waits at the bowl           grooms                  turns its back (and darkens: its colour already follows its mood)
//  budgie, owl  waits at the feeder         preens                  fluffs up, turns away on the perch and goes quiet (no songs)
//  fish, axolotl, shark  waits at the surface  hides near the bottom   hides behind the castle / plants
//  turtle       waits at the front          withdraws into its shell withdraws into its shell
//  snake, tarantula  waits at the front     hides under the rock    hides under the rock
// Tired pets give a grumpy yawn and go to bed (sleep is unchanged). A mood never costs anything and ends by itself after a short while.
const MOOD={cat:{h:'bowl',d:'groom',b:['high','hide','back']},dog:{h:'bowl',d:'scratch',b:['sigh']},rabbit:{h:'bowl',d:'groom',b:['thump','hide']},
 hamster:{h:'bowl',d:'groom',b:['hide']},hedgehog:{h:'bowl',d:'groom',b:['curl']},fennec:{h:'bowl',d:'groom',b:['hide','back']},
 squirrel:{h:'bowl',d:'groom',b:['high','back']},redpanda:{h:'bowl',d:'groom',b:['high','back']},chameleon:{h:'bowl',d:'groom',b:['back']},
 bird:{h:'bowl',d:'groom',b:['back']},owl:{h:'bowl',d:'groom',b:['back']},fish:{h:'bowl',d:'hide',b:['hide']},axolotl:{h:'bowl',d:'hide',b:['hide']},
 shark:{h:'bowl',d:'hide',b:['hide']},turtle:{h:'bowl',d:'curl',b:['curl']},snake:{h:'bowl',d:'hide',b:['hide']},tarantula:{h:'bowl',d:'hide',b:['hide']}};
function moodThink(p){if(S.tut<99||p.sick||!alive(p)||S.gm<(p.moodCD||0))return false;const M=MOOD[p.kind]||{};
  if(sleepy(p)){if(Math.random()<.5)bubble(p,'zzz',1.5);return false;}
  if(p.hunger<30&&!S.bowls[p.id]&&Math.random()<.5)return moodStart(p,'h',M.h);
  if(p.clean<30&&Math.random()<.4)return moodStart(p,'d',M.d);
  if(sulkWhy(p)&&Math.random()<.6){for(const b of (M.b||['back']).slice().sort(()=>Math.random()-.5))if(moodStart(p,'b',b))return true;return moodStart(p,'b','back');}
  return false;}
function moodStart(p,c,b){const h=hab(p);let go=null;p._toy=null;p.mc=c;
  if(c==='b'&&sulkWhy(p)==='ignored')p.sulkDay=dayIdx();
  if(b==='hide'&&h==='floor'){const t=S.toys.find(o=>o.room===p.room&&(o.id==='box'||o.id==='tunnel'));  // burrowers go to their tunnel/box first, cats to the sofa/tent
    if(!(t&&['hamster','rabbit','fennec'].includes(p.kind))&&c==='b'&&furHide(p))return true;if(!t)return false;p._toy=t.id;go=[t.x,t.y-7];}
  else if(b==='high'){if(h!=='floor'||!hasF('cattree')||DECOR.cattree.room!==p.room||!spotFree('cattree','top',p))return false;const s=FURN.cattree.spots.top;
    p.fur='cattree';p.fsp='top';p.mb=b;goTo(p,s.x,s.y,{fur:'cattree',sp:'top',act:'mood'});return true;}
  else if(b==='sigh'){if(hasF('dogbed')&&DECOR.dogbed.room===p.room&&spotFree('dogbed','b',p)){const s=FURN.dogbed.spots.b;p.fur='dogbed';p.fsp='b';p.mb=b;goTo(p,s.x,s.y,{fur:'dogbed',sp:'b',act:'mood'});return true;}
    go=p.room==='salon'?[BED.x+(Math.random()*12-6),BED.y]:p.room==='cati'?[BEDA.x+(Math.random()*12-6),BEDA.y]:null;}
  else if(b==='bowl'){if(h==='floor'){if(p.room!=='salon'){p.mb=b;toRoom(p,'salon',()=>{if(!moodStart(p,c,b)){p.state='idle';p.timer=1;}});return true;}const [bx,by]=bowlPos(p);go=[bx+8+dims(p).w/2+2,by-2];}
    else if(h==='tank')go=[TANK.x+8+Math.random()*12,TANK.y+8];else if(h==='terra')go=[TERRA.x+TERRA.w/2,TERRA.y+TERRA.h-2];else{go=[CAGE.x+CAGE.w-8,CAGE.perchY];p.out=false;}}
  else if(b==='hide'){if(h==='tank')go=[S.toys.some(t=>t.id==='castle')?TANK.x+TANK.w-8:TANK.x+8,TANK.y+TANK.h-4];else if(h==='terra')go=[TERRA.x+TERRA.w-6,TERRA.y+TERRA.h-2];else return false;}
  else if(h==='cage'&&p.out){go=perchPos(p);p.out=false;}
  p.mb=b;p.fur=null;
  if(go){if(h==='floor')goTo(p,go[0],go[1],{mood:b});else goAny(p,go[0],go[1],{mood:b});}else moodBegin(p);
  return true;}
function moodBegin(p){p.state='mood';p.timer={h:25,d:20,b:BAL.SULK_MAX_S}[p.mc]*(.7+Math.random()*.3);p._hb=.3;p._coax=0;p._mt=0;p.goal=null;
  if(p.mb==='back'||p.mb==='thump'||p.mb==='high')p.dir=p.x<80?-1:1;
  if(p._toy){const o=S.toys.find(t=>t.id===p._toy&&t.room===p.room);if(o)p.x=o.x;}
  if(p.mb==='bowl'&&hab(p)==='floor')p.dir=-1;
  const vis=p.room===S.view;if(vis&&p.mc==='b')blip(196,.15,'triangle',.05);
  if(p.mc==='b'&&!S.furHid&&vis){S.furHid=1;say(`${p.name} ilgi görmeyince mutsuz oldu! Onu iki kez sev ya da birlikte oyna, hemen barışırsınız.`,{urgent:true});}}
function moodEnd(p){p.state='idle';p.timer=.3+Math.random();p.fur=null;p.fsp=null;p._toy=null;p.moodCD=S.gm+20;if(p.mc==='b'){p.sulkCD=S.gm+BAL.SULK_CD_SELF;bubble(p,'broken',1.5);}p.mc=null;}
function moodUpdate(p,dt,vis){p.timer-=dt;p._hb-=dt;p._mt+=dt;
  if(p._hb<=0){p._hb=3+Math.random()*2;bubble(p,p.mc==='h'?'bowl':p.mc==='d'?'drop':p.mb==='sigh'?'broken':'anger',1.6);
    if(vis&&p.mc==='h'&&hab(p)!=='tank')blip(p.kind==='dog'?260:620,.06,'triangle',.03);}
  if(p.mb==='thump'&&vis&&p._mt<1.5&&Math.random()<dt*10)puff(p.x-p.dir*6,p.y-1,'dirt',1,{vy:-10,g:60,t:.4,room:p.room});
  if(p.mb==='scratch'&&vis&&Math.random()<dt*3)puff(p.x,p.y-dims(p).h*.6,'dirt',1,{vy:-6,g:40,t:.5,room:p.room});
  if(p.mc==='h'&&(S.bowls[p.id]||p.hunger>=40)){moodEnd(p);p.timer=.1;return;}
  if(p.mc==='d'&&p.clean>60){furMakeUp(p,'wash');return;}
  if(p.sick||p.timer<=0||(p.mc==='b'&&p.energy<12))moodEnd(p);}
function moodShake(p){if(p.state!=='mood')return 0;if(p.mb==='scratch'||(p.mb==='thump'&&p._mt<1.5&&Math.floor(p._mt*4)%2===0))return Math.round(Math.sin(p.anim*40));return 0;}
// custom pictures: a prickly ball / a shell, and pets tucked behind plants or under the rock
function moodDraw(p,s,x,y,w,hh,k){if(p.state!=='mood')return false;
  if(p.mb==='curl'){const c=p.coat||{},B=c.B||'#6b4430',A=c.A||c.S||'#333c57',cx=Math.round(p.x),bw=Math.round(w*.32),bh=Math.round(hh*.55),by=Math.round(p.y);
    for(let r=0;r<bh;r++){const ww=Math.round(Math.sqrt(1-((bh-r)/bh)**2)*bw);if(ww<1)continue;R(cx-ww-1,by-r-1,ww*2+2,1,INK);R(cx-ww,by-r-1,ww*2,1,r%3===1?A:B);}
    R(cx-bw,by-1,bw*2,1,INK);if(p.kind==='hedgehog')for(let i=-bw+2;i<bw-1;i+=3)R(cx+i,by-bh-((i/3)&1),1,2,INK);return true;}
  if(isBox(hab(p))&&p.mb==='hide'){ctx.globalAlpha=.4;drawSpr(ctx,s.rows,s.map,x,y,p.dir<0,k);ctx.globalAlpha=1;
    if(hab(p)==='terra'){const T=TERRA;R(T.x+T.w-11,T.y+T.h-8,10,6,'#566c86');R(T.x+T.w-10,T.y+T.h-9,8,1,'#94b0c2');}
    else{const T=TANK;[[T.x+5,10],[T.x+9,7],[T.x+T.w-7,12]].forEach(([xx,h2])=>{for(let i=0;i<h2;i++)R(xx+(i%3===0?1:0),T.y+T.h-4-i,1,1,'#38b764');});}
    return true;}
  return false;}
function moodStatus(p){const b=p.mb,h=hab(p);
  if(p.mc==='h')return h==='floor'?'mamasının başında bekliyor':h==='tank'?'yüzeyde mama bekliyor':'mama bekliyor';
  if(p.mc==='d')return b==='scratch'?'kaşınıp duruyor':b==='hide'?'dipte durgun bekliyor':b==='curl'?'kabuğuna çekildi':h==='cage'?'tüylerini didikleyip duruyor':'telaşla yalanıp duruyor';
  return 'mutsuz, '+({high:'en tepeye çıktı',back:'sırtını döndü',thump:'ayağını yere vurdu',sigh:'yatağında iç çekiyor',
    curl:p.kind==='turtle'?'kabuğuna çekildi':'top gibi kıvrıldı',hide:h==='tank'?'bitkilerin arasına saklandı':h==='terra'?'taşın altına saklandı':'yuvasına saklandı'}[b]||'sırtını döndü');}
function moodHint(p){if(p.mc==='h')return 'Karnı acıktı. Besle\'ye bas.';if(p.mc==='d')return 'Biraz kirlendi. Yıka\'ya bas.';
  return hab(p)==='tank'?'İlgi bekliyor! Ödül ver ya da birlikte oyna.':'İlgi bekliyor! Onu sev ya da birlikte oyna.';}
// ---- drawing (in depth order with the pets; see render)
const QQ=(c,x,y)=>(a,b,w,h,col)=>{c.fillStyle=col;c.fillRect(x+a,y+b,w,h);};
const INK='#1a1c2c';
function tvScreen(c,x,y,t,on){const Q=QQ(c,x,y);
  if(!on){Q(0,0,12,10,'#253040');Q(1,1,3,1,'#566c86');Q(1,2,1,2,'#566c86');return;}
  const sc=Math.floor(t/3)%4,u=t%3;
  if(sc===0){Q(0,0,12,7,'#41a6f6');Q(0,7,12,3,'#38b764');Q(2,1,3,1,'#f4f4f4');const bx=1+Math.floor(t*5)%9,by=5-Math.round(Math.abs(Math.sin(t*5))*4);Q(bx,by,2,2,'#e22511');}
  else if(sc===1){Q(0,0,12,10,'#29366f');Q(0,0,12,2,'#3b5dc9');const fx=Math.floor(t*4)%16-3;Q(fx,5,3,2,'#ef7d57');Q(fx-1,4,1,4,'#ef7d57');Q(fx+2,5,1,1,INK);
    Q(9,8-Math.floor(t*3)%7,1,1,'#73eff7');Q(4,9-Math.floor(t*2+3)%8,1,1,'#73eff7');Q(0,9,12,1,'#ffcd75');}
  else if(sc===2){Q(0,0,12,10,'#ffcd75');Q(3,2,6,6,'#e22511');Q(3,1,1,1,'#e22511');Q(8,1,1,1,'#e22511');
    if(Math.floor(t*2)%4){Q(4,4,1,1,'#f4f4f4');Q(7,4,1,1,'#f4f4f4');}Q(5,6,2,1,'#5a0f18');Q(2,8,8,1,'#c81e10');}
  else{Q(0,0,12,10,'#5d275d');const k=Math.floor(t*3)%2;Q(4-k,3-k,2+k,1,'#e8829e');Q(7,3-k,2+k,1,'#e8829e');Q(4-k,4-k,5+2*k,2+k,'#e8829e');Q(5,6,3,1,'#e8829e');Q(6,7,1,1,'#e8829e');
    if(Math.floor(t*4)%2)Q(1,1,1,1,'#ffcd75');else Q(10,8,1,1,'#ffcd75');}
  if(u<.2)for(let i=0;i<24;i++)Q(Math.floor(Math.random()*12),Math.floor(Math.random()*10),1,1,i%2?'#c2d3dd':'#566c86');
  Q(0,Math.floor(t*14)%10,12,1,'rgba(255,255,255,.14)');}
const FDRAW={
 sofa:(c,x,y,t)=>{const Q=QQ(c,x,y),B1='#29366f',B2='#3b5dc9',B3='#41a6f6',B4='#73eff7';
   Q(3,0,39,1,INK);Q(2,1,41,12,INK);Q(3,1,39,11,B2);Q(3,1,39,2,B3);Q(22,3,1,8,B1);Q(12,5,1,1,B1);Q(32,5,1,1,B1);
   Q(1,12,43,9,INK);Q(2,12,41,6,B3);Q(2,12,41,1,B4);Q(2,17,41,3,B1);Q(22,13,1,4,B2);
   Q(9,6,9,7,INK);Q(10,7,7,5,'#ffcd75');Q(10,7,7,1,'#fff2b0');Q(13,9,1,1,'#ef7d57');
   Q(0,7,8,15,INK);Q(1,8,6,13,B1);Q(1,8,6,2,B2);Q(37,7,8,15,INK);Q(38,8,6,13,B1);Q(38,8,6,2,B2);
   Q(3,21,3,3,INK);Q(39,21,3,3,INK);
   const h=S&&S.pets.find(p=>p.state==='hide'&&p.fur==='sofa'&&onFur(p));
   if(h){const col=(h.coat&&(h.coat.w||h.coat.B))||'#f4f4f4',tip=(h.coat&&(h.coat.s||h.coat.b||h.coat.S))||col,sw=Math.round(Math.sin((t||0)*4));
     [[-1,15],[-3,14],[-4,12+sw],[-5,10+sw]].forEach(([a,b],i)=>{Q(a-1,b-1,4,4,INK);});[[-1,15],[-3,14],[-4,12+sw],[-5,10+sw]].forEach(([a,b],i)=>Q(a,b,2,2,i===3?tip:col));}},
 tv:(c,x,y,t)=>{const Q=QQ(c,x,y),on=tvOn();
   for(let i=0;i<7;i++){Q(8-Math.round(i*.45),7-i,1,1,'#94b0c2');Q(14+Math.round(i*.45),7-i,1,1,'#94b0c2');}Q(4,0,2,1,'#e22511');Q(17,0,2,1,'#e22511');
   Q(2,7,19,16,INK);Q(3,8,17,14,'#566c86');Q(3,8,17,1,'#94b0c2');tvScreen(c,x+4,y+10,t||0,on);Q(4,9,12,1,'#333c57');
   Q(17,10,2,2,on?'#a7f070':'#ffcd75');Q(17,14,2,2,'#94b0c2');Q(17,17,2,1,INK);Q(17,19,2,1,INK);
   Q(0,23,23,13,INK);Q(1,24,21,11,'#a86b45');Q(1,24,21,1,'#c08552');Q(2,26,9,8,'#8b5a3c');Q(12,26,9,8,'#8b5a3c');Q(9,30,1,1,'#ffcd75');Q(13,30,1,1,'#ffcd75');
   Q(1,36,2,1,INK);Q(20,36,2,1,INK);},
 cattree:(c,x,y,t)=>{const Q=QQ(c,x,y),C1='#b55088',C2='#5d275d',R1='#d9a066',R2='#b5784a';
   Q(9,11,7,37,INK);Q(10,11,5,37,R1);for(let b=12;b<47;b+=2)Q(10,b,5,1,R2);
   Q(2,35,5,13,INK);Q(3,35,3,13,R1);for(let b=36;b<47;b+=2)Q(3,b,3,1,R2);
   Q(0,30,17,5,INK);Q(1,31,15,2,C1);Q(1,31,15,1,'#e8829e');Q(1,33,15,1,C2);
   const sw=Math.round(Math.sin((t||0)*2.5)*1.5);Q(14,35,1,5,INK);Q(13+sw,40,3,3,'#ffcd75');Q(14+sw,40,1,1,'#fff2b0');
   Q(4,5,22,8,INK);Q(5,6,20,4,C1);Q(5,6,20,1,'#e8829e');Q(5,10,20,2,C2);Q(5,3,3,3,INK);Q(22,3,3,3,INK);Q(6,4,1,2,C1);Q(23,4,1,2,C1);
   Q(0,46,26,5,INK);Q(1,47,24,2,C1);Q(1,47,24,1,'#e8829e');Q(1,49,24,1,C2);},
 dogbed:(c,x,y,t,front)=>{const Q=QQ(c,x,y);for(let r=front?9:0;r<15;r++){const w=Math.round(Math.sqrt(Math.max(0,1-((r-7)/7.6)**2))*16.5);if(w<1)continue;
     Q(16-w,r,w*2+1,1,INK);if(w>1)Q(17-w,r,w*2-1,1,(r+Math.floor((16-w)/2))%2?'#8b5a3c':'#a86b45');
     if(!front&&r>=3&&r<=10){const wi=w-3;if(wi>0){Q(17-wi,r,wi*2-1,1,'#3b5dc9');if(r%2===0)for(let i=18-wi;i<16+wi;i+=4)Q(i+(r%4?2:0),r,1,1,'#73eff7');}}}
   if(front){Q(4,9,25,1,'#c08552');Q(14,11,5,2,'#f4f4f4');Q(13,11,1,1,'#f4f4f4');Q(19,12,1,1,'#f4f4f4');}},
 bench:(c,x,y)=>{const Q=QQ(c,x,y),W='#d9a066',WL='#ffcd75',WD='#8b5a3c',L='#5a3a26',N=37;
   Q(3,0,3,23,INK);Q(N-6,0,3,23,INK);Q(4,0,1,23,L);Q(N-5,0,1,23,L);
   [0,5].forEach(b=>{Q(1,b,N-2,4,INK);Q(2,b+1,N-4,2,W);Q(2,b+1,N-4,1,WL);for(let i=8;i<N-6;i+=9)Q(i,b+1,1,2,WD);});
   Q(0,10,N,5,INK);Q(1,11,N-2,2,W);Q(1,11,N-2,1,WL);Q(1,13,N-2,1,WD);
   Q(2,15,3,8,INK);Q(N-5,15,3,8,INK);Q(3,15,1,8,L);Q(N-4,15,1,8,L);},
 pool:(c,x,y,t,front)=>{const Q=QQ(c,x,y);for(let r=0;r<16;r++){const w=Math.round(Math.sqrt(Math.max(0,1-((r-7.5)/8)**2))*17);if(w<1)continue;
     const ri=r-7.5,wi=Math.abs(ri)<5?Math.round(Math.sqrt(1-(ri/5)**2)*14):0;
     if(front&&r<9)continue;
     const ring=(a,b)=>{for(let i=a;i<b;i++)Q(i,r,1,1,(i+r)%6<2?'#f4f4f4':'#e8829e');};
     Q(17-w-1,r,1,1,INK);Q(17+w,r,1,1,INK);
     if(wi>0){ring(17-w,17-wi);ring(17+wi,17+w);if(!front||r>=9){Q(17-wi,r,wi*2,1,'#41a6f6');if((r+Math.floor((t||0)*3))%4===0)Q(17-wi+((r*5+Math.floor((t||0)*6))%(wi*2)),r,3,1,'#73eff7');}}
     else ring(17-w,17+w);
     if(r===0||r===15)Q(17-w,r,w*2,1,INK);}},
 beanbag:(c,x,y,t)=>{const Q=QQ(c,x,y),busy=S&&S.pets.some(p=>p.fur==='beanbag'&&onFur(p)),W=[5,8,10,11,12,12,13,13,13,13,13,13,13,13,13,13,13,12,11,9];
   for(let r=busy?3:0;r<20;r++){const w=Math.min(13,W[r]+(busy&&r>8?0:0)),xx=13-w;Q(xx-1,r,w*2+2,1,INK);Q(xx,r,w*2,1,'#e8829e');Q(xx+w*2-4,r,4,1,'#b55088');
     if(r<8&&r>(busy?3:0))Q(xx+2,r,2,1,'#ffb3c8');}
   Q(0,19,26,1,INK);Q(12,busy?6:4,1,3,'#b55088');},
 tent:(c,x,y,t,front)=>{const Q=QQ(c,x,y),H=34,M=19;
   if(!front){Q(M,-6,1,7,'#5a3a26');const f=Math.floor((t||0)*3)%2;Q(M+1,-6,5,2,'#e22511');Q(M+1+f,-4,4,1,'#e22511');}
   for(let r=0;r<H;r++){const hw=Math.round(r*M/(H-1)),a=M-hw,b=M+hw;const ow=r>=12?(r<16?[2,4,6,7][r-12]:8):0;
     for(let i=a;i<=b;i++){const inOpen=ow&&i>M-ow&&i<M+ow;if(front&&inOpen)continue;
       Q(i,r,1,1,i===a||i===b?INK:inOpen?(r>H-5?'#3a2420':'#5a3a26'):(Math.floor((i+2)/5)%2?'#ffcd75':'#ef7d57'));}
     if(ow){Q(M-ow,r,1,1,'#b13e53');Q(M+ow,r,1,1,'#b13e53');}}
   Q(M-9,20,3,2,'#b13e53');Q(M+7,20,3,2,'#b13e53');Q(-1,H-1,M*2+3,1,INK);if(!front){Q(-2,H-2,2,2,'#5a3a26');Q(M*2+1,H-2,2,2,'#5a3a26');}},
};
FDRAW.tentF=(c,x,y,t)=>FDRAW.tent(c,x,y,t,true);FDRAW.dogbedF=(c,x,y,t)=>FDRAW.dogbed(c,x,y,t,true);FDRAW.poolF=(c,x,y,t)=>FDRAW.pool(c,x,y,t,true);
function furEnts(ents,t){furIn(S.view).forEach(k=>{const F=FURN[k];ents.push({y:F.z,f:()=>FDRAW[k](ctx,F.x,F.y,t)});
  if(F.zf!=null)ents.push({y:F.zf,f:()=>FDRAW[k+'F'](ctx,F.x,F.y,t)});});}
// after the night shade: the TV screen glows, with a soft light on the floor
function furAfter(t,dt){if(S._tvT>0)S._tvT-=dt;
  if(S.view!=='salon'||!hasF('tv')||!tvOn())return;const F=FURN.tv,fl=.07+.04*Math.abs(Math.sin(t*7))+(isNight()?.06:0);
  ctx.fillStyle=`rgba(115,239,247,${fl})`;ctx.beginPath();ctx.moveTo(F.x+4,F.y+20);ctx.lineTo(F.x+16,F.y+20);ctx.lineTo(F.x+60,118);ctx.lineTo(F.x+2,118);ctx.closePath();ctx.fill();
  if(isNight())tvScreen(ctx,F.x+4,F.y+10,t,true);}
const furIcon={};function furImg(k){if(!furIcon[k]){const F=FURN[k],c=document.createElement('canvas');c.width=F.w+6;c.height=F.h+12;const g=c.getContext('2d');
  FDRAW[k](g,2,9,1.2);if(FDRAW[k+'F'])FDRAW[k+'F'](g,2,9,1.2);const u=document.createElement('canvas');u.width=c.width*3;u.height=c.height*3;const ug=u.getContext('2d');ug.imageSmoothingEnabled=false;ug.drawImage(c,0,0,u.width,u.height);furIcon[k]=u.toDataURL();}return furIcon[k];}
function furShop(soon){let h='';
  Object.entries(DECOR).filter(([k,d])=>d.fur).sort((x,y)=>x[1].lv-y[1].lv).forEach(([k,d])=>{const owned=S.decor.includes(k);
    if(!owned&&S.level<d.lv){if(roomOpen(d.room))soon.push({lv:d.lv,n:d.n});return;}if(!owned&&!roomOpen(d.room))return;
    h+=shopItem(furImg(k),d.n,`${d.d} (${ROOMS[d.room].n})`,d.p,'d:'+k,owned||S.coins<d.p,owned?'Evde':null);});
  return h;}
if(!NATIVE)setTimeout(()=>{if(window.__paty)Object.assign(window.__paty,{FURN,FPREF,MOOD,moodStart,moodThink,furGo,furHide,furCoax,sulkWhy,onFur,tvOn,tvSwitch,furTap,furFixToys,furLift,updatePet,think,offlineBrain,normalizePets});},0);
setTimeout(()=>{if(S)furFixToys();},0);
function drawGarden(t){
  const sky=skyCol();R(0,0,160,60,sky);
  if(isNight()){[[20,8],[50,14],[90,6],[120,18],[140,9],[70,24],[30,30]].forEach(([x,y])=>R(x,y,1,1,'#ffcd75'));R(128,8,8,8,'#f4f4f4');R(131,8,5,6,'#1a1c2c');}
  else if(isEve()){R(118,26,12,12,'#ffcd75');R(0,40,160,20,'#b13e53');}
  else{R(124,8,10,10,'#ffcd75');R(122,10,14,6,'#ffcd75');R(40,12,18,4,'#f4f4f4');R(44,9,10,3,'#f4f4f4');R(90,20,14,3,'#f4f4f4');}
  for(let x=0;x<160;x++){const h=Math.round(6+Math.sin(x/14)*4+Math.sin(x/5)*1.5);R(x,56-h,1,h+4,'#257179');}
  R(0,52,160,3,'#b5784a');R(0,62,160,3,'#b5784a');for(let x=18;x<160;x+=9){R(x,46,6,26,'#d9a066');R(x,46,6,1,'#f4f4f4');R(x+5,47,1,25,'#b5784a');}
  R(0,70,160,50,'#38b764');for(let i=0;i<70;i++){const x=(i*41)%160,y=72+(i*29)%46;R(x,y,1,2,'#a7f070');}
  for(let i=0;i<8;i++)R((i*53)%150,78+(i*17)%36,10,3,'#2f9a55');
  R(0,16,16,62,'#29366f');R(0,16,16,4,'#1a1c2c');R(2,46,12,32,'#1a1c2c');R(3,48,10,30,'#b13e53');R(10,62,2,2,'#ffcd75');
  for(let i=0;i<5;i++)R(16+i*9,86+(i%2)*3,7,4,'#94b0c2');
  R(40,40,8,34,'#8b5a3c');R(42,44,2,26,'#5a3a26');
  [[44,22,16],[32,30,12],[56,30,12],[44,34,14]].forEach(([x,y,r])=>{for(let yy=-r;yy<=r;yy++){const w=Math.round(Math.sqrt(r*r-yy*yy));R(x-w,y+yy,w*2,1,'#257179');}});
  const se=season();
  [[40,20],[50,26],[36,30],[54,34]].forEach(([x,y])=>R(x,y,3,2,se==='autumn'?'#ef7d57':se==='spring'?'#ffb3c8':se==='winter'?'#f4f4f4':'#38b764'));
  if(se==='winter'){[[34,10,20],[24,20,14],[50,20,14]].forEach(([x,y,w])=>R(x,y,w,2,'#f4f4f4'));for(let i=0;i<14;i++)R((i*47)%156,72+(i*31)%44,4,1,'#f4f4f4');R(114,63,32,2,'#f4f4f4');}
  R(116,72,28,22,'#b13e53');for(let i=0;i<10;i++)R(116+i*1.4,64-i,28-i*2.8,1,'#5d275d');R(114,64,32,3,'#5d275d');
  R(124,80,12,14,'#1a1c2c');R(116,92,28,2,'#8e2f42');R(124,70,12,4,'#ffcd75');
  [[24,74,'#b13e53'],[60,72,'#ffcd75'],[72,75,'#f4f4f4'],[98,73,'#b13e53'],[150,76,'#ffcd75']].forEach(([x,y,c])=>{R(x,y,1,3,'#257179');R(x-1,y-2,3,2,c);});
  const open=S.doorOpen>0&&S.doorRoom==='bahce';R(150,52,10,22,open?'#38b764':'#d9a066');if(!open){R(152,54,1,18,'#b5784a');R(156,54,1,18,'#b5784a');}
  weather(t||0,ctx,0,0,160,120);
}
function drawBowls(){
  if(S.view!=='salon')return;
  floorPets().forEach(p=>{const [x,y]=bowlPos(p);const col=['#41a6f6','#b13e53','#38b764','#ffcd75','#b55088','#ef7d57'][floorPets().indexOf(p)%6];
    if(S.bowls[p.id]){R(x+3,y-9,10,3,'#8b5a3c');R(x+5,y-11,6,2,'#8b5a3c');R(x+6,y-10,2,1,'#d9a066');}
    R(x,y-6,16,2,'#1a1c2c');R(x+1,y-6,14,1,S.bowls[p.id]?'#8b5a3c':'#333c57');R(x,y-4,16,2,col);R(x+2,y-2,12,2,col);});
}
function drawToy(toy,t){
  const user=S.pets.find(p=>p.state==='toy'&&p.toyRef&&p.toyRef.id===toy.id&&p.room===toy.room);
  const sp=SPR[toy.id],k=2,w=sp[0].length*k,h=sp.length*k;
  if(toy.id==='wheel'){ctx.save();ctx.translate(toy.x,toy.y-h+7);if(user)ctx.rotate(t*8);drawSpr(ctx,sp.slice(0,7),MAPS.wheel,-9,-7,false,2);ctx.restore();drawSpr(ctx,sp.slice(7),MAPS.wheel,toy.x-9,toy.y-4,false,2);return;}
  const wob=user?Math.round(Math.sin(t*14)*1.5):0,hop=user&&toy.id==='ball'?Math.abs(Math.round(Math.sin(t*8)*5)):0;
  drawSpr(ctx,sp,MAPS[toy.id],toy.x-w/2+wob,toy.y-h-hop,false,k);
}
function drawPet(p,t){
  const h=hab(p),k=scOf(p),moving=p.state==='walk'||p.state==='leaving';
  let f='A';if(p.state==='sleep')f='Z';else if(h==='cage'&&(p.out||p.state==='leaving'))f=Math.floor(p.anim*12)%2?'B':'A';
  else if(moving||isBox(h))f=Math.floor(p.anim*(isBox(h)?(h==='terra'&&!moving?0:4):8))%2?'B':'A';
  else if(p.state==='toy'&&p.toyRef&&p.toyRef.id==='wheel')f=Math.floor(p.anim*12)%2?'B':'A';
  let yoff=0,sx=0;
  if(p.state==='social'&&p.partner==='love'||p.state==='treat'||(p.state==='toy'&&p.kind!=='cat'&&!(p.toyRef&&p.toyRef.id==='wheel')))yoff=-Math.abs(Math.round(Math.sin(p.anim*10)*4));
  if(p.state==='care'&&p.hop)yoff=-Math.round(p.hop*12);
  if(p.state==='eat'||p.state==='dig')yoff=Math.floor(p.anim*6)%2;
  if(p.state==='social'&&p.partner==='fight')sx=Math.round(Math.sin(p.anim*40));
  if(h==='tank')yoff=Math.round(Math.sin(p.anim*2)*1);
  const fl=furLift(p);yoff+=fl;sx+=moodShake(p);if(p.state==='mood'&&p.mb==='sigh')f='Z'; // furni
  const s=petSpr(p,f),w=s.rows[0].length*k,hh=s.rows.length*k;
  const x=Math.round(p.x-w/2+sx),y=Math.round(p.y-hh+yoff);
  if(p.state==='gone_out')ctx.globalAlpha=Math.max(0,p.timer/1.6);
  if((h==='floor'&&Math.abs(fl)<2)||(h==='cage'&&p.out)){ctx.fillStyle='rgba(26,28,44,.3)';const sy=h==='cage'?Math.min(118,p.y+40):p.y;ctx.fillRect(Math.round(p.x-w/2+3),Math.round(sy),Math.max(2,w-6),2);}
  if(!moodDraw(p,s,x,y,w,hh,k))drawSpr(ctx,s.rows,s.map,x,y,p.dir<0,k);
  if(p.sick&&p.state!=='sleep'){ctx.fillStyle='rgba(56,183,100,.25)';ctx.fillRect(x,y,w,hh);}
  ctx.globalAlpha=1;
  const bd=p.room==='cati'?BEDA:BED;
  if(p.state==='sleep'&&h==='floor'&&Math.abs(p.x-bd.x)<20&&Math.abs(p.y-bd.y)<8){const by=y+Math.round(hh*.45);R(x-2,by,w+4,p.y-by+1,'#3b5dc9');R(x-2,by,w+4,2,'#f4f4f4');for(let i=x;i<x+w;i+=6)R(i,by+4,2,2,'#73eff7');}
  if(p.id===S.sel&&alive(p)){const a=Math.floor(t*3)%2,cx=Math.round(p.x);R(cx-2,y-5-a,5,1,'#ffcd75');R(cx-1,y-4-a,3,1,'#ffcd75');R(cx,y-3-a,1,1,'#ffcd75');}
  if(p.state==='sleep'&&Math.floor(t*1.5)%2===0)drawSpr(ctx,SPR.zzz,{z:'#f4f4f4'},x+w-4,y-4,false);
  if(SP[p.kind].ex&&Math.floor(t*2+p.anim)%3===0)R(x+((t*7|0)%w),y+((t*5|0)%hh),1,1,'#ffcd75');
  if(spaOn(p)&&p.state!=='sleep'){const k=Math.floor(t*3+p.anim*2);[[k*5,k*3],[k*3+5,k*7+2]].forEach(([a,b],i)=>{if((k+i)%2)return;const sx=x+(a%(w+4))-2,sy=y+(b%Math.max(4,hh-2));R(sx,sy,1,1,i?'#73eff7':'#ffb3c8');R(sx-1,sy+1,3,1,i?'#73eff7':'#ffb3c8');R(sx,sy+2,1,1,i?'#73eff7':'#ffb3c8');});}
  if(p.bub){const bx=x+(p.dir<0?-2:w-8),by=y-10;R(bx,by,10,9,'#1a1c2c');R(bx+1,by+1,8,7,'#f4f4f4');R(bx+2,by+9,2,1,'#1a1c2c');
    const sp=SPR[p.bub];drawSpr(ctx,sp,MAPS.icon,bx+1+Math.floor((8-sp[0].length)/2),by+1+Math.floor((7-sp.length)/2),false);}
}
function drawFlix(){
  if(F.state==='off'||F.room!==S.view)return;
  const walking=F.state==='walk'||F.state==='out'||(F.state==='tv'&&F._go)||(F.state==='job'&&F.job&&F.job.phase==='go');
  const working=F.state==='job'&&F.job&&F.job.phase==='work';
  const talking=D.cur&&D.shown<(D.txt||'').length&&Math.floor(F.anim*8)%2;
  const rows=walking?(Math.floor(F.anim*8)%2?SPR.flixB:SPR.flixA):(talking||(working&&Math.floor(F.anim*6)%2)?SPR.flixT:SPR.flixA);
  const bob=walking?0:working?-Math.abs(Math.round(Math.sin(F.anim*10)*2)):Math.round(Math.sin(F.anim*3)*.8);
  ctx.fillStyle='rgba(26,28,44,.3)';ctx.fillRect(Math.round(F.x-12),Math.round(F.y),24,2);
  drawSpr(ctx,rows,MAPS.flix,Math.round(F.x-16),Math.round(F.y)-42+bob,F.dir<0,2);
  if(!walking&&D.cur&&Math.floor(F.anim*2)%2===0&&D.cur.wait){R(Math.round(F.x)+15,Math.round(F.y)-50,3,6,'#ffcd75');R(Math.round(F.x)+15,Math.round(F.y)-42,3,2,'#ffcd75');}
}
function drawParts(dt){
  for(let i=parts.length-1;i>=0;i--){const q=parts[i];q.t-=dt;q.vy+=(q.g||0)*dt;q.x+=(q.vx||0)*dt;q.y+=q.vy*dt;if(q.t<=0){parts.splice(i,1);continue;}if(q.room!==S.view)continue;
    const x=Math.round(q.x),y=Math.round(q.y);
    if(q.kind==='heart')drawSpr(ctx,SPR.heart,MAPS.icon,x-3,y,false);
    else if(q.kind==='coin')drawSpr(ctx,SPR.coin,MAPS.icon,x-2,y,false);
    else if(q.kind==='bub'){R(x,y,2,2,'#f4f4f4');R(x+1,y,1,1,'#73eff7');}
    else if(q.kind==='spark'){R(x,y,1,1,'#ffcd75');if((q.t*10|0)%2)R(x-1,y,3,1,'#fff2b0');}
    else if(q.kind==='kib')R(x,y,2,2,'#8b5a3c');
    else if(q.kind==='flake'){if(q.y<TANK.y+TANK.h-6)R(x,y,1,1,'#ffcd75');}
    else if(q.kind==='seed')R(x,y,1,1,'#ffcd75');
    else if(q.kind==='bug'){if(q.y<TERRA.y+TERRA.h-6)R(x,y,2,1,'#38b764');}
    else if(q.kind==='drop')R(x,y,1,2,'#73eff7');
    else if(q.kind==='dirt')R(x,y,2,1,'#8b5a3c');
    else if(q.kind==='note')drawSpr(ctx,SPR.note,MAPS.note,x,y,false);}
}
function drawNight(){
  if(!isNight())return;
  ctx.fillStyle='rgba(18,14,48,.5)';ctx.fillRect(0,0,160,120);
  if(S.view==='salon'){ctx.fillStyle='rgba(255,205,117,.13)';ctx.beginPath();ctx.moveTo(80,10);ctx.lineTo(89,10);ctx.lineTo(116,120);ctx.lineTo(54,120);ctx.closePath();ctx.fill();R(80,5,9,4,'#ffcd75');
    if(hasHab('tank')){ctx.fillStyle='rgba(115,239,247,.15)';ctx.fillRect(TANK.x,TANK.y,TANK.w,TANK.h);}
    if(hasHab('terra')){ctx.fillStyle='rgba(239,125,87,.15)';ctx.fillRect(TERRA.x,TERRA.y,TERRA.w,TERRA.h);}}
  else if(S.view==='cati'){ctx.fillStyle='rgba(200,220,255,.12)';ctx.beginPath();ctx.moveTo(72,32);ctx.lineTo(88,32);ctx.lineTo(110,120);ctx.lineTo(50,120);ctx.closePath();ctx.fill();R(108,14,5,4,'#ffcd75');}
  else R(127,82,10,10,'rgba(255,205,117,.3)');
}
function render(t,dt){
  ctx.clearRect(0,0,160,120);
  const inRoom=p=>p.room===S.view&&!['lost','gone'].includes(p.state);
  if(S.view==='salon'){drawSalon();
    drawDresser();drawTerraBack();S.pets.filter(p=>inRoom(p)&&hab(p)==='terra').forEach(p=>drawPet(p,t));drawTerraFront();
    drawTankBack();S.pets.filter(p=>inRoom(p)&&hab(p)==='tank').forEach(p=>drawPet(p,t));drawTankFront();
    drawCageBack();S.pets.filter(p=>inRoom(p)&&hab(p)==='cage'&&!p.out&&p.state!=='leaving').forEach(p=>drawPet(p,t));drawCageFront();}
  else if(S.view==='cati')drawAttic(t);
  else drawGarden(t);
  drawDecor(t);
  drawBowls();
  S.dirt.filter(d=>d.room===S.view).forEach(d=>{R(Math.round(d.x),Math.round(d.y),4,2,'#8b5a3c');R(Math.round(d.x)+1,Math.round(d.y)-1,2,1,'#6b4430');});
  const ents=[];S.toys.filter(o=>o.room===S.view&&!TOYS[o.id].hab).forEach(o=>ents.push({y:o.y-6,f:()=>drawToy(o,t)}));
  S.pets.filter(p=>inRoom(p)&&hab(p)==='floor').forEach(p=>ents.push({y:p.y,f:()=>drawPet(p,t)}));
  if(F.state!=='off')ents.push({y:F.y,f:drawFlix});
  furEnts(ents,t); // furni
  ents.sort((a,b)=>a.y-b.y).forEach(e=>e.f());
  S.pets.filter(p=>inRoom(p)&&hab(p)==='cage'&&(p.out||p.state==='leaving'||p.state==='gone_out')).forEach(p=>drawPet(p,t));
  drawJobFX();drawParts(dt);drawNight();furAfter(t,dt);
  if(!S.started){ctx.fillStyle='rgba(26,28,44,.35)';ctx.fillRect(0,0,160,120);}
}

// ================= INPUT (room) =================
function petBox(p){if(p.state==='hide'&&onFur(p))return furHideBox(p);const d=dims(p),l=hab(p)==='floor'?furLift(p):0;return {x0:p.x-d.w/2-2,x1:p.x+d.w/2+2,y0:p.y-d.h-2+l,y1:p.y+3+l};}
cv.addEventListener('pointerdown',ev=>{
  if(!S.started)return;
  const r=cv.getBoundingClientRect(),x=(ev.clientX-r.left)/r.width*160,y=(ev.clientY-r.top)/r.height*120;
  const di=S.dirt.findIndex(d=>d.room===S.view&&Math.abs(d.x+2-x)<6&&Math.abs(d.y-y)<6);
  if(di>=0){S.dirt.splice(di,1);S.coins++;S.c.dirt++;addXP(1);puff(x,y-3,'coin');blip(1200,.05);refresh();return;}
  // a pet under Flix gets the tap (cuddle); Flix himself only takes taps that hit no pet
  const flixHit=(F.state==='idle'||F.state==='job')&&F.room===S.view&&Math.abs(F.x-x)<16&&y>F.y-44&&y<F.y+3&&D.cur;
  let hit=S.pets.filter(p=>p.room===S.view&&alive(p)).sort((a,b)=>(hab(b)==='floor')-(hab(a)==='floor')||(a.state==='hide')-(b.state==='hide')||b.y-a.y).find(p=>{const b=petBox(p);return x>b.x0&&x<b.x1&&y>b.y0&&y<b.y1;});
  if(!hit&&S.view==='salon'){
    const inB=b=>x>b.x&&x<b.x+b.w&&y>b.y&&y<b.y+b.h;
    const which=inB(TANK)?'tank':inB(TERRA)?'terra':inB(CAGE)?'cage':'-';
    const grp=S.pets.filter(p=>alive(p)&&hab(p)===which);
    if(grp.length){const i=grp.findIndex(p=>p.id===S.sel);hit=grp[(i+1)%grp.length];if(i>=0&&grp.length===1)hit=grp[0];}
  }
  if(hit){if(S.sel===hit.id){wake(hit);petIt(hit);}else{S.sel=hit.id;blip(740,.04);}refresh();return;}
  if(flixHit){talkEl.click();return;}
  if(furTap(x,y)){refresh();return;} // furni
  const p=sel();if(p&&alive(p)&&hab(p)==='floor'&&p.room===S.view&&y>84&&!['sleep','care'].includes(p.state)){goTo(p,x,y,null);blip(600,.03);}
});
// Cuddles: every tap shows hearts, but a pet counts one cuddle per PET_GAP_MS, and after PET_HOUR_FULL cuddles in an hour they give
// less joy and no coins or task progress. Bond and XP come at most every 1.5 s. (Timers live outside the save.)
const PT=new Map();const ptOf=p=>{let t=PT.get(p.id);if(!t){t={c:-1e9,b:-1e9};PT.set(p.id,t);}return t;};
function petIt(p){
  furCoax(p,'pet'); // furni: cuddles bring a hiding pet out
  haptic(15);puffAt(p,'heart',1);blip(1046,.06);
  if(hab(p)==='floor'&&(p.state==='idle'||p.state==='walk')){p.state='idle';p.timer=1.4;p.goal=null;}
  const t=ptOf(p),now=performance.now();if(now-t.c<BAL.PET_GAP_MS)return;t.c=now;
  const hr=Math.floor(S.gm/60);if(p.phr!==hr){p.phr=hr;p.phn=0;}p.phn=(p.phn||0)+1;const full=p.phn<=BAL.PET_HOUR_FULL;
  p.happy=clamp(p.happy+4*tm(p,'petJoy')*(full?1:BAL.PET_LATE_JOY));p.lastPetT=S.gm;
  if(full){S.c.pet++;if(Math.random()<BAL.PET_COIN_CHANCE){S.coins++;puffAt(p,'coin',1);}}
  if(now-t.b>1500){bond(p,1);if(full)addXP(1);t.b=now;} // XP only for the cuddles that count (BAL.PET_HOUR_FULL per hour)
  if(bondLv(p)>=6&&p.gemDay!==dayIdx()){p.gemDay=dayIdx();S.gems=(S.gems||0)+1;toast(`${p.name} sana 1 elmas getirdi!`);jingle([988,1318]);}
}

// ================= ACTIONS =================
function need(p){if(!S.pets.length){say('Önce bir dost sahiplenmelisin!');return false;}
  if(!p||!alive(p)){say('Önce evdeki bir dostu seç.');return false;}
  if(p.room!==S.view)S.view=p.room;return true;}
const pending=(p,type)=>(F.job&&F.job.pet===p.id&&F.job.type===type)||F.jobs.some(j=>j.pet===p.id&&j.type===type);
document.getElementById('aFeed').onclick=()=>{const p=sel();if(!need(p))return;
  if(S.bowls[p.id]||pending(p,'feed')){toast(hab(p)==='floor'?`${ek(p.name,'ın')} kabı zaten dolu`:'Yemi zaten verildi');return;}
  if(p.hunger>92){toast(`${p.name} şu an tok`);bubble(p,'heart',1);return;}
  if(S.food<=0){say('Mama bitti! Mağazadan mama paketi alabilirsin.',{urgent:true});blip(200,.15);return;}
  S.food--;S.c.feed++;addXP(3);bond(p,2);flixDo('feed',p);haptic(25);
  if(S.food===2)say('Mama stoğu azalıyor, mağazaya bir göz at.');refresh();};
document.getElementById('aPlay').onclick=()=>{const p=sel();if(!need(p))return;
  if(p.sick){toast(`${p.name} hasta, oynayacak hali yok`);bubble(p,'sick');return;}
  if(p.energy<15){bubble(p,'zzz',2);toast(`${p.name} çok yorgun`);return;}
  flixDo('play',p);refresh();};
document.getElementById('aWash').onclick=()=>{const p=sel();if(!need(p))return;
  if(p.clean>90){toast(hab(p)==='tank'?'Akvaryum zaten temiz':hab(p)==='terra'?'Teraryum zaten temiz':hab(p)==='cage'?'Kafes zaten temiz':`${p.name} zaten tertemiz`);return;}
  flixDo('wash',p);refresh();};
document.getElementById('aSleep').onclick=()=>{const p=sel();if(!need(p))return;
  if(p.state==='sleep'){wake(p);p.happy=clamp(p.happy-3);toast(`${p.name} uykulu uykulu kalktı`);refresh();return;}
  if(p.energy>85){toast(`${p.name} hiç uykulu değil`);return;}
  if(p.state==='care')return;
  goSleep(p);if(hab(p)==='cage')toast('Kafesin örtüsünü örttün');if(isBox(hab(p)))toast(hab(p)==='tank'?'Akvaryum ışığını kıstın':'Isı lambasını kıstın');blip(330,.1,'triangle');refresh();};

// ================= PANEL =================
const panel=document.getElementById('panel');let panelKey='';
// Need bar: colour plus a non-colour cue (stripes when medium, stripes, white outline and "!" when low; ticks at 30/60 in CSS)
function sbar(ic,label,v){const c=v>60?'#a7f070':v>30?'#ffcd75':'#e85a72',n=Math.round(v);return `<div class="st ${v>60?'':v>30?'mid':'lo'}"><img src="${IC[ic]}" alt=""><span>${label}</span><i class="warn" aria-hidden="true">!</i><div class="b" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${n}" aria-label="${label}"><i style="width:${n}%;background:${c}"></i></div></div>`;}
// Accessible name of a pet chip: name, species and what needs attention
function petLabel(q,al){const st=q.state==='lost'?'kayıp':q.state==='gone'?'gitti':q.sick?'hasta':al?(q.hunger<25?'aç':'mutsuz'):'';return q.name+', '+tr(SP[q.kind].n)+(st?', '+tr(st):'');}
const pimg={};function pIcon(p,z){const coat=p.kind==='chameleon'?chamCoat(p):p.coat;const k=p.id+(z?'z':'')+(coat&&coat.B||'');if(!pimg[k]){const s=petSpr(p,z?'Z':'A');pimg[k]=url(s.rows,s.map,4);}return pimg[k];}
const fmtH=m=>{m=Math.max(0,m);const h=Math.floor(m/60),mm=Math.floor(m%60);return h>0?`${h} sa ${mm} dk`:`${mm} dk`;};
// What the pet needs right now + bond progress, so the panel tells the player what to do next.
function petHint(p){
  if(p.state==='hide'||p.state==='mood')return moodHint(p);
  if(p.sick)return 'Hasta görünüyor. İlaç ver.';
  if(p.state==='sleep')return 'Uyuyor. Uyanınca oynamak isteyecek.';
  const n=[[p.hunger,'Karnı acıktı. Besle\'ye bas.'],[p.clean,'Biraz kirlendi. Yıka\'ya bas.'],[p.happy,'Canı sıkılıyor. Oyna\'ya bas.'],[p.energy,'Uykusu geldi. Uyut\'a bas.']].sort((a,b)=>a[0]-b[0])[0];
  return n[0]<50?n[1]:'Her şey yolunda! Sev ya da birlikte oyna.';
}
function petInfo(p){
  const bl=bondLv(p),lo=BOND_T[Math.min(bl,BOND_T.length-1)]||0,hi=BOND_T[bl+1],pc=hi==null?100:Math.max(0,Math.min(100,Math.round((p.bxp-lo)/(hi-lo)*100)));
  return `<div class="pinfo"><div class="phint">${petHint(p)}</div><div class="pbond" title="${tr('Bağ')}"><img src="${IC.heart}" alt=""><span>${tr('Bağ')}</span><div class="b" role="progressbar" aria-label="${tr('Bağ')}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pc}"><i style="width:${pc}%"></i></div></div></div>`;
}
function renderPanel(){
  const p=sel(),many=S.pets.length>4;
  const chips=`<div class="chips ${many?'':'one'}" role="group" aria-label="${tr('Dostlar')}" data-noi18n>`+S.pets.map(q=>{const al=q.state==='lost'||(alive(q)&&(q.hunger<25||q.happy<25||q.sick));
    return `<button type="button" class="pchip ${q.id===S.sel?'on':''}" data-pick="${q.id}" aria-pressed="${q.id===S.sel}" aria-label="${esc(petLabel(q,al))}"><img src="${pIcon(q,false)}" alt="">${al?'<i class="dot"></i>':''}</button>`;}).join('')+'</div>';
  let top='',ex='';
  if(!S.pets.length)top=`<div class="empty">Henüz bir dostun yok. Flix seni barınağa götürecek!</div>`;
  else if(!p)top=`<div class="phead"><div class="empty">Bir dost seç.</div>${chips}</div>`;
  else{
    const bl=bondLv(p),gold=bl>=6,hearts=[1,2,3,4,5].map(i=>`<img src="${gold?IC.heartY:i<=bl?IC.heart:IC.heartG}" alt="">`).join(''),sp=SP[p.kind];
    top=`<div class="phead"><img src="${pIcon(p,false)}" alt=""><div style="min-width:0"><div class="pname"><span data-noi18n>${esc(p.name)}</span>${sp.ex?' <span class="exb">EGZOTİK</span>':''} <button type="button" data-x="opts" class="dark popt" aria-label="Dost ayarları" style="display:inline-flex;padding:0 6px;font-size:12px;vertical-align:middle">✎</button></div><div class="ptrait">${p.rar?rarBadge(p.rar)+' ':''}${esc(p.breed||sp.n)} · ${trait(p).n} · ${p.state==='lost'?'dolaşmada':statusText(p)}</div><button type="button" class="hearts" data-x="bond" data-noi18n aria-label="${esc(tr(`${p.name} ile bağ: ${Math.min(5,bl)}/5`))}">${hearts}</button></div>${chips}</div>`;
    if(p.state==='lost'&&p.lostMode==='shelter'){top+=`<div class="lostbox">${esc(p.name)} bakımevinde, iyi bakılıyor. Geri getirmek ücretsiz. Getirmezsen <b>${fmtH(p.lostLeft)}</b> sonra kendileri getirecek.</div>`;
      ex=`<button data-x="reclaim">Geri getir</button>`;}
    else if(p.state==='lost'){top+=`<div class="lostbox">${esc(p.name)} mahallede dolaşıyor. Bulamazsan komşular <b>${fmtH(p.lostLeft)}</b> sonra getirecek.</div>`;ex=`<button data-x="search" ${p.searchCD>0?'disabled':''}>${p.searchCD>0?'Tekrar ara: '+fmtH(p.searchCD):'Mahallede ara'}</button>`;}
    else if(p.state==='leaving'||p.state==='gone_out'){top+=`<div class="lostbox">${esc(p.name)} ${hab(p)==='cage'?'pencereye uçuyor':'kapıya doğru gidiyor'}! Hemen ilgilen!</div>`;ex=`<button data-x="stop">Durdur ve sev!</button>`;}
    else{
      const lab=hab(p)==='tank'?'Su temizliği':hab(p)==='terra'?'Teraryum':hab(p)==='cage'?'Kafes temizliği':'Temizlik';
      top+=`<div class="stats">${sbar('bowl','Tokluk',p.hunger)}${sbar('heart','Mutluluk',p.happy)}${sbar('drop',lab,p.clean)}${sbar('zzz','Enerji',p.energy)}</div>`;
      top+=petInfo(p);
      if(hab(p)!=='tank')ex+=`<button data-x="cuddle" class="c2"><img src="${IC.heart}" alt="">Sev</button>`;
      if(p.sick)ex+=S.meds>0?`<button data-x="med" class="c4"><img src="${IC.pill}" alt="">İlaç ver (${S.meds})</button>`:`<button data-x="med" class="dark"><img src="${IC.pill}" alt="">İlaç al</button>`; // no medicine: opens the shop's Bakım tab
      if(S.treats>0)ex+=`<button data-x="treat" class="c2"><img src="${IC.treat}" alt="">Ödül ver (${S.treats})</button>`;
      if(hab(p)==='floor')openRooms().filter(r=>r!==p.room).forEach(r=>{ex+=`<button data-x="move" data-to="${r}" class="c3">${ROOM_TO[r]}</button>`;});
    }
  }
  const h=`<div class="pscroll">${top}</div><div class="pextra">${ex}</div>`;
  if(h!==panelKey){const sc=panel.querySelector('.pscroll'),st=sc?sc.scrollTop:0,fe=document.activeElement,fk=fe&&panel.contains(fe)?['data-pick','data-x'].map(a=>fe.getAttribute(a)?`[${a}="${fe.getAttribute(a)}"]`:'').join(''):'';
    panel.innerHTML=h;panelKey=h;const n=panel.querySelector('.pscroll');if(n)n.scrollTop=st;if(fk){const f=panel.querySelector(fk);if(f)f.focus();}}
}
panel.addEventListener('pointerdown',e=>{
  const c=e.target.closest('[data-pick]');if(c){S.sel=c.dataset.pick;const p=sel();if(p&&alive(p)&&p.room!==S.view)S.view=p.room;blip(740,.04);refresh();return;}
  const b=e.target.closest('[data-x]');if(!b||b.disabled)return;const p=sel();if(!p)return;const x=b.dataset.x;
  if(x==='search')openSearch(p);
  if(x==='opts'){openPetOpts(p);return;}
  if(x==='reclaim'&&p.state==='lost'){comeHome(p,'reclaim');S.view='salon';say(`${p.name} evine geri döndü! Seni çok özlemiş.`,{urgent:true});jingle([523,659,784]);}
  if(x==='med'){if(S.meds<=0){shopGo('med');openM('mShop');blip(700,.04);return;}if(pending(p,'med'))return;S.meds--;flixDo('med',p);}
  if(x==='cuddle'){wake(p);petIt(p);}
  if(x==='treat'){S.treats--;furCoax(p,'treat');wake(p);if(hab(p)==='floor'){p.state='treat';p.timer=1.8;}p.hunger=clamp(p.hunger+10);p.happy=clamp(p.happy+15*tm(p,'foodJoy'));puffAt(p,'heart',2);jingle([784,988]);addXP(2);bond(p,4);}
  if(x==='move'){const to=b.dataset.to;if(!to||!roomOpen(to))return;wake(p);toRoom(p,to,()=>{p.state='idle';p.timer=2;});S.view=to;}
  if(x==='bond'){const bl=bondLv(p),nx=BOND_T[bl];
    say(tr(`${p.name} ile bağ: ${bl}/5`)+(bl>=6?' ('+tr('Can dostu')+')':'')+'. '+BOND_PERKS.slice(2,bl+1).map(tr).join(' · ')+(nx!=null?'. '+tr(`Sonraki bağ seviyesine ${Math.ceil(nx-p.bxp)} puan.`)+' '+tr(BOND_PERKS[bl+1])+'.':'.'),{urgent:true,raw:true});return;}
  if(x==='stop'&&(p.state==='leaving'||p.state==='gone_out')){if(hab(p)==='cage'){const [px,py]=perchPos(p);goAny(p,px,py,'home');}else{p.state='idle';p.timer=2;p.goal=null;}
    p.neglect=Math.min(p.neglect,neglectLimit(p)*.5);p.warned=1;petIt(p);say(`Son anda yetiştin! ${p.name} sana sarıldı. Şimdi ona mama koyalım, sonra biraz oynayalım.`,{urgent:true});}
  refresh();
});

// ================= HUD / TABS =================
const tabsEl=document.getElementById('tabs');
function renderTabs(){
  const cnt=r=>S.pets.filter(p=>p.room===r&&alive(p)).length;
  const lk=`<img class="lk" src="${IC.lock}" alt="">`;
  // the pet count sits in its own box so a long room name is shortened, never the count
  const h=Object.keys(ROOMS).map(r=>roomOpen(r)?`<button type="button" class="tab ${S.view===r?'on':''}" data-room="${r}" data-noi18n aria-pressed="${S.view===r}" aria-label="${esc(tr(`${ROOMS[r].n} (${cnt(r)})`))}"><span class="tn">${tr(ROOMS[r].n)}</span><span class="tc" aria-hidden="true">${cnt(r)}</span></button>`
    :`<button type="button" class="tab lock" data-room="lock" data-lr="${r}" data-noi18n aria-label="${esc(tr(S.level<ROOMS[r].lv?`${ROOMS[r].n}: ${ROOMS[r].lv}. seviyede açılır`:`${ROOMS[r].n}: mağazadan alabilirsin`))}">${lk}<span class="tn">${tr(ROOMS[r].n)}</span></button>`).join('');
  if(tabsEl._h!==h){const fr=document.activeElement&&tabsEl.contains(document.activeElement)?document.activeElement.dataset.room+(document.activeElement.dataset.lr||''):null;
    tabsEl.innerHTML=h;tabsEl._h=h;if(fr){const f=[...tabsEl.children].find(e=>e.dataset.room+(e.dataset.lr||'')===fr);if(f)f.focus();}}
}
tabsEl.addEventListener('pointerdown',e=>{const t=e.target.closest('[data-room]');if(!t)return;const r=t.dataset.room;
  if(r==='lock'){const lr=t.dataset.lr,R0=ROOMS[lr];toast(S.level<R0.lv?`${R0.n}: ${R0.lv}. seviyede açılır`:`${R0.n}: mağazadan alabilirsin`);return;}
  S.view=r;blip(600,.04);refresh();});
function refresh(){
  const hh=String(Math.floor(tod()/60)).padStart(2,'0'),mm=String(Math.floor(tod()%60)).padStart(2,'0');
  document.getElementById('hTime').textContent=`Gün ${dayIdx()-S.startDay+1} · ${hh}:${mm}`;
  document.getElementById('hCoins').textContent=S.coins;document.getElementById('hGems').textContent=S.gems||0;
  {const sb=document.querySelector('#shopList .shopbal b');if(sb){const bs=document.querySelectorAll('#shopList .shopbal b');bs[0].textContent=S.coins;if(bs[1])bs[1].textContent=S.gems||0;}} // shop balance follows purchases made in the gem store on top of it
  const sb=document.getElementById('bShop');let nb=sb.querySelector('.badge');if(S.shelterNews){if(!nb){nb=document.createElement('span');nb.className='badge';nb.textContent='!';sb.appendChild(nb);}}else if(nb)nb.remove();
  ['bTasks','bKick'].forEach(id=>{const b=document.getElementById(id),l=tutLocked(),im=b.querySelector('img');if(b.classList.contains('tlock')!==l){b.classList.toggle('tlock',l);b.setAttribute('aria-disabled',l);if(im)im.src=l?IC.lock:IC[im.dataset.ic];}});
  document.getElementById('hLvl').textContent=`Sv ${S.level}`;
  document.getElementById('hXp').style.width=Math.round(S.xp/xpNeed(S.level)*100)+'%';
  const p=sel(),ok=!!(p&&alive(p));['aFeed','aPlay','aWash','aSleep'].forEach(id=>document.getElementById(id).disabled=!ok);
  document.querySelector('#aSleep span').textContent=p&&p.state==='sleep'?'Uyandır':'Uyut';
  const claim=claimCount();
  const tb=document.getElementById('bTasks');let bd=tb.querySelector('.badge');
  if(claim){if(!bd){bd=document.createElement('span');bd.className='badge';tb.appendChild(bd);}bd.textContent=claim;}else if(bd)bd.remove();
  renderPanel();renderTabs();
}

// ================= MODALS =================
// Modals made by the game (pet options) use the same look as the ones in the page.
function mkModal(id,z){const m=document.createElement('div');m.className='modal';m.id=id;m.style.zIndex=z;m.innerHTML='<div class="box"></div>';document.body.appendChild(m);return m;}
mkModal('mPet',21);
// A modal opened by a touch (pointerdown) must not be closed by the click the browser sends right after the same touch:
// when a modal opens while a pointerdown is being handled, every click inside it in the next MODAL_GUARD_MS is dropped
// (backdrop, close buttons and contents). Modals opened by a click need no guard.
const MODAL_GUARD_MS=400;
const openM=id=>{const m=document.getElementById(id),ev=window.event,down=!!ev&&/^(pointerdown|touchstart|mousedown)$/.test(ev.type);m._openT=down?performance.now():-1e9;m.classList.add('open');};
const closeM=id=>document.getElementById(id).classList.remove('open');
document.addEventListener('click',e=>{const m=e.target.closest&&e.target.closest('.modal.open');if(m&&performance.now()-(m._openT||0)<MODAL_GUARD_MS){e.stopPropagation();e.preventDefault();}},true);
document.querySelectorAll('.modal').forEach(m=>m.addEventListener('click',e=>{if(e.target===m||e.target.hasAttribute('data-close')){m.classList.remove('open');if(m.id==='mKick'){const played=K&&K.played;K=null;if(played)maybeInterstitial();}if(m.id==='mSearch'){srch=null;refresh();}if(m.id==='mStar'){const played=ST&&ST.played;ST=null;if(played)maybeInterstitial();}}}));

function shopItem(img,title,desc,price,id,dis,label){const own=label==='Evde'||label==='Senin';return `<div class="item"><img src="${img}" alt=""><div class="d"><b>${title}</b><br><small>${desc}</small></div><button data-buy="${id}" ${dis?'disabled':''}${own?' class="own"':''}>${label||coinImg+' '+price}</button></div>`;}
const lockLbl=lv=>`<img src="${IC.lock}" alt=""> Sv ${lv}`;
const decorIcon={};function decorImg(k){if(!decorIcon[k]){const c=document.createElement('canvas');c.width=36;c.height=26;const g=c.getContext('2d');
  const off={plant:[13,3],shelf:[5,10],sofa:[5,4],trophy:[13,8],flowers:[3,8],pond:[4,8],swing:[12,2],birdhouse:[12,-8],cushions:[6,7],lights:[-2,10],telescope:[10,4],chest:[8,8],hammock:[4,4],gramophone:[10,6],statue:[10,-1]}[k]||[0,0];
  DECOR_DRAW[k](g,off[0],off[1],0);const u=document.createElement('canvas');u.width=72;u.height=52;const ug=u.getContext('2d');ug.imageSmoothingEnabled=false;ug.drawImage(c,0,0,72,52);decorIcon[k]=u.toDataURL();}return decorIcon[k];}
const wallIcon={};function wallImg(w){if(!wallIcon[w.id]){const c=document.createElement('canvas');c.width=36;c.height=26;const g=c.getContext('2d');const Q=(x,y,ww,hh,col)=>{g.fillStyle=col;g.fillRect(x,y,ww,hh);};
  drawWallPat(Q,w,0,0,36,17);drawFloorPat(Q,w,0,17,36,9,5);Q(0,16,36,1,'#1a1c2c');const u=document.createElement('canvas');u.width=72;u.height=52;const ug=u.getContext('2d');ug.imageSmoothingEnabled=false;ug.drawImage(c,0,0,72,52);wallIcon[w.id]=u.toDataURL();}return wallIcon[w.id];}
let giftIc=null;const giftImg=()=>giftIc||(giftIc=url(["..r.r..",".r.r.r.","yyyryyy","yyyryyy","rrrrrrr","yyyryyy","yyyryyy"],{r:'#b13e53',y:'#ffcd75'},5,1));
const giftLeft=()=>BAL.GIFT_DAY-(S.giftDay&&S.giftDay.d===dayIdx()?S.giftDay.n:0);
let gemAsk=null; // a gem purchase needs a second tap ("Emin misin?") within a few seconds
const gemLbl=(id,g)=>gemAsk&&gemAsk.id===id&&performance.now()-gemAsk.t<6000?tr('Emin misin?')+` ${gemImg} ${g}`:`${gemImg} ${g}`;
function gemOK(id){if(gemAsk&&gemAsk.id===id&&performance.now()-gemAsk.t<6000){gemAsk=null;return true;}gemAsk={id,t:performance.now()};blip(880,.04);renderShop();return false;}
// The neighbour gives the NEXT sticker you have not seen yet, in a fixed album order (kinds you can already adopt come first);
// with a complete album, a gem. Coins can be bought, so this is never random: the shop shows which sticker comes next (no loot box).
function nextGiftSticker(){const all=Object.keys(SP).flatMap(k=>albumList(k).map(e=>Object.assign({kind:k},e))).filter(e=>!S.album[e.key]);
  const near=all.filter(e=>SP[e.kind].lv<=S.level);return (near.length?near:all)[0]||null;}
function neighbourGift(){const e=nextGiftSticker();
  if(!e){S.gems=(S.gems||0)+1;say('Albümün tamam! Komşun hediyen için çok sevindi ve sana 1 elmas verdi.');return;}
  S.album[e.key]=1;S.albumNew=true;say(tr('Komşun hediyen için çok sevindi ve albümüne yeni bir çıkartma verdi:')+' '+tr(e.n)+'!',{raw:true});}
// The shop has 4 tabs (Bakım, Eşyalar, Dostlar, Satın alımlar); the last one is remembered (S.shopTab).
// Locked things are hidden: each tab shows at most the next 2 unlocks on one "Yakında" line. Long section notes sit behind a "?".
const SHOP_TABS=[['care','Bakım'],['items','Eşyalar'],['friends','Dostlar'],['buy','Satın alımlar']];
const shopTabOf=id=>/^(food|treat|med|spa:)/.test(id)?'care':/^(ad|restore)$|^iap/.test(id)?'buy':/^(adopt|exotic|gift)$/.test(id)?'friends':'items';
const shInfo=new Set();
function shopSec(title,k,note){return `<h3>${title}${note?` <button type="button" class="ainfo" data-sinfo="${k}" aria-expanded="${shInfo.has(k)}" aria-label="${tr('Bilgi')}">?</button>`:''}</h3>${note&&shInfo.has(k)?`<p class="afact">${note}</p>`:''}`;}
function shopSoon(list){if(!list.length)return '';const L=list.sort((x,y)=>x.lv-y.lv).slice(0,2),g=L.length===2&&L[0].lv===L[1].lv;
  return `<p class="soon" data-noi18n><img src="${IC.lock}" alt=""> <span>${tr('Yakında')}: ${g?`${tr('Sv '+L[0].lv)} · ${tr(L[0].n)}, ${tr(L[1].n)}`:L.map(e=>`${tr('Sv '+e.lv)} · ${tr(e.n)}`).join(' · ')}</span></p>`;}
// A shop section always says what it is for (one short line) and, when things are still locked, when they open.
function shopBlock(title,sub,items,locked){if(!items&&!locked.length)return '';const L=locked.sort((x,y)=>x.lv-y.lv),f=L[0];
  const nx=f?`<p class="soon" data-noi18n><img src="${IC.lock}" alt=""> <span>${items?tr('Sonraki'):tr('Seviye atladıkça açılır. İlki')}: ${tr('Sv '+f.lv)} · ${tr(f.n)}</span></p>`:'';
  return `<h3>${title}</h3><p class="ssub">${sub}</p>${items}${nx}`;}
function renderShop(){
  const L=document.getElementById('shopList');
  if(S.tut<99&&!S.toys.length&&S.pets.length)S.shopTab='items'; // the tutorial's free toy
  else if(!S.pets.length)S.shopTab='friends'; // no pet yet: the shelter
  const tab=SHOP_TABS.some(t=>t[0]===S.shopTab)?S.shopTab:'care',soon=[];
  const badge={friends:S.shelterNews?'!':''};
  // balance and tabs stay visible while scrolling
  let h=`<div class="shead"><div class="shopbal" data-noi18n><span><img src="${IC.coin}" alt=""> <b>${S.coins}</b> <small>${tr('altın')}</small></span><span><img src="${IC.gem}" alt=""> <b>${S.gems||0}</b> <small>${tr('elmas')}</small></span></div>`+
    `<div class="htabs" id="shTabs" role="tablist" aria-label="${tr('Mağaza')}" data-noi18n>${SHOP_TABS.map(([k,n])=>`<button type="button" role="tab" data-stab="${k}" id="shTab-${k}" aria-controls="shPane" aria-selected="${tab===k}" tabindex="${tab===k?0:-1}" class="${tab===k?'c4':'dark'}"><span class="hl">${tr(n)}</span>${badge[k]?`<span class="badge">${badge[k]}</span>`:''}</button>`).join('')}</div></div><div id="shPane" role="tabpanel" aria-labelledby="shTab-${tab}">`;
  if(tab==='care'){
    h+='<h3>Mama ve bakım</h3>';
    h+=shopItem(url(SPR.bowl,MAPS.icon),'Mama paketi (10)',`Her türe uygun. Stokta: ${S.food}`,20,'food',S.coins<20);
    h+=shopItem(url(SPR.treat,MAPS.treat),'Ödül maması (3)',`Bağı hızlı güçlendirir. Stokta: ${S.treats}`,25,'treat',S.coins<25);
    h+=shopItem(url(SPR.pill,MAPS.pill),'İlaç','Hasta dostu iyileştirir, Flix verir. Stokta: '+S.meds,25,'med',S.coins<25);
    if(S.level<BAL.SPA_LV)soon.push({lv:BAL.SPA_LV,n:'Dost spası'});
    else{h+=shopSec('Dost spası','spa',`Köpüklü banyo ve tarak: dost tertemiz olur, ${Math.round(BAL.SPA_LAST/60)} saat ışıl ışıl parlar ve mutluluğu daha yavaş azalır.`);
      S.pets.filter(alive).forEach(p=>{const cd=spaLeft(p);h+=shopItem(pIcon(p,false),`<span data-noi18n>${esc(p.name)}</span>`,cd>0?`Tekrar spa: ${fmtH(cd)}`:spaOn(p)?'Işıl ışıl!':'Spaya hazır',BAL.SPA_PRICE,'spa:'+p.id,cd>0||S.coins<BAL.SPA_PRICE,cd>0?fmtH(cd):null);});}
  }else if(tab==='items'){
    let ti='',tl=[];
    Object.entries(TOYS).sort((x,y)=>x[1].lv-y[1].lv).forEach(([id,t])=>{const owned=S.toys.some(x=>x.id===id);if(S.level<t.lv&&!owned){tl.push({lv:t.lv,n:t.n});return;}
      const who=t.likes==='floor'?tr('Tüm yer dostları'):t.likes.map(k=>tr(SP[k].n)).join(', ');
      const free=tutFreeToy(id);ti+=shopItem(url(SPR[id],MAPS[id],4,1),t.n,`${t.d} Sevenler: ${who}.`,t.p,id,owned||(!free&&S.coins<t.p),owned?'Evde':free?'Hediye':null);});
    h+=shopBlock('Oyuncaklar','Dostların onlarla oynar, daha mutlu olur.',ti,tl);
    const fl=[],fi=furShop(fl);h+=shopBlock('Mobilya','Dostların üstünde uyur, TV izler, tırmanır.',fi,fl);
    let di='',dl=[];
    Object.entries(DECOR).filter(([k,d])=>!d.fur&&(d.p>0||S.decor.includes(k))).sort((x,y)=>x[1].lv-y[1].lv).forEach(([k,d])=>{const owned=S.decor.includes(k);
      if(!owned&&S.level<d.lv){if(roomOpen(d.room))dl.push({lv:d.lv,n:d.n});return;}if(!owned&&!roomOpen(d.room))return;
      di+=shopItem(decorImg(k),d.n,`${d.d} (${ROOMS[d.room].n})`,d.p,'d:'+k,owned||S.coins<d.p,owned?'Evde':null);});
    h+=shopBlock('Dekor','Odayı güzelleştirir, dostların daha mutlu kalır.',di,dl);
    let wi='',wl=[];
    Object.keys(WALLS).filter(roomOpen).forEach(r=>WALLS[r].forEach(w=>{const own=wallOwned(w),on=wallOf(r).id===w.id;if(S.level<w.lv&&!own){wl.push({lv:w.lv,n:w.n});return;}
      wi+=shopItem(wallImg(w),w.n,`${ROOMS[r].n}${w.g?' · '+tr('Özel'):''}`,w.p||0,'w:'+w.id,on||(!own&&(w.g?(S.gems||0)<w.g:S.coins<w.p)),on?'Seçili':own?'Kullan':w.g?gemLbl('w:'+w.id,w.g):null);}));
    h+=shopBlock('Duvar kâğıdı ve zemin','Bir kez al, istediğin zaman ücretsiz değiştir.',wi,wl);
    let rh='',rl=[];
    [['garden','bahce',IC.house,'Dostlar odalar arasında gezer; köpek, tavşan ve tilki bahçede kazı yapar.',BAL.GARDEN_GEMS],['attic','cati',IC.starI,'Evde 2 dost daha yer açar. Dostlar orada daha hızlı dinlenir, gece kuşları bayılır. Yıldız Avı oyunu açılır.',BAL.ATTIC_GEMS]].forEach(([k,r,ic,d,g])=>{
      const own=k==='garden'?S.garden:S.attic;if(!own&&S.level<ROOMS[r].lv){rl.push({lv:ROOMS[r].lv,n:ROOMS[r].n});return;}
      rh+=shopItem(ic,ROOMS[r].n,d,ROOMS[r].p,k,own||S.coins<ROOMS[r].p,own?'Senin':null);
      // the same room at once with gems; gem purchases ask "Emin misin?" first
      if(!own)rh+=shopItem(ic,`${ROOMS[r].n}: hemen aç`,'Altın biriktirmeden, elmasla hemen açılır.',0,k+'_g',(S.gems||0)<g,gemLbl(k+'_g',g));});
    h+=shopBlock('Odalar','Yeni odalar dostlarına yer ve yeni oyunlar açar.',rh,rl);
  }else if(tab==='friends'){
    const n=S.pets.filter(home).length,mx=maxPets();
    if(S.level<2&&S.pets.length>0)soon.push({lv:2,n:'Barınak'});
    else h+=shopItem(url(SPR.catA,MAPS.cat),'Barınak'+(S.shelterNews?' <span class="rar" style="background:#41a6f6">YENİ</span>':''),`Her gün yeni cinsler gelir. Evde ${n}/${mx} dost.`,0,'adopt',false,'Git');
    const exS=sprOf('fennec',SP.fennec.coats[0],'A');
    if(S.level<6)soon.push({lv:6,n:'Egzotik dükkan'});
    else h+=shopItem(url(exS.rows,exS.map),'Egzotik dükkan','Nadir dostlar, elmasla alınır.',0,'exotic',false,'Git');
    // the neighbour gift (album stickers, a few a day)
    if(S.level<BAL.GIFT_LV)soon.push({lv:BAL.GIFT_LV,n:'Komşuya hediye'});
    else{const gl=giftLeft(),nx=nextGiftSticker();h+=shopSec('Komşular','gift','Komşuna kurabiye götür, albümüne bir çıkartma versin.');
      h+=shopItem(giftImg(),'Komşuya hediye',nx?`Sıradaki çıkartma: ${nx.n}. Bugün ${gl}/${BAL.GIFT_DAY} hakkın kaldı.`:`Albümün tamam: komşun her hediyeye 1 elmas verir. Bugün ${gl}/${BAL.GIFT_DAY} hakkın kaldı.`,BAL.GIFT_PRICE,'gift',gl<=0||S.coins<BAL.GIFT_PRICE);}
  }else{
    // free coins and real-money purchases are separate sections ("Reklamsız" is paid, so it is never under a "free" header)
    h+='<h3>Ücretsiz altın</h3>';
    h+=shopItem(IC.tv,'Reklam izle',`+30 altın. Bugün ${5-S.ads}/5 hakkın kaldı.`,0,'ad',S.ads>=5,'İzle');
    h+=shopSec('Satın alımlar','buy',`Altın: ${S.coins} · Mutlu dostlar (egzotikler 2 kat), görevler ve mini oyunlar altın kazandırır. Elmas: seviye atlayınca, görevlerden, başarılardan ve albümden; egzotik dostlar, özel duvar kâğıtları ve odaları hemen açmak için.`);
    h+=shopItem(IC.coin,'Altın paketleri',`Altının: ${S.coins}`,0,'iap:coins',false,'Gör');
    h+=shopItem(IC.gem,'Elmas paketleri',`Elmasın: ${S.gems||0}`,0,'iap',false,'Gör');
    if(!S.noAds)h+=shopItem(IC.tv,'Reklamsız','Oyun aralarında çıkan reklamları kaldırır. Ödüllü reklamlar isteğe bağlı kalır.',0,'iap',false,'Gör');
    if(NATIVE)h+='<div class="setrow"><button class="dark" data-buy="restore">Satın alımları geri yükle</button></div>';
  }
  h+=shopSoon(soon)+'</div>';
  L.innerHTML=h;
  if(S.tut<99&&!S.toys.length&&S.pets.length){const b=L.querySelector(`[data-buy="${tutToy()}"]`);if(b){const it=b.closest('.item');it.classList.add('pulse');setTimeout(()=>it.scrollIntoView({block:'center'}),60);}}
}
// tests and the tutorial: show the tab that holds an item
function shopGo(id){S.shopTab=shopTabOf(id);renderShop();}
document.getElementById('shopList').onclick=e=>{
  const st=e.target.closest('[data-stab]');if(st){if(S.shopTab!==st.dataset.stab){S.shopTab=st.dataset.stab;blip(700,.03);renderShop();document.querySelector('#mShop .box').scrollTop=0;save();}const f=document.querySelector(`#shTabs [data-stab="${S.shopTab}"]`);if(f)f.focus();return;}
  const si=e.target.closest('[data-sinfo]');if(si){const k=si.dataset.sinfo;shInfo.has(k)?shInfo.delete(k):shInfo.add(k);blip(660,.03);const sc=document.querySelector('#mShop .box'),y=sc.scrollTop;renderShop();sc.scrollTop=y;const nb=document.querySelector(`#shopList [data-sinfo="${k}"]`);if(nb)nb.focus();return;}
  const dd=e.target.closest('#shopList .item .d');if(dd&&!e.target.closest('button')){dd.classList.toggle('full');return;}
  const b=e.target.closest('[data-buy]');if(!b||b.disabled)return;const id=b.dataset.buy;
  if(id==='restore'){restorePurchases(b);return;}
  if(id==='ad'){closeM('mShop');rewardedAd().then(r=>{if(r==='rewarded'){S.coins+=30;S.ads++;jingle([784,988,1175]);toast('+30 altın');refresh();save();}});return;}
  if(id==='adopt'){closeM('mShop');openAdopt(S.pets.length?'shelter':true);return;}
  if(id==='exotic'){closeM('mShop');openAdopt('exotic');return;}
  if(id==='iap'||id==='iap:coins'){openIAP(id==='iap:coins'?'coins':'gems');return;}
  if(id.startsWith('w:')){const wid=id.slice(2),r=Object.keys(WALLS).find(k=>WALLS[k].some(w=>w.id===wid)),w=r&&WALLS[r].find(x=>x.id===wid);if(!w||!roomOpen(r)||S.level<w.lv&&!wallOwned(w))return;
    if(!wallOwned(w)){if(w.g){if((S.gems||0)<w.g||!gemOK(id))return;S.gems-=w.g;}else{if(S.coins<w.p)return;S.coins-=w.p;}S.walls.push(w.id);addXP(4);}
    S.wall[r]=w.id;S.view=r;toast(`${w.n}: ${ROOMS[r].n} yenilendi`);}
  else if(id.startsWith('spa:')){const p=S.pets.find(q=>q.id===id.slice(4));if(!p||!alive(p)||S.level<BAL.SPA_LV||spaLeft(p)>0||S.coins<BAL.SPA_PRICE)return;
    S.coins-=BAL.SPA_PRICE;wake(p);p.spaAt=S.gm;p.clean=100;p.happy=clamp(p.happy+20);S.c.spa=(S.c.spa||0)+1;bond(p,4);addXP(4);S.view=p.room;S.sel=p.id;puffAt(p,'spark',10);puffAt(p,'heart',3);
    toast(`${p.name} spadan mis gibi çıktı!`);}
  else if(id==='gift'){if(S.level<BAL.GIFT_LV||giftLeft()<=0||S.coins<BAL.GIFT_PRICE)return;S.coins-=BAL.GIFT_PRICE;const d=dayIdx();S.giftDay={d,n:(S.giftDay&&S.giftDay.d===d?S.giftDay.n:0)+1};S.c.gift=(S.c.gift||0)+1;addXP(3);closeM('mShop');neighbourGift();}
  else if(id==='garden_g'||id==='attic_g'){const k=id==='garden_g'?'bahce':'cati',g=id==='garden_g'?BAL.GARDEN_GEMS:BAL.ATTIC_GEMS;if((k==='bahce'?S.garden:S.attic)||S.level<ROOMS[k].lv||(S.gems||0)<g||!gemOK(id))return;
    S.gems-=g;if(k==='bahce'){S.garden=true;addXP(10);closeM('mShop');say('Bahçe artık senin! Yukarıdaki sekmeden bahçeye geçebilirsin. Dostlar kendi kendilerine de bahçeye çıkar.');}
    else{S.attic=true;addXP(20);closeM('mShop');S.view='cati';say('Çatı katı hazır! Tozunu aldım, minderleri serdim. Burada dostlar daha hızlı dinlenir ve evde 2 dost daha yer var. Gece olunca yuvarlak pencereden kayan yıldızlar görünür: Oyunlar\'dan Yıldız Avı\'nı dene!');}}
  else if(id==='food'){S.coins-=20;S.food+=10;}
  else if(id==='treat'){S.coins-=25;S.treats+=3;}
  else if(id==='med'){S.coins-=25;S.meds++;}
  else if(id==='garden'){S.coins-=ROOMS.bahce.p;S.garden=true;addXP(10);closeM('mShop');say('Bahçe artık senin! Yukarıdaki sekmeden bahçeye geçebilirsin. Dostlar kendi kendilerine de bahçeye çıkar.');}
  else if(id==='attic'){S.coins-=ROOMS.cati.p;S.attic=true;addXP(20);closeM('mShop');S.view='cati';
    say('Çatı katı hazır! Tozunu aldım, minderleri serdim. Burada dostlar daha hızlı dinlenir ve evde 2 dost daha yer var. Gece olunca yuvarlak pencereden kayan yıldızlar görünür: Oyunlar\'dan Yıldız Avı\'nı dene!');}
  else if(id.startsWith('d:')){const k=id.slice(2),d=DECOR[k];S.coins-=d.p;S.decor.push(k);S.view=d.room;addXP(6);toast(`${d.n} yerleşti`);if(d.fur)furBought(k);}
  else{const t=TOYS[id];if(!t)return;if(!tutFreeToy(id)){if(S.coins<t.p)return;S.coins-=t.p;}
    if(t.hab){S.toys.push({id,room:'salon',x:0,y:0,slot:-1});toast(`${t.n} ${t.hab==='tank'?'akvaryuma':t.hab==='terra'?'teraryuma':'kafese'} kondu`);S.view='salon';}
    else{const room=S.view;const used=S.toys.filter(x=>x.room===room).map(x=>x.slot);let slot=SLOTS[room].findIndex((_,i)=>!used.includes(i));if(slot<0)slot=0;
      const [x,y]=SLOTS[room][slot];S.toys.push({id,x,y,slot,room});toast(`${t.n} ${room==='salon'?'salona':room==='cati'?'çatı katına':'bahçeye'} kondu`);}
    addXP(5);}
  jingle([659,784,1046]);renderShop();refresh();save();};
document.getElementById('shopList').addEventListener('keydown',e=>{const t=e.target.closest('[data-stab]');if(!t||!/^Arrow(Left|Right)$|^Home$|^End$/.test(e.key))return;e.preventDefault();
  const ks=SHOP_TABS.map(x=>x[0]),i=ks.indexOf(t.dataset.stab),rtl=document.documentElement.dir==='rtl',d=(e.key==='ArrowRight')!==rtl?1:-1;
  const n=e.key==='Home'?ks[0]:e.key==='End'?ks[ks.length-1]:ks[(i+d+ks.length)%ks.length];document.querySelector(`#shTabs [data-stab="${n}"]`).click();});
document.getElementById('bShop').onclick=()=>{if(!S.started)return;if(S.tut>=99&&S.pets.some(p=>alive(p)&&(p.sick||p.hunger<35)))S.shopTab='care'; // food and medicine first when a pet needs them
  renderShop();openM('mShop');blip(700,.04);};
// ---- ads (AdMob in the app via ads.js; a clearly marked demo on the web) ----
const ADS={lastInter:Date.now(),lastRew:0};
function rewardedAd(){
  if(NATIVE){const A=window.FlixAds;if(!A){toast('Reklam şu an yok, biraz sonra dene');return Promise.resolve('unavailable');}
    toast('Reklam yükleniyor...');
    return A.showRewarded(4000).then(r=>{ADS.lastRew=Date.now();
      if(r==='closed')toast('Ödül için reklamı sonuna kadar izlemelisin');
      else if(r==='unavailable')toast('Şu an reklam yok, biraz sonra tekrar dene');
      return r;});}
  return new Promise(res=>{openM('mAd');let n=3;const el=document.getElementById('adCount');el.textContent=n;
    const iv=setInterval(()=>{n--;el.textContent=n;blip(440,.03);if(n<=0){clearInterval(iv);closeM('mAd');ADS.lastRew=Date.now();res('rewarded');}},800);});
}
// Interstitial only at natural breaks (after a mini-game or a search), never in the tutorial, never with "No Ads",
// at most once every 3 minutes and never within a minute of a rewarded ad.
function maybeInterstitial(){
  if(!NATIVE||!window.FlixAds||S.noAds||S.tut<99||S.level<2)return;
  // never right after something emotional: a pet out wandering, about to leave, or one that just came home
  if(S.pets.some(p=>p.state==='lost'||p.state==='leaving'||p.state==='gone_out')||Date.now()-(S.sensT||0)<BAL.INTER_SENSITIVE_MS)return;
  const now=Date.now();if(now-ADS.lastInter<180000||now-ADS.lastRew<60000)return;
  // at most BAL.INTER_MAX_DAY a day; the counter belongs to the local calendar date
  const dk=localDay(),id=S.interDay&&S.interDay.d===dk?S.interDay:{d:dk,n:0};if(id.n>=BAL.INTER_MAX_DAY)return;
  S.interDay={d:dk,n:id.n+1};ADS.lastInter=now;window.FlixAds.showInterstitial().catch(()=>{});
}
function localDay(){const d=new Date();return d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate();}

// ---- tasks hub: daily tasks + login streak, weekly goals, achievements, album
const TASK_POOL=[
  {k:'feed',t:n=>`Dostlarını ${n} kez besle`,n:3,r:20},{k:'pet',t:n=>`Dostlarını ${n} kez sev`,n:8,r:15},
  {k:'play',t:n=>`${n} kez oyun oyna`,n:3,r:20},{k:'wash',t:n=>`Bir dostu ya da yuvasını yıka`,n:1,r:15},
  {k:'dirt',t:n=>`${n} kir temizle`,n:3,r:15},{k:'kick',t:n=>`Flix Topu'nda tek seferde ${n} sektir`,n:10,r:25},
  {k:'toy',t:n=>`Dostların ${n} kez oyuncakla oynasın`,n:3,r:20},{k:'happy',t:n=>`Tüm dostların mutluluğu %80'i geçsin`,n:1,r:25},
  {k:'star',t:n=>`Yıldız Avı'nda bugün ${n} yıldız topla`,n:20,r:25,need:()=>S.attic},
];
function newDay(first){
  S.taskDay=dayIdx();S.ads=0;S.dayKick=0;S.dayStar=0;S.dayHappy=false;S.dayGameCoins=0;
  S.tasks=TASK_POOL.filter(t=>!t.need||t.need()).sort(()=>Math.random()-.5).slice(0,3).map(t=>({k:t.k,n:t.n,r:t.r,base:S.c[t.k]||0,claimed:false}));
  streakTick();weekTick();
  if(!first&&!S._bad&&!S.pets.some(p=>p.state==='lost'||p.state==='leaving'||p.state==='gone_out'))say('Yeni bir gün! Günün görevleri hazır. Tamamlarsan altın ve tecrübe kazanırsın.');
}
function taskProg(t){if(t.k==='kick')return S.dayKick;if(t.k==='star')return S.dayStar;if(t.k==='happy')return S.dayHappy?1:0;return (S.c[t.k]||0)-t.base;}
// login streak: a 7-day calendar, one gift per day you open the game; a missed day starts the week over (nothing is taken away)
const STREAK=[{c:20},{food:5},{c:30},{treats:3},{c:40},{meds:1},{g:5}];
function streakTick(){const d=dayIdx(),st=S.streak;if(st.day===d)return;st.n=st.day===d-1?st.n%7+1:1;st.day=d;st.total=(st.total||0)+1;}
const streakReady=()=>S.tut>=99&&S.streak.day===dayIdx()&&S.streak.claimed!==dayIdx();
const giftLbl=g=>g.c?`${coinImg} ${g.c}`:g.g?`${gemImg} ${g.g}`:g.food?`<img src="${IC.bowl}" alt=""> ${g.food}`:g.treats?`<img src="${IC.treat}" alt=""> ${g.treats}`:`<img src="${IC.pill}" alt=""> ${g.meds}`;
// weekly goals (7 game days)
const WEEK_POOL=[
  {k:'feed',t:n=>`Bu hafta ${n} kez besle`,n:30},{k:'play',t:n=>`Bu hafta ${n} kez oyna`,n:20},{k:'pet',t:n=>`Bu hafta dostlarını ${n} kez sev`,n:100},
  {k:'wash',t:n=>`Bu hafta ${n} kez yıka`,n:10},{k:'task',t:n=>`Bu hafta ${n} günlük görev tamamla`,n:10},{k:'kickTotal',t:n=>`Flix Topu'nda toplam ${n} sektir`,n:150},
  {k:'toy',t:n=>`Dostların bu hafta ${n} kez oyuncakla oynasın`,n:30},{k:'dirt',t:n=>`Bu hafta ${n} kir temizle`,n:25},{k:'star',t:n=>`Yıldız Avı'nda bu hafta ${n} yıldız topla`,n:80,need:()=>S.attic},
];
const WEEK_R={c:100,g:3,x:30};
const weekIdx=()=>Math.floor(dayIdx()/7);
function weekTick(){if(S.week&&S.week.i===weekIdx())return;
  S.week={i:weekIdx(),goals:WEEK_POOL.filter(t=>!t.need||t.need()).sort(()=>Math.random()-.5).slice(0,3).map(t=>({k:t.k,n:t.n,base:S.c[t.k]||0,claimed:false}))};}
const weekProg=g=>Math.max(0,(S.c[g.k]||0)-g.base);
const weekLeft=()=>7-(dayIdx()%7);
// achievements: one-time rewards, gems included (a free source of gems)
const maxBond=()=>S.pets.filter(home).reduce((m,p)=>Math.max(m,bondLv(p)),0);
const ACH=[
  {id:'first',n:'İlk dost',t:'Bir dost sahiplen',g:1,v:()=>S.c.adopt,r:{c:20,g:2}},
  {id:'adopt5',n:'Kalabalık ev',t:'5 dost sahiplen',g:5,v:()=>S.c.adopt,r:{c:60,g:5}},
  {id:'adopt10',n:'Hayvan dostu',t:'10 dost sahiplen',g:10,v:()=>S.c.adopt,r:{c:120,g:10}},
  {id:'feed100',n:'Usta aşçı',t:'100 kez besle',g:100,v:()=>S.c.feed,r:{c:80,g:5}},
  {id:'feed500',n:'Mama ustası',t:'500 kez besle',g:500,v:()=>S.c.feed,r:{c:200,g:12}},
  {id:'pet300',n:'Sevgi dolu',t:'300 kez sev',g:300,v:()=>S.c.pet,r:{c:60,g:5}},
  {id:'play100',n:'Oyun arkadaşı',t:'100 kez oyna',g:100,v:()=>S.c.play,r:{c:80,g:5}},
  {id:'wash50',n:'Mis gibi',t:'50 kez yıka',g:50,v:()=>S.c.wash,r:{c:60,g:5}},
  {id:'dirt100',n:'Temizlik canavarı',t:'100 kir temizle',g:100,v:()=>S.c.dirt,r:{c:60,g:3}},
  {id:'bond5',n:'Sıkı dostlar',t:'Bir dostla 5. bağ seviyesine ulaş',g:5,v:maxBond,r:{c:50,g:5}},
  {id:'bond6',n:'Can dostu',t:'Bir dostun can dostun olsun',g:6,v:maxBond,r:{c:100,g:10}},
  {id:'rare',n:'Nadir bulucu',t:'Nadir bir dost sahiplen',g:2,v:()=>S.c.rareMax||0,r:{c:50,g:5}},
  {id:'legend',n:'Efsane',t:'Efsanevi bir dost sahiplen',g:3,v:()=>S.c.rareMax||0,r:{c:150,g:15}},
  {id:'exotic',n:'Egzotik',t:'Egzotik bir dost sahiplen',g:1,v:()=>S.pets.some(p=>SP[p.kind].ex)?1:0,r:{c:40,g:3}},
  {id:'kick25',n:'Top cambazı',t:'Flix Topu\'nda 25 sektir',g:25,v:()=>S.kickBest,r:{c:60,g:5}},
  {id:'kick50',n:'Flix Topu efsanesi',t:'Flix Topu\'nda 50 sektir',g:50,v:()=>S.kickBest,r:{c:120,g:10}},
  {id:'star40',n:'Yıldız avcısı',t:'Yıldız Avı\'nda tek seferde 40 yıldız',g:40,v:()=>S.starBest,r:{c:80,g:5}},
  {id:'garden',n:'Bahçıvan',t:'Bahçeyi aç',g:1,v:()=>S.garden?1:0,r:{c:30,g:2}},
  {id:'attic',n:'Tavan arası',t:'Çatı katını aç',g:1,v:()=>S.attic?1:0,r:{c:60,g:5}},
  {id:'decor6',n:'İç mimar',t:'6 dekor yerleştir',g:6,v:()=>S.decor.length,r:{c:100,g:8}},
  {id:'album25',n:'Koleksiyoncu',t:'Albümde 25 cins keşfet',g:25,v:()=>albumCount(1),r:{c:80,g:5}},
  {id:'album50',n:'Büyük koleksiyon',t:'Albümde 50 cins keşfet',g:50,v:()=>albumCount(1),r:{c:200,g:15}},
  {id:'own10',n:'Renkli aile',t:'10 farklı cins sahiplen',g:10,v:()=>albumCount(2),r:{c:100,g:8}},
  {id:'streak7',n:'Sadık bakıcı',t:'7 gün oyuna gel',g:7,v:()=>S.streak.total||0,r:{c:70,g:7}},
  {id:'streak30',n:'Bir ay birlikte',t:'30 gün oyuna gel',g:30,v:()=>S.streak.total||0,r:{c:200,g:20}},
  {id:'found',n:'Kayıp bulundu',t:'Kaybolan bir dostu bul',g:1,v:()=>S.c.found,r:{c:40,g:3}},
  {id:'tasks30',n:'Görev avcısı',t:'30 günlük görev tamamla',g:30,v:()=>S.c.task,r:{c:100,g:8}},
  {id:'lv10',n:'Deneyimli',t:'10. seviyeye ulaş',g:10,v:()=>S.level,r:{c:50,g:5}},
  {id:'lv20',n:'Uzman bakıcı',t:'20. seviyeye ulaş',g:20,v:()=>S.level,r:{c:100,g:10}},
  {id:'lv30',n:'Usta bakıcı',t:'30. seviyeye ulaş',g:30,v:()=>S.level,r:{c:200,g:20}},
];
const achReady=a=>!S.ach[a.id]&&a.v()>=a.g;
const ALBUM_R={c:40,g:3};
const albumSetDone=k=>albumList(k).every(e=>S.album[e.key]>=1);
const albumReady=k=>!S.albumClaim[k]&&albumSetDone(k);
function claimCount(){if(S.tut<99)return 0;return S.tasks.filter(t=>!t.claimed&&taskProg(t)>=t.n).length+(S.week?S.week.goals.filter(g=>!g.claimed&&weekProg(g)>=g.n).length:0)+(streakReady()?1:0)+
  ACH.filter(achReady).length+Object.keys(SP).filter(albumReady).length;}
function give(r,why){if(r.c)S.coins+=r.c;if(r.g)S.gems=(S.gems||0)+r.g;if(r.food)S.food+=r.food;if(r.treats)S.treats+=r.treats;if(r.meds)S.meds+=r.meds;if(r.x)addXP(r.x);
  jingle([659,880,1175]);haptic(30);const parts=[];if(r.c)parts.push(`+${r.c} altın`);if(r.g)parts.push(`+${r.g} elmas`);if(r.food)parts.push(`+${r.food} mama`);if(r.treats)parts.push(`+${r.treats} ödül maması`);if(r.meds)parts.push(`+${r.meds} ilaç`);
  toast(parts.map(tr).join(', '),true);}
let hubTab='day';
const silCoat={w:'#3e4460',s:'#3e4460',b:'#3e4460',B:'#3e4460',S:'#3e4460',A:'#3e4460',p:'#3e4460',e:'#2a2e44',t:'#3e4460',n:'#2a2e44',o:'#2a2e44'};
const albImg={};function albumImg(kind,coat,sil){const k=kind+(sil?'#':JSON.stringify(coat));if(!albImg[k]){const sp=sprOf(kind,sil?silCoat:coat,'A');albImg[k]=url(sp.rows,sp.map,3);}return albImg[k];}
// Album: a short, kid-friendly fact for every species (tap the ? next to its name)
const SPINFO={"cat": "Yumuşak patili, bıyıklarıyla yön bulan bir memeli. Günde 12-16 saat uyur, mutluyken mırlar.", "dog": "İnsanın en eski dostu. Burnu bizimkinden binlerce kat güçlü koku alır, sevinince kuyruk sallar.", "hamster": "Yanaklarına yiyecek dolduran küçük bir kemirgen. Geceleri uyanıktır, çarkında kilometrelerce koşabilir.", "fish": "Solungaçlarıyla sudan oksijen alır. Temiz suyu ve düzenli yemi sever.", "bird": "Avustralya'dan gelen küçük bir papağan. Sürüyle yaşar, ötmeyi ve sesleri taklit etmeyi sever.", "rabbit": "Uzun kulaklı, ot yiyen bir memeli. Dişleri hiç durmadan uzar, mutluyken havaya zıplar.", "squirrel": "Ağaçlarda yaşayan, kabarık kuyruklu bir kemirgen. Kış için fındık ve ceviz saklar.", "turtle": "Sırtındaki sert kabuğuyla korunan bir sürüngen. Çok yavaş yürür ama çok uzun yaşar.", "hedgehog": "Sırtı dikenlerle kaplı küçük bir memeli. Korkunca top gibi kıvrılır, geceleri böcek avlar.", "fennec": "Çölde yaşayan en küçük tilki. Kocaman kulakları onu serin tutar ve kumun altındaki sesleri duyar.", "tarantula": "8 bacaklı, tüylü büyük bir örümcek. Ağ örmek yerine yuva kazar ve avını pusuda bekler.", "snake": "Zehirsiz ve uysal bir yılan. Dilini çıkararak koku alır, büyüdükçe derisini değiştirir.", "shark": "Sığ mercan resiflerinde yaşayan küçük ve sakin bir köpek balığı. Gündüz dinlenir, gece avlanır.", "chameleon": "Renk değiştirebilen bir kertenkele. Gözlerini ayrı ayrı oynatır, uzun yapışkan diliyle böcek yakalar.", "owl": "Geceleri avlanan bir kuş. Başını neredeyse arkasına kadar çevirebilir ve çok sessiz uçar.", "axolotl": "Meksika'dan gelen ve sudan hiç çıkmayan bir semender. Hep gülümsüyor gibi görünür, kaybettiği uzuvları yeniden çıkarabilir.", "redpanda": "Ağaçlarda yaşayan ve çoğunlukla bambu yiyen bir memeli. Üşüyünce kabarık kuyruğuyla yüzünü sarar."};
const albInfo=new Set();
function renderTasks(){
  const tabs=[['day','Bugün'],['week','Hafta'],['ach','Başarılar'],['album','Albüm']];
  const cnt={day:S.tasks.filter(t=>!t.claimed&&taskProg(t)>=t.n).length+(streakReady()?1:0),week:S.week?S.week.goals.filter(g=>!g.claimed&&weekProg(g)>=g.n).length:0,ach:ACH.filter(achReady).length,album:Object.keys(SP).filter(albumReady).length};
  document.getElementById('tkTabs').innerHTML=tabs.map(([k,n])=>`<button type="button" role="tab" data-tab="${k}" class="${hubTab===k?'c4':'dark'}" aria-selected="${hubTab===k}"><span class="hl">${n}</span>${cnt[k]?` <span class="badge">${cnt[k]}</span>`:''}</button>`).join('');
  let h='';
  if(hubTab==='day'){
    // today first: the gift button while it is waiting, then the tasks; once taken, the calendar moves below the tasks
    const cal=`<h3>Giriş takvimi <button type="button" class="ainfo" data-tinfo="cal" aria-expanded="${albInfo.has('#cal')}" aria-label="${tr('Bilgi')}">?</button></h3>${albInfo.has('#cal')?`<p class="afact">Her gün oyuna gel, 7. günün hediyesi elmas! Bir gün kaçırırsan takvim baştan başlar. · Toplam: ${S.streak.total||0} gün</p>`:''}<div class="cal">${STREAK.map((g,i)=>{const n=i+1,cur=S.streak.n,done=n<cur||(n===cur&&S.streak.claimed===dayIdx());
      return `<div class="cd ${n===cur?'now':''} ${done?'done':''}"><small>${n}. gün</small><div>${giftLbl(g)}</div></div>`;}).join('')}</div>`+
      (streakReady()?`<div class="setrow"><button data-streak="1" class="c4">Bugünün hediyesini al</button></div>`:'');
    const tasks=`<h3>Günün görevleri</h3>`+S.tasks.map((t,i)=>{const p=Math.min(t.n,taskProg(t)),def=TASK_POOL.find(x=>x.k===t.k);
      return `<div class="item"><img src="${IC.list}" alt=""><div class="d"><b>${def.t(t.n)}</b><br><small>${p}/${t.n} · Ödül: ${t.r} altın + 1 elmas</small><div class="prog"><i style="width:${p/t.n*100}%"></i></div></div>
      <button data-claim="${i}" ${t.claimed||p<t.n?'disabled':''}>${t.claimed?'Alındı':'Al'}</button></div>`;}).join('')+`<p class="note">Görevler her gün yenilenir.</p>`;
    h+=streakReady()?cal+tasks:tasks+cal;}
  else if(hubTab==='week'){weekTick();
    h+=`<p class="note" style="margin:0 0 4px">Haftalık hedefler: her biri ${WEEK_R.c} altın, ${WEEK_R.g} elmas ve ${WEEK_R.x} tecrübe. Yenilenmesine ${weekLeft()} gün var.</p>`;
    h+=S.week.goals.map((g,i)=>{const p=Math.min(g.n,weekProg(g)),def=WEEK_POOL.find(x=>x.k===g.k);
      return `<div class="item"><img src="${IC.cal}" alt=""><div class="d"><b>${def.t(g.n)}</b><br><small>${p}/${g.n}</small><div class="prog"><i style="width:${p/g.n*100}%"></i></div></div>
      <button data-week="${i}" ${g.claimed||p<g.n?'disabled':''}>${g.claimed?'Alındı':'Al'}</button></div>`;}).join('');}
  else if(hubTab==='ach'){
    const done=ACH.filter(a=>S.ach[a.id]).length;h+=`<p class="note" style="margin:0 0 4px">Başarılar: ${done}/${ACH.length}</p>`;
    h+=ACH.slice().sort((a,b)=>(achReady(b)-achReady(a))||(!!S.ach[a.id]-!!S.ach[b.id])).map(a=>{const v=Math.min(a.g,a.v()),got=!!S.ach[a.id];
      return `<div class="item ${got?'got':''}"><img src="${IC.trophy}" alt=""><div class="d"><b>${a.n}</b><br><small>${a.t} · ${v}/${a.g} · ${a.r.c} altın + ${a.r.g} elmas</small><div class="prog"><i style="width:${v/a.g*100}%"></i></div></div>
      <button data-ach="${a.id}" ${got||v<a.g?'disabled':''}>${got?'Alındı':'Al'}</button></div>`;}).join('');}
  else{
    h+=`<p class="note" style="margin:0 0 4px">Barınakta ve dükkanlarda gördüğün her cins albüme girer, sahiplendiklerin yıldız alır. Bir türün tüm cinslerini bulursan ödül: ${ALBUM_R.c} altın + ${ALBUM_R.g} elmas. · Keşfedilen: ${albumCount(1)}/${albumTotal()} · Sahiplenilen: ${albumCount(2)}</p>`;
    Object.keys(SP).sort((a,b)=>SP[a].lv-SP[b].lv).forEach(k=>{const L=albumList(k),sp=SP[k],seen=L.filter(e=>S.album[e.key]>=1).length,lock=S.level<sp.lv;
      h+=`<div class="alb"><div class="ah"><b>${sp.n}</b>${sp.ex?' <span class="exb">EGZOTİK</span>':''} <button type="button" class="ainfo" data-info="${k}" aria-expanded="${albInfo.has(k)}" aria-label="${tr('Bu tür hakkında')}">?</button> <small>${seen}/${L.length}${lock?' · Sv '+sp.lv:''}</small>${albumReady(k)?`<button data-alb="${k}" class="c4">Ödülü al</button>`:S.albumClaim[k]?'<small class="ok">✓</small>':''}</div>${albInfo.has(k)&&SPINFO[k]?`<p class="afact">${SPINFO[k]}</p>`:''}<div class="ag">`+
        L.map(e=>{const v=S.album[e.key]||0;return `<div class="ae ${v?'':'no'}"><img src="${albumImg(k,e.coat,!v)}" alt="">${v===2?'<i></i>':''}<small>${v?esc(e.n):'?'}</small></div>`;}).join('')+'</div></div>';});
  }
  document.getElementById('taskList').innerHTML=h;
}
document.getElementById('tkTabs').onclick=e=>{const b=e.target.closest('[data-tab]');if(!b)return;hubTab=b.dataset.tab;S.albumNew=false;blip(700,.03);renderTasks();document.querySelector('#mTasks .box').scrollTop=0;};
document.getElementById('taskList').onclick=e=>{
  const st=e.target.closest('[data-streak]');if(st&&!st.disabled&&streakReady()){S.streak.claimed=dayIdx();give(STREAK[(S.streak.n||1)-1]);}
  const b=e.target.closest('[data-claim]');if(b&&!b.disabled){const t=S.tasks[+b.dataset.claim];if(t.claimed)return;t.claimed=true;S.c.task++;give({c:t.r,g:1});addXP(10);}
  const w=e.target.closest('[data-week]');if(w&&!w.disabled){const g=S.week.goals[+w.dataset.week];if(g.claimed)return;g.claimed=true;S.c.claimW++;give(WEEK_R);}
  const a=e.target.closest('[data-ach]');if(a&&!a.disabled){const d=ACH.find(x=>x.id===a.dataset.ach);if(!d||!achReady(d))return;S.ach[d.id]=1;give(d.r);say(`Başarı: ${d.n}! Ödülün kasaya kondu.`);}
  const ti=e.target.closest('[data-tinfo]');if(ti){const k='#'+ti.dataset.tinfo;albInfo.has(k)?albInfo.delete(k):albInfo.add(k);blip(660,.03);renderTasks();const nb=document.querySelector('#taskList [data-tinfo]');if(nb)nb.focus();return;}
  const inf=e.target.closest('[data-info]');if(inf){const k=inf.dataset.info;albInfo.has(k)?albInfo.delete(k):albInfo.add(k);blip(660,.03);const sc=document.querySelector('#mTasks .box'),y=sc?sc.scrollTop:0;renderTasks();if(sc)sc.scrollTop=y;return;}
  const al=e.target.closest('[data-alb]');if(al&&albumReady(al.dataset.alb)){S.albumClaim[al.dataset.alb]=1;give(ALBUM_R);}
  renderTasks();refresh();save();};
function tutLocked(){return S.tut<99;} // Görevler and Oyunlar are dimmed with a lock until the tutorial ends
document.getElementById('bTasks').onclick=()=>{if(!S.started)return;if(tutLocked()){toast('Önce Flix\'i dinle');return;}
  hubTab=streakReady()||S.tasks.some(t=>!t.claimed&&taskProg(t)>=t.n)?'day':ACH.some(achReady)?'ach':Object.keys(SP).some(albumReady)?'album':S.week&&S.week.goals.some(g=>!g.claimed&&weekProg(g)>=g.n)?'week':hubTab;
  renderTasks();openM('mTasks');};

// ---- shelter (rotating, with rarities) ----
const shelterSize=()=>Math.min(6,3+Math.floor(S.level/5));
function rollRar(){let r=Math.random()*100;for(let i=RAR.length-1;i>=0;i--){/* rare first */}
  if(r<RAR[3].w)return 3;r-=RAR[3].w;if(r<RAR[2].w)return 2;r-=RAR[2].w;if(r<RAR[1].w)return 1;return 0;}
function rollAnimal(minRar){
  const kinds=Object.keys(BREEDS).filter(k=>SP[k].lv<=S.level);const kind=rnd(kinds);
  let rr=Math.max(minRar||0,rollRar());let opts=BREEDS[kind].filter(b=>b.r===rr);
  while(!opts.length&&rr>0){rr--;opts=BREEDS[kind].filter(b=>b.r===rr);}
  const br=rnd(opts);
  return {id:Math.random().toString(36).slice(2,8),kind,breed:br.n,rar:br.r,coat:br.coat,trait:rnd(SP[kind].tr)};
}
function announce(a){
  if(a.rar>=2){S.shelterNews=true;
    say(a.rar===3?`Haber var! Barınağa EFSANEVİ bir ${a.breed} geldi! Çok nadir gelir, kaçırma!`:`Barınağa nadir bir ${a.breed} geldi! Yarın gitmiş olabilir, bir göz at.`,{urgent:a.rar===3});
    jingle(a.rar===3?[784,988,1175,1568]:[784,988,1175]);toast(`Barınakta ${RAR[a.rar].n.toLowerCase()}: ${a.breed}!`);}
}
function fillShelter(n,news){for(let i=0;i<n;i++){const a=rollAnimal();if(S.shelter.length>=shelterSize()){const ci=S.shelter.findIndex(x=>x.rar===0);S.shelter.splice(ci>=0?ci:0,1);}S.shelter.push(a);if(news)announce(a);}}
function newShelterDay(quiet){S.shelterDay=dayIdx();S.shelter=[];for(let i=0;i<shelterSize();i++)S.shelter.push(rollAnimal());S.nextArrival=S.gm+180+Math.random()*240;
  const best=S.shelter.reduce((m,a)=>a.rar>m.rar?a:m,S.shelter[0]);if(!quiet&&best&&best.rar>=2)announce(best);}
function shelterTick(){
  if(S.tut<99||S.level<2)return;
  if(!S.shelter||S.shelterDay!==dayIdx()){newShelterDay(false);return;}
  if(S.gm>=S.nextArrival){S.nextArrival=S.gm+180+Math.random()*240;fillShelter(1,true);}
}
// minutes until the next free shelter refresh (0 = available now)
const shFreeLeft=()=>S.shRefreshAt==null?0:Math.min(BAL.SHELTER_FREE_EVERY,Math.max(0,BAL.SHELTER_FREE_EVERY-(S.gm-S.shRefreshAt)));
const rarBadge=r=>`<span class="rar" style="background:${RAR[r].c}">${RAR[r].n}</span>`;
const priceOf=a=>Math.round(SP[a.kind].price*RAR[a.rar].x/5)*5;

// ---- adoption UI (first pet / shelter / exotic shop) ----
let A=null;
const spImg=(kind,coat,sc)=>{const s=sprOf(kind,coat,'A');return url(s.rows,s.map,sc||(SP[kind].sc===1?7:5));};
function openAdopt(mode){A={mode:mode===true?'first':mode||'shelter',step:0,kind:null,cands:null,pick:0,name:''};
  if(A.mode==='shelter'){S.shelterNews=false;if(!S.shelter||S.shelterDay!==dayIdx())newShelterDay(true);}
  document.getElementById('adClose').style.display=A.mode==='first'&&S.tut<99?'none':'';renderAdopt();openM('mAdopt');}
function firstCands(kind){const commons=BREEDS[kind].filter(b=>b.r===0).sort(()=>Math.random()-.5);
  return SP[kind].tr.map((t,i)=>{const b=commons[i%commons.length];return {kind,trait:t,coat:b.coat,breed:b.n,rar:0};});}
function exoCands(kind){return SP[kind].tr.map((t,i)=>{const ci=i%SP[kind].coats.length;return {kind,trait:t,coat:SP[kind].coats[ci],breed:`${SP[kind].n} (${SP[kind].vn[ci]})`,rar:0};});}
function renderAdopt(){
  const B=document.getElementById('adBody'),T=document.getElementById('adTitle');
  if(A.step===2){const c=A.cands[A.pick];
    const cost=A.mode==='first'?'':A.mode==='exotic'?` · ${SP[c.kind].gem} elmas`:` · ${priceOf(c)} altın`;
    B.innerHTML=`<div style="text-align:center"><img src="${spImg(c.kind,c.coat,SP[c.kind].sc===1?12:8)}" style="width:150px" alt=""><div style="margin-top:4px">${SP[c.kind].ex?'<span class="exb">EGZOTİK</span>':rarBadge(c.rar)} <b>${esc(c.breed)}</b> · ${TR[c.trait].n}</div></div>
      <p style="font-size:15px;margin-top:6px">Ona bir isim ver:</p>
      <div class="namerow"><input id="nameIn" maxlength="12" value="${esc(A.name)}" autocomplete="off"><button class="c3" data-ad="dice">Rastgele</button></div>
      <div class="foot"><button class="dark" data-ad="back">Geri</button><button data-ad="done" class="c4">Sahiplen${cost}</button></div>`;
    const inp=document.getElementById('nameIn');inp.oninput=()=>{A.name=inp.value;};return;}
  if(A.mode==='first'){T.textContent='Barınak';
    if(A.step===0)B.innerHTML=`<p style="font-size:15px;margin-bottom:10px">İlk dostun bir kedi ya da köpek olsun. Tecrübe kazandıkça barınağa başka türler ve nadir cinsler de gelecek!</p>
      <div class="pick"><div class="pc" data-kind="cat"><img src="${spImg('cat',BREEDS.cat[0].coat,6)}" alt=""><b>Kedi</b><small>${SP.cat.d}</small></div>
      <div class="pc" data-kind="dog"><img src="${spImg('dog',BREEDS.dog[0].coat,6)}" alt=""><b>Köpek</b><small>${SP.dog.d}</small></div></div>`;
    else candStep(B);return;}
  if(A.mode==='exotic'){T.textContent='Egzotik dükkan';
    if(A.step===0){B.innerHTML=`<div class="gembar">${gemImg} <b>${S.gems||0}</b> elmasın var <button data-ad="iap" class="c3">Elmas al</button></div>
      <p style="font-size:14px;margin:8px 0">Egzotik dostlar elmasla alınır. Bakımları daha zor ama mutluyken 2 kat altın kazandırırlar.</p>
      <div class="pick sgrid">${Object.keys(SP).filter(k=>SP[k].ex).map(k=>{const sp=SP[k],lock=S.level<sp.lv;
        return `<div class="pc sp ex ${lock?'locked':''}" data-kind="${lock?'':k}"><img src="${spImg(k,sp.coats[0])}" alt=""><b>${sp.n}</b><small>${lock?`<img src="${IC.lock}" alt=""> Seviye ${sp.lv}`:`${gemImg} ${sp.gem}`}</small></div>`;}).join('')}</div>`;}
    else candStep(B);return;}
  // shelter
  T.textContent='Barınak';S.shelter.forEach(a=>seeAlbum(a.kind,a.breed));
  const n=S.pets.filter(home).length,mx=maxPets();
  B.innerHTML=`<p style="font-size:14px;margin-bottom:8px">Bugün barınakta bunlar var. Her gün yenileri gelir; nadir cinsler seyrek düşer! <small style="color:var(--slate)">(Evde ${n}/${mx} dost)</small></p>
    <div class="pick sgrid">${S.shelter.map((a,i)=>`<div class="pc sp ${a.rar>=3?'ex':''}" data-sh="${i}"><img src="${spImg(a.kind,a.coat)}" alt=""><b>${esc(a.breed)}</b>
      <small>${rarBadge(a.rar)}<br>${TR[a.trait].n} · ${coinImg} ${priceOf(a)}</small></div>`).join('')}</div>
    <div class="foot">${n>=mx?'<button class="c3" disabled>Evde yer yok, yenileme kapalı</button>':shFreeLeft()>0?`<button class="c3" data-ad="reroll" disabled>Ücretsiz yenileme: ${fmtH(shFreeLeft())}</button>`:'<button class="c3" data-ad="reroll">Barınağı yenile · Ücretsiz</button>'}</div>
    <p class="note">Gelme olasılıkları: Yaygın %70 · Sıradışı %22 · Nadir %7 · Efsanevi %1</p>
    <p class="note"><span>Yeni dostlar kendiliğinden gelir; barınağı birkaç saatte bir ücretsiz yenileyebilirsin.</span> <span>Barınak hiçbir zaman altın ya da elmasla yenilenmez. Sahiplenirken kimi aldığını her zaman görürsün.</span></p>
    <p class="note">Kedi ve köpeğin yanında, seviyen arttıkça hamster, balık, kuş, tavşan ve sincap da gelir. Egzotik türler mağazadaki Egzotik dükkanda.</p>`;
}
function candStep(B){const sp=SP[A.kind];A.cands.forEach(c=>seeAlbum(c.kind,c.breed));
  B.innerHTML=`<p style="font-size:15px;margin-bottom:6px"><b>${sp.n}:</b> ${sp.d}</p><p style="font-size:14px;margin-bottom:10px">Her birinin kendine has bir huyu var. Hangisi seninle gelsin?</p>
    <div class="pick pick3">${A.cands.map((c,i)=>`<div class="pc ${i===A.pick?'on':''}" data-cand="${i}"><img src="${spImg(c.kind,c.coat)}" alt=""><b>${TR[c.trait].n}</b><small>${esc(c.breed)}<br>${TR[c.trait].d}</small></div>`).join('')}</div>
    <div class="foot"><button class="dark" data-ad="back">Geri</button><button data-ad="next">Devam</button></div>`;}
function toName(){A.step=2;const used=S.pets.map(p=>p.name);A.name=petNames(A.kind).find(n=>!used.includes(n))||petNames(A.kind)[0]||'Minik';renderAdopt();setTimeout(()=>{const i=document.getElementById('nameIn');if(i)i.select();},50);}
document.getElementById('adBody').onclick=e=>{
  const k=e.target.closest('[data-kind]');if(k){if(!k.dataset.kind){toast('Bu tür henüz kilitli');return;}A.kind=k.dataset.kind;A.cands=A.mode==='first'?firstCands(A.kind):exoCands(A.kind);A.pick=0;A.step=1;blip(880,.05);renderAdopt();return;}
  const sh=e.target.closest('[data-sh]');if(sh){const a=S.shelter[+sh.dataset.sh];if(!a)return;A.kind=a.kind;A.cands=[a];A.pick=0;A.shIdx=+sh.dataset.sh;blip(880,.05);toName();return;}
  const c=e.target.closest('[data-cand]');if(c){A.pick=+c.dataset.cand;blip(740,.04);renderAdopt();return;}
  const b=e.target.closest('[data-ad]');if(!b)return;const act=b.dataset.ad;
  if(act==='iap'){openIAP();return;}
  // free refresh on a timer: never coins or gems, because a random pet bought with currency would be a loot box
  if(act==='reroll'){if(S.pets.filter(home).length>=maxPets()){toast(`Evde yer kalmadı (${maxPets()} dost). Seviye atladıkça artar.`);return;}if(shFreeLeft()>0)return;S.shRefreshAt=S.gm;S.shelter=[];for(let i=0;i<shelterSize();i++)S.shelter.push(rollAnimal());blip(990,.05);renderAdopt();refresh();save();
    const best=S.shelter.reduce((m,a)=>a.rar>m.rar?a:m,S.shelter[0]);if(best.rar>=2)toast(`${RAR[best.rar].n} bir ${best.breed} geldi!`);return;}
  if(act==='back'){if(A.step===2&&A.mode==='shelter')A.step=0;else A.step--;renderAdopt();return;}
  if(act==='next'){toName();return;}
  if(act==='dice'){A.name=rnd(petNames(A.kind));renderAdopt();return;}
  if(act==='done'){const nm=(A.name||'').trim().slice(0,12);if(!nm){toast('Bir isim yaz');return;}const c=A.cands[A.pick];
    if(A.mode!=='first'&&S.pets.filter(home).length>=maxPets()){toast(`Evde yer kalmadı (${maxPets()} dost). Seviye atladıkça artar.`);return;}
    if(A.mode==='exotic'){if((S.gems||0)<SP[c.kind].gem){toast('Yeterli elmasın yok');return;}S.gems-=SP[c.kind].gem;}
    else if(A.mode==='shelter'){const pr=priceOf(c);if(S.coins<pr){toast('Yeterli altının yok');return;}S.coins-=pr;S.shelter.splice(A.shIdx,1);}
    const p=mkPet(c.kind,nm,c.trait,c.coat,c.breed,c.rar);S.pets.push(p);if(A.mode!=='first'||!S.c.adopt)S.c.adopt++;S.c.rareMax=Math.max(S.c.rareMax||0,c.rar||0);seeAlbum(c.kind,c.breed,true);S.sel=p.id;S.view='salon';const h=hab(p);
    if(isBox(h)){const bx=BOX[h];p.x=bx.x+bx.w/2;p.y=bx.y+bx.h-3;p.state='idle';}
    else if(h==='cage'){p.out=true;p.x=WINDOW.x;p.y=WINDOW.y;const [x,y]=perchPos(p);goAny(p,x,y,'home');S.winOpen=1.5;}
    else{p.x=EXIT.salon.front[0];p.y=EXIT.salon.front[1];goTo(p,86,104,null);S.doorOpen=1.6;S.doorRoom='salon';}
    const mode=A.mode;closeM('mAdopt');jingle([523,659,784,1046]);addXP(10);
    if(mode!=='first')say(SP[c.kind].ex?`Vay! Egzotik bir dost: ${nm}! ${SP[c.kind].d} Ona özel ilgi gösterelim.`:
      h==='tank'?`${nm} akvaryumuna yerleşti! Balıkların suyu çabuk kirlenir, Yıka dersen akvaryumu ben temizlerim.`:
      h==='cage'?`${nm} kafesine kondu! Mutluyken odada uçar ama pencereye dikkat!`:
      c.rar>=2?`Hoş geldin ${nm}! ${RAR[c.rar].n} bir ${c.breed}, herkes buna sahip değil!`:`Hoş geldin ${nm}! Biraz ${TR[c.trait].n.toLowerCase()} biri. Diğerleriyle anlaşabilecek mi, görelim.`);
    A=null;refresh();save();}
};

// ---- pet options: rename, or find a kind new home (rehome). Rehoming needs a second, explicit tap.
let PO=null;
function openPetOpts(p){PO={id:p.id,confirm:false};renderPetOpts();openM('mPet');}
function renderPetOpts(){const p=S.pets.find(q=>q.id===PO.id),box=document.querySelector('#mPet .box');if(!p){closeM('mPet');return;}
  const canRehome=p.state!=='lost';
  box.innerHTML=`<h2><span data-noi18n>${esc(p.name)}</span> <button data-close>Kapat</button></h2>
    <p style="font-size:15px">Yeni adı:</p><div class="namerow"><input id="poName" maxlength="12" value="${esc(p.name)}" autocomplete="off"><button class="c4" data-po="rename">Kaydet</button></div>
    <h3>Yeni bir yuva</h3>${PO.confirm?`<p style="font-size:14px;margin:4px 0">${esc(p.name)} Flix'in çiftlikteki arkadaşına gidecek. Orada kocaman bir bahçesi ve yeni arkadaşları olacak. Bu geri alınamaz. Emin misin?</p>
      <div class="foot"><button class="dark" data-po="no">Vazgeç</button><button class="c2" data-po="yes">Evet, yeni yuvasına gitsin</button></div>`:
      `<p class="note" style="margin:0 0 6px">Bir dostu artık bakamayacaksan, Flix ona sevgi dolu yeni bir yuva bulur.</p><div class="foot"><button class="dark" data-po="rehome" ${canRehome?'':'disabled'}>Yeni bir yuva bul</button></div>`}`;}
document.getElementById('mPet').addEventListener('click',e=>{const b=e.target.closest('[data-po]');if(!b||b.disabled||!PO)return;const p=S.pets.find(q=>q.id===PO.id);if(!p)return;const a=b.dataset.po;
  if(a==='rename'){const nm=(document.getElementById('poName').value||'').trim().slice(0,12);if(!nm){toast('Bir isim yaz');return;}if(nm!==p.name){p.name=nm;toast('Yeni adı kaydedildi');}closeM('mPet');refresh();save();return;}
  if(a==='rehome'){PO.confirm=true;renderPetOpts();return;}
  if(a==='no'){PO.confirm=false;renderPetOpts();return;}
  if(a==='yes'&&p.state!=='lost'){const nm=p.name;S.pets=S.pets.filter(q=>q!==p);delete S.bowls[p.id];F.jobs=F.jobs.filter(j=>j.pet!==p.id);if(F.job&&F.job.pet===p.id)endJob();
    if(S.sel===p.id){const n=S.pets.find(alive)||S.pets[0];S.sel=n?n.id:null;}closeM('mPet');
    say(`${nm} yeni yuvasına gitti. Flix'in arkadaşı ona çok iyi bakacak ve bize fotoğraflarını gönderecek!`,{urgent:true});jingle([523,659,784]);refresh();save();emptyHouse();}});

// ---- gem store: App Store purchases in the app (native-bridge.js), a marked demo on the web ----
// Product ids must match App Store Connect exactly (appstore/metadata.json). Prices always come from the store.
// Coin packs (c) mirror the gem packs; coins only ever buy exactly what you see (no random reward is sold for coins or gems).
const PRODUCTS={paty_coins_500:{c:500},paty_coins_1200:{c:1200,tag:'+%20'},paty_coins_3000:{c:3000},
  paty_gems_50:{g:50},paty_gems_120:{g:120,tag:'+%20'},paty_gems_300:{g:300},paty_noads:{noads:true}};
// The store hands every approved purchase here once (per transaction id); it is saved before the purchase is finished.
window.__flixGrant=(id,tx)=>{
  if(!S)return false;const p=PRODUCTS[id];if(!p)return;
  if(tx){S.txs=S.txs||[];if(S.txs.includes(tx))return;S.txs.push(tx);if(S.txs.length>300)S.txs.splice(0,S.txs.length-300);}
  if(p.g){S.gems=(S.gems||0)+p.g;jingle([784,988,1175,1568]);toast(`+${p.g} elmas`);haptic(40);}
  if(p.c){S.coins=(S.coins||0)+p.c;jingle([784,988,1175,1568]);toast(`+${p.c} altın`);haptic(40);}
  if(p.noads){if(!S.noAds)toast('Reklamsız aktif. Teşekkürler!');S.noAds=true;if(window.FlixAds)window.FlixAds.setAdsRemoved(true);}
  save();refresh();if(document.getElementById('mIap').classList.contains('open'))renderIAP();if(document.getElementById('mShop').classList.contains('open'))renderShop();if(A&&A.mode==='exotic')renderAdopt();
};
function priceLabel(id){if(!NATIVE)return 'Demo';const n=NAT();return (n&&n.price(id))||'…';}
// The purchase modal: coin packs, gem packs and No Ads. iapFocus ('coins' | 'gems') puts the section the player came for first.
let iapFocus='gems';
function iapRow(id){const k=PRODUCTS[id];const ic=k.noads?IC.tv:k.c?IC.coin:IC.gem;
  const nm=k.noads?'Reklamsız':k.c?k.c+' altın':k.g+' elmas';
  const d=k.noads?'Oyun aralarında çıkan reklamlar kalkar. Ödüllü reklamlar isteğe bağlı kalır. Tek seferlik.':k.c?'Mama, oyuncak, dekor, duvar kâğıdı, spa ve barınak dostları için':'Egzotik dostlar, özel duvar kâğıtları ve odalar için';
  return `<div class="item"><img src="${ic}" alt=""><div class="d"><b>${nm}</b>${k.tag?` <span class="rar" style="background:#ffcd75">${k.tag}</span>`:''}<br><small>${d}</small></div><button data-pack="${id}">${priceLabel(id)}</button></div>`;}
function renderIAP(){
  const ids=Object.keys(PRODUCTS),coins=ids.filter(id=>PRODUCTS[id].c),gems=ids.filter(id=>PRODUCTS[id].g);
  const secC=`<h3>Altın paketleri</h3><p style="font-size:14px;margin-bottom:6px">Altınla mama, oyuncak, dekor, duvar kâğıdı, spa ve barınaktaki dostlar alınır. Ne aldığını her zaman önceden görürsün. Altının: <b>${S.coins||0}</b></p>`+coins.map(iapRow).join('');
  const secG=`<h3>Elmas paketleri</h3><p style="font-size:14px;margin-bottom:6px">Elmaslar egzotik dostlar, özel duvar kâğıtları ve odaları hemen açmak için kullanılır. Seviye atlayınca ve görevlerden de elmas kazanırsın. Elmasın: <b>${S.gems||0}</b></p>`+gems.map(iapRow).join('');
  document.getElementById('iapBody').innerHTML=(iapFocus==='coins'?secC+secG:secG+secC)+
    (S.noAds?'<p class="note">Reklamsız paket aktif.</p>':'<h3>Reklamsız</h3>'+iapRow('paty_noads'))+
    '<p class="note">Rastgele ödül satılmaz: altın ve elmasla yalnızca seçtiğin şey doğrudan alınır.</p>'+
    (NATIVE?'<div class="setrow"><button class="dark" data-restore="1">Satın alımları geri yükle</button></div>':'<p class="note">Web sürümü: bu bir demo, gerçek ödeme alınmaz. Uygulamada ödeme App Store üzerinden yapılır.</p>');
}
function openIAP(focus){iapFocus=focus==='coins'?'coins':'gems';renderIAP();openM('mIap');} // no parental gate before purchases (owner decision); Apple's own purchase sheet asks for confirmation
window.addEventListener('flixprices',()=>{if(document.getElementById('mIap').classList.contains('open'))renderIAP();});
async function buyProduct(id,btn){
  if(!NATIVE){window.__flixGrant(id,'demo-'+Date.now());toast('Demo: gerçek ödeme alınmadı');return;}
  const n=NAT();if(!n){toast('Mağazaya ulaşılamadı');return;}
  btn.disabled=true;btn.textContent='...';
  let r=false;try{r=await n.buy(id);}catch(e){r=false;}
  if(r==='pending')toast('Satın alma onay bekliyor');
  else if(r==='unavailable')toast('Mağazaya ulaşılamadı. İnternet bağlantını kontrol et.');
  else if(r==='busy')toast('Önceki satın alma hâlâ sürüyor');
  else if(r===false)toast('Satın alma tamamlanmadı');
  renderIAP();
}
async function restorePurchases(btn){
  const n=NAT();if(!n){toast('Mağazaya ulaşılamadı');return;}
  if(btn){btn.disabled=true;btn.textContent='Geri yükleniyor...';}
  try{const ids=await n.restore();ids.forEach(id=>window.__flixGrant(id,null));toast(ids.length?'Satın alımlar geri yüklendi':'Geri yüklenecek satın alım bulunamadı');}
  catch(e){toast('Geri yükleme başarısız. İnternet bağlantını kontrol et.');}
  if(btn){btn.disabled=false;btn.textContent='Satın alımları geri yükle';}
}
document.getElementById('iapBody').onclick=e=>{const r=e.target.closest('[data-restore]');if(r){restorePurchases(r);return;}
  const b=e.target.closest('[data-pack]');if(!b||b.disabled)return;buyProduct(b.dataset.pack,b);};

// ---- search minigame
const park=document.getElementById('park'),pctx=park.getContext('2d');let srch=null;
const SPOTS=[[30,40],[80,40],[130,40],[30,74],[80,74],[130,74],[30,108],[80,108],[130,108]];
const SPOT_KIND=['bush','tree','box','bench','bush','trash','box','flowers','bush'];
// The search state lives on the pet (p.srch): closing the search ("Vazgeç") or the app keeps the hiding spot and the tries left.
function openSearch(p){if(p.state!=='lost'||p.searchCD>0)return;
  const resume=!!(p.srch&&p.srch.tries>0);if(!resume)p.srch={hide:Math.floor(Math.random()*9),tries:BAL.SEARCH_TRIES+(bondLv(p)>=3?1:0),checked:[]};
  srch={p,hide:p.srch.hide,checked:p.srch.checked,found:false,t:0,shakeT:0};
  document.getElementById('sTitle').textContent=`${ek(p.name,'ı')} ara`;
  document.getElementById('sHint').textContent=resume&&p.srch.checked.length?`Kaldığın yerden devam: ${p.srch.tries} hakkın var.`:`Mahallede bir yerde saklanıyor. ${p.srch.tries} hakkın var! Saklanma yerlerine dokun.`;openM('mSearch');}
function drawObj(c,k,x,y,sh){const Q=(a,b,w,h,col)=>{c.fillStyle=col;c.fillRect(Math.round(a+sh),b,w,h);};
  if(k==='bush'){Q(x-12,y-12,24,12,'#257179');Q(x-10,y-15,10,6,'#38b764');Q(x,y-16,10,7,'#38b764');Q(x-7,y-12,4,3,'#a7f070');Q(x+4,y-13,3,2,'#a7f070');}
  if(k==='tree'){Q(x-2,y-10,5,10,'#8b5a3c');Q(x-11,y-26,22,16,'#257179');Q(x-8,y-29,16,6,'#38b764');Q(x-4,y-24,4,3,'#a7f070');}
  if(k==='box'){Q(x-9,y-12,18,12,'#d9a066');Q(x-9,y-12,18,2,'#b5784a');Q(x-1,y-12,2,12,'#b5784a');}
  if(k==='bench'){Q(x-13,y-9,26,3,'#b13e53');Q(x-13,y-13,26,2,'#b13e53');Q(x-11,y-6,2,6,'#1a1c2c');Q(x+9,y-6,2,6,'#1a1c2c');}
  if(k==='trash'){Q(x-6,y-14,12,14,'#566c86');Q(x-7,y-15,14,2,'#333c57');Q(x-4,y-11,1,9,'#94b0c2');Q(x+2,y-11,1,9,'#94b0c2');}
  if(k==='flowers'){Q(x-12,y-5,24,5,'#8b5a3c');[[-9,'#b13e53'],[-3,'#ffcd75'],[3,'#f4f4f4'],[9,'#b13e53']].forEach(([dx,col])=>{Q(x+dx,y-9,1,4,'#38b764');Q(x+dx-1,y-11,3,3,col);});}}
function drawPark(){const c=pctx,Q=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h);};
  Q(0,0,160,120,'#38b764');for(let i=0;i<60;i++)Q((i*37)%160,(i*53)%120,1,2,'#a7f070');
  Q(0,54,160,6,'#d9a066');Q(0,88,160,6,'#d9a066');Q(52,0,6,120,'#d9a066');Q(102,0,6,120,'#d9a066');Q(0,0,160,10,'#41a6f6');Q(0,10,160,2,'#257179');
  SPOTS.forEach(([x,y],i)=>{const sh=srch&&srch.shakeI===i&&srch.shakeT>0?Math.sin(srch.t*60)*1.5:0;
    if(srch&&srch.found&&srch.hide===i){const p=srch.p,s=petSpr(p,'A'),k=Math.max(2,scOf(p));drawSpr(c,s.rows,s.map,x-s.rows[0].length*k/2,y-s.rows.length*k-12-Math.abs(Math.sin(srch.t*8)*3),false,k);drawSpr(c,SPR.heart,MAPS.icon,x+8,y-40,false);}
    const rustle=srch&&!srch.found&&srch.hide===i&&(Math.floor(srch.t*2)%7===0)?Math.sin(srch.t*50)*.6:0;
    drawObj(c,SPOT_KIND[i],x,y,sh+rustle);
    if(srch&&srch.checked.includes(i)){for(let k=0;k<7;k++){c.fillStyle='#b13e53';c.fillRect(x-3+k,y-9+k,1,1);c.fillRect(x+3-k,y-9+k,1,1);}}});}
park.addEventListener('pointerdown',ev=>{if(!srch||srch.found||!srch.p.srch||srch.p.srch.tries<=0)return;const P=srch.p,st=P.srch;
  const r=park.getBoundingClientRect(),x=(ev.clientX-r.left)/r.width*160,y=(ev.clientY-r.top)/r.height*120;
  let best=-1,bd=1e9;SPOTS.forEach(([sx,sy],i)=>{const d=Math.hypot(sx-x,sy-8-y);if(d<bd){bd=d;best=i;}});
  if(bd>26||st.checked.includes(best))return;const hint=document.getElementById('sHint');
  if(best===st.hide){srch.found=true;jingle([523,659,784,1046]);hint.textContent=`Buldun! ${P.name} seni görünce hemen yanına geldi!`;const p=P,mine=srch;
    setTimeout(()=>{if(srch===mine)closeM('mSearch');if(p.state!=='lost')return;comeHome(p,'found');
      S.view='salon';S.sel=p.id;addXP(15);bond(p,10);S.c.found++;
      say(`${p.name} eve döndü! Seni çok özlemiş. Hadi ona mama koyalım.`,{urgent:true});if(srch===mine)srch=null;refresh();save();},1700);return;}
  st.checked.push(best);st.tries--;srch.shakeI=best;srch.shakeT=.4;blip(200,.08);
  const r1=Math.floor(best/3),c1=best%3,r2=Math.floor(st.hide/3),c2=st.hide%3,d=Math.abs(r1-r2)+Math.abs(c1-c2);
  const msg=d===1?'Çok yakın! Yanındaki bir şey kıpırdadı...':d===2?'Ilık... biraz daha ileride olabilir.':'Soğuk. Burada iz yok.';
  if(st.tries<=0){hint.textContent=`${msg} Hakkın bitti. Merak etme, güvende! ${BAL.SEARCH_CD} dk sonra yine bakabiliriz.`;P.searchCD=BAL.SEARCH_CD;P.srch=null;const mine=srch;
    setTimeout(()=>{if(srch===mine){closeM('mSearch');srch=null;}refresh();},2400);}
  else hint.textContent=`${msg} (${st.tries} hak kaldı)`;save();});

// ---- Flix Topu minigame
const kc=document.getElementById('kick'),kx=kc.getContext('2d');let K=null;
// ---- games menu
// Mini-game coins share one daily budget (BAL.GAME_COIN_DAY), shown to the player. Records still count after the budget is used.
function gameCoins(n){const left=Math.max(0,BAL.GAME_COIN_DAY-(S.dayGameCoins||0)),c=Math.max(0,Math.min(n,left));S.dayGameCoins=(S.dayGameCoins||0)+c;return c;}
const gameCapText=()=>(S.dayGameCoins||0)>=BAL.GAME_COIN_DAY?'Bugünkü mini oyun altınının hepsini kazandın! Yarın yine kazanabilirsin; rekor için oynamaya devam.':`Günlük mini oyun altını: ${S.dayGameCoins||0}/${BAL.GAME_COIN_DAY}`;
function gameHint(id,t){const el=document.getElementById(id);el.innerHTML=`${esc(t)}<br><small>${esc(gameCapText())}</small>`;}
function renderGames(){
  const kI=url(SPR.kball,MAPS.kball,4,1),sI=url(["...y...","..yyy..","yyyyyyy",".yyyyy.",".y...y."],{y:'#ffcd75'},5,1);
  document.getElementById('gameList').innerHTML=
    `<div class="item"><img src="${kI}" alt=""><div class="d"><b>Flix Topu</b><br><small>Topu havada tut, sektirdikçe altın kazan. Rekorun: ${S.kickBest}</small></div><button data-game="kick">Oyna</button></div>`+
    `<div class="item${S.attic?'':' lockd'}"><img src="${sI}" alt=""><div class="d"><b>Yıldız Avı</b><br><small>${S.attic?`Çatıdan kayan yıldızları sepetle yakala. Gece 1,5 kat altın! Rekorun: ${S.starBest}`:S.level>=ROOMS.cati.lv?'Çatı katı gerekli: mağazadan alabilirsin.':'Çatı katında açılır.'}</small></div>
      <button data-game="star" ${S.attic?'':'disabled'}>${S.attic?'Oyna':`<img src="${IC.lock}" alt=""> ${S.level>=ROOMS.cati.lv?'Çatı katı':'Sv '+ROOMS.cati.lv}`}</button></div><p class="note">${esc(gameCapText())}</p>`;}
document.getElementById('bKick').onclick=()=>{if(!S.started)return;if(tutLocked()){toast('Önce Flix\'i dinle');return;}renderGames();openM('mGames');blip(700,.04);};
document.getElementById('gameList').onclick=e=>{const b=e.target.closest('[data-game]');if(!b||b.disabled)return;closeM('mGames');if(b.dataset.game==='kick')openKick();else openStar();};
function openKick(){
  K={st:'ready',score:0,b:{x:100,y:60,vx:0,vy:0},t:0,fx:[]};gameHint('kHint',`Topa dokunarak havada tut! Rekorun: ${S.kickBest}`);openM('mKick');}
function kickTick(dt){if(!K)return;K.t+=dt;const b=K.b;
  if(K.st==='play'){b.vy+=240*dt;b.x+=b.vx*dt;b.y+=b.vy*dt;if(b.x<6){b.x=6;b.vx=Math.abs(b.vx)*.8;}if(b.x>154){b.x=154;b.vx=-Math.abs(b.vx)*.8;}if(b.y<8){b.y=8;b.vy=Math.abs(b.vy)*.3;}
    if(b.y>100){K.st='over';S.c.kickTotal+=K.score;const coins=gameCoins(Math.min(BAL.KICK_ROUND_MAX,Math.floor(K.score*1.5)));S.coins+=coins;addXP(Math.min(15,Math.floor(K.score/2)));S.dayKick=Math.max(S.dayKick,K.score);
      const rec=K.score>S.kickBest;if(rec)S.kickBest=K.score;blip(160,.3,'triangle',.07);
      gameHint('kHint',`${K.score} sektirme! +${coins} altın.${rec?' YENİ REKOR!':''} Tekrar oynamak için dokun.`);refresh();save();}}
  for(let i=K.fx.length-1;i>=0;i--){K.fx[i].t-=dt;K.fx[i].y-=20*dt;if(K.fx[i].t<=0)K.fx.splice(i,1);}
  const c=kx,Q=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),w,h);};
  Q(0,0,160,120,'#41a6f6');Q(0,70,160,50,'#38b764');for(let i=0;i<40;i++)Q((i*37)%160,74+(i*23)%44,1,2,'#a7f070');
  Q(0,104,160,2,'#257179');Q(20,20,14,4,'#f4f4f4');Q(110,30,18,4,'#f4f4f4');
  drawSpr(c,K.st==='over'?SPR.flixT:(Math.floor(K.t*4)%2?SPR.flixA:SPR.flixB),MAPS.flix,8,62,false,2);
  c.fillStyle='rgba(26,28,44,.3)';c.fillRect(Math.round(b.x-6),106,12,2);
  drawSpr(c,SPR.kball,MAPS.kball,b.x-10,b.y-12,Math.floor(K.t*6)%2===0,3);
  K.fx.forEach(f=>{c.fillStyle='#ffcd75';c.font='bold 10px "Pixelify Sans",monospace';c.fillText(f.s,f.x,f.y);});
  c.fillStyle='#1a1c2c';c.font='bold 16px "Pixelify Sans",monospace';c.textAlign='center';c.fillText(String(K.score),80,20);c.textAlign='left';
  if(K.st==='ready'){c.fillStyle='rgba(26,28,44,.6)';c.fillRect(30,80,100,20);fitText(c,tr('Başlamak için dokun'),80,94,94,11);}
}
kc.addEventListener('pointerdown',ev=>{if(!K)return;const r=kc.getBoundingClientRect(),x=(ev.clientX-r.left)/r.width*160,y=(ev.clientY-r.top)/r.height*120;const b=K.b;
  if(K.st==='ready'){K.st='play';K.played=true;b.vy=-150;b.vx=(Math.random()-.5)*40;blip(660,.05);return;}
  if(K.st==='over'){K.st='ready';K.score=0;b.x=100;b.y=60;b.vx=0;b.vy=0;document.getElementById('kHint').textContent=`Rekorun: ${S.kickBest}`;return;}
  // a kick counts only on a falling ball, after a short cooldown; a tap on a rising ball or a miss locks kicks for a moment (mashing loses)
  const now=performance.now();
  if(now<(K.lock||0)||now-(K.lastHit||-1e9)<BAL.KICK_TAP_CD_MS||b.vy<BAL.KICK_RISE_VY||Math.hypot(b.x-x,b.y-y)>=22){K.lock=now+BAL.KICK_MISS_LOCK_MS;return;}
  K.lastHit=now;K.score++;b.vy=-Math.min(200,150+K.score*2);b.vx=clamp((b.x-x)*7+(Math.random()-.5)*30,-90,90);blip(500+Math.min(800,K.score*25),.05);K.fx.push({s:'+1',x:b.x,y:b.y-10,t:.6});});

// ---- Yıldız Avı (attic mini-game): Flix catches falling stars with a basket on the roof. 40 seconds.
const stc=document.getElementById('star'),stx=stc.getContext('2d');let ST=null;
const STAR_SPR=["..y..",".yyy.","yyyyy",".yyy.",".y.y."],GOLD_SPR=["...y...","..yyy..","yyyyyyy",".yyyyy.","..yyy..",".yy.yy."];
function openStar(){if(!S.attic)return;ST={st:'ready',t:0,left:40,score:0,x:80,tx:80,items:[],spawn:0,stun:0,fx:[],night:isNight()};
  document.getElementById('stHint').textContent=`Flix'i sürükle, yıldızları sepetle yakala! Gri taşlardan kaç. Rekorun: ${S.starBest}`;openM('mStar');}
function starTick(dt){if(!ST)return;ST.t+=dt;const c=stx,Q=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),w,h);};
  if(ST.st==='play'){ST.left-=dt;if(ST.stun>0)ST.stun-=dt;
    if(ST.stun<=0){const d=ST.tx-ST.x,sp=150*dt;ST.x+=Math.abs(d)<sp?d:Math.sign(d)*sp;}
    ST.spawn-=dt;if(ST.spawn<=0){const prog=1-ST.left/40;ST.spawn=.55-prog*.3;const r=Math.random(),gold=S.decor.includes('telescope')?.16:.08;
      ST.items.push({x:8+Math.random()*144,y:-6,vy:30+Math.random()*20+prog*30,k:r<gold?'gold':r<gold+.17+prog*.08?'rock':'star',w:Math.random()*6});}
    for(let i=ST.items.length-1;i>=0;i--){const it=ST.items[i];it.y+=it.vy*dt;it.x+=Math.sin(ST.t*2+it.w)*6*dt;
      if(it.y>88&&it.y<100&&Math.abs(it.x-ST.x)<11){ST.items.splice(i,1);
        if(it.k==='rock'){if(ST.stun<=0){ST.stun=1.1;blip(140,.2,'triangle',.06);haptic(40);}}
        else{const v=it.k==='gold'?5:1;ST.score+=v;ST.fx.push({s:'+'+v,x:it.x,y:it.y,t:.6});blip(it.k==='gold'?1318:880+Math.min(600,ST.score*8),.05);}continue;}
      if(it.y>124)ST.items.splice(i,1);}
    if(ST.left<=0){ST.st='over';const coins=gameCoins(Math.round(Math.min(BAL.STAR_ROUND_MAX,ST.score)*(ST.night?1.5:1)));S.coins+=coins;addXP(Math.min(18,Math.floor(ST.score/3)));
      S.dayStar+=ST.score;S.c.star+=ST.score;const rec=ST.score>S.starBest;if(rec)S.starBest=ST.score;jingle([784,988,1175]);
      gameHint('stHint',`${ST.score} yıldız! +${coins} altın.${rec?' YENİ REKOR!':''} Tekrar oynamak için dokun.`);refresh();save();}}
  for(let i=ST.fx.length-1;i>=0;i--){ST.fx[i].t-=dt;ST.fx[i].y-=20*dt;if(ST.fx[i].t<=0)ST.fx.splice(i,1);}
  // sky, moon, roof
  for(let y=0;y<120;y+=4)Q(0,y,160,4,y<40?'#1a1c2c':y<80?'#222a4e':'#29366f');
  for(let i=0;i<30;i++)Q((i*53)%160,(i*29)%80,1,1,Math.floor(ST.t*2+i)%5?'#94b0c2':'#f4f4f4');
  for(let yy=-6;yy<=6;yy++){const w=Math.round(Math.sqrt(36-yy*yy));Q(134-w,16+yy,w*2,1,'#fff2b0');const w2=Math.round(Math.sqrt(Math.max(0,25-(yy+1)*(yy+1))));if(w2)Q(137-w2,15+yy,w2*2,1,'#1a1c2c');}weather(ST.t,c,0,0,160,100);
  for(let y=100;y<120;y+=5){Q(0,y,160,5,y%10?'#8e2f42':'#b13e53');for(let x=(y%10?0:6);x<160;x+=12)Q(x,y,1,5,'#5d275d');}
  Q(18,70,10,30,'#5d275d');Q(16,68,14,3,'#3e1a3e');
  ST.items.forEach(it=>{if(it.k==='rock'){Q(it.x-3,it.y-3,6,6,'#566c86');Q(it.x-2,it.y-2,2,2,'#94b0c2');Q(it.x-1,it.y-9,2,6,'rgba(239,125,87,.6)');}
    else if(it.k==='gold'){drawSpr(c,GOLD_SPR,{y:Math.floor(ST.t*8)%2?'#ffcd75':'#fff2b0'},it.x-3.5,it.y-3,false);}
    else{drawSpr(c,STAR_SPR,{y:'#ffcd75'},it.x-2.5,it.y-2,false);Q(it.x,it.y-6,1,3,'rgba(255,205,117,.4)');}});
  const fx=Math.round(ST.x),dz=ST.stun>0,walk=ST.st==='play'&&Math.abs(ST.tx-ST.x)>1&&!dz;
  drawSpr(c,dz?SPR.flixT:walk?(Math.floor(ST.t*8)%2?SPR.flixB:SPR.flixA):SPR.flixA,MAPS.flix,fx-8,80,ST.tx<ST.x,1);
  Q(fx-9,90,18,2,'#8b5a3c');Q(fx-8,92,16,4,'#b5784a');Q(fx-8,93,16,1,'#8b5a3c');
  if(dz)for(let i=0;i<3;i++){const a=ST.t*6+i*2.1;Q(fx+Math.cos(a)*8,78+Math.sin(a)*3,2,2,'#ffcd75');}
  ST.fx.forEach(f=>{c.fillStyle='#ffcd75';c.font='bold 10px "Pixelify Sans",monospace';c.fillText(f.s,f.x,f.y);});
  c.fillStyle='#f4f4f4';c.font='bold 14px "Pixelify Sans",monospace';c.textAlign='center';c.fillText(String(ST.score),80,16);c.textAlign='left';
  Q(4,4,40,4,'#333c57');Q(4,4,Math.max(0,ST.left/40)*40,4,'#73eff7');
  if(ST.st==='ready'){c.fillStyle='rgba(26,28,44,.7)';c.fillRect(26,44,108,22);fitText(c,tr('Başlamak için dokun'),80,58,102,11);}
}
function starPos(ev){const r=stc.getBoundingClientRect();return (ev.clientX-r.left)/r.width*160;}
stc.addEventListener('pointerdown',ev=>{if(!ST)return;ev.preventDefault();
  if(ST.st==='ready'){ST.st='play';ST.played=true;blip(660,.05);}
  else if(ST.st==='over'){if(ST.left<-1.2||ST.t>0){Object.assign(ST,{st:'ready',left:40,score:0,items:[],spawn:0,stun:0,night:isNight()});document.getElementById('stHint').textContent=`Rekorun: ${S.starBest}`;}return;}
  ST.tx=clamp(starPos(ev),10,150);});
stc.addEventListener('pointermove',ev=>{if(!ST||ST.st!=='play')return;if(ev.pointerType==='mouse'&&!ev.buttons)return;ST.tx=clamp(starPos(ev),10,150);});

// ================= MINI GAMES: pet games (Mama Yağmuru, Saklambaç, Numara Zamanı) =================
// Three short one-thumb games played WITH a pet (the one selected in the panel): reflex (catch), attention/memory
// (hide & seek) and timing (tricks to a beat). They share the daily mini-game coin budget (gameCoins, BAL.GAME_COIN_DAY),
// give a little XP, and the pet that played gets happiness and bond (bond only for its first MG.BOND_ROUNDS rounds a day).
// Interstitial: exactly like Flix Topu / Yıldız Avı, maybeInterstitial() when the dialog is closed after a played round.
// Kids with slow reactions (~300 ms) can score: items fall slowly, hidden pets peek out after a while, the timing window
// is wide on the late side. Mashing loses: wrong taps cost a heart / break the combo and lock input for a moment.
const MG={ROUND_MAX:40,BOND_ROUNDS:3,ENERGY:4,HAPPY:6,MIN_ENERGY:12,
  TREAT_T:45,TREAT_SPD:80,HIDE_T:60,HIDE_LIVES:3,HIDE_LOCK:550,HIDE_PEEK:5,HIDE_TAP_CD:250,
  TRICK_T:45,TRICK_EARLY:.3,TRICK_LATE:.45,TRICK_PERFECT:.15,TRICK_LOCK:.35};
const MG_GAMES=[
  {id:'treat',n:'Mama Yağmuru',lv:3,d:'Dostun gökten yağan mamaları yakalasın. Sevmediği yiyeceklerden kaç!',cx:.7,xpd:4,bmax:3,bdiv:15,ck:'mgTreat',
    how:'Parmağını sağa sola kaydır, dostun mamaları yakalasın! Sevmediği yiyeceklerden kaç.'},
  {id:'hide',n:'Saklambaç',lv:7,d:'Dostların eşyaların arkasına saklanır. İyi izle, nerede olduklarını bul!',cx:1,xpd:3,bmax:3,bdiv:10,ck:'mgHide',
    how:'Dostun saklanırken iyi izle, sonra saklandığı eşyaya dokun!'},
  {id:'trick',n:'Numara Zamanı',lv:15,d:'Simge halkaya gelince aynı numaraya dokun. Dostun numara öğrenir!',cx:.6,xpd:4,bmax:5,bdiv:12,ck:'mgTrick',
    how:'Simge halkaya gelince aynı numaranın düğmesine dokun!'}];
function mgS(){let m=S.mg;if(!m||typeof m!=='object'||Array.isArray(m))m=S.mg={};
  m.best=Object.assign({treat:0,hide:0,trick:0},m.best&&typeof m.best==='object'?m.best:{});
  MG_GAMES.forEach(g=>{m.best[g.id]=Math.max(0,num(m.best[g.id],0));});
  if(m.day!==dayIdx()||!m.bond||typeof m.bond!=='object'){m.day=dayIdx();m.bond={};}return m;}
const mgOk=p=>!!p&&alive(p);
const mgTired=p=>p.energy<MG.MIN_ENERGY;
function mgPet(){const s=sel();if(mgOk(s))return s;return S.pets.find(mgOk)||null;}
// pixel helpers: shapes are written with fill letters only, the dark outline is added automatically
function mgOut(rows){const H=rows.length+2,W=rows[0].length+2,g=[...Array(H)].map(()=>Array(W).fill('.'));
  rows.forEach((r,y)=>[...r].forEach((ch,x)=>{if(ch!=='.')g[y+1][x+1]=ch;}));const o=g.map(r=>r.slice());
  for(let y=0;y<H;y++)for(let x=0;x<W;x++)if(g[y][x]==='.'&&[[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,-1],[1,-1],[-1,1]].some(([a,b])=>g[y+b]&&g[y+b][x+a]&&g[y+b][x+a]!=='.'))o[y][x]='k';
  return o.map(r=>r.join(''));}
const MGK='#1a1c2c';
const MG_FOOD={
  kib:{r:[".bb.","bddb","bddb",".bb."],m:{b:'#c08552',d:'#8b5a3c'}},
  fish:{r:["..bbb...",".bbbbb.b","bebbbbbb",".bbbbb.b","..bbb..."],m:{b:'#41a6f6',e:MGK}},
  bone:{r:["ww...ww",".wwwww.","ww...ww"],m:{w:'#f4f4f4'}},
  seed:{r:[".d.","dwd","dwd","dwd",".d."],m:{d:'#333c57',w:'#c2d3dd'}},
  carrot:{r:["g..g",".gg.","oooo","oooo",".oo.",".oo.","..o."],m:{g:'#38b764',o:'#ef7d57'}},
  nut:{r:["..c.","cccc","nnnn","nnnn",".nn."],m:{c:'#8b5a3c',n:'#d9a066'}},
  bug:{r:["a...a",".a.a.",".ggg.","ggggg",".ggg."],m:{a:'#333c57',g:'#a7f070'}},
  flake:{r:["yy..","yyy.",".yyy","..yy"],m:{y:'#ffcd75'}},
  leaf:{r:[".ll.","llll","lgll","llgl",".lg.","..g."],m:{l:'#a7f070',g:'#38b764'}},
  berry:{r:["..g.",".rr.","rrrr","rwrr",".rr."],m:{g:'#38b764',r:'#b13e53',w:'#f4f4f4'}},
  cucumber:{r:[".gdgdg.","gdgdgdg",".gdgdg."],m:{g:'#38b764',d:'#257179'}},
  lemon:{r:["..y..",".yyy.","yywyy","yyyyy",".yyy.","..y.."],m:{y:'#ffcd75',w:'#fff2b0'}},
  onion:{r:["..g..","..p..",".ppp.","pqpqp","pqpqp",".ppp."],m:{g:'#38b764',p:'#b55088',q:'#f29bb2'}},
  pepper:{r:["...gg","...g.","..rr.",".rrr.","rrr..","rr..."],m:{g:'#38b764',r:'#e22511'}},
  boot:{r:[".bb..",".bb..",".bb..",".bbb.","bbbbb","sssss"],m:{b:'#566c86',s:'#333c57'}}};
Object.values(MG_FOOD).forEach(f=>{f.r=mgOut(f.r);f.m=Object.assign({k:MGK},f.m);});
// what each species loves (2 points) and the food it does not like (avoid it)
const MG_LIKE={cat:['fish','cucumber'],dog:['bone','lemon'],hamster:['seed','onion'],fish:['flake','boot'],bird:['seed','lemon'],rabbit:['carrot','onion'],
  squirrel:['nut','lemon'],turtle:['leaf','pepper'],hedgehog:['bug','lemon'],fennec:['berry','onion'],tarantula:['bug','pepper'],snake:['bug','lemon'],
  shark:['fish','boot'],chameleon:['bug','pepper'],owl:['bug','lemon'],axolotl:['bug','boot'],redpanda:['leaf','onion']};
const MG_MARK={ok:mgOut(["......w",".....w.","w...w..",".w.w...","..w...."]),no:mgOut(["w...w",".w.w.","..w..",".w.w.","w...w"])};
const MG_HAND=mgOut([".w.....",".w.....",".w.....",".wwwww.","wwwwwww","wwwwwww",".wwwww."]);
const TRICKS=[
  {id:'sit',n:'Otur',c:'#41a6f6',f:523,r:["...w...","...w...","...w...",".wwwww.","..www..","...w...",".......","wwwwwww"]},
  {id:'jump',n:'Zıpla',c:'#a7f070',f:659,r:["...w...","..www..",".wwwww.","...w...","...w...","...w...",".......","wwwwwww"]},
  {id:'spin',n:'Dön',c:'#ffcd75',f:784,r:["..wwww...",".w....w..","w....www.","w.....w..","w........","w.......w",".w.....w.","..wwwww.."]},
  {id:'paw',n:'Pati ver',c:'#f29bb2',f:988,r:["..w.w..","..w.w..","w.....w","w.www.w","..www..",".wwwww.",".wwwww."]}];
TRICKS.forEach(k=>{k.r=mgOut(k.r);k.ic=url(k.r,{k:MGK,w:'#f4f4f4'},4);});
const MG_ICON={
  treat:url(mgOut(["...b.....",".......b.","..b......","......b..",".........","wwwwwwwww",".rrrrrrr.","..rrrrr.."]),{k:MGK,b:'#c08552',w:'#ffcd75',r:'#b13e53'},4),
  hide:url(mgOut(["..p...p..",".ppp.ppp.","ppppppppp","ccccccccc","cdddddddc","cdccdccdc","cdddddddc","ccccccccc"]),{k:MGK,p:'#c08552',c:'#d9a066',d:'#b5784a'},4),
  trick:url(mgOut(["....y....","...yyy...","yyyyyyyyy",".yyyyyyy.","..yyyyy..",".yy...yy.","........."]),{k:MGK,y:'#ffcd75'},4)};
// ---- dialog, canvas, styles
const mgModal=mkModal('mMini',20);
mgModal.querySelector('.box').innerHTML='<h2><span id="mgTitle">Mama Yağmuru</span> <button data-close>Kapat</button></h2><canvas id="mgc" width="160" height="120"></canvas><div class="mgbtns" id="mgBtns"></div><div class="hint" id="mgHint"></div>';
const mgCss=document.createElement('style');
mgCss.textContent='#mgc{width:100%;aspect-ratio:4/3;border:3px solid var(--ink);border-radius:4px;display:block;touch-action:none;cursor:pointer}'+
  '.mgbtns{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin-top:8px}.mgbtns:empty{display:none}'+
  '.mgbtns button{min-height:66px;font-size:13px;padding:4px 2px;line-height:1.1;overflow-wrap:anywhere;justify-content:center;touch-action:none;user-select:none;-webkit-user-select:none}'+
  '.mgbtns button img{width:30px;height:30px}.mgbtns button.demo{outline:4px solid var(--ink);outline-offset:2px}.mgbtns button.hit{transform:translateY(3px);box-shadow:0 1px 0 var(--ink)}'+
  '#gameList h3:first-child{margin-top:0}.mgpet .d b{font-size:15px}#mgHint .mgb img{width:14px;height:14px;vertical-align:-2px}';
document.head.appendChild(mgCss);
const mgc=document.getElementById('mgc'),mgx=mgc.getContext('2d'),mgBtns=document.getElementById('mgBtns'),mgHintEl=document.getElementById('mgHint');
mgx.imageSmoothingEnabled=false;
mgc.setAttribute('role','img');mgc.setAttribute('aria-describedby','mgHint');mgHintEl.setAttribute('aria-live','polite');
let MG_=null;
const MQ=(x,y,w,h,col)=>{mgx.fillStyle=col;mgx.fillRect(Math.round(x),Math.round(y),w,h);};
const mgRM=()=>!!(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches);
const mgRTL=()=>LANG==='ar';
// canvas text: translated, shrinks to fit, dark outline so it reads on any background
function mgText(t,x,y,maxW,size,col){const c=mgx,f=LANG==='ar'?'-apple-system,"SF Arabic","Geeza Pro","Noto Sans Arabic",sans-serif':'"Pixelify Sans",monospace';
  t=tr(t);c.save();c.textAlign='center';let s=size+(LANG==='ar'?2:0);do{c.font='bold '+s+'px '+f;if(c.measureText(t).width<=maxW)break;s-=.5;}while(s>6);
  c.fillStyle=MGK;[[-1,0],[1,0],[0,-1],[0,1]].forEach(([a,b])=>c.fillText(t,x+a,y+b));c.fillStyle=col||'#f4f4f4';c.fillText(t,x,y);c.restore();}
// pets are drawn from a cached 1x sprite canvas, so they can squash, stretch, flip and turn for tricks
const MGSC={};
function mgSprC(p,f){const coat=p.kind==='chameleon'?chamCoat(p):p.coat,key=p.kind+JSON.stringify(coat)+f;if(MGSC[key])return MGSC[key];
  const s=petSpr(p,f),cv=document.createElement('canvas');cv.width=s.rows[0].length;cv.height=s.rows.length;drawSpr(cv.getContext('2d'),s.rows,s.map,0,0,false,1);return MGSC[key]=cv;}
function mgK(p,hgt,maxW){const s=petSpr(p,'A');return Math.max(1,Math.min(Math.round(hgt/s.rows.length),Math.floor(maxW/s.rows[0].length)));}
function mgPetDraw(p,f,x,yb,flip,k,o){o=o||{};const cv=mgSprC(p,f),w=cv.width*k,h=cv.height*k;const c=mgx;
  c.save();c.translate(Math.round(x),Math.round(yb));if(o.rot)c.rotate(o.rot);c.scale((flip?-1:1)*(o.sx||1),o.sy||1);c.drawImage(cv,-w/2,-h,w,h);c.restore();return {w,h};}
function mgShadow(x,y,w){MQ(x-w/2+2,y,Math.max(2,w-4),2,'rgba(26,28,44,.3)');}
function mgFood(k,x,y,s){const f=MG_FOOD[k];drawSpr(mgx,f.r,f.m,x-f.r[0].length*s/2,y-f.r.length*s/2,false,s);}
function mgMark(ok,x,y,s){const r=MG_MARK[ok?'ok':'no'];drawSpr(mgx,r,{k:MGK,w:ok?'#a7f070':'#f29bb2'},x-r[0].length*s/2,y-r.length*s/2,false,s);}
function mgHand(x,y){drawSpr(mgx,MG_HAND,{k:MGK,w:'#f4f4f4'},x-3,y,false,1);}
function mgHearts(n,max){for(let i=0;i<max;i++)drawSpr(mgx,i<n?SPR.heart:SPR.broken,{r:i<n?'#e22511':'#94b0c2'},4+i*9,3,false,1);}
function mgTimeBar(k){MQ(119,3,37,6,MGK);MQ(120,4,35,4,'#333c57');MQ(120,4,Math.max(0,Math.min(1,k))*35,4,k<.2?'#ffcd75':'#73eff7');}
function mgScore(v){mgText(String(v),80,11,60,11,'#f4f4f4');}
function mgHud(m,k){MQ(0,0,160,12,'rgba(26,28,44,.55)');MQ(0,12,160,1,'rgba(26,28,44,.35)');mgScore(m.score);mgTimeBar(k);}
// end of a round, on the canvas too: the score, a record badge, and how to play again
function mgEndPanel(m){if(m.st!=='over')return;const a=Math.min(1,(m.t-m.endT)*3);mgx.globalAlpha=a;mgPanel(30,54);mgx.globalAlpha=1;
  drawSpr(mgx,SPR.heart,{r:'#e22511'},40,40,false,2);drawSpr(mgx,SPR.heart,{r:'#e22511'},106,40,false,2);mgText(String(m.score),80,52,60,20,'#ffcd75');
  if(m.res&&m.res.rec)mgText('YENİ REKOR!',80,66,120,9,'#a7f070');if(m.t-m.endT>1)mgText('Tekrar oynamak için dokun',80,78,124,8,'#f4f4f4');}
function mgPanel(y,h){MQ(14,y,132,h,'rgba(26,28,44,.78)');MQ(14,y,132,1,'#f4f4f4');MQ(14,y+h-1,132,1,'#f4f4f4');}

// ---- 1. Mama Yağmuru: a cloud rains food, the pet runs left/right under the finger and catches it (reflex)
const MG_H={};
MG_H.treat={
  init(m){const L=MG_LIKE[m.p.kind]||MG_LIKE.cat;Object.assign(m,{left:MG.TREAT_T,x:80,tx:80,dir:1,items:[],spawn:.4,stun:0,combo:0,fav:L[0],bad:L[1],
    water:hab(m.p)==='tank',k:mgK(m.p,28,44),cloud:80,demoT:0});},
  down(m,x){m.tx=clamp(x,12,148);},move(m,x){m.tx=clamp(x,12,148);},
  key(m,d){m.tx=clamp(m.x+d*28,12,148);},
  tick(m,dt){const play=m.st==='play',prog=play?1-m.left/MG.TREAT_T:0;
    m.cloud=80+Math.sin(m.t*(play?.8+prog*.6:.6))*52;
    if(play){m.left-=dt;if(m.stun>0)m.stun-=dt;}
    if(m.st==='ready'){const it=m.items.filter(i=>i.k!==m.bad).sort((a,b)=>b.y-a.y)[0];m.tx=it?it.x:80+Math.sin(m.t)*30;}
    if(m.stun<=0&&m.st!=='over'){const d=m.tx-m.x,sp=MG.TREAT_SPD*dt;if(Math.abs(d)>.6)m.dir=d>0?1:-1;m.x+=Math.abs(d)<sp?d:Math.sign(d)*sp;m.moving=Math.abs(d)>.6;}else m.moving=false;
    m.spawn-=dt;
    if(m.spawn<=0&&(play?m.left>1.6:m.st==='ready')){
      if(play){m.spawn=1.0-prog*.55;const r=Math.random(),k=r<.03?'heart':r<.18+prog*.17?m.bad:r<.5?m.fav:'kib';
        m.items.push({x:clamp(m.cloud+(Math.random()-.5)*36,10,150),y:32,vy:26+prog*40+Math.random()*8,k});}
      else{m.spawn=1.6;m.items.push({x:clamp(m.cloud,12,148),y:32,vy:24,k:Math.random()<.3?m.bad:'kib'});}}
    const h=this.dims(m),top=104-h.h;
    for(let i=m.items.length-1;i>=0;i--){const it=m.items[i];it.y+=it.vy*dt;
      if(m.st!=='over'&&it.y>=top-2&&it.y<=top+10&&Math.abs(it.x-m.x)<h.w/2+3){m.items.splice(i,1);
        if(!play)continue;
        if(it.k===m.bad){if(m.stun<=0){m.stun=1;m.combo=0;blip(150,.18,'triangle',.06);haptic(40);m.fx.push({mark:'no',x:it.x,y:top-6,t:.8});}continue;}
        const v=(it.k==='heart'?3:it.k==='kib'?1:2)+(m.combo>=10?1:0);m.combo++;m.score+=v;m.units++;
        if(it.k==='heart')jingle([988,1318]);else blip(700+Math.min(700,m.combo*30),.05);
        m.fx.push({s:'+'+v,x:it.x,y:top-4,t:.6});continue;}
      if(it.y>124){if(play&&it.k!==m.bad&&it.k!=='heart')m.combo=0;m.items.splice(i,1);}}
    if(play&&m.left<=0)mgEnd(m);},
  dims(m){const cv=mgSprC(m.p,'A');return {w:cv.width*m.k,h:cv.height*m.k};},
  draw(m){const w=m.water,t=m.t,rm=mgRM();
    if(w){for(let y=0;y<120;y+=6)MQ(0,y,160,6,y<30?'#41a6f6':y<60?'#3b5dc9':y<90?'#29366f':'#262b5a');
      if(!rm)for(let i=0;i<4;i++){const x=(i*47+t*6)%190-20;mgx.fillStyle='rgba(115,239,247,.10)';mgx.beginPath();mgx.moveTo(x,0);mgx.lineTo(x+12,0);mgx.lineTo(x+40,104);mgx.lineTo(x+24,104);mgx.fill();}
      for(let i=0;i<10;i++){const bx=(i*37)%160,by=110-((t*(14+i%4*4)+i*23)%110);MQ(bx+Math.sin(t*2+i)*2,by,2,2,'#73eff7');}
      MQ(0,104,160,16,'#d9a066');for(let i=0;i<30;i++)MQ((i*29)%160,106+(i*11)%12,2,1,'#ffcd75');
      [[12,0],[148,1],[118,2]].forEach(([sx,j])=>{for(let y=0;y<22;y+=3)MQ(sx+Math.round(Math.sin(t*2+y*.4+j)*(rm?0:2)),104-y-3,3,3,j===1?'#257179':'#38b764');});
      // the feeder boat on the surface
      const cx=Math.round(m.cloud);MQ(0,22,160,2,'#73eff7');MQ(cx-13,17,26,6,MGK);MQ(cx-12,18,24,4,'#b13e53');MQ(cx-10,22,20,3,'#5d275d');MQ(cx-1,7,2,11,'#8b5a3c');MQ(cx+1,8,8,7,MGK);MQ(cx+1,9,7,5,'#f4f4f4');}
    else{for(let y=0;y<104;y+=8)MQ(0,y,160,8,y<24?'#41a6f6':y<56?'#5fb8f8':'#73eff7');
      MQ(0,78,160,26,'#a7f070');for(let x=0;x<160;x+=40){mgx.fillStyle='#38b764';mgx.beginPath();mgx.arc(x+20,84,26,Math.PI,0);mgx.fill();}
      for(let x=4;x<160;x+=14){MQ(x,86,4,18,'#f4f4f4');MQ(x+1,84,2,2,'#f4f4f4');}MQ(0,92,160,2,'#c2d3dd');
      MQ(0,104,160,16,'#38b764');for(let i=0;i<40;i++)MQ((i*37)%160,106+(i*23)%12,1,2,'#a7f070');MQ(0,104,160,1,'#257179');
      // the smiling food cloud
      const cx=Math.round(m.cloud),cy=24;mgx.fillStyle=MGK;[[0,0,10],[-10,3,8],[10,3,8],[-17,6,5],[17,6,5]].forEach(([a,b,r])=>{mgx.beginPath();mgx.arc(cx+a,cy+b,r+1,0,7);mgx.fill();});
      mgx.fillStyle='#f4f4f4';[[0,0,10],[-10,3,8],[10,3,8],[-17,6,5],[17,6,5]].forEach(([a,b,r])=>{mgx.beginPath();mgx.arc(cx+a,cy+b,r,0,7);mgx.fill();});
      MQ(cx-20,cy,40,2,'#c2d3dd');MQ(cx-5,cy-6,2,2,MGK);MQ(cx+3,cy-6,2,2,MGK);MQ(cx-3,cy-2,6,1,MGK);MQ(cx-4,cy-3,1,1,MGK);MQ(cx+3,cy-3,1,1,MGK);MQ(cx-8,cy-4,2,1,'#f29bb2');MQ(cx+6,cy-4,2,1,'#f29bb2');}
    m.items.forEach(it=>{if(it.k==='heart')drawSpr(mgx,SPR.heart,{r:'#e22511'},it.x-3.5,it.y-3,false,2);else mgFood(it.k,it.x,it.y,2);});
    const dz=m.stun>0,f=m.moving&&!dz?(Math.floor(t*8)%2?'B':'A'):'A',sx=dz&&!rm?Math.sin(t*40)*1.5:0,hop=m.st==='over'&&!rm?-Math.abs(Math.sin(t*6))*5:0,yb=(w?102+Math.round(Math.sin(t*3)):104)+hop;
    const d=mgPetDraw(m.p,f,m.x+sx,yb,m.dir<0,m.k);if(!w)mgShadow(m.x,104,d.w);
    if(dz)for(let i=0;i<3;i++){const a=t*5+i*2.1;MQ(m.x+Math.cos(a)*10,yb-d.h-4+Math.sin(a)*2,2,2,'#a7f070');}
    m.fx.forEach(q=>{if(q.mark)mgMark(false,q.x,q.y,1);else mgText(q.s,q.x,q.y,30,9,'#ffcd75');});
    if(m.st==='ready'){mgPanel(38,42);mgFood('kib',38,51,2);mgFood(m.fav,58,51,2);mgMark(true,76,51,1);mgFood(m.bad,104,51,2);mgMark(false,122,51,1);
      mgText('Başlamak için dokun',80,73,124,11,'#ffcd75');mgHand(m.x-1,108);}
    else{mgHud(m,m.left/MG.TREAT_T);if(m.combo>=10)mgText('×2',14,11,24,10,'#ffcd75');mgEndPanel(m);}}
};

// ---- 2. Saklambaç: pets hide behind things in the room; watch (they may swap places), then tap where they are (attention)
const MG_SLOT=[[30,64],[80,64],[130,64],[30,106],[80,106],[130,106]];
const MG_SPOTSETS={3:[3,4,5],4:[1,3,4,5],5:[0,2,3,4,5],6:[0,1,2,3,4,5]};
const MG_OBJ=['sofa','plant','box','chair','basket','chest'];
function mgObj(type,x,y,shake){x=Math.round(x+shake);y=Math.round(y);const Q=MQ;
  if(type==='sofa'){Q(x-17,y-24,34,13,MGK);Q(x-16,y-23,32,11,'#b13e53');Q(x-12,y-21,11,8,'#c75468');Q(x+1,y-21,11,8,'#c75468');Q(x-18,y-14,36,12,MGK);Q(x-17,y-13,34,10,'#8e2f42');
    Q(x-18,y-17,6,15,MGK);Q(x-17,y-16,4,13,'#b13e53');Q(x+12,y-17,6,15,MGK);Q(x+13,y-16,4,13,'#b13e53');Q(x-15,y-2,3,2,MGK);Q(x+12,y-2,3,2,MGK);}
  else if(type==='plant'){Q(x-9,y-11,18,11,MGK);Q(x-8,y-10,16,9,'#c0532d');Q(x-8,y-10,16,2,'#ef7d57');
    mgx.fillStyle=MGK;[[0,-22,9],[-8,-18,7],[8,-18,7],[-4,-27,6],[5,-27,6]].forEach(([a,b,r])=>{mgx.beginPath();mgx.arc(x+a,y+b,r+1,0,7);mgx.fill();});
    mgx.fillStyle='#38b764';[[0,-22,9],[-8,-18,7],[8,-18,7],[-4,-27,6],[5,-27,6]].forEach(([a,b,r])=>{mgx.beginPath();mgx.arc(x+a,y+b,r,0,7);mgx.fill();});
    [[-6,-22],[3,-26],[6,-17],[-2,-16],[-9,-15]].forEach(([a,b])=>Q(x+a,y+b,2,2,'#a7f070'));}
  else if(type==='box'){Q(x-15,y-24,30,24,MGK);Q(x-14,y-23,28,22,'#d9a066');Q(x-14,y-23,28,4,'#b5784a');Q(x-1,y-23,2,22,'#b5784a');Q(x-18,y-27,8,5,MGK);Q(x-17,y-26,6,3,'#d9a066');Q(x+10,y-27,8,5,MGK);Q(x+11,y-26,6,3,'#d9a066');
    Q(x-11,y-14,6,1,'#8b5a3c');Q(x-11,y-12,4,1,'#8b5a3c');}
  else if(type==='chair'){Q(x-14,y-28,28,18,MGK);Q(x-13,y-27,26,16,'#3b5dc9');Q(x-10,y-25,20,12,'#41a6f6');Q(x-17,y-16,34,13,MGK);Q(x-16,y-15,32,11,'#29366f');Q(x-12,y-15,24,4,'#3b5dc9');
    Q(x-17,y-20,6,17,MGK);Q(x-16,y-19,4,15,'#3b5dc9');Q(x+11,y-20,6,17,MGK);Q(x+12,y-19,4,15,'#3b5dc9');Q(x-14,y-3,2,3,MGK);Q(x+12,y-3,2,3,MGK);}
  else if(type==='basket'){Q(x-12,y-30,10,8,MGK);Q(x-11,y-29,8,7,'#f29bb2');Q(x+2,y-28,9,6,MGK);Q(x+3,y-27,7,5,'#73eff7');
    Q(x-15,y-23,30,23,MGK);Q(x-14,y-22,28,21,'#ffcd75');for(let yy=y-20;yy<y-2;yy+=4)for(let xx=x-13+((yy/4|0)%2)*3;xx<x+13;xx+=6)Q(xx,yy,3,2,'#d9a066');Q(x-16,y-24,32,3,MGK);Q(x-15,y-23,30,1,'#d9a066');}
  else{Q(x-16,y-22,32,22,MGK);Q(x-15,y-21,30,20,'#8b5a3c');Q(x-15,y-21,30,6,'#a5694a');Q(x-16,y-16,32,1,MGK);Q(x-2,y-17,4,4,'#ffcd75');Q(x-1,y-16,2,2,'#8b5a3c');
    [[-11,-9],[8,-7]].forEach(([a,b])=>{Q(x+a,y+b,3,1,'#ffcd75');Q(x+a+1,y+b-1,1,3,'#ffcd75');});}}
MG_H.hide={
  init(m){const others=S.pets.filter(q=>mgOk(q)&&q.id!==m.p.id);
    Object.assign(m,{left:MG.HIDE_T,lives:MG.HIDE_LIVES,round:0,pets:[m.p].concat(others.sort(()=>Math.random()-.5)).slice(0,3),spots:[],ph:'idle',phT:0,seekT:0,miss:0,mash:0,
      });m.ks=m.pets.map(q=>mgK(q,22,30));this.newRound(m,true);},
  newRound(m,demo){m.round++;const r=demo?1:m.round,nS=r<=1?3:r<=3?4:r<=4?5:6,nH=Math.min(m.pets.length,r<=3?1:r<=5?2:3),swaps=r<=2?0:r<=4?1:Math.min(5,r-3);
    const types=MG_OBJ.slice().sort(()=>Math.random()-.5);
    m.spots=MG_SPOTSETS[nS].map((si,i)=>({x:MG_SLOT[si][0],y:MG_SLOT[si][1],type:types[i],pet:-1,found:false,shake:0}));
    const order=m.spots.map((_,i)=>i).sort(()=>Math.random()-.5);for(let i=0;i<nH;i++)m.spots[order[i]].pet=i;
    m.swaps=[];for(let i=0;i<swaps;i++){let a=Math.floor(Math.random()*nS),b=Math.floor(Math.random()*(nS-1));if(b>=a)b++;m.swaps.push([a,b]);}
    m.swapDur=Math.max(.55,.85-r*.04);m.ph='show';m.phT=r<=1?2.2:1.5;m.seekT=0;m.miss=0;m.need=nH;},
  start(m){m.round=0;m.score=0;this.newRound(m);},
  down(m,x,y){const now=performance.now();
    if(m.ph!=='seek'){m.mash++;if(m.mash>=2)m.watch=1.2;return;}
    if(now<(m.lockT||0)||now-(m.lastTap||-1e9)<MG.HIDE_TAP_CD)return;m.lastTap=now;
    const s=m.spots.find(q=>x>=q.x-19&&x<=q.x+19&&y>=q.y-32&&y<=q.y+4);if(!s)return;
    if(s.pet>=0&&!s.found){s.found=true;s.pop=0;m.score++;m.units++;m.seekT=0;const q=m.pets[s.pet];jingle([659,880]);m.fx.push({s:'+1',x:s.x,y:s.y-34,t:.7});
      if(m.spots.filter(z=>z.pet>=0&&!z.found).length===0){if(!m.miss){m.score++;m.fx.push({s:'+1',x:80,y:40,t:.9});}m.ph='done';m.phT=1.1;}return;}
    if(s.found)return;
    s.shake=.45;m.lives--;m.miss++;m.lockT=now+MG.HIDE_LOCK;blip(150,.15,'triangle',.06);haptic(30);m.fx.push({mark:'no',x:s.x,y:s.y-34,t:.7});
    if(m.lives<=0)mgEnd(m);},
  tick(m,dt){if(m.watch>0)m.watch-=dt;m.spots.forEach(s=>{if(s.shake>0)s.shake-=dt;if(s.found)s.pop+=dt;});
    if(m.st==='over')return;
    if(m.st==='ready'){m.phT-=dt;if(m.phT<=0){if(m.ph==='show'){m.ph='hide';m.phT=.6;}else if(m.ph==='hide'){m.ph='seek';m.phT=2.6;}else{m.spots.forEach(s=>{s.found=false;});m.ph='show';m.phT=1.6;}}return;}
    m.phT-=dt;if(m.ph!=='done'){m.left-=dt;if(m.left<=0){mgEnd(m);return;}}
    if(m.ph==='show'&&m.phT<=0){m.ph='hide';m.phT=.6;blip(440,.04);}
    else if(m.ph==='hide'&&m.phT<=0){if(m.swaps.length){m.ph='swap';m.si=0;m.phT=m.swapDur;}else{m.ph='seek';}}
    else if(m.ph==='swap'&&m.phT<=0){const [a,b]=m.swaps[m.si],A=m.spots[a],B=m.spots[b];[A.x,B.x]=[B.x,A.x];[A.y,B.y]=[B.y,A.y];blip(520,.03);
      m.si++;if(m.si>=m.swaps.length){m.ph='seek';}else m.phT=m.swapDur;}
    else if(m.ph==='seek')m.seekT+=dt;
    else if(m.ph==='done'&&m.phT<=0)this.newRound(m);},
  // where a spot is drawn now (during a swap the two things travel on arcs, one above, one below)
  pos(m,i){const s=m.spots[i];if(m.ph!=='swap')return [s.x,s.y,0];const [a,b]=m.swaps[m.si];if(i!==a&&i!==b)return [s.x,s.y,0];
    const o=m.spots[i===a?b:a],k=1-Math.max(0,m.phT)/m.swapDur,e=k<.5?2*k*k:1-Math.pow(-2*k+2,2)/2,arc=Math.sin(k*Math.PI)*(i===a?-10:10);
    return [s.x+(o.x-s.x)*e,s.y+(o.y-s.y)*e+arc,i===a?-1:1];},
  draw(m){const t=m.t,rm=mgRM(),w=typeof wallOf==='function'?wallOf('salon'):null;
    if(w){drawWallPat(MQ,w,0,0,160,40);drawFloorPat(MQ,w,0,40,160,80,9);}else{MQ(0,0,160,40,'#ffe9d6');MQ(0,40,160,80,'#c08552');}
    MQ(0,38,160,3,'#5d275d');MQ(0,41,160,1,'rgba(26,28,44,.25)');
    const order=m.spots.map((s,i)=>i).sort((a,b)=>this.pos(m,a)[1]-this.pos(m,b)[1]||this.pos(m,a)[2]-this.pos(m,b)[2]);
    order.forEach(i=>{const s=m.spots[i],[x,y]=this.pos(m,i),sh=s.shake>0&&!rm?Math.sin(t*50)*2:0,q=s.pet>=0?m.pets[s.pet]:null,k=q?m.ks[s.pet]:2;
      MQ(x-15,y-1,30,3,'rgba(26,28,44,.25)');
      // a pet pops up from behind its hiding place (show), ducks down (hide), peeks out after a while (seek), jumps up when found
      if(q){const up=-22;let yb=null,xo=0,f='A';
        if(s.found){yb=y+up-(rm?0:Math.abs(Math.sin((s.pop||0)*7))*4*((s.pop||0)<1.4?1:0));}
        else if(m.ph==='show')yb=y+up-(rm?0:Math.abs(Math.sin(t*6+i))*2);
        else if(m.ph==='hide'){const e=Math.min(1,1-Math.max(0,m.phT)/.6);yb=y+up*(1-e);}
        else if(m.ph==='seek'&&(m.seekT>MG.HIDE_PEEK||(m.st==='ready'&&m.phT<1.6))){xo=13+(rm?0:Math.round(Math.sin(t*9)*1.5));yb=y-3;}
        if(yb!=null)mgPetDraw(q,f,x+xo,yb,i%2===1,k);}
      mgObj(s.type,x,y,sh);
      if(q&&s.found&&s.pop<.8)drawSpr(mgx,SPR.heart,{r:'#e22511'},x-3,y-50-s.pop*12,false,1);});
    if(m.st==='ready'&&m.ph==='seek'){const s=m.spots.find(z=>z.pet>=0);if(s)mgHand(s.x,s.y-10+(rm?0:Math.round(Math.sin(t*6)*2)));}
    m.fx.forEach(q=>{if(q.mark)mgMark(false,q.x,q.y,1);else mgText(q.s,q.x,q.y,30,10,'#ffcd75');});
    if(m.st==='ready'){mgPanel(2,22);mgText('Başlamak için dokun',80,17,124,11,'#ffcd75');return;}
    mgHud(m,m.left/MG.HIDE_T);mgHearts(m.lives,MG.HIDE_LIVES);if(m.st==='over'){mgEndPanel(m);return;}
    MQ(0,110,160,10,'rgba(26,28,44,.45)');
    if(m.ph==='show'||m.ph==='hide'||m.ph==='swap')mgText(m.watch>0?'Önce izle!':'İyi izle!',80,118,120,9,'#ffcd75');
    else if(m.ph==='seek')mgText(m.need>1?'Dostları bul!':'Dostunu bul!',80,118,120,9,'#f4f4f4');
    else if(m.ph==='done')mgText('Buldun!',80,118,120,9,'#a7f070');}
};

// ---- 3. Numara Zamanı: trick cues glide toward the pet; tap the same trick when a cue reaches the ring (timing)
MG_H.trick={
  init(m){Object.assign(m,{left:MG.TRICK_T,cues:[],combo:0,anim:null,fb:null,lockT:-1,k:mgK(m.p,30,46),demo:{q:null,next:.6}});},
  start(m){m.cues=[];m.combo=0;m.t0=m.t;m.nextHit=m.t+2.4;m.lastK=-1;m.same=0;m.anim=null;m.fb=null;},
  RX:64,RY:56,SX:174,
  xOf(m,q){const k=(q.hit-m.t)/(q.hit-q.spawn);return this.RX+k*(this.SX-this.RX);},
  press(m,i){if(m.st==='ready'){mgStart();return;}if(m.st!=='play')return;const now=m.t;
    if(now<m.lockT){return;}
    let best=null;for(const q of m.cues){if(q.done)continue;const d=now-q.hit;if(d>=-MG.TRICK_EARLY&&d<=MG.TRICK_LATE){best=q;break;}if(-d>MG.TRICK_EARLY)break;}
    if(!best){m.combo=0;m.lockT=now+MG.TRICK_LOCK;m.fb={s:'Erken!',t:.6,c:'#f29bb2'};m.anim={k:'no',t:0};blip(200,.08,'triangle',.05);return;}
    best.done=true;
    if(best.k!==i){best.res='x';m.combo=0;m.lockT=now+MG.TRICK_LOCK;m.fb={s:'Başka numara!',t:.7,c:'#f29bb2'};m.anim={k:'no',t:0};blip(200,.08,'triangle',.05);haptic(20);return;}
    const perfect=Math.abs(now-best.hit)<=MG.TRICK_PERFECT;m.combo++;const v=(perfect?2:1)+(m.combo%5===0?1:0);m.score+=v;m.units++;best.res='ok';
    m.fb={s:perfect?'Harika!':'İyi!',t:.6,c:perfect?'#ffcd75':'#a7f070'};m.anim={k:TRICKS[i].id,t:0};blip(TRICKS[i].f,.09);if(m.combo%5===0)jingle([784,988,1175]);
    m.fx.push({s:'+'+v,x:this.RX,y:this.RY-14,t:.6});},
  tick(m,dt){if(m.anim){m.anim.t+=dt;if(m.anim.t>.6)m.anim=null;}if(m.fb){m.fb.t-=dt;if(m.fb.t<=0)m.fb=null;}
    if(m.st==='ready'){const d=m.demo;d.next-=dt;if(!d.q&&d.next<=0){d.q={spawn:m.t,hit:m.t+2,k:(d.n=(d.n||0)+1)%2,done:false};}
      if(d.q&&m.t>=d.q.hit){m.anim={k:TRICKS[d.q.k].id,t:0};mgBtnFlash(d.q.k,'demo',450);d.q=null;d.next=.9;}return;}
    if(m.st!=='play')return;
    const el=m.t-m.t0,prog=Math.min(1,el/MG.TRICK_T),travel=2.6-prog*.5,iv=1.7-prog*.7,nk=el<12?2:el<26?3:4;
    while(m.nextHit-travel<=m.t&&m.nextHit<=m.t0+MG.TRICK_T-.2){let k=Math.floor(Math.random()*nk);if(k===m.lastK&&++m.same>=2){k=(k+1)%nk;m.same=0;}else if(k!==m.lastK)m.same=0;m.lastK=k;
      m.cues.push({spawn:m.nextHit-travel,hit:m.nextHit,k,done:false});m.nextHit+=iv*(.85+Math.random()*.3);}
    m.cues.forEach(q=>{if(!q.done&&m.t-q.hit>MG.TRICK_LATE){q.done=true;q.res='miss';m.combo=0;m.fb={s:'Kaçtı',t:.6,c:'#94b0c2'};}});
    m.cues=m.cues.filter(q=>m.t-q.hit<1.2);
    m.left=Math.max(0,MG.TRICK_T-el);
    if(el>=MG.TRICK_T+.6&&!m.cues.some(q=>!q.done))mgEnd(m);},
  draw(m){const t=m.t,rm=mgRM(),X=x=>mgRTL()?160-x:x;
    // stage: curtains, lights, wooden floor
    MQ(0,0,160,120,'#5d275d');for(let x=0;x<160;x+=10){MQ(x,0,5,86,'#b13e53');MQ(x+5,0,2,86,'#8e2f42');}
    for(let x=0;x<160;x+=16){MQ(x,0,16,6,'#ffcd75');MQ(x+6,6,4,3,'#ffcd75');}MQ(0,9,160,1,'#d9a066');
    MQ(0,86,160,34,'#b5784a');for(let y=90;y<120;y+=6)MQ(0,y,160,1,'#8b5a3c');MQ(0,86,160,2,'#5a3a26');
    mgx.fillStyle='rgba(255,242,176,.16)';mgx.beginPath();mgx.moveTo(X(30),0);mgx.lineTo(X(42),0);mgx.lineTo(X(62),104);mgx.lineTo(X(6),104);mgx.fill();
    // track and ring
    const RX=X(this.RX),RY=this.RY;MQ(Math.min(RX,X(160)),RY-1,Math.abs(X(160)-RX),3,'rgba(26,28,44,.45)');
    for(let i=0;i<3;i++){const p=((t*.6+i/3)%1);MQ(X(this.RX+12+p*90),RY,3,1,'rgba(244,244,244,.5)');}
    const pulse=m.cues.some(q=>!q.done&&Math.abs(q.hit-t)<.18)&&!rm;
    mgx.strokeStyle=MGK;mgx.lineWidth=4;mgx.beginPath();mgx.arc(RX,RY,13,0,7);mgx.stroke();mgx.strokeStyle=pulse?'#fff2b0':'#f4f4f4';mgx.lineWidth=2;mgx.beginPath();mgx.arc(RX,RY,13,0,7);mgx.stroke();
    // cues (the next one is drawn last, on top)
    const list=m.st==='ready'?(m.demo.q?[m.demo.q]:[]):m.cues;
    list.slice().reverse().forEach(q=>{if(q.done&&q.res==='ok')return;const x=X(this.xOf(m,q)),T=TRICKS[q.k],a=q.done?.4:1;if(x<-12||x>172)return;
      mgx.globalAlpha=a;mgx.fillStyle=MGK;mgx.beginPath();mgx.arc(x,RY,10,0,7);mgx.fill();mgx.fillStyle=T.c;mgx.beginPath();mgx.arc(x,RY,9,0,7);mgx.fill();
      drawSpr(mgx,T.r,{k:MGK,w:'#f4f4f4'},x-T.r[0].length/2-.5,RY-T.r.length/2,false,1);mgx.globalAlpha=1;});
    // the pet on a little stand, doing the trick
    const px=X(32),k=m.k;MQ(px-18,86,36,6,MGK);MQ(px-17,86,34,4,'#ffcd75');MQ(px-17,90,34,1,'#d9a066');
    const an=m.anim,e=an?an.t/.6:0;let o={},yb=86,f='A',flip=mgRTL();
    if(an){if(an.k==='sit'){o.sy=1-Math.sin(e*Math.PI)*.28;o.sx=1+Math.sin(e*Math.PI)*.12;}
      else if(an.k==='jump'){yb-=Math.sin(e*Math.PI)*22;o.sy=e<.15?.85:1.06;}
      else if(an.k==='spin'){if(rm)flip=e>.5?!flip:flip;else o.sx=Math.cos(e*Math.PI*4);}
      else if(an.k==='paw'){o.rot=(flip?1:-1)*Math.sin(e*Math.PI)*.3;}
      else if(an.k==='no')o.rot=rm?0:Math.sin(e*Math.PI*6)*.08;}
    mgShadow(px,86,30);const d=mgPetDraw(m.p,f,px,yb,flip,k,o);
    if(an&&an.k==='paw'&&e<.8)drawSpr(mgx,SPR.heart,{r:'#e22511'},X(48)-3,64-e*10,false,1);
    if(an&&an.k==='no'){mgText('?',px,yb-d.h-4,20,12,'#f4f4f4');}
    if(an&&an.k!=='no'&&!rm)for(let i=0;i<4;i++){const a=i*1.57+e*3;MQ(px+Math.cos(a)*(14+e*10),yb-d.h/2+Math.sin(a)*(10+e*6),2,2,'#ffcd75');}
    // the audience in the front row (they bounce on a good trick)
    const cheer=m.fb&&(m.fb.c==='#ffcd75'||m.fb.c==='#a7f070')&&!rm;for(let i=0;i<9;i++){const hx=8+i*18,hy=112-(cheer&&(i%2===(Math.floor(t*8)%2))?3:0);
      mgx.fillStyle=MGK;mgx.beginPath();mgx.arc(hx,hy,7,0,7);mgx.fill();MQ(hx-9,hy+3,18,10,MGK);if(i%3===0){MQ(hx-6,hy-9,3,4,MGK);MQ(hx+3,hy-9,3,4,MGK);}}
    m.fx.forEach(q=>mgText(q.s,X(q.x),q.y,30,10,'#ffcd75'));
    if(m.fb)mgText(m.fb.s,RX,RY+26,70,10,m.fb.c);
    if(m.st==='ready'){mgPanel(14,22);mgText('Başlamak için dokun',80,29,124,11,'#ffcd75');return;}
    mgHud(m,m.left/MG.TRICK_T);if(m.combo>=2)mgText(`Seri ${m.combo}`,mgRTL()?136:24,10,44,8,'#ffcd75');mgEndPanel(m);}
};
function mgBtnFlash(i,cls,ms){const b=mgBtns.querySelector(`[data-trick="${i}"]`);if(!b)return;b.classList.add(cls);setTimeout(()=>b.classList.remove(cls),ms);}

// ---- flow: open, start, end, close
function mgHint(main,extra){const m=MG_;mgHintEl.innerHTML=`<span>${esc(main)}</span>${extra||''}<br><small>${esc(gameCapText())}</small>`;}
function mgReadyHint(){const m=MG_;mgHint(m.g.how,` <span>${esc(`Rekorun: ${mgS().best[m.g.id]}`)}</span>`);}
function mgOpen(id){const g=MG_GAMES.find(x=>x.id===id),p=mgPet();if(!g||!S||!S.started||S.tut<99||S.level<g.lv||!p||mgTired(p))return false;mgS();wake(p);
  MG_={id,g,p,pid:p.id,st:'ready',t:0,score:0,units:0,fx:[],played:false};MG_H[id].init(MG_);
  document.getElementById('mgTitle').textContent=g.n;mgc.setAttribute('aria-label',tr(g.n));
  mgBtns.innerHTML=id==='trick'?TRICKS.map((k,i)=>`<button type="button" data-trick="${i}" style="background:${k.c}"><img src="${k.ic}" alt=""><span>${k.n}</span></button>`).join(''):'';
  mgReadyHint();openM('mMini');blip(700,.04);return true;}
function mgStart(){const m=MG_;if(!m||m.st!=='ready')return;m.st='play';m.played=true;m.score=0;m.units=0;m.fx=[];const H=MG_H[m.id];
  if(m.id==='treat'){m.items=[];m.spawn=.5;m.left=MG.TREAT_T;m.combo=0;}if(H.start)H.start(m);blip(660,.05);
  mgHint(m.g.how);}
function mgReset(){const m=MG_;if(!m)return;Object.assign(m,{st:'ready',score:0,units:0,fx:[]});MG_H[m.id].init(m);mgReadyHint();}
function mgEnd(m){if(m.st!=='play')return;m.st='over';m.endT=m.t;const g=m.g,mm=mgS(),p=S.pets.find(q=>q.id===m.pid);
  const coins=gameCoins(Math.min(MG.ROUND_MAX,Math.round(m.score*g.cx)));S.coins+=coins;addXP(Math.min(15,Math.floor(m.score/g.xpd)));
  let bd=0;if(p&&alive(p)){p.happy=clamp(p.happy+MG.HAPPY);p.energy=clamp(p.energy-MG.ENERGY,0,100);const used=mm.bond[p.id]||0;
    if(m.score>0&&used<MG.BOND_ROUNDS){mm.bond[p.id]=used+1;bd=Math.min(g.bmax,1+Math.floor(m.score/g.bdiv));bond(p,bd);}}
  S.c[g.ck]=(S.c[g.ck]||0)+m.units;S.c.mgRound=(S.c.mgRound||0)+1;
  const rec=m.score>mm.best[g.id];if(rec)mm.best[g.id]=m.score;m.res={rec,coins,bd};jingle(rec?[784,988,1175,1568]:[659,784,988]);
  const who=p?`<br><span class="mgb"><img src="${IC.heart}" alt=""> <b data-noi18n>${esc(p.name)}</b> · <span>${esc(bd?`Bağ +${bd}`:'Çok eğlendi!')}</span></span>`:'';
  mgHint(`${m.score} puan! +${coins} altın.${rec?' YENİ REKOR!':''} Tekrar oynamak için dokun.`,who);refresh();save();}
function mgClose(){if(!mgModal.classList.contains('open')&&!MG_)return;mgModal.classList.remove('open');const played=MG_&&MG_.played;MG_=null;mgBtns.innerHTML='';
  if(played)maybeInterstitial();refresh();}
mgModal.addEventListener('click',e=>{if(e.target===mgModal||(e.target.closest&&e.target.closest('[data-close]')))mgClose();});
const mgPos=ev=>{const r=mgc.getBoundingClientRect();return {x:(ev.clientX-r.left)/r.width*160,y:(ev.clientY-r.top)/r.height*120};};
mgc.addEventListener('pointerdown',ev=>{const m=MG_;if(!m)return;ev.preventDefault();
  if(m.st==='ready'){mgStart();if(m.id==='treat')MG_H.treat.down(m,mgPos(ev).x);return;}
  if(m.st==='over'){if(m.t-m.endT>1)mgReset();return;}
  const P=mgPos(ev),H=MG_H[m.id];if(H.down)H.down(m,P.x,P.y);});
mgc.addEventListener('pointermove',ev=>{const m=MG_;if(!m||m.st!=='play'||!MG_H[m.id].move)return;if(ev.pointerType==='mouse'&&!ev.buttons)return;MG_H[m.id].move(m,mgPos(ev).x);});
// trick buttons react on touch-down (timing); keyboard / VoiceOver activation (a click without a touch) works too
let mgPd=0;
mgBtns.addEventListener('pointerdown',ev=>{const b=ev.target.closest('[data-trick]');if(!b||!MG_||MG_.id!=='trick')return;ev.preventDefault();mgPd=performance.now();
  if(MG_.st==='over'){if(MG_.t-MG_.endT>1)mgReset();return;}b.classList.add('hit');setTimeout(()=>b.classList.remove('hit'),120);MG_H.trick.press(MG_,+b.dataset.trick);});
mgBtns.addEventListener('click',ev=>{const b=ev.target.closest('[data-trick]');if(!b||!MG_||MG_.id!=='trick'||performance.now()-mgPd<700)return;
  if(MG_.st==='over'){if(MG_.t-MG_.endT>1)mgReset();return;}MG_H.trick.press(MG_,+b.dataset.trick);});
document.addEventListener('keydown',e=>{const m=MG_;if(!m||!mgModal.classList.contains('open'))return;
  const onBox=e.target===document.body||e.target===mgModal.querySelector('.box');
  if((e.key==='Enter'||e.key===' ')&&onBox){if(m.st==='ready'){e.preventDefault();mgStart();}else if(m.st==='over'&&m.t-m.endT>1){e.preventDefault();mgReset();}return;}
  if(m.id==='treat'&&m.st==='play'&&(e.key==='ArrowLeft'||e.key==='ArrowRight')){e.preventDefault();MG_H.treat.key(m,e.key==='ArrowLeft'?-1:1);}});
let mgLast=performance.now();
(function mgLoop(now){const dt=Math.min(.1,Math.max(0,(now-mgLast)/1000));mgLast=now;
  const m=MG_;if(m&&mgModal.classList.contains('open')){m.t+=dt;for(let i=m.fx.length-1;i>=0;i--){const q=m.fx[i];q.t-=dt;q.y-=18*dt;if(q.t<=0)m.fx.splice(i,1);}
    MG_H[m.id].tick(m,dt);if(MG_===m){mgx.imageSmoothingEnabled=false;MG_H[m.id].draw(m);}}
  requestAnimationFrame(mgLoop);})(mgLast);

// ---- games menu: the pet games with lock level, record and the pet that will play (tap "Değiştir" to pick another)
const renderGames0=renderGames;
renderGames=function(){renderGames0();const list=document.getElementById('gameList'),note=list.querySelector('.note'),mm=mgS(),p=mgPet(),many=S.pets.filter(mgOk).length>1;
  let h='<h3>Dost oyunları</h3>';
  h+=p?`<div class="item mgpet"><img src="${pIcon(p,false)}" alt=""><div class="d"><small>Oynayacak dost</small><br><b data-noi18n>${esc(p.name)}</b>${mgTired(p)?'<br><small>Çok yorgun, önce biraz uyusun.</small>':''}</div>${many?'<button type="button" class="dark" data-mgpet="1">Değiştir</button>':''}</div>`
    :'<p class="note">Dost oyunları için evde bir dost olmalı.</p>';
  MG_GAMES.forEach(g=>{const lock=S.level<g.lv,dis=lock||!p||mgTired(p);
    h+=(lock?`<div class="item lockd"><img src="${MG_ICON[g.id]}" alt=""><div class="d"><b>${g.n}</b></div>`:`<div class="item"><img src="${MG_ICON[g.id]}" alt=""><div class="d"><b>${g.n}</b><br><small>${g.d}</small><br><small>Rekorun: ${mm.best[g.id]}</small></div>`)+
      `<button type="button" data-mg="${g.id}" ${dis?'disabled':''}>${lock?lockLbl(g.lv):'Oyna'}</button></div>`;});
  if(note)note.insertAdjacentHTML('beforebegin',h);else list.insertAdjacentHTML('beforeend',h);};
document.getElementById('gameList').addEventListener('click',e=>{
  if(e.target.closest('[data-mgpet]')){const L=S.pets.filter(mgOk),i=L.indexOf(mgPet()),n=L[(i+1)%L.length];if(n){S.sel=n.id;refresh();}renderGames();blip(700,.03);
    const nb=document.querySelector('#gameList [data-mgpet]');if(nb)nb.focus();return;}
  const b=e.target.closest('[data-mg]');if(!b||b.disabled)return;closeM('mGames');mgOpen(b.dataset.mg);});
// ---- unlock table, achievements, weekly goals, a daily task
const unlocksAt0=unlocksAt;
unlocksAt=function(l){const u=unlocksAt0(l);MG_GAMES.forEach(g=>{if(g.lv===l)u.push(g.n);});return u;};
ACH.push({id:'mgTreat',n:'Mama avcısı',t:'Mama Yağmuru\'nda tek seferde 50 puan',g:50,v:()=>mgS().best.treat,r:{c:60,g:5}},
  {id:'mgHide',n:'Saklambaç şampiyonu',t:'Saklambaç\'ta tek seferde 30 puan',g:30,v:()=>mgS().best.hide,r:{c:70,g:5}},
  {id:'mgTrick',n:'Numara yıldızı',t:'Numara Zamanı\'nda tek seferde 50 puan',g:50,v:()=>mgS().best.trick,r:{c:80,g:6}});
WEEK_POOL.push({k:'mgTreat',t:n=>`Mama Yağmuru'nda bu hafta ${n} mama yakala`,n:120,need:()=>S.level>=3},
  {k:'mgHide',t:n=>`Saklambaç'ta bu hafta ${n} kez dost bul`,n:40,need:()=>S.level>=7},
  {k:'mgTrick',t:n=>`Numara Zamanı'nda bu hafta ${n} numara yap`,n:100,need:()=>S.level>=15});
TASK_POOL.push({k:'mgRound',t:n=>`Dost oyunlarında ${n} tur oyna`,n:2,r:20,need:()=>S.level>=3});
// ================= END MINI GAMES =================

// ---- settings
// The test panel exists only in the web demo. src/build.py keeps it; app/tools/build_www.py cuts everything between the
// dev markers out of the App Store / Play build, and NATIVE builds never show it even if the code were there.
let devPanel=()=>'',devAct=()=>false;
/*@dev*/
if(!NATIVE){
  devPanel=()=>`<h3>Test paneli (web demo)</h3><p class="note" style="margin:0 0 8px">Oyun gerçek saatle akar: tokluk yaklaşık 8 saatte biter. İhmal edilen bir dost ancak 36 saatten sonra ve uyarılardan sonra dolaşmaya çıkar, ertesi gün kendiliğinden döner. Hızlandırma sadece test içindir.</p>
  <div class="dev">${[1,60,600].map(v=>`<button data-sp="${v}" class="${S.speed===v?'on':''}">${v===1?'Gerçek zaman':v+'x'}</button>`).join('')}
  <button data-s="neglect">Seçili dostu ihmal et</button><button data-s="rare">Barınağa nadir getir</button><button data-s="day">Ertesi güne geç</button>
  <button data-s="coins">+500 altın</button><button data-s="gems">+100 elmas</button><button data-s="lvl">+1 seviye</button><button data-s="lvl5">+5 seviye</button></div>`;
  devAct=(a,p)=>{
    if(a==='neglect'&&p&&alive(p)){Object.assign(p,{hunger:12,happy:15,clean:18});S.speed=600;closeM('mSet');toast('Test: 600x hız');}
    else if(a==='coins')S.coins+=500;
    else if(a==='gems')S.gems=(S.gems||0)+100;
    else if(a==='rare'){if(S.level<2){toast('Barınak 2. seviyede açılır');}else{if(!S.shelter||S.shelterDay!==dayIdx())newShelterDay(true);const r=rollAnimal(2);if(S.shelter.length>=shelterSize())S.shelter.shift();S.shelter.push(r);closeM('mSet');announce(r);}}
    else if(a==='lvl'){S.xp=xpNeed(S.level);addXP(0);}
    else if(a==='lvl5'){for(let i=0;i<5;i++){S.xp=xpNeed(S.level);addXP(0);}}
    else if(a==='day')S.gm=(dayIdx()+1)*1440+8*60;
    else return false;
    return true;};
}
/*@enddev*/
// "Oyunu sıfırla": the button must be held for 3 seconds. A copy of the old save is kept under paty_save_v1_reset.
let resetHold=null;
function renderSet(){
  const n=NAT();
  document.getElementById('setBody').innerHTML=`<div class="item"><div class="d"><b>Ses</b></div><button data-s="snd">${S.snd?'Açık':'Kapalı'}</button></div>
  ${NATIVE&&n&&n.notify?`<div class="item"><div class="d"><b>Bildirimler</b><br><small>Dostların seni özleyince ya da acıkınca nazikçe haber verir. Günde en fazla 2 kez, 21:00 ile 08:00 arası hiç.</small></div><button data-s="notif">${S.notif?'Açık':'Kapalı'}</button></div>`:''}
  <h3>Dil / Language</h3><div class="setrow" data-noi18n>${LANGS.map(([k,n])=>`<button data-lang="${k}" class="${k===LANG?'c4':'dark'}" style="min-width:90px">${n}</button>`).join('')}</div>
  <h3>Satın alımlar</h3><div class="item"><div class="d"><b>Reklamsız</b><br><small>${S.noAds?'Aktif. Teşekkürler!':'Oyun aralarında çıkan reklamları kaldırır. Ödüllü reklamlar isteğe bağlı kalır.'}</small></div><button data-s="noads" ${S.noAds?'disabled':''}>${S.noAds?'Aktif':'Gör'}</button></div>
  ${NATIVE?'<div class="setrow"><button class="dark" data-s="restore">Satın alımları geri yükle</button></div>':''}
  <div class="setrow"><button class="dark" data-flixlegal="legal" data-s="legal">Yasal Bilgiler</button></div>
  ${devPanel()}
  <h3>Kayıt</h3><div class="dev"><button data-s="reset" class="c2" id="resetBtn" style="touch-action:none;user-select:none;-webkit-user-select:none">Oyunu sıfırla</button></div>
  <p class="note" style="margin-top:2px">Tüm ilerleme silinir. Sıfırlamak için düğmeyi 3 saniye basılı tut.</p>
  <div class="ver" data-noi18n>Paty ${VERSION} · Flix Toys</div>`;}
function resetCancel(){if(resetHold){cancelAnimationFrame(resetHold.raf);resetHold=null;const b=document.getElementById('resetBtn');if(b)b.style.background='';}}
document.getElementById('setBody').addEventListener('pointerdown',e=>{const b=e.target.closest('[data-s="reset"]');if(!b)return;e.preventDefault();resetCancel();
  const t0=performance.now();resetHold={raf:0};
  const step=()=>{if(!resetHold)return;const k=Math.min(1,(performance.now()-t0)/BAL.RESET_HOLD_MS);b.style.background=`linear-gradient(90deg,#b13e53 ${k*100}%,#566c86 ${k*100}%)`;
    if(k>=1){resetHold=null;try{const r=localStorage.getItem(KEY);if(r)localStorage.setItem('paty_save_v1_reset',r);localStorage.removeItem(KEY);localStorage.removeItem(KEY_BAK);}catch(err){}
      S.started=false;const n=NAT();if(n&&n.notify)n.notify.cancel();location.reload();return;}
    resetHold.raf=requestAnimationFrame(step);};resetHold.raf=requestAnimationFrame(step);});
['pointerup','pointerleave','pointercancel'].forEach(t=>document.getElementById('setBody').addEventListener(t,resetCancel));
document.getElementById('setBody').onclick=e=>{const lg=e.target.closest('[data-lang]');if(lg){if(lg.dataset.lang!==LANG)setLang(lg.dataset.lang);return;}const sp=e.target.closest('[data-sp]');if(sp&&!NATIVE){S.speed=+sp.dataset.sp;renderSet();return;}
  const b=e.target.closest('[data-s]');if(!b)return;const a=b.dataset.s;const p=sel();
  if(a==='reset'){if(!resetHold)toast('Sıfırlamak için düğmeyi 3 saniye basılı tut');return;}
  if(a==='snd')S.snd=!S.snd;
  if(a==='notif'){if(S.notif){S.notif=false;const n=NAT();if(n&&n.notify)n.notify.cancel();}else{askNotif(true);}}
  if(a==='noads'){openIAP();return;}
  if(a==='restore'){restorePurchases(b);return;}
  if(a==='legal'){openLegal();return;}
  if(!NATIVE)devAct(a,p);
  renderSet();refresh();save();};
// ---- local notifications (app only): kept scheduled while the game is open and renewed on the way to the background ----
function askNotif(fromSettings){const n=NAT();if(!n||!n.notify)return;
  n.notify.permission().then(ok=>{S.notif=!!ok;if(!ok&&fromSettings)toast(ANDROID?'Bildirim izni kapalı. Telefon Ayarlar > Uygulamalar > Paty > Bildirimler':'Bildirim izni kapalı. iPhone Ayarlar > Paty > Bildirimler');save();if(ok){if(n.notify.hello)n.notify.hello(tr('Bildirimler açık'),tr('Dostların seni özleyince buradan haber vereceğiz.'));scheduleNotifs();}if(document.getElementById('mSet').classList.contains('open'))renderSet();});}
// Reminders: kind words, never between QUIET_FROM and QUIET_TO, at most NOTIF_MAX_DAY a day. The plan comes from the same
// simulation as the welcome-back catch-up, run ahead on a copy of the save. The "misses you" reminder is the warning a pet needs
// before it may wander off while the game is closed; it is planned NOTIF_WARN_LEAD before that could happen.
function quietShift(at,earlier){const d=new Date(at),h=d.getHours();
  if(h>=BAL.QUIET_FROM||h<BAL.QUIET_TO){
    if(earlier){if(h<BAL.QUIET_TO)d.setDate(d.getDate()-1);d.setHours(BAL.QUIET_FROM-1,30,0,0);}
    else{if(h>=BAL.QUIET_FROM)d.setDate(d.getDate()+1);d.setHours(BAL.QUIET_TO,0,0,0);}}
  return d.getTime();}
function forecast(mins){
  const real=S,out={};let copy;try{copy=JSON.parse(saveJSON());}catch(e){return out;}
  S=copy;S.snd=false;S.ev=[];const t0=Date.now();
  try{S.pets.forEach(p=>{p.warnSeen=true;out[p.id]={name:p.name};p._fl={h:Math.min(p.hunger,BAL.AWAY_FLOOR),hp:Math.min(p.happy,BAL.AWAY_FLOOR),c:Math.min(p.clean,BAL.AWAY_FLOOR)};});
    let t=0;while(t<mins){const st=Math.min(BAL.CATCHUP_STEP,mins-t);S.pets.forEach(p=>{p.warnSeen=true;});simGame(st);S.pets.forEach(offlineBrain);t+=st;const at=t0+t*60000;
      S.pets.forEach(p=>{const o=out[p.id];if(!o)return;
        if(p.state==='lost'&&!o.wanderAt)o.wanderAt=at;
        if(alive(p)&&!o.hungryAt&&p.hunger<BAL.AWAY_FLOOR+5&&!S.bowls[p.id])o.hungryAt=at;});}}
  catch(e){}
  S=real;return out;}
function planNotifs(now){
  const f=forecast(BAL.NOTIF_HORIZON),list=[];
  S.pets.forEach(p=>{const o=f[p.id];if(!o||!alive(p))return;
    if(o.wanderAt){const at=quietShift(o.wanderAt-BAL.NOTIF_WARN_LEAD*60000,true);if(at>now+60000)list.push({pri:0,at,pet:p.id,title:`${p.name} seni özledi`,body:'Vaktin olunca gelip biraz sevgi verir misin? Flix de burada.'});}
    if(o.hungryAt){const at=quietShift(o.hungryAt,false);if(at>now+60000)list.push({pri:1,at,pet:p.id,title:`${p.name} biraz acıktı`,body:'Uygun olduğunda mama koyabilirsin.'});}});
  // Reminders that do not depend on the pets' needs. Flix feeds the pets while the player is away, so "hungry" is often days
  // off or never comes, and every visit moves it on: a player who came back daily never got a single reminder (1.0.1).
  const who=S.pets.filter(alive);
  if(who.length){
    const n0=who[0].name;
    list.push({pri:2,at:quietShift(now+BAL.NOTIF_FIRST*60000,false),pet:null,title:`${n0} seninle oynamak istiyor`,body:'Kısa bir mola ver, birlikte oynayalım.'});
    BAL.NOTIF_DAYS.forEach((dd,i)=>{const d=new Date(now);d.setDate(d.getDate()+dd);d.setHours(BAL.NOTIF_EVENING[0],BAL.NOTIF_EVENING[1],0,0);
      list.push(i%2?{pri:2,at:d.getTime(),pet:null,title:`${who[i%who.length].name} seni özledi`,body:'Vaktin olunca gelip biraz sevgi verir misin? Flix de burada.'}
        :{pri:2,at:d.getTime(),pet:null,title:'Bugünün görevleri hazır',body:'Kısa bir uğra, ödülleri birlikte toplayalım.'});});}
  // the warning before a pet could wander off always has its place; the others are taken in order of time
  list.sort((a,b)=>(a.pri>0)-(b.pri>0)||a.at-b.at);
  const perDay={},chosen=[];
  list.forEach(i=>{const d=new Date(i.at),k=d.getFullYear()+'-'+d.getMonth()+'-'+d.getDate();if((perDay[k]||0)>=BAL.NOTIF_MAX_DAY)return;
    if(i.pri===2?chosen.some(c=>Math.abs(c.at-i.at)<BAL.NOTIF_GAP*60000):chosen.some(c=>c.pet===i.pet&&c.pri===i.pri))return;perDay[k]=(perDay[k]||0)+1;chosen.push(i);});
  return chosen.sort((a,b)=>a.at-b.at);}
// lead: the soonest a reminder may come. While the game is open it is NOTIF_OPEN_LEAD, so nothing pops up during play;
// the plan is renewed every 2 minutes, and on the way to the background (quick) the near ones are added too.
function scheduleNotifs(quick){
  const n=NAT();if(!n||!n.notify||!S.notif||S.tut<99)return;
  const now=Date.now(),lead=quick?60000:BAL.NOTIF_OPEN_LEAD*60000,plan=planNotifs(now).filter(i=>i.at>now+lead);
  S.pets.forEach(p=>{p.notifWarnAt=0;});plan.forEach(i=>{if(i.pri===0){const p=S.pets.find(q=>q.id===i.pet);if(p)p.notifWarnAt=i.at;}});
  try{localStorage.setItem(KEY,saveJSON());}catch(e){}
  n.notify.schedule(plan.map(i=>({at:i.at,title:tr(i.title),body:tr(i.body)})),!!quick);
}
// the OS permission can be turned off outside the game: the Settings switch follows it
function syncNotif(){const n=NAT();if(!S.started||!n||!n.notify||!S.notif||!n.notify.check)return;
  n.notify.check().then(ok=>{if(ok)scheduleNotifs();else{S.notif=false;save();}});}
if(NATIVE)setInterval(()=>{if(!document.hidden&&S.started)scheduleNotifs();},120000);
// ---- legal ----
// Flix Toys company-wide legal pages (open in the system browser). The OFL font licence and the plugin licences are also listed in the app.
const LEGAL_LINKS=[
  ['Kullanım Şartları','https://www.flixtoysofficial.com/sayfa/paty-terms-of-service-kullanim-sartlari'],
  ['Son Kullanıcı Lisans Sözleşmesi (EULA)','https://www.flixtoysofficial.com/sayfa/flix-toys-end-user-license-agreement-eula'],
  ['Gizlilik Politikası','https://www.flixtoysofficial.com/sayfa/flix-toys-privacy-policy'],
  ['KVKK Aydınlatma Metni','https://www.flixtoysofficial.com/sayfa/flix-toys-kvkk-aydinlatma-metni'],
  ['Üçüncü Taraf Lisansları','https://www.flixtoysofficial.com/sayfa/flix-toys-third-party-licenses-attributions-ucuncu-taraf-lisanslari-ve-tesekkurler'],
  ['Telif Hakkı','https://www.flixtoysofficial.com/sayfa/flix-toys-copyright-ownership'],
  ['Hukuki Bilgiler ve Destek','https://www.flixtoysofficial.com/sayfa/flix-toys-legal-information-support-hukuki-bilgiler-ve-destek'],
  ['Tüm hukuki belgeler','https://www.flixtoysofficial.com/sayfa/flix-toys-legal-documents-hukuki-belgeler'],
];
const SUPPORT_MAIL='flixofficial2025@gmail.com';
const LICENSES=[
  ['Pixelify Sans','SIL Open Font License 1.1','Copyright 2021 The Pixelify Sans Project Authors'],
  ['Capacitor (@capacitor/core, @capacitor/ios)','MIT','Copyright Ionic'],
  ['@capacitor/browser, @capacitor/haptics, @capacitor/local-notifications, @capacitor/status-bar','MIT','Copyright Ionic'],
  ['@capacitor-community/admob','MIT','Copyright Capacitor Community'],
  ['cordova-plugin-purchase','MIT','Copyright Fovea'],
  ['Google Mobile Ads SDK','Google hizmet şartları','Google LLC'],
];
const ADS_TERMS='https://developers.google.com/admob/terms';
function openExt(u){openExt0(u);} // no parental gate (owner decision, 30 Nov 2026)
function openExt0(u){blip(700,.03);
  if(/^mailto:/i.test(u)){try{location.href=u;}catch(e){}return;}
  try{const C=window.Capacitor,B=C&&C.Plugins&&C.Plugins.Browser;if(NATIVE&&B&&B.open){B.open({url:u});return;}}catch(e){}
  try{window.open(u,NATIVE?'_system':'_blank','noopener');}catch(e){}}
function openLegal(){
  const lb=document.getElementById('legalBody');
  lb.innerHTML=`<h4>Özet</h4>
  <p>Paty, Flix Toys tarafından geliştirilmiştir. Oyunda hesap açılmaz; ad, e-posta, konum gibi kişisel bilgiler istenmez. Oyun ilerlemen yalnızca cihazında saklanır.</p>
  <p><b>Reklamlar:</b> Google AdMob reklamları gösterilir. Kişiselleştirilmiş reklam için önce izin istenir; Avrupa'da tercihini Ayarlar > Gizlilik Seçenekleri'nden değiştirebilirsin.</p>
  <p><b>Satın almalar:</b> ${ANDROID?'Google Play üzerinden yapılır; ödeme bilgilerin bize ulaşmaz. Gerçek parayla rastgele ödül satılmaz: altın ve elmasla yalnızca seçtiğin şey doğrudan alınır, barınak yenilemesi ücretsizdir.':'Apple App Store üzerinden yapılır; ödeme bilgilerin bize ulaşmaz. Gerçek parayla rastgele ödül satılmaz: altın ve elmasla yalnızca seçtiğin şey doğrudan alınır, barınak yenilemesi ücretsizdir.'}</p>
  <p><b>Bildirimler:</b> İzin verirsen hatırlatmalar cihazında oluşturulur, hiçbir sunucuya gönderilmez.</p>
  <p><b>Çocuklar:</b> Paty genel kitleye yöneliktir, özellikle çocuklara yönelik değildir. Çocuklar için ebeveyn gözetimi önerilir. Bilerek çocuklardan kişisel veri toplamayız.</p>
  <h4>Belgeler</h4><div class="lk">${LEGAL_LINKS.map(([n,u])=>`<button class="dark" data-url="${u}">${n} <span>↗</span></button>`).join('')}</div>
  <h4>Destek ve iletişim</h4><div class="lk"><button class="c3" data-url="mailto:${SUPPORT_MAIL}">E-posta: ${SUPPORT_MAIL} <span>↗</span></button></div>
  <h4>Açık kaynak lisansları</h4>${LICENSES.map(([n,l,c])=>`<div class="lic"><b data-noi18n>${n}</b><br><span ${l==='MIT'||l.startsWith('SIL')?'data-noi18n':''}>${l}</span> · <span data-noi18n>${c}</span></div>`).join('')}
  <div class="lk"><button class="dark" data-url="${ADS_TERMS}">Google Mobile Ads SDK şartları <span>↗</span></button></div>
  <p class="note">Lisans metinlerinin tamamı Üçüncü Taraf Lisansları sayfasında.</p>
  <p class="copy"><span data-noi18n>© 2026 FLIX TOYS · FLIX TOYS OYUNCAKÇILIK SANAYİ VE TİCARET LİMİTED ŞİRKETİ</span><br>Tüm hakları saklıdır.<br><span data-noi18n>Paty ${VERSION}</span></p>`;
  openM('mLegal');}
document.getElementById('legalBody').onclick=e=>{const b=e.target.closest('[data-url]');if(b)openExt(b.dataset.url);};
document.getElementById('bSet').onclick=()=>{resetCancel();renderSet();openM('mSet');};

// ================= TUTORIAL =================
// The tutorial's first-pet line follows the trait the player picked.
const TRAIT_HI={nazli:'Biraz nazlı ama sevgiye bayılır.',uykucu:'Uykuya bayılır, biraz da tembeldir.',merakli:'Çok meraklı, her şeyi koklamak ister.',enerjik:'Enerjisi bitmez, oyuna doyamaz.',
  obur:'Mamaya bayılır, karnı hep acıkır.',sakin:'Çok sakin ve uysal.',oyuncu:'Oyun oynamaya bayılır.',utangac:'Biraz utangaç ama zamanla açılır.',sosyal:'Arkadaş canlısı, yalnız kalmayı sevmez.',gece:'Gece kuşu, gündüz biraz uykulu olabilir.'};
// The toy the tutorial recommends: one the first pet really likes (the cheapest level-1 toy it likes). In the tutorial it is free.
function tutToy(){const p=S.pets[0];const l=Object.keys(TOYS).filter(k=>TOYS[k].lv<=1&&!TOYS[k].hab&&p&&likes(k,p));return l[0]||'ball';}
const tutFreeToy=id=>S.tut<99&&!S.toys.length&&S.pets.length>0&&TOYS[id]&&TOYS[id].lv<=1&&!TOYS[id].hab;
const TUT=[
  {text:'Merhaba! Ben Flix! Bu mahallede kim ne yapıyor, hepsini bilirim. Bundan sonra senin rehberinim.',hold:true},
  {text:'Burası artık senin evin. Ama bir şey eksik... Bir ev, içinde bir dost olmadan çok sessiz.',hold:true},
  {text:'Hadi barınağa gidelim. Seni bekleyen dostlar var!',choices:[{l:'Barınağa git',fn:()=>openAdopt(true)}],wait:()=>S.pets.length>0},
  {text:()=>`İşte ${S.pets[0].name}! Yeni evine hoş geldin. ${TRAIT_HI[S.pets[0].trait]||TRAIT_HI.sakin}`,hold:true},
  {text:()=>`Sanırım ${S.pets[0].name} acıkmış. "Besle"ye bas, mamasını ben koyayım!`,wait:()=>S.c.feed>=1,hl:'#aFeed'},
  {text:()=>`Afiyet olsun! Şimdi ${ek(S.pets[0].name,'a')} iki kez dokun: ilki seçer, ikincisi sever.`,wait:()=>S.c.pet>=1},
  {text:'Paneldeki 4 çubuk dostunun ihtiyaçları: tokluk, mutluluk, temizlik ve enerji. Kalpler de aranızdaki bağı gösterir.',hold:true,hl:'#panel'},
  {text:'Zaman gerçek saatle akar, sen yokken de! Yıka dersen gelip ben yıkarım, Oyna dersen top atarım.',hold:true},
  {text:'Hadi birlikte oynayalım. "Oyna"ya bas!',wait:()=>S.c.play>=1,hl:'#aPlay'},
  {text:()=>{const t=tutToy();return `Harika gidiyorsun! İlk oyuncak benden hediye. Mağazayı aç: ${S.pets[0].name} en çok ${TOYS[t].n} sever!`;},wait:()=>S.toys.length>=1,hl:'#bShop',onShow:()=>{if(!S.gift){S.gift=true;S.coins+=40;toast('+40 altın');}}},
  {text:'Bir de 40 altın verdim. Altın; dostların mutluyken, sevdikçe, yerdeki kirleri temizleyince, görevlerden ve mini oyunlardan gelir.',hold:true},
  {text:'Şimdi Görevler ve Oyunlar açılıyor: görevlerden ödül al, Flix Topu\'nu dene! Sen yokken dostlarına ben göz kulak olurum. Görüşürüz!',hold:true,hl:'#bTasks,#bKick'},
];
function queueTut(){D.q=[];if(S.tut>TUT.length)S.tut=TUT.length; // a save from the longer tutorial goes on at its last page
  TUT.forEach((m,i)=>{if(i<S.tut-1)return;say(m.text,Object.assign({},m,{after:()=>{S.tut=i+2;if(i===TUT.length-1){S.tut=99;newDay(true);addXP(5);if(NATIVE&&NAT()&&NAT().notify&&S.notif===undefined)say('Dostların seni özleyince ya da acıkınca nazikçe haber vereyim mi? Gece hiç rahatsız etmem.',{choices:[{l:'Evet, haber ver',fn:()=>askNotif(false)},{l:'Şimdi değil',fn:()=>{S.notif=false;save();}}]});}save();}}));});}

// ================= BOOT =================
S=load();
const titleEl=document.getElementById('title'),bStart=document.getElementById('bStart');
document.getElementById('titleLangs').innerHTML=LANGS.map(([k,n])=>`<button data-lang="${k}" class="${k===LANG?'c4':'dark'}">${n}</button>`).join('');
document.getElementById('titleLangs').onclick=e=>{const b=e.target.closest('[data-lang]');if(b&&b.dataset.lang!==LANG)setLang(b.dataset.lang);};
if(!S){S=migrate(fresh());delete S._migrated;S.startDay=dayIdx();}
else{
  if(S.startDay===undefined)S.startDay=dayIdx();
  bStart.textContent='Devam et';
  // jobs Flix had started when the game was closed: the food or medicine was already used, so the bowl is filled / the pet is cured
  (S.pendJobs||[]).forEach(j=>{const p=S.pets.find(q=>q.id===j.pet);if(!p)return;if(j.type==='feed')S.bowls[p.id]=true;if(j.type==='med')p.sick=false;});S.pendJobs=[];
  const w=catchUp();if(w)S._welcome=w;
}
if(NATIVE)S.speed=1;
// Flix's jobs that were still running when the game went to the background are finished at once (food and medicine were already used).
function flushJobs(){(F.job?[F.job]:[]).concat(F.jobs).forEach(j=>{const p=S.pets.find(q=>q.id===j.pet);if(!p)return;if(j.type==='feed')S.bowls[p.id]=true;if(j.type==='med')p.sick=false;});
  F.job=null;F.jobs=[];if(F.state==='job')F.state='idle';}
// The pet's brain while the game is closed: sleep when tired or at night, wake up rested, eat from a filled bowl, and Flix house-sits
// (fills an empty bowl from the food stock now and then).
function offlineBrain(p){
  if(!alive(p))return;
  if(p.state==='sleep'){if(wakeOk(p))p.state='idle';return;}
  if(sleepy(p)){p.state='sleep';furSleepOff(p);return;}
  if(S.bowls[p.id]&&p.hunger<(hab(p)==='floor'?60:95)){p.hunger=clamp(p.hunger+50);p.happy=clamp(p.happy+5*tm(p,'foodJoy'));S.bowls[p.id]=false;return;}
  if(BAL.SITTER_EVERY>0&&!S.bowls[p.id]&&p.hunger<BAL.SITTER_HUNGER&&S.food>0&&S.gm-(p.sitAt==null?-1e9:p.sitAt)>=BAL.SITTER_EVERY){S.food--;S.bowls[p.id]=true;p.sitAt=S.gm;S.sitN=(S.sitN||0)+1;}
}
// After loading or coming back: nothing may be half-way (Flix's care, walking out of the door, eating...). Every pet is idle or asleep,
// in its place, and a sad pet's neglect is held below the limit, so nothing happens in front of the player in the first minutes.
function normalizePets(){
  S.pets.forEach(p=>{
    if(p.state==='leaving'||p.state==='gone_out'){p.state='idle';p.out=false;}
    if(!alive(p))return;
    p.goal=null;p.hop=0;p.partner=null;delete p.toyRef;
    if(p.state!=='sleep'){p.state='idle';p.timer=.5+Math.random()*2;}
    const h=hab(p);
    if(h==='cage'){p.out=false;const [x,y]=perchPos(p);p.x=x;p.y=y;}
    else if(isBox(h)){const b=boxOf(p);p.x=clamp(p.x,b.x+8,b.x+b.w-6);p.y=h==='terra'?b.y+b.h-2:clamp(p.y,b.y+12,b.y+b.h-2);}
    else if(p.state==='sleep'&&furKeep(p)){}
    else if(p.state==='sleep'){if(p.room==='bahce'||(p.room==='cati'&&!S.attic))p.room='salon';const bd=p.room==='cati'?BEDA:BED;p.x=bd.x+(Math.random()*12-6);p.y=bd.y;}
    else{if(!roomOpen(p.room))p.room='salon';p.x=clamp(p.x,16,146);p.y=clamp(p.y,88,118);[p.x,p.y]=furFree(p.x,p.y,p.room);}
    p.neglect=Math.min(p.neglect,neglectLimit(p)*BAL.NEGLECT_HOLD);});}
function fmtAway(m){m=Math.max(0,m);const d=Math.floor(m/1440);return d>0?`${d} gün ${Math.floor(m%1440/60)} sa`:fmtH(m);}
// Time passes while the game is closed or in the background. The pets live on step by step (BAL.CATCHUP_STEP minutes) for up to
// BAL.CATCHUP_SIM_MAX; a longer absence only moves the clock. The welcome text always shows the real time away.
// Device clock: a clock turned back gives no time; turned forward and back again gives nothing either (S.hiTs keeps the latest time seen).
function catchUp(){
  const now=Date.now();let base=S.lastTs||now;
  if(S.hiTs>base){if(now<S.hiTs-BAL.CLOCK_BACK_RESET*60000)S.hiTs=now;else base=S.hiTs;}
  let away=(now-base)/60000;if(!(away>0))away=0;
  S.lastTs=now;S.hiTs=Math.max(S.hiTs||0,now);
  flushJobs();
  if(S.tut<99||away<=3){S.gm+=away;return null;}
  const t0=now-away*60000,coins0=S.coins,food0=S.food;S.ev=[];S.sitN=0;
  normalizePets();
  const FL=BAL.AWAY_FLOOR;S.pets.forEach(p=>{p._fl={h:Math.min(p.hunger,FL),hp:Math.min(p.happy,FL),c:Math.min(p.clean,FL)};});
  const simM=Math.min(BAL.CATCHUP_SIM_MAX,away);let t=0;
  while(t<simM){const st=Math.min(BAL.CATCHUP_STEP,simM-t);const at=t0+t*60000;
    S.pets.forEach(p=>{if(p.notifWarnAt&&S.notif&&at>=p.notifWarnAt)p.warnSeen=true;});
    simGame(st);S.pets.forEach(offlineBrain);t+=st;}
  const rest=away-simM;
  if(rest>0){S.gm+=rest;S.pets.forEach(p=>{if(p.state==='lost'){p.lostLeft-=rest;p.searchCD=0;if(p.lostLeft<=0)comeHome(p,'neighbor');}});}
  S.coins=Math.min(S.coins,coins0+BAL.OFFLINE_COINS_MAX);
  const ev=S.ev,sat=S.sitN;delete S.ev;delete S.sitN;
  S.pets.forEach(p=>{p.notifWarnAt=0;delete p._fl;});
  normalizePets();
  return welcomeMsgs(away,ev,sat,food0);
}
// What to do first when you come back: one short line for the pet that needs it most (sick, then hungry, dirty, sad).
function firstCare(ps){
  const c=[];ps.forEach(p=>{if(p.sick)c.push([0,p,p.name+' hasta görünüyor, '+(S.meds>0?"önce İlaç ver'e bas.":"önce mağazadan ilaç alalım.")]);
    if(p.hunger<35)c.push([1+p.hunger/100,p,`${p.name} acıkmış, önce Besle'ye bas.`]);
    if(p.clean<30)c.push([2+p.clean/100,p,`${p.name} kirlenmiş, önce Yıka'ya bas.`]);
    if(p.happy<35)c.push([3+p.happy/100,p,`${p.name} seni özlemiş, önce Oyna'ya bas.`]);});
  return c.length?c.sort((a,b)=>a[0]-b[0])[0].slice(1):null;}
// Welcome back: bad news first (with what to do), then good news. "Herkes iyi görünüyor" only when nothing bad happened.
function welcomeMsgs(away,ev,sat){
  const out=[],nm=e=>e.p.name,gone=ev.filter(e=>(e.k==='run'||e.k==='shelter')&&e.p.state==='lost'),back=ev.filter(e=>e.k==='back'&&alive(e.p));
  const warn=S.pets.filter(p=>alive(p)&&p.neglect>neglectLimit(p)*BAL.WARN1);
  const needy=S.pets.filter(p=>alive(p)&&!warn.includes(p)&&(p.hunger<35||p.happy<35||p.clean<30||p.sick));
  const bad=gone.length||warn.length;
  out.push({text:tr(`Tekrar hoş geldin! Sen yokken ${fmtAway(away)} geçti.`)+(bad||needy.length||S.pets.some(p=>p.state==='lost')?'':' '+tr('Herkes iyi görünüyor.')),raw:true});
  gone.forEach(e=>out.push({text:e.k==='shelter'?`${nm(e)} için bakımevinden yardım istedim, orada iyi bakılıyor. Panelden ücretsiz geri getirebilirsin.`:
    `${nm(e)} dolaşmaya çıktı! Merak etme, birlikte bulacağız: panelde "Mahallede ara"ya bas. Bulamazsak komşular onu yarın getirir.`,urgent:false}));
  warn.forEach(p=>out.push({text:`${p.name} seni çok özledi ve biraz üzgün. Ona mama koyup biraz sevgi verelim mi?`,onShow:()=>{p.warnSeen=true;}}));
  if(needy.length){const [fp,ft]=firstCare(needy),rest=needy.filter(p=>p!==fp);out.push({text:ft});
    if(rest.length)out.push({text:tr(`${rest.map(p=>p.name).join(', ')} ilgini bekliyor.`),raw:true});}
  back.forEach(e=>out.push({text:isBox(hab(e.p))?`İyi haber: bakımevi ${ek(nm(e),'ı')} eve getirdi!`:`İyi haber: komşumuz ${ek(nm(e),'ı')} eve getirdi!`}));
  if(sat>0)out.push({text:`Sen yokken mama kaplarını ${sat} kez doldurdum.`});
  if(gone.length){const g=gone[0].p;S.sel=g.id;}
  S._bad=!!bad;
  return out;
}
S.doorOpen=0;S.winOpen=0;S.started=false;
normalizePets();
function startMsgs(){
  if(LOAD_NOTE==='bak')say('Kayıt dosyan bozulmuştu, ama merak etme: son yedekten devam ediyoruz. Bozuk kaydı da ayrıca sakladım.',{urgent:true});
  if(LOAD_NOTE==='new')say('Kayıt dosyan okunamadı ve yedek de yoktu, bu yüzden yeni bir oyun başladı. Eski kaydı silmedim, ayrıca sakladım.',{urgent:true});
  LOAD_NOTE=null;
  if(S._backHome){S._backHome.slice().reverse().forEach(n=>say(`İyi haber! ${ek(n,'ı')} buldum, eve geri getirdim. Artık dostlar hiç kaybolmuyor; dolaşmaya çıksalar bile hep geri gelirler.`,{urgent:true}));delete S._backHome;}
}
bStart.onclick=()=>{S.started=true;setTimeout(syncNotif,1500);titleEl.classList.add('hidden');blip(660,.06);setTimeout(()=>blip(990,.08),80);
  if(S.tut<99){if(S.tut===0)S.tut=1;if(S.tut>3&&!S.pets.length)S.tut=3;queueTut();}
  else{if(S._welcome){S._welcome.forEach(m=>say(m.text,m));delete S._welcome;}if(S.taskDay!==dayIdx())newDay(false);else{streakTick();weekTick();}
    if(S._migrated){delete S._migrated;say('Paty güncellendi! Yeni: Çatı katı, dekorlar, yeni oyuncaklar ve türler, Albüm, Başarılar, haftalık hedefler, giriş takvimi ve Yıldız Avı. Senin olan her şey yerinde duruyor. Görevler\'e bir bak, seni bekleyen ödüller olabilir!');}
    seasonGift();emptyHouse();delete S._bad;}
  startMsgs();refresh();fitRoom();};
// A season gift once per real season. It is tied to a season number that only grows, so turning the device clock does not repeat it.
function seasonGift(){const se=season(),id=seasonId();if(S.tut<99||(S.seasonLast!=null&&id<=S.seasonLast))return;S.seasonLast=id;S.seasonGift[se+new Date().getFullYear()]=1;
  S.coins+=30;S.gems=(S.gems||0)+2;
  say({winter:'Kış geldi! Bahçeye kar yağıyor. Sana küçük bir hediye: 30 altın ve 2 elmas.',spring:'Bahar geldi! Ağaçlar çiçek açtı. Sana küçük bir hediye: 30 altın ve 2 elmas.',
    summer:'Yaz geldi! Güneşli günler başladı. Sana küçük bir hediye: 30 altın ve 2 elmas.',autumn:'Sonbahar geldi! Yapraklar dökülüyor. Sana küçük bir hediye: 30 altın ve 2 elmas.'}[se]);}
// No pet at home after the tutorial (e.g. the last one found a new home): the shelter is always open for a free cat or dog.
function emptyHouse(){if(S.tut<99||S.pets.length)return;
  say('Ev çok sessiz... Barınağa gidip yeni bir dost seçelim mi? İlk dost her zaman ücretsiz.',{choices:[{l:'Barınağa git',fn:()=>openAdopt(true)},{l:'Şimdi değil'}]});}
// ---- layout: the room canvas takes whatever height is left in the screen (4:3), so the whole UI always fits (see index.src.html)
const appEl=document.getElementById('app'),screenEl=document.querySelector('.screen');
function fitRoom(){
  const kids=[...appEl.children],gap=parseFloat(getComputedStyle(appEl).rowGap)||0;
  const cur=cv.getBoundingClientRect().height,used=kids.reduce((a,e)=>a+e.getBoundingClientRect().height,0)+gap*(kids.length-1);
  const avH=appEl.clientHeight-(used-cur),avW=screenEl.parentElement.clientWidth-6;
  let h=Math.max(96,Math.min(avH-8,avW*3/4)),w=h*4/3;
  const dpr=window.devicePixelRatio||1,k=w*dpr/160,ki=Math.floor(k);if(ki>=2&&ki/k>.985)w=ki*160/dpr; // whole device pixels per game pixel when cheap
  w=Math.floor(w);if(Math.abs(w-cv.getBoundingClientRect().width)>.5){cv.style.width=w+'px';cv.style.height=(w*3/4)+'px';}
}
window.addEventListener('resize',fitRoom);window.addEventListener('orientationchange',()=>setTimeout(fitRoom,200));
if(window.ResizeObserver)new ResizeObserver(fitRoom).observe(appEl);
if(document.fonts&&document.fonts.ready)document.fonts.ready.then(fitRoom);
refresh();fitRoom();

let last=performance.now(),uiT=0,saveT=0,visitT=0;
const TIPS=['Kediler banyoyu sevmez ama köpekler bayılır.','Ödül maması bağı hızlı güçlendirir.','Yerdeki kirlere dokunarak temizleyebilirsin, her biri 1 altın!',
  'Dostlar birbiriyle de oynar. Ama ikisi de huysuzsa kavga çıkar!','Sevdiği oyuncak odadaysa bir dost daha geç mutsuz olur.','Geceleri dostlar kendiliğinden yatağa gider.',
  'Bağ seviyesi yüksek dostlar ihmale daha uzun dayanır.','Uzun süre kirli kalan dostlar hastalanabilir.','Balıkların suyu çabuk kirlenir, akvaryumu sık temizle.',
  'Kediler kafesteki kuşa göz dikebilir, kuş da hiç hoşlanmaz!','Bukalemunun rengine bak: yeşilse mutlu, kahverengiyse dertli.','Fennek tilkisi bahçede kazı yaparak altın bulur.'];
function loop(now){
  const dt=Math.min(.1,(now-last)/1000);last=now;
  if(S.started){
    simGame(dt/60*S.speed);
    S.pets.forEach(p=>updatePet(p,dt));
    if(S.doorOpen>0)S.doorOpen-=dt;if(S.winOpen>0)S.winOpen-=dt;
    if(S.tut>=99&&S.taskDay!==dayIdx())newDay(false);
    shelterTick();
    visitT+=dt;if(visitT>150){visitT=0;if(S.tut>=99&&!flixWants()&&S.pets.some(alive))say(rnd(TIPS));}
    S.pets.forEach(p=>{if(!alive(p))return;if(p.hunger<20&&!p.wh){p.wh=1;say(`${p.name} çok acıktı! "Besle"ye bas, mamasını koyayım.`);}if(p.hunger>40)p.wh=0;});
  }
  flixTick(dt);dlgTick(dt);
  if(srch){srch.t+=dt;if(srch.shakeT>0)srch.shakeT-=dt;drawPark();}
  kickTick(dt);starTick(dt);
  render(now/1000,dt);
  if(toastT>0){toastT-=dt;if(toastT<=0)toastEl.classList.remove('on');}
  uiT+=dt;if(uiT>.35){uiT=0;refresh();}
  saveT+=dt;if(saveT>4){saveT=0;if(S.started)save();}
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
window.addEventListener('pagehide',()=>{if(S.started){save();scheduleNotifs(true);}});
document.addEventListener('visibilitychange',()=>{
  if(document.hidden){if(S.started){save();scheduleNotifs(true);}}
  else{const n=NAT();if(n&&n.notify&&n.notify.clearShown)n.notify.clearShown();
    if(S.started){const w=catchUp();if(w){w.forEach(m=>say(m.text,m));delete S._bad;}last=performance.now();refresh();save();syncNotif();}else S.lastTs=Date.now();}
});
// purchases approved before the game was ready, and "No Ads" on a reinstall
if(NATIVE){const n=NAT();if(n&&n.flush)n.flush();if(S.noAds&&window.FlixAds)window.FlixAds.setAdsRemoved(true);if(n&&n.notify&&n.notify.clearShown)n.notify.clearShown();setTimeout(syncNotif,3000);}
setTimeout(()=>document.getElementById('splash').classList.add('out'),1300);
// ================= ACCESSIBILITY, LEGIBILITY, LOCALE (fix-ui) =================
// VoiceOver names and roles, dialogs (focus in and back, Escape), 44 pt hit areas (CSS), reduced motion, larger text,
// toasts above dialogs, whole-line speech box, localized default pet names and region-aware seasonal decorations.
document.getElementById('face').setAttribute('aria-hidden','true');
const RM=window.matchMedia?matchMedia('(prefers-reduced-motion: reduce)'):{matches:false};
const CANVAS_FONT=LANG==='ar'?'-apple-system,"SF Arabic","Geeza Pro","Noto Sans Arabic",sans-serif':'"Pixelify Sans",monospace';
// canvas text that must stay inside its box in every language: the size shrinks until it fits
function fitText(c,t,x,y,maxW,size){c.save();c.fillStyle='#ffcd75';c.textAlign='center';let s=size+(LANG==='ar'?2:0);
  do{c.font=s+'px '+CANVAS_FONT;if(c.measureText(t).width<=maxW)break;s-=.5;}while(s>6);c.fillText(t,x,y);c.restore();}
// toasts live at the top level (above every dialog) and appear over the room screen
function placeToast(){const sc=document.querySelector('.screen'),r=sc?sc.getBoundingClientRect():null;toastEl.style.top=Math.max(4,r&&r.height?r.top+8:60)+'px';}
document.body.appendChild(toastEl);toastEl.setAttribute('role','status');toastEl.setAttribute('aria-live','polite');
// ---- localized default names (the player's own names are never changed)
const NAMES_L={
  en:{cat:['Mittens','Whiskers','Luna','Pumpkin','Smokey','Biscuit','Pepper','Ginger'],dog:['Buddy','Max','Rocky','Daisy','Bella','Charlie','Scout','Teddy'],
    fish:['Bubbles','Finn','Splash','Coral','Ripple','Goldie'],bird:['Chirpy','Sky','Kiwi','Pip','Sunny','Peep'],
    _:['Peanut','Hazel','Pebble','Mochi','Nibbles','Sprout','Clover','Toffee']},
  ar:{cat:['لؤلؤة','سكّر','ثلج','قطن','عسل','لولو','نمورة','شمشم'],dog:['وفي','برق','رعد','سمسم','بندق','فلفل','نجم','ريّان'],
    fish:['فقاعة','موجة','مرجان','لؤلؤ','نهر','زعنف'],bird:['تغريد','سماء','ريشة','شادي','بلبل','كناري'],
    _:['بندق','فستق','عسل','نسمة','زهرة','كعكة','حلوى','قمر']},
  fr:{cat:['Minou','Caramel','Plume','Pompon','Moustache','Réglisse','Noisette','Câlin'],dog:['Filou','Biscotte','Praline','Gribouille','Pepito','Nougat','Taquin','Max'],
    fish:['Bulle','Nageoire','Corail','Perle','Plouf','Vaguelette'],bird:['Pioupiou','Azur','Plumette','Zéphyr','Kiwi','Cui-cui'],
    _:['Noisette','Pistache','Biscuit','Cookie','Trésor','Pépite','Grisou','Choupi']},
  de:{cat:['Mieze','Krümel','Minka','Flocke','Socke','Lilly','Schnurri','Tiger'],dog:['Bello','Wuschel','Keks','Bruno','Balu','Fips','Bonnie','Lumpi'],
    fish:['Blubb','Flosse','Perle','Koralle','Welle','Bläschen'],bird:['Piepsi','Tschilp','Federchen','Kiwi','Pieps','Himmel'],
    _:['Krümel','Knopf','Pünktchen','Mokka','Muffin','Wuschel','Nuss','Schoki']},
  es:{cat:['Michi','Canela','Pelusa','Bigotes','Luna','Nube','Chispa','Mimí'],dog:['Toby','Rayo','Churro','Bruno','Coco','Trufa','Lola','Bobby'],
    fish:['Burbuja','Coral','Aleta','Ola','Perla','Chapuzón'],bird:['Pío','Cielo','Pluma','Kiwi','Trino','Sol'],
    _:['Avellana','Galleta','Pipas','Bollito','Pompón','Copito','Manchas','Chispa']}};
function petNames(k){const L=NAMES_L[LANG];return L?(L[k]||L._):SP[k].names;}
// ---- seasonal decorations: data per language. Halloween only where it is a local custom; in Arabic (and for Gulf
// region settings) the New Year tree becomes neutral winter lights with a snowman.
const GULF=['SA','AE','KW','QA','BH','OM'];
const REGION=(((navigator.languages&&navigator.languages[0])||navigator.language||'').split('-')[1]||'').toUpperCase();
const SEASON_ART={newyear:{tr:'tree',en:'tree',fr:'tree',de:'tree',es:'tree',ar:'lights'},halloween:{en:'pumpkin',fr:'pumpkin',de:'pumpkin',es:'pumpkin'}};
function seasonArt(){const ev=seasonEvent(),row=ev&&SEASON_ART[ev];if(!row)return null;const l=GULF.includes(REGION)&&row[LANG]?'ar':LANG;return row[l]||null;}
function drawWinterLights(t){const on=RM.matches?0:Math.floor(t*2)%2,cols=['#ffcd75','#73eff7','#a7f070','#f29bb2'];
  for(let i=0;i<9;i++){const x=27+i*4,y=8+Math.round(Math.sin(i/8*Math.PI)*3);R(x,y,1,1,'#333c57');R(x,y+1,1,1,(i+on)%2?cols[i%4]:'#f4f4f4');}
  const x=34,y=29;R(x-2,y+6,5,5,'#f4f4f4');R(x-3,y+7,7,3,'#f4f4f4');R(x-1,y+2,3,4,'#f4f4f4');R(x-2,y+3,5,2,'#f4f4f4');
  R(x-1,y+3,1,1,'#1a1c2c');R(x+1,y+3,1,1,'#1a1c2c');R(x,y+4,1,1,'#ef7d57');R(x-2,y+6,5,1,'#b13e53');R(x+2,y+7,1,2,'#b13e53');}
// ---- Flix's speech: whole lines only (no line cut in half on small phones), question + choices stacked
const FLIX_NAME=LANG==='ar'?'فليكس':'Flix';
if(FLIX_NAME!=='Flix')new MutationObserver(()=>{if(whoEl.textContent==='Flix')whoEl.textContent=FLIX_NAME;}).observe(whoEl,{childList:true,characterData:true,subtree:true});
function snapTalk(){const cs=getComputedStyle(txtEl),lh=parseFloat(cs.lineHeight)||parseFloat(cs.fontSize)*1.2;if(!lh)return;
  const ask=talkEl.classList.contains('ask'),tc=txtEl.parentElement;
  const avail=ask?lh*4:tc.clientHeight-whoEl.offsetHeight-(chEl.children.length?chEl.offsetHeight+4:0);
  const n=Math.max(1,Math.floor((avail+.5)/lh));const mh=(n*lh)+'px';if(txtEl.style.maxHeight!==mh)txtEl.style.maxHeight=mh;}
new MutationObserver(()=>{talkEl.classList.toggle('ask',chEl.children.length>0);snapTalk();if(chEl.children.length)txtEl.scrollTop=0;}).observe(chEl,{childList:true});
if(window.ResizeObserver)new ResizeObserver(()=>{snapTalk();fitRoom();}).observe(talkEl);
// screen readers: the full message at once (the box itself types it letter by letter)
const srTalk=document.createElement('div');srTalk.className='sr';srTalk.setAttribute('data-noi18n','');srTalk.setAttribute('aria-live','polite');document.body.appendChild(srTalk);
talkEl.tabIndex=0;talkEl.addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&e.target===talkEl){e.preventDefault();talkEl.click();}});
let lastCur=null;
(function a11yTick(){
  if(D.cur!==lastCur){lastCur=D.cur;if(D.cur)srTalk.textContent=FLIX_NAME+': '+D.txt;}
  if(RM.matches&&D.cur&&D.shown<D.txt.length)D.shown=D.txt.length;   // reduced motion: no typewriter
  requestAnimationFrame(a11yTick);})();
// ---- canvases: a text alternative
cv.setAttribute('role','img');
setInterval(()=>{if(!S||!S.started){cv.setAttribute('aria-label','Paty');return;}const l=tr(ROOMS[S.view]?ROOMS[S.view].n:'Salon')+': '+ticker();if(cv.getAttribute('aria-label')!==l)cv.setAttribute('aria-label',l);},1000);
[['park','sHint'],['kick','kHint'],['star','stHint']].forEach(([c,h])=>{const e=document.getElementById(c),hn=document.getElementById(h);if(!e||!hn)return;
  e.setAttribute('role','img');e.setAttribute('aria-describedby',h);e.setAttribute('aria-label',tr({park:'Mahalle',kick:'Flix Topu',star:'Yıldız Avı'}[c]));hn.setAttribute('aria-live','polite');});
// ---- VoiceOver / keyboard: controls that react to pointerdown also work with a plain click (VoiceOver double-tap, Enter)
let pdT=0,pdEl=null;
document.addEventListener('pointerdown',e=>{pdT=performance.now();pdEl=e.target;},true);
document.addEventListener('click',e=>{const t=e.target&&e.target.closest&&e.target.closest('#tabs [data-room],#panel [data-pick],#panel [data-x]');if(!t)return;
  if(performance.now()-pdT<800&&pdEl&&(t.contains(pdEl)||pdEl.contains(t)))return;
  t.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,cancelable:true}));},true);
// ---- dialogs: role, name, focus moved in and given back, Escape closes, the page behind is hidden from VoiceOver
const MODALS=[...document.querySelectorAll('.modal')];
const isOpen=m=>m.classList.contains('open');
function topModal(){return MODALS.filter(isOpen).sort((a,b)=>(+getComputedStyle(b).zIndex||0)-(+getComputedStyle(a).zIndex||0))[0]||null;}
function modalName(m){const h=m.querySelector('h2');if(!h)return tr('Reklam (demo)');const sp=h.querySelector('span');if(sp)return sp.textContent.trim();
  return [...h.childNodes].filter(n=>n.nodeType===3).map(n=>n.nodeValue).join(' ').trim();}
const focusables=m=>[...m.querySelectorAll('button,input,[tabindex="0"]')].filter(e=>!e.disabled&&e.offsetParent!==null);
MODALS.forEach(m=>{m.setAttribute('role','dialog');m.setAttribute('aria-modal','true');const box=m.querySelector('.box');if(box)box.tabIndex=-1;
  new MutationObserver(()=>{const open=isOpen(m);if(open===!!m._open)return;m._open=open;
    if(open){m._ret=document.activeElement&&document.activeElement!==document.body?document.activeElement:null;m.setAttribute('aria-label',modalName(m));
      const f=m.querySelector('h2 button[data-close]');const tgt=f&&f.offsetParent!==null?f:box;if(tgt)setTimeout(()=>{if(isOpen(m))tgt.focus({preventScroll:true});},30);}
    else{const r=m._ret;m._ret=null;if(!MODALS.some(isOpen)&&r&&document.contains(r)&&r.offsetParent!==null)setTimeout(()=>r.focus({preventScroll:true}),30);}
    if(MODALS.some(isOpen))appEl.setAttribute('aria-hidden','true');else appEl.removeAttribute('aria-hidden');
  }).observe(m,{attributes:true,attributeFilter:['class']});});
document.addEventListener('keydown',e=>{const m=topModal();if(!m)return;
  if(e.key==='Escape'){const c=[...m.querySelectorAll('[data-close]')].find(b=>b.offsetParent!==null);if(c){e.preventDefault();c.click();}return;}
  if(e.key==='Tab'){const f=focusables(m);if(!f.length)return;const i=f.indexOf(document.activeElement);
    if(e.shiftKey&&(i<=0)){e.preventDefault();f[f.length-1].focus();}else if(!e.shiftKey&&(i<0||i===f.length-1)){e.preventDefault();f[0].focus();}}});
// ---- larger text: Settings > "Büyük yazı", on by default when the phone's text size is large (Dynamic Type)
function sysBigText(){try{const p=document.createElement('span');p.style.font='-apple-system-body';p.style.position='absolute';p.style.visibility='hidden';document.body.appendChild(p);
  const fs=parseFloat(getComputedStyle(p).fontSize);p.remove();return p.style.font!==''&&fs>=19;}catch(e){return false;}}
function bigOn(){let v=null;try{v=localStorage.getItem('paty_big');}catch(e){}return v===null?sysBigText():v==='1';}
function applyBig(){document.documentElement.classList.toggle('big',bigOn());snapTalk();fitRoom();}
applyBig();
const renderSet0=renderSet;
renderSet=function(){renderSet0();const body=document.getElementById('setBody'),first=body.querySelector('.item');if(!first||body.querySelector('[data-big]'))return;const on=bigOn();
  first.insertAdjacentHTML('afterend',`<div class="item"><div class="d"><b>Büyük yazı</b><br><small>Konuşmaları ve listeleri daha büyük yazar.</small></div><button data-big="1" aria-pressed="${on}">${on?'Açık':'Kapalı'}</button></div>`);};
document.getElementById('setBody').addEventListener('click',e=>{const b=e.target.closest('[data-big]');if(!b)return;
  try{localStorage.setItem('paty_big',bigOn()?'0':'1');}catch(x){}applyBig();blip(700,.03);renderSet();const nb=document.querySelector('#setBody [data-big]');if(nb)nb.focus();});
if(document.fonts&&document.fonts.ready)document.fonts.ready.then(snapTalk);
snapTalk();
if(!NATIVE)window.__paty={get S(){return S},F,SP,dims,MISS,tr,say,addXP,xpNeed,unlocksAt,renderShop,shopGo,renderTasks,openStar,renderGames,openLegal,fitRoom,ACH,DECOR,TOYS,ROOMS,
  setTab:t=>{hubTab=t;},get ST(){return ST},get K(){return K},refresh,save,BAL,ek,catchUp,planNotifs,forecast,openSearch,canWander,inGrace,neglectLimit,seasonGift,tutToy};
// ================= MINI GAMES: test hooks (web demo only) =================
if(!NATIVE&&window.__paty)Object.defineProperties(window.__paty,{MG:{get:()=>MG_},mgOpen:{value:mgOpen},mgS:{value:mgS},mgClose:{value:mgClose},MGB:{value:MG},MG_GAMES:{value:MG_GAMES}});
})();
