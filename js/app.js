(() => {
  "use strict";
  const CFG=window.CH_CONFIG||{}, src=window.CH_SRC, catalogue=window.CH_STUDIO;
  const $=(s,el=document)=>el.querySelector(s), $$=(s,el=document)=>[...el.querySelectorAll(s)];
  const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer=matchMedia('(hover: hover) and (pointer: fine)').matches;
  const fmtKm=n=>(Number(n)||0).toLocaleString('es-AR')+' km';
  const waLink=txt=>'https://wa.me/'+(CFG.whatsapp||'')+'?text='+encodeURIComponent(txt);
  const stage=$('.stage'),carsEl=$('.cars'),modelEl=$('.model'),brandEl=$('.brand-inner'),viewer=$('#viewer');
  const strip=$('.model-strip'),hoodButton=$('.switch-hood'),inspection=$('.inspection'),lightsButton=$('.switch-lights');
  const indexStr=n=>String(n).padStart(2,'0');
  let pendingAction=null,rear=null;
  let lenis=null,idx=0,carEl=null,hood=null,autos=[],firstShown=false,busy=false,lit=true,night=false;
  let timer=null,progress=null,playing=!reduce,stageVisible=true,drag=null,queued=null,hidePanel,enterMotion;
  const current=()=>autos[idx].plan;
  const HOT=9000;
  function illumination(p){
    return '<svg class="lights" viewBox="0 0 '+p.w+' '+p.h+'" aria-hidden="true">'+
      p.tracks.map((s,i)=>'<path class="tube" pathLength="1" style="--i:'+i+'" d="'+s+'"/>').join('')+
      '</svg>'+p.rays.map(([x,y,r,a],i)=>'<i class="glow" style="--i:'+i+';left:'+(x/p.w*100)+'%;top:'+(y/p.h*100)+'%;width:'+(r*3.8/p.w*100)+'%;--a:'+a+'"></i>').join('');
  }
  function makeCar(a) {
    const el=document.createElement('div'),p=a.plan;
    el.className='car '+p.key;
    el.innerHTML='<div class="car-body" style="--r:'+p.w+'/'+p.h+'">'+
      '<div class="floor-shade"></div><div class="beams"></div><div class="reflection"><img alt="" draggable="false"></div>'+
      '<img class="car-img" alt="'+esc(a.marca+' '+p.model)+'" draggable="false">'+
      '<span class="sweep"></span><canvas class="mechanism" hidden aria-hidden="true"></canvas>'+illumination(p)+
      '<button type="button" class="pin" title="Tocá o arrastrá para mover el capot" aria-label="Abrir capot de '+esc(p.car)+'" aria-expanded="false"><span></span></button></div>';
    if(p.key==='corvette'){
      const b=document.createElement('button');b.type='button';b.className='rear-pin';
      b.setAttribute('aria-label','Abrir portón trasero del Corvette');b.setAttribute('aria-expanded','false');
      b.title='Ver motor · Portón trasero';b.innerHTML='<span></span>';
      $('span',b).append($('.show-engine .ico').cloneNode(true));
      $('.car-body',el).append(b);
      b.addEventListener('click',e=>{
        if(b.dataset.moved&&e.detail){delete b.dataset.moved;return}
        if(el===carEl)toggleRear(!rear.open);
      });
    }
    const url=src(a.imagen);$$('img',el).forEach(i=>i.src=url);
    $('.sweep',el).style.maskImage='url("'+url+'")';
    carsEl.appendChild(el);
    const pin=$('.pin',el);
    pin.addEventListener('click',e=>{
      if(pin.dataset.moved && e.detail){delete pin.dataset.moved;return}
      if(el===carEl)toggleHood(!hood.open);
    });
    return el;
  }
  function createStrip(){
    autos.forEach((a,i)=>{
      const b=document.createElement('button');b.type='button';
      b.setAttribute('aria-label','Mostrar '+a.marca+' '+a.modelo);
      b.innerHTML='<img alt="" draggable="false"><span>'+esc(a.modelo)+'</span>';
      $('img',b).src=src(a.imagen);
      b.addEventListener('click',()=>go(i,0,true));strip.append(b);
    });
  }
  function info(a){
    $('.counter .cur').textContent=indexStr(idx+1);
    $('.counter .tot').textContent=indexStr(autos.length);
    $$('.model-strip button').forEach((b,i)=>b.setAttribute('aria-pressed',String(i===idx)));
    stage.dataset.model=a.plan.key;
    const connect=$('.ask-car');
    connect.href=waLink('Hola, CH Motors. Me interesa el '+a.marca+' '+a.modelo+'. ¿Tienen una unidad disponible o pueden ayudarme a buscar una?');
    connect.title='Consultar por el '+a.marca+' '+a.modelo+' por WhatsApp';
    modelEl.setAttribute('aria-label',a.marca+' '+a.modelo);
    lightsButton.setAttribute('aria-pressed',String(lit));
    const motor=$('.show-engine');
    if(a.plan.key==='corvette')motor.setAttribute('aria-expanded','false');else motor.removeAttribute('aria-expanded');
    $('span',motor).textContent='Ver motor';
    dataPanel(a,false);
  }
  function dataPanel(a,isRear){
    if(isRear){
      const photo=a.plan.album[a.plan.engine];
      $('h2',inspection).textContent='V8 central';
      $('p',inspection).textContent='El portón de vidrio del Stingray Coupé da acceso al V8 de 6,2 litros detrás de los asientos.';
      $('.inspect-img').src=src(photo.file);$('.inspect-img').alt='Motor V8 LT2 del Stingray · Foto de referencia';
      inspection.setAttribute('aria-label','Detalle del motor central');
      return;
    }
    inspection.setAttribute('aria-label','Detalle del capot');
    $('h2',inspection).textContent=a.plan.about;
    $('p',inspection).textContent=a.plan.caption;
    $('.inspect-img').src=src(a.plan.album[1].file);
    $('.inspect-img').alt=a.plan.about+' · Foto de referencia';
  }
  function cancel(){clearTimeout(timer);progress?.cancel();progress=null}
  function schedule(){
    cancel();
    if(!playing||busy||!firstShown||!stageVisible||document.hidden||viewer.open||drag||hood?.open||rear?.open||autos.length<2)return;
    const bar=$('.counter .bar i');
    progress=bar.animate([{transform:'scaleX(0)'},{transform:'scaleX(1)'}],{duration:HOT,fill:'forwards'});
    timer=setTimeout(()=>go(idx+1,1,false),HOT);
  }
  function autoPlay(next){
    playing=next;
    const btn=$('.play-toggle');
    btn.classList.toggle('paused',!playing);stage.classList.toggle('paused',!playing);
    btn.title=playing?'Pausar pase automático':'Iniciar pase automático';
    btn.setAttribute('aria-label',btn.title);
    if(playing && hood?.open) toggleHood(false,false);
    if(playing && rear?.open) toggleRear(false,false);
    schedule();
    // Sin botón de pausa: después de un rato sin tocar nada, vuelve a pasar solo
    clearTimeout(autoPlay.t);
    if(!next&&!reduce)autoPlay.t=setTimeout(function again(){
      if(hood?.open||rear?.open||$('#viewer')?.open||busy){autoPlay.t=setTimeout(again,4000);return}
      autoPlay(true);
    },12000);
  }
  function arrive(el){
    el.classList.toggle('lit',lit);el.classList.add('arrived');
    stage.classList.remove('moving','swapping');
    busy=false;
    if(queued){const req=queued;queued=null;if(req[0]!==idx){go(...req);return}}
    if(pendingAction){const action=pendingAction;pendingAction=null;action();return}
    schedule();
  }
  function closePanel(instant=false){
    stage.classList.remove('inspecting');clearTimeout(hidePanel);
    inspection.inert=true;
    if(instant||reduce)inspection.hidden=true;
    else hidePanel=setTimeout(()=>inspection.hidden=true,480);
  }
  function showPanel(){
    clearTimeout(hidePanel);inspection.inert=false;inspection.hidden=false;
    void inspection.offsetWidth;stage.classList.add('inspecting');
  }
  function toggleRear(open,pause=true,instant=false){
    if(!rear)return;
    if(busy){if(pause){autoPlay(false);pendingAction=()=>toggleRear(open)}return}
    if(pause)autoPlay(false);
    if(open&&hood?.open)toggleHood(false,false);
    rear.animate(open,instant||reduce);
    carEl.classList.toggle('rear-open',open);
    const trigger=$('.show-engine'),handle=$('.rear-pin',carEl);
    handle.setAttribute('aria-label',(open?'Cerrar':'Abrir')+' portón trasero del Corvette');
    handle.title=open?'Cerrar portón':'Ver motor · Portón trasero';
    [trigger,handle].forEach(b=>b.setAttribute('aria-expanded',String(open)));
    $('span',trigger).textContent=open?'Cerrar portón':'Ver motor';
    if(open){dataPanel(autos[idx],true);showPanel()}else if(!hood?.open)closePanel(instant);
    $('#announce').textContent=open?'Portón trasero abierto. '+$('p',inspection).textContent:'Portón trasero cerrado';
  }
  function toggleHood(open,pause=true,instant=false){
    if(!hood)return;
    if(busy){if(pause){autoPlay(false);pendingAction=()=>toggleHood(open)}return}
    if(pause)autoPlay(false);
    if(open&&rear?.open)toggleRear(false,false);
    const pin=$('.pin',carEl);
    hood.animate(open,instant||reduce);
    carEl.classList.toggle('open',open);
    $('span',hoodButton).textContent=open?'Cerrar capot':'Abrir capot';
    hoodButton.setAttribute('aria-expanded',String(open));
    pin.setAttribute('aria-label',(open?'Cerrar':'Abrir')+' capot de '+current().car);
    pin.setAttribute('aria-expanded',String(open));
    if(open){
      dataPanel(autos[idx],false);showPanel();
    } else if(!rear?.open)closePanel(instant);
    $('#announce').textContent=open?current().about+'. '+current().caption:'Capot cerrado';
  }
  function go(to,dir,manual=false,fromPx=0) {
    if(!autos.length||viewer.open)return;
    if(manual)autoPlay(false);
    to=(to+autos.length)%autos.length;
    if(busy){queued=[to,dir,manual];pendingAction=null;return}
    if(to===idx)return;
    if(!dir)dir=to>idx?1:-1;
    cancel();drag=null;
    if(hood.open||hood.value>0)toggleHood(false,false,true);
    hood.stop();
    if(rear?.open||rear?.value>0)toggleRear(false,false,true);
    rear?.stop();
    const old=carEl;
    busy=true;stage.classList.add('swapping','moving');
    const W=innerWidth+Math.min(500,carsEl.offsetWidth*.5),dur=reduce?1:1230;
    const o={duration:dur,easing:'cubic-bezier(.76,0,.24,1)',fill:'forwards'};
    old.inert=true;old.classList.remove('lit','arrived','open');old.style.transform='';
    old.animate([{transform:'translate3d('+fromPx+'px,0,0)'},{transform:'translate3d('+(-dir*W)+'px,0,0)'}],o).onfinish=()=>old.remove();
    exitTitle(dir);idx=to;
    const a=autos[idx],neo=makeCar(a);carEl=neo;
    hood=CHBonnet.attach(neo,a.plan);rear=CHBonnet.hatch(neo,a.plan);
    const anim=neo.animate([{transform:'translate3d('+(dir*W+fromPx)+'px,0,0)'},{transform:'translate3d(0,0,0)'}],o);
    const swap=()=>{info(a);setTitle(a,dir);stage.classList.remove('swapping')};
    if(reduce)swap();else setTimeout(swap,dur*.44);
    anim.onfinish=()=>{anim.cancel();if(!reduce)settle(neo);arrive(neo)};
  }
  function firstCar(){
    if(firstShown||!autos.length)return;
    firstShown=true;
    const a=autos[0];carEl=makeCar(a);info(a);
    hood=CHBonnet.attach(carEl,a.plan);rear=CHBonnet.hatch(carEl,a.plan);setTitle(a,1);
    if(reduce){arrive(carEl);return}
    stage.classList.add('moving');busy=true;
    enterMotion=carEl.animate([{transform:'translate3d('+(innerWidth*1.1)+'px,0,0)'},{transform:'none'}],{duration:1380,delay:70,easing:'cubic-bezier(.12,.85,.22,1)',fill:'backwards'});
    enterMotion.onfinish=()=>{settle(carEl);arrive(carEl);enterMotion=null};
  }
  function splitModel(text) {
    return [...text].map(ch => ch === " " ? '<span class="sp"></span>' : `<span class="ch">${esc(ch)}</span>`).join("");
  }

  /* Letras: entran desde el lado del que viene el auto, una por una */
  function setTitle(a, dir) {
    brandEl.textContent = a.marca;
    modelEl.innerHTML = splitModel(a.modelo);
    const chars = $$(".ch", modelEl);
    const n = chars.length;
    brandEl.style.transition = "none";
    brandEl.style.transform = "translateY(110%)";
    brandEl.style.opacity = "0";
    chars.forEach(c => {
      c.style.transition = "none";
      c.style.transform = `translate(${dir * 90}px, 0) scale(.9)`;
      c.style.opacity = "0";
    });
    void modelEl.offsetWidth;
    brandEl.style.transition = "";
    brandEl.style.transitionDelay = ".1s";
    brandEl.style.transform = "none";
    brandEl.style.opacity = "1";
    chars.forEach((c, i) => {
      const order = dir > 0 ? i : n - 1 - i;
      c.style.transition = "";
      c.style.transitionDelay = `${.12 + order * .04}s`;
      c.style.transform = "none";
      c.style.opacity = "1";
    });
  }

  function exitTitle(dir) {
    brandEl.style.transitionDelay = "0s";
    brandEl.style.transform = "translateY(-110%)";
    brandEl.style.opacity = "0";
    const chars = $$(".ch", modelEl);
    const n = chars.length;
    chars.forEach((c, i) => {
      const order = dir > 0 ? i : n - 1 - i;
      c.style.transition = "transform .55s cubic-bezier(.7,0,.84,0), opacity .45s";
      c.style.transitionDelay = `${order * .018}s`;
      c.style.transform = `translate(${-dir * 110}px, 0) scale(.9)`;
      c.style.opacity = "0";
    });
  }

  function settle(car) {
    car.animate([
      { transform: "translateY(0) rotate(0)" },
      { transform: "translateY(4px) rotate(.35deg)", offset: .35 },
      { transform: "translateY(-1px) rotate(-.1deg)", offset: .7 },
      { transform: "translateY(0) rotate(0)" }
    ], { duration: 800, easing: "cubic-bezier(.16,1,.3,1)", composite: "add" });
  }

  /* ---------- Vendidos y stock ---------- */
  function renderLists(data) {
    const sold = $(".sold");
    sold.innerHTML = (data.vendidos || []).map(v => `
      <article class="sold-card">
        <span class="sold-badge"><i></i>${v.nota ? "Vendido en " + esc(v.nota.toLowerCase()) : "Vendido"}</span>
        <h3>${esc(v.marca)} ${esc(v.modelo)}</h3>
        <p class="muted">${esc(v.anio)} · ${fmtKm(v.km)}</p>
        ${v.precio ? `<p class="sold-price">${esc(v.precio)}</p>` : `<p class="sold-price muted-price">Vendido</p>`}
      </article>`).join("");
    const stock = $(".stock");
    if (stock) stock.innerHTML = (data.stock || []).map(v => `
      <a class="stock-row" href="${esc(CFG.motordil || "#")}" target="_blank" rel="noopener" data-cursor="Ver">
        <span class="stock-year">${esc(v.anio)}</span>
        <span><span class="stock-name">${esc(v.marca)} ${esc(v.modelo)}</span><span class="stock-ver" style="display:block">${esc(v.version || "")} · ${fmtKm(v.km)}</span></span>
        <span class="stock-price">${esc(v.precio || "Consultar")}</span>
      </a>`).join("");
    $$(".sold-card, .stock-row").forEach((c, i) => { c.style.transitionDelay = `${(i % 4) * .07}s`; revealIO.observe(c); });
  }

  /* ---------- Apariciones al hacer scroll ---------- */
  const revealIO = new IntersectionObserver(entries => entries.forEach(en => {
    if (en.isIntersecting) { en.target.classList.add("in"); revealIO.unobserve(en.target); }
  }), { threshold: .18, rootMargin: "0px 0px -6% 0px" });

  function splitHeadings() {
    $$("[data-split]").forEach(h => {
      const dot = h.querySelector(".h-dot");
      const words = h.childNodes[0].textContent.trim().split(/\s+/);
      h.innerHTML = words.map((w, i) => `<span class="w"><span style="transition-delay:${i * .08}s">${esc(w)}</span></span>`).join(" ");
      if (dot) h.appendChild(dot);
      revealIO.observe(h);
    });
    $$("[data-reveal]").forEach(el => revealIO.observe(el));
  }

  /* ---------- Cinta de marca ---------- */
  const marquee = { x: 0, w: 0, speed: 1 };
  function buildMarquee() {
    const track = $(".marquee-track");
    const item = `<div class="marquee-item"><span>CH<i style="width:.2em;height:.2em;margin-left:.08em"></i></span><span class="thin">MOTORS.</span><i></i><span>Autos seleccionados</span><i></i><span>CH<i style="width:.2em;height:.2em;margin-left:.08em"></i></span><span class="thin">MOTORS.</span><i></i><span>Tu próximo auto</span><i></i></div>`;
    track.innerHTML = item + item + item;
    marquee.w = track.firstElementChild.getBoundingClientRect().width;
  }

  /* ---------- Contacto ---------- */
  function contact() {
    $$(".js-whatsapp").forEach(el => el.href = waLink("Hola CH MOTORS! Quería hacer una consulta."));
    $$(".js-instagram").forEach(el => el.href = `https://instagram.com/${CFG.instagram || ""}`);
    $(".js-whatsapp-text").textContent = CFG.whatsappTexto || "";
    $(".js-instagram-text").textContent = "@" + (CFG.instagram || "");
    $(".js-direccion-text").textContent = CFG.direccion || "";
    $$(".js-vender").forEach(el => el.href = waLink("Hola CH MOTORS! Quiero vender mi auto. Es un "));
    $$(".js-mapa").forEach(el => el.href = CFG.mapa || "#");
    $$(".js-motordil").forEach(el => el.href = CFG.motordil || "#");
    $$(".js-buscar").forEach(el => el.href = waLink("Hola CH MOTORS! Estoy buscando un auto: "));
    $(".js-year").textContent = new Date().getFullYear();
  }

  /* ---------- Números que cuentan hacia arriba ---------- */
  function counters() {
    const io = new IntersectionObserver(es => es.forEach(en => {
      if (!en.isIntersecting) return;
      io.unobserve(en.target);
      const el = en.target, end = +el.dataset.count, pre = el.dataset.prefix || "";
      const t0 = performance.now(), D = reduce ? 1 : 1800;
      const tick = now => {
        const k = Math.min(1, (now - t0) / D), e = 1 - Math.pow(1 - k, 4);
        el.textContent = pre + Math.round(end * e).toLocaleString("es-AR");
        if (k < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    }), { threshold: .6 });
    $$("[data-count]").forEach(el => io.observe(el));
  }

  /* ---------- Plano del salón: resaltar zonas ---------- */
  function salonPlan() {
    const plan = $(".plan");
    if (!plan) return;
    $$(".salon-list li").forEach(li => {
      const z = li.dataset.zone;
      li.addEventListener("mouseenter", () => plan.dataset.focus = z);
      li.addEventListener("mouseleave", () => delete plan.dataset.focus);
    });
  }

  /* ---------- Intro: el logo aparece y la cámara entra por el punto ---------- */
  function intro() {
    const box = $("#intro");
    const logo = $(".intro-logo");
    const c = $(".il-c"), h = $(".il-h"), dot = $(".il-dot"), motors = $(".il-motors");
    let done = false;

    const finish = () => {
      if (done) return;
      done = true;
      box.classList.add("gone");
      document.body.classList.remove("is-intro");
      lenis?.start();
      firstCar();
    };
    if (reduce) { finish(); return; }

    lenis?.stop();

    const E = "cubic-bezier(.16,1,.3,1)";
    const opt = (duration, delay, easing = E) => ({ duration, delay, easing, fill: "forwards" });
    c.animate([{ opacity: 0, transform: "translateY(35%)" }, { opacity: 1, transform: "none" }], opt(900, 100));
    h.animate([{ opacity: 0, transform: "translateY(35%)" }, { opacity: 1, transform: "none" }], opt(900, 220));
    dot.animate([{ transform: "scale(0)" }, { transform: "scale(1.35)", offset: .6 }, { transform: "scale(1)" }], opt(620, 420));
    motors.animate([{ opacity: 0, letterSpacing: "1.1em" }, { opacity: 1, letterSpacing: ".5em" }], opt(800, 450));

    setTimeout(() => {
      if (done) return;
      // Zoom hacia el punto: el punto crece hasta llenar la pantalla
      const lr = logo.getBoundingClientRect(), dr = dot.getBoundingClientRect();
      const cx = dr.left + dr.width / 2, cy = dr.top + dr.height / 2;
      logo.style.transformOrigin = `${cx - lr.left}px ${cy - lr.top}px`;
      const far = Math.max(Math.hypot(cx, cy), Math.hypot(innerWidth - cx, cy), Math.hypot(cx, innerHeight - cy), Math.hypot(innerWidth - cx, innerHeight - cy));
      const scale = (far / (dr.width / 2)) * 1.08;
      motors.animate([{ opacity: 1 }, { opacity: 0 }], opt(300, 0, "ease-out"));
      const zoom = logo.animate([{ transform: "scale(1)" }, { transform: `scale(${scale})` }], { duration: 860, easing: "cubic-bezier(.8,0,.2,1)", fill: "forwards" });
      zoom.onfinish = () => {
        if (done) return;
        // Ya estamos "dentro" del punto: pantalla índigo. Se abre un círculo y aparece la página.
        box.style.background = "var(--indigo)";
        logo.style.visibility = "hidden";
        document.body.classList.remove("is-intro");
        firstCar();
        const t0 = performance.now(), D = 760;
        const step = now => {
          if (done) return;
          const k = Math.min(1, (now - t0) / D);
          const e = 1 - Math.pow(1 - k, 3);
          const r = e * far * 1.05;
          const m = `radial-gradient(circle at ${cx}px ${cy}px, transparent ${r}px, #000 ${r + 1}px)`;
          box.style.webkitMaskImage = m; box.style.maskImage = m;
          if (k < 1) requestAnimationFrame(step); else finish();
        };
        requestAnimationFrame(step);
      };
    }, 1260);
  }

  function gestures(){
    const finish=(e,cancelled=false)=>{
      if(!drag||drag.id!==e.pointerId)return;
      const d=drag;drag=null;
      if(d.handle){
        if(d.used){
          d.handle.dataset.moved='1';
          const chosen=cancelled?d.initial:d.part.value>.48;
          if(d.part===rear)toggleRear(chosen);else toggleHood(chosen);
          setTimeout(()=>delete d.handle.dataset.moved,250);
        }
        return;
      }
      if(!d.used){schedule();return}
      let v=Math.abs(d.dx)/(performance.now()-d.time+1);
      if(!cancelled&&(Math.abs(d.dx)>.12*innerWidth||(Math.abs(d.dx)>34&&v>.48))){
        const dir=d.dx<0?1:-1;
        go(idx+dir,dir,true,d.dx);
      }else{
        carEl.style.transform='';
        if(!reduce)carEl.animate([{transform:'translateX('+d.dx+'px)'},{transform:'none'}],{duration:500,easing:'cubic-bezier(.34,1.56,.64,1)'});
        stage.classList.remove('moving');schedule();
      }
    };
    stage.addEventListener('pointerdown',e=>{
      if(busy||!e.isPrimary||e.button!==0||!carEl)return;
      let handle=e.target.closest('.pin, .rear-pin');
      const part=handle?.classList.contains('rear-pin')?rear:hood;
      if(!handle&&e.target.closest('a,button,.inspection,.stage-bottom'))return;
      if(handle){delete handle.dataset.moved;handle.setPointerCapture(e.pointerId);autoPlay(false)}
      drag={id:e.pointerId,x:e.clientX,y:e.clientY,dx:0,handle,part,used:false,initial:part.open,start:part.value,time:performance.now()};
      cancel();
    });
    stage.addEventListener('pointermove',e=>{
      if(!drag||drag.id!==e.pointerId)return;
      const d=drag,dx=e.clientX-d.x,dy=e.clientY-d.y;
      if(d.handle){
        if(Math.abs(dy)>5||d.used){
          d.used=true;
          const span=Math.max(88,$('.car-body',carEl).clientWidth*.20);
          d.part.set(d.start-dy/span);
        }
        return;
      }
      if(!d.used){
        if(Math.abs(dx)+Math.abs(dy)<9)return;
        if(Math.abs(dy)>Math.abs(dx)){drag=null;schedule();return}
        d.used=true;stage.setPointerCapture(e.pointerId);
        stage.classList.add('moving');autoPlay(false);
      }
      d.dx=dx;
      carEl.style.transform='translate3d('+dx+'px,0,0)';
    });
    stage.addEventListener('pointerup',e=>finish(e));
    stage.addEventListener('pointercancel',e=>finish(e,true));
    stage.addEventListener('lostpointercapture',e=>{if(drag&&drag.id===e.pointerId)finish(e,true)});
    let lock=0;
    stage.addEventListener('wheel',e=>{
      if(Math.abs(e.deltaX)>Math.abs(e.deltaY)&&Math.abs(e.deltaX)>22&&performance.now()>lock&&!busy){
        lock=performance.now()+1400;
        const d=Math.sign(e.deltaX);go(idx+d,d,true);
      }
    },{passive:true});
    $('.prev').onclick=()=>go(idx-1,-1,true);
    $('.next').onclick=()=>go(idx+1,1,true);
    hoodButton.onclick=()=>{if(enterMotion)enterMotion.finish();if(enterMotion&&busy){enterMotion.onfinish=null;enterMotion=null;arrive(carEl)} toggleHood(!hood?.open)};
    lightsButton.onclick=()=>{if(!carEl)return;autoPlay(false);lit=!lit;carEl.classList.toggle('lit',lit);lightsButton.setAttribute('aria-pressed',String(lit));$('#announce').textContent=lit?'Luces encendidas':'Luces apagadas'};
    if($('.theme'))$('.theme').onclick=e=>{
      night=!night;autoPlay(false);document.body.classList.toggle('night',night);
      e.currentTarget.setAttribute('aria-pressed',String(night));
      e.currentTarget.title=night?'Modo día':'Modo noche';
      e.currentTarget.setAttribute('aria-label',e.currentTarget.title);
      $('#announce').textContent=night?'Modo noche':'Modo día';
      if(scrollY>stage.offsetHeight*.8)$('#inicio').scrollIntoView({behavior:reduce?'instant':'smooth'});
    };
    if($('.play-toggle'))$('.play-toggle').onclick=()=>autoPlay(!playing);
    autoPlay(!reduce);
    document.addEventListener('keydown',e=>{
      if(e.altKey||e.metaKey||e.ctrlKey||/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)||e.target.isContentEditable)return;
      if(viewer.open)return;
      if(e.key==='Escape'&&header.classList.contains('expanded')){menu(false);$('.hamburger').focus();return}
      if(!stageVisible||!firstShown||document.body.classList.contains('is-intro'))return;
      if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();const sign=e.key==='ArrowRight'?1:-1;go(idx+sign,sign,true)}
      if(e.key==='Escape'&&rear?.open){toggleRear(false);$('.show-engine').focus({preventScroll:true});return}
      if(e.key==='Escape'&&hood.open){toggleHood(false);hoodButton.focus({preventScroll:true})}
    });
    new IntersectionObserver(([e])=>{stageVisible=e.intersectionRatio>=.38;schedule()},{threshold:[0,.38,1]}).observe(stage);
    document.addEventListener('visibilitychange',schedule);
  }
  function album(){
    let pic=0,zoom=false,initialFocus,sx=0,sy=0,dx=0,dy=0,px=0,py=0,pressed=false,travel=false;
    const frame=$('.v-pan'),img=$('img',frame),rail=$('.v-rail'),zoomBtn=$('.v-zoom');
    function pan(){
      const maxX=Math.max(0,(img.clientWidth*2.1-frame.clientWidth)/2),maxY=Math.max(0,(img.clientHeight*2.1-frame.clientHeight)/2);
      px=Math.min(maxX,Math.max(-maxX,px));py=Math.min(maxY,Math.max(-maxY,py));
      img.style.transform=zoom?'translate3d('+px+'px,'+py+'px,0) scale(2.1)':'none';
    }
    function toggle(z,event){
      zoom=z;
      px=py=0;
      if(z&&event&&event.detail){
        const r=img.getBoundingClientRect();px=(r.left+r.width/2-event.clientX)*1.4;py=(r.top+r.height/2-event.clientY)*1.4;
      }
      frame.setAttribute('aria-pressed',String(z));viewer.classList.toggle('zoom',z);
      [frame,zoomBtn].forEach(x=>x.setAttribute('aria-label',z?'Reducir foto':'Ampliar foto'));
      pan();
    }
    function show(i){
      const a=autos[idx],images=a.plan.album;
      pic=(i+images.length)%images.length;
      const p=images[pic];
      toggle(false);img.src=src(p.file);img.alt=a.marca+' '+a.modelo+' · '+p.name;
      if(!reduce)img.animate([{opacity:.25},{opacity:1}],{duration:320});
      $('.v-caption h3').textContent=p.name;
      $('.v-caption p').textContent=p.note||'';
      const link=$('.v-source');
      link.textContent=(pic?'Foto de referencia · ':'Foto de ')+p.origin;
      if(p.source)link.href=p.source;else link.removeAttribute('href');
      $$('button',rail).forEach((b,k)=>b.setAttribute('aria-pressed',String(pic===k)));
    }
    function open(i){
      if(!carEl||viewer.open)return;
      if(busy){autoPlay(false);pendingAction=()=>open(i);return}
      autoPlay(false);
      initialFocus=document.activeElement;
      const a=autos[idx];
      $('#viewer-car').textContent=a.marca+' '+a.plan.model;
      rail.replaceChildren();
      a.plan.album.forEach((v,k)=>{
        let b=document.createElement('button');b.type='button';b.innerHTML='<img alt=""><span>'+esc(v.name)+'</span>';
        $('img',b).src=src(v.file);b.onclick=()=>show(k);rail.append(b);
      });
      lenis?.stop();document.body.classList.add('viewing');
      viewer.showModal();$('.v-close').focus({preventScroll:true});show(i);
    }
    const detailMotor=()=>{
      if(busy){autoPlay(false);pendingAction=detailMotor;return}
      if(rear)toggleRear(!rear.open);else open(current().engine);
    };
    $('.show-engine').onclick=detailMotor;
    $('.show-pics').onclick=()=>open(0);
    $('.inspection-photo').onclick=()=>open(rear?.open?current().engine:1);
    $('.v-close').onclick=()=>viewer.close();
    $('.v-back').onclick=()=>show(pic-1);$('.v-next').onclick=()=>show(pic+1);
    viewer.addEventListener('close',()=>{
      document.body.classList.remove('viewing');lenis?.start();initialFocus?.focus({preventScroll:true});toggle(false);
    });
    viewer.addEventListener('keydown',e=>{
      if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();show(pic+(e.key==='ArrowLeft'?-1:1))}
      if(e.key==='Escape'&&zoom){e.preventDefault();toggle(false)}
    });
    zoomBtn.onclick=()=>toggle(!zoom);
    frame.onpointerdown=e=>{if(!e.isPrimary)return;frame.setPointerCapture(e.pointerId);sx=e.clientX;sy=e.clientY;dx=px;dy=py;pressed=true;travel=false};
    frame.onpointermove=e=>{
      if(!pressed||!e.isPrimary)return;
      if(Math.abs(sx-e.clientX)+Math.abs(sy-e.clientY)>7)travel=true;
      if(zoom&&travel){frame.classList.add('panning');px=dx+e.clientX-sx;py=dy+e.clientY-sy;pan()}
    };
    frame.onpointerup=e=>{
      if(!e.isPrimary)return;pressed=false;frame.classList.remove('panning');
      if(!zoom&&Math.abs(e.clientX-sx)>45)show(pic+(e.clientX>sx?-1:1));
    };
    frame.onpointercancel=()=>{pressed=false;frame.classList.remove('panning')};
    frame.ondragstart=e=>e.preventDefault();
    frame.onclick=e=>{if(!travel||!e.detail)toggle(!zoom,e);travel=false};
    window.addEventListener('resize',()=>{if(viewer.open)pan()});
  }
  const header=$('.topbar'),hamb=$('.hamburger');
  function menu(open){
    header.classList.toggle('expanded',open);
    hamb.setAttribute('aria-expanded',String(open));
    if(open)autoPlay(false);
  }
  function initNav(){
    hamb.onclick=()=>menu(!header.classList.contains('expanded'));
    document.addEventListener('click',e=>{if(!e.target.closest('.hamburger'))menu(false)});
    const links=$$('.nav a[href^="#"], .top-actions .valuation'), sections=links.map(a=>$(a.hash));
    if(window.Lenis&&!reduce){
      lenis=new Lenis({lerp:.095,wheelMultiplier:.98,smoothWheel:true});
      $$('a[href^="#"]').forEach(a=>a.addEventListener('click',e=>{
        if(!a.hash)return;
        const target=$(a.hash); if(!target)return;
        e.preventDefault();menu(false);
        lenis.scrollTo(target,{duration:1.15,offset:a.hash==='#inicio'?0:-48});
      }));
    }
    const sync=()=>{
      const y=scrollY;
      header.classList.toggle('scrolled',y>24);
      $('.wa-float').classList.toggle('show',y>innerHeight*.68&&y<$('#contacto').offsetTop-innerHeight*.6);
      document.body.classList.toggle('show-mbar',y>innerHeight*.66&&y<$('#cotizar').offsetTop-innerHeight*.5);
      let active=0,top=-Infinity;sections.forEach((s,i)=>{const pos=s.getBoundingClientRect().top;if(pos<=innerHeight*.45&&pos>top){active=i;top=pos}});
      links.forEach((a,i)=>{a.classList.toggle('active',i===active);if(i===active)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current')});
    };
    window.addEventListener('scroll',sync,{passive:true});sync();
    $$('.salon-list li').forEach(li=>{
      li.tabIndex=0;
      const highlight=()=>$('.plan').dataset.focus=li.dataset.zone;
      li.addEventListener('focus',highlight);li.addEventListener('click',highlight);
      li.addEventListener('blur',()=>delete $('.plan').dataset.focus);
    });
  }
  function quoteForm(){
    const form=$('.quote-form'),title=$('#cotizar h2'),copy=$('.quote-text'),note=$('.f-note',form);
    const normal=note.textContent,typ=form.elements.tipo;
    const help={
      vender:['¿Cuánto vale tu auto?','Contanos qué auto tenés para recibir una propuesta de compra por WhatsApp.'],
      consignar:['Vendemos tu auto','Pasanos los datos de tu auto y coordinamos cómo exhibirlo en nuestro salón de Olivos.'],
      comprar:['¿Qué auto buscás?','Decinos qué marca y modelo te interesan. Si querés, indicá el año y el kilometraje que preferís.']
    };
    function change(){
      const isBuy=typ.value==='comprar';
      title.textContent=help[typ.value][0];copy.textContent=help[typ.value][1];
      form.elements.km.nextElementSibling.textContent=isBuy?'Kilómetros máximos':'Kilómetros';
      form.elements.anio.nextElementSibling.textContent=isBuy?'Año desde':'Año';
      note.textContent=normal;note.classList.remove('error');
      $$('[aria-invalid]',form).forEach(input=>input.removeAttribute('aria-invalid'));
    }
    form.addEventListener('change',e=>{if(e.target.name==='tipo')change()});
    form.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.tagName==='INPUT'&&e.target.type!=='radio'){e.preventDefault();form.requestSubmit()}});
    $$('[data-type]').forEach(a=>a.addEventListener('click',()=>{typ.value=a.dataset.type;change()}));
    form.addEventListener('input',e=>{note.textContent=normal;note.classList.remove('error');e.target.removeAttribute('aria-invalid')});
    function error(name,text){
      const el=form.elements[name];el.setAttribute('aria-invalid','true');el.focus();
      note.textContent=text;note.classList.add('error');
    }
    form.addEventListener('submit',e=>{
      e.preventDefault();
      const val=name=>form.elements[name].value.trim();
      let km=val('km').replace(/[.\s]/g,'');
      if(!val('marca'))return error('marca','Completá la marca del auto.');
      if(!val('modelo'))return error('modelo','Completá el modelo del auto.');
      if(val('anio')&&(!/^\d{4}$/.test(val('anio'))||Number(val('anio'))<1886||Number(val('anio'))>new Date().getFullYear()+1))return error('anio','Revisá el año. Usá cuatro dígitos.');
      if(val('km')&&!/^\d{1,8}$/.test(km))return error('km','Indicá los kilómetros en números.');
      const buy=typ.value==='comprar';
      const ask={vender:'Quiero vender mi',consignar:'Quiero dejar en consignación mi',comprar:'Estoy buscando un'}[typ.value];
      const message=['¡Hola, CH Motors!'+(val('nombre')?' Soy '+val('nombre')+'.':''),ask+' '+val('marca')+' '+val('modelo')+'.',val('anio')?(buy?'A partir del año ':'Año ')+val('anio'):'',km?(buy?'Hasta ':'')+fmtKm(km):''].filter(Boolean).join('\n');
      window.open(waLink(message),'_blank','noopener,noreferrer');
    });
  }
  const mouse={x:0,y:0,sx:0,sy:0};
  function motion(){
    const par=$('.par'),title=$('.title-par'),track=$('.marquee-track'),how=$('.how-mark'),bl=$('.big-logo'),bn=$('.banner'),big=$('.banner-img');
    if(finePointer&&!reduce){
      stage.addEventListener('pointermove',e=>{mouse.x=e.clientX/innerWidth-.5;mouse.y=e.clientY/innerHeight-.5});
      stage.addEventListener('pointerleave',()=>{mouse.x=mouse.y=0});
    }
    if(reduce)return;
    let prev=0;
    const tick=t=>{
      lenis?.raf(t);
      const dt=Math.min(2.4,(t-prev)/16.667);prev=t;
      const sy=scrollY,H=innerHeight;
      if(sy<stage.offsetHeight){
        const p=Math.min(1,sy/H),lock=drag||hood?.open||rear?.open;
        mouse.sx+=((lock?0:mouse.x)-mouse.sx)*.065;
        mouse.sy+=((lock?0:mouse.y)-mouse.sy)*.065;
        par.style.transform='translate3d('+(mouse.sx*17-p*innerWidth*.17)+'px,'+(mouse.sy*6+p*H*.095)+'px,0) scale('+(1-p*.08)+')';
        title.style.transform='translate3d('+mouse.sx*-14+'px,'+(mouse.sy*-6-p*H*.19)+'px,0)';
        title.style.opacity=Math.max(0,1-p*1.6);
      }
      const vel=lenis?.velocity||0;
      if(marquee.w){
        marquee.speed+=((vel<0?-1:1)*(.62+Math.min(12,Math.abs(vel)*.33))-marquee.speed)*.08;
        marquee.x-=marquee.speed*dt;
        if(marquee.x< -marquee.w)marquee.x+=marquee.w;
        if(marquee.x>0)marquee.x-=marquee.w;
        track.style.transform='translate3d('+marquee.x+'px,0,0)';
      }
      if(sy>H){
        const r=how.parentElement.getBoundingClientRect(),b=bn.getBoundingClientRect();
        if(r.bottom>0&&r.top<H)how.style.transform='translate3d(0,'+(-r.top/H*100)+'px,0)';
        if(b.bottom>0&&b.top<H)big.style.transform='translate3d(0,'+(-b.top/H*12)+'%,0) scale(1.05)';
        if(bl.getBoundingClientRect().top<H)bl.style.transform='translateY('+Math.max(0,(bl.parentElement.getBoundingClientRect().top)*.16)+'px)';
      }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }
  async function init(){
    contact();initNav();splitHeadings();quoteForm();counters();salonPlan();motion();buildMarquee();addEventListener('resize',buildMarquee);
    const fallback=window.CH_LOCAL||{vitrina:[],vendidos:[]};
    let data=fallback;
    if(!window.CH_ASSETS && location.protocol!=='file:'){
      try{
        const r=await fetch('data/autos.json',{cache:'no-store'});
        if(r.ok){const fresh=await r.json();if(fresh.vitrina?.length)data=fresh}
      }catch{ /* La copia integrada permite abrir la vista previa sin conexión. */ }
    }
    renderLists(data);
    autos=data.vitrina.map(a=>({...a,plan:catalogue[a.imagen.split('/').pop().split('.')[0]]})).filter(a=>a.plan);
    if(!autos.length)autos=fallback.vitrina.map((a,i)=>({...a,plan:Object.values(catalogue)[i]}));
    createStrip();gestures();album();
    CHBonnet.preload(autos[0].imagen);
    const restore=()=>{if(!$('#intro').classList.contains('gone')){document.body.classList.remove('is-intro');$('#intro').classList.add('gone');lenis?.start();firstCar()}};
    setTimeout(restore,4400);
    if(location.hash&&document.getElementById(location.hash.slice(1))){restore();autoPlay(false);requestAnimationFrame(()=>document.getElementById(location.hash.slice(1)).scrollIntoView());return}
    intro();
    document.fonts.ready.then(buildMarquee);
  }
  init();
})();
