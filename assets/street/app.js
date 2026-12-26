import {mountTeam} from './team-models.js';
import {mountScene} from './film-host.js';
import {mountSurfaceInteractions} from './interactions.js';
import {mountIslandNavigation} from './island-nav.js';
import {mountDimensionalUI} from './webgl-surfaces.js';

const node=(tag,cls,text)=>{const x=document.createElement(tag);if(cls)x.className=cls;if(text)x.textContent=text;return x};
export async function init(){
 const shell=document.querySelector('.site-shell');if(!shell)return;
 const world=node('div','v-world-scene');world.setAttribute('aria-hidden','true');
 const poster=node('img','v-street-poster');poster.src=new URL('./street-poster.webp',import.meta.url);poster.alt='';
 const video=node('video','v-film');video.hidden=true;video.muted=true;video.playsInline=true;video.setAttribute('aria-hidden','true');world.append(poster,video);document.body.prepend(world);
 const ui=node('div','v-scene-ui');ui.innerHTML='<details><summary>背景设置</summary><div class="v-scene-options"><div class="v-scene-actions"><button type="button" data-scene-toggle aria-pressed="false">开启动态背景</button><div class="v-quality-switch" data-scene-quality data-mode="quality" role="group" aria-label="显示模式"><span aria-hidden="true"></span><button type="button" data-render-mode="performance" aria-pressed="false">性能</button><button type="button" data-render-mode="quality" aria-pressed="true">质量</button></div><button type="button" data-scene-reset>回到开场</button></div><span class="v-sr-only" role="status" data-scene-status>电影背景准备中</span></div></details>';
 document.body.append(ui);
 mountScene(world,ui);
 // One background at a time: film when enabled, the existing wallpaper otherwise.
 const source=document.querySelector('.hero-media img')||{src:'https://api.mtyqx.cn/api/random.php'};if(source){
  const controls=node('div','v-wallpaper-controls');controls.innerHTML='<button type="button" data-wallpaper-reload>重载壁纸</button><span class="v-sr-only" role="status"></span>';ui.querySelector('.v-scene-actions').append(controls);
  let wallpaper=null,pending=null,timer=null,loadId=0,failed=false;const status=controls.querySelector('[role=status]'),sceneStatus=ui.querySelector('[data-scene-status]');
  function update(){
   const live=document.body.classList.contains('v-film-live'),mode=live?'film':wallpaper?'wallpaper':'poster';
   if(wallpaper)wallpaper.hidden=live;poster.hidden=live||!!wallpaper;
   if(!live){const error=/电影背景.*(?:失败|不可用)/.test(sceneStatus.textContent);sceneStatus.textContent=error?(wallpaper?'电影背景暂不可用，显示二次元壁纸':failed?'电影背景与壁纸暂不可用，显示静态封面':'电影背景暂不可用，正在加载二次元壁纸'):(wallpaper?'二次元壁纸 · 静态背景':failed?'壁纸暂不可用，显示静态封面':'二次元壁纸加载中 · 暂用静态封面')}
   world.dataset.backgroundMode=mode;document.dispatchEvent(new CustomEvent('ymz:background-change',{detail:{mode}}));
   if(world.dataset.sceneSettled==='true'&&(mode==='film'&&video.readyState>=2||mode==='wallpaper'||failed&&(poster.complete&&poster.naturalWidth||poster.dataset.failed==='true')))document.dispatchEvent(new Event('ymz:background-ready'));
  }
  function load(){
   const id=++loadId;clearTimeout(timer);if(pending){pending.onload=pending.onerror=null}const next=new Image();pending=next;next.className='v-wallpaper';next.alt='';next.hidden=true;failed=false;let done=false;
   function finish(ok){if(done||id!==loadId)return;done=true;clearTimeout(timer);pending=null;next.onload=next.onerror=null;
    if(ok){next.classList.add('is-loaded');world.insertBefore(next,video);wallpaper?.remove();wallpaper=next}else failed=true;
    status.textContent=ok?'壁纸已加载':wallpaper?'壁纸重载失败，保留当前壁纸':'壁纸暂不可用，显示静态封面';update();
   }
   next.onload=()=>finish(true);next.onerror=()=>finish(false);timer=setTimeout(()=>finish(false),18000);next.src=source.currentSrc||source.src;update();
  }
  document.addEventListener('ymz:scene-mode',update);poster.addEventListener('load',update);poster.addEventListener('error',()=>{poster.dataset.failed='true';update()});
  document.addEventListener('ymz:background-timeout',()=>{loadId++;clearTimeout(timer);if(pending)pending.onload=pending.onerror=null;pending=null;failed=true;update()},{once:true});
  controls.querySelector('[data-wallpaper-reload]').addEventListener('click',load);load();
 }
 // Native page navigation, modules, copy buttons and business scripts stay in place.
 const nav=document.querySelector('[data-nav]'),toggle=document.querySelector('[data-nav-toggle]'),mobile=matchMedia('(max-width:960px)');
 if(nav&&toggle){
  function syncNav(){const open=nav.classList.contains('is-open'),drawer=mobile.matches;nav.inert=drawer&&!open;nav.setAttribute('aria-hidden',String(drawer&&!open));document.body.classList.toggle('v-menu-open',drawer&&open)}
  new MutationObserver(syncNav).observe(nav,{attributes:true,attributeFilter:['class']});mobile.addEventListener('change',syncNav);syncNav();
  toggle.addEventListener('click',()=>{if(nav.classList.contains('is-open'))nav.querySelector('a')?.focus()});
  document.querySelector('.site-header').addEventListener('keydown',e=>{if(!mobile.matches||!nav.classList.contains('is-open'))return;if(e.key==='Escape'){e.preventDefault();toggle.click();toggle.focus()}if(e.key==='Tab'){const links=[...nav.querySelectorAll('a')],first=links[0],last=links.at(-1);if(e.shiftKey&&document.activeElement===first){e.preventDefault();toggle.focus()}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();toggle.focus()}else if(document.activeElement===toggle){e.preventDefault();(e.shiftKey?last:first)?.focus()}}});
 }
 const main=document.querySelector('main');
 main?.querySelectorAll('label:not([for]):not(:has(input))').forEach((l,i)=>{const field=l.parentElement.querySelector('input:not([type=hidden]):not([type=radio]):not([type=checkbox]),select,textarea');if(field){if(!field.id)field.id='street-field-'+i;l.htmlFor=field.id}});
 document.querySelectorAll('.profile-section-header[onclick]').forEach(h=>{h.tabIndex=0;h.setAttribute('role','button');const sync=()=>h.setAttribute('aria-expanded',String(!h.parentElement.classList.contains('collapsed')));sync();h.addEventListener('click',sync);h.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();h.click()}})});
 document.querySelectorAll('img[onclick]').forEach(img=>{img.tabIndex=0;img.setAttribute('role','button');img.setAttribute('aria-label','更换验证码');img.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();img.click()}})});
 function keyboardCard(card){if(card.hasAttribute('tabindex'))return;card.tabIndex=0;card.setAttribute('role','button');card.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();card.click()}})}
 document.querySelectorAll('.landmark-card,.guild-card').forEach(keyboardCard);const list=document.querySelector('#guild-list');if(list)new MutationObserver(()=>list.querySelectorAll('.guild-card').forEach(keyboardCard)).observe(list,{childList:true});
 for(const modal of document.querySelectorAll('#qrModal,#landmark-modal'))enhanceDialog(modal);
 const team=document.querySelector('canvas.skin3d')?.closest('section');if(team){team.classList.add('v-team-section');team.id=team.id||'street-team';mountTeam(team)}
 // Announce already-existing payment views when their native script switches state.
 for(const panel of document.querySelectorAll('#step-qr,#step-ok')){const h=panel.querySelector('h2');if(h)h.tabIndex=-1;new MutationObserver(()=>{if(getComputedStyle(panel).display!=='none')h?.focus({preventScroll:true})}).observe(panel,{attributes:true,attributeFilter:['style']})}
 for(const section of document.querySelectorAll('main>.voyage-section'))if(section.querySelector('h2')?.textContent.trim()==='服务器地标')section.classList.add('v-feature-panel');
 if(document.documentElement.dataset.page==='index'){
  try{const {mountMinimalHome}=await import('./home-minimal.js');mountMinimalHome(world)}catch(_){document.documentElement.dataset.homeEnhancement='unavailable'}
 }
 mountSurfaceInteractions();mountIslandNavigation();mountDimensionalUI();
 document.documentElement.dataset.streetReady='true';window.YMZ_VOXEL.ready=true;
}
function trap(e,root){const nodes=[...root.querySelectorAll('a,button,summary,input,select,textarea,[tabindex]')].filter(x=>!x.disabled&&x.tabIndex>=0&&x.getClientRects().length);const first=nodes[0],last=nodes.at(-1);if(e.shiftKey&&document.activeElement===first){e.preventDefault();last?.focus()}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first?.focus()}}
function enhanceDialog(modal){
 let opened=false,previous=null,locked=[];modal.setAttribute('role','dialog');modal.setAttribute('aria-modal','true');modal.tabIndex=-1;const h=modal.querySelector('h2,h3');if(h){h.id=h.id||modal.id+'-title';modal.setAttribute('aria-labelledby',h.id)}
 function sync(){const visible=getComputedStyle(modal).display!=='none';if(visible===opened)return;opened=visible;document.body.classList.toggle('v-modal-open',visible);
  if(visible){previous=document.activeElement;let branch=modal;while(branch.parentElement&&branch.parentElement!==document.documentElement){for(const s of branch.parentElement.children)if(s!==branch&&s instanceof HTMLElement){locked.push([s,s.inert]);s.inert=true}branch=branch.parentElement}const b=modal.querySelector('#qrClose,button');requestAnimationFrame(()=>(b||modal).focus())}
  else{for(const [n,v]of locked)n.inert=v;locked=[];previous?.focus({preventScroll:true})}
 }
 new MutationObserver(sync).observe(modal,{attributes:true,attributeFilter:['style']});sync();modal.addEventListener('keydown',e=>{if(e.key==='Tab')trap(e,modal);if(e.key==='Escape'){e.preventDefault();modal.querySelector('#qrClose,button')?.click()}});
}
