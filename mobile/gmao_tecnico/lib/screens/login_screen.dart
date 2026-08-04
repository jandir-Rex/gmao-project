import 'package:flutter/material.dart';
import '../services/api_service.dart';
import 'registro_screen.dart';
import 'home_screen.dart';

class LoginScreen extends StatefulWidget {
  const LoginScreen({super.key});

  @override
  State<LoginScreen> createState() => _LoginScreenState();
}

class _LoginScreenState extends State<LoginScreen> with SingleTickerProviderStateMixin {
  final _formKey = GlobalKey<FormState>();
  final _correoController = TextEditingController();
  final _passwordController = TextEditingController();
  bool _cargando = false;
  bool _ocultarPassword = true;
  String? _error;

  late final AnimationController _animCtrl;
  late final Animation<double> _fade;
  late final Animation<Offset> _slideLogo;
  late final Animation<Offset> _slideTarjeta;

  static const _colorPrimario = Color(0xFF1E3A5F);
  static const _colorSecundario = Color(0xFF2E5C8A);
  static const _colorAcento = Color(0xFF3D7EBF);

  @override
  void initState() {
    super.initState();
    _animCtrl = AnimationController(vsync: this, duration: const Duration(milliseconds: 900));
    _fade = CurvedAnimation(parent: _animCtrl, curve: const Interval(0, 0.7, curve: Curves.easeOut));
    _slideLogo = Tween<Offset>(begin: const Offset(0, -0.15), end: Offset.zero).animate(
      CurvedAnimation(parent: _animCtrl, curve: const Interval(0, 0.6, curve: Curves.easeOutCubic)),
    );
    _slideTarjeta = Tween<Offset>(begin: const Offset(0, 0.25), end: Offset.zero).animate(
      CurvedAnimation(parent: _animCtrl, curve: const Interval(0.15, 1, curve: Curves.easeOutCubic)),
    );
    _animCtrl.forward();
  }

  @override
  void dispose() {
    _animCtrl.dispose();
    _correoController.dispose();
    _passwordController.dispose();
    super.dispose();
  }

  Future<void> _iniciarSesion() async {
    FocusScope.of(context).unfocus();

    if (!_formKey.currentState!.validate()) return;

    setState(() {
      _cargando = true;
      _error = null;
    });

    try {
      final data = await ApiService.login(
        _correoController.text.trim(),
        _passwordController.text.trim(),
      );

      final rol = data['usuario']['rol'] as String?;

      // Esta app es solo para tecnicos en campo. Admin y Almacenero
      // usan el panel web, no deben poder entrar aqui.
      if (rol != 'Tecnico') {
        await ApiService.logout();
        if (!mounted) return;
        setState(() {
          _error = 'Esta aplicación es solo para técnicos. Usa el panel web con tu cuenta.';
        });
        return;
      }

      if (!mounted) return;

      Navigator.of(context).pushReplacement(
        MaterialPageRoute(
          builder: (_) => HomeScreen(
            idTecnico: data['usuario']['id_usuario'],
            nombreTecnico: data['usuario']['nombre'],
          ),
        ),
      );
    } catch (e) {
      setState(() {
        _error = e.toString().replaceAll('Exception: ', '');
      });
    } finally {
      if (mounted) {
        setState(() {
          _cargando = false;
        });
      }
    }
  }

