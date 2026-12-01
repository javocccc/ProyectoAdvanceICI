import { blobActa, subirActa, validarActa } from '../../src/services/actas';
import { recuperarClave } from '../../src/services/recuperacionClave';

test.each(['acta.pdf', 'acta.docx', 'acta.xlsx', 'sin-extension'])('permite %s y rechaza archivos vacíos', async (nombre) => {
  expect(await validarActa(new File(['contenido'], nombre))).toBeNull();
  expect(await validarActa(new File([], nombre))).toContain('vacío');
});
test('subir reemplaza la misma acta en Django y conserva el nombre', async () => {
  global.fetch = jest.fn()
    .mockResolvedValueOnce({ ok: true, status: 200, json: async () => ({ id: 7, acta: { id: 3, nombre_original: 'antes.txt', fecha_carga: '' }, historial_colegiatura: [] }) })
    .mockResolvedValueOnce({ ok: true, status: 200, json: async () => ({ id: 3, nombre_original: 'nueva.docx', fecha_carga: '2026-11-01' }) });
  const progreso = jest.fn();
  const acta = await subirActa('7', new File(['nuevo'], 'nueva.docx'), progreso);
  expect((fetch as jest.Mock).mock.calls[1][0]).toContain('actas/3/');
  expect((fetch as jest.Mock).mock.calls[1][1].method).toBe('PATCH');
  expect(acta).toMatchObject({ nombre: 'nueva.docx', ruta: 'django/3' });
  expect(progreso).toHaveBeenLastCalledWith(100);
});
test('descarga bytes mediante el endpoint protegido', async () => {
  const blob = new Blob(['acta']);
  global.fetch = jest.fn().mockResolvedValue({ ok: true, status: 200, blob: async () => blob });
  expect(await blobActa({ ruta: 'django/3', nombre: 'acta.txt', fechaCarga: '' })).toBe(blob);
  expect((fetch as jest.Mock).mock.calls[0][0]).toContain('actas/3/descargar/');
});
test('recuperación valida correo y solicita instrucciones al backend', async () => {
  global.fetch = jest.fn().mockResolvedValue({ ok: true, status: 200, json: async () => ({ detalle: 'Si existe, recibirá instrucciones.' }) });
  await expect(recuperarClave('sin-correo')).rejects.toThrow('válido');
  expect(fetch).not.toHaveBeenCalled();
  await recuperarClave('  persona@example.test  ');
  expect(JSON.parse((fetch as jest.Mock).mock.calls[0][1].body)).toEqual({ email: 'persona@example.test' });
});
