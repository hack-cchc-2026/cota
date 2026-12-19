-- Propuesta, sin conectar: la bitácora solo se escribe, nunca se cambia ni se borra.
--
-- Hoy el código ya solo inserta en "Bitacora". Las únicas excepciones son examen/obra.ts y
-- lib/permisos/permisos.test.ts, que usan deleteMany para limpiar datos de prueba, y el
-- truncate que hace prisma/seed.ts. Este archivo agrega la garantía en la base de datos.
--
-- Cómo aplicarlo (idempotente, se puede correr en cada arranque):
--   pnpm prisma db execute --file prisma/proteger-bitacora.sql
-- Debe correr DESPUÉS de cargar los datos de la demo y ANTES de abrir la web.
-- Solo en producción: la base local y la de las pruebas no lo llevan. Con el disparador puesto
-- fallarían, a propósito: borrarObra() de examen/obra.ts (pnpm examen), el limpiar() de
-- lib/permisos/permisos.test.ts y pnpm db:seed --borrar-todo. Por eso se conecta desde
-- worker/produccion.ts, después de cargarSiEstaVacia(), y nunca desde db:push ni db:seed.
-- Ninguna prueba ni comando debe apuntar a la base de producción.
--
-- Para quitarlo:
--   DROP TRIGGER IF EXISTS bitacora_no_se_modifica ON "Bitacora";
--   DROP TRIGGER IF EXISTS bitacora_no_se_vacia ON "Bitacora";
--   DROP FUNCTION IF EXISTS proteger_bitacora();

CREATE OR REPLACE FUNCTION proteger_bitacora() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'La bitácora no se puede modificar ni borrar.'
    USING ERRCODE = 'restrict_violation';
END;
$$;

DROP TRIGGER IF EXISTS bitacora_no_se_modifica ON "Bitacora";
CREATE TRIGGER bitacora_no_se_modifica
  BEFORE UPDATE OR DELETE ON "Bitacora"
  FOR EACH ROW EXECUTE FUNCTION proteger_bitacora();

-- TRUNCATE no pasa por los disparadores por fila.
DROP TRIGGER IF EXISTS bitacora_no_se_vacia ON "Bitacora";
CREATE TRIGGER bitacora_no_se_vacia
  BEFORE TRUNCATE ON "Bitacora"
  FOR EACH STATEMENT EXECUTE FUNCTION proteger_bitacora();

-- Un disparador lo puede apagar el dueño de la tabla. Para que tampoco el usuario de la
-- aplicación pueda, en producción se le quitan los permisos (cambie "aplicacion" por el
-- usuario real de DATABASE_URL, y deje solo INSERT y SELECT):
--
--   REVOKE UPDATE, DELETE, TRUNCATE ON "Bitacora" FROM aplicacion;
