"use strict";
const states = ["Nueva", "En proceso", "Resuelta"];
const priorities = ["Alta", "Media", "Baja"];
const categories = ["Outlook", "Teams", "Accesos", "Office"];
// Técnicos ficticios de la demo
const technicians = [
  {name:"Lucía Méndez", level:"L1"},
  {name:"Diego Romero", level:"L1"},
  {name:"Marta Ibáñez", level:"L2"},
  {name:"Pablo Herrera", level:"L2"}
];
const technicianNames = technicians.map(person => person.name);
const seed = [
  {id:106,owner:"Marta Ibáñez",title:"Outlook no sincroniza tras migración",category:"Outlook",priority:"Alta",state:"En proceso",notes:"El buzón responde desde la web. Falta verificar el perfil local de Outlook y comparar la sincronización de carpetas."},
  {id:105,owner:"Lucía Méndez",title:"Error al iniciar sesión en Teams",category:"Teams",priority:"Media",state:"Nueva",notes:"El mensaje de error aparece en el equipo de escritorio. Pendiente probar el acceso desde la web."},
  {id:104,owner:"Diego Romero",title:"Permisos para una carpeta de SharePoint",category:"Accesos",priority:"Media",state:"En proceso",notes:"Se confirmó qué carpeta requiere acceso. Pendiente validar la autorización con la persona responsable."},
  {id:103,owner:"Lucía Méndez",title:"Plantilla de Excel con fórmulas dañadas",category:"Office",priority:"Baja",state:"Resuelta",notes:"Se corrigieron las referencias y se probaron con valores de ejemplo."},
  {id:102,owner:"",title:"Buzón compartido no aparece en Outlook",category:"Outlook",priority:"Alta",state:"Nueva",notes:"Pendiente verificar si el acceso al buzón ya fue concedido."},
  {id:101,owner:"Diego Romero",title:"Micrófono sin audio en reuniones",category:"Teams",priority:"Baja",state:"Resuelta",notes:"Se seleccionó el dispositivo correcto y se confirmó el audio en una llamada de prueba."}
];
const seedOwners = Object.fromEntries(seed.map(ticket => [ticket.id, ticket.owner]));
const initialActivity = [
  {title:"Se resolvió la incidencia #103",detail:"Plantilla de Excel con fórmulas dañadas"},
  {title:"Se inició el diagnóstico de #106",detail:"Outlook no sincroniza tras migración"}
];
const key = "mesa-clara-demo-v1";
const meKey = "mesa-clara-tecnico";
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
  106: {created:-190, due:-20, reportedAt:"09:12", checkedAt:"09:45", report:"Tras la migración, el buzón abre en la web. Outlook de escritorio no recibe mensajes nuevos."},
  105: {created:-150, due:240, reportedAt:"10:22", checkedAt:"10:30", report:"Teams solicita iniciar sesión en medio de las reuniones."},
  104: {created:-1300, due:1500, reportedAt:"08:20", checkedAt:"08:45", report:"Dos personas del equipo no pueden abrir la carpeta compartida."},
  103: {created:-1500, resolved:-1320, reportedAt:"08:05", checkedAt:"08:30", report:"El total semanal mostraba un error al añadir nuevas filas."},
  102: {created:-60, due:35},
  101: {created:-2900, resolved:-2800}
};
const labels = {"Nueva":"Nueva", "En proceso":"En diagnóstico", "Resuelta":"Resuelta"};
const stateTime = new Intl.DateTimeFormat("es", {hour:"2-digit", minute:"2-digit"});
const weekday = new Intl.DateTimeFormat("es", {weekday:"long"});
// Los plazos de ejemplo se cuentan desde que se abre la demo, en minutos.
const loadedAt = Date.now();

function duration(minutes) {
  if (minutes < 60) return minutes + "\u00a0min";
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return hours + "\u00a0h" + (rest ? " " + rest + "\u00a0min" : "");
}

