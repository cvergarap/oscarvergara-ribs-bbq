/**
 * RIBS BBQ - Backend de pedidos (Google Apps Script, Web App).
 *
 * Copyright (c) 2026 Oscar Vergara. Todos los derechos reservados. Ver LICENSE.
 *
 * Versión: 1.8.0 (2026-12-21). Al publicar, escribir la misma versión en la descripción
 * de "Nueva versión" y subir VERSION abajo. La web la puede ver en el GET (campo version).
 *
 * Historial:
 *   1.8.0  2026-12-21  Gestión: gestion_login/verificar/salir con clave en propiedades del script (CLAVE_GESTION) y token de 2 h.
 *   1.7.0  2026-12-16  Bebidas: pestaña Bebidas, columna Bebidas en Pedidos (máx. una por plato) y campo bebidas en el GET.
 *   1.6.0  2026-12-15  Config qr_tipo (Fijo/Dinámico) y qr_url para el QR de pago Bre-B (campos qr_tipo y qr_url en el GET).
 *   1.5.0  2026-12-15  Config descripcion_producto: texto de la portada editable desde la hoja (campo descripcion_producto en el GET).
 *   1.4.0  2026-12-15  configurarCostos(): pestañas Costos_* (insumos, gastos, resumen con parámetros); no se exponen en el GET.
 *   1.3.1  2026-11-15  Emojis del mensaje de salida: ENLACE_EN_CAMINO y api.whatsapp.com (no wa.me).
 *   1.3.0  2026-11-15  Enlace de WhatsApp "va en camino" (columna Mensaje de salida).
 *   1.2.0  2026-11-13  Registro de interesados (pestaña Interesados) desde el popup de cierre.
 *   1.1.0  2026-11-13  Sobrepedidos registrados, autorización de publicidad y redes sociales.
 *   1.0.1  2026-11-13  Hora de entrega en Config.
 *   1.0.0  2026-11-12  Primera versión: estado de la jornada y registro de pedidos.
 *
 * Despliegue: script vinculado a la hoja de pedidos.
 *   Implementar > Nueva implementación > Aplicación web
 *   Ejecutar como: Yo   |   Quién tiene acceso: Cualquier usuario
 *
 * GET  -> estado de la jornada (sin datos de clientes).
 * POST -> registro de un pedido. Cuerpo JSON enviado como text/plain:
 *   { nombre, telefono, direccion, municipio, salsas: { "Tradicional": 2 },
 *     acepta_datos: true, sitio_web: "" }
 *
 * Especificación: openspec/changes/add-landing-pedidos/specs/pedidos/spec.md
 */

// ---------------------------------------------------------------------------
// Constantes
// ---------------------------------------------------------------------------

// Versión del script (ver historial arriba). Se devuelve en el GET para saber qué hay publicado.
var VERSION = '1.8.0';

var ZONA_HORARIA = 'America/Bogota';

var HOJAS = {
  PEDIDOS: 'Pedidos',
  CONFIG: 'Config',
  SALSAS: 'Salsas',
  MUNICIPIOS: 'Municipios',
  INTERESADOS: 'Interesados',
  BEBIDAS: 'Bebidas'
};

// Pestañas de costos (solo del dueño). Ningún endpoint las lee: no están en HOJAS a propósito.
var HOJAS_COSTOS = {
  INSUMOS: 'Costos_Insumos',
  GASTOS: 'Costos_Gastos',
  RESUMEN: 'Costos_Resumen'
};
var FILAS_COSTOS = 200; // filas con fórmulas precargadas en Insumos y Gastos

// Encabezados de "Interesados": personas que llegaron tarde y piden aviso de la próxima jornada.
var COLUMNAS_INTERESADOS = ['Fecha', 'Nombre', 'Teléfono', 'Acepta publicidad'];

// Encabezados de "Pedidos". El script ubica las columnas por nombre, no por posición.
var COL = {
  NUMERO: 'N.º',
  NOMBRE: 'Nombre completo',
  TELEFONO: 'Teléfono de contacto',
  DIRECCION: 'Dirección de entrega',
  MUNICIPIO: 'Municipio',
  CANTIDAD: 'Cantidad de platos',
  SALSAS: 'Salsas',
  ESTADO_PAGO: 'Estado del pago',
  PANTALLAZO: '¿Envió pantallazo?',
  FECHA: 'Fecha del pedido',
  ACEPTA_PUBLICIDAD: '¿Acepta publicidad?',
  MENSAJE_SALIDA: 'Mensaje de salida',
  BEBIDAS: 'Bebidas'
};

var COLUMNAS_PEDIDOS = [
  COL.NUMERO, COL.NOMBRE, COL.TELEFONO, COL.DIRECCION, COL.MUNICIPIO,
  COL.CANTIDAD, COL.SALSAS, COL.ESTADO_PAGO, COL.PANTALLAZO, COL.FECHA
];

// Columnas que se usan si existen, sin romper hojas que aún no las tienen.
var COLUMNAS_OPCIONALES = [COL.ACEPTA_PUBLICIDAD, COL.MENSAJE_SALIDA, COL.BEBIDAS];

// Texto por defecto del WhatsApp de salida. Se cambia en Config (mensaje_en_camino) con
// {nombre} (primer nombre), {numero} (N.º del pedido) y {platos} ("2 platos").
var MENSAJE_EN_CAMINO = '¡Hola {nombre}! 🔥 Gracias por tu compra en RIBS BBQ. ' +
  'Tu pedido #{numero} ({platos}) ya va en camino. ¡Buen provecho!';

// Texto de la portada bajo "Costillas BBQ". Se cambia en Config (descripcion_producto).
var DESCRIPCION_PRODUCTO = 'Costillas BBQ de 570 g aprox. + 120 g de papas a la francesa rizadas';

// "Estado del pago" de un pedido que llegó con el cupo agotado. No cuenta para el cupo.
var ESTADO_SOBREPEDIDO = 'Cancelado por Sobrepedidos';

// Claves de "Config" que configurarHoja agrega si faltan (valor inicial).
var CLAVES_CONFIG = [
  ['cupo_maximo', 20], ['tipo_cupo', 'platos'], ['max_por_pedido', 5],
  ['fecha_apertura', ''], ['fecha_cierre', ''], ['fecha_entrega', ''], ['hora_entrega', ''],
  ['precio_plato', 30000], ['pedidos_abiertos', 'NO'], ['whatsapp_numero', ''],
  ['instagram_url', ''], ['facebook_url', ''], ['tiktok_url', ''],
  ['mensaje_en_camino', MENSAJE_EN_CAMINO],
  ['descripcion_producto', DESCRIPCION_PRODUCTO],
  ['qr_tipo', 'Fijo'], ['qr_url', '']
];

// Valores por defecto si una clave de "Config" falta o está vacía.
var CONFIG_DEFECTO = {
  cupo_maximo: 20,
  tipo_cupo: 'platos',
  max_por_pedido: 5,
  fecha_apertura: '',
  fecha_cierre: '',
  fecha_entrega: '',
  hora_entrega: '',
  precio_plato: 30000,
  pedidos_abiertos: 'NO',
  whatsapp_numero: '',
  instagram_url: '',
  facebook_url: '',
  tiktok_url: '',
  descripcion_producto: DESCRIPCION_PRODUCTO,
  qr_tipo: 'Fijo',
  qr_url: ''
};

var LIMITES = {
  NOMBRE: { min: 3, max: 80 },
  DIRECCION: { min: 5, max: 150 },
  CUERPO_MAX: 5000,
  DESCRIPCION_PRODUCTO: 200
};

