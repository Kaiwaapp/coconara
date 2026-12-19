function publishedURL(input){
 const u=new URL(input);
 if(u.origin!=='https://docs.google.com'||!/^\/spreadsheets\/d\/e\/[\w-]+\/pub$/.test(u.pathname)||!/^\d+$/.test(u.searchParams.get('gid')||'')||u.searchParams.get('output')!=='csv'||u.searchParams.get('single')!=='true')throw Error('公開用タブのCSVリンクを選択してください');
 return u.href;
}
function parseStore(text){
 const rows=[];let row=[],v='',quoted=false,closed=false;
 const ok=x=>{if(!x)throw Error('公開用CSVの形式や入力内容を確認してください')};
 ok(text.length<4000000);
 text=text.replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n')+'\n';
 for(let i=0;i<text.length;i++){
  const c=text[i];
  if(quoted){
   if(c!=='"')v+=c;
   else if(text[i+1]==='"'){v+='"';i++}
   else {quoted=false;closed=true}
  }else if(c===','||c==='\n'){
   row.push(v.trim());v='';closed=false;
   if(c==='\n'){if(row.some(Boolean))rows.push(row);row=[]}
  }else if(c==='"'){ok(!v&&!closed);quoted=true}
  else{ok(!closed);v+=c}
 }
 ok(!quoted&&rows.shift()?.[0]==='SHOP_V1'&&rows.pop()?.[0]==='END_V1');
 const data={off:[]},flags=[];
 const names=['ヘッダー','メイン画像・コピー','お知らせ','メニュー','店舗紹介','公式LINE','自由欄','店舗情報','Googleマップ','メニュー写真','時間帯別メニュー','アレルギー情報','コース','店内写真','曜日別営業時間','設備・座席','支払い方法','多言語切替'];
 const today=new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Tokyo'}).format(new Date());
 for(const [key,end] of Object.entries({info:14,flag:19,menu:101,news:51,extras:21,services:7,hours:8,facilities:21,payments:21,gallery:31,plans:21,dictionary:201})){
  const list=key==='flag'?flags:(data[key]=[]);
  for(let i=2;i<=end;i++){
   const r=rows.shift();ok(r&&r.shift()===key+i&&r.length<=6&&!r.some(x=>/^#(REF!|VALUE!|N\/A|DIV\/0!|NAME\?|ERROR!|NUM!)/.test(x)));
   while(r.length<6)r.push('');
   if(key==='info'||key==='flag'){list.push(r[0]);continue}
   if(!r.some(Boolean))continue;
   ok(r[0]);
   if(key==='menu')ok(/^\d{1,9}$/.test(r[1]));
   if(key==='news'){
    ok(r[1]&&/^\d{4}-\d\d-\d\d$/.test(r[0])&&(!r[4]||/^\d{4}-\d\d-\d\d$/.test(r[4])));
    if(r[0]>today||(r[4]&&r[4]<today))continue;
   }
   list.push(r);
  }
 }
 ok(!rows.length&&data.info[0]&&data.info[1]&&data.info[2]);
 flags.forEach((v,i)=>{ok(['表示','非表示'].includes(v));if(v==='非表示')data.off.push(names[i])});
 data.news.sort((a,b)=>(b[3]==='重要')-(a[3]==='重要')||b[0].localeCompare(a[0]));
 return data;
}
async function getCSV(url){
 const res=await fetch(publishedURL(url),{cache:'no-store',credentials:'omit',signal:AbortSignal.timeout(8000)});
 if(!res.ok)throw Error('CSV取得失敗');
 return res.text();
}
async function loadStore(){
 const key='shop-v1:'+window.sheetEndpoint;
 try{
  const text=await getCSV(window.sheetEndpoint),data=parseStore(text);
  try{localStorage.setItem(key,text)}catch{}
  return data;
 }catch{
  const warning=document.createElement('div');
  warning.style.cssText='padding:14px;background:#fff1dc;color:#542300;text-align:center';
  warning.textContent='保存済みの情報を表示しています。価格・営業時間は店舗にご確認ください。';
  document.body.prepend(warning);
  try{return parseStore(localStorage.getItem(key))}catch{return parseStore(window.initialCSV)}
 }
}
if(typeof module!=='undefined')module.exports={parseStore,getCSV,publishedURL};
