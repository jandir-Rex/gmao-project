const express = require('express');
const router = express.Router();
const { listarUsuarios } = require('../controllers/usuarios.controller');

router.get('/', listarUsuarios);

module.exports = router;