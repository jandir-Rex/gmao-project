const request = require('supertest');
const app = require('../../src/app');
const { testPool } = require('../setup/testDb');

jest.mock('../../src/config/db', () => require('../setup/testDb').testPool);

describe('Chequeos - asignar, listar, detalle, completar', () => {
  let idAmbiente, idMaquina, idTecnico, idAdmin, idItem, idResultadoConforme, idPlantilla, token;

  beforeAll(async () => {
    const [amb] = await testPool.query(`INSERT INTO ambientes (nombre) VALUES ('Planta Chequeos Test')`);
    idAmbiente = amb.insertId;

    await testPool.query(
      `INSERT INTO maquinas (id_maquina, id_ambiente, nombre, estado) VALUES ('CHK-01', ?, 'Maquina Chequeo', 'Operativo')`,
      [idAmbiente]
    );
    idMaquina = 'CHK-01';

    const [tec] = await testPool.query(
      `INSERT INTO usuarios (nombre, correo, password, rol) VALUES ('Tecnico Chequeo', 'tec_chk@test.com', 'x', 'Tecnico')`
    );
    idTecnico = tec.insertId;

    const [adm] = await testPool.query(
      `INSERT INTO usuarios (nombre, correo, password, rol) VALUES ('Admin Chequeo', 'admin_chk@test.com', 'x', 'Administrador')`
    );
    idAdmin = adm.insertId;

    const [item] = await testPool.query(
      `INSERT INTO checklist_items (id_maquina, componente, item, orden, activo) VALUES (?, 'Motor', 'Nivel de aceite', 1, 1)`,
      [idMaquina]
    );
    idItem = item.insertId;

    const [resultado] = await testPool.query(
      `INSERT INTO tipos_resultado_checklist (nombre) VALUES ('Conforme Chequeo Test')`
    );
    idResultadoConforme = resultado.insertId;

    const [plantilla] = await testPool.query(
      `INSERT INTO checklist_plantillas (nombre, id_maquina, activo) VALUES ('Plantilla Test', ?, 1)`,
      [idMaquina]
    );
    idPlantilla = plantilla.insertId;

    await testPool.query(
      `INSERT INTO checklist_plantilla_items (id_plantilla, id_item) VALUES (?, ?)`,
      [idPlantilla, idItem]
    );

    const jwt = require('jsonwebtoken');
    token = jwt.sign({ id_usuario: idAdmin, nombre: 'Admin Chequeo', rol: 'Administrador' }, process.env.JWT_SECRET);
  });

  afterAll(async () => {
    await testPool.query('DELETE FROM chequeo_detalle WHERE id_item = ?', [idItem]);
    await testPool.query('DELETE FROM chequeos WHERE id_maquina = ?', [idMaquina]);
    await testPool.query('DELETE FROM checklist_plantilla_items WHERE id_plantilla = ?', [idPlantilla]);
    await testPool.query('DELETE FROM checklist_plantillas WHERE id_plantilla = ?', [idPlantilla]);
    await testPool.query('DELETE FROM checklist_items WHERE id_item = ?', [idItem]);
    await testPool.query('DELETE FROM tipos_resultado_checklist WHERE id_resultado = ?', [idResultadoConforme]);
    await testPool.query('DELETE FROM usuarios WHERE id_usuario IN (?, ?)', [idTecnico, idAdmin]);
    await testPool.query('DELETE FROM maquinas WHERE id_maquina = ?', [idMaquina]);
    await testPool.query('DELETE FROM ambientes WHERE id_ambiente = ?', [idAmbiente]);
    await testPool.end();
  });

  let idChequeoCreado;

  test('POST /api/chequeos crea una hoja de chequeo asignada', async () => {
    const res = await request(app)
      .post('/api/chequeos')
      .set('Authorization', `Bearer ${token}`)
      .send({
        id_maquina: idMaquina,
        id_plantilla: idPlantilla,
        id_responsable: idTecnico,
        frecuencia: 'Mensual',
        fecha: new Date().toISOString().slice(0, 10),
      });

    expect(res.status).toBe(201);
    expect(res.body.id_chequeo).toBeDefined();
    idChequeoCreado = res.body.id_chequeo;
  });

  test('POST /api/chequeos rechaza sin id_plantilla', async () => {
    const res = await request(app)
      .post('/api/chequeos')
      .set('Authorization', `Bearer ${token}`)
      .send({ id_maquina: idMaquina, id_responsable: idTecnico, fecha: '2026-08-05' });

    expect(res.status).toBe(400);
  });

  test('GET /api/chequeos/maquina/:id_maquina lista las hojas asignadas', async () => {
    const res = await request(app)
      .get(`/api/chequeos/maquina/${idMaquina}`)
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body.some((c) => c.id_chequeo === idChequeoCreado)).toBe(true);
  });

  test('GET /api/chequeos/:id/detalle trae el chequeo, sus items y tipos de resultado', async () => {
    const res = await request(app)
      .get(`/api/chequeos/${idChequeoCreado}/detalle`)
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.chequeo.id_chequeo).toBe(idChequeoCreado);
    expect(res.body.items.some((i) => i.id_item === idItem)).toBe(true);
    expect(res.body.tipos_resultado.length).toBeGreaterThan(0);
  });

  test('POST /api/chequeos/:id/completar marca el chequeo como Completado', async () => {
    const res = await request(app)
      .post(`/api/chequeos/${idChequeoCreado}/completar`)
      .set('Authorization', `Bearer ${token}`)
      .send({
        resultados: [{ id_item: idItem, id_resultado: idResultadoConforme, comentario: null }],
        comentarios_adicionales: 'Todo en orden',
      });

    expect(res.status).toBe(200);

    const [[chequeo]] = await testPool.query('SELECT estado FROM chequeos WHERE id_chequeo = ?', [idChequeoCreado]);
    expect(chequeo.estado).toBe('Completado');
  });

  test('POST /api/chequeos/:id/completar rechaza sin resultados', async () => {
    const res = await request(app)
      .post(`/api/chequeos/${idChequeoCreado}/completar`)
      .set('Authorization', `Bearer ${token}`)
      .send({ resultados: [] });

    expect(res.status).toBe(400);
  });
});