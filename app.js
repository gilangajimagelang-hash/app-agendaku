// ===================================================
// AGENDAKU — LOGIKA UTAMA (Step 2, 3, & 4 Lengkap)
// ===================================================

const STORAGE_KEYS = {
  tasks: "agendaku_tasks_v1",
  settings: "agendaku_settings_v1",
  notified: "agendaku_notified_v1"
};

const DEFAULT_SETTINGS = {
  enableH3: true,
  enableH1: true,
  h1Time: "08:00",
  hoursBefore: 2,
  browserNotifEnabled: false,
  soundEnabled: true
};

// State aplikasi
let tasks = [];
let settings = { ...DEFAULT_SETTINGS };
let notifiedLog = {};
let activeAlerts = [];
let dashboardCategory = "Semua";
let agendaCategory = "Semua";
let agendaStatus = "all";
let searchQuery = "";
let bannerDismissed = false;
let expandedChecklistIds = new Set();
let deferredInstallPrompt = null;

// Referensi Elemen DOM
const currentDateText = document.getElementById("currentDateText");
const navButtons = document.querySelectorAll(".nav-item");
const views = document.querySelectorAll(".view");

const inAppPushAlert = document.getElementById("inAppPushAlert");
const pushAlertIcon = document.getElementById("pushAlertIcon");
const pushAlertBadge = document.getElementById("pushAlertBadge");
const pushAlertTitle = document.getElementById("pushAlertTitle");
const pushAlertDesc = document.getElementById("pushAlertDesc");
const closePushAlertBtn = document.getElementById("closePushAlertBtn");

const reminderBanner = document.getElementById("reminderBanner");
const bannerTitle = document.getElementById("bannerTitle");
const bannerMessage = document.getElementById("bannerMessage");
const openBannerCenterBtn = document.getElementById("openBannerCenterBtn");
const dismissBannerBtn = document.getElementById("dismissBannerBtn");
const bellCount = document.getElementById("bellCount");

const countTodayEl = document.getElementById("countToday");
const countTomorrowEl = document.getElementById("countTomorrow");
const countWeekEl = document.getElementById("countWeek");

const dashboardFilterBar = document.getElementById("dashboardFilterBar");
const dashboardGroupsEl = document.getElementById("dashboardGroups");

const searchInput = document.getElementById("searchInput");
const agendaCategoryFilterBar = document.getElementById("agendaCategoryFilterBar");
const agendaStatusBar = document.getElementById("agendaStatusBar");
const agendaListEl = document.getElementById("agendaList");

const taskModal = document.getElementById("taskModal");
const modalTitle = document.getElementById("modalTitle");
const openModalBtn = document.getElementById("openModalBtn");
const closeModalBtn = document.getElementById("closeModalBtn");
const openNotifCenterBtn = document.getElementById("openNotifCenterBtn");
const installPwaBtn = document.getElementById("installPwaBtn");

const notifDrawer = document.getElementById("notifDrawer");
const closeNotifDrawerBtn = document.getElementById("closeNotifDrawerBtn");
const notifDrawerList = document.getElementById("notifDrawerList");

const taskForm = document.getElementById("taskForm");
const editingTaskIdInput = document.getElementById("editingTaskId");
const inputTitle = document.getElementById("inputTitle");
const inputCategory = document.getElementById("inputCategory");
const inputDateTime = document.getElementById("inputDateTime");
const inputNotes = document.getElementById("inputNotes");
const inputChecklist = document.getElementById("inputChecklist");
const submitTaskBtn = document.getElementById("submitTaskBtn");

const settingBrowserNotif = document.getElementById("settingBrowserNotif");
const settingSound = document.getElementById("settingSound");
const notifStatusText = document.getElementById("notifStatusText");
const settingH1Time = document.getElementById("settingH1Time");
const settingEnableH1 = document.getElementById("settingEnableH1");
const settingEnableH3 = document.getElementById("settingEnableH3");
const settingHoursBefore = document.getElementById("settingHoursBefore");
const testNotifBtn = document.getElementById("testNotifBtn");
const resetSampleBtn = document.getElementById("resetSampleBtn");
const toastEl = document.getElementById("toast");

// ===================================================
// 1. UTILITAS TANGGAL, FORMAT & KEAMANAN TEKS
// ===================================================

function toLocalDateTimeValue(date) {
  const pad = (n) => String(n).padStart(2, "0");
  return (
    date.getFullYear() +
    "-" +
    pad(date.getMonth() + 1) +
    "-" +
    pad(date.getDate()) +
    "T" +
    pad(date.getHours()) +
    ":" +
    pad(date.getMinutes())
  );
}

