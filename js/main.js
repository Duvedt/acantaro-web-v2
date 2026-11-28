document.addEventListener("DOMContentLoaded", () => {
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

  // Catálogo de 12 propiedades con filtrado por URL y mapa interactivo
  const propiedadesGrid = document.getElementById("propiedadesGrid");
  const modalBody = document.getElementById("modalPropiedadBody");
  const modalEl = document.getElementById("detallePropiedadModal");
  const estadoFiltro = document.getElementById("estadoFiltro");

  if (propiedadesGrid) {
    const fincas = [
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

    const fincasFiltradas = fincas.filter((finca) => {
      const cumpleUbicacion =
        filtroUbicacion === "todos" || finca.ciudadKey === filtroUbicacion;
      const cumpleFecha =
        filtroFecha === "cualquiera" || finca.temporada === filtroFecha;
      const cumpleHuespedes =
        filtroHuespedes === "cualquiera" || finca.huespedes >= Number(filtroHuespedes);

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
                    <p class="fs-5 fw-bold text-acantaro-green mb-0">$${finca.noche} COP <span class="fs-6 fw-normal text-muted">/ noche</span></p>
                  </div>
                  <div class="d-flex gap-2 mt-3 pt-2 border-top">
                    <button type="button" class="btn btn-soft-peach flex-fill btn-ver-detalle" data-id="${finca.id}">
                      Ver detalle
                    </button>
                    <a href="reserva.html" class="btn btn-acantaro-green flex-fill text-center">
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

      const finca = fincas.find((f) => f.id === Number(btn.dataset.id));
      if (!finca) return;

      const delta = 0.015;
      const bbox = `${finca.lon - delta}%2C${finca.lat - delta}%2C${finca.lon + delta}%2C${finca.lat + delta}`;
      const mapUrl = `https://www.openstreetmap.org/export/embed.html?bbox=${bbox}&layer=mapnik&marker=${finca.lat}%2C${finca.lon}`;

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
                <p class="mb-1 fs-4 fw-medium text-dark">${finca.total} COP</p>
                <p class="mb-1 fs-5 text-dark">${finca.noche} / noche</p>
                <p class="mb-3 fs-5 text-secondary">Cancelación gratuita</p>
                <p class="fw-semibold text-dark mb-2">Ubicación:</p>
                <iframe
                  title="Mapa de ${finca.titulo}"
                  src="${mapUrl}"
                  class="map-preview mb-4"
                  loading="lazy">
                </iframe>
              </div>
              <div class="d-flex justify-content-between gap-3 pt-2">
                <button type="button" class="btn btn-soft-peach flex-fill" data-bs-dismiss="modal">Seguir viendo</button>
                <a href="reserva.html" class="btn btn-acantaro-green flex-fill text-center">Reservar</a>
              </div>
            </div>
          </div>
        </div>
      `;

      const modalInstance = bootstrap.Modal.getOrCreateInstance(modalEl);
      modalInstance.show();
    });
  }
});