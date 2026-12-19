/* 「极简 / Minimal」公益服 实时刷新脚本（GitHub Pages 静态版）
   - 固定变量：data.json
   - 在线人数/列表：外部 SLP Ping（api.mcsrvstat.us）
   - 历史玩家：stats.json（群机器人更新）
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
    // 文本节点
    var walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, null, false);
    var node;
    while ((node = walker.nextNode())) {
      if (node.nodeValue && node.nodeValue.indexOf("{") !== -1) {
        node.nodeValue = node.nodeValue.replace(/\{([\w-]+)\}/g, function (m, k) {
          return k in vars ? String(vars[k]) : m;
        });
      }
    }
    // 属性里的占位符（href / title / content 等）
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
    // data-live 元素也先填一次固定值
    Object.keys(vars).forEach(function (k) { setText(k, String(vars[k])); });
    // 同步 title
    if (vars.server_name) document.title = vars.server_name + " - Minimal 公益服";
  }

  function loadStatic() {
    return fetch("data.json").then(function (r) { return r.json(); }).then(applyStatic).catch(function () {});
  }

  function loadTotal() {
    return fetch("stats.json").then(function (r) { return r.json(); }).then(function (d) {
      if (d && typeof d.total_players === "number") setText("total", String(d.total_players));
    }).catch(function () {});
  }

  function loadPing() {
    return fetch(PING_URL).then(function (r) { return r.json(); }).then(function (d) {
      if (!d) return;
      if (d.online !== undefined) setText("online", String(d.online));
      if (d.max !== undefined) setText("max", String(d.max));
      if (d.players && d.players.list) renderPlayers(d.players.list);
      else renderPlayers([]);
      if (d.motd && d.motd.clean) setText("motd", d.motd.clean.join(" "));
    }).catch(function () {});
  }

  loadStatic();
  loadTotal();
  loadPing();
  tickClock();

  if (window.setInterval) {
    window.setInterval(loadPing, REFRESH_MS);
    window.setInterval(loadTotal, REFRESH_MS);
    window.setInterval(tickClock, TICK_MS);
  }
})();
