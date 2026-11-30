"use strict";
const states = ["Nueva", "En proceso", "Resuelta"];
const priorities = ["Alta", "Media", "Baja"];
const categories = ["Outlook", "Teams", "Accesos", "Office"];
const seed = [
  {id:106,title:"Outlook no sincroniza tras migración",category:"Outlook",priority:"Alta",state:"En proceso",notes:"El buzón responde desde la web. Falta verificar el perfil local de Outlook y comparar la sincronización de carpetas."},
  {id:105,title:"Error al iniciar sesión en Teams",category:"Teams",priority:"Media",state:"Nueva",notes:"El mensaje de error aparece en el equipo de escritorio. Pendiente probar el acceso desde la web."},
  {id:104,title:"Permisos para una carpeta de SharePoint",category:"Accesos",priority:"Media",state:"En proceso",notes:"Se confirmó qué carpeta requiere acceso. Pendiente validar la autorización con la persona responsable."},
  {id:103,title:"Plantilla de Excel con fórmulas dañadas",category:"Office",priority:"Baja",state:"Resuelta",notes:"Se corrigieron las referencias y se probaron con valores de ejemplo."},
  {id:102,title:"Buzón compartido no aparece en Outlook",category:"Outlook",priority:"Alta",state:"Nueva",notes:"Pendiente verificar si el acceso al buzón ya fue concedido."},
  {id:101,title:"Micrófono sin audio en reuniones",category:"Teams",priority:"Baja",state:"Resuelta",notes:"Se seleccionó el dispositivo correcto y se confirmó el audio en una llamada de prueba."}
];
const initialActivity = [
  {title:"Se resolvió la incidencia #103",detail:"Plantilla de Excel con fórmulas dañadas"},
  {title:"Se inició el diagnóstico de #106",detail:"Outlook no sincroniza tras migración"}
];
const key = "mesa-clara-demo-v1";
const $ = id => document.getElementById(id);
const knownTicket = ticket => ticket && Number.isSafeInteger(ticket.id) && typeof ticket.title === "string"
  && categories.includes(ticket.category) && priorities.includes(ticket.priority)
  && states.includes(ticket.state) && typeof ticket.notes === "string";
function fresh() {return {tickets:seed.map(ticket => ({...ticket})), activity:initialActivity.map(activity => ({...activity}))};}
function load() {
  try {
    const data = JSON.parse(localStorage.getItem(key));
    if (data && Array.isArray(data.tickets) && data.tickets.every(knownTicket) && Array.isArray(data.activity)
      && data.activity.every(entry => entry && typeof entry.title === "string" && typeof entry.detail === "string")) return data;
  } catch {}
  return fresh();
}
let data = load();

const sampleCases = {
  106: {owner:"Soporte L2", deadline:"Hoy, 11:00", reportedAt:"09:12", checkedAt:"09:45", report:"Tras la migración, el buzón abre en la web. Outlook de escritorio no recibe mensajes nuevos."},
  105: {owner:"Soporte L1", deadline:"Hoy, 15:30", reportedAt:"10:22", checkedAt:"10:30", report:"Teams solicita iniciar sesión en medio de las reuniones."},
  104: {owner:"Soporte L1", deadline:"Mañana, 10:00", reportedAt:"08:20", checkedAt:"08:45", report:"Dos personas del equipo no pueden abrir la carpeta compartida."},
  103: {owner:"Soporte L1", reportedAt:"08:05", checkedAt:"08:30", report:"El total semanal mostraba un error al añadir nuevas filas."},
  102: {owner:"Soporte L2", deadline:"Hoy, 12:00"},
  101: {owner:"Soporte L1"}
};
const labels = {"Nueva":"Nueva", "En proceso":"En diagnóstico", "Resuelta":"Resuelta"};
const stateTime = new Intl.DateTimeFormat("es", {hour:"2-digit", minute:"2-digit"});
let selected = 106;
let view = "open";
let feedback = "";

function append(parent, tag, value, className) {
  const node = document.createElement(tag);
  if (value !== undefined) node.textContent = value;
  if (className) node.className = className;
  parent.append(node);
  return node;
}

function save(message) {
  try {
    localStorage.setItem(key, JSON.stringify(data));
    feedback = message;
  } catch {
    feedback = message + " Los datos se conservarán durante esta sesión.";
  }
  $("announcement").textContent = feedback;
}

function recordActivity(title, ticket) {
  data.activity.unshift({title, detail:ticket.title});
  data.activity = data.activity.slice(0, 12);
}

