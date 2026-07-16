const pool = require('../config/db');
const path = require('path');
const fs = require('fs');
const ExcelJS = require('exceljs');

// ============================================================
// Helpers
// ============================================================
function normalizar(str) {
  return (str || '').toString().trim().toLowerCase();
}

// Busca en las primeras filas cuál es la fila de encabezados real.
// No asumimos que siempre es la fila 2: la hoja "cables" del Excel real
// tiene el encabezado corrido varias filas hacia abajo.
function encontrarFilaEncabezado(worksheet) {
  for (let i = 1; i <= 10; i++) {
    const row = worksheet.getRow(i);
    let encontrado = false;
    row.eachCell({ includeEmpty: false }, (cell) => {
      const val = normalizar(cell.value);
      if (val.includes('descrip') || val.includes('desrip')) encontrado = true;
    });
    if (encontrado) return i;
  }
  return null;
}

// Construye un mapa { nombre_columna_normalizado: numero_columna }
// a partir de la fila de encabezado detectada.
function mapearColumnas(worksheet, filaEncabezado) {
  const mapa = {};
  const row = worksheet.getRow(filaEncabezado);
  row.eachCell({ includeEmpty: true }, (cell, colNumber) => {
    const val = normalizar(cell.value);
    if (val) mapa[val] = colNumber;
  });
  return mapa;
}

function buscarColumna(mapa, ...posibles) {
  for (const p of posibles) {
    for (const key of Object.keys(mapa)) {
      if (key.includes(p)) return mapa[key];
    }
  }
  return null;
}

// ============================================================
// GET /api/almacen?buscar=texto
// ============================================================
async function listarAlmacen(req, res) {
  try {
    const { buscar } = req.query;
    let sql = 'SELECT * FROM almacen';
    const params = [];

    if (buscar) {
      sql += ' WHERE descripcion LIKE ? OR marca LIKE ? OR modelo LIKE ? OR ubicacion_fisica LIKE ?';
      const like = `%${buscar}%`;
      params.push(like, like, like, like);
    }

    sql += ' ORDER BY descripcion ASC';

    const [rows] = await pool.query(sql, params);
    res.json(rows);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error al consultar almacen', detalle: error.message });
  }
}

// ============================================================
// GET /api/almacen/bajo-stock
// ============================================================
async function bajoStock(req, res) {
  try {
    const [rows] = await pool.query(
      'SELECT * FROM almacen WHERE stock_actual <= stock_minimo ORDER BY stock_actual ASC'
    );
    res.json(rows);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error al consultar stock bajo', detalle: error.message });
  }
}

// ============================================================
// GET /api/almacen/:id
// ============================================================
async function obtenerAlmacen(req, res) {
  try {
    const { id } = req.params;
    const [rows] = await pool.query('SELECT * FROM almacen WHERE id_repuesto = ?', [id]);

    if (rows.length === 0) {
      return res.status(404).json({ error: 'Repuesto no encontrado' });
    }

    res.json(rows[0]);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error al consultar el repuesto', detalle: error.message });
  }
}

// ============================================================
// GET /api/almacen/:id/movimientos  (kardex de un repuesto)
// ============================================================
async function obtenerMovimientos(req, res) {
  try {
    const { id } = req.params;
    const [rows] = await pool.query(
      `SELECT m.*, u.nombre AS nombre_usuario
       FROM movimientos_almacen m
       JOIN usuarios u ON u.id_usuario = m.id_usuario
       WHERE m.id_repuesto = ?
       ORDER BY m.fecha DESC`,
      [id]
    );
    res.json(rows);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error al consultar movimientos', detalle: error.message });
  }
}

