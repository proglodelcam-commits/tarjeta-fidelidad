
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js";
import { getDatabase, ref, get, child, set, update } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-database.js";


const firebaseConfig = {
  apiKey: "AIzaSyBfPmfE6axd_W0Z80b0L-Jbjy6q7l9_NTk",
  authDomain: "productos-globales-campo.firebaseapp.com",
  databaseURL: "https://productos-globales-campo-default-rtdb.firebaseio.com",
  projectId: "productos-globales-campo",
  storageBucket: "productos-globales-campo.firebasestorage.app",
  messagingSenderId: "938958452862",
  appId: "1:938958452862:web:3b618567dae9aa01b7c02f",
  measurementId: "G-MKD9T10DP3"
};

const app = initializeApp(firebaseConfig);
const db = getDatabase(app);
/* Ayudante expuesto para que el boton de Google Wallet (script normal) pueda
   leer las estrellas/compras REALES del cliente desde Firebase. */
/* El saldo y Wallet solo salen del servidor después de validar correo, sesión y aprobación. */
window.PG_walletData = async function(tel){ return window.PGClub.consultar(tel); };
window.PG_walletUpdate = function(tel){ return window.PGClub.wallet(tel,'update').catch(()=>{}); };

/* Autenticación anónima requerida por las reglas de la base de datos. */


let carrito = [];
let productosData = {};
/* ---- Enlaces a productos en Kyte ---- */
const KYTE_STORE_URL='https://pgdelcampo.kyte.site';
const KYTE_SEED={'café del campo clásico 400gr':'https://pgdelcampo.kyte.site'};
function kyteDe(p){ var u=(p&&(p.kyteUrl||p.kyte_url))||''; if(u&&u.trim()) return /^https:\/\/proglodelcampo(?:\.catalog)?\.kyte\.site(?:\/|$)/i.test(u.trim()) ? KYTE_STORE_URL : u.trim(); var n=((p&&p.nombre)||'').trim().toLowerCase(); return KYTE_SEED[n]||KYTE_STORE_URL; }
let clienteTotalComprasHistorial = 0;
let clienteMontoTotalHistorial = 0;
let tienePremioActivo = false;
window.PG_clearClubState=function(){tienePremioActivo=false;clienteTotalComprasHistorial=0;clienteMontoTotalHistorial=0;};
const numeroDestinoWhatsApp = "50557973097";

/* ===== CONFIG DE FIDELIDAD (editable desde panel.html) ===== */
let configFidelidad = {
  comprasPorPremio: 10,
  porcentajePremio: 2,
  alertaCerca: 2,
  volumen: [ {min:600,pct:1}, {min:1200,pct:2}, {min:1800,pct:3} ]
};
async function cargarConfigFidelidad(){
  try{
    const snap = await get(child(ref(db),'config/fidelidad'));
    if(snap.exists()){
      const c = snap.val();
      if(c.comprasPorPremio) configFidelidad.comprasPorPremio = parseInt(c.comprasPorPremio);
      if(c.porcentajePremio!=null) configFidelidad.porcentajePremio = parseFloat(c.porcentajePremio);
      if(c.alertaCerca!=null) configFidelidad.alertaCerca = parseInt(c.alertaCerca);
      if(Array.isArray(c.volumen) && c.volumen.length) configFidelidad.volumen = c.volumen;
    }
  }catch(e){ console.warn('config fidelidad:', e); }
}
function calcDescuentos(subtotal, esDistribuidor){
  let porcVolumen = 0;
  const tiers = [...configFidelidad.volumen].sort((a,b)=>parseFloat(a.min)-parseFloat(b.min));
  for(const t of tiers){ if(subtotal > parseFloat(t.min)) porcVolumen = (parseFloat(t.pct)||0)/100; }
  const porcFidelidad = (tienePremioActivo && !esDistribuidor) ? ((configFidelidad.porcentajePremio||0)/100) : 0;
  const porcVolumenEfectivo = esDistribuidor ? 0 : porcVolumen;
  return { porcTotal: porcVolumenEfectivo + porcFidelidad };
}

