const features={'時間帯別メニュー':'#periods','アレルギー情報':'.allergy','コース':'#plans','店内写真':'#gallery','曜日別営業時間':'#hours','設備・座席':'#facilities','支払い方法':'#payments'};
let period='すべて', hiddenFeatures=[];
function language(rows,off){
 if(off.includes('多言語切替'))return;
 const picker=find('#language');
 const choices=[['en','English'],['zh','中文'],['ko','한국어']];
 const dictionaries=new Map();
 for(const [index,[code,label]] of choices.entries()){
  const entries=new Map();
  for(const row of rows){
   const key=String(row[0]||'').trim();
   const value=String(row[index+1]||'').trim();
   if(key&&value)entries.set(key,value);
  }
  if(!entries.size)continue;
  dictionaries.set(code,entries);
  picker.add(new Option(label,code));
 }
 if(!dictionaries.size)return;
 picker.hidden=false;
 picker.onchange=()=>{
   const url=new URL(location.href);
   url.searchParams.set('lang',picker.value);
   location.assign(url);
 };
 const code=new URL(location.href).searchParams.get('lang');
 if(!dictionaries.has(code))return;
 picker.value=code;
 document.documentElement.lang=code;
 const dict=dictionaries.get(code);
 function translate(node){
  if(node.nodeType===Node.TEXT_NODE){
   if(!node.parentElement||node.parentElement.closest('script,style,#palette,#language'))return;
   node.data=node.data.split('\n').map(line=>dict.get(line.trim())||line).join('\n');
  }else if(node.nodeType===Node.ELEMENT_NODE){
   for(const child of node.childNodes)translate(child);
  }
 }
 translate(document.body);
 new MutationObserver(events=>{
  for(const event of events)for(const node of event.addedNodes)translate(node);
 }).observe(document.body,{childList:true,subtree:true});
}
function allergy(parent,value){

 const tip=element('small',value?'アレルゲン：':'アレルゲン未確認');
 if(value)tip.append(element('span',value));
 tip.className='allergy';
 parent.append(tip);
}
function restaurant({hours=[],facilities=[],payments=[],gallery=[],plans=[],dictionary=[],off=[]},demo=false){
 hiddenFeatures=off;
 const types=['すべて',...['ランチ','ディナー'].filter(k=>menuData.some(r=>r[4]===k))];
 const tabs=find('#periods');
 tabs.hidden=types.length<2;
 for(const type of types){
  const b=element('button',type);
  b.setAttribute('aria-pressed',type===period);
  b.onclick=()=>{
   period=type;
   for(const btn of tabs.children)btn.setAttribute('aria-pressed',btn===b);
   renderMenu(menuData,find('#menuMode')?.value==='text'||off.includes('メニュー写真'));
   visibility(hiddenFeatures);
  };
  tabs.append(b);
 }
 for(const [id,rows] of [['hours',hours],['facilities',facilities],['payments',payments],['plans',plans],['gallery',gallery]]){
  const box=find('#'+id),list=box.lastElementChild;
  box.hidden=!rows.length;
  for(const [a,b,c,d] of rows){
   const row=element('div','');
   if(id==='gallery'){
    const src=secure(b)||(demo?asset(b):'');
    if(!src)continue;
    const img=new Image();img.alt=a;img.src=src;img.loading='lazy';
    img.onerror=()=>{row.remove();if(!list.childElementCount)box.hidden=true};
    const btn=element('button','');btn.append(img,element('span',a));
    btn.onclick=()=>{
     const dialog=find('#zoom');
     dialog.querySelector('img').src=demo?asset(b,1440):src;
     dialog.querySelector('img').alt=a;
     dialog.showModal();
    };
    row.append(btn);
   }else if(id==='plans'){
    row.append(element('h3',a),element('strong',b),element('p',c||''));
    if(secure(d))row.append(action('予約する',secure(d)));
   }else if(id==='payments'){
    row.append(element('span',a));
    if(b)row.append(element('small',b));
   }else row.append(element('strong',a),element('span',b));
   list.append(row);
  }
  if(!list.childElementCount)box.hidden=true;
 }
 visibility(off);
 language(dictionary,off);
}
const zoomDialog=document.getElementById('zoom');
zoomDialog.addEventListener('click',event=>{
 if(event.target!==zoomDialog)return;
 const box=zoomDialog.getBoundingClientRect();
 if(event.clientX<box.left||event.clientX>box.right||event.clientY<box.top||event.clientY>box.bottom)zoomDialog.close();
});
