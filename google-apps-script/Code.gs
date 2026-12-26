/**
 * BAZAR NAVIDENO - BACKEND EN GOOGLE APPS SCRIPT
 */

var SHEET_PRODUCTOS = 'Productos';
var SHEET_VENTAS = 'Ventas';
var RECEIPTS_FOLDER_NAME = 'Comprobantes Bazar Navideno';
var CATALOG_FOLDER_ID = '1Yn5caVRhNW3baljGmi-Kavj-ynEeicYp';
var TIMEZONE = 'America/Tegucigalpa';
var ADMIN_PIN = '18026';

function onOpen() {
  SpreadsheetApp.getUi()
    .createMenu('🎄 Bazar Navideno')
    .addItem('Inicializar hojas (Productos y Ventas)', 'inicializarHojas')
    .addToUi();
}

function inicializarHojas() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();

  // 1. Pestana Productos
  var prodSheet = ss.getSheetByName(SHEET_PRODUCTOS);
  if (!prodSheet) {
    prodSheet = ss.insertSheet(SHEET_PRODUCTOS);
  }

  if (prodSheet.getLastRow() === 0) {
    var prodHeaders = [
      'ID',
      'Nombre',
      'Precio',
      'Categoria',
      'Descripcion',
      'Fotos',
      'Estado',
    ];
    prodSheet.getRange(1, 1, 1, prodHeaders.length).setValues([prodHeaders]);
    prodSheet
      .getRange(1, 1, 1, prodHeaders.length)
      .setBackground('#1E2540')
      .setFontColor('#FFF0A6')
      .setFontWeight('bold');
    prodSheet.setFrozenRows(1);

    var foto1 =
      'https://images.unsplash.com/photo-1576566588028-' +
      '4147f3842f27?w=800, ' +
      'https://images.unsplash.com/photo-1434389677669-' +
      'e08b4cac3105?w=800';
    var foto2 =
      'https://images.unsplash.com/photo-1514228742587-' +
      '6b1558fcca3d?w=800';

    prodSheet.getRange(2, 1, 2, 7).setValues([
      [
        'BN-001',
        'Sueter tejido crema',
        680,
        'Ropa',
        'Sueter de punto grueso talla M. Pieza unica.',
        foto1,
        'Disponible',
      ],
      [
        'BN-002',
        'Set de tazas navidenas',
        420,
        'Hogar',
        'Par de tazas artesanales de ceramica.',
        foto2,
        'Disponible',
      ],
    ]);
  }

  var statusRule = SpreadsheetApp.newDataValidation()
    .requireValueInList(['Disponible', 'Reservado', 'Agotado'], true)
    .setAllowInvalid(false)
    .build();
  prodSheet.getRange('G2:G500').setDataValidation(statusRule);
  prodSheet.getRange('C2:C500').setNumberFormat('"L "#,##0.00');

  // 2. Pestana Ventas
  var salesSheet = ss.getSheetByName(SHEET_VENTAS);
  if (!salesSheet) {
    salesSheet = ss.insertSheet(SHEET_VENTAS);
  }

  if (salesSheet.getLastRow() === 0) {
    var salesHeaders = [
      'Fecha y Hora',
      'ID Pedido',
      'Cliente',
      'Telefono / WhatsApp',
      'Cuenta BAC',
      'IDs Articulos',
      'Detalle Articulos',
      'Total (L)',
      'Comprobante (Drive)',
      'Estado Pago',
      'Entregado',
      'Lugar de entrega',
      'Notas de entrega',
    ];
    salesSheet
      .getRange(1, 1, 1, salesHeaders.length)
      .setValues([salesHeaders]);
    salesSheet
      .getRange(1, 1, 1, salesHeaders.length)
      .setBackground('#1E2540')
      .setFontColor('#FFF0A6')
      .setFontWeight('bold');
    salesSheet.setFrozenRows(1);
  }

  var paymentRule = SpreadsheetApp.newDataValidation()
    .requireValueInList(
      [
        'Pendiente de verificar',
        'Pendiente (Efectivo)',
        'Verificado',
        'Entregado',
        'Rechazado',
      ],
      true
    )
    .setAllowInvalid(false)
    .build();
  salesSheet.getRange('J2:J500').setDataValidation(paymentRule);
  salesSheet.getRange('H2:H500').setNumberFormat('"L "#,##0.00');
  ensureDeliveryColumns(salesSheet);

  SpreadsheetApp.getUi().alert(
    'Listo! Se configuraron las pestanas Productos y Ventas.'
  );
}