/* ===== INTRO SPLASH ANIMATION ===== */
(function() {
  // Generate ambient particles
  var pc = document.getElementById('introParticles');
  if (pc) {
    var count = window.innerWidth < 500 ? 18 : 40;
    for (var i = 0; i < count; i++) {
      var g = document.createElement('div');
      g.className = 'grain';
      var sz = Math.random() * 4 + 1;
      g.style.width = sz + 'px';
      g.style.height = sz + 'px';
      g.style.left = Math.random() * 100 + '%';
      g.style.bottom = -(Math.random() * 15) + '%';
      g.style.animationDuration = (Math.random() * 14 + 7) + 's';
      g.style.animationDelay = (Math.random() * 6) + 's';
      // Randomize colors between gold and green
      var isGold = Math.random() > 0.55;
      g.style.background = isGold
        ? 'rgba(200,150,62,' + (Math.random()*0.3+0.1).toFixed(2) + ')'
        : 'rgba(142,176,87,' + (Math.random()*0.2+0.06).toFixed(2) + ')';
      pc.appendChild(g);
    }
  }

  // Spawn sparkle accents after logo lands
  var logo = document.querySelector('.intro-logo');
  if (logo) {
    logo.addEventListener('animationend', function() {
      var sparkles = ['✦', '✧', '⟡', '·'];
      var splash = document.getElementById('pantalla-bienvenida');
      for (var s = 0; s < 8; s++) {
        var sp = document.createElement('div');
        sp.className = 'intro-sparkle';
        sp.textContent = sparkles[Math.floor(Math.random()*sparkles.length)];
        sp.style.left = (Math.random() * 50 + 25) + '%';
        sp.style.top = (Math.random() * 25 + 22) + '%';
        sp.style.animationDelay = (Math.random() * 0.4) + 's';
        sp.style.color = Math.random() > 0.5 ? '#c8963e' : '#8eb057';
        splash.appendChild(sp);
        // Cleanup
        (function(el){ setTimeout(function(){ el.remove(); }, 1400); })(sp);
      }
    }, { once: true });
  }

  // Auto-transition to loyalty screen
  var introEl = document.getElementById('pantalla-bienvenida');
  var INTRO_DURATION = 3800; // ms
  setTimeout(function() {
    if (introEl) {
      introEl.classList.add('fade-out');
      setTimeout(function() {
        introEl.style.display = 'none';
      }, 850);
    }
  }, INTRO_DURATION);

  // Allow skip on tap/click
  if (introEl) {
    introEl.addEventListener('click', function() {
      introEl.classList.add('fade-out');
      setTimeout(function() {
        introEl.style.display = 'none';
      }, 850);
    }, { once: true });
  }
})();

/* ===== PARTICLES GENERATOR ===== */
(function generateParticles() {
  const container = document.getElementById('splashParticles');
  if (!container) return;
  const count = window.innerWidth < 500 ? 15 : 30;
  for (let i = 0; i < count; i++) {
    const dot = document.createElement('div');
    dot.className = 'dot';
    const size = Math.random() * 6 + 2;
    dot.style.width = size + 'px';
    dot.style.height = size + 'px';
    dot.style.left = Math.random() * 100 + '%';
    dot.style.bottom = -(Math.random() * 20) + '%';
    dot.style.animationDuration = (Math.random() * 12 + 8) + 's';
    dot.style.animationDelay = (Math.random() * 8) + 's';
    container.appendChild(dot);
  }
})();

/* ===== GENERADOR DINÁMICO DE ENLACE Y QR LAFISE BANCENTRO ===== */
function generarUrlLafise(monto, numeroRecibo) {
  const montoFormateado = monto.toFixed(2);
  const referenciaFactura = `REC-${numeroRecibo}`;
  const concepto = encodeURIComponent('Compra Productos PG del Campo');
  return `https://digital.lafise.com/?BANK=BLNI&ACCOUNT_NUMBER=140051265&AMOUNT=${montoFormateado}&REFERENCE=${encodeURIComponent(referenciaFactura)}&CONCEPT=${concepto}`;
}

window.evaluarEnterAcceso = function(event) {
  if (event.key === "Enter") { window.verMisSellosYEntrar(); }
};

/* ===== GUEST ENTRY ===== */
window.entrarComoInvitado = function() {
  window.PGClub.reset();
  tienePremioActivo=false;clienteTotalComprasHistorial=0;clienteMontoTotalHistorial=0;
  const overlay = document.getElementById('pantalla-fidelidad-inicial');
  overlay.classList.add('leaving');
  setTimeout(() => {
    overlay.style.display = 'none';
    document.getElementById('contenedor-catalogo-principal').style.display = 'block';
    document.getElementById('cliente-tel').value = '';
    document.getElementById('cliente-tel').readOnly=false;
    document.getElementById('cliente-tel').style.cssText='background-color:white;cursor:text';
    document.getElementById('cliente-nombre').value = '';
    const miniPanel = document.getElementById('internalStampContent');
    miniPanel.innerHTML = `<div style="font-size:12.5px;line-height:1.4;"><p><strong>Modo:</strong> Invitado (Sin fidelidad)</p><p style="opacity:0.7;font-size:11px;">Registra tu teléfono la próxima vez para acumular estrellas.</p></div>`;
  }, 550);
};

