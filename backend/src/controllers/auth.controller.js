const pool = require('../config/db');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
require('dotenv').config();

async function login(req, res) {
  const { correo, password } = req.body;

  if (!correo || !password) {
    return res.status(400).json({ error: 'Correo y password son obligatorios' });
  }

  try {
    const [rows] = await pool.query(
      'SELECT * FROM usuarios WHERE correo = ? AND activo = TRUE', [correo]
    );

    if (rows.length === 0) {
      return res.status(401).json({ error: 'Credenciales invalidas' });
    }

    const usuario = rows[0];
    const passwordValida = await bcrypt.compare(password, usuario.password);

    if (!passwordValida) {
      return res.status(401).json({ error: 'Credenciales invalidas' });
    }

    const token = jwt.sign(
      { id_usuario: usuario.id_usuario, nombre: usuario.nombre, rol: usuario.rol },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN }
    );

    res.json({
      token,
      usuario: { id_usuario: usuario.id_usuario, nombre: usuario.nombre, rol: usuario.rol },
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error al iniciar sesion', detalle: error.message });
  }
}

async function registro(req, res) {
  const { nombre, correo, password } = req.body;

  if (!nombre || !correo || !password) {
    return res.status(400).json({ error: 'Nombre, correo y password son obligatorios' });
  }

  if (password.length < 6) {
    return res.status(400).json({ error: 'La contrasena debe tener al menos 6 caracteres' });
  }

  try {
    const [existentes] = await pool.query('SELECT id_usuario FROM usuarios WHERE correo = ?', [correo]);
    if (existentes.length > 0) {
      return res.status(409).json({ error: 'Ya existe una cuenta con ese correo' });
    }

    const passwordHash = await bcrypt.hash(password, 10);

    // Rol fijo en "Tecnico": el auto-registro nunca puede crear Admin ni Almacenero.
    const [result] = await pool.query(
      `INSERT INTO usuarios (nombre, correo, password, rol, activo)
       VALUES (?, ?, ?, 'Tecnico', 1)`,
      [nombre, correo, passwordHash]
    );

    const token = jwt.sign(
      { id_usuario: result.insertId, nombre, rol: 'Tecnico' },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN }
    );

    res.status(201).json({
      token,
      usuario: { id_usuario: result.insertId, nombre, rol: 'Tecnico' },
      mensaje: 'Cuenta creada correctamente',
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error al crear la cuenta', detalle: error.message });
  }
}

module.exports = { login, registro };