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
router.use('/ambientes', permitirRoles('Administrador'), require('./ambientes.routes'));
router.use('/usuarios', permitirRoles('Administrador'), require('./usuarios.routes'));
router.use('/tipos-maquina', permitirRoles('Administrador'), require('./tiposMaquina.routes'));
router.use('/checklist-items', require('./checklistItems.routes'));
router.use('/chequeos', require('./chequeos.routes'));
router.use('/tipos-resultado', require('./tiposResultado.routes'));
router.use('/checklist-plantillas', require('./checklistPlantillas.routes'));
router.use('/planificaciones', require('./planificaciones.routes'));
router.use('/historial', require('./historial.routes'));
router.use('/tareas-catalogo', require('./tareasCatalogo.routes'));
router.use('/notificaciones', permitirRoles('Administrador', 'Almacenero'), require('./notificaciones.routes'));

module.exports = router;