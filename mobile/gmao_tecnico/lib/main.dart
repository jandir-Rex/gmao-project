import 'package:flutter/material.dart';
import 'screens/login_screen.dart';

void main() {
  runApp(const GmaoApp());
}

class GmaoApp extends StatelessWidget {
  const GmaoApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'GMAO Tecnico',
      theme: ThemeData(primarySwatch: Colors.blueGrey),
      home: const LoginScreen(),
      debugShowCheckedModeBanner: false,
    );
  }
}
