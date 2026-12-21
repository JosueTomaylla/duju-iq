-- =====================================================================
-- Dujú.iQ — Modelo de base de datos del MVP
-- Motor: PostgreSQL (pensado para Supabase: auth.users + pgvector + RLS)
-- Cubre las 9 funciones del MVP:
--   1-3 Registro, perfil, información académica e intereses
--   4   Evaluación inicial            6 Recomendaciones
--   5   Instituciones, carreras, admisión
--   7   Exámenes anteriores y banco de preguntas
--   8   Tutor IA                      9 Progreso
-- =====================================================================

create extension if not exists vector;   -- embeddings para RAG y recomendaciones

-- ---------------------------------------------------------------------
-- Catálogos
-- ---------------------------------------------------------------------
create table regiones (
  id      serial primary key,
  nombre  text not null unique
);

create table areas_conocimiento (          -- Matemática, Comunicación, Ciencias, etc.
  id      serial primary key,
  nombre  text not null unique
);

create table intereses (                   -- Tecnología, Salud, Arte, Negocios...
  id      serial primary key,
  nombre  text not null unique,
  campo   text                             -- agrupación opcional
);

-- ---------------------------------------------------------------------
-- 1-3. Estudiante y su perfil
-- ---------------------------------------------------------------------
create table colegios (                    -- institución educativa de procedencia
  id         serial primary key,
  nombre     text not null,
  gestion    text check (gestion in ('publica','privada')),
  region_id  int references regiones(id)
);

create table estudiantes (
  id                     uuid primary key references auth.users(id) on delete cascade,
  nombres                text not null,
  apellidos              text not null,
  fecha_nacimiento       date,
  grado                  text check (grado in ('4to_sec','5to_sec','egresado','preuniversitario')),
  colegio_id             int references colegios(id),
  region_id              int references regiones(id),
  objetivo               text,             -- meta educativa en palabras del estudiante
  consentimiento_tutor   boolean not null default false,  -- autorización de padre/tutor si es menor
  plan                   text not null default 'gratis' check (plan in ('gratis','premium')),
  creado_en              timestamptz not null default now()
);

create table notas_academicas (
  id             bigserial primary key,
  estudiante_id  uuid not null references estudiantes(id) on delete cascade,
  area_id        int  not null references areas_conocimiento(id),
  grado          text not null,            -- grado al que corresponde la nota
  nota           numeric(4,1) not null check (nota between 0 and 20),
  fuente         text default 'manual' check (fuente in ('manual','ocr')),
  unique (estudiante_id, area_id, grado)
);

create table estudiante_intereses (
  estudiante_id  uuid not null references estudiantes(id) on delete cascade,
  interes_id     int  not null references intereses(id),
  nivel          smallint not null check (nivel between 1 and 5),
  primary key (estudiante_id, interes_id)
);

create table estudiante_habilidades (      -- habilidades y actividades complementarias
  id             bigserial primary key,
  estudiante_id  uuid not null references estudiantes(id) on delete cascade,
  descripcion    text not null
);

-- ---------------------------------------------------------------------
-- 5. Instituciones, carreras y admisión
-- ---------------------------------------------------------------------
create table instituciones (
  id         serial primary key,
  nombre     text not null,
  tipo       text not null check (tipo in ('universidad','instituto')),
  gestion    text not null check (gestion in ('publica','privada')),
  region_id  int references regiones(id),
  ciudad     text,
  sitio_web  text
);

create table carreras (
  id           serial primary key,
  nombre       text not null,
  campo        text,                       -- Ingeniería, Salud, Humanidades...
  descripcion  text,
  embedding    vector(1536)                -- para comparar con el perfil del estudiante
);

create table carrera_intereses (           -- qué intereses se relacionan con cada carrera
  carrera_id  int not null references carreras(id) on delete cascade,
  interes_id  int not null references intereses(id),
  peso        numeric(3,2) not null default 1,
  primary key (carrera_id, interes_id)
);

create table oferta_academica (            -- una carrera en una institución concreta
  id                 serial primary key,
  institucion_id     int not null references instituciones(id) on delete cascade,
  carrera_id         int not null references carreras(id),
  duracion_anios     numeric(3,1),
  costo_referencial  text,                 -- texto: puede ser "gratuito", "S/ X por ciclo", etc.
  unique (institucion_id, carrera_id)
);

create table procesos_admision (
  id              serial primary key,
  institucion_id  int not null references instituciones(id) on delete cascade,
  modalidad       text not null,           -- ordinario, CEPRE, primeros puestos...
  fecha_examen    date,
  requisitos      text,
  periodo         text                     -- ej. 2027-I
);

create table admision_areas (              -- áreas evaluadas y su peso en cada proceso
  proceso_id  int not null references procesos_admision(id) on delete cascade,
  area_id     int not null references areas_conocimiento(id),
  num_preguntas int,
  primary key (proceso_id, area_id)
);

-- ---------------------------------------------------------------------
-- 7. Exámenes anteriores y banco de preguntas
-- ---------------------------------------------------------------------
create table examenes_anteriores (
  id              serial primary key,
  institucion_id  int not null references instituciones(id) on delete cascade,
  proceso_id      int references procesos_admision(id),
  anio            int not null,
  modalidad       text,
  archivo_url     text,                    -- PDF en Supabase Storage
  fuente          text not null,           -- de dónde se obtuvo
  autorizado      boolean not null default false
);

