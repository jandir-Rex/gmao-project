const request = require('supertest');
const app = require('../../src/app');
const { testPool, limpiarTablasTransaccionales } = require('../setup/testDb');

jest.mock('../../src/config/db', () => require('../setup/testDb').testPool);

describe('Almacen - entrada/salida/bajo-stock', () => {
  let idRepuestoNormal, idHerramienta, idAdmin, token;

  beforeAll(async () => {
    const [adm] = await testPool.query(
      `INSERT INTO usuarios (nombre, correo, password, rol) VALUES ('Admin Almacen Test', 'admin_almacen@test.com', 'x', 'Administrador')`
    );
    idAdmin = adm.insertId;

    const jwt = require('jsonwebtoken');
    token = jwt.sign({ id_usuario: idAdmin, nombre: 'Admin Almacen Test', rol: 'Administrador' }, process.env.JWT_SECRET);
  });

  beforeEach(async () => {
    const [rep] = await testPool.query(
      `INSERT INTO almacen (descripcion, unidad_medida, stock_actual, stock_minimo, es_herramienta)
       VALUES ('Repuesto Almacen Test', 'Unidades', 20, 5, 0)`
    );
    idRepuestoNormal = rep.insertId;

    const [herr] = await testPool.query(
      `INSERT INTO almacen (descripcion, unidad_medida, stock_actual, stock_minimo, es_herramienta)
       VALUES ('Herramienta Almacen Test', 'Unidades', 1, 1, 1)`
    );
    idHerramienta = herr.insertId;
  });

  afterEach(async () => {
    await limpiarTablasTransaccionales();
    await testPool.query('DELETE FROM almacen WHERE id_repuesto IN (?, ?)', [idRepuestoNormal, idHerramienta]);
  });

  afterAll(async () => {
    await testPool.query('DELETE FROM usuarios WHERE id_usuario = ?', [idAdmin]);
    await testPool.end();
  });

  describe('POST /api/almacen/:id/entrada', () => {
    test('suma al stock y registra el movimiento', async () => {
      const res = await request(app)
        .post(`/api/almacen/${idRepuestoNormal}/entrada`)
        .set('Authorization', `Bearer ${token}`)
        .send({ cantidad: 5, id_usuario: idAdmin, motivo: 'Compra' });

      expect(res.status).toBe(200);

      const [[repuesto]] = await testPool.query('SELECT stock_actual FROM almacen WHERE id_repuesto = ?', [idRepuestoNormal]);
      expect(repuesto.stock_actual).toBe(25); // 20 + 5

      const [movimientos] = await testPool.query(
        `SELECT * FROM movimientos_almacen WHERE id_repuesto = ? AND tipo_movimiento = 'Entrada'`,
        [idRepuestoNormal]
      );
      expect(movimientos.length).toBe(1);
      expect(movimientos[0].cantidad).toBe(5);
    });

    test('rechaza con 400 si la cantidad es 0 o negativa', async () => {
      const res = await request(app)
        .post(`/api/almacen/${idRepuestoNormal}/entrada`)
        .set('Authorization', `Bearer ${token}`)
        .send({ cantidad: 0, id_usuario: idAdmin });

      expect(res.status).toBe(400);
    });

    test('rechaza con 404 si el repuesto no existe', async () => {
      const res = await request(app)
        .post(`/api/almacen/999999/entrada`)
        .set('Authorization', `Bearer ${token}`)
        .send({ cantidad: 5, id_usuario: idAdmin });

      expect(res.status).toBe(404);
    });
  });

  describe('POST /api/almacen/:id/salida', () => {
    test('resta del stock cuando hay suficiente', async () => {
      const res = await request(app)
        .post(`/api/almacen/${idRepuestoNormal}/salida`)
        .set('Authorization', `Bearer ${token}`)
        .send({ cantidad: 8, id_usuario: idAdmin, motivo: 'Uso en OT' });

      expect(res.status).toBe(200);

      const [[repuesto]] = await testPool.query('SELECT stock_actual FROM almacen WHERE id_repuesto = ?', [idRepuestoNormal]);
      expect(repuesto.stock_actual).toBe(12); // 20 - 8
    });

    test('rechaza con 400 si la salida deja el stock negativo (protege integridad)', async () => {
      const res = await request(app)
        .post(`/api/almacen/${idRepuestoNormal}/salida`)
        .set('Authorization', `Bearer ${token}`)
        .send({ cantidad: 999, id_usuario: idAdmin });

      expect(res.status).toBe(400);

      const [[repuesto]] = await testPool.query('SELECT stock_actual FROM almacen WHERE id_repuesto = ?', [idRepuestoNormal]);
      expect(repuesto.stock_actual).toBe(20); // sin cambios
    });
  });

  describe('GET /api/almacen/bajo-stock', () => {
    test('incluye repuestos normales con stock bajo, excluye herramientas', async () => {
      // Baja el stock del repuesto normal por debajo del minimo
      await testPool.query('UPDATE almacen SET stock_actual = 2 WHERE id_repuesto = ?', [idRepuestoNormal]);
      // La herramienta ya tiene stock_actual=1 y stock_minimo=1, tambien calificaria si no se excluyera

      const res = await request(app)
        .get('/api/almacen/bajo-stock')
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(200);
      const idsDevueltos = res.body.map((r) => r.id_repuesto);
      expect(idsDevueltos).toContain(idRepuestoNormal);
      expect(idsDevueltos).not.toContain(idHerramienta);
    });
  });

  describe('POST /api/almacen', () => {
    test('crea un repuesto nuevo', async () => {
      const res = await request(app)
        .post('/api/almacen')
        .set('Authorization', `Bearer ${token}`)
        .send({ descripcion: `Repuesto Creado ${Date.now()}`, unidad_medida: 'Unidades', stock_actual: 10, stock_minimo: 3 });

      expect(res.status).toBe(201);
      expect(res.body.id_repuesto).toBeDefined();

      await testPool.query('DELETE FROM almacen WHERE id_repuesto = ?', [res.body.id_repuesto]);
    });

    test('rechaza sin descripcion', async () => {
      const res = await request(app)
        .post('/api/almacen')
        .set('Authorization', `Bearer ${token}`)
        .send({ unidad_medida: 'Unidades' });

      expect(res.status).toBe(400);
    });
  });
});