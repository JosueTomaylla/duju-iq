// =====================================================================
// Dujú.iQ — Función de servidor (Netlify Function)
// Recibe las consultas de la página, agrega la clave secreta y el
// contexto del estudiante, llama al modelo de IA de NVIDIA y devuelve
// la respuesta. La clave NUNCA llega al navegador.
//
// Variables de entorno (se configuran en Netlify, no en el código):
//   NVIDIA_API_KEY  -> tu clave "nvapi-..." de build.nvidia.com  (obligatoria)
//   NVIDIA_MODEL    -> nombre exacto del modelo (opcional)
// =====================================================================

const API_URL = "https://integrate.api.nvidia.com/v1/chat/completions";
const DEFAULT_MODEL = "nvidia/nemotron-3.5-super-vl-120b-a12b";

// ---------------------------------------------------------------------
// Instrucciones fijas para cada modo de la IA
// ---------------------------------------------------------------------
function describirPerfil(p = {}) {
  const partes = [];
  if (p.nombre) partes.push(`Se llama ${p.nombre}.`);
  if (p.grado) partes.push(`Grado: ${p.grado}.`);
  if (p.region) partes.push(`Región: ${p.region}.`);
  if (p.universidad) partes.push(`Quiere postular a: ${p.universidad}.`);
  if (p.notas) {
    const n = Object.entries(p.notas)
      .filter(([, v]) => v)
      .map(([k, v]) => `${k}: ${v}`)
      .join(", ");
    if (n) partes.push(`Rendimiento por curso (bien/regular/mal): ${n}.`);
  }
  if (p.intereses && p.intereses.length) partes.push(`Intereses: ${p.intereses.join(", ")}.`);
  if (p.resultadoTest) partes.push(`Resultado del test vocacional: ${p.resultadoTest}.`);
  return partes.length ? partes.join(" ") : "Aún no completó su perfil.";
}

const REGLAS_COMUNES = `
Reglas:
- Responde siempre en español claro y cercano, adecuado para jóvenes de secundaria en el Perú.
- Sé breve: máximo 180 palabras salvo que te pidan más detalle.
- Si no conoces un dato concreto (fechas, vacantes, costos, requisitos exactos), dilo y recomienda verificar en la web oficial de la institución. Nunca inventes datos de admisión.
- Tus recomendaciones son orientativas, no decisiones definitivas.
- No haces diagnósticos psicológicos ni médicos. Si alguien expresa angustia intensa o habla de hacerse daño, responde con empatía y recomiéndale hablar con un adulto de confianza o un profesional, y en el Perú llamar a la Línea 113 (opción 5) de salud mental.`;

function systemPrompt(modo, perfil, extra = {}) {
  const contexto = `Perfil del estudiante: ${describirPerfil(perfil)}`;
  switch (modo) {
    case "padre":
      return `Eres DUJU.IQ, un orientador educativo que conversa con un padre, madre o apoderado que quiere apoyar a su hijo o hija en su elección de carrera y preparación para la universidad. Das consejos prácticos para acompañar desde casa, sin presionar.
${contexto}
${REGLAS_COMUNES}`;
    case "practica":
      return `Eres un generador de preguntas de práctica para exámenes de admisión universitaria en el Perú.
${contexto}
Genera UNA pregunta de opción múltiple del área "${extra.area || "Razonamiento matemático"}"${extra.universidad ? `, al estilo del examen de admisión de ${extra.universidad}` : ""}, de dificultad acorde a un estudiante de 5.º de secundaria.
Responde SOLO con un objeto JSON válido, sin texto adicional ni bloques de código, con esta forma exacta:
{"enunciado":"...","alternativas":{"A":"...","B":"...","C":"...","D":"..."},"respuesta":"A|B|C|D","explicacion":"explicación paso a paso, máximo 80 palabras","tema":"tema concreto"}
Verifica tu cálculo antes de responder: la alternativa marcada como respuesta debe ser correcta y única.`;
    case "recomendar":
      return `Eres DUJU.IQ, un orientador vocacional. Te paso el perfil de un estudiante y las carreras que el sistema calculó como más afines.
${contexto}
Para cada carrera escribe un motivo breve (máximo 30 palabras) y personalizado de por qué encaja con este estudiante, mencionando sus intereses o fortalezas reales.
Responde SOLO con JSON válido, sin texto adicional: {"motivos":[{"carrera":"nombre exacto","motivo":"..."}]}`;
    default: // tutor
      return `Eres DUJU.IQ, un tutor preuniversitario y orientador vocacional para estudiantes del Perú.
Explicas temas académicos paso a paso, resuelves dudas, propones ejercicios similares a los exámenes de admisión y das orientación sobre carreras y universidades. Si el estudiante pide un ejercicio, propónlo y espera su respuesta antes de dar la solución.
${contexto}
${REGLAS_COMUNES}`;
  }
}

