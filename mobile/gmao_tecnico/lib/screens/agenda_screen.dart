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

  Color _colorEstado(String estado) {
    switch (estado) {
      case 'Pendiente':
        return Colors.orange;
      case 'En Proceso':
        return Colors.blue;
      case 'Completada':
        return Colors.green;
      default:
        return Colors.grey;
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: Text('Hola, ${widget.nombreTecnico}'),
        actions: [
          IconButton(
            icon: const Icon(Icons.logout),
            onPressed: () async {
              await ApiService.logout();
              if (!mounted) return;
              Navigator.of(context).pushReplacement(
                MaterialPageRoute(builder: (_) => const LoginScreen()),
              );
            },
          ),
        ],
      ),
      body: RefreshIndicator(
        onRefresh: _cargarAgenda,
        child: _cargando
            ? const Center(child: CircularProgressIndicator())
            : _error != null
                ? Center(child: Text('Error: $_error'))
                : _ots.isEmpty
                    ? const Center(child: Text('No tienes OTs asignadas'))
                    : ListView.builder(
                        padding: const EdgeInsets.all(12),
                        itemCount: _ots.length,
                        itemBuilder: (context, index) {
                          final ot = _ots[index];
                          return Card(
                            margin: const EdgeInsets.only(bottom: 12),
                            child: ListTile(
                              leading: CircleAvatar(
                                backgroundColor: _colorEstado(ot['estado']),
                                child: Text(
                                  ot['nro_ot'].toString(),
                                  style: const TextStyle(color: Colors.white, fontSize: 12),
                                ),
                              ),
                              title: Text(ot['nombre_maquina'] ?? ''),
                              subtitle: Text(
                                '${ot['descripcion_tarea']}\n${ot['tipo_ot']} - ${ot['estado']}',
                              ),
                              isThreeLine: true,
                              trailing: const Icon(Icons.chevron_right),
                              onTap: () {
                                Navigator.of(context).push(
                                  MaterialPageRoute(
                                    builder: (_) => FichaTecnicaScreen(
                                      idMaquina: ot['id_maquina'],
                                      nroOt: ot['nro_ot'],
                                    ),
                                  ),
                                );
                              },
                            ),
                          );
                        },
                      ),
      ),
    );
  }
}
