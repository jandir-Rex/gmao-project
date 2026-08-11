import 'dart:async';
import 'package:flutter/material.dart';
import '../services/api_service.dart';

class PlanificacionScreen extends StatefulWidget {
  final int idChequeoOrigen;
  final String idMaquina;
  final String nombreMaquina;
  final String nombreTrabajoSugerido;

  const PlanificacionScreen({
    super.key,
    required this.idChequeoOrigen,
    required this.idMaquina,
    required this.nombreMaquina,
    this.nombreTrabajoSugerido = '',
  });

  @override
  State<PlanificacionScreen> createState() => _PlanificacionScreenState();
}

class _Actividad {
  final actividadCtrl = TextEditingController();
  double hh = 0.5;
  int tiempoMin = 15;
  bool vinculada = false; // true si vino de un codigo del catalogo
  List<dynamic> sugerencias = [];

  void dispose() => actividadCtrl.dispose();
}

class _Repuesto {
  final descripcionCtrl = TextEditingController();
  final costoCtrl = TextEditingController();
  double cantidad = 1;
  int? idRepuesto;
  int? stockActual; // stock del repuesto vinculado, para mostrar aviso si no alcanza
  int? stockMinimo;
  List<dynamic> resultados = [];
  bool buscando = false;
  Timer? _debounce;

  bool get sinStockSuficiente =>
      idRepuesto != null && stockActual != null && stockActual! < cantidad;

  void dispose() {
    descripcionCtrl.dispose();
    costoCtrl.dispose();
    _debounce?.cancel();
  }
}

class _Personal {
  final rolCtrl = TextEditingController();
  final costoCtrl = TextEditingController();
  double horas = 1;
  void dispose() {
    rolCtrl.dispose();
    costoCtrl.dispose();
  }
}

class _PlanificacionScreenState extends State<PlanificacionScreen> {
  static const _colorPrimario = Color(0xFF1E3A5F);
  static const _colorFondo = Color(0xFFF4F6F9);

  final _nombreTrabajoCtrl = TextEditingController();
  final _codigoCtrl = TextEditingController();

  final List<_Actividad> _actividades = [];
  final List<_Repuesto> _repuestos = [];
  final List<_Personal> _personal = [];

  bool _guardando = false;
  String? _error;

  final _rolesComunes = const ['Técnico mecánico', 'Técnico electricista', 'Operario', 'Ayudante'];

  // Catalogo plano de TODAS las sub-actividades, para buscar por codigo o texto en cada fila
  List<dynamic> _catalogoActividades = [];
  bool _cargandoCatalogo = false;

  @override
  void initState() {
    super.initState();
    _nombreTrabajoCtrl.text = widget.nombreTrabajoSugerido;
    _agregarActividad();
    _cargarCatalogo();
  }

  @override
  void dispose() {
    _nombreTrabajoCtrl.dispose();
    _codigoCtrl.dispose();
    for (final a in _actividades) {
      a.dispose();
    }
    for (final r in _repuestos) {
      r.dispose();
    }
    for (final p in _personal) {
      p.dispose();
    }
    super.dispose();
  }

  Future<void> _cargarCatalogo() async {
    setState(() => _cargandoCatalogo = true);
    try {
      final data = await ApiService.todasLasActividades();
      if (!mounted) return;
      setState(() => _catalogoActividades = data);
    } catch (_) {
      // Silencioso: si falla, el tecnico igual puede escribir a mano
    } finally {
      if (mounted) setState(() => _cargandoCatalogo = false);
    }
  }

  void _agregarActividad() => setState(() => _actividades.add(_Actividad()));
  void _quitarActividad(int i) => setState(() {
        _actividades[i].dispose();
        _actividades.removeAt(i);
      });

  // Busqueda en tiempo real dentro del catalogo ya cargado (sin llamada al servidor)
  void _onBuscarActividad(int i, String texto) {
    final a = _actividades[i];
    a.vinculada = false;
    final t = texto.trim().toLowerCase();
    if (t.isEmpty) {
      setState(() => a.sugerencias = []);
      return;
    }
    setState(() {
      a.sugerencias = _catalogoActividades.where((act) {
        final codigo = (act['codigo'] ?? '').toString().toLowerCase();
        final texto = (act['actividad'] ?? '').toString().toLowerCase();
        return codigo.contains(t) || texto.contains(t);
      }).take(6).toList();
    });
  }

