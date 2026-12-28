const $=id=>document.getElementById(id);
const readStore=(key,fallback)=>{try{return JSON.parse(localStorage.getItem("gb03-"+key))??fallback}catch{return fallback}};
const writeStore=(key,value)=>{try{localStorage.setItem("gb03-"+key,JSON.stringify(value))}catch{}};
const state={lang:readStore("lang","fr"),theme:readStore("theme","light"),filter:"all",bag:readStore("bag",{}),picks:{},modal:null,detail:null,checkout:{date:"",time:""},receipt:null};
if(!LANGS.includes(state.lang))state.lang="fr";
if(!["light","dark","red"].includes(state.theme))state.theme="light";
const byId=Object.fromEntries(catalog.map(p=>[p.id,p]));
if(!state.bag||typeof state.bag!=="object"||Array.isArray(state.bag))state.bag={};
state.bag=Object.fromEntries(Object.entries(state.bag).filter(([id,n])=>byId[id]&&Number.isInteger(n)&&n>0&&n<=99));
const t=key=>localized(ui[key]);
const escapeHTML=value=>String(value).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const name=p=>localized(p.names);
const priceFormatters=new Map();
const money=c=>{const lang=state.lang;let formatter=priceFormatters.get(lang);if(!formatter){formatter=new Intl.NumberFormat(locale[lang],{style:"currency",currency:"EUR"});priceFormatters.set(lang,formatter)}return formatter.format(c/100)};
const parisFormatter=new Intl.DateTimeFormat("en-CA",{timeZone:"Europe/Paris",year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",hourCycle:"h23",weekday:"short"});
const parisParts=date=>Object.fromEntries(parisFormatter.formatToParts(date).filter(x=>x.type!=="literal").map(x=>[x.type,x.value]));
const weekdayIndex=date=>["Mon","Tue","Wed","Thu","Fri","Sat","Sun"].indexOf(parisParts(date).weekday);
const offerFor=date=>({novelty:weekNew[weekdayIndex(date)],promo:weekPromo[weekdayIndex(date)]});
let offers=offerFor(new Date());
const unitPrice=(p,offer=offers)=>p.id===offer.promo?Math.round(p.price*.9):p.price;
const lineTotal=(p,q,offer=offers)=>unitPrice(p,offer)*q;
const totals=(bag,offer=offers)=>Object.entries(bag).reduce((sum,[id,q])=>{if(!byId[id]||q<=0)return sum;const p=byId[id];sum.count+=q;sum.total+=lineTotal(p,q,offer);sum.saving+=(p.price-unitPrice(p,offer))*q;return sum},{count:0,total:0,saving:0});
const textHTML=key=>escapeHTML(t(key));
const productName=p=>escapeHTML(name(p));
const selectedQty=id=>state.picks[id]||1;
const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
const stepper=(id,n,context)=>`<div class="stepper" data-stepper="${context}" role="group" aria-label="${textHTML("quantity")} : ${productName(byId[id])}"><button type="button" data-action="step" data-context="${context}" data-id="${id}" data-delta="-1" aria-label="${textHTML("minus")}">−</button><span data-qty-label="${id}" data-context="${context}" aria-live="polite">${n}</span><button type="button" data-action="step" data-context="${context}" data-id="${id}" data-delta="1" aria-label="${textHTML("plus")}">+</button></div>`;
const photo=(p,badges=true)=>`<div class="product-photo"><img class="product-sheet" src="assets/images/produits/${p.id}.webp" alt="${productName(p)}" width="512" height="512" loading="lazy" decoding="async">${badges?badgeHTML(p):""}</div>`;
const badgeHTML=p=>`<div class="product-badges">${p.id===offers.novelty?`<span class="daily-chip">${textHTML("new")}</span>`:""}${p.id===offers.promo?`<span class="daily-chip">${textHTML("promo")} −10 %</span>`:""}</div>`;
const prices=p=>`<div class="price-line"><strong class="${p.id===offers.promo?"discount-price":""}">${money(unitPrice(p))}</strong>${p.id===offers.promo?`<del>${money(p.price)}</del>`:""}</div>`;
const card=p=>`<article class="product-card" data-product="${p.id}">${photo(p)}<div class="product-body"><span class="product-category-label">${textHTML(p.cat)}</span><h3>${productName(p)}</h3>${prices(p)}<div class="card-actions">${stepper(p.id,selectedQty(p.id),"pick")}<button class="add-product" type="button" data-action="add" data-id="${p.id}">${textHTML("add")} +</button></div><button class="details-btn" type="button" data-action="detail" data-id="${p.id}">${textHTML("detail")} ↗</button></div></article>`;
function dailyHTML(){return `<strong>${textHTML("daySelection")}</strong><button class="daily-link" type="button" data-action="detail" data-id="${offers.novelty}"><span class="daily-chip">${textHTML("new")}</span> ${productName(byId[offers.novelty])}</button><button class="daily-link" type="button" data-action="detail" data-id="${offers.promo}"><span class="daily-chip">${textHTML("promo")} −10 %</span> ${productName(byId[offers.promo])}</button>`}
function renderCatalog(){
 $("categories").innerHTML=["all",...categories].map(c=>`<button class="category" type="button" data-action="filter" data-id="${c}" aria-pressed="${state.filter===c}">${textHTML(c)}</button>`).join("");
 const visible=state.filter==="all"?catalog:catalog.filter(p=>p.cat===state.filter);
 $("product-count").textContent=visible.length+" "+t("count");
 $("catalog-grid").innerHTML=visible.map(card).join("");
 $("home-daily").innerHTML=$("catalog-daily").innerHTML=dailyHTML();
 const homeIds=[...new Set([offers.novelty,offers.promo,"levain","croissant","citron","focaccia","baguette"])].slice(0,4);
 $("home-grid").innerHTML=homeIds.map(id=>card(byId[id])).join("");
}
function translate(){
 document.documentElement.lang=state.lang;
 document.title="GRAIN & BRAISE — "+t("heroLabel");
 document.querySelector('meta[name="description"]').setAttribute("content",t("metaDescription"));
 document.querySelectorAll("[data-t]").forEach(el=>{el.textContent=t(el.dataset.t)});
 document.querySelectorAll("[data-alt]").forEach(el=>{el.alt=t(el.dataset.alt)});
 document.querySelectorAll("[data-story]").forEach(el=>el.innerHTML=["grain","braise","share"].map(k=>`<p><strong>${textHTML(k+"Title")}</strong> ${textHTML(k+"Text")}</p>`).join(""));
 $("lang-code").textContent=state.lang.toUpperCase();
 $("lang-open").setAttribute("aria-label",t("language")+" — "+state.lang.toUpperCase());
 $("theme-open").setAttribute("aria-label",t("colors"));
 document.querySelector("#modal [data-action=close]").setAttribute("aria-label",t("close"));
 $("navigation").setAttribute("aria-label",t("menu"));
 $("categories").setAttribute("aria-label",t("products"));
 renderCatalog();renderCount();syncHeaderHeight();
}
function renderCount(){$("count").textContent=totals(state.bag).count}
function saveBag(){writeStore("bag",state.bag);renderCount()}
let toastTimer,bumpTimer;
function notify(msg){clearTimeout(toastTimer);$("toast").textContent=msg;$("toast").classList.add("show");toastTimer=setTimeout(()=>$("toast").classList.remove("show"),2200)}
function bump(){clearTimeout(bumpTimer);$("count").classList.remove("bump");void $("count").offsetWidth;$("count").classList.add("bump");bumpTimer=setTimeout(()=>$("count").classList.remove("bump"),270)}
function updateLabels(id,context,n){document.querySelectorAll(`[data-qty-label="${id}"][data-context="${context}"]`).forEach(el=>el.textContent=n)}
function addItem(id){const p=byId[id];if(!p)return;state.bag[id]=clamp((state.bag[id]||0)+selectedQty(id),1,99);state.picks[id]=1;updateLabels(id,"pick",1);saveBag();bump();notify("✓ "+name(p)+" — "+t("added"));if(state.modal==="detail")renderDialog(false)}
const modal=$("modal"),modalBody=$("modal-body");
let opener=null;
function setModal(kind,detail=null){
 if(!modal.open)opener=document.activeElement;
 state.modal=kind;state.detail=detail;
 renderDialog(true);
 if(!modal.open)modal.showModal();
 modal.querySelector(".close").focus({preventScroll:true});
}
function closeModal(){if(modal.open)modal.close();else state.modal=null}
modal.addEventListener("close",()=>{state.modal=null;state.detail=null;if(opener?.isConnected)opener.focus({preventScroll:true});else $("basket-open").focus({preventScroll:true});opener=null});
modal.addEventListener("click",e=>{if(e.target===modal)closeModal()});
function renderDialog(resetScroll=true){
 let title="",body="";
 modal.classList.toggle("detail-dialog",state.modal==="detail");
 if(state.modal==="detail"){
  const p=byId[state.detail];if(!p)return;
  title=name(p);
  body=`<div class="detail-layout"><div>${photo(p)}${prices(p)}<div class="detail-actions">${stepper(p.id,selectedQty(p.id),"pick")}<button class="add-product" data-action="add" data-id="${p.id}">${textHTML("add")} +</button></div></div><div class="detail-copy"><h3>${textHTML("recipe")}</h3><p>${escapeHTML(localized(p.recipe))}</p><h3>${textHTML("ingredients")}</h3><ul class="ingredients-list">${p.ings.map(k=>`<li><span>${escapeHTML(localized(ingredients[k][0]))}</span><span>${escapeHTML(localized(origin[ingredients[k][1]]))}</span></li>`).join("")}</ul><p class="fictional">${textHTML("recipeNote")}</p></div></div>`;
 }else if(state.modal==="language"){
 title=t("language");
 body=[["fr","Français"],["en","English"],["es","Español"],["de","Deutsch"],["ka","ქართული"]].map(([code,label])=>`<button class="language-choice" data-action="lang" data-id="${code}" aria-pressed="${state.lang===code}"><span class="language-code">${code.toUpperCase()}</span>${label}${state.lang===code?" ✓":""}</button>`).join("");
 }else if(state.modal==="theme"){
 title=t("themeTitle");
 body=[["light","#F5EBDD","#30231D","#963D28","#963D28"],["dark","#30231D","#F5EBDD","#C99548","#C99548"],["red","#963D28","#F5EBDD","#E5CDA7","#E5CDA7"]].map(([theme,bg,ink,accent,stroke])=>`<button class="theme-choice" data-action="theme" data-id="${theme}" aria-pressed="${state.theme===theme}"><span class="theme-preview" style="--sample:${bg};--letter:${ink};--second:${accent};--stroke:${stroke}">GRAIN <b>&amp; B.</b></span>${textHTML(theme)}${state.theme===theme?" ✓":""}</button>`).join("");
 }else if(state.modal==="basket"){
 title=t("yourBasket");
 const sum=totals(state.bag);
 body=`<p class="notice">${textHTML("disclaimer")}</p>`;
 if(!sum.count){body+=`<p class="empty">${textHTML("empty")}</p><button class="button button-main" data-action="shopping">${textHTML("continue")}</button>`}
 else{
 body+=Object.entries(state.bag).map(([id,q])=>{const p=byId[id];return `<div class="cart-item"><div><strong>${productName(p)}</strong><small>${money(unitPrice(p))} / ${textHTML("unit")} · ${money(lineTotal(p,q))}</small><button class="remove-btn" data-action="remove" data-id="${id}">${textHTML("remove")}</button></div>${stepper(id,q,"cart")}</div>`}).join("");
 body+=sumHTML(sum)+`<div class="cart-actions"><button class="button button-main" data-action="checkout">${textHTML("checkout")} →</button><button class="button button-outline" data-action="shopping">${textHTML("continue")}</button></div>`;
 }
 }else if(state.modal==="checkout"){
 title=t("order");const choices=pickupDays(new Date());if(!choices.includes(state.checkout.date)){state.checkout.date=choices[0];state.checkout.time=""}
 const slots=pickupSlots(state.checkout.date,new Date());if(!slots.includes(state.checkout.time))state.checkout.time="";
 body=`<p class="notice">${textHTML("disclaimer")}</p><p>${textHTML("choosePickup")}</p><form id="pickup-form" class="form-stack"><label>${textHTML("date")}<select id="pickup-date" required>${choices.map(d=>`<option value="${d}"${state.checkout.date===d?" selected":""}>${escapeHTML(formatDay(d))}</option>`).join("")}</select></label><label>${textHTML("time")}<select id="pickup-time" required><option value="">${textHTML("selectTime")}</option>${slots.map(s=>`<option value="${s}"${state.checkout.time===s?" selected":""}>${s}</option>`).join("")}</select></label><p class="form-error" id="pickup-error" aria-live="polite"></p>${sumHTML(totals(state.bag))}<button class="button button-main" type="submit">${textHTML("next")} →</button><button class="button button-outline" type="button" data-action="basket">${textHTML("change")}</button></form>`;
 }else if(state.modal==="review"){
 title=t("review");
 body=`<p class="notice">${textHTML("disclaimer")}</p>${orderSummary(state.checkout.date,state.checkout.time)}${Object.entries(state.bag).map(([id,q])=>`<div class="cart-item"><div><strong>${q} × ${productName(byId[id])}</strong></div><strong>${money(lineTotal(byId[id],q))}</strong></div>`).join("")}${sumHTML(totals(state.bag))}<div class="cart-actions"><button class="button button-main" data-action="confirm">${textHTML("confirm")}</button><button class="button button-outline" data-action="checkout">${textHTML("back")}</button></div>`;
 }else if(state.modal==="confirmed"&&state.receipt){
 title=t("confirmed");
 body=`<div class="confirm-symbol" aria-hidden="true">✓</div><p>${textHTML("orderNumber")} : <strong>${escapeHTML(state.receipt.ref)}</strong></p>${orderSummary(state.receipt.date,state.receipt.time)}${sumHTML(state.receipt.sum)}<p class="notice">${textHTML("noOrder")}</p><button class="button button-main" data-action="home">${textHTML("reset")}</button>`;
 }
 $("modal-title").textContent=title;modalBody.innerHTML=body;
 if(resetScroll)modal.scrollTop=0;
}
function sumHTML(sum){return `${sum.saving?`<div class="cart-saving"><span>${textHTML("saving")}</span><span>−${money(sum.saving)}</span></div>`:""}<div class="cart-total"><span>${textHTML("total")}</span><span>${money(sum.total)}</span></div>`}
function todayKey(date){const p=parisParts(date);return p.year+"-"+p.month+"-"+p.day}
function shiftDay(day,offset){const d=new Date(day+"T12:00:00Z");d.setUTCDate(d.getUTCDate()+offset);return d.toISOString().slice(0,10)}
function pickupDays(now){return Array.from({length:7},(_,i)=>shiftDay(todayKey(now),i)).filter(d=>pickupSlots(d,now).length>0)}
function pickupSlots(day,now){const p=parisParts(now),today=todayKey(now);return Array.from({length:20},(_,i)=>{const total=480+i*30;return String(Math.floor(total/60)).padStart(2,"0")+":"+String(total%60).padStart(2,"0")}).filter(s=>day>today||(day===today&&s>p.hour+":"+p.minute))}
function validPickup(date,time,now){return pickupDays(now).includes(date)&&pickupSlots(date,now).includes(time)}
function formatDay(d){return new Intl.DateTimeFormat(locale[state.lang],{weekday:"long",day:"numeric",month:"long",timeZone:"Europe/Paris"}).format(new Date(d+"T12:00:00Z"))}
function orderSummary(date,time){return `<div class="order-summary"><strong>${textHTML("pickup")}</strong><span>${escapeHTML(formatDay(date))} · ${escapeHTML(time)}</span><span>${textHTML("noAddress")}</span></div>`}
function changeLanguage(code){if(!LANGS.includes(code))return;state.lang=code;writeStore("lang",code);translate();renderDialog(false);modal.querySelector("[data-id='"+code+"']")?.focus({preventScroll:true})}
function changeTheme(theme){if(!["light","dark","red"].includes(theme))return;state.theme=theme;document.documentElement.dataset.theme=theme;writeStore("theme",theme);renderDialog(false);modal.querySelector("[data-id='"+theme+"']")?.focus({preventScroll:true})}
function confirmOrder(){
 if(!totals(state.bag).count)return setModal("basket");
 if(!validPickup(state.checkout.date,state.checkout.time,new Date()))return setModal("checkout");
 state.receipt={ref:"GB-"+Math.random().toString(36).slice(2,8).toUpperCase(),date:state.checkout.date,time:state.checkout.time,sum:totals(state.bag)};
 state.bag={};saveBag();setModal("confirmed");
}
const menu=document.querySelector(".menu"),nav=$("navigation");
function closeMenu(){nav.classList.remove("open");menu.setAttribute("aria-expanded","false")}
menu.addEventListener("click",()=>{const open=nav.classList.toggle("open");menu.setAttribute("aria-expanded",String(open))});
const viewOrder=["accueil","produits","savoir-faire","infos"],views=viewOrder.map($),navLinks=[...nav.querySelectorAll("a")];
const motionPreference=window.matchMedia("(prefers-reduced-motion: reduce)");
let activeView="accueil",transitionId=0,runningAnimations=[];
const readRoute=()=>viewOrder.includes(location.hash.slice(1))?location.hash.slice(1):"accueil";
function scrollTopNow(){window.scrollTo({top:0,left:0,behavior:"instant"})}
function settleViews(){runningAnimations.forEach(a=>a.cancel());runningAnimations=[];views.forEach(v=>{const a=v.id===activeView;v.classList.remove("is-leaving");v.hidden=!a;v.inert=!a})}
function syncNavigation(){navLinks.forEach(link=>{const sel=link.getAttribute("href")==="#"+activeView;link.classList.toggle("active",sel);if(sel)link.setAttribute("aria-current","page");else link.removeAttribute("aria-current")})}
function showView(target,{animate=true,focus=true,scroll=true}={}){
 if(!viewOrder.includes(target))return;
 closeMenu();if(target===activeView){if(scroll)scrollTopNow();return}
 const previous=activeView,outgoing=$(previous),incoming=$(target),direction=Math.sign(viewOrder.indexOf(target)-viewOrder.indexOf(previous)),ticket=++transitionId;
 settleViews();activeView=target;syncNavigation();incoming.hidden=false;incoming.inert=false;outgoing.inert=true;
 if(scroll)scrollTopNow();if(focus)incoming.querySelector("h1").focus({preventScroll:true});
 if(!animate||motionPreference.matches||typeof incoming.animate!=="function"){settleViews();return}
 outgoing.classList.add("is-leaving");const timing={duration:420,easing:"cubic-bezier(.22,.72,.25,1)",fill:"both"};
 const exit=outgoing.animate([{transform:"translateX(0)"},{transform:"translateX("+(-direction*100)+"%)"}],timing),enter=incoming.animate([{transform:"translateX("+(direction*100)+"%)"},{transform:"translateX(0)"}],timing);
 runningAnimations=[exit,enter];Promise.allSettled(runningAnimations.map(a=>a.finished)).then(()=>{if(ticket===transitionId)settleViews()});
}
function navigate(target){if(readRoute()!==target){try{history.pushState(null,"","#"+target)}catch{location.hash=target}}showView(target)}
window.addEventListener("popstate",()=>showView(readRoute()));
window.addEventListener("hashchange",()=>{if(viewOrder.includes(location.hash.slice(1)))showView(readRoute())});
const header=document.querySelector(".header");
function syncHeaderHeight(){document.documentElement.style.setProperty("--header-height",header.offsetHeight+"px")}
function compactHeader(){const compact=header.classList.contains("compact");if(!compact&&window.scrollY>150){header.classList.add("compact");syncHeaderHeight()}else if(compact&&window.scrollY<28){header.classList.remove("compact");syncHeaderHeight()}}
window.addEventListener("scroll",compactHeader,{passive:true});
if(typeof ResizeObserver!=="undefined")new ResizeObserver(syncHeaderHeight).observe(header);else window.addEventListener("resize",syncHeaderHeight);
$("lang-open").addEventListener("click",()=>setModal("language"));
$("theme-open").addEventListener("click",()=>setModal("theme"));
$("basket-open").addEventListener("click",()=>setModal("basket"));
document.addEventListener("click",e=>{
 const button=e.target.closest("[data-action]");
 if(button){const {action,id,context,delta}=button.dataset;
 switch(action){
  case "close":closeModal();break;
  case "lang":changeLanguage(id);break;
  case "theme":changeTheme(id);break;
  case "filter":if(id==="all"||categories.includes(id)){state.filter=id;renderCatalog();$("categories").querySelector('[data-id="'+id+'"]')?.focus({preventScroll:true})}break;
  case "detail":if(byId[id])setModal("detail",id);break;
  case "step":if(!byId[id])break;
    if(context==="pick"){state.picks[id]=clamp(selectedQty(id)+Number(delta),1,20);updateLabels(id,"pick",state.picks[id])}
    else if(context==="cart"){state.bag[id]=clamp((state.bag[id]||1)+Number(delta),1,99);saveBag();renderDialog(false);modal.querySelector('[data-context="cart"][data-id="'+id+'"][data-delta="'+delta+'"]')?.focus({preventScroll:true})}break;
  case "add":addItem(id);break;
  case "remove":delete state.bag[id];saveBag();renderDialog(false);modal.querySelector(".close").focus();break;
  case "shopping":closeModal();navigate("produits");break;
  case "basket":setModal("basket");break;
  case "checkout":if(totals(state.bag).count)setModal("checkout");else setModal("basket");break;
  case "confirm":confirmOrder();break;
  case "home":closeModal();navigate("accueil");break;
 }return}
 const link=e.target.closest('a[href^="#"]');if(!link||e.defaultPrevented||e.button!==0||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
 const target=link.getAttribute("href").slice(1);
 if(viewOrder.includes(target)){e.preventDefault();navigate(target)}else if(target==="haut"){e.preventDefault();closeMenu();scrollTopNow()}
});
document.addEventListener("change",e=>{if(e.target.id==="pickup-date"){state.checkout.date=e.target.value;state.checkout.time="";renderDialog(false);$("pickup-date")?.focus({preventScroll:true})}else if(e.target.id==="pickup-time")state.checkout.time=e.target.value});
document.addEventListener("submit",e=>{if(e.target.id!=="pickup-form")return;e.preventDefault();state.checkout.date=$("pickup-date").value;state.checkout.time=$("pickup-time").value;if(!validPickup(state.checkout.date,state.checkout.time,new Date())){$("pickup-error").textContent=t("noSlot");return}setModal("review")});
document.addEventListener("keydown",e=>{if(e.key==="Escape"&&nav.classList.contains("open")&&!modal.open){closeMenu();menu.focus()}});
function refreshOffers(){const latest=offerFor(new Date());if(latest.novelty!==offers.novelty||latest.promo!==offers.promo){offers=latest;renderCatalog();if(modal.open&&state.modal!=="confirmed")renderDialog(false)}}
document.addEventListener("visibilitychange",()=>{if(!document.hidden)refreshOffers()});
setInterval(refreshOffers,60000);
document.documentElement.dataset.theme=state.theme;
translate();settleViews();syncNavigation();showView(readRoute(),{animate:false,focus:false,scroll:false});compactHeader();
