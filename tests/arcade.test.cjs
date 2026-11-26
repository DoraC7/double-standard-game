const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const root=path.resolve(__dirname,'..');
const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
const scripts=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m=>m[1]);
const markup=[...html.matchAll(/<a class="card"[^>]*>[\s\S]*?<\/a>/g)].map(m=>m[0]);
const attr=(text,key)=>text.match(new RegExp(`${key}="([^"]*)"`))?.[1];
const categories=[...html.match(/<select id="catalog-play">([^]*?)<\/select>/)[1].matchAll(/value="([^"]+)"/g)].map(m=>m[1]);
const catalogContext={window:{}};
vm.runInNewContext(fs.readFileSync(path.join(root,'lobby-catalog-data.js'),'utf8'),catalogContext);
const catalog=catalogContext.window.lobbyCatalog;
function node(){return {textContent:'',value:'',hidden:false,dataset:{},style:{},attrs:{},listeners:{},classList:{toggle(){},add(){},remove(){}},setAttribute(k,v){this.attrs[k]=v;},getAttribute(k){return this.attrs[k];},addEventListener(k,f){this.listeners[k]=f;},replaceChildren(...items){this.children=items;},append(){},after(){},add(){},focus(){},cloneNode(){return node();}};}
function boot({dialogAPI=true}={}){
 const cards=markup.map(m=>{const n=node();n.dataset.tags=attr(m,'data-tags');n.attrs.href=attr(m,'href');const title={textContent:m.match(/<h3>(.*?)<\/h3>/)[1]};const image=node();image.attrs.src=attr(m,'src');const art={querySelector:()=>image};n.querySelector=q=>q==='h3'?title:q==='.art'?art:Object.assign(node(),{textContent:'description'});n.querySelectorAll=()=>[node()];return n;});
 const ids=Object.fromEntries([...html.matchAll(/id="([^"]+)"/g)].map(m=>[m[1],node()]));
 ids.cards.querySelectorAll=()=>cards;
 if(dialogAPI){ids['pick-dialog'].showModal=()=>{};ids['pick-dialog'].close=()=>{};}
 const context={document:{getElementById:id=>ids[id],createElement:node},window:{lobbyCatalog:catalog},location:{},Option:function(){},getComputedStyle:()=>({backgroundColor:'green'}),Math};
 vm.runInNewContext(fs.readFileSync(path.join(root,'lobby-catalog.js'),'utf8'),context);
 return {cards,ids,context,filter:name=>{ids['catalog-play'].value=name;ids['catalog-play'].listeners.change();}};
}
test('every lobby card has valid local links, artwork, metadata and classifications',()=>{
 assert.ok(markup.length>=9);
 const links=new Set();
 for(const m of markup){
  const href=attr(m,'href');assert.match(href,/^[\w-]+\.html$/);assert.ok(!links.has(href));links.add(href);assert.ok(fs.existsSync(path.join(root,href)),href);
  const image=attr(m,'src');assert.match(image,/^[\w-]+\.svg$/);assert.ok(fs.existsSync(path.join(root,image)),image);
  const tags=attr(m,'data-tags');assert.ok(tags);for(const tag of tags.split(' '))assert.ok(categories.includes(tag),tag);
  assert.match(m,/<h3>[^<]+<\/h3>/);assert.match(m,/class="description">[^<]+/);assert.match(m,/class="meta"><span>[^<]+/);
 }
 assert.ok(categories.includes('learn'));
});
test('catalog metadata covers each card, with valid subjects and chronological dates',()=>{
 assert.deepEqual(Object.keys(catalog).sort(),markup.map(m=>attr(m,'href')).sort());
 for(const [topic,published,updated] of Object.values(catalog)){
  assert.match(topic,/^(tech|study|life|skills|play)$/);
  if(published)assert.match(published,/^\d{4}-\d{2}-\d{2}$/);
  if(updated){assert.match(updated,/^\d{4}-\d{2}-\d{2}$/);assert.ok(updated>=published);}
 }
});
test('play filters announce visible count and use the derived total',()=>{
 const app=boot();
 for(const category of categories){
  app.filter(category);
  const visible=app.cards.filter(c=>!c.hidden);
  assert.equal(visible.length,app.cards.filter(c=>c.dataset.tags.split(' ').includes(category)).length);
  assert.equal(app.ids['result-count'].textContent,`${visible.length} / ${app.cards.length} 款遊戲`);
 }
});
test('recommendation follows active category, reshuffles without repeating and announces only the new name',()=>{
 const app=boot();for(const category of categories){app.filter(category);app.ids.surprise.listeners.click();assert.equal(app.ids['pick-announcement'].textContent,'');let previous=app.ids['pick-play'].href;for(let i=0;i<5;i++){app.ids['pick-again'].listeners.click();const chosen=app.cards.find(c=>c.attrs.href===app.ids['pick-play'].href);assert.ok(chosen);assert.equal(chosen.hidden,false);assert.notEqual(app.ids['pick-play'].href,previous);previous=app.ids['pick-play'].href;assert.equal(app.ids['pick-announcement'].textContent,`推薦：${app.ids['pick-title'].textContent}`);assert.ok(!app.ids['pick-context'].textContent.includes('undefined'));}}
});
test('an empty search disables recommendation; clearing restores the full list',()=>{
 const app=boot();
 app.ids['catalog-search'].value='xyz-no-match';
 app.ids['catalog-search'].listeners.input();
 assert.equal(app.ids.surprise.disabled,true);
 app.ids.surprise.listeners.click();
 assert.equal(app.ids['pick-play'].href,undefined);
 app.ids['catalog-clear'].listeners.click();
 assert.equal(app.cards.filter(c=>!c.hidden).length,app.cards.length);
});
test('without dialog API recommendations navigate directly to a matching game',()=>{
 const app=boot({dialogAPI:false});app.filter('learn');app.ids.surprise.listeners.click();assert.equal(app.ids['pick-dialog'].hidden,true);assert.ok(app.cards.some(c=>!c.hidden&&c.attrs.href===app.context.location.href));
});
test('legacy result redirect preserves search and hash',()=>{
 let url;vm.runInNewContext(scripts[0],{location:{hash:'#r=sample',search:'?from=old',replace:u=>url=u}});assert.equal(url,'double-standard.html?from=old#r=sample');
 url=undefined;vm.runInNewContext(scripts[0],{location:{hash:'#other',search:'',replace:u=>url=u}});assert.equal(url,undefined);
});
