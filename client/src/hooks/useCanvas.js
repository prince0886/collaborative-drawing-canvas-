import { useRef, useEffect } from 'react';
import { drawStroke } from '../utils/drawingUtils';

export const useCanvas = (canvasRef) => {
    const isDrawingRef = useRef(false);
    const currentPointsRef = useRef([]);
    const lastSendTimeRef = useRef(0);
    const operationsRef = useRef([]);

    const SEND_INTERVAL = 50; // Send batches every 50ms

    // Initialize canvas context
    useEffect(() => {
        if (!canvasRef.current) return;

        const canvas = canvasRef.current;
        const ctx = canvas.getContext('2d');

        // Set canvas size to window size
        const resizeCanvas = () => {
            canvas.width = window.innerWidth;
            canvas.height = window.innerHeight;

            // Redraw all operations after resize
            redrawCanvas();
        };

        resizeCanvas();
        window.addEventListener('resize', resizeCanvas);

        return () => {
            window.removeEventListener('resize', resizeCanvas);
        };
    }, []);

    // Start drawing
    const startDrawing = (x, y) => {
        isDrawingRef.current = true;
        currentPointsRef.current = [{ x, y }];
    };

    // Continue drawing
    const continueDrawing = (x, y, color, width, tool, onBatchReady) => {
        if (!isDrawingRef.current) return;

        currentPointsRef.current.push({ x, y });

        // Draw locally immediately for responsiveness
        const ctx = canvasRef.current?.getContext('2d');
        if (ctx && currentPointsRef.current.length >= 2) {
            const lastTwoPoints = currentPointsRef.current.slice(-2);
            drawStroke(ctx, lastTwoPoints, color, width, tool);
        }

        // Send batch periodically
        const now = Date.now();
        if (now - lastSendTimeRef.current >= SEND_INTERVAL) {
            if (onBatchReady && currentPointsRef.current.length > 0) {
                onBatchReady([...currentPointsRef.current]);
            }
            lastSendTimeRef.current = now;
        }
    };

    // Stop drawing
    const stopDrawing = (onBatchReady) => {
        if (!isDrawingRef.current) return;

        // Send final batch
        if (onBatchReady && currentPointsRef.current.length > 0) {
            onBatchReady([...currentPointsRef.current]);
        }

        isDrawingRef.current = false;
        currentPointsRef.current = [];
    };

    // Draw a received operation
    const drawOperation = (operation) => {
        const ctx = canvasRef.current?.getContext('2d');
        if (!ctx) return;

        drawStroke(ctx, operation.points, operation.color, operation.width, operation.type);
        operationsRef.current.push(operation);
    };

    // Redraw entire canvas from operations
    const redrawCanvas = () => {
        const ctx = canvasRef.current?.getContext('2d');
        if (!ctx) return;

        ctx.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);

        operationsRef.current.forEach(operation => {
            drawStroke(ctx, operation.points, operation.color, operation.width, operation.type);
        });
    };

    // Sync initial state
    const syncState = (operations) => {
        operationsRef.current = operations;
        redrawCanvas();
    };

    // Handle undo
    const handleUndo = (operationId) => {
        operationsRef.current = operationsRef.current.filter(op => op.id !== operationId);
        redrawCanvas();
    };

    // Handle redo
    const handleRedo = (operation) => {
        operationsRef.current.push(operation);
        drawOperation(operation);
    };

    // Clear canvas
    const clearCanvas = () => {
        const ctx = canvasRef.current?.getContext('2d');
        if (!ctx) return;

        ctx.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
        operationsRef.current = [];
    };

    return {
        startDrawing,
        continueDrawing,
        stopDrawing,
        drawOperation,
        redrawCanvas,
        syncState,
        handleUndo,
        handleRedo,
        clearCanvas
    };
};
