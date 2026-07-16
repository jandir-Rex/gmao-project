import { useEffect, useState } from 'react';
import api, { obtenerSesion } from '../services/api';
import AppLayout from '../components/AppLayout';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import {
  Calendar,
  Download,
  ArrowDownCircle,
  ArrowUpCircle,
  Loader2,
  Inbox,
} from 'lucide-react';

function formatearFechaHora(fechaIso) {
  const f = new Date(fechaIso);
  return {
    fecha: f.toLocaleDateString('es-PE', { day: '2-digit', month: '2-digit', year: 'numeric' }),
    hora: f.toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit' }),
  };
}

function hoyISO() {
  const d = new Date();
  const mes = String(d.getMonth() + 1).padStart(2, '0');
  const dia = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${mes}-${dia}`;
}

export default function MovimientosPage() {
  const [movimientos, setMovimientos] = useState([]);
  const [fecha, setFecha] = useState(hoyISO());
  const [verTodos, setVerTodos] = useState(false);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState(null);

  const sesion = obtenerSesion();

  useEffect(() => {
    cargarMovimientos();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fecha, verTodos]);

  async function cargarMovimientos() {
    setCargando(true);
    setError(null);
    try {
      const params = verTodos ? {} : { fecha };
      const { data } = await api.get('/almacen/movimientos', { params });
      setMovimientos(data);
    } catch {
      setError('No se pudieron cargar los movimientos.');
    } finally {
      setCargando(false);
    }
  }

  const entradas = movimientos.filter((m) => m.tipo_movimiento === 'Entrada');
  const salidas = movimientos.filter((m) => m.tipo_movimiento === 'Salida');

  function exportarPDF() {
    const doc = new jsPDF();
    const titulo = verTodos ? 'Reporte de movimientos - Historial completo' : `Reporte de movimientos - ${fecha}`;

    doc.setFontSize(14);
    doc.setTextColor(30, 58, 95);
    doc.text('GMAO · Reporte de Almacén', 14, 16);
    doc.setFontSize(10);
    doc.setTextColor(100);
    doc.text(titulo, 14, 23);
    doc.text(`Generado: ${new Date().toLocaleString('es-PE')} · Por: ${sesion?.nombre || '—'}`, 14, 29);

    doc.setFontSize(10);
    doc.setTextColor(30, 58, 95);
    doc.text(`Entradas: ${entradas.length}   |   Salidas: ${salidas.length}   |   Total: ${movimientos.length}`, 14, 37);

    const filas = movimientos.map((m) => {
      const { fecha: f, hora } = formatearFechaHora(m.fecha);
      return [
        f,
        hora,
        m.tipo_movimiento,
        m.descripcion_repuesto,
        m.cantidad,
        m.nombre_usuario,
        m.nro_ot ? `OT #${m.nro_ot}` : (m.motivo || '—'),
      ];
    });

    autoTable(doc, {
      startY: 43,
      head: [['Fecha', 'Hora', 'Tipo', 'Repuesto', 'Cant.', 'Responsable', 'Motivo / OT']],
      body: filas,
      styles: { fontSize: 8, cellPadding: 2.5 },
      headStyles: { fillColor: [30, 58, 95], textColor: 255 },
      alternateRowStyles: { fillColor: [245, 247, 250] },
      columnStyles: { 4: { halign: 'center' } },
    });

    const nombreArchivo = verTodos
      ? 'reporte_movimientos_completo.pdf'
      : `reporte_movimientos_${fecha}.pdf`;
    doc.save(nombreArchivo);
  }

  return (
    <AppLayout>
      <div className="min-h-screen bg-gray-50">
        <header className="bg-white border-b border-gray-100 px-6 py-4">
          <h1 className="text-lg font-bold text-[#1E3A5F] leading-tight">Movimientos de almacén</h1>
          <p className="text-xs text-gray-400">Reporte de entradas y salidas</p>
        </header>

        <main className="p-6 max-w-6xl mx-auto">
          <div className="flex flex-wrap items-center gap-3 mb-4">
            <div className="relative">
              <Calendar size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
              <input
                type="date"
                value={fecha}
                disabled={verTodos}
                onChange={(e) => setFecha(e.target.value)}
                className="pl-9 pr-3 py-2.5 rounded-xl border border-gray-200 bg-white focus:border-[#1E3A5F] outline-none text-sm disabled:opacity-50"
              />
            </div>

            <button
              onClick={() => setVerTodos((v) => !v)}
              className={`px-4 py-2.5 rounded-xl text-sm font-medium transition ${
                verTodos
                  ? 'bg-[#1E3A5F] text-white'
                  : 'bg-white border border-gray-200 text-gray-700 hover:bg-gray-100'
              }`}
            >
              {verTodos ? 'Viendo historial completo' : 'Ver historial completo'}
            </button>

            <button
              onClick={exportarPDF}
              disabled={cargando || movimientos.length === 0}
              className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#C9A24B] hover:bg-[#B8923D] disabled:opacity-50 text-white text-sm font-semibold transition ml-auto"
            >
              <Download size={15} />
              Exportar PDF
            </button>
          </div>

          <div className="grid grid-cols-3 gap-3 mb-4">
            <div className="bg-white rounded-xl p-4 shadow-sm">
              <p className="text-xs text-gray-400 mb-1">Total movimientos</p>
              <p className="text-2xl font-bold text-[#1E3A5F]">{movimientos.length}</p>
            </div>
            <div className="bg-white rounded-xl p-4 shadow-sm">
              <p className="text-xs text-gray-400 mb-1 flex items-center gap-1">
                <ArrowDownCircle size={12} className="text-emerald-600" /> Entradas
              </p>
              <p className="text-2xl font-bold text-emerald-600">{entradas.length}</p>
            </div>
            <div className="bg-white rounded-xl p-4 shadow-sm">
              <p className="text-xs text-gray-400 mb-1 flex items-center gap-1">
                <ArrowUpCircle size={12} className="text-orange-600" /> Salidas
              </p>
              <p className="text-2xl font-bold text-orange-600">{salidas.length}</p>
            </div>
          </div>

          {error && (
            <div className="bg-red-50 border border-red-100 text-red-700 text-sm rounded-xl p-3 mb-4">
              {error}
            </div>
          )}

          <div className="bg-white rounded-2xl shadow-sm overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 text-gray-500 text-xs uppercase tracking-wide text-left">
                <tr>
                  <th className="px-4 py-3">Fecha / Hora</th>
                  <th className="px-4 py-3">Tipo</th>
                  <th className="px-4 py-3">Repuesto</th>
                  <th className="px-4 py-3 text-right">Cantidad</th>
                  <th className="px-4 py-3">Responsable</th>
                  <th className="px-4 py-3">Motivo / OT</th>
                </tr>
              </thead>
              <tbody>
                {cargando && (
                  <tr>
                    <td colSpan={6} className="px-4 py-10 text-center text-gray-400">
                      <div className="flex flex-col items-center gap-2">
                        <Loader2 size={22} className="animate-spin text-[#1E3A5F]" />
                        <span className="text-xs">Cargando movimientos...</span>
                      </div>
                    </td>
                  </tr>
                )}

                {!cargando && movimientos.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-4 py-10 text-center text-gray-400">
                      <div className="flex flex-col items-center gap-2">
                        <Inbox size={26} className="text-gray-300" />
                        <span className="text-xs">
                          {verTodos ? 'Sin movimientos registrados.' : `Sin movimientos el ${fecha}.`}
                        </span>
                      </div>
                    </td>
                  </tr>
                )}

                {!cargando &&
                  movimientos.map((m) => {
                    const { fecha: f, hora } = formatearFechaHora(m.fecha);
                    const esEntrada = m.tipo_movimiento === 'Entrada';
                    return (
                      <tr key={m.id_movimiento} className="border-t border-gray-100 hover:bg-gray-50/80">
                        <td className="px-4 py-3 text-gray-600">
                          {f} <span className="text-gray-400">· {hora}</span>
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold ${
                              esEntrada ? 'bg-emerald-50 text-emerald-700' : 'bg-orange-50 text-orange-700'
                            }`}
                          >
                            {esEntrada ? <ArrowDownCircle size={11} /> : <ArrowUpCircle size={11} />}
                            {m.tipo_movimiento}
                          </span>
                        </td>
                        <td className="px-4 py-3 font-medium text-gray-800">{m.descripcion_repuesto}</td>
                        <td className="px-4 py-3 text-right font-semibold text-gray-700">{m.cantidad}</td>
                        <td className="px-4 py-3 text-gray-600">{m.nombre_usuario}</td>
                        <td className="px-4 py-3 text-gray-500">
                          {m.nro_ot ? `OT #${m.nro_ot}` : m.motivo || '—'}
                        </td>
                      </tr>
                    );
                  })}
              </tbody>
            </table>
          </div>
        </main>
      </div>
    </AppLayout>
  );
}