var MENSAJES = {
  CERRADO: 'Los pedidos están cerrados. Te esperamos en la próxima apertura.',
  CUPO_AGOTADO: 'Se agotaron los cupos de esta jornada. Te esperamos en la próxima apertura.',
  DATOS_INVALIDOS: 'Revisa los datos del formulario.',
  INTERESADO_OK: '¡Listo! Te avisaremos de la próxima jornada.',
  SIN_AUTORIZACION: 'Marca la autorización para poder avisarte.',
  OCUPADO: 'Estamos recibiendo muchos pedidos. Intenta de nuevo en unos segundos.',
  ERROR: 'No pudimos registrar el pedido. Intenta de nuevo o escríbenos por WhatsApp.'
};

// ---------------------------------------------------------------------------
// Puntos de entrada
// ---------------------------------------------------------------------------

function doGet() {
  try {
    return responder_(construirEstado_());
  } catch (err) {
    console.error('doGet: ' + err);
    return responder_({ ok: false, codigo: 'ERROR', mensaje: MENSAJES.ERROR });
  }
}

function doPost(e) {
  var datos;
  try {
    datos = leerCuerpo_(e);
  } catch (err) {
    return responder_(error_('DATOS_INVALIDOS', MENSAJES.DATOS_INVALIDOS));
  }

  // Honeypot: un bot llenó el campo oculto. Se responde como si todo saliera bien
  // para no darle pistas, pero no se guarda nada.
  if (datos.sitio_web) {
    return responder_({ ok: true, numero: 0 });
  }

  // Gestión (clave y sesión): no toca la hoja de pedidos, así que va antes del candado y no
  // compite con los pedidos.
  if (typeof datos.accion === 'string' && datos.accion.indexOf('gestion_') === 0) {
    try {
      return responder_(manejarGestion_(datos));
    } catch (err) {
      console.error('gestion: ' + err);
      return responder_(error_('ERROR', MENSAJES.ERROR));
    }
  }

  var esInteresado = datos.accion === 'interesado';

  var lock = LockService.getScriptLock();
  if (!lock.tryLock(15000)) {
    return responder_(error_('OCUPADO', MENSAJES.OCUPADO));
  }

  try {
    return responder_(esInteresado ? registrarInteresado_(datos) : registrarPedido_(datos));
  } catch (err) {
    console.error('doPost: ' + err);
    return responder_(error_('ERROR', MENSAJES.ERROR));
  } finally {
    lock.releaseLock();
  }
}

// ---------------------------------------------------------------------------
// Gestión: ingreso con clave y sesión temporal
// ---------------------------------------------------------------------------

// La clave NO está en el código: se crea en Configuración del proyecto > Propiedades del
// script con el nombre CLAVE_GESTION. Sin ella, nadie puede entrar.
var GESTION = {
  PROPIEDAD_CLAVE: 'CLAVE_GESTION',
  MAX_FALLOS: 5,
  BLOQUEO_SEG: 900,   // 15 minutos
  SESION_SEG: 7200,   // 2 horas (CacheService admite hasta 6 h)
  CLAVE_MAX: 200
};

function manejarGestion_(d) {
  var cache = CacheService.getScriptCache();
  if (d.accion === 'gestion_login') return gestionLogin_(d, cache);
  if (d.accion === 'gestion_verificar') return { ok: tokenGestionValido_(d.token, cache) };
  if (d.accion === 'gestion_salir') {
    if (esFormatoToken_(d.token)) cache.remove('gestion_s_' + d.token);
    return { ok: true };
  }
  return error_('DATOS_INVALIDOS', MENSAJES.DATOS_INVALIDOS);
}

function gestionLogin_(d, cache) {
  var clave = PropertiesService.getScriptProperties().getProperty(GESTION.PROPIEDAD_CLAVE);
  if (!clave) {
    return error_('NO_CONFIGURADA', 'La gestión aún no tiene clave. Créala en las propiedades del script.');
  }
  if (cache.get('gestion_bloqueo')) {
    return error_('BLOQUEADO', 'Demasiados intentos. Espera unos minutos e intenta de nuevo.');
  }
  var intento = typeof d.clave === 'string' ? d.clave.slice(0, GESTION.CLAVE_MAX) : '';
  if (!igualesSeguro_(intento, clave)) {
    var fallos = (parseInt(cache.get('gestion_fallos'), 10) || 0) + 1;
    if (fallos >= GESTION.MAX_FALLOS) {
      cache.put('gestion_bloqueo', '1', GESTION.BLOQUEO_SEG);
      cache.remove('gestion_fallos');
    } else {
      cache.put('gestion_fallos', String(fallos), GESTION.BLOQUEO_SEG);
    }
    return error_('CLAVE_INCORRECTA', 'Clave incorrecta.');
  }
  cache.remove('gestion_fallos');
  var token = (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, '');
  cache.put('gestion_s_' + token, '1', GESTION.SESION_SEG);
  return { ok: true, token: token, expira_en: GESTION.SESION_SEG };
}

function esFormatoToken_(t) {
  return typeof t === 'string' && /^[0-9a-f]{64}$/.test(t);
}

/** true si el token existe y no venció. Toda acción de gestión que edite datos debe exigirlo. */
function tokenGestionValido_(token, cache) {
  return esFormatoToken_(token) && (cache || CacheService.getScriptCache()).get('gestion_s_' + token) === '1';
}

/** Comparación en tiempo constante (no se corta en la primera diferencia). */
function igualesSeguro_(a, b) {
  var x = String(a);
  var y = String(b);
  var dif = x.length ^ y.length;
  var n = Math.max(x.length, y.length);
  for (var i = 0; i < n; i++) {
    dif |= (x.charCodeAt(i) || 0) ^ (y.charCodeAt(i) || 0);
  }
  return dif === 0;
}

// ---------------------------------------------------------------------------
// Estado de la jornada
// ---------------------------------------------------------------------------

function construirEstado_() {
  var ctx = cargarContexto_();
  return {
    ok: true,
    abierto: ctx.abierto,
    motivo_cierre: ctx.motivoCierre,
    tipo_cupo: ctx.config.tipo_cupo,
    cupo_maximo: ctx.config.cupo_maximo,
    cupos_restantes: ctx.restantes,
    max_por_pedido: ctx.config.max_por_pedido,
    precio_plato: ctx.config.precio_plato,
    descripcion_producto: ctx.config.descripcion_producto,
    qr_tipo: ctx.config.qr_tipo,
    qr_url: ctx.config.qr_url,
    fecha_cierre: isoONulo_(ctx.config.fecha_cierre),
    fecha_entrega: textoFecha_(ctx.config.fecha_entrega),
    hora_entrega: ctx.config.hora_entrega,
    salsas: ctx.salsas,
    bebidas: ctx.bebidas,
    municipios: ctx.municipios.map(function (m) { return m.nombre; }),
    whatsapp_numero: ctx.config.whatsapp_numero,
    redes: redes_(ctx.config),
    version: VERSION,
    ahora: new Date().toISOString()
  };
}

function redes_(config) {
  return {
    instagram: config.instagram_url,
    facebook: config.facebook_url,
    tiktok: config.tiktok_url
  };
}

/** Lee configuración, listas y uso del cupo. Solo datos agregados, nunca de clientes. */
function cargarContexto_() {
  var libro = SpreadsheetApp.getActiveSpreadsheet();
  var config = leerConfig_(libro);
  var salsas = leerLista_(libro, HOJAS.SALSAS, 'Activa', ['Nombre', 'Descripción']);
  var municipios = leerLista_(libro, HOJAS.MUNICIPIOS, 'Activo', ['Nombre']);
  var bebidas = leerLista_(libro, HOJAS.BEBIDAS, 'Activa', ['Nombre']).map(function (b) { return b.nombre; });
  var hoja = obtenerHojaPedidos_(libro);
  var uso = calcularUso_(hoja, config);

  var restantes = Math.max(0, config.cupo_maximo - uso);
  var ahora = new Date();
  var motivo = null;

  if (config.pedidos_abiertos !== 'SI') motivo = 'CERRADO';
  else if (config.fecha_apertura && ahora < config.fecha_apertura) motivo = 'NO_INICIADO';
  else if (!config.fecha_cierre || ahora >= config.fecha_cierre) motivo = 'FECHA_VENCIDA';
  // El cupo agotado NO cierra el formulario: esos pedidos se registran como sobrepedidos.
  else if (!salsas.length || !municipios.length) motivo = 'SIN_CONFIGURAR';

  return {
    libro: libro,
    hoja: hoja,
    config: config,
    salsas: salsas.map(function (s) {
      return { nombre: s.nombre, descripcion: s['descripción'] || '' };
    }),
    municipios: municipios,
    bebidas: bebidas,
    restantes: restantes,
    abierto: motivo === null,
    motivoCierre: motivo
  };
}

