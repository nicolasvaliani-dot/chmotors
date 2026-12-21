/* Detailing: servicios, antes/después y carrusel de productos.
   Los productos se dibujan acá (envases ilustrativos); cuando haya fotos reales,
   se agrega "foto" a cada producto y se muestra la foto en vez del dibujo. */
(() => {
  const $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const root = $("#detailing");
  if (!root) return;
  const CFG = window.CH_CONFIG || {};
  const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const wa = txt => `https://wa.me/${CFG.whatsapp || ""}?text=${encodeURIComponent(txt)}`;

  const SERVICIOS = [
    {
      nombre: "Lavado Premium",
      que: "Exterior con cera premium, interior, vano motor, pasaruedas y llantas.",
      productos: ["Green Star · Koch Chemie", "Shampoo GSF · Koch Chemie", "Fusso Coat", "Cockpit · Koch Chemie"],
      porque: "Productos alemanes de uso profesional que limpian a fondo sin dañar la pintura, y una cera que deja brillo y hace que el agua resbale."
    },
    {
      nombre: "Abrillantado",
      que: "Pulido de 1 paso y sellado.",
      productos: ["Menzerna 3 en 1", "Vonixx Native"],
      porque: "Devuelve el brillo y saca marcas leves en una sola pasada. Ideal para tener el auto impecable sin un tratamiento largo."
    },
    {
      nombre: "Tratamiento Acrílico",
      que: "Pulido en 3 pasos y sellado acrílico.",
      productos: ["Menzerna Compound", "Menzerna Polish", "Menzerna Finish", "Sellador acrílico Vonixx"],
      porque: "Corrige rayas y marcas de lavado en tres etapas, de la más fuerte a la más fina, y lo sella para que el brillo dure."
    },
    {
      nombre: "Tratamiento Cerámico",
      que: "Pulido en 3 pasos y sellado cerámico.",
      productos: ["Menzerna Compound", "Menzerna Polish", "Menzerna Finish", "Sellador cerámico"],
      destaque: "Protección por 3 años a toda la pintura y los plásticos",
      porque: "La máxima protección: el agua y la suciedad no se pegan, se lava más fácil y el brillo dura años."
    },
    {
      nombre: "Restauración de ópticas",
      que: "Pulido de faros y protección con polímero.",
      productos: ["Polímero · Koch Chemie"],
      porque: "Los faros opacos o amarillentos vuelven a quedar transparentes: el auto se ve más nuevo y ves mejor de noche."
    }
  ];

  // forma: spray | botella | bidon | lata | pomo
  const PRODUCTOS = [
    { marca: "Koch Chemie", nombre: "Green Star", foto: "assets/productos/greenstar.webp", uso: "Limpiador universal", forma: "bidon", color: "#6fae3b" },
    { marca: "Koch Chemie", nombre: "Shampoo GSF", foto: "assets/productos/gsf.webp", uso: "Espuma para el prelavado", forma: "bidon", color: "#e84a8a" },
    { marca: "Soft99", nombre: "Fusso Coat", foto: "assets/productos/fusso.webp", uso: "Cera de protección", forma: "lata", color: "#1d1d2b" },
    { marca: "Koch Chemie", nombre: "Cockpit", foto: "assets/productos/cockpit.webp", uso: "Acondicionador de interior", forma: "spray", color: "#3d7ad6" },
    { marca: "Menzerna", nombre: "3 en 1", foto: "assets/productos/m3en1.webp", uso: "Pulido y sellado en un paso", forma: "botella", color: "#2a6fd6" },
    { marca: "Menzerna", nombre: "Compound", foto: "assets/productos/compound.webp", uso: "Corta rayas y marcas", forma: "botella", color: "#d8343a" },
    { marca: "Menzerna", nombre: "Polish", foto: "assets/productos/polish.webp", uso: "Refina la pintura", forma: "botella", color: "#f29a1f" },
    { marca: "Menzerna", nombre: "Finish", foto: "assets/productos/finish.webp", uso: "Brillo espejo", forma: "botella", color: "#47a85a" },
    { marca: "Vonixx", nombre: "Native", foto: "assets/productos/native.webp", uso: "Sellador de pintura", forma: "pomo", color: "#c9a24a" },
    { marca: "Vonixx", nombre: "Sellador acrílico", foto: "assets/productos/hydrox.webp", uso: "Protección duradera", forma: "spray", color: "#8a6cd8" },
    { marca: "Koch Chemie", nombre: "Polímero", foto: "assets/productos/optica.webp", uso: "Restauración de ópticas", forma: "botella", color: "#20a3a0" }
  ];

  function envase(p, i) {
    const c = p.color, id = "g" + i;
    const grad = `<defs><linearGradient id="${id}" x1="0" x2="1"><stop offset="0" stop-color="#fff" stop-opacity=".0"/><stop offset=".35" stop-color="#fff" stop-opacity=".55"/><stop offset=".55" stop-color="#fff" stop-opacity="0"/></linearGradient></defs>`;
    const label = (x, y, w, h) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="4" fill="#fff"/><rect x="${x}" y="${y}" width="${w}" height="${h * .22}" rx="4" fill="${c}"/><text x="${x + w / 2}" y="${y + h * .55}" text-anchor="middle" class="bt-b">${esc(p.marca.toUpperCase())}</text><text x="${x + w / 2}" y="${y + h * .78}" text-anchor="middle" class="bt-n">${esc(p.nombre)}</text>`;
    let body = "";
    if (p.forma === "bidon") body = `<path d="M38 52h64q8 0 8 8v118q0 10-10 10H40q-10 0-10-10V60q0-8 8-8z" fill="#f4f5f8" stroke="#d9dbe6"/><rect x="56" y="34" width="28" height="20" rx="3" fill="${c}"/><path d="M92 58h14v34h-14z" fill="#e6e8ef"/>${label(38, 96, 64, 70)}`;
    else if (p.forma === "spray") body = `<path d="M46 70h48q6 0 6 6v104q0 8-8 8H48q-8 0-8-8V76q0-6 6-6z" fill="${c}"/><path d="M54 70v-14h30v14z" fill="#22232e"/><path d="M58 56v-12h30l10 6-4 6z" fill="#22232e"/><rect x="88" y="62" width="4" height="14" fill="#22232e"/>${label(46, 100, 48, 66)}`;
    else if (p.forma === "lata") body = `<ellipse cx="70" cy="150" rx="54" ry="14" fill="#2b2c3a"/><rect x="16" y="112" width="108" height="38" fill="${c}"/><ellipse cx="70" cy="112" rx="54" ry="14" fill="#3a3b4c"/><ellipse cx="70" cy="112" rx="40" ry="9" fill="#fff" opacity=".12"/><text x="70" y="137" text-anchor="middle" class="bt-b" fill="#fff">${esc(p.marca.toUpperCase())}</text><text x="70" y="182" text-anchor="middle" class="bt-n">${esc(p.nombre)}</text>`;
    else if (p.forma === "pomo") body = `<rect x="34" y="96" width="72" height="80" rx="8" fill="#191a24"/><rect x="30" y="80" width="80" height="22" rx="6" fill="${c}"/>${label(42, 112, 56, 52)}`;
    else body = `<path d="M48 72q0-12 12-14h20q12 2 12 14v108q0 8-8 8H56q-8 0-8-8z" fill="#fbfbfd" stroke="#d9dbe6"/><rect x="58" y="40" width="24" height="20" rx="3" fill="${c}"/><rect x="62" y="30" width="16" height="12" rx="2" fill="${c}" opacity=".8"/>${label(50, 98, 40, 70)}`;
    return `<svg viewBox="12 24 116 172" aria-hidden="true">${grad}<ellipse cx="70" cy="190" rx="52" ry="6" fill="#1b1d40" opacity=".12"/>${body}<rect x="40" y="40" width="60" height="148" fill="url(#${id})" opacity=".55" style="mix-blend-mode:screen"/></svg>`;
  }

  /* ---- Servicios ---- */
  const tabs = $(".dt-tabs", root), panel = $(".dt-panel", root);
  tabs.innerHTML = SERVICIOS.map((s, i) => `<button type="button" role="tab" aria-selected="${i === 0}" aria-controls="dt-panel" id="dt-tab-${i}"><span class="dt-n">${String(i + 1).padStart(2, "0")}</span><span>${esc(s.nombre)}</span></button>`).join("");
  function show(i) {
    const s = SERVICIOS[i];
    $$("button", tabs).forEach((b, k) => b.setAttribute("aria-selected", String(k === i)));
    panel.setAttribute("aria-labelledby", "dt-tab-" + i);
    panel.innerHTML = `
      <p class="dt-kicker">${String(i + 1).padStart(2, "0")} / 05</p>
      <h3>${esc(s.nombre)}</h3>
      <p class="dt-que">${esc(s.que)}</p>
      ${s.destaque ? `<p class="dt-badge"><i></i>${esc(s.destaque)}</p>` : ""}
      <p class="dt-label">Productos</p>
      <ul class="dt-prod">${s.productos.map(p => `<li>${esc(p)}</li>`).join("")}</ul>
      <p class="dt-label">Por qué conviene</p>
      <p class="dt-why">${esc(s.porque)}</p>
      <a class="btn btn-solid" target="_blank" rel="noopener" href="${wa(`Hola CH MOTORS! Quiero consultar por el servicio de ${s.nombre}.`)}"><span>Pedir turno por WhatsApp</span><i class="btn-arrow">→</i></a>`;
    panel.classList.remove("swap"); void panel.offsetWidth; panel.classList.add("swap");
  }
  tabs.addEventListener("click", e => { const b = e.target.closest("button"); if (b) show($$("button", tabs).indexOf(b)); });
  tabs.addEventListener("keydown", e => {
    const bs = $$("button", tabs), i = bs.indexOf(document.activeElement);
    if (i < 0 || !["ArrowDown", "ArrowUp", "ArrowRight", "ArrowLeft"].includes(e.key)) return;
    e.preventDefault();
    const n = (i + (e.key === "ArrowDown" || e.key === "ArrowRight" ? 1 : -1) + bs.length) % bs.length;
    bs[n].focus(); show(n);
  });
  show(0);

  /* ---- Carrusel de fotos del box: avanza de a una, la del medio se agranda y se anima ---- */
  const boxTrack = $(".dt-box-track");
  if (boxTrack) {
    const vp = boxTrack.parentElement;
    const base = Array.from(boxTrack.children), N = base.length;
    // tres copias para que gire sin cortes
    [1, 2].forEach(() => base.forEach(f => { const c = f.cloneNode(true); c.setAttribute("aria-hidden", "true"); boxTrack.appendChild(c); }));
    base.forEach(f => { const c = f.cloneNode(true); c.setAttribute("aria-hidden", "true"); boxTrack.insertBefore(c, boxTrack.firstChild); });
    const slides = Array.from(boxTrack.children);
    let i = N, timer = null, visible = false;
    const quiet = matchMedia("(prefers-reduced-motion: reduce)").matches;
    function go(idx, anim) {
      i = idx;
      const s = slides[i];
      const x = vp.clientWidth / 2 - (s.offsetLeft + s.offsetWidth / 2);
      boxTrack.style.transition = anim ? "transform .9s cubic-bezier(.65,0,.35,1)" : "none";
      boxTrack.style.transform = `translate3d(${x}px,0,0)`;
      slides.forEach((el, k) => el.classList.toggle("on", k === i));
    }
    boxTrack.addEventListener("transitionend", e => {
      if (e.target !== boxTrack) return;
      if (i >= 2 * N) go(i - N, false);
    });
    function tick() { go(i + 1, true); }
    function play() { clearInterval(timer); if (!quiet && visible) timer = setInterval(tick, 3400); }
    new IntersectionObserver(e => { visible = e[0].isIntersecting; visible ? play() : clearInterval(timer); }).observe(vp);
    vp.addEventListener("mouseenter", () => clearInterval(timer));
    vp.addEventListener("mouseleave", play);
    slides.forEach((el, k) => el.addEventListener("click", () => { if (k !== i) { go(k, true); play(); } }));
    addEventListener("resize", () => go(i, false));
    addEventListener("load", () => go(i, false));
    go(i, false);
  }

  /* ---- Carrusel de productos ---- */
  const track = $(".dt-track");
  const card = (p, i) => `<article class="dt-card"><div class="dt-bottle">${p.foto ? `<img src="${esc(p.foto)}" alt="${esc(p.marca + " " + p.nombre)}" loading="lazy"><i class="dt-shine" aria-hidden="true"></i>` : envase(p, i)}</div><p class="dt-brand">${esc(p.marca)}</p><h4>${esc(p.nombre)}</h4><p class="dt-use">${esc(p.uso)}</p></article>`;
  const once = PRODUCTOS.map(card).join("");
  track.innerHTML = once + PRODUCTOS.map((p, i) => card(p, i + 100)).join("");
  $$(".dt-card", track).slice(PRODUCTOS.length).forEach(c => c.setAttribute("aria-hidden", "true"));
})();
