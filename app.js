(() => {
  const YEAR = 2026;
  const MONTH_INDEX = 11;
  const PREVIEW_KEY = "nosotros31";
  const preview = new URLSearchParams(location.search).get("preview") === PREVIEW_KEY;
  const openedKey = `nuestro-diciembre-${YEAR}-abiertos`;
  const openedDays = new Set(JSON.parse(localStorage.getItem(openedKey) || "[]"));

  const welcome = document.querySelector("#welcome");
  const calendar = document.querySelector("#calendar");
  const enterButton = document.querySelector("#enter-calendar");
  const grid = document.querySelector("#calendar-grid");
  const dialog = document.querySelector("#memory-dialog");
  const closeButton = document.querySelector("#close-memory");
  const previousButton = document.querySelector("#previous-memory");
  const nextButton = document.querySelector("#next-memory");
  const toast = document.querySelector("#toast");
  const countdownPanel = document.querySelector("#next-reveal");
  const countdown = document.querySelector("#countdown");
  const countdownLabel = document.querySelector("#countdown-label");
  let currentDay = 1;
  let lastUnlockedDay = -1;

  function colombiaNow() {
    return new Date(new Date().toLocaleString("en-US", { timeZone: "America/Bogota" }));
  }

  function unlockedThrough() {
    if (preview) return 31;
    const date = colombiaNow();
    if (date.getFullYear() > YEAR) return 31;
    if (date.getFullYear() < YEAR) return 0;
    if (date.getMonth() > MONTH_INDEX) return 31;
    if (date.getMonth() < MONTH_INDEX) return 0;
    return Math.min(date.getDate(), 31);
  }

  function isUnlocked(day) {
    return day <= unlockedThrough();
  }

  function nextUnlock() {
    const available = unlockedThrough();
    if (available >= 31) return null;
    const nextDay = available === 0 ? 1 : available + 1;
    return {
      day: nextDay,
      at: new Date(Date.UTC(YEAR, MONTH_INDEX, nextDay, 5, 0, 0))
    };
  }

  function twoDigits(value) {
    return String(value).padStart(2, "0");
  }

  function updateCountdown() {
    if (preview) {
      countdownLabel.textContent = "Vista previa activa: todos los sobres están disponibles";
      countdownPanel.classList.add("next-reveal--complete");
      return;
    }

    const next = nextUnlock();
    const available = unlockedThrough();
    if (available !== lastUnlockedDay) {
      lastUnlockedDay = available;
      createCalendar();
    }

    if (!next) {
      countdownLabel.textContent = "Ya puedes abrir todos nuestros recuerdos";
      countdownPanel.classList.add("next-reveal--complete");
      return;
    }

    countdownPanel.classList.remove("next-reveal--complete");
    countdownLabel.textContent = next.day === 1 ? "El primer sobre se abre en" : `El sobre ${next.day} se abre en`;
    const remaining = Math.max(0, next.at.getTime() - Date.now());
    const totalSeconds = Math.floor(remaining / 1000);
    const days = Math.floor(totalSeconds / 86400);
    const hours = Math.floor((totalSeconds % 86400) / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;
    document.querySelector("#countdown-days").textContent = twoDigits(days);
    document.querySelector("#countdown-hours").textContent = twoDigits(hours);
    document.querySelector("#countdown-minutes").textContent = twoDigits(minutes);
    document.querySelector("#countdown-seconds").textContent = twoDigits(seconds);
    countdown.setAttribute("aria-label", `${days} días, ${hours} horas, ${minutes} minutos y ${seconds} segundos para abrir el sobre ${next.day}`);
  }

  function showToast(message) {
    toast.textContent = message;
    toast.classList.add("toast--visible");
    window.clearTimeout(showToast.timer);
    showToast.timer = window.setTimeout(() => toast.classList.remove("toast--visible"), 2800);
  }

  function updateProgress() {
    const count = openedDays.size;
    document.querySelector("#progress-text").textContent = `${count} de 31 recuerdos abiertos`;
    document.querySelector("#progress-bar").style.width = `${(count / 31) * 100}%`;
  }

  function createCalendar() {
    grid.replaceChildren();
    const available = unlockedThrough();
    const nextLockedDay = available < 31 ? available + 1 : null;
    memories.forEach((memory) => {
      const unlocked = isUnlocked(memory.day);
      const opened = openedDays.has(memory.day);
      const button = document.createElement("button");
      button.type = "button";
      button.className = "day";
      if (opened) button.classList.add("day--opened");
      if (!preview && available === memory.day) button.classList.add("day--today");
      if (!preview && nextLockedDay === memory.day) button.classList.add("day--next");
      button.disabled = !unlocked;
      button.dataset.day = memory.day;
      button.setAttribute("aria-label", unlocked ? `Abrir recuerdo del ${memory.day} de diciembre` : `Recuerdo del ${memory.day} de diciembre, todavía cerrado`);
      button.innerHTML = `<span class="day__number">${String(memory.day).padStart(2, "0")}</span><span class="day__state">${unlocked ? (opened ? "Volver a leer" : "Abrir sobre") : "Disponible pronto"}</span>`;
      button.addEventListener("click", () => openMemory(memory.day));
      grid.append(button);
    });
    updateProgress();
  }

  function openMemory(day) {
    if (!isUnlocked(day)) {
      showToast(`Este sobre se abrirá el ${day} de diciembre.`);
      return;
    }
    const memory = memories[day - 1];
    currentDay = day;
    openedDays.add(day);
    localStorage.setItem(openedKey, JSON.stringify([...openedDays]));
    document.querySelector("#memory-day").textContent = `${day} de diciembre`;
    document.querySelector("#memory-title").textContent = memory.title;
    document.querySelector("#memory-text").textContent = memory.text;
    const photo = document.querySelector("#memory-photo");
    photo.src = memory.photo;
    photo.alt = `Nuestro recuerdo del ${day} de diciembre`;
    previousButton.disabled = day === 1 || !isUnlocked(day - 1);
    nextButton.disabled = day === 31 || !isUnlocked(day + 1);
    createCalendar();
    if (!dialog.open) dialog.showModal();
  }

  function enterCalendar() {
    welcome.hidden = true;
    calendar.hidden = false;
    calendar.scrollIntoView({ block: "start" });
  }

  enterButton.addEventListener("click", enterCalendar);
  closeButton.addEventListener("click", () => dialog.close());
  previousButton.addEventListener("click", () => openMemory(currentDay - 1));
  nextButton.addEventListener("click", () => openMemory(currentDay + 1));
  dialog.addEventListener("click", (event) => {
    const bounds = dialog.getBoundingClientRect();
    const outside = event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom;
    if (outside) dialog.close();
  });

  if (preview) {
    document.querySelector("#welcome-hint").textContent = "Modo de vista previa: todos los recuerdos están disponibles.";
  }
  createCalendar();
  updateCountdown();
  window.setInterval(updateCountdown, 1000);
})();