  void _irARegistro() {
    Navigator.of(context).push(
      MaterialPageRoute(builder: (_) => const RegistroScreen()),
    );
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      resizeToAvoidBottomInset: true,
      body: Stack(
        children: [
          _buildFondo(),
          _buildFormasDecorativas(),
          _buildPatronIndustrial(),
          SafeArea(
            child: LayoutBuilder(
              builder: (context, constraints) {
                return SingleChildScrollView(
                  padding: const EdgeInsets.symmetric(horizontal: 24, vertical: 16),
                  child: ConstrainedBox(
                    constraints: BoxConstraints(minHeight: constraints.maxHeight),
                    child: IntrinsicHeight(
                      child: Column(
                        mainAxisAlignment: MainAxisAlignment.center,
                        children: [
                          FadeTransition(
                            opacity: _fade,
                            child: SlideTransition(position: _slideLogo, child: _buildMarca()),
                          ),
                          const SizedBox(height: 36),
                          FadeTransition(
                            opacity: _fade,
                            child: SlideTransition(position: _slideTarjeta, child: _buildTarjetaLogin()),
                          ),
                          const SizedBox(height: 24),
                          FadeTransition(
                            opacity: _fade,
                            child: Text(
                              'Sistema de gestión de mantenimiento industrial',
                              textAlign: TextAlign.center,
                              style: TextStyle(color: Colors.white.withOpacity(0.55), fontSize: 12),
                            ),
                          ),
                        ],
                      ),
                    ),
                  ),
                );
              },
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildFondo() {
    return Container(
      width: double.infinity,
      height: double.infinity,
      decoration: const BoxDecoration(
        gradient: LinearGradient(
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
          colors: [_colorPrimario, _colorSecundario],
        ),
      ),
    );
  }

  Widget _buildFormasDecorativas() {
    return Positioned.fill(
      child: Stack(
        children: [
          Positioned(
            top: -90,
            right: -60,
            child: Container(
              width: 240,
              height: 240,
              decoration: BoxDecoration(
                shape: BoxShape.circle,
                color: _colorAcento.withOpacity(0.22),
              ),
            ),
          ),
          Positioned(
            top: -40,
            right: -110,
            child: Container(
              width: 160,
              height: 160,
              decoration: BoxDecoration(
                shape: BoxShape.circle,
                color: Colors.white.withOpacity(0.05),
              ),
            ),
          ),
          Positioned(
            bottom: -120,
            left: -80,
            child: Container(
              width: 280,
              height: 280,
              decoration: BoxDecoration(
                shape: BoxShape.circle,
                color: _colorAcento.withOpacity(0.15),
              ),
            ),
          ),
          Positioned(
            bottom: 60,
            left: -30,
            child: Container(
              width: 90,
              height: 90,
              decoration: BoxDecoration(
                shape: BoxShape.circle,
                color: Colors.white.withOpacity(0.06),
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildPatronIndustrial() {
    final posiciones = [
      const Offset(0.12, 0.10),
      const Offset(0.85, 0.22),
      const Offset(0.18, 0.85),
      const Offset(0.90, 0.78),
      const Offset(0.55, 0.06),
    ];
    return Positioned.fill(
      child: LayoutBuilder(
        builder: (context, constraints) {
          return Stack(
            children: posiciones.map((p) {
              return Positioned(
                left: constraints.maxWidth * p.dx - 14,
                top: constraints.maxHeight * p.dy - 14,
                child: Icon(
                  Icons.settings_rounded,
                  size: 28,
                  color: Colors.white.withOpacity(0.06),
                ),
              );
            }).toList(),
          );
        },
      ),
    );
  }

  Widget _buildMarca() {
    return Column(
      children: [
        Container(
          width: 92,
          height: 92,
          decoration: BoxDecoration(
            shape: BoxShape.circle,
            color: Colors.white.withOpacity(0.12),
            border: Border.all(color: Colors.white.withOpacity(0.28), width: 1.5),
            boxShadow: [
              BoxShadow(color: _colorAcento.withOpacity(0.45), blurRadius: 30, spreadRadius: 2),
            ],
          ),
          child: const Icon(Icons.build_circle_rounded, size: 48, color: Colors.white),
        ),
        const SizedBox(height: 18),
        ShaderMask(
          shaderCallback: (bounds) => const LinearGradient(
            colors: [Colors.white, Color(0xFFCFE3F5)],
          ).createShader(bounds),
          child: const Text(
            'GMAO Técnico',
            style: TextStyle(
              fontSize: 27,
              fontWeight: FontWeight.bold,
              color: Colors.white,
              letterSpacing: 0.3,
            ),
          ),
        ),
        const SizedBox(height: 4),
        Text(
          'Mantenimiento en campo',
          style: TextStyle(fontSize: 13.5, color: Colors.white.withOpacity(0.7)),
        ),
      ],
    );
  }

  Widget _buildTarjetaLogin() {
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.fromLTRB(22, 28, 22, 22),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(22),
        boxShadow: [
          BoxShadow(color: Colors.black.withOpacity(0.28), blurRadius: 28, offset: const Offset(0, 14)),
        ],
      ),
      child: Form(
        key: _formKey,
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              'Iniciar sesión',
              style: TextStyle(fontSize: 19, fontWeight: FontWeight.bold, color: _colorPrimario),
            ),
            const SizedBox(height: 4),
            Text(
              'Ingresa tus credenciales para continuar',
              style: TextStyle(fontSize: 12.5, color: Colors.grey.shade600),
            ),
            const SizedBox(height: 24),
            _buildCampoCorreo(),
            const SizedBox(height: 16),
            _buildCampoPassword(),
            AnimatedSize(
              duration: const Duration(milliseconds: 250),
              curve: Curves.easeOut,
              child: _error != null
                  ? Padding(
                      padding: const EdgeInsets.only(top: 16),
                      child: _buildErrorBox(),
                    )
                  : const SizedBox.shrink(),
            ),
            const SizedBox(height: 22),
            _buildBotonIngresar(),
            const SizedBox(height: 16),
            _buildLinkRegistro(),
          ],
        ),
      ),
    );
  }

  Widget _buildCampoCorreo() {
    return TextFormField(
      controller: _correoController,
      keyboardType: TextInputType.emailAddress,
      textInputAction: TextInputAction.next,
      autocorrect: false,
      style: const TextStyle(fontSize: 14.5),
      decoration: InputDecoration(
        labelText: 'Correo',
        hintText: 'nombre@empresa.com',
        prefixIcon: Icon(Icons.alternate_email_rounded, color: _colorPrimario.withOpacity(0.7), size: 20),
        filled: true,
        fillColor: const Color(0xFFF4F6F9),
        border: OutlineInputBorder(borderRadius: BorderRadius.circular(12), borderSide: BorderSide.none),
        enabledBorder: OutlineInputBorder(borderRadius: BorderRadius.circular(12), borderSide: BorderSide.none),
        focusedBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(12),
          borderSide: BorderSide(color: _colorPrimario, width: 1.6),
        ),
        errorBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(12),
          borderSide: BorderSide(color: Colors.red.shade400, width: 1.2),
        ),
        contentPadding: const EdgeInsets.symmetric(vertical: 16, horizontal: 14),
      ),
      validator: (valor) {
        if (valor == null || valor.trim().isEmpty) return 'Ingresa tu correo';
        if (!valor.contains('@')) return 'Correo no válido';
        return null;
      },
    );
  }

  Widget _buildCampoPassword() {
    return TextFormField(
      controller: _passwordController,
      obscureText: _ocultarPassword,
      textInputAction: TextInputAction.done,
      onFieldSubmitted: (_) => _iniciarSesion(),
      style: const TextStyle(fontSize: 14.5),
      decoration: InputDecoration(
        labelText: 'Contraseña',
        prefixIcon: Icon(Icons.lock_outline_rounded, color: _colorPrimario.withOpacity(0.7), size: 20),
        suffixIcon: IconButton(
          icon: Icon(
            _ocultarPassword ? Icons.visibility_off_outlined : Icons.visibility_outlined,
            color: Colors.grey.shade500,
            size: 20,
          ),
          onPressed: () => setState(() => _ocultarPassword = !_ocultarPassword),
        ),
        filled: true,
        fillColor: const Color(0xFFF4F6F9),
        border: OutlineInputBorder(borderRadius: BorderRadius.circular(12), borderSide: BorderSide.none),
        enabledBorder: OutlineInputBorder(borderRadius: BorderRadius.circular(12), borderSide: BorderSide.none),
        focusedBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(12),
          borderSide: BorderSide(color: _colorPrimario, width: 1.6),
        ),
        errorBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(12),
          borderSide: BorderSide(color: Colors.red.shade400, width: 1.2),
        ),
        contentPadding: const EdgeInsets.symmetric(vertical: 16, horizontal: 14),
      ),
      validator: (valor) {
        if (valor == null || valor.isEmpty) return 'Ingresa tu contraseña';
        return null;
      },
    );
  }

  Widget _buildErrorBox() {
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: Colors.red.shade50,
        borderRadius: BorderRadius.circular(12),
        border: Border.all(color: Colors.red.shade100),
      ),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Icon(Icons.error_outline_rounded, color: Colors.red.shade700, size: 18),
          const SizedBox(width: 8),
          Expanded(
            child: Text(
              _error!,
              style: TextStyle(color: Colors.red.shade700, fontSize: 12.5),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildBotonIngresar() {
    return SizedBox(
      width: double.infinity,
      height: 52,
      child: DecoratedBox(
        decoration: BoxDecoration(
          borderRadius: BorderRadius.circular(12),
          gradient: _cargando
              ? null
              : const LinearGradient(colors: [_colorPrimario, _colorAcento]),
          color: _cargando ? _colorPrimario.withOpacity(0.6) : null,
          boxShadow: _cargando
              ? []
              : [BoxShadow(color: _colorAcento.withOpacity(0.4), blurRadius: 16, offset: const Offset(0, 6))],
        ),
        child: Material(
          color: Colors.transparent,
          child: InkWell(
            borderRadius: BorderRadius.circular(12),
            onTap: _cargando ? null : _iniciarSesion,
            child: Center(
              child: _cargando
                  ? const SizedBox(
                      width: 22,
                      height: 22,
                      child: CircularProgressIndicator(color: Colors.white, strokeWidth: 2.4),
                    )
                  : const Row(
                      mainAxisAlignment: MainAxisAlignment.center,
                      children: [
                        Text(
                          'Ingresar',
                          style: TextStyle(fontSize: 15.5, fontWeight: FontWeight.w600, color: Colors.white),
                        ),
                        SizedBox(width: 8),
                        Icon(Icons.arrow_forward_rounded, size: 19, color: Colors.white),
                      ],
                    ),
            ),
          ),
        ),
      ),
    );
  }

  Widget _buildLinkRegistro() {
    return Row(
      mainAxisAlignment: MainAxisAlignment.center,
      children: [
        Text('¿No tienes cuenta?', style: TextStyle(color: Colors.grey.shade600, fontSize: 13)),
        TextButton(
          onPressed: _cargando ? null : _irARegistro,
          style: TextButton.styleFrom(
            padding: const EdgeInsets.symmetric(horizontal: 6),
            minimumSize: Size.zero,
            tapTargetSize: MaterialTapTargetSize.shrinkWrap,
          ),
          child: Text(
            'Regístrate',
            style: TextStyle(color: _colorPrimario, fontWeight: FontWeight.bold, fontSize: 13),
          ),
        ),
      ],
    );
  }
}