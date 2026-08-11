require('dotenv').config();
const pool = require('../src/config/db');

async function diagnosticar() {
  console.log('=== Máquinas registradas ===\n');
  const [maquinas] = await pool.query('SELECT id_maquina, nombre FROM maquinas ORDER BY id_maquina');

  for (const m of maquinas) {
    const [items] = await pool.query('SELECT COUNT(*) AS total FROM checklist_items WHERE id_maquina = ?', [m.id_maquina]);
    const [plantillas] = await pool.query('SELECT COUNT(*) AS total FROM checklist_plantillas WHERE id_maquina = ?', [m.id_maquina]);
    console.log(`${m.id_maquina} (${m.nombre}): ${items[0].total} items, ${plantillas[0].total} plantillas`);
  }

  await pool.end();
}

diagnosticar().catch((err) => {
  console.error('Error:', err.message);
  process.exit(1);
});