const express = require('express');
const cors = require('cors');
const path = require('path');
const routes = require('./routes');

const app = express();

app.use(cors());
app.use(express.json());

// Sirve las fotos guardadas en backend/uploads (maquinas, almacen, etc.)
// __dirname aquí es backend/src, por eso subimos un nivel con '..'
app.use('/uploads', express.static(path.join(__dirname, '..', 'uploads')));

app.use('/api', routes);

module.exports = app;
