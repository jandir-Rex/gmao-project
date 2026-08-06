// Fuerza que dotenv cargue .env.test en vez de .env cuando se corren tests
process.env.DB_NAME = 'gmao_test';

const mysql = require('mysql2/promise');

const testPool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  port: process.env.DB_PORT || 3306,
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: 'gmao_test',
  waitForConnections: true,
  connectionLimit: 5,
});

// Limpia tablas transaccionales entre tests para que cada test arranque limpio,
// sin tener que recrear la base completa cada vez (mucho mas rapido)
async function limpiarTablasTransaccionales() {
  await testPool.query('SET FOREIGN_KEY_CHECKS = 0');
  const tablas = ['ot_repuestos', 'ot_operaciones', 'ot_personal', 'ot', 'movimientos_almacen', 'notificaciones'];
  for (const t of tablas) {
    await testPool.query(`DELETE FROM ${t}`);
  }
  await testPool.query('SET FOREIGN_KEY_CHECKS = 1');
}

module.exports = { testPool, limpiarTablasTransaccionales };