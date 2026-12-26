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
  counters: { vocab: 0 },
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

// Muat data secara aman (anti-crash jika localStorage lama korup)
function loadSafeData() {
  try {
    const raw = localStorage.getItem("notionGoalsData");
    if (!raw) return structuredClone(defaultData);
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return structuredClone(defaultData);

    const data = Object.assign(structuredClone(defaultData), parsed);
    if (!data.counters || typeof data.counters !== "object") data.counters = { vocab: 0 };
    if (typeof data.counters.vocab !== "number") data.counters.vocab = 0;
    if (!data.timerMinutes || isNaN(data.timerMinutes)) data.timerMinutes = 5;
    if (!Array.isArray(data.puasaDates)) data.puasaDates = [];
    if (!Array.isArray(data.sections) || data.sections.length === 0) {
      data.sections = structuredClone(defaultData.sections);
    }

    data.sections.forEach((sec, idx) => {
      if (!sec.id) sec.id = "sec-" + Date.now() + "-" + idx;
      if (!sec.emoji) sec.emoji = "📌";
      if (!sec.bgColor) sec.bgColor = "#ffffff";
      if (!sec.titleColor) sec.titleColor = "#37352f";
      if (sec.date === undefined) sec.date = "";
      if (!Array.isArray(sec.todos)) sec.todos = [];
    });
    return data;
  } catch (err) {
    console.warn("Resetting corrupted storage:", err);
    localStorage.removeItem("notionGoalsData");
    return structuredClone(defaultData);
  }
}

let appData = loadSafeData();
let openEmojiIdx = null;
let openColorIdx = null;

function saveData() {
  try {
    localStorage.setItem("notionGoalsData", JSON.stringify(appData));
  } catch (e) {
    console.warn("Storage full:", e);
  }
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
  if (!display || !btn || !input) return;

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
  } catch (e) {}
}

