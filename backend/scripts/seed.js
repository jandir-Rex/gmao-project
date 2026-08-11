// Script de seed: crea las cuentas por defecto de Administrador y
// Almacenero si todavia no existen. Es idempotente: correrlo varias
// veces no duplica ni sobreescribe nada, solo rellena lo que falte.
//
// Uso: node scripts/seed.js
// (o npm run seed, si agregas el script al package.json)

require('dotenv').config();
const bcrypt = require('bcrypt');
const pool = require('../src/config/db');

const USUARIOS_POR_DEFECTO = [
  {
    nombre: 'Administrador General',
    correo: 'admin@gmao.com',
    password: process.env.SEED_ADMIN_PASSWORD || 'Admin2026!',
    rol: 'Administrador',
  },
  {
    nombre: 'Almacenero General',
    correo: 'almacenero@gmao.com',
    password: process.env.SEED_ALMACENERO_PASSWORD || 'Almacen2026!',
    rol: 'Almacenero',
  },
];

async function seed() {
  console.log('Verificando usuarios por defecto...\n');

  for (const u of USUARIOS_POR_DEFECTO) {
    const [existentes] = await pool.query('SELECT id_usuario FROM usuarios WHERE correo = ?', [u.correo]);

    if (existentes.length > 0) {
      console.log(`⏭  Ya existe: ${u.correo} (${u.rol}) — se deja como está, no se toca su contraseña.`);
      continue;
    }

    const hash = await bcrypt.hash(u.password, 10);
    await pool.query(
      `INSERT INTO usuarios (nombre, correo, password, rol, activo) VALUES (?, ?, ?, ?, 1)`,
      [u.nombre, u.correo, hash, u.rol]
    );
    console.log(`✅ Creado: ${u.correo} (${u.rol}) — contraseña inicial: ${u.password}`);
  }

  console.log('\n⚠️  Cambia estas contraseñas desde el panel de Usuarios apenas inicies sesión por primera vez.');
  await pool.end();
}

seed().catch((err) => {
  console.error('Error al correr el seed:', err);
  process.exit(1);
});