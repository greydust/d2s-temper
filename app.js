import {solve} from './solver.js';
import {itemConfiguration} from './item-model.js';
const $=id=>document.getElementById(id);
const storageKey='d2s-temper-undo-v2';
const number=n=>new Intl.NumberFormat(undefined,{maximumFractionDigits:2}).format(n);
const escape=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let database,rarity='unique',result=null,snapshot=null,records=[],matches=[],activeOption=-1;
function options(el,values){el.replaceChildren(...values.map(([value,label])=>{const o=document.createElement('option');o.value=value;o.textContent=label;return o;}));}
function selected(){const index=$('item').dataset.index;return index===undefined?undefined:database.items[Number(index)];}
function matchingItems(query=''){
  return database.items.map((item,index)=>({item,index})).filter(({item})=>item.rarity===rarity&&item.slot===$('slot').value&&item.name.toLowerCase().includes(query.toLowerCase())).sort((a,b)=>a.item.name.localeCompare(b.item.name));
}
function showItems(query=''){
  matches=matchingItems(query);activeOption=-1;
  $('item-options').innerHTML=matches.length?matches.map(({item,index})=>`<div role="option" id="item-option-${index}" data-index="${index}" aria-selected="${String($('item').dataset.index===String(index))}">${escape(item.name)}</div>`).join(''):'<div class="no-items">No matching items</div>';
  $('item-options').hidden=false;$('item').setAttribute('aria-expanded','true');$('item').removeAttribute('aria-activedescendant');
}
function closeItems(){
  $('item-options').hidden=true;$('item').setAttribute('aria-expanded','false');$('item').removeAttribute('aria-activedescendant');activeOption=-1;
}
function chooseItem(index){
  const item=database.items[index];
  if(!item)return;
  $('item').dataset.index=String(index);$('item').value=item.name;closeItems();itemChanged();
}
function slots(){
  options($('slot'),[...new Set(database.items.filter(i=>i.rarity===rarity).map(i=>i.slot))].sort().map(s=>[s,s]));items();
}
function items(){
  const first=matchingItems()[0];
  if(first)chooseItem(first.index);
  else{delete $('item').dataset.index;$('item').value='';closeItems();itemChanged();}
}
function itemChanged(){
  $('additional-affixes').value='0';calculate();
}
function configuration(){
  const item=rarity==='rare'?{lines:Array.from({length:Number($('rare-count').value)},()=>({label:'Eligible affix'})),extraAffixBases:[]}:selected();
  const additional=rarity==='rare'?0:Number($('additional-affixes').value);
  if(rarity!=='rare'&&$('additional-affixes').value.trim()==='')throw new Error('Enter the number of additional affixes (0 if none).');
  return itemConfiguration(item,additional);
}
function setRarity(value){
  rarity=value;closeItems();
  document.querySelectorAll('[data-rarity]').forEach(b=>{const active=b.dataset.rarity===value;b.classList.toggle('active',active);b.setAttribute('aria-pressed',String(active));});
  $('catalogue-fields').hidden=value==='rare';$('rare-fields').hidden=value!=='rare';
  if(value==='rare'){$('additional-affixes').value='0';calculate();}else slots();
}
function calculate(){
  try{
    const config=configuration(),item=rarity==='rare'?null:selected();
    $('additional-field').hidden=!config.eligible;$('additional-affixes').max=config.maxAdditional;
    $('item-meta').textContent=item?[item.base,item.set,item.runes?.join(' · ')].filter(Boolean).join(' / '):'';
    result=solve(config.lineCount,config.cap);
    $('eligible-count').textContent=config.lineCount;
    $('temper-cap').textContent=config.cap;
    $('cost').textContent=number(result.cost);
    $('temper-cost').textContent=number(result.temperCost);
    $('clear-cost').textContent=number(result.clearCost);
    $('undo-cost').textContent=number(result.undoCost);
    $('cost-goal').textContent=`All ${config.cap} tempers on one affix, before Hellforge`;
    $('strategy').textContent=`Keep every hit on the affix you want. If the first temper hits another affix, use Clear for 1 essence and try again. Once you have a hit you want to keep, use Undo for 3 essences on any off-target hit. Stop at ${config.cap} hits on your affix.`;
    const properties=item?.affixes||[];
    const extra=rarity==='rare'?[]:config.affixes.slice(item.lines.length).map(label=>({label,eligible:true}));
    $('affix-list').innerHTML=[...properties,...extra].map(a=>`<li><span>${escape(a.label)}</span><span class="eligibility ${a.eligible?'eligible':''}">${a.eligible?'Eligible':'Not eligible'}</span></li>`).join('');
    $('affixes-panel').hidden=rarity==='rare';
    snapshot={rarity,slot:$('slot').value,additionalAffixes:rarity==='rare'?0:Number($('additional-affixes').value),lines:config.lineCount,cap:config.cap,name:item?.name||`Rare item · ${config.lineCount} affixes`};
    document.querySelector('.results').hidden=false;
    $('error').textContent='';$('save-message').textContent='';
  }catch(e){$('error').textContent=e.message;result=null;snapshot=null;document.querySelector('.results').hidden=true;$('affixes-panel').hidden=true;}
}
function loadRecords(){
  try{
    const value=JSON.parse(localStorage.getItem(storageKey)||'[]');
    records=Array.isArray(value)?value.filter(x=>x&&typeof x.id==='string'&&typeof x.name==='string'&&Number.isInteger(x.lines)&&x.lines>=1&&x.lines<=64&&Number.isInteger(x.cap)&&x.cap>=1&&x.cap<=10&&['unique','set','runeword','rare'].includes(x.rarity)).map(x=>({...x,cost:solve(x.lines,x.cap).cost})):[];
  }catch{records=[];$('save-message').textContent='Could not read saved plans.';}
  renderSaved();
}
function renderSaved(){
  $('saved-plans').innerHTML=records.length?records.map(r=>`<article class="saved-card"><span class="eyebrow">${escape(r.rarity)} / ${escape(r.lines)} ELIGIBLE AFFIXES</span><h3>${escape(r.name)}</h3><p>One affix · ${escape(r.cap)} / ${escape(r.cap)} tempers</p><strong>${number(r.cost)} <small>essences</small></strong><div><button data-open="${escape(r.id)}">Open plan</button><button data-delete="${escape(r.id)}" aria-label="Delete ${escape(r.name)} plan">Delete</button></div></article>`).join(''):'<div class="empty-ledger">No saved plans yet.</div>';
}
function persist(next){
  try{localStorage.setItem(storageKey,JSON.stringify(next));records=next;renderSaved();return true;}
  catch{$('save-message').textContent='Browser storage is unavailable or full.';return false;}
}
$('item').addEventListener('focus',()=>{showItems();$('item').select();});
$('item').addEventListener('click',()=>{if($('item-options').hidden)showItems();if(selected())$('item').select();});
$('item').addEventListener('input',()=>{delete $('item').dataset.index;itemChanged();showItems($('item').value);});
$('item-toggle').addEventListener('mousedown',e=>e.preventDefault());
$('item-toggle').addEventListener('click',()=>{if(!$('item-options').hidden)closeItems();else{$('item').focus();showItems();$('item').select();}});
$('item-options').addEventListener('mousedown',e=>e.preventDefault());
$('item-options').addEventListener('click',e=>{const option=e.target.closest('[data-index]');if(option)chooseItem(Number(option.dataset.index));});
$('item').addEventListener('keydown',e=>{
  if(e.key==='Escape'){closeItems();return;}
  if(e.key==='ArrowDown'||e.key==='ArrowUp'){
    e.preventDefault();if($('item-options').hidden)showItems(selected()?'':$('item').value);
    if(!matches.length)return;
    activeOption=activeOption<0?(e.key==='ArrowDown'?0:matches.length-1):(activeOption+(e.key==='ArrowDown'?1:-1)+matches.length)%matches.length;
    const id='item-option-'+matches[activeOption].index;$('item').setAttribute('aria-activedescendant',id);
    for(const option of $('item-options').querySelectorAll('[role="option"]'))option.classList.toggle('highlighted',option.id===id);
    $(id).scrollIntoView({block:'nearest'});
  }else if(e.key==='Enter'&&!$('item-options').hidden){e.preventDefault();const option=matches[activeOption<0?0:activeOption];if(option)chooseItem(option.index);}
});
document.addEventListener('click',e=>{if(!e.target.closest('.item-picker'))closeItems();});
$('item').addEventListener('blur',closeItems);
$('save').addEventListener('click',()=>{
  if(!snapshot)return;
  if(persist([{...snapshot,cost:result.cost,id:crypto.randomUUID(),savedAt:new Date().toISOString(),version:database.version},...records]))$('save-message').textContent='Saved.';
});
$('saved-plans').addEventListener('click',e=>{
  const del=e.target.closest('[data-delete]'),open=e.target.closest('[data-open]');
  if(del){persist(records.filter(r=>r.id!==del.dataset.delete));return;}
  if(!open)return;
  const r=records.find(x=>x.id===open.dataset.open);setRarity(r.rarity);
  if(r.rarity==='rare'){
    if(r.lines<3||r.lines>10){$('error').textContent='This saved rare plan has an affix count outside 3–10.';return;}
    $('rare-count').value=r.lines;
  }
  else{
    $('slot').value=r.slot;items();
    const idx=database.items.findIndex(x=>x.name===r.name&&x.slot===r.slot&&x.rarity===r.rarity);
    if(idx<0){$('error').textContent='Saved item not found.';return;}
    chooseItem(idx);
  }
  $('additional-affixes').value=r.rarity==='rare'?0:r.additionalAffixes??0;calculate();$('planner').scrollIntoView({behavior:'smooth'});
});
for(const b of document.querySelectorAll('[data-rarity]'))b.addEventListener('click',()=>setRarity(b.dataset.rarity));
$('slot').addEventListener('change',items);
$('rare-count').addEventListener('change',calculate);
$('additional-affixes').addEventListener('input',calculate);
try{
  const response=await fetch('./data/items.json');if(!response.ok)throw new Error('Could not load items.');
  database=await response.json();setRarity('unique');$('slot').value='Helm';items();
  const idx=database.items.findIndex(x=>x.name==='Harlequin Crest');if(idx>=0)chooseItem(idx);
  calculate();loadRecords();
}catch(e){$('error').textContent=e.message+' Run npm run dev to serve the site.';}
