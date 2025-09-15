const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
    cors: {
      origin: "https://str-six-teal.vercel.app/",
      methods: ["GET", "POST"]
    }
  });
  

const port = process.env.PORT || 3000;

app.use(express.static(path.join(__dirname, 'public')));

let usuarios = {}; // socket.id -> nombre

io.on("connection", (socket) => {
    console.log("Nuevo cliente conectado:", socket.id);

    socket.on("nuevoUsuario", (nombre) => {
        usuarios[socket.id] = nombre;

        io.emit("mensajeGeneral", { 
            usuario: "Sistema", 
            texto: `${nombre} se ha unido al chat` 
        });

        // enviar lista de usuarios como {id, nombre}
        io.emit("listaUsuarios", Object.entries(usuarios).map(([id, nombre]) => ({id, nombre})));
    });

    socket.on("chatGeneral", (texto) => {
        const nombre = usuarios[socket.id] || "Anónimo";
        io.emit("mensajeGeneral", { usuario: nombre, texto });
    });

    // 🔹 chat privado ahora se busca por nombre
    socket.on("chatPrivado", ({ receptorNombre, texto }) => {
        const nombre = usuarios[socket.id] || "Anónimo";
        const receptorId = Object.keys(usuarios).find(id => usuarios[id] === receptorNombre);

        if (receptorId) {
            io.to(receptorId).emit("mensajePrivado", { usuario: nombre, texto });
        }
    });

    socket.on("disconnect", () => {
        const nombre = usuarios[socket.id];
        if (nombre) {
            io.emit("mensajeGeneral", { 
                usuario: "Sistema", 
                texto: `${nombre} se ha desconectado` 
            });
            delete usuarios[socket.id];
            io.emit("listaUsuarios", Object.entries(usuarios).map(([id, nombre]) => ({id, nombre})));
        }
    });
});

server.listen(port, () => {
    console.log(`Servidor escuchando en http://localhost:${port}`);
});
