(() => {
  const CFG = window.CH_CONFIG || {};
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];

  /* ---------- Dibujo de autos de ejemplo (cuando no hay foto) ---------- */
  const BODIES = {
    sedan: {
      body: "M60,200 L60,172 Q62,152 92,146 L205,134 Q255,92 330,82 L480,80 Q542,84 592,130 L700,146 Q746,154 750,182 L752,204 Q750,215 735,215 L662,215 A62,62 0 0 0 538,215 L272,215 A62,62 0 0 0 148,215 L80,215 Q60,214 60,200 Z",
      glass: ["M228,137 Q268,100 336,92 L398,92 L398,137 Z", "M412,92 L476,92 Q524,96 562,137 L412,137 Z"],
      wheels: [[210, 215], [600, 215]], r: 50, light: [700, 160], tail: [66, 168]
    },
    hatch: {
      body: "M70,202 L70,162 Q72,136 102,120 Q162,82 232,76 L452,74 Q512,80 572,130 L690,148 Q736,156 740,184 L742,205 Q740,215 725,215 L652,215 A60,60 0 0 0 532,215 L264,215 A60,60 0 0 0 144,215 L88,215 Q70,214 70,202 Z",
      glass: ["M112,128 Q162,92 226,86 L332,86 L332,132 L108,134 Z", "M346,86 L446,86 Q500,90 546,132 L346,132 Z"],
      wheels: [[204, 215], [592, 215]], r: 48, light: [690, 162], tail: [76, 150]
    },
    pickup: {
      body: "M40,198 L40,140 L388,138 Q422,74 472,70 L560,70 Q602,72 632,125 L722,140 Q766,148 768,178 L770,205 Q768,218 750,218 L692,218 A66,66 0 0 0 560,218 L252,218 A66,66 0 0 0 120,218 L55,218 Q40,217 40,198 Z",
      glass: ["M410,132 Q432,84 470,80 L506,80 L506,132 Z", "M520,80 L556,80 Q592,84 614,132 L520,132 Z"],
      wheels: [[186, 218], [626, 218]], r: 54, light: [724, 156], tail: [46, 150],
      extra: '<path d="M40,141 L388,141" stroke="rgba(0,0,0,.25)" stroke-width="2"/><path d="M380,142 L380,210" stroke="rgba(0,0,0,.18)" stroke-width="2"/>'
    }
  };

  let uid = 0;
  function carSVG(auto) {
    const b = BODIES[auto.carroceria] || BODIES.sedan;
    const c = auto.color || "#2e2d74";
    const id = "g" + (++uid);
    const R = b.r + 12;
    const well = ([x, y]) => `<path d="M${x - R},${y} A${R},${R} 0 0 1 ${x + R},${y} Z" fill="#0d0d14"/>`;
    const wheel = ([x, y]) => `
      <g class="wheel">
        <circle cx="${x}" cy="${y}" r="${b.r}" fill="#121218"/>
        <circle cx="${x}" cy="${y}" r="${b.r * .62}" fill="url(#${id}rim)"/>
        ${[0, 72, 144, 216, 288].map(a => `<rect x="${x - 3.5}" y="${y - b.r * .6}" width="7" height="${b.r * .6}" rx="3" fill="#2a2a34" transform="rotate(${a} ${x} ${y})"/>`).join("")}
        <circle cx="${x}" cy="${y}" r="${b.r * .14}" fill="#c9cad4"/>
      </g>`;
    return `
    <svg viewBox="0 0 800 300" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <defs>
        <linearGradient id="${id}b" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#fff" stop-opacity=".55"/>
          <stop offset=".18" stop-color="${c}" stop-opacity="1"/>
          <stop offset=".62" stop-color="${c}"/>
          <stop offset="1" stop-color="#000" stop-opacity=".55"/>
        </linearGradient>
        <linearGradient id="${id}s" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stop-color="#fff" stop-opacity="0"/>
          <stop offset=".5" stop-color="#fff" stop-opacity=".35"/>
          <stop offset="1" stop-color="#fff" stop-opacity="0"/>
        </linearGradient>
        <linearGradient id="${id}g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stop-color="#3b3f58"/><stop offset="1" stop-color="#0f1018"/>
        </linearGradient>
        <radialGradient id="${id}rim"><stop offset="0" stop-color="#e9eaf1"/><stop offset="1" stop-color="#8d8f9c"/></radialGradient>
        <clipPath id="${id}c"><path d="${b.body}"/></clipPath>
      </defs>
      <path d="${b.body}" fill="${c}"/>
      <path d="${b.body}" fill="url(#${id}b)"/>
      <g clip-path="url(#${id}c)"><rect x="0" y="150" width="800" height="6" fill="url(#${id}s)"/><rect x="0" y="196" width="800" height="30" fill="#000" opacity=".22"/></g>
      ${b.glass.map(g => `<path d="${g}" fill="url(#${id}g)"/>`).join("")}
      ${b.extra || ""}
      <rect x="${b.light[0]}" y="${b.light[1]}" width="38" height="8" rx="4" fill="#f4f6ff"/>
      <rect x="${b.tail[0]}" y="${b.tail[1]}" width="16" height="10" rx="3" fill="#d4213d"/>
      ${b.wheels.map(well).join("")}
      ${b.wheels.map(wheel).join("")}
    </svg>`;
  }

  function carMarkup(auto) {
    if (!auto.imagen) return carSVG(auto);
    const img = esc(auto.imagen);
    // Luces: cada una [x, y, tamaño] como fracción del ancho/alto de la foto recortada
    const lamps = (auto.luces || []).map(([x, y, t, d], i) => `<i class="lamp" style="left:${x * 100}%;top:${y * 100}%;width:${t * 220}%;--d:${d ?? i * .06}s"></i>`).join("");
    const open = auto.abierto ? `<img class="car-open" src="${esc(auto.abierto)}" alt="" draggable="false"/>` : "";
    return `<div class="car-body" style="--r:${Number(auto.proporcion) || 2.13}">
      <img class="car-img" src="${img}" alt="${esc(auto.marca)} ${esc(auto.modelo)}" draggable="false"/>${open}
      <span class="sweep" style="-webkit-mask-image:url(${img});mask-image:url(${img})"></span>
      <span class="lamps" style="-webkit-mask-image:url(${img});mask-image:url(${img})">${lamps}</span>
    </div>`;
  }

  const fmtKm = n => (Number(n) || 0).toLocaleString("es-AR") + " km";
  const waLink = txt => `https://wa.me/${CFG.whatsapp || ""}?text=${encodeURIComponent(txt)}`;
  const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  /* ---------- Estado ---------- */
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = matchMedia("(hover: hover) and (pointer: fine)").matches;
  let autos = [];
  let idx = 0;
  let busy = false;
  let lenis = null;
  const stage = $(".stage");
  const carsEl = $(".cars");
  const modelEl = $(".model");
  const brandEl = $(".brand-inner");
  let carEl = null;

  const WHEEL_TURN = 1500; // grados que giran las ruedas al cruzar la pantalla

  function makeCar(a) {
    const el = document.createElement("div");
    el.className = "car";
    el.innerHTML = carMarkup(a);
    carsEl.appendChild(el);
    return el;
  }

  function splitModel(text) {
    return [...text].map(ch => ch === " " ? '<span class="sp"></span>' : `<span class="ch">${esc(ch)}</span>`).join("");
  }

  function fillInfo(a) {
    $(".counter .cur").textContent = String(idx + 1).padStart(2, "0");
    $(".counter .tot").textContent = String(autos.length).padStart(2, "0");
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

  /* Ruedas que giran según cuánto se mueve el auto */
  function rollWheels(car, fromDeg, toDeg, opts) {
    $$(".wheel", car).forEach(w => w.animate([{ transform: `rotate(${fromDeg}deg)` }, { transform: `rotate(${toDeg}deg)` }], opts));
  }

  function settle(car) {
    car.animate([
      { transform: "translateY(0) rotate(0)" },
      { transform: "translateY(4px) rotate(.35deg)", offset: .35 },
      { transform: "translateY(-1px) rotate(-.1deg)", offset: .7 },
      { transform: "translateY(0) rotate(0)" }
    ], { duration: 800, easing: "cubic-bezier(.16,1,.3,1)", composite: "add" });
  }

  /* Pase automático: cada AUTO ms pasa al siguiente auto */
  const AUTO = 5200;
  let autoT = 0, barAnim = null, stageVisible = true, holding = false;
  function schedule() {
    clearTimeout(autoT);
    barAnim?.cancel();
    if (reduce || holding || !stageVisible || document.hidden || autos.length < 2) return;
    barAnim = $(".counter .bar i").animate([{ transform: "scaleX(0)" }, { transform: "scaleX(1)" }], { duration: AUTO, easing: "linear", fill: "forwards" });
    autoT = setTimeout(() => go(idx + 1, 1), AUTO);
  }
  function pauseAuto() { clearTimeout(autoT); barAnim?.cancel(); }

  /* Al llegar: se prenden las luces, pasa un reflejo y (si hay foto) se abre */
  function arrive(car) {
    if (reduce) return;
    car.classList.add("lit");
    if (car.querySelector(".car-open")) {
      setTimeout(() => car.classList.add("open"), 1500);
      setTimeout(() => car.classList.remove("open"), 4200);
    }
  }

  function go(to, dir, fromPx = 0) {
    if (busy || !autos.length) return;
    to = (to + autos.length) % autos.length;
    if (to === idx && !fromPx) return;
    if (!dir) dir = to > idx ? 1 : -1;
    busy = true;
    pauseAuto();
    stage.classList.add("swapping", "moving");

    // Los dos autos se mueven juntos, como un paneo de cámara: nunca se pisan
    const W = innerWidth * 1.1 + carsEl.offsetWidth * .5;
    const dur = reduce ? 1 : 1400;
    const o = { duration: dur, easing: "cubic-bezier(.76,0,.24,1)", fill: "forwards" };
    const old = carEl;
    old.style.transform = "";
    old.classList.remove("lit", "open");
    old.animate([{ transform: `translate3d(${fromPx}px,0,0)` }, { transform: `translate3d(${-dir * W}px,0,0)` }], o).onfinish = () => old.remove();
    exitTitle(dir);

    idx = to;
    const a = autos[idx];
    const neo = makeCar(a);
    carEl = neo;
    const inAnim = neo.animate([{ transform: `translate3d(${dir * W + fromPx}px,0,0)` }, { transform: "translate3d(0,0,0)" }], o);

    setTimeout(() => {
      fillInfo(a);
      setTitle(a, dir);
      stage.classList.remove("swapping");
    }, reduce ? 0 : 600);

    inAnim.onfinish = () => {
      inAnim.cancel();
      stage.classList.remove("moving");
      if (!reduce) settle(neo);
      arrive(neo);
      busy = false;
      schedule();
    };
  }

  function closeDetail() {}

  /* ---------- Arrastrar / deslizar ---------- */
  function enableDrag() {
    let startX = 0, startY = 0, dx = 0, dragging = false, decided = false, startT = 0;
    const down = e => {
      if (busy || e.target.closest("a,button")) return;
      if (e.pointerType === "mouse" && e.button !== 0) return;
      dragging = true; decided = false; startX = e.clientX; startY = e.clientY; dx = 0; startT = performance.now();
    };
    const move = e => {
      if (!dragging) return;
      const mx = e.clientX - startX, my = e.clientY - startY;
      if (!decided) {
        if (Math.abs(mx) < 6 && Math.abs(my) < 6) return;
        decided = true;
        if (Math.abs(my) > Math.abs(mx)) { dragging = false; return; } // scroll vertical
        stage.setPointerCapture?.(e.pointerId);
        stage.classList.add("moving");
        holding = true; pauseAuto();
      }
      dx = mx;
      carEl.style.transform = `translate3d(${dx}px,0,0)`;
      $$(".ch", modelEl).forEach(c => { c.style.transition = "transform .25s ease-out"; c.style.transitionDelay = "0s"; c.style.transform = `translateX(${dx * .12}px)`; });
    };
    const up = () => {
      if (!dragging) return;
      dragging = false;
      if (!decided) return;
      const v = Math.abs(dx) / (performance.now() - startT);
      const from = dx;
      holding = false;
      if (Math.abs(dx) > innerWidth * .12 || (Math.abs(dx) > 30 && v > .5)) {
        const d = dx < 0 ? 1 : -1;
        go(idx + d, d, from);
      } else {
        // vuelve a su lugar con rebote
        carEl.style.transform = "";
        carEl.animate([{ transform: `translate3d(${from}px,0,0)` }, { transform: "none" }], { duration: 700, easing: "cubic-bezier(.34,1.56,.64,1)" });
        $$(".ch", modelEl).forEach(c => { c.style.transition = "transform .7s cubic-bezier(.34,1.56,.64,1)"; c.style.transform = "none"; });
        stage.classList.remove("moving");
        schedule();
      }
    };
    stage.addEventListener("pointerdown", down);
    stage.addEventListener("pointermove", move);
    stage.addEventListener("pointerup", up);
    stage.addEventListener("pointercancel", up);
    stage.style.touchAction = "pan-y";
    $$("img, svg", stage).forEach(el => el.setAttribute("draggable", "false"));

    let wheelLock = 0;
    stage.addEventListener("wheel", e => {
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY) && Math.abs(e.deltaX) > 20 && Date.now() > wheelLock) {
        wheelLock = Date.now() + 1300;
        go(idx + (e.deltaX > 0 ? 1 : -1), e.deltaX > 0 ? 1 : -1);
      }
    }, { passive: true });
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

  /* ---------- Formulario de cotización -> WhatsApp ---------- */
  function quoteForm() {
    const form = $(".quote-form");
    if (!form) return;
    const link = $(".js-quote");
    const build = () => {
      const f = Object.fromEntries(new FormData(form));
      const accion = { vender: "vender", consignar: "dejar en consignación", comprar: "comprar" }[f.tipo] || "vender";
      const auto = [f.marca, f.modelo].filter(Boolean).join(" ") || "(completar)";
      const lineas = [
        `Hola CH MOTORS!${f.nombre ? " Soy " + f.nombre + "." : ""}`,
        f.tipo === "comprar" ? `Estoy buscando para comprar: ${auto}` : `Quiero ${accion} mi auto: ${auto}`,
        f.anio ? `Año: ${f.anio}` : "",
        f.km ? `Kilómetros: ${(Number(String(f.km).replace(/\D/g, "")) || f.km).toLocaleString("es-AR")}` : ""
      ].filter(Boolean);
      link.href = waLink(lineas.join("\n"));
    };
    form.addEventListener("input", build);
    form.addEventListener("submit", e => e.preventDefault());
    build();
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

  /* ---------- Cursor ---------- */
  const cursor = { el: $(".cursor"), label: $(".cursor-label"), x: -100, y: -100, tx: -100, ty: -100 };
  function enableCursor() {
    if (!finePointer) return;
    addEventListener("pointermove", e => {
      cursor.tx = e.clientX; cursor.ty = e.clientY;
      cursor.el.classList.add("on");
      const t = e.target.closest("[data-cursor], a, button");
      const lbl = t && t.dataset.cursor;
      const inDetail = false;
      cursor.el.classList.toggle("big", !!lbl && !inDetail);
      cursor.el.classList.toggle("hide", !!t && !lbl && t !== stage);
      cursor.label.textContent = lbl && !inDetail ? lbl : "";
      cursor.el.classList.toggle("light", !!e.target.closest(".how, .marquee"));
    });
    document.addEventListener("pointerleave", () => cursor.el.classList.remove("on"));
  }

  /* ---------- Bucle de animación: parallax, scroll, cinta, cursor ---------- */
  const mouse = { x: 0, y: 0, sx: 0, sy: 0 };
  let L = null; // elementos que se mueven en cada cuadro
  function loop() {
    if (!L) L = { par: $(".par"), title: $(".title-par"), mark: $(".stage-mark"), track: $(".marquee-track"), how: $(".how-mark"), bl: $(".big-logo"), bn: $(".banner"), bnImg: $(".banner-img") };
    const sy = lenis ? lenis.scroll : scrollY;
    const vel = lenis ? lenis.velocity : 0;
    const H = innerHeight;

    // Vitrina: solo mientras se ve
    const p = Math.min(1, Math.max(0, sy / H));
    if (p < 1) {
      if (finePointer) {
        mouse.sx += (mouse.x - mouse.sx) * .06;
        mouse.sy += (mouse.y - mouse.sy) * .06;
      }
      L.par.style.transform = `translate3d(${mouse.sx * 18 - p * innerWidth * .2}px, ${mouse.sy * 8 + p * H * .12}px, 0) scale(${1 - p * .08})`;
      L.title.style.transform = `translate3d(${mouse.sx * -12}px, ${mouse.sy * -6 - p * H * .22}px, 0)`;
      L.title.style.opacity = String(1 - p * 1.3);
      L.mark.style.transform = `translate3d(${mouse.sx * -30}px, ${p * H * -.15}px, 0)`;
    }

    // Cinta: velocidad base + empuje del scroll
    if (marquee.w) {
      const target = 1 + Math.min(Math.abs(vel) * .35, 14);
      marquee.speed += (target * (vel < 0 ? -1 : 1) - marquee.speed) * .08;
      marquee.x -= marquee.speed;
      if (marquee.x <= -marquee.w) marquee.x += marquee.w;
      if (marquee.x > 0) marquee.x -= marquee.w;
      L.track.style.transform = `translate3d(${marquee.x}px,0,0)`;
    }

    // Logos grandes y banner que se mueven con el scroll (solo si están en pantalla)
    const howR = L.how.parentElement.getBoundingClientRect();
    if (howR.bottom > 0 && howR.top < H) L.how.style.transform = `translate3d(${(howR.top / H) * -120}px, -50%, 0)`;
    const blR = L.bl.getBoundingClientRect();
    if (blR.top < H && blR.bottom > 0) L.bl.style.transform = `translate3d(0, ${Math.max(0, (blR.top - H * .45)) * .25}px, 0)`;
    const bnR = L.bn.getBoundingClientRect();
    if (bnR.bottom > 0 && bnR.top < H) L.bnImg.style.transform = `translate3d(0, ${(bnR.top / H) * -12}%, 0) scale(1.05)`;

    // Cursor con retardo suave
    if (finePointer) {
      cursor.x += (cursor.tx - cursor.x) * .2;
      cursor.y += (cursor.ty - cursor.y) * .2;
      cursor.el.style.transform = `translate3d(${cursor.x}px, ${cursor.y}px, 0)`;
    }
    requestAnimationFrame(loop);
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
    dot.animate([{ transform: "scale(0)" }, { transform: "scale(1.35)", offset: .6 }, { transform: "scale(1)" }], opt(700, 620));
    motors.animate([{ opacity: 0, letterSpacing: "1.1em" }, { opacity: 1, letterSpacing: ".5em" }], opt(1100, 700));

    setTimeout(() => {
      if (done) return;
      // Zoom hacia el punto: el punto crece hasta llenar la pantalla
      const lr = logo.getBoundingClientRect(), dr = dot.getBoundingClientRect();
      const cx = dr.left + dr.width / 2, cy = dr.top + dr.height / 2;
      logo.style.transformOrigin = `${cx - lr.left}px ${cy - lr.top}px`;
      const far = Math.max(Math.hypot(cx, cy), Math.hypot(innerWidth - cx, cy), Math.hypot(cx, innerHeight - cy), Math.hypot(innerWidth - cx, innerHeight - cy));
      const scale = (far / (dr.width / 2)) * 1.08;
      motors.animate([{ opacity: 1 }, { opacity: 0 }], opt(300, 0, "ease-out"));
      const zoom = logo.animate([{ transform: "scale(1)" }, { transform: `scale(${scale})` }], { duration: 1250, easing: "cubic-bezier(.8,0,.2,1)", fill: "forwards" });
      zoom.onfinish = () => {
        if (done) return;
        // Ya estamos "dentro" del punto: pantalla índigo. Se abre un círculo y aparece la página.
        box.style.background = "var(--indigo)";
        logo.style.visibility = "hidden";
        document.body.classList.remove("is-intro");
        firstCar();
        const t0 = performance.now(), D = 1000;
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
    }, 2050);
  }

  let firstShown = false;
  function firstCar() {
    if (firstShown || !autos.length) return;
    firstShown = true;
    const a = autos[0];
    carEl = makeCar(a);
    fillInfo(a);
    setTitle(a, 1);
    if (reduce) return;
    // precarga las otras fotos
    autos.slice(1).forEach(x => { if (x.imagen) { const im = new Image(); im.decoding = "async"; im.src = x.imagen; } });
    const W = innerWidth * 1.1;
    stage.classList.add("moving");
    const an = carEl.animate([{ transform: `translate3d(${W}px,0,0)` }, { transform: "translate3d(0,0,0)" }], { duration: 1700, delay: 150, easing: "cubic-bezier(.12,.85,.22,1)", fill: "backwards" });
    an.onfinish = () => { stage.classList.remove("moving"); settle(carEl); arrive(carEl); schedule(); };
  }

  /* ---------- Inicio ---------- */
  async function init() {
    contact();
    if (window.Lenis && !reduce) {
      lenis = new Lenis({ lerp: .085, wheelMultiplier: .95, smoothWheel: true });
      const raf = t => { lenis.raf(t); requestAnimationFrame(raf); };
      requestAnimationFrame(raf);
      $$('a[href^="#"]').forEach(a => a.addEventListener("click", e => {
        const id = a.getAttribute("href") || "";
        if (id.length < 2 || id[0] !== "#") return;
        const t = document.querySelector(id);
        if (!t) return;
        e.preventDefault();
        lenis.scrollTo(t, { duration: 1.4, offset: id === "#inicio" ? 0 : -60 });
      }));
    }

    try {
      const r = await fetch("data/autos.json", { cache: "no-store" });
      window.__data = await r.json();
      autos = window.__data.vitrina || [];
    } catch (e) { autos = []; window.__data = {}; }

    try { await document.fonts.ready; } catch (e) {}
    intro();
    if (!autos.length) { modelEl.textContent = "Próximamente"; return; }

    splitHeadings();
    buildMarquee();
    renderLists(window.__data);
    quoteForm();
    salonPlan();
    counters();
    enableDrag();
    enableCursor();

    new IntersectionObserver(([en]) => {
      const was = stageVisible;
      stageVisible = en.isIntersecting;
      if (stageVisible && !was && !busy && firstShown) schedule();
      if (!stageVisible) pauseAuto();
    }, { threshold: .35 }).observe(stage);
    document.addEventListener("visibilitychange", () => { if (document.hidden) pauseAuto(); else if (!busy && firstShown) schedule(); });

    $(".next").addEventListener("click", () => go(idx + 1, 1));
    $(".prev").addEventListener("click", () => go(idx - 1, -1));
    document.addEventListener("keydown", e => {
      if (e.key === "ArrowRight") go(idx + 1, 1);
      if (e.key === "ArrowLeft") go(idx - 1, -1);
    });
    if (finePointer) addEventListener("pointermove", e => {
      mouse.x = (e.clientX / innerWidth - .5) * 2;
      mouse.y = (e.clientY / innerHeight - .5) * 2;
    }, { passive: true });
    addEventListener("resize", buildMarquee);

    // Barra superior: se esconde al bajar, aparece al subir
    const top = $(".topbar"), wa = $(".wa-float");
    let last = 0;
    const navLinks = $$(".nav a");
    const sections = navLinks.map(a => document.querySelector(a.getAttribute("href")));
    let secTops = [];
    const measure = () => { const y = lenis ? lenis.scroll : scrollY; secTops = sections.map(s => s ? s.getBoundingClientRect().top + y : 1e9); };
    measure();
    addEventListener("resize", measure);
    addEventListener("load", measure);
    setTimeout(measure, 1500);
    const onScroll = () => {
      const y = lenis ? lenis.scroll : scrollY;
      top.classList.toggle("scrolled", y > 30);
      top.classList.toggle("hide", y > innerHeight * .8 && y > last);
      wa.classList.toggle("show", y > innerHeight * .6);
      document.body.classList.toggle("show-mbar", y > innerHeight * .5);
      last = y;
      let cur = 0;
      secTops.forEach((t, i) => { if (t - y < innerHeight * .4) cur = i; });
      navLinks.forEach((a, i) => a.classList.toggle("active", i === cur));
    };
    if (lenis) lenis.on("scroll", onScroll); else addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    requestAnimationFrame(loop);
  }

  init();
})();
