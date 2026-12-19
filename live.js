/* 「极简 / Minimal」公益服 实时刷新脚本（GitHub Pages 静态版）
   - 固定变量：data.json
   - 在线人数/列表/状态：Cloudflare Worker 代理 SLP Ping
   - 时间：本地 new Date()
*/
(function () {
  "use strict";

  var PING_URL = "https://patient-poetry-1c8a.2456308376.workers.dev";
  var REFRESH_MS = 5000;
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

  // 替换 {var} 文本节点和属性里的占位符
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
    return fetch(PING_URL + "?v=" + Date.now()).then(function (r) { return r.json(); }).then(function (d) {
      if (!d) return;

      setText("server-status", d.online ? "在线" : "离线");

      if (d.players) {
        setText("online_players", String(d.players.online));
        setText("max_players", String(d.players.max));
        if (d.players.list && d.players.list.length > 0) {
          renderPlayers(d.players.list.map(function (p) { return p.name; }));
        } else {
          renderPlayers([]);
        }
      } else {
        renderPlayers([]);
      }

      if (d.motd && d.motd.clean) setText("motd", d.motd.clean.join(" — "));
    }).catch(function () {});
  }

  loadStatic();
  loadPing();
  tickClock();

  if (window.setInterval) {
    window.setInterval(loadPing, REFRESH_MS);
    window.setInterval(tickClock, TICK_MS);
  }
})();
