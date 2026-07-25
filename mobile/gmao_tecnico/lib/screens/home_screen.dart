import 'package:flutter/material.dart';
import 'agenda_screen.dart';
import 'mis_chequeos_screen.dart';
import '../services/api_service.dart';
import 'login_screen.dart';

class HomeScreen extends StatefulWidget {
  final int idTecnico;
  final String nombreTecnico;

  const HomeScreen({
    super.key,
    required this.idTecnico,
    required this.nombreTecnico,
  });

  @override
  State<HomeScreen> createState() => _HomeScreenState();
}

class _HomeScreenState extends State<HomeScreen> {
  int _tabActual = 0;

  static const _colorPrimario = Color(0xFF1E3A5F);

  late final List<Widget> _pantallas;

  @override
  void initState() {
    super.initState();
    _pantallas = [
      AgendaScreen(idTecnico: widget.idTecnico, nombreTecnico: widget.nombreTecnico),
      const MisChequeosScreen(),
    ];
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
          TextButton(onPressed: () => Navigator.of(ctx).pop(false), child: const Text('Cancelar')),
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
    Navigator.of(context).pushReplacement(MaterialPageRoute(builder: (_) => const LoginScreen()));
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: IndexedStack(index: _tabActual, children: _pantallas),
      bottomNavigationBar: NavigationBar(
        selectedIndex: _tabActual,
        onDestinationSelected: (i) => setState(() => _tabActual = i),
        backgroundColor: Colors.white,
        indicatorColor: _colorPrimario.withOpacity(0.12),
        height: 64,
        destinations: const [
          NavigationDestination(
            icon: Icon(Icons.assignment_outlined, color: Color(0xFF9AA5B1)),
            selectedIcon: Icon(Icons.assignment_rounded, color: _colorPrimario),
            label: 'Agenda',
          ),
          NavigationDestination(
            icon: Icon(Icons.checklist_outlined, color: Color(0xFF9AA5B1)),
            selectedIcon: Icon(Icons.checklist_rounded, color: _colorPrimario),
            label: 'Chequeos',
          ),
        ],
      ),
    );
  }
}