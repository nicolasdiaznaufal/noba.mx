const CONFIG = window.NOBA_CONFIG;

const $ = id => document.getElementById(id);
const mxn = n => "$" + Math.round(n).toLocaleString("es-MX");

function estimate(recibo, tipo){
  const c = CONFIG;
  const kwhBim = recibo / c.tarifaMXNporKWh[tipo];
  const kwhMes = kwhBim / 2;
  const kwhPorPanelMes = (c.panelWatts/1000) * c.horasSolPico * 30 * c.eficiencia;
  const panels = Math.max(2, Math.ceil((kwhMes * c.coberturaConsumo) / kwhPorPanelMes));
  const kwp = panels * c.panelWatts / 1000;
  const ahorroAnual = recibo * 6 * c.coberturaConsumo;
  const inv = { min: kwp * c.precioPorKWp.min, max: kwp * c.precioPorKWp.max };
  const payback = ((inv.min + inv.max) / 2) / ahorroAnual;
  const r = c.financiamiento.tasaAnual / 12, n = c.financiamiento.meses;
  const pmt = P => P * r / (1 - Math.pow(1 + r, -n));
  return { panels, kwp, ahorroAnual, inv, payback, mensualidad: { min: pmt(inv.min), max: pmt(inv.max) } };
}

/* ===== ENVÍO DEL LEAD (POST /api/lead, ver docs/PLAN.md) ===== */
let tsToken = "", tsWidget = null;
function initTurnstile(){
  if (!window.turnstile || tsWidget !== null) return;
  tsWidget = window.turnstile.render("#ts", {
    sitekey: CONFIG.turnstileSiteKey, language: "es-mx",
    callback: t => { tsToken = t; }, "expired-callback": () => { tsToken = ""; }, "error-callback": () => { tsToken = ""; }
  });
}
window.addEventListener("load", () => { const t = setInterval(() => { if (window.turnstile){ clearInterval(t); initTurnstile(); } }, 200); setTimeout(() => clearInterval(t), 15000); });

async function sendLead(lead){
  const ok = $("okMsg");
  ok.style.display = "block"; ok.textContent = "Registrando tu solicitud…";
  try {
    const res = await fetch("/api/lead", {
      method: "POST", headers: { "Content-Type": "application/json" }, credentials: "omit",
      body: JSON.stringify({ ...lead, consent: true, aviso_version: CONFIG.avisoVersion, turnstile_token: tsToken, website: $("website").value })
    });
    if (!res.ok) throw new Error(String(res.status));
    ok.textContent = "¡Listo! Un asesor de Noba te contactará.";
  } catch {
    ok.textContent = "No pudimos registrar tus datos. Escríbenos por WhatsApp con el botón de arriba y te atendemos.";
  } finally {
    tsToken = ""; if (window.turnstile && tsWidget !== null) window.turnstile.reset(tsWidget);
  }
}

$("calcForm").addEventListener("submit", e => {
  e.preventDefault();
  const recibo = parseFloat($("recibo").value);
  const nombre = $("nombre").value.trim();
  const wa = $("wa").value.replace(/\D/g, "");
  const tipo = document.querySelector('input[name="tipo"]:checked').value;
  if (!$("consent").checked){ $("err").textContent="Para calcular necesitamos que aceptes el aviso de privacidad."; return; }
  if (!tsToken){ $("err").textContent="Completa la verificación anti-spam para continuar."; return; }
  const waOk = wa.length === 10 || (wa.length === 12 && wa.startsWith("52"));
  if (!(recibo >= 500 && recibo <= 10_000_000) || !nombre || !waOk){
    $("err").textContent="Revisa tu recibo (entre $500 y $10,000,000), tu nombre y un WhatsApp de 10 dígitos."; ["recibo","nombre","wa"].forEach(i=>$(i).classList.toggle("bad",i==="recibo"?!(recibo>=500&&recibo<=10_000_000):i==="nombre"?!nombre:!waOk)); return;
  }
  $("err").textContent=""; ["recibo","nombre","wa"].forEach(i=>$(i).classList.remove("bad"));
  const r = estimate(recibo, tipo);
  $("rPanels").textContent = r.panels;
  $("rKwp").textContent = r.kwp.toFixed(1);
  $("rSave").textContent = mxn(r.ahorroAnual);
  $("rPayback").textContent = r.payback.toFixed(1) + " años";
  $("rRange").textContent = mxn(r.inv.min) + " – " + mxn(r.inv.max);
  $("rMonthly").textContent = mxn(r.mensualidad.min) + " – " + mxn(r.mensualidad.max);
  $("rTerm").textContent = CONFIG.financiamiento.meses;
  $("result").classList.add("on");

  const msg = `Hola, soy ${nombre}. Cotizador Noba (${tipo}): recibo bimestral ${mxn(recibo)}, sistema ~${r.panels} paneles (${r.kwp.toFixed(1)} kWp), inversión ${mxn(r.inv.min)}–${mxn(r.inv.max)}. Mi WhatsApp: ${wa}`;
  $("waLink").href = `https://wa.me/${CONFIG.whatsappNumber}?text=${encodeURIComponent(msg)}`;

  sendLead({ tipo, recibo, nombre, whatsapp: wa, paneles: r.panels, kwp: +r.kwp.toFixed(2),
    inv_min: Math.round(r.inv.min), inv_max: Math.round(r.inv.max) });
});

