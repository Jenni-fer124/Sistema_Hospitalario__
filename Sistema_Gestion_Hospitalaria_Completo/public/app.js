const $ = (s) => document.querySelector(s);

let token = sessionStorage.getItem("hospital_token"),
  me = null,
  editing = null,
  resource = null;

// Tipos de campo: [nombre, etiqueta, tipo, requerido, opciones]
// El tipo "ref" muestra una lista desplegable con datos de otro módulo
// (en opciones va el nombre del módulo: "pacientes", "medicos", etc.)
const cfg = {
  pacientes: {
    title: "Pacientes",
    id: "id_paciente",
    cols: [
      "id_paciente",
      "nombres",
      "apellidos",
      "fecha_nacimiento",
      "sexo",
      "telefono",
      "correo",
    ],
    fields: [
      ["nombres", "Nombres", "text", 1],
      ["apellidos", "Apellidos", "text", 1],
      ["fecha_nacimiento", "Nacimiento", "date"],
      [
        "sexo",
        "Sexo",
        "select",
        0,
        ["Femenino", "Masculino", "Otro", "No especificado"],
      ],
      ["telefono", "Teléfono", "text"],
      ["correo", "Correo", "email"],
      ["direccion", "Dirección", "textarea"],
    ],
  },

  especialidades: {
    title: "Especialidades",
    id: "id_especialidad",
    cols: ["id_especialidad", "nombre", "descripcion"],
    fields: [
      ["nombre", "Nombre", "text", 1],
      ["descripcion", "Descripción", "textarea"],
    ],
  },

  medicos: {
    title: "Médicos",
    id: "id_medico",
    cols: [
      "id_medico",
      "nombres",
      "apellidos",
      "cedula_profesional",
      "correo",
      "telefono",
      "id_especialidad",
      "activo",
    ],
    fields: [
      ["nombres", "Nombres", "text", 1],
      ["apellidos", "Apellidos", "text", 1],
      ["cedula_profesional", "Cédula", "text"],
      ["correo", "Correo", "email"],
      ["telefono", "Teléfono", "text"],
      ["id_especialidad", "Especialidad", "ref", 1, "especialidades"],
      ["activo", "Activo", "checkbox"],
    ],
  },

  citas: {
    title: "Citas médicas",
    id: "id_cita",
    cols: [
      "id_cita",
      "id_paciente",
      "id_medico",
      "fecha_hora",
      "motivo",
      "estado",
    ],
    fields: [
      ["id_paciente", "Paciente", "ref", 1, "pacientes"],
      ["id_medico", "Médico", "ref", 1, "medicos"],
      ["fecha_hora", "Fecha y hora", "datetime-local", 1],
      ["motivo", "Motivo", "text", 1],
      [
        "estado",
        "Estado",
        "select",
        1,
        ["Programada", "Confirmada", "En atención", "Completada", "Cancelada"],
      ],
      ["observaciones", "Observaciones", "textarea"],
    ],
  },

  historial: {
    title: "Historial clínico",
    id: "id_registro",
    cols: [
      "id_registro",
      "id_paciente",
      "id_medico",
      "id_cita",
      "fecha_registro",
      "diagnostico",
      "tratamiento",
    ],
    fields: [
      ["id_paciente", "Paciente", "ref", 1, "pacientes"],
      ["id_medico", "Médico", "ref", 1, "medicos"],
      ["id_cita", "Cita relacionada (opcional)", "ref", 0, "citas"],
      ["diagnostico", "Diagnóstico", "textarea", 1],
      ["tratamiento", "Tratamiento", "textarea"],
      ["notas", "Notas", "textarea"],
    ],
  },
};

// =============================
// API
// =============================

async function api(path, opt = {}) {
  let h = {
    "Content-Type": "application/json",
    ...(opt.headers || {}),
  };

  if (token) h.Authorization = "Bearer " + token;

  let r = await fetch("/api" + path, {
    ...opt,
    headers: h,
  });

  let d = await r.json().catch(() => ({}));

  if (!r.ok) throw Error(d.error || "Error " + r.status);

  return d;
}

// =============================
// UTILIDADES
// =============================

function esc(v) {
  return String(v ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;",
      })[c],
  );
}

