// =====================================================================
// Dujú.iQ — Datos de la plataforma
// IMPORTANTE: estos datos son de referencia para el prototipo.
// Datos tomados de los portales oficiales de admisión (consultados en diciembre de 2026).
// Actualízalos cada vez que las instituciones publiquen un nuevo proceso.
// =====================================================================

// Áreas académicas (se usan en perfil, práctica y progreso)
export const AREAS = {
  mat: "Matemática",
  com: "Comunicación",
  cie: "Ciencias",
  soc: "Ciencias Sociales",
};

// Áreas de los exámenes de admisión para el modo práctica
export const AREAS_PRACTICA = [
  { id: "mat", nombre: "Razonamiento matemático" },
  { id: "com", nombre: "Razonamiento verbal" },
  { id: "mat", nombre: "Álgebra" },
  { id: "mat", nombre: "Aritmética" },
  { id: "cie", nombre: "Física" },
  { id: "cie", nombre: "Química" },
  { id: "cie", nombre: "Biología" },
  { id: "soc", nombre: "Historia del Perú" },
  { id: "soc", nombre: "Geografía" },
  { id: "com", nombre: "Lenguaje" },
];

// Intereses que puede marcar el estudiante
export const INTERESES = {
  tecnologia: "Tecnología y computación",
  construccion: "Construcción e infraestructura",
  salud: "Salud y cuidado de personas",
  naturaleza: "Naturaleza, campo y medio ambiente",
  negocios: "Negocios y emprendimiento",
  social: "Ayudar y enseñar a otros",
  derecho: "Leyes, debate y sociedad",
  arte: "Arte, diseño y comunicación",
  mineria: "Minería y recursos naturales",
};

// Instituciones (completar con datos oficiales)
export const INSTITUCIONES = [
  {
    id: "unsaac",
    nombre: "Universidad Nacional de San Antonio Abad del Cusco (UNSAAC)",
    corto: "UNSAAC",
    tipo: "Universidad",
    gestion: "Pública",
    region: "Cusco",
    ciudad: "Cusco (con filiales en otras provincias)",
    web: "https://admision.unsaac.edu.pe",
    modalidades: "Examen ordinario; Primera Oportunidad (para estudiantes de 5.º de secundaria); Centro Preuniversitario (CEPRU); y modalidades especiales: traslados, deportistas destacados, personas con discapacidad, víctimas del terrorismo / PIR y convenios",
    areasExamen: "Examen de conocimientos según el área de la carrera; el temario oficial está en la sección «Temario» del portal de admisión",
    fechas: "Dos procesos al año (2026-I: febrero; 2025-II: julio-agosto). Revisa el cronograma vigente en admision.unsaac.edu.pe",
    costo: "Universidad pública: sin pensión de enseñanza. La inscripción al examen tiene un costo (en 2024 fue S/ 300 para el ordinario); confirma el monto vigente en el portal",
  },
  {
    id: "unamba",
    nombre: "Universidad Nacional Micaela Bastidas de Apurímac (UNAMBA)",
    corto: "UNAMBA",
    tipo: "Universidad",
    gestion: "Pública",
    region: "Apurímac",
    ciudad: "Abancay (Ciudad Universitaria de Tamburco) y filiales",
    web: "https://admision.unamba.edu.pe",
    modalidades: "Examen ordinario; extraordinario (Primera Opción para 5.º de secundaria, primeros puestos, titulados, traslados, deportistas, personas con discapacidad, PIR / víctimas del terrorismo, convenio COAR Apurímac); y Centro Preuniversitario (CPU-UNAMBA)",
    areasExamen: "Examen de conocimientos para egresados de secundaria (EBR y CEBA); consulta el temario en el portal de admisión",
    fechas: "Último ordinario: 23 de agosto de 2026 (proceso 2026-II). Revisa la convocatoria 2027 en admision.unamba.edu.pe",
    costo: "Universidad pública: sin pensión de enseñanza. Inscripción al ordinario 2026-II: S/ 220 (Banco de la Nación o Págalo.pe, código 01202). Requisitos: copia de DNI, certificado de 1.º a 5.º de secundaria, voucher y declaración jurada",
  },
  {
    id: "instituto",
    nombre: "IESTP «Abancay» (Instituto de Educación Superior Tecnológico Público)",
    corto: "IESTP Abancay",
    tipo: "Instituto",
    gestion: "Pública",
    region: "Apurímac",
    ciudad: "Abancay",
    web: "https://iestpabancay.edu.pe",
    modalidades: "Examen ordinario (una vez al año) y exoneración",
    areasExamen: "Conocimientos y aptitudes básicas; nota mínima aprobatoria 11 (escala vigesimal)",
    fechas: "Proceso 2026: inscripciones en marzo, en el mismo instituto. Revisa la convocatoria vigente",
    costo: "Inscripción al examen 2026: S/ 190",
  },
];

