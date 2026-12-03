import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from '../../src/App';
import { useAuth, type UsuarioSesion } from '../../src/context/AuthContext';
import { obtenerExpediente } from '../../src/services/expedientes';
import type { Expediente } from '../../src/types/expediente';

jest.mock('../../src/context/AuthContext', () => ({ useAuth: jest.fn() }));
jest.mock('../../src/services/expedientes', () => ({
  obtenerExpediente: jest.fn(), listarAuditoriaExpediente: jest.fn().mockResolvedValue([]),
}));
jest.mock('../../src/services/sistema', () => ({
  obtenerEstadoSistema: jest.fn().mockResolvedValue({ mantenimiento: false, mensaje: '' }),
  registrarConsultaExpediente: jest.fn().mockResolvedValue(undefined),
}));
jest.mock('../../src/pages/PanelPage', () => ({
  PanelPage: ({ alAbrir }: { alAbrir: (id: string) => void }) => <button onClick={() => alAbrir('7')}>Abrir ficha anterior</button>,
}));

const ficha: Expediente = { id: '7', nombre: 'Camila Rojas', rut: '12.345.678-5', anioEgreso: 2026,
  semestreEgreso: 1, fechaExamen: '2026-11-01', notaExamen: 6.3, profesorGuia: 'Ana Soto',
  informante1: 'Luis Perez', informante2: 'Maria Rojas', informanteAdicional: '', colegiatura: 'sin-informar',
  fechaCreacion: '2026-11-01', acta: null, historialColegiatura: [] };

function sesion(usuario: UsuarioSesion | null) {
  jest.mocked(useAuth).mockReturnValue({ usuario, cargando: false, errorPermiso: '',
    ingresar: jest.fn(), recuperarClave: jest.fn(), salir: jest.fn() });
}

test('al pasar de administrador a estudiante sin ficha no queda visible el expediente anterior', async () => {
  sesion({ id: '1', email: 'admin@example.test', nombre: 'Administrador', rol: 'administrador' });
  jest.mocked(obtenerExpediente).mockResolvedValue(ficha);
  const vista = render(<App />);
  await userEvent.click(screen.getByRole('button', { name: 'Abrir ficha anterior' }));
  expect(await screen.findByRole('heading', { name: 'Camila Rojas' })).toBeInTheDocument();
  sesion(null);
  vista.rerender(<App />);
  expect(screen.getByRole('button', { name: 'Ingresar al sistema' })).toBeInTheDocument();
  sesion({ id: '2', email: 'nuevo@example.test', nombre: 'Estudiante Nuevo', rol: 'estudiante' });
  vista.rerender(<App />);
  expect(screen.getByRole('heading', { name: 'Expediente pendiente de vinculación' })).toBeInTheDocument();
  expect(screen.queryByText('Camila Rojas')).not.toBeInTheDocument();
  expect(obtenerExpediente).toHaveBeenCalledTimes(1);
});

test('al cambiar la ficha asignada se oculta la anterior y se actualiza el detalle', async () => {
  const estudiante = { id: '2', email: 'alumno@example.test', nombre: 'Estudiante', rol: 'estudiante' as const, expedienteId: '7' };
  sesion(estudiante);
  jest.mocked(obtenerExpediente).mockResolvedValueOnce(ficha);
  const vista = render(<App />);
  expect(await screen.findByRole('heading', { name: 'Camila Rojas' })).toBeInTheDocument();
  let completar!: (expediente: Expediente) => void;
  jest.mocked(obtenerExpediente).mockImplementationOnce(() => new Promise((resolve) => { completar = resolve; }));
  sesion({ ...estudiante, expedienteId: '8' });
  vista.rerender(<App />);
  expect(screen.queryByText('Camila Rojas')).not.toBeInTheDocument();
  await act(async () => completar({ ...ficha, id: '8', nombre: 'Diego Perez', rut: '11.111.111-1' }));
  expect(await screen.findByRole('heading', { name: 'Diego Perez' })).toBeInTheDocument();
  sesion({ ...estudiante, expedienteId: undefined });
  vista.rerender(<App />);
  expect(screen.getByRole('heading', { name: 'Expediente pendiente de vinculación' })).toBeInTheDocument();
  expect(screen.queryByText('Diego Perez')).not.toBeInTheDocument();
});

test('una consulta pendiente de la sesión anterior no aparece en una cuenta nueva', async () => {
  sesion({ id: '2', email: 'alumno@example.test', nombre: 'Estudiante', rol: 'estudiante', expedienteId: '7' });
  let completar!: (expediente: Expediente) => void;
  jest.mocked(obtenerExpediente).mockImplementationOnce(() => new Promise((resolve) => { completar = resolve; }));
  const vista = render(<App />);
  sesion({ id: '3', email: 'nuevo@example.test', nombre: 'Nuevo', rol: 'estudiante' });
  vista.rerender(<App />);
  await act(async () => completar(ficha));
  expect(screen.getByRole('heading', { name: 'Expediente pendiente de vinculación' })).toBeInTheDocument();
  expect(screen.queryByText('Camila Rojas')).not.toBeInTheDocument();
});
