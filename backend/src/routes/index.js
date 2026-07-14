const express = require('express');
const router = express.Router();

router.get('/health', (req, res) => {
  res.json({ status: 'ok', message: 'GMAO API corriendo' });
});

router.use('/maquinas', require('./maquinas.routes'));

module.exports = router;
