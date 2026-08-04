import 'package:flutter/material.dart';
import '../services/api_service.dart';
import 'planificacion_screen.dart';

class CompletarChequeoScreen extends StatefulWidget {
  final int idChequeo;

  const CompletarChequeoScreen({super.key, required this.idChequeo});

  @override
  State<CompletarChequeoScreen> createState() => _CompletarChequeoScreenState();
}

class _CompletarChequeoScreenState extends State<CompletarChequeoScreen> {
  static const _colorPrimario = Color(0xFF1E3A5F);
  static const _colorFondo = Color(0xFFF4F6F9);

  bool _cargando = true;
  bool _guardando = false;
  String? _error;

  Map<String, dynamic>? _chequeo;
  List<dynamic> _items = [];
  List<dynamic> _tiposResultado = [];
  bool _soloLectura = false;

  // id_item -> id_resultado seleccionado
  final Map<int, int> _resultados = {};
  // id_item -> texto de comentario (opcional)
  final Map<int, String> _comentarios = {};

  final _comentariosAdicionalesCtrl = TextEditingController();

  @override
  void initState() {
    super.initState();
    _cargarDetalle();
  }

  @override
  void dispose() {
    _comentariosAdicionalesCtrl.dispose();
    super.dispose();
  }

  Future<void> _cargarDetalle() async {
    setState(() {
      _cargando = true;
      _error = null;
    });
    try {
      final data = await ApiService.detalleChequeo(widget.idChequeo);
      final chequeo = data['chequeo'] as Map<String, dynamic>;
      final items = data['items'] as List<dynamic>;
      final tipos = data['tipos_resultado'] as List<dynamic>;
      final existente = data['detalle_existente'] as List<dynamic>;

      setState(() {
        _chequeo = chequeo;
        _items = items;
        _tiposResultado = tipos;
        _soloLectura = chequeo['estado'] == 'Completado';
        _comentariosAdicionalesCtrl.text = chequeo['comentarios_adicionales'] ?? '';

        for (final d in existente) {
          _resultados[d['id_item']] = d['id_resultado'];
          if (d['comentario'] != null) _comentarios[d['id_item']] = d['comentario'];
        }
      });
    } catch (e) {
      setState(() => _error = e.toString().replaceAll('Exception: ', ''));
    } finally {
      setState(() => _cargando = false);
    }
  }

  // El primer tipo de resultado sembrado es "Correcto" (id_resultado=1 en tu seed)
  int? get _idCorrecto {
    final correcto = _tiposResultado.firstWhere(
      (t) => (t['nombre'] as String).toLowerCase() == 'correcto',
      orElse: () => null,
    );
    return correcto != null ? correcto['id_resultado'] as int : null;
  }

  void _marcarTodoCorrecto() {
    final idCorrecto = _idCorrecto;
    if (idCorrecto == null) return;
    setState(() {
      for (final item in _items) {
        _resultados[item['id_item']] = idCorrecto;
      }
    });
    ScaffoldMessenger.of(context).showSnackBar(
      const SnackBar(content: Text('Todos los ítems marcados como Correcto'), duration: Duration(seconds: 2)),
    );
  }

  Future<void> _abrirSelectorResultado(dynamic item) async {
    if (_soloLectura) return;

    final idItem = item['id_item'] as int;
    final seleccionActual = _resultados[idItem];

    final resultado = await showModalBottomSheet<int>(
      context: context,
      isScrollControlled: true,
      shape: const RoundedRectangleBorder(borderRadius: BorderRadius.vertical(top: Radius.circular(20))),
      builder: (ctx) {
        return SafeArea(
          child: ConstrainedBox(
            constraints: BoxConstraints(maxHeight: MediaQuery.of(ctx).size.height * 0.75),
            child: SingleChildScrollView(
              child: Column(
                mainAxisSize: MainAxisSize.min,
                children: [
                  const SizedBox(height: 12),
                  Container(width: 40, height: 4, decoration: BoxDecoration(color: Colors.grey.shade300, borderRadius: BorderRadius.circular(4))),
                  const SizedBox(height: 16),
                  Padding(
                    padding: const EdgeInsets.symmetric(horizontal: 20),
                    child: Text(
                      item['item'] ?? '',
                      style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 15),
                    ),
                  ),
                  const SizedBox(height: 8),
                  ..._tiposResultado.map((t) {
                    final marcado = seleccionActual == t['id_resultado'];
                    return ListTile(
                      onTap: () => Navigator.of(ctx).pop(t['id_resultado'] as int),
                      leading: Icon(
                        marcado ? Icons.radio_button_checked_rounded : Icons.radio_button_off_rounded,
                        color: marcado ? _colorPrimario : Colors.grey.shade400,
                      ),
                      title: Text(t['nombre'], style: const TextStyle(fontSize: 14)),
                    );
                  }),
                  const SizedBox(height: 20),
                ],
              ),
            ),
          ),
        );
      },
    );

