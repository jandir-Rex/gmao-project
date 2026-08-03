const express = require('express');
const router = express.Router();
const { historialMaquina } = require('../controllers/historial.controller');

router.get('/:id_maquina', historialMaquina);

module.exports = router;