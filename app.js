// Pilihan emoticon & palet warna aesthetic
const EMOJI_OPTIONS = [
  "🏖️", "🔄", "📌", "🎯", "✨", "🌿",
  "📚", "✍️", "💼", "🇰🇷", "🌙", "💪",
  "💡", "🎨", "🌷", "☀️", "🫶", "🍵",
  "🎧", "💻", "📅", "🚀", "🧸", "🦋"
];

const BG_PALETTES = [
  { name: "Pure White", hex: "#ffffff" },
  { name: "Warm Cream", hex: "#faf7f2" },
  { name: "Sage Mist", hex: "#f1f6f1" },
  { name: "Soft Sky", hex: "#f0f6fc" },
  { name: "Blush Pink", hex: "#fdf2f4" },
  { name: "Lavender", hex: "#f5f2fc" },
  { name: "Butter", hex: "#fefae8" }
];

const TITLE_COLORS = [
  { name: "Charcoal", hex: "#37352f" },
  { name: "Forest", hex: "#2d5a43" },
  { name: "Ocean", hex: "#235789" },
  { name: "Rose", hex: "#9b3d5c" },
  { name: "Plum", hex: "#5b3b8c" },
  { name: "Terracotta", hex: "#9c4a2e" }
];

// Data awal dari catatan goals kamu
const defaultData = {
  title: "Goals: Liburan Semester & Tahun Depan",
  icon: "🎯",
  callout: "Konsistensi kecil setiap hari (1–2 lembar buku, 5 menit workout) jauh lebih efektif daripada memaksakan diri di awal. Klik teks, ikon, atau palet warna untuk kustomisasi!",
  coverImage: "",
  coverPosY: 50,
  timerMinutes: 5,
  puasaDates: [],
  counters: {
    vocab: 0
  },
  notes: "",
  sections: [
    {
      id: "sec-1",
      emoji: "🏖️",
      title: "Fase 1: Fokus Liburan Semester",
      bgColor: "#f0f6fc",
      titleColor: "#235789",
      date: "",
      todos: [
        { id: "t1", text: "Nulis story (during holiday)", done: false },
        { id: "t2", text: "Bikin konsep branding IG (during holiday)", done: false },
        { id: "t3", text: "Bikin list konten (during semester 5)", done: false },
        { id: "t4", text: "Update CV", done: false },
        { id: "t5", text: "Daftar aslab", done: false },
        { id: "t6", text: "Nyari freelance", done: false }
      ]
    },
    {
      id: "sec-2",
      emoji: "🌿",
      title: "Fase 2: Daily Habit & Self-Growth",
      bgColor: "#f1f6f1",
      titleColor: "#2d5a43",
      date: "",
      todos: [
        { id: "t7", text: "Baca buku buat break (1–2 lembar per hari)", done: false },
        { id: "t8", text: "Workout 5 minutes every day (abs)", done: false },
        { id: "t9", text: "Belajar bakor (hafal 100 vocab + Hangul)", done: false },
        { id: "t10", text: "Puasa Daud 2 bulan full", done: false },
        { id: "t11", text: "Manage money better", done: false },
        { id: "t12", text: "Punya income tambahan (wish)", done: false }
      ]
    }
  ]
};

let appData = JSON.parse(localStorage.getItem("notionGoalsData")) || defaultData;
if (!appData.timerMinutes) appData.timerMinutes = 5;
if (!Array.isArray(appData.puasaDates)) appData.puasaDates = [];

// Migrasi otomatis agar data lama tetap rapi dengan field baru
appData.sections.forEach((sec) => {
  if (!sec.emoji) sec.emoji = "📌";
  if (!sec.bgColor) sec.bgColor = "#ffffff";
  if (!sec.titleColor) sec.titleColor = "#37352f";
  if (sec.date === undefined) sec.date = "";
});

// State popover yang sedang terbuka
let openEmojiIdx = null;
let openColorIdx = null;

function saveData() {
  localStorage.setItem("notionGoalsData", JSON.stringify(appData));
  updateProgress();
}

// Tutup popover saat klik di luar menu
document.addEventListener("click", (e) => {
  if (
    !e.target.closest(".popover-menu") &&
    !e.target.closest(".section-emoji-btn") &&
    !e.target.closest(".color-trigger-btn")
  ) {
    if (openEmojiIdx !== null || openColorIdx !== null) {
      openEmojiIdx = null;
      openColorIdx = null;
      renderSections();
    }
  }
});

