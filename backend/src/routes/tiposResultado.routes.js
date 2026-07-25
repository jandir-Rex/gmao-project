const express = require('express');
const router = express.Router();
const { listarTiposResultado } = require('../controllers/tiposResultado.controller');

router.get('/', listarTiposResultado);

module.exports = router;