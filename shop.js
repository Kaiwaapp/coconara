const find = s => document.querySelector(s);
function element(tag,value){
  const node=document.createElement(tag);
  node.textContent=value;
  return node;
}
const asset=(id,size=640)=>'media/'+id+'-'+size+'.webp';
const photos=Array.from({length:66},(_,i)=>asset(i<18?'c'+(i+1):i-17));
function heroPhoto(id){
  const url=asset(id,matchMedia('(max-width:700px) and (max-resolution: 1.5dppx)').matches?640:1440);
  document.documentElement.style.setProperty('--photo','url("'+url+'")');
}
function cafePhotos(){
 heroPhoto('c0');
 find('aside img').src=asset('c4');
 find('header a').append('KITO COFFEE');
}
let exportModules;
function loadExport(){
  if(!exportModules)exportModules=Promise.all(['jszip.min.js','export.js?v=intake2'].map(src=>new Promise((resolve,reject)=>{
    const script=document.createElement('script');
    script.src=src;
    script.onload=resolve;
    script.onerror=reject;
    document.head.append(script);
  }))).catch(err=>{exportModules=null;throw err});
  return exportModules;
}
let menuData=[];
function renderMenu(menu,plain=!window.sheetEndpoint&&new URLSearchParams(location.search).get('menu')==='text'){
  if(!window.sheetEndpoint&&menu.some(r=>r.length<5)){
    menu=menu.map((r,i)=>[...r,['ランチ','ディナー','共通'][i%3],'']);
  }
  menuData=menu;
  menu=menu.filter(r=>period==='すべて'||hiddenFeatures.includes('時間帯別メニュー')||!['ランチ','ディナー'].includes(r[4])||r[4]===period);
  const source=photo=>secure(photo)||photos[Number(photo)-1];
  plain=plain||!menu.every(item=>source(item[2]));
  const groups=new Map();
  for(const [name,price,photo,genre,slot,allergens] of menu){
    const key=genre?.trim()||'その他';
    if(!groups.has(key)) groups.set(key,[]);
    groups.get(key).push({name,price,photo,allergens});
  }
  const track=find('main');
  track.replaceChildren();
  track.classList.toggle('priceList',plain);
  for(const [genre,items] of groups){
    const col=element('div','');
    col.className='category';
    const head=element('div',''), rail=element('div','');
    head.className='heading';
    if(plain){
      head.append(element('h3',genre));
      const list=element('dl','');
      for(const {name,price,allergens} of items){
        const entry=element('div','');
        entry.append(element('dt',name),element('dd','¥'+price));
        allergy(entry.firstChild,allergens);
        list.append(entry);
      }
      col.append(head,list);
      track.append(col);
      continue;
    }
    rail.className='rail';
    rail.tabIndex=0;
    rail.setAttribute('aria-label',genre);
    const prev=element('button','←'),next=element('button','→');
    head.append(element('h3',genre),prev,next);
    col.append(head,rail);
    [prev,next].forEach((btn,i)=>{
      btn.setAttribute('aria-label',genre+(i?' 次の商品':' 前の商品'));
      btn.onclick=()=>rail.scrollBy({left:(rail.firstChild.offsetWidth+20)*(i?1:-1),behavior:'smooth'});
    });
    function refresh(){
      prev.disabled=rail.scrollLeft<1;
      next.disabled=rail.scrollLeft+rail.clientWidth>=rail.scrollWidth-1;
      prev.hidden=next.hidden=rail.scrollWidth<=rail.clientWidth;
    }
    rail.onscroll=refresh;
    new ResizeObserver(refresh).observe(rail);
    for(const {name,price,photo,allergens} of items){
      const row=element('div','');
      row.className='product';
      const image=new Image();
      image.alt=name;
      image.loading='lazy';
      image.decoding='async';
      image.fetchPriority='low';
      image.referrerPolicy='no-referrer';
      image.onerror=()=>{if(image.isConnected)renderMenu(menuData,true)};
      image.src=source(photo);
      row.append(image,element('span',name),element('em','¥'+price));
      allergy(row,allergens);
      rail.append(row);
    }
    track.append(col);
  }
  find('#menu').hidden=!menu.length;
  document.querySelectorAll('[href="#menu"]').forEach(a=>a.hidden=!menu.length);
}
const sections={'ヘッダー':'header','メイン画像・コピー':'article','お知らせ':'#news','メニュー':'#menu','店舗紹介':'#about','公式LINE':'#links .line','自由欄':'#links div','店舗情報':'#access','Googleマップ':'#map'};
Object.assign(sections,features);
function visibility(off=[]){
  hiddenFeatures=off;
  if(off.includes('時間帯別メニュー')&&period!=='すべて')find('#periods button')?.click();
  for(const [name,selector] of Object.entries(sections)){
    document.querySelectorAll(selector).forEach(node=>node.classList.toggle('disabledSection',off.includes(name)));
  }
  const visible=node=>node&&!node.hidden&&!node.classList.contains('disabledSection');
  find('#information').hidden=![...find('#links').children].some(visible);
  for(const link of document.querySelectorAll('nav a,article a')){
    link.hidden=!visible(find(link.hash));
  }
  find('nav').hidden=![...document.querySelectorAll('nav a')].some(visible);
}
function notices(news){
  const list=find('#posts');
  list.replaceChildren();
  find('#news').hidden=!news.length;
  const more=element('button','もっと見る ＋');
  more.id='moreNews';
  let count=0;
  function append(amount){
    for(const [date,title,body,type] of news.slice(count,count+amount)){
      const row=element(body?'details':'div','');
      const head=element(body?'summary':'div','');
      head.className='postHead';
      const label=element('strong',title);
      if(type==='重要'||type==='キャンペーン'||(!type&&/臨時休業|営業時間変更/.test(title)))
        label.prepend(element('i',type||'重要'));
      head.append(element('time',date.replaceAll('-','.')),label);
      row.append(head);
      if(body)row.append(element('p',body));
      list.append(row);
      count++;
    }
    if(count<news.length)list.append(more);
    else more.remove();
  }
  more.onclick=()=>append(5);
  append(3);
}
const layouts=['スタンダード','左右分割','写真重視'];
function changeLayout(value){
  const index=Math.max(0,layouts.indexOf(value));
  document.body.dataset.layout=['standard','split','full'][index];
  const order=[['news','menu','about'],['about','news','menu'],['about','menu','news']][index];
  for(const id of order)find('#information').before(document.getElementById(id));
}
const diningTypes=['店内飲食','席予約','テイクアウト','デリバリー','宴会・貸切','ホールケーキ予約'];
function dining(rows=[]){
 const area=find('#dining');
 area.replaceChildren();
 for(const [title,body,url] of rows){
   const card=element('div','');
   card.append(element('h3',title));
   if(body)card.append(element('p',body));
   if(secure(url))card.append(action(['テイクアウト','デリバリー'].includes(title)?'注文する':title==='店内飲食'?'詳細を見る':'予約・相談する',secure(url)));
   area.append(card);
 }
 area.hidden=!area.children.length;
}
function diningOptions(panel){
 const defaults={居酒屋:[0,1,4],バー:[0,1],イタリアン:[0,1,2],カフェ:[0,2],寿司店:[0,1,2],ラーメン店:[0],焼肉店:[0,1,4],カレー店:[0,2,3],ベーカリー:[2],ハンバーガー店:[0,2,3],洋菓子店:[2,5],ピッツェリア:[0,2,3]};
 const enabled=new Set(params.has('service')?params.getAll('service').map(Number):defaults[selectedKind]);
 const box=element('fieldset','');
 box.id='services';
 box.append(element('legend','営業スタイル（複数選択）'));
 const examples=['店内でお召し上がりいただけます。','ご希望の日時と人数をお知らせください。','お持ち帰りの事前注文を承ります。','配達エリアは注文時にご確認ください。','団体でのご利用や貸切もご相談ください。','受取日の3日前までにご相談ください。'];
 function refresh(){
   const url=new URL(location.href);
   url.searchParams.delete('service');
   const rows=[];
   box.querySelectorAll('button').forEach((b,i)=>{
     b.setAttribute('aria-pressed',enabled.has(i));
     if(enabled.has(i)){
       url.searchParams.append('service',i);
       rows.push([diningTypes[i],examples[i]]);
     }
   });
   if(!rows.length)url.searchParams.set('service','none');
   history.replaceState(null,'',url);
   dining(rows);
 }
 diningTypes.forEach((name,i)=>{
   const btn=element('button',name);
   btn.onclick=()=>{if(enabled.has(i))enabled.delete(i);else enabled.add(i);refresh()};
   box.append(btn);
 });
 panel.insertBefore(box,panel.querySelector('fieldset'));
 refresh();
}
function display(data){
  const {info,menu,news,extras,off,services}=data;
  if(![info,menu,news].every(Array.isArray)||info.length<4||!info[0]||!info[1]) throw Error('店舗情報を確認してください');
  if(window.sheetEndpoint){applyTheme(info[4]);changeLayout(info[12]);}
  const kind=info[11]||info[4];
  if(window.sheetEndpoint){if(Object.hasOwn(brands,kind))brand(kind,false);else cafePhotos();}
  if(window.sheetEndpoint){details(info,extras);dining(services)}
  const logo=find('header a');
  if(logo.lastChild?.nodeType===3)logo.lastChild.remove();
  logo.append(info[0]);
  find('summary').textContent='© '+info[0];
  find('footer p').textContent=info.slice(1,4).filter(Boolean).join('\n');
  renderMenu(menu,window.sheetEndpoint?off?.includes('メニュー写真'):undefined);
  notices(news);
  visibility(off);
  if(window.sheetEndpoint)restaurant(data);
}
const brands={

 "寿司店": [
  "鮨 しおり",
  4,
  47,
  "SUSHI　/　NAKAMEGURO",
  "旬を、一貫ずつ。",
  "季節の魚と、ほどける酢飯。",
  "お品書き",
  "Our Story",
  "季節の魚と、ほどける酢飯。",
  "朝の仕入れで決まる、その日のおまかせ。にぎりから巻物まで、食べる速さに合わせてお出しします。",
  "12:00 – 21:00　月曜定休",
  [],
  [],
  [
   [
    "旬のおまかせ",
    3800,
    65,
    "にぎり"
   ],
   [
    "サーモン握り",
    880,
    22,
    "にぎり"
   ],
   [
    "にぎり盛り",
    2400,
    40,
    "にぎり"
   ],
   [
    "本日の握り",
    1800,
    65,
    "にぎり"
   ],
   [
    "彩り巻き",
    980,
    20,
    "巻物"
   ],
   [
    "特製ロール",
    1200,
    66,
    "巻物"
   ],
   [
    "巻物盛り",
    1680,
    20,
    "巻物"
   ],
   [
    "細巻きセット",
    900,
    66,
    "巻物"
   ]
  ]
 ],
 "ラーメン店": [
  "麺処 なぎ",
  38,
  23,
  "RAMEN　/　NAKAMEGURO",
  "一杯に、ひと手間。",
  "湯気の向こうに、だしの香り。",
  "お品書き",
  "Our Story",
  "湯気の向こうに、だしの香り。",
  "朝から炊くスープに、注文ごとにゆで上げる麺。半熟の味玉は店仕込みです。",
  "11:00 – 21:30　火曜定休",
  [],
  [],
  [
   [
    "特製中華そば",
    1150,
    56,
    "らーめん"
   ],
   [
    "味玉そば",
    980,
    42,
    "らーめん"
   ],
   [
    "鶏そば",
    900,
    41,
    "らーめん"
   ],
   [
    "大盛り中華そば",
    1250,
    56,
    "らーめん"
   ],
   [
    "鶏の唐揚げ",
    480,
    58,
    "一品"
   ],
   [
    "唐揚げ小盛り",
    290,
    58,
    "一品"
   ]
  ]
 ],
 "焼肉店": [
  "焼肉 火ノ輪",
  7,
  46,
  "YAKINIKU　/　NAKAMEGURO",
  "火を囲む夜。",
  "厚切り肉を、香ばしく。",
  "お品書き",
  "Our Story",
  "厚切り肉を、香ばしく。",
  "赤身の旨みを引き出す厚さに切り分けます。まずは塩で、次は自家製だれでどうぞ。",
  "17:00 – 23:30　木曜定休",
  [],
  [],
  [
   [
    "おまかせ盛り",
    2480,
    25,
    "焼きもの"
   ],
   [
    "厚切りロース",
    1680,
    64,
    "焼きもの"
   ],
   [
    "特選赤身",
    1480,
    24,
    "焼きもの"
   ],
   [
    "骨付きカルビ",
    1580,
    23,
    "焼きもの"
   ],
   [
    "季節のサラダ",
    650,
    26,
    "サイド"
   ],
   [
    "鶏の唐揚げ",
    580,
    58,
    "サイド"
   ]
  ]
 ],
 "カレー店": [
  "SPICE YARD",
  35,
  33,
  "CURRY　/　NAKAMEGURO",
  "香りを、重ねる。",
  "挽きたてのスパイスと焼きたてのナン。",
  "Menu",
  "Our Story",
  "挽きたてのスパイスと焼きたてのナン。",
  "注文を受けてからナンを焼きます。まろやかなバターの風味と、後から広がる香辛料の余韻をお楽しみください。",
  "11:00 – 20:00　水曜定休",
  [],
  [],
  [
   [
    "バターチキン",
    1080,
    51,
    "カレー"
   ],
   [
    "ナンセット",
    1250,
    52,
    "カレー"
   ],
   [
    "食べ比べセット",
    1680,
    53,
    "カレー"
   ],
   [
    "季節のカレー",
    1180,
    54,
    "カレー"
   ],
   [
    "グリーンサラダ",
    480,
    26,
    "サイド"
   ],
   [
    "スパイスチキン",
    640,
    58,
    "サイド"
   ]
  ]
 ],
 "ベーカリー": [
  "麦と朝",
  41,
  43,
  "BAKERY　/　NAKAMEGURO",
  "朝の、焼きたて。",
  "毎日の食卓に、小さなごちそうを。",
  "Menu",
  "Our Story",
  "毎日の食卓に、小さなごちそうを。",
  "朝一番のクロワッサンから、お昼のサンドイッチまで。小さな窯で日に何度も焼き上げます。",
  "07:30 – 18:00　月曜定休",
  [],
  [],
  [
   [
    "クロワッサン",
    320,
    59,
    "焼きたてパン"
   ],
   [
    "カンパーニュ",
    680,
    60,
    "焼きたてパン"
   ],
   [
    "田舎パン",
    560,
    61,
    "焼きたてパン"
   ],
   [
    "全粒粉パン",
    480,
    60,
    "焼きたてパン"
   ],
   [
    "野菜サンド",
    680,
    62,
    "ランチ"
   ],
   [
    "本日のサラダ",
    580,
    26,
    "ランチ"
   ]
  ]
 ],
 "ハンバーガー店": [
  "STACKS",
  26,
  25,
  "BURGERS　/　NAKAMEGURO",
  "Bite into it.",
  "鉄板で焼く、肉厚のビーフパティ。",
  "Menu",
  "Our Story",
  "鉄板で焼く、肉厚のビーフパティ。",
  "ふっくら焼いたバンズで、熱々のパティと野菜を挟みます。出来たてを両手でどうぞ。",
  "11:00 – 22:00　無休",
  [],
  [],
  [
   [
    "クラシック",
    1180,
    43,
    "バーガー"
   ],
   [
    "ダブル",
    1680,
    45,
    "バーガー"
   ],
   [
    "ベジタブル",
    1050,
    46,
    "バーガー"
   ],
   [
    "ペアセット",
    2580,
    44,
    "バーガー"
   ],
   [
    "フライドチキン",
    580,
    58,
    "サイド"
   ],
   [
    "ハウスサラダ",
    550,
    26,
    "サイド"
   ]
  ]
 ],
 "洋菓子店": [
  "Pâtisserie Lune",
  31,
  29,
  "PÂTISSERIE　/　NAKAMEGURO",
  "小さな、ご褒美。",
  "季節の果実と、手作りのお菓子。",
  "Menu",
  "Our Story",
  "季節の果実と、手作りのお菓子。",
  "旬の果実に合わせてクリームの甘さを調整しています。記念日のホールケーキもご予約いただけます。",
  "10:00 – 19:00　火曜定休",
  [],
  [],
  [
   [
    "ベリーショート",
    680,
    49,
    "ケーキ"
   ],
   [
    "ティラミス",
    620,
    48,
    "ケーキ"
   ],
   [
    "ショコラ",
    650,
    50,
    "ケーキ"
   ],
   [
    "チョコホール",
    3800,
    47,
    "ケーキ"
   ],
   [
    "記念日ケーキ",
    4200,
    47,
    "お持ち帰り"
   ],
   [
    "クロワッサン",
    350,
    59,
    "お持ち帰り"
   ]
  ]
 ],
 "ピッツェリア": [
  "FORNO",
  10,
  9,
  "PIZZERIA　/　NAKAMEGURO",
  "窯から、食卓へ。",
  "香ばしい耳まで楽しむ一枚。",
  "Menu",
  "Our Story",
  "香ばしい耳まで楽しむ一枚。",
  "ゆっくり発酵させた生地を一枚ずつ手で伸ばします。窯から出したばかりの熱々をテーブルへ。",
  "11:30 – 22:00　月曜定休",
  [],
  [],
  [
   [
    "マルゲリータ",
    1450,
    28,
    "ピッツァ"
   ],
   [
    "本日のピッツァ",
    1600,
    27,
    "ピッツァ"
   ],
   [
    "季節のピッツァ",
    1750,
    29,
    "ピッツァ"
   ],
   [
    "窯焼きトマト",
    1500,
    28,
    "ピッツァ"
   ],
   [
    "彩りサラダ",
    750,
    26,
    "前菜とパスタ"
   ],
   [
    "バジルパスタ",
    1300,
    30,
    "前菜とパスタ"
   ],
   [
    "ペンネ",
    1200,
    31,
    "前菜とパスタ"
   ]
  ]
 ]
,
 居酒屋:['炭火酒場 灯り',19,7,'炭火と地酒　／　中目黒','今宵も、\n旨い肴で。','炭火の香りと、季節の一皿。','お品書き','店のこだわり','炭火を囲む、夜のひととき。','香ばしく焼き上げる肉料理と、旬の魚を使った酒の肴。冷えた一杯とともにお楽しみください。','17:00 – 24:00　月曜定休',[['炭火と魚','炭火盛り合わせ','牛の炙り','炭焼きステーキ','炙りサーモン'],['〆の一品','巻き寿司','にぎり盛り','鶏だし麺','味玉ラーメン']],[7,5,6,4,2,22,23,24]],
 イタリアン:['TAVOLA',9,21,'PIZZA  /  PASTA  /  VINO','Ciao,\nTavola!','焼きたてのピッツァを、みんなで。','Il Menu','La Storia','大きなテーブルを囲んで。','香ばしい生地にトマトとチーズをたっぷり。焼きたてのうちに切り分けて、気軽に楽しめる街のトラットリアです。','11:30 – 22:00　火曜定休',[['ピッツァ','マルゲリータ','窯焼きピッツァ','季節のピッツァ','本日のおすすめ'],['一品料理','バジルのパスタ','トマトのペンネ','彩りサラダ','牛のグリル']],[10,9,11,9,12,13,8,6]],
 バー:['BAR NOCTURNE',14,19,'COCKTAILS   /   WHISKY','After\nmidnight.','夜が深まるほどに、ゆっくりと。','Drinks','Our Bar','静かな夜に、一杯を。','樽の香りを楽しむウイスキーから、その日の果実で仕立てるカクテルまで。お好みに合わせてお作りします。','19:00 – 02:00　日曜定休',[['ドリンク','ウイスキー','季節のカクテル','ライムクーラー','飲み比べセット'],['フード','サラダ','グリル','ペンネ','ビーフステーキ']],[14,15,16,15,8,5,13,6]]
};
function brand(name,demo){
 const [title,hero,story,label,heading,lead,menu,about,tag,text,hours,groups,pics]=brands[name];
 document.documentElement.dataset.kind=name;
 heroPhoto(hero);
 for(const [selector,value] of Object.entries({'article b':label,h1:heading,'article p':lead,'#menu h2':menu,'aside h2':about,'aside h3':tag,'aside p':text}))find(selector).textContent=value;
 find('aside p:last-child')?.remove();
 find('aside img').src=asset(story);
 find('aside img').alt=title;
 if(name==='居酒屋'){
  ['こだわり','お品書き','店舗情報'].forEach((v,i)=>document.querySelectorAll('nav a')[i].textContent=v);
  find('article a').textContent='お品書きを見る　↓';
  find('#menu small').textContent='MENU';
  find('aside small').textContent='ABOUT';
  find('footer h2').textContent='店舗情報';
 }
 if(!demo)return;
 const rows=brands[name][13]||groups.flatMap(([genre,...names],g)=>names.map((v,i)=>[v,[1280,980,1580,1380,880,1180,780,980][4*g+i],18+pics[4*g+i],genre]));
 find('header a').append(title);
 find('footer p').textContent=[hours,'東京都目黒区青葉台 1-2-3','中目黒駅から徒歩8分'].join('\n');
 find('body>summary').textContent='© '+title;
 renderMenu(rows);
 find('body>summary').textContent+='　｜　架空店舗の制作サンプル';
}
const themes=new Map([
 ['朱色',['#b52618','#29180e','#fff1d5','#f4deba','#cfad80']],
 ['オリーブ',['#366130','#114737','#fff5d6','#ffdb99','#e5bb87']],
 ['深紫',['#f1c17e','#fff3dc','#100c19','#241830','#614358']],
 ['モカ',['#a65029','#30261e','#faf8f2','#f1ede4','#ded5c9']],
 ['抹茶',['#daf49c','#f4f5da','#163e31','#244f3c','#53725a']],
 ['ネイビー',['#1436be','#122663','#e4eeff','#c3d9ff','#90acf4']],
 ['ローズ',['#aa184d','#681936','#ffe1e6','#ffc7d0','#da8ca1']],
 ['チャコール',['#eabf79','#fbf2df','#161616','#252422','#584e43']]
]);
const legacy=new Map([['居酒屋','朱色'],['イタリアン','オリーブ'],['バー','深紫']]);
const params=new URLSearchParams(location.search);
const original=params.get('theme')||'居酒屋';
const kinds=['居酒屋','カフェ','イタリアン','バー',...Object.keys(brands).filter(k=>brands[k][13])];
let selectedKind=kinds.includes(params.get('kind'))?params.get('kind'):legacy.has(original)?original:'カフェ';
function applyTheme(name){
  const key=legacy.get(name)||name;
  const colors=themes.get(key)||themes.get('モカ');
  document.documentElement.dataset.theme=themes.has(key)?key:'モカ';
  ['accent','ink','paper','soft','line'].forEach((k,i)=>document.documentElement.style.setProperty('--'+k,colors[i]));
  document.querySelectorAll('#palette div button').forEach(b=>b.setAttribute('aria-pressed',b.textContent===key));
}
if(!window.sheetEndpoint){
  const panel=element('details','');
  panel.id='palette';
  const summary=element('summary','業態・配色を試す');
  const label=element('label','業態');
  const select=element('select','');
  for(const kind of kinds)select.add(new Option(kind,kind,false,kind===selectedKind));
  label.append(select);
  const mode=element('label','メニュー形式');
  const layout=element('select','');
  layout.id='menuMode';
  layout.add(new Option('写真付き・横スクロール','photos'));
  layout.add(new Option('写真なし・価格表','text'));
  layout.value=params.get('menu')==='text'?'text':'photos';
  mode.append(layout);
  layout.onchange=()=>{
    const u=new URL(location.href);
    u.searchParams.set('menu',layout.value);
    history.replaceState(null,'',u);
    renderMenu(menuData,layout.value==='text');
    visibility([...panel.querySelectorAll('input:not(:checked)')].map(c=>c.value));
    find('#menu').scrollIntoView();
  };
  const styleLabel=element('label','レイアウト');
  const styleSelect=element('select','');
  styleSelect.id='layout';
  for(const name of layouts)styleSelect.add(new Option(name,name));
  if(layouts.includes(params.get('layout')))styleSelect.value=params.get('layout');
  changeLayout(styleSelect.value);
  styleSelect.onchange=()=>{
    changeLayout(styleSelect.value);
    const u=new URL(location.href);
    u.searchParams.set('layout',styleSelect.value);
    history.replaceState(null,'',u);
    window.scrollTo(0,0);
  };
  styleLabel.append(styleSelect);
  panel.append(summary,styleLabel,label,mode,element('strong','配色'));
  const grid=element('div','');
  panel.append(grid);
  function url(kind,color){
    const u=new URL(location.href);
    u.searchParams.set('kind',kind);
    u.searchParams.set('theme',color);
    return u;
  }
  select.onchange=()=>{
    selectedKind=select.value;
    const next=url(selectedKind,document.documentElement.dataset.theme);
    next.hash='';
    history.replaceState(null,'',next);
    showShop();
    find('#services').remove();
    diningOptions(panel);
    const times=window.demoHours.split('　');
    find('#hours').querySelectorAll('span').forEach((node,i)=>{
      node.textContent=times[1]?.startsWith('月火水木金土日'[i])?'定休日':times[0];
    });
    visibility(hiddenFeatures);
    window.scrollTo(0,0);
  };
  for(const [name,[accent,ink,paper]] of themes){
    const choice=element('button',name);
    const sample=element('i','');
    sample.style.background='linear-gradient(90deg,'+ink+' 33%,'+accent+' 33% 66%,'+paper+' 66%)';
    choice.prepend(sample);
    choice.onclick=()=>{
      applyTheme(name);
      history.replaceState(null,'',url(selectedKind,name));
    };
    grid.append(choice);
  }
  document.body.append(panel);
  applyTheme(original);
}
if(window.sheetEndpoint){
  document.body.classList.add('pending');
  find('#sync').hidden=false;
  (window.loadStore ? loadStore() : fetch(window.sheetEndpoint,{cache:'no-store',credentials:'omit',signal:AbortSignal.timeout(12000)}).then(r=>r.json()))
    .then(data=>{display(data);document.body.classList.remove('pending');find('#sync').hidden=true})
    .catch(e=>{console.error(e);find('#sync').textContent='最新情報を取得できませんでした。時間をおいて再読み込みしてください。'});
}
const defaults=['header a','nav','article','aside','#menu h2','#menu small','footer h2','footer p','body>summary'].map(selector=>[selector,find(selector).cloneNode(true)]);
function showShop(){
 for(const [selector,node] of defaults)find(selector).replaceWith(node.cloneNode(true));
 delete document.documentElement.dataset.kind;
 period='すべて';
 find('#periods').querySelectorAll('button').forEach((btn,i)=>btn.setAttribute('aria-pressed',i===0));
 if(Object.hasOwn(brands,selectedKind))brand(selectedKind,true);
 else {
   cafePhotos();
   renderMenu([["アメリカーノ", 550, 13, "コーヒー"], ["アイスコーヒー", 580, 6, "コーヒー"], ["深煎りブレンド", 580, 5, "コーヒー"], ["ハンドドリップ", 620, 9, "コーヒー"], ["カフェラテ", 600, 16, "ラテ"], ["アイスラテ", 620, 14, "ラテ"], ["ハニーラテ", 680, 12, "ラテ"], ["ペアラテ", 1100, 2, "ラテ"], ["クロワッサン", 350, 18, "パン・朝食"], ["カンパーニュ", 380, 3, "パン・朝食"], ["エッグトースト", 750, 15, "パン・朝食"], ["フレンチトースト", 880, 7, "パン・朝食"]]);
 }
 const name=find('header a').textContent;
 window.demoHours=find('footer p').firstChild.textContent.split('\n')[0];
 document.title=name+'｜中目黒の店舗サンプル';
 if(!find('#map iframe'))details([name,'','中目黒','','','','中目黒駅',document.title],[['お支払い方法','現金・クレジットカード・交通系ICをご利用いただけます。']],true);
}
if(!window.sheetEndpoint)showShop();
if(!window.sheetEndpoint){
  notices([["2026-09-01", "臨時休業のお知らせ", "9月8日（火）は設備点検のため休業いたします。", "重要"], ["2026-09-05", "秋の新メニューが登場", "旬の素材を使った期間限定メニューをご用意しました。"], ["2026-09-03", "ご来店特典のご案内", "9月末まで、ご注文時に公式LINEのクーポンをご提示ください。", "キャンペーン"], ["2026-08-28", "貸切のご相談", "人数とご希望の時間をお知らせください。"], ["2026-08-24", "新しいドリンクのご紹介", "季節の果実を使ったドリンクが加わりました。"], ["2026-08-20", "夏季休業のご案内", "8月13日から15日までお休みします。"], ["2026-08-16", "お支払い方法について", "交通系ICが利用できるようになりました。"], ["2026-08-12", "公式LINEを始めました", "新メニューや営業日をご案内します。"], ["2026-08-08", "スタッフ募集", "募集要項は店頭でご確認ください。"], ["2026-08-04", "ホームページを公開しました", "今後はこちらで最新情報をお届けします。"]]);
  const panel=find('#palette');
  panel.querySelector('summary').textContent='レイアウト選択・シート出力';
  const box=element('fieldset','');
  box.append(element('legend','表示設定（見本）'));
  for(const name of Object.keys(sections)){
    const label=element('label',name);
    const check=document.createElement('input');
    check.type='checkbox';
    check.value=name;
    check.checked=!params.getAll('off').includes(name);
    check.onchange=()=>visibility([...box.querySelectorAll('input:not(:checked)')].map(c=>c.value));
    label.prepend(check);
    box.append(label);
  }
  const save=element('button','↓ 入力フォームを出力（Excel）');
  save.id='export';
  const status=element('output','Google スプレッドシートで開けます');
  panel.append(box,save,status);
  diningOptions(panel);
  function syncFlags(){
    const off=[...box.querySelectorAll('input:not(:checked)')].map(c=>c.value);
    visibility(off);
    const u=new URL(location.href);
    u.searchParams.delete('off');
    for(const name of off)u.searchParams.append('off',name);
    history.replaceState(null,'',u);
  }
  box.onchange=syncFlags;
  syncFlags();
  save.onclick=async()=>{
    save.disabled=true;
    try{status.textContent='シートを準備中…';await loadExport();await exportSheet();status.textContent='出力しました。黄色い欄にご入力ください。'}
    catch(err){console.error(err);status.textContent='出力に失敗しました。再読み込みしてください。'}
    finally{save.disabled=false}
  };
}

