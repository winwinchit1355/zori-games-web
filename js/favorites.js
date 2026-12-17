/* Zori Games — favorite toggle buttons (event delegation) + toast. */
(function () {
  "use strict";

  var toastTimer = null;
  function toast(message) {
    var el = document.getElementById("toast");
    if (!el) return;
    el.textContent = message;
    el.classList.add("show");
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function () { el.classList.remove("show"); }, 2400);
  }

  function syncButtons(id, isFav) {
    document.querySelectorAll('[data-fav="' + id + '"]').forEach(function (btn) {
      btn.classList.toggle("is-fav", isFav);
      btn.setAttribute("aria-pressed", isFav ? "true" : "false");
    });
  }

  function init(onChange) {
    document.addEventListener("click", function (event) {
      var btn = event.target.closest("[data-fav]");
      if (!btn || !window.ZoriStorage) return;
      var id = btn.getAttribute("data-fav");
      var isFav = window.ZoriStorage.toggleFavorite(id);
      syncButtons(id, isFav);
      toast(isFav ? "Added to favorites ♥" : "Removed from favorites");
      if (typeof onChange === "function") onChange(id, isFav);
    });
  }

  window.ZoriFavorites = { init: init, toast: toast, syncButtons: syncButtons };
})();
