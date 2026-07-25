const express = require('express');
const router = express.Router();
const {
  listarPorMaquina,
  obtenerPlantilla,
  crearPlantilla,
  editarPlantilla,
  eliminarPlantilla,
} = require('../controllers/checklistPlantillas.controller');

router.get('/maquina/:id_maquina', listarPorMaquina);
router.get('/:id', obtenerPlantilla);
router.post('/', crearPlantilla);
router.put('/:id', editarPlantilla);
router.delete('/:id', eliminarPlantilla);

module.exports = router;