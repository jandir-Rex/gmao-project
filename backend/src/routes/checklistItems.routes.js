const express = require('express');
const router = express.Router();
const {
  listarPorMaquina,
  listarAdmin,
  crearItem,
  editarItem,
  cambiarActivo,
  eliminarItem,
} = require('../controllers/checklistItems.controller');

router.get('/maquina/:id_maquina', listarPorMaquina);
router.get('/', listarAdmin);
router.post('/', crearItem);
router.put('/:id', editarItem);
router.put('/:id/activo', cambiarActivo);
router.delete('/:id', eliminarItem);

module.exports = router;