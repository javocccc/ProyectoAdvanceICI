import type { Rol } from "../auth/roles";
import { listarTodo, solicitarApi } from "./api";
import { recuperarClave } from "./recuperacionClave";
export interface CuentaApp { uid: string; email: string; nombre: string; rol: Rol | null; activo: boolean; expedienteId: string | null }
export interface CuentaCreada extends CuentaApp { claveTemporal: string }
interface CuentaApi { id: number; email: string; nombre: string; rol: Rol; activo: boolean; expediente: number | null }
function adaptar(datos: CuentaApi): CuentaApp {
  return { uid: String(datos.id), email: datos.email, nombre: datos.nombre, rol: datos.rol,
    activo: datos.activo, expedienteId: datos.expediente == null ? null : String(datos.expediente) };
}
export function mensajeErrorCuenta(error: unknown): string { return error instanceof Error ? error.message : "No se pudo completar la operación."; }
export async function listarCuentas(): Promise<CuentaApp[]> { return (await listarTodo<CuentaApi>("cuentas/")).map(adaptar); }
export async function crearCuenta(datos: { email: string; nombre: string; rol: Rol; expedienteId?: string; password?: string }): Promise<CuentaCreada> {
  const claveTemporal = datos.password || `A${crypto.randomUUID().replace(/-/g, "")}z7!`;
  const cuenta = await solicitarApi<CuentaApi>("cuentas/", { method: "POST", body: JSON.stringify({
    email: datos.email.trim(), nombre: datos.nombre.trim(), rol: datos.rol, password: claveTemporal,
    expediente: datos.rol === "estudiante" && datos.expedienteId ? Number(datos.expedienteId) : null,
  }) });
  return { ...adaptar(cuenta), claveTemporal };
}
export async function actualizarCuenta(datos: { uid: string; nombre: string; email: string; rol: Rol; expedienteId?: string }): Promise<void> {
  await solicitarApi(`cuentas/${datos.uid}/`, { method: "PATCH", body: JSON.stringify({ nombre: datos.nombre.trim(), email: datos.email.trim().toLowerCase(), rol: datos.rol,
    expediente: datos.rol === "estudiante" && datos.expedienteId ? Number(datos.expedienteId) : null }) });
}
export async function eliminarCuenta(uid: string): Promise<void> { await solicitarApi(`cuentas/${uid}/`, { method: "DELETE" }); }
export async function enviarInvitacion(email: string): Promise<void> { await recuperarClave(email); }