function doGet(e) {
  try {
    var action =
      e && e.parameter && e.parameter.action
        ? String(e.parameter.action).trim().toLowerCase()
        : 'products';

    var ss = SpreadsheetApp.getActiveSpreadsheet();

    if (action === 'sales') {
      var pin =
        e && e.parameter && e.parameter.pin
          ? String(e.parameter.pin).trim()
          : '';
      if (pin !== ADMIN_PIN) {
        return jsonResponse({
          ok: false,
          error: 'UNAUTHORIZED',
          message: 'PIN incorrecto.',
        });
      }

      var salesSheet = ss.getSheetByName(SHEET_VENTAS);
      if (!salesSheet || salesSheet.getLastRow() < 2) {
        return jsonResponse({ ok: true, sales: [] });
      }

      var salesValues = salesSheet.getDataRange().getValues();
      var sales = [];
      for (var s = salesValues.length - 1; s >= 1; s--) {
        var sr = salesValues[s];
        var orderId = String(sr[1] || '').trim();
        if (!orderId) continue;

        var rawDate = sr[0];
        var ts =
          rawDate instanceof Date
            ? Utilities.formatDate(rawDate, TIMEZONE, 'yyyy-MM-dd HH:mm')
            : String(rawDate || '').trim();

        var paymentStatus = String(
          sr[9] || 'Pendiente de verificar'
        ).trim();
        var rawDelivered = sr[10];
        var deliveredStr = String(rawDelivered || '').trim().toLowerCase();
        var delivered =
          rawDelivered === true ||
          deliveredStr === 'sí' ||
          deliveredStr === 'si' ||
          deliveredStr === 'true' ||
          deliveredStr === 'entregado' ||
          (!deliveredStr && paymentStatus.toLowerCase() === 'entregado');

        sales.push({
          timestamp: ts,
          orderId: orderId,
          customerName: String(sr[2] || '').trim(),
          customerPhone: String(sr[3] || '').trim(),
          bacAccountUsed: String(sr[4] || '').trim(),
          itemIds: String(sr[5] || '').trim(),
          itemsSummary: String(sr[6] || '').trim(),
          total: Number(sr[7]) || 0,
          receiptUrl: String(sr[8] || '').trim(),
          paymentStatus: paymentStatus,
          delivered: delivered,
          deliveryLocation: String(sr[11] || '').trim(),
          deliveryNotes: String(sr[12] || '').trim(),
        });
      }

      return jsonResponse({ ok: true, sales: sales });
    }

    var sheet = ss.getSheetByName(SHEET_PRODUCTOS);

    if (!sheet || sheet.getLastRow() < 2) {
      return jsonResponse({ ok: true, products: [] });
    }

    var values = sheet.getDataRange().getValues();
    var products = [];

    for (var i = 1; i < values.length; i++) {
      var row = values[i];
      var id = String(row[0] || '').trim();
      var name = String(row[1] || '').trim();
      if (!id || !name) continue;

      var rawPhotos = String(row[5] || '').trim();
      var photos = rawPhotos
        ? rawPhotos
            .split(/[\n,]+/)
            .map(function (u) {
              return u.trim();
            })
            .filter(Boolean)
        : [];

      products.push({
        id: id,
        name: name,
        price: Number(row[2]) || 0,
        category: String(row[3] || 'General').trim(),
        description: String(row[4] || '').trim(),
        photos: photos,
        status: String(row[6] || 'Disponible').trim(),
      });
    }

    return jsonResponse({ ok: true, products: products });
  } catch (err) {
    return jsonResponse({
      ok: false,
      error: 'SERVER_ERROR',
      message: err.message,
    });
  }
}

