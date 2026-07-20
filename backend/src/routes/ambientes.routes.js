const express = require('express');
const router = express.Router();
const {
  listarAmbientes,
  obtenerAmbiente,
  contarMaquinas,
  crearAmbiente,
  editarAmbiente,
  eliminarAmbiente,
} = require('../controllers/ambientes.controller');
const permitirRoles = require('../middlewares/roles.middleware');

// Lectura: cualquier usuario autenticado (lo usan varios modulos, ej. dropdown de maquinas)
router.get('/', listarAmbientes);
router.get('/:id', obtenerAmbiente);
router.get('/:id/maquinas-count', contarMaquinas);

// Escritura: solo Administrador
router.post('/', permitirRoles('Administrador'), crearAmbiente);
router.put('/:id', permitirRoles('Administrador'), editarAmbiente);
router.delete('/:id', permitirRoles('Administrador'), eliminarAmbiente);

module.exports = router;