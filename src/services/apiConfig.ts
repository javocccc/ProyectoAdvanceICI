/** Solo la URL es pública. Ninguna contraseña o secreto debe usar prefijo VITE_. */
export const apiBaseUrl = import.meta.env.VITE_API_URL?.trim().replace(/\/+$/, "") ?? "";
export const apiConfigurada = Boolean(apiBaseUrl);
