const express = require('express');
const router = express.Router();
const { listarTiposResultado, seedTiposResultado } = require('../controllers/tiposResultado.controller');

router.get('/', listarTiposResultado);
router.post('/seed', seedTiposResultado);

module.exports = router;