function doPost(e) {
  var lock = LockService.getScriptLock();
  try {
    lock.waitLock(15000);
  } catch (err) {
    return jsonResponse({
      ok: false,
      error: 'SERVER_ERROR',
      message: 'El sistema esta ocupado. Intenta de nuevo en unos segundos.',
    });
  }

  try {
    var payload = JSON.parse(e.postData.contents);

    if (payload.action === 'add_product') {
      return handleAddProduct(payload);
    }

    if (payload.action === 'update_sale') {
      return handleUpdateSale(payload);
    }

    var customerName = String(payload.customerName || '').trim();
    var customerPhone = String(payload.customerPhone || '').trim();
    var paymentMethod = String(payload.paymentMethod || 'transferencia')
      .trim()
      .toLowerCase();
    var bacAccountUsed = String(payload.bacAccountUsed || '').trim();
    var itemIds = Array.isArray(payload.itemIds) ? payload.itemIds : [];
    var itemsSummary = String(payload.itemsSummary || '').trim();
    var total = Number(payload.total) || 0;
    var receiptBase64 = String(payload.receiptBase64 || '');
    var receiptMimeType = String(payload.receiptMimeType || 'image/jpeg');
    var receiptFileName = String(payload.receiptFileName || 'comprobante.jpg');
    var needsReceipt = paymentMethod !== 'efectivo';

    if (
      !customerName ||
      !customerPhone ||
      itemIds.length === 0 ||
      (needsReceipt && !receiptBase64)
    ) {
      return jsonResponse({
        ok: false,
        error: 'INVALID_REQUEST',
        message: 'Faltan datos obligatorios o la captura del comprobante.',
      });
    }

    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var prodSheet = ss.getSheetByName(SHEET_PRODUCTOS);
    var salesSheet = ss.getSheetByName(SHEET_VENTAS);

    if (!prodSheet || !salesSheet) {
      return jsonResponse({
        ok: false,
        error: 'SERVER_ERROR',
        message: 'Faltan las pestanas Productos o Ventas en el Google Sheet.',
      });
    }

    var prodValues = prodSheet.getDataRange().getValues();
    var rowById = {};
    for (var i = 1; i < prodValues.length; i++) {
      var rowId = String(prodValues[i][0] || '').trim();
      if (rowId) {
        rowById[rowId] = {
          rowNumber: i + 1,
          status: String(prodValues[i][6] || 'Disponible').trim(),
        };
      }
    }

    var unavailableIds = [];
    for (var j = 0; j < itemIds.length; j++) {
      var requestedId = String(itemIds[j]).trim();
      var entry = rowById[requestedId];
      if (!entry || entry.status.toLowerCase() !== 'disponible') {
        unavailableIds.push(requestedId);
      }
    }

    if (unavailableIds.length > 0) {
      return jsonResponse({
        ok: false,
        error: 'ITEMS_UNAVAILABLE',
        unavailableIds: unavailableIds,
        message:
          'Algunas piezas de tu carrito acaban de ser compradas por ' +
          'alguien mas y fueron retiradas.',
      });
    }

    var orderId =
      'BZ-' +
      Utilities.formatDate(new Date(), TIMEZONE, 'MMdd-HHmm') +
      '-' +
      Math.floor(100 + Math.random() * 900);

    var fileUrl = 'Pago en efectivo (sin comprobante)';
    if (paymentMethod !== 'efectivo' && receiptBase64) {
      var folder = getOrCreateFolder(RECEIPTS_FOLDER_NAME);
      var decoded = Utilities.base64Decode(receiptBase64);
      var safeFileName = orderId + '_' + receiptFileName;
      var blob = Utilities.newBlob(decoded, receiptMimeType, safeFileName);
      var file = folder.createFile(blob);
      fileUrl = file.getUrl();
    }

    for (var k = 0; k < itemIds.length; k++) {
      var idToMark = String(itemIds[k]).trim();
      var targetRow = rowById[idToMark].rowNumber;
      prodSheet.getRange(targetRow, 7).setValue('Reservado');
    }

    var timestamp = Utilities.formatDate(
      new Date(),
      TIMEZONE,
      'yyyy-MM-dd HH:mm:ss'
    );

    var initialPaymentStatus = 'Pendiente de verificar';
    ensureDeliveryColumns(salesSheet);

    salesSheet.appendRow([
      timestamp,
      orderId,
      customerName,
      customerPhone,
      bacAccountUsed,
      itemIds.join(', '),
      itemsSummary,
      total,
      fileUrl,
      initialPaymentStatus,
      'No',
      '',
      '',
    ]);

    return jsonResponse({
      ok: true,
      orderId: orderId,
    });
  } catch (err) {
    return jsonResponse({
      ok: false,
      error: 'SERVER_ERROR',
      message: 'Error al procesar el pedido: ' + err.message,
    });
  } finally {
    lock.releaseLock();
  }
}

