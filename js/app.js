"use strict";

/* Password Generator — secure random, entropy-based strength meter. */

var CHAR_SETS = {
  upper: "ABCDEFGHIJKLMNOPQRSTUVWXYZ",
  lower: "abcdefghijklmnopqrstuvwxyz",
  digits: "0123456789",
  symbols: "!@#$%^&*()-_=+[]{};:,.<>?/~"
};
var AMBIGUOUS = "0O1lI";

var els = {};
["password-output", "copy-btn", "generate-btn", "clear-history-btn",
 "length-range", "length-value", "length-display",
 "opt-upper", "opt-lower", "opt-digits", "opt-symbols",
 "opt-no-ambiguous", "opt-memorable",
 "card-upper", "card-lower", "card-digits", "card-symbols",
 "card-ambiguous", "card-memorable",
 "strength-fill", "strength-label", "strength-detail",
 "history-list", "history-empty", "history-panel",
 "nav-toggle", "mobile-menu", "site-header", "toast", "year"
].forEach(function (id) { els[id] = document.getElementById(id); });

var currentPassword = "";
var history = [];

/* ---- secure random helpers ---- */
function secureRandomInt(max) {
  // Rejection sampling so every index is equally likely.
  var array = new Uint32Array(1);
  var limit = Math.floor(4294967296 / max) * max;
  var value;
  do {
    window.crypto.getRandomValues(array);
    value = array[0];
  } while (value >= limit);
  return value % max;
}

function shuffleInPlace(arr) {
  for (var i = arr.length - 1; i > 0; i--) {
    var j = secureRandomInt(i + 1);
    var tmp = arr[i]; arr[i] = arr[j]; arr[j] = tmp;
  }
  return arr;
}

/* ---- generation ---- */
function activeSets() {
  var sets = [];
  if (els["opt-upper"].checked) sets.push(CHAR_SETS.upper);
  if (els["opt-lower"].checked) sets.push(CHAR_SETS.lower);
  if (els["opt-digits"].checked) sets.push(CHAR_SETS.digits);
  if (els["opt-symbols"].checked && !els["opt-memorable"].checked) sets.push(CHAR_SETS.symbols);
  return sets;
}

function buildPool(sets) {
  var pool = sets.join("");
  if (els["opt-no-ambiguous"].checked) {
    pool = pool.split("").filter(function (ch) { return AMBIGUOUS.indexOf(ch) === -1; }).join("");
  }
  return pool;
}

function generatePassword() {
  var sets = activeSets();
  var length = parseInt(els["length-range"].value, 10);
  if (sets.length === 0) {
    currentPassword = "";
    els["password-output"].textContent = "Pick at least one character set above.";
    updateStrength("", 0);
    return;
  }
  var pool = buildPool(sets);
  // Guarantee at least one char from each selected set, then fill the rest.
  var chars = sets.map(function (set) {
    var clean = els["opt-no-ambiguous"].checked
      ? set.split("").filter(function (ch) { return AMBIGUOUS.indexOf(ch) === -1; }).join("")
      : set;
    return clean[secureRandomInt(clean.length)];
  });
  while (chars.length < length) {
    chars.push(pool[secureRandomInt(pool.length)]);
  }
  shuffleInPlace(chars);
  currentPassword = chars.join("");
  els["password-output"].textContent = currentPassword;
  updateStrength(currentPassword, pool.length);
  pushHistory(currentPassword);
  var out = document.querySelector(".result-panel");
  if (out) { out.classList.remove("pop"); void out.offsetWidth; out.classList.add("pop"); }
}

/* ---- strength (entropy) ---- */
function strengthInfo(password, poolSize) {
  if (!password || poolSize < 2) return { bits: 0, label: "Too weak", color: "#ff6b6b", pct: 4 };
  var bits = Math.round(password.length * Math.log2(poolSize));
  if (bits < 28) return { bits: bits, label: "Weak", color: "#ff6b6b", pct: 18 };
  if (bits < 48) return { bits: bits, label: "Fair", color: "#ffd166", pct: 38 };
  if (bits < 72) return { bits: bits, label: "Good", color: "#ffb03a", pct: 58 };
  if (bits < 100) return { bits: bits, label: "Strong", color: "#7ee081", pct: 80 };
  return { bits: bits, label: "Very strong", color: "#7ee081", pct: 100 };
}

function updateStrength(password, poolSize) {
  var info = strengthInfo(password, poolSize);
  els["strength-fill"].style.width = info.pct + "%";
  els["strength-fill"].style.background = info.color;
  els["strength-label"].textContent = info.label;
  els["strength-detail"].textContent = password
    ? "About " + info.bits + " bits of entropy — a computer guessing a trillion passwords a second would need centuries to crack it."
    : "Select at least one character set to generate a password.";
}

