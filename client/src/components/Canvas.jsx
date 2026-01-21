import React from 'react';
import { useRef, useEffect, useState } from 'react';
import { drawCursor } from '../utils/drawingUtils';
import '../App.css';

const Canvas = ({
    color,
    brushSize,
    tool,
    onStartDrawing,
    onDrawing,
    onStopDrawing,
    onMouseMove,
    canvasRef,
    remoteCursors
}) => {
    const cursorCanvasRef = useRef(null);
    const [cursors, setCursors] = useState({});
    const animationFrameRef = useRef(null);

    // Update remote cursors
    useEffect(() => {
        setCursors(remoteCursors || {});
    }, [remoteCursors]);

    // Sync cursor canvas size with main canvas
    useEffect(() => {
        const mainCanvas = canvasRef.current;
        const cursorCanvas = cursorCanvasRef.current;
        if (!mainCanvas || !cursorCanvas) return;

        const resizeCanvas = () => {
            cursorCanvas.width = mainCanvas.width;
            cursorCanvas.height = mainCanvas.height;
        };

        resizeCanvas();
        window.addEventListener('resize', resizeCanvas);

        return () => {
            window.removeEventListener('resize', resizeCanvas);
        };
    }, [canvasRef]);

    // Draw cursor indicators on separate overlay canvas
    useEffect(() => {
        const cursorCanvas = cursorCanvasRef.current;
        if (!cursorCanvas) return;

        const drawCursors = () => {
            const ctx = cursorCanvas.getContext('2d');

            // Clear the cursor canvas each frame
            ctx.clearRect(0, 0, cursorCanvas.width, cursorCanvas.height);

            // Redraw all cursors
            Object.values(cursors).forEach(cursor => {
                if (cursor.x !== undefined && cursor.y !== undefined) {
                    drawCursor(ctx, cursor.x, cursor.y, cursor.color, cursor.userName);
                }
            });

            animationFrameRef.current = requestAnimationFrame(drawCursors);
        };

        drawCursors();

        return () => {
            if (animationFrameRef.current) {
                cancelAnimationFrame(animationFrameRef.current);
            }
        };
    }, [cursors]);

    const handleMouseDown = (e) => {
        const rect = canvasRef.current.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        onStartDrawing(x, y);
    };

    const handleMouseMove = (e) => {
        const rect = canvasRef.current.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        onDrawing(x, y);
        onMouseMove(x, y);
    };

    const handleMouseUp = () => {
        onStopDrawing();
    };

    const handleMouseLeave = () => {
        onStopDrawing();
    };

    return (
        <div style={{ position: 'relative', width: '100%', height: '100%' }}>
            <canvas
                ref={canvasRef}
                className="canvas"
                onMouseDown={handleMouseDown}
                onMouseMove={handleMouseMove}
                onMouseUp={handleMouseUp}
                onMouseLeave={handleMouseLeave}
                style={{ position: 'absolute', top: 0, left: 0 }}
            />
            <canvas
                ref={cursorCanvasRef}
                className="cursor-canvas"
                style={{
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    pointerEvents: 'none',
                    cursor: 'crosshair'
                }}
            />
        </div>
    );
};

export default Canvas;
