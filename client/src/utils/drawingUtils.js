// Draw a stroke on the canvas
export const drawStroke = (ctx, points, color, width, tool = 'brush') => {
    if (!points || points.length === 0) return;

    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // Set composite operation for eraser
    if (tool === 'eraser') {
        ctx.globalCompositeOperation = 'destination-out';
    } else {
        ctx.globalCompositeOperation = 'source-over';
    }

    ctx.beginPath();
    ctx.moveTo(points[0].x, points[0].y);

    for (let i = 1; i < points.length; i++) {
        ctx.lineTo(points[i].x, points[i].y);
    }

    ctx.stroke();
    ctx.closePath();

    // Reset composite operation
    ctx.globalCompositeOperation = 'source-over';
};

// Clear the entire canvas
export const clearCanvas = (ctx, width, height) => {
    ctx.clearRect(0, 0, width, height);
};

// Draw a cursor indicator for other users
export const drawCursor = (ctx, x, y, color, name) => {
    // Draw cursor dot
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, 6, 0, Math.PI * 2);
    ctx.fill();

    // Draw outer ring
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x, y, 10, 0, Math.PI * 2);
    ctx.stroke();

    // Draw name label
    if (name) {
        ctx.fillStyle = color;
        ctx.font = '12px Inter, sans-serif';
        ctx.fillText(name, x + 15, y - 5);
    }
};

// Get mouse position relative to canvas
export const getMousePos = (canvas, evt) => {
    const rect = canvas.getBoundingClientRect();
    return {
        x: evt.clientX - rect.left,
        y: evt.clientY - rect.top
    };
};
