// Catalogo compartido del checklist estandar de la empresa (26 items en
// 9 componentes). Se usa tanto al crear una maquina nueva (automatico)
// como en el seed manual para maquinas que ya existian antes de este cambio.
const COMPONENTES_ESTANDAR = [
  { componente: 'Motor eléctrico', items: ['Rodamientos', 'Base de fijación', 'Temperatura', 'Vibración', 'Ruido'] },
  { componente: 'Caja del husillo', items: ['Ruido', 'Nivel de aceite'] },
  { componente: 'Ruedas de repujado', items: ['Estado de rodamientos'] },
  { componente: 'Filtro de succión', items: ['Limpieza', 'Entrada libre'] },
  { componente: 'Bomba', items: ['Ruido', 'Flojo', 'Presión', 'Base de fijación', 'Alineamiento', 'Fugas'] },
  { componente: 'Válvula de alivio', items: ['Presión ajustada', 'Calentamiento'] },
  { componente: 'Válvula direccional', items: ['Operación libre', 'Calentamiento'] },
  { componente: 'Cilindro hidráulico', items: ['Fugas', 'Alineamiento', 'Calentamiento'] },
  { componente: 'Líneas', items: ['Seguridad del montaje', 'Estado de mangueras', 'Acoplamientos sueltos'] },
];

// Crea el checklist estandar completo (items + plantilla) para UNA maquina.
// Recibe una conexion (pool o connection de una transaccion en curso) para
// poder usarse tanto suelto como dentro de una transaccion existente.
async function crearChecklistEstandarParaMaquina(conn, id_maquina) {
  let orden = 1;
  const idsItemsInsertados = [];

  for (const grupo of COMPONENTES_ESTANDAR) {
    for (const item of grupo.items) {
      const [result] = await conn.query(
        `INSERT INTO checklist_items (id_maquina, componente, item, orden, activo) VALUES (?, ?, ?, ?, 1)`,
        [id_maquina, grupo.componente, item, orden]
      );
      idsItemsInsertados.push(result.insertId);
      orden++;
    }
  }

  const [plantillaResult] = await conn.query(
    `INSERT INTO checklist_plantillas (nombre, id_maquina, activo) VALUES ('Hoja de Chequeo Estándar', ?, 1)`,
    [id_maquina]
  );
  const idPlantilla = plantillaResult.insertId;

  for (const idItem of idsItemsInsertados) {
    await conn.query(
      `INSERT INTO checklist_plantilla_items (id_plantilla, id_item) VALUES (?, ?)`,
      [idPlantilla, idItem]
    );
  }

  return { idPlantilla, totalItems: idsItemsInsertados.length };
}

module.exports = { COMPONENTES_ESTANDAR, crearChecklistEstandarParaMaquina };