import { useState, useEffect, useRef } from 'react';
import { io } from 'socket.io-client';

const SOCKET_SERVER_URL = 'http://localhost:3001';

export const useWebSocket = (roomId, userName) => {
    const [socket, setSocket] = useState(null);
    const [users, setUsers] = useState([]);
    const [isConnected, setIsConnected] = useState(false);
    const [currentUser, setCurrentUser] = useState(null);

    // Callbacks for events
    const onSyncStateRef = useRef(null);
    const onDrawUpdateRef = useRef(null);
    const onCursorUpdateRef = useRef(null);
    const onUndoUpdateRef = useRef(null);
    const onRedoUpdateRef = useRef(null);

    useEffect(() => {
        if (!roomId || !userName) return;

        // Create socket connection
        const newSocket = io(SOCKET_SERVER_URL, {
            transports: ['websocket'],
            reconnection: true,
            reconnectionDelay: 1000,
            reconnectionAttempts: 5
        });

        setSocket(newSocket);

        // Connection event handlers
        newSocket.on('connect', () => {
            console.log('Connected to server');
            setIsConnected(true);

            // Join the room
            newSocket.emit('join-room', { roomId, userName });
        });

        newSocket.on('disconnect', () => {
            console.log('Disconnected from server');
            setIsConnected(false);
        });

        // User management events
        newSocket.on('user-joined', (data) => {
            console.log('User joined:', data.userName);
            setUsers(data.users);

            // Set current user info on first join
            if (data.userId === newSocket.id) {
                setCurrentUser({
                    id: data.userId,
                    name: data.userName,
                    color: data.color
                });
            }
        });

        newSocket.on('user-left', (data) => {
            console.log('User left');
            setUsers(data.users);
        });

        // Drawing events
        newSocket.on('sync-state', (data) => {
            console.log('Syncing state:', data.operations.length, 'operations');
            if (onSyncStateRef.current) {
                onSyncStateRef.current(data);
            }
        });

        newSocket.on('draw-update', (data) => {
            if (onDrawUpdateRef.current) {
                onDrawUpdateRef.current(data);
            }
        });

        newSocket.on('cursor-update', (data) => {
            if (onCursorUpdateRef.current) {
                onCursorUpdateRef.current(data);
            }
        });

        newSocket.on('undo-update', (data) => {
            if (onUndoUpdateRef.current) {
                onUndoUpdateRef.current(data);
            }
        });

        newSocket.on('redo-update', (data) => {
            if (onRedoUpdateRef.current) {
                onRedoUpdateRef.current(data);
            }
        });

        // Cleanup on unmount
        return () => {
            newSocket.close();
        };
    }, [roomId, userName]);

    // Methods to send events
    const sendDraw = (points, color, width, tool) => {
        if (socket && isConnected) {
            socket.emit('draw', { points, color, width, tool });
        }
    };

    const sendCursor = (x, y) => {
        if (socket && isConnected) {
            socket.emit('cursor-move', { x, y });
        }
    };

    const sendUndo = () => {
        if (socket && isConnected) {
            socket.emit('undo');
        }
    };

    const sendRedo = () => {
        if (socket && isConnected) {
            socket.emit('redo');
        }
    };

    // Set event callbacks
    const setOnSyncState = (callback) => {
        onSyncStateRef.current = callback;
    };

    const setOnDrawUpdate = (callback) => {
        onDrawUpdateRef.current = callback;
    };

    const setOnCursorUpdate = (callback) => {
        onCursorUpdateRef.current = callback;
    };

    const setOnUndoUpdate = (callback) => {
        onUndoUpdateRef.current = callback;
    };

    const setOnRedoUpdate = (callback) => {
        onRedoUpdateRef.current = callback;
    };

    return {
        isConnected,
        users,
        currentUser,
        sendDraw,
        sendCursor,
        sendUndo,
        sendRedo,
        setOnSyncState,
        setOnDrawUpdate,
        setOnCursorUpdate,
        setOnUndoUpdate,
        setOnRedoUpdate
    };
};