function createSampleTasks() {
  const now = new Date();

  const todayEvening = new Date(now);
  todayEvening.setHours(now.getHours() + 2, 0, 0, 0);
  if (todayEvening.getDate() !== now.getDate()) {
    todayEvening.setTime(now.getTime() + 45 * 60000);
  }

  const tomorrowMorning = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 9, 0, 0);
  const threeDaysLater = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 3, 17, 0, 0);
  const yesterdayDone = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1, 20, 0, 0);

  return [
    {
      id: "sample_1",
      title: "Kumpulkan Laporan Praktikum",
      category: "Tugas",
      dueAt: toLocalDateTimeValue(todayEvening),
      notes: "Format PDF, upload ke portal kampus.",
      checklist: [],
      done: false,
      createdAt: now.toISOString()
    },
    {
      id: "sample_2",
      title: "Rapat Persiapan Seminar",
      category: "Acara",
      dueAt: toLocalDateTimeValue(tomorrowMorning),
      notes: "Bawa rundown & daftar konsumsi.",
      checklist: [
        { id: "sc_1", text: "Siapkan rundown acara", done: true },
        { id: "sc_2", text: "Konfirmasi pembicara", done: false },
        { id: "sc_3", text: "Cek proyektor & mic", done: false }
      ],
      done: false,
      createdAt: now.toISOString()
    },
    {
      id: "sample_3",
      title: "Bayar Tagihan Internet",
      category: "Deadline",
      dueAt: toLocalDateTimeValue(threeDaysLater),
      notes: "Cek mutasi sebelum jam 5 sore.",
      checklist: [],
      done: false,
      createdAt: now.toISOString()
    },
    {
      id: "sample_4",
      title: "Baca Materi Bab 1",
      category: "Tugas",
      dueAt: toLocalDateTimeValue(yesterdayDone),
      notes: "",
      checklist: [],
      done: true,
      createdAt: now.toISOString()
    }
  ];
}

function escapeHtml(text) {
  const div = document.createElement("div");
  div.textContent = text;
  return div.innerHTML;
}

function showToast(message) {
  toastEl.textContent = message;
  toastEl.hidden = false;
  clearTimeout(showToast._timer);
  showToast._timer = setTimeout(() => {
    toastEl.hidden = true;
  }, 2600);
}

function updateHeaderDate() {
  const formatter = new Intl.DateTimeFormat("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "short",
    year: "numeric"
  });
  currentDateText.textContent = formatter.format(new Date());
}

function getTimeInfo(dueAtStr, now = new Date()) {
  const due = new Date(dueAtStr);
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const dueStart = new Date(due.getFullYear(), due.getMonth(), due.getDate());

  const diffDays = Math.round((dueStart - todayStart) / 86400000);
  const diffMs = due.getTime() - now.getTime();
  return { due, diffDays, diffMs };
}

function formatDueText(dueAtStr) {
  const { due, diffDays } = getTimeInfo(dueAtStr);
  const timeStr = due.toLocaleTimeString("id-ID", {
    hour: "2-digit",
    minute: "2-digit"
  });

  let dayLabel = "";
  if (diffDays === 0) dayLabel = "Hari ini";
  else if (diffDays === 1) dayLabel = "Besok";
  else if (diffDays === -1) dayLabel = "Kemarin";
  else {
    dayLabel = due.toLocaleDateString("id-ID", {
      weekday: "short",
      day: "numeric",
      month: "short"
    });
  }

  return `${dayLabel} • ${timeStr} WIB`;
}

function getUrgencyBadge(task, now = new Date()) {
  if (task.done) return null;

  const { diffDays, diffMs } = getTimeInfo(task.dueAt, now);

  if (diffMs < 0) {
    return { label: "Terlewat", className: "badge-danger", cardClass: "card-overdue" };
  }
  if (diffMs < 3600000) {
    const mins = Math.max(1, Math.ceil(diffMs / 60000));
    return { label: `${mins} Menit Lagi`, className: "badge-danger", cardClass: "card-urgent" };
  }
  if (diffDays === 0) {
    const hours = Math.max(1, Math.ceil(diffMs / 3600000));
    return { label: `${hours} Jam Lagi`, className: "badge-danger", cardClass: "card-urgent" };
  }
  if (diffDays === 1) {
    return { label: "Besok • H-1", className: "badge-warning", cardClass: "card-urgent" };
  }
  if (diffDays <= 3) {
    return { label: `H-${diffDays}`, className: "badge-warning", cardClass: "" };
  }
  return { label: `H-${diffDays}`, className: "badge-info", cardClass: "" };
}

function getGroupKey(task, now = new Date()) {
  if (task.done) return "done";
  const { diffDays, diffMs } = getTimeInfo(task.dueAt, now);
  if (diffMs < 0) return "overdue";
  if (diffDays === 0) return "today";
  if (diffDays === 1) return "tomorrow";
  if (diffDays <= 7) return "week";
  return "upcoming";
}

// ===================================================
// 2. PENYIMPANAN LOCALSTORAGE
// ===================================================

