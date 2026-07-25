import { useEffect, useRef, useState } from 'react';
import api from '../services/api';
import { Loader2, X, Printer } from 'lucide-react';

// Uso: <ChecklistPreview maquina={m} items={arrayPlanoDeItems} titulo="Chequeo Semanal" onClose={...} />
export default function ChecklistPreview({ maquina, items, titulo, onClose }) {
  const [tiposResultado, setTiposResultado] = useState([]);
  const [cargando, setCargando] = useState(true);
  const contenidoRef = useRef(null);

  useEffect(() => {
    api.get('/tipos-resultado')
      .then(({ data }) => setTiposResultado(data))
      .finally(() => setCargando(false));
  }, []);

  const itemsActivos = (items || []).filter((it) => it.activo === undefined || it.activo);

  const componentes = [];
  const indice = {};
  for (const it of itemsActivos) {
    if (!(it.componente in indice)) {
      indice[it.componente] = [];
      componentes.push([it.componente, indice[it.componente]]);
    }
    indice[it.componente].push(it);
  }

  function imprimir() {
    window.print();
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 print:p-0 print:static">
      <div className="absolute inset-0 bg-black/60 print:hidden" onClick={onClose} />

      <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-4xl max-h-[92vh] overflow-y-auto print:shadow-none print:max-h-none print:max-w-none print:rounded-none">
        <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-3 flex items-center justify-between z-10 print:hidden">
          <h2 className="text-sm font-bold text-gray-700">
            Vista previa · {titulo || 'Hoja de Chequeo'}
          </h2>
          <div className="flex items-center gap-3">
            <button
              onClick={imprimir}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gray-800 hover:bg-gray-700 text-white text-xs font-semibold transition"
            >
              <Printer size={13} />
              Imprimir
            </button>
            <button onClick={onClose} className="text-gray-400 hover:text-gray-700">
              <X size={20} />
            </button>
          </div>
        </div>

        <div ref={contenidoRef} className="printable-area p-6 text-black" style={{ fontFamily: 'Arial, sans-serif' }}>
          <table className="w-full border-collapse" style={{ border: '2px solid black' }}>
            <tbody>
              <tr>
                <td
                  colSpan={2 + tiposResultado.length}
                  className="text-center font-bold py-2"
                  style={{ border: '1px solid black', fontSize: '14px' }}
                >
                  {titulo || 'HOJA DE CHEQUEO'}
                </td>
              </tr>

              <tr>
                <td colSpan={Math.ceil((1 + tiposResultado.length) / 2)} className="px-2 py-1 text-xs" style={{ border: '1px solid black' }}>
                  <strong>Código de equipo:</strong> {maquina.id_maquina}
                </td>
                <td colSpan={Math.floor((1 + tiposResultado.length) / 2)} className="px-2 py-1 text-xs" style={{ border: '1px solid black' }}>
                  <strong>Responsable:</strong> ________________________
                </td>
              </tr>
              <tr>
                <td colSpan={Math.ceil((1 + tiposResultado.length) / 2)} className="px-2 py-1 text-xs" style={{ border: '1px solid black' }}>
                  <strong>Nombre del equipo:</strong> {maquina.nombre}
                </td>
                <td colSpan={Math.floor((1 + tiposResultado.length) / 2)} className="px-2 py-1 text-xs" style={{ border: '1px solid black' }}>
                  <strong>Frecuencia:</strong> ________________________
                </td>
              </tr>
              <tr>
                <td colSpan={Math.ceil((1 + tiposResultado.length) / 2)} className="px-2 py-1 text-xs" style={{ border: '1px solid black' }}>
                  <strong>Ambiente:</strong> {maquina.nombre_ambiente || '—'}
                </td>
                <td colSpan={Math.floor((1 + tiposResultado.length) / 2)} className="px-2 py-1 text-xs" style={{ border: '1px solid black' }}>
                  <strong>Fecha:</strong> ____ / ____ / ________
                </td>
              </tr>

              {cargando ? (
                <tr>
                  <td colSpan={2 + tiposResultado.length} className="text-center py-8">
                    <Loader2 size={20} className="animate-spin text-gray-400 mx-auto" />
                  </td>
                </tr>
              ) : (
                <>
                  <tr>
                    <td
                      className="px-2 py-1 text-[10px] align-bottom"
                      style={{ border: '1px solid black', width: '35%' }}
                    >
                      Marcar los casilleros de la derecha que describan la condición de los componentes
                    </td>
                    {tiposResultado.map((tr) => (
                      <td
                        key={tr.id_resultado}
                        className="text-center align-bottom font-semibold"
                        style={{
                          border: '1px solid black',
                          fontSize: '9px',
                          writingMode: 'vertical-rl',
                          transform: 'rotate(180deg)',
                          height: '95px',
                          padding: '3px',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {tr.nombre}
                      </td>
                    ))}
                  </tr>

                  {componentes.length === 0 && (
                    <tr>
                      <td colSpan={1 + tiposResultado.length} className="text-center py-6 text-gray-400 text-xs" style={{ border: '1px solid black' }}>
                        Esta hoja no tiene ítems.
                      </td>
                    </tr>
                  )}

                  {componentes.map(([componente, lista]) => (
                    <>
                      <tr key={`c-${componente}`}>
                        <td
                          colSpan={1 + tiposResultado.length}
                          className="px-2 py-0.5 font-bold text-xs"
                          style={{ border: '1px solid black' }}
                        >
                          {componente}
                        </td>
                      </tr>
                      {lista.map((it) => (
                        <tr key={it.id_item}>
                          <td className="px-2 py-0.5 text-xs" style={{ border: '1px solid black' }}>
                            {it.item}
                          </td>
                          {tiposResultado.map((tr) => (
                            <td key={tr.id_resultado} className="text-center" style={{ border: '1px solid black' }}>
                              &nbsp;
                            </td>
                          ))}
                        </tr>
                      ))}
                    </>
                  ))}

                  <tr>
                    <td colSpan={1 + tiposResultado.length} className="px-2 py-1 font-bold text-xs" style={{ border: '1px solid black' }}>
                      Comentarios Adicionales:
                    </td>
                  </tr>
                  <tr>
                    <td colSpan={1 + tiposResultado.length} style={{ border: '1px solid black', height: '60px' }}></td>
                  </tr>
                </>
              )}
            </tbody>
          </table>

          <p className="text-[10px] text-gray-400 mt-3 text-center print:hidden">
            Vista previa de la plantilla. Responsable, Frecuencia y Fecha se completan al asignar.
          </p>
        </div>
      </div>
    </div>
  );
}