/* ===== PARALLAX DE IMÁGENES ===== */
function parallaxImages(scope = document) {
  gsap.registerPlugin(ScrollTrigger);
  const travel = 19, selector = "[data-parallax-image]";
  const frames = [...scope.querySelectorAll(selector)];
  if (scope.matches?.(selector)) frames.unshift(scope);
  const instances = (parallaxImages.instances ??= new WeakMap()), cleanups = [];
  frames.forEach(frame => {
    instances.get(frame)?.();
    const image = frame.querySelector(":scope > img, :scope > picture"); if (!image) return;
    const context = gsap.context(() => {
      gsap.fromTo(image, { yPercent: 0, scale: 1 + travel / 100, transformOrigin: "center bottom" },
        { yPercent: travel, ease: "none", scrollTrigger: { trigger: frame, start: "top bottom", end: "bottom top", scrub: true } });
    }, frame);
    const cleanup = () => { if (instances.get(frame) !== cleanup) return; context.revert(); instances.delete(frame); };
    instances.set(frame, cleanup); cleanups.push(cleanup);
  });
  return () => cleanups.forEach(c => c());
}


/* ===== SCROLL FX: scroll suave + revelados coreografiados ===== */
function scrollFx(){
  if (scrollFx.done) return; scrollFx.done = true;
  if (!(window.gsap && window.ScrollTrigger) || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  document.documentElement.classList.add("fx");

  // scroll suave (Lenis) integrado con ScrollTrigger
  if (window.Lenis){
    const lenis = new Lenis({ duration: 1.15, easing: t => Math.min(1, 1.001 - Math.pow(2, -10 * t)) });
    lenis.on("scroll", ScrollTrigger.update);
    gsap.ticker.add(t => lenis.raf(t * 1000)); gsap.ticker.lagSmoothing(0);
    document.addEventListener("click", e => {
      const a = e.target.closest('a[href^="#"]'); if (!a) return;
      const id = a.getAttribute("href"); const t = id.length > 1 && document.querySelector(id); if (!t) return;
      e.preventDefault(); lenis.scrollTo(t, { offset: id === "#cotizador" ? 0 : -72, duration: 1.7 });
      if (t.matches("input")) setTimeout(() => t.focus({ preventScroll: true }), 900);
    });
  }

  // 1. titulares: cada palabra sube desde una máscara
  const split = node => [...node.childNodes].forEach(n => {
    if (n.nodeType === 3){
      const f = document.createDocumentFragment();
      n.textContent.split(/(\s+)/).forEach(p => {
        if (!p) return;
        if (/^\s+$/.test(p)) { f.appendChild(document.createTextNode(" ")); return; }
        const w = document.createElement("span"), i = document.createElement("span");
        w.className = "w"; i.className = "wi"; i.textContent = p; w.appendChild(i); f.appendChild(w);
      });
      n.replaceWith(f);
    } else if (n.nodeType === 1) split(n);
  });
  document.querySelectorAll("main h2").forEach(h => {
    split(h);
    const words = h.querySelectorAll(".wi");
    gsap.set(words, { yPercent: 118, rotate: 4 });
    ScrollTrigger.create({ trigger: h, start: "top 86%", once: true,
      onEnter: () => gsap.to(words, { yPercent: 0, rotate: 0, duration: 1.3, ease: "expo.out", stagger: .06 }) });
  });

  // 2. filetes que se dibujan de izquierda a derecha
  const rules = ".step,.fin>div,.posts li,.faq details,.whyl>div,.ba";
  gsap.set(rules, { "--w": "0%" });
  ScrollTrigger.batch(rules, { start: "top 92%", once: true,
    onEnter: b => gsap.to(b, { "--w": "100%", duration: 1.4, ease: "expo.out", stagger: .12 }) });

  // 3. pasos: enfoque en la fila que se está leyendo
  document.querySelectorAll(".step").forEach(st => ScrollTrigger.create({
    trigger: st, start: "top 68%", end: "bottom 42%", toggleClass: { targets: st, className: "act" } }));

  // 4. imágenes: la ventana se abre
  const band = document.querySelector(".pband [data-parallax-image]");
  gsap.fromTo(band, { clipPath: "inset(0% 12% 0% 12%)" }, { clipPath: "inset(0% 0% 0% 0%)", ease: "none",
    scrollTrigger: { trigger: band, start: "top bottom", end: "top 15%", scrub: .6 } });
  gsap.utils.toArray(".case [data-parallax-image]").forEach((fr, i) =>
    gsap.fromTo(fr, { clipPath: "inset(100% 0% 0% 0%)" }, { clipPath: "inset(0% 0% 0% 0%)", duration: 1.5, ease: "expo.out", delay: i * .08,
      scrollTrigger: { trigger: fr, start: "top 90%", once: true } }));

  // 5. el 36 cuenta hasta su cifra
  const n = document.getElementById("n36"), o = { v: 0 };
  n.textContent = "0";
  ScrollTrigger.create({ trigger: n, start: "top 80%", once: true,
    onEnter: () => gsap.to(o, { v: 36, duration: 2.2, ease: "power3.out", onUpdate: () => n.textContent = Math.round(o.v) }) });

  // 6. el hero se aleja suavemente al salir
  gsap.to(".hero .grid > div:first-child", { yPercent: -8, ease: "none",
    scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom 20%", scrub: true } });

  document.querySelectorAll("details").forEach(d => d.addEventListener("toggle", () => setTimeout(() => ScrollTrigger.refresh(), 350)));
  ScrollTrigger.refresh();
}

/* ===== INTRO: el logo aparece al desplazar; se entra al sitio con "Descubrir más" ===== */
(function(){
  const root = document.documentElement, header = document.querySelector("header"), intro = $("intro");
  const hasGsap = !!(window.gsap && window.ScrollTrigger), reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const setHeader = dark => { header.classList.toggle("on-dark", dark); header.classList.toggle("scrolled", !dark && scrollY > 8); };
  if (!hasGsap){
    const f = () => setHeader(intro.getBoundingClientRect().bottom > 76);
    addEventListener("scroll", f, {passive:true}); f();
    return;
  }
  root.classList.add("anim");
  gsap.registerPlugin(ScrollTrigger);
  const live = () => { parallaxImages(); scrollFx(); ScrollTrigger.refresh(); addEventListener("scroll", () => setHeader(false), { passive: true }); };
  // con un enlace directo (#como, #privacidad…) se omite la intro
  if (location.hash && document.querySelector(location.hash)){
    intro.style.display = "none"; setHeader(false); live();
    document.querySelector(location.hash).scrollIntoView();
    return;
  }
  root.classList.add("gate");   // mientras no se pulse "Descubrir más" solo existe la intro

  const flower = $("flower"), sky = $("sky"), wm = $("lkwm"), go = $("introGo"), cue = $("cue"), lkf = $("lkflower");
  const chs = gsap.utils.toArray("#intro [data-ch]"), ticks = [...document.querySelectorAll("#rail i")];

  // estado inicial
  setHeader(true);
  const ai = intro.querySelector(".ai");
  gsap.set(chs, { opacity: 0, y: 34, filter: "blur(10px)" });
  gsap.set(chs[0], { opacity: 1, y: 0, filter: "none" });
  gsap.set(ai, { opacity: 0, y: 34, filter: "blur(10px)" });
  gsap.set(wm.firstElementChild, { clipPath: "inset(0 100% 0 0)", xPercent: -12 });
  gsap.set(flower, { filter: "brightness(.6)" });
  gsap.set(sky, { x: "-8vw", y: "112vh", opacity: 0 });

  // aparición al cargar (no depende del scroll)
  const arrive = gsap.timeline({ defaults: { ease: "power3.out" } })
    .from(flower.firstElementChild, { opacity: 0, scale: .92, duration: 2.2 }, 0)
    .to(sky, { opacity: 1, duration: 2.4 }, 0)
    .to(ai, { opacity: 1, y: 0, filter: "blur(0px)", duration: 1.3 }, .45)
    .set(ai, { clearProps: "filter" });
  if (reduce) arrive.progress(1);

  // coreografía ligada al scroll
  const SHOWN = { opacity: 1, y: 0, filter: "blur(0px)" }, HIDDEN_IN = { opacity: 0, y: 34, filter: "blur(10px)" };
  const IN = { ...SHOWN, duration: .06, ease: "power2.out", immediateRender: false };
  const OUT = { opacity: 0, y: -30, filter: "blur(8px)", duration: .05, ease: "power2.in", immediateRender: false };
  const tl = gsap.timeline({ defaults: { ease: "none" }, scrollTrigger: {
    trigger: intro.querySelector(".stage"), start: "top top", end: () => "+=" + Math.round(innerHeight * 5.2), pin: true, pinSpacing: true, anticipatePin: 1, scrub: .7, invalidateOnRefresh: true,
    onUpdate: self => {
      const p = self.progress;
      setHeader(true);
      go.classList.toggle("rdy", p > .9);
      const i = p < .19 ? 0 : p < .40 ? 1 : p < .61 ? 2 : p < .80 ? 3 : 4;
      ticks.forEach((t, k) => t.classList.toggle("on", k === i));
    } } });
  tl.set(chs.slice(1), HIDDEN_IN, 0).to({}, { duration: 1 }, 0);                                      // fija la duración total
  tl.to(cue, { opacity: 0, duration: .03 }, 0)
    .to(flower, { filter: "brightness(1.05)", duration: .55 }, 0)       // la flor se ilumina con el sol
    .to(sky, { x: "34vw", y: "34vh", duration: .6 }, 0)                 // el sol sube
    .to(sky, { x: "50vw", y: "50vh", opacity: .3, duration: .35 }, .6)  // y se asienta detrás del logo
    .fromTo(chs[0], SHOWN, OUT, .14)
    .fromTo(chs[1], HIDDEN_IN, IN, .19).fromTo(chs[1], SHOWN, OUT, .35)
    .fromTo(chs[2], HIDDEN_IN, IN, .40).fromTo(chs[2], SHOWN, OUT, .56)
    .fromTo(chs[3], HIDDEN_IN, IN, .61).fromTo(chs[3], SHOWN, OUT, .77)
    // la flor se acomoda como parte del logotipo
    .to(flower, {
      x: () => { const s = intro.querySelector(".stage").getBoundingClientRect(), r = lkf.getBoundingClientRect();
        return (r.left + r.width / 2 - s.left) - (flower.offsetLeft + flower.offsetWidth / 2); },
      y: () => { const s = intro.querySelector(".stage").getBoundingClientRect(), r = lkf.getBoundingClientRect();
        return (r.top + r.height / 2 - s.top) - (flower.offsetTop + flower.offsetHeight / 2); },
      scale: () => lkf.getBoundingClientRect().width / flower.offsetWidth,
      duration: .13, ease: "power3.inOut" }, .80)
    .to(wm.firstElementChild, { clipPath: "inset(0 0% 0 0)", xPercent: 0, duration: .11, ease: "power3.out" }, .85)
    .to(go, { opacity: 1, duration: .05, ease: "power2.out" }, .94);
  gsap.set(go, { y: 0 });

  // "Descubrir más": la luz del sol inunda la pantalla y el sitio aparece
  let entered = false;
  function enter(target){
    if (entered) return; entered = true;
    go.disabled = true;
    const r = go.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    const R = Math.ceil(Math.hypot(Math.max(cx, innerWidth - cx), Math.max(cy, innerHeight - cy)));
    const wash = document.createElement("div"); wash.id = "wash"; wash.setAttribute("aria-hidden", "true"); document.body.appendChild(wash);
    const swap = () => {
      tl.scrollTrigger.kill(true); tl.kill();
      intro.style.display = "none"; root.classList.remove("gate");
      setHeader(false); scrollTo(0, 0);
      live();
      const t = target && document.querySelector(target);
      if (t) scrollTo(0, Math.max(0, t.getBoundingClientRect().top + scrollY - 72));
      const els = gsap.utils.toArray("header .wrap, .hero h1, .hero p.sub, .hero .cta, .hero .facts, .hero .calc");
      if (!reduce) gsap.set(els, { opacity: 0, y: 34 });
      wash.remove();   // hero y wash son del mismo ámbar: el cambio no se nota
      if (!reduce) gsap.to(els, { opacity: 1, y: 0, duration: 1.1, stagger: .09, ease: "expo.out", clearProps: "opacity,transform" });
      if (!t) (document.querySelector(".hero h1") || document.body).focus?.({ preventScroll: true });
    };
    if (reduce) return swap();
    gsap.timeline({ onComplete: swap })
      .to(".stage > :not(.sky)", { opacity: 0, duration: .5, ease: "power2.in" }, 0)
      .to(sky, { scale: 1.5, opacity: 1, duration: 1.2, ease: "power2.in" }, 0)
      .fromTo(wash, { clipPath: `circle(0px at ${cx}px ${cy}px)` }, { clipPath: `circle(${R}px at ${cx}px ${cy}px)`, duration: 1.15, ease: "power3.inOut" }, .3);
  }
  go.addEventListener("click", () => enter());
  go.addEventListener("focus", () => { if (!go.classList.contains("rdy")) scrollTo(0, tl.scrollTrigger.end); });
  header.addEventListener("click", e => {
    const a = e.target.closest('a[href^="#"]'); if (!a || !root.classList.contains("gate")) return;
    e.preventDefault(); const id = a.getAttribute("href");
    if (id !== "#top") enter(id === "#cotizador" ? null : id);
  });
  addEventListener("load", () => ScrollTrigger.refresh(), { once: true });
  document.fonts?.ready.then(() => ScrollTrigger.refresh());
})();