function loadState() {
  const savedTasks = localStorage.getItem(STORAGE_KEYS.tasks);
  if (savedTasks === null) {
    tasks = createSampleTasks();
    saveTasks();
  } else {
    try {
      tasks = JSON.parse(savedTasks);
    } catch {
      tasks = [];
    }
  }

  try {
    const savedSettings = JSON.parse(localStorage.getItem(STORAGE_KEYS.settings) || "{}");
    settings = { ...DEFAULT_SETTINGS, ...savedSettings };
  } catch {
    settings = { ...DEFAULT_SETTINGS };
  }

  try {
    notifiedLog = JSON.parse(localStorage.getItem(STORAGE_KEYS.notified) || "{}");
  } catch {
    notifiedLog = {};
  }
}

function saveTasks() {
  localStorage.setItem(STORAGE_KEYS.tasks, JSON.stringify(tasks));
}

function saveSettings() {
  localStorage.setItem(STORAGE_KEYS.settings, JSON.stringify(settings));
}

function saveNotifiedLog() {
  localStorage.setItem(STORAGE_KEYS.notified, JSON.stringify(notifiedLog));
}

// ===================================================
// 3. RENDER KARTU, DASHBOARD, & CHECKLIST
// ===================================================

function getCategoryBadgeClass(category) {
  if (category === "Acara") return "badge-acara";
  if (category === "Deadline") return "badge-deadline";
  return "badge-tugas";
}

function renderTaskCard(task) {
  const urgency = getUrgencyBadge(task);
  const cardExtraClass = [
    task.done ? "is-done" : "",
    urgency ? urgency.cardClass : ""
  ]
    .filter(Boolean)
    .join(" ");

  const checklist = Array.isArray(task.checklist) ? task.checklist : [];
  const doneCount = checklist.filter((item) => item.done).length;
  const isExpanded = expandedChecklistIds.has(task.id);

  let checklistHtml = "";
  if (checklist.length > 0) {
    const itemsHtml = checklist
      .map(
        (item) => `
        <label class="subcheck-item ${item.done ? "done" : ""}">
          <input type="checkbox" data-action="toggle-subcheck" data-task-id="${escapeHtml(task.id)}" data-item-id="${escapeHtml(item.id)}" ${item.done ? "checked" : ""} />
          <span>${escapeHtml(item.text)}</span>
        </label>`
      )
      .join("");

    checklistHtml = `
      <div class="checklist-box">
        <button class="checklist-summary" type="button" data-action="toggle-expand" data-task-id="${escapeHtml(task.id)}">
          <span>☑️ ${doneCount}/${checklist.length} persiapan selesai</span>
          <span>${isExpanded ? "▲" : "▼"}</span>
        </button>
        <div class="checklist-items" ${isExpanded ? "" : "hidden"}>
          ${itemsHtml}
        </div>
      </div>`;
  }

  return `
    <article class="task-card ${cardExtraClass}" data-task-id="${escapeHtml(task.id)}">
      <button class="check-circle ${task.done ? "checked" : ""}" type="button" data-action="toggle-done" data-task-id="${escapeHtml(task.id)}" aria-label="Tandai selesai">
        ${task.done ? "✓" : ""}
      </button>
      <div class="task-body">
        <div class="task-top-row">
          <div class="task-top">
            <span class="badge ${getCategoryBadgeClass(task.category)}">${escapeHtml(task.category)}</span>
            ${urgency ? `<span class="badge ${urgency.className}">${escapeHtml(urgency.label)}</span>` : ""}
          </div>
          <div class="task-actions">
            <button class="mini-btn" type="button" data-action="edit" data-task-id="${escapeHtml(task.id)}" aria-label="Edit agenda" title="Edit">✏️</button>
            <button class="mini-btn" type="button" data-action="delete" data-task-id="${escapeHtml(task.id)}" aria-label="Hapus agenda" title="Hapus">🗑️</button>
          </div>
        </div>
        <h3 class="task-title">${escapeHtml(task.title)}</h3>
        <p class="task-meta">📅 ${escapeHtml(formatDueText(task.dueAt))}</p>
        ${task.notes ? `<p class="task-note">${escapeHtml(task.notes)}</p>` : ""}
        ${checklistHtml}
      </div>
    </article>
  `;
}

function sortByDueDate(list) {
  return [...list].sort((a, b) => new Date(a.dueAt) - new Date(b.dueAt));
}

