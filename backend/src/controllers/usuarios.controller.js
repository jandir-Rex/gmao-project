const pool = require('../config/db');
const bcrypt = require('bcrypt');

// ============================================================
// GET /api/usuarios?rol=Tecnico
// Listado de usuarios, opcionalmente filtrado por rol.
// Por defecto solo trae activos, salvo que se pida incluir inactivos.
// Nunca devuelve el hash de password.
// ============================================================
async function listarUsuarios(req, res) {
  try {
    const { rol, incluirInactivos } = req.query;
    let sql = 'SELECT id_usuario, nombre, correo, rol, activo, created_at FROM usuarios';
    const condiciones = [];
    const params = [];

    if (!incluirInactivos) {
      condiciones.push('activo = 1');
    }
    if (rol) {
      condiciones.push('rol = ?');
      params.push(rol);
    }
    if (condiciones.length > 0) {
      sql += ' WHERE ' + condiciones.join(' AND ');
    }
    sql += ' ORDER BY nombre ASC';

    const [rows] = await pool.query(sql, params);
    res.json(rows);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error al listar usuarios', detalle: error.message });
  }
}

// ============================================================
// POST /api/usuarios
// El Admin crea un usuario con cualquier rol (a diferencia del
// auto-registro publico de tecnicos, que fuerza rol='Tecnico').
// ============================================================
async function crearUsuario(req, res) {
  try {
    const { nombre, correo, password, rol } = req.body;

    if (!nombre || !correo || !password || !rol) {
      return res.status(400).json({ error: 'Nombre, correo, password y rol son obligatorios' });
    }
    if (!['Administrador', 'Almacenero', 'Tecnico'].includes(rol)) {
      return res.status(400).json({ error: 'Rol invalido' });
    }
    if (password.length < 6) {
      return res.status(400).json({ error: 'La contrasena debe tener al menos 6 caracteres' });
    }

    const [existente] = await pool.query('SELECT id_usuario FROM usuarios WHERE correo = ?', [correo]);
    if (existente.length > 0) {
      return res.status(409).json({ error: 'Ya existe una cuenta con ese correo' });
    }

    const passwordHash = await bcrypt.hash(password, 10);

    const [result] = await pool.query(
      `INSERT INTO usuarios (nombre, correo, password, rol, activo) VALUES (?, ?, ?, ?, 1)`,
      [nombre, correo, passwordHash, rol]
    );

    res.status(201).json({
      id_usuario: result.insertId,
      mensaje: 'Usuario creado correctamente',
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error al crear el usuario', detalle: error.message });
  }
}

// ============================================================
// PUT /api/usuarios/:id
// Edita nombre, correo, rol y activo. La contrasena solo se
// actualiza si se manda explicitamente (campo opcional).
// ============================================================
async function editarUsuario(req, res) {
  try {
    const { id } = req.params;
    const { nombre, correo, rol, activo, password } = req.body;

    if (!nombre || !correo || !rol) {
      return res.status(400).json({ error: 'Nombre, correo y rol son obligatorios' });
    }
    if (!['Administrador', 'Almacenero', 'Tecnico'].includes(rol)) {
      return res.status(400).json({ error: 'Rol invalido' });
    }

    const [existente] = await pool.query(
      'SELECT id_usuario FROM usuarios WHERE correo = ? AND id_usuario != ?',
      [correo, id]
    );
    if (existente.length > 0) {
      return res.status(409).json({ error: 'Ya existe otra cuenta con ese correo' });
    }

    if (password) {
      if (password.length < 6) {
        return res.status(400).json({ error: 'La contrasena debe tener al menos 6 caracteres' });
      }
      const passwordHash = await bcrypt.hash(password, 10);
      await pool.query(
        `UPDATE usuarios SET nombre = ?, correo = ?, rol = ?, activo = ?, password = ? WHERE id_usuario = ?`,
        [nombre, correo, rol, activo ? 1 : 0, passwordHash, id]
      );
    } else {
      await pool.query(
        `UPDATE usuarios SET nombre = ?, correo = ?, rol = ?, activo = ? WHERE id_usuario = ?`,
        [nombre, correo, rol, activo ? 1 : 0, id]
      );
    }

    res.json({ mensaje: 'Usuario actualizado correctamente' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error al editar el usuario', detalle: error.message });
  }
}

module.exports = { listarUsuarios, crearUsuario, editarUsuario };
// ============================================================
// POST /api/tipos-resultado/seed
// Carga los tipos de resultado estandar si la tabla esta vacia.
// Idempotente: si ya hay datos, no hace nada.
// ============================================================
async function seedTiposResultado(req, res) {
  try {
    const [existentes] = await pool.query('SELECT COUNT(*) AS total FROM tipos_resultado_checklist');
    if (existentes[0].total > 0) {
      return res.json({ mensaje: 'Ya existen tipos de resultado, no se creó nada nuevo.' });
    }

    const tipos = [
      'Correcto',
      'Requiere Lubricación',
      'Requiere Ajuste',
      'Requiere Reemplazo',
      'Requiere Limpieza',
      'Excesiva Vibración',
      'Excesivo Calor',
    ];

    for (const nombre of tipos) {
      await pool.query('INSERT INTO tipos_resultado_checklist (nombre) VALUES (?)', [nombre]);
    }

    res.json({ mensaje: `${tipos.length} tipos de resultado creados correctamente.` });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error al crear los tipos de resultado', detalle: error.message });
  }
}