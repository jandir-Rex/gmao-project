const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/notificaciones.controller');

router.get('/', ctrl.listar);
router.get('/contador', ctrl.contador);
router.put('/:id/leer', ctrl.marcarLeida);
router.put('/leer-todas', ctrl.marcarTodasLeidas);

module.exports = router;