// Carreras: intereses relacionados y áreas académicas que más pesan.
// "ofertas" = ids de instituciones donde se dicta (verificar).
export const CARRERAS = [
  { nombre: "Ingeniería Informática y de Sistemas", intereses: ["tecnologia"], areas: ["mat"], ofertas: ["unsaac", "unamba"] },
  { nombre: "Ingeniería Civil", intereses: ["construccion"], areas: ["mat", "cie"], ofertas: ["unsaac", "unamba"] },
  { nombre: "Ingeniería de Minas", intereses: ["mineria", "naturaleza"], areas: ["mat", "cie"], ofertas: ["unamba"] },
  { nombre: "Ingeniería Agroindustrial", intereses: ["naturaleza", "negocios"], areas: ["cie", "mat"], ofertas: ["unamba"] },
  { nombre: "Medicina Humana", intereses: ["salud"], areas: ["cie"], ofertas: ["unsaac"] },
  { nombre: "Enfermería", intereses: ["salud", "social"], areas: ["cie"], ofertas: ["unsaac"] },
  { nombre: "Medicina Veterinaria y Zootecnia", intereses: ["naturaleza", "salud"], areas: ["cie"], ofertas: ["unamba"] },
  { nombre: "Administración de Empresas", intereses: ["negocios"], areas: ["mat", "com"], ofertas: ["unsaac", "unamba"] },
  { nombre: "Contabilidad", intereses: ["negocios"], areas: ["mat"], ofertas: ["unsaac"] },
  { nombre: "Economía", intereses: ["negocios", "derecho"], areas: ["mat", "soc"], ofertas: ["unsaac"] },
  { nombre: "Derecho", intereses: ["derecho"], areas: ["com", "soc"], ofertas: ["unsaac"] },
  { nombre: "Educación", intereses: ["social"], areas: ["com", "soc"], ofertas: ["unsaac", "unamba"] },
  { nombre: "Turismo", intereses: ["negocios", "arte"], areas: ["com", "soc"], ofertas: ["unsaac"] },
  { nombre: "Arquitectura", intereses: ["arte", "construccion"], areas: ["mat"], ofertas: ["unsaac"] },
  { nombre: "Ciencias de la Comunicación", intereses: ["arte", "social"], areas: ["com"], ofertas: ["unsaac"] },
  { nombre: "Carreras técnicas de computación e informática", intereses: ["tecnologia"], areas: ["mat"], ofertas: ["instituto"] },
];

