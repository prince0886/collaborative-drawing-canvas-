import React from 'react';

const Toolbar = ({
    color,
    setColor,
    brushSize,
    setBrushSize,
    tool,
    setTool,
    onUndo,
    onRedo
}) => {
    const colors = [
        '#000000', '#FFFFFF', '#FF6B6B', '#4ECDC4',
        '#45B7D1', '#FFA07A', '#98D8C8', '#F7DC6F'
    ];

    return (
        <div className="toolbar">
            <div className="toolbar-section">
                <h3>Drawing Tools</h3>

                {/* Tool Selection */}
                <div className="tool-buttons">
                    <button
                        className={`tool-btn ${tool === 'brush' ? 'active' : ''}`}
                        onClick={() => setTool('brush')}
                        title="Brush"
                    >
                        🖌️ Brush
                    </button>
                    <button
                        className={`tool-btn ${tool === 'eraser' ? 'active' : ''}`}
                        onClick={() => setTool('eraser')}
                        title="Eraser"
                    >
                        🧹 Eraser
                    </button>
                </div>

                {/* Color Picker */}
                <div className="color-section">
                    <label>Color</label>
                    <div className="color-palette">
                        {colors.map(c => (
                            <button
                                key={c}
                                className={`color-btn ${color === c ? 'active' : ''}`}
                                style={{ backgroundColor: c }}
                                onClick={() => setColor(c)}
                                title={c}
                            />
                        ))}
                    </div>
                    <input
                        type="color"
                        value={color}
                        onChange={(e) => setColor(e.target.value)}
                        className="color-picker"
                    />
                </div>

                {/* Brush Size */}
                <div className="brush-size-section">
                    <label>Brush Size: {brushSize}px</label>
                    <input
                        type="range"
                        min="1"
                        max="50"
                        value={brushSize}
                        onChange={(e) => setBrushSize(Number(e.target.value))}
                        className="brush-size-slider"
                    />
                </div>

                {/* Undo/Redo */}
                <div className="action-buttons">
                    <button onClick={onUndo} className="action-btn" title="Undo (Ctrl+Z)">
                        ↶ Undo
                    </button>
                    <button onClick={onRedo} className="action-btn" title="Redo (Ctrl+Y)">
                        ↷ Redo
                    </button>
                </div>
            </div>
        </div>
    );
};

export default Toolbar;
