/* Zori Games — LocalStorage wrapper with graceful in-memory fallback. */
(function () {
  "use strict";
  var PREFIX = "zori.games.";
  var memory = {};
  var available = false;
  try {
    var probe = PREFIX + "__probe__";
    window.localStorage.setItem(probe, "1");
    window.localStorage.removeItem(probe);
    available = true;
  } catch (e) {
    available = false;
  }

  function read(key, fallback) {
    try {
      var raw = available ? window.localStorage.getItem(PREFIX + key) : memory[key];
      if (raw === null || raw === undefined) return fallback;
      return JSON.parse(raw);
    } catch (e) {
      return fallback;
    }
  }

  function write(key, value) {
    try {
      var raw = JSON.stringify(value);
      if (available) window.localStorage.setItem(PREFIX + key, raw);
      else memory[key] = raw;
    } catch (e) {
      memory[key] = JSON.stringify(value);
    }
  }

  window.ZoriStorage = {
    isPersistent: function () { return available; },
    getFavorites: function () {
      var v = read("favorites", []);
      return Array.isArray(v) ? v.filter(function (x) { return typeof x === "string"; }) : [];
    },
    setFavorites: function (ids) { write("favorites", ids); },
    isFavorite: function (id) { return this.getFavorites().indexOf(id) !== -1; },
    toggleFavorite: function (id) {
      var ids = this.getFavorites();
      var i = ids.indexOf(id);
      if (i === -1) ids.push(id); else ids.splice(i, 1);
      this.setFavorites(ids);
      return i === -1;
    },
    getRecentlyPlayed: function () {
      var v = read("recentlyPlayed", []);
      return Array.isArray(v) ? v.filter(function (x) { return typeof x === "string"; }) : [];
    },
    recordPlayed: function (id) {
      var ids = this.getRecentlyPlayed().filter(function (x) { return x !== id; });
      ids.unshift(id);
      write("recentlyPlayed", ids.slice(0, 12));
    },
    getPreference: function (key, fallback) {
      var prefs = read("preferences", {});
      return prefs && Object.prototype.hasOwnProperty.call(prefs, key) ? prefs[key] : fallback;
    },
    setPreference: function (key, value) {
      var prefs = read("preferences", {});
      if (!prefs || typeof prefs !== "object") prefs = {};
      prefs[key] = value;
      write("preferences", prefs);
    }
  };
})();