// Test vocacional: cada opción suma puntos a intereses
export const TEST = [
  {
    pregunta: "En un trabajo en equipo, ¿qué rol disfrutas más?",
    opciones: [
      { texto: "Resolver la parte técnica o programar", suma: ["tecnologia"] },
      { texto: "Cuidar que todos estén bien y ayudar", suma: ["salud", "social"] },
      { texto: "Organizar, liderar y conseguir recursos", suma: ["negocios"] },
      { texto: "Diseñar la presentación y comunicar", suma: ["arte"] },
    ],
  },
  {
    pregunta: "¿Qué actividad te hace perder la noción del tiempo?",
    opciones: [
      { texto: "Armar, reparar o entender cómo funcionan las cosas", suma: ["tecnologia", "construccion"] },
      { texto: "Aprender sobre el cuerpo humano o los animales", suma: ["salud", "naturaleza"] },
      { texto: "Debatir ideas o analizar noticias", suma: ["derecho"] },
      { texto: "Dibujar, crear contenido o tomar fotos", suma: ["arte"] },
    ],
  },
  {
    pregunta: "¿Dónde te imaginas trabajando?",
    opciones: [
      { texto: "En una oficina con computadoras o en una empresa tecnológica", suma: ["tecnologia"] },
      { texto: "En obra, en campo o en una mina", suma: ["construccion", "mineria", "naturaleza"] },
      { texto: "En un hospital, clínica o centro de salud", suma: ["salud"] },
      { texto: "En mi propio negocio", suma: ["negocios"] },
    ],
  },
  {
    pregunta: "¿Qué problema de tu comunidad te gustaría resolver?",
    opciones: [
      { texto: "La falta de acceso a internet y tecnología", suma: ["tecnologia"] },
      { texto: "Carreteras, agua y servicios básicos", suma: ["construccion"] },
      { texto: "La salud de las familias", suma: ["salud"] },
      { texto: "La educación de los niños y jóvenes", suma: ["social"] },
    ],
  },
  {
    pregunta: "¿Qué curso disfrutas más en el colegio?",
    opciones: [
      { texto: "Matemática", suma: ["tecnologia", "construccion", "negocios"] },
      { texto: "Ciencia y Tecnología", suma: ["salud", "naturaleza", "mineria"] },
      { texto: "Comunicación", suma: ["arte", "derecho"] },
      { texto: "Ciencias Sociales", suma: ["derecho", "social"] },
    ],
  },
  {
    pregunta: "¿Qué valoras más en tu futura carrera?",
    opciones: [
      { texto: "Crear e innovar", suma: ["tecnologia", "arte"] },
      { texto: "Ayudar directamente a las personas", suma: ["salud", "social"] },
      { texto: "Buenos ingresos y estabilidad", suma: ["negocios", "mineria"] },
      { texto: "Defender lo que es justo", suma: ["derecho"] },
    ],
  },
];

// Preguntas de respaldo (se usan si la IA no está disponible).
// Escritas para el prototipo; reemplázalas por preguntas de exámenes anteriores autorizados.
export const BANCO_RESPALDO = [
  {
    area: "mat", tema: "Ecuaciones cuadráticas",
    enunciado: "Si x² − 7x + 12 = 0, ¿cuál es la suma de sus soluciones?",
    alternativas: { A: "5", B: "7", C: "12", D: "−7" }, respuesta: "B",
    explicacion: "Factorizamos: (x − 3)(x − 4) = 0, entonces x = 3 o x = 4. La suma es 7. Atajo: en ax² + bx + c = 0 la suma de raíces es −b/a = 7.",
  },
  {
    area: "mat", tema: "Porcentajes",
    enunciado: "Un polo cuesta S/ 80 y tiene un descuento del 25 %. ¿Cuánto se paga?",
    alternativas: { A: "S/ 55", B: "S/ 60", C: "S/ 65", D: "S/ 20" }, respuesta: "B",
    explicacion: "El 25 % de 80 es 20. Se paga 80 − 20 = 60 soles.",
  },
  {
    area: "com", tema: "Sinónimos",
    enunciado: "Elige el sinónimo de PERSPICAZ.",
    alternativas: { A: "Distraído", B: "Agudo", C: "Lento", D: "Tímido" }, respuesta: "B",
    explicacion: "Perspicaz es quien percibe o entiende las cosas con rapidez y claridad, es decir, agudo.",
  },
  {
    area: "cie", tema: "Cinemática",
    enunciado: "Un auto recorre 150 km en 2 horas a velocidad constante. ¿Cuál es su velocidad?",
    alternativas: { A: "60 km/h", B: "75 km/h", C: "300 km/h", D: "50 km/h" }, respuesta: "B",
    explicacion: "Velocidad = distancia / tiempo = 150 / 2 = 75 km/h.",
  },
  {
    area: "mat", tema: "Sucesiones",
    enunciado: "¿Qué número sigue? 2, 6, 12, 20, 30, …",
    alternativas: { A: "40", B: "42", C: "36", D: "44" }, respuesta: "B",
    explicacion: "Las diferencias son 4, 6, 8, 10; la siguiente es 12. Entonces 30 + 12 = 42.",
  },
];

export const PLAN_GRATIS_CONSULTAS = 5; // consultas diarias al tutor en el plan gratis
