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
    return auto.imagen ? `<img src="${auto.imagen}" alt="${auto.marca} ${auto.modelo}" draggable="false"/>` : carSVG(auto);
  }

  const fmtKm = n => (Number(n) || 0).toLocaleString("es-AR") + " km";
  const waLink = txt => `https://wa.me/${CFG.whatsapp || ""}?text=${encodeURIComponent(txt)}`;
  const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  /* ---------- Estado ---------- */
  let autos = [];
  let idx = 0;
  let busy = false;
  const stage = $(".stage");
  const carEl = $(".car");
  const modelEl = $(".model");
  const brandEl = $(".brand-inner");

  function splitModel(text) {
    return [...text].map(ch => ch === " " ? '<span class="sp"></span>' : `<span class="ch">${esc(ch)}</span>`).join("");
  }

  function fillInfo(a) {
    $(".chips").innerHTML = [a.anio, fmtKm(a.km), a.combustible, a.transmision].filter(Boolean).map(t => `<span class="chip">${esc(t)}</span>`).join("");
    $(".price").textContent = a.precio || "Consultar";
    $(".sample-badge").hidden = !a.ejemplo;
    $$(".js-consultar").forEach(el => el.href = waLink(`Hola CH MOTORS! Me interesa el ${a.marca} ${a.modelo} ${a.anio || ""}`));
    $(".specs-list").innerHTML = [
      ["Año", a.anio], ["Kilómetros", fmtKm(a.km)], ["Motor", a.motor], ["Combustible", a.combustible], ["Caja", a.transmision], ["Precio", a.precio]
    ].filter(r => r[1]).map(([k, v], i) => `<div style="transition-delay:${.4 + i * .07}s"><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join("");

    const fotos = (a.galeria && a.galeria.length) ? a.galeria.slice(0, 4) : [null, null, null, null];
    const labels = ["Tablero", "Volante", "Asientos", "Baúl"];
    $(".gallery-row").innerHTML = fotos.map((src, i) => `
      <div class="shot" style="transition-delay:${.35 + i * .08}s" data-src="${src ? esc(src) : ""}" data-label="${labels[i]}">
        ${src ? `<img src="${esc(src)}" alt="Foto ${i + 1} del ${esc(a.marca)} ${esc(a.modelo)}" loading="lazy"/>`
              : `<div class="ph" style="background:linear-gradient(${120 + i * 40}deg,#24243e,#3a3a5e 60%,#181828)"><span>${labels[i]} · ejemplo</span></div>`}
      </div>`).join("");
    document.documentElement.style.setProperty("--accent", a.color && a.color !== "#b8bcc6" ? a.color : "#2e2d74");
    $(".counter .cur").textContent = String(idx + 1).padStart(2, "0");
    $(".counter .tot").textContent = String(autos.length).padStart(2, "0");
    $(".counter .bar i").style.transform = `scaleX(${(idx + 1) / autos.length})`;
  }

  function setTitle(a, enterFrom) {
    brandEl.textContent = a.marca;
    modelEl.innerHTML = splitModel(a.modelo);
    const chars = $$(".ch", modelEl);
    const n = chars.length;
    // Estado inicial: letras corridas hacia el lado del que entra el auto
    brandEl.style.transition = "none";
    brandEl.style.transform = "translateY(110%)";
    brandEl.style.opacity = "0";
    chars.forEach((c, i) => {
      c.style.transition = "none";
      c.style.transform = `translate(${enterFrom * 60}px, 40%)`;
      c.style.opacity = "0";
      c.style.filter = "blur(8px)";
    });
    void modelEl.offsetWidth;
    requestAnimationFrame(() => {
      brandEl.style.transition = "";
      brandEl.style.transitionDelay = ".15s";
      brandEl.style.transform = "none";
      brandEl.style.opacity = "1";
      chars.forEach((c, i) => {
        const order = enterFrom > 0 ? i : n - 1 - i;
        c.style.transition = "";
        c.style.transitionDelay = `${.2 + order * .035}s`;
        c.style.transform = "none";
        c.style.opacity = "1";
        c.style.filter = "none";
      });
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
      c.style.transitionDelay = `${order * .02}s`;
      c.style.transform = `translate(${-dir * 80}px, -30%)`;
      c.style.opacity = "0";
      c.style.filter = "blur(8px)";
    });
  }

  function spin(dir, on) {
    carEl.classList.toggle("spin", on && dir > 0);
    carEl.classList.toggle("spin-rev", on && dir < 0);
  }

  function go(to, dir) {
    if (busy || !autos.length) return;
    to = (to + autos.length) % autos.length;
    if (to === idx) return;
    if (!dir) dir = to > idx ? 1 : -1;
    busy = true;
    closeDetail();
    const outMs = 650;

    // 1) El auto actual sale para el costado, las letras se van
    stage.classList.add("swapping");
    carEl.classList.remove("settle");
    carEl.style.transition = `transform ${outMs}ms cubic-bezier(.7,0,.84,0), filter ${outMs}ms`;
    carEl.style.transform = `translateX(${-dir * 125}vw)`;
    carEl.style.filter = "blur(2px)";
    spin(dir, true);
    exitTitle(dir);

    setTimeout(() => {
      // 2) Cambio de auto, aparece desde el otro lado
      idx = to;
      const a = autos[idx];
      carEl.innerHTML = carMarkup(a);
      spin(dir, true);
      carEl.style.transition = "none";
      carEl.style.transform = `translateX(${dir * 125}vw)`;
      void carEl.offsetWidth;
      fillInfo(a);
      setTitle(a, dir);
      carEl.style.transition = "transform 1.1s cubic-bezier(.16,1,.3,1), filter 1.1s";
      carEl.style.transform = "translateX(0)";
      carEl.style.filter = "none";
      stage.classList.remove("swapping");
      setTimeout(() => {
        spin(dir, false);
        carEl.style.transition = "";
        carEl.style.transform = "";
        carEl.classList.add("settle");
        busy = false;
      }, 950);
    }, outMs);
  }

  /* ---------- Detalle ---------- */
  function openDetail() {
    stage.classList.add("detail");
    stage.scrollIntoView({ behavior: "smooth" });
  }
  function closeDetail() { stage.classList.remove("detail"); }

  /* ---------- Arrastrar / deslizar ---------- */
  function enableDrag() {
    let startX = 0, dx = 0, dragging = false, startT = 0;
    const down = e => {
      if (busy || stage.classList.contains("detail") || e.target.closest("a,button")) return;
      dragging = true; startX = e.clientX; dx = 0; startT = Date.now();
      carEl.style.transition = "none";
      stage.setPointerCapture?.(e.pointerId);
    };
    const move = e => {
      if (!dragging) return;
      dx = e.clientX - startX;
      carEl.style.transform = `translateX(${dx * .6}px)`;
      const chars = $$(".ch", modelEl);
      chars.forEach(c => { c.style.transitionDelay = "0s"; c.style.transform = `translateX(${dx * .15}px)`; });
    };
    const up = () => {
      if (!dragging) return;
      dragging = false;
      const fast = Math.abs(dx) > 30 && Date.now() - startT < 300;
      if (Math.abs(dx) > 90 || fast) {
        go(idx + (dx < 0 ? 1 : -1), dx < 0 ? 1 : -1);
      } else {
        carEl.style.transition = "transform .6s cubic-bezier(.16,1,.3,1)";
        carEl.style.transform = "";
        $$(".ch", modelEl).forEach(c => { c.style.transform = "none"; });
      }
    };
    stage.addEventListener("pointerdown", down);
    stage.addEventListener("pointermove", move);
    stage.addEventListener("pointerup", up);
    stage.addEventListener("pointercancel", up);
    stage.style.touchAction = "pan-y";
    // rueda/trackpad horizontal
    let wheelLock = 0;
    stage.addEventListener("wheel", e => {
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY) && Math.abs(e.deltaX) > 25 && Date.now() > wheelLock) {
        wheelLock = Date.now() + 1200;
        go(idx + (e.deltaX > 0 ? 1 : -1), e.deltaX > 0 ? 1 : -1);
      }
    }, { passive: true });
  }

  /* ---------- Listado ---------- */
  function renderGrid() {
    const grid = $(".grid");
    grid.innerHTML = autos.map((a, i) => `
      <article class="card" data-i="${i}" tabindex="0">
        ${a.ejemplo ? '<span class="tag">Ejemplo</span>' : ""}
        <p class="card-brand">${esc(a.marca)}</p>
        <h3 class="card-model">${esc(a.modelo)}</h3>
        <div class="card-car">${carMarkup(a)}</div>
        <div class="card-foot">
          <span class="card-meta">${esc(a.anio)} · ${fmtKm(a.km)}</span>
          <span class="card-price">${esc(a.precio || "Consultar")}</span>
        </div>
      </article>`).join("");
    const io = new IntersectionObserver(entries => entries.forEach(en => {
      if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); }
    }), { threshold: .15 });
    $$(".card", grid).forEach((c, i) => {
      c.style.transitionDelay = `${(i % 3) * .08}s`;
      io.observe(c);
      const open = () => {
        stage.scrollIntoView({ behavior: "smooth" });
        const n = +c.dataset.i;
        setTimeout(() => { n === idx ? openDetail() : go(n); }, 500);
      };
      c.addEventListener("click", open);
      c.addEventListener("keydown", e => e.key === "Enter" && open());
    });
  }

  /* ---------- Visor ---------- */
  function lightbox() {
    const lb = document.createElement("div");
    lb.className = "lightbox";
    document.body.appendChild(lb);
    $(".gallery-row").addEventListener("click", e => {
      const s = e.target.closest(".shot");
      if (!s) return;
      lb.innerHTML = s.dataset.src ? `<img src="${s.dataset.src}" alt=""/>` : `<div class="ph-big" style="background:linear-gradient(130deg,#24243e,#3a3a5e 60%,#181828)">${s.dataset.label} · foto de ejemplo</div>`;
      requestAnimationFrame(() => lb.classList.add("open"));
    });
    lb.addEventListener("click", () => lb.classList.remove("open"));
  }

  /* ---------- Contacto ---------- */
  function contact() {
    $$(".js-whatsapp").forEach(el => el.href = waLink("Hola CH MOTORS! Quería hacer una consulta."));
    $$(".js-instagram").forEach(el => el.href = `https://instagram.com/${CFG.instagram || ""}`);
    $(".js-whatsapp-text").textContent = CFG.whatsappTexto || "";
    $(".js-instagram-text").textContent = "@" + (CFG.instagram || "");
    $(".js-direccion-text").textContent = CFG.direccion || "";
    $(".js-year").textContent = new Date().getFullYear();
  }

  /* ---------- Inicio ---------- */
  async function init() {
    contact();
    try {
      const r = await fetch("data/autos.json", { cache: "no-store" });
      autos = (await r.json()).autos || [];
    } catch (e) { autos = []; }
    if (!autos.length) { modelEl.textContent = "Próximamente"; return; }

    const a = autos[0];
    carEl.innerHTML = carMarkup(a);
    fillInfo(a);
    setTitle(a, 1);
    carEl.style.transition = "none";
    carEl.style.transform = "translateX(110vw)";
    spin(1, true);
    void carEl.offsetWidth;
    carEl.style.transition = "transform 1.6s cubic-bezier(.16,1,.3,1) .2s";
    carEl.style.transform = "translateX(0)";
    setTimeout(() => { spin(1, false); carEl.style.transition = ""; carEl.style.transform = ""; carEl.classList.add("settle"); }, 1500);

    renderGrid();
    lightbox();
    enableDrag();

    $(".next").addEventListener("click", () => go(idx + 1, 1));
    $(".prev").addEventListener("click", () => go(idx - 1, -1));
    $(".js-detalles").addEventListener("click", openDetail);
    $(".back").addEventListener("click", closeDetail);
    document.addEventListener("keydown", e => {
      if (e.key === "ArrowRight") go(idx + 1, 1);
      if (e.key === "ArrowLeft") go(idx - 1, -1);
      if (e.key === "Escape") { closeDetail(); $(".lightbox")?.classList.remove("open"); }
    });

    const top = $(".topbar"), wa = $(".wa-float");
    const onScroll = () => {
      top.classList.toggle("scrolled", scrollY > 30);
      wa.classList.toggle("show", scrollY > innerHeight * .6);
    };
    addEventListener("scroll", onScroll, { passive: true });
    onScroll();
  }

  init();
})();
