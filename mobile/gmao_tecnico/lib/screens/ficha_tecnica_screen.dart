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
  Map<String, dynamic>? _ot;
  bool _cargando = true;
  bool _accionando = false;
  String? _error;

  static const _colorPrimario = Color(0xFF1E3A5F);
  static const _colorFondo = Color(0xFFF4F6F9);

  @override
  void initState() {
    super.initState();
    _cargarTodo();
  }

  Future<void> _cargarTodo() async {
    setState(() => _cargando = true);
    try {
      final resultados = await Future.wait([
        ApiService.fichaTecnica(widget.idMaquina),
        ApiService.obtenerOt(widget.nroOt),
      ]);
      setState(() {
        _ficha = resultados[0];
        _ot = resultados[1];
        _error = null;
      });
    } catch (e) {
      setState(() {
        _error = e.toString().replaceAll('Exception: ', '');
      });
    } finally {
      setState(() => _cargando = false);
    }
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

  Future<void> _iniciar() async {
    setState(() => _accionando = true);
    try {
      await ApiService.iniciarOt(widget.nroOt);
      _mostrarMensaje('OT iniciada');
      await _cargarTodo();
    } catch (e) {
      _mostrarMensaje(e.toString().replaceAll('Exception: ', ''), esError: true);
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
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
        icon: Container(
          padding: const EdgeInsets.all(10),
          decoration: BoxDecoration(color: Colors.green.shade50, shape: BoxShape.circle),
          child: Icon(Icons.check_circle_outline, color: Colors.green.shade700, size: 32),
        ),
        title: const Text('¿Completar esta OT?', textAlign: TextAlign.center),
        content: const Text(
          'Se descontará el stock de los repuestos usados y la máquina quedará marcada como Operativa.',
          textAlign: TextAlign.center,
        ),
        actionsAlignment: MainAxisAlignment.center,
        actions: [
          TextButton(
            onPressed: () => Navigator.of(ctx).pop(false),
            child: const Text('Cancelar'),
          ),
          FilledButton(
            style: FilledButton.styleFrom(backgroundColor: Colors.green.shade700),
            onPressed: () => Navigator.of(ctx).pop(true),
            child: const Text('Sí, completar'),
          ),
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
      _mostrarMensaje(e.toString().replaceAll('Exception: ', ''), esError: true);
    } finally {
      if (mounted) setState(() => _accionando = false);
    }
  }

  // --- Helpers visuales de estado ---

  Color _colorEstadoMaquina(String? estado) {
    switch (estado) {
      case 'Operativo':
        return const Color(0xFF2E7D32);
      case 'Malogrado':
        return const Color(0xFFC62828);
      case 'En Reparacion':
        return const Color(0xFFEF6C00);
      case 'Fuera de Servicio':
        return const Color(0xFF616161);
      default:
        return Colors.grey;
    }
  }

  IconData _iconoEstadoMaquina(String? estado) {
    switch (estado) {
      case 'Operativo':
        return Icons.check_circle;
      case 'Malogrado':
        return Icons.error;
      case 'En Reparacion':
        return Icons.build_circle;
      case 'Fuera de Servicio':
        return Icons.block;
      default:
        return Icons.help;
    }
  }

  Color _colorEstadoOt(String? estado) {
    switch (estado) {
      case 'Pendiente':
        return const Color(0xFF1565C0);
      case 'En Proceso':
        return const Color(0xFFEF6C00);
      case 'Completada':
        return const Color(0xFF2E7D32);
      case 'Cancelada':
        return const Color(0xFF616161);
      default:
        return Colors.grey;
    }
  }

  Color _colorCriticidad(String? c) {
    switch (c) {
      case 'Critico':
        return const Color(0xFFC62828);
      case 'Importante':
        return const Color(0xFFEF6C00);
      case 'Regular':
        return const Color(0xFFF9A825);
      case 'Opcional':
        return const Color(0xFF616161);
      default:
        return Colors.grey;
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: _colorFondo,
      appBar: AppBar(
        title: const Text('Ficha técnica'),
        backgroundColor: _colorPrimario,
        foregroundColor: Colors.white,
        elevation: 0,
      ),
      body: _cargando
          ? const Center(child: CircularProgressIndicator())
          : _error != null
              ? _buildError()
              : RefreshIndicator(onRefresh: _cargarTodo, child: _buildContenido()),
    );
  }

  Widget _buildError() {
    return Center(
      child: Padding(
        padding: const EdgeInsets.all(24),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Icon(Icons.wifi_off_rounded, size: 48, color: Colors.grey.shade400),
            const SizedBox(height: 12),
            Text(_error!, textAlign: TextAlign.center, style: TextStyle(color: Colors.grey.shade700)),
            const SizedBox(height: 16),
            FilledButton.icon(
              onPressed: _cargarTodo,
              icon: const Icon(Icons.refresh),
              label: const Text('Reintentar'),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildContenido() {
    final maquina = _ficha!['maquina'];
    final tareas = _ficha!['tareas_catalogo'] as List<dynamic>;
    final ultimasOt = _ficha!['ultimas_ot'] as List<dynamic>;
    final estadoMaquina = maquina['estado'] as String?;
    final estadoOt = _ot?['estado'] as String?;
    final criticidad = maquina['criticidad'] as String?;

    final operacionesOt = (_ot?['operaciones'] as List<dynamic>?) ?? [];
    final personalOt = (_ot?['personal'] as List<dynamic>?) ?? [];

    final otCerrada = estadoOt == 'Completada' || estadoOt == 'Cancelada';
    final puedeIniciar = !_accionando && !otCerrada && estadoOt == 'Pendiente';
    final puedeRepuesto = !_accionando && !otCerrada;
    final puedeCompletar = !_accionando && !otCerrada && estadoOt == 'En Proceso';

    return Stack(
      children: [
        ListView(
          padding: const EdgeInsets.fromLTRB(16, 16, 16, 140),
          children: [
            _buildHeaderMaquina(maquina, estadoMaquina, criticidad),
            const SizedBox(height: 12),
            _buildEstadoOtBanner(estadoOt, otCerrada),
            const SizedBox(height: 20),
            if (_ot != null && (_ot!['descripcion_tarea'] != null))
              _buildSeccion(
                titulo: 'Descripción de esta OT',
                icono: Icons.assignment_outlined,
                child: Text(
                  _ot!['descripcion_tarea'] ?? '',
                  style: const TextStyle(fontSize: 13.5, height: 1.4),
                ),
              ),
            if (_ot != null && (_ot!['descripcion_tarea'] != null)) const SizedBox(height: 16),
            _buildSeccion(
              titulo: 'Operaciones a realizar',
              icono: Icons.list_alt_rounded,
              child: operacionesOt.isEmpty
                  ? _buildVacio('Esta OT no tiene operaciones detalladas')
                  : Column(
                      children: operacionesOt.map((o) => _buildFilaOperacion(o)).toList(),
                    ),
            ),
            const SizedBox(height: 16),
            _buildSeccion(
              titulo: 'Personal asignado',
              icono: Icons.groups_outlined,
              child: personalOt.isEmpty
                  ? _buildVacio('Sin personal asignado en esta OT')
                  : Column(
                      children: personalOt.map((p) => _buildFilaPersonal(p)).toList(),
                    ),
            ),
            const SizedBox(height: 16),
            _buildSeccion(
              titulo: 'Tareas de mantenimiento',
              icono: Icons.checklist_rtl,
              child: tareas.isEmpty
                  ? _buildVacio('Sin tareas catalogadas')
                  : Column(
                      children: tareas.map((t) => _buildFilaTarea(t)).toList(),
                    ),
            ),
            const SizedBox(height: 16),
            _buildSeccion(
              titulo: 'Últimas OTs completadas',
              icono: Icons.history,
              child: ultimasOt.isEmpty
                  ? _buildVacio('Sin historial todavía')
                  : Column(
                      children: ultimasOt.map((o) => _buildFilaHistorial(o)).toList(),
                    ),
            ),
          ],
        ),
        Positioned(
          left: 0,
          right: 0,
          bottom: 0,
          child: _buildBarraAcciones(puedeIniciar, puedeRepuesto, puedeCompletar),
        ),
      ],
    );
  }

  Widget _buildHeaderMaquina(Map maquina, String? estadoMaquina, String? criticidad) {
    final colorEstado = _colorEstadoMaquina(estadoMaquina);
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.all(20),
      decoration: BoxDecoration(
        color: _colorPrimario,
        borderRadius: BorderRadius.circular(18),
        boxShadow: [
          BoxShadow(color: _colorPrimario.withOpacity(0.25), blurRadius: 16, offset: const Offset(0, 6)),
        ],
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Container(
                padding: const EdgeInsets.all(10),
                decoration: BoxDecoration(
                  color: Colors.white.withOpacity(0.12),
                  borderRadius: BorderRadius.circular(12),
                ),
                child: const Icon(Icons.precision_manufacturing, color: Colors.white, size: 26),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      maquina['nombre'] ?? '',
                      style: const TextStyle(
                        color: Colors.white,
                        fontSize: 20,
                        fontWeight: FontWeight.bold,
                      ),
                    ),
                    const SizedBox(height: 2),
                    Text(
                      '${maquina['marca'] ?? ''} · ${maquina['modelo'] ?? ''}',
                      style: TextStyle(color: Colors.white.withOpacity(0.75), fontSize: 13),
                    ),
                  ],
                ),
              ),
            ],
          ),
          const SizedBox(height: 16),
          Container(height: 1, color: Colors.white.withOpacity(0.15)),
          const SizedBox(height: 14),
          Row(
            children: [
              Icon(Icons.tag, size: 16, color: Colors.white.withOpacity(0.6)),
              const SizedBox(width: 6),
              Text(
                'Serie: ${maquina['nro_serie'] ?? 'N/A'}',
                style: TextStyle(color: Colors.white.withOpacity(0.85), fontSize: 13),
              ),
            ],
          ),
          const SizedBox(height: 14),
          Wrap(
            spacing: 8,
            runSpacing: 8,
            children: [
              _buildBadge(
                texto: estadoMaquina ?? 'Sin estado',
                icono: _iconoEstadoMaquina(estadoMaquina),
                color: colorEstado,
              ),
              if (criticidad != null)
                _buildBadge(
                  texto: criticidad,
                  icono: Icons.priority_high,
                  color: _colorCriticidad(criticidad),
                ),
            ],
          ),
        ],
      ),
    );
  }

  Widget _buildBadge({required String texto, required IconData icono, required Color color}) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 7),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(20),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Icon(icono, size: 14, color: color),
          const SizedBox(width: 6),
          Text(
            texto,
            style: TextStyle(color: color, fontSize: 12.5, fontWeight: FontWeight.w600),
          ),
        ],
      ),
    );
  }

  Widget _buildEstadoOtBanner(String? estadoOt, bool otCerrada) {
    if (estadoOt == null) return const SizedBox.shrink();
    final color = _colorEstadoOt(estadoOt);

    return Container(
      width: double.infinity,
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: color.withOpacity(0.08),
        borderRadius: BorderRadius.circular(14),
        border: Border.all(color: color.withOpacity(0.25)),
      ),
      child: Row(
        children: [
          Icon(
            otCerrada ? Icons.lock_outline : Icons.pending_actions,
            color: color,
            size: 20,
          ),
          const SizedBox(width: 10),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  'Orden de trabajo: $estadoOt',
                  style: TextStyle(color: color, fontWeight: FontWeight.bold, fontSize: 13.5),
                ),
                if (otCerrada)
                  Padding(
                    padding: const EdgeInsets.only(top: 2),
                    child: Text(
                      'Esta OT ya fue cerrada. No se pueden hacer más cambios.',
                      style: TextStyle(color: color.withOpacity(0.85), fontSize: 12),
                    ),
                  ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildSeccion({required String titulo, required IconData icono, required Widget child}) {
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(16),
        boxShadow: [
          BoxShadow(color: Colors.black.withOpacity(0.04), blurRadius: 10, offset: const Offset(0, 3)),
        ],
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Icon(icono, size: 19, color: _colorPrimario),
              const SizedBox(width: 8),
              Text(
                titulo,
                style: TextStyle(fontSize: 15.5, fontWeight: FontWeight.bold, color: _colorPrimario),
              ),
            ],
          ),
          const SizedBox(height: 12),
          child,
        ],
      ),
    );
  }

  Widget _buildVacio(String texto) {
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 8),
      child: Text(texto, style: TextStyle(color: Colors.grey.shade500, fontStyle: FontStyle.italic)),
    );
  }

  Widget _buildFilaOperacion(dynamic o) {
    final herramientas = o['herramientas'] as String?;
    final repuestos = o['repuestos'] as String?;
    final observaciones = o['observaciones'] as String?;
    final tieneExtras = (herramientas?.isNotEmpty ?? false) ||
        (repuestos?.isNotEmpty ?? false) ||
        (observaciones?.isNotEmpty ?? false);

    return Container(
      margin: const EdgeInsets.only(bottom: 8),
      padding: const EdgeInsets.all(10),
      decoration: BoxDecoration(
        color: _colorFondo,
        borderRadius: BorderRadius.circular(10),
      ),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Container(
            width: 22,
            height: 22,
            margin: const EdgeInsets.only(top: 1),
            decoration: BoxDecoration(color: _colorPrimario.withOpacity(0.1), shape: BoxShape.circle),
            alignment: Alignment.center,
            child: Text(
              '${o['orden'] ?? ''}',
              style: TextStyle(fontSize: 11, fontWeight: FontWeight.bold, color: _colorPrimario),
            ),
          ),
          const SizedBox(width: 10),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(o['operacion'] ?? '', style: const TextStyle(fontWeight: FontWeight.w600, fontSize: 13.5)),
                if (tieneExtras) const SizedBox(height: 4),
                if (herramientas?.isNotEmpty ?? false)
                  Text('Herramientas: $herramientas', style: TextStyle(color: Colors.grey.shade600, fontSize: 11.5)),
                if (repuestos?.isNotEmpty ?? false)
                  Text('Repuestos: $repuestos', style: TextStyle(color: Colors.grey.shade600, fontSize: 11.5)),
                if (observaciones?.isNotEmpty ?? false)
                  Text('Obs: $observaciones', style: TextStyle(color: Colors.grey.shade600, fontSize: 11.5)),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildFilaPersonal(dynamic p) {
    final hrsNormales = p['hrs_normales'];
    final hrsExtra = p['hrs_extra'];

    return Container(
      margin: const EdgeInsets.only(bottom: 8),
      padding: const EdgeInsets.all(10),
      decoration: BoxDecoration(
        color: _colorFondo,
        borderRadius: BorderRadius.circular(10),
      ),
      child: Row(
        children: [
          Container(
            padding: const EdgeInsets.all(7),
            decoration: BoxDecoration(color: Colors.purple.shade50, borderRadius: BorderRadius.circular(8)),
            child: Icon(Icons.person_outline, size: 16, color: Colors.purple.shade700),
          ),
          const SizedBox(width: 10),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(p['nombre'] ?? '', style: const TextStyle(fontWeight: FontWeight.w600, fontSize: 13.5)),
                const SizedBox(height: 2),
                Text(
                  'Hrs. normales: ${hrsNormales ?? 0} · Hrs. extra: ${hrsExtra ?? 0}',
                  style: TextStyle(color: Colors.grey.shade600, fontSize: 12),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildFilaTarea(dynamic t) {
    return Container(
      margin: const EdgeInsets.only(bottom: 8),
      padding: const EdgeInsets.all(10),
      decoration: BoxDecoration(
        color: _colorFondo,
        borderRadius: BorderRadius.circular(10),
      ),
      child: Row(
        children: [
          Container(
            padding: const EdgeInsets.all(7),
            decoration: BoxDecoration(color: Colors.blue.shade50, borderRadius: BorderRadius.circular(8)),
            child: Icon(Icons.build, size: 16, color: Colors.blue.shade700),
          ),
          const SizedBox(width: 10),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(t['nombre'], style: const TextStyle(fontWeight: FontWeight.w600, fontSize: 13.5)),
                const SizedBox(height: 2),
                Text(
                  '${t['tipo_trabajo']} · cada ${t['frecuencia_dias']} días',
                  style: TextStyle(color: Colors.grey.shade600, fontSize: 12),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildFilaHistorial(dynamic o) {
    return Container(
      margin: const EdgeInsets.only(bottom: 8),
      padding: const EdgeInsets.all(10),
      decoration: BoxDecoration(
        color: _colorFondo,
        borderRadius: BorderRadius.circular(10),
      ),
      child: Row(
        children: [
          Container(
            padding: const EdgeInsets.all(7),
            decoration: BoxDecoration(color: Colors.green.shade50, borderRadius: BorderRadius.circular(8)),
            child: Icon(Icons.check, size: 16, color: Colors.green.shade700),
          ),
          const SizedBox(width: 10),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(o['descripcion_tarea'] ?? '', style: const TextStyle(fontWeight: FontWeight.w600, fontSize: 13.5)),
                const SizedBox(height: 2),
                Text(
                  o['fecha_termino'] ?? '',
                  style: TextStyle(color: Colors.grey.shade600, fontSize: 12),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildBarraAcciones(bool puedeIniciar, bool puedeRepuesto, bool puedeCompletar) {
    return Container(
      padding: const EdgeInsets.fromLTRB(16, 14, 16, 20),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: const BorderRadius.vertical(top: Radius.circular(20)),
        boxShadow: [
          BoxShadow(color: Colors.black.withOpacity(0.08), blurRadius: 16, offset: const Offset(0, -4)),
        ],
      ),
      child: Row(
        children: [
          Expanded(
            child: _buildBotonAccion(
              texto: 'Iniciar',
              icono: Icons.play_arrow_rounded,
              color: Colors.blue.shade700,
              relleno: false,
              habilitado: puedeIniciar,
              onTap: _iniciar,
            ),
          ),
          const SizedBox(width: 10),
          Expanded(
            child: _buildBotonAccion(
              texto: 'Repuesto',
              icono: Icons.inventory_2_outlined,
              color: Colors.orange.shade800,
              relleno: false,
              habilitado: puedeRepuesto,
              onTap: _solicitarRepuesto,
            ),
          ),
          const SizedBox(width: 10),
          Expanded(
            child: _buildBotonAccion(
              texto: 'Completar',
              icono: Icons.check_rounded,
              color: Colors.green.shade700,
              relleno: true,
              habilitado: puedeCompletar,
              onTap: _completar,
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildBotonAccion({
    required String texto,
    required IconData icono,
    required Color color,
    required bool relleno,
    required bool habilitado,
    required VoidCallback onTap,
  }) {
    if (relleno) {
      return ElevatedButton.icon(
        onPressed: habilitado ? onTap : null,
        icon: Icon(icono, size: 18),
        label: Text(texto, style: const TextStyle(fontWeight: FontWeight.w600)),
        style: ElevatedButton.styleFrom(
          backgroundColor: color,
          disabledBackgroundColor: Colors.grey.shade300,
          foregroundColor: Colors.white,
          padding: const EdgeInsets.symmetric(vertical: 13),
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
          elevation: 0,
        ),
      );
    }
    return OutlinedButton.icon(
      onPressed: habilitado ? onTap : null,
      icon: Icon(icono, size: 18),
      label: Text(texto, style: const TextStyle(fontWeight: FontWeight.w600)),
      style: OutlinedButton.styleFrom(
        foregroundColor: habilitado ? color : Colors.grey.shade400,
        side: BorderSide(color: habilitado ? color : Colors.grey.shade300),
        padding: const EdgeInsets.symmetric(vertical: 13),
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
      ),
    );
  }
}