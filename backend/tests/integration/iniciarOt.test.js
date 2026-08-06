const request = require('supertest');
const app = require('../../src/app');
const { testPool, limpiarTablasTransaccionales } = require('../setup/testDb');

jest.mock('../../src/config/db', () => require('../setup/testDb').testPool);

describe('POST /api/ot/:id/iniciar', () => {
  let idMaquina, idTecnico, idAdmin, idAmbiente, token;

  beforeAll(async () => {
    const [amb] = await testPool.query(`INSERT INTO ambientes (nombre) VALUES ('Planta Test 2')`);
    idAmbiente = amb.insertId;

    await testPool.query(
      `INSERT INTO maquinas (id_maquina, id_ambiente, nombre, estado) VALUES ('TEST-02', ?, 'Maquina 2', 'Operativo')`,
      [idAmbiente]
    );
    idMaquina = 'TEST-02';

    const [tec] = await testPool.query(
      `INSERT INTO usuarios (nombre, correo, password, rol) VALUES ('Tecnico Test2', 'tec_test2@test.com', 'x', 'Tecnico')`
    );
    idTecnico = tec.insertId;

    const [adm] = await testPool.query(
      `INSERT INTO usuarios (nombre, correo, password, rol) VALUES ('Admin Test3', 'admin_test3@test.com', 'x', 'Administrador')`
    );
    idAdmin = adm.insertId;

    const jwt = require('jsonwebtoken');
    token = jwt.sign({ id_usuario: idAdmin, nombre: 'Admin Test3', rol: 'Administrador' }, process.env.JWT_SECRET);
  });

  afterEach(async () => {
    await limpiarTablasTransaccionales();
    await testPool.query(`UPDATE maquinas SET estado = 'Operativo' WHERE id_maquina = ?`, [idMaquina]);
  });

  afterAll(async () => {
    await testPool.query('DELETE FROM usuarios WHERE id_usuario IN (?, ?)', [idTecnico, idAdmin]);
    await testPool.query('DELETE FROM maquinas WHERE id_maquina = ?', [idMaquina]);
    await testPool.query('DELETE FROM ambientes WHERE id_ambiente = ?', [idAmbiente]);
    await testPool.end();
  });

  test('pasa la OT a En Proceso y la maquina a En Reparacion', async () => {
    const [ot] = await testPool.query(
      `INSERT INTO ot (id_maquina, id_tecnico, id_admin, descripcion_tarea, fecha_programada, estado)
       VALUES (?, ?, ?, 'Tarea', CURDATE(), 'Pendiente')`,
      [idMaquina, idTecnico, idAdmin]
    );

    const res = await request(app)
      .post(`/api/ot/${ot.insertId}/iniciar`)
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);

    const [[otActualizada]] = await testPool.query('SELECT estado, fecha_inicio FROM ot WHERE nro_ot = ?', [ot.insertId]);
    expect(otActualizada.estado).toBe('En Proceso');
    expect(otActualizada.fecha_inicio).not.toBeNull();

    const [[maquina]] = await testPool.query('SELECT estado FROM maquinas WHERE id_maquina = ?', [idMaquina]);
    expect(maquina.estado).toBe('En Reparacion');
  });

  test('rechaza con 409 si la OT ya no esta Pendiente', async () => {
    const [ot] = await testPool.query(
      `INSERT INTO ot (id_maquina, id_tecnico, id_admin, descripcion_tarea, fecha_programada, estado)
       VALUES (?, ?, ?, 'Tarea', CURDATE(), 'En Proceso')`,
      [idMaquina, idTecnico, idAdmin]
    );

    const res = await request(app)
      .post(`/api/ot/${ot.insertId}/iniciar`)
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(409);
  });
});