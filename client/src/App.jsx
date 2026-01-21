import React from 'react'
import { useState, useRef, useEffect } from 'react'
import Canvas from './components/Canvas'
import Toolbar from './components/Toolbar'
import UserList from './components/UserList'
import { useWebSocket } from './hooks/useWebSocket'
import { useCanvas } from './hooks/useCanvas'
import './App.css'

function App() {
    const [roomId] = useState('default-room');
    const [userName] = useState(`User${Math.floor(Math.random() * 1000)}`);
    const [color, setColor] = useState('#000000');
    const [brushSize, setBrushSize] = useState(5);
    const [tool, setTool] = useState('brush');
    const [remoteCursors, setRemoteCursors] = useState({});

    const canvasRef = useRef(null);

    // WebSocket hook
    const {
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
    } = useWebSocket(roomId, userName);

    // Canvas hook
    const {
        startDrawing,
        continueDrawing,
        stopDrawing,
        drawOperation,
        syncState,
        handleUndo: canvasHandleUndo,
        handleRedo: canvasHandleRedo
    } = useCanvas(canvasRef);

    // Set up WebSocket event handlers
    useEffect(() => {
        setOnSyncState((data) => {
            syncState(data.operations);
        });

        setOnDrawUpdate((operation) => {
            drawOperation(operation);
        });

        setOnCursorUpdate((data) => {
            setRemoteCursors(prev => ({
                ...prev,
                [data.userId]: {
                    x: data.x,
                    y: data.y,
                    color: data.color,
                    userName: data.userName
                }
            }));
        });

        setOnUndoUpdate((data) => {
            canvasHandleUndo(data.operationId);
        });

        setOnRedoUpdate((data) => {
            canvasHandleRedo(data.operation);
        });
    }, [setOnSyncState, setOnDrawUpdate, setOnCursorUpdate, setOnUndoUpdate, setOnRedoUpdate, syncState, drawOperation, canvasHandleUndo, canvasHandleRedo]);

    // Drawing event handlers
    const handleStartDrawing = (x, y) => {
        startDrawing(x, y);
    };

    const handleDrawing = (x, y) => {
        continueDrawing(x, y, color, brushSize, tool, (points) => {
            sendDraw(points, color, brushSize, tool);
        });
    };

    const handleStopDrawing = () => {
        stopDrawing((points) => {
            if (points.length > 0) {
                sendDraw(points, color, brushSize, tool);
            }
        });
    };

    const handleMouseMove = (x, y) => {
        sendCursor(x, y);
    };

    const handleUndo = () => {
        sendUndo();
    };

    const handleRedo = () => {
        sendRedo();
    };

    // Keyboard shortcuts
    useEffect(() => {
        const handleKeyDown = (e) => {
            if (e.ctrlKey && e.key === 'z') {
                e.preventDefault();
                sendUndo();
            } else if (e.ctrlKey && e.key === 'y') {
                e.preventDefault();
                sendRedo();
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [sendUndo, sendRedo]);

    return (
        <div className="app">
            <div className="app-header">
                <h1>🎨 Collaborative Drawing Canvas</h1>
                <p className="room-info">Room: {roomId} | Your name: {userName}</p>
            </div>

            <Toolbar
                color={color}
                setColor={setColor}
                brushSize={brushSize}
                setBrushSize={setBrushSize}
                tool={tool}
                setTool={setTool}
                onUndo={handleUndo}
                onRedo={handleRedo}
            />

            <UserList
                users={users}
                currentUser={currentUser}
                isConnected={isConnected}
            />

            <Canvas
                color={color}
                brushSize={brushSize}
                tool={tool}
                onStartDrawing={handleStartDrawing}
                onDrawing={handleDrawing}
                onStopDrawing={handleStopDrawing}
                onMouseMove={handleMouseMove}
                canvasRef={canvasRef}
                remoteCursors={remoteCursors}
            />
        </div>
    )
}

export default App