  void _seleccionarActividad(int i, dynamic act) {
    final a = _actividades[i];
    setState(() {
      a.actividadCtrl.text = act['actividad'] ?? '';
      a.hh = double.tryParse('${act['hh']}') ?? 0;
      a.tiempoMin = int.tryParse('${act['tiempo_min']}') ?? 0;
      a.vinculada = true;
      a.sugerencias = [];
    });
    FocusScope.of(context).unfocus();
  }

  void _agregarRepuesto() => setState(() => _repuestos.add(_Repuesto()));
  void _quitarRepuesto(int i) => setState(() {
        _repuestos[i].dispose();
        _repuestos.removeAt(i);
      });

  void _agregarPersonal() => setState(() => _personal.add(_Personal()));
  void _quitarPersonal(int i) => setState(() {
        _personal[i].dispose();
        _personal.removeAt(i);
      });

  // Busqueda en tiempo real de repuestos, con debounce de 400ms
  void _onBuscarRepuesto(int i, String texto) {
    final r = _repuestos[i];
    r._debounce?.cancel();

    if (r.idRepuesto != null) {
      r.idRepuesto = null;
      r.stockActual = null;
      r.stockMinimo = null;
    }

    if (texto.trim().length < 2) {
      setState(() => r.resultados = []);
      return;
    }

    r._debounce = Timer(const Duration(milliseconds: 400), () async {
      setState(() => r.buscando = true);
      try {
        final resultados = await ApiService.buscarRepuestos(texto.trim());
        if (!mounted) return;
        setState(() {
          r.resultados = resultados.take(6).toList();
          r.buscando = false;
        });
      } catch (_) {
        if (!mounted) return;
        setState(() => r.buscando = false);
      }
    });
  }

  void _seleccionarRepuesto(int i, dynamic repuesto) {
    final r = _repuestos[i];
    setState(() {
      r.descripcionCtrl.text = repuesto['descripcion'] ?? '';
      r.idRepuesto = repuesto['id_repuesto'];
      r.stockActual = repuesto['stock_actual'] is int
          ? repuesto['stock_actual']
          : int.tryParse('${repuesto['stock_actual']}');
      r.stockMinimo = repuesto['stock_minimo'] is int
          ? repuesto['stock_minimo']
          : int.tryParse('${repuesto['stock_minimo']}');
      r.resultados = [];
    });
    FocusScope.of(context).unfocus();
  }

  double get _hhTotal => _actividades.fold(0.0, (s, a) => s + a.hh);

  double get _costoRepuestos =>
      _repuestos.fold(0.0, (s, r) => s + (double.tryParse(r.costoCtrl.text) ?? 0));

  double get _costoPersonal =>
      _personal.fold(0.0, (s, p) => s + (double.tryParse(p.costoCtrl.text) ?? 0));

  double get _costoTotal => _costoRepuestos + _costoPersonal;

  // Repuestos vinculados al almacen cuyo stock no alcanza para lo pedido.
  // Se muestra como aviso; NO bloquea el envio de la planificacion.
  List<_Repuesto> get _repuestosSinStock =>
      _repuestos.where((r) => r.sinStockSuficiente).toList();

