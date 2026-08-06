const request = require('supertest');
const app = require('../../src/app');
const { testPool, limpiarTablasTransaccionales } = require('../setup/testDb');

// Sustituye el pool real de la app por el pool de pruebas durante todo este archivo
jest.mock('../../src/config/db', () => require('../setup/testDb').testPool);

describe('POST /api/ot/:id/completar', () => {
  let idAmbiente, idMaquina, idTecnico, idAdmin, idRepuesto, token;

  beforeAll(async () => {
    // Datos base minimos que la tabla ot necesita por sus FOREIGN KEY
    const [amb] = await testPool.query(`INSERT INTO ambientes (nombre) VALUES ('Planta Test')`);
    idAmbiente = amb.insertId;

    await testPool.query(
      `INSERT INTO maquinas (id_maquina, id_ambiente, nombre, estado) VALUES ('TEST-01', ?, 'Maquina de prueba', 'En Reparacion')`,
      [idAmbiente]
    );
    idMaquina = 'TEST-01';

    const [tec] = await testPool.query(
      `INSERT INTO usuarios (nombre, correo, password, rol) VALUES ('Tecnico Test', 'tec_test@test.com', 'x', 'Tecnico')`
    );
    idTecnico = tec.insertId;

    const [adm] = await testPool.query(
      `INSERT INTO usuarios (nombre, correo, password, rol) VALUES ('Admin Test2', 'admin_test2@test.com', 'x', 'Administrador')`
    );
    idAdmin = adm.insertId;

    const [rep] = await testPool.query(
      `INSERT INTO almacen (descripcion, unidad_medida, stock_actual, stock_minimo) VALUES ('Repuesto Test', 'Unidades', 10, 5)`
    );
    idRepuesto = rep.insertId;

    // Token falso valido: el middleware solo verifica la firma JWT, no consulta la DB
    const jwt = require('jsonwebtoken');
    token = jwt.sign({ id_usuario: idAdmin, nombre: 'Admin Test2', rol: 'Administrador' }, process.env.JWT_SECRET);
  });

  afterEach(async () => {
    await limpiarTablasTransaccionales();
    // Resetea el stock a un valor conocido, ya que limpiarTablasTransaccionales
    // no toca la tabla almacen y los tests corren en secuencia sobre el mismo repuesto
    await testPool.query('UPDATE almacen SET stock_actual = 10 WHERE id_repuesto = ?', [idRepuesto]);
  });

  afterAll(async () => {
    await testPool.query('DELETE FROM almacen WHERE id_repuesto = ?', [idRepuesto]);
    await testPool.query('DELETE FROM usuarios WHERE id_usuario IN (?, ?)', [idTecnico, idAdmin]);
    await testPool.query('DELETE FROM maquinas WHERE id_maquina = ?', [idMaquina]);
    await testPool.query('DELETE FROM ambientes WHERE id_ambiente = ?', [idAmbiente]);
    await testPool.end();
  });

  async function crearOtEnProceso(cantidadUsada = 3) {
    const [ot] = await testPool.query(
      `INSERT INTO ot (id_maquina, id_tecnico, id_admin, descripcion_tarea, fecha_programada, estado, fecha_inicio)
       VALUES (?, ?, ?, 'Tarea de prueba', CURDATE(), 'En Proceso', NOW())`,
      [idMaquina, idTecnico, idAdmin]
    );
    await testPool.query(
      `INSERT INTO ot_repuestos (nro_ot, id_repuesto, cantidad_usada) VALUES (?, ?, ?)`,
      [ot.insertId, idRepuesto, cantidadUsada]
    );
    return ot.insertId;
  }

  test('descuenta el stock, marca la OT como Completada y libera la maquina', async () => {
    const nroOt = await crearOtEnProceso(3);

    const res = await request(app)
      .post(`/api/ot/${nroOt}/completar`)
      .set('Authorization', `Bearer ${token}`)
      .send({ id_usuario: idTecnico });

    expect(res.status).toBe(200);

    const [[repuestoActualizado]] = await testPool.query(
      'SELECT stock_actual FROM almacen WHERE id_repuesto = ?', [idRepuesto]
    );
    expect(repuestoActualizado.stock_actual).toBe(7); // 10 - 3

    const [[otActualizada]] = await testPool.query('SELECT estado FROM ot WHERE nro_ot = ?', [nroOt]);
    expect(otActualizada.estado).toBe('Completada');

    const [[maquinaActualizada]] = await testPool.query(
      'SELECT estado FROM maquinas WHERE id_maquina = ?', [idMaquina]
    );
    expect(maquinaActualizada.estado).toBe('Operativo');
  });

  test('crea la notificacion de OT completada', async () => {
    const nroOt = await crearOtEnProceso(1);

    await request(app)
      .post(`/api/ot/${nroOt}/completar`)
      .set('Authorization', `Bearer ${token}`)
      .send({ id_usuario: idTecnico });

    const [notifs] = await testPool.query(
      `SELECT * FROM notificaciones WHERE tipo = 'ot_completada' AND referencia_id = ?`,
      [String(nroOt)]
    );
    expect(notifs.length).toBe(1);
    expect(notifs[0].rol_destino).toBe('Administrador');
  });

  test('rechaza completar una OT que no esta En Proceso (protege contra doble completado)', async () => {
    const nroOt = await crearOtEnProceso(2);

    // Primera vez: OK
    await request(app)
      .post(`/api/ot/${nroOt}/completar`)
      .set('Authorization', `Bearer ${token}`)
      .send({ id_usuario: idTecnico });

    // Segunda vez sobre la misma OT ya Completada: debe rechazar, y el stock
    // NO debe descontarse otra vez (este es el bug de "doble descuento" que
    // el informe tecnico del proyecto menciona haber resuelto)
    const segundaRes = await request(app)
      .post(`/api/ot/${nroOt}/completar`)
      .set('Authorization', `Bearer ${token}`)
      .send({ id_usuario: idTecnico });

    expect(segundaRes.status).toBe(409);

    const [[repuestoFinal]] = await testPool.query(
      'SELECT stock_actual FROM almacen WHERE id_repuesto = ?', [idRepuesto]
    );
    expect(repuestoFinal.stock_actual).toBe(8); // 10 - 2, solo se descontó una vez
  });

  test('rechaza con 400 si falta id_usuario', async () => {
    const nroOt = await crearOtEnProceso(1);

    const res = await request(app)
      .post(`/api/ot/${nroOt}/completar`)
      .set('Authorization', `Bearer ${token}`)
      .send({});

    expect(res.status).toBe(400);
  });
});