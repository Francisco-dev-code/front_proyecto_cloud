import { mensajeError } from './http-error';

describe('mensajeError', () => {
  it('prioriza el mensaje del backend', () => {
    expect(mensajeError({ status: 400, error: { message: 'Título obligatorio' } }, 'x')).toBe('Título obligatorio');
  });

  it('explica 401 y 403 del API Manager', () => {
    expect(mensajeError({ status: 401, error: null }, 'x')).toContain('iniciar sesión');
    expect(mensajeError({ status: 403, error: null }, 'x')).toContain('rol');
  });

  it('usa el texto por defecto en otros casos', () => {
    expect(mensajeError({ status: 500, error: null }, 'Falló')).toBe('Falló');
  });
});