function renderDashboard() {
  const now = new Date();
  let todayCount = 0;
  let tomorrowCount = 0;
  let weekCount = 0;

  tasks.forEach((task) => {
    const key = getGroupKey(task, now);
    if (key === "today") todayCount += 1;
    else if (key === "tomorrow") tomorrowCount += 1;
    else if (key === "week") weekCount += 1;
  });

  countTodayEl.textContent = todayCount;
  countTomorrowEl.textContent = tomorrowCount;
  countWeekEl.textContent = weekCount;

  const filtered = tasks.filter(
    (task) => dashboardCategory === "Semua" || task.category === dashboardCategory
  );

  const grouped = {
    overdue: [],
    today: [],
    tomorrow: [],
    week: [],
    upcoming: [],
    done: []
  };

  sortByDueDate(filtered).forEach((task) => {
    grouped[getGroupKey(task, now)].push(task);
  });

  const sections = [
    { key: "overdue", title: "Terlewat", alwaysShow: false },
    { key: "today", title: "Hari Ini", alwaysShow: true },
    { key: "tomorrow", title: "Besok (Mendesak)", alwaysShow: true },
    { key: "week", title: "Minggu Ini", alwaysShow: true },
    { key: "upcoming", title: "Mendatang", alwaysShow: false },
    { key: "done", title: "Selesai", alwaysShow: true }
  ];

  const html = sections
    .filter((sec) => sec.alwaysShow || grouped[sec.key].length > 0)
    .map((sec) => {
      const items = grouped[sec.key];
      const bodyHtml =
        items.length > 0
          ? items.map(renderTaskCard).join("")
          : `<p class="task-meta">Belum ada item di kelompok ini.</p>`;

      return `
        <div class="group-section">
          <div class="group-header">
            <h2>${sec.title}</h2>
            <span class="group-count">${items.length}</span>
          </div>
          ${bodyHtml}
        </div>
      `;
    })
    .join("");

  dashboardGroupsEl.innerHTML = html;
}

function renderAgendaList() {
  const query = searchQuery.trim().toLowerCase();

  const filtered = sortByDueDate(tasks).filter((task) => {
    if (agendaCategory !== "Semua" && task.category !== agendaCategory) return false;
    if (agendaStatus === "active" && task.done) return false;
    if (agendaStatus === "done" && !task.done) return false;

    if (query) {
      const checklistText = (task.checklist || []).map((c) => c.text).join(" ");
      const haystack = `${task.title} ${task.notes || ""} ${checklistText}`.toLowerCase();
      if (!haystack.includes(query)) return false;
    }

    return true;
  });

  if (filtered.length === 0) {
    agendaListEl.innerHTML = `
      <div class="empty-state">
        <p class="empty-icon">📋</p>
        <h3>Tidak ada agenda yang cocok</h3>
        <p>Ubah filter pencarian atau tekan tombol + untuk menambahkan agenda baru.</p>
      </div>
    `;
    return;
  }

  agendaListEl.innerHTML = filtered.map(renderTaskCard).join("");
}

function renderAll() {
  updateHeaderDate();
  renderDashboard();
  renderAgendaList();
  evaluateReminders(false);
}

// ===================================================
// 4. INTERAKSI KARTU, TAMBAH, EDIT & HAPUS
// ===================================================

function markTaskDoneById(taskId) {
  const target = tasks.find((t) => t.id === taskId);
  if (!target || target.done) return;
  target.done = true;
  saveTasks();
  renderAll();
  renderNotifDrawer();
  showToast(`"${target.title}" ditandai selesai ✓`);
}

function handleCardAction(event) {
  const target = event.target.closest("[data-action]");
  if (!target) return;

  const { action, taskId, itemId } = target.dataset;
  const taskIndex = tasks.findIndex((t) => t.id === taskId);
  if (taskIndex === -1) return;

  if (action === "toggle-done") {
    tasks[taskIndex].done = !tasks[taskIndex].done;
    saveTasks();
    renderAll();
    showToast(tasks[taskIndex].done ? "Ditandai selesai ✓" : "Dikembalikan ke aktif");
    return;
  }

  if (action === "toggle-expand") {
    if (expandedChecklistIds.has(taskId)) {
      expandedChecklistIds.delete(taskId);
    } else {
      expandedChecklistIds.add(taskId);
    }
    renderDashboard();
    renderAgendaList();
    return;
  }

  if (action === "toggle-subcheck") {
    const checklist = tasks[taskIndex].checklist || [];
    const subItem = checklist.find((c) => c.id === itemId);
    if (subItem) {
      subItem.done = !subItem.done;
      expandedChecklistIds.add(taskId);
      saveTasks();
      renderAll();
    }
    return;
  }

  if (action === "edit") {
    openModalForEdit(tasks[taskIndex]);
    return;
  }

  if (action === "delete") {
    const title = tasks[taskIndex].title;
    if (confirm(`Hapus "${title}"?`)) {
      tasks.splice(taskIndex, 1);
      saveTasks();
      renderAll();
      showToast("Agenda dihapus");
    }
  }
}

dashboardGroupsEl.addEventListener("click", handleCardAction);
agendaListEl.addEventListener("click", handleCardAction);

