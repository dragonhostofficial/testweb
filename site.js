async function loadSite(){
 const response=await fetch('/api/site'); if(!response.ok) throw new Error('Unable to load site settings'); const s=await response.json();
 const root=document.documentElement;root.style.setProperty('--orange',s.primaryColor||'#ff7a18');root.style.setProperty('--gold',s.secondaryColor||'#ffb15c');
 document.title=(s.brand||'DragonHost')+' | Hosting built to perform';
 const brand=(s.brand||'DRAGONHOST').replace(/HOST$/,'<span class="brand-accent">HOST</span>');document.getElementById('brand').innerHTML=brand;document.getElementById('footerBrand').textContent=s.brand||'DRAGONHOST';
 document.getElementById('subtitle').textContent=s.subtitle||'High-performance hosting for communities, creators and ambitious projects.';
 document.getElementById('badge').textContent=s.heroBadge||'HOST YOUR NEXT BIG IDEA';
 document.getElementById('aboutText').textContent=s.about||'';document.getElementById('mission').textContent=s.mission||'';
 const email=document.getElementById('email');email.textContent=s.email||'';email.href=s.email?'mailto:'+s.email:'#';document.getElementById('footerText').textContent=s.footer||'© DragonHost. All rights reserved.';
 ['navDiscord','heroDiscord','contactDiscord','footerDiscord','whyDiscord','finalDiscord'].forEach(id=>{const el=document.getElementById(id);if(el)el.href=s.discord||'#'});
 document.getElementById('stats').innerHTML=(s.stats||[]).map(x=>`<div class="stat"><b>${esc(x.value)}</b><span>${esc(x.label)}</span></div>`).join('');
 renderPlans('vpsCards',s.vps,s.discord,'VPS');renderPlans('mcCards',s.minecraft,s.discord,'GAME SERVER');renderPlans('botCards',s.bot,s.discord,'BOT HOSTING');
 document.getElementById('faqs').innerHTML=(s.faqs||[]).map(x=>`<details class="faq-item"><summary>${esc(x.q)}</summary><p>${esc(x.a)}</p></details>`).join('');
 const toggle=document.querySelector('.menu-toggle'),nav=document.querySelector('.main-nav');toggle?.addEventListener('click',()=>{const open=nav.classList.toggle('open');toggle.setAttribute('aria-expanded',String(open));toggle.textContent=open?'×':'☰'});nav?.querySelectorAll('a').forEach(a=>a.addEventListener('click',()=>{nav.classList.remove('open');toggle?.setAttribute('aria-expanded','false');if(toggle)toggle.textContent='☰'}));
}
function esc(v){return String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function renderPlans(id,items,url,type){const el=document.getElementById(id);if(!el)return;el.innerHTML=(items||[]).map((p,i)=>`<article class="plan ${i===1?'featured':''}">${i===1?'<span class="plan-tag">POPULAR CHOICE</span>':''}<div class="plan-kicker">${type}</div><h3>${esc(p.name)}</h3><p class="desc">${esc(p.description)}</p><div class="price">${esc(p.price)} <small>${esc(p.period||'/month')}</small></div><ul>${(p.specs||[]).map(v=>`<li>${esc(v)}</li>`).join('')}</ul><a class="button" href="${esc(url||'#')}" target="_blank" rel="noopener">Choose this plan <span>↗</span></a></article>`).join('')}
loadSite().catch(err=>console.error('DragonHost site:',err));
