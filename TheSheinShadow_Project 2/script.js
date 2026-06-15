const $ = (s, r=document) => r.querySelector(s);
const $$ = (s, r=document) => [...r.querySelectorAll(s)];

// Progress bar
const progress = $('.progress span');
window.addEventListener('scroll', () => {
  const h = document.documentElement.scrollHeight - innerHeight;
  progress.style.width = `${Math.max(0, Math.min(100, scrollY / h * 100))}%`;
}, {passive:true});

// Reveals with generous threshold to avoid hidden narrative panels
const revealObserver = new IntersectionObserver((entries) => {
  entries.forEach(e => { if (e.isIntersecting) e.target.classList.add('visible'); });
}, { threshold: 0.05, rootMargin: '0px 0px -8% 0px' });
$$('.reveal').forEach(el => revealObserver.observe(el));

// Nav active states
const navLinks = $$('.rail a');
const navObserver = new IntersectionObserver((entries)=>{
  entries.forEach(e=>{
    if(e.isIntersecting){
      const id = e.target.dataset.nav;
      navLinks.forEach(a=>a.classList.toggle('active', a.getAttribute('href') === `#${id}`));
    }
  })
},{threshold:.35});
$$('[data-nav]').forEach(s=>navObserver.observe(s));

// Algorithm stepper
const captions = [
  'Browsing creates the first behavioural signal.',
  'A like marks interest and feeds preference data into the system.',
  'Watch time suggests attention depth and possible trend strength.',
  'Purchase behaviour confirms demand and helps prioritize similar products.',
  'The system recommends related products to keep the cycle moving.',
  'Successful signals can inform testing, production, and scaling decisions.'
];
const stepButtons = $$('.step-buttons button');
const nodes = $$('.native-loop .node');
const stepCaption = $('.step-caption');
stepButtons.forEach(btn=>btn.addEventListener('click',()=>{
  const i = Number(btn.dataset.step);
  stepButtons.forEach(b=>b.classList.toggle('active', b===btn));
  nodes.forEach((n,idx)=>n.classList.toggle('active', idx===i));
  if(stepCaption) stepCaption.textContent = captions[i];
}));

// Gallery controls
const gallery = $('#haulGallery');
$('#nextGallery')?.addEventListener('click',()=>gallery.scrollBy({left:gallery.clientWidth*.85,behavior:'smooth'}));
$('#prevGallery')?.addEventListener('click',()=>gallery.scrollBy({left:-gallery.clientWidth*.85,behavior:'smooth'}));

// Synchronized route steps
const routeCaptions = [
  'Stage 1: small-batch production responds to detected demand.',
  'Stage 2: export hubs consolidate goods and prepare cross-border movement.',
  'Stage 3: freight corridors move inventory through air or ocean networks.',
  'Stage 4: regional distribution and last-mile delivery complete the journey.'
];
const routeOffsets = [760, 520, 260, 0];
const routeButtons = $$('.route-steps button');
const routePath = $('.route-path');
const routePoints = $$('.route-point');
const routeCaption = $('.route-caption');
function setRoute(i){
  routeButtons.forEach((b,idx)=>b.classList.toggle('active', idx===i));
  if(routePath) routePath.style.strokeDashoffset = routeOffsets[i];
  routePoints.forEach((p,idx)=>p.classList.toggle('active', idx<=i));
  if(routeCaption) routeCaption.textContent = routeCaptions[i];
}
routeButtons.forEach(btn=>btn.addEventListener('click',()=>setRoute(Number(btn.dataset.route))));
setRoute(0);

// comparison slider
const range = $('#compareRange');
const mask = $('.compare-box .mask');
range?.addEventListener('input',()=>{
  const v = Number(range.value);
  mask.style.width = `${100-v}%`;
});

// dialogs
$$('[data-modal]').forEach(btn=>btn.addEventListener('click',()=>{$('#'+btn.dataset.modal)?.showModal();}));
$$('dialog .close').forEach(btn=>btn.addEventListener('click',()=>btn.closest('dialog').close()));

// Keyboard accessibility for dialogs
$$('dialog').forEach(d=>d.addEventListener('click',e=>{ if(e.target === d) d.close(); }));