// ================= LOGIKA TIMER =================
let timerInterval = null;
let isRunning = false;
let remainingSeconds = appData.timerMinutes * 60;

function formatTime(sec) {
  const m = Math.floor(sec / 60).toString().padStart(2, "0");
  const s = (sec % 60).toString().padStart(2, "0");
  return `${m}:${s}`;
}

function updateTimerUI() {
  const display = document.getElementById("timerDisplay");
  const btn = document.getElementById("startPauseBtn");
  const input = document.getElementById("customMinutes");

  display.innerText = formatTime(remainingSeconds);
  input.value = appData.timerMinutes;

  if (isRunning) {
    display.classList.add("running");
    btn.innerText = "⏸ Pause";
  } else {
    display.classList.remove("running");
    btn.innerText = "▶ Start";
  }
}

function setCustomMinutes(val) {
  let mins = parseInt(val, 10);
  if (isNaN(mins) || mins < 1) mins = 1;
  if (mins > 180) mins = 180;

  clearInterval(timerInterval);
  isRunning = false;
  appData.timerMinutes = mins;
  remainingSeconds = mins * 60;
  saveData();
  updateTimerUI();
}

function adjustMinutes(delta) {
  setCustomMinutes(appData.timerMinutes + delta);
}

function playAlarmBeep() {
  try {
    const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    [0, 0.25, 0.5].forEach((delay) => {
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(880, audioCtx.currentTime + delay);
      gain.gain.setValueAtTime(0.2, audioCtx.currentTime + delay);
      gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + delay + 0.2);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(audioCtx.currentTime + delay);
      osc.stop(audioCtx.currentTime + delay + 0.2);
    });
  } catch (e) {
    console.log("Audio notification blocked:", e);
  }
}

function toggleTimer() {
  if (isRunning) {
    clearInterval(timerInterval);
    isRunning = false;
    updateTimerUI();
  } else {
    if (remainingSeconds <= 0) {
      remainingSeconds = appData.timerMinutes * 60;
    }
    isRunning = true;
    updateTimerUI();
    timerInterval = setInterval(() => {
      remainingSeconds--;
      updateTimerUI();
      if (remainingSeconds <= 0) {
        clearInterval(timerInterval);
        isRunning = false;
        updateTimerUI();
        playAlarmBeep();
        setTimeout(() => alert("⏰ Waktu selesai! Keren banget udah konsisten!"), 100);
      }
    }, 1000);
  }
}

function resetTimer() {
  clearInterval(timerInterval);
  isRunning = false;
  remainingSeconds = appData.timerMinutes * 60;
  updateTimerUI();
}

// ================= LOGIKA KALENDER PUASA DAUD =================
let currentCalDate = new Date();
const monthNames = [
  "Januari", "Februari", "Maret", "April", "Mei", "Juni",
  "Juli", "Agustus", "September", "Oktober", "November", "Desember"
];

function formatDateKey(year, month, day) {
  const m = String(month + 1).padStart(2, "0");
  const d = String(day).padStart(2, "0");
  return `${year}-${m}-${d}`;
}

function renderCalendar() {
  const year = currentCalDate.getFullYear();
  const month = currentCalDate.getMonth();

  document.getElementById("calendarMonthLabel").innerText = `${monthNames[month]} ${year}`;
  document.getElementById("puasaCountText").innerText = `${appData.puasaDates.length} / 30 Hari`;

  const grid = document.getElementById("puasaCalendarGrid");
  grid.innerHTML = "";

  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const today = new Date();
  const todayKey = formatDateKey(today.getFullYear(), today.getMonth(), today.getDate());

  for (let i = 0; i < firstDay; i++) {
    const emptyCell = document.createElement("div");
    emptyCell.className = "cal-day empty";
    grid.appendChild(emptyCell);
  }

  for (let day = 1; day <= daysInMonth; day++) {
    const dateKey = formatDateKey(year, month, day);
    const cell = document.createElement("div");
    cell.className = "cal-day";
    cell.innerText = day;

    if (dateKey === todayKey) cell.classList.add("today");
    if (appData.puasaDates.includes(dateKey)) cell.classList.add("fasting");

    cell.onclick = () => togglePuasaDate(dateKey);
    grid.appendChild(cell);
  }
}

function togglePuasaDate(dateKey) {
  const idx = appData.puasaDates.indexOf(dateKey);
  if (idx > -1) {
    appData.puasaDates.splice(idx, 1);
  } else {
    appData.puasaDates.push(dateKey);
  }
  saveData();
  renderCalendar();
}

