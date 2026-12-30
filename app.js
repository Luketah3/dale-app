// ============================================
// DALE+ PWA - Lógica completa de la aplicación
// Usuarios, comercios, mapa, notificaciones push,
// planes de pago, sincronización con Firebase
// ============================================

const app = {
  // ── Estado ──
  usuario: null,           // { id, nombre, apellido, email, rol: 'cliente'|'negocio' }
  modoOscuro: false,
  rolSeleccionado: 'cliente',
  mapa: null,
  marcadores: {},
  comercioSeleccionado: null,
  planSeleccionado: null,
  metodoPago: 'tarjeta',

  // ── Claves de storage ──
  STORAGE: {
    usuarios: 'dale_usuarios',
    comercios: 'dale_comercios',
    promociones: 'dale_promociones',
    seguidos: 'dale_seguidos',
    notificaciones: 'dale_notificaciones',
    planesPago: 'dale_planes_pago',
    usuarioActual: 'dale_usuario_actual',
    suscripcionPush: 'dale_suscripcion_push'
  },

  // ── Datos de comercios y promos (semilla desde GitHub) ──
  COMERCIOS_SEED: [
    { id: 1, nombre: 'Almacén Don Juan', rubro: 'Almacenes', direccion: 'Av. Libertad 450, Merlo', lat: -34.65, lng: -58.72, imagen: 'https://raw.githubusercontent.com/Simonchuelo/DALE-/main/comercios/comercio-1.jpg', activo: true },
    { id: 2, nombre: 'Verdulería La Fresca', rubro: 'Verdulerías', direccion: 'Rivadavia 1200, Merlo', lat: -34.66, lng: -58.73, imagen: 'https://raw.githubusercontent.com/Simonchuelo/DALE-/main/comercios/comercio-2.jpg', activo: true },
    { id: 3, nombre: 'Panadería El Trigo', rubro: 'Panaderías', direccion: 'San Martín 300, Merlo', lat: -34.64, lng: -58.71, imagen: 'https://raw.githubusercontent.com/Simonchuelo/DALE-/main/comercios/comercio-3.jpg', activo: true },
    { id: 4, nombre: 'Carnicería El Gaucho', rubro: 'Carnicerías', direccion: 'Belgrano 321, Merlo', lat: -34.67, lng: -58.74, imagen: 'https://raw.githubusercontent.com/Simonchuelo/DALE-/main/comercios/comercio-4.jpg', activo: true },
    { id: 5, nombre: 'Kiosco La Esquina', rubro: 'Kioscos', direccion: 'Mitre 890, Merlo', lat: -34.655, lng: -58.725, imagen: 'https://raw.githubusercontent.com/Simonchuelo/DALE-/main/comercios/comercio-5.jpg', activo: true },
    { id: 6, nombre: 'Ferretería El Clavo', rubro: 'Ferreterías', direccion: 'San José 150, Merlo', lat: -34.645, lng: -58.735, imagen: 'https://raw.githubusercontent.com/Simonchuelo/DALE-/main/comercios/comercio-6.jpg', activo: true }
  ],

  PROMOS_SEED: [
    { comercioId: 1, titulo: '20% OFF en azúcar 1kg', descuento: '20% OFF', vigente: true, imagen: 'https://raw.githubusercontent.com/Simonchuelo/DALE-/main/comercios/comercio-1.jpg' },
    { comercioId: 2, titulo: '2x1 en tomates', descuento: '2x1', vigente: true, imagen: 'https://raw.githubusercontent.com/Simonchuelo/DALE-/main/comercios/comercio-2.jpg' },
    { comercioId: 3, titulo: 'Pan de campo 2x1', descuento: '2x1', vigente: true, imagen: 'https://raw.githubusercontent.com/Simonchuelo/DALE-/main/comercios/comercio-3.jpg' },
    { comercioId: 4, titulo: '15% OFF en carne picada', descuento: '15% OFF', vigente: true, imagen: 'https://raw.githubusercontent.com/Simonchuelo/DALE-/main/comercios/comercio-4.jpg' },
    { comercioId: 5, titulo: 'Helados 2 por $900', descuento: '2 por $900', vigente: true, imagen: 'https://raw.githubusercontent.com/Simonchuelo/DALE-/main/comercios/comercio-5.jpg' },
    { comercioId: 6, titulo: '20% OFF en tornillería', descuento: '20% OFF', vigente: true, imagen: 'https://raw.githubusercontent.com/Simonchuelo/DALE-/main/comercios/comercio-6.jpg' }
  ],

  PLANES: [
    { id: 'barrio', nombre: 'DALE+ Barrio', precio: 2990, moneda: 'ARS', descripcion: 'Para comercios independientes que quieren destacar y vender más en su zona.', features: ['Perfil comercial completo', 'Ofertas destacadas en el inicio', 'Hasta 3 imágenes por oferta', 'Estadísticas mejoradas', 'Cupones descargables', 'Soporte por WhatsApp prioritario'] },
    { id: 'local', nombre: 'DALE+ Local', precio: 5990, moneda: 'ARS', descripcion: 'Para comercios que quieren aparecer primero y atraer más clientes de la zona.', features: ['Todo del plan Barrio', 'Publicaciones patrocinadas', 'Cupones ilimitados', 'Estadísticas avanzadas', 'Publicar en múltiples categorías', 'Ícono más grande en el mapa'] },
    { id: 'premium', nombre: 'DALE+ Premium', precio: 9990, moneda: 'ARS', descripcion: 'Para comercios con varias sucursales o que buscan máxima visibilidad exclusiva.', features: ['Todo del plan Local', 'Hasta 5 sucursales en una cuenta', 'Panel de administración centralizado', 'Banner publicitario en la app', 'Informe mensual personalizado', 'Gerente de cuenta dedicado'] }
  ],

  // ── Inicialización ──
  init() {
    this.cargarEstado();
    this.aplicarTema();
    this.verificarSesion();
    this.inicializarEventos();
    this.nav('home');
    this.verificarNotificaciones();
  },

  cargarEstado() {
    const guardado = localStorage.getItem(this.STORAGE.usuarioActual);
    if (guardado) this.usuario = JSON.parse(guardado);

    // Inicializar datos semilla si no existen
    if (!localStorage.getItem(this.STORAGE.comercios)) {
      localStorage.setItem(this.STORAGE.comercios, JSON.stringify(this.COMERCIOS_SEED));
    }
    if (!localStorage.getItem(this.STORAGE.promociones)) {
      localStorage.setItem(this.STORAGE.promociones, JSON.stringify(this.PROMOS_SEED));
    }
    if (!localStorage.getItem(this.STORAGE.seguidos)) {
      localStorage.setItem(this.STORAGE.seguidos, JSON.stringify([]));
    }
    if (!localStorage.getItem(this.STORAGE.notificaciones)) {
      localStorage.setItem(this.STORAGE.notificaciones, JSON.stringify([]));
    }
    if (!localStorage.getItem(this.STORAGE.planesPago)) {
      localStorage.setItem(this.STORAGE.planesPago, JSON.stringify([]));
    }
  },

  guardarEstado() {
    if (this.usuario) localStorage.setItem(this.STORAGE.usuarioActual, JSON.stringify(this.usuario));
  },

  // ── Navegación ──
  nav(vista) {
    document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
    const el = document.getElementById(`view-${vista}`);
    if (el) el.classList.add('active');

    // Actualizar nav inferior
    document.querySelectorAll('.bottom-nav .nav-item').forEach(item => item.classList.remove('active'));

    // Ocultar hero en vistas internas
    const hero = document.getElementById('hero');
    if (vista === 'home' || vista === 'mapa') {
      hero.style.display = 'block';
    } else {
      hero.style.display = 'none';
    }

    // Lógica por vista
    switch (vista) {
      case 'home':
      case 'mapa':
        document.querySelector('.bottom-nav .nav-item:nth-child(1)').classList.add('active');
        this.inicializarMapa();
        this.renderComercios();
        break;
      case 'seguidos':
        document.querySelector('.bottom-nav .nav-item:nth-child(3)').classList.add('active');
        this.renderSeguidos();
        break;
      case 'promos':
        document.querySelector('.bottom-nav .nav-item:nth-child(1)').classList.add('active');
        this.renderPromos();
        break;
      case 'notificaciones':
        document.querySelector('.bottom-nav .nav-item:nth-child(4)').classList.add('active');
        this.renderNotificaciones();
        break;
      case 'perfil':
        document.querySelector('.bottom-nav .nav-item:nth-child(5)').classList.add('active');
        this.renderPerfil();
        break;
      case 'planes':
        document.querySelector('.bottom-nav .nav-item:nth-child(1)').classList.add('active');
        this.renderPlanes();
        break;
      case 'contacto':
        document.querySelector('.bottom-nav .nav-item:nth-child(1)').classList.add('active');
        break;
    }

    // Cerrar menú si está abierto en móvil
  },

  // ── Tema ──
  aplicarTema() {
    if (this.modoOscuro) {
      document.body.classList.add('dark-mode');
      document.getElementById('btnTema').textContent = '☀️';
    } else {
      document.body.classList.remove('dark-mode');
      document.getElementById('btnTema').textContent = '🌙';
    }
  },

  toggleTema() {
    this.modoOscuro = !this.modoOscuro;
    this.aplicarTema();
  },

  // ── Autenticación ──
  verificarSesion() {
    const btnUsuario = document.getElementById('btnUsuario');
    if (this.usuario) {
      btnUsuario.textContent = this.usuario.rol === 'negocio' ? '🏪' : '👤';
      btnUsuario.onclick = () => this.nav('perfil');
    } else {
      btnUsuario.textContent = '👤 Iniciar sesión';
      btnUsuario.onclick = () => this.abrirAuth();
    }
    this.actualizarBadgeNotif();
  },

  abrirAuth() {
    this.nav('auth');
    document.getElementById('formLogin').style.display = 'block';
    document.getElementById('formRegistro').style.display = 'none';
    document.getElementById('msgAuth').textContent = '';
    this.setRol('cliente');
  },

  setRol(rol) {
    this.rolSeleccionado = rol;
    document.getElementById('rolCliente').classList.toggle('active', rol === 'cliente');
    document.getElementById('rolNegocio').classList.toggle('active', rol === 'negocio');
    document.getElementById('grupoNegocio').style.display = rol === 'negocio' ? 'block' : 'none';
  },

  mostrarLogin() {
    document.getElementById('formLogin').style.display = 'block';
    document.getElementById('formRegistro').style.display = 'none';
    document.getElementById('msgAuth').textContent = '';
  },

  mostrarRegistro() {
    document.getElementById('formLogin').style.display = 'none';
    document.getElementById('formRegistro').style.display = 'block';
    document.getElementById('msgAuth').textContent = '';
  },

  async login() {
    const email = document.getElementById('loginEmail').value.trim();
    const pass = document.getElementById('loginPass').value;
    const msg = document.getElementById('msgAuth');

    if (!email || !pass) {
      msg.textContent = 'Completá email y contraseña';
      msg.style.color = 'var(--rojo)';
      return;
    }

    try {
      if (window.__FIREBASE_CONFIG__ && window.__FIREBASE_CONFIG__.apiKey !== 'TU_API_KEY_DE_FIREBASE') {
        await firebase.auth().signInWithEmailAndPassword(email, pass);
        const user = firebase.auth().currentUser;
        this.usuario = {
          id: user.uid,
          nombre: user.displayName || 'Usuario',
          apellido: '',
          email: user.email,
          rol: 'cliente'
        };
      } else {
        // Modo localStorage
        const usuarios = JSON.parse(localStorage.getItem(this.STORAGE.usuarios) || '[]');
        const u = usuarios.find(x => x.email === email && x.pass === pass);
        if (!u) {
          msg.textContent = 'Credenciales incorrectas';
          msg.style.color = 'var(--rojo)';
          return;
        }
        this.usuario = u;
      }
      this.guardarEstado();
      this.verificarSesion();
      this.nav('home');
      this.mostrarToast(`Bienvenido/a, ${this.usuario.nombre}`);
    } catch (e) {
      msg.textContent = e.message || 'Error al iniciar sesión';
      msg.style.color = 'var(--rojo)';
    }
  },

  async registrar() {
    const nombre = document.getElementById('regNombre').value.trim();
    const apellido = document.getElementById('regApellido').value.trim();
    const email = document.getElementById('regEmail').value.trim();
    const pass = document.getElementById('regPass').value;
    const nombreNegocio = document.getElementById('regNegocio').value.trim();
    const msg = document.getElementById('msgAuth');

    if (!nombre || !email || !pass) {
      msg.textContent = 'Completá nombre, email y contraseña';
      msg.style.color = 'var(--rojo)';
      return;
    }

    try {
      if (window.__FIREBASE_CONFIG__ && window.__FIREBASE_CONFIG__.apiKey !== 'TU_API_KEY_DE_FIREBASE') {
        const cred = await firebase.auth().createUserWithEmailAndPassword(email, pass);
        await cred.user.updateProfile({ displayName: nombre });
        this.usuario = {
          id: cred.user.uid,
          nombre,
          apellido,
          email,
          rol: this.rolSeleccionado
        };
      } else {
        const usuarios = JSON.parse(localStorage.getItem(this.STORAGE.usuarios) || '[]');
        if (usuarios.find(x => x.email === email)) {
          msg.textContent = 'El email ya está registrado';
          msg.style.color = 'var(--rojo)';
          return;
        }
        const nuevo = {
          id: Date.now().toString(),
          nombre,
          apellido,
          email,
          pass,
          rol: this.rolSeleccionado
        };
        usuarios.push(nuevo);
        localStorage.setItem(this.STORAGE.usuarios, JSON.stringify(usuarios));
        this.usuario = nuevo;

        // Si es negocio, crear comercio vacío
        if (this.rolSeleccionado === 'negocio') {
          const comercios = JSON.parse(localStorage.getItem(this.STORAGE.comercios) || '[]');
          comercios.push({
            id: 'neg_' + Date.now(),
            nombre: nombreNegocio || 'Mi nuevo local',
            rubro: '',
            direccion: '',
            lat: -34.65,
            lng: -58.72,
            imagen: 'https://raw.githubusercontent.com/Simonchuelo/DALE-/main/assets/logo-dale.png',
            activo: false,
            duenoId: this.usuario.id
          });
          localStorage.setItem(this.STORAGE.comercios, JSON.stringify(comercios));
        }
      }
      this.guardarEstado();
      this.verificarSesion();
      this.nav('home');
      this.mostrarToast('Cuenta creada correctamente');
    } catch (e) {
      msg.textContent = e.message || 'Error al registrar';
      msg.style.color = 'var(--rojo)';
    }
  },

  logout() {
    if (window.__FIREBASE_CONFIG__ && window.__FIREBASE_CONFIG__.apiKey !== 'TU_API_KEY_DE_FIREBASE') {
      firebase.auth().signOut();
    }
    this.usuario = null;
    localStorage.removeItem(this.STORAGE.usuarioActual);
    this.verificarSesion();
    this.nav('home');
    this.mostrarToast('Sesión cerrada');
  },

  // ── Comercios ──
  renderComercios() {
    const grid = document.getElementById('gridComercios');
    const comercios = JSON.parse(localStorage.getItem(this.STORAGE.comercios) || '[]');
    const promos = JSON.parse(localStorage.getItem(this.STORAGE.promociones) || '[]');
    const seguidos = JSON.parse(localStorage.getItem(this.STORAGE.seguidos) || '[]');

    const activos = comercios.filter(c => c.activo !== false);

    grid.innerHTML = activos.map(c => {
      const promosC = promos.filter(p => p.comercioId === c.id && p.vigente);
      const esSeguido = seguidos.includes(c.id);

      return `
        <div class="comercio-card" onclick="app.abrirDetalleComercio(${c.id})">
          <img src="${c.imagen || 'https://raw.githubusercontent.com/Simonchuelo/DALE-/main/assets/logo-dale.png'}" class="comercio-img" alt="${c.nombre}" onerror="this.src='https://raw.githubusercontent.com/Simonchuelo/DALE-/main/assets/logo-dale.png'">
          <div class="comercio-card-content">
            <div class="comercio-rubro">${c.rubro}</div>
            <div class="comercio-nombre">${c.nombre}</div>
            <div class="comercio-direccion">📍 ${c.direccion}</div>
            ${promosC.length ? `<div class="comercio-promos">${promosC.map(p => `<span class="promo-badge">${p.titulo} - ${p.descuento}</span>`).join('')}</div>` : ''}
          </div>
          <div class="acciones-comercio">
            <button class="btn-outline" style="flex:1;" onclick="event.stopPropagation(); app.toggleSeguir(${c.id})">${esSeguido ? '⭐ Seguido' : '☆ Seguir'}</button>
            <button class="btn-lima" style="flex:1;" onclick="event.stopPropagation(); app.verPromocionesComercio(${c.id})">Ver ofertas</button>
          </div>
        </div>
      `;
    }).join('');
  },

  renderSeguidos() {
    const grid = document.getElementById('gridSeguidos');
    const vacio = document.getElementById('vacioSeguidos');
    const seguidos = JSON.parse(localStorage.getItem(this.STORAGE.seguidos) || '[]');
    const comercios = JSON.parse(localStorage.getItem(this.STORAGE.comercios) || '[]');
    const mios = comercios.filter(c => seguidos.includes(c.id) && c.activo !== false);

    if (mios.length === 0) {
      grid.innerHTML = '';
      vacio.style.display = 'block';
      return;
    }
    vacio.style.display = 'none';
    grid.innerHTML = mios.map(c => `
      <div class="comercio-card" onclick="app.abrirDetalleComercio(${c.id})">
        <img src="${c.imagen || 'https://raw.githubusercontent.com/Simonchuelo/DALE-/main/assets/logo-dale.png'}" class="comercio-img" alt="${c.nombre}" onerror="this.src='https://raw.githubusercontent.com/Simonchuelo/DALE-/main/assets/logo-dale.png'">
        <div class="comercio-card-content">
          <div class="comercio-rubro">${c.rubro}</div>
          <div class="comercio-nombre">${c.nombre}</div>
          <div class="comercio-direccion">📍 ${c.direccion}</div>
        </div>
        <div class="acciones-comercio">
          <button class="btn-outline" style="flex:1; color:var(--rojo);" onclick="event.stopPropagation(); app.toggleSeguir(${c.id})">⭐ Dejar de seguir</button>
        </div>
      </div>
    `).join('');
  },

  renderPromos() {
    const grid = document.getElementById('gridPromos');
    const promos = JSON.parse(localStorage.getItem(this.STORAGE.promociones) || '[]');
    const comercios = JSON.parse(localStorage.getItem(this.STORAGE.comercios) || '[]');

    const vigentes = promos.filter(p => p.vigente);

    grid.innerHTML = vigentes.map(p => {
      const c = comercios.find(x => x.id === p.comercioId);
      return `
        <div class="promo-card">
          <div class="promo-descuento">${p.descuento}</div>
          <div class="promo-titulo">${p.titulo}</div>
          ${c ? `<div class="promo-comercio">${c.nombre} · ${c.rubro}</div>` : ''}
        </div>
      `;
    }).join('');
  },

  toggleSeguir(comercioId) {
    if (!this.usuario) {
      this.mostrarToast('Iniciá sesión para seguir comercios');
      this.abrirAuth();
      return;
    }
    let seguidos = JSON.parse(localStorage.getItem(this.STORAGE.seguidos) || '[]');
    const idx = seguidos.indexOf(comercioId);
    if (idx === -1) {
      seguidos.push(comercioId);
      this.mostrarToast('¡Ahora seguís este comercio!');
      this.generarNotificacion(`¡Seguís un comercio!`, 'Recibirás sus novedades y ofertas.');
    } else {
      seguidos.splice(idx, 1);
      this.mostrarToast('Dejaste de seguir este comercio');
    }
    localStorage.setItem(this.STORAGE.seguidos, JSON.stringify(seguidos));
    this.renderComercios();
    this.renderSeguidos();
    this.actualizarBadgeNotif();
  },

  abrirDetalleComercio(id) {
    const comercios = JSON.parse(localStorage.getItem(this.STORAGE.comercios) || '[]');
    const c = comercios.find(x => x.id == id);
    if (!c) return;
    this.comercioSeleccionado = c;

    const contenido = `
      <div style="text-align:center; margin-bottom:16px;">
        <img src="${c.imagen || 'https://raw.githubusercontent.com/Simonchuelo/DALE-/main/assets/logo-dale.png'}" style="width:100px; height:100px; border-radius:50%; object-fit:cover; margin-bottom:12px;" onerror="this.src='https://raw.githubusercontent.com/Simonchuelo/DALE-/main/assets/logo-dale.png'">
        <div style="font-weight:700; font-size:1.25rem; color:var(--oscuro);">${c.nombre}</div>
        <div style="color:var(--gris-sec); font-size:0.9rem;">${c.rubro}</div>
      </div>
      <div class="form-group">
        <label>Dirección</label>
        <div style="color:var(--oscuro);">${c.direccion}</div>
      </div>
      <div class="form-group">
        <label>Ofertas vigentes</label>
        <div id="ofertasDetalle"></div>
      </div>
      <div style="display:flex; gap:8px; margin-top:20px;">
        <button class="btn-lima" style="flex:1;" onclick="app.navegarHaciaComercio(${c.id})">🧭 Navegar hacia el local</button>
        <button class="btn-outline" style="flex:1;" onclick="app.cerrarModal()">Cerrar</button>
      </div>
    `;
    document.getElementById('modalContenido').innerHTML = contenido;
    document.getElementById('modalOverlay').classList.add('activo');
    this.renderOfertasDetalle(c.id);
  },

  renderOfertasDetalle(comercioId) {
    const promos = JSON.parse(localStorage.getItem(this.STORAGE.promociones) || '[]');
    const mías = promos.filter(p => p.comercioId == comercioId && p.vigente);
    const cont = document.getElementById('ofertasDetalle');
    if (mías.length === 0) {
      cont.innerHTML = '<div style="color:var(--gris-sec); font-size:0.9rem;">Sin ofertas vigentes</div>';
    } else {
      cont.innerHTML = mías.map(p => `<div style="background:var(--lima); color:var(--oscuro); padding:6px 10px; border-radius:8px; font-size:0.85rem; margin-bottom:6px; display:inline-block;">${p.titulo} - ${p.descuento}</div>`).join('');
    }
  },

  cerrarModal() {
    document.getElementById('modalOverlay').classList.remove('activo');
  },

  verPromocionesComercio(id) {
    this.cerrarModal();
    this.nav('promos');
  },

  navegarHaciaComercio(id) {
    const c = this.comercioSeleccionado;
    if (!c) return;
    const url = `https://www.google.com/maps/dir/?api=1&destination=${c.lat},${c.lng}&destination-name=${encodeURIComponent(c.nombre)}`;
    window.open(url, '_blank');
    this.cerrarModal();
  },

  // ── Mapa ──
  inicializarMapa() {
    if (this.mapa) return; // Ya inicializado

    this.mapa = L.map('mapa').setView([-34.65, -58.72], 14);

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '© OpenStreetMap contributors'
    }).addTo(this.mapa);

    this.renderMarcadores();
  },

  renderMarcadores() {
    if (!this.mapa) return;
    // Limpiar marcadores existentes
    Object.values(this.marcadores).forEach(m => this.mapa.removeLayer(m));
    this.marcadores = {};

    const comercios = JSON.parse(localStorage.getItem(this.STORAGE.comercios) || '[]');
    comercios.forEach(c => {
      if (c.activo === false) return;
      const marker = L.marker([c.lat, c.lng]).addTo(this.mapa);
      marker.bindPopup(`
        <b>${c.nombre}</b><br>
        ${c.rubro}<br>
        ${c.direccion}
      `);
      this.marcadores[c.id] = marker;
    });
  },

  // ── Notificaciones ──
  async solicitarNotificaciones() {
    if (!('Notification' in window)) {
      this.mostrarToast('Tu navegador no soporta notificaciones');
      return;
    }

    const permiso = await Notification.requestPermission();
    if (permiso === 'granted') {
      this.mostrarToast('Notificaciones activadas');
      document.getElementById('btnPermitirNotif').style.display = 'none';
      await this.suscribirPush();
      this.generarNotificacion('¡Notificaciones activadas!', 'Ahora recibirás descuentos y novedades de tu zona.');
    } else {
      this.mostrarToast('Permiso denegado');
    }
  },

  async suscribirPush() {
    if (!('serviceWorker' in navigator) || !('PushManager' in window)) return;

    try {
      const registro = await navigator.serviceWorker.ready;
      const suscripcion = await registro.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: this.urlBase64ToUint8Array('BM8x0iL8yG8z9s0A1b2c3d4e5f6g7h8i9j0k1l2m3n4o5p6q7r8s9t0u1v2w3x4y5z')
      });
      localStorage.setItem(this.STORAGE.suscripcionPush, JSON.stringify(suscripcion));
      this.mostrarToast('Suscripto a notificaciones push');
    } catch (e) {
      console.error('Error suscribiendo push:', e);
    }
  },

  urlBase64ToUint8Array(base64String) {
    const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
    const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
    const rawData = atob(base64);
    return Uint8Array.from([...rawData].map(c => c.charCodeAt(0)));
  },

  generarNotificacion(titulo, cuerpo) {
    // Notificación nativa del navegador
    if (Notification.permission === 'granted') {
      new Notification(titulo, {
        body: cuerpo,
        icon: 'https://raw.githubusercontent.com/Simonchuelo/DALE-/main/assets/logo-dale.png',
        badge: 'https://raw.githubusercontent.com/Simonchuelo/DALE-/main/assets/logo-dale.png',
        vibrate: [100, 50, 100]
      });
    }

    // Guardar en lista local
    const notifs = JSON.parse(localStorage.getItem(this.STORAGE.notificaciones) || '[]');
    notifs.unshift({
      id: Date.now(),
      titulo,
      cuerpo,
      fecha: new Date().toLocaleString('es-AR'),
      leida: false
    });
    localStorage.setItem(this.STORAGE.notificaciones, JSON.stringify(notifs));
    this.actualizarBadgeNotif();
  },

  verificarNotificaciones() {
    const btn = document.getElementById('btnPermitirNotif');
    if (Notification.permission === 'granted') {
      btn.style.display = 'none';
    }
    this.actualizarBadgeNotif();
  },

  actualizarBadgeNotif() {
    const notifs = JSON.parse(localStorage.getItem(this.STORAGE.notificaciones) || '[]');
    const noLeidas = notifs.filter(n => !n.leida).length;
    const badge = document.getElementById('badgeNotif');
    if (badge) {
      badge.textContent = noLeidas;
      badge.style.display = noLeidas > 0 ? 'flex' : 'none';
    }
  },

  renderNotificaciones() {
    const lista = document.getElementById('listaNotificaciones');
    const notifs = JSON.parse(localStorage.getItem(this.STORAGE.notificaciones) || '[]');

    if (notifs.length === 0) {
      lista.innerHTML = '<div class="vacio">📭 No hay notificaciones todavía.</div>';
    } else {
      lista.innerHTML = notifs.map(n => `
        <div class="notificacion ${n.leida ? 'leida' : ''}">
          <div class="titulo">${n.titulo}</div>
          <div class="cuerpo">${n.cuerpo}</div>
          <div class="hora">${n.fecha}</div>
        </div>
      `).join('');
    }
    this.actualizarBadgeNotif();
  },

  // ── Perfil ──
  renderPerfil() {
    const cont = document.getElementById('contenidoPerfil');
    if (!this.usuario) {
      cont.innerHTML = '<p style="text-align:center; color:var(--gris-sec);">Iniciá sesión para ver tu perfil.</p>';
      return;
    }

    let html = `
      <div class="perfil-header">
        <div class="avatar">👤</div>
        <div class="perfil-nombre">${this.usuario.nombre} ${this.usuario.apellido}</div>
        <div class="perfil-sub">${this.usuario.email}</div>
        <div class="perfil-sub">${this.usuario.rol === 'negocio' ? 'Dueño de comercio' : 'Vecino / Cliente'}</div>
      </div>
    `;

    if (this.usuario.rol === 'negocio') {
      const comercios = JSON.parse(localStorage.getItem(this.STORAGE.comercios) || '[]');
      const miNegocio = comercios.find(c => c.duenoId === this.usuario.id);

      html += `
        <div class="bloque-horarios">
          <div class="subtitulo">🏪 Mi negocio</div>
          <div class="form-group"><label>Nombre del local</label><input id="negNombre" value="${miNegocio ? miNegocio.nombre : ''}"></div>
          <div class="form-group"><label>Rubro</label><input id="negRubro" value="${miNegocio ? miNegocio.rubro : ''}"></div>
          <div class="form-group"><label>Dirección</label><input id="negDireccion" value="${miNegocio ? miNegocio.direccion : ''}"></div>
          <button class="btn-lima" style="width:100%; margin-top:16px;" onclick="app.guardarNegocio(${miNegocio ? miNegocio.id : 'nuevo'})">Guardar cambios</button>
          ${miNegocio ? `<button class="btn-outline" style="width:100%; margin-top:8px;" onclick="app.verPlanesNegocio()">Gestionar plan de pagos</button>` : ''}
        </div>
      `;
    }

    html += `<button class="btn-outline" style="width:100%; margin-top:24px;" onclick="app.logout()">Cerrar sesión</button>`;
    cont.innerHTML = html;
  },

  guardarNegocio(id) {
    const nombre = document.getElementById('negNombre').value.trim();
    const rubro = document.getElementById('negRubro').value.trim();
    const direccion = document.getElementById('negDireccion').value.trim();
    if (!nombre || !rubro || !direccion) {
      this.mostrarToast('Completá todos los campos');
      return;
    }

    let comercios = JSON.parse(localStorage.getItem(this.STORAGE.comercios) || '[]');
    if (id === 'nuevo') {
      const nuevoId = 'neg_' + Date.now();
      comercios.push({
        id: nuevoId,
        nombre,
        rubro,
        direccion,
        lat: -34.65,
        lng: -58.72,
        imagen: 'https://raw.githubusercontent.com/Simonchuelo/DALE-/main/assets/logo-dale.png',
        activo: true,
        duenoId: this.usuario.id
      });
    } else {
      const idx = comercios.findIndex(c => c.id == id);
      if (idx !== -1) {
        comercios[idx].nombre = nombre;
        comercios[idx].rubro = rubro;
        comercios[idx].direccion = direccion;
        comercios[idx].activo = true;
      }
    }
    localStorage.setItem(this.STORAGE.comercios, JSON.stringify(comercios));
    this.renderComercios();
    this.renderMarcadores();
    this.mostrarToast('Negocio guardado');
  },

  verPlanesNegocio() {
    this.nav('planes');
  },

  // ── Planes y pagos ──
  renderPlanes() {
    const grid = document.getElementById('gridPlanes');
    grid.innerHTML = this.PLANES.map(p => `
      <div class="plan-card ${p.id === 'premium' ? 'featured' : ''}">
        <div class="plan-badge">Plan ${p.id.charAt(0).toUpperCase() + p.id.slice(1)}</div>
        <div class="plan-nombre">${p.nombre}</div>
        <div class="plan-precio">$${p.precio}<span>/mes</span></div>
        <div class="plan-desc">${p.descripcion}</div>
        <ul class="plan-features">
          ${p.features.map(f => `<li><span class="check">✓</span>${f}</li>`).join('')}
        </ul>
        <button class="btn-lima" style="width:100%;" onclick="app.seleccionarPlan('${p.id}')">Elegir ${p.nombre.split(' ')[1]}</button>
      </div>
    `).join('');
  },

  seleccionarPlan(planId) {
    const plan = this.PLANES.find(p => p.id === planId);
    if (!plan) return;
    this.planSeleccionado = plan;

    document.getElementById('pagoPlanNombre').textContent = plan.nombre;
    document.getElementById('pagoMonto').textContent = `$${plan.precio}`;
    document.getElementById('pagoTotal').textContent = `$${plan.precio}`;
    const venc = new Date();
    venc.setMonth(venc.getMonth() + 1);
    document.getElementById('pagoVencimiento').textContent = venc.toLocaleDateString('es-AR');

    this.nav('pago');
  },

  seleccionarMetodo(metodo) {
    this.metodoPago = metodo;
    document.querySelectorAll('.metodo-btn').forEach(b => b.classList.remove('activo'));
    event.currentTarget.classList.add('activo');
  },

  async procesarPago() {
    if (!this.usuario) {
      this.mostrarToast('Iniciá sesión para pagar');
      this.abrirAuth();
      return;
    }
    if (!this.planSeleccionado) {
      this.mostrarToast('Seleccioná un plan');
      return;
    }

    const pago = {
      id: Date.now().toString(),
      usuarioId: this.usuario.id,
      planId: this.planSeleccionado.id,
      planNombre: this.planSeleccionado.nombre,
      monto: this.planSeleccionado.precio,
      moneda: this.planSeleccionado.moneda,
      metodo: this.metodoPago,
      estado: 'aprobado', // Simulado: en producción se valida con pasarela real
      fecha: new Date().toISOString(),
      vencimiento: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString()
    };

    // Guardar en storage local
    const pagos = JSON.parse(localStorage.getItem(this.STORAGE.planesPago) || '[]');
    pagos.push(pago);
    localStorage.setItem(this.STORAGE.planesPago, JSON.stringify(pagos));

    // Si hay Firebase, sincronizar
    if (window.__FIREBASE_CONFIG__ && window.__FIREBASE_CONFIG__.apiKey !== 'TU_API_KEY_DE_FIREBASE') {
      try {
        await firebase.firestore().collection('pagos').add(pago);
      } catch (e) {
        console.error('Error guardando en Firestore:', e);
      }
    }

    this.mostrarToast(`Pago de $${this.planSeleccionado.precio} aprobado. Plan ${this.planSeleccionado.nombre} activado.`);
    this.nav('home');
  },

  enviarContacto() {
    const nombre = document.getElementById('ct-nombre').value.trim();
    const email = document.getElementById('ct-email').value.trim();
    if (!nombre || !email) {
      this.mostrarToast('Completá nombre y email');
      return;
    }
    this.mostrarToast('Mensaje enviado. Te responderemos a la brevedad.');
    document.getElementById('ct-nombre').value = '';
    document.getElementById('ct-email').value = '';
    document.getElementById('ct-comercio').value = '';
    document.getElementById('ct-mensaje').value = '';
  },

  // ── Utilidades ──
  mostrarToast(texto) {
    const t = document.getElementById('toast');
    t.textContent = texto;
    t.classList.add('show');
    setTimeout(() => t.classList.remove('show'), 2500);
  },

  inicializarEventos() {
    // Cerrar modal al hacer clic fuera
    document.getElementById('modalOverlay').addEventListener('click', (e) => {
      if (e.target === document.getElementById('modalOverlay')) this.cerrarModal();
    });
  }
};

// Iniciar aplicación
app.init();
