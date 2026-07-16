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
} = require('../controllers/ot.controller');

router.get('/', listarOt);
router.post('/', crearOt);
router.get('/:id', obtenerOt);
router.post('/:id/iniciar', iniciarOt);
router.put('/:id/reasignar', reasignarOt);
router.post('/:id/repuestos', registrarRepuestos);
router.post('/:id/completar', completarOt);

module.exports = router;