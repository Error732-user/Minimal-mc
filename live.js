/* 「极简 / Minimal」公益服 实时刷新脚本（GitHub Pages 静态版） */
(function () {
  "use strict";

  var PING_URL = "https://cn.apihz.cn/api/fun/mcserver.php?id=10024693&key=e8423d5f8f20da1695ade08fc283e884&host=play.minimal.abrdns.com&port=25885&xy=0";
  var REFRESH_MS = 15000;
  var TICK_MS = 1000;

  function setText(key, value) {
    var nodes = document.querySelectorAll('[data-live="' + key + '"]');
    for (var i = 0; i < nodes.length; i++) nodes[i].textContent = value;
  }

  function pad(n) { return n < 10 ? "0" + n : "" + n; }

  function tickClock() {
    var now = new Date();
    setText("date", now.getFullYear() + "-" + pad(now.getMonth() + 1) + "-" + pad(now.getDate()));
    setText("time", pad(now.getHours()) + ":" + pad(now.getMinutes()) + ":" + pad(now.getSeconds()));
  }

  function renderPlayers(players) {
    var list = document.getElementById("player-list");
    var empty = document.getElementById("player-empty");
    if (!list) return;
    list.innerHTML = "";
    if (!players || players.length === 0) {
      if (empty) empty.hidden = false;
      return;
    }
    if (empty) empty.hidden = true;
    for (var i = 0; i < players.length; i++) {
      var li = document.createElement("li");
      li.textContent = players[i];
      list.appendChild(li);
    }
  }

  function setStatus(isOnline) {
    var statusNodes = document.querySelectorAll('[data-live="server-status"]');
    for (var s = 0; s < statusNodes.length; s++) {
      statusNodes[s].textContent = isOnline ? "在线" : "离线";
      statusNodes[s].classList.toggle("status-online", isOnline);
      statusNodes[s].classList.toggle("status-offline", !isOnline);
    }
  }

  function setOfflineFallback() {
    setStatus(false);
    setText("online_players", "0");
    renderPlayers([]);
  }

  function applyStatic(vars) {
    if (!vars) return;
    var walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, null, false);
    var node;
    while ((node = walker.nextNode())) {
      if (node.nodeValue && node.nodeValue.indexOf("{") !== -1) {
        node.nodeValue = node.nodeValue.replace(/\{([\w-]+)\}/g, function (m, k) {
          return k in vars ? String(vars[k]) : m;
        });
      }
    }
    var els = document.querySelectorAll("*");
    for (var i = 0; i < els.length; i++) {
      var attrs = els[i].attributes;
      for (var j = 0; j < attrs.length; j++) {
        if (attrs[j].value && attrs[j].value.indexOf("{") !== -1) {
          attrs[j].value = attrs[j].value.replace(/\{([\w-]+)\}/g, function (m, k) {
            return k in vars ? String(vars[k]) : m;
          });
        }
      }
    }
    Object.keys(vars).forEach(function (k) { setText(k, String(vars[k])); });
    if (vars.server_name) document.title = vars.server_name + " · Minimal 公益服";
  }

  function loadStatic() {
    return fetch("data.json?v=" + Date.now()).then(function (r) { return r.json(); }).then(applyStatic).catch(function () {});
  }

  function loadPing() {
    return fetch(PING_URL + "&_=" + Date.now())
      .then(function (r) { return r.json(); })
      .then(function (res) {
        if (!res || res.code !== 200 || !res.data) {
          setOfflineFallback();
          return;
        }
        var d = res.data;
        setStatus(!!d.status);
        if (d.players !== undefined) setText("online_players", String(d.players));
        if (d.max_players !== undefined) setText("max_players", String(d.max_players));
        if (d.players_sample && d.players_sample.length > 0) {
          renderPlayers(d.players_sample.map(function (p) { return p.name; }));
        } else {
          renderPlayers([]);
        }
      })
      .catch(function () {
        setOfflineFallback();
      });
  }

  loadStatic();
  loadPing();
  tickClock();

  if (window.setInterval) {
    window.setInterval(loadPing, REFRESH_MS);
    window.setInterval(tickClock, TICK_MS);
  }
})();
