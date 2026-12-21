// =====================================================================
// Dujú.iQ — Lógica de la aplicación (sin frameworks)
// Los datos del estudiante se guardan en este navegador (localStorage).
// En el MVP completo se reemplazará por la base de datos (Supabase).
// =====================================================================
import {
  AREAS, AREAS_PRACTICA, INTERESES, INSTITUCIONES, CARRERAS, TEST,
  BANCO_RESPALDO, PLAN_GRATIS_CONSULTAS,
} from "./data.js";

const API = "/api/chat";
const view = document.getElementById("view");

// ---------------------------------------------------------------------
// Almacenamiento local
// ---------------------------------------------------------------------
const store = {
  get(k, def) {
    try { const v = JSON.parse(localStorage.getItem("duju_" + k)); return v ?? def; } catch { return def; }
  },
  set(k, v) {
    try { localStorage.setItem("duju_" + k, JSON.stringify(v)); } catch { /* sin almacenamiento */ }
  },
};

const perfil = () => store.get("perfil", {});
const esPremium = () => store.get("premium", false);
const hoy = () => new Date().toISOString().slice(0, 10);

function usoTutor() {
  const u = store.get("uso", { fecha: hoy(), n: 0 });
  return u.fecha === hoy() ? u : { fecha: hoy(), n: 0 };
}
function sumarUso() { const u = usoTutor(); u.n += 1; store.set("uso", u); }
function consultasRestantes() { return esPremium() ? Infinity : Math.max(0, PLAN_GRATIS_CONSULTAS - usoTutor().n); }

// ---------------------------------------------------------------------
// Utilidades
// ---------------------------------------------------------------------
const esc = (s = "") => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const formato = (s = "") => esc(s).replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");
const nombreInst = (id) => INSTITUCIONES.find((i) => i.id === id)?.corto || id;
const instPorNombre = (n) => INSTITUCIONES.find((i) => i.corto === n || i.nombre === n);

async function api(payload) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), 30000);
  try {
    const res = await fetch(API, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...payload, perfil: perfilParaIA() }),
      signal: ctrl.signal,
    });
    if (res.status === 404) throw new Error("La IA solo funciona con el sitio publicado en Netlify o ejecutando «netlify dev». Revisa el README.");
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || `Error ${res.status}`);
    return data;
  } catch (e) {
    if (e.name === "AbortError") throw new Error("La IA tardó demasiado en responder. Intenta de nuevo.");
    throw e;
  } finally {
    clearTimeout(t);
  }
}

function perfilParaIA() {
  const p = perfil();
  const test = store.get("test", null);
  return {
    nombre: p.nombre, grado: p.grado, region: p.region,
    universidad: p.universidad ? nombreInst(p.universidad) : "",
    notas: Object.fromEntries(Object.entries(p.notas || {}).map(([k, v]) => [AREAS[k], v])),
    intereses: (p.intereses || []).map((i) => INTERESES[i]),
    resultadoTest: test?.resultado || "",
  };
}

// ---------------------------------------------------------------------
// Motor de recomendación (reglas + puntajes)
// ---------------------------------------------------------------------
function calcularRecomendaciones() {
  const p = perfil();
  const test = store.get("test", null);
  const puntos = {};
  (p.intereses || []).forEach((i) => (puntos[i] = (puntos[i] || 0) + 3));
  Object.entries(test?.puntos || {}).forEach(([i, v]) => (puntos[i] = (puntos[i] || 0) + v));
  const max = Math.max(0, ...Object.values(puntos));
  if (max === 0) return [];

  const valorNota = { bien: 1, regular: 0.6, mal: 0.3 };
  const notas = p.notas || {};

  return CARRERAS.map((c) => {
    const interes = Math.max(...c.intereses.map((i) => (puntos[i] || 0) / max));
    const academico = c.areas.reduce((s, a) => s + (valorNota[notas[a]] ?? 0.6), 0) / c.areas.length;
    const afinidad = Math.min(97, Math.round(100 * (0.65 * interes + 0.35 * academico)));
    const fuertes = c.areas.filter((a) => notas[a] === "bien").map((a) => AREAS[a]);
    const coincide = c.intereses.filter((i) => puntos[i]).map((i) => INTERESES[i].toLowerCase());
    let motivo = coincide.length ? `Coincide con tu interés en ${coincide.join(" y ")}` : "Relacionada con tus respuestas";
    motivo += fuertes.length ? `, y te va bien en ${fuertes.join(" y ")}.` : ".";
    return { ...c, afinidad, motivo, interes };
  })
    .filter((c) => c.interes > 0 && c.afinidad >= 35)
    .sort((a, b) => b.afinidad - a.afinidad);
}

