"use strict";

const STORAGE_KEY = "gastos-brasil.datos.v1";
const CATEGORIES = ["Comida", "Restaurante", "Nafta", "Peajes y cochera", "Extras"];
const CASH_PAYMENT = "Efectivo en reales";
const PAYMENTS = [CASH_PAYMENT, "Lemon PIX", "Fiwind PIX", "Galicia PIX", "Brubank débito", "Brubank PIX", "Mercado Pago PIX", "Visa Galicia", "Master BNA", "Visa BBVA"];
const CATEGORY_ICONS = { Comida: "🥐", Restaurante: "🍽️", Nafta: "⛽", "Peajes y cochera": "🚗", Extras: "🧳" };
const PHRASES = [
  "Viajar es cambiarle la ropa al alma.",
  "El que guarda siempre tiene.",
  "Contá los recuerdos, no solamente los gastos.",
  "Las vacaciones pasan; el resumen de la tarjeta queda.",
  "Barriga llena, viaje contento.",
  "Si hay medialunas, hay esperanza.",
  "Los mejores recuerdos no siempre vienen con ticket.",
  "Un mate frente al mar también es un gran plan.",
  "A buen paso, se disfruta el camino.",
  "Llevá poco equipaje y muchas ganas.",
  "Más vale una pausa con vista al mar que una carrera sin mirar.",
  "Lo mejor de viajar es volver con algo lindo para contar.",
  "Cada lugar tiene una historia esperando que llegues.",
  "No todo lo que vale mucho cuesta plata.",
  "Un gasto anotado es una preocupación menos.",
  "Hacé lugar en la valija para los buenos momentos.",
  "Hoy puede ser el día de esa foto que vas a guardar siempre.",
  "A veces, perderse un poquito es encontrar algo hermoso.",
  "Disfrutá el viaje a tu ritmo: las olas tampoco se apuran.",
  "Las mejores charlas suelen aparecer en el camino.",
  "Una sonrisa pesa poco y sirve en todos los destinos.",
  "Donde hay buena compañía, hay un buen viaje.",
  "Poco a poco se llega lejos.",
  "Después de la tormenta, vuelve a salir el sol.",
  "Quien tiene un amigo tiene un tesoro.",
  "El saber no ocupa lugar; los souvenirs, un poquito sí.",
  "Más vale prevenir que lamentar: guardá una copia de tus cuentas.",
  "Las cuentas claras dejan más tiempo para disfrutar.",
  "El bolsillo agradece una pausa; el cuerpo, también.",
  "Una caminata puede regalarte más que una vidriera.",
  "Que la única cuenta pendiente sea volver a ese lugar.",
  "Un helado con buena compañía también cuenta como recuerdo.",
  "Las vacaciones no tienen que ser perfectas para ser inolvidables.",
  "Hay días que merecen guardarse como una postal.",
  "Que no falten agua, protector y ganas de pasarla bien.",
  "El mejor souvenir puede ser una historia divertida.",
  "Conocer un lugar también es sentarse a mirarlo.",
  "Siempre hay tiempo para una foto más y un apuro menos.",
  "Una linda sobremesa no se mide en kilómetros.",
  "Viajar abre caminos y también conversaciones.",
  "Cuidar la plata de hoy ayuda a preparar la próxima escapada.",
  "Anotá ahora y después seguí mirando el paisaje.",
  "El efectivo no se reproduce en la billetera, pero acá lo tenemos contado.",
  "No era un gasto extra: era una investigación sobre alfajores.",
  "La valija volvió más pesada. La culpa fue de los recuerdos.",
  "Entre tantas vueltas, que alguna sea por la costanera.",
  "Una buena escapada empieza con ganas, no con una valija enorme.",
  "Cada pequeño descanso también es parte del viaje.",
  "Hoy regalate un rato para no hacer nada y disfrutarlo.",
  "La buena compañía mejora hasta una parada de estación de servicio.",
  "Un atardecer es un regalo que no necesita tarjeta.",
  "Las mejores vacaciones dejan arena en los zapatos y alegría en la memoria.",
  "Donde fueres, disfrutá lo que vieres.",
  "No dejes para mañana la caminata que tenés ganas de hacer hoy.",
  "Un gustito se disfruta más cuando sabés cómo están las cuentas.",
  "El mapa marca el camino; vos elegís las buenas paradas.",
  "La ruta se hace más corta con una canción que te gusta.",
  "Las fotos guardan paisajes; las charlas guardan momentos.",
  "Ojalá hoy encuentres un rincón al que quieras volver.",
  "Buen viaje, buenas cuentas y muchos lindos recuerdos."
];
const MAX_CENTS = 99999999999;
const wholeFormatter = new Intl.NumberFormat("es-AR", { maximumFractionDigits: 0 });
const decimalFormatter = new Intl.NumberFormat("es-AR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const find = (selector) => document.querySelector(selector);
const emptyData = () => ({ version: 1, trip: null, expenses: [], cashAdditions: [], preferences: { lastPayment: CASH_PAYMENT }, phraseHistory: [] });
let state = emptyData();
let storageBlocked = false;
let currentView = "home";
let editingExpenseId = null;
let editingCashId = null;
let expenseBusy = false;
let exportBusy = false;
let restoreBusy = false;
let undoExpenseId = null;
let undoExpiresAt = 0;
let toastTimer;
let offlineReady = false;
let currentPhrase = PHRASES[0];

function localNow() {
  const date = new Date();
  const pad = (value) => String(value).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function money(cents) {
  return `${cents < 0 ? "−" : ""}R$ ${(cents % 100 === 0 ? wholeFormatter : decimalFormatter).format(Math.abs(cents) / 100)}`;
}

function amountInput(cents) { return (cents / 100).toFixed(2).replace(".", ","); }
function dateLabel(date) { return date.split("-").reverse().join("/"); }
function dateTimeLabel(value) { return `${dateLabel(value.slice(0, 10))} · ${value.slice(11)}`; }
function newId() { return crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`; }
function escapeHtml(value) { return String(value).replace(/[&<>"']/g, (character) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[character]); }
function validText(value, max) { return typeof value === "string" && value.trim().length > 0 && value.length <= max; }
function validAmount(value, allowZero = false) { return Number.isSafeInteger(value) && value >= (allowZero ? 0 : 1) && value <= MAX_CENTS; }

function validDate(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(year, month - 1, day);
  return year >= 1900 && year <= 9999 && date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day;
}

function validDateTime(value) {
  return typeof value === "string" && /^\d{4}-\d{2}-\d{2}T([01]\d|2[0-3]):[0-5]\d$/.test(value) && validDate(value.slice(0, 10));
}

function parseAmount(value, allowZero = false) {
  let normalized = value.trim();
  if (/^\d{1,3}(\.\d{3})+(,\d{1,2})?$/.test(normalized)) normalized = normalized.replaceAll(".", "").replace(",", ".");
  else if (/^\d+(,\d{1,2})?$/.test(normalized)) normalized = normalized.replace(",", ".");
  else if (!/^\d+\.\d{1,2}$/.test(normalized)) throw new Error("Ingresá un importe como 25800 o 25.800,50, con hasta dos decimales.");
  const [whole, decimal = ""] = normalized.split(".");
  const cents = Number(whole) * 100 + Number(decimal.padEnd(2, "0"));
  if (!validAmount(cents, allowZero)) throw new Error(allowZero ? "El efectivo inicial debe ser cero o un importe positivo, hasta R$ 999.999.999,99." : "El importe debe ser mayor que cero y no superar R$ 999.999.999,99.");
  return cents;
}

function validateData(candidate) {
  const invalid = () => { throw new Error("Los datos no tienen el formato válido de Gastos Brasil. No se reemplazó la información existente."); };
  if (!candidate || candidate.version !== 1 || !Array.isArray(candidate.expenses) || !Array.isArray(candidate.cashAdditions)) invalid();
  if (!candidate.preferences || !PAYMENTS.includes(candidate.preferences.lastPayment)) invalid();
  if (!Array.isArray(candidate.phraseHistory) || candidate.phraseHistory.length > PHRASES.length || new Set(candidate.phraseHistory).size !== candidate.phraseHistory.length || candidate.phraseHistory.some((index) => !Number.isInteger(index) || index < 0 || index >= PHRASES.length)) invalid();
  const identifiers = new Set();
  const checkId = (id) => {
    if (!validText(id, 100) || identifiers.has(id)) invalid();
    identifiers.add(id);
  };
  let trip = null;
  if (candidate.trip !== null) {
    const record = candidate.trip;
    if (!record || !validText(record.name, 100) || !validDate(record.startDate) || !Number.isInteger(record.nights) || record.nights < 1 || record.nights > 3650 || !validAmount(record.initialCashCents, true)) invalid();
    checkId(record.id);
    trip = { id: record.id, name: record.name, startDate: record.startDate, nights: record.nights, initialCashCents: record.initialCashCents };
  } else if (candidate.expenses.length || candidate.cashAdditions.length) invalid();
  const normalized = { expenses: [], cashAdditions: [] };
  for (const kind of ["expenses", "cashAdditions"]) {
    if (candidate[kind].length > 20000) invalid();
    for (const record of candidate[kind]) {
      if (!record || !validAmount(record.amountCents) || !validDateTime(record.dateTime) || typeof record.description !== "string" || record.description.length > 300 || !Number.isSafeInteger(record.createdAt) || record.createdAt < 0) invalid();
      checkId(record.id);
      const item = { id: record.id, amountCents: record.amountCents, dateTime: record.dateTime, description: record.description, createdAt: record.createdAt };
      if (kind === "expenses") {
        if (!CATEGORIES.includes(record.category) || !PAYMENTS.includes(record.payment)) invalid();
        item.category = record.category;
        item.payment = record.payment;
      }
      normalized[kind].push(item);
    }
  }
  return { version: 1, trip, ...normalized, preferences: { lastPayment: candidate.preferences.lastPayment }, phraseHistory: [...candidate.phraseHistory] };
}

function storageWarning(message) {
  find("#storage-warning").textContent = message;
  find("#storage-warning").hidden = false;
}

function loadData() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    state = saved === null ? emptyData() : validateData(JSON.parse(saved));
    storageBlocked = false;
    find("#storage-warning").hidden = true;
  } catch {
    state = emptyData();
    storageBlocked = true;
    storageWarning("No se pudieron leer los datos guardados. No los borramos ni reemplazamos. En Configuración podés restaurar una copia o borrar los datos con confirmación. Verificá que Safari permita el almacenamiento.");
  }
}

function saveData(next, restoring = false) {
  if (storageBlocked && !restoring) throw new Error("Primero recuperá tus datos desde Configuración. Los datos anteriores no se reemplazaron.");
  const validated = validateData(next);
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(validated));
  } catch {
    storageWarning("No se pudo guardar. Los cambios no se aplicaron. Revisá el espacio disponible y los permisos de Safari. Guardá una copia desde Configuración.");
    throw new Error("No se pudo guardar el cambio. Tus datos anteriores se conservaron.");
  }
  state = validated;
  storageBlocked = false;
  find("#storage-warning").hidden = true;
  render();
}

function updateData(change) {
  const next = JSON.parse(JSON.stringify(state));
  change(next);
  saveData(next);
}

function nextPhrase() {
  const history = [...state.phraseHistory];
  const last = history.at(-1);
  if (history.length === PHRASES.length) history.length = 0;
  const available = PHRASES.map((phrase, index) => index).filter((index) => !history.includes(index) && index !== last);
  const selected = available[Math.floor(Math.random() * available.length)];
  currentPhrase = PHRASES[selected];
  find("#welcome-phrase").textContent = currentPhrase;
  if (storageBlocked) return;
  try { updateData((next) => { next.phraseHistory = [...history, selected]; }); } catch {}
}

function totals() {
  const byCategory = Object.fromEntries(CATEGORIES.map((category) => [category, 0]));
  const byPayment = Object.fromEntries(PAYMENTS.map((payment) => [payment, 0]));
  const byDay = {};
  let total = 0;
  for (const expense of state.expenses) {
    total += expense.amountCents;
    byCategory[expense.category] += expense.amountCents;
    byPayment[expense.payment] += expense.amountCents;
    const day = expense.dateTime.slice(0, 10);
    byDay[day] = (byDay[day] || 0) + expense.amountCents;
  }
  const added = state.cashAdditions.reduce((sum, addition) => sum + addition.amountCents, 0);
  const initial = state.trip?.initialCashCents || 0;
  return { total, initial, added, cashSpent: byPayment[CASH_PAYMENT], available: initial + added - byPayment[CASH_PAYMENT], byCategory, byPayment, byDay };
}

function summaryRows(entries) {
  return entries.map(([label, cents]) => `<div class="summary-row"><span>${escapeHtml(label)}</span><strong>${money(cents)}</strong></div>`).join("");
}

function movements() {
  return [...state.expenses.map((expense) => ({ ...expense, kind: "expenses" })), ...state.cashAdditions.map((addition) => ({ ...addition, kind: "cashAdditions" }))].sort((first, second) => second.dateTime.localeCompare(first.dateTime) || second.createdAt - first.createdAt);
}

function renderMovements() {
  find("#movement-list").innerHTML = movements().map((movement) => {
    const isCash = movement.kind === "cashAdditions";
    return `<article class="movement-card ${isCash ? "cash-movement" : ""}"><div class="movement-top"><span class="movement-icon" aria-hidden="true">${isCash ? "＋" : CATEGORY_ICONS[movement.category]}</span><div class="movement-copy"><h2>${isCash ? "Efectivo agregado" : escapeHtml(movement.category)}</h2><p>${dateTimeLabel(movement.dateTime)}</p><p>${isCash ? `Incorporación de efectivo · ${CASH_PAYMENT}` : escapeHtml(movement.payment)}</p></div></div><div class="movement-amount">${isCash ? "+ " : ""}${money(movement.amountCents)}</div>${movement.description ? `<p class="movement-note">${escapeHtml(movement.description)}</p>` : ""}<div class="movement-actions"><button data-action="edit" data-kind="${movement.kind}" data-id="${escapeHtml(movement.id)}">Editar</button><button class="delete" data-action="delete" data-kind="${movement.kind}" data-id="${escapeHtml(movement.id)}">Eliminar</button></div></article>`;
  }).join("") || '<div class="empty-state">Todavía no hay movimientos.<br>Agregá tu primer gasto y seguí disfrutando.</div>';
}

function render() {
  const hasTrip = Boolean(state.trip);
  find("#trip-setup").hidden = hasTrip;
  find("#trip-dashboard").hidden = !hasTrip;
  find("#home-title").textContent = hasTrip ? state.trip.name : "Un nuevo destino";
  find("#trip-subtitle").textContent = hasTrip ? `Desde el ${dateLabel(state.trip.startDate)} · ${state.trip.nights} ${state.trip.nights === 1 ? "noche" : "noches"}` : "Prepará el viaje. Nosotros hacemos las cuentas.";
  find("#welcome-phrase").textContent = currentPhrase;
  find('#trip-form button[type="submit"]').disabled = storageBlocked;
  find("#export-csv").disabled = !hasTrip || storageBlocked;
  find("#export-backup").disabled = storageBlocked;
  find("#finish-trip").disabled = !hasTrip || storageBlocked;
  document.querySelectorAll(".bottom-nav [data-view]").forEach((button) => {
    button.disabled = !["home", "settings"].includes(button.dataset.view) && (!hasTrip || storageBlocked);
    if (button.dataset.view === currentView) button.setAttribute("aria-current", "page");
    else button.removeAttribute("aria-current");
  });
  const summary = totals();
  for (const [selector, cents] of [["#cash-available", summary.available], ["#cash-initial", summary.initial], ["#cash-added", summary.added], ["#cash-spent", summary.cashSpent], ["#trip-total", summary.total], ["#summary-total", summary.total], ["#summary-cash", summary.available]]) find(selector).textContent = money(cents);
  find("#negative-cash").hidden = summary.available >= 0;
  find("#home-payments").innerHTML = summaryRows(Object.entries(summary.byPayment));
  find("#summary-payments").innerHTML = summaryRows(Object.entries(summary.byPayment));
  find("#summary-categories").innerHTML = summaryRows(Object.entries(summary.byCategory));
  find("#summary-days").innerHTML = summaryRows(Object.entries(summary.byDay).sort(([first], [second]) => second.localeCompare(first)).map(([day, cents]) => [dateLabel(day), cents])) || '<p class="muted">Todavía no hay gastos registrados.</p>';
  if (currentView === "movements") renderMovements();
}

function showView(view) {
  if (!["home", "expense", "movements", "summaries", "settings"].includes(view)) return;
  if (!["home", "settings"].includes(view) && (!state.trip || storageBlocked)) view = "home";
  currentView = view;
  document.querySelectorAll("main > .view").forEach((section) => { section.hidden = section.id !== `view-${view}`; });
  render();
  window.scrollTo(0, 0);
  find(`#${view === "home" ? "home" : view}-title`).focus({ preventScroll: true });
}

function closeToast() {
  clearTimeout(toastTimer);
  undoExpenseId = null;
  undoExpiresAt = 0;
  find("#toast").hidden = true;
}

function notify(message, undoId = null) {
  closeToast();
  find("#toast-message").textContent = message;
  find("#toast").hidden = false;
  find("#undo").hidden = !undoId;
  undoExpenseId = undoId;
  undoExpiresAt = undoId ? Date.now() + 10000 : 0;
  toastTimer = setTimeout(closeToast, undoId ? 10000 : 5500);
}

function createTrip(event) {
  event.preventDefault();
  if (state.trip || storageBlocked) return;
  try {
    const form = new FormData(event.currentTarget);
    const name = form.get("name").trim();
    const startDate = form.get("startDate");
    const nights = Number(form.get("nights"));
    if (!name) throw new Error("Escribí el nombre del viaje.");
    if (!validDate(startDate)) throw new Error("Revisá la fecha de inicio.");
    if (!Number.isInteger(nights) || nights < 1 || nights > 3650) throw new Error("Ingresá entre 1 y 3650 noches enteras.");
    const trip = { id: newId(), name, startDate, nights, initialCashCents: parseAmount(form.get("initialCash"), true) };
    updateData((next) => { next.trip = trip; });
    find("#trip-error").textContent = "";
    event.currentTarget.reset();
    find('#trip-form [name="startDate"]').value = localNow().slice(0, 10);
    showView("home");
    notify("Viaje creado. ¡A disfrutar!");
  } catch (error) { find("#trip-error").textContent = error.message; }
}

function openExpense(id = null) {
  if (!state.trip || storageBlocked) { showView("home"); return; }
  const expense = id ? state.expenses.find((item) => item.id === id) : null;
  if (id && !expense) return;
  editingExpenseId = id;
  const form = find("#expense-form");
  form.reset();
  form.elements.amount.value = expense ? amountInput(expense.amountCents) : "";
  form.elements.category.value = expense?.category || CATEGORIES[0];
  form.elements.payment.value = expense?.payment || state.preferences.lastPayment;
  form.elements.description.value = expense?.description || "";
  form.elements.dateTime.value = expense?.dateTime || localNow();
  find("#expense-title").textContent = expense ? "Editar gasto" : "Agregar gasto";
  find("#save-expense").textContent = expense ? "Guardar cambios" : "Guardar gasto";
  find("#expense-error").textContent = "";
  updatePreview();
  showView("expense");
}

function updatePreview() {
  const form = find("#expense-form");
  try { find("#expense-preview").textContent = `${form.elements.category.value} — ${form.elements.payment.value} — ${money(parseAmount(form.elements.amount.value))}`; }
  catch { find("#expense-preview").textContent = "Completá un importe mayor que cero para ver el resumen."; }
}

function saveExpense(event) {
  event.preventDefault();
  if (expenseBusy || !state.trip || currentView !== "expense") return;
  expenseBusy = true;
  find("#save-expense").disabled = true;
  try {
    const form = new FormData(event.currentTarget);
    const previous = state.expenses.find((expense) => expense.id === editingExpenseId);
    if (editingExpenseId && !previous) throw new Error("Este gasto ya no existe. Volvé a Movimientos.");
    const expense = { id: editingExpenseId || newId(), amountCents: parseAmount(form.get("amount")), category: form.get("category"), payment: form.get("payment"), description: form.get("description").trim(), dateTime: form.get("dateTime"), createdAt: previous?.createdAt ?? Date.now() };
    if (!validDateTime(expense.dateTime)) throw new Error("Revisá la fecha y la hora.");
    updateData((next) => {
      const index = next.expenses.findIndex((item) => item.id === expense.id);
      if (index < 0) next.expenses.push(expense);
      else next.expenses[index] = expense;
      next.preferences.lastPayment = expense.payment;
    });
    editingExpenseId = null;
    showView(previous ? "movements" : "home");
    notify(previous ? "Gasto modificado." : "Gasto guardado —", previous ? null : expense.id);
  } catch (error) { find("#expense-error").textContent = error.message; }
  finally {
    expenseBusy = false;
    find("#save-expense").disabled = false;
  }
}

function undoLastExpense() {
  const id = undoExpenseId;
  if (!id || Date.now() > undoExpiresAt) { closeToast(); return; }
  try {
    updateData((next) => { next.expenses = next.expenses.filter((expense) => expense.id !== id); });
    notify("Último gasto deshecho. Totales actualizados.");
  } catch (error) { notify(error.message); }
}

function openCash(id = null) {
  if (!state.trip || storageBlocked) return;
  const addition = id ? state.cashAdditions.find((item) => item.id === id) : null;
  if (id && !addition) return;
  editingCashId = id;
  const form = find("#cash-form");
  form.reset();
  form.elements.amount.value = addition ? amountInput(addition.amountCents) : "";
  form.elements.description.value = addition?.description || "";
  form.elements.dateTime.value = addition?.dateTime || localNow();
  find("#cash-title").textContent = addition ? "Editar efectivo agregado" : "Agregar efectivo";
  find("#cash-error").textContent = "";
  find("#cash-dialog").showModal();
}

function saveCash(event) {
  event.preventDefault();
  if (!state.trip || !find("#cash-dialog").open) return;
  try {
    const form = new FormData(event.currentTarget);
    const previous = state.cashAdditions.find((addition) => addition.id === editingCashId);
    if (editingCashId && !previous) throw new Error("Este movimiento ya no existe.");
    const addition = { id: editingCashId || newId(), amountCents: parseAmount(form.get("amount")), dateTime: form.get("dateTime"), description: form.get("description").trim(), createdAt: previous?.createdAt ?? Date.now() };
    if (!validDateTime(addition.dateTime)) throw new Error("Revisá la fecha y la hora.");
    updateData((next) => {
      const index = next.cashAdditions.findIndex((item) => item.id === addition.id);
      if (index < 0) next.cashAdditions.push(addition);
      else next.cashAdditions[index] = addition;
    });
    find("#cash-dialog").close();
    notify(previous ? "Efectivo modificado. Totales actualizados." : "Efectivo agregado.");
  } catch (error) { find("#cash-error").textContent = error.message; }
}

function deleteMovement(kind, id) {
  const item = state[kind]?.find((movement) => movement.id === id);
  if (!item || !["expenses", "cashAdditions"].includes(kind)) return;
  if (!window.confirm(`¿Eliminar ${kind === "expenses" ? "el gasto" : "el efectivo agregado"} de ${money(item.amountCents)}? Los totales se actualizarán.`)) return;
  try {
    updateData((next) => { next[kind] = next[kind].filter((movement) => movement.id !== id); });
    notify("Movimiento eliminado. Totales actualizados.");
  } catch (error) { notify(error.message); }
}

function csvText(value) {
  let text = String(value);
  if (/^\s*[=+@-]/.test(text) || /^[\t\r\n]/.test(text)) text = "'" + text;
  return `"${text.replaceAll('"', '""')}"`;
}

function buildCsv() {
  if (!state.trip) throw new Error("Primero creá un viaje.");
  const rows = [["viaje", "fecha", "hora", "tipo de movimiento", "descripción", "categoría", "forma de pago", "importe"].map(csvText).join(";")];
  const initial = { dateTime: `${state.trip.startDate}T00:00`, type: "Efectivo inicial", description: "Dinero al comenzar el viaje", category: "", payment: CASH_PAYMENT, amountCents: state.trip.initialCashCents };
  const entries = [initial, ...movements().map((movement) => ({ ...movement, type: movement.kind === "expenses" ? "Gasto" : "Incorporación de efectivo", category: movement.category || "", payment: movement.payment || CASH_PAYMENT }))];
  for (const entry of entries) {
    rows.push([state.trip.name, entry.dateTime.slice(0, 10), entry.dateTime.slice(11), entry.type, entry.description, entry.category, entry.payment].map(csvText).join(";") + ";" + (entry.amountCents / 100).toFixed(2).replace(".", ","));
  }
  return "\uFEFF" + rows.join("\r\n") + "\r\n";
}

function fileStem() {
  const name = (state.trip?.name || "Sin_viaje").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-zA-Z0-9]+/g, "_").replace(/^_+|_+$/g, "").slice(0, 80) || "Viaje";
  return `${name}_${state.trip?.startDate.slice(0, 4) || localNow().slice(0, 4)}`;
}