function openModalForCreate() {
  editingTaskIdInput.value = "";
  modalTitle.textContent = "Tambah Tugas / Acara";
  submitTaskBtn.textContent = "Simpan Agenda";
  taskForm.reset();

  const defaultDue = new Date(Date.now() + 2 * 3600000);
  defaultDue.setMinutes(0, 0, 0);
  inputDateTime.value = toLocalDateTimeValue(defaultDue);

  taskModal.classList.add("open");
  taskModal.setAttribute("aria-hidden", "false");
  inputTitle.focus();
}

function openModalForEdit(task) {
  editingTaskIdInput.value = task.id;
  modalTitle.textContent = "Edit Agenda";
  submitTaskBtn.textContent = "Simpan Perubahan";

  inputTitle.value = task.title;
  inputCategory.value = task.category;
  inputDateTime.value = task.dueAt;
  inputNotes.value = task.notes || "";
  inputChecklist.value = (task.checklist || []).map((c) => c.text).join("\n");

  taskModal.classList.add("open");
  taskModal.setAttribute("aria-hidden", "false");
}

function closeModal() {
  taskModal.classList.remove("open");
  taskModal.setAttribute("aria-hidden", "true");
}

openModalBtn.addEventListener("click", openModalForCreate);
closeModalBtn.addEventListener("click", closeModal);
taskModal.addEventListener("click", (event) => {
  if (event.target === taskModal) closeModal();
});

