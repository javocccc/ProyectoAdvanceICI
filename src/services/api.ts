import { apiBaseUrl } from "./apiConfig";

const CLAVE_TOKEN = "advance-ici-api-token";
export class ErrorApi extends Error {
  constructor(message: string, public status: number) { super(message); this.name = "ErrorApi"; }
}
/** Se guarda solo el token; los roles se vuelven a consultar en Django. */
export function tokenSesion(): string | null {
  return sessionStorage.getItem(CLAVE_TOKEN) ?? localStorage.getItem(CLAVE_TOKEN);
}
export function guardarToken(token: string, recordar: boolean): void {
  borrarToken(); (recordar ? localStorage : sessionStorage).setItem(CLAVE_TOKEN, token);
}
export function borrarToken(): void {
  sessionStorage.removeItem(CLAVE_TOKEN); localStorage.removeItem(CLAVE_TOKEN);
}
function detalleError(valor: unknown): string {
  if (typeof valor === "string") return valor;
  if (Array.isArray(valor)) return valor.map(detalleError).join(" ");
  if (valor && typeof valor === "object") return Object.entries(valor)
    .map(([campo, detalle]) => `${campo === "detail" || campo === "non_field_errors" ? "" : campo + ": "}${detalleError(detalle)}`).join(" ");
  return "No se pudo completar la solicitud.";
}
/** Centraliza URL, autorización, errores y tiempo máximo de espera. */
export async function solicitarApi<T>(ruta: string, opciones: RequestInit = {}, formato: "json" | "blob" = "json"): Promise<T> {
  if (!apiBaseUrl) throw new Error("Configure VITE_API_URL con la dirección de la API y reinicie el frontend.");
  const base = new URL(apiBaseUrl);
  if (!/^https?:$/.test(base.protocol) || (base.protocol !== "https:" && !["127.0.0.1", "localhost"].includes(base.hostname)))
    throw new Error("La API pública debe usar HTTPS.");
  if (/^(?:[a-z]+:|\/\/)/i.test(ruta) || ruta.includes("..")) throw new Error("Ruta de API no válida.");
  const headers = new Headers(opciones.headers);
  const token = tokenSesion();
  if (token) headers.set("Authorization", `Token ${token}`);
  if (opciones.body && !(opciones.body instanceof FormData)) headers.set("Content-Type", "application/json");
  const controlador = new AbortController();
  const limite = setTimeout(() => controlador.abort(), 30_000);
  try {
    const respuesta = await fetch(`${apiBaseUrl}/${ruta.replace(/^\/+/, "")}`, {
      ...opciones, headers, signal: controlador.signal, credentials: "omit",
    });
    if (!respuesta.ok) {
      const datos: unknown = await respuesta.json().catch(() => ({ detail: `Error HTTP ${respuesta.status}.` }));
      if (respuesta.status === 401 && token) { borrarToken(); window.dispatchEvent(new Event("advance-ici-sesion-expirada")); }
      throw new ErrorApi(detalleError(datos), respuesta.status);
    }
    if (respuesta.status === 204) return undefined as T;
    return (formato === "blob" ? await respuesta.blob() : await respuesta.json()) as T;
  } catch (error) {
    if (error instanceof ErrorApi) throw error;
    if (error instanceof Error && error.name === "AbortError") throw new Error("La API tardó demasiado. Vuelva a intentarlo.");
    throw new Error("No se pudo conectar con la API. Revise la conexión y la configuración de CORS.");
  } finally { clearTimeout(limite); }
}
export interface PaginaApi<T> { count: number; next: string | null; previous: string | null; results: T[] }
export async function listarTodo<T>(ruta: string): Promise<T[]> {
  const elementos: T[] = []; let pagina = 1; let hayMas = true;
  while (hayMas) {
    const datos = await solicitarApi<PaginaApi<T>>(`${ruta}${ruta.includes("?") ? "&" : "?"}page=${pagina++}`);
    elementos.push(...datos.results); hayMas = Boolean(datos.next);
  }
  return elementos;
}