function downloadFile(file) {
  const url = URL.createObjectURL(file);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = file.name;
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}

async function exportCsv() {
  if (exportBusy || !state.trip || storageBlocked) return;
  exportBusy = true;
  try {
    const file = new File([buildCsv()], `Gastos_Brasil_${fileStem()}.csv`, { type: "text/csv" });
    const isAppleMobile = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    if (isAppleMobile && navigator.share && navigator.canShare?.({ files: [file] })) {
      try {
        await navigator.share({ files: [file], title: "Gastos Brasil" });
        notify("CSV compartido correctamente.");
        return;
      } catch (error) {
        if (error.name === "AbortError") { notify("Se canceló la exportación. Tus datos siguen guardados."); return; }
      }
    }
    downloadFile(file);
    notify("CSV preparado. Revisá las descargas del navegador y abrilo con Numbers.");
  } catch (error) { notify(`No se pudo exportar: ${error.message}`); }
  finally { exportBusy = false; }
}

function exportBackup() {
  if (storageBlocked) { notify("Recuperá los datos antes de exportar una copia."); return; }
  try {
    const content = JSON.stringify({ app: "Gastos Brasil", exportedAt: new Date().toISOString(), ...state }, null, 2);
    downloadFile(new File([content], `Copia_Gastos_Brasil_${fileStem()}.json`, { type: "application/json" }));
    notify("Copia preparada. Guardá el archivo JSON en un lugar seguro.");
  } catch (error) { notify(`No se pudo crear la copia: ${error.message}`); }
}

