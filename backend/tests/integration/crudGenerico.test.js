jest.mock('../../src/config/db', () => require('../setup/testDb').testPool);

const { correrCrudGenerico } = require('../helpers/crudTestFactory');

correrCrudGenerico({
  nombre: 'Ambientes',
  baseUrl: '/api/ambientes',
  tabla: 'ambientes',
  idColumna: 'id_ambiente',
  payloadValido: { nombre: `Ambiente Test ${Date.now()}`, descripcion: 'Planta de prueba' },
});

correrCrudGenerico({
  nombre: 'Tipos de Maquina',
  baseUrl: '/api/tipos-maquina',
  tabla: 'tipos_maquina',
  idColumna: 'id_tipo',
  payloadValido: { nombre: `Tipo Test ${Date.now()}` },
});

correrCrudGenerico({
  nombre: 'Usuarios',
  baseUrl: '/api/usuarios',
  tabla: 'usuarios',
  idColumna: 'id_usuario',
  payloadValido: {
    nombre: `Usuario Test ${Date.now()}`,
    correo: `usuario_test_${Date.now()}@test.com`,
    password: 'clave123456',
    rol: 'Tecnico',
  },
});

// Cierra la conexion compartida una vez que todos los bloques CRUD terminaron
afterAll(async () => {
  const { testPool } = require('../setup/testDb');
  await testPool.end();
});