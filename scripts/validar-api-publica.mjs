const valor = process.env.VITE_API_URL;
if (!valor || valor !== valor.trim()) {
  throw new Error('Configure VITE_API_URL con la URL pública de Django terminada en /api.');
}
const url = new URL(valor);
if (url.protocol !== 'https:' || url.username || url.password || url.search || url.hash || !/^\/api\/?$/.test(url.pathname)) {
  throw new Error('VITE_API_URL debe usar HTTPS, terminar en /api y no incluir credenciales ni parámetros.');
}
console.log('URL pública de Django configurada para la compilación.');
