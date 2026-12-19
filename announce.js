(function () {
  "use strict";

  var WORKER_URL = "https://announce.minimal-mc.cc.cd";
  
  var modal = document.getElementById("announceModal");
  var openBtn = document.getElementById("announceBtn");
  var closeBtn = document.getElementById("announceClose");
  var adminBtn = document.getElementById("announceAdminBtn");
  var listBox = document.getElementById("announceList");
  var loginBox = document.getElementById("announceLogin");
  var editorBox = document.getElementById("announceEditor");
  var loginErr = document.getElementById("loginErr");

  var passInput = document.getElementById("adminPass");
  var toggleBtn = document.getElementById("togglePass");
  var loginBtn = document.getElementById("loginBtn");
  var loginCancel = document.getElementById("loginCancel");
  var saveBtn = document.getElementById("saveAnn");
  var cancelEdit = document.getElementById("cancelEdit");
  var annTitle = document.getElementById("annTitle");
  var annContent = document.getElementById("annContent");

  var editingId = null;

  function openModal() {
    modal.hidden = false;
    document.body.style.overflow = "hidden";
    loadAnnouncements();
  }

  function closeModal() {
    modal.hidden = true;
    document.body.style.overflow = "";
    loginBox.hidden = true;
    editorBox.hidden = true;
    editingId = null;
  }

  openBtn.addEventListener("click", openModal);
  closeBtn.addEventListener("click", closeModal);
  modal.addEventListener("click", function (e) { if (e.target === modal) closeModal(); });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && !modal.hidden) closeModal();
  });

  passInput.type = "password";
  toggleBtn.textContent = "👁";

  toggleBtn.addEventListener("click", function () {
    var showing = passInput.type === "text";
    passInput.type = showing ? "password" : "text";
    toggleBtn.textContent = showing ? "👁" : "🙈";
    toggleBtn.setAttribute("aria-label", showing ? "显示密码" : "隐藏密码");
  });

  passInput.addEventListener("paste", function (e) { e.preventDefault(); });

  // 拖动
  (function () {
    var box = document.getElementById("announceBox");
    var head = document.getElementById("announceDrag");
    var dragging = false, startX = 0, startY = 0, originX = 0, originY = 0;

    head.addEventListener("mousedown", function (e) {
      if (e.target.closest("button")) return;
      dragging = true;
      startX = e.clientX;
      startY = e.clientY;
      var rect = box.getBoundingClientRect();
      originX = rect.left;
      originY = rect.top;
      box.style.position = "fixed";
      box.style.left = originX + "px";
      box.style.top = originY + "px";
      box.style.margin = "0";
      e.preventDefault();
    });

    document.addEventListener("mousemove", function (e) {
      if (!dragging) return;
      box.style.left = (originX + e.clientX - startX) + "px";
      box.style.top = (originY + e.clientY - startY) + "px";
    });

    document.addEventListener("mouseup", function () { dragging = false; });

    head.addEventListener("touchstart", function (e) {
      if (e.target.closest("button")) return;
      var t = e.touches[0];
      dragging = true;
      startX = t.clientX;
      startY = t.clientY;
      var rect = box.getBoundingClientRect();
      originX = rect.left;
      originY = rect.top;
      box.style.position = "fixed";
      box.style.left = originX + "px";
      box.style.top = originY + "px";
      box.style.margin = "0";
    }, { passive: true });

    document.addEventListener("touchmove", function (e) {
      if (!dragging) return;
      var t = e.touches[0];
      box.style.left = (originX + t.clientX - startX) + "px";
      box.style.top = (originY + t.clientY - startY) + "px";
    }, { passive: true });

    document.addEventListener("touchend", function () { dragging = false; });
  })();

  // 读取公告：走 GitHub Pages，秒开
  function loadAnnouncements() {
    fetch("announcements.json?v=" + Date.now())
      .then(function (r) { return r.json(); })
      .then(function (list) {
        if (!Array.isArray(list)) list = [];
        renderList(list);
      })
      .catch(function () {
        listBox.innerHTML = '<p class="player-empty">公告加载失败</p>';
      });
  }

  function renderList(list) {
    if (!list.length) {
      listBox.innerHTML = '<p class="player-empty">暂无公告</p>';
      return;
    }
    var logged = !!sessionStorage.getItem("adminPass");
    listBox.innerHTML = list.map(function (a) {
      return '<div class="announce-item" data-id="' + a.id + '">' +
        '<h4>' + esc(a.title) + '</h4>' +
        '<p>' + esc(a.content) + '</p>' +
        '<small>' + esc(a.time) + '</small>' +
        (logged ? '<div class="ann-actions">' +
          '<button type="button" data-act="edit" data-id="' + a.id + '">修改</button>' +
          '<button type="button" data-act="del" data-id="' + a.id + '">删除</button>' +
        '</div>' : '') +
      '</div>';
    }).join("");

    if (logged) {
      listBox.querySelectorAll("button[data-act]").forEach(function (b) {
        b.addEventListener("click", function () {
          var id = b.getAttribute("data-id");
          if (b.getAttribute("data-act") === "del") deleteAnn(id);
          else editAnn(list.find(function (x) { return x.id === id; }));
        });
      });
    }
  }

  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  }

  function apiAdmin(payload) {
    return fetch(WORKER_URL + "/admin", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
  }

  // 点管理公告：在原弹窗内展开登录区，不隐藏列表
  adminBtn.addEventListener("click", function () {
    if (sessionStorage.getItem("adminPass")) {
      editorBox.hidden = false;
      loginBox.hidden = true;
      return;
    }
    loginBox.hidden = false;
    editorBox.hidden = true;
    loginErr.hidden = true;
  });

  loginCancel.addEventListener("click", function () {
    loginBox.hidden = true;
    loginErr.hidden = true;
  });

  loginBtn.addEventListener("click", function () {
    var username = document.getElementById("adminUser").value.trim();
    var password = passInput.value;
    if (!username || !password) {
      loginErr.textContent = "请输入用户名和密码";
      loginErr.hidden = false;
      return;
    }
    loginErr.hidden = true;
    apiAdmin({ action: "login", username: username, password: password })
      .then(function (r) {
        if (!r.ok) throw new Error("auth");
        sessionStorage.setItem("adminUser", username);
        sessionStorage.setItem("adminPass", password);
        loginBox.hidden = true;
        editorBox.hidden = false;
        loadAnnouncements();
      })
      .catch(function () {
        loginErr.textContent = "用户名或密码错误";
        loginErr.hidden = false;
      });
  });

  saveBtn.addEventListener("click", function () {
    var title = annTitle.value.trim();
    var content = annContent.value.trim();
    if (!title || !content) return;
    var payload = {
      action: editingId ? "update" : "add",
      username: sessionStorage.getItem("adminUser"),
      password: sessionStorage.getItem("adminPass"),
      announcement: { id: editingId, title: title, content: content },
    };
    apiAdmin(payload)
      .then(function (r) { return r.json(); })
      .then(function (res) {
        if (!res || !res.ok) throw new Error();
        annTitle.value = "";
        annContent.value = "";
        editingId = null;
        saveBtn.textContent = "发布公告";
        if (Array.isArray(res.list)) renderList(res.list);
        loadAnnouncements();
      })
      .catch(function () {
        alert("操作失败，请重新登录");
      });
  });

  cancelEdit.addEventListener("click", function () {
    annTitle.value = "";
    annContent.value = "";
    editingId = null;
    saveBtn.textContent = "发布公告";
    editorBox.hidden = true;
  });

  function editAnn(a) {
    if (!a) return;
    editingId = a.id;
    annTitle.value = a.title;
    annContent.value = a.content;
    saveBtn.textContent = "保存修改";
    editorBox.hidden = false;
    editorBox.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }

  function deleteAnn(id) {
    if (!confirm("确定删除这条公告？")) return;
    apiAdmin({
      action: "delete",
      username: sessionStorage.getItem("adminUser"),
      password: sessionStorage.getItem("adminPass"),
      announcement: { id: id },
    })
      .then(function (r) { return r.json(); })
      .then(function (res) {
        if (!res || !res.ok) throw new Error();
        if (Array.isArray(res.list)) renderList(res.list);
        loadAnnouncements();
      })
      .catch(function () {
        alert("删除失败，请重新登录");
      });
  }
})();