function toggleTimer() {
  if (isRunning) {
    clearInterval(timerInterval);
    isRunning = false;
    updateTimerUI();
  } else {
    if (remainingSeconds <= 0) remainingSeconds = appData.timerMinutes * 60;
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
  const grid = document.getElementById("puasaCalendarGrid");
  const monthLabel = document.getElementById("calendarMonthLabel");
  const countText = document.getElementById("puasaCountText");
  if (!grid || !monthLabel || !countText) return;

  const year = currentCalDate.getFullYear();
  const month = currentCalDate.getMonth();

  monthLabel.innerText = `${monthNames[month]} ${year}`;
  countText.innerText = `${appData.puasaDates.length} / 30 Hari`;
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
  const ok = confirm("Otomatis isi jadwal Puasa Daud selang-seling (30 hari puasa) mulai hari ini?");
  if (!ok) return;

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

// ================= RENDER SECTIONS =================
function renderSections() {
  const container = document.getElementById("sectionsContainer");
  if (!container) return;
  container.innerHTML = "";

  appData.sections.forEach((sec, sIdx) => {
    const secEl = document.createElement("div");
    secEl.className = "todo-section";
    secEl.style.backgroundColor = sec.bgColor || "#ffffff";

    const emojiPopoverHtml =
      openEmojiIdx === sIdx
        ? `<div class="popover-menu">
            <span class="popover-label">Pilih Emoticon</span>
            <div class="emoji-grid">
              ${EMOJI_OPTIONS.map(
                (em) => `<button type="button" class="emoji-option" onclick="selectSectionEmoji(${sIdx}, '${em}')">${em}</button>`
              ).join("")}
            </div>
          </div>`
        : "";

    const colorPopoverHtml =
      openColorIdx === sIdx
        ? `<div class="popover-menu color-popover">
            <span class="popover-label">Warna Background Blok</span>
            <div class="swatch-row">
              ${BG_PALETTES.map(
                (p) => `<button type="button" class="color-swatch" style="background:${p.hex}" title="${p.name}" onclick="setSectionBg(${sIdx}, '${p.hex}')"></button>`
              ).join("")}
              <input type="color" class="custom-color-input" value="${sec.bgColor}" title="Pilih warna bebas" onchange="setSectionBg(${sIdx}, this.value)" />
            </div>
            <span class="popover-label">Warna Judul Kategori</span>
            <div class="swatch-row" style="margin-bottom:0">
              ${TITLE_COLORS.map(
                (p) => `<button type="button" class="color-swatch" style="background:${p.hex}" title="${p.name}" onclick="setSectionTitleColor(${sIdx}, '${p.hex}')"></button>`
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
  const titleEl = document.getElementById("pageTitle");
  const iconEl = document.getElementById("pageIcon");
  const calloutEl = document.getElementById("calloutText");
  const notesEl = document.getElementById("freeNotes");

  if (titleEl) titleEl.innerText = appData.title;
  if (iconEl) iconEl.innerText = appData.icon;
  if (calloutEl) calloutEl.innerText = appData.callout;
  if (notesEl) notesEl.innerText = appData.notes || "";

  const coverImg = document.getElementById("coverImage");
  const repoBtn = document.getElementById("repositionBtn");
  const remBtn = document.getElementById("removeCoverBtn");
  if (coverImg && repoBtn && remBtn) {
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
  }

  const vocabEl = document.getElementById("vocabCountText");
  if (vocabEl) vocabEl.innerText = `${appData.counters.vocab} / 100`;

  updateTimerUI();
  renderCalendar();
  renderSections();
  updateProgress();
}

function updateProgress() {
  let total = 0, done = 0;
  appData.sections.forEach((s) => {
    s.todos.forEach((t) => {
      total++;
      if (t.done) done++;
    });
  });
  const pct = total === 0 ? 0 : Math.round((done / total) * 100);
  const pctEl = document.getElementById("progressPercent");
  const fillEl = document.getElementById("progressFill");
  if (pctEl) pctEl.innerText = `${pct}% (${done}/${total})`;
  if (fillEl) fillEl.style.width = `${pct}%`;
}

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

function updateCounter(type, delta) {
  appData.counters[type] = Math.max(0, Math.min(100, appData.counters[type] + delta));
  saveData();
  const vocabEl = document.getElementById("vocabCountText");
  if (vocabEl) vocabEl.innerText = `${appData.counters.vocab} / 100`;
}

// Pasang event listener dengan aman
document.addEventListener("DOMContentLoaded", () => {
  renderApp();

  const addSecBtn = document.getElementById("addSectionBtn");
  if (addSecBtn) {
    addSecBtn.addEventListener("click", () => {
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
  }

  const pageTitle = document.getElementById("pageTitle");
  if (pageTitle) {
    pageTitle.addEventListener("blur", (e) => {
      appData.title = e.target.innerText;
      saveData();
    });
  }

  const calloutText = document.getElementById("calloutText");
  if (calloutText) {
    calloutText.addEventListener("blur", (e) => {
      appData.callout = e.target.innerText;
      saveData();
    });
  }

  const freeNotes = document.getElementById("freeNotes");
  if (freeNotes) {
    freeNotes.addEventListener("blur", (e) => {
      appData.notes = e.target.innerText;
      saveData();
    });
  }

  const icons = ["🎯", "✨", "🌿", "📚", "💻", "🇰🇷", "🌙", "🚀", "🌷", "☀️"];
  const pageIcon = document.getElementById("pageIcon");
  if (pageIcon) {
    pageIcon.addEventListener("click", () => {
      const next = icons[(icons.indexOf(appData.icon) + 1) % icons.length];
      appData.icon = next;
      saveData();
      pageIcon.innerText = next;
    });
  }

  const coverUpload = document.getElementById("coverUpload");
  if (coverUpload) {
    coverUpload.addEventListener("change", (e) => {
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
      reader.onload = function (event) {
        const img = new Image();
        img.onload = function () {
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
  }

  const repoBtn = document.getElementById("repositionBtn");
  if (repoBtn) {
    repoBtn.addEventListener("click", () => {
      appData.coverPosY = (appData.coverPosY + 25) % 125;
      saveData();
      renderApp();
    });
  }

  const remBtn = document.getElementById("removeCoverBtn");
  if (remBtn) {
    remBtn.addEventListener("click", () => {
      appData.coverImage = "";
      saveData();
      renderApp();
    });
  }

  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("sw.js");
  }
});

// ================= LOGIKA VOCAB BAKOR LIST =================
if (!Array.isArray(appData.vocabList)) appData.vocabList = [];
let showVocabList = true;

function renderVocabList() {
  const container = document.getElementById("vocabListContainer");
  const countText = document.getElementById("vocabCountText");
  if (!container) return;

  // Hitung jumlah dari vocab yang dicentang atau counter manual
  const memorizedCount = appData.vocabList.filter((v) => v.done).length;
  const totalDisplay = Math.max(memorizedCount, appData.counters.vocab || 0);
  if (countText) {
    countText.innerText = `${totalDisplay} / 100`;
  }

  if (!showVocabList) {
    container.style.display = "none";
    return;
  }
  container.style.display = "flex";

  if (appData.vocabList.length === 0) {
    container.innerHTML = `<div class="vocab-empty">Belum ada vocab. Ketik kata Korea & artinya di atas!</div>`;
    return;
  }

  container.innerHTML = appData.vocabList
    .map(
      (item, idx) => `
      <div class="vocab-item ${item.done ? "memorized" : ""}">
        <input type="checkbox" ${item.done ? "checked" : ""} onchange="toggleVocab(${idx})" />
        <div class="vocab-text-wrap">
          <div class="vocab-word">${item.word}</div>
          <div class="vocab-meaning">${item.meaning}</div>
        </div>
        <button type="button" class="vocab-del-btn" onclick="deleteVocab(${idx})" title="Hapus">✕</button>
      </div>
    `
    )
    .join("");
}

function addVocab(e) {
  e.preventDefault();
  const wordInput = document.getElementById("vocabWordInput");
  const meaningInput = document.getElementById("vocabMeaningInput");
  const word = wordInput.value.trim();
  const meaning = meaningInput.value.trim();
  if (!word || !meaning) return;

  appData.vocabList.unshift({
    id: "v-" + Date.now(),
    word,
    meaning,
    done: false
  });
  wordInput.value = "";
  meaningInput.value = "";
  saveData();
  renderVocabList();
}

function toggleVocab(idx) {
  appData.vocabList[idx].done = !appData.vocabList[idx].done;
  saveData();
  renderVocabList();
}

function deleteVocab(idx) {
  appData.vocabList.splice(idx, 1);
  saveData();
  renderVocabList();
}

function toggleVocabList() {
  showVocabList = !showVocabList;
  const btn = document.getElementById("toggleVocabBtn");
  if (btn) btn.innerText = showVocabList ? "Sembunyikan" : "Lihat List";
  renderVocabList();
}

// Panggil otomatis saat halaman pertama kali dibuka
renderVocabList();
