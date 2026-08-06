const request = require('supertest');
const app = require('../../src/app');
const { testPool } = require('../setup/testDb');

jest.mock('../../src/config/db', () => require('../setup/testDb').testPool);

describe('Planificaciones - crear, aprobar, listar', () => {
  let idAmbiente, idMaquina, idTecnico, idChequeo, tokenTecnico, tokenAdmin;

  beforeAll(async () => {
    const [amb] = await testPool.query(`INSERT INTO ambientes (nombre) VALUES ('Planta Planificacion Test')`);
    idAmbiente = amb.insertId;

    await testPool.query(
      `INSERT INTO maquinas (id_maquina, id_ambiente, nombre, estado) VALUES ('PLAN-01', ?, 'Maquina Planificacion', 'Operativo')`,
      [idAmbiente]
    );
    idMaquina = 'PLAN-01';

    const [tec] = await testPool.query(
      `INSERT INTO usuarios (nombre, correo, password, rol) VALUES ('Tecnico Planif', 'tec_plan@test.com', 'x', 'Tecnico')`
    );
    idTecnico = tec.insertId;

    const [chequeo] = await testPool.query(
      `INSERT INTO chequeos (id_maquina, id_responsable, fecha, estado) VALUES (?, ?, CURDATE(), 'Completado')`,
      [idMaquina, idTecnico]
    );
    idChequeo = chequeo.insertId;

    const jwt = require('jsonwebtoken');
    // crearPlanificacion toma id_tecnico de req.user, no del body:
    // el token del tecnico debe llevar su propio id_usuario
    tokenTecnico = jwt.sign({ id_usuario: idTecnico, nombre: 'Tecnico Planif', rol: 'Tecnico' }, process.env.JWT_SECRET);
    tokenAdmin = jwt.sign({ id_usuario: 9999, nombre: 'Admin Planif', rol: 'Administrador' }, process.env.JWT_SECRET);
  });

  afterAll(async () => {
    await testPool.query(
      `DELETE pr, pa, pp FROM planificacion_repuestos pr
       LEFT JOIN planificaciones pl ON pl.id_planificacion = pr.id_planificacion
       LEFT JOIN planificacion_actividades pa ON pa.id_planificacion = pl.id_planificacion
       LEFT JOIN planificacion_personal pp ON pp.id_planificacion = pl.id_planificacion
       WHERE pl.id_chequeo_origen = ?`,
      [idChequeo]
    ).catch(() => {}); // best-effort, algunas de estas tablas pueden ya estar vacias
    await testPool.query('DELETE FROM planificacion_actividades WHERE id_planificacion IN (SELECT id_planificacion FROM planificaciones WHERE id_chequeo_origen = ?)', [idChequeo]);
    await testPool.query('DELETE FROM planificacion_repuestos WHERE id_planificacion IN (SELECT id_planificacion FROM planificaciones WHERE id_chequeo_origen = ?)', [idChequeo]);
    await testPool.query('DELETE FROM planificacion_personal WHERE id_planificacion IN (SELECT id_planificacion FROM planificaciones WHERE id_chequeo_origen = ?)', [idChequeo]);
    await testPool.query('DELETE FROM planificaciones WHERE id_chequeo_origen = ?', [idChequeo]);
    await testPool.query('DELETE FROM chequeos WHERE id_chequeo = ?', [idChequeo]);
    await testPool.query('DELETE FROM usuarios WHERE id_usuario = ?', [idTecnico]);
    await testPool.query('DELETE FROM maquinas WHERE id_maquina = ?', [idMaquina]);
    await testPool.query('DELETE FROM ambientes WHERE id_ambiente = ?', [idAmbiente]);
    await testPool.end();
  });

  let idPlanificacionCreada;

  test('POST /api/planificaciones crea una planificacion con actividades y calcula totales', async () => {
    const res = await request(app)
      .post('/api/planificaciones')
      .set('Authorization', `Bearer ${tokenTecnico}`)
      .send({
        id_chequeo_origen: idChequeo,
        id_maquina: idMaquina,
        nombre_trabajo: 'Cambio de rodamiento',
        codigo: 'RC-001',
        actividades: [{ orden: 1, actividad: 'Desmontar tapa', hh: 1, tiempo_min: 30 }],
        repuestos: [{ id_repuesto: null, descripcion: 'Rodamiento 6205', cantidad: 1, costo: 45 }],
        personal: [{ rol: 'Mecanico', tarifa_hora: 20, horas: 2, costo: 40 }],
      });

    expect(res.status).toBe(201);
    expect(res.body.id_planificacion).toBeDefined();
    idPlanificacionCreada = res.body.id_planificacion;

    const [[fila]] = await testPool.query(
      'SELECT hh_total, costo_total, estado FROM planificaciones WHERE id_planificacion = ?',
      [idPlanificacionCreada]
    );
    expect(Number(fila.hh_total)).toBe(1);
    expect(Number(fila.costo_total)).toBe(85); // 45 + 40
    expect(fila.estado).toBe('Pendiente');
  });

  test('POST /api/planificaciones rechaza sin actividades', async () => {
    const res = await request(app)
      .post('/api/planificaciones')
      .set('Authorization', `Bearer ${tokenTecnico}`)
      .send({
        id_chequeo_origen: idChequeo,
        id_maquina: idMaquina,
        nombre_trabajo: 'Sin actividades',
        actividades: [],
      });

    expect(res.status).toBe(400);
  });

  test('GET /api/planificaciones/:id trae la planificacion con su detalle completo', async () => {
    const res = await request(app)
      .get(`/api/planificaciones/${idPlanificacionCreada}`)
      .set('Authorization', `Bearer ${tokenAdmin}`);

    expect(res.status).toBe(200);
    expect(res.body.nombre_trabajo).toBe('Cambio de rodamiento');
    expect(res.body.actividades.length).toBe(1);
    expect(res.body.repuestos.length).toBe(1);
    expect(res.body.personal.length).toBe(1);
  });

  test('GET /api/planificaciones?estado=Pendiente filtra correctamente', async () => {
    const res = await request(app)
      .get('/api/planificaciones?estado=Pendiente')
      .set('Authorization', `Bearer ${tokenAdmin}`);

    expect(res.status).toBe(200);
    expect(res.body.some((p) => p.id_planificacion === idPlanificacionCreada)).toBe(true);
  });

  test('PUT /api/planificaciones/:id/estado aprueba la planificacion', async () => {
    const res = await request(app)
      .put(`/api/planificaciones/${idPlanificacionCreada}/estado`)
      .set('Authorization', `Bearer ${tokenAdmin}`)
      .send({ estado: 'Completada' });

    expect(res.status).toBe(200);

    const [[fila]] = await testPool.query('SELECT estado FROM planificaciones WHERE id_planificacion = ?', [idPlanificacionCreada]);
    expect(fila.estado).toBe('Completada');
  });

  test('PUT /api/planificaciones/:id/estado rechaza un estado invalido', async () => {
    const res = await request(app)
      .put(`/api/planificaciones/${idPlanificacionCreada}/estado`)
      .set('Authorization', `Bearer ${tokenAdmin}`)
      .send({ estado: 'Rechazada' });

    expect(res.status).toBe(400);
  });

  test('GET /api/planificaciones/chequeo/:id_chequeo detecta que el chequeo ya tiene planificacion', async () => {
    const res = await request(app)
      .get(`/api/planificaciones/chequeo/${idChequeo}`)
      .set('Authorization', `Bearer ${tokenAdmin}`);

    expect(res.status).toBe(200);
    expect(res.body.id_planificacion).toBe(idPlanificacionCreada);
  });
});