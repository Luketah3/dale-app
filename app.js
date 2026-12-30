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
  vistaActual: null,
  _toastTimer: null,
  _mapaPendiente: false,
  _els: {},
  _cache: {
    comercios: null,
    promociones: null,
    seguidos: null,
    notificaciones: null,
    planesPago: null,
    usuarios: null
  },
  _dirty: {
    comercios: true,
    seguidos: true,
    promos: true,
    notificaciones: true,
    marcadores: true,
    planes: true,
    perfil: true
  },
  LOGO_FALLBACK: 'https://raw.githubusercontent.com/Simonchuelo/DALE-/main/assets/logo-dale.png',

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
    this.cacheElements();
    this.cargarEstado();
    this.aplicarTema();
    this.verificarSesion();
    this.inicializarEventos();
    this.nav('home');
    this.verificarNotificaciones();
  },

  cacheElements() {
    this._els = {
      hero: document.getElementById('hero'),
      btnTema: document.getElementById('btnTema'),
      btnUsuario: document.getElementById('btnUsuario'),
      btnUsuarioLabel: document.getElementById('btnUsuarioLabel'),
      badgeNotif: document.getElementById('badgeNotif'),
      gridComercios: document.getElementById('gridComercios'),
      gridSeguidos: document.getElementById('gridSeguidos'),
      vacioSeguidos: document.getElementById('vacioSeguidos'),
      gridPromos: document.getElementById('gridPromos'),
      gridPlanes: document.getElementById('gridPlanes'),
      listaNotificaciones: document.getElementById('listaNotificaciones'),
      btnPermitirNotif: document.getElementById('btnPermitirNotif'),
      contenidoPerfil: document.getElementById('contenidoPerfil'),
      modalOverlay: document.getElementById('modalOverlay'),
      modalContenido: document.getElementById('modalContenido'),
      toast: document.getElementById('toast'),
      mapa: document.getElementById('mapa'),
      views: Array.from(document.querySelectorAll('.view')),
      navItems: Array.from(document.querySelectorAll('.bottom-nav .nav-item'))
    };
  },

  // ── Acceso cacheado a localStorage (O(1) en memoria) ──
  leerColeccion(clave, fallback = []) {
    if (this._cache[clave] !== null && this._cache[clave] !== undefined) {
      return this._cache[clave];
    }
    try {
      const raw = localStorage.getItem(this.STORAGE[clave]);
      const data = raw ? JSON.parse(raw) : fallback;
      this._cache[clave] = data;
      return data;
    } catch {
      this._cache[clave] = fallback;
      return fallback;
    }
  },

  guardarColeccion(clave, data) {
    this._cache[clave] = data;
    localStorage.setItem(this.STORAGE[clave], JSON.stringify(data));
  },

  cargarEstado() {
    const guardado = localStorage.getItem(this.STORAGE.usuarioActual);
    if (guardado) {
      try { this.usuario = JSON.parse(guardado); } catch { this.usuario = null; }
    }

    // Inicializar datos semilla y cargar en memoria una sola vez
    if (!localStorage.getItem(this.STORAGE.comercios)) {
      this.guardarColeccion('comercios', this.COMERCIOS_SEED.slice());
    } else {
      this.leerColeccion('comercios', []);
    }
    if (!localStorage.getItem(this.STORAGE.promociones)) {
      this.guardarColeccion('promociones', this.PROMOS_SEED.slice());
    } else {
      this.leerColeccion('promociones', []);
    }
    if (!localStorage.getItem(this.STORAGE.seguidos)) {
      this.guardarColeccion('seguidos', []);
    } else {
      this.leerColeccion('seguidos', []);
    }
    if (!localStorage.getItem(this.STORAGE.notificaciones)) {
      this.guardarColeccion('notificaciones', []);
    } else {
      this.leerColeccion('notificaciones', []);
    }
    if (!localStorage.getItem(this.STORAGE.planesPago)) {
      this.guardarColeccion('planesPago', []);
    } else {
      this.leerColeccion('planesPago', []);
    }
  },

  guardarEstado() {
    if (this.usuario) localStorage.setItem(this.STORAGE.usuarioActual, JSON.stringify(this.usuario));
  },

  // ── Navegación ──
  nav(vista) {
    const targetId = vista === 'mapa' ? 'home' : vista;
    this.vistaActual = vista;

    const views = this._els.views;
    for (let i = 0; i < views.length; i++) {
      views[i].classList.remove('active');
    }
    const el = document.getElementById(`view-${targetId}`);
    if (el) el.classList.add('active');

    // Actualizar nav inferior usando refs cacheadas
    const navItems = this._els.navItems;
    for (let i = 0; i < navItems.length; i++) {
      navItems[i].classList.remove('active');
    }

    // Ocultar hero en vistas internas
    if (this._els.hero) {
      this._els.hero.style.display = (vista === 'home' || vista === 'mapa') ? 'block' : 'none';
    }

    // Lógica por vista (solo re-renderiza si está dirty)
    switch (vista) {
      case 'home':
      case 'mapa':
        if (navItems[vista === 'mapa' ? 1 : 0]) {
          navItems[vista === 'mapa' ? 1 : 0].classList.add('active');
        }
        if (this._dirty.comercios) this.renderComercios();
        this.programarMapa();
        if (vista === 'mapa' && this._els.mapa) {
          this._els.mapa.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
        break;
      case 'seguidos':
        if (navItems[2]) navItems[2].classList.add('active');
        if (this._dirty.seguidos) this.renderSeguidos();
        break;
      case 'promos':
        if (navItems[0]) navItems[0].classList.add('active');
        if (this._dirty.promos) this.renderPromos();
        break;
      case 'notificaciones':
        if (navItems[3]) navItems[3].classList.add('active');
        if (this._dirty.notificaciones) this.renderNotificaciones();
        break;
      case 'perfil':
        if (navItems[4]) navItems[4].classList.add('active');
        if (this._dirty.perfil) this.renderPerfil();
        break;
      case 'planes':
        if (navItems[0]) navItems[0].classList.add('active');
        if (this._dirty.planes) this.renderPlanes();
        break;
      case 'contacto':
        if (navItems[0]) navItems[0].classList.add('active');
        break;
    }
  },

  // ── Tema ──
  aplicarTema() {
    document.body.classList.toggle('dark-mode', this.modoOscuro);
    if (this._els.btnTema) {
      this._els.btnTema.textContent = this.modoOscuro ? '☀️' : '🌙';
    }
  },

  toggleTema() {
    this.modoOscuro = !this.modoOscuro;
    this.aplicarTema();
  },

  // ── Autenticación ──
  verificarSesion() {
    const btnUsuario = this._els.btnUsuario;
    const label = this._els.btnUsuarioLabel || btnUsuario;
    if (this.usuario) {
      label.textContent = this.usuario.rol === 'negocio' ? '🏪' : '👤';
      btnUsuario.onclick = () => this.nav('perfil');
    } else {
      label.textContent = '👤 Iniciar sesión';
      btnUsuario.onclick = () => this.abrirAuth();
    }
    this._dirty.perfil = true;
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
        // Modo localStorage (cacheado)
        const usuarios = this.leerColeccion('usuarios', []);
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
        const usuarios = this.leerColeccion('usuarios', []);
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
        this.guardarColeccion('usuarios', usuarios);
        this.usuario = nuevo;

        // Si es negocio, crear comercio vacío
        if (this.rolSeleccionado === 'negocio') {
          const comercios = this.leerColeccion('comercios', []);
          comercios.push({
            id: 'neg_' + Date.now(),
            nombre: nombreNegocio || 'Mi nuevo local',
            rubro: '',
            direccion: '',
            lat: -34.65,
            lng: -58.72,
            imagen: this.LOGO_FALLBACK,
            activo: false,
            duenoId: this.usuario.id
          });
          this.guardarColeccion('comercios', comercios);
          this._dirty.comercios = true;
          this._dirty.marcadores = true;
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
  _jsIdArg(id) {
    return typeof id === 'number' ? String(id) : `'${String(id)}'`;
  },

  renderComercios() {
    const grid = this._els.gridComercios;
    const comercios = this.leerColeccion('comercios', []);
    const promos = this.leerColeccion('promociones', []);
    const seguidosSet = new Set(this.leerColeccion('seguidos', []));

    // Agrupar promos vigentes por comercio en O(M)
    const promosPorComercio = new Map();
    for (let i = 0; i < promos.length; i++) {
      const p = promos[i];
      if (!p.vigente) continue;
      let lista = promosPorComercio.get(p.comercioId);
      if (!lista) {
        lista = [];
        promosPorComercio.set(p.comercioId, lista);
      }
      lista.push(p);
    }

    const fallback = this.LOGO_FALLBACK;
    const html = [];
    for (let i = 0; i < comercios.length; i++) {
      const c = comercios[i];
      if (c.activo === false) continue;
      const promosC = promosPorComercio.get(c.id);
      const esSeguido = seguidosSet.has(c.id);
      const idArg = this._jsIdArg(c.id);

      html.push(`
        <div class="comercio-card" onclick="app.abrirDetalleComercio(${idArg})">
          <img src="${c.imagen || fallback}" class="comercio-img" alt="${c.nombre}" loading="lazy" decoding="async" width="260" height="150" onerror="this.onerror=null;this.src='${fallback}'">
          <div class="comercio-card-content">
            <div class="comercio-rubro">${c.rubro}</div>
            <div class="comercio-nombre">${c.nombre}</div>
            <div class="comercio-direccion">📍 ${c.direccion}</div>
            ${promosC ? `<div class="comercio-promos">${promosC.map(p => `<span class="promo-badge">${p.titulo} - ${p.descuento}</span>`).join('')}</div>` : ''}
          </div>
          <div class="acciones-comercio">
            <button class="btn-outline" style="flex:1;" data-seguir-id="${c.id}" onclick="event.stopPropagation(); app.toggleSeguir(${idArg})">${esSeguido ? '⭐ Seguido' : '☆ Seguir'}</button>
            <button class="btn-lima" style="flex:1;" onclick="event.stopPropagation(); app.verPromocionesComercio(${idArg})">Ver ofertas</button>
          </div>
        </div>
      `);
    }
    grid.innerHTML = html.join('');
    this._dirty.comercios = false;
  },

  renderSeguidos() {
    const grid = this._els.gridSeguidos;
    const vacio = this._els.vacioSeguidos;
    const seguidosSet = new Set(this.leerColeccion('seguidos', []));
    const comercios = this.leerColeccion('comercios', []);
    const mios = comercios.filter(c => seguidosSet.has(c.id) && c.activo !== false);

    if (mios.length === 0) {
      grid.innerHTML = '';
      vacio.style.display = 'block';
      this._dirty.seguidos = false;
      return;
    }
    vacio.style.display = 'none';
    const fallback = this.LOGO_FALLBACK;
    grid.innerHTML = mios.map(c => {
      const idArg = this._jsIdArg(c.id);
      return `
      <div class="comercio-card" onclick="app.abrirDetalleComercio(${idArg})">
        <img src="${c.imagen || fallback}" class="comercio-img" alt="${c.nombre}" loading="lazy" decoding="async" width="260" height="150" onerror="this.onerror=null;this.src='${fallback}'">
        <div class="comercio-card-content">
          <div class="comercio-rubro">${c.rubro}</div>
          <div class="comercio-nombre">${c.nombre}</div>
          <div class="comercio-direccion">📍 ${c.direccion}</div>
        </div>
        <div class="acciones-comercio">
          <button class="btn-outline" style="flex:1; color:var(--rojo);" onclick="event.stopPropagation(); app.toggleSeguir(${idArg})">⭐ Dejar de seguir</button>
        </div>
      </div>
    `;
    }).join('');
    this._dirty.seguidos = false;
  },

  renderPromos() {
    const grid = this._els.gridPromos;
    const promos = this.leerColeccion('promociones', []);
    const comercios = this.leerColeccion('comercios', []);

    const comerciosById = new Map();
    for (let i = 0; i < comercios.length; i++) {
      comerciosById.set(comercios[i].id, comercios[i]);
    }

    const html = [];
    for (let i = 0; i < promos.length; i++) {
      const p = promos[i];
      if (!p.vigente) continue;
      const c = comerciosById.get(p.comercioId);
      html.push(`
        <div class="promo-card">
          <div class="promo-descuento">${p.descuento}</div>
          <div class="promo-titulo">${p.titulo}</div>
          ${c ? `<div class="promo-comercio">${c.nombre} · ${c.rubro}</div>` : ''}
        </div>
      `);
    }
    grid.innerHTML = html.join('');
    this._dirty.promos = false;
  },

  toggleSeguir(comercioId) {
    if (!this.usuario) {
      this.mostrarToast('Iniciá sesión para seguir comercios');
      this.abrirAuth();
      return;
    }
    const seguidos = this.leerColeccion('seguidos', []);
    const idx = seguidos.indexOf(comercioId);
    const ahoraSeguido = idx === -1;
    if (ahoraSeguido) {
      seguidos.push(comercioId);
      this.mostrarToast('¡Ahora seguís este comercio!');
      this.generarNotificacion(`¡Seguís un comercio!`, 'Recibirás sus novedades y ofertas.');
    } else {
      seguidos.splice(idx, 1);
      this.mostrarToast('Dejaste de seguir este comercio');
    }
    this.guardarColeccion('seguidos', seguidos);

    // Actualización puntual en el DOM sin re-renderizar todas las tarjetas/imágenes
    const btn = this._els.gridComercios.querySelector(`button[data-seguir-id="${comercioId}"]`);
    if (btn) {
      btn.textContent = ahoraSeguido ? '⭐ Seguido' : '☆ Seguir';
    } else {
      this._dirty.comercios = true;
    }

    this._dirty.seguidos = true;
    if (this.vistaActual === 'seguidos') {
      this.renderSeguidos();
    }
    this.actualizarBadgeNotif();
  },

  abrirDetalleComercio(id) {
    const comercios = this.leerColeccion('comercios', []);
    const c = comercios.find(x => x.id == id);
    if (!c) return;
    this.comercioSeleccionado = c;
    const fallback = this.LOGO_FALLBACK;
    const idArg = this._jsIdArg(c.id);

    const contenido = `
      <div style="text-align:center; margin-bottom:16px;">
        <img src="${c.imagen || fallback}" style="width:100px; height:100px; border-radius:50%; object-fit:cover; margin-bottom:12px;" decoding="async" onerror="this.onerror=null;this.src='${fallback}'">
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
        <button class="btn-lima" style="flex:1;" onclick="app.navegarHaciaComercio(${idArg})">🧭 Navegar hacia el local</button>
        <button class="btn-outline" style="flex:1;" onclick="app.cerrarModal()">Cerrar</button>
      </div>
    `;
    this._els.modalContenido.innerHTML = contenido;
    this._els.modalOverlay.classList.add('activo');
    this.renderOfertasDetalle(c.id);
  },

  renderOfertasDetalle(comercioId) {
    const promos = this.leerColeccion('promociones', []);
    const mias = promos.filter(p => p.comercioId == comercioId && p.vigente);
    const cont = document.getElementById('ofertasDetalle');
    if (mias.length === 0) {
      cont.innerHTML = '<div style="color:var(--gris-sec); font-size:0.9rem;">Sin ofertas vigentes</div>';
    } else {
      cont.innerHTML = mias.map(p => `<div style="background:var(--lima); color:var(--oscuro); padding:6px 10px; border-radius:8px; font-size:0.85rem; margin-bottom:6px; display:inline-block;">${p.titulo} - ${p.descuento}</div>`).join('');
    }
  },

  cerrarModal() {
    this._els.modalOverlay.classList.remove('activo');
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
  programarMapa() {
    if (this._mapaPendiente) return;
    this._mapaPendiente = true;
    requestAnimationFrame(() => {
      this._mapaPendiente = false;
      if (!this.mapa) {
        this.inicializarMapa();
      } else {
        this.mapa.invalidateSize();
        if (this._dirty.marcadores) this.renderMarcadores();
      }
    });
  },

  inicializarMapa() {
    if (this.mapa || typeof L === 'undefined') return;

    this.mapa = L.map('mapa', { preferCanvas: true }).setView([-34.65, -58.72], 14);

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '© OpenStreetMap contributors'
    }).addTo(this.mapa);

    this.renderMarcadores();
  },

  renderMarcadores() {
    if (!this.mapa) return;
    Object.values(this.marcadores).forEach(m => this.mapa.removeLayer(m));
    this.marcadores = {};

    const comercios = this.leerColeccion('comercios', []);
    for (let i = 0; i < comercios.length; i++) {
      const c = comercios[i];
      if (c.activo === false) continue;
      const marker = L.marker([c.lat, c.lng]).addTo(this.mapa);
      marker.bindPopup(`
        <b>${c.nombre}</b><br>
        ${c.rubro}<br>
        ${c.direccion}
      `);
      this.marcadores[c.id] = marker;
    }
    this._dirty.marcadores = false;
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

    // Guardar en lista local (cacheado)
    const notifs = this.leerColeccion('notificaciones', []);
    notifs.unshift({
      id: Date.now(),
      titulo,
      cuerpo,
      fecha: new Date().toLocaleString('es-AR'),
      leida: false
    });
    this.guardarColeccion('notificaciones', notifs);
    this._dirty.notificaciones = true;
    if (this.vistaActual === 'notificaciones') {
      this.renderNotificaciones();
    }
    this.actualizarBadgeNotif();
  },

  verificarNotificaciones() {
    const btn = this._els.btnPermitirNotif;
    if (btn && 'Notification' in window && Notification.permission === 'granted') {
      btn.style.display = 'none';
    }
    this.actualizarBadgeNotif();
  },

  actualizarBadgeNotif() {
    const notifs = this.leerColeccion('notificaciones', []);
    let noLeidas = 0;
    for (let i = 0; i < notifs.length; i++) {
      if (!notifs[i].leida) noLeidas++;
    }
    const badge = this._els.badgeNotif;
    if (badge) {
      badge.textContent = noLeidas;
      badge.style.display = noLeidas > 0 ? 'flex' : 'none';
    }
  },

  renderNotificaciones() {
    const lista = this._els.listaNotificaciones;
    const notifs = this.leerColeccion('notificaciones', []);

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
    this._dirty.notificaciones = false;
    this.actualizarBadgeNotif();
  },

  // ── Perfil ──
  renderPerfil() {
    const cont = this._els.contenidoPerfil;
    if (!this.usuario) {
      cont.innerHTML = '<p style="text-align:center; color:var(--gris-sec);">Iniciá sesión para ver tu perfil.</p>';
      this._dirty.perfil = false;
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
      const comercios = this.leerColeccion('comercios', []);
      const miNegocio = comercios.find(c => c.duenoId === this.usuario.id);

      html += `
        <div class="bloque-horarios">
          <div class="subtitulo">🏪 Mi negocio</div>
          <div class="form-group"><label>Nombre del local</label><input id="negNombre" value="${miNegocio ? miNegocio.nombre : ''}"></div>
          <div class="form-group"><label>Rubro</label><input id="negRubro" value="${miNegocio ? miNegocio.rubro : ''}"></div>
          <div class="form-group"><label>Dirección</label><input id="negDireccion" value="${miNegocio ? miNegocio.direccion : ''}"></div>
          <button class="btn-lima" style="width:100%; margin-top:16px;" onclick="app.guardarNegocio(${miNegocio ? this._jsIdArg(miNegocio.id) : "'nuevo'"})">Guardar cambios</button>
          ${miNegocio ? `<button class="btn-outline" style="width:100%; margin-top:8px;" onclick="app.verPlanesNegocio()">Gestionar plan de pagos</button>` : ''}
        </div>
      `;
    }

    html += `<button class="btn-outline" style="width:100%; margin-top:24px;" onclick="app.logout()">Cerrar sesión</button>`;
    cont.innerHTML = html;
    this._dirty.perfil = false;
  },

  guardarNegocio(id) {
    const nombre = document.getElementById('negNombre').value.trim();
    const rubro = document.getElementById('negRubro').value.trim();
    const direccion = document.getElementById('negDireccion').value.trim();
    if (!nombre || !rubro || !direccion) {
      this.mostrarToast('Completá todos los campos');
      return;
    }

    const comercios = this.leerColeccion('comercios', []);
    if (id === 'nuevo') {
      const nuevoId = 'neg_' + Date.now();
      comercios.push({
        id: nuevoId,
        nombre,
        rubro,
        direccion,
        lat: -34.65,
        lng: -58.72,
        imagen: this.LOGO_FALLBACK,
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
    this.guardarColeccion('comercios', comercios);
    this._dirty.comercios = true;
    this._dirty.seguidos = true;
    this._dirty.promos = true;
    this._dirty.marcadores = true;
    this._dirty.perfil = true;
    if (this.vistaActual === 'home' || this.vistaActual === 'mapa') {
      this.renderComercios();
      this.renderMarcadores();
    }
    this.mostrarToast('Negocio guardado');
  },

  verPlanesNegocio() {
    this.nav('planes');
  },

  // ── Planes y pagos ──
  renderPlanes() {
    const grid = this._els.gridPlanes;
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
    this._dirty.planes = false;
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

    // Guardar en storage local (cacheado)
    const pagos = this.leerColeccion('planesPago', []);
    pagos.push(pago);
    this.guardarColeccion('planesPago', pagos);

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
    const t = this._els.toast;
    if (!t) return;
    t.textContent = texto;
    t.classList.add('show');
    clearTimeout(this._toastTimer);
    this._toastTimer = setTimeout(() => t.classList.remove('show'), 2500);
  },

  inicializarEventos() {
    const overlay = this._els.modalOverlay;
    if (overlay) {
      overlay.addEventListener('click', (e) => {
        if (e.target === overlay) this.cerrarModal();
      });
    }
  }
};

// Iniciar aplicación cuando el DOM esté listo
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => app.init());
} else {
  app.init();
}