function handleAddProduct(payload) {
  var pin = String(payload.pin || '').trim();
  if (pin !== ADMIN_PIN) {
    return jsonResponse({
      ok: false,
      error: 'UNAUTHORIZED',
      message: 'PIN incorrecto.',
    });
  }

  var name = String(payload.name || '').trim();
  var price = Number(payload.price) || 0;
  var category = String(payload.category || 'General').trim();
  var description = String(payload.description || '').trim();
  var photos = Array.isArray(payload.photos) ? payload.photos : [];

  if (!name || price <= 0 || photos.length === 0) {
    return jsonResponse({
      ok: false,
      error: 'INVALID_REQUEST',
      message: 'Completa nombre, precio mayor a 0 y al menos 1 foto.',
    });
  }

  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var prodSheet = ss.getSheetByName(SHEET_PRODUCTOS);
  if (!prodSheet) {
    return jsonResponse({
      ok: false,
      error: 'SERVER_ERROR',
      message: 'No se encontro la pestana Productos.',
    });
  }

  // Calcular siguiente ID unico (BN-###)
  var values = prodSheet.getDataRange().getValues();
  var maxNum = 0;
  for (var i = 1; i < values.length; i++) {
    var idVal = String(values[i][0] || '').trim();
    var m = idVal.match(/^BN-(\d+)$/i);
    if (m && m[1]) {
      var n = parseInt(m[1], 10);
      if (n > maxNum) maxNum = n;
    }
  }
  var nextNum = maxNum + 1;
  var padded =
    nextNum < 10
      ? '00' + nextNum
      : nextNum < 100
        ? '0' + nextNum
        : String(nextNum);
  var newId = 'BN-' + padded;

  // Guardar fotos en la carpeta oficial del catalogo en Google Drive
  var folder = DriveApp.getFolderById(CATALOG_FOLDER_ID);
  var photoUrls = [];

  for (var p = 0; p < photos.length; p++) {
    var item = photos[p];
    if (!item || !item.base64) continue;
    var mimeType = String(item.mimeType || 'image/jpeg');
    var fileName = newId + '_foto' + (p + 1) + '.jpg';
    var decoded = Utilities.base64Decode(String(item.base64));
    var blob = Utilities.newBlob(decoded, mimeType, fileName);
    var file = folder.createFile(blob);
    file.setSharing(
      DriveApp.Access.ANYONE_WITH_LINK,
      DriveApp.Permission.VIEW
    );
    photoUrls.push(file.getUrl());
  }

  if (photoUrls.length === 0) {
    return jsonResponse({
      ok: false,
      error: 'INVALID_REQUEST',
      message: 'No se pudo procesar ninguna foto.',
    });
  }

  prodSheet.appendRow([
    newId,
    name,
    price,
    category,
    description,
    photoUrls.join(', '),
    'Disponible',
  ]);

  return jsonResponse({
    ok: true,
    id: newId,
    photosCount: photoUrls.length,
  });
}

