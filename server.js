const http = require('http');
const { Server } = require('socket.io');
const app = require('./src/index');

const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST'],
  },
});

// Expose io
global._io = io;

// Quản lý rooms
let rooms = {}; // { roomName: [username1, username2] }

// Namespace Chat
const chatNs = io.of('/chat');
chatNs.on('connection', (socket) => {
  console.log('🟢 User connected:', socket.id);

  socket.on('create_room', (room) => {
    if (!rooms[room]) {
      rooms[room] = [];
    }
    chatNs.emit('room_list', Object.keys(rooms)); // gửi list room mới
  });

  socket.on('join_room', ({ room, username }) => {
    socket.join(room);
    socket.data.username = username;
    if (!rooms[room]) rooms[room] = [];
    if (!rooms[room].includes(username)) rooms[room].push(username);

    chatNs.to(room).emit('message', {
      system: true,
      text: `🔔 ${username} joined ${room}`,
    });
    chatNs.emit('room_list', Object.keys(rooms));
  });

  socket.on('send_message', (data) => {
    chatNs.to(data.room).emit('message', {
      user: data.user,
      msg: data.msg,
    });
  });

  socket.on('typing', ({ room, user }) => {
    socket.to(room).emit('typing', user);
  });

  socket.on('stop_typing', ({ room, user }) => {
    socket.to(room).emit('stop_typing', user);
  });


  socket.on('disconnect', () => {
    console.log('🔴 Disconnected:', socket.id);
    for (const [room, users] of Object.entries(rooms)) {
      const idx = users.indexOf(socket.data.username);
      if (idx !== -1) {
        users.splice(idx, 1);
        chatNs.to(room).emit('message', {
          system: true,
          text: `❌ ${socket.data.username} left ${room}`,
        });
      }
    }
  });
});

// Namespace Admin
const adminNs = io.of('/admin');
adminNs.on('connection', (socket) => {
  console.log('🟢 Admin connected:', socket.id);

  // Gửi danh sách users online
  socket.emit('online_users', rooms);

  // Admin gửi broadcast
  socket.on('broadcast', (msg) => {
    chatNs.emit('broadcast', msg);
  });
});

server.listen(3000, () => {
  console.log('🚀 Server running at http://localhost:3000');
});
