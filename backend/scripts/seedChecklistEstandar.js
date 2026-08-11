// Crea el checklist estandar para las maquinas que YA EXISTIAN antes de
// que crearMaquina lo hiciera automatico. Idempotente: si una maquina ya
// tiene items, se salta.
//
// Uso: node scripts/seedChecklistEstandar.js
require('dotenv').config();
const pool = require('../src/config/db');
const { crearChecklistEstandarParaMaquina } = require('../src/utils/checklistEstandar');

async function seedChecklist() {
  console.log('Buscando máquinas registradas...\n');
  const [maquinas] = await pool.query('SELECT id_maquina, nombre FROM maquinas');

  if (maquinas.length === 0) {
    console.log('⚠️  No hay máquinas registradas todavía.');
    await pool.end();
    return;
  }

  for (const maquina of maquinas) {
    const [existentes] = await pool.query('SELECT id_item FROM checklist_items WHERE id_maquina = ?', [maquina.id_maquina]);

    if (existentes.length > 0) {
      console.log(`⏭  ${maquina.nombre} (${maquina.id_maquina}) — ya tiene ${existentes.length} ítems.`);
      continue;
    }

    const { totalItems } = await crearChecklistEstandarParaMaquina(pool, maquina.id_maquina);
    console.log(`✅ ${maquina.nombre} (${maquina.id_maquina}) — ${totalItems} ítems + plantilla creados.`);
  }

  console.log('\n✅ Proceso completado.');
  await pool.end();
}

seedChecklist().catch((err) => {
  console.error('Error al correr el seed de checklist:', err);
  process.exit(1);
});