async function cargarCatalogoProductos() {
  const grid = document.getElementById("products-grid");
  try {
    const snapshot = await get(child(ref(db), "productos"));
    if (snapshot.exists()) {
      productosData = snapshot.val();
      grid.innerHTML = "";
      Object.keys(productosData).forEach(key => {
        const item = productosData[key];
        const stock = parseInt(item.stock || 0);
        const precio = parseFloat(item.precio || 0);
        grid.innerHTML += `
        <div class="product-card">
          <a href="${kyteDe(item)}" target="_blank" rel="noopener" title="Ver este producto en Kyte">${item.imagen ? `<img class="product-image" src="${item.imagen}" data-pg-error="tarjeta-9"><div class="product-image-fallback" style="display:none;"></div>` : '<div class="product-image-fallback"></div>'}</a>
          <div class="product-info">
            <h4 class="product-name">${item.nombre}</h4>
            <p style="font-size:10.5px; color:var(--text-muted); margin-bottom:5px;">Disponibles: ${stock} unidades</p>
            <div class="product-price">C$ ${precio.toFixed(2)}</div>
            <button class="btn-add" ${stock <= 0 ? 'disabled' : ''} data-pg-click="tarjeta-10" data-pg-value-0="${key}">
              ${stock <= 0 ? 'Agotado' : '+ Anexar Pedido'}
            </button>
            ${`<a href="${kyteDe(item)}" target="_blank" rel="noopener" style="display:block;text-align:center;margin-top:6px;font-size:11px;color:var(--accent,#c8963e);text-decoration:none;font-weight:600;">Ver en Kyte ↗</a>`}
          </div>
        </div>`;
      });
    } else {
      grid.innerHTML = "<p style='padding:20px; color:var(--text-muted);'>No hay productos registrados en el inventario actual.</p>";
    }
  } catch (err) {
    console.error("Error catálogo:", err);
    grid.innerHTML = "<p style='padding:20px; color:#dc3545;'>Error al sincronizar inventario</p>";
  }
}