function render(detailUnchanged = false) {
  const open = data.tickets.filter(ticket => ticket.state !== "Resuelta");
  const closed = data.tickets.filter(ticket => ticket.state === "Resuelta");
  const query = $("query").value.trim().toLocaleLowerCase("es");
  const status = $("status-filter").value;
  const priority = $("priority-filter").value;
  const visible = (view === "open" ? open : closed).filter(ticket =>
    (!query || (ticket.title + " #" + ticket.id).toLocaleLowerCase("es").includes(query)) &&
    (!status || status === ticket.state) && (!priority || priority === ticket.priority)
  );
  const item = visible.find(ticket => ticket.id === selected) ?? visible[0];
  const sameTicket = selected === item?.id;
  selected = item?.id;
  $("open-count").textContent = open.length;
  $("closed-count").textContent = closed.length;
  $("count-label").textContent = visible.length === 1 ? "1 caso" : visible.length + " casos";
  $("mc-inbox-heading").textContent = view === "open" ? "Incidencias abiertas" : "Incidencias resueltas";
  for (const button of document.querySelectorAll("[data-view]")) {
    button.setAttribute("aria-pressed", String(button.dataset.view === view));
  }
  const list = $("tickets");
  list.replaceChildren();
  if (!visible.length) append(list, "p", "No hay incidencias que coincidan con esta vista.", "mc-empty");
  for (const ticket of visible) {
    const button = append(list, "button", undefined, "mc-ticket");
    button.type = "button";
    button.id = "ticket-" + ticket.id;
    button.setAttribute("aria-pressed", String(ticket.id === selected));
    const meta = append(button, "span", undefined, "mc-ticket-meta");
    append(meta, "span", "#" + ticket.id + " · " + ticket.category);
    if (ticket.priority === "Alta" && ticket.state !== "Resuelta") append(meta, "span", "Prioridad alta", "mc-priority");
    append(button, "span", ticket.title, "mc-ticket-title");
    const foot = append(button, "span", undefined, "mc-ticket-foot");
    append(foot, "span", labels[ticket.state]);
    if (ticket.state !== "Resuelta" && sampleCases[ticket.id]?.deadline) append(foot, "span", sampleCases[ticket.id].deadline);
    button.addEventListener("click", () => {
      selected = ticket.id;
      feedback = "";
      render();
      if (window.matchMedia("(max-width: 575px)").matches) $("ticket-heading")?.focus();
      else $("ticket-" + ticket.id)?.focus();
    });
  }
  if (!detailUnchanged || !sameTicket) renderDetail(item);
  const activity = $("recent-activity");
  const totals = $("category-totals");
  activity.replaceChildren();
  totals.replaceChildren();
  for (const entry of data.activity.slice(0, 4)) append(activity, "li", entry.title + " · " + entry.detail);
  for (const category of categories) {
    append(totals, "li", category + " · " + data.tickets.filter(ticket => ticket.category === category).length);
  }
}

function renderDetail(ticket) {
  const detail = $("detail");
  detail.replaceChildren();
  if (!ticket) {
    append(detail, "p", "Selecciona otra vista o cambia los filtros para encontrar un caso.", "mc-secondary");
    return;
  }
  const sample = sampleCases[ticket.id] ?? {};
  const context = append(detail, "div", undefined, "mc-context");
  append(context, "span", "#" + ticket.id + " · " + ticket.category);
  append(context, "span", labels[ticket.state], "mc-status");
  const heading = append(detail, "h2", ticket.title);
  heading.id = "ticket-heading";
  heading.tabIndex = -1;
  if (feedback) append(detail, "p", feedback, "mc-feedback");
  const properties = append(detail, "dl", undefined, "mc-properties");
  for (const [label, value] of [
    ["Responsable", sample.owner ?? "Por asignar"],
    ["Prioridad", ticket.priority],
    ["Plazo de atención", ticket.state === "Resuelta" ? "Cerrado" : sample.deadline ?? "Sin programar"]
  ]) {
    const group = append(properties, "div");
    append(group, "dt", label);
    append(group, "dd", value);
  }
  append(detail, "h3", "Historial del caso");
  const log = append(detail, "ol", undefined, "mc-log");
  const history = [["Reporte recibido", ticket.report ?? sample.report ?? "", sample.reportedAt]];
  if (ticket.notes) history.push(["Revisión registrada", ticket.notes, sample.checkedAt]);
  if (Array.isArray(ticket.history)) {
    history.push(...ticket.history.filter(entry => entry && typeof entry.label === "string" && typeof entry.text === "string")
      .map(entry => [entry.label, entry.text, entry.time]));
  }
  for (const [label, content, time] of history) {
    const step = append(log, "li");
    append(step, "span", label + (time ? " · " + time : ""));
    if (content) append(step, "p", content);
  }

  if (ticket.state === "Resuelta") {
    const reopen = append(detail, "button", "Reabrir incidencia", "mc-quiet");
    reopen.type = "button";
    reopen.addEventListener("click", () => updateTicket(ticket, "En proceso", ""));
    return;
  }
  const form = append(detail, "form", undefined, "mc-update");
  const noteLabel = append(form, "label", "Nota técnica");
  const note = append(noteLabel, "textarea");
  note.placeholder = "¿Qué cambiaste y cómo lo comprobaste?";
  note.maxLength = 700;
  const stateLabel = append(form, "label", "Estado", "mc-state");
  const state = append(stateLabel, "select");
  for (const value of ["Nueva", "En proceso"]) append(state, "option", labels[value]).value = value;
  state.value = ticket.state;
  const error = append(form, "p", undefined, "mc-error");
  error.setAttribute("role", "alert");
  error.hidden = true;
  const actions = append(form, "div", undefined, "mc-actions");
  append(actions, "button", "Guardar nota", "mc-quiet").type = "submit";
  const resolve = append(actions, "button", "Resolver incidencia", "mc-action");
  resolve.type = "submit";
  form.addEventListener("submit", event => {
    event.preventDefault();
    const nextState = event.submitter === resolve ? "Resuelta" : state.value;
    const text = note.value.trim();
    if (!text && (nextState === ticket.state || nextState === "Resuelta")) {
      error.textContent = nextState === "Resuelta" ? "Escribe qué se hizo para resolver el caso." : "Escribe una nota o cambia el estado.";
      error.hidden = false;
      note.focus();
      return;
    }
    updateTicket(ticket, nextState, text);
  });
}

