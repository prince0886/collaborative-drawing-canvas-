// In-memory storage for drawing operations by room
const drawingStates = new Map();

// Get or create drawing state for a room
const getOrCreateRoomState = (roomId) => {
    if (!drawingStates.has(roomId)) {
        drawingStates.set(roomId, {
            operations: [],
            undoneOperations: []
        });
    }
    return drawingStates.get(roomId);
};

// Get current drawing state for a room
const getDrawingState = (roomId) => {
    const state = getOrCreateRoomState(roomId);
    return state.operations;
};

// Add a drawing operation
const addDrawOperation = (roomId, operation) => {
    const state = getOrCreateRoomState(roomId);

    // When a new operation is added, clear the redo stack
    state.undoneOperations = [];
    state.operations.push(operation);

    return operation;
};

// Undo the last operation
const undoLastOperation = (roomId) => {
    const state = getOrCreateRoomState(roomId);

    if (state.operations.length === 0) {
        return null;
    }

    // Move last operation from operations to undone
    const lastOperation = state.operations.pop();
    state.undoneOperations.push(lastOperation);

    return lastOperation;
};

// Redo an operation
const redoOperation = (roomId) => {
    const state = getOrCreateRoomState(roomId);

    if (state.undoneOperations.length === 0) {
        return null;
    }

    // Move last undone operation back to operations
    const operation = state.undoneOperations.pop();
    state.operations.push(operation);

    return operation;
};

// Clear all operations for a room (optional feature)
const clearDrawingState = (roomId) => {
    const state = getOrCreateRoomState(roomId);
    state.operations = [];
    state.undoneOperations = [];
};

module.exports = {
    getDrawingState,
    addDrawOperation,
    undoLastOperation,
    redoOperation,
    clearDrawingState
};
