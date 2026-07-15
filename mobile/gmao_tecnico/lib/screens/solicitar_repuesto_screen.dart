import 'dart:async';
import 'package:flutter/material.dart';
import '../services/api_service.dart';

class SolicitarRepuestoScreen extends StatefulWidget {
  final int nroOt;

  const SolicitarRepuestoScreen({super.key, required this.nroOt});

  @override
  State<SolicitarRepuestoScreen> createState() => _SolicitarRepuestoScreenState();
}

class _SolicitarRepuestoScreenState extends State<SolicitarRepuestoScreen> {
  final _busquedaController = TextEditingController();
  Timer? _debounce;
  List<dynamic> _resultados = [];
  bool _buscando = false;
  bool _guardando = false;
  final Set<int> _reportados = {};

  final Map<int, Map<String, dynamic>> _seleccionados = {};

  static const _colorPrimario = Color(0xFF1E3A5F);
  static const _colorFondo = Color(0xFFF4F6F9);

  void _onBusquedaCambio(String texto) {
    if (_debounce?.isActive ?? false) _debounce!.cancel();

    if (texto.trim().isEmpty) {
      setState(() {
        _resultados = [];
      });
      return;
    }

    _debounce = Timer(const Duration(milliseconds: 400), () async {
      setState(() {
        _buscando = true;
      });
      try {
        final resultados = await ApiService.buscarRepuestos(texto);
        setState(() {
          _resultados = resultados;
        });
      } catch (e) {
        setState(() {
          _resultados = [];
        });
      } finally {
        setState(() {
          _buscando = false;
        });
      }
    });
  }

  void _agregarRepuesto(dynamic repuesto) {
    final id = repuesto['id_repuesto'] as int;
    setState(() {
      if (!_seleccionados.containsKey(id)) {
        _seleccionados[id] = {
          'id_repuesto': id,
          'descripcion': repuesto['descripcion'],
          'unidad_medida': repuesto['unidad_medida'],
          'cantidad_usada': 1,
        };
      }
      _busquedaController.clear();
      _resultados = [];
    });
    FocusScope.of(context).unfocus();
  }

  Future<void> _reportarFalta(dynamic repuesto) async {
    final id = repuesto['id_repuesto'] as int;
    try {
      await ApiService.reportarFaltaRepuesto(id);
      setState(() {
        _reportados.add(id);
      });
      _mostrarMensaje('Reportado: sin stock de "${repuesto['descripcion']}"');
    } catch (e) {
      _mostrarMensaje(e.toString().replaceAll('Exception: ', ''), esError: true);
    }
  }

  void _cambiarCantidad(int idRepuesto, int delta) {
    setState(() {
      final actual = _seleccionados[idRepuesto]!['cantidad_usada'] as int;
      final nueva = actual + delta;
      if (nueva <= 0) {
        _seleccionados.remove(idRepuesto);
      } else {
        _seleccionados[idRepuesto]!['cantidad_usada'] = nueva;
      }
    });
  }

