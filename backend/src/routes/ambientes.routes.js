const express = require('express');
const router = express.Router();
const { listarAmbientes } = require('../controllers/ambientes.controller');

router.get('/', listarAmbientes);

module.exports = router;