function changeMonth(delta) {
  currentCalDate.setMonth(currentCalDate.getMonth() + delta);
  renderCalendar();
}

function autoFillPuasaDaud() {
  const confirmFill = confirm(
    "Otomatis isi jadwal Puasa Daud selang-seling (30 hari puasa selama 2 bulan) mulai dari hari ini? (Tanggal yang sudah ditandai sebelumnya akan diganti)"
  );
  if (!confirmFill) return;

  const newDates = [];
  const start = new Date();
  for (let i = 0; i < 60; i += 2) {
    const d = new Date(start);
    d.setDate(start.getDate() + i);
    newDates.push(formatDateKey(d.getFullYear(), d.getMonth(), d.getDate()));
  }

  appData.puasaDates = newDates;
  saveData();
  renderCalendar();
}

// ================= RENDER SECTIONS (EMOJI, COLOR & DATE) =================
function renderSections() {
  const container = document.getElementById("sectionsContainer");
  container.innerHTML = "";

  appData.sections.forEach((sec, sIdx) => {
    const secEl = document.createElement("div");
    secEl.className = "todo-section";
    secEl.style.backgroundColor = sec.bgColor || "#ffffff";

    // Build Emoji Popover HTML
    const emojiPopoverHtml =
      openEmojiIdx === sIdx
        ? `
      <div class="popover-menu">
        <span class="popover-label">Pilih Emoticon</span>
        <div class="emoji-grid">
          ${EMOJI_OPTIONS.map(
            (em) => `<button type="button" class="emoji-option" onclick="selectSectionEmoji(${sIdx}, '${em}')">${em}</button>`
          ).join("")}
        </div>
      </div>`
        : "";

    // Build Color Popover HTML
    const colorPopoverHtml =
      openColorIdx === sIdx
        ? `
      <div class="popover-menu color-popover">
        <span class="popover-label">Warna Background Blok</span>
        <div class="swatch-row">
          ${BG_PALETTES.map(
            (p) =>
              `<button type="button" class="color-swatch" style="background:${p.hex}" title="${p.name}" onclick="setSectionBg(${sIdx}, '${p.hex}')"></button>`
          ).join("")}
          <input type="color" class="custom-color-input" value="${sec.bgColor}" title="Pilih warna bebas" onchange="setSectionBg(${sIdx}, this.value)" />
        </div>
        <span class="popover-label">Warna Judul Kategori</span>
        <div class="swatch-row" style="margin-bottom:0">
          ${TITLE_COLORS.map(
            (p) =>
              `<button type="button" class="color-swatch" style="background:${p.hex}" title="${p.name}" onclick="setSectionTitleColor(${sIdx}, '${p.hex}')"></button>`
          ).join("")}
          <input type="color" class="custom-color-input" value="${sec.titleColor}" title="Pilih warna judul bebas" onchange="setSectionTitleColor(${sIdx}, this.value)" />
        </div>
      </div>`
        : "";

    secEl.innerHTML = `
      <div class="section-header">
        <div class="section-title-wrap">
          <button type="button" class="section-emoji-btn" onclick="toggleEmojiMenu(${sIdx})" title="Ganti emoticon">${sec.emoji}</button>
          ${emojiPopoverHtml}
          <div class="section-title" style="color:${sec.titleColor}" contenteditable="true" onblur="editSectionTitle(${sIdx}, this.innerText)">${sec.title}</div>
          <label class="section-date-wrap" title="Atur tanggal kegiatan">
            📅
            <input type="date" class="section-date-input" value="${sec.date || ""}" onchange="setSectionDate(${sIdx}, this.value)" />
          </label>
        </div>
        <div class="section-actions" style="position:relative;">
          <button type="button" class="icon-tool-btn color-trigger-btn" onclick="toggleColorMenu(${sIdx})" title="Atur warna blok & judul">🎨 Warna</button>
          ${colorPopoverHtml}
          <button type="button" class="icon-tool-btn delete-sec-btn" onclick="deleteSection(${sIdx})" title="Hapus blok">Hapus</button>
        </div>
      </div>
      <div class="todo-list" id="list-${sec.id}"></div>
      <form class="add-todo-form" onsubmit="addTodo(event, ${sIdx})">
        <input type="text" class="add-todo-input" placeholder="+ Tambah to-do baru di blok ini..." required />
      </form>
    `;

    const listEl = secEl.querySelector(`#list-${sec.id}`);
    sec.todos.forEach((todo, tIdx) => {
      const itemEl = document.createElement("div");
      itemEl.className = `todo-item ${todo.done ? "completed" : ""}`;
      itemEl.innerHTML = `
        <input type="checkbox" ${todo.done ? "checked" : ""} onchange="toggleTodo(${sIdx}, ${tIdx})" />
        <div class="todo-text" contenteditable="true" onblur="editTodoText(${sIdx}, ${tIdx}, this.innerText)">${todo.text}</div>
        <button type="button" class="delete-todo-btn" onclick="deleteTodo(${sIdx}, ${tIdx})">✕</button>
      `;
      listEl.appendChild(itemEl);
    });

    container.appendChild(secEl);
  });
}

