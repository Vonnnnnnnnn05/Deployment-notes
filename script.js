(function () {
  "use strict";

  const NOTES_STORAGE_KEY = "vps-deployment-notes-v1";

  const steps = Array.from(document.querySelectorAll(".doc-step"));
  const navLinks = Array.from(document.querySelectorAll(".nav-link"));
  const tocLinks = Array.from(document.querySelectorAll(".toc-link"));

  const searchInput = document.getElementById("doc-search");
  const clearSearchBtn = document.getElementById("clear-search-btn");
  const resetSearchBtn = document.getElementById("reset-search-btn");
  const searchStatus = document.getElementById("search-status");
  const noResultsBox = document.getElementById("no-results");

  const prevStepBtn = document.getElementById("prev-step-btn");
  const nextStepBtn = document.getElementById("next-step-btn");
  const prevStepLabel = document.getElementById("prev-step-label");
  const nextStepLabel = document.getElementById("next-step-label");

  const sidebar = document.getElementById("sidebar");
  const sidebarBackdrop = document.getElementById("sidebar-backdrop");
  const mobileMenuBtn = document.getElementById("mobile-menu-btn");
  const sidebarCloseBtn = document.getElementById("sidebar-close-btn");

  let activeStepId = steps.length > 0 ? steps[0].id : null;

  /* ========================================================================
     1. Personal Notebook Scratchpad per Chapter (localStorage)
     ======================================================================== */
  function loadSavedNotes() {
    try {
      const raw = localStorage.getItem(NOTES_STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : {};
      return parsed && typeof parsed === "object" ? parsed : {};
    } catch {
      return {};
    }
  }

  function saveNotesMap(notesMap) {
    try {
      localStorage.setItem(NOTES_STORAGE_KEY, JSON.stringify(notesMap));
    } catch {
      // Ignore storage errors in restricted environments
    }
  }

  const savedNotes = loadSavedNotes();

  steps.forEach((stepEl) => {
    const stepBody = stepEl.querySelector(".step-body");
    if (!stepBody) return;

    const noteBox = document.createElement("div");
    noteBox.className = "step-note-box";

    const noteHeader = document.createElement("div");
    noteHeader.className = "step-note-header";

    const noteLabel = document.createElement("label");
    noteLabel.className = "step-note-label";
    const textareaId = "note-input-" + stepEl.id;
    noteLabel.setAttribute("for", textareaId);
    noteLabel.textContent = "My Note";

    const noteStatus = document.createElement("span");
    noteStatus.className = "step-note-status";
    noteStatus.textContent = savedNotes[stepEl.id] ? "Saved" : "";

    noteHeader.appendChild(noteLabel);
    noteHeader.appendChild(noteStatus);

    const textarea = document.createElement("textarea");
    textarea.id = textareaId;
    textarea.className = "step-note-input";
    textarea.placeholder = "Write your own server note, IP reminder, or project-specific command here...";
    textarea.value = savedNotes[stepEl.id] || "";

    let saveTimer = null;
    textarea.addEventListener("input", () => {
      noteStatus.textContent = "Saving...";
      window.clearTimeout(saveTimer);
      saveTimer = window.setTimeout(() => {
        const val = textarea.value;
        if (val.trim() === "") {
          delete savedNotes[stepEl.id];
          noteStatus.textContent = "";
        } else {
          savedNotes[stepEl.id] = val;
          noteStatus.textContent = "Saved";
        }
        saveNotesMap(savedNotes);
      }, 250);
    });

    noteBox.appendChild(noteHeader);
    noteBox.appendChild(textarea);
    stepBody.appendChild(noteBox);
  });

  /* ========================================================================
     2. Copy-to-Clipboard for All Code Blocks
     ======================================================================== */
  function fallbackCopy(text) {
    const textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.setAttribute("readonly", "");
    textarea.style.position = "fixed";
    textarea.style.opacity = "0";
    document.body.appendChild(textarea);
    textarea.select();
    let ok = false;
    try {
      ok = document.execCommand("copy");
    } catch {
      ok = false;
    }
    document.body.removeChild(textarea);
    return ok;
  }

  function showCopiedState(btn) {
    const originalText = btn.textContent;
    btn.textContent = "Copied!";
    btn.classList.add("copied");
    window.setTimeout(() => {
      btn.textContent = originalText;
      btn.classList.remove("copied");
    }, 1800);
  }

  document.querySelectorAll(".copy-btn").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const codeBlock = btn.closest(".code-block");
      const codeEl = codeBlock ? codeBlock.querySelector("pre code") : null;
      if (!codeEl) return;

      const textToCopy = codeEl.innerText.trim();
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          await navigator.clipboard.writeText(textToCopy);
          showCopiedState(btn);
        } else if (fallbackCopy(textToCopy)) {
          showCopiedState(btn);
        }
      } catch {
        if (fallbackCopy(textToCopy)) {
          showCopiedState(btn);
        }
      }
    });
  });

  /* ========================================================================
     3. Active Section Highlighting & Previous / Next Pager
     ======================================================================== */
  function formatStepLabel(stepEl) {
    const num = String(stepEl.dataset.stepNumber || "").padStart(2, "0");
    const title = stepEl.dataset.title || "";
    return "Note " + num + ": " + title;
  }

  function setActiveStep(stepId) {
    if (!stepId || activeStepId === stepId) return;
    activeStepId = stepId;

    navLinks.forEach((link) => {
      link.classList.toggle("active", link.dataset.step === stepId);
    });

    tocLinks.forEach((link) => {
      link.classList.toggle("active", link.dataset.step === stepId);
    });

    updatePagerButtons();
  }

  function updatePagerButtons() {
    const visibleSteps = steps.filter((s) => !s.classList.contains("search-hidden"));
    const currentIndex = visibleSteps.findIndex((s) => s.id === activeStepId);
    const index = currentIndex >= 0 ? currentIndex : 0;

    if (visibleSteps.length === 0) {
      prevStepBtn.disabled = true;
      nextStepBtn.disabled = true;
      prevStepLabel.textContent = "No notes";
      nextStepLabel.textContent = "No notes";
      return;
    }

    if (index <= 0) {
      prevStepBtn.disabled = true;
      prevStepLabel.textContent = "Start of Notebook";
    } else {
      prevStepBtn.disabled = false;
      prevStepLabel.textContent = formatStepLabel(visibleSteps[index - 1]);
    }

    if (index >= visibleSteps.length - 1) {
      nextStepBtn.disabled = true;
      nextStepLabel.textContent = "End of Notebook";
    } else {
      nextStepBtn.disabled = false;
      nextStepLabel.textContent = formatStepLabel(visibleSteps[index + 1]);
    }
  }

  function scrollToStep(stepEl) {
    if (!stepEl) return;
    stepEl.scrollIntoView({ behavior: "smooth", block: "start" });
    setActiveStep(stepEl.id);
  }

  prevStepBtn.addEventListener("click", () => {
    const visibleSteps = steps.filter((s) => !s.classList.contains("search-hidden"));
    const idx = visibleSteps.findIndex((s) => s.id === activeStepId);
    if (idx > 0) {
      scrollToStep(visibleSteps[idx - 1]);
    }
  });

  nextStepBtn.addEventListener("click", () => {
    const visibleSteps = steps.filter((s) => !s.classList.contains("search-hidden"));
    const idx = visibleSteps.findIndex((s) => s.id === activeStepId);
    if (idx >= 0 && idx < visibleSteps.length - 1) {
      scrollToStep(visibleSteps[idx + 1]);
    }
  });

  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);

        if (visible.length > 0) {
          setActiveStep(visible[0].target.id);
        }
      },
      {
        rootMargin: "-15% 0px -65% 0px",
        threshold: 0.05
      }
    );

    steps.forEach((step) => observer.observe(step));
  }

  /* ========================================================================
     4. Sidebar & Mobile Drawer Navigation
     ======================================================================== */
  function openMobileMenu() {
    sidebar.classList.add("is-open");
    sidebarBackdrop.hidden = false;
    mobileMenuBtn.setAttribute("aria-expanded", "true");
  }

  function closeMobileMenu() {
    sidebar.classList.remove("is-open");
    sidebarBackdrop.hidden = true;
    mobileMenuBtn.setAttribute("aria-expanded", "false");
  }

  if (mobileMenuBtn) {
    mobileMenuBtn.addEventListener("click", openMobileMenu);
  }
  if (sidebarCloseBtn) {
    sidebarCloseBtn.addEventListener("click", closeMobileMenu);
  }
  if (sidebarBackdrop) {
    sidebarBackdrop.addEventListener("click", closeMobileMenu);
  }

  navLinks.forEach((link) => {
    link.addEventListener("click", (event) => {
      event.preventDefault();
      const targetId = link.dataset.step;
      const targetEl = document.getElementById(targetId);
      if (targetEl) {
        scrollToStep(targetEl);
      }
      closeMobileMenu();
    });
  });

  tocLinks.forEach((link) => {
    link.addEventListener("click", (event) => {
      const href = link.getAttribute("href");
      if (!href || !href.startsWith("#")) return;
      const targetEl = document.querySelector(href);
      if (targetEl) {
        event.preventDefault();
        targetEl.scrollIntoView({ behavior: "smooth", block: "start" });
        if (link.dataset.step) {
          setActiveStep(link.dataset.step);
        }
      }
    });
  });

  /* ========================================================================
     5. Search Functionality (includes personal notes)
     ======================================================================== */
  function runSearch(query) {
    const term = query.trim().toLowerCase();
    clearSearchBtn.hidden = term.length === 0;

    let matchCount = 0;

    steps.forEach((stepEl) => {
      const noteInput = stepEl.querySelector(".step-note-input");
      const personalNoteText = noteInput ? noteInput.value.toLowerCase() : "";
      const text = stepEl.textContent.toLowerCase() + " " + personalNoteText;
      const isMatch = term === "" || text.includes(term);

      stepEl.classList.toggle("search-hidden", !isMatch);

      const navLink = navLinks.find((l) => l.dataset.step === stepEl.id);
      if (navLink) {
        navLink.classList.toggle("search-hidden", !isMatch);
      }

      if (isMatch) {
        matchCount += 1;
      }
    });

    document.querySelectorAll(".accordion-item").forEach((item) => {
      const trigger = item.querySelector(".accordion-trigger");
      const panel = item.querySelector(".accordion-panel");
      if (!trigger || !panel) return;

      if (term !== "" && item.textContent.toLowerCase().includes(term)) {
        trigger.setAttribute("aria-expanded", "true");
        panel.hidden = false;
      }
    });

    if (term === "") {
      searchStatus.textContent = "";
      noResultsBox.hidden = true;
    } else {
      searchStatus.textContent = matchCount + (matchCount === 1 ? " note found" : " notes found");
      noResultsBox.hidden = matchCount > 0;
    }

    const firstVisible = steps.find((s) => !s.classList.contains("search-hidden"));
    if (firstVisible && (!activeStepId || document.getElementById(activeStepId).classList.contains("search-hidden"))) {
      setActiveStep(firstVisible.id);
    } else {
      updatePagerButtons();
    }
  }

  if (searchInput) {
    searchInput.addEventListener("input", () => {
      runSearch(searchInput.value);
    });
  }

  function clearSearch() {
    searchInput.value = "";
    runSearch("");
    searchInput.focus();
  }

  if (clearSearchBtn) {
    clearSearchBtn.addEventListener("click", clearSearch);
  }
  if (resetSearchBtn) {
    resetSearchBtn.addEventListener("click", clearSearch);
  }

  /* ========================================================================
     6. Expandable Troubleshooting Accordions
     ======================================================================== */
  document.querySelectorAll(".accordion-trigger").forEach((trigger) => {
    trigger.addEventListener("click", () => {
      const isExpanded = trigger.getAttribute("aria-expanded") === "true";
      const panel = trigger.nextElementSibling;
      trigger.setAttribute("aria-expanded", String(!isExpanded));
      if (panel) {
        panel.hidden = isExpanded;
      }
    });
  });

  /* ========================================================================
     Initial Render
     ======================================================================== */
  updatePagerButtons();
})();