if(!window.sheetEndpoint){
 const times=window.demoHours;
 window.demoHours=times;
 const [time,closed]=times.split('　');
 restaurant({
   hours:Array.from('月火水木金土日',day=>[day+'曜日',closed?.startsWith(day)?'定休日':time]),
   facilities:[['座席数','32席'],['個室','4名用 2室'],['駐車場','近隣に有料駐車場あり']],
   payments:[['現金'],['クレジットカード','VISA / Mastercard'],['交通系IC'],['QR決済','PayPay']],
   gallery:[['店内',19],['テーブル席',20],['カウンター',21]],
   plans:[['季節のコース','¥4,500 / 人','前菜からデザートまで全6品。2名様から、前日までのご予約で承ります。'],['飲み放題プラン','¥2,000 / 人','コースに追加できます。120分制、終了30分前にラストオーダー。']],
   off:params.getAll('off')
 },true);
}
document.documentElement.classList.remove('boot');

if(!window.sheetEndpoint){
 const panel=find('#palette');
 const outside=element('div','');
 outside.id='panelOutside';
 panel.after(outside);
 outside.onclick=()=>{panel.open=false};
 document.addEventListener('keydown',event=>{
   if(event.key==='Escape'&&panel.open){
     panel.open=false;
     panel.querySelector('summary').focus();
   }
 });
}
