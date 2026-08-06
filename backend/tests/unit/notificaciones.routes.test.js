const request = require('supertest');

// Pool completamente falso: cada llamada a .query() devuelve un array vacio,
// simulando "no hay nada pendiente" para simplificar el test de rutas/permisos
jest.mock('../../src/config/db', () => ({
  query: jest.fn().mockResolvedValue([[]]),
  getConnection: jest.fn(),
}));

const app = require('../../src/app');
const jwt = require('jsonwebtoken');

describe('GET /api/notificaciones', () => {
  test('rechaza sin token', async () => {
    const res = await request(app).get('/api/notificaciones');
    expect(res.status).toBe(401);
  });

  test('rechaza rol Tecnico (solo Admin/Almacenero tienen acceso)', async () => {
    const token = jwt.sign({ id_usuario: 1, nombre: 'X', rol: 'Tecnico' }, process.env.JWT_SECRET);
    const res = await request(app).get('/api/notificaciones').set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(403);
  });

  test('permite acceso a Administrador y devuelve un array', async () => {
    const token = jwt.sign({ id_usuario: 1, nombre: 'Admin', rol: 'Administrador' }, process.env.JWT_SECRET);
    const res = await request(app).get('/api/notificaciones').set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
  });
});