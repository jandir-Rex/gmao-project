const express = require('express');
const router = express.Router();
const {
  crearPlanificacion,
  obtenerPlanificacion,
  listarPlanificaciones,
  cambiarEstadoPlanificacion,
  obtenerPorChequeo,
  fixNombreTrabajo,
} = require('../controllers/planificaciones.controller');

router.post('/fix-nombre-trabajo', fixNombreTrabajo);
router.post('/', crearPlanificacion);
router.get('/', listarPlanificaciones);
router.get('/chequeo/:id_chequeo', obtenerPorChequeo);
router.get('/:id', obtenerPlanificacion);
router.put('/:id/estado', cambiarEstadoPlanificacion);

module.exports = router;