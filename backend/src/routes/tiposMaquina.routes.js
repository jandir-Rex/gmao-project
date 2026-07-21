const express = require('express');
const router = express.Router();
const { listarTipos, crearTipo, editarTipo, eliminarTipo } = require('../controllers/tiposMaquina.controller');

router.get('/', listarTipos);
router.post('/', crearTipo);
router.put('/:id', editarTipo);
router.delete('/:id', eliminarTipo);

module.exports = router;