import 'package:flutter/material.dart';
import '../services/api_service.dart';
import 'solicitar_repuesto_screen.dart';

class FichaTecnicaScreen extends StatefulWidget {
  final String idMaquina;
  final int nroOt;

  const FichaTecnicaScreen({
    super.key,
    required this.idMaquina,
    required this.nroOt,
  });

  @override
  State<FichaTecnicaScreen> createState() => _FichaTecnicaScreenState();
}

class _FichaTecnicaScreenState extends State<FichaTecnicaScreen> {
  Map<String, dynamic>? _ficha;
  bool _cargando = true;
  bool _accionando = false;
  String? _error;

  @override
  void initState() {
    super.initState();
    _cargarFicha();
  }

  Future<void> _cargarFicha() async {
    setState(() {
      _cargando = true;
    });
    try {
      final ficha = await ApiService.fichaTecnica(widget.idMaquina);
      setState(() {
        _ficha = ficha;
      });
    } catch (e) {
      setState(() {
        _error = e.toString().replaceAll('Exception: ', '');
      });
    } finally {
      setState(() {
        _cargando = false;
      });
    }
  }

  void _mostrarMensaje(String texto) {
    if (!mounted) return;
    ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(texto)));
  }

  Future<void> _iniciar() async {
    setState(() => _accionando = true);
    try {
      await ApiService.iniciarOt(widget.nroOt);
      _mostrarMensaje('OT iniciada');
      await _cargarFicha();
    } catch (e) {
      _mostrarMensaje('Error: ${e.toString().replaceAll('Exception: ', '')}');
    } finally {
      if (mounted) setState(() => _accionando = false);
    }
  }

  Future<void> _solicitarRepuesto() async {
    final resultado = await Navigator.of(context).push(
      MaterialPageRoute(builder: (_) => SolicitarRepuestoScreen(nroOt: widget.nroOt)),
    );
    if (resultado == true) {
      _mostrarMensaje('Repuestos registrados');
    }
  }

  Future<void> _completar() async {
    final confirmar = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('Completar OT'),
        content: const Text('Esto descontara el stock de los repuestos usados y marcara la maquina como Operativa. Continuar?'),
        actions: [
          TextButton(onPressed: () => Navigator.of(ctx).pop(false), child: const Text('Cancelar')),
          TextButton(onPressed: () => Navigator.of(ctx).pop(true), child: const Text('Completar')),
        ],
      ),
    );

    if (confirmar != true) return;

    setState(() => _accionando = true);
    try {
      await ApiService.completarOt(widget.nroOt);
      _mostrarMensaje('OT completada correctamente');
      if (!mounted) return;
      Navigator.of(context).pop(true);
    } catch (e) {
      _mostrarMensaje('Error: ${e.toString().replaceAll('Exception: ', '')}');
    } finally {
      if (mounted) setState(() => _accionando = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Ficha tecnica')),
      body: _cargando
          ? const Center(child: CircularProgressIndicator())
          : _error != null
              ? Center(child: Text('Error: $_error'))
              : _buildContenido(),
    );
  }

  Widget _buildContenido() {
    final maquina = _ficha!['maquina'];
    final tareas = _ficha!['tareas_catalogo'] as List<dynamic>;
    final ultimasOt = _ficha!['ultimas_ot'] as List<dynamic>;
    final estado = maquina['estado'];

    return Column(
      children: [
        Expanded(
          child: ListView(
            padding: const EdgeInsets.all(16),
            children: [
              Text(maquina['nombre'] ?? '', style: const TextStyle(fontSize: 22, fontWeight: FontWeight.bold)),
              const SizedBox(height: 8),
              Text('${maquina['marca'] ?? ''} - ${maquina['modelo'] ?? ''}'),
              Text('Serie: ${maquina['nro_serie'] ?? 'N/A'}'),
              const SizedBox(height: 8),
              Chip(label: Text(estado ?? ''), backgroundColor: Colors.blueGrey.shade100),
              if (maquina['criticidad'] != null) ...[
                const SizedBox(height: 4),
                Chip(
                  label: Text('Criticidad: ${maquina['criticidad']}'),
                  backgroundColor: Colors.orange.shade100,
                ),
              ],
              const Divider(height: 32),

              const Text('Tareas de mantenimiento', style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold)),
              const SizedBox(height: 8),
              if (tareas.isEmpty)
                const Text('Sin tareas catalogadas')
              else
                ...tareas.map((t) => ListTile(
                      dense: true,
                      leading: const Icon(Icons.build),
                      title: Text(t['nombre']),
                      subtitle: Text('${t['tipo_trabajo']} - cada ${t['frecuencia_dias']} dias'),
                    )),

              const Divider(height: 32),

              const Text('Ultimas OTs completadas', style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold)),
              const SizedBox(height: 8),
              if (ultimasOt.isEmpty)
                const Text('Sin historial todavia')
              else
                ...ultimasOt.map((o) => ListTile(
                      dense: true,
                      leading: const Icon(Icons.check_circle, color: Colors.green),
                      title: Text(o['descripcion_tarea']),
                      subtitle: Text(o['fecha_termino'] ?? ''),
                    )),
              const SizedBox(height: 80),
            ],
          ),
        ),
        Container(
          padding: const EdgeInsets.all(16),
          decoration: BoxDecoration(
            color: Colors.white,
            boxShadow: [BoxShadow(color: Colors.black12, blurRadius: 8, offset: const Offset(0, -2))],
          ),
          child: Row(
            children: [
              Expanded(
                child: OutlinedButton.icon(
                  onPressed: _accionando || estado == 'En Reparacion' ? null : _iniciar,
                  icon: const Icon(Icons.play_arrow),
                  label: const Text('Iniciar'),
                ),
              ),
              const SizedBox(width: 8),
              Expanded(
                child: OutlinedButton.icon(
                  onPressed: _accionando ? null : _solicitarRepuesto,
                  icon: const Icon(Icons.inventory_2_outlined),
                  label: const Text('Repuesto'),
                ),
              ),
              const SizedBox(width: 8),
              Expanded(
                child: ElevatedButton.icon(
                  onPressed: _accionando ? null : _completar,
                  icon: const Icon(Icons.check),
                  label: const Text('Completar'),
                ),
              ),
            ],
          ),
        ),
      ],
    );
  }
}
