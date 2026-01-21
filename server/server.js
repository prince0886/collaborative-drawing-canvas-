const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const cors = require('cors');
const { addUser, removeUser, getUser, getUsersInRoom } = require('./rooms');
const {
    addDrawOperation,
    undoLastOperation,
    redoOperation,
    getDrawingState
} = require('./drawing-state');

const app = express();
const server = http.createServer(app);
const io = socketIo(server, {
    cors: {
        origin: "http://localhost:5173", // Vite dev server
        methods: ["GET", "POST"]
    }
});

app.use(cors());
app.use(express.json());

// Simple endpoint to check server status
app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', message: 'Collaborative Canvas Server Running' });
});

io.on('connection', (socket) => {
    console.log('New client connected:', socket.id);

    // Join a drawing room
    socket.on('join-room', ({ roomId, userName }) => {
        const user = addUser(socket.id, userName, roomId);
        socket.join(roomId);

        // Sync current drawing state with the new user
        const currentState = getDrawingState(roomId);
        socket.emit('sync-state', { operations: currentState });

        // Notify all users in room about new user
        const usersInRoom = getUsersInRoom(roomId);
        io.to(roomId).emit('user-joined', {
            userId: socket.id,
            userName: user.name,
            color: user.color,
            users: usersInRoom
        });

        console.log(`${userName} joined room: ${roomId}`);
    });

    // Handle drawing events
    socket.on('draw', (data) => {
        const user = getUser(socket.id);
        if (!user) return;

        const operation = {
            id: Date.now() + Math.random(), // Simple unique ID
            userId: socket.id,
            userName: user.name,
            type: data.tool || 'brush',
            points: data.points,
            color: data.color,
            width: data.width,
            timestamp: Date.now()
        };

        addDrawOperation(user.room, operation);

        // Broadcast to all other users in the room
        socket.to(user.room).emit('draw-update', operation);
    });

    // Handle cursor movement
    socket.on('cursor-move', (data) => {
        const user = getUser(socket.id);
        if (!user) return;

        socket.to(user.room).emit('cursor-update', {
            userId: socket.id,
            userName: user.name,
            color: user.color,
            x: data.x,
            y: data.y
        });
    });

    // Handle undo
    socket.on('undo', () => {
        const user = getUser(socket.id);
        if (!user) return;

        const undoneOperation = undoLastOperation(user.room);
        if (undoneOperation) {
            io.to(user.room).emit('undo-update', {
                operationId: undoneOperation.id
            });
        }
    });

    // Handle redo
    socket.on('redo', () => {
        const user = getUser(socket.id);
        if (!user) return;

        const redoneOperation = redoOperation(user.room);
        if (redoneOperation) {
            io.to(user.room).emit('redo-update', {
                operation: redoneOperation
            });
        }
    });

    // Handle disconnect
    socket.on('disconnect', () => {
        const user = removeUser(socket.id);

        if (user) {
            io.to(user.room).emit('user-left', {
                userId: socket.id,
                users: getUsersInRoom(user.room)
            });
            console.log(`${user.name} disconnected from room: ${user.room}`);
        }
    });
});

const PORT = process.env.PORT || 3001;
server.listen(PORT, () => {
    console.log(`🚀 Server running on port ${PORT}`);
    console.log(`📡 WebSocket server ready for connections`);
});
