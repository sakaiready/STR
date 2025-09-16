const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
    cors: {
      origin: "https://str-six-teal.vercel.app/", // URL de tu frontend en Vercel
      methods: ["GET", "POST"]
    }
});

const port = process.env.PORT || 3000;

app.use(express.static(path.join(__dirname, 'public')));

let usuarios = {}; // socket.id -> nombre
let likes = 0;     // contador global de likes

io.on("connection", (socket) => {
    console.log("Nuevo cliente conectado:", socket.id);

    // enviar contador inicial al nuevo cliente
    socket.emit("contadorLikes", likes);

    // registrar nuevo usuario
    socket.on("nuevoUsuario", (nombre) => {
        usuarios[socket.id] = nombre;

        io.emit("mensajeGeneral", { 
            usuario: "Sistema", 
            texto: `${nombre} se ha unido al chat` 
        });

        io.emit("listaUsuarios", Object.entries(usuarios).map(([id, nombre]) => ({id, nombre})));
    });

    // mensajes generales
    socket.on("chatGeneral", (texto) => {
        const nombre = usuarios[socket.id] || "Anónimo";
        io.emit("mensajeGeneral", { usuario: nombre, texto });
    });

    // contador de likes
    socket.on("darLike", () => {
        likes++;
        io.emit("contadorLikes", likes); // actualizar a todos
    });

    // mensajes privados por nombre
    socket.on("chatPrivado", ({ receptorNombre, texto }) => {
        const nombre = usuarios[socket.id] || "Anónimo";
        const receptorId = Object.keys(usuarios).find(id => usuarios[id] === receptorNombre);

        if (receptorId) {
            io.to(receptorId).emit("mensajePrivado", { usuario: nombre, texto });
        }
    });

    // desconexión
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
