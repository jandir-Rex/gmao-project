import { useEffect, useMemo, useRef, useState } from 'react';
import api from '../services/api';
import { useNavigate } from 'react-router-dom';
import AppLayout from '../components/AppLayout';
import RepuestoModal from '../components/RepuestoModal';
import { usePaleta } from '../context/paleta';
import {
  Search,
  AlertTriangle,
  Upload,
  Plus,
  Pencil,
  Package,
  ChevronUp,
  ChevronDown,
  ChevronsUpDown,
  ChevronLeft,
  ChevronRight,
  Loader2,
  Inbox,
  X,
  FileText,
  Wrench,
} from 'lucide-react';

const FILAS_POR_PAGINA = 25;

export default function AlmacenPage() {
  const p = usePaleta();
  const [repuestos, setRepuestos] = useState([]);
  const [buscar, setBuscar] = useState('');
  const [soloStockBajo, setSoloStockBajo] = useState(false);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState(null);

  const [ordenCampo, setOrdenCampo] = useState('descripcion');
  const [ordenAsc, setOrdenAsc] = useState(true);

  const [paginaActual, setPaginaActual] = useState(1);

  const [modalAbierto, setModalAbierto] = useState(false);
  const [repuestoEditando, setRepuestoEditando] = useState(null);

  const [importando, setImportando] = useState(false);
  const [resultadoImport, setResultadoImport] = useState(null);
  const inputArchivoRef = useRef(null);

  const navigate = useNavigate();

  useEffect(() => {
    cargarRepuestos();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [soloStockBajo]);

  // Cada vez que cambia la busqueda, el filtro o el orden, volvemos a la pagina 1
  useEffect(() => {
    setPaginaActual(1);
  }, [buscar, soloStockBajo, ordenCampo, ordenAsc]);

  async function cargarRepuestos() {
    setCargando(true);
    setError(null);
    try {
      const endpoint = soloStockBajo ? '/almacen/bajo-stock' : '/almacen';
      const { data } = await api.get(endpoint);
      setRepuestos(data);
    } catch {
      setError('No se pudo cargar el almacén. Revisa que el backend esté corriendo.');
    } finally {
      setCargando(false);
    }
  }

  function abrirCrear() {
    setRepuestoEditando(null);
    setModalAbierto(true);
  }

  function abrirEditar(repuesto) {
    setRepuestoEditando(repuesto);
    setModalAbierto(true);
  }

  function cerrarModal() {
    setModalAbierto(false);
    setRepuestoEditando(null);
  }

  function manejarGuardado() {
    cerrarModal();
    cargarRepuestos();
  }

  function abrirSelectorArchivo() {
    setResultadoImport(null);
    inputArchivoRef.current?.click();
  }

  async function manejarArchivoSeleccionado(e) {
    const archivo = e.target.files?.[0];
    if (!archivo) return;

    setImportando(true);
    setResultadoImport(null);
    setError(null);

    const formData = new FormData();
    formData.append('archivo', archivo);

    try {
      const { data } = await api.post('/almacen/importar', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setResultadoImport({
        ok: true,
        procesadas: data.filas_procesadas ?? data.procesadas ?? 0,
        errores: data.filas_con_error ?? data.errores ?? 0,
      });
      cargarRepuestos();
    } catch (err) {
      setResultadoImport({
        ok: false,
        mensaje: err.response?.data?.error || 'Error al importar el archivo',
      });
    } finally {
      setImportando(false);
      e.target.value = '';
    }
  }

  function cambiarOrden(campo) {
    if (ordenCampo === campo) {
      setOrdenAsc((prev) => !prev);
    } else {
      setOrdenCampo(campo);
      setOrdenAsc(true);
    }
  }

  const repuestosVisibles = useMemo(() => {
    const texto = buscar.trim().toLowerCase();

    let lista = repuestos;
    if (texto) {
      lista = repuestos.filter((r) => {
        const campos = [r.codigo, r.descripcion, r.marca, r.modelo, r.ubicacion_fisica, r.aplicacion];
        return campos.some((c) => c && c.toLowerCase().includes(texto));
      });
    }

    const listaOrdenada = [...lista].sort((a, b) => {
      let valA = a[ordenCampo];
      let valB = b[ordenCampo];

      if (ordenCampo === 'stock_actual' || ordenCampo === 'stock_minimo') {
        valA = Number(valA) || 0;
        valB = Number(valB) || 0;
        return ordenAsc ? valA - valB : valB - valA;
      }

      valA = (valA || '').toString().toLowerCase();
      valB = (valB || '').toString().toLowerCase();
      if (valA < valB) return ordenAsc ? -1 : 1;
      if (valA > valB) return ordenAsc ? 1 : -1;
      return 0;
    });

    return listaOrdenada;
  }, [repuestos, buscar, ordenCampo, ordenAsc]);

  const totalPaginas = Math.max(1, Math.ceil(repuestosVisibles.length / FILAS_POR_PAGINA));

  const repuestosPagina = useMemo(() => {
    const inicio = (paginaActual - 1) * FILAS_POR_PAGINA;
    return repuestosVisibles.slice(inicio, inicio + FILAS_POR_PAGINA);
  }, [repuestosVisibles, paginaActual]);

  function irAPagina(n) {
    const pagina = Math.min(Math.max(1, n), totalPaginas);
    setPaginaActual(pagina);
  }

  function IconoOrden({ campo }) {
    if (ordenCampo !== campo) return <ChevronsUpDown size={13} className={p.textoTenue} />;
    return ordenAsc ? (
      <ChevronUp size={13} className="text-[#A78BFA]" />
    ) : (
      <ChevronDown size={13} className="text-[#A78BFA]" />
    );
  }

  function EncabezadoOrdenable({ campo, children, alinear = 'left' }) {
    return (
      <th
        onClick={() => cambiarOrden(campo)}
        className={`px-4 py-3 cursor-pointer select-none ${p.hoverTexto} transition ${
          alinear === 'right' ? 'text-right' : 'text-left'
        }`}
      >
        <span className={`inline-flex items-center gap-1 ${alinear === 'right' ? 'flex-row-reverse' : ''}`}>
          {children}
          <IconoOrden campo={campo} />
        </span>
      </th>
    );
  }

  return (
    <AppLayout>
      <div className="min-h-screen" style={{ background: p.fondoPagina }}>
        <header className={`relative px-6 py-4 flex items-center justify-between border-b ${p.borde}`}>
          <div className="absolute bottom-0 left-0 w-full h-[2px]" style={{ background: p.lineaAcento }} />
          <div className="flex items-center gap-3">
            <div className={`w-9 h-9 rounded-xl ${p.tarjeta} flex items-center justify-center`}>
              <Package size={18} className={p.textoPrincipal} />
            </div>
            <h1 className={`text-lg font-bold ${p.textoPrincipal} leading-tight`}>Almacén</h1>
          </div>
        </header>

        <main className="p-6 max-w-6xl mx-auto">
          <div className="flex flex-wrap items-center gap-3 mb-4">
            <div className="relative flex-1 min-w-[260px]">
              <Search size={16} className={`absolute left-3.5 top-1/2 -translate-y-1/2 ${p.textoTerciario}`} />
              <input
                type="text"
                value={buscar}
                onChange={(e) => setBuscar(e.target.value)}
                placeholder="Buscar por código, descripción, marca, modelo o ubicación..."
                className={`w-full pl-10 pr-9 py-2.5 rounded-xl border ${p.inputBorde} ${p.inputFondo} ${p.inputTexto} ${p.inputPlaceholder} focus:border-[#7C3AED] outline-none text-sm transition`}
              />
              {buscar && (
                <button
                  onClick={() => setBuscar('')}
                  className={`absolute right-3 top-1/2 -translate-y-1/2 ${p.textoTerciario} ${p.hoverTexto}`}
                >
                  <X size={15} />
                </button>
              )}
            </div>

            <button
              onClick={() => setSoloStockBajo((v) => !v)}
              className={`flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-sm font-medium transition ${
                soloStockBajo
                  ? 'bg-red-500 text-white shadow-sm shadow-red-900/40'
                  : `${p.tarjeta} border ${p.borde} ${p.textoSecundario} ${p.hoverFondo} ${p.hoverTexto}`
              }`}
            >
              <AlertTriangle size={15} />
              {soloStockBajo ? 'Solo stock bajo' : 'Stock bajo'}
            </button>

            <button
              onClick={() => navigate('/almacen/herramientas')}
              className={`flex items-center gap-1.5 px-4 py-2.5 rounded-xl ${p.tarjeta} border ${p.borde} ${p.textoSecundario} text-sm font-medium ${p.hoverFondo} ${p.hoverTexto} transition`}
            >
              <Wrench size={15} />
              Herramientas
            </button>

            <button
              onClick={() => navigate('/almacen/movimientos')}
              className={`flex items-center gap-1.5 px-4 py-2.5 rounded-xl ${p.tarjeta} border ${p.borde} ${p.textoSecundario} text-sm font-medium ${p.hoverFondo} ${p.hoverTexto} transition`}
            >
              <FileText size={15} />
              Movimientos
            </button>

            <button
              onClick={abrirSelectorArchivo}
              disabled={importando}
              className={`flex items-center gap-1.5 px-4 py-2.5 rounded-xl ${p.tarjeta} border ${p.borde} ${p.textoSecundario} text-sm font-medium ${p.hoverFondo} ${p.hoverTexto} disabled:opacity-60 transition`}
            >
              {importando ? <Loader2 size={15} className="animate-spin" /> : <Upload size={15} />}
              {importando ? 'Importando...' : 'Importar Excel'}
            </button>
            <input
              ref={inputArchivoRef}
              type="file"
              accept=".xlsx,.xls"
              className="hidden"
              onChange={manejarArchivoSeleccionado}
            />

            <button
              onClick={abrirCrear}
              className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-white text-sm font-semibold shadow-sm transition hover:opacity-90"
              style={{ background: p.botonPrimario, boxShadow: p.sombraBotonPrimario }}
            >
              <Plus size={16} />
              Nuevo repuesto
            </button>
          </div>

          {!cargando && (
            <p className={`text-xs ${p.textoTerciario} mb-3`}>
              {repuestosVisibles.length} repuesto{repuestosVisibles.length === 1 ? '' : 's'}
              {buscar && ` · filtrado por "${buscar}"`}
            </p>
          )}

          {resultadoImport && (
            <div
              className={`text-sm rounded-xl p-3 mb-4 border ${
                resultadoImport.ok
                  ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-500'
                  : 'bg-red-500/10 border-red-500/30 text-red-400'
              }`}
            >
              {resultadoImport.ok
                ? `Importación completa: ${resultadoImport.procesadas} filas procesadas${
                    resultadoImport.errores ? `, ${resultadoImport.errores} con error` : ''
                  }.`
                : resultadoImport.mensaje}
            </div>
          )}

          {error && (
            <div className="bg-red-500/10 border border-red-500/30 text-red-400 text-sm rounded-xl p-3 mb-4">
              {error}
            </div>
          )}

          <div className={`${p.tarjeta} border ${p.borde} rounded-2xl overflow-hidden`}>
            <table className="w-full text-sm">
              <thead className={`${p.tarjeta} ${p.textoTerciario} text-xs uppercase tracking-wide`}>
                <tr>
                  <EncabezadoOrdenable campo="codigo">Código</EncabezadoOrdenable>
                  <EncabezadoOrdenable campo="descripcion">Descripción</EncabezadoOrdenable>
                  <EncabezadoOrdenable campo="marca">Marca / Modelo</EncabezadoOrdenable>
                  <EncabezadoOrdenable campo="ubicacion_fisica">Ubicación</EncabezadoOrdenable>
                  <EncabezadoOrdenable campo="stock_actual" alinear="right">
                    Stock
                  </EncabezadoOrdenable>
                  <EncabezadoOrdenable campo="stock_minimo" alinear="right">
                    Mínimo
                  </EncabezadoOrdenable>
                  <th className="px-4 py-3 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {cargando && (
                  <tr>
                    <td colSpan={7} className={`px-4 py-10 text-center ${p.textoTerciario}`}>
                      <div className="flex flex-col items-center gap-2">
                        <Loader2 size={22} className={`animate-spin ${p.textoPrincipal}`} />
                        <span className="text-xs">Cargando repuestos...</span>
                      </div>
                    </td>
                  </tr>
                )}

                {!cargando && repuestosVisibles.length === 0 && (
                  <tr>
                    <td colSpan={7} className={`px-4 py-10 text-center ${p.textoTerciario}`}>
                      <div className="flex flex-col items-center gap-2">
                        <Inbox size={26} className={p.textoTenue} />
                        <span className="text-xs">
                          {buscar ? `Sin resultados para "${buscar}"` : 'No hay repuestos para mostrar.'}
                        </span>
                      </div>
                    </td>
                  </tr>
                )}

                {!cargando &&
                  repuestosPagina.map((r) => {
                    const stockBajo = r.stock_actual <= r.stock_minimo;
                    return (
                      <tr key={r.id_repuesto} className={`border-t ${p.borde} ${p.tarjetaHover} transition`}>
                        <td className={`px-4 py-3 font-mono text-xs ${p.textoSecundario}`}>{r.codigo || '—'}</td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2.5">
                            <div className={`w-8 h-8 rounded-lg ${p.tarjeta} flex items-center justify-center shrink-0`}>
                              {r.es_herramienta ? (
                                <Wrench size={14} className="text-orange-500" />
                              ) : (
                                <Package size={14} className={p.textoPrincipal} />
                              )}
                            </div>
                            <span className={`font-medium ${p.textoPrincipal}`}>{r.descripcion}</span>
                          </div>
                        </td>
                        <td className={`px-4 py-3 ${p.textoSecundario}`}>
                          {[r.marca, r.modelo].filter(Boolean).join(' / ') || '—'}
                        </td>
                        <td className={`px-4 py-3 ${p.textoSecundario}`}>{r.ubicacion_fisica || '—'}</td>
                        <td className="px-4 py-3 text-right">
                          <span
                            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold ${
                              stockBajo ? 'bg-red-500/10 text-red-500' : 'bg-emerald-500/10 text-emerald-500'
                            }`}
                          >
                            {stockBajo && <AlertTriangle size={11} />}
                            {r.stock_actual} {r.unidad_medida}
                          </span>
                        </td>
                        <td className={`px-4 py-3 text-right ${p.textoTerciario}`}>{r.stock_minimo}</td>
                        <td className="px-4 py-3 text-right">
                          <button
                            onClick={() => abrirEditar(r)}
                            className="inline-flex items-center gap-1 text-[#7C3AED] hover:underline text-sm font-medium"
                          >
                            <Pencil size={13} />
                            Editar
                          </button>
                        </td>
                      </tr>
                    );
                  })}
              </tbody>
            </table>

            {/* Paginacion */}
            {!cargando && repuestosVisibles.length > 0 && (
              <div className={`flex items-center justify-between px-4 py-3 border-t ${p.borde}`}>
                <p className={`text-xs ${p.textoTerciario}`}>
                  Página {paginaActual} de {totalPaginas}
                  <span className="hidden sm:inline">
                    {' '}
                    · mostrando {repuestosPagina.length} de {repuestosVisibles.length}
                  </span>
                </p>
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => irAPagina(paginaActual - 1)}
                    disabled={paginaActual === 1}
                    className={`p-2 rounded-lg ${p.textoSecundario} ${p.hoverFondo} ${p.hoverTexto} disabled:opacity-30 disabled:hover:bg-transparent transition`}
                  >
                    <ChevronLeft size={16} />
                  </button>

                  {generarNumerosPagina(paginaActual, totalPaginas).map((n, i) =>
                    n === '...' ? (
                      <span key={`dots-${i}`} className={`px-2 ${p.textoTenue} text-sm`}>
                        …
                      </span>
                    ) : (
                      <button
                        key={n}
                        onClick={() => irAPagina(n)}
                        className={`w-8 h-8 rounded-lg text-sm font-medium transition ${
                          n === paginaActual ? 'text-white' : `${p.textoTerciario} ${p.hoverFondo} ${p.hoverTexto}`
                        }`}
                        style={n === paginaActual ? { background: p.botonPrimario } : undefined}
                      >
                        {n}
                      </button>
                    )
                  )}

                  <button
                    onClick={() => irAPagina(paginaActual + 1)}
                    disabled={paginaActual === totalPaginas}
                    className={`p-2 rounded-lg ${p.textoSecundario} ${p.hoverFondo} ${p.hoverTexto} disabled:opacity-30 disabled:hover:bg-transparent transition`}
                  >
                    <ChevronRight size={16} />
                  </button>
                </div>
              </div>
            )}
          </div>
        </main>

        {modalAbierto && (
          <RepuestoModal repuesto={repuestoEditando} onClose={cerrarModal} onGuardado={manejarGuardado} />
        )}
      </div>
    </AppLayout>
  );
}

// Genera la lista de numeros de pagina a mostrar, con "..." cuando hay muchas paginas
function generarNumerosPagina(actual, total) {
  const rango = 1;
  const paginas = [];

  for (let i = 1; i <= total; i++) {
    const cercaDelInicio = i <= 2;
    const cercaDelFinal = i > total - 2;
    const cercaDeLaActual = Math.abs(i - actual) <= rango;

    if (cercaDelInicio || cercaDelFinal || cercaDeLaActual) {
      paginas.push(i);
    } else if (paginas[paginas.length - 1] !== '...') {
      paginas.push('...');
    }
  }

  return paginas;
}