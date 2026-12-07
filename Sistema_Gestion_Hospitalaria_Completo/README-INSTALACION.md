# Sistema de Gestión Hospitalaria

Aplicación web académica con Node.js/Express, Supabase (PostgreSQL y Authentication) y Firebase Firestore.

## Estructura de Supabase utilizada
El backend trabaja con las seis tablas del esquema proporcionado:
- `usuarios`: `auth_user_id`, `nombre`, `rol`, `activo`, `created_at`.
- `especialidades`: `id_especialidad`, `nombre`, `descripcion`, `created_at`.
- `medicos`: `id_medico`, `nombres`, `apellidos`, `cedula_profesional`, `correo`, `telefono`, `id_especialidad`, `activo`, `created_at`.
- `pacientes`: `id_paciente`, `nombres`, `apellidos`, `fecha_nacimiento`, `sexo`, `telefono`, `correo`, `direccion`, `created_at`.
- `citas_medicas`: `id_cita`, `id_paciente`, `id_medico`, `fecha_hora`, `motivo`, `estado`, `observaciones`, `created_at`.
- `historial_clinico`: `id_registro`, `id_paciente`, `id_medico`, `id_cita`, `fecha_registro`, `diagnostico`, `tratamiento`, `notas`.

Las PK y FK deben existir conforme al esquema compartido. El proyecto no recrea ni elimina tus tablas clínicas ni sus registros.

## Instalación
1. Descomprime y abre `Sistema_Gestion_Hospitalaria_Completo` en VS Code.
2. Ejecuta `npm install`.
3. Copia `.env.example` como `.env`.
4. Completa `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY` y `SUPABASE_SECRET_KEY` con los datos de tu proyecto.
5. Coloca el JSON de la cuenta de servicio Firebase en la raíz con nombre `firebase-service-account.json`. Mantén `FIREBASE_SERVICE_ACCOUNT=./firebase-service-account.json` en `.env`.
6. En Supabase Authentication > Users, crea o verifica el usuario de acceso.
7. Copia el UUID de Authentication y crea su perfil en `public.usuarios`, si aún no existe. Ejemplo: `INSERT INTO public.usuarios(auth_user_id,nombre,rol,activo) VALUES('UUID_DE_AUTH','Administrador','administrador',TRUE);`
8. Ejecuta `npm start` o `npm run dev`.
9. Abre `http://localhost:3000` y verifica primero `http://localhost:3000/api/health`.

## Roles
Se aceptan equivalencias `admin`/`administrador`, `médico`/`medico` y `recepcionista`/`recepcion`. La eliminación está reservada al administrador.

## Firebase
Firestore utiliza `logs_actividad` y `notificaciones`. Los logs se generan al crear, editar y eliminar. Las notificaciones se consultan y crean desde su módulo.

## Seguridad
Este ZIP no incluye `.env` ni la cuenta de servicio Firebase. No subas credenciales reales a GitHub. Usa datos ficticios; no uses expedientes clínicos reales sin auditoría de seguridad, HTTPS, permisos granulares, respaldos y cumplimiento normativo.