function dueInfo(ticket) {
  const due = sampleCases[ticket.id]?.due;
  if (ticket.state === "Resuelta" || due === undefined) return null;
  const at = new Date(loadedAt + due * 60000);
  const minutes = Math.round((at - Date.now()) / 60000);
  if (minutes < 0) return {text:"Vencido hace " + duration(-minutes), urgency:"overdue"};
  if (minutes <= 60) return {text:"Vence en " + duration(minutes), urgency:"soon"};
  const today = new Date();
  const days = Math.round((new Date(at).setHours(0, 0, 0, 0) - today.setHours(0, 0, 0, 0)) / 86400000);
  const day = days === 0 ? "Hoy" : days === 1 ? "Mañana" : weekday.format(at).replace(/^./, letter => letter.toUpperCase());
  return {text:day + ", " + stateTime.format(at), urgency:"ok"};
}

function ownerOf(ticket) {
  const owner = ticket.owner ?? seedOwners[ticket.id] ?? "";
  return technicianNames.includes(owner) ? owner : "";
}

function initials(name) {
  return name.split(" ").map(part => part[0]).join("").slice(0, 2).toUpperCase();
}

function appendOwner(parent, owner) {
  const node = append(parent, "span", undefined, "mc-owner");
  if (!owner) node.classList.add("is-none");
  append(node, "span", owner ? initials(owner) : "?", "mc-avatar").setAttribute("aria-hidden", "true");
  append(node, "span", owner || "Sin asignar");
  return node;
}

function fillOwnerOptions(select) {
  for (const person of technicians) {
    const option = append(select, "option", person.name + " (" + person.level + ")");
    option.value = person.name;
  }
}

// Quién usa la demo en este navegador: una preferencia personal, no un dato compartido.
let me = "";
try { me = localStorage.getItem(meKey) ?? ""; } catch {}
if (!technicianNames.includes(me)) me = "";

function assignTicket(ticket, owner) {
  ticket.owner = owner;
  if (!Array.isArray(ticket.history)) ticket.history = [];
  ticket.history.push({label:owner ? "Asignada a " + owner : "Asignación retirada", text:"", time:stateTime.format(new Date())});
  recordActivity(owner ? "La incidencia #" + ticket.id + " se asignó a " + owner : "La incidencia #" + ticket.id + " quedó sin asignar", ticket);
  save(owner ? "Asignada a " + owner + "." : "La incidencia quedó sin asignar.");
  render();
  $("owner-select")?.focus();
}

function timesOf(ticket) {
  const sample = sampleCases[ticket.id] ?? {};
  const created = ticket.createdAt ?? (sample.created === undefined ? null : loadedAt + sample.created * 60000);
  const resolved = ticket.state !== "Resuelta" ? null
    : ticket.resolvedAt ?? (sample.resolved === undefined ? null : loadedAt + sample.resolved * 60000);
  return {created, resolved};
}

function renderBars(list, rows, detail) {
  list.replaceChildren();
  const max = Math.max(1, ...rows.map(row => row.value));
  for (const row of rows) {
    const item = append(list, "li", undefined, "mc-bar-row");
    item.tabIndex = 0;
    item.setAttribute("aria-label", row.label + ": " + row.value + (row.note ? ". " + row.note : ""));
    append(item, "span", row.label, "mc-bar-label");
    const track = append(item, "span", undefined, "mc-bar-track");
    const bar = append(track, "span", undefined, "mc-bar");
    bar.style.width = (row.value / max * 100) + "%";
    if (!row.value) bar.style.minWidth = "0";
    append(item, "b", String(row.value), "mc-bar-value");
    if (row.note) append(item, "span", row.note, "mc-tip").setAttribute("aria-hidden", "true");
  }
  if (!rows.length) append(list, "li", detail, "mc-secondary");
}

