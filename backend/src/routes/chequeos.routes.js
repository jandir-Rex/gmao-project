const express = require('express');
const router = express.Router();
const { crearChequeo, listarPorMaquina, listarMias } = require('../controllers/chequeos.controller');

router.post('/', crearChequeo);
router.get('/maquina/:id_maquina', listarPorMaquina);
router.get('/mias', listarMias);

module.exports = router;