/** Platos o pedidos ya usados en la jornada (desde fecha_apertura). */
function calcularUso_(hoja, config) {
  var ultima = hoja.getLastRow();
  if (ultima < 2) return 0;

  var mapa = mapaColumnas_(hoja);
  var filas = hoja.getRange(2, 1, ultima - 1, hoja.getLastColumn()).getValues();
  var iFecha = mapa[COL.FECHA];
  var iCant = mapa[COL.CANTIDAD];
  var iNum = mapa[COL.NUMERO];
  var iEstado = mapa[COL.ESTADO_PAGO];
  var sobrepedido = claveEncabezado_(ESTADO_SOBREPEDIDO);
  var uso = 0;

  filas.forEach(function (fila) {
    // Filas vacías o borradas a medias no cuentan.
    if (fila[iNum] === '' && fila[iCant] === '') return;
    // Los sobrepedidos registrados no consumen cupo.
    if (claveEncabezado_(fila[iEstado]) === sobrepedido) return;
    if (config.fecha_apertura) {
      var f = fila[iFecha];
      if (!(f instanceof Date) || f < config.fecha_apertura) return;
    }
    uso += config.tipo_cupo === 'pedidos' ? 1 : (parseInt(fila[iCant], 10) || 0);
  });
  return uso;
}

// ---------------------------------------------------------------------------
// Registro del pedido (se ejecuta dentro del LockService)
// ---------------------------------------------------------------------------

function registrarPedido_(datos) {
  var ctx = cargarContexto_();

  if (!ctx.abierto) {
    return error_('CERRADO', MENSAJES.CERRADO);
  }

  var v = validarPedido_(datos, ctx);
  if (v.errores) {
    return { ok: false, codigo: 'DATOS_INVALIDOS', mensaje: MENSAJES.DATOS_INVALIDOS, errores: v.errores };
  }

  var consumo = ctx.config.tipo_cupo === 'pedidos' ? 1 : v.cantidad;

  // Cupo agotado: se registra el intento (sin N.º) para medir la demanda no atendida.
  if (ctx.restantes <= 0) {
    escribirFila_(ctx.hoja, valoresPedido_(v, '', ESTADO_SOBREPEDIDO));
    return {
      ok: false,
      codigo: 'CUPO_AGOTADO',
      registrado: true,
      mensaje: MENSAJES.CUPO_AGOTADO,
      redes: redes_(ctx.config)
    };
  }

  // Quedan cupos, pero no alcanzan: se informa para que el cliente ajuste la cantidad.
  if (consumo > ctx.restantes) {
    var uno = ctx.restantes === 1;
    var unidad = ctx.config.tipo_cupo === 'pedidos'
      ? (uno ? 'pedido' : 'pedidos')
      : (uno ? 'plato' : 'platos');
    return {
      ok: false,
      codigo: 'CUPO_INSUFICIENTE',
      mensaje: (uno ? 'Solo nos queda ' : 'Solo nos quedan ') + ctx.restantes + ' ' + unidad +
        '. Ajusta tu pedido y asegura el tuyo.',
      cupos_restantes: ctx.restantes
    };
  }

  var numero = siguienteNumero_(ctx.hoja);
  escribirFila_(ctx.hoja, valoresPedido_(v, numero, 'Pendiente'));

  return {
    ok: true,
    numero: numero,
    resumen: {
      cantidad: v.cantidad,
      salsas: v.salsasTexto,
      bebidas: v.bebidasTexto,
      municipio: v.municipio,
      total: v.cantidad * ctx.config.precio_plato,
      fecha_entrega: textoFecha_(ctx.config.fecha_entrega)
    },
    cupos_restantes: ctx.restantes - consumo,
    whatsapp_numero: ctx.config.whatsapp_numero
  };
}

/** Fila de "Pedidos" para un pedido validado. */
function valoresPedido_(v, numero, estadoPago) {
  var valores = {};
  valores[COL.NUMERO] = numero;
  valores[COL.NOMBRE] = v.nombre;
  valores[COL.TELEFONO] = v.telefono;
  valores[COL.DIRECCION] = v.direccion;
  valores[COL.MUNICIPIO] = v.municipio;
  valores[COL.CANTIDAD] = v.cantidad;
  valores[COL.SALSAS] = v.salsasTexto;
  valores[COL.BEBIDAS] = v.bebidasTexto;
  valores[COL.ESTADO_PAGO] = estadoPago;
  valores[COL.PANTALLAZO] = 'No';
  valores[COL.FECHA] = new Date();
  valores[COL.ACEPTA_PUBLICIDAD] = v.aceptaPublicidad ? 'Sí' : 'No';
  // Enlace de WhatsApp "va en camino": la fórmula se arma en escribirFila_ con la fila final.
  if (estadoPago !== ESTADO_SOBREPEDIDO) valores[COL.MENSAJE_SALIDA] = true;
  return valores;
}

/**
 * Guarda en "Interesados" a quien llegó con los pedidos cerrados y pide aviso de la
 * próxima jornada. Exige la autorización (Ley 1581): es el único fin del dato.
 */
function registrarInteresado_(d) {
  var errores = {};
  var nombre = limpiarTexto_(d.nombre);
  if (nombre.length < LIMITES.NOMBRE.min || nombre.length > LIMITES.NOMBRE.max) {
    errores.nombre = 'Escribe tu nombre.';
  }
  var telefono = String(d.telefono == null ? '' : d.telefono).replace(/\D/g, '');
  if (telefono.length === 12 && telefono.indexOf('57') === 0) telefono = telefono.slice(2);
  if (!/^3\d{9}$/.test(telefono)) {
    errores.telefono = 'El celular debe tener 10 dígitos y empezar por 3.';
  }
  if (d.acepta_publicidad !== true) {
    errores.aceptaPublicidad = MENSAJES.SIN_AUTORIZACION;
  }
  if (Object.keys(errores).length) {
    return { ok: false, codigo: 'DATOS_INVALIDOS', mensaje: MENSAJES.DATOS_INVALIDOS, errores: errores };
  }

  var hoja = obtenerHojaInteresados_(SpreadsheetApp.getActiveSpreadsheet());
  var destino = hoja.getLastRow() + 1;
  hoja.getRange(destino, 3).setNumberFormat('@');
  hoja.getRange(destino, 1, 1, 4).setValues([[
    new Date(), neutralizarFormula_(nombre), telefono, 'Sí'
  ]]);
  SpreadsheetApp.flush();
  return { ok: true, mensaje: MENSAJES.INTERESADO_OK };
}

/** Pestaña "Interesados"; la crea con sus encabezados si aún no existe. */
function obtenerHojaInteresados_(libro) {
  var hoja = libro.getSheetByName(HOJAS.INTERESADOS);
  if (!hoja) {
    hoja = libro.insertSheet(HOJAS.INTERESADOS);
    hoja.getRange(1, 1, 1, COLUMNAS_INTERESADOS.length).setValues([COLUMNAS_INTERESADOS]);
    hoja.setFrozenRows(1);
  }
  return hoja;
}