function renderPanel() {
  const open = data.tickets.filter(ticket => ticket.state !== "Resuelta");
  const resolved = data.tickets.filter(ticket => ticket.state === "Resuelta");
  const urgency = open.map(ticket => dueInfo(ticket)?.urgency);
  const overdue = urgency.filter(value => value === "overdue").length;
  const soon = urgency.filter(value => value === "soon").length;
  const durations = resolved.map(timesOf).filter(time => time.created && time.resolved && time.resolved > time.created)
    .map(time => Math.round((time.resolved - time.created) / 60000));
  const average = durations.length ? Math.round(durations.reduce((sum, value) => sum + value, 0) / durations.length) : null;

  const kpis = $("kpis");
  kpis.replaceChildren();
  for (const [label, value, note, status] of [
    ["Casos abiertos", String(open.length), soon ? soon + (soon === 1 ? " vence" : " vencen") + " en menos de 1\u00a0h" : "Ninguno vence en la próxima hora"],
    ["Plazos vencidos", String(overdue), overdue ? "Atiéndelos primero" : "Todo dentro de plazo", overdue ? "overdue" : ""],
    ["Tiempo medio de resolución", average === null ? "Sin datos" : duration(average), durations.length === 1 ? "Según 1 caso resuelto" : "Según " + durations.length + " casos resueltos"],
    ["Casos resueltos", String(resolved.length), "De " + data.tickets.length + " en total"]
  ]) {
    const tile = append(kpis, "div", undefined, "mc-kpi");
    if (status) tile.dataset.status = status;
    append(tile, "dt", label);
    append(tile, "dd", value, "mc-kpi-value");
    append(tile, "dd", note, "mc-kpi-note");
  }

  const owners = new Map(technicianNames.map(name => [name, {value:0, overdue:0, high:0}]));
  for (const ticket of open) {
    const owner = ownerOf(ticket) || "Sin asignar";
    const entry = owners.get(owner) ?? {value:0, overdue:0, high:0};
    entry.value++;
    if (dueInfo(ticket)?.urgency === "overdue") entry.overdue++;
    if (ticket.priority === "Alta") entry.high++;
    owners.set(owner, entry);
  }
  const ownerRows = [...owners].map(([label, entry]) => ({label, value:entry.value,
    note:[entry.high && entry.high + " de prioridad alta", entry.overdue && entry.overdue + (entry.overdue === 1 ? " vencido" : " vencidos")].filter(Boolean).join(", ")}))
    .sort((a, b) => b.value - a.value || a.label.localeCompare(b.label, "es"));
  renderBars($("owner-totals"), ownerRows, "No hay casos abiertos.");

  const categoryRows = categories.map(category => {
    const tickets = data.tickets.filter(ticket => ticket.category === category);
    const openCount = tickets.filter(ticket => ticket.state !== "Resuelta").length;
    return {label:category, value:tickets.length, note:openCount + (openCount === 1 ? " abierto" : " abiertos") + ", " + (tickets.length - openCount) + (tickets.length - openCount === 1 ? " resuelto" : " resueltos")};
  }).sort((a, b) => b.value - a.value || categories.indexOf(a.label) - categories.indexOf(b.label));
  renderBars($("category-totals"), categoryRows, "No hay incidencias.");
}

const priorityRank = {"Alta":0, "Media":1, "Baja":2};

function dueAt(ticket) {
  const due = sampleCases[ticket.id]?.due;
  return ticket.state === "Resuelta" || due === undefined ? Infinity : loadedAt + due * 60000;
}

function createdAt(ticket) {
  return timesOf(ticket).created ?? ticket.id;
}

// Urgencia: primero lo que vence antes (lo vencido queda arriba), después la
// prioridad y, por último, lo más reciente. Las resueltas, de la más reciente a la más antigua.
function compareTickets(a, b, order) {
  if (a.state === "Resuelta" && b.state === "Resuelta") {
    return (timesOf(b).resolved ?? 0) - (timesOf(a).resolved ?? 0) || b.id - a.id;
  }
  if (order === "urgency") {
    const byDue = dueAt(a) - dueAt(b);
    if (byDue) return byDue;
    const byPriority = priorityRank[a.priority] - priorityRank[b.priority];
    if (byPriority) return byPriority;
  }
  return createdAt(b) - createdAt(a) || b.id - a.id;
}

function appendDue(parent, tag, info) {
  const node = append(parent, tag, info.text, "mc-due");
  node.dataset.urgency = info.urgency;
  return node;
}

