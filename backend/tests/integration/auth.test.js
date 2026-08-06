const request = require('supertest');
const bcrypt = require('bcrypt');
const app = require('../../src/app');
const { testPool } = require('../setup/testDb');

jest.mock('../../src/config/db', () => require('../setup/testDb').testPool);

describe('POST /api/auth/login', () => {
  let idUsuario;
  const passwordPlano = 'clave123456';

  beforeAll(async () => {
    const hash = await bcrypt.hash(passwordPlano, 10);
    const [result] = await testPool.query(
      `INSERT INTO usuarios (nombre, correo, password, rol, activo)
       VALUES ('Usuario Login Test', 'login_test@test.com', ?, 'Administrador', 1)`,
      [hash]
    );
    idUsuario = result.insertId;
  });

  afterAll(async () => {
    await testPool.query('DELETE FROM usuarios WHERE id_usuario = ?', [idUsuario]);
    await testPool.end();
  });

  test('devuelve token y datos del usuario con credenciales correctas', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ correo: 'login_test@test.com', password: passwordPlano });

    expect(res.status).toBe(200);
    expect(res.body.token).toBeDefined();
    expect(res.body.usuario.rol).toBe('Administrador');
    expect(res.body.usuario.nombre).toBe('Usuario Login Test');
    // Nunca debe devolver el hash de la contrasena
    expect(res.body.usuario.password).toBeUndefined();
  });

  test('rechaza con 401 si la contrasena es incorrecta', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ correo: 'login_test@test.com', password: 'contrasena_mala' });

    expect(res.status).toBe(401);
    expect(res.body.token).toBeUndefined();
  });

  test('rechaza con 401 si el correo no existe', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ correo: 'no_existe@test.com', password: passwordPlano });

    expect(res.status).toBe(401);
  });

  test('rechaza con 400 si falta el correo o la contrasena', async () => {
    const res = await request(app).post('/api/auth/login').send({ correo: 'login_test@test.com' });
    expect(res.status).toBe(400);
  });

  test('rechaza usuarios inactivos aunque la contrasena sea correcta', async () => {
    await testPool.query('UPDATE usuarios SET activo = 0 WHERE id_usuario = ?', [idUsuario]);

    const res = await request(app)
      .post('/api/auth/login')
      .send({ correo: 'login_test@test.com', password: passwordPlano });

    expect(res.status).toBe(401);

    // Revierte para no afectar otros tests que corran despues
    await testPool.query('UPDATE usuarios SET activo = 1 WHERE id_usuario = ?', [idUsuario]);
  });
});