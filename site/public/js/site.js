function formatTime(value) {
  const iso = String(value).replace(" UTC", "Z").replace(" ", "T");
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString("zh-CN", { timeZone: "Asia/Shanghai", hour12: false }) + "（上海时间）";
}

function escapeHtml(text) {
  return String(text)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function renderMarkdown(src) {
  const lines = src.replaceAll("\r\n", "\n").split("\n");
  const html = [];
  let inList = false;
  let inTable = false;
  const closeList = () => {
    if (inList) {
      html.push("</ul>");
      inList = false;
    }
  };
  const closeTable = () => {
    if (inTable) {
      html.push("</tbody></table>");
      inTable = false;
    }
  };
  for (const raw of lines) {
    const line = raw.trimEnd();
    if (!line.trim()) {
      closeList();
      closeTable();
      continue;
    }
    if (line.startsWith("|")) {
      closeList();
      const cells = line.split("|").slice(1, -1).map((c) => c.trim());
      if (cells.every((c) => /^:?-+:?$/.test(c))) continue;
      if (!inTable) {
        html.push("<table><tbody>");
        inTable = true;
      }
      html.push("<tr>" + cells.map((c) => `<td>${inline(c)}</td>`).join("") + "</tr>");
      continue;
    }
    closeTable();
    if (line.startsWith("### ")) {
      closeList();
      html.push(`<h3>${inline(line.slice(4))}</h3>`);
    } else if (line.startsWith("## ")) {
      closeList();
      html.push(`<h2>${inline(line.slice(3))}</h2>`);
    } else if (line.startsWith("# ")) {
      closeList();
      html.push(`<h1>${inline(line.slice(2))}</h1>`);
    } else if (line.startsWith("- ")) {
      if (!inList) {
        html.push("<ul>");
        inList = true;
      }
      html.push(`<li>${inline(line.slice(2))}</li>`);
    } else if (line.startsWith("> ")) {
      closeList();
      html.push(`<blockquote>${inline(line.slice(2))}</blockquote>`);
    } else if (line === "---") {
      closeList();
      html.push("<hr />");
    } else {
      closeList();
      html.push(`<p>${inline(line)}</p>`);
    }
  }
  closeList();
  closeTable();
  return html.join("\n");
}

function inline(text) {
  return escapeHtml(text)
    .replaceAll(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    .replaceAll(/`(.+?)`/g, "<code>$1</code>");
}

async function loadMarkdown(url, targetId) {
  const el = document.getElementById(targetId);
  const res = await fetch(url);
  const text = await res.text();
  el.innerHTML = renderMarkdown(text);
}

async function loadMessages() {
  const list = document.getElementById("messageList");
  const res = await fetch("/api/messages");
  const data = await res.json();
  if (!data.messages.length) {
    list.innerHTML = "<p class='note'>还没有留言。写下第一条即可。</p>";
    return;
  }
  list.innerHTML = data.messages.map((m) => `
    <article class="msg-item">
      <div><strong>${escapeHtml(m.name)}</strong><time>${escapeHtml(formatTime(m.created_at))}</time></div>
      <p>${escapeHtml(m.body)}</p>
    </article>
  `).join("");
}

function bindMessageForm() {
  const form = document.getElementById("messageForm");
  if (!form) return;
  const status = document.getElementById("messageStatus");
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    status.textContent = "正在保存…";
    const name = form.name.value.trim();
    const body = form.body.value.trim();
    const res = await fetch("/api/messages", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, body }),
    });
    const data = await res.json();
    if (!res.ok) {
      status.textContent = data.error || "保存失败";
      return;
    }
    form.reset();
    status.textContent = "已保存。刷新页面后仍在。";
    await loadMessages();
  });
  loadMessages();
}

document.addEventListener("DOMContentLoaded", () => {
  const md = document.body.dataset.markdown;
  const target = document.body.dataset.target;
  if (md && target) loadMarkdown(md, target);
  bindMessageForm();
});