  Future<void> _guardar() async {
    if (_nombreTrabajoCtrl.text.trim().isEmpty) {
      setState(() => _error = 'Ponle un nombre al trabajo antes de continuar');
      return;
    }
    final actividadesValidas =
        _actividades.where((a) => a.actividadCtrl.text.trim().isNotEmpty).toList();
    if (actividadesValidas.isEmpty) {
      setState(() => _error = 'Describe al menos una actividad');
      return;
    }

    setState(() {
      _guardando = true;
      _error = null;
    });

    try {
      final body = {
        'id_chequeo_origen': widget.idChequeoOrigen,
        'id_maquina': widget.idMaquina,
        'nombre_trabajo': _nombreTrabajoCtrl.text.trim(),
        'codigo': _codigoCtrl.text.trim().isEmpty ? null : _codigoCtrl.text.trim(),
        'actividades': actividadesValidas
            .asMap()
            .entries
            .map((e) => {
                  'orden': e.key + 1,
                  'actividad': e.value.actividadCtrl.text.trim(),
                  'hh': e.value.hh,
                  'tiempo_min': e.value.tiempoMin,
                })
            .toList(),
        'repuestos': _repuestos
            .where((r) => r.descripcionCtrl.text.trim().isNotEmpty)
            .map((r) => {
                  'id_repuesto': r.idRepuesto,
                  'descripcion': r.descripcionCtrl.text.trim(),
                  'cantidad': r.cantidad,
                  'costo': double.tryParse(r.costoCtrl.text) ?? 0,
                })
            .toList(),
        'personal': _personal
            .where((p) => p.rolCtrl.text.trim().isNotEmpty)
            .map((p) => {
                  'rol': p.rolCtrl.text.trim(),
                  'tarifa_hora': 0,
                  'horas': p.horas,
                  'costo': double.tryParse(p.costoCtrl.text) ?? 0,
                })
            .toList(),
      };

      await ApiService.crearPlanificacion(body);

      if (!mounted) return;
      final huboAvisoStock = _repuestosSinStock.isNotEmpty;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(
            huboAvisoStock
                ? 'Planificación enviada. Se avisó al administrador sobre repuestos sin stock suficiente.'
                : 'Planificación enviada al administrador',
          ),
          backgroundColor: huboAvisoStock ? const Color(0xFFB26A00) : const Color(0xFF2E7D32),
          duration: const Duration(seconds: 4),
        ),
      );
      Navigator.of(context).pop(true);
    } catch (e) {
      setState(() => _error = e.toString().replaceAll('Exception: ', ''));
    } finally {
      if (mounted) setState(() => _guardando = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: _colorFondo,
      body: Column(
        children: [
          _buildHeader(),
          Expanded(
            child: ListView(
              padding: const EdgeInsets.fromLTRB(16, 14, 16, 16),
              children: [
                _buildDatosGenerales(),
                const SizedBox(height: 16),
                _buildTituloSeccion(
                  '¿Qué se va a hacer?',
                  _cargandoCatalogo
                      ? 'Cargando catálogo...'
                      : 'Escribe un código o describe la actividad',
                ),
                const SizedBox(height: 8),
                ..._actividades.asMap().entries.map((e) => _buildTarjetaActividad(e.key)),
                _buildBotonAgregarGrande('Agregar actividad', _agregarActividad),
                const SizedBox(height: 20),
                _buildTituloSeccion('¿Qué repuestos se usarán?', 'Busca en el almacén o escribe uno nuevo'),
                const SizedBox(height: 8),
                if (_repuestos.isEmpty) _buildVacio(Icons.build_outlined, 'Sin repuestos agregados todavía'),
                ..._repuestos.asMap().entries.map((e) => _buildTarjetaRepuesto(e.key)),
                _buildBotonAgregarGrande('Agregar repuesto', _agregarRepuesto),
                const SizedBox(height: 20),
                _buildTituloSeccion('¿Quién va a trabajar?', 'Personal necesario para el trabajo'),
                const SizedBox(height: 8),
                if (_personal.isEmpty) _buildVacio(Icons.people_outline, 'Sin personal agregado todavía'),
                ..._personal.asMap().entries.map((e) => _buildTarjetaPersonal(e.key)),
                _buildBotonAgregarGrande('Agregar personal', _agregarPersonal),
                const SizedBox(height: 20),
                _buildResumenCostos(),
                if (_repuestosSinStock.isNotEmpty) ...[
                  const SizedBox(height: 12),
                  _buildAvisoStockGlobal(),
                ],
                if (_error != null) ...[
                  const SizedBox(height: 12),
                  _buildErrorBox(),
                ],
                const SizedBox(height: 90),
              ],
            ),
          ),
        ],
      ),
      bottomNavigationBar: _buildBarraInferior(),
    );
  }

  Widget _buildHeader() {
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.fromLTRB(16, 54, 16, 20),
      decoration: const BoxDecoration(
        color: _colorPrimario,
        borderRadius: BorderRadius.vertical(bottom: Radius.circular(24)),
      ),
      child: Row(
        children: [
          IconButton(
            icon: const Icon(Icons.arrow_back_rounded, color: Colors.white),
            onPressed: () => Navigator.of(context).pop(false),
            padding: EdgeInsets.zero,
            constraints: const BoxConstraints(),
          ),
          const SizedBox(width: 8),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const Text(
                  'Planificación del trabajo',
                  style: TextStyle(color: Colors.white, fontSize: 17, fontWeight: FontWeight.bold),
                ),
                Text(
                  widget.nombreMaquina,
                  style: TextStyle(color: Colors.white.withOpacity(0.75), fontSize: 12.5),
                  overflow: TextOverflow.ellipsis,
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildTituloSeccion(String titulo, String subtitulo) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(titulo, style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 15.5)),
        const SizedBox(height: 2),
        Text(subtitulo, style: TextStyle(fontSize: 12, color: Colors.grey.shade500)),
      ],
    );
  }

  Widget _buildVacio(IconData icono, String texto) {
    return Container(
      width: double.infinity,
      margin: const EdgeInsets.only(bottom: 8),
      padding: const EdgeInsets.symmetric(vertical: 18),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(14),
        border: Border.all(color: Colors.grey.shade200, style: BorderStyle.solid),
      ),
      child: Column(
        children: [
          Icon(icono, size: 26, color: Colors.grey.shade300),
          const SizedBox(height: 6),
          Text(texto, style: TextStyle(fontSize: 12.5, color: Colors.grey.shade400)),
        ],
      ),
    );
  }

  Widget _buildDatosGenerales() {
    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(16),
        boxShadow: [BoxShadow(color: Colors.black.withOpacity(0.04), blurRadius: 10, offset: const Offset(0, 3))],
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text('Nombre del trabajo', style: TextStyle(fontSize: 12.5, fontWeight: FontWeight.w600, color: Colors.grey.shade600)),
          const SizedBox(height: 6),
          TextField(
            controller: _nombreTrabajoCtrl,
            style: const TextStyle(fontSize: 14.5, fontWeight: FontWeight.w600),
            decoration: _decoCampo('Ej: Reparación de fuga en bomba'),
          ),
          const SizedBox(height: 14),
          Text('Código (opcional)', style: TextStyle(fontSize: 12.5, fontWeight: FontWeight.w600, color: Colors.grey.shade600)),
          const SizedBox(height: 6),
          TextField(
            controller: _codigoCtrl,
            style: const TextStyle(fontSize: 14),
            decoration: _decoCampo('Ej: RC-4175'),
          ),
        ],
      ),
    );
  }

  InputDecoration _decoCampo(String hint) {
    return InputDecoration(
      hintText: hint,
      hintStyle: TextStyle(fontSize: 13, color: Colors.grey.shade400),
      filled: true,
      fillColor: Colors.grey.shade50,
      border: OutlineInputBorder(borderRadius: BorderRadius.circular(10), borderSide: BorderSide.none),
      contentPadding: const EdgeInsets.symmetric(horizontal: 12, vertical: 12),
    );
  }

  Widget _tarjetaBase({required int numero, required VoidCallback onEliminar, required Widget child}) {
    return Container(
      margin: const EdgeInsets.only(bottom: 10),
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(16),
        boxShadow: [BoxShadow(color: Colors.black.withOpacity(0.04), blurRadius: 10, offset: const Offset(0, 3))],
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Container(
                width: 24,
                height: 24,
                decoration: BoxDecoration(color: _colorPrimario.withOpacity(0.1), shape: BoxShape.circle),
                alignment: Alignment.center,
                child: Text(
                  '$numero',
                  style: const TextStyle(fontSize: 12, fontWeight: FontWeight.bold, color: _colorPrimario),
                ),
              ),
              InkWell(
                onTap: onEliminar,
                borderRadius: BorderRadius.circular(20),
                child: Padding(
                  padding: const EdgeInsets.all(4),
                  child: Icon(Icons.delete_outline_rounded, size: 19, color: Colors.red.shade300),
                ),
              ),
            ],
          ),
          const SizedBox(height: 8),
          child,
        ],
      ),
    );
  }

  Widget _stepper({
    required String label,
    required num valor,
    required String unidad,
    required VoidCallback onMenos,
    required VoidCallback onMas,
  }) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(label, style: TextStyle(fontSize: 11.5, color: Colors.grey.shade500, fontWeight: FontWeight.w600)),
        const SizedBox(height: 4),
        Container(
          decoration: BoxDecoration(
            color: Colors.grey.shade50,
            borderRadius: BorderRadius.circular(10),
            border: Border.all(color: Colors.grey.shade200),
          ),
          child: Row(
            mainAxisSize: MainAxisSize.min,
            children: [
              _botonStepper(Icons.remove_rounded, onMenos),
              SizedBox(
                width: 52,
                child: Text(
                  '$valor$unidad',
                  textAlign: TextAlign.center,
                  style: const TextStyle(fontSize: 14, fontWeight: FontWeight.bold),
                ),
              ),
              _botonStepper(Icons.add_rounded, onMas),
            ],
          ),
        ),
      ],
    );
  }

  Widget _botonStepper(IconData icono, VoidCallback onTap) {
    return InkWell(
      onTap: onTap,
      child: Container(
        width: 34,
        height: 40,
        alignment: Alignment.center,
        child: Icon(icono, size: 18, color: _colorPrimario),
      ),
    );
  }

  Widget _campoCosto(TextEditingController ctrl, {String label = 'Costo estimado'}) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(label, style: TextStyle(fontSize: 11.5, color: Colors.grey.shade500, fontWeight: FontWeight.w600)),
        const SizedBox(height: 4),
        SizedBox(
          width: 90,
          child: TextField(
            controller: ctrl,
            keyboardType: const TextInputType.numberWithOptions(decimal: true),
            style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w600),
            decoration: InputDecoration(
              prefixText: '\$ ',
              prefixStyle: const TextStyle(fontSize: 14, color: Colors.grey),
              hintText: '0.00',
              filled: true,
              fillColor: Colors.grey.shade50,
              border: OutlineInputBorder(borderRadius: BorderRadius.circular(10), borderSide: BorderSide.none),
              contentPadding: const EdgeInsets.symmetric(horizontal: 10, vertical: 10),
            ),
            onChanged: (_) => setState(() {}),
          ),
        ),
      ],
    );
  }

  Widget _buildTarjetaActividad(int i) {
    final a = _actividades[i];
    return _tarjetaBase(
      numero: i + 1,
      onEliminar: () => _quitarActividad(i),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          TextField(
            controller: a.actividadCtrl,
            style: const TextStyle(fontSize: 14),
            maxLines: 2,
            minLines: 1,
            decoration: InputDecoration(
              hintText: 'Código o descripción. Ej: RC-001 o "Limpieza de filtros"',
              hintStyle: TextStyle(fontSize: 12.5, color: Colors.grey.shade400),
              filled: true,
              fillColor: Colors.grey.shade50,
              prefixIcon: Icon(Icons.search_rounded, size: 19, color: Colors.grey.shade400),
              suffixIcon: a.vinculada
                  ? const Icon(Icons.check_circle_rounded, color: Color(0xFF2E7D32), size: 20)
                  : null,
              border: OutlineInputBorder(borderRadius: BorderRadius.circular(10), borderSide: BorderSide.none),
              contentPadding: const EdgeInsets.symmetric(horizontal: 12, vertical: 12),
            ),
            onChanged: (texto) => _onBuscarActividad(i, texto),
          ),
          if (a.vinculada)
            Padding(
              padding: const EdgeInsets.only(top: 6),
              child: Row(
                children: [
                  const Icon(Icons.auto_awesome_rounded, size: 12, color: Color(0xFF2E7D32)),
                  const SizedBox(width: 4),
                  Text(
                    'Autocompletado desde el catálogo',
                    style: TextStyle(fontSize: 11, color: Colors.green.shade700, fontWeight: FontWeight.w600),
                  ),
                ],
              ),
            ),
          if (a.sugerencias.isNotEmpty) _buildSugerenciasActividad(i),
          const SizedBox(height: 10),
          Row(
            children: [
              _stepper(
                label: 'Horas-hombre',
                valor: a.hh,
                unidad: '',
                onMenos: () => setState(() => a.hh = (a.hh - 0.25).clamp(0, 999)),
                onMas: () => setState(() => a.hh = a.hh + 0.25),
              ),
              const SizedBox(width: 16),
              _stepper(
                label: 'Tiempo',
                valor: a.tiempoMin,
                unidad: ' min',
                onMenos: () => setState(() => a.tiempoMin = (a.tiempoMin - 5).clamp(0, 999)),
                onMas: () => setState(() => a.tiempoMin = a.tiempoMin + 5),
              ),
            ],
          ),
        ],
      ),
    );
  }

  Widget _buildSugerenciasActividad(int i) {
    final a = _actividades[i];
    return Container(
      margin: const EdgeInsets.only(top: 6),
      decoration: BoxDecoration(
        color: Colors.grey.shade50,
        borderRadius: BorderRadius.circular(10),
        border: Border.all(color: Colors.grey.shade200),
      ),
      constraints: const BoxConstraints(maxHeight: 220),
      child: ListView.separated(
        shrinkWrap: true,
        padding: const EdgeInsets.symmetric(vertical: 4),
        itemCount: a.sugerencias.length,
        separatorBuilder: (_, __) => Divider(height: 1, color: Colors.grey.shade200),
        itemBuilder: (context, idx) {
          final act = a.sugerencias[idx];
          return ListTile(
            dense: true,
            onTap: () => _seleccionarActividad(i, act),
            leading: Container(
              padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
              decoration: BoxDecoration(
                color: _colorPrimario.withOpacity(0.1),
                borderRadius: BorderRadius.circular(6),
              ),
              child: Text(
                act['codigo'] ?? '—',
                style: TextStyle(fontSize: 11, fontWeight: FontWeight.bold, color: _colorPrimario),
              ),
            ),
            title: Text(
              act['actividad'] ?? '',
              style: const TextStyle(fontSize: 12.5, fontWeight: FontWeight.w600),
              maxLines: 2,
              overflow: TextOverflow.ellipsis,
            ),
            subtitle: Text(
              '${act['hh'] ?? 0} H-H · ${act['tiempo_min'] ?? 0} min',
              style: TextStyle(fontSize: 10.5, color: Colors.grey.shade500),
            ),
          );
        },
      ),
    );
  }

  Widget _buildTarjetaRepuesto(int i) {
    final r = _repuestos[i];
    final tieneVinculo = r.idRepuesto != null;
    final sinStock = r.sinStockSuficiente;

    return _tarjetaBase(
      numero: i + 1,
      onEliminar: () => _quitarRepuesto(i),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          TextField(
            controller: r.descripcionCtrl,
            style: const TextStyle(fontSize: 14),
            decoration: InputDecoration(
              hintText: 'Busca en el almacén... Ej: faja de transmisión',
              hintStyle: TextStyle(fontSize: 13, color: Colors.grey.shade400),
              filled: true,
              fillColor: Colors.grey.shade50,
              prefixIcon: Icon(Icons.search_rounded, size: 19, color: Colors.grey.shade400),
              suffixIcon: r.buscando
                  ? const Padding(
                      padding: EdgeInsets.all(12),
                      child: SizedBox(
                        width: 14,
                        height: 14,
                        child: CircularProgressIndicator(strokeWidth: 2),
                      ),
                    )
                  : (tieneVinculo
                      ? Icon(
                          sinStock ? Icons.warning_rounded : Icons.check_circle_rounded,
                          color: sinStock ? Colors.orange.shade700 : const Color(0xFF2E7D32),
                          size: 20,
                        )
                      : null),
              border: OutlineInputBorder(borderRadius: BorderRadius.circular(10), borderSide: BorderSide.none),
              contentPadding: const EdgeInsets.symmetric(horizontal: 12, vertical: 12),
            ),
            onChanged: (texto) => _onBuscarRepuesto(i, texto),
          ),
          if (tieneVinculo && !sinStock)
            Padding(
              padding: const EdgeInsets.only(top: 6),
              child: Row(
                children: [
                  const Icon(Icons.inventory_2_outlined, size: 12, color: Color(0xFF2E7D32)),
                  const SizedBox(width: 4),
                  Text(
                    'Vinculado al almacén',
                    style: TextStyle(fontSize: 11, color: Colors.green.shade700, fontWeight: FontWeight.w600),
                  ),
                ],
              ),
            ),
          if (sinStock) _buildAvisoStockRepuesto(r),
          if (r.resultados.isNotEmpty) _buildResultadosBusqueda(i),
          const SizedBox(height: 10),
          Row(
            children: [
              _stepper(
                label: 'Cantidad',
                valor: r.cantidad,
                unidad: '',
                onMenos: () => setState(() => r.cantidad = (r.cantidad - 1).clamp(0, 999)),
                onMas: () => setState(() => r.cantidad = r.cantidad + 1),
              ),
              const SizedBox(width: 16),
              _campoCosto(r.costoCtrl),
            ],
          ),
        ],
      ),
    );
  }

  Widget _buildAvisoStockRepuesto(_Repuesto r) {
    return Container(
      margin: const EdgeInsets.only(top: 8),
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 8),
      decoration: BoxDecoration(
        color: Colors.orange.shade50,
        borderRadius: BorderRadius.circular(10),
        border: Border.all(color: Colors.orange.shade200),
      ),
      child: Row(
        children: [
          Icon(Icons.warning_amber_rounded, size: 15, color: Colors.orange.shade800),
          const SizedBox(width: 6),
          Expanded(
            child: Text(
              'Sin stock suficiente: hay ${r.stockActual} disponible(s), se está pidiendo ${r.cantidad.toStringAsFixed(0)}. Se puede enviar igual; se avisará al administrador.',
              style: TextStyle(fontSize: 11, color: Colors.orange.shade800, fontWeight: FontWeight.w600),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildAvisoStockGlobal() {
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(color: Colors.orange.shade50, borderRadius: BorderRadius.circular(12)),
      child: Row(
        children: [
          Icon(Icons.warning_amber_rounded, color: Colors.orange.shade800, size: 18),
          const SizedBox(width: 8),
          Expanded(
            child: Text(
              '${_repuestosSinStock.length} repuesto(s) no tienen stock suficiente. Puedes enviar la planificación igual: se notificará al administrador para que lo revise antes de aprobarla.',
              style: TextStyle(color: Colors.orange.shade800, fontSize: 12.5, fontWeight: FontWeight.w600),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildResultadosBusqueda(int i) {
    final r = _repuestos[i];
    return Container(
      margin: const EdgeInsets.only(top: 6),
      decoration: BoxDecoration(
        color: Colors.grey.shade50,
        borderRadius: BorderRadius.circular(10),
        border: Border.all(color: Colors.grey.shade200),
      ),
      constraints: const BoxConstraints(maxHeight: 220),
      child: ListView.separated(
        shrinkWrap: true,
        padding: const EdgeInsets.symmetric(vertical: 4),
        itemCount: r.resultados.length,
        separatorBuilder: (_, __) => Divider(height: 1, color: Colors.grey.shade200),
        itemBuilder: (context, idx) {
          final item = r.resultados[idx];
          final stock = item['stock_actual'];
          final sinStock = stock != null && stock <= 0;
          final stockBajo = !sinStock && item['stock_minimo'] != null && stock != null && stock <= item['stock_minimo'];
          return ListTile(
            dense: true,
            onTap: () => _seleccionarRepuesto(i, item),
            title: Text(
              item['descripcion'] ?? '',
              style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w600),
            ),
            subtitle: Text(
              [item['marca'], item['modelo']].where((v) => v != null && v.toString().isNotEmpty).join(' / '),
              style: TextStyle(fontSize: 11, color: Colors.grey.shade500),
            ),
            trailing: stock != null
                ? Text(
                    sinStock ? 'Sin stock' : '$stock ${item['unidad_medida'] ?? ''}',
                    style: TextStyle(
                      fontSize: 11,
                      fontWeight: FontWeight.w700,
                      color: sinStock
                          ? Colors.red.shade700
                          : (stockBajo ? Colors.orange.shade700 : Colors.green.shade700),
                    ),
                  )
                : null,
          );
        },
      ),
    );
  }

  Widget _buildTarjetaPersonal(int i) {
    final p = _personal[i];
    return _tarjetaBase(
      numero: i + 1,
      onEliminar: () => _quitarPersonal(i),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          TextField(
            controller: p.rolCtrl,
            style: const TextStyle(fontSize: 14),
            decoration: _decoCampo('¿Quién va a trabajar?'),
          ),
          const SizedBox(height: 8),
          Wrap(
            spacing: 6,
            runSpacing: 6,
            children: _rolesComunes.map((rol) {
              return InkWell(
                onTap: () => setState(() => p.rolCtrl.text = rol),
                borderRadius: BorderRadius.circular(20),
                child: Container(
                  padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
                  decoration: BoxDecoration(
                    color: Colors.grey.shade100,
                    borderRadius: BorderRadius.circular(20),
                  ),
                  child: Text(rol, style: TextStyle(fontSize: 11, color: Colors.grey.shade700)),
                ),
              );
            }).toList(),
          ),
          const SizedBox(height: 10),
          Row(
            children: [
              _stepper(
                label: 'Horas',
                valor: p.horas,
                unidad: '',
                onMenos: () => setState(() => p.horas = (p.horas - 0.5).clamp(0, 999)),
                onMas: () => setState(() => p.horas = p.horas + 0.5),
              ),
              const SizedBox(width: 16),
              _campoCosto(p.costoCtrl),
            ],
          ),
        ],
      ),
    );
  }

  Widget _buildBotonAgregarGrande(String texto, VoidCallback onTap) {
    return InkWell(
      onTap: onTap,
      borderRadius: BorderRadius.circular(14),
      child: Container(
        width: double.infinity,
        padding: const EdgeInsets.symmetric(vertical: 14),
        decoration: BoxDecoration(
          borderRadius: BorderRadius.circular(14),
          border: Border.all(color: _colorPrimario.withOpacity(0.35), style: BorderStyle.solid),
        ),
        child: Row(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            const Icon(Icons.add_circle_outline_rounded, size: 18, color: _colorPrimario),
            const SizedBox(width: 6),
            Text(texto, style: const TextStyle(fontSize: 13.5, fontWeight: FontWeight.w600, color: _colorPrimario)),
          ],
        ),
      ),
    );
  }

  Widget _buildResumenCostos() {
    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: _colorPrimario,
        borderRadius: BorderRadius.circular(16),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          const Row(
            children: [
              Icon(Icons.receipt_long_rounded, color: Colors.white, size: 18),
              SizedBox(width: 6),
              Text('Resumen del trabajo', style: TextStyle(color: Colors.white, fontWeight: FontWeight.bold, fontSize: 14)),
            ],
          ),
          const SizedBox(height: 12),
          _filaResumen('Horas-hombre totales', _hhTotal.toStringAsFixed(2)),
          _filaResumen('Costo en repuestos', '\$${_costoRepuestos.toStringAsFixed(2)}'),
          _filaResumen('Costo en personal', '\$${_costoPersonal.toStringAsFixed(2)}'),
          const Divider(color: Colors.white24, height: 20),
          _filaResumen('Costo total estimado', '\$${_costoTotal.toStringAsFixed(2)}', destacado: true),
        ],
      ),
    );
  }

  Widget _filaResumen(String label, String valor, {bool destacado = false}) {
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 3),
      child: Row(
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        children: [
          Text(label, style: TextStyle(color: Colors.white.withOpacity(0.85), fontSize: destacado ? 14 : 12.5)),
          Text(
            valor,
            style: TextStyle(
              color: Colors.white,
              fontSize: destacado ? 17 : 13,
              fontWeight: destacado ? FontWeight.bold : FontWeight.w600,
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildErrorBox() {
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(color: Colors.red.shade50, borderRadius: BorderRadius.circular(12)),
      child: Row(
        children: [
          Icon(Icons.error_outline_rounded, color: Colors.red.shade700, size: 18),
          const SizedBox(width: 8),
          Expanded(child: Text(_error!, style: TextStyle(color: Colors.red.shade700, fontSize: 12.5))),
        ],
      ),
    );
  }

  Widget _buildBarraInferior() {
    return Container(
      padding: const EdgeInsets.fromLTRB(16, 12, 16, 20),
      decoration: BoxDecoration(
        color: Colors.white,
        boxShadow: [BoxShadow(color: Colors.black.withOpacity(0.06), blurRadius: 12, offset: const Offset(0, -3))],
      ),
      child: SizedBox(
        width: double.infinity,
        height: 52,
        child: FilledButton.icon(
          onPressed: _guardando ? null : _guardar,
          style: FilledButton.styleFrom(
            backgroundColor: _colorPrimario,
            shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
          ),
          icon: _guardando
              ? const SizedBox(width: 18, height: 18, child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white))
              : const Icon(Icons.send_rounded),
          label: Text(
            _guardando ? 'Enviando...' : 'Enviar al administrador',
            style: const TextStyle(fontSize: 14.5, fontWeight: FontWeight.w600),
          ),
        ),
      ),
    );
  }
}