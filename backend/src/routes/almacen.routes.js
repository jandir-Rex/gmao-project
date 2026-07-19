const express = require('express');
const multer = require('multer');
const router = express.Router();

const {
  listarAlmacen,
  bajoStock,
  resumenHerramientas,
  obtenerAlmacen,
  obtenerMovimientos,
  listarMovimientosGeneral,
  crearAlmacen,
  editarAlmacen,
  registrarEntrada,
  registrarSalida,
  importarExcel,
  reportarFalta
} = require('../controllers/almacen.controller');

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 100 * 1024 * 1024 }
});

// IMPORTANTE: rutas especificas ANTES de '/:id',
// si no Express interpreta esas palabras como si fueran un id.
router.get('/bajo-stock', bajoStock);
router.get('/herramientas-resumen', resumenHerramientas);
router.get('/movimientos', listarMovimientosGeneral);
router.post('/importar', upload.single('archivo'), importarExcel);

router.get('/', listarAlmacen);
router.get('/:id', obtenerAlmacen);
router.get('/:id/movimientos', obtenerMovimientos);
router.post('/', crearAlmacen);
router.put('/:id', editarAlmacen);
router.post('/:id/entrada', registrarEntrada);
router.post('/:id/salida', registrarSalida);
router.post('/:id/reportar-falta', reportarFalta);

module.exports = router;