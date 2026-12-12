/* Panel de control de CH MOTORS
   - Con Supabase configurado (js/config.js): login real y datos en la nube.
   - Sin configurar: modo demo con autos de ejemplo guardados en este navegador. */
(function () {
  "use strict";

  const CFG = window.CH_ADMIN || {};
  const DEMO = !(CFG.supabaseUrl && CFG.supabaseAnonKey && window.supabase);
  const sb = DEMO ? null : window.supabase.createClient(CFG.supabaseUrl, CFG.supabaseAnonKey);
  const LS_KEY = "chmotors_admin_demo_v1";

  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const uid = () => (crypto.randomUUID ? crypto.randomUUID() : String(Date.now() + Math.random()));
  const n = (v) => (v === "" || v == null || isNaN(+v) ? 0 : +v);
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const money = (v) => (v < 0 ? "−" : "") + "US$ " + Math.abs(Math.round(v)).toLocaleString("es-AR");
  const moneyOrDash = (v) => (v ? money(v) : "—");
  const today = () => new Date().toISOString().slice(0, 10);
  const days = (a, b) => (a ? Math.max(0, Math.round((new Date(b || today()) - new Date(a)) / 864e5)) : 0);
  const MESES = ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"];
  const ESTADOS = { preparacion: "En preparación", venta: "En venta", reservado: "Reservado", vendido: "Vendido" };

  let autos = [];
  let consultas = [];
  let regs = []; // gastos fijos y dólar de cada mes (se guardan en la misma tabla, marcados con _tipo)
  let usuario = "";
  const fotosDemo = {}; // en demo las fotos viven solo mientras la página está abierta
  let filtro = "todos";
  let periodo = "mes";
  let editando = null;

  /* ---------- Cuentas por auto ---------- */
  function calc(a) {
    const tr = a.trabajos || [];
    const gastado = tr.filter((t) => t.hecho).reduce((s, t) => s + n(t.monto), 0);
    const falta = tr.filter((t) => !t.hecho).reduce((s, t) => s + n(t.monto), 0);
    const consig = a.tipo === "consignacion";
    const compra = consig ? 0 : n(a.precio_compra);
    const vendido = a.estado === "vendido";
    const ingreso = consig ? n(a.comision) : vendido ? n(a.precio_venta) : n(a.precio_publicado);
    const gastosCH = consig && a.gastos_dueno ? 0 : 1; // en consignación los arreglos pueden ir a cuenta del dueño
    const costo = compra + (gastado + (vendido ? 0 : falta)) * gastosCH;
    const ganancia = vendido ? ingreso - compra - gastado * gastosCH : ingreso ? ingreso - costo : null;
    const aPagar = consig && vendido ? n(a.precio_venta) - n(a.comision) - (a.gastos_dueno ? gastado : 0) : 0;
    const base = compra + gastado;
    return {
      gastado, falta, compra, consig, vendido, ganancia, aPagar,
      invertido: compra + gastado,
      margen: vendido && base > 0 && !consig ? ganancia / base : null,
      dias: days(a.fecha_ingreso, vendido ? a.fecha_venta : null),
      estimada: !vendido
    };
  }

  /* ---------- Datos ---------- */
  async function cargar() {
    if (DEMO) {
      const raw = localStorage.getItem(LS_KEY);
      autos = raw ? JSON.parse(raw) : ejemplo();
      const rc = localStorage.getItem(LS_KEY + "_consultas");
      consultas = rc && rc !== "[]" ? JSON.parse(rc) : consultasEjemplo();
      const rf = localStorage.getItem(LS_KEY + "_fijos");
      regs = rf ? JSON.parse(rf) : fijosEjemplo();
      guardarDemo();
      return;
    }
    const rc = await sb.from("consultas").select("*").order("creado", { ascending: false });
    consultas = rc.error ? [] : rc.data;
    const { data, error } = await sb.from("autos").select("id, datos").order("creado", { ascending: false });
    if (error) return toast("No se pudieron cargar los autos");
    const filas = data.map((r) => ({ ...r.datos, id: r.id }));
    autos = filas.filter((r) => !r._tipo);
    regs = filas.filter((r) => r._tipo);
  }
  function guardarDemo() { localStorage.setItem(LS_KEY, JSON.stringify(autos)); localStorage.setItem(LS_KEY + "_consultas", JSON.stringify(consultas)); localStorage.setItem(LS_KEY + "_fijos", JSON.stringify(regs)); }

  async function guardarReg(r) {
    r.editado_por = usuario || r.editado_por || "";
    const existe = regs.some((x) => x.id === r.id);
    if (DEMO) {
      if (existe) regs = regs.map((x) => (x.id === r.id ? r : x)); else regs.push(r);
      guardarDemo();
      return true;
    }
    const { id, ...datos } = r;
    const { error } = existe
      ? await sb.from("autos").update({ datos, actualizado: new Date().toISOString() }).eq("id", id)
      : await sb.from("autos").insert({ id, datos });
    if (error) { toast("No se pudo guardar: " + error.message); return false; }
    if (existe) regs = regs.map((x) => (x.id === r.id ? r : x)); else regs.push(r);
    return true;
  }
  async function borrarReg(id) {
    if (!DEMO) {
      const { error } = await sb.from("autos").delete().eq("id", id);
      if (error) { toast("No se pudo borrar"); return false; }
    }
    regs = regs.filter((x) => x.id !== id);
    if (DEMO) guardarDemo();
    return true;
  }
  const gastosDe = (m) => regs.filter((r) => r._tipo === "gasto_fijo" && r.mes === m);
  const dolarDe = (m) => n((regs.find((r) => r._tipo === "dolar_mes" && r.mes === m) || {}).valor);
  function fijosMes(m) {
    const dolar = dolarDe(m);
    let usd = 0, faltaDolar = false;
    gastosDe(m).forEach((g) => {
      if (g.moneda === "ARS") { if (dolar) usd += n(g.monto) / dolar; else if (n(g.monto)) faltaDolar = true; }
      else usd += n(g.monto);
    });
    return { usd, faltaDolar };
  }
  const mesesConFijos = () => [...new Set(regs.filter((r) => r._tipo === "gasto_fijo").map((r) => r.mes))];

  async function guardarAuto(a) {
    a.editado_por = usuario || a.editado_por || "";
    a.editado = new Date().toISOString();
    if (DEMO) {
      const i = autos.findIndex((x) => x.id === a.id);
      if (i >= 0) autos[i] = a; else autos.unshift(a);
      guardarDemo();
      return true;
    }
    const { id, ...datos } = a;
    const existe = autos.some((x) => x.id === id);
    const q = existe
      ? sb.from("autos").update({ datos, actualizado: new Date().toISOString() }).eq("id", id)
      : sb.from("autos").insert({ id, datos });
    const { error } = await q;
    if (error) { toast("No se pudo guardar: " + error.message); return false; }
    await cargar();
    return true;
  }

  async function borrarAuto(id) {
    if (DEMO) { autos = autos.filter((x) => x.id !== id); guardarDemo(); return true; }
    const { error } = await sb.from("autos").delete().eq("id", id);
    if (error) { toast("No se pudo borrar"); return false; }
    await cargar();
    return true;
  }

  /* ---------- Login ---------- */
  async function init() {
    $("#demoNote").hidden = !DEMO;
    $("#badgeDemo").hidden = !DEMO;
    if (DEMO) {
      if (sessionStorage.getItem("ch_demo_in")) return entrar();
    } else {
      const { data } = await sb.auth.getSession();
      if (data.session) return entrar();
    }
    $("#login").hidden = false;
  }

  $("#loginForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const f = new FormData(e.target);
    if (DEMO) { $("#loginMsg").textContent = "En la demo usá el botón \"Entrar a la demo\"."; return; }
    $("#loginMsg").textContent = "";
    const u = String(f.get("email")).trim().toLowerCase();
    const email = u.includes("@") ? u : u + "@" + (CFG.dominioUsuarios || "chmotors.test");
    const { error } = await sb.auth.signInWithPassword({ email, password: f.get("password") });
    if (error) { $("#loginMsg").textContent = "Usuario o contraseña incorrectos."; return; }
    entrar();
  });
  $("#demoBtn").addEventListener("click", () => { sessionStorage.setItem("ch_demo_in", "1"); entrar(); });
  $("#logoutBtn").addEventListener("click", async () => {
    if (DEMO) sessionStorage.removeItem("ch_demo_in"); else await sb.auth.signOut();
    location.reload();
  });

  async function entrar() {
    if (!DEMO) {
      const { data } = await sb.auth.getUser();
      const local = ((data.user && data.user.email) || "").split("@")[0].toLowerCase();
      usuario = (CFG.nombres && CFG.nombres[local]) || (local ? local[0].toUpperCase() + local.slice(1) : "");
    }
    if (DEMO) usuario = "Matías";
    const h = new Date().getHours();
    const saludo = usuario ? `Hola de nuevo, ${usuario}` : (h < 13 ? "Buen día" : h < 20 ? "Buenas tardes" : "Buenas noches");
    $("#saludo").textContent = saludo;
    const frase = fraseNueva();
    $("#frase").textContent = frase;
    $("#helloFrase").textContent = frase;
    $("#quien").textContent = usuario;
    bienvenida();
    $("#login").hidden = true;
    $("#app").hidden = false;
    await cargar();
    render();
  }

  /* ---------- Frase del día: una distinta cada vez que se entra ---------- */
  const FRASES = [
    "El auto no se vende solo: se vende con confianza.",
    "Cada cliente que entra es una venta que todavía no cerraste.",
    "Primero escuchá, después ofrecé.",
    "Un auto bien preparado se vende el doble de rápido.",
    "El que responde primero, vende primero.",
    "Hoy es un buen día para cerrar una operación.",
    "Vendé la experiencia, no solo el auto.",
    "Una buena foto vale más que mil mensajes.",
    "El cliente se olvida del precio, pero no de cómo lo trataste.",
    "Auto quieto es plata quieta.",
    "Respondé rápido: el interés se enfría.",
    "La confianza se gana en los detalles.",
    "Cada \"no\" te acerca a un \"sí\".",
    "Conocé el auto mejor que su dueño.",
    "Un cliente contento te trae otros tres.",
    "Comprar bien es la mitad de la ganancia.",
    "Seguimiento, seguimiento y más seguimiento.",
    "El salón impecable también vende.",
    "Prometé lo justo y cumplí de más.",
    "Hoy se cierra una más. Vamos."
  ];
  function fraseNueva() {
    let ult = -1;
    try { ult = +localStorage.getItem("ch_frase"); } catch (e) {}
    let i = Math.floor(Math.random() * FRASES.length);
    if (i === ult) i = (i + 1) % FRASES.length;
    try { localStorage.setItem("ch_frase", i); } catch (e) {}
    return FRASES[i];
  }

  /* ---------- Bienvenida: el nombre con la tipografía de CH, rápida ---------- */
  function bienvenida() {
    if (!usuario) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const el = $("#hello");
    $("#helloName").innerHTML = [...usuario].map((c, i) => `<span style="--i:${i}">${esc(c)}</span>`).join("") + `<i class="dot" style="--i:${usuario.length}"></i>`;
    el.hidden = false;
    el.onclick = () => el.classList.add("out"); // tocar para saltear
    requestAnimationFrame(() => el.classList.add("in"));
    setTimeout(() => el.classList.add("out"), 1900);
    setTimeout(() => { el.hidden = true; el.classList.remove("in", "out"); }, 2650);
  }

  /* ---------- Navegación ---------- */
  $$(".tab").forEach((b) => b.addEventListener("click", () => {
    $$(".tab").forEach((x) => x.classList.toggle("is-on", x === b));
    b.scrollIntoView({ inline: "center", block: "nearest", behavior: "smooth" });
    $$(".view").forEach((v) => (v.hidden = v.id !== "view-" + b.dataset.view));
    window.scrollTo(0, 0);
  }));
  $$("#periodo button").forEach((b) => b.addEventListener("click", () => {
    periodo = b.dataset.p;
    $$("#periodo button").forEach((x) => x.classList.toggle("is-on", x === b));
    renderResumen();
  }));
  $$("#filtros button").forEach((b) => b.addEventListener("click", () => {
    filtro = b.dataset.f;
    $$("#filtros button").forEach((x) => x.classList.toggle("is-on", x === b));
    renderAutos();
  }));
  $("#buscar").addEventListener("input", renderAutos);

  function render() { renderResumen(); renderAutos(); renderPendientes(); renderConsig(); renderConsultas(); renderReporte(); renderFijos(); etiquetarTablas(); }

  /* ---------- Resumen ---------- */
  function enPeriodo(fecha) {
    if (!fecha) return false;
    if (periodo === "todo") return true;
    const d = new Date(fecha + "T12:00:00"), h = new Date();
    if (periodo === "anio") return d.getFullYear() === h.getFullYear();
    return d.getFullYear() === h.getFullYear() && d.getMonth() === h.getMonth();
  }

  function renderResumen() {
    const vendidos = autos.filter((a) => a.estado === "vendido" && enPeriodo(a.fecha_venta));
    const stock = autos.filter((a) => a.estado !== "vendido");
    const cv = vendidos.map(calc);
    const ganancia = cv.reduce((s, c) => s + c.ganancia, 0);
    const facturado = vendidos.reduce((s, a) => s + (a.tipo === "consignacion" ? n(a.precio_venta) : n(a.precio_venta)), 0);
    const margenes = cv.filter((c) => c.margen != null).map((c) => c.margen);
    const margen = margenes.length ? margenes.reduce((s, m) => s + m, 0) / margenes.length : null;
    const diasProm = cv.length ? Math.round(cv.reduce((s, c) => s + c.dias, 0) / cv.length) : null;
    const cs = stock.map(calc);
    const invertido = cs.reduce((s, c) => s + c.invertido, 0);
    const falta = cs.reduce((s, c) => s + c.falta, 0);
    const potencial = cs.reduce((s, c) => s + (c.ganancia || 0), 0);
    const lbl = { mes: "este mes", anio: "este año", todo: "en total" }[periodo];
    const fm = mesesConFijos().filter((m) => enPeriodo(m + "-15")).map(fijosMes);
    const fijosTot = fm.reduce((s, f) => s + f.usd, 0);
    const real = ganancia - fijosTot;

    $("#kpis").innerHTML = [
      kpi("Ganancia real " + lbl, money(real), `Autos ${money(ganancia)} − gastos fijos ${money(fijosTot)}${fm.some((f) => f.faltaDolar) ? " · falta cargar el dólar" : ""}`, "hero"),
      kpi("Ganancia de autos", money(ganancia), `${vendidos.length} auto${vendidos.length === 1 ? "" : "s"} vendido${vendidos.length === 1 ? "" : "s"}`),
      kpi("Vendido " + lbl, money(facturado), margen != null ? `Margen promedio ${(margen * 100).toFixed(1)}%` : "Sin compras propias vendidas"),
      kpi("Plata metida en stock", money(invertido), `${stock.length} autos sin vender`),
      kpi("Ganancia esperada del stock", money(potencial), "Si se venden al precio publicado"),
      kpi("Falta gastar", money(falta), `${cs.reduce((s, c, i) => s + (stock[i].trabajos || []).filter((t) => !t.hecho).length, 0)} arreglos pendientes`),
      kpi("Días promedio para vender", diasProm != null ? diasProm + " días" : "—", "Desde que entra hasta que se vende")
    ].join("");

    // Ganancia por mes (últimos 6 meses)
    const h = new Date();
    const meses = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(h.getFullYear(), h.getMonth() - i, 1);
      const key = d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0");
      const del = autos.filter((a) => a.estado === "vendido" && (a.fecha_venta || "").startsWith(key));
      meses.push({ m: MESES[d.getMonth()] + " " + String(d.getFullYear()).slice(2), v: del.reduce((s, a) => s + calc(a).ganancia, 0), c: del.length });
    }
    const max = Math.max(1, ...meses.map((x) => Math.abs(x.v)));
    $("#chartMeses").innerHTML = meses.some((x) => x.c)
      ? meses.map((x) => `<div class="bar-row" title="${x.c} vendido(s)"><span class="m">${x.m}</span><div class="bar-track"><div class="bar-fill ${x.v < 0 ? "neg" : ""}" style="width:${(Math.abs(x.v) / max) * 100}%"></div></div><span class="v">${x.c ? money(x.v) : "—"}</span></div>`).join("")
      : `<p class="empty">Todavía no hay ventas cargadas.</p>`;

    // Plata metida por auto
    $("#stockCount").textContent = stock.length + " autos";
    $("#stockList").innerHTML = stock.length
      ? stock.map((a) => ({ a, c: calc(a) })).sort((x, y) => y.c.invertido - x.c.invertido)
        .map(({ a, c }) => `<div class="mini" data-id="${a.id}"><span class="mini-t">${esc(a.marca)} ${esc(a.modelo)}${c.consig ? '<span class="tag-consig">Consig.</span>' : ""}</span><span class="mini-v">${c.consig ? moneyOrDash(c.gastado) : money(c.invertido)}</span><span class="mini-s">${ESTADOS[a.estado]} · ${c.dias} días${c.falta ? " · falta " + money(c.falta) : ""}</span></div>`).join("")
      : `<p class="empty">No hay autos en stock.</p>`;
    $$("#stockList .mini").forEach((el) => el.addEventListener("click", () => abrir(el.dataset.id)));
  }
  const kpi = (l, v, s, cls = "") => `<div class="kpi ${cls}"><span class="kpi-label">${l}</span><span class="kpi-val">${v}</span><span class="kpi-sub">${s}</span></div>`;

  /* ---------- Lista de autos ---------- */
  function filtrados() {
    const q = $("#buscar").value.trim().toLowerCase();
    return autos.filter((a) => {
      if (filtro === "consignacion" ? a.tipo !== "consignacion" : filtro !== "todos" && a.estado !== filtro) return false;
      if (!q) return true;
      return [a.marca, a.modelo, a.version, a.patente, a.anio].join(" ").toLowerCase().includes(q);
    });
  }

  function renderAutos() {
    const list = filtrados();
    const tb = $("#tablaAutos tbody");
    if (!list.length) {
      tb.innerHTML = `<tr><td colspan="8" class="empty">No hay autos con ese filtro.</td></tr>`;
      $("#tablaAutos tfoot").innerHTML = "";
      return;
    }
    const tot = { compra: 0, gastado: 0, falta: 0, venta: 0, gan: 0 };
    tb.innerHTML = list.map((a) => {
      const c = calc(a);
      tot.compra += c.compra; tot.gastado += c.gastado; tot.falta += c.falta;
      if (c.vendido) { tot.venta += n(a.precio_venta); tot.gan += c.ganancia; }
      const venta = c.vendido ? money(n(a.precio_venta)) : a.precio_publicado ? `<span class="muted">${money(n(a.precio_publicado))}</span>` : "—";
      const gan = c.ganancia == null ? "—" : `<span class="${c.ganancia >= 0 ? "pos" : "neg"}">${money(c.ganancia)}</span>${c.estimada ? '<span class="est-hint"> est.</span>' : ""}`;
      return `<tr data-id="${a.id}">
        <td><div class="car-t">${esc(a.marca)} ${esc(a.modelo)}${c.consig ? '<span class="tag-consig">Consig.</span>' : ""}</div><div class="car-s">${[a.version, a.anio, a.km ? n(a.km).toLocaleString("es-AR") + " km" : "", a.patente].filter(Boolean).map(esc).join(" · ")}</div></td>
        <td><span class="est est-${a.estado}">${ESTADOS[a.estado]}</span></td>
        <td class="num">${c.consig ? '<span class="muted">—</span>' : money(c.compra)}</td>
        <td class="num">${moneyOrDash(c.gastado)}</td>
        <td class="num">${c.falta ? `<span style="color:var(--warn)">${money(c.falta)}</span>` : "—"}</td>
        <td class="num">${venta}</td>
        <td class="num">${gan}</td>
        <td class="num">${c.dias}</td>
      </tr>`;
    }).join("");
    $("#tablaAutos tfoot").innerHTML = `<tr><td>Total (${list.length})</td><td></td><td class="num">${money(tot.compra)}</td><td class="num">${money(tot.gastado)}</td><td class="num">${money(tot.falta)}</td><td class="num">${money(tot.venta)}</td><td class="num">${money(tot.gan)}</td><td></td></tr>`;
    $$("#tablaAutos tbody tr[data-id]").forEach((tr) => tr.addEventListener("click", () => abrir(tr.dataset.id)));
  }

  /* ---------- Pendientes ---------- */
  function renderPendientes() {
    const con = autos.filter((a) => a.estado !== "vendido" && (a.trabajos || []).some((t) => !t.hecho));
    const total = con.reduce((s, a) => s + calc(a).falta, 0);
    $("#pendTotal").textContent = con.length ? `${money(total)} en ${con.length} autos` : "";
    $("#pendList").innerHTML = con.length ? con.map((a) => `
      <div class="pend-car">
        <div class="pend-car-h" data-id="${a.id}"><span class="car-t">${esc(a.marca)} ${esc(a.modelo)} <span class="muted">${esc(a.patente || "")}</span></span><span class="est est-${a.estado}">${ESTADOS[a.estado]}</span></div>
        ${(a.trabajos || []).filter((t) => !t.hecho).map((t) => `<label class="pend-item"><input type="checkbox" data-a="${a.id}" data-t="${t.id}" /><span>${esc(t.desc)}</span><span class="num">${moneyOrDash(n(t.monto))}</span></label>`).join("")}
      </div>`).join("") : `<p class="empty">No hay nada pendiente. 👌</p>`;
    $$("#pendList .pend-car-h").forEach((el) => el.addEventListener("click", () => abrir(el.dataset.id)));
    $$("#pendList input[type=checkbox]").forEach((cb) => cb.addEventListener("change", async () => {
      const a = structuredClone(autos.find((x) => x.id === cb.dataset.a));
      const t = a.trabajos.find((x) => x.id === cb.dataset.t);
      t.hecho = true; t.fecha = t.fecha || today();
      if (await guardarAuto(a)) { toast("Marcado como hecho"); render(); }
    }));
  }

  /* ---------- Ficha ---------- */
  const form = $("#autoForm");
  const CAMPOS = ["marca", "modelo", "version", "anio", "km", "patente", "color", "tipo", "estado", "fecha_ingreso", "precio_compra", "proveedor", "dueno", "dueno_tel", "comision", "precio_publicado", "precio_venta", "fecha_venta", "comprador", "notas", "gastos_dueno", "pagado_dueno", "fecha_pago_dueno"];
  const setCampo = (k, v) => { const el = form.elements[k]; if (el.type === "checkbox") el.checked = !!v; else el.value = v ?? ""; };
  const getCampo = (k) => { const el = form.elements[k]; return el.type === "checkbox" ? el.checked : el.value.trim(); };

  function abrir(id, base) {
    const a = id ? autos.find((x) => x.id === id) : { id: uid(), tipo: "compra", estado: "preparacion", fecha_ingreso: today(), trabajos: [], ...(base || {}) };
    editando = structuredClone(a);
    $("#drawerTitle").textContent = id ? `${a.marca} ${a.modelo}` : "Nuevo auto";
    $("#borrarBtn").hidden = !id;
    CAMPOS.forEach((k) => setCampo(k, a[k]));
    $("#editadoPor").textContent = a.editado_por ? `Última edición: ${a.editado_por}${a.editado ? " · " + new Date(a.editado).toLocaleDateString("es-AR") : ""}` : "";
    renderArchivos();
    renderTrabajos();
    actualizarFicha();
    $("#drawer").hidden = false;
    document.body.style.overflow = "hidden";
    if (!id) setTimeout(() => form.elements.marca.focus(), 50);
  }
  function cerrar() { $("#drawer").hidden = true; document.body.style.overflow = ""; editando = null; }
  $$("[data-close]").forEach((el) => el.addEventListener("click", cerrar));
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !$("#drawer").hidden) cerrar(); });
  $("#nuevoBtn").addEventListener("click", () => abrir(null));

  function leerForm() {
    CAMPOS.forEach((k) => { editando[k] = getCampo(k); });
    if (editando.pagado_dueno && !editando.fecha_pago_dueno) editando.fecha_pago_dueno = today();
    if (editando.estado === "vendido" && !editando.fecha_venta) editando.fecha_venta = today();
  }

  function renderTrabajos() {
    $("#trabajos").innerHTML = editando.trabajos.map((t) => `
      <div class="trab ${t.hecho ? "done" : ""}" data-t="${t.id}">
        <input type="checkbox" ${t.hecho ? "checked" : ""} title="¿Ya se hizo?" />
        <input type="text" value="${esc(t.desc)}" placeholder="Ej: service, pintura paragolpe, cubiertas" />
        <input type="number" value="${esc(t.monto)}" placeholder="US$" inputmode="decimal" />
        <input type="date" value="${esc(t.fecha || "")}" title="Fecha" />
        <button type="button" class="del" aria-label="Quitar">×</button>
      </div>`).join("") || `<p class="hint">Sin arreglos cargados.</p>`;
    $$("#trabajos .trab").forEach((row) => {
      const t = editando.trabajos.find((x) => x.id === row.dataset.t);
      const [cb, desc, monto, fecha] = $$("input", row);
      cb.addEventListener("change", () => { t.hecho = cb.checked; if (t.hecho && !t.fecha) { t.fecha = today(); fecha.value = t.fecha; } row.classList.toggle("done", t.hecho); actualizarFicha(); });
      desc.addEventListener("input", () => (t.desc = desc.value));
      monto.addEventListener("input", () => { t.monto = monto.value; actualizarFicha(); });
      fecha.addEventListener("input", () => (t.fecha = fecha.value));
      $(".del", row).addEventListener("click", () => { editando.trabajos = editando.trabajos.filter((x) => x !== t); renderTrabajos(); actualizarFicha(); });
    });
  }
  $("#addTrabajo").addEventListener("click", () => {
    editando.trabajos.push({ id: uid(), desc: "", monto: "", hecho: false, fecha: "" });
    renderTrabajos();
    $$("#trabajos .trab input[type=text]").pop().focus();
  });

  function actualizarFicha() {
    leerForm();
    const c = calc(editando);
    const consig = editando.tipo === "consignacion";
    $$(".only-compra", form).forEach((el) => (el.hidden = consig));
    $$(".only-consig", form).forEach((el) => (el.hidden = !consig));
    $$(".only-vendido", form).forEach((el) => (el.hidden = editando.estado !== "vendido"));
    $$(".only-consig .only-vendido", form).forEach((el) => (el.hidden = !consig || editando.estado !== "vendido"));
    const g = c.ganancia;
    $("#calc").innerHTML = `
      <div><span class="l">${consig ? "Comisión" : "Compra"}</span><span class="v">${money(consig ? n(editando.comision) : c.compra)}</span></div>
      <div><span class="l">Gastado en arreglos</span><span class="v">${money(c.gastado)}</span></div>
      <div><span class="l">Falta gastar</span><span class="v" style="color:var(--warn)">${money(c.falta)}</span></div>
      ${consig && c.vendido ? `<div><span class="l">A pagar al dueño</span><span class="v">${money(c.aPagar)}${editando.pagado_dueno ? ' <small class="pos">pagado</small>' : ""}</span></div>` : ""}
      <div class="big"><span class="l">${c.vendido ? "Ganancia" : "Ganancia estimada"}</span><span class="v">${g == null ? "—" : money(g)}</span></div>`;
  }
  form.addEventListener("input", (e) => { if (!e.target.closest(".trab")) actualizarFicha(); });

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    leerForm();
    if (!editando.marca || !editando.modelo) { toast("Poné al menos marca y modelo"); return; }
    editando.trabajos = editando.trabajos.filter((t) => t.desc || t.monto);
    if (await guardarAuto(editando)) { cerrar(); render(); toast("Guardado"); }
  });
  $("#borrarBtn").addEventListener("click", async () => {
    const btn = $("#borrarBtn");
    if (!editando) return;
    if (!btn.dataset.ok) { btn.dataset.ok = "1"; btn.textContent = "¿Seguro? Tocá de nuevo"; setTimeout(() => { delete btn.dataset.ok; btn.textContent = "Borrar"; }, 3000); return; }
    delete btn.dataset.ok; btn.textContent = "Borrar";
    if (await borrarAuto(editando.id)) { cerrar(); render(); toast("Borrado"); }
  });

  /* ---------- Exportar a Excel (CSV) ---------- */
  $("#exportBtn").addEventListener("click", () => {
    const head = ["Marca", "Modelo", "Versión", "Año", "Km", "Patente", "Tipo", "Estado", "Ingreso", "Compra", "Arreglos hechos", "Falta gastar", "Precio publicado", "Precio venta", "Comisión", "Fecha venta", "Ganancia", "Días"];
    const rows = filtrados().map((a) => {
      const c = calc(a);
      return [a.marca, a.modelo, a.version, a.anio, a.km, a.patente, a.tipo === "consignacion" ? "Consignación" : "Compra", ESTADOS[a.estado], a.fecha_ingreso, c.compra, c.gastado, c.falta, a.precio_publicado, a.precio_venta, a.comision, a.fecha_venta, c.ganancia ?? "", c.dias];
    });
    const csv = "﻿" + [head, ...rows].map((r) => r.map((v) => `"${String(v ?? "").replace(/"/g, '""')}"`).join(";")).join("\n");
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    link.download = `ch-motors-autos-${today()}.csv`;
    link.click();
  });

  let tt;
  function toast(msg) { const t = $("#toast"); t.textContent = msg; t.classList.add("on"); clearTimeout(tt); tt = setTimeout(() => t.classList.remove("on"), 2200); }

  /* ---------- Autos de ejemplo (solo demo) ---------- */
  function ejemplo() {
    const h = new Date();
    const d = (meses, dia) => { const x = new Date(h.getFullYear(), h.getMonth() - meses, dia); return x.toISOString().slice(0, 10); };
    const t = (desc, monto, hecho, fecha) => ({ id: uid(), desc, monto, hecho, fecha: hecho ? fecha : "" });
    return [
      { id: uid(), marca: "Mercedes-Benz", modelo: "G63 AMG", version: "4.0 V8", anio: 2021, km: 28000, patente: "AE 123 CH", color: "Negro", tipo: "compra", estado: "venta", fecha_ingreso: d(1, 3), precio_compra: 168000, proveedor: "Particular", precio_publicado: 189000, trabajos: [t("Service oficial", 1400, true, d(1, 6)), t("Pulido y tratamiento cerámico", 900, true, d(1, 9)), t("Cubiertas nuevas", 2600, false)], notas: "Papeles al día. Ojo: vence VTV en marzo." },
      { id: uid(), marca: "Chevrolet", modelo: "Corvette", version: "Stingray Z51", anio: 2020, km: 14500, patente: "AD 456 CV", color: "Rojo", tipo: "consignacion", estado: "venta", fecha_ingreso: d(0, 2), dueno: "Martín R.", dueno_tel: "11 5555-0000", comision: 4500, precio_publicado: 98000, trabajos: [t("Lavado de motor y detailing", 350, true, d(0, 4))], notas: "Dueño acepta ofertas desde US$ 94.000." },
      { id: uid(), marca: "BMW", modelo: "430i", version: "Coupé M Sport", anio: 2022, km: 21000, patente: "AF 789 BM", color: "Blanco", tipo: "compra", estado: "preparacion", fecha_ingreso: d(0, 5), precio_compra: 52000, proveedor: "Agencia Norte", precio_publicado: 61500, trabajos: [t("Service", 650, true, d(0, 7)), t("Pintura paragolpe delantero", 800, false), t("Cambio de pastillas", 420, false), t("Fotos y video profesional", 150, false)] },
      { id: uid(), marca: "Porsche", modelo: "Macan", version: "S", anio: 2019, km: 46000, patente: "AC 321 PO", color: "Gris", tipo: "compra", estado: "vendido", fecha_ingreso: d(1, 18), precio_compra: 71000, precio_publicado: 82000, precio_venta: 80500, fecha_venta: d(0, 8), comprador: "Lucía G.", trabajos: [t("Service + frenos", 1900, true, d(1, 20)), t("Detailing", 400, true, d(1, 21))] },
      { id: uid(), marca: "Audi", modelo: "RS3", version: "Sportback", anio: 2021, km: 19000, patente: "AE 654 RS", color: "Azul", tipo: "compra", estado: "vendido", fecha_ingreso: d(3, 2), precio_compra: 58000, precio_publicado: 67000, precio_venta: 66000, fecha_venta: d(2, 10), trabajos: [t("Service", 700, true, d(3, 4)), t("Llantas reparadas", 550, true, d(3, 8))] },
      { id: uid(), marca: "Land Rover", modelo: "Range Rover Sport", version: "HSE", anio: 2020, km: 38000, patente: "AD 987 RR", color: "Negro", tipo: "consignacion", estado: "vendido", fecha_ingreso: d(2, 1), dueno: "Diego P.", comision: 5000, precio_publicado: 92000, precio_venta: 90000, fecha_venta: d(1, 12), trabajos: [t("Detailing completo", 450, true, d(2, 3))] },
      { id: uid(), marca: "Mercedes-Benz", modelo: "C300", version: "AMG Line", anio: 2022, km: 12000, patente: "AF 147 MB", color: "Gris", tipo: "compra", estado: "vendido", fecha_ingreso: d(5, 5), precio_compra: 46000, precio_publicado: 53000, precio_venta: 52000, fecha_venta: d(4, 2), trabajos: [t("Service", 600, true, d(5, 7))] },
      { id: uid(), marca: "Toyota", modelo: "Hilux GR-S", version: "4x4 AT", anio: 2023, km: 9000, patente: "AG 258 TY", color: "Blanco", tipo: "compra", estado: "reservado", fecha_ingreso: d(0, 1), precio_compra: 49000, precio_publicado: 55000, trabajos: [t("Lámina de seguridad", 300, true, d(0, 3))], notas: "Seña de US$ 2.000 recibida. Entrega la semana que viene." }
    ];
  }


  /* ---------- Fotos y papeles (Supabase Storage, carpeta por auto) ---------- */
  const BUCKET = "autos";
  async function renderArchivos() {
    const box = $("#archivos");
    const id = editando && editando.id;
    if (!id) return;
    let items = [];
    if (DEMO) items = fotosDemo[id] || [];
    else {
      box.innerHTML = `<p class="hint">Cargando…</p>`;
      const { data, error } = await sb.storage.from(BUCKET).list(id, { sortBy: { column: "created_at", order: "desc" } });
      if (error) { box.innerHTML = `<p class="hint">Falta activar el espacio para fotos en Supabase.</p>`; return; }
      const paths = data.filter((f) => f.name !== ".emptyFolderPlaceholder").map((f) => id + "/" + f.name);
      if (paths.length) {
        const { data: urls } = await sb.storage.from(BUCKET).createSignedUrls(paths, 3600);
        items = (urls || []).map((u) => ({ path: u.path, url: u.signedUrl, name: u.path.split("/").pop().replace(/^\d+-/, "") }));
      }
    }
    if (!editando || editando.id !== id) return;
    box.innerHTML = items.length ? items.map((f) => {
      const img = /\.(jpe?g|png|webp|gif|heic)$/i.test(f.name);
      return `<div class="arch"><a href="${esc(f.url)}" target="_blank" rel="noopener">${img ? `<img src="${esc(f.url)}" alt="" loading="lazy" />` : `<span class="doc">PDF</span>`}</a><span class="arch-n" title="${esc(f.name)}">${esc(f.name)}</span><button type="button" class="del" data-p="${esc(f.path)}" aria-label="Borrar archivo">×</button></div>`;
    }).join("") : `<p class="hint">Todavía no hay archivos.</p>`;
    $$(".arch .del", box).forEach((b) => b.addEventListener("click", async () => {
      if (!b.dataset.ok) { b.dataset.ok = 1; b.textContent = "¿Borrar?"; b.classList.add("ask"); return; }
      if (DEMO) fotosDemo[id] = (fotosDemo[id] || []).filter((f) => f.path !== b.dataset.p);
      else await sb.storage.from(BUCKET).remove([b.dataset.p]);
      renderArchivos();
    }));
  }
  $("#fileInput").addEventListener("change", async (e) => {
    const files = [...e.target.files];
    e.target.value = "";
    if (!files.length || !editando) return;
    const id = editando.id;
    toast(`Subiendo ${files.length} archivo${files.length > 1 ? "s" : ""}…`);
    for (const f of files) {
      const limpio = f.name.normalize("NFD").replace(/[^\w.\-]+/g, "_");
      const path = `${id}/${Date.now()}-${limpio}`;
      if (DEMO) (fotosDemo[id] = fotosDemo[id] || []).unshift({ path, url: URL.createObjectURL(f), name: limpio });
      else {
        const { error } = await sb.storage.from(BUCKET).upload(path, f);
        if (error) { toast("No se pudo subir " + f.name); continue; }
      }
    }
    toast("Listo");
    renderArchivos();
  });

  /* ---------- Gastos fijos del salón ---------- */
  const CATS = ["Alquiler", "Sueldos", "Publicidad", "Servicios", "Impuestos", "Contador", "Seguros", "Otros"];
  const fMes = $("#fijosMes");
  fMes.value = today().slice(0, 7);
  fMes.addEventListener("change", renderFijos);
  const mesAnterior = (m) => { const [y, mm] = m.split("-").map(Number); const d = new Date(y, mm - 2, 1); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0"); };
  const mesFijos = () => { if (!fMes.value) fMes.value = today().slice(0, 7); return fMes.value; };
  function fijosKpis() {
    const m = mesFijos();
    const lista = gastosDe(m);
    const fx = fijosMes(m);
    const autosGan = autos.filter((a) => a.estado === "vendido" && (a.fecha_venta || "").startsWith(m)).reduce((s, a) => s + calc(a).ganancia, 0);
    const ars = lista.filter((g) => g.moneda === "ARS").reduce((s, g) => s + n(g.monto), 0);
    $("#fijosKpis").innerHTML = [
      kpi("Ganancia real del mes", money(autosGan - fx.usd), "Ganancia de autos menos gastos fijos", "hero"),
      kpi("Gastos fijos del mes", money(fx.usd), ars ? `Incluye $ ${Math.round(ars).toLocaleString("es-AR")} en pesos` : `${lista.length} conceptos`),
      kpi("Ganancia de autos", money(autosGan), "Autos vendidos este mes")
    ].join("");
    $("#dolarAviso").hidden = !fx.faltaDolar;
  }
  function renderFijos() {
    const m = mesFijos();
    const lista = gastosDe(m);
    fijosKpis();
    $("#dolarMes").value = dolarDe(m) || "";
    $("#fijosList").innerHTML = lista.length ? lista.map((g) => `
      <div class="fijo" data-id="${g.id}">
        <input data-k="concepto" value="${esc(g.concepto)}" placeholder="Concepto (ej: alquiler del salón)" />
        <select data-k="categoria">${CATS.map((c) => `<option ${g.categoria === c ? "selected" : ""}>${c}</option>`).join("")}</select>
        <div class="monto"><select data-k="moneda"><option value="USD" ${g.moneda !== "ARS" ? "selected" : ""}>US$</option><option value="ARS" ${g.moneda === "ARS" ? "selected" : ""}>$</option></select><input data-k="monto" type="number" inputmode="decimal" value="${esc(g.monto)}" placeholder="0" /></div>
        <button type="button" class="del" aria-label="Quitar">×</button>
      </div>`).join("") : `<p class="empty">No hay gastos cargados para este mes.${gastosDe(mesAnterior(m)).length ? " Podés copiar los del mes anterior." : ""}</p>`;
    $$("#fijosList .fijo").forEach((row) => {
      const g = regs.find((x) => x.id === row.dataset.id);
      let t;
      const guardarYa = async () => { clearTimeout(t); if (await guardarReg(g)) { fijosKpis(); renderResumen(); renderReporte(); } };
      $$("[data-k]", row).forEach((el) => {
        // guarda mientras escribís (al toque de parar) y también al salir del campo
        el.addEventListener("input", () => { g[el.dataset.k] = el.value; clearTimeout(t); t = setTimeout(guardarYa, 600); });
        el.addEventListener("change", () => { g[el.dataset.k] = el.value; guardarYa(); });
      });
      $(".del", row).addEventListener("click", async (e) => {
        const b = e.currentTarget;
        if (!b.dataset.ok) { b.dataset.ok = 1; b.textContent = "¿Borrar?"; b.classList.add("ask"); return; }
        if (await borrarReg(g.id)) { renderFijos(); renderResumen(); renderReporte(); }
      });
    });
    $("#copiarFijos").hidden = !gastosDe(mesAnterior(m)).length;
  }
  $("#addFijo").addEventListener("click", async () => {
    const m = mesFijos();
    const g = { id: uid(), _tipo: "gasto_fijo", mes: m, concepto: "", categoria: "Otros", monto: "", moneda: "USD" };
    if (await guardarReg(g)) { renderFijos(); const ins = $$("#fijosList .fijo input[data-k=concepto]"); if (ins.length) ins[ins.length - 1].focus(); }
  });
  $("#copiarFijos").addEventListener("click", async () => {
    const m = mesFijos(), prev = gastosDe(mesAnterior(m));
    const ya = new Set(gastosDe(m).map((g) => g.concepto.toLowerCase()));
    for (const g of prev) if (!ya.has(String(g.concepto).toLowerCase())) await guardarReg({ ...g, id: uid(), mes: m });
    toast(`Copiados ${prev.length} gastos del mes anterior`);
    renderFijos(); renderResumen(); renderReporte();
  });
  $("#dolarMes").addEventListener("change", async (e) => {
    const m = mesFijos();
    const r = regs.find((x) => x._tipo === "dolar_mes" && x.mes === m) || { id: uid(), _tipo: "dolar_mes", mes: m };
    r.valor = e.target.value;
    if (await guardarReg(r)) { toast("Dólar del mes guardado"); fijosKpis(); renderResumen(); renderReporte(); }
  });

  function fijosEjemplo() {
    const m = today().slice(0, 7), p = mesAnterior(m);
    const base = [["Alquiler del salón de Olivos", "Alquiler", 2500, "USD"], ["Sueldos", "Sueldos", 4200000, "ARS"], ["Publicidad en Instagram", "Publicidad", 350, "USD"], ["Luz, internet y limpieza", "Servicios", 380000, "ARS"], ["Contador", "Contador", 250000, "ARS"]];
    const out = [];
    [p, m].forEach((mes) => {
      base.forEach(([concepto, categoria, monto, moneda]) => out.push({ id: uid(), _tipo: "gasto_fijo", mes, concepto, categoria, monto, moneda }));
      out.push({ id: uid(), _tipo: "dolar_mes", mes, valor: 1450 });
    });
    return out;
  }

  /* En el celular las tablas se muestran como tarjetas: cada celda lleva el nombre de su columna */
  function etiquetarTablas() {
    $$("table.stack").forEach((t) => {
      const heads = $$("thead th", t).map((th) => th.textContent);
      $$("tbody tr, tfoot tr", t).forEach((tr) => [...tr.cells].forEach((td, i) => { if (!td.dataset.l) td.dataset.l = heads[i] || ""; }));
    });
  }

  /* ---------- Consignaciones ---------- */
  function renderConsig() {
    const list = autos.filter((a) => a.tipo === "consignacion");
    const cs = list.map(calc);
    const debe = list.reduce((s, a, i) => s + (cs[i].vendido && !a.pagado_dueno ? cs[i].aPagar : 0), 0);
    const anio = String(new Date().getFullYear());
    const comis = list.reduce((s, a, i) => s + (cs[i].vendido && (a.fecha_venta || "").startsWith(anio) ? n(a.comision) : 0), 0);
    const activos = list.filter((a) => a.estado !== "vendido").length;
    const pendPago = list.filter((a, i) => cs[i].vendido && !a.pagado_dueno).length;
    $("#consigKpis").innerHTML = [
      kpi("Le debemos a dueños", money(debe), pendPago ? `${pendPago} auto${pendPago > 1 ? "s" : ""} vendido${pendPago > 1 ? "s" : ""} sin pagar` : "Todo pagado", debe ? "hero" : ""),
      kpi("Autos en consignación", String(activos), "Sin vender todavía"),
      kpi("Comisiones este año", money(comis), "Autos de consignación vendidos")
    ].join("");
    const tb = $("#tablaConsig tbody");
    tb.innerHTML = list.length ? list.map((a, i) => {
      const c = cs[i];
      const tel = String(a.dueno_tel || "").replace(/\D/g, "");
      return `<tr data-id="${a.id}">
        <td><div class="car-t">${esc(a.marca)} ${esc(a.modelo)}</div><div class="car-s">${[a.anio, a.patente].filter(Boolean).map(esc).join(" · ")}</div></td>
        <td><div>${esc(a.dueno || "—")}</div>${tel ? `<a class="car-s wa" href="https://wa.me/${tel.startsWith("54") ? tel : "549" + tel}" target="_blank" rel="noopener">${esc(a.dueno_tel)}</a>` : ""}</td>
        <td><span class="est est-${a.estado}">${ESTADOS[a.estado]}</span></td>
        <td class="num">${moneyOrDash(n(a.precio_publicado))}</td>
        <td class="num">${c.vendido ? money(n(a.precio_venta)) : "—"}</td>
        <td class="num">${moneyOrDash(n(a.comision))}</td>
        <td class="num"><b>${c.vendido ? money(c.aPagar) : "—"}</b></td>
        <td>${c.vendido ? `<label class="check" data-stop><input type="checkbox" data-pagar="${a.id}" ${a.pagado_dueno ? "checked" : ""} /> ${a.pagado_dueno ? (a.fecha_pago_dueno ? new Date(a.fecha_pago_dueno + "T12:00").toLocaleDateString("es-AR") : "Sí") : "No"}</label>` : ""}</td>
      </tr>`;
    }).join("") : `<tr><td colspan="8" class="empty">No hay autos en consignación.</td></tr>`;
    $$("#tablaConsig tbody tr[data-id]").forEach((tr) => tr.addEventListener("click", (e) => { if (!e.target.closest("[data-stop], a")) abrir(tr.dataset.id); }));
    $$("#tablaConsig [data-pagar]").forEach((cb) => cb.addEventListener("change", async () => {
      const a = structuredClone(autos.find((x) => x.id === cb.dataset.pagar));
      a.pagado_dueno = cb.checked; a.fecha_pago_dueno = cb.checked ? today() : "";
      if (await guardarAuto(a)) { toast(cb.checked ? "Marcado como pagado" : "Marcado como no pagado"); render(); }
    }));
  }

  /* ---------- Consultas (leads del formulario de la web) ---------- */
  const EST_C = { nueva: "Nueva", contactado: "Contactado", negociacion: "En negociación", cerrada: "Cerrada", descartada: "Descartada" };
  const QUIERE = { vender: "Vender", consignar: "Consignar", comprar: "Comprar" };
  let filtroC = "abiertas";
  $$("#filtrosConsultas button").forEach((b) => b.addEventListener("click", () => {
    filtroC = b.dataset.f;
    $$("#filtrosConsultas button").forEach((x) => x.classList.toggle("is-on", x === b));
    renderConsultas();
  }));
  async function guardarConsulta(c) {
    if (DEMO) { guardarDemo(); return true; }
    const { id, estado, notas } = c;
    const { error } = await sb.from("consultas").update({ estado, notas }).eq("id", id);
    if (error) { toast("No se pudo guardar la consulta"); return false; }
    return true;
  }
  function renderConsultas() {
    const nuevas = consultas.filter((c) => (c.estado || "nueva") === "nueva").length;
    $("#nConsultas").hidden = !nuevas;
    $("#nConsultas").textContent = nuevas;
    const list = consultas.filter((c) => {
      const e = c.estado || "nueva";
      return filtroC === "todas" || (filtroC === "abiertas" ? !["cerrada", "descartada"].includes(e) : e === filtroC);
    });
    $("#consultasList").innerHTML = list.length ? list.map((c) => {
      const tel = String(c.telefono || "").replace(/\D/g, "");
      const auto = [c.marca, c.modelo].filter(Boolean).join(" ") || "Auto sin especificar";
      return `<div class="lead" data-id="${c.id}">
        <div class="lead-main">
          <div class="lead-top"><span class="lead-q q-${esc(c.tipo)}">${QUIERE[c.tipo] || "Consulta"}</span><span class="muted">${new Date(c.creado).toLocaleString("es-AR", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" })}</span></div>
          <div class="car-t">${esc(auto)}</div>
          <div class="car-s">${[c.anio, c.km ? n(String(c.km).replace(/\D/g, "")).toLocaleString("es-AR") + " km" : ""].filter(Boolean).map(esc).join(" · ")}</div>
          <div class="lead-who">${esc(c.nombre || "Sin nombre")}${tel ? ` · <a class="wa" href="https://wa.me/${tel}" target="_blank" rel="noopener">${esc(c.telefono)}</a>` : ""}</div>
        </div>
        <div class="lead-side">
          <select data-estado>${Object.entries(EST_C).map(([k, v]) => `<option value="${k}" ${(c.estado || "nueva") === k ? "selected" : ""}>${v}</option>`).join("")}</select>
          <input data-notas value="${esc(c.notas || "")}" placeholder="Notas (ej: le ofrecimos US$ 50.000)" />
          ${c.tipo !== "comprar" ? `<button type="button" class="btn btn-ghost btn-small" data-cargar>Cargar como auto</button>` : ""}
        </div>
      </div>`;
    }).join("") : `<p class="empty">No hay consultas ${filtroC === "todas" ? "todavía" : "con ese filtro"}.</p>`;
    $$("#consultasList .lead").forEach((el) => {
      const c = consultas.find((x) => String(x.id) === el.dataset.id);
      $("[data-estado]", el).addEventListener("change", async (e) => { c.estado = e.target.value; if (await guardarConsulta(c)) { toast("Consulta actualizada"); renderConsultas(); renderReporte(); } });
      $("[data-notas]", el).addEventListener("change", async (e) => { c.notas = e.target.value; if (await guardarConsulta(c)) toast("Nota guardada"); });
      const cargar = $("[data-cargar]", el);
      if (cargar) cargar.addEventListener("click", () => abrir(null, {
        marca: c.marca || "", modelo: c.modelo || "", anio: c.anio || "", km: String(c.km || "").replace(/\D/g, ""),
        tipo: c.tipo === "consignar" ? "consignacion" : "compra", dueno: c.tipo === "consignar" ? c.nombre || "" : "", dueno_tel: c.telefono || "",
        notas: `Vino por la web (${new Date(c.creado).toLocaleDateString("es-AR")}). Contacto: ${c.nombre || ""} ${c.telefono || ""}`.trim()
      }));
    });
  }

  /* ---------- Reporte mensual ---------- */
  const repMes = $("#repMes");
  repMes.value = today().slice(0, 7);
  repMes.addEventListener("change", renderReporte);
  $("#printBtn").addEventListener("click", () => { try { window.print(); } catch (e) { toast("Imprimí con Ctrl+P / Cmd+P"); } });
  function renderReporte() {
    const m = repMes.value || today().slice(0, 7);
    const [y, mm] = m.split("-").map(Number);
    const nombreMes = new Date(y, mm - 1, 1).toLocaleDateString("es-AR", { month: "long", year: "numeric" });
    $("#repTitulo").textContent = "Reporte de " + nombreMes;
    const vend = autos.filter((a) => a.estado === "vendido" && (a.fecha_venta || "").startsWith(m));
    const cv = vend.map(calc);
    const ganancia = cv.reduce((s, c) => s + c.ganancia, 0);
    const facturado = vend.reduce((s, a) => s + n(a.precio_venta), 0);
    const gastos = [];
    autos.forEach((a) => (a.trabajos || []).forEach((t) => { if (t.hecho && (t.fecha || "").startsWith(m)) gastos.push({ a, t }); }));
    const gastoTot = gastos.reduce((s, g) => s + n(g.t.monto), 0);
    const ingresos = autos.filter((a) => (a.fecha_ingreso || "").startsWith(m));
    const compras = ingresos.filter((a) => a.tipo !== "consignacion").reduce((s, a) => s + n(a.precio_compra), 0);
    const leads = consultas.filter((c) => (c.creado || "").startsWith(m));
    const fx = fijosMes(m);
    $("#repKpis").innerHTML = [
      kpi("Ganancia real del mes", money(ganancia - fx.usd), fx.faltaDolar ? "Falta cargar el dólar del mes" : "Autos menos gastos fijos", "hero"),
      kpi("Ganancia de autos", money(ganancia), `${vend.length} auto${vend.length === 1 ? "" : "s"} vendido${vend.length === 1 ? "" : "s"}`),
      kpi("Gastos fijos", money(fx.usd), `${gastosDe(m).length} conceptos`),
      kpi("Total vendido", money(facturado), "Suma de precios de venta"),
      kpi("Gastado en arreglos", money(gastoTot), `${gastos.length} trabajos hechos`),
      kpi("Autos comprados", money(compras), `${ingresos.length} autos entraron al salón`),
      kpi("Consultas de la web", String(leads.length), `${leads.filter((c) => c.estado === "cerrada").length} cerradas`)
    ].join("");
    const tb = $("#repVendidos tbody");
    tb.innerHTML = vend.length ? vend.map((a, i) => {
      const c = cv[i];
      return `<tr data-id="${a.id}"><td><div class="car-t">${esc(a.marca)} ${esc(a.modelo)}</div><div class="car-s">${[a.anio, a.patente].filter(Boolean).map(esc).join(" · ")}</div></td><td>${c.consig ? "Consignación" : "Compra"}</td><td class="num">${c.consig ? "—" : money(c.compra)}</td><td class="num">${moneyOrDash(c.gastado)}</td><td class="num">${money(n(a.precio_venta))}</td><td class="num ${c.ganancia >= 0 ? "pos" : "neg"}">${money(c.ganancia)}</td><td class="num">${c.dias}</td></tr>`;
    }).join("") : `<tr><td colspan="7" class="empty">No hubo ventas este mes.</td></tr>`;
    $("#repVendidos tfoot").innerHTML = vend.length ? `<tr><td>Total</td><td></td><td class="num">${money(cv.reduce((s, c) => s + c.compra, 0))}</td><td class="num">${money(cv.reduce((s, c) => s + c.gastado, 0))}</td><td class="num">${money(facturado)}</td><td class="num">${money(ganancia)}</td><td></td></tr>` : "";
    $$("#repVendidos tbody tr[data-id]").forEach((tr) => tr.addEventListener("click", () => abrir(tr.dataset.id)));
    $("#repGastosTot").textContent = money(gastoTot);
    $("#repGastos").innerHTML = gastos.length ? gastos.map(({ a, t }) => `<div class="mini" data-id="${a.id}"><span class="mini-t">${esc(t.desc)}</span><span class="mini-v">${money(n(t.monto))}</span><span class="mini-s">${esc(a.marca)} ${esc(a.modelo)} · ${new Date(t.fecha + "T12:00").toLocaleDateString("es-AR")}</span></div>`).join("") : `<p class="empty">Sin gastos cargados este mes.</p>`;
    $("#repIngTot").textContent = ingresos.length + " autos";
    $("#repIngresos").innerHTML = ingresos.length ? ingresos.map((a) => `<div class="mini" data-id="${a.id}"><span class="mini-t">${esc(a.marca)} ${esc(a.modelo)}${a.tipo === "consignacion" ? '<span class="tag-consig">Consig.</span>' : ""}</span><span class="mini-v">${a.tipo === "consignacion" ? "—" : money(n(a.precio_compra))}</span><span class="mini-s">${ESTADOS[a.estado]} · entró el ${new Date(a.fecha_ingreso + "T12:00").toLocaleDateString("es-AR")}</span></div>`).join("") : `<p class="empty">No entraron autos este mes.</p>`;
    $$("#view-reporte .mini").forEach((el) => el.addEventListener("click", () => abrir(el.dataset.id)));
  }

  function consultasEjemplo() {
    const h = Date.now();
    const hace = (hs) => new Date(h - hs * 36e5).toISOString();
    return [
      { id: 1, creado: hace(3), tipo: "consignar", marca: "Porsche", modelo: "Cayenne Coupé", anio: "2021", km: "32000", nombre: "Federico", telefono: "11 6000-0001", estado: "nueva", notas: "" },
      { id: 2, creado: hace(20), tipo: "vender", marca: "BMW", modelo: "X5 xDrive40i", anio: "2020", km: "51000", nombre: "Carolina", telefono: "11 6000-0002", estado: "nueva", notas: "" },
      { id: 3, creado: hace(50), tipo: "comprar", marca: "Mercedes-Benz", modelo: "GLE Coupé", anio: "2022", km: "", nombre: "Juan Pablo", telefono: "11 6000-0003", estado: "contactado", notas: "Busca negro, hasta US$ 95.000" },
      { id: 4, creado: hace(120), tipo: "vender", marca: "Audi", modelo: "Q8", anio: "2019", km: "60000", nombre: "Sofía", telefono: "11 6000-0004", estado: "negociacion", notas: "Le ofrecimos US$ 62.000, pide 66" }
    ];
  }

  init();
})();
