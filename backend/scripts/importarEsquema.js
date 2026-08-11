// Importa un dump SQL completo (como gmao.txt) contra la base indicada
// en el archivo .env que se le pase como segundo argumento.
//
// Uso: node scripts/importarEsquema.js "C:\ruta\al\gmao.txt" .env

const path = require('path');
const fs = require('fs');

const rutaArchivoSQL = process.argv[2];
const rutaArchivoEnv = process.argv[3] || '.env';

if (!rutaArchivoSQL) {
  console.error('Uso: node scripts/importarEsquema.js "C:\\ruta\\al\\gmao.txt" .env.seed');
  process.exit(1);
}

// Carga explicita del .env indicado, sin depender de -r dotenv/config
require('dotenv').config({ path: path.join(__dirname, '..', rutaArchivoEnv) });

const mysql = require('mysql2/promise');

async function importar() {
  if (!fs.existsSync(rutaArchivoSQL)) {
    console.error(`No se encontró el archivo SQL: ${rutaArchivoSQL}`);
    process.exit(1);
  }

  console.log(`Usando variables de: ${rutaArchivoEnv}`);
  console.log(`DB_HOST = ${process.env.DB_HOST}`); // para confirmar que SI cargo Aiven y no localhost

  if (!process.env.DB_HOST || process.env.DB_HOST === 'localhost') {
    console.error('❌ DB_HOST no apunta a Aiven. Revisa que el archivo .env indicado exista y tenga los datos correctos.');
    process.exit(1);
  }

  const sql = fs.readFileSync(rutaArchivoSQL, 'utf8');
  console.log(`Leyendo ${rutaArchivoSQL} (${(sql.length / 1024).toFixed(1)} KB)...`);

  const connection = await mysql.createConnection({
    host: process.env.DB_HOST,
    port: process.env.DB_PORT,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    ssl: { ca: fs.readFileSync(path.join(__dirname, '..', 'certs', 'aiven-ca.pem')) },
    multipleStatements: true,
  });

  console.log('Conectado. Desactivando temporalmente la validación de primary key...');
  await connection.query('SET SESSION sql_require_primary_key = 0;');

  console.log('Ejecutando el script SQL completo (puede tardar unos segundos)...');
  await connection.query(sql);
  console.log('✅ Importación completada correctamente.');

  await connection.end();
}

importar().catch((err) => {
  console.error('❌ Error al importar:', err.message);
  process.exit(1);
});