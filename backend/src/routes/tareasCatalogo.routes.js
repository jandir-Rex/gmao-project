const express = require('express');
const router = express.Router();
const {
  listarPorMaquina,
  obtenerActividades,
  crearTarea,
  editarTarea,
  eliminarTarea,
} = require('../controllers/tareasCatalogo.controller');

router.get('/maquina/:id_maquina', listarPorMaquina);
router.get('/:id/actividades', obtenerActividades);
router.post('/', crearTarea);
router.put('/:id', editarTarea);
router.delete('/:id', eliminarTarea);

module.exports = router;