const request = require('supertest');
const app = require('../../src/app');
const { testPool } = require('../setup/testDb');

jest.mock('../../src/config/db', () => require('../setup/testDb').testPool);

describe('Endpoints de solo lectura', () => {
  let token;

  beforeAll(async () => {
    const [adm] = await testPool.query(
      `INSERT INTO usuarios (nombre, correo, password, rol) VALUES ('Admin Lectura Test', 'admin_lectura@test.com', 'x', 'Administrador')`
    );
    const jwt = require('jsonwebtoken');
    token = jwt.sign({ id_usuario: adm.insertId, nombre: 'Admin Lectura Test', rol: 'Administrador' }, process.env.JWT_SECRET);
    global.__idAdminLectura = adm.insertId;
  });

  afterAll(async () => {
    await testPool.query('DELETE FROM usuarios WHERE id_usuario = ?', [global.__idAdminLectura]);
    await testPool.end();
  });

  describe('GET /api/tipos-resultado', () => {
    test('rechaza sin token', async () => {
      const res = await request(app).get('/api/tipos-resultado');
      expect(res.status).toBe(401);
    });

    test('devuelve un array con token valido', async () => {
      const res = await request(app).get('/api/tipos-resultado').set('Authorization', `Bearer ${token}`);
      expect(res.status).toBe(200);
      expect(Array.isArray(res.body)).toBe(true);
    });
  });

  describe('GET /api/historial/:id_maquina', () => {
    let idAmbiente, idMaquina;

    beforeAll(async () => {
      const [amb] = await testPool.query(`INSERT INTO ambientes (nombre) VALUES ('Planta Historial Test')`);
      idAmbiente = amb.insertId;
      await testPool.query(
        `INSERT INTO maquinas (id_maquina, id_ambiente, nombre, estado) VALUES ('HIST-01', ?, 'Maquina Historial', 'Operativo')`,
        [idAmbiente]
      );
      idMaquina = 'HIST-01';
    });

    afterAll(async () => {
      await testPool.query('DELETE FROM maquinas WHERE id_maquina = ?', [idMaquina]);
      await testPool.query('DELETE FROM ambientes WHERE id_ambiente = ?', [idAmbiente]);
    });

    test('devuelve la maquina con historial vacio si no tiene OT completadas', async () => {
      const res = await request(app)
        .get(`/api/historial/${idMaquina}`)
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(200);
      expect(res.body.maquina.id_maquina).toBe(idMaquina);
      expect(Array.isArray(res.body.historial)).toBe(true);
      expect(res.body.historial.length).toBe(0);
    });

    test('rechaza con 404 si la maquina no existe', async () => {
      const res = await request(app)
        .get('/api/historial/NO-EXISTE-999')
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(404);
    });
  });
});