function addCounter(field) {
  const counter = document.createElement("span");
  counter.className = "mc-count";
  counter.setAttribute("aria-hidden", "true");
  field.after(counter);
  const update = () => {
    const left = field.maxLength - field.value.length;
    counter.textContent = field.value.length + "/" + field.maxLength;
    counter.classList.toggle("is-near", left <= Math.max(10, field.maxLength * 0.1));
    if (left === 0) $("announcement").textContent = "Llegaste al límite de " + field.maxLength + " caracteres.";
  };
  field.addEventListener("input", update);
  update();
  return update;
}
let selected = 106;
let view = "open";
let feedback = "";
let mobileDetail = false;
let justResolved = null;
let shown = [];
const isMobile = () => window.matchMedia("(max-width: 575px)").matches;
const filterLabels = {"status-filter":"Estado", "priority-filter":"Prioridad", "owner-filter":"Responsable"};

function hasFilters() {
  return Boolean($("query").value.trim() || $("status-filter").value || $("priority-filter").value || $("owner-filter").value);
}

function clearFilters() {
  $("query").value = $("status-filter").value = $("priority-filter").value = $("owner-filter").value = "";
  render();
  $("query").focus();
}

function clearButton(parent) {
  const button = append(parent, "button", "Quitar búsqueda y filtros", "mc-quiet");
  button.type = "button";
  button.addEventListener("click", clearFilters);
  return button;
}

function renderFilterChips() {
  const chips = $("active-filters");
  chips.replaceChildren();
  let count = 0;
  for (const id of ["status-filter", "priority-filter", "owner-filter"]) {
    const select = $(id);
    if (!select.value) continue;
    count++;
    const text = filterLabels[id] + ": " + select.selectedOptions[0].textContent;
    const chip = append(chips, "button", text, "mc-chip");
    chip.type = "button";
    chip.setAttribute("aria-label", "Quitar filtro " + text);
    append(chip, "span", "×").setAttribute("aria-hidden", "true");
    chip.addEventListener("click", () => {
      select.value = "";
      render();
      ($("active-filters").querySelector("button") ?? $("query")).focus();
    });
  }
  chips.hidden = count === 0;
  $("filter-count").hidden = count === 0;
  $("filter-count").textContent = count ? " (" + count + ")" : "";
}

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
  const ownerFilter = $("owner-filter").value;
  const mine = me ? open.filter(ticket => ownerOf(ticket) === me) : [];
  const visible = (view === "closed" ? closed : view === "mine" ? mine : open).filter(ticket =>
    (!query || (ticket.title + " #" + ticket.id).toLocaleLowerCase("es").includes(query)) &&
    (!status || status === ticket.state) && (!priority || priority === ticket.priority) &&
    (!ownerFilter || (ownerFilter === "none" ? !ownerOf(ticket) : ownerFilter === ownerOf(ticket)))
  ).sort((a, b) => compareTickets(a, b, $("sort-order").value));
  document.querySelector(".mc-sort-control").hidden = view === "closed";
  shown = visible;
  $("export-csv").disabled = !visible.length;
  const item = visible.find(ticket => ticket.id === selected) ?? visible[0];
  const sameTicket = selected === item?.id;
  selected = item?.id;
  $("open-count").textContent = open.length;
  $("closed-count").textContent = closed.length;
  $("mine-count").textContent = mine.length;
  $("mine-count").hidden = !me;
  $("count-label").textContent = visible.length === 1 ? "1 caso" : visible.length + " casos";
  $("mc-inbox-heading").textContent = view === "closed" ? "Incidencias resueltas" : view === "mine" ? "Mis casos" : "Incidencias abiertas";
  for (const button of document.querySelectorAll("[data-view]")) {
    button.setAttribute("aria-pressed", String(button.dataset.view === view));
  }
  const activityView = view === "activity";
  document.querySelector(".mc-inbox").hidden = activityView;
  $("detail").hidden = activityView;
  $("activity-view").hidden = !activityView;
  document.querySelector(".mc-layout").dataset.mobile = activityView ? "activity" : mobileDetail && item ? "detail" : "list";
  renderFilterChips();
  const list = $("tickets");
  list.replaceChildren();
  if (!visible.length) {
    const empty = append(list, "div", undefined, "mc-empty");
    if (view === "mine" && !me) {
      append(empty, "p", "Elige tu nombre en «Trabajas como» para ver los casos abiertos que tienes asignados.");
      const choose = append(empty, "button", "Elegir mi nombre", "mc-quiet");
      choose.type = "button";
      choose.addEventListener("click", () => $("me").focus());
    } else {
      append(empty, "p", hasFilters() ? "Ninguna incidencia coincide con la búsqueda o los filtros."
        : view === "mine" ? "No tienes casos abiertos asignados." : "No hay incidencias en esta vista.");
      if (hasFilters()) clearButton(empty);
    }
  }
  for (const ticket of visible) {
    const button = append(list, "button", undefined, "mc-ticket");
    button.type = "button";
    button.id = "ticket-" + ticket.id;
    button.setAttribute("aria-pressed", String(ticket.id === selected));
    button.dataset.priority = ticket.state === "Resuelta" ? "Cerrada" : ticket.priority;
    const meta = append(button, "span", undefined, "mc-ticket-meta");
    append(meta, "span", "N.º " + ticket.id, "mc-ticket-id");
    append(meta, "span", ticket.category);
    if (ticket.state !== "Resuelta") append(meta, "span", "Prioridad " + ticket.priority.toLocaleLowerCase("es"), "mc-priority");
    append(button, "span", ticket.title, "mc-ticket-title");
    const foot = append(button, "span", undefined, "mc-ticket-foot");
    append(foot, "span", labels[ticket.state]);
    appendOwner(foot, ownerOf(ticket));
    const due = dueInfo(ticket);
    if (due) appendDue(foot, "span", due);
    if (due) button.dataset.urgency = due.urgency;
    button.addEventListener("click", () => {
      selected = ticket.id;
      feedback = "";
      mobileDetail = true;
      render();
      if (isMobile()) {
        window.scrollTo(0, 0);
        $("ticket-heading")?.focus();
      }
      else $("ticket-" + ticket.id)?.focus();
    });
  }
  if (!detailUnchanged || !sameTicket) renderDetail(item);
  const activity = $("recent-activity");
  activity.replaceChildren();
  for (const entry of data.activity.slice(0, 6)) {
    const row = append(activity, "li");
    append(row, "strong", entry.title);
    append(row, "span", entry.detail);
  }
  if (activityView) renderPanel();
}