function toast(t) {
  $("#toast").textContent = t;
  $("#toast").classList.add("show");

  setTimeout(() => {
    $("#toast").classList.remove("show");
  }, 3200);
}

function toLocalDateTime(value) {
  if (!value) return "";

  const d = new Date(value);

  if (Number.isNaN(d.getTime())) return "";

  const p = (n) => String(n).padStart(2, "0");

  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
}

function fmtFecha(value) {
  if (!value) return "—";

  const d = new Date(value);

  if (Number.isNaN(d.getTime())) return String(value);

  return d.toLocaleString("es-MX", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

// =============================
// REFERENCIAS ENTRE MÓDULOS
// (pacientes, médicos, citas, especialidades)
// =============================

const refs = { pacientes: [], medicos: [], citas: [], especialidades: [] };

// Qué listas necesita cada pantalla para mostrar nombres en vez de IDs
const necesita = {
  medicos: ["especialidades"],
  citas: ["pacientes", "medicos", "especialidades"],
  historial: ["pacientes", "medicos", "especialidades", "citas"],
};

// Columna (clave foránea) -> módulo al que apunta
const colRef = {
  id_paciente: "pacientes",
  id_medico: "medicos",
  id_especialidad: "especialidades",
  id_cita: "citas",
};

async function cargarRefs(lista) {
  const res = await Promise.all(lista.map((k) => api("/" + k)));

  lista.forEach((k, i) => (refs[k] = res[i]));
}

const nombreCompleto = (p) => `${p.nombres ?? ""} ${p.apellidos ?? ""}`.trim();

const nombreEspecialidad = (m) =>
  refs.especialidades.find(
    (e) => String(e.id_especialidad) === String(m.id_especialidad),
  )?.nombre;

const refCfg = {
  pacientes: {
    id: "id_paciente",
    placeholder: "Selecciona un paciente",
    corto: (p) => nombreCompleto(p),
    label: (p) => `${nombreCompleto(p)} (#${p.id_paciente})`,
    ordenar: true,
  },
  medicos: {
    id: "id_medico",
    placeholder: "Selecciona un médico",
    corto: (m) => `Dr(a). ${nombreCompleto(m)}`,
    label: (m) => {
      const esp = nombreEspecialidad(m);

      return `Dr(a). ${nombreCompleto(m)}${esp ? " — " + esp : ""}`;
    },
    ordenar: true,
  },
  especialidades: {
    id: "id_especialidad",
    placeholder: "Selecciona una especialidad",
    corto: (e) => e.nombre,
    label: (e) => e.nombre,
    ordenar: true,
  },
  citas: {
    id: "id_cita",
    placeholder: "Sin cita asociada",
    corto: (c) => `${fmtFecha(c.fecha_hora)} — ${c.motivo ?? ""}`,
    label: (c) => `${fmtFecha(c.fecha_hora)} — ${c.motivo ?? ""} (${c.estado ?? ""})`,
    ordenar: false,
  },
};

function opcionesRef(recurso, val, filtro) {
  const rc = refCfg[recurso];

  let lista = refs[recurso] || [];

  if (filtro) lista = lista.filter(filtro);

  const items = lista.map((x) => ({ id: x[rc.id], texto: rc.label(x) }));

  if (rc.ordenar) items.sort((a, b) => a.texto.localeCompare(b.texto, "es"));

  return (
    `<option value="">${esc(rc.placeholder)}</option>` +
    items
      .map(
        (i) =>
          `<option value="${esc(i.id)}" ${
            String(i.id) === String(val) ? "selected" : ""
          }>${esc(i.texto)}</option>`,
      )
      .join("")
  );
}

// Texto que se muestra en las tablas en lugar del ID
function textoRef(recurso, id) {
  if (id === null || id === undefined || id === "") return "—";

  const rc = refCfg[recurso];

  const item = (refs[recurso] || []).find((x) => String(x[rc.id]) === String(id));

  return item ? rc.corto(item) : "#" + id;
}

// =============================
// LOGIN Y VISTAS
// =============================

function loginView() {
  $("#login").classList.remove("hidden");
  $("#app").classList.add("hidden");
}

function appView() {
  $("#login").classList.add("hidden");
  $("#app").classList.remove("hidden");

  $("#user").innerHTML =
    "<b>" + esc(me.nombre) + "</b><br>" + esc(me.rol);
}

$("#login-form").onsubmit = async (e) => {
  e.preventDefault();

  $("#login-error").textContent = "";

  try {
    let d = await api("/auth/login", {
      method: "POST",
      body: JSON.stringify({
        email: $("#email").value,
        password: $("#password").value,
      }),
    });

    token = d.access_token;

    sessionStorage.setItem("hospital_token", token);

    me = d.user;

    appView();

    await render("dashboard");
  } catch (x) {
    $("#login-error").textContent = x.message;
  }
};

$("#logout").onclick = () => {
  token = null;
  me = null;

  sessionStorage.removeItem("hospital_token");

  loginView();
};

$("#nav").onclick = (e) => {
  let b = e.target.closest("[data-view]");

  if (b) render(b.dataset.view);
};

// =============================
// NAVEGACIÓN
// =============================

async function render(v) {
  const titles = {
    dashboard: "Resumen",
    logs: "Actividad",
    notificaciones: "Notificaciones",
  };

  $("#title").textContent =
    cfg[v]?.title || titles[v] || "Sistema Hospitalario";

  $("#content").innerHTML =
    '<div class="panel">Cargando información...</div>';

  try {
    if (v === "dashboard") return await dashboard();

    if (v === "logs") return await logs();

    if (v === "notificaciones") return await notifications();

    if (cfg[v]) return await table(v);

    $("#content").innerHTML =
      '<div class="panel">Apartado no disponible.</div>';

  } catch (e) {
    $("#content").innerHTML =
      '<div class="panel"><b>No se pudo cargar la información.</b><p>' +
      esc(e.message) +
      '</p><button id="retry">Reintentar</button></div>';

    $("#retry").onclick = () => render(v);
  }
}

// =============================
// DASHBOARD
// =============================

async function dashboard() {
  let d = await api("/dashboard");

  $("#content").innerHTML =
    '<div class="cards">' +
    Object.entries(d.counts)
      .map(
        ([k, n]) =>
          '<div class="card"><span>' +
          esc(cfg[k].title) +
          "</span><strong>" +
          n +
          "</strong></div>",
      )
      .join("") +
    '</div><div class="panel"><h3>Próximas citas</h3>' +

    (d.upcoming.length
      ? "<table><tr><th>Fecha</th><th>Motivo</th><th>Estado</th></tr>" +

        d.upcoming
          .map(
            (x) =>
              "<tr><td>" +
              esc(fmtFecha(x.fecha_hora)) +
              "</td><td>" +
              esc(x.motivo) +
              "</td><td>" +
              esc(x.estado) +
              "</td></tr>",
          )
          .join("") +

        "</table>"

      : '<div class="empty">No hay próximas citas.</div>') +

    "</div>";
}

// =============================
// TABLAS
// =============================

const etiquetasCol = {
  id_paciente: "Paciente",
  id_medico: "Médico",
  id_cita: "Cita",
  id_especialidad: "Especialidad",
  fecha_hora: "Fecha y hora",
  fecha_registro: "Fecha de registro",
};

const columnasLargas = ["diagnostico", "tratamiento", "motivo", "descripcion"];

function celda(c, y, x) {
  const v = x[y];

  // Claves foráneas -> nombre en lugar de ID
  if (y !== c.id && colRef[y]) {
    return "<td>" + esc(textoRef(colRef[y], v)) + "</td>";
  }

  if (y === "fecha_hora" || y === "fecha_registro") {
    return "<td>" + esc(fmtFecha(v)) + "</td>";
  }

  if (y === "activo") {
    return `<td><span class="estado ${v ? "activo" : "inactivo"}">${
      v ? "Activo" : "Inactivo"
    }</span></td>`;
  }

  if (columnasLargas.includes(y) && v && String(v).length > 50) {
    return (
      '<td title="' + esc(v) + '">' + esc(String(v).slice(0, 50)) + "…</td>"
    );
  }

  return "<td>" + esc(v) + "</td>";
}

async function table(k) {
  let c = cfg[k],
    rows = await api("/" + k);

  await cargarRefs(necesita[k] || []);

  $("#content").innerHTML =
    '<div class="pagehead"><div><h2>' +
    c.title +
    '</h2><p>Administración de registros</p></div><button id="add">+ Nuevo</button></div><div class="panel tablewrap">' +

    (rows.length
      ? "<table><tr>" +

        c.cols
          .map(
            (x) =>
              "<th>" +
              esc(
                x !== c.id && etiquetasCol[x]
                  ? etiquetasCol[x]
                  : x.replaceAll("_", " "),
              ) +
              "</th>",
          )
          .join("") +

        "<th>Acciones</th></tr>" +

        rows
          .map(
            (x) =>
              "<tr>" +

              c.cols.map((y) => celda(c, y, x)).join("") +

              '<td><div class="actions"><button class="secondary edit" data-id="' +
              esc(x[c.id]) +
              '">Editar</button>' +

              (me.rol === "administrador"
                ? '<button class="danger del" data-id="' +
                  esc(x[c.id]) +
                  '">Eliminar</button>'
                : "") +

              "</div></td></tr>",
          )
          .join("") +

        "</table>"

      : '<div class="empty">No hay registros.</div>') +

    "</div>";

  $("#add").onclick = () => openForm(k);

  document.querySelectorAll(".edit").forEach(
    (b) =>
      (b.onclick = () =>
        openForm(
          k,
          rows.find((x) => String(x[c.id]) === b.dataset.id),
        )),
  );

  document.querySelectorAll(".del").forEach(
    (b) =>
      (b.onclick = async () => {
        if (confirm("¿Eliminar este registro?")) {
          try {
            await api("/" + k + "/" + b.dataset.id, {
              method: "DELETE",
            });

            toast("Eliminado");

            await render(k);
          } catch (e) {
            toast(e.message);
          }
        }
      }),
  );
}

// =============================
// FORMULARIOS
// =============================

// En el historial: al elegir paciente se listan solo SUS citas, y al
// elegir una cita se completan solos el paciente y el médico.
function enlazarHistorial(row) {
  const f = $("#record-form").elements;

  const selP = f.id_paciente,
    selM = f.id_medico,
    selC = f.id_cita;

  const pintarCitas = (idCita) => {
    const idP = selP.value;

    selC.disabled = !idP;

    selC.innerHTML = opcionesRef(
      "citas",
      idCita,
      (c) => idP && String(c.id_paciente) === idP,
    );
  };

  selP.onchange = () => pintarCitas("");

  selC.onchange = () => {
    const cita = refs.citas.find((x) => String(x.id_cita) === selC.value);

    if (!cita) return;

    selP.value = String(cita.id_paciente);

    const idM = String(cita.id_medico);

    if (![...selM.options].some((o) => o.value === idM)) {
      const m = refs.medicos.find((x) => String(x.id_medico) === idM);

      if (m) selM.add(new Option(refCfg.medicos.label(m), idM));
    }

    selM.value = idM;
  };

  pintarCitas(row?.id_cita ?? "");
}

async function openForm(k, row) {
  resource = k;

  editing = row?.[cfg[k].id] ?? null;

  try {
    await cargarRefs(necesita[k] || []);
  } catch (e) {
    return toast(e.message);
  }

  $("#dlg-title").textContent =
    (row ? "Editar " : "Nuevo ") + cfg[k].title;

  $("#form-error").textContent = "";

  $("#fields").innerHTML = cfg[k].fields
    .map(([n, l, t, req, opts]) => {
      let val = row?.[n] ?? "";

      // LISTAS DESPLEGABLES CON DATOS DE OTROS MÓDULOS
      if (t === "ref") {
        let filtro = null;

        // Solo médicos activos (más el que ya tenía el registro al editar)
        if (opts === "medicos") {
          filtro = (m) => m.activo || String(m.id_medico) === String(val);
        }

        // Las citas se rellenan según el paciente elegido (ver enlazarHistorial)
        if (opts === "citas") filtro = () => false;

        return (
          "<label" +
          (n === "id_cita" ? ' class="full"' : "") +
          ">" +
          esc(l) +
          '<select name="' +
          n +
          '" ' +
          (req ? "required" : "") +
          ">" +
          opcionesRef(opts, val, filtro) +
          "</select></label>"
        );
      }

      if (t === "checkbox") {
        return (
          "<label>" +
          l +
          '<input name="' +
          n +
          '" type="checkbox" ' +
          (val ? "checked" : "") +
          "></label>"
        );
      }

      if (t === "select") {
        return (
          "<label>" +
          l +
          '<select name="' +
          n +
          '" ' +
          (req ? "required" : "") +
          '><option value="">Selecciona</option>' +

          opts
            .map(
              (o) =>
                "<option value='" +
                esc(o) +
                "' " +
                (o === val ? "selected" : "") +
                ">" +
                esc(o) +
                "</option>",
            )
            .join("") +

          "</select></label>"
        );
      }

      if (t === "textarea") {
        return (
          '<label class="full">' +
          l +
          '<textarea name="' +
          n +
          '" ' +
          (req ? "required" : "") +
          ">" +
          esc(val) +
          "</textarea></label>"
        );
      }

      if (t === "datetime-local" && val) {
        val = toLocalDateTime(val);
      }

      return (
        "<label>" +
        l +
        '<input name="' +
        n +
        '" type="' +
        t +
        '" value="' +
        esc(val) +
        '" ' +
        (req ? "required" : "") +
        "></label>"
      );
    })
    .join("");

  if (k === "historial") enlazarHistorial(row);

  $("#dlg").showModal();
}

// =============================
// GUARDAR REGISTROS
// =============================

$("#cancel").onclick = () => $("#dlg").close();

$("#record-form").onsubmit = async (e) => {
  e.preventDefault();

  let c = cfg[resource],
    p = {};

  for (let [n, , t, req] of c.fields) {
    let el = e.target.elements[n];

    if (t === "checkbox") {
      p[n] = el.checked;

    } else if (el.value !== "") {
      p[n] = t === "number" || t === "ref" ? Number(el.value) : el.value;

    } else if (t === "ref" && !req) {
      // referencia opcional vacía (p. ej. cita en el historial)
      p[n] = null;
    }
  }

  try {
    await api(
      "/" + resource + (editing ? "/" + editing : ""),
      {
        method: editing ? "PUT" : "POST",
        body: JSON.stringify(p),
      },
    );

    $("#dlg").close();

    toast("Guardado correctamente");

    await render(resource);

  } catch (x) {
    $("#form-error").textContent = x.message;
  }
};

// =============================
// ACTIVIDAD
// =============================

async function logs() {
  let a = await api("/logs");

  $("#content").innerHTML =
    '<div class="panel tablewrap">' +

    (a.length
      ? "<table><tr><th>Usuario</th><th>Acción</th><th>Módulo</th><th>Descripción</th></tr>" +

        a
          .map(
            (x) =>
              "<tr><td>" +
              esc(x.usuario_nombre) +
              "</td><td>" +
              esc(x.accion) +
              "</td><td>" +
              esc(x.modulo) +
              "</td><td>" +
              esc(x.descripcion) +
              "</td></tr>",
          )
          .join("") +

        "</table>"

      : "Sin actividad registrada") +

    "</div>";
}

// =============================
// NOTIFICACIONES
// =============================

async function notifications() {
  let a = await api("/notificaciones");

  $("#content").innerHTML =
    '<div class="pagehead"><h2>Notificaciones</h2><button id="newnote">+ Crear</button></div><div class="panel">' +

    (a
      .map(
        (x) =>
          "<article><b>" +
          esc(x.titulo) +
          "</b><p>" +
          esc(x.mensaje) +
          "</p><hr></article>",
      )
      .join("") || "No hay notificaciones") +

    "</div>";

  $("#newnote").onclick = async () => {
    let titulo = prompt("Título");

    if (!titulo) return;

    let mensaje = prompt("Mensaje");

    if (!mensaje) return;

    try {
      await api("/notificaciones", {
        method: "POST",
        body: JSON.stringify({
          titulo,
          mensaje,
        }),
      });

      await notifications();

      toast("Notificación creada");

    } catch (e) {
      toast(e.message);
    }
  };
}

// =============================
// INICIAR SISTEMA
// =============================

async function init() {
  if (!token) return loginView();

  try {
    me = (await api("/auth/me")).user;

    appView();

    await render("dashboard");

  } catch (e) {
    sessionStorage.removeItem("hospital_token");

    token = null;
    me = null;

    loginView();
  }
}

init();