function ensureDeliveryColumns(salesSheet) {
  var headers = [
    { col: 11, label: 'Entregado' },
    { col: 12, label: 'Lugar de entrega' },
    { col: 13, label: 'Notas de entrega' },
  ];
  for (var i = 0; i < headers.length; i++) {
    var h = headers[i];
    var headerCell = salesSheet.getRange(1, h.col);
    if (!String(headerCell.getValue() || '').trim()) {
      headerCell
        .setValue(h.label)
        .setBackground('#1E2540')
        .setFontColor('#FFF0A6')
        .setFontWeight('bold');
    }
  }
  var deliveredRule = SpreadsheetApp.newDataValidation()
    .requireValueInList(['No', 'Sí'], true)
    .setAllowInvalid(false)
    .build();
  salesSheet.getRange('K2:K500').setDataValidation(deliveredRule);
}

function handleUpdateSale(payload) {
  var pin = String(payload.pin || '').trim();
  if (pin !== ADMIN_PIN) {
    return jsonResponse({
      ok: false,
      error: 'UNAUTHORIZED',
      message: 'PIN incorrecto.',
    });
  }

  var orderId = String(payload.orderId || '').trim();
  if (!orderId) {
    return jsonResponse({
      ok: false,
      error: 'INVALID_REQUEST',
      message: 'Falta el ID del pedido.',
    });
  }

  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var salesSheet = ss.getSheetByName(SHEET_VENTAS);
  if (!salesSheet || salesSheet.getLastRow() < 2) {
    return jsonResponse({
      ok: false,
      error: 'NOT_FOUND',
      message: 'No se encontro el pedido ' + orderId,
    });
  }

  var values = salesSheet.getDataRange().getValues();
  var rowNumber = -1;
  var existingRow = null;
  for (var i = 1; i < values.length; i++) {
    if (String(values[i][1] || '').trim() === orderId) {
      rowNumber = i + 1;
      existingRow = values[i];
      break;
    }
  }

  if (rowNumber === -1) {
    return jsonResponse({
      ok: false,
      error: 'NOT_FOUND',
      message: 'No se encontro el pedido ' + orderId,
    });
  }

  ensureDeliveryColumns(salesSheet);

  var customerName = String(payload.customerName || '').trim() || String(existingRow[2] || '').trim();
  var customerPhone = String(payload.customerPhone || '').trim();
  var bacAccountUsed = String(payload.bacAccountUsed || '').trim();
  var itemIds = String(payload.itemIds || '').trim();
  var itemsSummary = String(payload.itemsSummary || '').trim();
  var total = Number(payload.total) || 0;
  var receiptUrl = String(payload.receiptUrl || '').trim();
  var paymentStatus = String(payload.paymentStatus || '').trim() || 'Pendiente de verificar';
  var delivered = Boolean(payload.delivered);
  var deliveredText = delivered ? 'Sí' : 'No';
  var deliveryLocation = String(payload.deliveryLocation || '').trim();
  var deliveryNotes = String(payload.deliveryNotes || '').trim();

  salesSheet.getRange(rowNumber, 3, 1, 11).setValues([
    [
      customerName,
      customerPhone,
      bacAccountUsed,
      itemIds,
      itemsSummary,
      total,
      receiptUrl,
      paymentStatus,
      deliveredText,
      deliveryLocation,
      deliveryNotes,
    ],
  ]);

  var rawDate = existingRow[0];
  var ts =
    rawDate instanceof Date
      ? Utilities.formatDate(rawDate, TIMEZONE, 'yyyy-MM-dd HH:mm')
      : String(rawDate || '').trim();

  return jsonResponse({
    ok: true,
    sale: {
      timestamp: ts,
      orderId: orderId,
      customerName: customerName,
      customerPhone: customerPhone,
      bacAccountUsed: bacAccountUsed,
      itemIds: itemIds,
      itemsSummary: itemsSummary,
      total: total,
      receiptUrl: receiptUrl,
      paymentStatus: paymentStatus,
      delivered: delivered,
      deliveryLocation: deliveryLocation,
      deliveryNotes: deliveryNotes,
    },
  });
}

function getOrCreateFolder(folderName) {
  var folders = DriveApp.getFoldersByName(folderName);
  if (folders.hasNext()) {
    return folders.next();
  }
  return DriveApp.createFolder(folderName);
}

function jsonResponse(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(
    ContentService.MimeType.JSON
  );
}