create table preguntas (
  id             bigserial primary key,
  examen_id      int references examenes_anteriores(id) on delete set null,
  institucion_id int references instituciones(id),
  area_id        int not null references areas_conocimiento(id),
  tema           text,
  enunciado      text not null,
  alternativas   jsonb not null,           -- [{"clave":"A","texto":"..."}, ...]
  respuesta      text not null,            -- clave correcta
  explicacion    text,
  dificultad     smallint check (dificultad between 1 and 5),
  origen         text not null check (origen in ('examen','ia','docente')),
  revisada       boolean not null default false,  -- control de calidad de lo generado por IA
  embedding      vector(1536)              -- para RAG del tutor
);

-- ---------------------------------------------------------------------
-- 4. Evaluación inicial
-- ---------------------------------------------------------------------
create table evaluaciones (
  id             bigserial primary key,
  estudiante_id  uuid not null references estudiantes(id) on delete cascade,
  tipo           text not null check (tipo in ('inicial','vocacional','conocimientos')),
  fecha          timestamptz not null default now(),
  resumen        text                      -- explicación comprensible para el estudiante
);

create table resultados_area (
  evaluacion_id  bigint not null references evaluaciones(id) on delete cascade,
  area_id        int not null references areas_conocimiento(id),
  puntaje        numeric(5,2) not null,    -- 0 a 100
  nivel          text check (nivel in ('fortaleza','adecuado','reforzar')),
  primary key (evaluacion_id, area_id)
);

-- ---------------------------------------------------------------------
-- 6. Recomendaciones
-- ---------------------------------------------------------------------
create table recomendaciones (
  id             bigserial primary key,
  estudiante_id  uuid not null references estudiantes(id) on delete cascade,
  oferta_id      int  not null references oferta_academica(id),
  afinidad       numeric(5,2) not null,    -- 0 a 100
  motivo         text not null,            -- "por qué te la recomendamos"
  generada_en    timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- 8. Tutor IA
-- ---------------------------------------------------------------------
create table conversaciones_tutor (
  id              bigserial primary key,
  estudiante_id   uuid not null references estudiantes(id) on delete cascade,
  institucion_id  int references instituciones(id),   -- "modo examen" de esa institución
  creada_en       timestamptz not null default now()
);

create table mensajes_tutor (
  id               bigserial primary key,
  conversacion_id  bigint not null references conversaciones_tutor(id) on delete cascade,
  rol              text not null check (rol in ('estudiante','tutor')),
  contenido        text not null,
  creado_en        timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- 9. Progreso
-- ---------------------------------------------------------------------
create table intentos (
  id             bigserial primary key,
  estudiante_id  uuid   not null references estudiantes(id) on delete cascade,
  pregunta_id    bigint not null references preguntas(id),
  respuesta      text   not null,
  correcta       boolean not null,
  segundos       int,
  fecha          timestamptz not null default now()
);

-- Vista: avance por área (alimenta "temas a reforzar" y el panel)
create view progreso_por_area as
select i.estudiante_id,
       p.area_id,
       count(*)                                         as intentos,
       round(100.0 * avg(case when i.correcta then 1 else 0 end), 1) as porcentaje_aciertos
from intentos i
join preguntas p on p.id = i.pregunta_id
group by i.estudiante_id, p.area_id;

-- Vista: consultas al tutor hoy (límite del plan gratis)
create view uso_tutor_hoy as
select c.estudiante_id, count(*) as consultas
from mensajes_tutor m
join conversaciones_tutor c on c.id = m.conversacion_id
where m.rol = 'estudiante' and m.creado_en::date = current_date
group by c.estudiante_id;

-- ---------------------------------------------------------------------
-- Índices
-- ---------------------------------------------------------------------
create index on notas_academicas (estudiante_id);
create index on preguntas (institucion_id, area_id);
create index on intentos (estudiante_id, fecha);
create index on recomendaciones (estudiante_id);
create index on mensajes_tutor (conversacion_id, creado_en);

-- ---------------------------------------------------------------------
-- Seguridad (Row Level Security): cada estudiante ve solo sus datos
-- ---------------------------------------------------------------------
alter table estudiantes            enable row level security;
alter table notas_academicas       enable row level security;
alter table estudiante_intereses   enable row level security;
alter table estudiante_habilidades enable row level security;
alter table evaluaciones           enable row level security;
alter table recomendaciones        enable row level security;
alter table conversaciones_tutor   enable row level security;
alter table intentos               enable row level security;

create policy propio on estudiantes            for all using (id = auth.uid());
create policy propio on notas_academicas       for all using (estudiante_id = auth.uid());
create policy propio on estudiante_intereses   for all using (estudiante_id = auth.uid());
create policy propio on estudiante_habilidades for all using (estudiante_id = auth.uid());
create policy propio on evaluaciones           for all using (estudiante_id = auth.uid());
create policy propio on recomendaciones        for select using (estudiante_id = auth.uid());
create policy propio on conversaciones_tutor   for all using (estudiante_id = auth.uid());
create policy propio on intentos               for all using (estudiante_id = auth.uid());
-- Catálogos, instituciones, carreras, admisión y preguntas: lectura pública,
-- escritura solo desde el panel de administración (service role).
