import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AuthProvider, useAuth } from '../../src/context/AuthContext';
import { CuentasPage } from '../../src/pages/CuentasPage';

jest.mock('../../src/pages/ImportarCuentasPage', () => ({ ImportarCuentasPage: () => null }));

function Pantalla() {
  const { usuario, cargando } = useAuth();
  return cargando ? <p>Cargando sesión</p> : <><p data-testid="sesion">{usuario?.nombre} — {usuario?.email}</p><CuentasPage /></>;
}

function preparar() {
  let cuenta = { id: 7, email: 'antes@example.test', nombre: 'Ana Rojas', rol: 'administrador', activo: true, expediente: null };
  sessionStorage.setItem('advance-ici-api-token', 'token-prueba');
  global.fetch = jest.fn().mockImplementation(async (url: string, opciones: RequestInit = {}) => {
    if (opciones.method === 'PATCH') cuenta = { ...cuenta, ...JSON.parse(String(opciones.body)) };
    return { ok: true, status: 200, json: async () => url.includes('auth/sesion/')
      ? { ...cuenta, id: '7' }
      : url.includes('expedientes/') ? { count: 0, next: null, results: [] }
      : opciones.method === 'PATCH' ? cuenta : { count: 1, next: null, results: [cuenta] } };
  });
  render(<AuthProvider><Pantalla /></AuthProvider>);
}

test('nombre y correo se editan por separado y la sesión muestra el correo actualizado', async () => {
  preparar();
  const user = userEvent.setup();
  const fila = await screen.findByRole('row', { name: /Nombre de la persona/ });
  const nombre = within(fila).getByLabelText('Nombre de la persona');
  const correo = within(fila).getByLabelText('Correo de acceso');
  await user.clear(nombre); await user.type(nombre, 'Ana Soto');
  await user.clear(correo); await user.type(correo, 'nueva@example.test');
  await user.click(within(fila).getByRole('button', { name: 'Guardar', exact: true }));
  await waitFor(() => expect(screen.getByTestId('sesion')).toHaveTextContent('Ana Soto — nueva@example.test'));
  const llamada = (fetch as jest.Mock).mock.calls.find(([, opciones]) => opciones.method === 'PATCH');
  expect(JSON.parse(llamada[1].body)).toMatchObject({ nombre: 'Ana Soto', email: 'nueva@example.test' });
  expect(screen.getByRole('status')).toHaveTextContent('Para ingresar use nueva@example.test');
});

test('un correo sin dominio no se envía al backend', async () => {
  preparar();
  const user = userEvent.setup();
  const fila = await screen.findByRole('row', { name: /Nombre de la persona/ });
  const correo = within(fila).getByLabelText('Correo de acceso');
  await user.clear(correo); await user.type(correo, 'correo-invalido');
  await user.click(within(fila).getByRole('button', { name: 'Guardar', exact: true }));
  expect(correo).toBeInvalid();
  expect((fetch as jest.Mock).mock.calls.some(([, opciones]) => opciones.method === 'PATCH')).toBe(false);
});