async function restoreBackup(event) {
  const file = event.target.files[0];
  event.target.value = "";
  if (!file || restoreBusy) return;
  restoreBusy = true;
  try {
    if (file.size > 15 * 1024 * 1024) throw new Error("Elegí una copia de hasta 15 MB.");
    const restored = validateData(JSON.parse(await file.text()));
    if (!window.confirm(`La copia contiene ${restored.trip ? `el viaje “${restored.trip.name}”` : "ningún viaje activo"}, ${restored.expenses.length} gastos y ${restored.cashAdditions.length} incorporaciones de efectivo.\n\n¿Reemplazar TODOS los datos actuales por esta copia?`)) return;
    saveData(restored, true);
    currentPhrase = PHRASES[state.phraseHistory.at(-1)] || PHRASES[0];
    editingExpenseId = null;
    find("#cash-dialog").close();
    showView("home");
    notify("Copia restaurada correctamente.");
  } catch (error) {
    window.alert(error instanceof SyntaxError ? "El archivo no contiene JSON válido. No se modificaron tus datos." : error.message);
  } finally { restoreBusy = false; }
}

function eraseData(all) {
  if (!all && !state.trip) return;
  const subject = all ? "todos los datos de Gastos Brasil en este dispositivo" : "el viaje, sus gastos y el efectivo agregado";
  if (!window.confirm(`Antes de borrar, te recomendamos exportar el CSV o guardar una copia de seguridad desde Configuración.\n\nVas a borrar ${subject}. Esta acción no se puede deshacer.\n\n¿Querés continuar?`)) return;
  if (!window.confirm(`SEGUNDA CONFIRMACIÓN\n\n¿Borrar definitivamente ${subject}?`)) return;
  try {
    const cleared = emptyData();
    if (all) {
      localStorage.removeItem(STORAGE_KEY);
      state = cleared;
      storageBlocked = false;
      find("#storage-warning").hidden = true;
    } else {
      cleared.phraseHistory = [...state.phraseHistory];
      saveData(cleared);
    }
    editingExpenseId = null;
    find("#cash-dialog").close();
    find("#trip-form").reset();
    find('#trip-form [name="startDate"]').value = localNow().slice(0, 10);
    find("#trip-error").textContent = "";
    showView("home");
    notify(all ? "Datos borrados. Podés crear un viaje nuevo." : "Viaje finalizado y datos borrados. ¡Hasta la próxima escapada!");
  } catch { notify("No se pudieron borrar los datos. Revisá los permisos de almacenamiento de Safari."); }
}