function renderDetail(ticket) {
  const detail = $("detail");
  detail.replaceChildren();
  if (!ticket) {
    const empty = append(detail, "div", undefined, "mc-detail-empty");
    append(empty, "h2", "No hay ningún caso seleccionado");
    append(empty, "p", hasFilters()
      ? "La búsqueda o los filtros ocultan todas las incidencias de esta vista."
      : "Cuando haya incidencias en esta vista, verás aquí su detalle.", "mc-secondary");
    if (hasFilters()) clearButton(empty);
    return;
  }
  const back = append(detail, "button", "← Volver a la lista", "mc-back");
  back.type = "button";
  back.addEventListener("click", () => {
    mobileDetail = false;
    render();
    $("ticket-" + ticket.id)?.focus();
  });
  const page = append(detail, "article", undefined, "mc-sheet");
  const sample = sampleCases[ticket.id] ?? {};
  const stub = append(page, "div", undefined, "mc-stub");
  const stamp = append(stub, "p", undefined, "mc-stamp");
  append(stamp, "span", "N.º ");
  append(stamp, "b", String(ticket.id));
  const context = append(stub, "div", undefined, "mc-context");
  append(context, "span", ticket.category, "mc-category");
  append(context, "span", labels[ticket.state], "mc-status").dataset.state = ticket.state;
  const heading = append(page, "h2", ticket.title);
  heading.id = "ticket-heading";
  heading.tabIndex = -1;
  if (feedback) append(page, "p", feedback, "mc-feedback");
  const properties = append(page, "dl", undefined, "mc-properties");
  const ownerGroup = append(properties, "div");
  const ownerLabel = append(ownerGroup, "dt");
  if (ticket.state === "Resuelta") {
    ownerLabel.textContent = "Responsable";
    appendOwner(append(ownerGroup, "dd"), ownerOf(ticket));
  } else {
    const label = append(ownerLabel, "label", "Responsable");
    label.htmlFor = "owner-select";
    const ownerSelect = append(append(ownerGroup, "dd"), "select", undefined, "mc-owner-select");
    ownerSelect.id = "owner-select";
    append(ownerSelect, "option", "Sin asignar").value = "";
    fillOwnerOptions(ownerSelect);
    ownerSelect.value = ownerOf(ticket);
    ownerSelect.addEventListener("change", () => assignTicket(ticket, ownerSelect.value));
    if (me && ownerOf(ticket) !== me) {
      const take = append(ownerGroup, "dd", undefined, "mc-take");
      const button = append(take, "button", "Asignármela", "mc-link");
      button.type = "button";
      button.addEventListener("click", () => assignTicket(ticket, me));
    }
  }
  for (const [label, value] of [
    ["Prioridad", ticket.priority],
    ["Plazo de atención", ticket.state === "Resuelta" ? "Cerrado" : dueInfo(ticket) ?? "Sin programar"]
  ]) {
    const group = append(properties, "div");
    append(group, "dt", label);
    if (typeof value === "string") append(group, "dd", value);
    else appendDue(append(group, "dd"), "span", value);
  }
  append(page, "h3", "Historial del caso");
  const log = append(page, "ol", undefined, "mc-log");
  const history = [["Reporte recibido", ticket.report ?? sample.report ?? "", sample.reportedAt]];
  if (ticket.notes) history.push(["Revisión registrada", ticket.notes, sample.checkedAt]);
  if (Array.isArray(ticket.history)) {
    history.push(...ticket.history.filter(entry => entry && typeof entry.label === "string" && typeof entry.text === "string")
      .map(entry => [entry.label, entry.text, entry.time]));
  }
  for (const [label, content, time] of history) {
    const step = append(log, "li");
    append(step, "span", label + (time ? " a las " + time : ""));
    if (content) append(step, "p", content);
  }

  if (ticket.state === "Resuelta") {
    const seal = append(page, "span", "Resuelta", "mc-seal");
    seal.setAttribute("aria-hidden", "true");
    if (justResolved === ticket.id) seal.classList.add("is-new");
    justResolved = null;
    const reopen = append(page, "button", "Reabrir incidencia", "mc-quiet");
    reopen.type = "button";
    reopen.addEventListener("click", () => updateTicket(ticket, "En proceso", ""));
    return;
  }
  const form = append(page, "form", undefined, "mc-update");
  const noteLabel = append(form, "label", "Nota técnica");
  const note = append(noteLabel, "textarea");
  note.placeholder = "¿Qué cambiaste y cómo lo comprobaste?";
  note.maxLength = 700;
  addCounter(note);
  const error = append(form, "p", undefined, "mc-error");
  error.id = "note-error";
  error.setAttribute("role", "alert");
  error.hidden = true;
  note.addEventListener("input", () => {
    error.hidden = true;
    note.removeAttribute("aria-invalid");
    note.removeAttribute("aria-describedby");
  });
  const stateLabel = append(form, "label", "Estado", "mc-state");
  const state = append(stateLabel, "select");
  for (const value of ["Nueva", "En proceso"]) append(state, "option", labels[value]).value = value;
  state.value = ticket.state;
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
      note.setAttribute("aria-invalid", "true");
      note.setAttribute("aria-describedby", "note-error");
      note.focus();
      return;
    }
    updateTicket(ticket, nextState, text);
  });
}