/* ---- history (session only) ---- */
function pushHistory(password) {
  history.unshift(password);
  if (history.length > 5) history.pop();
  renderHistory();
}

function renderHistory() {
  els["history-list"].innerHTML = "";
  els["history-empty"].style.display = history.length ? "none" : "";
  history.forEach(function (pw) {
    var li = document.createElement("li");
    li.className = "history-item";
    var code = document.createElement("code");
    code.textContent = pw;
    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "mini-btn";
    btn.textContent = "Copy";
    btn.addEventListener("click", function () { copyText(pw); });
    li.appendChild(code);
    li.appendChild(btn);
    els["history-list"].appendChild(li);
  });
}

/* ---- copy ---- */
function copyText(text) {
  function done() { showToast("Copied to clipboard ✓"); }
  function fallback() {
    var ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand("copy"); done(); }
    catch (e) { showToast("Copy failed — select the password manually"); }
    document.body.removeChild(ta);
  }
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(text).then(done, fallback);
  } else {
    fallback();
  }
}

/* ---- toast ---- */
var toastTimer = null;
function showToast(message) {
  els.toast.textContent = message;
  els.toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(function () { els.toast.classList.remove("show"); }, 2400);
}

/* ---- wiring ---- */
function syncToggleCard(checkboxId, cardId) {
  var box = els[checkboxId];
  var card = els[cardId];
  card.classList.toggle("on", box.checked);
  box.addEventListener("change", function () {
    card.classList.toggle("on", box.checked);
    ensureAtLeastOneSet(checkboxId);
    generatePassword();
  });
}

function ensureAtLeastOneSet(changedId) {
  var boxes = [els["opt-upper"], els["opt-lower"], els["opt-digits"], els["opt-symbols"]];
  if (boxes.every(function (b) { return !b.checked; })) {
    // Re-enable the one the user just turned off — a password needs a charset.
    els[changedId].checked = true;
    var cardMap = {
      "opt-upper": "card-upper", "opt-lower": "card-lower",
      "opt-digits": "card-digits", "opt-symbols": "card-symbols"
    };
    els[cardMap[changedId]].classList.add("on");
    showToast("At least one character set must stay on");
  }
}

els["length-range"].addEventListener("input", function () {
  els["length-value"].textContent = els["length-range"].value;
  els["length-display"].textContent = els["length-range"].value;
  generatePassword();
});
els["opt-no-ambiguous"].addEventListener("change", function () {
  els["card-ambiguous"].classList.toggle("on", els["opt-no-ambiguous"].checked);
  generatePassword();
});
els["opt-memorable"].addEventListener("change", function () {
  els["card-memorable"].classList.toggle("on", els["opt-memorable"].checked);
  if (els["opt-memorable"].checked) {
    els["opt-symbols"].checked = false;
    els["card-symbols"].classList.remove("on");
  }
  generatePassword();
});
["upper", "lower", "digits", "symbols"].forEach(function (kind) {
  syncToggleCard("opt-" + kind, "card-" + kind);
});

els["generate-btn"].addEventListener("click", function () {
  generatePassword();
  showToast("Fresh password generated 🎲");
});
els["copy-btn"].addEventListener("click", function () {
  if (!currentPassword) { showToast("Generate a password first"); return; }
  copyText(currentPassword);
});
els["clear-history-btn"].addEventListener("click", function () {
  history = [];
  renderHistory();
  showToast("History cleared");
});

/* Header + nav */
window.addEventListener("scroll", function () {
  els["site-header"].classList.toggle("scrolled", window.scrollY > 8);
}, { passive: true });
els["nav-toggle"].addEventListener("click", function () {
  var open = els["mobile-menu"].classList.toggle("open");
  els["nav-toggle"].setAttribute("aria-expanded", String(open));
});
els["mobile-menu"].querySelectorAll("a").forEach(function (a) {
  a.addEventListener("click", function () {
    els["mobile-menu"].classList.remove("open");
    els["nav-toggle"].setAttribute("aria-expanded", "false");
  });
});

/* Reveal on scroll */
var revealObserver = new IntersectionObserver(function (entries) {
  entries.forEach(function (entry) {
    if (entry.isIntersecting) { entry.target.classList.add("visible"); revealObserver.unobserve(entry.target); }
  });
}, { threshold: 0.12 });
document.querySelectorAll(".reveal").forEach(function (el) { revealObserver.observe(el); });

els.year.textContent = new Date().getFullYear();

/* First password on load */
generatePassword();
