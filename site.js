
function readPreference(key){try{return localStorage.getItem(key);}catch{return null;}}
function savePreference(key,value){try{localStorage.setItem(key,value);}catch{}}
const supportedLanguages=['no','en','de'];
const savedLanguage=readPreference('h64lang');
const urlLanguage=new URL(location.href).searchParams.get('lang');
const shareablePages = new Set(['index.html','before.html','arrival.html','cabin.html','checkout.html','area.html','contact.html','ski.html','rules.html']);
const guideBase = location.pathname.slice(0, location.pathname.lastIndexOf('/')+1);
function syncLanguageLinks(lang, updateAddress){
  if(updateAddress){
    try{
      const url=new URL(location.href);
      url.searchParams.set('lang',lang);
      history.replaceState(history.state,'',url);
    }catch{}
  }
  document.querySelectorAll('a[href]:not([data-share-lang])').forEach(a=>{
    if(a.getAttribute('href').startsWith('#')) return;
    const url=new URL(a.href);
    if(url.origin!==location.origin || !url.pathname.startsWith(guideBase)) return;
    if(!shareablePages.has(url.pathname.slice(guideBase.length)||'index.html')) return;
    url.searchParams.set('lang',lang);
    a.href=url.href;
  });
}

let currentLang = supportedLanguages.includes(urlLanguage) ? urlLanguage : supportedLanguages.includes(savedLanguage) ? savedLanguage : 'no';
// Only explicit choices saved by this version override the calendar.
// Older versions also saved automatic defaults, so their key is ignored.
const seasonChoiceKey = 'h64season-choice-v2';
const now = new Date();
const month = now.getMonth();
const defaultSeason = month >= 4 && month <= 7 ? 'summer' : 'winter';
const seasonPeriod = String(now.getFullYear() - (month < 4 ? 1 : 0)) + '-' + defaultSeason;
let savedSeason = null;
try {
  const choice = JSON.parse(readPreference(seasonChoiceKey) || 'null');
  if(choice && choice.period === seasonPeriod && ['summer','winter'].includes(choice.value)) savedSeason = choice.value;
} catch {}
let currentSeason = savedSeason || defaultSeason;

function updateSeasonCopy(){
  document.querySelectorAll('.season-copy').forEach(el=>{
    const key = `${currentSeason}${currentLang[0].toUpperCase()+currentLang.slice(1)}`;
    if(el.dataset[key]) el.textContent = el.dataset[key];
  });
}
function updatePageTitle(){
  const heading=document.querySelector(currentSeason==='summer'?'h1.summer-only':'h1.winter-only')||document.querySelector('h1');
  if(heading) document.title=heading.textContent+' · '+(currentLang==='de'?'Gästeinformationen':currentLang==='en'?'Guest information':'Gjesteinformasjon');
}
function setLang(lang, updateAddress = false){
  if(!supportedLanguages.includes(lang)) return;
  currentLang=lang;
  document.documentElement.lang=lang;
  savePreference('h64lang',lang);
  syncLanguageLinks(lang, updateAddress);
  document.querySelectorAll('[data-no][data-en]').forEach(el=>el.textContent=el.dataset[lang]);
  document.querySelectorAll('.lang').forEach(b=>b.classList.toggle('active',b.dataset.lang===lang));
  document.querySelectorAll('[data-alt-no][data-alt-en]').forEach(el=>el.alt=el.dataset['alt'+lang[0].toUpperCase()+lang.slice(1)]);
  document.querySelectorAll('[data-aria-no][data-aria-en]').forEach(el=>el.setAttribute('aria-label',el.dataset['aria'+lang[0].toUpperCase()+lang.slice(1)]));
  document.querySelectorAll('.lang').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.lang===lang)));
  updateSeasonCopy();
  updatePageTitle();
}
function setSeason(season, remember = true){
  currentSeason=season;
  document.querySelectorAll('.season-btn').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.season===season)));
  document.documentElement.dataset.season=season;
  if(remember) savePreference(seasonChoiceKey,JSON.stringify({value:season,period:seasonPeriod}));
  document.querySelectorAll('.season-btn').forEach(b=>b.classList.toggle('active',b.dataset.season===season));
  updateSeasonCopy();
  updatePageTitle();
}
document.querySelectorAll('.lang').forEach(b=>b.addEventListener('click',()=>setLang(b.dataset.lang, true)));
document.querySelectorAll('.season-btn').forEach(b=>b.addEventListener('click',()=>setSeason(b.dataset.season)));
const mb=document.getElementById('menuBtn'),nav=document.getElementById('nav');
if(mb&&nav){
  mb.addEventListener('click',()=>{const open=nav.classList.toggle('open');mb.setAttribute('aria-expanded',String(open));});
  nav.querySelectorAll('a').forEach(a=>a.addEventListener('click',()=>{nav.classList.remove('open');mb.setAttribute('aria-expanded','false');}));
}
setSeason(currentSeason, false);
setLang(currentLang);

// Keep checkmarks when visiting another page; expire after a day for the next stay.
const checkoutBoxes=Array.from(document.querySelectorAll('.checklist input[type="checkbox"]'));
const checkoutKey='h64checkout-v2';
if(checkoutBoxes.length){
  try{
    const saved=JSON.parse(readPreference(checkoutKey)||'null');
    if(saved && Array.isArray(saved.checked) && Date.now()-saved.updated<86400000){
      checkoutBoxes.forEach((box,i)=>box.checked=saved.checked[i]===true);
    }
  }catch{}
  const saveChecks=()=>savePreference(checkoutKey,JSON.stringify({updated:Date.now(),checked:checkoutBoxes.map(box=>box.checked)}));
  checkoutBoxes.forEach(box=>box.addEventListener('change',saveChecks));
  document.getElementById('reset-checklist')?.addEventListener('click',()=>{checkoutBoxes.forEach(box=>box.checked=false);saveChecks();});
}

// Open a guide before scrolling to it, including direct links and browser history.
function revealGuide(hash, scroll = true){
  let id;
  try { id=decodeURIComponent((hash || '').slice(1)); } catch { return; }
  const target=document.getElementById(id);
  if(!target) return;
  // Reveal every containing disclosure before scrolling to nested safety content.
  let ancestor=target;
  while(ancestor){
    if(ancestor.matches('details')) ancestor.open=true;
    ancestor=ancestor.parentElement;
  }
  if(scroll) requestAnimationFrame(()=>target.scrollIntoView({block:'start',behavior:'auto'}));
}
document.querySelectorAll('a[href^="#"]').forEach(link=>{
  link.addEventListener('click',()=>revealGuide(link.getAttribute('href')));
});
window.addEventListener('hashchange',()=>revealGuide(location.hash));
window.addEventListener('pageshow',()=>revealGuide(location.hash));
revealGuide(location.hash);
