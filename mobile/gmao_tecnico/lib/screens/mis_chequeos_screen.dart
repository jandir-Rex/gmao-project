import 'package:flutter/material.dart';
import '../services/api_service.dart';
import 'completar_chequeo_screen.dart';

class MisChequeosScreen extends StatefulWidget {
  const MisChequeosScreen({super.key});

  @override
  State<MisChequeosScreen> createState() => _MisChequeosScreenState();
}

class _MisChequeosScreenState extends State<MisChequeosScreen> {
  List<dynamic> _chequeos = [];
  bool _cargando = true;
  String? _error;
  String _filtro = 'Pendiente';

  static const _colorPrimario = Color(0xFF1E3A5F);
  static const _colorFondo = Color(0xFFF4F6F9);

  final _filtros = const ['Pendiente', 'Completado', 'Todas'];

  @override
  void initState() {
    super.initState();
    _cargarChequeos();
  }

  Future<void> _cargarChequeos() async {
    setState(() {
      _cargando = true;
      _error = null;
    });

    try {
      final estado = _filtro == 'Todas' ? null : _filtro;
      final chequeos = await ApiService.misChequeos(estado: estado);
      setState(() {
        _chequeos = chequeos;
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

  Color _colorEstado(String? estado) {
    switch (estado) {
      case 'Pendiente':
        return const Color(0xFFEF6C00);
      case 'Completado':
        return const Color(0xFF2E7D32);
      default:
        return Colors.grey;
    }
  }

  IconData _iconoEstado(String? estado) {
    switch (estado) {
      case 'Pendiente':
        return Icons.fact_check_outlined;
      case 'Completado':
        return Icons.check_circle_rounded;
      default:
        return Icons.help_rounded;
    }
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
              onRefresh: _cargarChequeos,
              child: _cargando
                  ? const Center(child: CircularProgressIndicator())
                  : _error != null
                  ? _buildError()
                  : _chequeos.isEmpty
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
            child: const Center(
              child: Icon(Icons.checklist_rounded, color: Colors.white, size: 24),
            ),
          ),
          const SizedBox(width: 12),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const Text(
                  'Hojas de chequeo',
                  style: TextStyle(
                    color: Colors.white,
                    fontSize: 18,
                    fontWeight: FontWeight.bold,
                  ),
                ),
                const SizedBox(height: 2),
                Text(
                  '${_chequeos.length} hoja${_chequeos.length == 1 ? '' : 's'} para revisar',
                  style: TextStyle(color: Colors.white.withOpacity(0.7), fontSize: 12.5),
                ),
              ],
            ),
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
              onTap: () {
                setState(() => _filtro = f);
                _cargarChequeos();
              },
              child: AnimatedContainer(
                duration: const Duration(milliseconds: 180),
                padding: const EdgeInsets.symmetric(horizontal: 14),
                decoration: BoxDecoration(
                  color: activo ? colorChip : Colors.white,
                  borderRadius: BorderRadius.circular(20),
                  border: Border.all(color: activo ? colorChip : Colors.grey.shade300),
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
                  Icon(Icons.wifi_off_rounded, size: 48, color: Colors.grey.shade400),
                  const SizedBox(height: 12),
                  Text(_error!, textAlign: TextAlign.center, style: TextStyle(color: Colors.grey.shade700)),
                  const SizedBox(height: 16),
                  FilledButton.icon(
                    onPressed: _cargarChequeos,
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
    final mensaje = _filtro == 'Pendiente'
        ? 'No tienes hojas de chequeo pendientes'
        : 'No hay hojas de chequeo en estado "$_filtro"';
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
                  Icon(Icons.assignment_turned_in_rounded, size: 56, color: Colors.grey.shade300),
                  const SizedBox(height: 14),
                  Text(mensaje, textAlign: TextAlign.center, style: TextStyle(color: Colors.grey.shade500, fontSize: 14)),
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
      itemCount: _chequeos.length,
      itemBuilder: (context, index) => _buildTarjetaChequeo(_chequeos[index]),
    );
  }

  Widget _buildTarjetaChequeo(dynamic chequeo) {
    final color = _colorEstado(chequeo['estado']);
    final completado = chequeo['estado'] == 'Completado';

    return Container(
      margin: const EdgeInsets.only(bottom: 10),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(16),
        boxShadow: [
          BoxShadow(color: Colors.black.withOpacity(0.04), blurRadius: 10, offset: const Offset(0, 3)),
        ],
      ),
      child: Material(
        color: Colors.transparent,
        child: InkWell(
          borderRadius: BorderRadius.circular(16),
          onTap: () async {
            final resultado = await Navigator.of(context).push(
              MaterialPageRoute(
                builder: (_) => CompletarChequeoScreen(idChequeo: chequeo['id_chequeo']),
              ),
            );
            if (resultado == true) _cargarChequeos();
          },
          child: Padding(
            padding: const EdgeInsets.all(14),
            child: Row(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Container(
                  width: 46,
                  height: 46,
                  decoration: BoxDecoration(color: color.withOpacity(0.12), borderRadius: BorderRadius.circular(12)),
                  child: Icon(_iconoEstado(chequeo['estado']), color: color, size: 22),
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        chequeo['nombre_maquina'] ?? '',
                        style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 14.5),
                        overflow: TextOverflow.ellipsis,
                      ),
                      const SizedBox(height: 3),
                      Text(
                        chequeo['nombre_plantilla'] ?? 'Hoja de chequeo',
                        style: TextStyle(color: Colors.grey.shade700, fontSize: 12.5),
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                      ),
                      const SizedBox(height: 8),
                      Row(
                        children: [
                          Icon(Icons.event_rounded, size: 13, color: Colors.grey.shade500),
                          const SizedBox(width: 4),
                          Text(
                            chequeo['fecha']?.toString().split('T').first ?? '',
                            style: TextStyle(color: Colors.grey.shade500, fontSize: 11.5),
                          ),
                          const SizedBox(width: 10),
                          Container(
                            padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                            decoration: BoxDecoration(color: color.withOpacity(0.1), borderRadius: BorderRadius.circular(20)),
                            child: Text(
                              chequeo['estado'] ?? '',
                              style: TextStyle(color: color, fontSize: 11, fontWeight: FontWeight.w700),
                            ),
                          ),
                        ],
                      ),
                    ],
                  ),
                ),
                const SizedBox(width: 4),
                Icon(
                  completado ? Icons.visibility_rounded : Icons.chevron_right_rounded,
                  color: Colors.grey.shade400,
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}