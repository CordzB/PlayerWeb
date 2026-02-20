// ===== Variables
const selectBtn = document.getElementById("selectBtn");
const gallery = document.getElementById("gallery");
const player = document.getElementById("player");
const currentPath = document.getElementById("currentPath");

const crearProgramacionBtn = document.getElementById("crearProgramacionBtn");
const programacionPanel = document.getElementById("programacionPanel");
const bloquesContainer = document.getElementById("bloquesContainer");
const agregarBloqueBtn = document.getElementById("agregarBloqueBtn");
const reproducirBtn = document.getElementById("reproducirBtn");

let bloques = [];
let bloqueActualIndex = -1;
let clipActualIndex = -1;

/* =========================
   SELECCIONAR CARPETA
========================= */

selectBtn.addEventListener("click", async () => {
  if (!window.electronAPI) {
    alert("Electron API no detectada");
    return;
  }

  const folder = await window.electronAPI.selectFolder();
  if (!folder) return;

  currentPath.innerText = "📂 " + folder;
  cargarVideos();
});

async function cargarVideos() {
  gallery.innerHTML = "";
  const videos = await window.electronAPI.getVideos();

  for (let video of videos) {
    const path = await window.electronAPI.getVideoPath(video);
    const dur = await obtenerDuracion(path);

    const card = document.createElement("div");
    card.className = "card";
    card.draggable = true;
    card.innerText = `${video} (${dur})`;

    card.addEventListener("dragstart", (e) => {
      e.dataTransfer.setData(
        "text/plain",
        JSON.stringify({
          type: "gallery",
          video,
          path,
          dur,
        }),
      );
    });

    gallery.appendChild(card);
  }
}

/* =========================
   PROGRAMACIÓN
========================= */

crearProgramacionBtn.onclick = () =>
  programacionPanel.classList.toggle("hidden");

/* =========================
   CREAR BLOQUE
========================= */

agregarBloqueBtn.onclick = () => {
  const index = bloques.length;
  bloques.push({ clips: [] });

  const bloqueDiv = document.createElement("div");
  bloqueDiv.className = "bloque";

  bloqueDiv.innerHTML = `
    <div class="bloque-header">
      <div>Bloque ${index + 1}</div>
      <span id="totalBloque${index}">00:00</span>
    </div>
    <div class="drop-zone"></div>
  `;

  const dropZone = bloqueDiv.querySelector(".drop-zone");

  dropZone.addEventListener("dragover", (e) => e.preventDefault());

  dropZone.addEventListener("drop", (e) => {
    e.preventDefault();
    const data = JSON.parse(e.dataTransfer.getData("text/plain"));
    if (data.type === "gallery") {
      bloques[index].clips.push(data);
      renderBloques();
    }
  });

  bloquesContainer.appendChild(bloqueDiv);
};

/* =========================
   RENDER BLOQUES
========================= */

function renderBloques() {
  document.querySelectorAll(".bloque").forEach((bloqueDiv, i) => {
    const zone = bloqueDiv.querySelector(".drop-zone");
    zone.innerHTML = "";
    let total = 0;

    bloques[i].clips.forEach((clip, idx) => {
      total += tiempoASegundos(clip.dur);

      const div = document.createElement("div");
      div.className = "clip-item";
      div.innerHTML = `
        <span>${clip.video}</span>
        <span>${clip.dur}</span>
      `;
      zone.appendChild(div);
    });

    document.getElementById(`totalBloque${i}`).innerText = formatear(total);
  });
}

/* =========================
   REPRODUCCIÓN
========================= */

reproducirBtn.addEventListener("click", () => {
  if (!bloques.length || !bloques[0].clips.length) {
    alert("No hay clips en el bloque");
    return;
  }

  bloqueActualIndex = 0;
  clipActualIndex = 0;

  const clips = bloques[bloqueActualIndex].clips;

  let totalBloque = clips.reduce((acc, c) => acc + tiempoASegundos(c.dur), 0);

  function play(index) {
    if (index >= clips.length) {
      player.pause();
      return;
    }

    clipActualIndex = index;

    marcarBloqueActivo(bloqueActualIndex);
    actualizarColoresClips(bloqueActualIndex, clipActualIndex);

    const clip = clips[index];

    player.src = clip.path;
    player.load();
    player.play();

    document.getElementById("bloqueActual").innerText = bloqueActualIndex + 1;
    document.getElementById("clipActual").innerText = clip.video;
    document.getElementById("totalBloque").innerText = formatear(totalBloque);

    player.ontimeupdate = () => {
      let restanteClip = tiempoASegundos(clip.dur) - player.currentTime;

      let restanteBloque =
        totalBloque -
        (clips
          .slice(0, index)
          .reduce((acc, c) => acc + tiempoASegundos(c.dur), 0) +
          player.currentTime);

      document.getElementById("countdownClip").innerText = formatear(
        Math.max(0, Math.floor(restanteClip)),
      );
      document.getElementById("contadorClipGrande").innerText = formatear(
        Math.max(0, Math.floor(restanteClip)),
      );

      document.getElementById("countdownBloque").innerText = formatear(
        Math.max(0, Math.floor(restanteBloque)),
      );

      document.getElementById("contadorTotalGrande").innerText =
        formatear(totalBloque);

      document.getElementById("contadorRestanteGrande").innerText = formatear(
        Math.max(0, Math.floor(restanteBloque)),
      );
    };

    player.onended = () => play(index + 1);
  }

  play(0);
});

/* =========================
   MARCADORES VISUALES
========================= */

function marcarBloqueActivo(index) {
  document.querySelectorAll(".bloque").forEach((b, i) => {
    b.classList.remove("activo");
    if (i === index) b.classList.add("activo");
  });
}

function actualizarColoresClips(bloqueIndex, clipIndex) {
  const bloque = document.querySelectorAll(".bloque")[bloqueIndex];
  if (!bloque) return;

  const clips = bloque.querySelectorAll(".clip-item");

  clips.forEach((clip, i) => {
    clip.classList.remove("clip-activo", "clip-siguiente");

    if (i === clipIndex) clip.classList.add("clip-activo");
    if (i === clipIndex + 1) clip.classList.add("clip-siguiente");
  });
}

/* =========================
   UTILIDADES
========================= */

function obtenerDuracion(path) {
  return new Promise((res) => {
    const v = document.createElement("video");
    v.src = path;
    v.preload = "metadata";
    v.onloadedmetadata = () => {
      res(formatear(Math.floor(v.duration)));
    };
  });
}

function tiempoASegundos(t) {
  const [m, s] = t.split(":").map(Number);
  return m * 60 + s;
}

function formatear(seg) {
  const m = Math.floor(seg / 60);
  const s = seg % 60;
  return `${m}:${s.toString().padStart(2, "0")}`;
}
