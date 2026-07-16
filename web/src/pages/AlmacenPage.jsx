import { useEffect, useMemo, useRef, useState } from 'react';
import api from '../services/api';
import { useNavigate } from 'react-router-dom';
import AppLayout from '../components/AppLayout';
import RepuestoModal from '../components/RepuestoModal';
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
  Loader2,
  Inbox,
  X,
  FileText,
} from 'lucide-react';

export default function AlmacenPage() {
  const [repuestos, setRepuestos] = useState([]);
  const [buscar, setBuscar] = useState('');
  const [soloStockBajo, setSoloStockBajo] = useState(false);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState(null);

  const [ordenCampo, setOrdenCampo] = useState('descripcion');
  const [ordenAsc, setOrdenAsc] = useState(true);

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
        const campos = [r.descripcion, r.marca, r.modelo, r.ubicacion_fisica, r.aplicacion];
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

  function IconoOrden({ campo }) {
    if (ordenCampo !== campo) return <ChevronsUpDown size={13} className="text-gray-300" />;
    return ordenAsc ? (
      <ChevronUp size={13} className="text-[#1E3A5F]" />
    ) : (
      <ChevronDown size={13} className="text-[#1E3A5F]" />
    );
  }

  function EncabezadoOrdenable({ campo, children, alinear = 'left' }) {
    return (
      <th
        onClick={() => cambiarOrden(campo)}
        className={`px-4 py-3 cursor-pointer select-none hover:text-[#1E3A5F] transition ${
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
      <div className="min-h-screen bg-gray-50">
        <header className="bg-white border-b border-gray-100 px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-[#1E3A5F]/10 flex items-center justify-center">
              <Package size={18} className="text-[#1E3A5F]" />
            </div>
            <h1 className="text-lg font-bold text-[#1E3A5F] leading-tight">Almacén</h1>
          </div>
        </header>

        <main className="p-6 max-w-6xl mx-auto">
          <div className="flex flex-wrap items-center gap-3 mb-4">
            <div className="relative flex-1 min-w-[260px]">
              <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                value={buscar}
                onChange={(e) => setBuscar(e.target.value)}
                placeholder="Buscar por descripción, marca, modelo o ubicación..."
                className="w-full pl-10 pr-9 py-2.5 rounded-xl border border-gray-200 bg-white focus:border-[#1E3A5F] outline-none text-sm transition"
              />
              {buscar && (
                <button
                  onClick={() => setBuscar('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                >
                  <X size={15} />
                </button>
              )}
            </div>

            <button
              onClick={() => setSoloStockBajo((v) => !v)}
              className={`flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-sm font-medium transition ${
                soloStockBajo
                  ? 'bg-red-600 text-white shadow-sm shadow-red-200'
                  : 'bg-white border border-gray-200 text-gray-700 hover:bg-gray-100'
              }`}
            >
              <AlertTriangle size={15} />
              {soloStockBajo ? 'Solo stock bajo' : 'Stock bajo'}
            </button>

            <button
              onClick={() => navigate('/almacen/movimientos')}
              className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white border border-gray-200 text-gray-700 text-sm font-medium hover:bg-gray-100 transition"
            >
              <FileText size={15} />
              Movimientos
            </button>

            <button
              onClick={abrirSelectorArchivo}
              disabled={importando}
              className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white border border-gray-200 text-gray-700 text-sm font-medium hover:bg-gray-100 disabled:opacity-60 transition"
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
              className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#C9A24B] hover:bg-[#B8923D] text-white text-sm font-semibold shadow-sm shadow-[#C9A24B]/30 transition"
            >
              <Plus size={16} />
              Nuevo repuesto
            </button>
          </div>

          {!cargando && (
            <p className="text-xs text-gray-400 mb-3">
              {repuestosVisibles.length} repuesto{repuestosVisibles.length === 1 ? '' : 's'}
              {buscar && ` · filtrado por "${buscar}"`}
            </p>
          )}

          {resultadoImport && (
            <div
              className={`text-sm rounded-xl p-3 mb-4 border ${
                resultadoImport.ok
                  ? 'bg-green-50 border-green-100 text-green-700'
                  : 'bg-red-50 border-red-100 text-red-700'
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
            <div className="bg-red-50 border border-red-100 text-red-700 text-sm rounded-xl p-3 mb-4">
              {error}
            </div>
          )}

          <div className="bg-white rounded-2xl shadow-sm overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 text-gray-500 text-xs uppercase tracking-wide">
                <tr>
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
                    <td colSpan={6} className="px-4 py-10 text-center text-gray-400">
                      <div className="flex flex-col items-center gap-2">
                        <Loader2 size={22} className="animate-spin text-[#1E3A5F]" />
                        <span className="text-xs">Cargando repuestos...</span>
                      </div>
                    </td>
                  </tr>
                )}

                {!cargando && repuestosVisibles.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-4 py-10 text-center text-gray-400">
                      <div className="flex flex-col items-center gap-2">
                        <Inbox size={26} className="text-gray-300" />
                        <span className="text-xs">
                          {buscar ? `Sin resultados para "${buscar}"` : 'No hay repuestos para mostrar.'}
                        </span>
                      </div>
                    </td>
                  </tr>
                )}

                {!cargando &&
                  repuestosVisibles.map((r) => {
                    const stockBajo = r.stock_actual <= r.stock_minimo;
                    return (
                      <tr key={r.id_repuesto} className="border-t border-gray-100 hover:bg-gray-50/80 transition">
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2.5">
                            <div className="w-8 h-8 rounded-lg bg-[#1E3A5F]/8 flex items-center justify-center shrink-0">
                              <Package size={14} className="text-[#1E3A5F]" />
                            </div>
                            <span className="font-medium text-gray-800">{r.descripcion}</span>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-gray-500">
                          {[r.marca, r.modelo].filter(Boolean).join(' / ') || '—'}
                        </td>
                        <td className="px-4 py-3 text-gray-500">{r.ubicacion_fisica || '—'}</td>
                        <td className="px-4 py-3 text-right">
                          <span
                            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold ${
                              stockBajo ? 'bg-red-50 text-red-600' : 'bg-emerald-50 text-emerald-700'
                            }`}
                          >
                            {stockBajo && <AlertTriangle size={11} />}
                            {r.stock_actual} {r.unidad_medida}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right text-gray-400">{r.stock_minimo}</td>
                        <td className="px-4 py-3 text-right">
                          <button
                            onClick={() => abrirEditar(r)}
                            className="inline-flex items-center gap-1 text-[#1E3A5F] hover:underline text-sm font-medium"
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
          </div>
        </main>

        {modalAbierto && (
          <RepuestoModal repuesto={repuestoEditando} onClose={cerrarModal} onGuardado={manejarGuardado} />
        )}
      </div>
    </AppLayout>
  );
}