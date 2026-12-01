import { borrarToken, guardarToken, solicitarApi, tokenSesion } from '../../src/services/api';

function responder(status: number, datos: unknown) {
  global.fetch = jest.fn().mockResolvedValue({ ok: status < 400, status, json: async () => datos });
}
test('envía el token a la API configurada y nunca guarda la contraseña', async () => {
  guardarToken('token-prueba', false); responder(200, { nombre: 'Camila' });
  expect(await solicitarApi('expedientes/1/')).toEqual({ nombre: 'Camila' });
  const [url, opciones] = (fetch as jest.Mock).mock.calls[0];
  expect(url).toBe('https://api.example.test/api/expedientes/1/');
  expect(opciones.headers.get('Authorization')).toBe('Token token-prueba');
  expect(localStorage.length).toBe(0);
  borrarToken(); expect(tokenSesion()).toBeNull();
});
test('un 401 borra el token y notifica al contexto', async () => {
  guardarToken('vencido', true); responder(401, { detail: 'La sesión venció.' });
  const evento = jest.fn(); window.addEventListener('advance-ici-sesion-expirada', evento);
  await expect(solicitarApi('auth/sesion/')).rejects.toThrow('La sesión venció.');
  expect(tokenSesion()).toBeNull(); expect(evento).toHaveBeenCalledTimes(1);
  window.removeEventListener('advance-ici-sesion-expirada', evento);
});
test('presenta validaciones del servidor y distingue fallos de red', async () => {
  responder(400, { rut: ['Ya existe un expediente con ese RUT.'] });
  await expect(solicitarApi('expedientes/')).rejects.toThrow('rut: Ya existe');
  global.fetch = jest.fn().mockRejectedValue(new TypeError('Failed to fetch'));
  await expect(solicitarApi('expedientes/')).rejects.toThrow('No se pudo conectar');
});
test('no filtra el token a URLs externas y admite respuestas sin contenido', async () => {
  responder(204, undefined); guardarToken('privado', false);
  await expect(solicitarApi('https://ajeno.test/')).rejects.toThrow('Ruta de API no válida');
  expect(fetch).not.toHaveBeenCalled();
  await expect(solicitarApi('auth/salir/', { method: 'POST' })).resolves.toBeUndefined();
});
test('no fija Content-Type en multipart para que el navegador agregue el separador', async () => {
  responder(201, {}); const body = new FormData(); body.append('archivo', new File(['contenido'], 'acta.txt'));
  await solicitarApi('actas/', { method: 'POST', body });
  expect((fetch as jest.Mock).mock.calls[0][1].headers.has('Content-Type')).toBe(false);
});