function fortalezas() {
  const n = perfil().notas || {};
  return {
    fuertes: Object.keys(n).filter((k) => n[k] === "bien").map((k) => AREAS[k]),
    reforzar: Object.keys(n).filter((k) => n[k] === "mal" || n[k] === "regular").map((k) => AREAS[k]),
  };
}

// ---------------------------------------------------------------------
// Vistas
// ---------------------------------------------------------------------
const vistas = {};

vistas.inicio = () => {
  const p = perfil();
  const test = store.get("test", null);
  const pasos = [
    { ok: !!p.nombre && !!p.grado, txt: "Datos generales" },
    { ok: p.notas && Object.values(p.notas).some(Boolean), txt: "Cursos" },
    { ok: (p.intereses || []).length > 0, txt: "Intereses" },
    { ok: !!test, txt: "Test vocacional" },
  ];
  const hechos = pasos.filter((x) => x.ok).length;
  const { fuertes, reforzar } = fortalezas();
  const recs = calcularRecomendaciones().slice(0, 3);
  const inst = INSTITUCIONES.find((i) => i.id === p.universidad);

  return `
  <header class="page-head">
    <div>
      <h1>Hola${p.nombre ? ", " + esc(p.nombre) : ""}</h1>
      <p class="muted">${p.grado ? esc(p.grado) + " · " : ""}${inst ? "Meta: ingresar a " + esc(inst.corto) : "Cuéntanos a qué universidad quieres postular"}</p>
    </div>
    <a class="btn" href="#/tutor">Hablar con el tutor IA</a>
  </header>

  <section class="card">
    <div class="page-head"><h2>Completa tu perfil</h2><span class="muted small">${hechos} de 4 pasos</span></div>
    <div class="bar"><div style="width:${hechos * 25}%"></div></div>
    <div class="grid grid-2" style="grid-template-columns:repeat(auto-fit,minmax(160px,1fr))">
      ${pasos.map((x) => `<div class="notice ${x.ok ? "ok" : "err"}">${x.txt} · ${x.ok ? "Listo" : "Pendiente"}</div>`).join("")}
    </div>
    ${hechos < 4 ? `<div><a class="btn btn-ghost" href="${!p.nombre ? "#/perfil" : !test ? "#/test" : "#/perfil"}">Continuar</a></div>` : ""}
  </section>

  <div class="grid grid-3">
    <section class="card"><h2>Tus fortalezas</h2>
      ${fuertes.length ? `<ul class="list">${fuertes.map((f) => `<li>${f}</li>`).join("")}</ul>` : `<p class="muted small">Marca cómo te va en cada curso en tu perfil.</p>`}
    </section>
    <section class="card"><h2>Por reforzar</h2>
      ${reforzar.length ? `<ul class="list">${reforzar.map((f) => `<li>${f}</li>`).join("")}</ul>` : `<p class="muted small">Aún no hay cursos por reforzar.</p>`}
    </section>
    <section class="card dark"><h2>Tu examen de admisión</h2>
      <p style="font-family:'Space Grotesk',sans-serif;font-size:22px;font-weight:700">${inst ? esc(inst.corto) : "Elige tu universidad"}</p>
      <p class="muted small">${inst ? esc(inst.fechas) : "Configúralo en Mi perfil"}</p>
      <a href="#/practica" style="color:#c7d2fe;font-weight:600">Practicar preguntas tipo examen</a>
    </section>
  </div>

  <section class="card">
    <div class="page-head"><h2>Carreras recomendadas para ti</h2><a href="#/recomendaciones" class="small">Ver todas</a></div>
    ${recs.length ? recs.map(filaRec).join("") : `<p class="muted">Completa tus intereses o el test vocacional para ver recomendaciones.</p>`}
    <p class="muted small">Las recomendaciones son orientativas, no una decisión definitiva.</p>
  </section>`;
};

const filaRec = (c) => `
  <div style="display:grid;grid-template-columns:minmax(0,2fr) minmax(0,3fr) 48px;gap:14px;align-items:center;padding-top:10px;border-top:1px solid #f0f0f6">
    <div><strong>${esc(c.nombre)}</strong><div class="muted small">${c.ofertas.map(nombreInst).join(" · ")}</div></div>
    <div class="bar"><div style="width:${c.afinidad}%"></div></div>
    <strong style="text-align:right">${c.afinidad}%</strong>
  </div>`;

vistas.perfil = () => {
  const p = perfil();
  const notas = p.notas || {};
  const sel = (v, x) => (v === x ? "selected" : "");
  return `
  <header><h1>Mi perfil</h1><p class="muted">Con esta información personalizamos tus recomendaciones y las respuestas del tutor.</p></header>
  <form class="card" id="form-perfil">
    <div class="form">
      <label class="field">Nombre<input type="text" name="nombre" value="${esc(p.nombre || "")}" required></label>
      <label class="field">Grado
        <select name="grado" required>
          <option value="">Selecciona</option>
          ${["4.º de secundaria", "5.º de secundaria", "Egresado", "Preuniversitario"].map((g) => `<option ${sel(p.grado, g)}>${g}</option>`).join("")}
        </select>
      </label>
      <label class="field">Región<input type="text" name="region" value="${esc(p.region || "")}" placeholder="Ej. Apurímac"></label>
      <label class="field">Universidad o instituto al que quieres postular
        <select name="universidad">
          <option value="">Aún no decido</option>
          ${INSTITUCIONES.map((i) => `<option value="${i.id}" ${sel(p.universidad, i.id)}>${esc(i.corto)}</option>`).join("")}
        </select>
      </label>
    </div>
    <h2>¿Cómo te va en cada curso?</h2>
    <div class="form">
      ${Object.entries(AREAS).map(([k, n]) => `
        <label class="field">${n}
          <select name="nota_${k}">
            <option value="">Selecciona</option>
            <option value="bien" ${sel(notas[k], "bien")}>Bien</option>
            <option value="regular" ${sel(notas[k], "regular")}>Regular</option>
            <option value="mal" ${sel(notas[k], "mal")}>Me cuesta</option>
          </select>
        </label>`).join("")}
    </div>
    <h2>¿Qué te interesa?</h2>
    <div class="checks">
      ${Object.entries(INTERESES).map(([k, n]) => `
        <label class="check"><input type="checkbox" name="intereses" value="${k}" ${(p.intereses || []).includes(k) ? "checked" : ""}> ${n}</label>`).join("")}
    </div>
    <label class="check"><input type="checkbox" name="consentimiento" required ${p.consentimiento ? "checked" : ""}>
      Si soy menor de edad, mi padre, madre o apoderado está de acuerdo con que use Dujú.iQ.</label>
    <div><button class="btn" type="submit">Guardar perfil</button></div>
  </form>`;
};

let testEstado = { i: 0, puntos: {} };

vistas.test = () => {
  const guardado = store.get("test", null);
  if (testEstado.i >= TEST.length || (guardado && testEstado.i === 0 && !testEstado.reiniciado)) {
    return resultadoTest(guardado);
  }
  const q = TEST[testEstado.i];
  return `
  <header><h1>Test vocacional</h1><p class="muted">${TEST.length} preguntas rápidas para orientar tu camino.</p></header>
  <section class="card">
    <div class="page-head"><span class="chip">Pregunta ${testEstado.i + 1} de ${TEST.length}</span></div>
    <div class="bar"><div style="width:${(testEstado.i / TEST.length) * 100}%"></div></div>
    <h2>${esc(q.pregunta)}</h2>
    <div class="opciones">
      ${q.opciones.map((o, idx) => `<button class="opcion" data-test="${idx}">${esc(o.texto)}</button>`).join("")}
    </div>
  </section>`;
};

function resultadoTest(t) {
  if (!t) { testEstado = { i: 0, puntos: {}, reiniciado: true }; return vistas.test(); }
  const top = Object.entries(t.puntos).sort((a, b) => b[1] - a[1]).slice(0, 3);
  return `
  <header><h1>Tu resultado</h1><p class="muted">Basado en tus respuestas del test vocacional.</p></header>
  <section class="card">
    <h2>${esc(t.resultado)}</h2>
    ${top.map(([k, v]) => `<div><div class="page-head small"><span>${INTERESES[k]}</span><span class="muted">${v} pts</span></div><div class="bar"><div style="width:${(v / top[0][1]) * 100}%"></div></div></div>`).join("")}
    <div style="display:flex;flex-wrap:wrap;gap:10px">
      <a class="btn" href="#/recomendaciones">Ver carreras recomendadas</a>
      <button class="btn btn-ghost" data-accion="test-chat">Conversar con DUJU.IQ sobre mi resultado</button>
      <button class="btn btn-ghost" data-accion="test-reiniciar">Repetir test</button>
    </div>
  </section>`;
}

let filtroInst = "";
let motivosIA = {};

vistas.recomendaciones = () => {
  const recs = calcularRecomendaciones().filter((c) => !filtroInst || c.ofertas.includes(filtroInst));
  return `
  <header class="page-head">
    <div><h1>Tus alternativas educativas</h1><p class="muted">Ordenadas por afinidad con tu perfil y tu test vocacional.</p></div>
    <button class="btn" data-accion="explicar" ${recs.length ? "" : "disabled"}>Explicar con IA</button>
  </header>
  <div class="sugerencias">
    <button class="sugerencia" data-filtro="" style="${!filtroInst ? "border-color:var(--primary);color:var(--primary-dark)" : ""}">Todas</button>
    ${INSTITUCIONES.map((i) => `<button class="sugerencia" data-filtro="${i.id}" style="${filtroInst === i.id ? "border-color:var(--primary);color:var(--primary-dark)" : ""}">${esc(i.corto)}</button>`).join("")}
  </div>
  <div id="ia-estado"></div>
  ${recs.length ? recs.map((c) => `
    <article class="card rec">
      <div style="display:flex;flex-direction:column;gap:10px">
        <div><span class="chip">${c.ofertas.map(nombreInst).join(" · ")}</span></div>
        <h2 style="font-size:20px">${esc(c.nombre)}</h2>
        <div style="display:flex;align-items:center;gap:12px"><div class="bar" style="flex:1"><div style="width:${c.afinidad}%"></div></div><strong>${c.afinidad}% afinidad</strong></div>
        <p class="small"><strong>Por qué te la recomendamos:</strong> ${esc(motivosIA[c.nombre] || c.motivo)}</p>
      </div>
      <div class="rec-side">
        ${c.ofertas.map((id) => { const i = INSTITUCIONES.find((x) => x.id === id); return `<div><strong>${esc(i.corto)}:</strong> ${esc(i.areasExamen)}</div>`; }).join("")}
        <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:auto;padding-top:8px">
          <a class="btn" href="#/practica">Practicar su examen</a>
          <a class="btn btn-ghost" href="#/instituciones">Ver instituciones</a>
        </div>
      </div>
    </article>`).join("") : `<section class="card"><p>Para ver recomendaciones, marca tus intereses en <a href="#/perfil">Mi perfil</a> o completa el <a href="#/test">test vocacional</a>.</p></section>`}
  <p class="muted small">Las recomendaciones son orientativas y no garantizan el ingreso. Verifica la oferta de carreras en la web oficial de cada institución.</p>`;
};

vistas.instituciones = () => `
  <header><h1>Instituciones</h1><p class="muted">Información de admisión de las instituciones de la región. Verifica siempre en la web oficial.</p></header>
  ${INSTITUCIONES.map((i) => `
    <article class="card">
      <div class="page-head">
        <div><span class="chip">${esc(i.tipo)} ${esc(i.gestion.toLowerCase())}</span><h2 style="margin-top:8px;font-size:20px">${esc(i.nombre)}</h2>
        <p class="muted small">${esc(i.ciudad)}, ${esc(i.region)}</p></div>
        ${i.web ? `<a href="${esc(i.web)}" target="_blank" rel="noopener">Web oficial ↗</a>` : ""}
      </div>
      <div class="grid grid-2 small">
        <div><strong>Modalidades de ingreso:</strong> ${esc(i.modalidades)}</div>
        <div><strong>Áreas evaluadas:</strong> ${esc(i.areasExamen)}</div>
        <div><strong>Fechas:</strong> ${esc(i.fechas)}</div>
        <div><strong>Costos:</strong> ${esc(i.costo)}</div>
      </div>
      <div><strong class="small">Carreras:</strong> <span class="small">${CARRERAS.filter((c) => c.ofertas.includes(i.id)).map((c) => esc(c.nombre)).join(" · ")}</span></div>
      <div style="display:flex;gap:10px;flex-wrap:wrap">
        <button class="btn btn-ghost" data-preguntar="${i.id}">Preguntar al tutor sobre ${esc(i.corto)}</button>
        <a class="btn btn-ghost" href="#/practica">Practicar al estilo ${esc(i.corto)}</a>
      </div>
    </article>`).join("")}`;

// ----- Tutor -----
let modoTutor = "tutor";
const histKey = () => "chat_" + modoTutor;

vistas.tutor = () => {
  const restantes = consultasRestantes();
  const p = perfil();
  const sug = modoTutor === "padre"
    ? ["¿Cómo apoyo a mi hijo a elegir carrera?", "¿Cómo ayudarlo con los nervios del examen?", "¿Qué preguntarle sobre su vocación?"]
    : ["Explícame las ecuaciones cuadráticas", "Dame un ejercicio de razonamiento matemático",
       p.universidad ? `¿Cómo me preparo para el examen de ${nombreInst(p.universidad)}?` : "¿Qué carrera me conviene según mi perfil?",
       "Una técnica rápida para estudiar"];
  return `
  <header class="page-head">
    <div><h1>Tutor IA</h1><p class="muted">${modoTutor === "padre" ? "Orientación para padres y apoderados" : "Explica temas, resuelve dudas y te prepara para la admisión"}</p></div>
    <div class="toggle" role="group" aria-label="Quién consulta">
      <button class="${modoTutor === "tutor" ? "activo" : ""}" data-modo="tutor">Soy estudiante</button>
      <button class="${modoTutor === "padre" ? "activo" : ""}" data-modo="padre">Soy padre/madre</button>
    </div>
  </header>
  ${esPremium() ? `<div class="notice ok">Premium activo: consultas ilimitadas.</div>`
    : `<div class="notice warn"><strong>Plan Gratis:</strong> te quedan ${restantes} de ${PLAN_GRATIS_CONSULTAS} consultas de hoy. <a href="#/planes" style="color:#78350f;font-weight:700">Tutor ilimitado con Premium</a></div>`}
  <section class="card">
    <div class="chat" id="chat">${renderChat()}</div>
    <div class="sugerencias">${sug.map((s) => `<button class="sugerencia" data-sug="${esc(s)}">${esc(s)}</button>`).join("")}</div>
    <form class="chat-form" id="chat-form">
      <label for="chat-input" class="sr-only" style="position:absolute;left:-9999px">Escribe tu consulta</label>
      <input id="chat-input" type="text" autocomplete="off" placeholder="Escribe tu duda o pide un ejercicio…" maxlength="1500">
      <button class="btn" type="submit">Enviar</button>
    </form>
    <div style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap">
      <p class="muted small">El tutor puede equivocarse: verifica datos importantes. Los consejos de bienestar son generales y no reemplazan a un psicólogo.</p>
      <button class="sugerencia" data-accion="limpiar-chat">Nueva conversación</button>
    </div>
  </section>`;
};

function renderChat() {
  const h = store.get(histKey(), []);
  const saludo = modoTutor === "padre"
    ? "¡Hola! Soy DUJU.IQ. Te ayudo a acompañar a tu hijo o hija en su elección de carrera y su preparación. ¿En qué te puedo orientar?"
    : `¡Hola${perfil().nombre ? " " + perfil().nombre : ""}! Soy DUJU.IQ, tu tutor preuniversitario. Pregúntame un tema, pídeme ejercicios o consúltame sobre carreras y universidades.`;
  return [`<div class="msg bot">${formato(saludo)}</div>`,
    ...h.map((m) => `<div class="msg ${m.role === "user" ? "user" : "bot"}">${formato(m.content)}</div>`)].join("");
}

async function enviarMensaje(texto) {
  texto = texto.trim();
  if (!texto) return;
  if (consultasRestantes() <= 0) {
    alert("Llegaste al límite de consultas gratuitas de hoy. Con Premium el tutor es ilimitado.");
    location.hash = "#/planes";
    return;
  }
  const h = store.get(histKey(), []);
  h.push({ role: "user", content: texto });
  store.set(histKey(), h);
  const chat = document.getElementById("chat");
  chat.innerHTML = renderChat() + `<div class="msg bot pensando">DUJU.IQ está pensando…</div>`;
  chat.scrollTop = chat.scrollHeight;
  const form = document.getElementById("chat-form");
  form.querySelector("button").disabled = true;
  try {
    const data = await api({ modo: modoTutor, mensajes: h });
    h.push({ role: "assistant", content: data.respuesta });
    sumarUso();
  } catch (e) {
    h.push({ role: "assistant", content: "⚠️ " + e.message });
  }
  store.set(histKey(), h);
  render();
}

// ----- Práctica -----
let practica = { pregunta: null, respondida: null, origen: "", cargando: false, error: "", area: AREAS_PRACTICA[0].nombre, inst: "" };

vistas.practica = () => {
  const p = perfil();
  if (!practica.inst) practica.inst = p.universidad || INSTITUCIONES[0].id;
  const q = practica.pregunta;
  return `
  <header class="page-head">
    <div><h1>Practicar</h1><p class="muted">Preguntas tipo examen de admisión generadas por IA, con explicación.</p></div>
    <span class="chip premium">Simulacro cronometrado · Premium</span>
  </header>
  <section class="card">
    <div class="form">
      <label class="field">Institución
        <select id="pr-inst">${INSTITUCIONES.map((i) => `<option value="${i.id}" ${practica.inst === i.id ? "selected" : ""}>${esc(i.corto)}</option>`).join("")}</select>
      </label>
      <label class="field">Área
        <select id="pr-area">${AREAS_PRACTICA.map((a) => `<option ${practica.area === a.nombre ? "selected" : ""}>${a.nombre}</option>`).join("")}</select>
      </label>
    </div>
    <div><button class="btn" data-accion="generar" ${practica.cargando ? "disabled" : ""}>${practica.cargando ? "Generando…" : q ? "Otra pregunta" : "Generar pregunta"}</button></div>
    ${practica.error ? `<div class="notice warn">${esc(practica.error)}</div>` : ""}
  </section>
  ${q ? `
  <section class="card">
    <div class="page-head"><span class="chip">${esc(q.tema || practica.area)}</span><span class="muted small">${esc(practica.origen)}</span></div>
    <h2 style="font-size:17px;white-space:pre-wrap">${esc(q.enunciado)}</h2>
    <div class="opciones">
      ${["A", "B", "C", "D"].map((k) => {
        let cls = "";
        if (practica.respondida) {
          if (k === q.respuesta) cls = "correcta";
          else if (k === practica.respondida) cls = "incorrecta";
        }
        return `<button class="opcion ${cls}" data-resp="${k}" ${practica.respondida ? "disabled" : ""}>${k}) ${esc(q.alternativas[k])}</button>`;
      }).join("")}
    </div>
    ${practica.respondida ? `
      <div class="notice ${practica.respondida === q.respuesta ? "ok" : "err"}">
        <strong>${practica.respondida === q.respuesta ? "¡Correcto!" : `La respuesta correcta es ${q.respuesta}.`}</strong> ${esc(q.explicacion || "")}
      </div>` : ""}
  </section>` : ""}`;
};

async function generarPregunta() {
  const area = AREAS_PRACTICA.find((a) => a.nombre === practica.area) || AREAS_PRACTICA[0];
  practica = { ...practica, cargando: true, error: "", respondida: null };
  render();
  try {
    const data = await api({ modo: "practica", area: area.nombre, universidad: nombreInst(practica.inst) });
    practica.pregunta = { ...data.pregunta, areaId: area.id };
    practica.origen = "Generada por IA · revisa con tu docente";
  } catch (e) {
    const banco = BANCO_RESPALDO.filter((b) => b.area === area.id);
    const lista = banco.length ? banco : BANCO_RESPALDO;
    practica.pregunta = { ...lista[Math.floor(Math.random() * lista.length)], areaId: area.id };
    practica.origen = "Banco de respaldo";
    practica.error = `No se pudo usar la IA (${e.message}). Te mostramos una pregunta del banco de respaldo.`;
  }
  practica.cargando = false;
  render();
}

function responder(k) {
  const q = practica.pregunta;
  practica.respondida = k;
  const prog = store.get("progreso", []);
  prog.push({ area: q.areaId || "mat", tema: q.tema || practica.area, correcta: k === q.respuesta, fecha: new Date().toISOString() });
  store.set("progreso", prog.slice(-500));
  render();
}

// ----- Progreso -----
vistas.progreso = () => {
  const prog = store.get("progreso", []);
  const total = prog.length;
  const ok = prog.filter((x) => x.correcta).length;
  const porArea = Object.entries(AREAS).map(([k, n]) => {
    const xs = prog.filter((x) => x.area === k);
    return { n, total: xs.length, pct: xs.length ? Math.round((100 * xs.filter((x) => x.correcta).length) / xs.length) : null };
  });
  const temas = {};
  prog.forEach((x) => { temas[x.tema] = temas[x.tema] || { t: 0, ok: 0 }; temas[x.tema].t++; if (x.correcta) temas[x.tema].ok++; });
  const reforzar = Object.entries(temas).filter(([, v]) => v.ok / v.t < 0.6).map(([t]) => t);

  return `
  <header><h1>Mi progreso</h1><p class="muted">Tu avance en las preguntas de práctica.</p></header>
  <div class="grid grid-3">
    <section class="card"><span class="muted small">Preguntas respondidas</span><p class="precio">${total}</p></section>
    <section class="card"><span class="muted small">Aciertos</span><p class="precio">${total ? Math.round((100 * ok) / total) : 0}%</p></section>
    <section class="card"><span class="muted small">Temas por reforzar</span><p class="precio">${reforzar.length}</p></section>
  </div>
  <section class="card">
    <h2>Aciertos por área</h2>
    ${porArea.map((a) => `
      <div><div class="page-head small"><span>${a.n}</span><span class="muted">${a.pct === null ? "Sin intentos" : a.pct + "% · " + a.total + " preguntas"}</span></div>
      <div class="bar"><div style="width:${a.pct || 0}%"></div></div></div>`).join("")}
  </section>
  <section class="card">
    <h2>Temas a reforzar</h2>
    ${reforzar.length ? `<ul class="list">${reforzar.map((t) => `<li>${esc(t)}</li>`).join("")}</ul>` : `<p class="muted small">${total ? "¡Vas bien! Sigue practicando." : "Aún no practicas. Empieza en la sección Practicar."}</p>`}
    <div><a class="btn" href="#/practica">Seguir practicando</a></div>
  </section>`;
};

// ----- Planes -----
vistas.planes = () => `
  <header><h1>Elige tu plan</h1><p class="muted">La orientación básica siempre es gratis. Premium te prepara para el examen de la universidad que elegiste.</p></header>
  <div class="grid grid-3">
    <section class="card">
      <h2>Gratis</h2><p class="precio">S/ 0</p>
      <ul class="list small">
        <li>Perfil y test vocacional</li><li>Recomendaciones de carreras e instituciones</li>
        <li>Información de admisión</li><li>Práctica con preguntas tipo examen</li>
        <li>Tutor IA: ${PLAN_GRATIS_CONSULTAS} consultas al día</li>
      </ul>
    </section>
    <section class="card dark">
      <div class="page-head"><h2>Premium</h2><span class="chip premium">RECOMENDADO</span></div>
      <p class="precio">S/ [precio]<span style="font:500 14px Inter;color:#c9c8e8"> al mes</span></p>
      <ul class="list small" style="color:#e4e3f5">
        <li>Todo lo del plan Gratis</li><li>Tutor IA ilimitado</li>
        <li>Simulacros cronometrados con resultados por área</li><li>Plan de estudio personalizado</li>
        <li>Reporte de avance para tus padres</li>
      </ul>
      <button class="btn btn-amber" data-accion="premium">${esPremium() ? "Desactivar Premium (demo)" : "Activar Premium de demostración"}</button>
      <p class="muted small">Prototipo: no se realizan cobros.</p>
    </section>
    <section class="card">
      <h2>Institucional</h2><p class="precio">A medida</p>
      <ul class="list small">
        <li>Premium para todos los alumnos</li><li>Panel para docentes</li>
        <li>Reportes por salón y por área</li><li>Banco de preguntas propio</li>
      </ul>
      <p class="muted small">Para colegios y academias preuniversitarias.</p>
    </section>
  </div>
  <section class="card"><h2>¿No puedes pagarlo?</h2><p class="muted small">Beca Dujú: Premium gratis para estudiantes con buen desempeño y necesidad económica.</p></section>`;

// ---------------------------------------------------------------------
// Router y eventos
// ---------------------------------------------------------------------
function ruta() { return (location.hash.replace("#/", "") || "inicio").split("?")[0]; }

function render() {
  const r = vistas[ruta()] ? ruta() : "inicio";
  view.innerHTML = vistas[r]();
  document.querySelectorAll(".nav a").forEach((a) => {
    const act = a.dataset.ruta === r;
    a.classList.toggle("activo", act);
    if (act) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
  });
  const chat = document.getElementById("chat");
  if (chat) chat.scrollTop = chat.scrollHeight;
}

window.addEventListener("hashchange", () => {
  if (ruta() === "test") testEstado = { i: 0, puntos: {} };
  render();
  view.focus({ preventScroll: true });
  window.scrollTo(0, 0);
});

view.addEventListener("submit", (e) => {
  e.preventDefault();
  if (e.target.id === "form-perfil") {
    const f = new FormData(e.target);
    const notas = {};
    Object.keys(AREAS).forEach((k) => (notas[k] = f.get("nota_" + k) || ""));
    store.set("perfil", {
      nombre: (f.get("nombre") || "").trim(), grado: f.get("grado"), region: (f.get("region") || "").trim(),
      universidad: f.get("universidad"), notas, intereses: f.getAll("intereses"), consentimiento: !!f.get("consentimiento"),
    });
    motivosIA = {};
    location.hash = "#/inicio";
  }
  if (e.target.id === "chat-form") {
    const input = document.getElementById("chat-input");
    const t = input.value;
    input.value = "";
    enviarMensaje(t);
  }
});

view.addEventListener("change", (e) => {
  if (e.target.id === "pr-area") practica.area = e.target.value;
  if (e.target.id === "pr-inst") practica.inst = e.target.value;
});

view.addEventListener("click", async (e) => {
  const b = e.target.closest("button");
  if (!b) return;
  const d = b.dataset;

  if (d.test !== undefined) {
    TEST[testEstado.i].opciones[+d.test].suma.forEach((i) => (testEstado.puntos[i] = (testEstado.puntos[i] || 0) + 1));
    testEstado.i++;
    if (testEstado.i >= TEST.length) {
      const top = Object.entries(testEstado.puntos).sort((a, b2) => b2[1] - a[1]).slice(0, 2).map(([k]) => INTERESES[k].toLowerCase());
      store.set("test", { puntos: testEstado.puntos, resultado: `Tu perfil se orienta a ${top.join(" y ")}`, fecha: hoy() });
      motivosIA = {};
    }
    render();
  }
  if (d.accion === "test-reiniciar") { testEstado = { i: 0, puntos: {}, reiniciado: true }; render(); }
  if (d.accion === "test-chat") {
    modoTutor = "tutor";
    location.hash = "#/tutor";
    setTimeout(() => enviarMensaje(`Hice el test vocacional y el resultado fue: "${store.get("test", {}).resultado}". ¿Qué carreras me recomiendas y por qué?`), 50);
  }
  if (d.filtro !== undefined) { filtroInst = d.filtro; render(); }
  if (d.accion === "explicar") {
    const estado = document.getElementById("ia-estado");
    b.disabled = true;
    estado.innerHTML = `<div class="notice warn">La IA está analizando tu perfil…</div>`;
    try {
      const carreras = calcularRecomendaciones().slice(0, 5).map((c) => c.nombre);
      const data = await api({ modo: "recomendar", carreras });
      (data.motivos || []).forEach((m) => { if (m.carrera && m.motivo) motivosIA[m.carrera] = m.motivo; });
      render();
    } catch (err) {
      estado.innerHTML = `<div class="notice err">${esc(err.message)}</div>`;
      b.disabled = false;
    }
  }
  if (d.preguntar) {
    const i = INSTITUCIONES.find((x) => x.id === d.preguntar);
    modoTutor = "tutor";
    location.hash = "#/tutor";
    setTimeout(() => enviarMensaje(`¿Qué necesito saber para postular a ${i.nombre}?`), 50);
  }
  if (d.modo) { modoTutor = d.modo; render(); }
  if (d.sug) enviarMensaje(d.sug);
  if (d.accion === "limpiar-chat") { store.set(histKey(), []); render(); }
  if (d.accion === "generar") generarPregunta();
  if (d.resp) responder(d.resp);
  if (d.accion === "premium") { store.set("premium", !esPremium()); render(); }
});

render();