function toggleEmojiMenu(sIdx) {
  openColorIdx = null;
  openEmojiIdx = openEmojiIdx === sIdx ? null : sIdx;
  renderSections();
}

function selectSectionEmoji(sIdx, emoji) {
  appData.sections[sIdx].emoji = emoji;
  openEmojiIdx = null;
  saveData();
  renderSections();
}

function toggleColorMenu(sIdx) {
  openEmojiIdx = null;
  openColorIdx = openColorIdx === sIdx ? null : sIdx;
  renderSections();
}

function setSectionBg(sIdx, color) {
  appData.sections[sIdx].bgColor = color;
  saveData();
  renderSections();
}

function setSectionTitleColor(sIdx, color) {
  appData.sections[sIdx].titleColor = color;
  saveData();
  renderSections();
}

function setSectionDate(sIdx, dateVal) {
  appData.sections[sIdx].date = dateVal;
  saveData();
}

// ================= RENDER UTAMA =================
function renderApp() {
  document.getElementById("pageTitle").innerText = appData.title;
  document.getElementById("pageIcon").innerText = appData.icon;
  document.getElementById("calloutText").innerText = appData.callout;
  document.getElementById("freeNotes").innerText = appData.notes || "";

  // Cover Image
  const coverImg = document.getElementById("coverImage");
  const repoBtn = document.getElementById("repositionBtn");
  const remBtn = document.getElementById("removeCoverBtn");
  if (appData.coverImage) {
    coverImg.src = appData.coverImage;
    coverImg.style.objectPosition = `center ${appData.coverPosY}%`;
    coverImg.classList.remove("hidden");
    repoBtn.classList.remove("hidden");
    remBtn.classList.remove("hidden");
  } else {
    coverImg.classList.add("hidden");
    repoBtn.classList.add("hidden");
    remBtn.classList.add("hidden");
  }

  document.getElementById("vocabCountText").innerText = `${appData.counters.vocab} / 100`;
  updateTimerUI();
  renderCalendar();
  renderSections();
  updateProgress();
}

// Progress Bar
function updateProgress() {
  let total = 0, done = 0;
  appData.sections.forEach(s => {
    s.todos.forEach(t => {
      total++;
      if (t.done) done++;
    });
  });
  const pct = total === 0 ? 0 : Math.round((done / total) * 100);
  document.getElementById("progressPercent").innerText = `${pct}% (${done}/${total})`;
  document.getElementById("progressFill").style.width = `${pct}%`;
}

// Interaksi To-Do & Section
function toggleTodo(sIdx, tIdx) {
  appData.sections[sIdx].todos[tIdx].done = !appData.sections[sIdx].todos[tIdx].done;
  saveData();
  renderSections();
}

function editTodoText(sIdx, tIdx, newText) {
  appData.sections[sIdx].todos[tIdx].text = newText.trim();
  saveData();
}

function deleteTodo(sIdx, tIdx) {
  appData.sections[sIdx].todos.splice(tIdx, 1);
  saveData();
  renderSections();
}

function addTodo(e, sIdx) {
  e.preventDefault();
  const input = e.target.querySelector("input");
  if (!input.value.trim()) return;
  appData.sections[sIdx].todos.push({
    id: "t-" + Date.now(),
    text: input.value.trim(),
    done: false
  });
  input.value = "";
  saveData();
  renderSections();
}

function editSectionTitle(sIdx, newTitle) {
  appData.sections[sIdx].title = newTitle.trim();
  saveData();
}

function deleteSection(sIdx) {
  if (confirm("Hapus seluruh blok kategori ini?")) {
    appData.sections.splice(sIdx, 1);
    saveData();
    renderSections();
  }
}

