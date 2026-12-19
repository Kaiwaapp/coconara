function secure(value){
  try{
    const url=new URL(value);
    if(url.protocol==='https:'&&!url.username&&!url.password)return url.href;
  }catch{}
  return '';
}
function action(label,url){
  const a=element('a',label+'　↗');
  a.href=url;
  a.target='_blank';
  a.rel='noopener noreferrer';
  return a;
}
function details(info,extras=[],demo=false){
  const [name,,address,,palette,line,map,title,description,canonical,image,theme=palette]=info;
  const list=find('#links');
  list.replaceChildren();
  if(demo||secure(line)){
    const btn=demo?element('span','LINE 友だち追加（見本）'):action('LINE 友だち追加',secure(line));
    btn.className='line';
    list.append(btn);
  }
  for(const [heading,body,label,url] of extras){
    const row=element('div','');
    row.append(element('h3',heading));
    if(body)row.append(element('p',body));
    if(secure(url))row.append(action(label||heading,secure(url)));
    list.append(row);
  }
  find('#information').hidden=!list.children.length;
  const area=find('#map');
  area.replaceChildren();
  area.hidden=!map?.trim();
  if(!area.hidden){
    const query=encodeURIComponent(map.trim());
    const frame=document.createElement('iframe');
    frame.title=demo?'中目黒駅周辺の参考地図':name+'の地図';
    frame.loading='lazy';
    frame.src='https://www.google.com/maps?q='+query+'&hl=ja&output=embed';
    frame.allowFullscreen=true;
    if(demo)area.append(element('p','参考地図（架空店舗のため中目黒駅周辺を表示）'));
    const link=action('Google マップで開く','https://www.google.com/maps/search/?api=1&query='+query);
    link.textContent='Google マップで開く';
    link.insertAdjacentHTML('beforeend','<svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M14 4h6v6M20 4 10 14M10 5H5a1 1 0 0 0-1 1v13a1 1 0 0 0 1 1h13a1 1 0 0 0 1-1v-5"/></svg>');
    area.append(frame,link);
  }
  document.title=title||[name,address].filter(Boolean).join('｜');
  const desc=description||name+'。'+find('article p').textContent;
  find('meta[name=description]').content=desc;
  const page=secure(canonical);
  for(const [property,value] of Object.entries({title:document.title,description:desc,url:page,image:secure(image)})){
    const tag=find('meta[property="og:'+property+'"]');
    if(value)tag.content=value;
    else tag.removeAttribute('content');
  }
  if(page)find('link[rel=canonical]').href=page;
  if(!demo)find('#schema').textContent=JSON.stringify({'@context':'https://schema.org','@type':['ベーカリー','洋菓子店'].includes(theme)?'Bakery':theme==='バー'?'BarOrPub':Object.hasOwn(brands,theme)?'Restaurant':'CafeOrCoffeeShop',name,address:address||undefined,description:desc,url:page||undefined,image:secure(image)||undefined});
}
