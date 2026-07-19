const express = require('express');
const router = express.Router();
const {
  obtenerOt,
  listarOt,
  crearOt,
  iniciarOt,
  reasignarOt,
  registrarRepuestos,
  completarOt,
  listarHerramientasPendientes,
  registrarDevolucionHerramienta,
} = require('../controllers/ot.controller');

// IMPORTANTE: '/herramientas-pendientes' va ANTES de '/:id',
// si no Express lo interpreta como si fuera un nro_ot.
router.get('/herramientas-pendientes', listarHerramientasPendientes);

router.get('/', listarOt);
router.post('/', crearOt);
router.get('/:id', obtenerOt);
router.post('/:id/iniciar', iniciarOt);
router.put('/:id/reasignar', reasignarOt);
router.post('/:id/repuestos', registrarRepuestos);
router.post('/:id/repuestos/:id_repuesto/devolver', registrarDevolucionHerramienta);
router.post('/:id/completar', completarOt);

module.exports = router;