# Dujú.iQ — Plataforma inteligente de orientación y preparación preuniversitaria

Prototipo funcional del MVP de Dujú.iQ, con inteligencia artificial integrada.

## Qué incluye

| Módulo | Qué hace | ¿Usa IA? |
|---|---|---|
| **Mi perfil** | Datos generales, universidad objetivo, rendimiento por curso, intereses y consentimiento del apoderado | — |
| **Test vocacional** | 6 preguntas; calcula el perfil de intereses | Sí: se puede conversar con el tutor sobre el resultado |
| **Recomendaciones** | Calcula la afinidad con cada carrera (intereses + rendimiento) y filtra por institución | Sí: "Explicar con IA" redacta un motivo personalizado |
| **Instituciones** | Información de admisión y carreras por institución | Sí: "Preguntar al tutor" |
| **Tutor IA** | Chat que explica temas, resuelve dudas y da ejercicios; modo estudiante y modo padre/madre | Sí |
| **Practicar** | Genera preguntas tipo examen por institución y área, con explicación; si la IA falla usa un banco de respaldo | Sí |
| **Mi progreso** | Aciertos por área y temas por reforzar | — |
| **Planes** | Gratis / Premium / Institucional; límite de 5 consultas diarias al tutor en el plan gratis y botón de "Premium de demostración" | — |

Los datos del estudiante se guardan en el navegador (localStorage). En el MVP completo se reemplazarán por la base de datos (Supabase, ver `duju_iq_schema_mvp.sql`).

## Estructura

```
duju-iq/
├── public/                  ← la página web
│   ├── index.html
│   ├── css/styles.css
│   └── js/
│       ├── app.js           ← lógica de la aplicación
│       └── data.js          ← instituciones, carreras, test (COMPLETAR CON DATOS OFICIALES)
├── netlify/functions/
│   └── chat.mjs             ← servidor: llama a la IA de NVIDIA con la clave protegida
├── netlify.toml             ← configuración de Netlify
├── package.json
├── .env.example             ← ejemplo de variables para pruebas locales
└── .gitignore
```

## Cómo funciona la IA

```
Navegador (página)  →  /api/chat (función de Netlify)  →  API de NVIDIA (modelo de IA)
                         agrega la clave secreta,
                         el perfil del estudiante
                         y las instrucciones del tutor
```

La clave **nunca** está en la página: vive como variable de entorno en Netlify.

---

## Paso a paso para publicarlo

### 1. Obtener la clave de IA (gratis)
1. Entra a **https://build.nvidia.com** y crea tu cuenta (NVIDIA Developer Program).
2. Busca el modelo que usarás (marca el filtro **Free Endpoint**). Recomendado: `nvidia/nemotron-3.5-super-vl-120b-a12b`.
3. En la página del modelo haz clic en **Get API Key** y copia la clave (`nvapi-...`).
4. Copia también el **nombre exacto del modelo** que aparece en el ejemplo de código.

> No pegues la clave en ningún archivo que vayas a subir a GitHub.

### 2. Abrir el proyecto en VS Code
1. Descomprime la carpeta `duju-iq`.
2. En VS Code: **Archivo → Abrir carpeta…** y elige `duju-iq`.

### 3. Subirlo a GitHub
1. Crea un repositorio nuevo en https://github.com (por ejemplo `duju-iq`).
2. En la terminal de VS Code (**Terminal → Nueva terminal**):
   ```bash
   git init
   git add .
   git commit -m "Dujú.iQ: prototipo con IA"
   git branch -M main
   git remote add origin https://github.com/TU-USUARIO/duju-iq.git
   git push -u origin main
   ```
   (También puedes usar el botón **Source Control** de VS Code → *Publish to GitHub*.)

### 4. Publicarlo en Netlify
1. En https://app.netlify.com → **Add new site → Import an existing project → GitHub** y elige el repositorio.
2. Netlify detecta `netlify.toml` solo. Deja los valores por defecto y pulsa **Deploy**.
3. Ve a **Site configuration → Environment variables → Add a variable**:
   - `NVIDIA_API_KEY` = tu clave `nvapi-...`
   - `NVIDIA_MODEL` = el nombre exacto del modelo (opcional; si no lo pones usa `nvidia/nemotron-3.5-super-vl-120b-a12b`)
4. Ve a **Deploys → Trigger deploy → Deploy site** para que tome las variables.
5. Abre tu sitio, entra a **Tutor IA** y escribe una pregunta. ¡Listo!

Cada vez que hagas `git push`, Netlify publicará los cambios automáticamente.

### 5. (Opcional) Probar en tu computadora
Requiere Node.js 18 o superior.
```bash
npm install
cp .env.example .env      # en Windows: copy .env.example .env
# edita .env y pega tu clave
npm run dev               # abre http://localhost:8888
```
Si abres `index.html` con doble clic, la web funciona pero la IA no (necesita la función de servidor).

---

## Personalizar

- **Datos de instituciones y carreras:** `public/js/data.js`. Reemplaza todo lo marcado como `[completar]` o `[verificar]` con información oficial.
- **Preguntas de respaldo:** `BANCO_RESPALDO` en `data.js` (ideal: preguntas de exámenes anteriores autorizados).
- **Consultas gratis por día:** `PLAN_GRATIS_CONSULTAS` en `data.js`.
- **Personalidad e instrucciones del tutor:** función `systemPrompt` en `netlify/functions/chat.mjs`.
- **Cambiar de modelo:** solo cambia la variable `NVIDIA_MODEL` en Netlify (no hay que tocar el código).

## Problemas frecuentes

| Mensaje | Solución |
|---|---|
| "La IA solo funciona con el sitio publicado…" | Abriste el archivo directamente. Usa el sitio de Netlify o `npm run dev`. |
| "Falta configurar NVIDIA_API_KEY" | Agrega la variable en Netlify y vuelve a desplegar. |
| "El servicio de IA respondió 401/403" | La clave es incorrecta o el modelo no tiene endpoint gratuito. |
| "El servicio de IA respondió 404" | El nombre del modelo en `NVIDIA_MODEL` no es exacto. |
| "respondió 429" | Superaste el límite de la capa gratuita (créditos o solicitudes por minuto). Espera un momento. |
| "La IA tardó demasiado" | Usa un modelo más pequeño o más rápido. |

## Limitaciones de este prototipo

- El límite del plan gratis y el "Premium de demostración" se controlan en el navegador; en producción deben controlarse en el servidor con la base de datos.
- La capa gratuita de NVIDIA es para pruebas; para uso real con muchos estudiantes se necesita un plan de pago o servidor propio.
- Las respuestas de la IA pueden contener errores: las preguntas generadas deben revisarse antes de usarse como material oficial.
- Las recomendaciones son orientativas y no garantizan el ingreso.