// ============================================================
// GET /api/almacen/movimientos?fecha=YYYY-MM-DD
// Reporte general de TODOS los movimientos (no de un repuesto puntual).
// Si no se manda fecha, trae el historial completo.
// ============================================================
async function listarMovimientosGeneral(req, res) {
  try {
    const { fecha } = req.query;
    let sql = `
      SELECT m.*, a.descripcion AS descripcion_repuesto, u.nombre AS nombre_usuario
      FROM movimientos_almacen m
      JOIN almacen a ON a.id_repuesto = m.id_repuesto
      JOIN usuarios u ON u.id_usuario = m.id_usuario
    `;
    const params = [];
    if (fecha) {
      sql += ' WHERE DATE(m.fecha) = ?';
      params.push(fecha);
    }
    sql += ' ORDER BY m.fecha DESC';
    const [rows] = await pool.query(sql, params);
    res.json(rows);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error al consultar movimientos', detalle: error.message });
  }
}

// ============================================================
// POST /api/almacen
// ============================================================
async function crearAlmacen(req, res) {
  try {
    const {
      descripcion, marca, modelo, aplicacion, ubicacion_fisica,
      condicion, ficha_tecnica_url, unidad_medida, stock_actual,
      stock_minimo, foto_url
    } = req.body;

    if (!descripcion) {
      return res.status(400).json({ error: 'La descripcion es obligatoria' });
    }

    const [result] = await pool.query(
      `INSERT INTO almacen
        (descripcion, marca, modelo, aplicacion, ubicacion_fisica, condicion,
         ficha_tecnica_url, unidad_medida, stock_actual, stock_minimo, foto_url)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        descripcion, marca || null, modelo || null, aplicacion || null,
        ubicacion_fisica || null, condicion || null, ficha_tecnica_url || null,
        unidad_medida || 'Unidades', stock_actual || 0, stock_minimo || 5,
        foto_url || null
      ]
    );

    res.status(201).json({ id_repuesto: result.insertId, mensaje: 'Repuesto creado correctamente' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error al crear el repuesto', detalle: error.message });
  }
}

// ============================================================
// PUT /api/almacen/:id
// ============================================================
async function editarAlmacen(req, res) {
  try {
    const { id } = req.params;
    const {
      descripcion, marca, modelo, aplicacion, ubicacion_fisica,
      condicion, ficha_tecnica_url, unidad_medida, stock_minimo, foto_url
    } = req.body;

    // Nota: stock_actual NO se edita aquí a mano. Solo se mueve mediante
    // /entrada, /salida o el cierre de una OT, para que el kardex sea confiable.
    const [result] = await pool.query(
      `UPDATE almacen SET
        descripcion = ?, marca = ?, modelo = ?, aplicacion = ?, ubicacion_fisica = ?,
        condicion = ?, ficha_tecnica_url = ?, unidad_medida = ?, stock_minimo = ?, foto_url = ?
       WHERE id_repuesto = ?`,
      [
        descripcion, marca || null, modelo || null, aplicacion || null,
        ubicacion_fisica || null, condicion || null, ficha_tecnica_url || null,
        unidad_medida || 'Unidades', stock_minimo || 5, foto_url || null, id
      ]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Repuesto no encontrado' });
    }

    res.json({ mensaje: 'Repuesto actualizado correctamente' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error al editar el repuesto', detalle: error.message });
  }
}

// ============================================================
// POST /api/almacen/:id/entrada  (compra externa / reabastecimiento)
// body: { cantidad, id_usuario, motivo }
// ============================================================
async function registrarEntrada(req, res) {
  const conn = await pool.getConnection();
  try {
    const { id } = req.params;
    const { cantidad, id_usuario, motivo } = req.body;

    if (!cantidad || cantidad <= 0) {
      conn.release();
      return res.status(400).json({ error: 'La cantidad debe ser mayor a 0' });
    }
    if (!id_usuario) {
      conn.release();
      return res.status(400).json({ error: 'id_usuario es obligatorio' });
    }

    await conn.beginTransaction();

    const [repuestoRows] = await conn.query(
      'SELECT id_repuesto FROM almacen WHERE id_repuesto = ? FOR UPDATE', [id]
    );
    if (repuestoRows.length === 0) {
      await conn.rollback();
      conn.release();
      return res.status(404).json({ error: 'Repuesto no encontrado' });
    }

    await conn.query(
      'UPDATE almacen SET stock_actual = stock_actual + ? WHERE id_repuesto = ?',
      [cantidad, id]
    );

    await conn.query(
      `INSERT INTO movimientos_almacen (id_repuesto, tipo_movimiento, cantidad, id_usuario, motivo)
       VALUES (?, 'Entrada', ?, ?, ?)`,
      [id, cantidad, id_usuario, motivo || 'Compra externa']
    );

    await conn.commit();
    conn.release();
    res.json({ mensaje: 'Entrada registrada correctamente' });
  } catch (error) {
    await conn.rollback();
    conn.release();
    console.error(error);
    res.status(500).json({ error: 'Error al registrar la entrada', detalle: error.message });
  }
}

// ============================================================
// POST /api/almacen/:id/salida  (ajuste manual / merma, fuera de una OT)
// body: { cantidad, id_usuario, motivo }
// ============================================================
async function registrarSalida(req, res) {
  const conn = await pool.getConnection();
  try {
    const { id } = req.params;
    const { cantidad, id_usuario, motivo } = req.body;

    if (!cantidad || cantidad <= 0) {
      conn.release();
      return res.status(400).json({ error: 'La cantidad debe ser mayor a 0' });
    }
    if (!id_usuario) {
      conn.release();
      return res.status(400).json({ error: 'id_usuario es obligatorio' });
    }

    await conn.beginTransaction();

    const [repuestoRows] = await conn.query(
      'SELECT stock_actual FROM almacen WHERE id_repuesto = ? FOR UPDATE', [id]
    );
    if (repuestoRows.length === 0) {
      await conn.rollback();
      conn.release();
      return res.status(404).json({ error: 'Repuesto no encontrado' });
    }
    if (repuestoRows[0].stock_actual < cantidad) {
      await conn.rollback();
      conn.release();
      return res.status(400).json({ error: 'Stock insuficiente para esta salida' });
    }

    await conn.query(
      'UPDATE almacen SET stock_actual = stock_actual - ? WHERE id_repuesto = ?',
      [cantidad, id]
    );

    await conn.query(
      `INSERT INTO movimientos_almacen (id_repuesto, tipo_movimiento, cantidad, id_usuario, motivo)
       VALUES (?, 'Salida', ?, ?, ?)`,
      [id, cantidad, id_usuario, motivo || 'Ajuste de inventario']
    );

    await conn.commit();
    conn.release();
    res.json({ mensaje: 'Salida registrada correctamente' });
  } catch (error) {
    await conn.rollback();
    conn.release();
    console.error(error);
    res.status(500).json({ error: 'Error al registrar la salida', detalle: error.message });
  }
}

// ============================================================
// POST /api/almacen/importar
// Recibe un .xlsx (campo 'archivo'), recorre TODAS las hojas,
// extrae fotos embebidas y hace upsert por (descripcion + marca + modelo).
// "El último import gana": si el ítem ya existe, se actualiza con los
// datos más recientes en vez de crear un duplicado.
//
// IMPORTANTE sobre stock_actual: el Excel representa el CONTEO GLOBAL
// TOTAL del repuesto (no una entrada parcial), por lo tanto el stock
// se REEMPLAZA, no se suma. Si una fila/hoja no trae una cantidad
// numerica valida, NO se toca el stock_actual existente (se deja como
// estaba) para evitar poner 0 por error y perder informacion real.
// ============================================================
async function importarExcel(req, res) {
  if (!req.file) {
    return res.status(400).json({ error: 'No se recibió ningún archivo (campo "archivo")' });
  }

  const id_usuario = req.body.id_usuario;
  if (!id_usuario) {
    return res.status(400).json({ error: 'id_usuario es obligatorio' });
  }

  const uploadsDir = path.join(__dirname, '..', '..', 'uploads', 'almacen');
  if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });

  let filasProcesadas = 0;
  let filasConError = 0;
  let filasSinCantidad = 0;
  const errores = [];
  const advertencias = [];

  try {
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(req.file.buffer);

    for (const worksheet of workbook.worksheets) {
      const filaEncabezado = encontrarFilaEncabezado(worksheet);
      if (!filaEncabezado) {
        // Hoja sin columna de descripción reconocible: se ignora (ej. hojas resumen)
        continue;
      }

      const mapa = mapearColumnas(worksheet, filaEncabezado);
      const colDescripcion = buscarColumna(mapa, 'descrip', 'desrip');
      const colCantidad = buscarColumna(mapa, 'cantidad');
      const colAplicacion = buscarColumna(mapa, 'aplicaci');
      const colMarca = buscarColumna(mapa, 'marca');
      const colModelo = buscarColumna(mapa, 'modelo');
      const colFicha = buscarColumna(mapa, 'ficha');
      const colUbicacion = buscarColumna(mapa, 'ubicaci');
      const colCondicion = buscarColumna(mapa, 'condici');
      // El nivel suele estar en la columna inmediatamente a la derecha de "Ubicación"
      const colNivel = colUbicacion ? colUbicacion + 1 : null;

      if (!colDescripcion) continue;

      // Si la hoja entera no tiene columna de cantidad, avisamos una sola vez
      // (en vez de repetir la misma advertencia por cada fila de la hoja)
      if (!colCantidad) {
        advertencias.push(
          `Hoja "${worksheet.name}": no se detectó columna de cantidad. El stock existente de sus repuestos NO fue modificado.`
        );
      }

      // --- Mapear imágenes embebidas de esta hoja por fila ---
      const imagenesPorFila = {};
      const imagenes = worksheet.getImages ? worksheet.getImages() : [];
      for (const img of imagenes) {
        const media = workbook.model.media.find((m) => m.index === img.imageId);
        if (!media) continue;
        const filaImagen = Math.round(img.range.tl.row) + 1; // 0-indexed -> 1-indexed
        imagenesPorFila[filaImagen] = media;
      }

      const lastRow = worksheet.actualRowCount || worksheet.rowCount;

      for (let r = filaEncabezado + 1; r <= lastRow; r++) {
        const row = worksheet.getRow(r);
        const descripcion = row.getCell(colDescripcion).value;

        if (!descripcion || typeof descripcion === 'object') continue; // fila vacía o celda con fórmula rara

        try {
          const marca = colMarca ? (row.getCell(colMarca).value || null) : null;
          const modelo = colModelo ? (row.getCell(colModelo).value || null) : null;
          const aplicacion = colAplicacion ? (row.getCell(colAplicacion).value || null) : null;
          const condicion = colCondicion ? (row.getCell(colCondicion).value || null) : null;
          const ficha_tecnica_url = colFicha ? (row.getCell(colFicha).value || null) : null;

          // --- Cantidad: solo se considera valida si la columna existe y la
          // celda es realmente un numero. Si no, cantidadValida queda en false
          // y NO se pisa el stock_actual que ya existia en la base de datos.
          const cantidadRaw = colCantidad ? row.getCell(colCantidad).value : null;
          const cantidadValida = typeof cantidadRaw === 'number';
          const cantidad = cantidadValida ? cantidadRaw : null;

          if (colCantidad && !cantidadValida) {
            filasSinCantidad++;
          }

          let ubicacion_fisica = null;
          if (colUbicacion) {
            const mueble = row.getCell(colUbicacion).value;
            const nivel = colNivel ? row.getCell(colNivel).value : null;
            ubicacion_fisica = [mueble, nivel].filter(Boolean).join(' - ') || null;
          }

          // --- Guardar foto embebida (si existe para esta fila) ---
          let foto_url = null;
          const media = imagenesPorFila[r];
          if (media && media.buffer) {
            const ext = media.extension || 'png';
            const nombreArchivo = `almacen_${Date.now()}_${r}.${ext}`;
            fs.writeFileSync(path.join(uploadsDir, nombreArchivo), media.buffer);
            foto_url = `/uploads/almacen/${nombreArchivo}`;
          }

          const descripcionStr = descripcion.toString().trim();
          const marcaStr = marca ? marca.toString().trim() : null;
          const modeloStr = modelo ? modelo.toString().trim() : null;

          // Upsert por (descripcion + marca + modelo): "el último import gana"
          const [existentes] = await pool.query(
            `SELECT id_repuesto FROM almacen
             WHERE descripcion = ? AND marca <=> ? AND modelo <=> ?`,
            [descripcionStr, marcaStr, modeloStr]
          );

          if (existentes.length > 0) {
            const id_repuesto = existentes[0].id_repuesto;
            // stock_actual = COALESCE(?, stock_actual): si cantidad es null
            // (no valida), MySQL conserva el valor que ya tenia la fila.
            await pool.query(
              `UPDATE almacen SET
                aplicacion = ?, ubicacion_fisica = ?, condicion = ?, ficha_tecnica_url = ?,
                stock_actual = COALESCE(?, stock_actual), foto_url = COALESCE(?, foto_url)
               WHERE id_repuesto = ?`,
              [aplicacion, ubicacion_fisica, condicion, ficha_tecnica_url, cantidad, foto_url, id_repuesto]
            );
          } else {
            // Repuesto nuevo: si no vino cantidad valida, se crea en 0
            // (no hay stock previo que preservar) pero queda como advertencia.
            await pool.query(
              `INSERT INTO almacen
                (descripcion, marca, modelo, aplicacion, ubicacion_fisica, condicion,
                 ficha_tecnica_url, unidad_medida, stock_actual, stock_minimo, foto_url)
               VALUES (?, ?, ?, ?, ?, ?, ?, 'Unidades', ?, 5, ?)`,
              [descripcionStr, marcaStr, modeloStr, aplicacion, ubicacion_fisica, condicion,
                ficha_tecnica_url, cantidad ?? 0, foto_url]
            );
          }

          filasProcesadas++;
        } catch (filaError) {
          filasConError++;
          errores.push({ hoja: worksheet.name, fila: r, error: filaError.message });
        }
      }
    }

    await pool.query(
      `INSERT INTO importaciones_log
        (modulo, nombre_archivo, filas_procesadas, filas_con_error, id_usuario)
       VALUES ('Almacen', ?, ?, ?, ?)`,
      [req.file.originalname, filasProcesadas, filasConError, id_usuario]
    );

    if (filasSinCantidad > 0) {
      advertencias.push(
        `${filasSinCantidad} fila(s) tenían columna de cantidad pero el valor no era numérico: su stock existente no fue modificado.`
      );
    }

    res.json({
      mensaje: 'Importación completada',
      filas_procesadas: filasProcesadas,
      filas_con_error: filasConError,
      errores: errores.slice(0, 20), // no saturar la respuesta si hay muchos errores
      advertencias
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error al importar el archivo', detalle: error.message });
  }
}

// ============================================================
// POST /api/almacen/:id/reportar-falta
// El tecnico reporta que no encontro stock fisico de un repuesto.
// Queda registrado en el kardex (cantidad 0) para que el
// Almacenero lo revise via GET /almacen/:id/movimientos
// ============================================================
async function reportarFalta(req, res) {
  try {
    const { id } = req.params;
    const { id_usuario } = req.body;

    if (!id_usuario) {
      return res.status(400).json({ error: 'id_usuario es obligatorio' });
    }

    const [repuestoRows] = await pool.query(
      'SELECT id_repuesto FROM almacen WHERE id_repuesto = ?', [id]
    );
    if (repuestoRows.length === 0) {
      return res.status(404).json({ error: 'Repuesto no encontrado' });
    }

    await pool.query(
      `INSERT INTO movimientos_almacen (id_repuesto, tipo_movimiento, cantidad, id_usuario, motivo)
       VALUES (?, 'Salida', 0, ?, 'Reporte: sin stock fisico (reportado por tecnico)')`,
      [id, id_usuario]
    );

    res.json({ mensaje: 'Falta de stock reportada correctamente' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error al reportar la falta de stock', detalle: error.message });
  }
}

module.exports = {
  listarAlmacen,
  bajoStock,
  obtenerAlmacen,
  obtenerMovimientos,
  listarMovimientosGeneral,
  crearAlmacen,
  editarAlmacen,
  registrarEntrada,
  registrarSalida,
  importarExcel,
  reportarFalta
};