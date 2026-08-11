const mysql = require('mysql2/promise');
const fs = require('fs');
const path = require('path');
require('dotenv').config();

// En Render, los Secret Files siempre quedan en /etc/secrets/<nombre>,
// sin subcarpetas. En desarrollo local, el certificado vive en
// backend/certs/aiven-ca.pem. Se busca primero la ruta de Render;
// si no existe, se usa la local.
const rutaCertRender = '/etc/secrets/aiven-ca.pem';
const rutaCertLocal = path.join(__dirname, '..', '..', 'certs', 'aiven-ca.pem');
const rutaCertificado = fs.existsSync(rutaCertRender) ? rutaCertRender : rutaCertLocal;

const pool = mysql.createPool({
  host: process.env.DB_HOST,
  port: process.env.DB_PORT,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  waitForConnections: true,
  connectionLimit: 5, // ajustado al limite del plan gratis de Aiven
  ssl: {
    ca: fs.readFileSync(rutaCertificado),
  },
});

module.exports = pool;