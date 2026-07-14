cat > src/routes/tecnico.routes.js << 'EOF'
const express = require('express');
const router = express.Router();
const { agendaTecnico } = require('../controllers/ot.controller');

router.get('/:id/agenda', agendaTecnico);

module.exports = router;
EOF