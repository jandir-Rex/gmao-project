import 'package:flutter/material.dart';
import '../services/api_service.dart';
import 'ficha_tecnica_screen.dart';
import 'login_screen.dart';

class AgendaScreen extends StatefulWidget {
  final int idTecnico;
  final String nombreTecnico;

  const AgendaScreen({
    super.key,
    required this.idTecnico,
    required this.nombreTecnico,
  });

  @override
  State<AgendaScreen> createState() => _AgendaScreenState();
}

class _AgendaScreenState extends State<AgendaScreen> {
  List<dynamic> _ots = [];
  bool _cargando = true;
  String? _error;
  String _filtro = 'Todas';

  static const _colorPrimario = Color(0xFF1E3A5F);
  static const _colorFondo = Color(0xFFF4F6F9);

  final _filtros = const ['Todas', 'Pendiente', 'En Proceso', 'Completada'];

  @override
  void initState() {
    super.initState();
    _cargarAgenda();
  }

  Future<void> _cargarAgenda() async {
    setState(() {
      _cargando = true;
      _error = null;
    });

    try {
      final ots = await ApiService.agendaTecnico(widget.idTecnico);
      setState(() {
        _ots = ots;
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

  Future<void> _cerrarSesion() async {
    final confirmar = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
        title: const Text('¿Cerrar sesión?'),
        content: const Text('Tendrás que volver a ingresar tus credenciales.'),
        actionsAlignment: MainAxisAlignment.center,
        actions: [
          TextButton(
            onPressed: () => Navigator.of(ctx).pop(false),
            child: const Text('Cancelar'),
          ),
          FilledButton(
            style: FilledButton.styleFrom(backgroundColor: Colors.red.shade600),
            onPressed: () => Navigator.of(ctx).pop(true),
            child: const Text('Cerrar sesión'),
          ),
        ],
      ),
    );
    if (confirmar != true) return;
    await ApiService.logout();
    if (!mounted) return;
    Navigator.of(
      context,
    ).pushReplacement(MaterialPageRoute(builder: (_) => const LoginScreen()));
  }

  Color _colorEstado(String? estado) {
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

  IconData _iconoEstado(String? estado) {
    switch (estado) {
      case 'Pendiente':
        return Icons.pending_actions_rounded;
      case 'En Proceso':
        return Icons.build_circle_rounded;
      case 'Completada':
        return Icons.check_circle_rounded;
      case 'Cancelada':
        return Icons.cancel_rounded;
      default:
        return Icons.help_rounded;
    }
  }

  IconData _iconoTipoOt(String? tipo) {
    return tipo == 'Preventivo'
        ? Icons.event_repeat_rounded
        : Icons.report_problem_rounded;
  }

  List<dynamic> get _otsFiltradas {
    if (_filtro == 'Todas') return _ots;
    return _ots.where((o) => o['estado'] == _filtro).toList();
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: _colorFondo,
      body: Column(
        children: [
          _buildHeader(),
          _buildFiltros(),
          Expanded(
            child: RefreshIndicator(
              onRefresh: _cargarAgenda,
              child: _cargando
                  ? const Center(child: CircularProgressIndicator())
                  : _error != null
                  ? _buildError()
                  : _otsFiltradas.isEmpty
                  ? _buildVacio()
                  : _buildLista(),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildHeader() {
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.fromLTRB(20, 54, 20, 22),
      decoration: const BoxDecoration(
        color: _colorPrimario,
        borderRadius: BorderRadius.vertical(bottom: Radius.circular(24)),
      ),
      child: Row(
        children: [
          Container(
            width: 48,
            height: 48,
            decoration: BoxDecoration(
              color: Colors.white.withOpacity(0.14),
              shape: BoxShape.circle,
            ),
            child: Center(
              child: Text(
                widget.nombreTecnico.isNotEmpty
                    ? widget.nombreTecnico[0].toUpperCase()
                    : '?',
                style: const TextStyle(
                  color: Colors.white,
                  fontSize: 20,
                  fontWeight: FontWeight.bold,
                ),
              ),
            ),
          ),
          const SizedBox(width: 12),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  'Hola, ${widget.nombreTecnico}',
                  style: const TextStyle(
                    color: Colors.white,
                    fontSize: 18,
                    fontWeight: FontWeight.bold,
                  ),
                  overflow: TextOverflow.ellipsis,
                ),
                const SizedBox(height: 2),
                Text(
                  '${_ots.length} orden${_ots.length == 1 ? '' : 'es'} de trabajo asignada${_ots.length == 1 ? '' : 's'}',
                  style: TextStyle(
                    color: Colors.white.withOpacity(0.7),
                    fontSize: 12.5,
                  ),
                ),
              ],
            ),
          ),
          IconButton(
            icon: const Icon(Icons.logout_rounded, color: Colors.white),
            onPressed: _cerrarSesion,
            tooltip: 'Cerrar sesión',
          ),
        ],
      ),
    );
  }

  Widget _buildFiltros() {
    return Container(
      color: _colorFondo,
      padding: const EdgeInsets.symmetric(vertical: 12),
      child: SizedBox(
        height: 34,
        child: ListView.separated(
          scrollDirection: Axis.horizontal,
          padding: const EdgeInsets.symmetric(horizontal: 16),
          itemCount: _filtros.length,
          separatorBuilder: (_, __) => const SizedBox(width: 8),
          itemBuilder: (context, index) {
            final f = _filtros[index];
            final activo = _filtro == f;
            final colorChip = f == 'Todas' ? _colorPrimario : _colorEstado(f);
            return GestureDetector(
              onTap: () => setState(() => _filtro = f),
              child: AnimatedContainer(
                duration: const Duration(milliseconds: 180),
                padding: const EdgeInsets.symmetric(horizontal: 14),
                decoration: BoxDecoration(
                  color: activo ? colorChip : Colors.white,
                  borderRadius: BorderRadius.circular(20),
                  border: Border.all(
                    color: activo ? colorChip : Colors.grey.shade300,
                  ),
                ),
                alignment: Alignment.center,
                child: Text(
                  f,
                  style: TextStyle(
                    color: activo ? Colors.white : Colors.grey.shade700,
                    fontSize: 12.5,
                    fontWeight: FontWeight.w600,
                  ),
                ),
              ),
            );
          },
        ),
      ),
    );
  }

  Widget _buildError() {
    return LayoutBuilder(
      builder: (context, constraints) => SingleChildScrollView(
        physics: const AlwaysScrollableScrollPhysics(),
        child: ConstrainedBox(
          constraints: BoxConstraints(minHeight: constraints.maxHeight),
          child: Center(
            child: Padding(
              padding: const EdgeInsets.all(24),
              child: Column(
                mainAxisSize: MainAxisSize.min,
                children: [
                  Icon(
                    Icons.wifi_off_rounded,
                    size: 48,
                    color: Colors.grey.shade400,
                  ),
                  const SizedBox(height: 12),
                  Text(
                    _error!,
                    textAlign: TextAlign.center,
                    style: TextStyle(color: Colors.grey.shade700),
                  ),
                  const SizedBox(height: 16),
                  FilledButton.icon(
                    onPressed: _cargarAgenda,
                    icon: const Icon(Icons.refresh),
                    label: const Text('Reintentar'),
                  ),
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }

  Widget _buildVacio() {
    final mensaje = _filtro == 'Todas'
        ? 'No tienes OTs asignadas'
        : 'No tienes OTs en estado "$_filtro"';
    return LayoutBuilder(
      builder: (context, constraints) => SingleChildScrollView(
        physics: const AlwaysScrollableScrollPhysics(),
        child: ConstrainedBox(
          constraints: BoxConstraints(minHeight: constraints.maxHeight),
          child: Center(
            child: Padding(
              padding: const EdgeInsets.all(24),
              child: Column(
                mainAxisSize: MainAxisSize.min,
                children: [
                  Icon(
                    Icons.event_available_rounded,
                    size: 56,
                    color: Colors.grey.shade300,
                  ),
                  const SizedBox(height: 14),
                  Text(
                    mensaje,
                    textAlign: TextAlign.center,
                    style: TextStyle(color: Colors.grey.shade500, fontSize: 14),
                  ),
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }

  Widget _buildLista() {
    return ListView.builder(
      padding: const EdgeInsets.fromLTRB(16, 4, 16, 16),
      physics: const AlwaysScrollableScrollPhysics(),
      itemCount: _otsFiltradas.length,
      itemBuilder: (context, index) {
        final ot = _otsFiltradas[index];
        return _buildTarjetaOt(ot);
      },
    );
  }

  Widget _buildTarjetaOt(dynamic ot) {
    final color = _colorEstado(ot['estado']);
    return Container(
      margin: const EdgeInsets.only(bottom: 10),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(16),
        boxShadow: [
          BoxShadow(
            color: Colors.black.withOpacity(0.04),
            blurRadius: 10,
            offset: const Offset(0, 3),
          ),
        ],
      ),
      child: Material(
        color: Colors.transparent,
        child: InkWell(
          borderRadius: BorderRadius.circular(16),
          onTap: () async {
            final resultado = await Navigator.of(context).push(
              MaterialPageRoute(
                builder: (_) => FichaTecnicaScreen(
                  idMaquina: ot['id_maquina'],
                  nroOt: ot['nro_ot'],
                ),
              ),
            );
            if (resultado == true) {
              _cargarAgenda();
            }
          },
          child: Padding(
            padding: const EdgeInsets.all(14),
            child: Row(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Container(
                  width: 46,
                  height: 46,
                  decoration: BoxDecoration(
                    color: color.withOpacity(0.12),
                    borderRadius: BorderRadius.circular(12),
                  ),
                  child: Icon(
                    _iconoEstado(ot['estado']),
                    color: color,
                    size: 22,
                  ),
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Row(
                        children: [
                          Expanded(
                            child: Text(
                              ot['nombre_maquina'] ?? '',
                              style: const TextStyle(
                                fontWeight: FontWeight.bold,
                                fontSize: 14.5,
                              ),
                              overflow: TextOverflow.ellipsis,
                            ),
                          ),
                          Container(
                            padding: const EdgeInsets.symmetric(
                              horizontal: 8,
                              vertical: 3,
                            ),
                            decoration: BoxDecoration(
                              color: color.withOpacity(0.1),
                              borderRadius: BorderRadius.circular(8),
                            ),
                            child: Text(
                              '#${ot['nro_ot']}',
                              style: TextStyle(
                                color: color,
                                fontSize: 11,
                                fontWeight: FontWeight.w700,
                              ),
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(height: 5),
                      Text(
                        ot['descripcion_tarea'] ?? '',
                        style: TextStyle(
                          color: Colors.grey.shade700,
                          fontSize: 12.5,
                        ),
                        maxLines: 2,
                        overflow: TextOverflow.ellipsis,
                      ),
                      const SizedBox(height: 8),
                      Row(
                        children: [
                          Icon(
                            _iconoTipoOt(ot['tipo_ot']),
                            size: 13,
                            color: Colors.grey.shade500,
                          ),
                          const SizedBox(width: 4),
                          Text(
                            ot['tipo_ot'] ?? '',
                            style: TextStyle(
                              color: Colors.grey.shade500,
                              fontSize: 11.5,
                            ),
                          ),
                          const SizedBox(width: 10),
                          Container(
                            padding: const EdgeInsets.symmetric(
                              horizontal: 8,
                              vertical: 3,
                            ),
                            decoration: BoxDecoration(
                              color: color.withOpacity(0.1),
                              borderRadius: BorderRadius.circular(20),
                            ),
                            child: Text(
                              ot['estado'] ?? '',
                              style: TextStyle(
                                color: color,
                                fontSize: 11,
                                fontWeight: FontWeight.w700,
                              ),
                            ),
                          ),
                        ],
                      ),
                    ],
                  ),
                ),
                const SizedBox(width: 4),
                Icon(Icons.chevron_right_rounded, color: Colors.grey.shade400),
              ],
            ),
          ),
        ),
      ),
    );
  }
}