  void _mostrarMensaje(String texto, {bool esError = false}) {
    if (!mounted) return;
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Text(texto),
        backgroundColor: esError ? Colors.red.shade700 : Colors.grey.shade900,
        behavior: SnackBarBehavior.floating,
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
        margin: const EdgeInsets.all(12),
      ),
    );
  }

  Future<void> _guardar() async {
    if (_seleccionados.isEmpty) {
      Navigator.of(context).pop();
      return;
    }

    setState(() => _guardando = true);
    try {
      final lista = _seleccionados.values
          .map((r) => {'id_repuesto': r['id_repuesto'], 'cantidad_usada': r['cantidad_usada']})
          .toList();
      await ApiService.registrarRepuestosOt(widget.nroOt, lista);
      if (!mounted) return;
      Navigator.of(context).pop(true);
    } catch (e) {
      _mostrarMensaje(e.toString().replaceAll('Exception: ', ''), esError: true);
    } finally {
      if (mounted) setState(() => _guardando = false);
    }
  }

  @override
  void dispose() {
    _debounce?.cancel();
    _busquedaController.dispose();
    super.dispose();
  }

  int get _totalItems =>
      _seleccionados.values.fold<int>(0, (sum, r) => sum + (r['cantidad_usada'] as int));

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: _colorFondo,
      appBar: AppBar(
        title: const Text('Solicitar repuesto'),
        backgroundColor: _colorPrimario,
        foregroundColor: Colors.white,
        elevation: 0,
      ),
      body: Column(
        children: [
          _buildBuscador(),
          if (_resultados.isNotEmpty) _buildResultados(),
          if (_resultados.isEmpty) Expanded(child: _buildSeleccionados()),
        ],
      ),
      bottomNavigationBar: _buildBarraGuardar(),
    );
  }

  Widget _buildBuscador() {
    return Container(
      padding: const EdgeInsets.fromLTRB(16, 16, 16, 12),
      color: _colorPrimario,
      child: Container(
        decoration: BoxDecoration(
          color: Colors.white,
          borderRadius: BorderRadius.circular(14),
          boxShadow: [BoxShadow(color: Colors.black.withOpacity(0.15), blurRadius: 12, offset: const Offset(0, 4))],
        ),
        child: TextField(
          controller: _busquedaController,
          onChanged: _onBusquedaCambio,
          style: const TextStyle(fontSize: 14.5),
          decoration: InputDecoration(
            hintText: 'Buscar repuesto por nombre...',
            hintStyle: TextStyle(color: Colors.grey.shade400, fontSize: 14),
            prefixIcon: Icon(Icons.search_rounded, color: _colorPrimario.withOpacity(0.6)),
            suffixIcon: _buscando
                ? const Padding(
                    padding: EdgeInsets.all(14),
                    child: SizedBox(
                      width: 16,
                      height: 16,
                      child: CircularProgressIndicator(strokeWidth: 2),
                    ),
                  )
                : _busquedaController.text.isNotEmpty
                    ? IconButton(
                        icon: const Icon(Icons.close_rounded, size: 18),
                        onPressed: () {
                          _busquedaController.clear();
                          setState(() => _resultados = []);
                        },
                      )
                    : null,
            border: OutlineInputBorder(borderRadius: BorderRadius.circular(14), borderSide: BorderSide.none),
            contentPadding: const EdgeInsets.symmetric(vertical: 14),
          ),
        ),
      ),
    );
  }

  Widget _buildResultados() {
    return Expanded(
      child: ListView.builder(
        padding: const EdgeInsets.fromLTRB(16, 8, 16, 16),
        itemCount: _resultados.length,
        itemBuilder: (context, index) {
          final r = _resultados[index];
          final sinStock = (r['stock_actual'] ?? 0) <= 0;
          final idRepuesto = r['id_repuesto'] as int;
          final yaReportado = _reportados.contains(idRepuesto);
          final yaSeleccionado = _seleccionados.containsKey(idRepuesto);

          return Container(
            margin: const EdgeInsets.only(bottom: 8),
            decoration: BoxDecoration(
              color: Colors.white,
              borderRadius: BorderRadius.circular(14),
              boxShadow: [BoxShadow(color: Colors.black.withOpacity(0.04), blurRadius: 8, offset: const Offset(0, 2))],
            ),
            child: Material(
              color: Colors.transparent,
              child: InkWell(
                borderRadius: BorderRadius.circular(14),
                onTap: sinStock || yaSeleccionado ? null : () => _agregarRepuesto(r),
                child: Padding(
                  padding: const EdgeInsets.all(12),
                  child: Row(
                    children: [
                      Container(
                        width: 42,
                        height: 42,
                        decoration: BoxDecoration(
                          color: sinStock ? Colors.red.shade50 : Colors.blue.shade50,
                          borderRadius: BorderRadius.circular(10),
                        ),
                        child: Icon(
                          sinStock ? Icons.remove_shopping_cart_rounded : Icons.inventory_2_rounded,
                          color: sinStock ? Colors.red.shade400 : Colors.blue.shade600,
                          size: 20,
                        ),
                      ),
                      const SizedBox(width: 12),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              r['descripcion'] ?? '',
                              style: const TextStyle(fontWeight: FontWeight.w600, fontSize: 13.5),
                              maxLines: 2,
                              overflow: TextOverflow.ellipsis,
                            ),
                            const SizedBox(height: 4),
                            Container(
                              padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                              decoration: BoxDecoration(
                                color: sinStock ? Colors.red.shade50 : Colors.green.shade50,
                                borderRadius: BorderRadius.circular(8),
                              ),
                              child: Text(
                                sinStock
                                    ? 'Sin stock disponible'
                                    : 'Stock: ${r['stock_actual']} ${r['unidad_medida']}',
                                style: TextStyle(
                                  color: sinStock ? Colors.red.shade600 : Colors.green.shade700,
                                  fontSize: 11,
                                  fontWeight: FontWeight.w600,
                                ),
                              ),
                            ),
                          ],
                        ),
                      ),
                      const SizedBox(width: 6),
                      if (sinStock)
                        IconButton(
                          icon: Icon(
                            yaReportado ? Icons.check_circle_rounded : Icons.report_problem_outlined,
                            color: yaReportado ? Colors.green : Colors.orange.shade700,
                          ),
                          tooltip: yaReportado ? 'Ya reportado' : 'Reportar sin stock',
                          onPressed: yaReportado ? null : () => _reportarFalta(r),
                        )
                      else if (yaSeleccionado)
                        Icon(Icons.check_circle_rounded, color: Colors.green.shade600)
                      else
                        Icon(Icons.add_circle_outline_rounded, color: _colorPrimario),
                    ],
                  ),
                ),
              ),
            ),
          );
        },
      ),
    );
  }

  Widget _buildSeleccionados() {
    if (_seleccionados.isEmpty) {
      return Center(
        child: Padding(
          padding: const EdgeInsets.all(24),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              Icon(Icons.inventory_2_outlined, size: 56, color: Colors.grey.shade300),
              const SizedBox(height: 14),
              Text(
                'Busca un repuesto arriba para agregarlo',
                textAlign: TextAlign.center,
                style: TextStyle(color: Colors.grey.shade500, fontSize: 14),
              ),
            ],
          ),
        ),
      );
    }

    return ListView(
      padding: const EdgeInsets.fromLTRB(16, 12, 16, 16),
      children: [
        Row(
          children: [
            Icon(Icons.shopping_cart_rounded, size: 17, color: _colorPrimario),
            const SizedBox(width: 6),
            Text(
              'Repuestos seleccionados',
              style: TextStyle(fontSize: 14.5, fontWeight: FontWeight.bold, color: _colorPrimario),
            ),
            const Spacer(),
            Container(
              padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
              decoration: BoxDecoration(color: _colorPrimario, borderRadius: BorderRadius.circular(20)),
              child: Text(
                '$_totalItems',
                style: const TextStyle(color: Colors.white, fontSize: 11.5, fontWeight: FontWeight.bold),
              ),
            ),
          ],
        ),
        const SizedBox(height: 12),
        ..._seleccionados.values.map((r) => _buildFilaSeleccionado(r)),
      ],
    );
  }

  Widget _buildFilaSeleccionado(Map<String, dynamic> r) {
    return Container(
      margin: const EdgeInsets.only(bottom: 8),
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(14),
        boxShadow: [BoxShadow(color: Colors.black.withOpacity(0.04), blurRadius: 8, offset: const Offset(0, 2))],
      ),
      child: Row(
        children: [
          Container(
            width: 38,
            height: 38,
            decoration: BoxDecoration(color: Colors.blue.shade50, borderRadius: BorderRadius.circular(10)),
            child: Icon(Icons.inventory_2_rounded, color: Colors.blue.shade600, size: 18),
          ),
          const SizedBox(width: 10),
          Expanded(
            child: Text(
              r['descripcion'],
              style: const TextStyle(fontWeight: FontWeight.w600, fontSize: 13),
              maxLines: 2,
              overflow: TextOverflow.ellipsis,
            ),
          ),
          const SizedBox(width: 8),
          Container(
            decoration: BoxDecoration(
              color: _colorFondo,
              borderRadius: BorderRadius.circular(10),
            ),
            child: Row(
              mainAxisSize: MainAxisSize.min,
              children: [
                IconButton(
                  visualDensity: VisualDensity.compact,
                  icon: const Icon(Icons.remove_rounded, size: 16),
                  onPressed: () => _cambiarCantidad(r['id_repuesto'], -1),
                ),
                Text(
                  '${r['cantidad_usada']}',
                  style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 13.5),
                ),
                IconButton(
                  visualDensity: VisualDensity.compact,
                  icon: Icon(Icons.add_rounded, size: 16, color: _colorPrimario),
                  onPressed: () => _cambiarCantidad(r['id_repuesto'], 1),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildBarraGuardar() {
    return Container(
      padding: const EdgeInsets.fromLTRB(16, 12, 16, 20),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: const BorderRadius.vertical(top: Radius.circular(20)),
        boxShadow: [BoxShadow(color: Colors.black.withOpacity(0.08), blurRadius: 16, offset: const Offset(0, -4))],
      ),
      child: SizedBox(
        width: double.infinity,
        height: 50,
        child: ElevatedButton(
          onPressed: _guardando ? null : _guardar,
          style: ElevatedButton.styleFrom(
            backgroundColor: _colorPrimario,
            disabledBackgroundColor: _colorPrimario.withOpacity(0.5),
            foregroundColor: Colors.white,
            shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
            elevation: 0,
          ),
          child: _guardando
              ? const SizedBox(
                  width: 20,
                  height: 20,
                  child: CircularProgressIndicator(color: Colors.white, strokeWidth: 2.4),
                )
              : Row(
                  mainAxisAlignment: MainAxisAlignment.center,
                  children: [
                    const Icon(Icons.save_rounded, size: 18),
                    const SizedBox(width: 8),
                    Text(
                      _seleccionados.isEmpty
                          ? 'Volver'
                          : 'Guardar $_totalItems repuesto${_totalItems == 1 ? '' : 's'}',
                      style: const TextStyle(fontSize: 14.5, fontWeight: FontWeight.w600),
                    ),
                  ],
                ),
        ),
      ),
    );
  }
}