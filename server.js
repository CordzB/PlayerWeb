const express = require("express");
const fs = require("fs");
const path = require("path");
const cors = require("cors");

const app = express();
const PORT = 3000;

app.use(cors());
app.use(express.json());
app.use(express.static("public"));

let videosPath = null;

// 🔹 Guardar ruta enviada desde frontend
app.post("/set-folder", (req, res) => {
  const folder = req.body.folder;

  if (!fs.existsSync(folder)) {
    return res.status(400).json({ error: "Ruta no válida" });
  }

  videosPath = folder;
  res.json({ message: "Carpeta configurada correctamente" });
});

// 🔹 Obtener lista de videos
app.get("/videos", (req, res) => {
  if (!videosPath) return res.json([]);

  fs.readdir(videosPath, (err, files) => {
    if (err) return res.status(500).json({ error: "Error leyendo carpeta" });

    const videos = files.filter(file =>
      file.endsWith(".mp4") ||
      file.endsWith(".mkv") ||
      file.endsWith(".mov")
    );

    res.json(videos);
  });
});

// 🔹 Servir videos
app.get("/media/:video", (req, res) => {
  if (!videosPath) return res.status(400).send("Carpeta no configurada");

  const videoPath = path.join(videosPath, req.params.video);
  res.sendFile(videoPath);
});

app.listen(PORT, () => {
  console.log(`🔥 Servidor activo en http://localhost:${PORT}`);
});