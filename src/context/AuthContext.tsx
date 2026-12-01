import { createContext, useContext, useEffect, useState } from "react";
import type { ReactNode } from "react";
import type { Rol } from "../auth/roles";
import { borrarToken, guardarToken, solicitarApi, tokenSesion } from "../services/api";
import { recuperarClave } from "../services/recuperacionClave";

export interface UsuarioSesion { id: string; email: string; nombre: string; rol: Rol | null; expedienteId?: string }
interface ValorAuthContext {
  usuario: UsuarioSesion | null; cargando: boolean; errorPermiso: string;
  ingresar: (email: string, clave: string, recordar: boolean) => Promise<void>;
  recuperarClave: (email: string) => Promise<void>; salir: () => Promise<void>;
}
const AuthContext = createContext<ValorAuthContext | null>(null);
/** useContext comparte la sesión entre pantallas. Django decide identidad y permisos. */
export function AuthProvider({ children }: { children: ReactNode }) {
  const [usuario, setUsuario] = useState<UsuarioSesion | null>(null);
  const [cargando, setCargando] = useState(true);
  const [errorPermiso, setErrorPermiso] = useState("");
  useEffect(() => {
    let vigente = true;
    const expirar = () => { setUsuario(null); setErrorPermiso("La sesión venció. Vuelva a ingresar."); };
    const actualizarPerfil = () => {
      void solicitarApi<UsuarioSesion>("auth/sesion/")
        .then((sesion) => { if (vigente) setUsuario(sesion); })
        .catch((error: unknown) => { if (vigente) setErrorPermiso(error instanceof Error ? error.message : "No se pudo actualizar la sesión."); });
    };
    window.addEventListener("advance-ici-sesion-expirada", expirar);
    window.addEventListener("advance-ici-perfil-actualizado", actualizarPerfil);
    if (tokenSesion()) solicitarApi<UsuarioSesion>("auth/sesion/")
      .then((sesion) => { if (vigente) setUsuario(sesion); })
      .catch((error: unknown) => { if (vigente) setErrorPermiso(error instanceof Error ? error.message : "No se pudo comprobar la sesión."); })
      .finally(() => { if (vigente) setCargando(false); });
    else setCargando(false);
    return () => { vigente = false; window.removeEventListener("advance-ici-sesion-expirada", expirar); window.removeEventListener("advance-ici-perfil-actualizado", actualizarPerfil); };
  }, []);
  async function ingresar(email: string, clave: string, recordar: boolean) {
    const sesion = await solicitarApi<{ token: string; usuario: UsuarioSesion }>("auth/ingresar/", {
      method: "POST", body: JSON.stringify({ email, password: clave }),
    });
    guardarToken(sesion.token, recordar); setUsuario(sesion.usuario); setErrorPermiso("");
  }
  async function salir() {
    await solicitarApi<void>("auth/salir/", { method: "POST" });
    borrarToken(); setUsuario(null); setErrorPermiso("");
  }
  return <AuthContext.Provider value={{ usuario, cargando, errorPermiso, ingresar, recuperarClave, salir }}>{children}</AuthContext.Provider>;
}
export function useAuth(): ValorAuthContext {
  const contexto = useContext(AuthContext);
  if (!contexto) throw new Error("useAuth debe usarse dentro de AuthProvider.");
  return contexto;
}
