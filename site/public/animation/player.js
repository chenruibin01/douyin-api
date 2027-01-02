(function () {
  const params = new URLSearchParams(location.search);
  const record = params.get("record") === "1";
  const startEp = Number(params.get("ep") || "1");
  if (record) document.body.classList.add("record");

  const sceneEl = document.getElementById("scene");
  const actorsEl = document.getElementById("actors");
  const kickerEl = document.getElementById("kicker");
  const epLabelEl = document.getElementById("epLabel");
  const titleEl = document.getElementById("sceneTitle");
  const lineEl = document.getElementById("sceneLine");
  const subEl = document.getElementById("subtitle");
  const controlsEl = document.getElementById("controls");
  const voiceEl = document.getElementById("voice");

  const episodes = window.DIAMOND_EPISODES;
  let currentEp = startEp;
  let playing = false;

  function svgPerson(kind) {
    const palettes = {
      buddha: { robe: "#e0b04a", inner: "#f3d48a", skin: "#e8bc86", hair: "#2c2118" },
      subhuti: { robe: "#8d6236", inner: "#c4a06a", skin: "#ddb07a", hair: "#d9d0c4" },
      monk: { robe: "#b5813f", inner: "#d7b06a", skin: "#ddb07a", hair: "#2c2118" },
      townsfolk: { robe: "#3d6b8a", inner: "#7aa0b8", skin: "#e4b888", hair: "#2c2118" },
      giver: { robe: "#3f6b4a", inner: "#7aa07a", skin: "#e4b888", hair: "#2c2118" },
      receiver: { robe: "#8a4a3a", inner: "#c48a72", skin: "#ddb07a", hair: "#3a2a20" },
      manager: { robe: "#2f4a6b", inner: "#6d86a8", skin: "#e4b888", hair: "#1b140f" },
      team: { robe: "#4a6b5a", inner: "#86a894", skin: "#ddb07a", hair: "#2c2118" },
      dipankara: { robe: "#d8b56a", inner: "#f0d59a", skin: "#e8bc86", hair: "#2c2118" },
      traveler: { robe: "#5a4a78", inner: "#8d7eaa", skin: "#e4b888", hair: "#2c2118" },
      ascetic: { robe: "#c4b08a", inner: "#e2d3b0", skin: "#ddb07a", hair: "#d9d0c4" },
      king: { robe: "#8d2f2a", inner: "#c46a4a", skin: "#e4b888", hair: "#1b140f" }
    };
    const p = palettes[kind] || palettes.monk;
    const sacred = kind === "buddha" || kind === "dipankara";
    const halo = sacred
      ? `<circle cx="60" cy="52" r="34" fill="none" stroke="#ffe7a3" stroke-width="3" opacity="0.9"/>
         <circle cx="60" cy="52" r="40" fill="#ffe7a3" opacity="0.12"/>`
      : "";
    const crown = kind === "king"
      ? `<path d="M36 34 L46 12 L60 30 L74 12 L84 34 Z" fill="#f0d59a" stroke="#8a5a22" stroke-width="1.5"/>
         <rect x="36" y="32" width="48" height="6" rx="2" fill="#d4a24a"/>`
      : "";
    const hair = sacred
      ? `<ellipse cx="60" cy="24" rx="11" ry="13" fill="${p.hair}"/>
         <path d="M40 50 Q42 28 60 26 Q78 28 80 50" fill="${p.hair}"/>`
      : kind === "subhuti" || kind === "ascetic"
        ? `<path d="M38 50 Q40 26 60 24 Q80 26 82 50 Q70 40 60 40 Q50 40 38 50" fill="${p.hair}"/>`
        : `<path d="M38 50 Q42 24 60 22 Q78 24 82 50" fill="${p.hair}"/>`;
    const bowl = kind === "buddha"
      ? `<ellipse cx="92" cy="128" rx="12" ry="7" fill="#6a4a2c"/><path d="M82 128 Q92 140 102 128" fill="#8a6238"/>`
      : "";
    const eyes = sacred
      ? `<path d="M48 52 Q52 55 56 52" stroke="#3a2a20" fill="none" stroke-width="1.6"/>
         <path d="M64 52 Q68 55 72 52" stroke="#3a2a20" fill="none" stroke-width="1.6"/>`
      : `<circle cx="52" cy="52" r="2.1" fill="#2a2118"/><circle cx="68" cy="52" r="2.1" fill="#2a2118"/>`;
    return `
      <svg viewBox="0 0 120 220" aria-hidden="true">
        ${halo}${crown}
        ${hair}
        <ellipse cx="60" cy="54" rx="20" ry="22" fill="${p.skin}"/>
        ${eyes}
        <path d="M55 64 Q60 68 65 64" stroke="#8a4a32" fill="none" stroke-width="1.4"/>
        <path d="M50 74 Q60 80 70 74 L78 92 L42 92 Z" fill="${p.skin}"/>
        <path d="M34 92 Q60 82 86 92 L98 176 Q60 196 22 176 Z" fill="${p.robe}"/>
        <path d="M46 96 Q60 108 74 96 L70 150 Q60 158 50 150 Z" fill="${p.inner}" opacity="0.85"/>
        <path d="M34 108 Q22 128 30 150" stroke="${p.robe}" stroke-width="14" fill="none" stroke-linecap="round"/>
        <path d="M86 108 Q100 126 92 148" stroke="${p.robe}" stroke-width="14" fill="none" stroke-linecap="round"/>
        <ellipse cx="40" cy="188" rx="12" ry="7" fill="${p.skin}"/>
        <ellipse cx="80" cy="188" rx="12" ry="7" fill="${p.skin}"/>
        ${bowl}
      </svg>`;
  }

  function trees() {
    return `
      <div class="gate"></div>
      <div class="tree" style="left:4%;height:130px"></div>
      <div class="tree t2" style="left:16%;height:168px"></div>
      <div class="tree t3" style="left:28%;height:120px"></div>
      <div class="tree t2" style="right:8%;height:160px"></div>
      <div class="tree" style="right:20%;height:124px"></div>
      <div class="tree t3" style="right:32%;height:108px"></div>
      <div class="lotus" style="left:44%"></div>
      <div class="lotus" style="left:50%; animation-delay:.6s"></div>
      <div class="lotus" style="left:56%; animation-delay:1.1s"></div>`;
  }

  function city() {
    return `
      <div class="building" style="left:6%;width:130px;height:150px"></div>
      <div class="roof" style="left:4%;bottom:calc(26% + 150px);border-left-width:68px;border-right-width:68px"></div>
      <div class="building" style="left:24%;width:96px;height:118px;background:#d7c09a"></div>
      <div class="roof" style="left:23%;bottom:calc(26% + 118px);border-left-width:52px;border-right-width:52px;border-bottom-color:#7a3428"></div>
      <div class="building" style="right:20%;width:150px;height:170px"></div>
      <div class="roof" style="right:18%;bottom:calc(26% + 170px);border-left-width:78px;border-right-width:78px"></div>
      <div class="building" style="right:5%;width:88px;height:108px;background:#b8956a"></div>
      <div class="stall" style="left:42%"></div>`;
  }

  function paintBackground(bg) {
    const map = {
      grove: `<div class="bg sky-dawn"></div><div class="sun"></div>${trees()}<div class="ground"></div>`,
      city: `<div class="bg sky-day"></div><div class="sun"></div>${city()}<div class="ground sand"></div>`,
      assembly: `<div class="bg sky-gold"></div>${trees()}<div class="ground"></div>`,
      cosmos: `<div class="bg sky-night"></div><div class="moon"></div><div class="ground stone"></div>`,
      beings: `<div class="bg sky-day"></div><div class="sun"></div><div class="ground"></div>
        <div class="being-row">
          <div class="being">卵生</div><div class="being">胎生</div>
          <div class="being">湿生</div><div class="being">化生</div>
        </div>`,
      masks: `<div class="bg sky-dusk"></div><div class="ground stone"></div>
        <div class="mask-row">
          <div class="chip">我相</div><div class="chip">人相</div>
          <div class="chip">众生相</div><div class="chip">寿者相</div>
        </div>`,
      office: `<div class="bg" style="background:linear-gradient(#d9e4ee,#f4efe4)"></div>
        <div class="building" style="left:10%;width:80%;height:220px;bottom:22%;background:#efe6d4"></div>
        <div class="ground floor"></div>`,
      give: `<div class="bg sky-day"></div><div class="sun"></div>${trees()}<div class="ground"></div>`,
      space: `<div class="bg sky-night"></div><div class="moon"></div>
        <div class="orb-row"><div class="chip">东</div><div class="chip">南</div><div class="chip">西</div><div class="chip">北</div><div class="chip">上下</div></div>`,
      lamp: `<div class="bg sky-gold"></div><div class="sun"></div><div class="ground"></div>`,
      marks: `<div class="bg sky-gold"></div><div class="ground"></div>`,
      raft: `<div class="bg sky-day"></div><div class="ground water"></div><div class="raft"></div>`,
      fruits: `<div class="bg sky-dawn"></div>${trees()}<div class="ground"></div>`,
      forest: `<div class="bg sky-day"></div>${trees()}<div class="tree t2" style="left:40%;height:170px"></div><div class="ground"></div>`,
      king: `<div class="bg sky-dusk"></div><div class="ground sand"></div>
        <div class="building" style="left:8%;width:160px;height:150px;background:#8d6a4a"></div>`,
      darklight: `<div class="bg sky-night"></div><div class="sun" style="opacity:.9"></div><div class="ground stone"></div>`,
      eyes: `<div class="bg sky-night"></div><div class="moon"></div><div class="ground"></div>`,
      river: `<div class="bg sky-day"></div><div class="ground water"></div>`,
      warn: `<div class="bg sky-dusk"></div><div class="ground stone"></div>`,
      dream: `<div class="bg sky-dream"></div>
        <div class="bubble-dream" style="left:18%;bottom:20%;width:40px;height:40px"></div>
        <div class="bubble-dream" style="left:48%;bottom:10%;width:70px;height:70px;animation-delay:1s"></div>
        <div class="bubble-dream" style="left:72%;bottom:24%;width:28px;height:28px;animation-delay:2s"></div>
        <div class="ground water"></div>`,
      close: `<div class="bg sky-gold"></div><div class="sun"></div><div class="ground"></div>`
    };
    sceneEl.innerHTML = map[bg] || map.grove;
  }

  function placeActors(scene) {
    actorsEl.innerHTML = "";
    const list = scene.actors || [];
    const positions = {
      1: ["46%"],
      2: ["28%", "58%"],
      3: ["18%", "42%", "64%"]
    };
    const xs = positions[Math.min(list.length, 3)] || [];
    list.forEach((name, i) => {
      if (name === "monks") {
        ["8%", "78%", "88%"].forEach((left, idx) => {
          const el = document.createElement("div");
          el.className = "actor small";
          el.style.left = left;
          el.innerHTML = svgPerson("monk");
          el.style.animationDelay = idx * 0.2 + "s";
          actorsEl.appendChild(el);
        });
        return;
      }
      if (name === "townsfolk" || name === "team" || name === "beings" || name === "masks" || name === "raft") {
        if (name === "townsfolk" || name === "team") {
          const el = document.createElement("div");
          el.className = "actor small";
          el.style.left = "72%";
          el.innerHTML = svgPerson(name === "team" ? "team" : "townsfolk");
          actorsEl.appendChild(el);
        }
        return;
      }
      const el = document.createElement("div");
      el.className = "actor";
      el.style.left = xs[i] || "40%";
      el.innerHTML = svgPerson(name);
      if (scene.action === "walk" && (name === "buddha" || name === "traveler")) el.classList.add("walk");
      if (scene.action === "bow" && name === "subhuti") el.classList.add("bow");
      if (scene.action === "anger" && name === "king") el.classList.add("anger");
      if (name === "buddha" || name === "dipankara") {
        el.classList.add("float", "photo");
        el.innerHTML = `<img src="/images/buddha-figure.jpg" alt="佛陀造像" />`;
      }
      actorsEl.appendChild(el);
    });
  }

  function showScene(ep, scene, index) {
    paintBackground(scene.bg);
    placeActors(scene);
    kickerEl.textContent = scene.kicker;
    epLabelEl.textContent = ep.subtitle + "  " + (index + 1) + "/" + ep.scenes.length;
    titleEl.textContent = scene.title;
    lineEl.textContent = scene.line;
    subEl.textContent = scene.speak;
  }

  function audioPath(epId, sceneIndex) {
    return "../audio/e" + epId + "-" + String(sceneIndex + 1).padStart(2, "0") + ".mp3";
  }

  function wait(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  function playAudio(src) {
    return new Promise((resolve) => {
      voiceEl.src = src;
      voiceEl.dataset.fallbackMs = "8000";
      const done = () => {
        voiceEl.removeEventListener("ended", done);
        voiceEl.removeEventListener("error", done);
        resolve();
      };
      voiceEl.addEventListener("ended", done);
      voiceEl.addEventListener("error", done);
      const p = voiceEl.play();
      if (p && p.catch) {
        p.catch(() => {
          const fallback = Number(voiceEl.dataset.fallbackMs || "7000");
          setTimeout(done, fallback);
        });
      }
    });
  }

  async function playEpisode(epId) {
    const ep = episodes.find((e) => e.id === epId);
    if (!ep) return;
    currentEp = epId;
    playing = true;
    renderControls();
    for (let i = 0; i < ep.scenes.length; i++) {
      if (!playing) return;
      showScene(ep, ep.scenes[i], i);
      if (record || params.get("autoplay") === "1") {
        await playAudio(audioPath(ep.id, i));
        await wait(350);
      } else {
        await playAudio(audioPath(ep.id, i));
        await wait(500);
      }
    }
    playing = false;
    window.__episodeDone = epId;
    if (record) {
      window.__recordDone = true;
      document.title = "DONE-EP-" + epId;
    }
    renderControls();
  }

  function renderControls() {
    controlsEl.innerHTML = "";
    episodes.forEach((ep) => {
      const btn = document.createElement("button");
      btn.textContent = "第" + ep.id + "集 " + ep.title;
      if (ep.id === currentEp) btn.classList.add("active");
      btn.onclick = () => {
        playing = false;
        voiceEl.pause();
        playEpisode(ep.id);
      };
      controlsEl.appendChild(btn);
    });
  }

  renderControls();
  window.__recordDone = false;
  window.__episodeDone = 0;

  if (record) {
    window.__begin = () => playEpisode(startEp);
  } else if (params.get("autoplay") === "1") {
    playEpisode(startEp);
  } else {
    const ep = episodes.find((e) => e.id === startEp) || episodes[0];
    showScene(ep, ep.scenes[0], 0);
  }
})();
