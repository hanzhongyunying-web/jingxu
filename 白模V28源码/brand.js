const logo = '<span class="logo">'+JX_BRAND_SVG+'</span>';
const brandIntro = document.getElementById('brand-intro');
const brandSessionKey = 'jingxu.v28.brand-seen';
let brandPlayed = false;
let brandTimer = 0;
let brandFlight = null;
let brandFade = null;
let brandGeneration = 0;

function recordBrandIntro() {
 brandPlayed = true;
 try {sessionStorage.setItem(brandSessionKey,'yes');} catch { /* unavailable in some offline browsers */ }
}

function brandIntroSeen() {
 try {return brandPlayed || sessionStorage.getItem(brandSessionKey)==='yes';}
 catch {return brandPlayed;}
}

function brandDock() {
 return $$('.brand .jx-mark,.board-kicker .workspace-switch .jx-mark,.topbar .workspace-switch .jx-mark')
  .find(node=>node.getClientRects().length && getComputedStyle(node).visibility==='visible');
}

function brandDismiss() {
 ++brandGeneration;
 clearTimeout(brandTimer);
 brandFlight?.remove();
 brandFade?.remove();
 brandFlight = null;
 brandFade = null;
 if (brandIntro.open) brandIntro.close();
 brandIntro.replaceChildren();
}

function flyBrandToDock(generation) {
 const mark = $('.intro-mark',brandIntro);
 const dock = brandDock();
 if (!mark || !dock || reduceMotion.matches) {brandDismiss();return;}
 const from = mark.getBoundingClientRect();
 const to = dock.getBoundingClientRect();
 const paper = $('.intro-paper',brandIntro).cloneNode(true);
 $('.intro-mark',paper)?.remove();
 $('.intro-scan',paper)?.remove();
 $('.intro-parts',paper)?.remove();
 const name = $('.intro-name',brandIntro).cloneNode(true);
 name.querySelector('h1').removeAttribute('id');
 brandFade = document.createElement('div');
 brandFade.className = 'brand-flight-paper';
 brandFade.setAttribute('aria-hidden','true');
 brandFade.append(paper,name);
 document.body.append(brandFade);
 animateNavigation(brandFade,[{opacity:1},{opacity:0}],360);
 const ghost = document.createElement('div');
 ghost.className = 'brand-flight';
 ghost.innerHTML = JX_BRAND_SVG;
 ghost.style.cssText='left:'+from.left+'px;top:'+from.top+'px;width:'+from.width+'px;height:'+from.height+'px';
 document.body.append(ghost);
 brandFlight = ghost;
 brandIntro.close();
 brandIntro.replaceChildren();
 landingReveal25();
 const animation = animateNavigation(ghost,[
  {transform:'none',opacity:1},
  {transform:'translate('+(to.left-from.left)+'px,'+(to.top-from.top)+'px) scale('+(to.width/from.width)+')',opacity:1}
 ],400);
 if (animation) {
  const done=()=>{if(generation===brandGeneration)brandDismiss()};
  animation.onfinish=done;
  brandTimer=setTimeout(done,480);
 }
 else brandDismiss();
}

function playBrandIntro(manual = false) {
 if (brandIntro.open || (!manual && (brandIntroSeen()||!motionFull25()))) return;
 recordBrandIntro();
 const generation = ++brandGeneration;
 brandFlight?.remove();
 brandFade?.remove();
 brandFlight = null;
 brandFade = null;
 const still = reduceMotion.matches;
 if (still&&!manual) return;
 brandIntro.className = still?'is-still':'is-calibrating';
 brandIntro.innerHTML = '<div class="intro-paper" aria-hidden="true"><div class="intro-grid"></div><div class="intro-bench">'+
  '<i class="intro-shell shell-a"></i><i class="intro-shell shell-b"></i><i class="intro-shell shell-c"></i>'+
  '<i class="intro-reticle reticle-tl"></i><i class="intro-reticle reticle-tr"></i>'+
  '<i class="intro-reticle reticle-bl"></i><i class="intro-reticle reticle-br"></i>'+
  '<div class="dial25"><i></i><i></i></div><div class="intro-mark">'+JX_BRAND_SVG+'</div><div class="intro-parts">'+introParts25()+'</div><span class="intro-scan"></span></div></div>'+
  '<div class="intro-name"><h1 id="brand-intro-title">东莞经续检测</h1><p>JINGXU TESTING</p></div>'+
  btn('brand-skip',still?'返回平台':'跳过','arrow-right','intro-skip')+
  '<span class="intro-progress" aria-hidden="true"></span>';
 brandIntro.showModal();
 $('[data-action="brand-skip"]',brandIntro)?.focus({preventScroll:true});
 if (!still) brandTimer = setTimeout(()=>flyBrandToDock(generation),2400);
}

function initBrand() {
 const favicon=document.createElement('link');
 favicon.rel='icon';favicon.type='image/svg+xml';
 favicon.href='data:image/svg+xml,'+encodeURIComponent(JX_BRAND_SVG);
 document.head.append(favicon);
 if (!location.hash || location.hash==='#/') playBrandIntro();
}

function brandAction(key) {
 if (key==='brand-skip') {brandDismiss();return true;}
 if (key==='brand-replay') {playBrandIntro(true);return true;}
 return false;
}

brandIntro.addEventListener('cancel',event=>{event.preventDefault();brandDismiss();});
reduceMotion.addEventListener('change',event=>{if(event.matches)brandDismiss();});


function brandSuccessMark(){
 return '<svg class="toast-success-mark" aria-hidden="true" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="m7.8 12.2 2.7 2.8 5.7-6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
}
