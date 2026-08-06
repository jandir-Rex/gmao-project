const request = require('supertest');
const jwt = require('jsonwebtoken');
const app = require('../../src/app');

// Genera un bloque de pruebas estandar de CRUD para un recurso simple.
// Uso: correrCrudGenerico({ nombre, baseUrl, tabla, idColumna, payloadValido, rolRequerido })
function correrCrudGenerico(config) {
  const { nombre, baseUrl, tabla, idColumna, payloadValido, rolRequerido = 'Administrador' } = config;

  describe(`CRUD generico: ${nombre}`, () => {
    let token, idCreado;
    const { testPool } = require('../setup/testDb');

    beforeAll(() => {
      token = jwt.sign({ id_usuario: 1, nombre: 'Tester', rol: rolRequerido }, process.env.JWT_SECRET);
    });

    afterAll(async () => {
      if (idCreado) {
        await testPool.query(`DELETE FROM ${tabla} WHERE ${idColumna} = ?`, [idCreado]);
      }
    });

    test('rechaza sin token', async () => {
      const res = await request(app).get(baseUrl);
      expect(res.status).toBe(401);
    });

    test('lista y devuelve un array', async () => {
      const res = await request(app).get(baseUrl).set('Authorization', `Bearer ${token}`);
      expect(res.status).toBe(200);
      expect(Array.isArray(res.body)).toBe(true);
    });

    test('crea un registro valido', async () => {
      const res = await request(app).post(baseUrl).set('Authorization', `Bearer ${token}`).send(payloadValido);
      expect([200, 201]).toContain(res.status);
      idCreado = res.body[idColumna] ?? res.body.id ?? res.body.insertId;
    });

    test('rechaza crear con payload vacio', async () => {
      const res = await request(app).post(baseUrl).set('Authorization', `Bearer ${token}`).send({});
      expect(res.status).toBe(400);
    });
  });
}

module.exports = { correrCrudGenerico };