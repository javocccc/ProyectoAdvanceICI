import { useState } from "react";
import type { FormEvent } from "react";
import { solicitarApi } from "../services/api";
import { urlApp } from "../utils/rutas";

/** El enlace del correo trae uid y token; la contraseña nueva solo se envía por HTTPS. */
export function RestablecerClavePage() {
  const [clave, setClave] = useState("");
  const [confirmacion, setConfirmacion] = useState("");
  const [mensaje, setMensaje] = useState("");
  const [error, setError] = useState("");
  const [enviando, setEnviando] = useState(false);
  async function guardar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault(); setError("");
    if (clave !== confirmacion) { setError("Las contraseñas no coinciden."); return; }
    const datos = new URLSearchParams(window.location.search);
    setEnviando(true);
    try {
      await solicitarApi("auth/restablecer/", { method: "POST", body: JSON.stringify({ uid: datos.get("uid"), token: datos.get("token"), password: clave }) });
      setClave(""); setConfirmacion(""); setMensaje("Contraseña actualizada. Ya puede iniciar sesión.");
    } catch (problema) { setError(problema instanceof Error ? problema.message : "No se pudo restablecer la contraseña."); }
    finally { setEnviando(false); }
  }
  return <main className="public-page"><section className="admin-card">
    <h1>Restablecer contraseña</h1>
    {mensaje ? <p role="status">{mensaje}</p> : <form className="account-form" onSubmit={(evento) => void guardar(evento)}>
      <label>Nueva contraseña<input type="password" autoComplete="new-password" minLength={8} required value={clave} onChange={(evento) => setClave(evento.target.value)} /></label>
      <label>Confirmar contraseña<input type="password" autoComplete="new-password" minLength={8} required value={confirmacion} onChange={(evento) => setConfirmacion(evento.target.value)} /></label>
      <button className="button button-primary" disabled={enviando}>{enviando ? "Guardando…" : "Guardar contraseña"}</button>
    </form>}
    {error && <p role="alert" className="form-error">{error}</p>}
    <a href={urlApp()}>Volver al inicio de sesión</a>
  </section></main>;
}
