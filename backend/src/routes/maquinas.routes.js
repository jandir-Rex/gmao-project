const express = require('express');
const router = express.Router();
const { listarMaquinas, fichaTecnica } = require('../controllers/maquinas.controller');

router.get('/', listarMaquinas);
router.get('/:id/ficha-tecnica', fichaTecnica);

module.exports = router;