document.getElementById("addSectionBtn").addEventListener("click", () => {
  appData.sections.push({
    id: "sec-" + Date.now(),
    emoji: "✨",
    title: "Kategori Baru",
    bgColor: "#faf7f2",
    titleColor: "#37352f",
    date: "",
    todos: []
  });
  saveData();
  renderSections();
});

// Counter Widget
function updateCounter(type, delta) {
  appData.counters[type] = Math.max(0, Math.min(100, appData.counters[type] + delta));
  saveData();
  document.getElementById("vocabCountText").innerText = `${appData.counters.vocab} / 100`;
}

// Editable Title, Callout, Notes & Icon
document.getElementById("pageTitle").addEventListener("blur", (e) => {
  appData.title = e.target.innerText;
  saveData();
});

document.getElementById("calloutText").addEventListener("blur", (e) => {
  appData.callout = e.target.innerText;
  saveData();
});

document.getElementById("freeNotes").addEventListener("blur", (e) => {
  appData.notes = e.target.innerText;
  saveData();
});

const icons = ["🎯", "✨", "🌿", "📚", "💻", "🇰🇷", "🌙", "🚀", "🌷", "☀️"];
document.getElementById("pageIcon").addEventListener("click", () => {
  const next = icons[(icons.indexOf(appData.icon) + 1) % icons.length];
  appData.icon = next;
  saveData();
  document.getElementById("pageIcon").innerText = next;
});

// Upload & Kompres Foto Cover (Mendukung JPG, JPEG, PNG, JFIF)
document.getElementById("coverUpload").addEventListener("change", (e) => {
  const file = e.target.files[0];
  if (!file) return;

  const validExtensions = ["jpg", "jpeg", "png", "jfif"];
  const fileExt = file.name.split(".").pop().toLowerCase();
  if (!validExtensions.includes(fileExt) && !file.type.startsWith("image/")) {
    alert("Format file tidak didukung. Gunakan JPG, JPEG, PNG, atau JFIF.");
    return;
  }

  const isPng = fileExt === "png" || file.type === "image/png";
  const reader = new FileReader();
  reader.onload = function(event) {
    const img = new Image();
    img.onload = function() {
      const canvas = document.createElement("canvas");
      const maxWidth = 1200;
      const scale = Math.min(1, maxWidth / img.width);
      canvas.width = img.width * scale;
      canvas.height = img.height * scale;
      const ctx = canvas.getContext("2d");
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

      appData.coverImage = isPng
        ? canvas.toDataURL("image/png")
        : canvas.toDataURL("image/jpeg", 0.8);

      saveData();
      renderApp();
    };
    img.src = event.target.result;
  };
  reader.readAsDataURL(file);
});

document.getElementById("repositionBtn").addEventListener("click", () => {
  appData.coverPosY = (appData.coverPosY + 25) % 125;
  saveData();
  renderApp();
});

document.getElementById("removeCoverBtn").addEventListener("click", () => {
  appData.coverImage = "";
  saveData();
  renderApp();
});

// Registrasi Service Worker untuk Mode Offline
if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("sw.js");
}

renderApp();oals: Liburan Semester & Tahun Depan",
  icon: "🎯",
  callout: "Konsistensi kecil setiap hari (1–2 lembar buku, 5 menit workout) jauh lebih efektif daripada memaksakan diri di awal. Klik teks mana pun untuk mengedit!",
  coverImage: "",
  coverPosY: 50,
  timerMinutes: 5,
  puasaDates: [], // Format: "YYYY-MM-DD"
  counters: {
    vocab: 0
  },
  notes: "",
  sections: [
    {
      id: "sec-1",
      title: "🏖️ Fase 1: Fokus Liburan Semester",
      todos: [
        { id: "t1", text: "Nulis story (during holiday)", done: false },
        { id: "t2", text: "Bikin konsep branding IG (during holiday)", done: false },
        { id: "t3", text: "Bikin list konten (during semester 5)", done: false },
        { id: "t4", text: "Update CV", done: false },
        { id: "t5", text: "Daftar aslab", done: false },
        { id: "t6", text: "Nyari freelance", done: false }
      ]
    },
    {
      id: "sec-2",
      title: "🔄 Fase 2: Daily Habit & Self-Growth",
      todos: [
        { id: "t7", text: "Baca buku buat break (1–2 lembar per hari)", done: false },
        { id: "t8", text: "Workout 5 minutes every day (abs)", done: false },
        { id: "t9", text: "Belajar bakor (hafal 100 vocab + Hangul)", done: false },
        { id: "t10", text: "Puasa Daud 2 bulan full", done: false },
        { id: "t11", text: "Manage money better", done: false },
        { id: "t12", text: "Punya income tambahan (wish)", done: false }
      ]
    }
  ]
};

