"use strict";

const menuButton = document.querySelector(".menu-toggle");
const sidebar = document.querySelector(".sidebar");
const closeMenu = () => {
  sidebar.classList.remove("is-open");
  menuButton.setAttribute("aria-expanded", "false");
};
menuButton.addEventListener("click", () => {
  const expanded = menuButton.getAttribute("aria-expanded") !== "true";
  menuButton.setAttribute("aria-expanded", String(expanded));
  sidebar.classList.toggle("is-open", expanded);
});
document.addEventListener("keydown", event => {
  if (event.key === "Escape" && sidebar.classList.contains("is-open")) {
    closeMenu();
    menuButton.focus();
  }
});
const navigation = [...document.querySelectorAll(".sidebar nav a")];
navigation.forEach(link => link.addEventListener("click", closeMenu));

const copyStatus = document.getElementById("copy-status");
document.querySelectorAll("[data-copy]").forEach(button => {
  button.addEventListener("click", async () => {
    const code = document.getElementById(button.dataset.copy);
    try {
      await navigator.clipboard.writeText(code.textContent);
      button.textContent = "Copied";
      copyStatus.textContent = "Copied to clipboard.";
      window.setTimeout(() => { button.textContent = "Copy"; }, 1800);
    } catch {
      const selection = window.getSelection();
      const range = document.createRange();
      range.selectNodeContents(code);
      selection.removeAllRanges();
      selection.addRange(range);
      copyStatus.textContent = "Copy is unavailable. The command is selected; use your keyboard to copy it.";
    }
  });
});

if ("IntersectionObserver" in window) {
  const visibleSections = new Map();
  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => visibleSections.set(entry.target.id, entry.isIntersecting));
    const current = navigation.find(link => visibleSections.get(link.hash.slice(1)));
    if (current) navigation.forEach(link => {
      if (link === current) link.setAttribute("aria-current", "location");
      else link.removeAttribute("aria-current");
    });
  }, { rootMargin: "-90px 0px -45% 0px", threshold: 0 });
  document.querySelectorAll("main section[id]").forEach(section => observer.observe(section));
}

// Browser-local assignment aid: only exercise IDs are placed in the shareable URL.
const exerciseCards = [...document.querySelectorAll("[data-exercise]")];
const picks = [...document.querySelectorAll(".exercise-pick")];
const catalogIds = exerciseCards.map(card => card.dataset.exercise);
const assigned = new Set();
const requested = new URL(window.location.href).searchParams.get("exercises");
if (requested) requested.split(",").forEach(id => {
  if (catalogIds.includes(id) && assigned.size < 3) assigned.add(id);
});
const assignmentUrl = document.getElementById("assignment-url");
const copySession = document.getElementById("copy-session");
const clearSession = document.getElementById("clear-session");
const selectionStatus = document.getElementById("selection-status");

function renderAssignment(updateUrl) {
  const ids = catalogIds.filter(id => assigned.has(id));
  picks.forEach(pick => {
    pick.checked = assigned.has(pick.value);
    pick.disabled = assigned.size >= 3 && !pick.checked;
  });
  exerciseCards.forEach(card => card.classList.toggle("is-assigned", assigned.has(card.dataset.exercise)));
  document.getElementById("session-count").textContent = `${ids.length} of 3 selected`;
  document.getElementById("session-selection").textContent = ids.length ? ids.join(", ") : "Choose the IDs assigned by your interviewer.";
  copySession.disabled = clearSession.disabled = ids.length === 0;
  const url = new URL(window.location.href);
  if (ids.length) url.searchParams.set("exercises", ids.join(","));
  else url.searchParams.delete("exercises");
  if (updateUrl) window.history.replaceState(null, "", url);
  url.hash = "exercises";
  assignmentUrl.value = url.href;
  assignmentUrl.hidden = ids.length === 0;
  selectionStatus.textContent = ids.length === 3
    ? `Three tasks selected: ${ids.join(", ")}. Deselect one to choose another.`
    : "Shortlist up to three tasks. Nothing is submitted; the interviewer makes the actual assignment.";
}
picks.forEach(pick => pick.addEventListener("change", () => {
  if (pick.checked && assigned.size < 3) assigned.add(pick.value);
  else { assigned.delete(pick.value); pick.checked = false; }
  renderAssignment(true);
}));
clearSession.addEventListener("click", () => { assigned.clear(); renderAssignment(true); });
copySession.addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(assignmentUrl.value);
    copySession.textContent = "Link copied";
    copyStatus.textContent = "Assignment link copied.";
    window.setTimeout(() => { copySession.textContent = "Copy assignment link"; }, 1800);
  } catch {
    assignmentUrl.focus(); assignmentUrl.select();
    copyStatus.textContent = "Use your keyboard to copy the selected assignment link.";
  }
});
document.querySelectorAll("[data-level-filter]").forEach(button => button.addEventListener("click", () => {
  const level = button.dataset.levelFilter;
  document.querySelectorAll("[data-level-filter]").forEach(item => item.setAttribute("aria-pressed", String(item === button)));
  exerciseCards.forEach(card => { card.hidden = level !== "all" && card.dataset.level !== level; });
}));
exerciseCards.forEach(card => { if (assigned.has(card.dataset.exercise)) card.open = true; });
renderAssignment(false);
