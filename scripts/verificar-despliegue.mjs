// Verifica servicios del propio grupo. No necesita ni imprime credenciales.
const { FRONTEND_PUBLIC_URL, BACKEND_PUBLIC_URL } = process.env;
if (!FRONTEND_PUBLIC_URL || !BACKEND_PUBLIC_URL) throw new Error('Defina FRONTEND_PUBLIC_URL y BACKEND_PUBLIC_URL reales.');
const frontend = new URL(FRONTEND_PUBLIC_URL);
const backend = new URL(BACKEND_PUBLIC_URL);
if (frontend.protocol !== 'https:' || backend.protocol !== 'https:') throw new Error('Ambas URLs públicas deben usar HTTPS.');
const pagina = await fetch(frontend, { signal: AbortSignal.timeout(30_000) });
if (!pagina.ok || !(await pagina.text()).includes('root')) throw new Error('El frontend no entrega la aplicación React.');
const estado = await fetch(new URL('/api/estado/', backend), { signal: AbortSignal.timeout(30_000) });
if (!estado.ok || typeof (await estado.json()).mantenimiento !== 'boolean') throw new Error('El backend no entrega su estado real.');
const cors = await fetch(new URL('/api/expedientes/', backend), {
  method: 'OPTIONS', headers: { Origin: frontend.origin, 'Access-Control-Request-Method': 'GET', 'Access-Control-Request-Headers': 'authorization' },
  signal: AbortSignal.timeout(30_000),
});
if (cors.headers.get('access-control-allow-origin') !== frontend.origin) throw new Error('CORS no admite el origen exacto del frontend.');
const ajeno = await fetch(new URL('/api/expedientes/', backend), {
  method: 'OPTIONS', headers: { Origin: 'https://origen-ajeno.example', 'Access-Control-Request-Method': 'GET' },
  signal: AbortSignal.timeout(30_000),
});
if (ajeno.headers.has('access-control-allow-origin')) throw new Error('CORS admite un origen ajeno.');
const privado = await fetch(new URL('/api/expedientes/', backend), { signal: AbortSignal.timeout(30_000) });
if (privado.status !== 401) throw new Error('Los expedientes deben rechazar el acceso anónimo con 401.');
console.log('Frontend, estado público, CORS específico y expedientes protegidos verificados.');
