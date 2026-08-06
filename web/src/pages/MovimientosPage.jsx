import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api, { obtenerSesion } from '../services/api';
import AppLayout from '../components/AppLayout';
import { usePaleta } from '../context/paleta';
import { jsPDF } from 'jspdf';
import { autoTable } from 'jspdf-autotable';
import {
  Calendar,
  Download,
  ArrowDownCircle,
  ArrowUpCircle,
  Loader2,
  Inbox,
  ArrowLeft,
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
  const p = usePaleta();
  const [movimientos, setMovimientos] = useState([]);
  const [fecha, setFecha] = useState(hoyISO());
  const [verTodos, setVerTodos] = useState(false);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState(null);

  const sesion = obtenerSesion();
  const navigate = useNavigate();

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
    try {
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

      // Se usa descarga manual (Blob + <a download>) en vez de doc.save()
      // interno de jsPDF: en este entorno, algo bloqueaba en silencio el
      // metodo de descarga interno de la libreria. Este patron sí funciona.
      const blob = doc.output('blob');
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = nombreArchivo;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    } catch (error) {
      console.error('Error al exportar PDF:', error);
      alert('Error al generar el PDF: ' + error.message);
    }
  }

  return (
    <AppLayout>
      <div className="min-h-screen" style={{ background: p.fondoPagina }}>
        <header className={`relative px-6 py-4 border-b ${p.borde}`}>
          <div className="absolute bottom-0 left-0 w-full h-[2px]" style={{ background: p.lineaAcento }} />
          <div className="flex items-center gap-3">
            <button
              onClick={() => navigate('/almacen')}
              className={`w-9 h-9 rounded-xl ${p.tarjeta} border ${p.borde} flex items-center justify-center ${p.textoSecundario} ${p.hoverFondo} ${p.hoverTexto} transition shrink-0`}
            >
              <ArrowLeft size={16} />
            </button>
            <div>
              <h1 className={`text-lg font-bold ${p.textoPrincipal} leading-tight`}>Movimientos de almacén</h1>
              <p className={`text-xs ${p.textoTerciario}`}>Reporte de entradas y salidas</p>
            </div>
          </div>
        </header>

        <main className="p-6 max-w-6xl mx-auto">
          <div className="flex flex-wrap items-center gap-3 mb-4">
            <div className="relative">
              <Calendar size={15} className={`absolute left-3.5 top-1/2 -translate-y-1/2 ${p.textoTerciario} pointer-events-none`} />
              <input
                type="date"
                value={fecha}
                disabled={verTodos}
                onChange={(e) => setFecha(e.target.value)}
                className={`pl-9 pr-3 py-2.5 rounded-xl border ${p.inputBorde} ${p.inputFondo} ${p.inputTexto} focus:border-[#7C3AED] outline-none text-sm disabled:opacity-40 ${p.colorScheme}`}
              />
            </div>

            <button
              onClick={() => setVerTodos((v) => !v)}
              className={`px-4 py-2.5 rounded-xl text-sm font-medium transition ${
                verTodos
                  ? 'text-white'
                  : `${p.tarjeta} border ${p.borde} ${p.textoSecundario} ${p.hoverFondo} ${p.hoverTexto}`
              }`}
              style={verTodos ? { background: p.botonPrimario } : undefined}
            >
              {verTodos ? 'Viendo historial completo' : 'Ver historial completo'}
            </button>

            <button
              onClick={exportarPDF}
              disabled={cargando || movimientos.length === 0}
              className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl disabled:opacity-40 text-white text-sm font-semibold transition ml-auto hover:opacity-90"
              style={{ background: p.botonPrimario, boxShadow: p.sombraBotonPrimario }}
            >
              <Download size={15} />
              Exportar PDF
            </button>
          </div>

          <div className="grid grid-cols-3 gap-3 mb-4">
            <div className={`${p.tarjeta} border ${p.borde} rounded-xl p-4`}>
              <p className={`text-xs ${p.textoTerciario} mb-1`}>Total movimientos</p>
              <p className={`text-2xl font-bold ${p.textoPrincipal}`}>{movimientos.length}</p>
            </div>
            <div className={`${p.tarjeta} border ${p.borde} rounded-xl p-4`}>
              <p className={`text-xs ${p.textoTerciario} mb-1 flex items-center gap-1`}>
                <ArrowDownCircle size={12} className="text-emerald-500" /> Entradas
              </p>
              <p className="text-2xl font-bold text-emerald-500">{entradas.length}</p>
            </div>
            <div className={`${p.tarjeta} border ${p.borde} rounded-xl p-4`}>
              <p className={`text-xs ${p.textoTerciario} mb-1 flex items-center gap-1`}>
                <ArrowUpCircle size={12} className="text-orange-500" /> Salidas
              </p>
              <p className="text-2xl font-bold text-orange-500">{salidas.length}</p>
            </div>
          </div>

          {error && (
            <div className="bg-red-500/10 border border-red-500/30 text-red-400 text-sm rounded-xl p-3 mb-4">
              {error}
            </div>
          )}

          <div className={`${p.tarjeta} border ${p.borde} rounded-2xl overflow-hidden`}>
            <table className="w-full text-sm">
              <thead className={`${p.tarjeta} ${p.textoTerciario} text-xs uppercase tracking-wide text-left`}>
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
                    <td colSpan={6} className={`px-4 py-10 text-center ${p.textoTerciario}`}>
                      <div className="flex flex-col items-center gap-2">
                        <Loader2 size={22} className={`animate-spin ${p.textoPrincipal}`} />
                        <span className="text-xs">Cargando movimientos...</span>
                      </div>
                    </td>
                  </tr>
                )}

                {!cargando && movimientos.length === 0 && (
                  <tr>
                    <td colSpan={6} className={`px-4 py-10 text-center ${p.textoTerciario}`}>
                      <div className="flex flex-col items-center gap-2">
                        <Inbox size={26} className={p.textoTenue} />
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
                      <tr key={m.id_movimiento} className={`border-t ${p.borde} ${p.tarjetaHover}`}>
                        <td className={`px-4 py-3 ${p.textoSecundario}`}>
                          {f} <span className={p.textoTenue}>· {hora}</span>
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold ${
                              esEntrada ? 'bg-emerald-500/10 text-emerald-500' : 'bg-orange-500/10 text-orange-500'
                            }`}
                          >
                            {esEntrada ? <ArrowDownCircle size={11} /> : <ArrowUpCircle size={11} />}
                            {m.tipo_movimiento}
                          </span>
                        </td>
                        <td className={`px-4 py-3 font-medium ${p.textoPrincipal}`}>{m.descripcion_repuesto}</td>
                        <td className={`px-4 py-3 text-right font-semibold ${p.textoSecundario}`}>{m.cantidad}</td>
                        <td className={`px-4 py-3 ${p.textoSecundario}`}>{m.nombre_usuario}</td>
                        <td className={`px-4 py-3 ${p.textoTerciario}`}>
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