function reveal(ticket) {
  selected = ticket.id;
  mobileDetail = true;
  if (ticket.state === "Resuelta") view = "closed";
  else if (view !== "mine" || ownerOf(ticket) !== me) view = "open";
  $("query").value = $("status-filter").value = $("priority-filter").value = $("owner-filter").value = "";
  render();
  $("ticket-heading")?.focus();
}

function updateTicket(ticket, nextState, note) {
  const changed = nextState !== ticket.state;
  const label = changed ? (nextState === "Resuelta" ? "Resolución" : "Estado actualizado a " + labels[nextState]) : "Nota de seguimiento";
  if (!Array.isArray(ticket.history)) ticket.history = [];
  ticket.history.push({label, text:note, time:stateTime.format(new Date())});
  ticket.state = nextState;
  if (nextState === "Resuelta") ticket.resolvedAt = Date.now();
  else delete ticket.resolvedAt;
  justResolved = nextState === "Resuelta" ? ticket.id : null;
  recordActivity(!changed ? "Nota añadida a #" + ticket.id
    : nextState === "Resuelta" ? "Se resolvió la incidencia #" + ticket.id
    : "La incidencia #" + ticket.id + " pasó a " + labels[nextState].toLocaleLowerCase("es"), ticket);
  save(!changed ? "Nota guardada en el historial." : nextState === "Resuelta" ? "Incidencia resuelta." : "Estado actualizado a " + labels[nextState].toLocaleLowerCase("es") + ".");
  reveal(ticket);
}

