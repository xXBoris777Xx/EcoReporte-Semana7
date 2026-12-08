import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { useSQLiteContext } from "expo-sqlite";
import {
  actualizarPerfilUsuario,
  cerrarSesion,
  crearCuenta,
  iniciarSesion,
  restaurarSesion,
  type Usuario,
} from "@/db/auth";

type DatosRegistro = {
  nombre: string;
  correo: string;
  barrio: string;
  contrasena: string;
  confirmacion: string;
};

type SessionContextValue = {
  user: Usuario | null;
  ready: boolean;
  error: string | null;
  signIn: (correo: string, contrasena: string) => Promise<void>;
  signUp: (datos: DatosRegistro) => Promise<void>;
  signOut: () => Promise<void>;
  updateProfile: (datos: Pick<Usuario, "nombre" | "barrio">) => Promise<void>;
  retryRestore: () => void;
};

const SessionContext = createContext<SessionContextValue | null>(null);

export function SessionProvider({ children }: { children: ReactNode }) {
  const db = useSQLiteContext();
  const [user, setUser] = useState<Usuario | null>(null);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [restoreAttempt, setRestoreAttempt] = useState(0);

  useEffect(() => {
    let active = true;

    const restore = async () => {
      try {
        const sessionUser = await restaurarSesion(db);
        if (active) {
          setUser(sessionUser);
          setError(null);
        }
      } catch (cause) {
        if (active) {
          setUser(null);
          setError(
            cause instanceof Error
              ? cause.message
              : "No se pudo restaurar la sesión.",
          );
        }
      } finally {
        if (active) {
          setReady(true);
        }
      }
    };

    void restore();

    return () => {
      active = false;
    };
  }, [db, restoreAttempt]);

  const signIn = useCallback(
    async (correo: string, contrasena: string) => {
      const sessionUser = await iniciarSesion(db, correo, contrasena);
      setUser(sessionUser);
      setError(null);
    },
    [db],
  );

  const signUp = useCallback(
    async (datos: DatosRegistro) => {
      const createdUser = await crearCuenta(db, datos);
      setUser(createdUser);
      setError(null);
    },
    [db],
  );

  const signOut = useCallback(async () => {
    if (!user) {
      return;
    }

    const signedOutUserId = user.id;
    await cerrarSesion(db, signedOutUserId);
    setUser(null);
    setError(null);
  }, [db, user]);

  const updateProfile = useCallback(
    async (datos: Pick<Usuario, "nombre" | "barrio">) => {
      if (!user) {
        throw new Error("Debes iniciar sesión para editar tu perfil.");
      }
      const updatedUser = await actualizarPerfilUsuario(db, user.id, datos);
      setUser(updatedUser);
    },
    [db, user],
  );

  const retryRestore = useCallback(() => {
    setReady(false);
    setRestoreAttempt((attempt) => attempt + 1);
  }, []);

  const value = useMemo(
    () => ({
      user,
      ready,
      error,
      signIn,
      signUp,
      signOut,
      updateProfile,
      retryRestore,
    }),
    [user, ready, error, signIn, signUp, signOut, updateProfile, retryRestore],
  );

  return (
    <SessionContext.Provider value={value}>{children}</SessionContext.Provider>
  );
}

export function useSession(): SessionContextValue {
  const context = useContext(SessionContext);
  if (!context) {
    throw new Error("useSession debe usarse dentro de SessionProvider.");
  }
  return context;
}
