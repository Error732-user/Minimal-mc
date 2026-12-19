/* ============================================================
   「极简 / Minimal」公益服 实时刷新脚本
   ------------------------------------------------------------
   - 每 1 秒拉一次 /api/status，刷新所有带 data-live 的元素
   - 日期时间每秒本地走字（用服务器时间戳对齐，不依赖请求）
   - 关闭 api-enabled 时静默失败，页面保留服务端渲染的数据
   ============================================================ */
(function () {
  "use strict";

  var REFRESH_MS = 1000;            // 接口刷新间隔：1 秒
  var TICK_MS = 1000;               // 时钟刷新间隔：1 秒

  var serverTs = null;              // 最近一次拿到的服务器时间戳
  var localAtSync = 0;              // 拿到时间戳时的本地时间

  /* ---------- 通用：给所有 data-live="key" 赋值 ---------- */
  function setText(key, value) {
    var nodes = document.querySelectorAll('[data-live="' + key + '"]');
    for (var i = 0; i < nodes.length; i++) {
      nodes[i].textContent = value;
    }
  }

  /* ---------- 运行时间格式化 ---------- */
  function formatUptime(totalSeconds) {
    var days = Math.floor(totalSeconds / 86400);
    var hours = Math.floor((totalSeconds % 86400) / 3600);
    var minutes = Math.floor((totalSeconds % 3600) / 60);
    var seconds = totalSeconds % 60;
    if (days > 0) return days + "天" + hours + "小时" + minutes + "分" + seconds + "秒";
    if (hours > 0) return hours + "小时" + minutes + "分" + seconds + "秒";
    if (minutes > 0) return minutes + "分" + seconds + "秒";
    return seconds + "秒";
  }

  function pad(n) { return n < 10 ? "0" + n : "" + n; }

  /* ---------- 日期时间：每秒走一格 ---------- */
  function tickClock() {
    var now;
    if (serverTs !== null) {
      // 用服务器时间戳 + 本地流逝时间，既准又不会等请求
      now = new Date(serverTs + (Date.now() - localAtSync));
    } else {
      now = new Date();
    }
    setText("date", now.getFullYear() + "-" + pad(now.getMonth() + 1) + "-" + pad(now.getDate()));
    setText("time", pad(now.getHours()) + ":" + pad(now.getMinutes()) + ":" + pad(now.getSeconds()));
  }

  /* ---------- 在线玩家列表 ---------- */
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
      var item = document.createElement("li");
      item.textContent = players[i];
      list.appendChild(item);
    }
  }

  /* ---------- 应用接口数据 ---------- */
  function applyStatus(data) {
    if (!data) return;

    // 服务器时间
    if (typeof data.timestamp === "number") {
      serverTs = data.timestamp;
      localAtSync = Date.now();
      tickClock();
    }

    // 人数与性能
    setText("online", String(data.online));
    setText("max", String(data.max));
    setText("total", String(data.totalPlayers));
    setText("tps", data.tps === null || data.tps === undefined ? "N/A" : Number(data.tps).toFixed(1));
    setText("memory", String(data.memoryUsedMb));
    setText("memory-max", String(data.memoryMaxMb));
    setText("uptime", formatUptime(data.uptimeSeconds || 0));

    // 服务器信息（接口有就刷新，没有就保持页面原样）
    if (data.serverName !== undefined && data.serverName !== null) setText("server_name", String(data.serverName));
    if (data.motd !== undefined && data.motd !== null) setText("motd", String(data.motd));
    if (data.whitelist !== undefined && data.whitelist !== null) setText("whitelist", data.whitelist ? "开启" : "关闭");

    renderPlayers(data.players);
  }

  /* ---------- 拉取 ---------- */
  function fetchStatus() {
    if (!window.fetch) return;
    fetch("/api/status", { headers: { "Accept": "application/json" } })
      .then(function (response) {
        if (!response.ok) throw new Error("HTTP " + response.status);
        return response.json();
      })
      .then(applyStatus)
      .catch(function () {
        // API 关闭或网络异常时静默处理，页面保留服务端渲染的数据
      });
  }

  fetchStatus();
  tickClock();

  if (window.setInterval) {
    window.setInterval(fetchStatus, REFRESH_MS);   // 数据：每秒
    window.setInterval(tickClock, TICK_MS);        // 时钟：每秒
  }
})();
