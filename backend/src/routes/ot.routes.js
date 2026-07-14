cat > src/routes/ot.routes.js << 'EOF'
const express = require('express');
const router = express.Router();
const {
  crearOt, iniciarOt, registrarRepuestos, completarOt,
} = require('../controllers/ot.controller');

router.post('/', crearOt);
router.post('/:id/iniciar', iniciarOt);
router.post('/:id/repuestos', registrarRepuestos);
router.post('/:id/completar', completarOt);

module.exports = router;
EOF