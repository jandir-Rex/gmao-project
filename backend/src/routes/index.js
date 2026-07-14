const express = require('express');
const router = express.Router();
const verificarToken = require('../middlewares/auth.middleware');
const permitirRoles = require('../middlewares/roles.middleware');

router.get('/health', (req, res) => {
  res.json({ status: 'ok', message: 'GMAO API corriendo' });
});

router.use('/auth', require('./auth.routes'));

// A partir de aqui, todo requiere estar logueado
router.use(verificarToken);

router.use('/maquinas', require('./maquinas.routes'));
router.use('/almacen', require('./almacen.routes'));
router.use('/tecnico', permitirRoles('Tecnico', 'Administrador'), require('./tecnico.routes'));
router.use('/ot', require('./ot.routes'));

module.exports = router;
