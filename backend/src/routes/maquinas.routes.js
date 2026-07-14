const express = require('express');
const router = express.Router();
const { listarMaquinas } = require('../controllers/maquinas.controller');

router.get('/', listarMaquinas);

module.exports = router;