    if (resultado != null) {
      setState(() => _resultados[idItem] = resultado);
    }
  }

  Future<void> _editarComentario(dynamic item) async {
    if (_soloLectura) return;
    final idItem = item['id_item'] as int;
    final ctrl = TextEditingController(text: _comentarios[idItem] ?? '');

    final texto = await showDialog<String>(
      context: context,
      builder: (ctx) => AlertDialog(
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
        title: const Text('Comentario del ítem'),
        content: TextField(
          controller: ctrl,
          maxLines: 3,
          decoration: const InputDecoration(hintText: 'Ej: fuga leve de aceite...'),
        ),
        actions: [
          TextButton(onPressed: () => Navigator.of(ctx).pop(), child: const Text('Cancelar')),
          FilledButton(onPressed: () => Navigator.of(ctx).pop(ctrl.text), child: const Text('Guardar')),
        ],
      ),
    );

    if (texto != null) {
      setState(() {
        if (texto.trim().isEmpty) {
          _comentarios.remove(idItem);
        } else {
          _comentarios[idItem] = texto.trim();
        }
      });
    }
  }

  bool get _todosMarcados => _items.every((item) => _resultados.containsKey(item['id_item']));

  Future<void> _completar() async {
    if (!_todosMarcados) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Marca el resultado de todos los ítems antes de completar')),
      );
      return;
    }

    final confirmar = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
        title: const Text('¿Completar hoja de chequeo?'),
        content: const Text('Una vez completada no podrás editar los resultados.'),
        actionsAlignment: MainAxisAlignment.center,
        actions: [
          TextButton(onPressed: () => Navigator.of(ctx).pop(false), child: const Text('Revisar de nuevo')),
          FilledButton(onPressed: () => Navigator.of(ctx).pop(true), child: const Text('Completar')),
        ],
      ),
    );
    if (confirmar != true) return;

    setState(() => _guardando = true);
    try {
      final resultados = _items.map((item) {
        final idItem = item['id_item'] as int;
        return {
          'id_item': idItem,
          'id_resultado': _resultados[idItem],
          'comentario': _comentarios[idItem],
        };
      }).toList();

      await ApiService.completarChequeo(
        widget.idChequeo,
        resultados,
        comentariosAdicionales: _comentariosAdicionalesCtrl.text.trim().isEmpty
            ? null
            : _comentariosAdicionalesCtrl.text.trim(),
      );

      if (!mounted) return;

      // Sugerimos el nombre del trabajo listando los items que NO salieron correctos
      final idCorrecto = _idCorrecto;
      final hallazgos = _items.where((item) {
        final r = _resultados[item['id_item']];
        return idCorrecto != null && r != idCorrecto;
      }).map((item) => item['item'] as String).toList();

      final sugerencia = hallazgos.isEmpty
          ? (_chequeo?['nombre_maquina'] ?? '')
          : hallazgos.join(', ');

      final irAPlanificar = await showDialog<bool>(
        context: context,
        builder: (ctx) => AlertDialog(
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
          title: const Text('Hoja completada'),
          content: const Text('¿Deseas crear ahora la planificación de trabajo para esta máquina?'),
          actionsAlignment: MainAxisAlignment.center,
          actions: [
            TextButton(onPressed: () => Navigator.of(ctx).pop(false), child: const Text('Más tarde')),
            FilledButton(onPressed: () => Navigator.of(ctx).pop(true), child: const Text('Crear planificación')),
          ],
        ),
      );

      if (!mounted) return;

      if (irAPlanificar == true) {
        await Navigator.of(context).push(
          MaterialPageRoute(
            builder: (_) => PlanificacionScreen(
              idChequeoOrigen: widget.idChequeo,
              idMaquina: _chequeo?['id_maquina'] ?? '',
              nombreMaquina: _chequeo?['nombre_maquina'] ?? '',
              nombreTrabajoSugerido: sugerencia,
            ),
          ),
        );
      }

      if (!mounted) return;
      Navigator.of(context).pop(true);
    } catch (e) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text(e.toString().replaceAll('Exception: ', ''))),
      );
    } finally {
      if (mounted) setState(() => _guardando = false);
    }
  }

  // Agrupa los items por componente, respetando el orden que ya viene del backend
  Map<String, List<dynamic>> get _itemsAgrupados {
    final grupos = <String, List<dynamic>>{};
    for (final item in _items) {
      final comp = item['componente'] as String;
      grupos.putIfAbsent(comp, () => []).add(item);
    }
    return grupos;
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: _colorFondo,
      body: _cargando
          ? const Center(child: CircularProgressIndicator())
          : _error != null
          ? _buildError()
          : Column(
              children: [
                _buildHeader(),
                if (!_soloLectura) _buildBotonMarcarTodo(),
                Expanded(child: _buildLista()),
                if (!_soloLectura) _buildBarraInferior(),
              ],
            ),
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
            FilledButton.icon(onPressed: _cargarDetalle, icon: const Icon(Icons.refresh), label: const Text('Reintentar')),
          ],
        ),
      ),
    );
  }

  Widget _buildHeader() {
    final marcados = _resultados.length;
    final total = _items.length;

    return Container(
      width: double.infinity,
      padding: const EdgeInsets.fromLTRB(16, 54, 16, 20),
      decoration: const BoxDecoration(
        color: _colorPrimario,
        borderRadius: BorderRadius.vertical(bottom: Radius.circular(24)),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              IconButton(
                icon: const Icon(Icons.arrow_back_rounded, color: Colors.white),
                onPressed: () => Navigator.of(context).pop(),
                padding: EdgeInsets.zero,
                constraints: const BoxConstraints(),
              ),
              const SizedBox(width: 8),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      _chequeo?['nombre_maquina'] ?? '',
                      style: const TextStyle(color: Colors.white, fontSize: 17, fontWeight: FontWeight.bold),
                      overflow: TextOverflow.ellipsis,
                    ),
                    Text(
                      _chequeo?['nombre_plantilla'] ?? 'Hoja de chequeo',
                      style: TextStyle(color: Colors.white.withOpacity(0.75), fontSize: 12.5),
                      overflow: TextOverflow.ellipsis,
                    ),
                  ],
                ),
              ),
              if (_soloLectura)
                Container(
                  padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
                  decoration: BoxDecoration(color: Colors.white.withOpacity(0.15), borderRadius: BorderRadius.circular(20)),
                  child: const Text('Completado', style: TextStyle(color: Colors.white, fontSize: 11, fontWeight: FontWeight.w700)),
                ),
            ],
          ),
          if (!_soloLectura) ...[
            const SizedBox(height: 16),
            ClipRRect(
              borderRadius: BorderRadius.circular(8),
              child: LinearProgressIndicator(
                value: total == 0 ? 0 : marcados / total,
                minHeight: 6,
                backgroundColor: Colors.white.withOpacity(0.15),
                valueColor: const AlwaysStoppedAnimation(Colors.white),
              ),
            ),
            const SizedBox(height: 6),
            Text(
              '$marcados de $total ítems marcados',
              style: TextStyle(color: Colors.white.withOpacity(0.75), fontSize: 11.5),
            ),
          ],
        ],
      ),
    );
  }

  Widget _buildBotonMarcarTodo() {
    return Padding(
      padding: const EdgeInsets.fromLTRB(16, 14, 16, 4),
      child: OutlinedButton.icon(
        onPressed: _marcarTodoCorrecto,
        icon: const Icon(Icons.done_all_rounded, size: 18),
        label: const Text('Marcar todo como Correcto'),
        style: OutlinedButton.styleFrom(
          foregroundColor: _colorPrimario,
          side: const BorderSide(color: _colorPrimario),
          minimumSize: const Size(double.infinity, 44),
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
        ),
      ),
    );
  }

  Widget _buildLista() {
    final grupos = _itemsAgrupados;
    return ListView(
      padding: const EdgeInsets.fromLTRB(16, 10, 16, 16),
      children: [
        ...grupos.entries.map((entry) => _buildGrupoComponente(entry.key, entry.value)),
        const SizedBox(height: 8),
        _buildComentariosAdicionales(),
        const SizedBox(height: 90),
      ],
    );
  }

  Widget _buildGrupoComponente(String componente, List<dynamic> items) {
    return Container(
      margin: const EdgeInsets.only(bottom: 12),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(16),
        boxShadow: [BoxShadow(color: Colors.black.withOpacity(0.04), blurRadius: 10, offset: const Offset(0, 3))],
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Padding(
            padding: const EdgeInsets.fromLTRB(14, 12, 14, 8),
            child: Text(
              componente,
              style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 13.5),
            ),
          ),
          ...items.map((item) => _buildFilaItem(item)),
        ],
      ),
    );
  }

  Widget _buildFilaItem(dynamic item) {
    final idItem = item['id_item'] as int;
    final idResultado = _resultados[idItem];
    final tieneComentario = _comentarios.containsKey(idItem);

    String? nombreResultado;
    bool esCorrecto = false;
    if (idResultado != null) {
      final tipo = _tiposResultado.firstWhere((t) => t['id_resultado'] == idResultado, orElse: () => null);
      if (tipo != null) {
        nombreResultado = tipo['nombre'];
        esCorrecto = (nombreResultado ?? '').toLowerCase() == 'correcto';
      }
    }

    return InkWell(
      onTap: () => _abrirSelectorResultado(item),
      child: Padding(
        padding: const EdgeInsets.fromLTRB(14, 8, 10, 8),
        child: Row(
          children: [
            Expanded(
              child: Text(item['item'] ?? '', style: const TextStyle(fontSize: 13.5)),
            ),
            if (!_soloLectura)
              IconButton(
                icon: Icon(
                  tieneComentario ? Icons.comment_rounded : Icons.comment_outlined,
                  size: 18,
                  color: tieneComentario ? _colorPrimario : Colors.grey.shade400,
                ),
                onPressed: () => _editarComentario(item),
                padding: EdgeInsets.zero,
                constraints: const BoxConstraints(),
                tooltip: 'Comentario',
              ),
            const SizedBox(width: 6),
            Container(
              padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
              decoration: BoxDecoration(
                color: idResultado == null
                    ? Colors.grey.shade100
                    : (esCorrecto ? Colors.green.withOpacity(0.12) : Colors.orange.withOpacity(0.14)),
                borderRadius: BorderRadius.circular(10),
                border: Border.all(
                  color: idResultado == null
                      ? Colors.grey.shade300
                      : (esCorrecto ? Colors.green.shade300 : Colors.orange.shade300),
                ),
              ),
              child: Text(
                nombreResultado ?? 'Marcar',
                style: TextStyle(
                  fontSize: 11.5,
                  fontWeight: FontWeight.w600,
                  color: idResultado == null
                      ? Colors.grey.shade600
                      : (esCorrecto ? Colors.green.shade800 : Colors.orange.shade800),
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildComentariosAdicionales() {
    return Container(
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(16),
        boxShadow: [BoxShadow(color: Colors.black.withOpacity(0.04), blurRadius: 10, offset: const Offset(0, 3))],
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          const Text('Comentarios adicionales', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 13.5)),
          const SizedBox(height: 8),
          TextField(
            controller: _comentariosAdicionalesCtrl,
            readOnly: _soloLectura,
            maxLines: 3,
            style: const TextStyle(fontSize: 13),
            decoration: InputDecoration(
              hintText: 'Observaciones generales de la revisión...',
              hintStyle: TextStyle(fontSize: 12.5, color: Colors.grey.shade400),
              filled: true,
              fillColor: Colors.grey.shade50,
              border: OutlineInputBorder(borderRadius: BorderRadius.circular(10), borderSide: BorderSide.none),
              contentPadding: const EdgeInsets.all(12),
            ),
          ),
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
        height: 50,
        child: FilledButton.icon(
          onPressed: _guardando ? null : _completar,
          style: FilledButton.styleFrom(
            backgroundColor: _todosMarcados ? _colorPrimario : Colors.grey.shade400,
            shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
          ),
          icon: _guardando
              ? const SizedBox(width: 18, height: 18, child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white))
              : const Icon(Icons.check_circle_outline_rounded),
          label: Text(_guardando ? 'Guardando...' : 'Completar hoja de chequeo'),
        ),
      ),
    );
  }
}