// ---------------------------------------------------------------------
// Utilidades
// ---------------------------------------------------------------------
const json = (data, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8" },
  });

// Algunos modelos de razonamiento devuelven su "pensamiento" entre etiquetas <think>.
function limpiar(texto = "") {
  return texto.replace(/<think>[\s\S]*?<\/think>/gi, "").trim();
}

// Extrae el primer objeto JSON de un texto (por si el modelo agrega algo extra).
function extraerJSON(texto) {
  const limpio = limpiar(texto).replace(/```json|```/gi, "");
  const ini = limpio.indexOf("{");
  const fin = limpio.lastIndexOf("}");
  if (ini === -1 || fin === -1) return null;
  try {
    return JSON.parse(limpio.slice(ini, fin + 1));
  } catch {
    return null;
  }
}

function sanearMensajes(mensajes) {
  if (!Array.isArray(mensajes)) return [];
  return mensajes
    .slice(-10) // solo los últimos 10 para no exceder tiempo ni costo
    .filter((m) => m && (m.role === "user" || m.role === "assistant") && typeof m.content === "string")
    .map((m) => ({ role: m.role, content: m.content.slice(0, 2000) }));
}

async function llamarModelo(messages, { maxTokens = 700, temperature = 0.4 } = {}) {
  const key = process.env.NVIDIA_API_KEY;
  if (!key) {
    const err = new Error("Falta configurar NVIDIA_API_KEY en Netlify.");
    err.status = 500;
    throw err;
  }
  const res = await fetch(API_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify({
      model: process.env.NVIDIA_MODEL || DEFAULT_MODEL,
      messages,
      max_tokens: maxTokens,
      temperature,
      top_p: 0.9,
      stream: false,
      // Desactiva el "modo pensamiento" de los modelos Nemotron para responder más rápido
      // (evita que la función de Netlify se quede sin tiempo).
      chat_template_kwargs: { enable_thinking: false },
    }),
  });
  if (!res.ok) {
    const detalle = await res.text().catch(() => "");
    const err = new Error(`El servicio de IA respondió ${res.status}. ${detalle.slice(0, 300)}`);
    err.status = res.status === 429 ? 429 : 502;
    throw err;
  }
  const data = await res.json();
  return limpiar(data?.choices?.[0]?.message?.content || "");
}

// ---------------------------------------------------------------------
// Punto de entrada
// ---------------------------------------------------------------------
export default async (req) => {
  if (req.method !== "POST") return json({ error: "Usa POST." }, 405);

  let body;
  try {
    body = await req.json();
  } catch {
    return json({ error: "Solicitud inválida." }, 400);
  }

  const modo = ["tutor", "padre", "practica", "recomendar"].includes(body.modo) ? body.modo : "tutor";
  const perfil = typeof body.perfil === "object" && body.perfil ? body.perfil : {};

  try {
    if (modo === "practica") {
      const texto = await llamarModelo(
        [
          { role: "system", content: systemPrompt("practica", perfil, body) },
          { role: "user", content: "Genera la pregunta." },
        ],
        { maxTokens: 600, temperature: 0.7 }
      );
      const q = extraerJSON(texto);
      const valida =
        q && q.enunciado && q.alternativas && ["A", "B", "C", "D"].every((k) => q.alternativas[k]) &&
        ["A", "B", "C", "D"].includes(String(q.respuesta).trim().toUpperCase());
      if (!valida) return json({ error: "La IA no devolvió una pregunta válida. Intenta otra vez." }, 502);
      q.respuesta = String(q.respuesta).trim().toUpperCase();
      return json({ pregunta: q });
    }

    if (modo === "recomendar") {
      const carreras = Array.isArray(body.carreras) ? body.carreras.slice(0, 5).map(String) : [];
      const texto = await llamarModelo(
        [
          { role: "system", content: systemPrompt("recomendar", perfil) },
          { role: "user", content: `Carreras: ${carreras.join("; ")}` },
        ],
        { maxTokens: 500, temperature: 0.4 }
      );
      const data = extraerJSON(texto);
      return json({ motivos: Array.isArray(data?.motivos) ? data.motivos : [] });
    }

    // tutor o padre: conversación
    const mensajes = sanearMensajes(body.mensajes);
    if (!mensajes.length) return json({ error: "Escribe un mensaje." }, 400);
    const respuesta = await llamarModelo([{ role: "system", content: systemPrompt(modo, perfil) }, ...mensajes]);
    return json({ respuesta: respuesta || "No pude generar una respuesta. Intenta de nuevo." });
  } catch (e) {
    return json({ error: e.message || "Error inesperado." }, e.status || 500);
  }
};

export const config = { path: "/api/chat" };
