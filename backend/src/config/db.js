const mysql = require('mysql2/promise');
const fs = require('fs');
const path = require('path');
require('dotenv').config();

const pool = mysql.createPool({
  host: process.env.DB_HOST,
  port: process.env.DB_PORT,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  waitForConnections: true,
  connectionLimit: 5, // ajustado al limite del plan gratis de Aiven
  ssl: {
    ca: fs.readFileSync(path.join(__dirname, '..', '..', 'certs', 'aiven-ca.pem')),
  },
});

module.exports = pool;