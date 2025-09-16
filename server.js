const http = require('http');
const { Server } = require('socket.io');

const app = require('./src/index')

const server = http.createServer(app);
const io = new Server(server, {
    cors: {
        origin: '*',
        methods: ['GET', 'POST']
    }
});

// Expose io to the global scope
global._io = io;
global.onlineUsers = {}

io.on('connection', (socket) => {
    console.log('🟢 New client connected:', socket.id)


    // Give to message from client
    const keyChat = 'chat_message'
    socket.on(keyChat, (msg)=>{
        console.log('📩 Message received:', msg);
        // Broadcast the message to all clients except the sender
        global._io.emit(keyChat, msg);
    })

    // Join a room
    const keyJoin = 'join';
    const keyOnline = 'onlineUsers';

    socket.on(keyJoin, (username) => {
        global.onlineUsers[socket.id] = username;
        global._io.emit(keyOnline, Object.values(global.onlineUsers));
        console.log(`🔑 Client ${socket.id} joined room: ${username}`);
    });


    socket.on('disconnect', () => {
        console.log('🔴 Client disconnected:', socket.id);
        const username = global.onlineUsers[socket.id];
        delete global.onlineUsers[socket.id];
        global._io.emit(keyOnline, Object.values(global.onlineUsers));
        if(username) global._io.emit('user_left', username);
    });
})

server.listen(3000, () => {
    console.log('Server is running on http://localhost:3000');
})