taskForm.addEventListener("submit", (event) => {
  event.preventDefault();

  const title = inputTitle.value.trim();
  const category = inputCategory.value;
  const dueAt = inputDateTime.value;
  const notes = inputNotes.value.trim();
  const lines = inputChecklist.value
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);

  if (!title || !dueAt) return;

  const editingId = editingTaskIdInput.value;

  if (editingId) {
    const existing = tasks.find((t) => t.id === editingId);
    if (existing) {
      const prevMap = new Map((existing.checklist || []).map((c) => [c.text, c.done]));
      existing.title = title;
      existing.category = category;
      existing.dueAt = dueAt;
      existing.notes = notes;
      existing.checklist = lines.map((text, idx) => ({
        id: `c_${Date.now()}_${idx}`,
        text,
        done: prevMap.get(text) || false
      }));
      showToast("Perubahan disimpan");
    }
  } else {
    const newTask = {
      id: `t_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      title,
      category,
      dueAt,
      notes,
      checklist: lines.map((text, idx) => ({
        id: `c_${Date.now()}_${idx}`,
        text,
        done: false
      })),
      done: false,
      createdAt: new Date().toISOString()
    };
    tasks.push(newTask);
    if (newTask.checklist.length > 0) {
      expandedChecklistIds.add(newTask.id);
    }
    bannerDismissed = false;
    showToast("Agenda baru ditambahkan");
  }

  saveTasks();
  closeModal();
  renderAll();
  evaluateReminders(true);
});

// ===================================================
// 5. NAVIGASI & FILTER
// ===================================================

function switchView(targetId) {
  views.forEach((view) => view.classList.toggle("active", view.id === targetId));
  navButtons.forEach((btn) => btn.classList.toggle("active", btn.dataset.target === targetId));
}

navButtons.forEach((btn) => {
  btn.addEventListener("click", () => switchView(btn.dataset.target));
});

dashboardFilterBar.addEventListener("click", (event) => {
  const chip = event.target.closest(".chip");
  if (!chip) return;

  dashboardCategory = chip.dataset.category;
  dashboardFilterBar.querySelectorAll(".chip").forEach((c) => {
    c.classList.toggle("active", c === chip);
  });
  renderDashboard();
});

agendaCategoryFilterBar.addEventListener("click", (event) => {
  const chip = event.target.closest(".chip");
  if (!chip) return;

  agendaCategory = chip.dataset.category;
  agendaCategoryFilterBar.querySelectorAll(".chip").forEach((c) => {
    c.classList.toggle("active", c === chip);
  });
  renderAgendaList();
});

agendaStatusBar.addEventListener("click", (event) => {
  const tab = event.target.closest(".status-tab");
  if (!tab) return;

  agendaStatus = tab.dataset.status;
  agendaStatusBar.querySelectorAll(".status-tab").forEach((t) => {
    t.classList.toggle("active", t === tab);
  });
  renderAgendaList();
});

searchInput.addEventListener("input", () => {
  searchQuery = searchInput.value;
  renderAgendaList();
});

// ===================================================
// 6. PENGINGAT, POP-UP ALA HP, NOTIF SISTEM & PWA
// ===================================================

function playReminderChime() {
  if (!settings.soundEnabled) return;
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return;

  try {
    const ctx = new AudioCtx();
    const notes = [660, 880];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.value = freq;
      const start = ctx.currentTime + idx * 0.12;
      gain.gain.setValueAtTime(0.08, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.18);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.18);
    });
  } catch {
    // Abaikan jika browser membatasi autoplay audio sebelum interaksi
  }
}

function showInAppPushBanner({ level = "danger", badge = "Mendesak", title, desc }) {
  inAppPushAlert.className = `push-alert level-${level}`;
  pushAlertIcon.textContent = level === "danger" ? "🚨" : level === "warning" ? "⏰" : "📅";
  pushAlertBadge.textContent = badge;
  pushAlertTitle.textContent = title;
  pushAlertDesc.textContent = desc;
  inAppPushAlert.hidden = false;

  clearTimeout(showInAppPushBanner._timer);
  showInAppPushBanner._timer = setTimeout(() => {
    inAppPushAlert.hidden = true;
  }, 5500);
}

closePushAlertBtn.addEventListener("click", () => {
  inAppPushAlert.hidden = true;
});

function getCurrentHHMM(now = new Date()) {
  const pad = (n) => String(n).padStart(2, "0");
  return `${pad(now.getHours())}:${pad(now.getMinutes())}`;
}

function formatChecklistProgress(task) {
  const list = Array.isArray(task.checklist) ? task.checklist : [];
  if (list.length === 0) return "";
  const doneCount = list.filter((c) => c.done).length;
  return ` • Persiapan ${doneCount}/${list.length}`;
}

async function sendSystemNotification({ title, body, tag, taskId = null, urgent = false }) {
  if (!("Notification" in window) || Notification.permission !== "granted") return;

  if ("serviceWorker" in navigator) {
    const registration = await navigator.serviceWorker.getRegistration();
    if (registration && registration.showNotification) {
      await registration.showNotification(title, {
        body,
        tag,
        icon: "./icon-192.png",
        badge: "./icon-192.png",
        requireInteraction: urgent,
        data: { taskId },
        actions: taskId
          ? [
              { action: "mark-done", title: "✓ Tandai Selesai" },
              { action: "open", title: "Buka Agenda" }
            ]
          : []
      });
      return;
    }
  }

  new Notification(title, { body, tag, icon: "./icon-192.png" });
}

function renderNotifDrawer() {
  if (activeAlerts.length === 0) {
    notifDrawerList.innerHTML = `
      <div class="empty-state">
        <p class="empty-icon">🎉</p>
        <h3>Semua Aman!</h3>
        <p>Tidak ada deadline mendesak saat ini.</p>
      </div>
    `;
    return;
  }

  notifDrawerList.innerHTML = activeAlerts
    .map(
      (alert) => `
      <div class="notif-item level-${alert.styleLevel}">
        <div>
          <span class="notif-item-tag">${escapeHtml(alert.tagLabel)}</span>
          <strong>${escapeHtml(alert.title)}</strong>
          <small>${escapeHtml(alert.detail)}</small>
        </div>
        <button class="notif-done-btn" type="button" data-drawer-done="${escapeHtml(alert.taskId)}">✓ Selesai</button>
      </div>
    `
    )
    .join("");
}

function openNotifDrawer() {
  renderNotifDrawer();
  notifDrawer.classList.add("open");
  notifDrawer.setAttribute("aria-hidden", "false");
}

function closeNotifDrawer() {
  notifDrawer.classList.remove("open");
  notifDrawer.setAttribute("aria-hidden", "true");
}

openNotifCenterBtn.addEventListener("click", openNotifDrawer);
openBannerCenterBtn.addEventListener("click", openNotifDrawer);
closeNotifDrawerBtn.addEventListener("click", closeNotifDrawer);
notifDrawer.addEventListener("click", (event) => {
  if (event.target === notifDrawer) closeNotifDrawer();
});

notifDrawerList.addEventListener("click", (event) => {
  const btn = event.target.closest("[data-drawer-done]");
  if (!btn) return;
  markTaskDoneById(btn.dataset.drawerDone);
});

function evaluateReminders(allowSystemNotification = true) {
  const now = new Date();
  const currentHHMM = getCurrentHHMM(now);
  const alerts = [];
  let logChanged = false;

  sortByDueDate(tasks).forEach((task) => {
    if (task.done) return;

    const { diffDays, diffMs } = getTimeInfo(task.dueAt, now);
    const prepInfo = formatChecklistProgress(task);
    const dueLabel = formatDueText(task.dueAt);

    if (diffMs < 0) {
      alerts.push({
        taskId: task.id,
        styleLevel: "danger",
        tagLabel: `🔴 TERLEWAT • ${task.category}`,
        title: task.title,
        detail: `${dueLabel}${prepInfo}`,
        shortText: `Terlewat: ${task.title}`
      });
      return;
    }

    if (settings.hoursBefore > 0 && diffMs <= settings.hoursBefore * 3600000) {
      const hoursText =
        diffMs < 3600000
          ? `${Math.max(1, Math.ceil(diffMs / 60000))} menit lagi`
          : `${Math.ceil(diffMs / 3600000)} jam lagi`;

      alerts.push({
        taskId: task.id,
        styleLevel: "danger",
        tagLabel: `🔴 ${hoursText.toUpperCase()} • ${task.category}`,
        title: task.title,
        detail: `${dueLabel}${prepInfo}`,
        shortText: `${task.title} (${hoursText})`
      });

      const key = `${task.id}_before${settings.hoursBefore}_${task.dueAt}`;
      if (allowSystemNotification && !notifiedLog[key]) {
        notifiedLog[key] = Date.now();
        logChanged = true;

        const notifTitle = `🔴 DEADLINE DEKAT: ${task.title}`;
        const notifBody = `${task.category} dalam ${hoursText} (${dueLabel})${prepInfo}`;

        showInAppPushBanner({
          level: "danger",
          badge: hoursText,
          title: task.title,
          desc: `${dueLabel}${prepInfo}`
        });
        playReminderChime();

        if (settings.browserNotifEnabled) {
          sendSystemNotification({
            title: notifTitle,
            body: notifBody,
            tag: key,
            taskId: task.id,
            urgent: true
          });
        }
      }
      return;
    }

    if (settings.enableH1 && diffDays === 1) {
      alerts.push({
        taskId: task.id,
        styleLevel: "warning",
        tagLabel: `🟠 BESOK (H-1) • ${task.category}`,
        title: task.title,
        detail: `${dueLabel}${prepInfo}`,
        shortText: `Besok (H-1): ${task.title}`
      });

      const key = `${task.id}_h1_${task.dueAt}`;
      if (
        allowSystemNotification &&
        currentHHMM >= settings.h1Time &&
        !notifiedLog[key]
      ) {
        notifiedLog[key] = Date.now();
        logChanged = true;

        showInAppPushBanner({
          level: "warning",
          badge: "Besok • H-1",
          title: task.title,
          desc: `${dueLabel}${prepInfo}`
        });
        playReminderChime();

        if (settings.browserNotifEnabled) {
          sendSystemNotification({
            title: `🟠 PENGINGAT H-1: ${task.title}`,
            body: `Jadwal besok: ${dueLabel}${prepInfo}`,
            tag: key,
            taskId: task.id,
            urgent: false
          });
        }
      }
      return;
    }

    if (settings.enableH3 && diffDays === 3) {
      alerts.push({
        taskId: task.id,
        styleLevel: "info",
        tagLabel: `🔵 H-3 • ${task.category}`,
        title: task.title,
        detail: `${dueLabel}${prepInfo}`,
        shortText: `H-3: ${task.title}`
      });

      const key = `${task.id}_h3_${task.dueAt}`;
      if (
        allowSystemNotification &&
        currentHHMM >= settings.h1Time &&
        !notifiedLog[key]
      ) {
        notifiedLog[key] = Date.now();
        logChanged = true;

        showInAppPushBanner({
          level: "info",
          badge: "3 Hari Lagi",
          title: task.title,
          desc: `${dueLabel}${prepInfo}`
        });

        if (settings.browserNotifEnabled) {
          sendSystemNotification({
            title: `🔵 PERSIAPAN H-3: ${task.title}`,
            body: `3 hari lagi: ${dueLabel}${prepInfo}`,
            tag: key,
            taskId: task.id,
            urgent: false
          });
        }
      }
    }
  });

  if (logChanged) {
    saveNotifiedLog();
  }

  activeAlerts = alerts;
  bellCount.textContent = String(alerts.length);
  bellCount.hidden = alerts.length === 0;

  if (alerts.length === 0 || bannerDismissed) {
    reminderBanner.hidden = true;
  } else {
    bannerTitle.textContent = `${alerts.length} Pengingat Aktif`;
    const preview = alerts
      .slice(0, 2)
      .map((a) => a.shortText)
      .join(" • ");
    bannerMessage.textContent =
      alerts.length > 2 ? `${preview} (+${alerts.length - 2} lainnya)` : preview;
    reminderBanner.hidden = false;
  }
}

dismissBannerBtn.addEventListener("click", () => {
  bannerDismissed = true;
  reminderBanner.hidden = true;
});

function syncSettingsUI() {
  settingEnableH1.checked = settings.enableH1;
  settingEnableH3.checked = settings.enableH3;
  settingSound.checked = settings.soundEnabled;
  settingH1Time.value = settings.h1Time;
  settingHoursBefore.value = String(settings.hoursBefore);

  if (!("Notification" in window)) {
    notifStatusText.textContent = "Browser ini tidak mendukung Notifikasi";
    settingBrowserNotif.disabled = true;
    settingBrowserNotif.checked = false;
    return;
  }

  if (Notification.permission === "denied") {
    notifStatusText.textContent = "Izin diblokir browser (aktifkan di ikon gembok URL)";
    settingBrowserNotif.checked = false;
  } else if (Notification.permission === "granted" && settings.browserNotifEnabled) {
    notifStatusText.textContent = "Status: Aktif ✓";
    settingBrowserNotif.checked = true;
  } else {
    notifStatusText.textContent = "Status: Klik untuk izinkan notifikasi";
    settingBrowserNotif.checked = false;
  }
}

settingBrowserNotif.addEventListener("change", async () => {
  if (!("Notification" in window)) return;

  if (settingBrowserNotif.checked) {
    const permission = await Notification.requestPermission();
    if (permission === "granted") {
      settings.browserNotifEnabled = true;
      saveSettings();
      syncSettingsUI();
      showToast("Notifikasi diaktifkan ✓");
      evaluateReminders(true);
    } else {
      settings.browserNotifEnabled = false;
      saveSettings();
      syncSettingsUI();
      showToast("Izin notifikasi belum diberikan");
    }
  } else {
    settings.browserNotifEnabled = false;
    saveSettings();
    syncSettingsUI();
    showToast("Notifikasi sistem dimatikan");
  }
});

settingSound.addEventListener("change", () => {
  settings.soundEnabled = settingSound.checked;
  saveSettings();
});

settingEnableH1.addEventListener("change", () => {
  settings.enableH1 = settingEnableH1.checked;
  saveSettings();
  evaluateReminders(false);
});

settingEnableH3.addEventListener("change", () => {
  settings.enableH3 = settingEnableH3.checked;
  saveSettings();
  evaluateReminders(false);
});

settingH1Time.addEventListener("change", () => {
  settings.h1Time = settingH1Time.value || "08:00";
  saveSettings();
  evaluateReminders(true);
});

settingHoursBefore.addEventListener("change", () => {
  settings.hoursBefore = Number(settingHoursBefore.value);
  saveSettings();
  evaluateReminders(true);
});

testNotifBtn.addEventListener("click", async () => {
  // Cari agenda aktif terdekat untuk simulasi agar terasa nyata
  const nextTask = sortByDueDate(tasks).find((t) => !t.done);
  const simTitle = nextTask ? nextTask.title : "Kumpulkan Laporan Praktikum";
  const simDesc = nextTask
    ? `${nextTask.category} • ${formatDueText(nextTask.dueAt)}${formatChecklistProgress(nextTask)}`
    : "Tugas • Hari ini • 22:00 WIB";

  // 1. Selalu tampilkan pop-up notifikasi ala HP di dalam aplikasi
  showInAppPushBanner({
    level: "danger",
    badge: "2 Jam Lagi",
    title: simTitle,
    desc: simDesc
  });
  playReminderChime();

  // 2. Jika browser mendukung, kirim juga notifikasi sistem Windows/HP
  if ("Notification" in window) {
    let permission = Notification.permission;
    if (permission === "default") {
      permission = await Notification.requestPermission();
    }

    if (permission === "granted") {
      settings.browserNotifEnabled = true;
      saveSettings();
      syncSettingsUI();
      await sendSystemNotification({
        title: `🔴 DEADLINE DEKAT: ${simTitle}`,
        body: simDesc,
        tag: "agendaku_test",
        taskId: nextTask ? nextTask.id : null,
        urgent: true
      });
      showToast("Simulasi notifikasi layar & sistem dikirim ✓");
      return;
    }
  }

  syncSettingsUI();
  showToast("Simulasi notif layar tampil! (Izinkan browser untuk notif Windows)");
});

resetSampleBtn.addEventListener("click", () => {
  if (confirm("Kembalikan daftar agenda ke data contoh awal?")) {
    tasks = createSampleTasks();
    notifiedLog = {};
    bannerDismissed = false;
    saveTasks();
    saveNotifiedLog();
    renderAll();
    showToast("Contoh data dimuat ulang");
  }
});

// Registrasi Service Worker, listener pesan dari notifikasi & tombol Install PWA
function initPWA() {
  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("./sw.js").catch((err) => {
      console.warn("Service Worker gagal terdaftar:", err);
    });

    navigator.serviceWorker.addEventListener("message", (event) => {
      if (event.data && event.data.type === "MARK_DONE" && event.data.taskId) {
        markTaskDoneById(event.data.taskId);
      }
    });
  }

  // Tangani jika user klik "✓ Tandai Selesai" pada notifikasi saat tab sempat tertutup
  const params = new URLSearchParams(window.location.search);
  const markDoneId = params.get("markDone");
  if (markDoneId) {
    markTaskDoneById(markDoneId);
    history.replaceState(null, "", window.location.pathname);
  }

  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    deferredInstallPrompt = event;
    installPwaBtn.hidden = false;
  });

  installPwaBtn.addEventListener("click", async () => {
    if (!deferredInstallPrompt) return;
    deferredInstallPrompt.prompt();
    await deferredInstallPrompt.userChoice;
    deferredInstallPrompt = null;
    installPwaBtn.hidden = true;
  });
}

// ===================================================
// 7. INISIALISASI APLIKASI
// ===================================================

loadState();
syncSettingsUI();
renderAll();
evaluateReminders(true);
initPWA();

setInterval(() => {
  evaluateReminders(true);
}, 30000);