let appData = JSON.parse(localStorage.getItem("notionGoalsData")) || defaultData;
if (!appData.timerMinutes) appData.timerMinutes = 5;
if (!Array.isArray(appData.puasaDates)) appData.puasaDates = [];

function saveData() {
  localStorage.setItem("notionGoalsData", JSON.stringify(appData));
  updateProgress();
}

// ================= LOGIKA TIMER =================
let timerInterval = null;
let isRunning = false;
let remainingSeconds = appData.timerMinutes * 60;

function formatTime(sec) {
  const m = Math.floor(sec / 60).toString().padStart(2, "0");
  const s = (sec % 60).toString().padStart(2, "0");
  return `${m}:${s}`;
}

function updateTimerUI() {
  const display = document.getElementById("timerDisplay");
  const btn = document.getElementById("startPauseBtn");
  const input = document.getElementById("customMinutes");

  display.innerText = formatTime(remainingSeconds);
  input.value = appData.timerMinutes;

  if (isRunning) {
    display.classList.add("running");
    btn.innerText = "⏸ Pause";
  } else {
    display.classList.remove("running");
    btn.innerText = "▶ Start";
  }
}

function setCustomMinutes(val) {
  let mins = parseInt(val, 10);
  if (isNaN(mins) || mins < 1) mins = 1;
  if (mins > 180) mins = 180;

  clearInterval(timerInterval);
  isRunning = false;
  appData.timerMinutes = mins;
  remainingSeconds = mins * 60;
  saveData();
  updateTimerUI();
}

function adjustMinutes(delta) {
  setCustomMinutes(appData.timerMinutes + delta);
}

function playAlarmBeep() {
  try {
    const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    [0, 0.25, 0.5].forEach((delay) => {
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(880, audioCtx.currentTime + delay);
      gain.gain.setValueAtTime(0.2, audioCtx.currentTime + delay);
      gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + delay + 0.2);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(audioCtx.currentTime + delay);
      osc.stop(audioCtx.currentTime + delay + 0.2);
    });
  } catch (e) {
    console.log("Audio notification blocked:", e);
  }
}

function toggleTimer() {
  if (isRunning) {
    clearInterval(timerInterval);
    isRunning = false;
    updateTimerUI();
  } else {
    if (remainingSeconds <= 0) {
      remainingSeconds = appData.timerMinutes * 60;
    }
    isRunning = true;
    updateTimerUI();
    timerInterval = setInterval(() => {
      remainingSeconds--;
      updateTimerUI();
      if (remainingSeconds <= 0) {
        clearInterval(timerInterval);
        isRunning = false;
        updateTimerUI();
        playAlarmBeep();
        setTimeout(() => alert("⏰ Waktu selesai! Keren banget udah konsisten!"), 100);
      }
    }, 1000);
  }
}

function resetTimer() {
  clearInterval(timerInterval);
  isRunning = false;
  remainingSeconds = appData.timerMinutes * 60;
  updateTimerUI();
}

// ================= LOGIKA KALENDER PUASA DAUD =================
let currentCalDate = new Date();
const monthNames = [
  "Januari", "Februari", "Maret", "April", "Mei", "Juni",
  "Juli", "Agustus", "September", "Oktober", "November", "Desember"
];

function formatDateKey(year, month, day) {
  const m = String(month + 1).padStart(2, "0");
  const d = String(day).padStart(2, "0");
  return `${year}-${m}-${d}`;
}

function renderCalendar() {
  const year = currentCalDate.getFullYear();
  const month = currentCalDate.getMonth();

  document.getElementById("calendarMonthLabel").innerText = `${monthNames[month]} ${year}`;
  document.getElementById("puasaCountText").innerText = `${appData.puasaDates.length} / 30 Hari`;

  const grid = document.getElementById("puasaCalendarGrid");
  grid.innerHTML = "";

  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const today = new Date();
  const todayKey = formatDateKey(today.getFullYear(), today.getMonth(), today.getDate());

  for (let i = 0; i < firstDay; i++) {
    const emptyCell = document.createElement("div");
    emptyCell.className = "cal-day empty";
    grid.appendChild(emptyCell);
  }

  for (let day = 1; day <= daysInMonth; day++) {
    const dateKey = formatDateKey(year, month, day);
    const cell = document.createElement("div");
    cell.className = "cal-day";
    cell.innerText = day;

    if (dateKey === todayKey) cell.classList.add("today");
    if (appData.puasaDates.includes(dateKey)) cell.classList.add("fasting");

    cell.onclick = () => togglePuasaDate(dateKey);
    grid.appendChild(cell);
  }
}