function validarPedido_(d, ctx) {
  var errores = {};

  var nombre = limpiarTexto_(d.nombre);
  if (nombre.length < LIMITES.NOMBRE.min || nombre.length > LIMITES.NOMBRE.max) {
    errores.nombre = 'Escribe tu nombre completo.';
  }

  var telefono = String(d.telefono == null ? '' : d.telefono).replace(/\D/g, '');
  if (telefono.length === 12 && telefono.indexOf('57') === 0) telefono = telefono.slice(2);
  if (!/^3\d{9}$/.test(telefono)) {
    errores.telefono = 'El celular debe tener 10 dígitos y empezar por 3.';
  }

  var direccion = limpiarTexto_(d.direccion);
  if (direccion.length < LIMITES.DIRECCION.min || direccion.length > LIMITES.DIRECCION.max) {
    errores.direccion = 'Escribe la dirección de entrega.';
  }

  var municipio = buscarNombre_(ctx.municipios.map(function (m) { return m.nombre; }), d.municipio);
  if (!municipio) errores.municipio = 'No tenemos cobertura en ese municipio.';

  var salsasRes = validarSalsas_(d.salsas, ctx);
  if (salsasRes.error) errores.salsas = salsasRes.error;

  var bebidasRes = salsasRes.error ? { texto: '' } : validarBebidas_(d.bebidas, ctx, salsasRes.cantidad);
  if (bebidasRes.error) errores.bebidas = bebidasRes.error;

  if (d.acepta_datos !== true) {
    errores.acepta_datos = 'Debes aceptar el tratamiento de datos.';
  }

  if (Object.keys(errores).length) return { errores: errores };

  return {
    nombre: neutralizarFormula_(nombre),
    telefono: telefono,
    direccion: neutralizarFormula_(direccion),
    municipio: municipio,
    cantidad: salsasRes.cantidad,
    salsasTexto: salsasRes.texto,
    bebidasTexto: bebidasRes.texto,
    aceptaPublicidad: d.acepta_publicidad === true
  };
}

/** salsas: { "Tradicional": 2, "Picante": 1 }. Devuelve cantidad total y texto. */
function validarSalsas_(salsas, ctx) {
  if (!salsas || typeof salsas !== 'object' || Array.isArray(salsas)) {
    return { error: 'Elige la salsa de cada plato.' };
  }
  var activas = ctx.salsas.map(function (s) { return s.nombre; });
  var total = 0;
  var partes = [];
  var claves = Object.keys(salsas);

  if (claves.length > activas.length) return { error: 'Salsa no disponible.' };

  for (var i = 0; i < claves.length; i++) {
    var nombre = buscarNombre_(activas, claves[i]);
    if (!nombre) return { error: 'Salsa no disponible: ' + limpiarTexto_(claves[i]).slice(0, 30) };
    var n = Number(salsas[claves[i]]);
    if (!isFinite(n) || n < 0 || Math.floor(n) !== n) return { error: 'Cantidad de salsa inválida.' };
    if (n > 0) {
      total += n;
      partes.push(nombre + ' x' + n);
    }
  }

  if (total < 1 || total > ctx.config.max_por_pedido) {
    return { error: 'La cantidad de platos debe estar entre 1 y ' + ctx.config.max_por_pedido + '.' };
  }
  return { cantidad: total, texto: partes.join(', ') };
}

/**
 * bebidas: { "Coca-Cola Zero": 1 }. Opcional. Máximo una por plato (se pueden combinar).
 * Devuelve { texto } o { error }.
 */
function validarBebidas_(bebidas, ctx, platos) {
  if (bebidas == null) return { texto: '' };
  if (typeof bebidas !== 'object' || Array.isArray(bebidas)) return { error: 'Bebida no disponible.' };
  var claves = Object.keys(bebidas);
  if (claves.length > ctx.bebidas.length) return { error: 'Bebida no disponible.' };
  var total = 0;
  var partes = [];
  for (var i = 0; i < claves.length; i++) {
    var n = Number(bebidas[claves[i]]);
    if (!isFinite(n) || n < 0 || Math.floor(n) !== n) return { error: 'Cantidad de bebida inválida.' };
    if (n === 0) continue;
    var nombre = buscarNombre_(ctx.bebidas, claves[i]);
    if (!nombre) return { error: 'Bebida no disponible: ' + limpiarTexto_(claves[i]).slice(0, 30) };
    total += n;
    partes.push(nombre + ' x' + n);
  }
  if (total > platos) {
    return { error: 'Puedes elegir máximo ' + platos + (platos === 1 ? ' bebida' : ' bebidas') + ' (una por plato).' };
  }
  return { texto: partes.join(', ') };
}

function siguienteNumero_(hoja) {
  var ultima = hoja.getLastRow();
  if (ultima < 2) return 1;
  var col = mapaColumnas_(hoja)[COL.NUMERO] + 1;
  var nums = hoja.getRange(2, col, ultima - 1, 1).getValues();
  var max = 0;
  nums.forEach(function (f) {
    var n = parseInt(f[0], 10);
    if (n > max) max = n;
  });
  return max + 1;
}

function escribirFila_(hoja, valores) {
  var mapa = mapaColumnas_(hoja);
  var ancho = hoja.getLastColumn();
  var fila = new Array(ancho);
  for (var i = 0; i < ancho; i++) fila[i] = '';
  Object.keys(valores).forEach(function (k) {
    if (k in mapa) fila[mapa[k]] = valores[k]; // columnas opcionales ausentes se omiten
  });

  var destino = hoja.getLastRow() + 1;
  if (valores[COL.MENSAJE_SALIDA] === true && COL.MENSAJE_SALIDA in mapa) {
    fila[mapa[COL.MENSAJE_SALIDA]] = formulaMensajeSalida_(mapa, destino);
  }
  // El teléfono se guarda como texto para que Sheets no lo convierta en número.
  hoja.getRange(destino, mapa[COL.TELEFONO] + 1).setNumberFormat('@');
  hoja.getRange(destino, 1, 1, ancho).setValues([fila]);
  SpreadsheetApp.flush();
}

/** Letra de columna (A, B, …, AA) para un índice desde 0. */
function letraColumna_(indice) {
  var letra = '';
  var n = indice + 1;
  while (n > 0) {
    var r = (n - 1) % 26;
    letra = String.fromCharCode(65 + r) + letra;
    n = Math.floor((n - 1) / 26);
  }
  return letra;
}

/**
 * Enlace de WhatsApp "va en camino" (función personalizada de la hoja).
 * Se usa así: =HYPERLINK(ENLACE_EN_CAMINO(nombre; teléfono; N.º; platos; plantilla); "…").
 * Arma la URL con encodeURIComponent y va directo a api.whatsapp.com/send: wa.me redirige
 * y cambia los emojis por "�". Recibe la plantilla como argumento para que la
 * hoja recalcule cuando se cambia mensaje_en_camino en Config.
 *
 * @param {string} nombre Nombre completo del cliente.
 * @param {string} telefono Celular (10 dígitos).
 * @param {number} numero N.º del pedido.
 * @param {number} platos Cantidad de platos.
 * @param {string} plantilla Texto de Config (mensaje_en_camino); vacío = texto por defecto.
 * @return {string} URL https://api.whatsapp.com/send?phone=57… o vacío si no hay teléfono válido.
 * @customfunction
 */
function ENLACE_EN_CAMINO(nombre, telefono, numero, platos, plantilla) {
  return enlaceEnCamino_(nombre, telefono, numero, platos, plantilla);
}