for (const button of document.querySelectorAll("[data-view]")) {
  button.addEventListener("click", () => {
    view = button.dataset.view;
    $("status-filter").value = "";
    feedback = "";
    mobileDetail = false;
    render();
  });
}
$("query").addEventListener("input", () => render(true));
$("status-filter").addEventListener("change", () => {
  const value = $("status-filter").value;
  if (value) view = value === "Resuelta" ? "closed" : "open";
  render(true);
});
$("priority-filter").addEventListener("change", () => render(true));
$("owner-filter").addEventListener("change", () => render(true));
$("sort-order").addEventListener("change", () => render(true));

// Exportación: los casos que se ven ahora, en el mismo orden y con los mismos filtros.
// Punto y coma y BOM UTF-8 para que Excel en español separe columnas y respete los acentos.
function stamp(time) {
  if (time === null || time === undefined || !Number.isFinite(time)) return "";
  const date = new Date(time);
  const pad = number => String(number).padStart(2, "0");
  return date.getFullYear() + "-" + pad(date.getMonth() + 1) + "-" + pad(date.getDate()) + " " + pad(date.getHours()) + ":" + pad(date.getMinutes());
}

function csvCell(value) {
  const text = String(value ?? "");
  return /[";\n\r]/.test(text) ? '"' + text.replaceAll('"', '""') + '"' : text;
}

function exportCsv() {
  const header = ["Número", "Asunto", "Categoría", "Prioridad", "Estado", "Responsable", "Plazo de atención",
    "Situación del plazo", "Creada", "Resuelta", "Minutos hasta resolver", "Descripción"];
  const rows = shown.map(ticket => {
    const times = timesOf(ticket);
    const due = dueInfo(ticket);
    const minutes = times.created && times.resolved ? Math.round((times.resolved - times.created) / 60000) : "";
    return [ticket.id, ticket.title, ticket.category, ticket.priority, labels[ticket.state], ownerOf(ticket) || "Sin asignar",
      stamp(dueAt(ticket)), due ? due.text : ticket.state === "Resuelta" ? "Cerrado" : "Sin programar",
      stamp(times.created), stamp(times.resolved), minutes, ticket.report ?? sampleCases[ticket.id]?.report ?? ""];
  });
  const csv = "\ufeff" + [header, ...rows].map(row => row.map(csvCell).join(";")).join("\r\n");
  const names = {open:"abiertas", closed:"resueltas", mine:"mis-casos"};
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([csv], {type:"text/csv;charset=utf-8"}));
  link.download = "mesa-clara-" + names[view] + "-" + stamp(Date.now()).slice(0, 10) + ".csv";
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  $("announcement").textContent = shown.length === 1 ? "Se exportó 1 caso." : "Se exportaron " + shown.length + " casos.";
}
$("export-csv").addEventListener("click", exportCsv);
fillOwnerOptions($("me"));
$("me").value = me;
$("me").addEventListener("change", () => {
  me = $("me").value;
  try { me ? localStorage.setItem(meKey, me) : localStorage.removeItem(meKey); } catch {}
  $("announcement").textContent = me ? "Trabajas como " + me + "." : "No has elegido técnico.";
  render();
});
fillOwnerOptions($("owner-filter"));
fillOwnerOptions($("owner"));

$("new-ticket").addEventListener("click", () => {
  $("new-form").reset();
  updateSubjectCount();
  updateReportCount();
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
    title, category:$("category").value, priority:$("priority").value, owner:$("owner").value,
    state:"Nueva", report:$("report").value.trim(), notes:"", history:[], createdAt:Date.now()
  };
  data.tickets.unshift(ticket);
  recordActivity("Se creó la incidencia #" + ticket.id + (ticket.owner ? " y se asignó a " + ticket.owner : ""), ticket);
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
const updateSubjectCount = addCounter($("subject"));
const updateReportCount = addCounter($("report"));
render();