function updateOfflineStatus() {
  if (location.protocol === "file:") {
    find("#offline-status").textContent = "Para instalarla y usarla sin conexión, abrila mediante HTTPS o desde localhost.";
  } else if (offlineReady) {
    find("#offline-status").textContent = navigator.onLine ? "✓ Lista para usar sin conexión. Datos en este dispositivo." : "✓ Sin conexión. Podés seguir registrando tus gastos.";
  } else {
    find("#offline-status").textContent = "Preparando el uso sin conexión… Mantené la página abierta unos segundos.";
  }
}

async function prepareOffline() {
  updateOfflineStatus();
  if (location.protocol === "file:") return;
  const manifest = document.createElement("link");
  manifest.rel = "manifest";
  manifest.href = "manifest.json";
  document.head.append(manifest);
  if (!("serviceWorker" in navigator) || !window.isSecureContext) {
    find("#offline-status").textContent = "Para usarla sin conexión necesitás HTTPS y un navegador compatible.";
    return;
  }
  try {
    const registration = await navigator.serviceWorker.register("./service-worker.js");
    if (registration.installing) {
      registration.installing.addEventListener("statechange", (event) => {
        if (event.target.state === "redundant" && !registration.active) find("#offline-status").textContent = "No se pudo preparar el uso sin conexión. Volvé a abrirla con Internet.";
      });
    }
    await navigator.serviceWorker.ready;
    offlineReady = true;
    updateOfflineStatus();
  } catch {
    find("#offline-status").textContent = "No se pudo preparar el uso sin conexión. Volvé a abrirla con Internet.";
  }
}