function enlaceEnCamino_(nombre, telefono, numero, platos, plantilla) {
  var tel = String(telefono == null ? '' : telefono).replace(/\D/g, '');
  if (tel.length === 12 && tel.indexOf('57') === 0) tel = tel.slice(2);
  if (!/^3\d{9}$/.test(tel)) return '';
  var primero = String(nombre == null ? '' : nombre).replace(/^'/, '').trim().split(/\s+/)[0] || '';
  primero = primero.charAt(0).toUpperCase() + primero.slice(1).toLowerCase();
  var n = parseInt(platos, 10) || 0;
  var texto = String(plantilla == null || String(plantilla).trim() === '' ? MENSAJE_EN_CAMINO : plantilla)
    .split('{nombre}').join(primero)
    .split('{numero}').join(String(numero == null ? '' : numero))
    .split('{platos}').join(n + (n === 1 ? ' plato' : ' platos'));
  // api.whatsapp.com/send y no wa.me: wa.me redirige y cambia los emojis por "�"
  // (comprobado el 2026-11-15). Abre la app igual en celular y en computador.
  return 'https://api.whatsapp.com/send?phone=57' + tel + '&text=' + encodeURIComponent(texto);
}

/**
 * Fórmula de "Mensaje de salida" para una fila. Solo referencias a celdas de la misma fila
 * y a Config: no copia datos del cliente en la fórmula (sin riesgo de inyección).
 * Vacía si la fila no tiene teléfono o es un sobrepedido.
 */
function formulaMensajeSalida_(mapa, fila) {
  var c = function (col) { return letraColumna_(mapa[col]) + fila; };
  var plantilla = 'IFERROR(VLOOKUP("mensaje_en_camino",' + HOJAS.CONFIG + '!$A:$B,2,FALSE),"")';
  return '=IF(OR(TRIM(' + c(COL.TELEFONO) + ')="",' + c(COL.ESTADO_PAGO) + '="' + ESTADO_SOBREPEDIDO +
    '"),"",HYPERLINK(ENLACE_EN_CAMINO(' + [c(COL.NOMBRE), c(COL.TELEFONO), c(COL.NUMERO),
    c(COL.CANTIDAD), plantilla].join(',') + '),"📲 Va en camino"))';
}

/** true si la celda tiene una fórmula de "Mensaje de salida" hecha por este script. */
function esFormulaMensajeSalida_(f) {
  return /ENLACE_EN_CAMINO\(|wa\.me\/57|api\.whatsapp\.com/.test(String(f || ''));
}

/**
 * Pone la fórmula de "Mensaje de salida" en los pedidos con N.º que no la tienen y
 * actualiza las fórmulas anteriores de este script (las de ENCODEURL que dañaban los
 * emojis). No toca celdas con otro contenido. Devuelve cuántas llenó o actualizó.
 */
function llenarMensajesSalida_(hoja) {
  var mapa = mapaColumnas_(hoja);
  if (!(COL.MENSAJE_SALIDA in mapa) || hoja.getLastRow() < 2) return 0;
  var filas = hoja.getLastRow() - 1;
  var numeros = hoja.getRange(2, mapa[COL.NUMERO] + 1, filas, 1).getValues();
  var rango = hoja.getRange(2, mapa[COL.MENSAJE_SALIDA] + 1, filas, 1);
  var formulas = rango.getFormulas();
  var valores = rango.getValues();
  var cambios = 0;
  var nuevas = formulas.map(function (f, i) {
    var nueva = formulaMensajeSalida_(mapa, i + 2);
    if (f[0]) {
      if (!esFormulaMensajeSalida_(f[0]) || f[0] === nueva) return [f[0]];
      cambios++;
      return [nueva];
    }
    if (valores[i][0] !== '' || numeros[i][0] === '') return [valores[i][0]];
    cambios++;
    return [nueva];
  });
  if (cambios) rango.setValues(nuevas);
  return cambios;
}

// ---------------------------------------------------------------------------
// Lectura de la hoja
// ---------------------------------------------------------------------------

function obtenerHojaPedidos_(libro) {
  var hoja = libro.getSheetByName(HOJAS.PEDIDOS);
  if (!hoja) throw new Error('No existe la pestaña "' + HOJAS.PEDIDOS + '".');
  mapaColumnas_(hoja); // valida encabezados
  return hoja;
}

/**
 * Clave de comparación de un encabezado: sin tildes, mayúsculas, signos ni espacios
 * repetidos. "N.º", "N°", "No.", "Nro" y "Número" equivalen a la columna N.º.
 */
function claveEncabezado_(h) {
  var k = normalizar_(h).replace(/[¿?¡!.,:;º°ª#()]/g, ' ').replace(/\s+/g, ' ').trim();
  if (/^(n|no|nro|num|numero)( de pedido)?$/.test(k)) return 'n';
  return k;
}

/**
 * { encabezado oficial (COL): índice base 0 }. Tolera diferencias de escritura.
 * Falla si falta alguna columna obligatoria, indicando qué encabezados encontró.
 */
function mapaColumnas_(hoja) {
  var encabezados = hoja.getRange(1, 1, 1, Math.max(hoja.getLastColumn(), 1)).getValues()[0];
  var porClave = {};
  encabezados.forEach(function (h, i) {
    var k = claveEncabezado_(h);
    if (k && !(k in porClave)) porClave[k] = i; // si hay duplicados, gana el primero
  });
  var mapa = {};
  var faltan = [];
  COLUMNAS_PEDIDOS.forEach(function (c) {
    var k = claveEncabezado_(c);
    if (k in porClave) mapa[c] = porClave[k];
    else faltan.push(c);
  });
  if (faltan.length) {
    throw new Error('Faltan columnas en "Pedidos": ' + faltan.join(', ') +
      '. Encabezados encontrados: ' + encabezados.map(String).join(' | '));
  }
  COLUMNAS_OPCIONALES.forEach(function (c) {
    var k = claveEncabezado_(c);
    if (k in porClave) mapa[c] = porClave[k];
  });
  return mapa;
}

function leerConfig_(libro) {
  var hoja = libro.getSheetByName(HOJAS.CONFIG);
  var crudo = {};
  if (hoja && hoja.getLastRow() >= 2) {
    hoja.getRange(2, 1, hoja.getLastRow() - 1, 2).getValues().forEach(function (f) {
      var clave = String(f[0]).trim().toLowerCase();
      if (clave) crudo[clave] = f[1];
    });
  }
  var valor = function (k) {
    return crudo[k] === undefined || crudo[k] === '' ? CONFIG_DEFECTO[k] : crudo[k];
  };

  var tipo = String(valor('tipo_cupo')).trim().toLowerCase();
  return {
    cupo_maximo: enteroPositivo_(valor('cupo_maximo'), CONFIG_DEFECTO.cupo_maximo),
    tipo_cupo: tipo === 'pedidos' ? 'pedidos' : 'platos',
    max_por_pedido: enteroPositivo_(valor('max_por_pedido'), CONFIG_DEFECTO.max_por_pedido),
    fecha_apertura: aFecha_(valor('fecha_apertura')),
    fecha_cierre: aFecha_(valor('fecha_cierre')),
    fecha_entrega: aFecha_(valor('fecha_entrega')),
    hora_entrega: aHora_(valor('hora_entrega')),
    precio_plato: enteroPositivo_(valor('precio_plato'), CONFIG_DEFECTO.precio_plato),
    pedidos_abiertos: String(valor('pedidos_abiertos')).trim().toUpperCase() === 'SI' ? 'SI' : 'NO',
    whatsapp_numero: String(valor('whatsapp_numero')).replace(/\D/g, ''),
    instagram_url: urlSegura_(valor('instagram_url')),
    facebook_url: urlSegura_(valor('facebook_url')),
    tiktok_url: urlSegura_(valor('tiktok_url')),
    descripcion_producto: limpiarTexto_(valor('descripcion_producto')).substring(0, LIMITES.DESCRIPCION_PRODUCTO) ||
      DESCRIPCION_PRODUCTO,
    qr_tipo: normalizar_(valor('qr_tipo')) === 'dinamico' ? 'dinamico' : 'fijo',
    qr_url: urlSegura_(valor('qr_url'))
  };
}

/**
 * Lee una pestaña tipo lista (encabezados en la fila 1) y devuelve las filas activas.
 * Las claves del objeto son los encabezados en minúscula.
 */
function leerLista_(libro, nombreHoja, colActiva, columnas) {
  var hoja = libro.getSheetByName(nombreHoja);
  if (!hoja || hoja.getLastRow() < 2) return [];
  var datos = hoja.getRange(1, 1, hoja.getLastRow(), hoja.getLastColumn()).getValues();
  var enc = datos[0].map(function (h) { return String(h).trim().toLowerCase(); });
  var iActiva = enc.indexOf(colActiva.toLowerCase());
  var indices = columnas.map(function (c) { return enc.indexOf(c.toLowerCase()); });
  if (indices[0] < 0) return [];

  var vistos = {};
  var res = [];
  datos.slice(1).forEach(function (f) {
    var nombre = String(f[indices[0]]).trim();
    var activa = iActiva < 0 || String(f[iActiva]).trim().toUpperCase() === 'SI';
    if (!nombre || !activa || vistos[normalizar_(nombre)]) return;
    vistos[normalizar_(nombre)] = true;
    var item = { nombre: nombre };
    for (var i = 1; i < columnas.length; i++) {
      item[columnas[i].toLowerCase()] = indices[i] >= 0 ? String(f[indices[i]]).trim() : '';
    }
    res.push(item);
  });
  return res;
}

// ---------------------------------------------------------------------------
// Utilidades
// ---------------------------------------------------------------------------

function leerCuerpo_(e) {
  var texto = e && e.postData && e.postData.contents;
  if (!texto || texto.length > LIMITES.CUERPO_MAX) throw new Error('Cuerpo inválido');
  var obj = JSON.parse(texto);
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) throw new Error('Cuerpo inválido');
  return obj;
}

function responder_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function error_(codigo, mensaje) {
  return { ok: false, codigo: codigo, mensaje: mensaje };
}

/** Quita caracteres de control, colapsa espacios y recorta. */
function limpiarTexto_(v) {
  return String(v == null ? '' : v)
    .replace(/[\u0000-\u001F\u007F]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Evita que Sheets interprete el texto como fórmula. */
function neutralizarFormula_(texto) {
  return /^[=+\-@]/.test(texto) ? "'" + texto : texto;
}

/** Compara sin tildes ni mayúsculas. */
function normalizar_(v) {
  return String(v == null ? '' : v)
    .normalize('NFD').replace(/[̀-ͯ]/g, '')
    .toLowerCase().replace(/\s+/g, ' ').trim();
}

/** Devuelve el nombre oficial de la lista que coincide con `valor`, o null. */
function buscarNombre_(lista, valor) {
  var buscado = normalizar_(valor);
  if (!buscado) return null;
  for (var i = 0; i < lista.length; i++) {
    if (normalizar_(lista[i]) === buscado) return lista[i];
  }
  return null;
}

function enteroPositivo_(v, defecto) {
  var n = parseInt(v, 10);
  return isFinite(n) && n > 0 ? n : defecto;
}

/**
 * Convierte un valor de "Config" en Date.
 * Acepta celdas de fecha de Sheets o texto "AAAA-MM-DD" / "AAAA-MM-DD HH:mm",
 * interpretado en hora de Colombia (UTC-5, sin horario de verano).
 */
function aFecha_(v) {
  if (v instanceof Date && !isNaN(v)) return v;
  var m = String(v == null ? '' : v).trim()
    .match(/^(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{1,2}):(\d{2}))?$/);
  if (!m) return null;
  return new Date(Date.UTC(+m[1], +m[2] - 1, +m[3], (+m[4] || 0) + 5, +m[5] || 0));
}

/**
 * Hora de entrega "HH:mm" (24 h). Acepta texto "14:00" o una celda de hora de Sheets.
 * Devuelve '' si no hay valor válido.
 */
function aHora_(v) {
  if (v instanceof Date && !isNaN(v)) return Utilities.formatDate(v, ZONA_HORARIA, 'HH:mm');
  var m = String(v == null ? '' : v).trim().match(/^(\d{1,2}):(\d{2})$/);
  if (!m || +m[1] > 23 || +m[2] > 59) return '';
  return (m[1].length === 1 ? '0' : '') + m[1] + ':' + m[2];
}

/** Solo enlaces https; cualquier otro valor se descarta. */
function urlSegura_(v) {
  var t = String(v == null ? '' : v).trim();
  return /^https:\/\/[^\s"'<>]+$/i.test(t) ? t : '';
}

function isoONulo_(fecha) {
  return fecha ? fecha.toISOString() : null;
}

function textoFecha_(fecha) {
  return fecha ? Utilities.formatDate(fecha, ZONA_HORARIA, 'yyyy-MM-dd') : null;
}

// ---------------------------------------------------------------------------
// Preparación de la hoja (ejecutar a mano una vez desde el editor)
// ---------------------------------------------------------------------------

/**
 * Crea las pestañas "Config", "Salsas", "Municipios" e "Interesados" si no existen y agrega al final
 * de "Pedidos" los encabezados que falten. No borra ni sobrescribe datos existentes.
 */
function configurarHoja() {
  var libro = SpreadsheetApp.getActiveSpreadsheet();
  libro.setSpreadsheetTimeZone(ZONA_HORARIA);

  var pedidos = libro.getSheetByName(HOJAS.PEDIDOS) || libro.insertSheet(HOJAS.PEDIDOS);
  var ancho = Math.max(pedidos.getLastColumn(), 1);
  var actuales = pedidos.getRange(1, 1, 1, ancho).getValues()[0].map(claveEncabezado_);
  var faltan = COLUMNAS_PEDIDOS.concat(COLUMNAS_OPCIONALES).filter(function (c) {
    return actuales.indexOf(claveEncabezado_(c)) < 0;
  });
  if (faltan.length) {
    var inicio = pedidos.getLastColumn() === 0 ? 1 : pedidos.getLastColumn() + 1;
    pedidos.getRange(1, inicio, 1, faltan.length).setValues([faltan]);
  }
  pedidos.setFrozenRows(1);

  // Config: crea la pestaña si no existe y agrega al final las claves que falten.
  var cfg = libro.getSheetByName(HOJAS.CONFIG);
  if (!cfg) {
    cfg = libro.insertSheet(HOJAS.CONFIG);
    cfg.getRange(1, 1, 1, 2).setValues([['Clave', 'Valor']]);
    cfg.setFrozenRows(1);
  }
  var existentes = cfg.getLastRow() >= 2
    ? cfg.getRange(2, 1, cfg.getLastRow() - 1, 1).getValues().map(function (f) {
        return String(f[0]).trim().toLowerCase();
      })
    : [];
  var nuevas = CLAVES_CONFIG.filter(function (c) { return existentes.indexOf(c[0]) < 0; });
  if (nuevas.length) {
    var filaIni = cfg.getLastRow() + 1;
    cfg.getRange(filaIni, 2, nuevas.length, 1).setNumberFormat('@');
    cfg.getRange(filaIni, 1, nuevas.length, 2).setValues(nuevas);
  }

  // qr_tipo: lista desplegable (Fijo / Dinámico).
  var claves = cfg.getLastRow() >= 2 ? cfg.getRange(2, 1, cfg.getLastRow() - 1, 1).getValues() : [];
  for (var k = 0; k < claves.length; k++) {
    if (String(claves[k][0]).trim().toLowerCase() === 'qr_tipo') {
      cfg.getRange(k + 2, 2).setDataValidation(SpreadsheetApp.newDataValidation()
        .requireValueInList(['Fijo', 'Dinámico'], true).setAllowInvalid(false).build());
    }
  }

  if (!libro.getSheetByName(HOJAS.SALSAS)) {
    var sal = libro.insertSheet(HOJAS.SALSAS);
    sal.getRange(1, 1, 4, 3).setValues([
      ['Nombre', 'Descripción', 'Activa'],
      ['Tradicional', '', 'SI'],
      ['Dulce', '', 'SI'],
      ['Picante', '', 'SI']
    ]);
    sal.setFrozenRows(1);
  }

  if (!libro.getSheetByName(HOJAS.BEBIDAS)) {
    var beb = libro.insertSheet(HOJAS.BEBIDAS);
    beb.getRange(1, 1, 3, 2).setValues([
      ['Nombre', 'Activa'],
      ['Coca-Cola Zero', 'SI'],
      ['Coca-Cola Tradicional', 'SI']
    ]);
    beb.setFrozenRows(1);
  }

  if (!libro.getSheetByName(HOJAS.MUNICIPIOS)) {
    var mun = libro.insertSheet(HOJAS.MUNICIPIOS);
    mun.getRange(1, 1, 1, 2).setValues([['Nombre', 'Activo']]);
    mun.setFrozenRows(1);
  }

  obtenerHojaInteresados_(libro);
  var enlaces = llenarMensajesSalida_(pedidos);

  console.log('Enlaces de WhatsApp agregados o actualizados en "Mensaje de salida": ' + enlaces + '.');
  console.log('Hoja lista. Columnas agregadas a Pedidos: ' + (faltan.join(', ') || 'ninguna') +
    '. Claves agregadas a Config: ' + (nuevas.map(function (c) { return c[0]; }).join(', ') || 'ninguna'));
}

// ---------------------------------------------------------------------------
// Cálculo de costos y precio de venta (ejecutar a mano desde el editor)
// Especificación: openspec/changes/add-calculo-costos/. Guía: docs/calculo-costos.md
// ---------------------------------------------------------------------------

var COLOR_EDITABLE = '#FCE4D0';
var COLOR_ENCABEZADO = '#2F1C15';

/**
 * Crea las pestañas Costos_Insumos, Costos_Gastos y Costos_Resumen (con los parámetros arriba,
 * para ver el precio cambiar en vivo). No usa "Config" (esa es de la web). No borra datos:
 * agrega lo que falte; los valores de ejemplo solo se ponen en pestañas nuevas.
 */
function configurarCostos() {
  var libro = SpreadsheetApp.getActiveSpreadsheet();
  var ultima = FILAS_COSTOS;
  var nombreRes = HOJAS_COSTOS.RESUMEN;

  // --- Insumos: A Insumo | B Cantidad | C Unidad | D Costo compra | E Platos que rinde | F Costo por plato | G Notas
  var ins = libro.getSheetByName(HOJAS_COSTOS.INSUMOS);
  var nuevaIns = !ins;
  if (nuevaIns) ins = libro.insertSheet(HOJAS_COSTOS.INSUMOS);
  encabezadosCostos_(ins, ['Insumo', 'Cantidad comprada', 'Unidad de medida', 'Costo de la compra ($)',
    'Platos que rinde', 'Costo por plato ($)', 'Notas']);
  if (nuevaIns) {
    ins.getRange(2, 1, 4, 7).setValues([
      ['Costillas de cerdo', 5, 'kg', 140000, 8, '', 'EJEMPLO: reemplazar por tus costos'],
      ['Papas rizadas', 2, 'kg', 18000, 16, '', 'EJEMPLO'],
      ['Salsa BBQ', 1, 'l', 12000, 20, '', 'EJEMPLO'],
      ['Empaque (caja + bolsa)', 50, 'unidad', 40000, 50, '', 'EJEMPLO']
    ]);
  }
  formulasVacias_(ins, 6, ultima, function (r) {
    return '=IFERROR(IF(AND(ISNUMBER(D' + r + '),ISNUMBER(E' + r + '),E' + r + '>0),D' + r + '/E' + r + ',""),"")';
  });
  listaDesplegable_(ins.getRange(2, 3, ultima - 1, 1), ['g', 'kg', 'libra', 'ml', 'l', 'unidad', 'paquete', 'caja']);
  numeroNoNegativo_(ins.getRange(2, 2, ultima - 1, 1));
  numeroNoNegativo_(ins.getRange(2, 4, ultima - 1, 2));
  ins.getRange(2, 4, ultima - 1, 1).setNumberFormat('$#,##0');
  ins.getRange(2, 6, ultima - 1, 1).setNumberFormat('$#,##0.##').setBackground('#EEEEEE');
  ins.setColumnWidth(1, 200); ins.setColumnWidths(2, 5, 130); ins.setColumnWidth(7, 280);

  // --- Gastos: A Concepto | B Tipo | C Monto | D Prorrateo | E Costo por plato | F Notas
  var gas = libro.getSheetByName(HOJAS_COSTOS.GASTOS);
  var nuevaGas = !gas;
  if (nuevaGas) gas = libro.insertSheet(HOJAS_COSTOS.GASTOS);
  encabezadosCostos_(gas, ['Concepto', 'Tipo', 'Monto ($)', 'Prorrateo', 'Costo por plato ($)', 'Notas']);
  if (nuevaGas) {
    gas.getRange(2, 1, 4, 6).setValues([
      ['Gas de la cocina', 'Variable', 20000, 'Por jornada', '', 'EJEMPLO: se gasta en cada jornada'],
      ['Domicilio', 'Variable', 3000, 'Por plato', '', 'EJEMPLO'],
      ['Arriendo / servicios', 'Fijo', 120000, 'Mensual', '', 'EJEMPLO: se reparte entre las jornadas del mes'],
      ['Publicidad', 'Fijo', 60000, 'Mensual', '', 'EJEMPLO']
    ]);
  }
  var P = nombreRes + '!$B$5', J = nombreRes + '!$B$6';
  formulasVacias_(gas, 5, ultima, function (r) {
    var m = 'C' + r, d = 'D' + r;
    return '=IFERROR(IF(OR(A' + r + '="",NOT(ISNUMBER(' + m + '))),"",IFS(' +
      d + '="Por plato",' + m + ',' +
      d + '="Por jornada",' + m + '/' + P + ',' +
      d + '="Mensual",' + m + '/(' + J + '*' + P + '),' +
      d + '="Anual",' + m + '/(12*' + J + '*' + P + '))),"")';
  });
  listaDesplegable_(gas.getRange(2, 2, ultima - 1, 1), ['Fijo', 'Variable']);
  listaDesplegable_(gas.getRange(2, 4, ultima - 1, 1), ['Por plato', 'Por jornada', 'Mensual', 'Anual']);
  numeroNoNegativo_(gas.getRange(2, 3, ultima - 1, 1));
  gas.getRange(2, 3, ultima - 1, 1).setNumberFormat('$#,##0');
  gas.getRange(2, 5, ultima - 1, 1).setNumberFormat('$#,##0.##').setBackground('#EEEEEE');
  gas.setColumnWidth(1, 200); gas.setColumnWidths(2, 4, 130); gas.setColumnWidth(6, 300);

  // --- Resumen: parámetros arriba (B2:B7), resultados abajo. Las fórmulas se reescriben siempre;
  // los valores de los parámetros solo si están vacíos.
  var res = libro.getSheetByName(nombreRes) || libro.insertSheet(nombreRes);
  var I = HOJAS_COSTOS.INSUMOS, G = HOJAS_COSTOS.GASTOS;
  var filas = [
    // [rótulo, valor o fórmula (null = parámetro), nota]
    ['PARÁMETROS (celdas naranja = editables; el resultado cambia al instante)', 'Valor', 'Nota'],
    ['Modo de ganancia', null, 'Elige: Porcentaje o Valor fijo'],
    ['Ganancia en porcentaje (sobre el costo)', null, 'Se usa si el modo es Porcentaje. Ej.: 30%'],
    ['Ganancia en valor fijo ($ por plato)', null, 'Se usa si el modo es Valor fijo'],
    ['Platos por jornada', null, 'Para repartir costos por jornada, mensuales y anuales'],
    ['Jornadas por mes', null, 'Cuántas jornadas de venta haces al mes'],
    ['Redondear precio hacia arriba a múltiplos de ($)', null, '0 = sin redondeo. Ej.: 100 o 500'],
    ['', '', ''],
    ['RESULTADO POR PLATO', 'Valor', 'Cómo se calcula'],
    ['Costo de insumos', '=SUM(' + I + '!F2:F' + ultima + ')', 'Suma de "Costo por plato" en ' + I],
    ['Costos fijos', '=SUMIF(' + G + '!B2:B' + ultima + ',"Fijo",' + G + '!E2:E' + ultima + ')', 'Gastos tipo Fijo, prorrateados'],
    ['Costos variables', '=SUMIF(' + G + '!B2:B' + ultima + ',"Variable",' + G + '!E2:E' + ultima + ')', 'Gastos tipo Variable, prorrateados'],
    ['COSTO TOTAL POR PLATO', '=SUM(B10:B12)', 'Insumos + fijos + variables'],
    ['Ganancia por plato', '=IF(B2="Valor fijo",N(B4),B13*N(B3))', 'Según el modo elegido'],
    ['Precio sin redondear', '=B13+B14', 'Costo total + ganancia'],
    ['PRECIO SUGERIDO DE VENTA', '=IF(N(B7)>0,CEILING(B15,B7),B15)', 'Redondeado hacia arriba'],
    ['', '', ''],
    ['COMPARACIÓN CON EL PRECIO ACTUAL', 'Valor', 'Nota'],
    ['Precio actual de venta', '=IFERROR(VLOOKUP("precio_plato",Config!$A$2:$B$100,2,FALSE),"")', 'Solo lectura: viene de Config (precio_plato). Para cambiarlo, hazlo en Config'],
    ['Diferencia (actual - sugerido)', '=IF(ISNUMBER(B19),B19-B16,"")', 'Negativo = cobras menos de lo sugerido'],
    ['Ganancia real por plato (precio actual)', '=IF(ISNUMBER(B19),B19-B13,"")', 'Precio actual - costo total'],
    ['Margen real sobre el precio', '=IF(AND(ISNUMBER(B19),N(B19)>0),B21/B19,"")', 'Ganancia real / precio actual'],
    ['Diagnóstico', '=IF(NOT(ISNUMBER(B19)),"Falta precio_plato en Config",IF(B13=0,"Registra insumos y gastos",IF(B19>=B16,"✅ El precio actual cubre costos y ganancia","⚠️ El precio actual está por debajo del sugerido")))', ''],
    ['', '', ''],
    ['POR JORNADA', 'Valor', 'Nota'],
    ['Platos por jornada', '=B5', ''],
    ['Costo total de la jornada', '=B13*B26', 'Costo total por plato × platos'],
    ['Ingreso a precio actual', '=IF(ISNUMBER(B19),B19*B26,"")', ''],
    ['Utilidad a precio actual', '=IF(ISNUMBER(B28),B28-B27,"")', 'Ingreso - costo'],
    ['Utilidad a precio sugerido', '=B16*B26-B27', 'Ingreso al precio sugerido - costo']
  ];
  var n = filas.length;
  res.getRange(1, 1, n, 1).setValues(filas.map(function (f) { return [f[0]]; }));
  res.getRange(1, 3, n, 1).setValues(filas.map(function (f) { return [f[2]]; }));
  res.getRange('B1').setValue('Valor');
  for (var i = 8; i < n; i++) {
    var f = filas[i][1];
    if (f.charAt(0) === '=') res.getRange(i + 1, 2).setFormula(f);
    else res.getRange(i + 1, 2).setValue(f);
  }
  [['B2', 'Porcentaje'], ['B3', 0.3], ['B4', 8000], ['B5', 20], ['B6', 4], ['B7', 100]].forEach(function (p) {
    var c = res.getRange(p[0]);
    if (c.isBlank()) c.setValue(p[1]);
  });
  res.getRange('B2:B7').setBackground(COLOR_EDITABLE).setFontWeight('bold');
  listaDesplegable_(res.getRange('B2'), ['Porcentaje', 'Valor fijo']);
  numeroNoNegativo_(res.getRange('B3:B7'));
  res.getRange('B3').setNumberFormat('0.##%');
  res.getRange('B4').setNumberFormat('$#,##0');
  res.getRange('B7').setNumberFormat('$#,##0');
  res.getRange('B10:B16').setNumberFormat('$#,##0');
  res.getRange('B19:B21').setNumberFormat('$#,##0');
  res.getRange('B22').setNumberFormat('0.0%');
  res.getRange('B27:B30').setNumberFormat('$#,##0');
  [1, 9, 18, 25].forEach(function (r) {
    res.getRange(r, 1, 1, 3).setBackground(COLOR_ENCABEZADO).setFontColor('#FDEED6').setFontWeight('bold');
  });
  res.getRange('A13:B13').setFontWeight('bold');
  res.getRange('A16:B16').setFontWeight('bold').setBackground('#FDEED6').setFontSize(12);
  res.setColumnWidth(1, 380); res.setColumnWidth(2, 170); res.setColumnWidth(3, 420);
  res.getRange('B1:B' + n).setHorizontalAlignment('right');

  // Aviso (no bloqueo) al editar columnas y celdas calculadas
  avisoCalculado_(ins, ins.getRange(2, 6, ultima - 1, 1));
  avisoCalculado_(gas, gas.getRange(2, 5, ultima - 1, 1));
  avisoCalculado_(res, res.getRange('B10:B30'));

  [res, ins, gas].forEach(function (h) { h.setTabColor('#EF7224'); });
  console.log('Costos listos: ' + [nombreRes, HOJAS_COSTOS.INSUMOS, HOJAS_COSTOS.GASTOS].join(', '));
}

/** Escribe encabezados solo si la fila 1 está vacía y les da estilo. */
function encabezadosCostos_(hoja, lista) {
  var r = hoja.getRange(1, 1, 1, lista.length);
  if (r.getValues()[0].every(function (v) { return v === ''; })) r.setValues([lista]);
  r.setBackground(COLOR_ENCABEZADO).setFontColor('#FDEED6').setFontWeight('bold').setWrap(true);
  hoja.setFrozenRows(1);
}

/** Pone la fórmula solo en las celdas vacías de la columna (filas 2..ultima). */
function formulasVacias_(hoja, col, ultima, fn) {
  var rango = hoja.getRange(2, col, ultima - 1, 1);
  var forms = rango.getFormulas();
  var vals = rango.getValues();
  var vacias = [];
  for (var i = 0; i < forms.length; i++) {
    if (!forms[i][0] && vals[i][0] === '') vacias.push(i);
  }
  if (vacias.length === forms.length) {
    rango.setFormulas(vacias.map(function (i) { return [fn(i + 2)]; }));
  } else {
    vacias.forEach(function (i) { hoja.getRange(i + 2, col).setFormula(fn(i + 2)); });
  }
}

function listaDesplegable_(rango, opciones) {
  rango.setDataValidation(SpreadsheetApp.newDataValidation()
    .requireValueInList(opciones, true).setAllowInvalid(false).build());
}

function numeroNoNegativo_(rango) {
  rango.setDataValidation(SpreadsheetApp.newDataValidation()
    .requireNumberGreaterThanOrEqualTo(0).setAllowInvalid(false)
    .setHelpText('Escribe un número mayor o igual a 0').build());
}

/** Protección solo de advertencia (no bloquea) sobre celdas con fórmulas. Evita duplicarla. */
function avisoCalculado_(hoja, rango) {
  var yaTiene = hoja.getProtections(SpreadsheetApp.ProtectionType.RANGE).some(function (p) {
    return p.getDescription() === 'Calculado: no editar' &&
      p.getRange().getA1Notation() === rango.getA1Notation();
  });
  if (!yaTiene) rango.protect().setDescription('Calculado: no editar').setWarningOnly(true);
}

/** Prueba rápida desde el editor: muestra el estado de la jornada en el registro. */
function probarEstado() {
  console.log(JSON.stringify(construirEstado_(), null, 2));
}
