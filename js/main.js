const API_BASE_URL =
  window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1"
    ? "http://localhost:3000/api"
    : "https://acantaro-backend.onrender.com/api";

// ==========================================
// UTILIDADES DE FORMATO MONEDA COP
// ==========================================
function parsePrecioCOP(valor) {
  if (valor === null || valor === undefined || valor === "") return null;
  const limpio = String(valor).replace(/\./g, "").replace(/[^\d-]/g, "").trim();
  if (!limpio) return null;
  const num = Number(limpio);
  return Number.isFinite(num) ? num : null;
}

function formatMilesCOP(valor) {
  const num = parsePrecioCOP(valor);
  if (num === null) return "";
  return num.toLocaleString("es-CO", { maximumFractionDigits: 0 });
}

function formatPrecioNocheCOP(valor) {
  const formatted = formatMilesCOP(valor);
  return formatted ? `$${formatted} COP` : "$0 COP";
}

// ==========================================
// GESTIÓN DE SESIÓN Y AUTENTICACIÓN (JWT)
// ==========================================
function getAuthToken() {
  return localStorage.getItem("acantaro_token") || "";
}

function getAuthUser() {
  try {
    const raw = localStorage.getItem("acantaro_user");
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function setAuthSession(token, user) {
  localStorage.setItem("acantaro_token", token);
  localStorage.setItem("acantaro_user", JSON.stringify(user));
  renderAuthNavbar();
}

function clearAuthSession() {
  localStorage.removeItem("acantaro_token");
  localStorage.removeItem("acantaro_user");
  renderAuthNavbar();
  if (window.location.pathname.endsWith("admin.html")) {
    window.location.href = "index.html";
  }
}

async function fetchConAuth(endpoint, options = {}) {
  const token = getAuthToken();
  const headers = {
    ...(options.headers || {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {})
  };
  if (options.body && !headers["Content-Type"]) {
    headers["Content-Type"] = "application/json";
  }
  return fetch(`${API_BASE_URL}${endpoint}`, { ...options, headers });
}

function renderAuthNavbar() {
  const container = document.getElementById("authNavContainer");
  if (!container) return;

  const user = getAuthUser();
  if (!user) {
    container.innerHTML = `
      <button type="button" class="btn btn-sm btn-acantaro-green ms-lg-2" data-bs-toggle="modal" data-bs-target="#authModal">
        <i class="bi bi-person-lock me-1"></i> Iniciar sesión
      </button>
    `;
    return;
  }

  const adminLink =
    user.rol === "admin"
      ? `<a href="admin.html" class="btn btn-sm btn-terracotta"><i class="bi bi-shield-lock-fill me-1"></i> Panel Admin</a>`
      : "";

  container.innerHTML = `
    <div class="d-flex flex-wrap align-items-center gap-2 ms-lg-2">
      ${adminLink}
      <span class="small fw-semibold text-dark">${user.nombre || user.correo}</span>
      <button type="button" class="btn btn-sm btn-outline-dark" id="btnLogoutNav">Salir</button>
    </div>
  `;

  const btnLogout = document.getElementById("btnLogoutNav");
  if (btnLogout) {
    btnLogout.addEventListener("click", clearAuthSession);
  }
}

function initAuthModal() {
  const authForm = document.getElementById("authForm");
  const authModalEl = document.getElementById("authModal");
  if (!authForm) return;

  const toggleBtn = document.getElementById("toggleAuthModeBtn");
  const nombreGroup = document.getElementById("authNombreGroup");
  const titleEl = document.getElementById("authModalTitle");
  const submitBtn = document.getElementById("authSubmitBtn");
  const errorEl = document.getElementById("authErrorMsg");

  let isRegisterMode = false;

  if (toggleBtn) {
    toggleBtn.addEventListener("click", () => {
      isRegisterMode = !isRegisterMode;
      errorEl?.classList.add("d-none");
      nombreGroup?.classList.toggle("d-none", !isRegisterMode);
      if (titleEl) titleEl.textContent = isRegisterMode ? "Crear cuenta" : "Iniciar sesión";
      if (submitBtn) submitBtn.textContent = isRegisterMode ? "Registrarse" : "Ingresar";
      toggleBtn.textContent = isRegisterMode
        ? "¿Ya tienes cuenta? Inicia sesión"
        : "¿No tienes cuenta? Regístrate";
    });
  }

  authForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    errorEl?.classList.add("d-none");

    const nombre = document.getElementById("authNombre")?.value.trim() || "";
    const correo = document.getElementById("authCorreo")?.value.trim() || "";
    const password = document.getElementById("authPassword")?.value || "";

    const endpoint = isRegisterMode ? "/auth/registro" : "/auth/login";
    const payload = isRegisterMode ? { nombre, correo, password } : { correo, password };

    try {
      const res = await fetch(`${API_BASE_URL}${endpoint}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      const data = await res.json().catch(() => ({}));

      if (!res.ok || !data.token) {
        throw new Error(data.error || "No fue posible autenticar");
      }

      setAuthSession(data.token, data.usuario || data.user || { correo, rol: data.rol || "usuario" });

      if (authModalEl && typeof bootstrap !== "undefined") {
        bootstrap.Modal.getOrCreateInstance(authModalEl).hide();
      }

      authForm.reset();
      const rolActual = data.usuario?.rol || data.user?.rol || data.rol;
      if (rolActual === "admin" && !window.location.pathname.endsWith("admin.html")) {
        window.location.href = "admin.html";
      } else if (rolActual === "admin" && window.location.pathname.endsWith("admin.html")) {
        await initAdminPortal();
      }
    } catch (err) {
      if (errorEl) {
        errorEl.textContent = err.message;
        errorEl.classList.remove("d-none");
      } else {
        alert(err.message);
      }
    }
  });
}

// ==========================================
// PORTAL DE ADMINISTRACIÓN (admin.html)
// ==========================================
async function initAdminPortal() {
  const adminMain = document.getElementById("adminPortalMain");
  if (!adminMain) return;

  const restringidoEl = document.getElementById("adminAccesoRestringido");
  const contenidoEl = document.getElementById("adminDashboardContent");
  const user = getAuthUser();

  if (!user || user.rol !== "admin" || !getAuthToken()) {
    restringidoEl?.classList.remove("d-none");
    contenidoEl?.classList.add("d-none");
    return;
  }

  restringidoEl?.classList.add("d-none");
  contenidoEl?.classList.remove("d-none");

  const tablaFincas = document.getElementById("tablaAdminFincas");
  const tablaReservas = document.getElementById("tablaAdminReservas");
  const listaPqrs = document.getElementById("listaAdminPqrs");
  const listaAsesorias = document.getElementById("listaAdminAsesorias");
  const formFinca = document.getElementById("formAdminFinca");
  const btnCancelarEdicion = document.getElementById("btnCancelarEdicionFinca");
  const formFincaTitulo = document.getElementById("formFincaTitulo");
  const btnRefrescar = document.getElementById("btnRefrescarAdmin");

  let fincasCache = [];

  // Formateo automático con separador de miles mientras se escribe en los precios
  ["fincaNoche", "fincaTotal"].forEach((id) => {
    const inputEl = document.getElementById(id);
    if (!inputEl || inputEl.dataset.priceBound) return;
    inputEl.dataset.priceBound = "true";
    inputEl.addEventListener("input", (e) => {
      e.target.value = formatMilesCOP(e.target.value);
    });
  });

  function resetFormFinca() {
    formFinca?.reset();
    const editIdEl = document.getElementById("fincaEditId");
    if (editIdEl) editIdEl.value = "";
    if (formFincaTitulo) formFincaTitulo.textContent = "Nueva finca";
    btnCancelarEdicion?.classList.add("d-none");
  }

  btnCancelarEdicion?.addEventListener("click", resetFormFinca);

  async function cargarFincasAdmin() {
    if (!tablaFincas) return;
    const res = await fetchConAuth("/admin/fincas");
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      alert(json.error || "No se pudieron cargar las fincas");
      return;
    }
    fincasCache = Array.isArray(json.data) ? json.data : [];
    tablaFincas.innerHTML = fincasCache
      .map(
        (f) => `
          <tr>
            <td>${f.id}</td>
            <td class="fw-semibold">${f.titulo}</td>
            <td>${f.municipio}</td>
            <td>${f.huespedes}</td>
            <td>
              <span class="badge ${f.estadoFinca === "activa" ? "bg-success" : "bg-secondary"}">
                ${f.estadoFinca}
              </span>
            </td>
            <td class="text-end text-nowrap">
              <button type="button" class="btn btn-sm btn-soft-peach me-1 btn-editar-finca" data-id="${f.id}">
                Editar
              </button>
              <button type="button" class="btn btn-sm btn-outline-dark btn-toggle-finca" data-id="${f.id}">
                ${f.estadoFinca === "activa" ? "Desactivar" : "Activar"}
              </button>
            </td>
          </tr>
        `
      )
      .join("");
  }

  async function cargarReservasAdmin() {
    if (!tablaReservas) return;
    const res = await fetchConAuth("/admin/reservas");
    const json = await res.json().catch(() => ({}));
    if (!res.ok) return;
    const rows = Array.isArray(json.data) ? json.data : [];

    tablaReservas.innerHTML = rows
      .map(
        (r) => `
          <tr>
            <td>${r.id}</td>
            <td>${r.finca_titulo || `Finca #${r.finca_id}`}</td>
            <td>${r.nombre_completo}</td>
            <td>${r.telefono_whatsapp}</td>
            <td>${r.fecha_inicio} → ${r.fecha_fin}</td>
            <td><span class="badge bg-info text-dark">${r.estado_reserva}</span></td>
            <td>
              <select class="form-select form-select-sm select-estado-reserva" data-id="${r.id}">
                <option value="pendiente" ${r.estado_reserva === "pendiente" ? "selected" : ""}>pendiente</option>
                <option value="confirmada" ${r.estado_reserva === "confirmada" ? "selected" : ""}>confirmada</option>
                <option value="cancelada" ${r.estado_reserva === "cancelada" ? "selected" : ""}>cancelada</option>
              </select>
            </td>
          </tr>
        `
      )
      .join("");
  }

  async function cargarPqrsAdmin() {
    if (!listaPqrs) return;
    const res = await fetchConAuth("/admin/pqrs");
    const json = await res.json().catch(() => ({}));
    if (!res.ok) return;
    const rows = Array.isArray(json.data) ? json.data : [];

    listaPqrs.innerHTML = rows
      .map(
        (p) => `
          <div class="p-3 rounded bg-white border pqr-admin-item" data-id="${p.id}">
            <div class="d-flex flex-wrap justify-content-between gap-2 mb-2">
              <strong>#${p.id} · ${p.tipo_documento}: ${p.numero_documento} (${p.numero_contacto})</strong>
              <span class="badge bg-secondary">${p.estado_pqr}</span>
            </div>
            <p class="mb-2 text-dark">${p.comentario_opinion}</p>
            <div class="row g-2 align-items-end">
              <div class="col-12 col-md-3">
                <label class="form-label small mb-1">Estado</label>
                <select class="form-select form-select-sm pqr-estado">
                  <option value="pendiente" ${p.estado_pqr === "pendiente" ? "selected" : ""}>pendiente</option>
                  <option value="en_proceso" ${p.estado_pqr === "en_proceso" ? "selected" : ""}>en_proceso</option>
                  <option value="resuelta" ${p.estado_pqr === "resuelta" ? "selected" : ""}>resuelta</option>
                </select>
              </div>
              <div class="col-12 col-md-6">
                <label class="form-label small mb-1">Respuesta admin</label>
                <input type="text" class="form-control form-control-sm pqr-respuesta" value="${p.respuesta_admin || ""}" placeholder="Escribe respuesta..." />
              </div>
              <div class="col-12 col-md-3">
                <button type="button" class="btn btn-sm btn-acantaro-green w-100 btn-guardar-pqr">Guardar</button>
              </div>
            </div>
          </div>
        `
      )
      .join("");
  }

  async function cargarAsesoriasAdmin() {
    if (!listaAsesorias) return;
    const res = await fetchConAuth("/admin/asesorias");
    const json = await res.json().catch(() => ({}));
    if (!res.ok) return;
    const rows = Array.isArray(json.data) ? json.data : [];

    listaAsesorias.innerHTML = rows
      .map(
        (a) => `
          <div class="p-3 rounded bg-white border asesoria-admin-item" data-id="${a.id}">
            <div class="d-flex flex-wrap justify-content-between gap-2 mb-2">
              <strong>#${a.id} · ${a.nombre_completo} (${a.telefono_whatsapp})</strong>
              <span class="badge bg-secondary">${a.estado_asesoria}</span>
            </div>
            <p class="small text-muted mb-2">
              Municipio: ${a.municipio_preferido || "N/A"} · Huéspedes: ${a.numero_huespedes || "N/A"} · Presupuesto: ${a.presupuesto_noche || "N/A"}
            </p>
            <p class="mb-2 text-dark">${a.notas_requerimientos || ""}</p>
            <div class="row g-2 align-items-end">
              <div class="col-12 col-md-3">
                <label class="form-label small mb-1">Estado</label>
                <select class="form-select form-select-sm asesoria-estado">
                  <option value="nueva" ${a.estado_asesoria === "nueva" ? "selected" : ""}>nueva</option>
                  <option value="contactada" ${a.estado_asesoria === "contactada" ? "selected" : ""}>contactada</option>
                  <option value="cerrada" ${a.estado_asesoria === "cerrada" ? "selected" : ""}>cerrada</option>
                </select>
              </div>
              <div class="col-12 col-md-6">
                <label class="form-label small mb-1">Notas admin</label>
                <input type="text" class="form-control form-control-sm asesoria-notas" value="${a.notas_admin || ""}" placeholder="Notas internas..." />
              </div>
              <div class="col-12 col-md-3">
                <button type="button" class="btn btn-sm btn-acantaro-green w-100 btn-guardar-asesoria">Guardar</button>
              </div>
            </div>
          </div>
        `
      )
      .join("");
  }

  if (formFinca && !formFinca.dataset.bound) {
    formFinca.dataset.bound = "true";
    formFinca.addEventListener("submit", async (e) => {
      e.preventDefault();
      const editId = document.getElementById("fincaEditId")?.value;
      const payload = {
        titulo: document.getElementById("fincaTitulo")?.value.trim(),
        municipio: document.getElementById("fincaMunicipio")?.value.trim(),
        ciudad_key: document.getElementById("fincaCiudadKey")?.value.trim(),
        temporada: document.getElementById("fincaTemporada")?.value,
        estado_finca: document.getElementById("fincaEstado")?.value,
        noches: document.getElementById("fincaNoches")?.value,
        huespedes: document.getElementById("fincaHuespedes")?.value,
        disponibilidad: document.getElementById("fincaDisponibilidad")?.value.trim(),
        noche: parsePrecioCOP(document.getElementById("fincaNoche")?.value),
        total: parsePrecioCOP(document.getElementById("fincaTotal")?.value),
        lat: document.getElementById("fincaLat")?.value,
        lon: document.getElementById("fincaLon")?.value,
        img: document.getElementById("fincaImg")?.value.trim()
      };

      const endpoint = editId ? `/admin/fincas/${editId}` : "/admin/fincas";
      const method = editId ? "PUT" : "POST";

      const res = await fetchConAuth(endpoint, {
        method,
        body: JSON.stringify(payload)
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        alert(json.error || "Error al guardar la finca");
        return;
      }

      alert(json.message || "Finca guardada");
      resetFormFinca();
      await cargarFincasAdmin();
    });
  }

  if (tablaFincas && !tablaFincas.dataset.bound) {
    tablaFincas.dataset.bound = "true";
    tablaFincas.addEventListener("click", async (e) => {
      const btnEditar = e.target.closest(".btn-editar-finca");
      if (btnEditar) {
        const finca = fincasCache.find((item) => Number(item.id) === Number(btnEditar.dataset.id));
        if (!finca) return;
        document.getElementById("fincaEditId").value = finca.id;
        document.getElementById("fincaTitulo").value = finca.titulo || "";
        document.getElementById("fincaMunicipio").value = finca.municipio || "";
        document.getElementById("fincaCiudadKey").value = finca.ciudadKey || "";
        document.getElementById("fincaTemporada").value = finca.temporada || "cualquiera";
        document.getElementById("fincaEstado").value = finca.estadoFinca || "activa";
        document.getElementById("fincaNoches").value = finca.noches ?? 1;
        document.getElementById("fincaHuespedes").value = finca.huespedes ?? 2;
        document.getElementById("fincaDisponibilidad").value = finca.disponibilidad || "";
        document.getElementById("fincaNoche").value = formatMilesCOP(finca.noche);
        document.getElementById("fincaTotal").value = formatMilesCOP(finca.total);
        document.getElementById("fincaLat").value = finca.lat ?? "";
        document.getElementById("fincaLon").value = finca.lon ?? "";
        document.getElementById("fincaImg").value = finca.img || "";
        if (formFincaTitulo) formFincaTitulo.textContent = `Editando finca #${finca.id}`;
        btnCancelarEdicion?.classList.remove("d-none");
        window.scrollTo({ top: 0, behavior: "smooth" });
        return;
      }

      const btnToggle = e.target.closest(".btn-toggle-finca");
      if (btnToggle) {
        const id = btnToggle.dataset.id;
        const res = await fetchConAuth(`/admin/fincas/${id}/estado`, { method: "PATCH" });
        const json = await res.json().catch(() => ({}));
        if (!res.ok) {
          alert(json.error || "No se pudo cambiar el estado");
          return;
        }
        await cargarFincasAdmin();
      }
    });
  }

  if (tablaReservas && !tablaReservas.dataset.bound) {
    tablaReservas.dataset.bound = "true";
    tablaReservas.addEventListener("change", async (e) => {
      const select = e.target.closest(".select-estado-reserva");
      if (!select) return;
      const id = select.dataset.id;
      const estado_reserva = select.value;

      const res = await fetchConAuth(`/admin/reservas/${id}/estado`, {
        method: "PATCH",
        body: JSON.stringify({ estado_reserva })
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        alert(json.error || "No se pudo actualizar la reserva");
        return;
      }
      await cargarReservasAdmin();
    });
  }

  if (listaPqrs && !listaPqrs.dataset.bound) {
    listaPqrs.dataset.bound = "true";
    listaPqrs.addEventListener("click", async (e) => {
      const btn = e.target.closest(".btn-guardar-pqr");
      if (!btn) return;
      const item = btn.closest(".pqr-admin-item");
      const id = item?.dataset.id;
      const estado_pqr = item?.querySelector(".pqr-estado")?.value;
      const respuesta_admin = item?.querySelector(".pqr-respuesta")?.value.trim() || null;

      const res = await fetchConAuth(`/admin/pqrs/${id}`, {
        method: "PATCH",
        body: JSON.stringify({ estado_pqr, respuesta_admin })
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        alert(json.error || "No se pudo actualizar la PQR");
        return;
      }
      await cargarPqrsAdmin();
    });
  }

  if (listaAsesorias && !listaAsesorias.dataset.bound) {
    listaAsesorias.dataset.bound = "true";
    listaAsesorias.addEventListener("click", async (e) => {
      const btn = e.target.closest(".btn-guardar-asesoria");
      if (!btn) return;
      const item = btn.closest(".asesoria-admin-item");
      const id = item?.dataset.id;
      const estado_asesoria = item?.querySelector(".asesoria-estado")?.value;
      const notas_admin = item?.querySelector(".asesoria-notas")?.value.trim() || null;

      const res = await fetchConAuth(`/admin/asesorias/${id}`, {
        method: "PATCH",
        body: JSON.stringify({ estado_asesoria, notas_admin })
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        alert(json.error || "No se pudo actualizar la asesoría");
        return;
      }
      await cargarAsesoriasAdmin();
    });
  }

  async function cargarTodoAdmin() {
    await Promise.all([
      cargarFincasAdmin(),
      cargarReservasAdmin(),
      cargarPqrsAdmin(),
      cargarAsesoriasAdmin()
    ]);
  }

  if (btnRefrescar && !btnRefrescar.dataset.bound) {
    btnRefrescar.dataset.bound = "true";
    btnRefrescar.addEventListener("click", cargarTodoAdmin);
  }

  await cargarTodoAdmin();
}

async function enviarAlBackend(endpoint, payload, redirectUrl = null) {
  try {
    const res = await fetch(`${API_BASE_URL}${endpoint}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    const body = await res.json().catch(() => ({}));
    if (!res.ok) {
      const err = new Error(body.error || "Error al guardar en el servidor");
      err.status = res.status;
      throw err;
    }
    if (redirectUrl) {
      window.location.href = redirectUrl;
    }
    return body;
  } catch (err) {
    console.error("Error enviando a backend:", err);
    alert(err.message || "No se pudo enviar la información al servidor.");
    return null;
  }
}

document.addEventListener("DOMContentLoaded", async () => {
  renderAuthNavbar();
  initAuthModal();
  await initAdminPortal();

  // Rotación de reseñas en experiencias.html
  const reviewsContainer = document.getElementById("reviewsContainer");
  const prevBtn = document.getElementById("prevReviews");
  const nextBtn = document.getElementById("nextReviews");

  if (reviewsContainer && prevBtn && nextBtn) {
    const reviewSets = [
      [
        {
          quote: "“Súper recomendado reservar por la página, la mejor experiencia que he tenido en páginas del mismo estilo.”",
          stars: 5
        },
        {
          quote: "“Excelente ubicación y atención personalizada durante toda la estadía en familia.”",
          stars: 4
        }
      ],
      [
        {
          quote: "“La finca estaba impecable y tal como aparecía en las fotos. Volveremos sin dudarlo.”",
          stars: 5
        },
        {
          quote: "“Proceso de reserva muy claro, rápido y confiable de principio a fin.”",
          stars: 5
        }
      ]
    ];

    let reviewPage = 0;

    function renderReviews() {
      const current = reviewSets[reviewPage];
      reviewsContainer.innerHTML = current
        .map((item) => {
          const starsHtml = Array.from({ length: 5 }, (_, idx) =>
            `<i class="bi bi-star-fill ${idx < item.stars ? "star-filled" : "star-empty"}"></i>`
          ).join("");

          return `
            <div class="col-12 col-md-6 col-lg-5">
              <article class="review-card text-center d-flex flex-column justify-content-between">
                <div>
                  <div class="avatar-circle mb-3">
                    <i class="bi bi-person-fill"></i>
                  </div>
                  <hr class="border-top border-2 border-dark opacity-100 my-3" />
                  <p class="fs-5 text-dark mb-4">${item.quote}</p>
                </div>
                <div class="d-flex justify-content-center gap-2">${starsHtml}</div>
              </article>
            </div>
          `;
        })
        .join("");
    }

    prevBtn.addEventListener("click", () => {
      reviewPage = (reviewPage - 1 + reviewSets.length) % reviewSets.length;
      renderReviews();
    });

    nextBtn.addEventListener("click", () => {
      reviewPage = (reviewPage + 1) % reviewSets.length;
      renderReviews();
    });
  }

  // Catálogo de propiedades con filtrado por URL y mapa interactivo en modal
  const propiedadesGrid = document.getElementById("propiedadesGrid");
  const modalBody = document.getElementById("modalPropiedadBody");
  const modalEl = document.getElementById("detallePropiedadModal");
  const estadoFiltro = document.getElementById("estadoFiltro");

  if (propiedadesGrid) {
    const fincasRespaldo = [
      { id: 1, titulo: "Casa Vacacional Cauca Viejo", municipio: "Parcelación - Cauca Viejo", ciudadKey: "cauca-viejo", temporada: "noviembre", noches: 3, huespedes: 26, disponibilidad: "15–18 Nov", total: "3.300.000", noche: "1.100.000", lat: 5.9158, lon: -75.7364, img: "../img/casa_1.jpeg" },
      { id: 2, titulo: "Finca El Mirador de Jardín", municipio: "Vereda La Herrera - Jardín", ciudadKey: "jardin", temporada: "noviembre", noches: 2, huespedes: 14, disponibilidad: "22–24 Nov", total: "1.800.000", noche: "900.000", lat: 5.5986, lon: -75.8194, img: "../img/casa_2.jpeg" },
      { id: 3, titulo: "Villa del Lago Guatapé", municipio: "Sector El Peñol - Guatapé", ciudadKey: "guatape", temporada: "noviembre", noches: 3, huespedes: 18, disponibilidad: "29 Nov–02 Dic", total: "2.700.000", noche: "900.000", lat: 6.2325, lon: -75.1586, img: "../img/casa_3.jpeg" },
      { id: 4, titulo: "Hacienda Colonial Santa Fe", municipio: "Paso Real - Santa Fe de Antioquia", ciudadKey: "santa-fe", temporada: "diciembre", noches: 2, huespedes: 22, disponibilidad: "06–08 Dic", total: "2.400.000", noche: "1.200.000", lat: 6.5569, lon: -75.8281, img: "../img/casa_4.jpeg" },
      { id: 5, titulo: "Finca Cafetera Los Pinos", municipio: "Alto de Minas - Fredonia", ciudadKey: "fredonia", temporada: "diciembre", noches: 3, huespedes: 12, disponibilidad: "12–15 Dic", total: "1.950.000", noche: "650.000", lat: 5.9261, lon: -75.6714, img: "../img/casa_5.jpeg" },
      { id: 6, titulo: "Quinta El Descanso", municipio: "Llanogrande - Rionegro", ciudadKey: "rionegro", temporada: "diciembre", noches: 2, huespedes: 16, disponibilidad: "19–21 Dic", total: "2.100.000", noche: "1.050.000", lat: 6.1269, lon: -75.4214, img: "../img/casa_6.jpeg" },
      { id: 7, titulo: "Cabaña Bosque Nativo", municipio: "Vereda Las Palmas - Envigado", ciudadKey: "envigado", temporada: "diciembre", noches: 2, huespedes: 8, disponibilidad: "26–28 Dic", total: "1.300.000", noche: "650.000", lat: 6.1436, lon: -75.5453, img: "../img/casa_7.jpeg" },
      { id: 8, titulo: "Finca La Ceiba Dorada", municipio: "Puente de Occidente - Sopetrán", ciudadKey: "sopetran", temporada: "enero", noches: 3, huespedes: 24, disponibilidad: "02–05 Ene", total: "3.000.000", noche: "1.000.000", lat: 6.5017, lon: -75.7433, img: "../img/casa_8.jpeg" },
      { id: 9, titulo: "Refugio del Río", municipio: "San Rafael - Oriente", ciudadKey: "san-rafael", temporada: "enero", noches: 2, huespedes: 10, disponibilidad: "09–11 Ene", total: "1.400.000", noche: "700.000", lat: 6.2944, lon: -75.0269, img: "../img/casa_9.jpeg" },
      { id: 10, titulo: "Casa Campestre El Retiro", municipio: "Sector Fizebad - El Retiro", ciudadKey: "el-retiro", temporada: "enero", noches: 3, huespedes: 15, disponibilidad: "16–19 Ene", total: "2.550.000", noche: "850.000", lat: 6.0603, lon: -75.5028, img: "../img/casa_10.jpeg" },
      { id: 11, titulo: "Finca Sol y Guadua", municipio: "San Jerónimo - Occidente", ciudadKey: "san-jeronimo", temporada: "enero", noches: 2, huespedes: 20, disponibilidad: "23–25 Ene", total: "1.900.000", noche: "950.000", lat: 6.4431, lon: -75.7281, img: "../img/casa_11.jpeg" },
      { id: 12, titulo: "Mirador de las Nubes", municipio: "Santa Elena - Medellín", ciudadKey: "medellin", temporada: "enero", noches: 2, huespedes: 12, disponibilidad: "30 Ene–01 Feb", total: "1.500.000", noche: "750.000", lat: 6.2108, lon: -75.4994, img: "../img/casa_12.jpeg" }
    ];

    const params = new URLSearchParams(window.location.search);
    const filtroUbicacion = params.get("ubicacion") || "todos";
    const filtroFecha = params.get("fecha") || "cualquiera";
    const filtroHuespedes = params.get("huespedes") || "cualquiera";

    const hayFiltroActivo =
      filtroUbicacion !== "todos" ||
      filtroFecha !== "cualquiera" ||
      filtroHuespedes !== "cualquiera";

    let fincas = fincasRespaldo;

    try {
      const query = params.toString();
      const apiUrl = query ? `${API_BASE_URL}/fincas?${query}` : `${API_BASE_URL}/fincas`;
      const res = await fetch(apiUrl);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = await res.json();
      if (Array.isArray(json.data) && json.data.length > 0) {
        fincas = json.data;
      }
    } catch (err) {
      console.warn("Usando catálogo local de respaldo:", err.message);
    }

    const fincasFiltradas = fincas.filter((finca) => {
      const cumpleUbicacion =
        filtroUbicacion === "todos" || finca.ciudadKey === filtroUbicacion;
      const cumpleFecha =
        filtroFecha === "cualquiera" || finca.temporada === filtroFecha;
      const cumpleHuespedes =
        filtroHuespedes === "cualquiera" || Number(finca.huespedes) >= Number(filtroHuespedes);

      return cumpleUbicacion && cumpleFecha && cumpleHuespedes;
    });

    if (estadoFiltro && hayFiltroActivo) {
      estadoFiltro.innerHTML = `
        <div class="d-inline-flex flex-wrap align-items-center justify-content-center gap-2 panel-cream px-3 py-2">
          <span class="small fw-semibold text-acantaro-green">
            Mostrando ${fincasFiltradas.length} de ${fincas.length} propiedades según tu búsqueda
          </span>
          <a href="propiedades.html" class="btn btn-sm btn-terracotta">Ver todas</a>
        </div>
      `;
    }

    if (fincasFiltradas.length === 0) {
      propiedadesGrid.className = "row justify-content-center";
      propiedadesGrid.innerHTML = `
        <div class="col-12 col-md-8">
          <div class="panel-cream p-5 text-center">
            <h2 class="h4 fw-bold text-acantaro-green mb-2">No encontramos fincas con esa combinación exacta</h2>
            <p class="text-muted mb-4">Prueba ampliando la capacidad de huéspedes o explorando todos nuestros municipios.</p>
            <a href="propiedades.html" class="btn btn-acantaro-green">Mostrar todas las propiedades</a>
          </div>
        </div>
      `;
    } else {
      propiedadesGrid.className = "row row-cols-1 row-cols-md-2 row-cols-lg-3 g-4";
      propiedadesGrid.innerHTML = fincasFiltradas
        .map(
          (finca) => `
            <div class="col">
              <article class="property-card h-100 d-flex flex-column overflow-hidden">
                <img src="${finca.img}" alt="${finca.titulo}" class="w-100" style="height: 210px; object-fit: cover;">
                <div class="p-4 d-flex flex-column justify-content-between flex-grow-1">
                  <div>
                    <h2 class="h5 fw-bold text-dark mb-1">${finca.titulo}</h2>
                    <p class="text-muted small mb-2"><i class="bi bi-geo-alt-fill text-acantaro-green"></i> ${finca.municipio}</p>
                    <p class="small text-dark mb-2">${finca.noches} noches · ${finca.huespedes} huéspedes · ${finca.disponibilidad}</p>
                    <p class="fs-5 fw-bold text-acantaro-green mb-0">${formatPrecioNocheCOP(finca.noche)} <span class="fs-6 fw-normal text-muted">/ noche</span></p>
                  </div>
                  <div class="d-flex gap-2 mt-3 pt-2 border-top">
                    <button type="button" class="btn btn-soft-peach flex-fill btn-ver-detalle" data-id="${finca.id}">
                      Ver detalle
                    </button>
                    <a href="reserva.html?fincaId=${finca.id}" class="btn btn-acantaro-green flex-fill text-center">
                      Reservar
                    </a>
                  </div>
                </div>
              </article>
            </div>
          `
        )
        .join("");
    }

    propiedadesGrid.addEventListener("click", (e) => {
      const btn = e.target.closest(".btn-ver-detalle");
      if (!btn || !modalBody || !modalEl || typeof bootstrap === "undefined") return;

      const idBuscado = Number(btn.dataset.id);
      const finca = fincas.find((f) => Number(f.id) === idBuscado);
      if (!finca) return;

      const respaldo = fincasRespaldo.find((item) => Number(item.id) === idBuscado);

      const parseCoord = (valor, defecto) => {
        if (valor === null || valor === undefined || valor === "") return defecto;
        const limpio = String(valor).trim().replace(",", ".");
        const num = Number(limpio);
        return Number.isFinite(num) ? num : defecto;
      };

      let lat = parseCoord(finca.lat, parseCoord(respaldo?.lat, 6.2442));
      let lon = parseCoord(finca.lon, parseCoord(respaldo?.lon, -75.5812));

      if (lat < 0 && lon > 0) {
        const temp = lat;
        lat = lon;
        lon = temp;
      }

      const delta = 0.015;
      const west = (lon - delta).toFixed(6);
      const south = (lat - delta).toFixed(6);
      const east = (lon + delta).toFixed(6);
      const north = (lat + delta).toFixed(6);

      const mapUrl = `https://www.openstreetmap.org/export/embed.html?bbox=${west}%2C${south}%2C${east}%2C${north}&layer=mapnik&marker=${lat.toFixed(6)}%2C${lon.toFixed(6)}`;

      modalBody.innerHTML = `
        <div class="row g-4 align-items-stretch">
          <div class="col-12 col-lg-6">
            <img src="${finca.img}" alt="${finca.titulo}" class="property-photo" />
          </div>
          <div class="col-12 col-lg-6">
            <div class="panel-sage-card p-4 h-100 d-flex flex-column justify-content-between">
              <div>
                <h3 class="h3 fw-bold text-dark mb-3">${finca.titulo}</h3>
                <p class="mb-1 fs-5 text-dark">${finca.municipio}</p>
                <p class="mb-1 fs-5 text-dark">${finca.noches} noches &nbsp; ${finca.huespedes} huéspedes</p>
                <p class="mb-2 fs-5 text-dark">Disponibilidad ${finca.disponibilidad}</p>
                <hr class="border-top border-2 border-dashed border-secondary my-3" />
                <p class="mb-1 fs-4 fw-medium text-dark">${formatMilesCOP(finca.total)} COP</p>
                <p class="mb-1 fs-5 text-dark">${formatMilesCOP(finca.noche)} / noche</p>
                <p class="mb-3 fs-5 text-secondary">Cancelación gratuita</p>
                <p class="fw-semibold text-dark mb-2">Ubicación:</p>
                <iframe
                  title="Mapa de ${finca.titulo}"
                  src="${mapUrl}"
                  class="map-preview mb-4">
                </iframe>
              </div>
              <div class="d-flex justify-content-between gap-3 pt-2">
                <button type="button" class="btn btn-soft-peach flex-fill" data-bs-dismiss="modal">Seguir viendo</button>
                <a href="reserva.html?fincaId=${finca.id}" class="btn btn-acantaro-green flex-fill text-center">Reservar</a>
              </div>
            </div>
          </div>
        </div>
      `;

      const modalInstance = bootstrap.Modal.getOrCreateInstance(modalEl);
      modalInstance.show();
    });
  }

  // Formulario de reserva con selector de finca y fechas ocupadas
  const formReserva = document.querySelector("#formReserva, form[data-form='reserva'], form[action*='reserva']");
  if (formReserva) {
    const selectFinca = document.getElementById("reservaFinca");
    const fechasInfoEl = document.getElementById("fechasOcupadasInfo");
    const inputFechaInicio = document.getElementById("fechaInicio");
    const inputFechaFin = document.getElementById("fechaFin");
    let rangosOcupadosActuales = [];

    async function cargarFincasEnReserva() {
      if (!selectFinca) return;
      const urlParams = new URLSearchParams(window.location.search);
      const preseleccionada = urlParams.get("fincaId") || urlParams.get("id") || "";

      try {
        const res = await fetch(`${API_BASE_URL}/fincas`);
        const json = await res.json();
        const lista = Array.isArray(json.data) ? json.data : [];

        selectFinca.innerHTML =
          `<option value="">Selecciona una finca...</option>` +
          lista
            .map(
              (f) =>
                `<option value="${f.id}" ${String(f.id) === String(preseleccionada) ? "selected" : ""}>${f.titulo} — ${f.municipio}</option>`
            )
            .join("");

        if (selectFinca.value) {
          await cargarFechasOcupadas(selectFinca.value);
        }
      } catch (err) {
        console.warn("No se pudieron cargar fincas para reserva:", err.message);
      }
    }

    async function cargarFechasOcupadas(fincaId) {
      rangosOcupadosActuales = [];
      if (!fechasInfoEl) return;

      if (!fincaId) {
        fechasInfoEl.innerHTML = "";
        return;
      }

      fechasInfoEl.innerHTML = `<span class="text-muted"><i class="bi bi-hourglass-split me-1"></i> Consultando fechas ocupadas...</span>`;

      try {
        const res = await fetch(`${API_BASE_URL}/fincas/${fincaId}/fechas-ocupadas`);
        const json = await res.json();
        rangosOcupadosActuales = Array.isArray(json.data) ? json.data : [];

        if (rangosOcupadosActuales.length === 0) {
          fechasInfoEl.innerHTML = `<span class="text-success fw-semibold"><i class="bi bi-check-circle-fill me-1"></i> Sin fechas bloqueadas próximamente.</span>`;
        } else {
          const badges = rangosOcupadosActuales
            .map((r) => `<span class="badge bg-warning text-dark me-1 mb-1">${r.fecha_inicio} al ${r.fecha_fin}</span>`)
            .join("");
          fechasInfoEl.innerHTML = `
            <div class="p-2 rounded bg-light border">
              <div class="fw-semibold text-danger mb-1"><i class="bi bi-calendar-x-fill me-1"></i> Fechas no disponibles:</div>
              <div>${badges}</div>
            </div>
          `;
        }
      } catch (err) {
        fechasInfoEl.innerHTML = `<span class="text-muted">No se pudieron cargar las fechas ocupadas.</span>`;
      }
    }

    function hayCruceLocal(inicio, fin) {
      if (!inicio || !fin) return null;
      return rangosOcupadosActuales.find((r) => inicio < r.fecha_fin && fin > r.fecha_inicio) || null;
    }

    if (selectFinca) {
      selectFinca.addEventListener("change", () => cargarFechasOcupadas(selectFinca.value));
      cargarFincasEnReserva();
    }

    function validarFechasEnVivo() {
      if (!inputFechaInicio || !inputFechaFin) return;
      const ini = inputFechaInicio.value;
      const fin = inputFechaFin.value;
      if (ini && fin) {
        if (fin <= ini) {
          inputFechaFin.setCustomValidity("La fecha de salida debe ser posterior a la fecha de ingreso");
        } else if (hayCruceLocal(ini, fin)) {
          inputFechaFin.setCustomValidity("El rango seleccionado se cruza con una reserva existente");
        } else {
          inputFechaFin.setCustomValidity("");
        }
      } else {
        inputFechaFin.setCustomValidity("");
      }
    }

    inputFechaInicio?.addEventListener("change", validarFechasEnVivo);
    inputFechaFin?.addEventListener("change", validarFechasEnVivo);

    formReserva.addEventListener("submit", async (e) => {
      e.preventDefault();
      const fd = new FormData(formReserva);
      const urlParams = new URLSearchParams(window.location.search);

      const finca_id =
        fd.get("finca_id") ||
        (selectFinca ? selectFinca.value : "") ||
        urlParams.get("fincaId") ||
        urlParams.get("id") ||
        "";

      const nombre_completo = (
        fd.get("nombre_completo") ||
        fd.get("nombre_cliente") ||
        fd.get("nombre") ||
        ""
      ).trim();

      const telefono_whatsapp = (
        fd.get("telefono_whatsapp") ||
        fd.get("telefono") ||
        fd.get("whatsapp") ||
        ""
      ).trim();

      const metodo_pago = (
        fd.get("metodo_pago") ||
        fd.get("metodoPago") ||
        fd.get("pago") ||
        ""
      ).trim() || null;

      const fecha_inicio = (
        fd.get("fecha_inicio") ||
        fd.get("fechaInicio") ||
        fd.get("fecha_ingreso") ||
        ""
      ).trim();

      const fecha_fin = (
        fd.get("fecha_fin") ||
        fd.get("fechaFin") ||
        fd.get("fecha_salida") ||
        ""
      ).trim();

      const notas_requerimientos = (
        fd.get("notas_requerimientos") ||
        fd.get("notas") ||
        fd.get("comentarios") ||
        ""
      ).trim() || null;

      if (!finca_id) {
        alert("Por favor selecciona una finca para realizar la reserva.");
        return;
      }

      if (!fecha_inicio || !fecha_fin || fecha_fin <= fecha_inicio) {
        alert("Verifica que las fechas de ingreso y salida sean válidas (salida posterior a ingreso).");
        return;
      }

      const cruce = hayCruceLocal(fecha_inicio, fecha_fin);
      if (cruce) {
        alert(`La finca ya está reservada del ${cruce.fecha_inicio} al ${cruce.fecha_fin}. Elige otras fechas.`);
        return;
      }

      await enviarAlBackend(
        "/reservas",
        {
          finca_id: Number(finca_id),
          nombre_completo,
          telefono_whatsapp,
          metodo_pago,
          fecha_inicio,
          fecha_fin,
          notas_requerimientos
        },
        "fin-reserva.html"
      );
    });
  }

  const formPqrs = document.querySelector("#formPqrs, form[data-form='pqrs'], form[action*='pqrs']");
  if (formPqrs) {
    formPqrs.addEventListener("submit", async (e) => {
      e.preventDefault();
      const fd = new FormData(formPqrs);

      const tipo_documento = (
        fd.get("tipo_documento") ||
        fd.get("tipoDocumento") ||
        ""
      ).trim();

      const numero_documento = (
        fd.get("numero_documento") ||
        fd.get("numeroDocumento") ||
        fd.get("documento") ||
        ""
      ).trim();

      const numero_contacto = (
        fd.get("numero_contacto") ||
        fd.get("numeroContacto") ||
        fd.get("telefono") ||
        fd.get("contacto") ||
        ""
      ).trim();

      const comentario_opinion = (
        fd.get("comentario_opinion") ||
        fd.get("comentarioOpinion") ||
        fd.get("comentario") ||
        fd.get("opinion") ||
        fd.get("mensaje") ||
        ""
      ).trim();

      await enviarAlBackend(
        "/pqrs",
        {
          tipo_documento,
          numero_documento,
          numero_contacto,
          comentario_opinion
        },
        "pqrs-respuesta.html"
      );
    });
  }

  const formAsesoria = document.querySelector("#formAsesoria, form[data-form='asesoria'], form[action*='asesoria']");
  if (formAsesoria) {
    formAsesoria.addEventListener("submit", async (e) => {
      e.preventDefault();
      const fd = new FormData(formAsesoria);

      const nombre_completo = (
        fd.get("nombre_completo") ||
        fd.get("nombre") ||
        ""
      ).trim();

      const telefono_whatsapp = (
        fd.get("telefono_whatsapp") ||
        fd.get("telefono") ||
        fd.get("whatsapp") ||
        ""
      ).trim();

      const huespedesRaw = fd.get("numero_huespedes") || fd.get("huespedes") || "";
      const numero_huespedes =
        huespedesRaw !== "" && Number.isFinite(Number(huespedesRaw))
          ? Number(huespedesRaw)
          : null;

      const municipio_preferido = (
        fd.get("municipio_preferido") ||
        fd.get("municipio") ||
        fd.get("destino") ||
        fd.get("ubicacion") ||
        ""
      ).trim() || null;

      const presupuesto_noche = (
        fd.get("presupuesto_noche") ||
        fd.get("presupuesto") ||
        ""
      ).trim() || null;

      const notas_requerimientos = (
        fd.get("notas_requerimientos") ||
        fd.get("notas") ||
        fd.get("comentarios") ||
        ""
      ).trim() || null;

      await enviarAlBackend(
        "/asesorias",
        {
          nombre_completo,
          telefono_whatsapp,
          numero_huespedes,
          municipio_preferido,
          presupuesto_noche,
          notas_requerimientos
        },
        "asesoria-respuesta.html"
      );
    });
  }
});