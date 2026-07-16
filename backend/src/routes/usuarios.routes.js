const express = require('express');
const router = express.Router();
const { listarUsuarios, crearUsuario, editarUsuario } = require('../controllers/usuarios.controller');

router.get('/', listarUsuarios);
router.post('/', crearUsuario);
router.put('/:id', editarUsuario);

module.exports = router;