function togglePuasaDate(dateKey) {
  const idx = appData.puasaDates.indexOf(dateKey);
  if (idx > -1) {
    appData.puasaDates.splice(idx, 1);
  } else {
    appData.puasaDates.push(dateKey);
  }
  saveData();
  renderCalendar();
}

function changeMonth(delta) {
  currentCalDate.setMonth(currentCalDate.getMonth() + delta);
  renderCalendar();
}

function autoFillPuasaDaud() {
  const confirmFill = confirm(
    "Otomatis isi jadwal Puasa Daud selang-seling (30 hari puasa selama 2 bulan) mulai dari hari ini? (Tanggal yang sudah ditandai sebelumnya akan diganti)"
  );
  if (!confirmFill) return;

  const newDates = [];
  const start = new Date();
  // 30 kali puasa selang-seling = rentang 60 hari
  for (let i = 0; i < 60; i += 2) {
    const d = new Date(start);
    d.setDate(start.getDate() + i);
    newDates.push(formatDateKey(d.getFullYear(), d.getMonth(), d.getDate()));
  }

  appData.puasaDates = newDates;
  saveData();
  renderCalendar();
}

// ================= RENDER UTAMA =================
function renderApp() {
  document.getElementById("pageTitle").innerText = appData.title;
  document.getElementById("pageIcon").innerText = appData.icon;
  document.getElementById("calloutText").innerText = appData.callout;
  document.getElementById("freeNotes").innerText = appData.notes || "";

  // Cover Image
  const coverImg = document.getElementById("coverImage");
  const repoBtn = document.getElementById("repositionBtn");
  const remBtn = document.getElementById("removeCoverBtn");
  if (appData.coverImage) {
    coverImg.src = appData.coverImage;
    coverImg.style.objectPosition = `center ${appData.coverPosY}%`;
    coverImg.classList.remove("hidden");
    repoBtn.classList.remove("hidden");
    remBtn.classList.remove("hidden");
  } else {
    coverImg.classList.add("hidden");
    repoBtn.classList.add("hidden");
    remBtn.classList.add("hidden");
  }

  // Counters, Timer & Calendar
  document.getElementById("vocabCountText").innerText = `${appData.counters.vocab} / 100`;
  updateTimerUI();
  renderCalendar();

  // Sections & Todos
  const container = document.getElementById("sectionsContainer");
  container.innerHTML = "";

  appData.sections.forEach((sec, sIdx) => {
    const secEl = document.createElement("div");
    secEl.className = "todo-section";

    secEl.innerHTML = `
      <div class="section-header">
        <div class="section-title" contenteditable="true" onblur="editSectionTitle(${sIdx}, this.innerText)">${sec.title}</div>
        <button class="delete-sec-btn" onclick="deleteSection(${sIdx})">Hapus Blok</button>
      </div>
      <div class="todo-list" id="list-${sec.id}"></div>
      <form class="add-todo-form" onsubmit="addTodo(event, ${sIdx})">
        <input type="text" class="add-todo-input" placeholder="+ Tambah to-do baru di blok ini..." required />
      </form>
    `;

    const listEl = secEl.querySelector(`#list-${sec.id}`);
    sec.todos.forEach((todo, tIdx) => {
      const itemEl = document.createElement("div");
      itemEl.className = `todo-item ${todo.done ? "completed" : ""}`;
      itemEl.innerHTML = `
        <input type="checkbox" ${todo.done ? "checked" : ""} onchange="toggleTodo(${sIdx}, ${tIdx})" />
        <div class="todo-text" contenteditable="true" onblur="editTodoText(${sIdx}, ${tIdx}, this.innerText)">${todo.text}</div>
        <button class="delete-todo-btn" onclick="deleteTodo(${sIdx}, ${tIdx})">✕</button>
      `;
      listEl.appendChild(itemEl);
    });

    container.appendChild(secEl);
  });

  updateProgress();
}

