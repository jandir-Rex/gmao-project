
import 'dart:convert';
import 'package:http/http.dart' as http;
import 'package:shared_preferences/shared_preferences.dart';

class ApiService {
  static const String baseUrl = 'https://gmao-project-pjkp.onrender.com/api';


  static Future<Map<String, dynamic>> login(String correo, String password) async {
    final response = await http.post(
      Uri.parse('$baseUrl/auth/login'),
      headers: {'Content-Type': 'application/json'},
      body: jsonEncode({'correo': correo, 'password': password}),
    );
    final data = jsonDecode(response.body);
    if (response.statusCode == 200) {
      final prefs = await SharedPreferences.getInstance();
      await prefs.setString('token', data['token']);
      await prefs.setInt('id_usuario', data['usuario']['id_usuario']);
      await prefs.setString('nombre', data['usuario']['nombre']);
      await prefs.setString('rol', data['usuario']['rol']);
      return data;
    } else {
      throw Exception(data['error'] ?? 'Error al iniciar sesion');
    }
  }

  static Future<Map<String, dynamic>> registrarTecnico({
    required String nombre,
    required String correo,
    required String password,
  }) async {
    final response = await http.post(
      Uri.parse('$baseUrl/auth/registro'),
      headers: {'Content-Type': 'application/json'},
      body: jsonEncode({'nombre': nombre, 'correo': correo, 'password': password}),
    );
    final data = jsonDecode(response.body);
    if (response.statusCode == 201) {
      return data;
    } else {
      throw Exception(data['error'] ?? 'Error al crear la cuenta');
    }
  }

  static Future<String?> getToken() async {
    final prefs = await SharedPreferences.getInstance();
    return prefs.getString('token');
  }

  static Future<int> getIdUsuario() async {
    final prefs = await SharedPreferences.getInstance();
    return prefs.getInt('id_usuario') ?? 0;
  }

  static Future<void> logout() async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.clear();
  }

  static Future<dynamic> get(String endpoint) async {
    final token = await getToken();
    final response = await http.get(
      Uri.parse('$baseUrl$endpoint'),
      headers: {'Content-Type': 'application/json', 'Authorization': 'Bearer $token'},
    );
    final data = jsonDecode(response.body);
    if (response.statusCode == 200) {
      return data;
    } else {
      throw Exception(data['error'] ?? 'Error en la peticion');
    }
  }

  static Future<dynamic> post(String endpoint, Map<String, dynamic> body) async {
    final token = await getToken();
    final response = await http.post(
      Uri.parse('$baseUrl$endpoint'),
      headers: {'Content-Type': 'application/json', 'Authorization': 'Bearer $token'},
      body: jsonEncode(body),
    );
    final data = jsonDecode(response.body);
    if (response.statusCode == 200 || response.statusCode == 201) {
      return data;
    } else {
      throw Exception(data['error'] ?? 'Error en la peticion');
    }
  }

  static Future<List<dynamic>> agendaTecnico(int idTecnico, {String? fecha}) async {
    String endpoint = '/tecnico/$idTecnico/agenda';
    if (fecha != null) endpoint += '?fecha=$fecha';
    final data = await get(endpoint);
    return data as List<dynamic>;
  }

  static Future<Map<String, dynamic>> fichaTecnica(String idMaquina) async {
    final data = await get('/maquinas/$idMaquina/ficha-tecnica');
    return data as Map<String, dynamic>;
  }

  static Future<void> iniciarOt(int nroOt) async {
    await post('/ot/$nroOt/iniciar', {});
  }

  static Future<Map<String, dynamic>> obtenerOt(int nroOt) async {
    final data = await get('/ot/$nroOt');
    return data as Map<String, dynamic>;
  }

  static Future<List<dynamic>> buscarRepuestos(String texto) async {
    final data = await get('/almacen?buscar=${Uri.encodeQueryComponent(texto)}');
    return data as List<dynamic>;
  }

  static Future<void> registrarRepuestosOt(int nroOt, List<Map<String, dynamic>> repuestos) async {
    final token = await getToken();
    final response = await http.post(
      Uri.parse('$baseUrl/ot/$nroOt/repuestos'),
      headers: {'Content-Type': 'application/json', 'Authorization': 'Bearer $token'},
      body: jsonEncode(repuestos),
    );
    final data = jsonDecode(response.body);
    if (response.statusCode != 200) {
      throw Exception(data['error'] ?? 'Error al registrar repuestos');
    }
  }

  static Future<void> completarOt(int nroOt) async {
    final idUsuario = await getIdUsuario();
    await post('/ot/$nroOt/completar', {'id_usuario': idUsuario});
  }

  static Future<void> reportarFaltaRepuesto(int idRepuesto) async {
    final idUsuario = await getIdUsuario();
    await post('/almacen/$idRepuesto/reportar-falta', {'id_usuario': idUsuario});
  }

  static Future<List<dynamic>> misChequeos({String? estado}) async {
    String endpoint = '/chequeos/mias';
    if (estado != null) endpoint += '?estado=${Uri.encodeQueryComponent(estado)}';
    final data = await get(endpoint);
    return data as List<dynamic>;
  }

  static Future<Map<String, dynamic>> detalleChequeo(int idChequeo) async {
    final data = await get('/chequeos/$idChequeo/detalle');
    return data as Map<String, dynamic>;
  }

  static Future<void> completarChequeo(
    int idChequeo,
    List<Map<String, dynamic>> resultados, {
    String? comentariosAdicionales,
  }) async {
    await post('/chequeos/$idChequeo/completar', {
      'resultados': resultados,
      'comentarios_adicionales': comentariosAdicionales,
    });
  }

  static Future<Map<String, dynamic>?> planificacionPorChequeo(int idChequeo) async {
    final data = await get('/planificaciones/chequeo/$idChequeo');
    return data == null ? null : data as Map<String, dynamic>;
  }

  static Future<void> crearPlanificacion(Map<String, dynamic> body) async {
    await post('/planificaciones', body);
  }

  static Future<List<dynamic>> listaTrabajo() async {
    final data = await get('/tareas-catalogo');
    return data as List<dynamic>;
  }

  static Future<Map<String, dynamic>> actividadesDeTarea(int idTarea) async {
    final data = await get('/tareas-catalogo/$idTarea/actividades');
    return data as Map<String, dynamic>;
  }

  static Future<List<dynamic>> todasLasActividades() async {
    final data = await get('/tareas-catalogo/actividades-todas');
    return data as List<dynamic>;
  }
}