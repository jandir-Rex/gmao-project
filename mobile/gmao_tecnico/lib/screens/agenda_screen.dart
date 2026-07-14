import 'package:flutter/material.dart';

class AgendaScreen extends StatelessWidget {
  final int idTecnico;
  final String nombreTecnico;

  const AgendaScreen({
    super.key,
    required this.idTecnico,
    required this.nombreTecnico,
  });

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: Text('Hola, $nombreTecnico')),
      body: Center(
        child: Text('Login exitoso. ID tecnico: $idTecnico'),
      ),
    );
  }
}
