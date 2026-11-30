import { solicitarApi } from "./api";
/** El enlace lo genera Django y se envía mediante el SMTP del servidor. */
export async function recuperarClave(email: string): Promise<void> {
  if (email.trim().length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) throw new Error("Ingrese un correo electrónico válido.");
  await solicitarApi("auth/recuperar/", { method: "POST", body: JSON.stringify({ email: email.trim() }) });
}