for (const [name, values] of [["category", CATEGORIES], ["payment", PAYMENTS]]) find(`#expense-form [name="${name}"]`).innerHTML = values.map((value) => `<option value="${value}">${value}</option>`).join("");
find('#trip-form [name="startDate"]').value = localNow().slice(0, 10);
loadData();
nextPhrase();
render();
prepareOffline();

find("#trip-form").addEventListener("submit", createTrip);
find("#expense-form").addEventListener("submit", saveExpense);
find("#expense-form").addEventListener("input", updatePreview);
find("#expense-form").addEventListener("change", updatePreview);
find("#cancel-expense").addEventListener("click", () => showView(editingExpenseId ? "movements" : "home"));
find("#add-cash").addEventListener("click", () => openCash());
find("#cash-form").addEventListener("submit", saveCash);
find("#close-cash").addEventListener("click", () => find("#cash-dialog").close());
find("#cash-dialog").addEventListener("close", () => { editingCashId = null; });
find("#undo").addEventListener("click", undoLastExpense);
find("#close-toast").addEventListener("click", closeToast);
find("#export-csv").addEventListener("click", exportCsv);
find("#export-csv").addEventListener("webkitmouseforcewillbegin", (event) => event.preventDefault());
find("#export-backup").addEventListener("click", exportBackup);
find("#import-backup").addEventListener("click", () => find("#backup-file").click());
find("#backup-file").addEventListener("change", restoreBackup);
find("#finish-trip").addEventListener("click", () => eraseData(false));
find("#clear-all").addEventListener("click", () => eraseData(true));
document.addEventListener("click", (event) => {
  const button = event.target.closest("button");
  if (!button) return;
  if (button.dataset.view === "expense") openExpense();
  else if (button.dataset.view) showView(button.dataset.view);
  const { action, kind, id } = button.dataset;
  if (action === "edit" && kind === "expenses") openExpense(id);
  if (action === "edit" && kind === "cashAdditions") openCash(id);
  if (action === "delete") deleteMovement(kind, id);
});
document.addEventListener("visibilitychange", () => { if (!document.hidden) { nextPhrase(); updateOfflineStatus(); } });
window.addEventListener("online", updateOfflineStatus);
window.addEventListener("offline", updateOfflineStatus);
window.addEventListener("storage", (event) => {
  if (event.key !== STORAGE_KEY && event.key !== null) return;
  find("#cash-dialog").close();
  closeToast();
  loadData();
  currentPhrase = PHRASES[state.phraseHistory.at(-1)] || PHRASES[0];
  showView("home");
  notify("Datos actualizados desde otra ventana.");
});