// Progress Bar
function updateProgress() {
  let total = 0, done = 0;
  appData.sections.forEach(s => {
    s.todos.forEach(t => {
      total++;
      if (t.done) done++;
    });
  });
  const pct = total === 0 ? 0 : Math.round((done / total) * 100);
  document.getElementById("progressPercent").innerText = `${pct}% (${done}/${total})`;
  document.getElementById("progressFill").style.width = `${pct}%`;
}

// Interaksi To-Do & Section
function toggleTodo(sIdx, tIdx) {
  appData.sections[sIdx].todos[tIdx].done = !appData.sections[sIdx].todos[tIdx].done;
  saveData();
  renderApp();
}

function editTodoText(sIdx, tIdx, newText) {
  appData.sections[sIdx].todos[tIdx].text = newText.trim();
  saveData();
}

function deleteTodo(sIdx, tIdx) {
  appData.sections[sIdx].todos.splice(tIdx, 1);
  saveData();
  renderApp();
}

function addTodo(e, sIdx) {
  e.preventDefault();
  const input = e.target.querySelector("input");
  if (!input.value.trim()) return;
  appData.sections[sIdx].todos.push({
    id: "t-" + Date.now(),
    text: input.value.trim(),
    done: false
  });
  input.value = "";
  saveData();
  renderApp();
}

function editSectionTitle(sIdx, newTitle) {
  appData.sections[sIdx].title = newTitle.trim();
  saveData();
}

function deleteSection(sIdx) {
  if (confirm("Hapus seluruh blok kategori ini?")) {
    appData.sections.splice(sIdx, 1);
    saveData();
    renderApp();
  }
}

document.getElementById("addSectionBtn").addEventListener("click", () => {
  appData.sections.push({
    id: "sec-" + Date.now(),
    title: "📌 Kategori Baru",
    todos: []
  });
  saveData();
  renderApp();
});

// Counter Widget
function updateCounter(type, delta) {
  appData.counters[type] = Math.max(0, Math.min(100, appData.counters[type] + delta));
  saveData();
  renderApp();
}

// Editable Title, Callout, Notes & Icon
document.getElementById("pageTitle").addEventListener("blur", (e) => {
  appData.title = e.target.innerText;
  saveData();
});

document.getElementById("calloutText").addEventListener("blur", (e) => {
  appData.callout = e.target.innerText;
  saveData();
});

document.getElementById("freeNotes").addEventListener("blur", (e) => {
  appData.notes = e.target.innerText;
  saveData();
});

const icons = ["🎯", "✨", "🌿", "📚", "💻", "🇰🇷", "🌙", "🚀"];
document.getElementById("pageIcon").addEventListener("click", () => {
  const next = icons[(icons.indexOf(appData.icon) + 1) % icons.length];
  appData.icon = next;
  saveData();
  renderApp();
});

// Upload & Kompres Foto Cover (Mendukung JPG, JPEG, PNG, JFIF)
document.getElementById("coverUpload").addEventListener("change", (e) => {
  const file = e.target.files[0];
  if (!file) return;

  const validExtensions = ["jpg", "jpeg", "png", "jfif"];
  const fileExt = file.name.split(".").pop().toLowerCase();
  if (!validExtensions.includes(fileExt) && !file.type.startsWith("image/")) {
    alert("Format file tidak didukung. Gunakan JPG, JPEG, PNG, atau JFIF.");
    return;
  }

  const isPng = fileExt === "png" || file.type === "image/png";
  const reader = new FileReader();
  reader.onload = function(event) {
    const img = new Image();
    img.onload = function() {
      const canvas = document.createElement("canvas");
      const maxWidth = 1200;
      const scale = Math.min(1, maxWidth / img.width);
      canvas.width = img.width * scale;
      canvas.height = img.height * scale;
      const ctx = canvas.getContext("2d");
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

      // Pertahankan PNG jika file asli PNG, selainnya JPEG terkompresi
      appData.coverImage = isPng
        ? canvas.toDataURL("image/png")
        : canvas.toDataURL("image/jpeg", 0.8);

      saveData();
      renderApp();
    };
    img.src = event.target.result;
  };
  reader.readAsDataURL(file);
});

document.getElementById("repositionBtn").addEventListener("click", () => {
  appData.coverPosY = (appData.coverPosY + 25) % 125;
  saveData();
  renderApp();
});

document.getElementById("removeCoverBtn").addEventListener("click", () => {
  appData.coverImage = "";
  saveData();
  renderApp();
});

// Registrasi Service Worker untuk Mode Offline
if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("sw.js");
}

renderApp();