function reveal(ticket) {
  selected = ticket.id;
  view = ticket.state === "Resuelta" ? "closed" : "open";
  $("query").value = $("status-filter").value = $("priority-filter").value = "";
  render();
  $("ticket-heading")?.focus();
}

function updateTicket(ticket, nextState, note) {
  const changed = nextState !== ticket.state;
  const label = changed ? (nextState === "Resuelta" ? "Resolución" : "Estado actualizado a " + labels[nextState]) : "Nota de seguimiento";
  if (!Array.isArray(ticket.history)) ticket.history = [];
  ticket.history.push({label, text:note, time:stateTime.format(new Date())});
  ticket.state = nextState;
  recordActivity(label + " · #" + ticket.id, ticket);
  save(changed ? "Estado actualizado a " + labels[nextState].toLocaleLowerCase("es") + "." : "Nota guardada en el historial.");
  reveal(ticket);
}

for (const button of document.querySelectorAll("[data-view]")) {
  button.addEventListener("click", () => {
    view = button.dataset.view;
    $("status-filter").value = "";
    feedback = "";
    render();
  });
}
$("query").addEventListener("input", () => render(true));
$("status-filter").addEventListener("change", () => {
  const value = $("status-filter").value;
  if (value) view = value === "Resuelta" ? "closed" : "open";
  render();
});
$("priority-filter").addEventListener("change", () => render(true));

$("new-ticket").addEventListener("click", () => {
  $("new-form").reset();
  $("subject").setCustomValidity("");
  $("new-dialog").showModal();
  $("subject").focus();
});
$("cancel-new").addEventListener("click", () => $("new-dialog").close());
$("new-form").addEventListener("submit", event => {
  event.preventDefault();
  const subject = $("subject");
  const title = subject.value.trim();
  if (!title) {
    subject.setCustomValidity("Escribe un asunto para la incidencia.");
    subject.reportValidity();
    return;
  }
  const ticket = {
    id: data.tickets.reduce((max, entry) => Math.max(max, entry.id), 100) + 1,
    title, category:$("category").value, priority:$("priority").value,
    state:"Nueva", report:$("report").value.trim(), notes:"", history:[]
  };
  data.tickets.unshift(ticket);
  recordActivity("Se creó la incidencia #" + ticket.id, ticket);
  $("new-dialog").close();
  save("Incidencia creada.");
  reveal(ticket);
});
$("subject").addEventListener("input", event => event.currentTarget.setCustomValidity(""));
$("reset").addEventListener("click", () => {
  $("reset-dialog").returnValue = "";
  $("reset-dialog").showModal();
});
$("reset-dialog").addEventListener("close", () => {
  if ($("reset-dialog").returnValue !== "reset") return;
  data = fresh();
  save("Demo restablecida.");
  reveal(data.tickets[0]);
});
document.querySelector('a[href="#actividad"]').addEventListener("click", () => { $("actividad").open = true; });
render();
