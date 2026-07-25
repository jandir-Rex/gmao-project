const express = require('express');
const router = express.Router();
const {
  crearChequeo,
  listarPorMaquina,
  listarMias,
  obtenerDetalle,
  completarChequeo,
} = require('../controllers/chequeos.controller');

router.post('/', crearChequeo);
router.get('/maquina/:id_maquina', listarPorMaquina);
router.get('/mias', listarMias);
router.get('/:id/detalle', obtenerDetalle);
router.post('/:id/completar', completarChequeo);

module.exports = router;