const express = require('express');
const router = express.Router();
const {
  listarTodas,
  obtenerActividades,
  listarActividadesTodas,
  crearTarea,
  editarTarea,
  eliminarTarea,
} = require('../controllers/tareasCatalogo.controller');

router.get('/actividades-todas', listarActividadesTodas);
router.get('/', listarTodas);
router.get('/:id/actividades', obtenerActividades);
router.post('/', crearTarea);
router.put('/:id', editarTarea);
router.delete('/:id', eliminarTarea);

module.exports = router;