window.verMisSellosYEntrar = async function() {
  const telefono = document.getElementById("clientPhone").value.trim();
  const resultadoDiv = document.getElementById("clientStampResult");
  if (!/^[5678]\d{7}$/.test(telefono)) {
    alert("Ingresá un WhatsApp de Nicaragua de 8 dígitos.");
    return;
  }
  resultadoDiv.innerHTML = "<p class='client-placeholder'>Consultando tus estrellas...</p>";
  try {
    const data = await window.PGClub.consultar(telefono);
    let totalCompras = data.compras;
    let nombreCliente = data.nombre || 'Cliente Frecuente';
    let estrellasEnRevision = data.pendientes || 0;
    clienteTotalComprasHistorial = totalCompras;
    clienteMontoTotalHistorial = data.monto_total || 0;
    const nombreSeguro = nombreCliente.replace(/[&<>"']/g, x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
    const N = data.ciclo || configFidelidad.comprasPorPremio || 10;
    let sellosActuales = totalCompras % N;
    if (sellosActuales === 0 && totalCompras > 0) {
      sellosActuales = N;
      tienePremioActivo = true;
    } else {
      tienePremioActivo = false;
    }
    let resumenTexto = totalCompras === 0
      ? "¡Bienvenido a PG del Campo! Estás por iniciar tu primera tarjeta digital de estrellas."
      : `¡Hola de nuevo, <strong>${nombreSeguro}</strong>! Cuentas con <strong>${totalCompras}</strong> compras en nuestro registro histórico.`;
    
    let html = `<p class='client-placeholder' style='margin:15px 0 10px;'>${resumenTexto}</p>`;
    if (estrellasEnRevision > 0) {
      html += `<div class='purchase-review-notice' role='status'>⏳ Tienes <b>${estrellasEnRevision}</b> compra${estrellasEnRevision===1?'':'s'} en revisi\u00f3n. La estrella se suma cuando confirmamos el pago.</div>`;
    }
    html += '<div class="stamp-grid-10">';
    for (let i = 1; i <= N; i++) {
      if (i <= sellosActuales) {
        html += `<div class="stamp-slot-10 active">⭐<span class="stamp-number-10">${i}</span></div>`;
      } else {
        html += `<div class="stamp-slot-10">◯<span class="stamp-number-10">${i}</span></div>`;
      }
    }
    html += '</div>';

    if (tienePremioActivo) {
      html += `
      <div class="reward-banner-10">
        ¡PROMO FIDELIDAD ACTIVADA!<br>
        Completaste tus ${configFidelidad.comprasPorPremio || 10} compras consecutivas. Se aplicará un beneficio especial en tu carrito de compras de hoy de forma automática.
      </div>`;
    } else {
      let restantes = N - sellosActuales;
      const alertaCerca = parseInt(configFidelidad.alertaCerca || 0);
      if (alertaCerca > 0 && restantes <= alertaCerca) {
        html += `
        <div class="reward-banner-10" style="background:linear-gradient(135deg,#fff3cd 0%,#ffd54f 100%);color:#7a4f00;">
          🔔 ¡Estás muy cerca de tu premio!<br>
          Solo te falta${restantes===1?'':'n'} <b>${restantes}</b> compra${restantes===1?'':'s'} para desbloquear tu beneficio de la ${N}ª compra.
        </div>`;
      } else {
        html += `<p class='client-placeholder' style='margin-bottom:20px;font-weight:bold;color:#ffca28;'>Te faltan únicamente ${restantes} compras para desbloquear tu próximo descuento.</p>`;
      }
    }
    html += `<button class="splash-btn-enter">Acceder al Catálogo de Compra</button>`;
    resultadoDiv.innerHTML = html;
    resultadoDiv.querySelector(".splash-btn-enter").addEventListener("click",()=>desbloquearTiendaCatalogo(telefono,nombreCliente,sellosActuales));
    /* Asegura que el botón verde quede a la vista en pantallas pequeñas */
    const btnEntrar = resultadoDiv.querySelector('.splash-btn-enter');
    if (btnEntrar) {
      setTimeout(function(){
        try { btnEntrar.scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch(e){ btnEntrar.scrollIntoView(); }
        const ov = document.getElementById('pantalla-fidelidad-inicial');
        if (ov) { try { ov.scrollTo({ top: ov.scrollHeight, behavior: 'smooth' }); } catch(e){ ov.scrollTop = ov.scrollHeight; } }
        btnEntrar.classList.add('cta-flash');
      }, 150);
    }
  } catch (err) {
    console.error(err);
    resultadoDiv.replaceChildren();
    const aviso=document.createElement("p");aviso.className="client-placeholder";aviso.style.color="#ff8a80";aviso.textContent=err.message||"No se pudo consultar.";resultadoDiv.append(aviso);
  }
};

window.desbloquearTiendaCatalogo = function(telefono, nombre, sellos) {
  if(!window.PGClub.autorizado(telefono)) return alert("Consultá primero tus estrellas con este WhatsApp.");
  const overlay = document.getElementById('pantalla-fidelidad-inicial');
  overlay.classList.add('leaving');
  setTimeout(() => {
    overlay.style.display = 'none';
    document.getElementById('contenedor-catalogo-principal').style.display = 'block';
    document.getElementById('cliente-tel').value = telefono;
    document.getElementById('cliente-tel').readOnly=true;
    document.getElementById('cliente-tel').style.cssText='background-color:#eef0ee;cursor:not-allowed';
    document.getElementById('cliente-nombre').value = nombre === 'Cliente Frecuente' ? '' : nombre;
    const miniPanel = document.getElementById('internalStampContent');
    miniPanel.innerHTML = `
    <div style="font-size:12.5px;line-height:1.4;">
      <p><strong>Teléfono:</strong> ${telefono}</p>
      <p><strong>Estrellas Ciclo:</strong> ${sellos} de ${configFidelidad.comprasPorPremio || 10} acumuladas</p>
      ${tienePremioActivo ? '<span style="display:inline-block;background:#ffca28;color:#10241c;font-size:10px;font-weight:bold;padding:2px 6px;border-radius:4px;margin-top:4px;">Beneficio 10ma Compra Habilitado</span>' : ''}
    </div>`;
  }, 550);
};

cargarConfigFidelidad();
cargarCatalogoProductos();

window.agregarAlCarrito = function(key) {
  const p = productosData[key];
  if (!p) return;
  const stock = parseInt(p.stock || 0);
  const existing = carrito.find(i => i.key === key);
  const cantidadActual = existing ? existing.cant : 0;
  if (cantidadActual + 1 > stock) {
    alert('No se puede anexar más unidades. Ha alcanzado el límite de stock de este producto.');
    return;
  }
  if (existing) {
    existing.cant += 1;
  } else {
    carrito.push({ key, nombre: p.nombre, precio: parseFloat(p.precio || 0), cant: 1 });
  }
  calcularTotales();
};

window.quitarDelCarrito = function(key) {
  carrito = carrito.filter(i => i.key !== key);
  calcularTotales();
};

window.calcularTotales = function() {
  const cartContainer = document.getElementById('cart-items');
  const totalItemsCount = carrito.reduce((acc, i) => acc + i.cant, 0);
  document.getElementById('cart-count').innerText = `${totalItemsCount} Items`;
  document.getElementById('cart-count-badge').innerText = totalItemsCount;

  if (carrito.length === 0) {
    cartContainer.innerHTML = '<div class="cart-empty">El carrito está vacío</div>';
    document.getElementById('btn-whatsapp').disabled = true;
    document.getElementById('btn-recibo').disabled = true;
  } else {
    document.getElementById('btn-whatsapp').disabled = false;
    document.getElementById('btn-recibo').disabled = false;
    cartContainer.innerHTML = "";
    carrito.forEach(i => {
      cartContainer.innerHTML += `
      <div class="cart-item">
        <div class="cart-item-details">
          <h4>${i.nombre}</h4>
          <p>C$ ${i.precio.toFixed(2)} x ${i.cant}</p>
        </div>
        <div class="cart-item-actions">
          <strong>C$ ${(i.precio * i.cant).toFixed(2)}</strong>
          <button class="btn-remove" data-pg-click="tarjeta-11" data-pg-value-0="${i.key}">Quitar</button>
        </div>
      </div>`;
    });
  }

  const subtotal = carrito.reduce((acc, i) => acc + (i.precio * i.cant), 0);
  const selectEnvio = document.getElementById('zona-envio');
  const envioValor = parseFloat(selectEnvio.value);
  const esAConvenir = envioValor === -1;
  const envio = (esAConvenir || subtotal === 0) ? 0 : envioValor;

  let esDistribuidor = (envioValor === 0);
  let porcTotal = calcDescuentos(subtotal, esDistribuidor).porcTotal;

  let montoDescuento = subtotal * porcTotal;
  let totalPagar = (subtotal - montoDescuento) + envio;

  document.getElementById('subtotal').innerText = `C$ ${subtotal.toFixed(2)}`;
  document.getElementById('costo-envio').innerText = esAConvenir && subtotal > 0 ? 'A convenir' : `C$ ${envio.toFixed(2)}`;

  if (porcTotal > 0 && subtotal > 0) {
    document.getElementById('linea-desc-aplicado').style.display = 'flex';
    document.getElementById('label-porcentaje-desc').innerText = `Descuento Aplicado (${(porcTotal * 100).toFixed(0)}%):`;
    document.getElementById('monto-desc-aplicado').innerText = `- C$ ${montoDescuento.toFixed(2)}`;
  } else {
    document.getElementById('linea-desc-aplicado').style.display = 'none';
  }

  document.getElementById('total-pagar').innerText = esAConvenir && subtotal > 0
    ? `C$ ${(subtotal - montoDescuento).toFixed(2)} + envío a convenir`
    : `C$ ${totalPagar.toFixed(2)}`;
};

async function registrarPedidoEnFirebase(totalPagar, numeroReciboFormateado, datosEnvio) {
  const datosE = datosEnvio || {};
  const costoEnvio = +datosE.envio || 0;
  const zonaEnvio = datosE.zona || '';
  const dirEnvio = datosE.dir || '';
  const subEnvio = (datosE.subtotal != null) ? +datosE.subtotal : null;
  const descEnvio = +datosE.descuento || 0;
  const convEnvio = !!datosE.convenir;
  const tel = document.getElementById('cliente-tel').value.trim();
  const nombre = document.getElementById('cliente-nombre').value.trim() || 'Cliente General';
  if (!tel || carrito.length === 0) return;

  /* LA ESTRELLA NO SE SUMA SOLA: queda pendiente hasta que el negocio
     confirme el pago desde el Panel Admin. */
  const now = new Date().toISOString();
  const compraId = 'recibo_' + numeroReciboFormateado;

  // Detalle de items para el historial del cliente y los recibos del panel
  const itemsDetalle = {};
  carrito.forEach(item => {
    itemsDetalle[item.key] = { cantidad: item.cant, nombre: item.nombre, precio: item.precio };
  });

  // IMPORTANTE: escritura NO destructiva con rutas especificas (update por hojas).
  // Antes se usaba set() sobre todo el nodo del cliente y borraba su historial.
  const u = {};
  u['clientes/' + tel + '/nombre'] = nombre;
  /* La estrella nace 'pendiente' dentro de la propia compra: se suma recien
     cuando el negocio confirma el pago en el Panel Admin. */
  u['clientes/' + tel + '/ultima_compra'] = now;
  u['clientes/' + tel + '/ultima_compra_id'] = compraId;
  u['clientes/' + tel + '/compras/' + compraId] = {
    id: numeroReciboFormateado, fecha: now, numero_recibo: numeroReciboFormateado,
    tipo: 'Venta al contado', estado: 'pendiente', total: totalPagar,
    monto_pagado: 0, saldo_pendiente: totalPagar, origen: 'Tarjeta Fidelidad',
    items: itemsDetalle,
    subtotal: subEnvio, descuento: descEnvio, costo_envio: costoEnvio,
    envio_zona: zonaEnvio, direccion: dirEnvio, convenir: convEnvio,
    estrella: 'pendiente', estrella_monto: totalPagar, estrella_origen: 'Tarjeta Fidelidad', estrella_fecha: now
  };

  // Registro de compra (el Panel lo lee para armar Pedidos y Recibos)
  u['compras_registro/' + compraId] = {
    id: numeroReciboFormateado, numero_recibo: numeroReciboFormateado,
    fecha: new Date().toLocaleString('es-NI', { timeZone: 'America/Managua' }),
    whatsapp_cliente: tel, nombre_cliente: nombre, cliente_nombre: nombre,
    items: itemsDetalle, total: totalPagar, monto_revertir: totalPagar,
    subtotal: subEnvio, descuento: descEnvio, costo_envio: costoEnvio,
    envio_zona: zonaEnvio, direccion: dirEnvio, convenir: convEnvio,
    origen: 'Tarjeta Fidelidad'
  };

  // Transaccion (el Panel la lee en su vista de Transacciones e Inicio)
  u['transacciones/' + compraId] = {
    id: numeroReciboFormateado, numero_recibo: numeroReciboFormateado, fecha: now,
    cliente: nombre, whatsapp: tel, tipo: 'Venta al contado',
    monto: totalPagar, monto_pagado: 0, saldo_pendiente: totalPagar,
    subtotal: subEnvio, descuento: descEnvio, costo_envio: costoEnvio,
    envio_zona: zonaEnvio, direccion: dirEnvio, convenir: convEnvio,
    estado: 'pendiente', metodo_pago: 'Transferencia', origen: 'Tarjeta Fidelidad'
  };

  // Descuento de inventario por ruta especifica (no sobreescribe todo el producto)
  for (let item of carrito) {
    const currentProd = productosData[item.key];
    if (currentProd) {
      const nuevoStock = Math.max(0, parseInt(currentProd.stock || 0) - item.cant);
      u['productos/' + item.key + '/stock'] = nuevoStock;
    }
  }

  try {
    await window.PGClub.pedido({tel,nombre,u,recibo:numeroReciboFormateado});
    // Mantener sincronizados los totales de esta sesion
    /* monto_total y total_compras solo cambian cuando el negocio confirma el pago. */
    // Refrescar el saldo del pase de Google Wallet (si el cliente ya lo guardo)
    try{ if(typeof window.PG_walletUpdate==='function'){ window.PG_walletUpdate(tel); } }catch(e){}
  } catch (e) {
    console.error("Error al asentar transacciones en Firebase:", e);
    alert('\u26a0\ufe0f No se pudo registrar la compra en el sistema: ' + (e && e.message ? e.message : e) + '\n\nRevisa tu conexi\u00f3n a internet o los permisos de la base de datos.');
    throw e;
  }
}

async function obtenerSiguienteRecibo() {
  return (await window.PGClub.request('/club/recibo',{})).recibo;
}

window.procesarPagoWhatsApp = async function() {
  if (carrito.length === 0) return alert('El carrito de compras se encuentra vacío.');
  const cliente = document.getElementById('cliente-nombre').value.trim();
  const telf = document.getElementById('cliente-tel').value.trim();
  const dir = document.getElementById('cliente-dir').value.trim();
  const selectEnvio = document.getElementById('zona-envio');
  const nombreZona = selectEnvio.options[selectEnvio.selectedIndex].getAttribute('data-nombre');
  const envioValor = parseFloat(selectEnvio.value);
  const esAConvenir = envioValor === -1;
  const esDistribuidor = (envioValor === 0);
  const metodoPago = document.getElementById('metodo-pago').value;

  if (!cliente || !telf) return alert('Por favor completa los campos obligatorios de Nombre y Teléfono.');

  const subtotal = carrito.reduce((acc, i) => acc + (i.precio * i.cant), 0);
  const envio = esAConvenir ? 0 : envioValor;

  let porcTotal = calcDescuentos(subtotal, esDistribuidor).porcTotal;
  let montoDescuento = subtotal * porcTotal;
  let totalPagar = (subtotal - montoDescuento) + envio;

  const numeroReciboFormateado = await obtenerSiguienteRecibo();
  const urlLafiseDinamico = generarUrlLafise(totalPagar, numeroReciboFormateado);

  let msj = '*PG DEL CAMPO*\n';
  msj += '=============================\n';
  msj += `*PEDIDO No.:* ${numeroReciboFormateado}\n`;
  msj += `*Cliente:* ${cliente}\n`;
  msj += `*Teléfono:* ${telf}\n`;
  msj += '=============================\n\n';

  msj += '*DETALLE DE PRODUCTOS:*\n';
  carrito.forEach(i => {
    msj += `${i.nombre}\n`;
    msj += `Cantidad: ${i.cant} | Subtotal: C$ ${(i.precio * i.cant).toFixed(2)}\n`;
  });

  msj += '\n=============================\n';
  msj += `*Subtotal:* C$ ${subtotal.toFixed(2)}\n`;
  if (porcTotal > 0) msj += `*Descuento (${(porcTotal * 100).toFixed(0)}%):* -C$ ${montoDescuento.toFixed(2)}\n`;
  msj += `*Modalidad Envío:* ${nombreZona}\n`;
  msj += esAConvenir
    ? `*Costo de Envío:* A convenir (se coordina por WhatsApp)\n`
    : `*Costo de Envío:* C$ ${envio.toFixed(2)}${envio > 0 ? '' : ' (sin costo)'}\n`;
  msj += `*Dirección:* ${dir || 'Comercios y Distribuidores'}\n\n`;

  msj += esAConvenir
    ? `*TOTAL (Envío por definir):* C$ ${(subtotal - montoDescuento).toFixed(2)}\n`
    : `*TOTAL DEL PEDIDO:* C$ ${totalPagar.toFixed(2)}\n`;
  msj += esAConvenir
    ? '*ESTADO:* Orden registrada — falta confirmar el envío y el pago por WhatsApp\n'
    : '*ESTADO:* Orden registrada — falta confirmar por WhatsApp\n';
  msj += '=============================\n\n';

  if (metodoPago === 'lafise') {
    msj += '*MÉTODO DE PAGO: Transferencia / LAFISE Digital*\n';
    msj += 'Titular de la Cuenta: *Fernando Martínez* (Representante Legal PG del Campo)\n';
    msj += 'Cuenta N°: *140051265*\n';
    msj += 'Alias ACH/Móvil LAFISE: *5797 3097*\n\n';
    msj += 'Puedes realizar tu pago directo haciendo clic en el siguiente enlace:\n';
    msj += `${urlLafiseDinamico}\n\n`;
    msj += '_Si elegiste transferencia, podés pagar ya con el enlace o el alias de arriba._\n\n';
  } else {
    msj += '*MÉTODO DE PAGO: Pago Contra Entrega*\n';
    msj += 'El cliente abonará el monto total en efectivo o mediante transferencia al momento de recibir su pedido.\n';
    msj += '_Si elegiste contra entrega, pagás al recibir._\n\n';
  }
  msj += '*CÓMO SEGUIMOS*\n';
  msj += '=============================\n';
  msj += '1. Revisá que tus datos estén correctos.\n';
  msj += '2. Enviá este mensaje.\n';
  msj += '3. Te contestamos por aquí con el total final y la forma de entrega.\n\n';

  msj += 'BS"D\n';
  msj += 'Todo lo Bueno viene de Dios, con su ayuda todo es posible realizar\n';

  await registrarPedidoEnFirebase(totalPagar, numeroReciboFormateado, {
    envio: envio, zona: nombreZona, dir: dir || 'Comercios y Distribuidores',
    subtotal: subtotal, descuento: montoDescuento, porcTotal: porcTotal,
    convenir: esAConvenir
  });

  const mensajeFinalCodificado = encodeURIComponent(msj);
  const ventanaWa = window.open(`https://wa.me/${numeroDestinoWhatsApp}?text=${mensajeFinalCodificado}`, '_blank');

  carrito = [];
  localStorage.removeItem('carrito');
  document.getElementById('cliente-dir').value = "";
  calcularTotales();

  alert(`Orden ${numeroReciboFormateado} registrada ✅\nAbrimos WhatsApp para que la envíes. El pedido queda confirmado cuando nos contestás por ahí.`);

  /* Si cierran WhatsApp sin enviar: la orden queda guardada pero no nos llega */
  try{
    let avisado = false;
    const timer = setInterval(() => {
      if(ventanaWa && ventanaWa.closed){
        clearInterval(timer);
        if(avisado) return; avisado = true;
        setTimeout(() => {
          alert(`Tu orden ${numeroReciboFormateado} sigue guardada, pero todavía no nos llegó.\nAbrí WhatsApp de nuevo desde el botón y dale enviar — si no, no nos enteramos.`);
        }, 800);
      }
    }, 1000);
    setTimeout(() => clearInterval(timer), 600000);
  }catch(e){}
};

window.generarEImprimirRecibo = async function() {
  if (carrito.length === 0) return alert('No existen artículos en tránsito.');
  const cliente = document.getElementById('cliente-nombre').value.trim() || 'Cliente General';
  const telf = document.getElementById('cliente-tel').value.trim() || 'N/A';
  const dir = document.getElementById('cliente-dir').value.trim() || 'Envío Convencional';

  const selectEnvio = document.getElementById('zona-envio');
  const nombreZona = selectEnvio.options[selectEnvio.selectedIndex].getAttribute('data-nombre');
  const envioValor = parseFloat(selectEnvio.value);
  const esAConvenir = envioValor === -1;
  const esDistribuidor = (envioValor === 0);

  const subtotal = carrito.reduce((acc, i) => acc + (i.precio * i.cant), 0);
  const envio = esAConvenir ? 0 : envioValor;

  let porcTotal = calcDescuentos(subtotal, esDistribuidor).porcTotal;
  let montoDescuento = subtotal * porcTotal;
  let totalPagar = (subtotal - montoDescuento) + envio;

  const numeroReciboFormateado = await obtenerSiguienteRecibo();
  const urlLafiseDinamico = generarUrlLafise(totalPagar, numeroReciboFormateado);

  document.getElementById('rec-num').innerText = numeroReciboFormateado;
  document.getElementById('rec-date').innerText = new Date().toLocaleDateString('es-NI');
  document.getElementById('rec-cliente-info').innerHTML = `<strong>Cliente:</strong> ${cliente}<br><strong>Teléfono:</strong> ${telf}<br><strong>Dirección:</strong> ${dir}`;

  const recItems = document.getElementById('rec-items-list');
  recItems.innerHTML = "";
  carrito.forEach(i => {
    recItems.innerHTML += `<div style="display:flex;justify-content:space-between;margin-bottom:4px;"><span>${i.cant}x ${i.nombre}</span><span>C$ ${(i.precio * i.cant).toFixed(2)}</span></div>`;
  });

  document.getElementById('rec-subtotal').innerText = `C$ ${subtotal.toFixed(2)}`;
  document.getElementById('rec-envio').innerText = esAConvenir ? 'A convenir' : `C$ ${envio.toFixed(2)}`;

  if (porcTotal > 0) {
    document.getElementById('rec-linea-desc').style.display = 'flex';
    document.getElementById('rec-desc-label').innerText = `Descuento (${(porcTotal * 100).toFixed(0)}%):`;
    document.getElementById('rec-desc-monto').innerText = `- C$ ${montoDescuento.toFixed(2)}`;
  } else {
    document.getElementById('rec-linea-desc').style.display = 'none';
  }

  document.getElementById('rec-total-monto').innerText = esAConvenir
    ? `C$ ${(subtotal - montoDescuento).toFixed(2)} + envío a convenir`
    : `C$ ${totalPagar.toFixed(2)}`;

  const linkModal = document.getElementById('rec-lafise-link');
  linkModal.href = urlLafiseDinamico;
  linkModal.innerText = urlLafiseDinamico;

  const btnLafise = document.getElementById('rec-lafise-btn');
  btnLafise.href = urlLafiseDinamico;

  const imgQr = document.getElementById('rec-lafise-qr');
  imgQr.src = `https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=${encodeURIComponent(urlLafiseDinamico)}`;

  await registrarPedidoEnFirebase(totalPagar, numeroReciboFormateado, {
    envio: envio, zona: nombreZona, dir: dir || 'Comercios y Distribuidores',
    subtotal: subtotal, descuento: montoDescuento, porcTotal: porcTotal,
    convenir: esAConvenir
  });

  document.getElementById('receipt-modal').style.display = 'flex';

  carrito = [];
  localStorage.removeItem('carrito');
  document.getElementById('cliente-dir').value = "";
  calcularTotales();
};

window.cerrarModalRecibo = function() {
  document.getElementById('receipt-modal').style.display = 'none';
};

document.addEventListener("keypress",function(event){const node=event.target.closest?.("[data-pg-keypress=\"tarjeta-1\"]");if(!node)return;const result=(function(event){evaluarEnterAcceso(event)}).call(node,event);if(result===false){event.preventDefault();event.stopPropagation();}},true);
document.addEventListener("click",function(event){const node=event.target.closest?.("[data-pg-click=\"tarjeta-2\"]");if(!node)return;const result=(function(event){verMisSellosYEntrar()}).call(node,event);if(result===false){event.preventDefault();event.stopPropagation();}},true);
document.addEventListener("click",function(event){const node=event.target.closest?.("[data-pg-click=\"tarjeta-3\"]");if(!node)return;const result=(function(event){entrarComoInvitado()}).call(node,event);if(result===false){event.preventDefault();event.stopPropagation();}},true);
document.addEventListener("change",function(event){const node=event.target.closest?.("[data-pg-change=\"tarjeta-4\"]");if(!node)return;const result=(function(event){calcularTotales()}).call(node,event);if(result===false){event.preventDefault();event.stopPropagation();}},true);
document.addEventListener("click",function(event){const node=event.target.closest?.("[data-pg-click=\"tarjeta-5\"]");if(!node)return;const result=(function(event){procesarPagoWhatsApp()}).call(node,event);if(result===false){event.preventDefault();event.stopPropagation();}},true);
document.addEventListener("click",function(event){const node=event.target.closest?.("[data-pg-click=\"tarjeta-6\"]");if(!node)return;const result=(function(event){generarEImprimirRecibo()}).call(node,event);if(result===false){event.preventDefault();event.stopPropagation();}},true);
document.addEventListener("click",function(event){const node=event.target.closest?.("[data-pg-click=\"tarjeta-7\"]");if(!node)return;const result=(function(event){cerrarModalRecibo()}).call(node,event);if(result===false){event.preventDefault();event.stopPropagation();}},true);
document.addEventListener("click",function(event){const node=event.target.closest?.("[data-pg-click=\"tarjeta-8\"]");if(!node)return;const result=(function(event){window.print()}).call(node,event);if(result===false){event.preventDefault();event.stopPropagation();}},true);
document.addEventListener("error",function(event){const node=event.target.closest?.("[data-pg-error=\"tarjeta-9\"]");if(!node)return;const result=(function(event){this.style.display='none'; this.nextElementSibling.style.display='flex';}).call(node,event);if(result===false){event.preventDefault();event.stopPropagation();}},true);
document.addEventListener("click",function(event){const node=event.target.closest?.("[data-pg-click=\"tarjeta-10\"]");if(!node)return;const result=(function(event){agregarAlCarrito(this.getAttribute("data-pg-value-0"))}).call(node,event);if(result===false){event.preventDefault();event.stopPropagation();}},true);
document.addEventListener("click",function(event){const node=event.target.closest?.("[data-pg-click=\"tarjeta-11\"]");if(!node)return;const result=(function(event){quitarDelCarrito(this.getAttribute("data-pg-value-0"))}).call(node,event);if(result===false){event.preventDefault();event.stopPropagation();}},true);
