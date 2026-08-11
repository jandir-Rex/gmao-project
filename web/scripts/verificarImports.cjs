// Detecta imports de archivos locales cuyo casing (mayusculas/minusculas)
// no coincide EXACTAMENTE con el nombre real del archivo en disco.
// En Windows esto nunca falla (su sistema de archivos ignora mayusculas),
// pero en Linux (donde Vercel construye) sí importa, y rompe el build.
//
// Uso: node scripts/verificarImports.js

const fs = require('fs');
const path = require('path');

const SRC_DIR = path.join(__dirname, '..', 'src');
const regexImport = /from\s+['"](\.[^'"]+)['"]/g;

let problemasEncontrados = 0;

function listarArchivosJS(dir) {
  let resultado = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      resultado = resultado.concat(listarArchivosJS(full));
    } else if (/\.(jsx?|tsx?)$/.test(entry.name)) {
      resultado.push(full);
    }
  }
  return resultado;
}

function resolverImportado(desdeArchivo, rutaImport) {
  const base = path.resolve(path.dirname(desdeArchivo), rutaImport);
  const candidatos = [base, `${base}.js`, `${base}.jsx`, `${base}.ts`, `${base}.tsx`, path.join(base, 'index.js'), path.join(base, 'index.jsx')];
  for (const candidato of candidatos) {
    if (fs.existsSync(candidato)) return candidato;
  }
  return null;
}

function nombreRealEnDisco(rutaResuelta) {
  // Lee el nombre real del archivo tal como esta en el disco, letra por letra,
  // recorriendo carpeta por carpeta (asi detectamos discrepancias de casing
  // en cualquier parte de la ruta, no solo en el nombre final del archivo).
  const partes = rutaResuelta.split(path.sep);
  let acumulado = partes[0] + path.sep;
  for (let i = 1; i < partes.length; i++) {
    if (!fs.existsSync(acumulado)) return null;
    const entradas = fs.readdirSync(acumulado);
    const real = entradas.find((e) => e.toLowerCase() === partes[i].toLowerCase());
    if (!real) return null;
    acumulado = path.join(acumulado, real);
  }
  return acumulado;
}

const archivos = listarArchivosJS(SRC_DIR);

for (const archivo of archivos) {
  const contenido = fs.readFileSync(archivo, 'utf8');
  let match;
  while ((match = regexImport.exec(contenido)) !== null) {
    const rutaImport = match[1];
    const resuelto = resolverImportado(archivo, rutaImport);
    if (!resuelto) continue; // no es un archivo local resoluble, se ignora

    const real = nombreRealEnDisco(resuelto);
    if (real && real !== resuelto) {
      problemasEncontrados++;
      console.log(`❌ Discrepancia de mayúsculas/minúsculas:`);
      console.log(`   Archivo:   ${path.relative(SRC_DIR, archivo)}`);
      console.log(`   Import:    "${rutaImport}"`);
      console.log(`   Real en disco: ${path.relative(SRC_DIR, real)}`);
      console.log('');
    }
  }
}

if (problemasEncontrados === 0) {
  console.log('✅ No se encontraron discrepancias de mayúsculas/minúsculas en los imports.');
} else {
  console.log(`\nTotal: ${problemasEncontrados} discrepancia(s) encontrada(s).`);
}