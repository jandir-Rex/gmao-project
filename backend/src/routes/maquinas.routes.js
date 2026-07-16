const express = require('express');
const router = express.Router();
const { listarMaquinas, fichaTecnica, crearMaquina, editarMaquina } = require('../controllers/maquinas.controller');

router.get('/', listarMaquinas);
router.post('/', crearMaquina);
router.get('/:id/ficha-tecnica', fichaTecnica);
router.put('/:id', editarMaquina);

module.exports = router;