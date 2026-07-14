cat > src/routes/index.js << 'EOF'
const express = require('express');
const router = express.Router();

router.get('/health', (req, res) => {
  res.json({ status: 'ok', message: 'GMAO API corriendo' });
});

router.use('/maquinas', require('./maquinas.routes'));
router.use('/ot', require('./ot.routes'));
router.use('/tecnico', require('./tecnico.routes'));

module.exports = router;
EOF