import { obtenerPaginaExpedientes, obtenerExpediente, actualizarExpediente } from '../../src/services/expedientes';

const ficha = { id: 7, nombre: 'Camila Rojas', rut: '12.345.678-5', anio_egreso: 2026, semestre_egreso: 1,
  fecha_examen: '2026-11-01', nota_examen: '6.3', profesor_guia: 'Ana Torres', informante_1: 'Juan Soto',
  informante_2: 'Paula Rojas', informante_adicional: '', colegiatura: 'sin-informar', fecha_colegiatura: null,
  creado_por: 'admin', fecha_creacion: '2026-11-01T12:00:00Z', estudiante: { id: 4 }, acta: { id: 2, nombre_original: 'acta.docx', fecha_carga: '2026-11-01T12:00:00Z' }, historial_colegiatura: [] };
test('traduce la página real de Django y conserva el cursor y los filtros', async () => {
  global.fetch = jest.fn().mockResolvedValue({ ok: true, status: 200, json: async () => ({ count: 21, next: 'https://api.example.test/api/expedientes/?page=2', results: [ficha] }) });
  const pagina = await obtenerPaginaExpedientes('Camila Rojas', 'sin-informar');
  expect(pagina.total).toBe(21); expect(pagina.siguienteCursor).toBe(2);
  expect(pagina.expedientes[0]).toMatchObject({ id: '7', anioEgreso: 2026, notaExamen: 6.3, estudianteUid: '4', acta: { ruta: 'django/2', nombre: 'acta.docx' } });
  const url = new URL((fetch as jest.Mock).mock.calls[0][0]);
  expect(url.searchParams.get('search')).toBe('Camila Rojas'); expect(url.searchParams.get('colegiatura')).toBe('sin-informar');
});
test('solo devuelve null para 404 y propaga errores de permisos', async () => {
  global.fetch = jest.fn().mockResolvedValue({ ok: false, status: 404, json: async () => ({ detail: 'No existe' }) });
  expect(await obtenerExpediente('99')).toBeNull();
  (fetch as jest.Mock).mockResolvedValue({ ok: false, status: 403, json: async () => ({ detail: 'Sin permiso' }) });
  await expect(obtenerExpediente('7')).rejects.toThrow('Sin permiso');
});
test('cambia colegiatura por la acción protegida y recarga el historial del servidor', async () => {
  global.fetch = jest.fn().mockResolvedValueOnce({ ok: true, status: 200, json: async () => ({}) })
    .mockResolvedValueOnce({ ok: true, status: 200, json: async () => ({ ...ficha, colegiatura: 'al-dia' }) });
  const resultado = await actualizarExpediente('7', { colegiatura: 'al-dia' }, 'cliente@no-confiable.test', 'Pago verificado');
  expect((fetch as jest.Mock).mock.calls[0][0]).toContain('expedientes/7/colegiatura/');
  expect(JSON.parse((fetch as jest.Mock).mock.calls[0][1].body)).toEqual({ estado_nuevo: 'al-dia', observacion: 'Pago verificado' });
  expect(resultado.colegiatura).toBe('al-dia');
});
