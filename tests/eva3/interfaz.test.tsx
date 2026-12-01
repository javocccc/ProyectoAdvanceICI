import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AuthProvider, useAuth } from '../../src/context/AuthContext';
import { LoginPage } from '../../src/pages/LoginPage';
import { ExpedientesPage } from '../../src/pages/ExpedientesPage';

function EspacioPrueba() {
  const { usuario, cargando } = useAuth();
  if (cargando) return <p>Cargando sesión</p>;
  return usuario ? <ListaPrueba /> : <LoginPage />;
}
function ListaPrueba() { return <ExpedientesPage busquedaInicial="" alAbrir={jest.fn()} alEditar={jest.fn()} alNuevo={jest.fn()} puedeEditar={false} />; }
function iniciar() { return render(<AuthProvider><EspacioPrueba /></AuthProvider>); }

test('login con useContext y listado muestran datos que entrega Django', async () => {
  global.fetch = jest.fn().mockImplementation(async (url: string) => ({
    ok: true, status: 200, json: async () => url.includes('auth/ingresar/')
      ? { token: 'token-prueba', usuario: { id: '1', email: 'admin@example.test', nombre: 'Administrador', rol: 'administrador' } }
      : { count: 1, next: null, results: [{ id: 1, nombre: 'Camila desde Django', rut: '12.345.678-5', anio_egreso: 2026, semestre_egreso: 1,
        fecha_examen: '2026-11-01', nota_examen: '6.5', colegiatura: 'sin-informar', fecha_creacion: '2026-11-01', acta: null, historial_colegiatura: [] }] },
  }));
  iniciar(); const user = userEvent.setup();
  await user.type(screen.getByLabelText('Correo electrónico'), 'admin@example.test');
  await user.type(screen.getByLabelText('Contraseña'), 'SoloParaPruebas!');
  await user.click(screen.getByRole('button', { name: /Ingresar al sistema/i }));
  expect(await screen.findByText('Camila desde Django')).toBeInTheDocument();
  expect(sessionStorage.getItem('advance-ici-api-token')).toBe('token-prueba');
  expect(JSON.stringify({ ...sessionStorage })).not.toContain('SoloParaPruebas!');
});
test('login rechazado muestra el error y permite volver a intentarlo', async () => {
  global.fetch = jest.fn().mockResolvedValue({ ok: false, status: 401, json: async () => ({ detail: 'Correo o contraseña incorrectos.' }) });
  iniciar(); const user = userEvent.setup();
  await user.type(screen.getByLabelText('Correo electrónico'), 'admin@example.test');
  await user.type(screen.getByLabelText('Contraseña'), 'incorrecta');
  await user.click(screen.getByRole('button', { name: /Ingresar al sistema/i }));
  expect(await screen.findByRole('alert')).toHaveTextContent('Correo o contraseña incorrectos');
  expect(screen.getByRole('button', { name: /Ingresar al sistema/i })).toBeEnabled();
});
test('un fallo de red en el listado se informa y se puede reintentar', async () => {
  global.fetch = jest.fn().mockRejectedValue(new TypeError('Sin red'));
  render(<ListaPrueba />);
  expect(await screen.findByRole('alert')).toHaveTextContent(/No se pudo conectar/);
  expect(screen.getByRole('button', { name: /Reintentar/i })).toBeInTheDocument();
});
test('restaurar sesión consulta el rol al servidor y cierra acceso con token vencido', async () => {
  sessionStorage.setItem('advance-ici-api-token', 'vencido');
  global.fetch = jest.fn().mockResolvedValue({ ok: false, status: 401, json: async () => ({ detail: 'La sesión venció.' }) });
  iniciar();
  await waitFor(() => expect(screen.getByLabelText('Correo electrónico')).toBeInTheDocument());
  expect(sessionStorage.getItem('advance-ici-api-token')).toBeNull();
  expect(fetch).toHaveBeenCalledTimes(1);
});
