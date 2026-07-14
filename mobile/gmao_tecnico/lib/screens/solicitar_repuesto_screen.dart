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
  final Set<int> _reportados = {};

  final Map<int, Map<String, dynamic>> _seleccionados = {};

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
          'cantidad_usada': 1,
        };
      }
      _busquedaController.clear();
      _resultados = [];
    });
  }

  Future<void> _reportarFalta(dynamic repuesto) async {
    final id = repuesto['id_repuesto'] as int;
    try {
      await ApiService.reportarFaltaRepuesto(id);
      setState(() {
        _reportados.add(id);
      });
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('Reportado: sin stock de "${repuesto['descripcion']}"')),
      );
    } catch (e) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('Error al reportar: ${e.toString().replaceAll('Exception: ', '')}')),
      );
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

  Future<void> _guardar() async {
    if (_seleccionados.isEmpty) {
      Navigator.of(context).pop();
      return;
    }

    try {
      final lista = _seleccionados.values
          .map((r) => {'id_repuesto': r['id_repuesto'], 'cantidad_usada': r['cantidad_usada']})
          .toList();
      await ApiService.registrarRepuestosOt(widget.nroOt, lista);
      if (!mounted) return;
      Navigator.of(context).pop(true);
    } catch (e) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('Error: ${e.toString().replaceAll('Exception: ', '')}')),
      );
    }
  }

  @override
  void dispose() {
    _debounce?.cancel();
    _busquedaController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Solicitar repuesto')),
      body: Column(
        children: [
          Padding(
            padding: const EdgeInsets.all(16),
            child: TextField(
              controller: _busquedaController,
              onChanged: _onBusquedaCambio,
              decoration: InputDecoration(
                hintText: 'Buscar repuesto...',
                prefixIcon: const Icon(Icons.search),
                suffixIcon: _buscando
                    ? const Padding(
                        padding: EdgeInsets.all(12),
                        child: SizedBox(
                          width: 16,
                          height: 16,
                          child: CircularProgressIndicator(strokeWidth: 2),
                        ),
                      )
                    : null,
                border: const OutlineInputBorder(),
              ),
            ),
          ),
          if (_resultados.isNotEmpty)
            Expanded(
              flex: 1,
              child: ListView.builder(
                itemCount: _resultados.length,
                itemBuilder: (context, index) {
                  final r = _resultados[index];
                  final sinStock = (r['stock_actual'] ?? 0) <= 0;
                  final idRepuesto = r['id_repuesto'] as int;
                  final yaReportado = _reportados.contains(idRepuesto);

                  return ListTile(
                    title: Text(r['descripcion']),
                    subtitle: Text(
                      sinStock
                          ? 'Sin stock disponible'
                          : 'Stock: ${r['stock_actual']} ${r['unidad_medida']}',
                      style: sinStock ? const TextStyle(color: Colors.red) : null,
                    ),
                    onTap: sinStock ? null : () => _agregarRepuesto(r),
                    trailing: sinStock
                        ? IconButton(
                            icon: Icon(
                              yaReportado ? Icons.check_circle : Icons.report_problem_outlined,
                              color: yaReportado ? Colors.green : Colors.orange,
                            ),
                            tooltip: yaReportado ? 'Ya reportado' : 'Reportar sin stock',
                            onPressed: yaReportado ? null : () => _reportarFalta(r),
                          )
                        : null,
                  );
                },
              ),
            ),
          const Divider(),
          const Padding(
            padding: EdgeInsets.symmetric(horizontal: 16, vertical: 8),
            child: Align(
              alignment: Alignment.centerLeft,
              child: Text('Seleccionados', style: TextStyle(fontWeight: FontWeight.bold)),
            ),
          ),
          Expanded(
            flex: 1,
            child: _seleccionados.isEmpty
                ? const Center(child: Text('Ningun repuesto seleccionado'))
                : ListView(
                    children: _seleccionados.values.map((r) {
                      return ListTile(
                        title: Text(r['descripcion']),
                        trailing: Row(
                          mainAxisSize: MainAxisSize.min,
                          children: [
                            IconButton(
                              icon: const Icon(Icons.remove_circle_outline),
                              onPressed: () => _cambiarCantidad(r['id_repuesto'], -1),
                            ),
                            Text('${r['cantidad_usada']}'),
                            IconButton(
                              icon: const Icon(Icons.add_circle_outline),
                              onPressed: () => _cambiarCantidad(r['id_repuesto'], 1),
                            ),
                          ],
                        ),
                      );
                    }).toList(),
                  ),
          ),
          Padding(
            padding: const EdgeInsets.all(16),
            child: SizedBox(
              width: double.infinity,
              child: ElevatedButton(
                onPressed: _guardar,
                child: const Text('Guardar repuestos'),
              ),
            ),
          ),
        ],
      ),
    );
  }
}