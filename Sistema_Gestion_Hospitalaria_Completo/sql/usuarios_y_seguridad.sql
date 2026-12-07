-- Ejecutar en Supabase SQL Editor.
-- Crear primero las cuentas en Authentication > Users y luego insertar sus perfiles.
CREATE TABLE IF NOT EXISTS public.usuarios(
 auth_user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
 nombre VARCHAR(150) NOT NULL,
 rol VARCHAR(30) NOT NULL CHECK(rol IN ('administrador','medico','recepcion')),
 activo BOOLEAN NOT NULL DEFAULT TRUE,
 created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_usuarios_rol ON public.usuarios(rol);
ALTER TABLE public.usuarios ENABLE ROW LEVEL SECURITY;
-- El backend accede con la clave secreta; no crear políticas públicas.
-- Ejemplo posterior a crear una cuenta en Authentication:
-- INSERT INTO public.usuarios(auth_user_id,nombre,rol,activo)
-- VALUES('UUID_DE_AUTH','Administrador','administrador',TRUE);
