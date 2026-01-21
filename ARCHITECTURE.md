# Architecture Documentation

## Overview

This document explains the technical architecture, design decisions, and implementation details of the Real-Time Collaborative Drawing Canvas application.

## System Architecture

### High-Level Architecture

```
┌─────────────────┐         WebSocket          ┌─────────────────┐
│                 │◄──────────────────────────►│                 │
│  React Client   │     Socket.io Protocol     │  Node.js Server │
│   (Browser 1)   │                            │   + Socket.io   │
│                 │         HTTP API           │                 │
└─────────────────┘◄──────────────────────────►└─────────────────┘
                                                         ▲
┌─────────────────┐         WebSocket                   │
│                 │◄──────────────────────────┐         │
│  React Client   │     Socket.io Protocol    │         ├─ In-Memory State
│   (Browser 2)   │                           │         ├─ Room Management
│                 │                           │         └─ Drawing Operations
└─────────────────┘                           │
                                              │
┌─────────────────┐                           │
│  React Client   │◄──────────────────────────┘
│   (Browser N)   │
└─────────────────┘
```

## Data Flow Diagram

### Drawing Event Flow

```
User Action (Mouse Down/Move/Up)
        │
        ▼
┌──────────────────┐
│  Canvas.jsx      │  ← Mouse event handlers
│  (Component)     │
└────────┬─────────┘
         │ Pass coordinates & tool info
         ▼
┌──────────────────┐
│  useCanvas Hook  │  ← Drawing logic, point batching
│                  │    Draws locally (immediate feedback)
└────────┬─────────┘
         │ Batch ready callback (every 50ms or on stroke end)
         ▼
┌──────────────────┐
│  App.jsx         │  ← Main coordinator
│                  │
└────────┬─────────┘
         │ sendDraw(points, color, width, tool)
         ▼
┌──────────────────┐
│ useWebSocket     │  ← WebSocket hook
│     Hook         │    socket.emit('draw', data)
└────────┬─────────┘
         │ WebSocket
         ▼
┌──────────────────┐
│  Server          │  ← Socket.io server
│  (server.js)     │    Receives 'draw' event
└────────┬─────────┘
         │
         ├─► Add to operation history (drawing-state.js)
         │
         └─► Broadcast to all other clients
                    socket.to(room).emit('draw-update', operation)
         
Other Clients Receive
         │
         ▼
┌──────────────────┐
│ useWebSocket     │  ← Listens for 'draw-update'
│     Hook         │    Triggers callback
└────────┬─────────┘
         │
         ▼
┌──────────────────┐
│  useCanvas Hook  │  ← drawOperation(data)
│                  │    Renders stroke on canvas
└──────────────────┘
```

## WebSocket Protocol

### Connection Events

| Event | Direction | Payload | Description |
|-------|-----------|---------|-------------|
| `connect` | Server → Client | - | Socket.io connection established |
| `disconnect` | Server → Client | - | Socket.io connection closed |

### Room Management Events

| Event | Direction | Payload | Description |
|-------|-----------|---------|-------------|
| `join-room` | Client → Server | `{ roomId: string, userName: string }` | User joins a drawing room |
| `user-joined` | Server → Client | `{ userId: string, userName: string, color: string, users: Array }` | Notify all users of new participant |
| `user-left` | Server → Client | `{ userId: string, users: Array }` | Notify all users when someone leaves |

### Drawing Events

| Event | Direction | Payload | Description |
|-------|-----------|---------|-------------|
| `draw` | Client → Server | `{ points: [{x, y}], color: string, width: number, tool: string }` | Send drawing operation |
| `draw-update` | Server → Client | `{ id: number, userId: string, userName: string, type: string, points: [{x, y}], color: string, width: number, timestamp: number }` | Receive remote drawing operation |
| `sync-state` | Server → Client | `{ operations: Array }` | Full canvas state for new users |

# Cursor Events

| Event | Direction | Payload | Description |
|-------|-----------|---------|-------------|
| `cursor-move` | Client → Server | `{ x: number, y: number }` | Send cursor position |
| `cursor-update` | Server → Client | `{ userId: string, userName: string, color: string, x: number, y: number }` | Receive remote cursor position |

### Undo/Redo Events

| Event | Direction | Payload | Description |
|-------|-----------|---------|-------------|
| `undo` | Client → Server | `{}` | Request undo |
| `undo-update` | Server → Client | `{ operationId: number }` | Operation to remove |
| `redo` | Client → Server | `{}` | Request redo |
| `redo-update` | Server → Client | `{ operation: Object }` | Operation to re-apply |

## Undo/Redo Strategy

### Global Undo/Redo Implementation

Unlike traditional single-user applications where undo only affects the current user's actions, this implementation uses **global undo/redo** where any user can undo any operation.

#### Data Structure

```javascript
// In drawing-state.js
{
  operations: [        // Stack of all applied operations
    {
      id: 12345,
      userId: "socket-id",
      userName: "User123",
      type: "brush",
      points: [{x: 10, y: 20}, ...],
      color: "#FF6B6B",
      width: 5,
      timestamp: 1234567890
    },
    ...
  ],
  undoneOperations: [] // Stack of undone operations for redo
}
```

#### Undo Process

1. User clicks "Undo" or presses Ctrl+Z
2. Client sends `undo` event to server
3. Server:
   - Pops last operation from `operations` array
   - Pushes it to `undoneOperations` array
   - Broadcasts `undo-update` with operation ID to all clients
4. All clients:
   - Remove operation with matching ID from their local operations
   - Redraw entire canvas from remaining operations

#### Redo Process

1. User clicks "Redo" or presses Ctrl+Y
2. Client sends `redo` event to server
3. Server:
   - Pops last operation from `undoneOperations` array
   - Pushes it back to `operations` array
   - Broadcasts `redo-update` with operation to all clients
4. All clients:
   - Add operation back to their local operations
   - Draw the operation on canvas

#### Why Global Undo?

**Pros**:
- Simpler state consistency across all clients
- True collaborative editing (any mistake can be undone by anyone)
- Single source of truth for operation history

**Cons**:
- User A can undo User B's work (might be unexpected)
- Cannot undo only your own operations

**Alternative Approaches Considered**:
1. **Per-user undo** - Complex state management, harder to sync
2. **Operation timestamps** - Requires complex conflict resolution
3. **CRDT (Conflict-free Replicated Data Types)** - Overkill for this use case

## Performance Decisions

### 1. Event Batching

**Problem**: Mouse move events fire 60+ times per second, overwhelming the network.

**Solution**: Batch drawing points and send every 50ms.

```javascript

const SEND_INTERVAL = 50; // 50ms = 20 updates per second

continueDrawing(x, y, color, width, tool, onBatchReady) => {
  currentPoints.push({ x, y });
  
  // Draw locally immediately
  drawStroke(ctx, lastTwoPoints, color, width, tool);
  
  // Send batch periodically
  if (now - lastSendTime >= SEND_INTERVAL) {
    onBatchReady([...currentPoints]);
    lastSendTime = now;
  }
}
```

**Result**: Reduced network traffic from ~60 messages/sec to ~20 messages/sec while maintaining smooth visuals.

### 2. Local Drawing First

**Problem**: Network latency would make drawing feel laggy.

**Solution**: Draw locally immediately, then sync with server.

```javascript
// Client-side prediction
1. User draws → Immediately render on local canvas
2. Send to server → Server broadcasts to others
3. Receive confirmation → Already rendered, no action needed
```

**Result**: Zero perceived latency for the drawing user.

### 3. Canvas Redrawing Strategy

**Problem**: Undo requires removing an operation, but canvas doesn't support "removing" strokes.

**Solution**: Clear and redraw entire canvas from operation history.

```javascript
const redrawCanvas = () => {
  ctx.clearRect(0, 0, width, height);
  operations.forEach(op => {
    drawStroke(ctx, op.points, op.color, op.width, op.type);
  });
};
```

**Optimization Considered**: Layer-based canvas (separate canvas for each user) - not implemented to keep it simple.

### 4. Cursor Indicator Rendering

**Problem**: Cursor positions update frequently and shouldn't cause full re-renders.

**Solution**: Use `requestAnimationFrame` to draw cursors independently.

```javascript
// Canvas.jsx
useEffect(() => {
  const drawCursors = () => {
    Object.values(cursors).forEach(cursor => {
      drawCursor(ctx, cursor.x, cursor.y, cursor.color, cursor.userName);
    });
    requestAnimationFrame(drawCursors);
  };
  drawCursors();
}, [cursors]);
```

**Result**: Smooth 60fps cursor animation without impacting drawing performance.

## Conflict Resolution

### Overlapping Drawings

**Strategy**: Last-write-wins with no locking.

**Implementation**:
- All operations are rendered in the order they're received from the server
- Server assigns timestamps and sequential IDs
- No operation blocking or queuing
- Visual feedback: Users see each other's cursors to avoid conflicts

**Example Scenario**:
```
Time 1: User A draws red line at (10,10) to (50,50)
Time 2: User B draws blue line at (30,30) to (70,70)

Result: Both lines appear, blue line overlaps red where they intersect
```

### Network Latency Handling

**Client-side prediction**: Draw locally first, sync with server later.

**Reconnection**: When a client reconnects, server sends full state via `sync-state` event.

```javascript
socket.on('sync-state', (data) => {
  // Clear local canvas
  operationsRef.current = data.operations;
  redrawCanvas(); // Redraw from server state
});
```

## Code Organization

### Backend (Server)

```
server/
├── server.js           ← Main entry point, Socket.io setup
├── rooms.js            ← User/room management, color assignment
├── drawing-state.js    ← Operation history, undo/redo logic
└── models/
    └── DrawingSession.js ← MongoDB schema (for future persistence)
```

**Separation of Concerns**:
- `server.js`: WebSocket event handling
- `rooms.js`: User session management
- `drawing-state.js`: Pure business logic for drawing operations

### Frontend (Client)

```
client/src/
├── components/         ← Presentational components
│   ├── Canvas.jsx     ← Event handlers, cursor rendering
│   ├── Toolbar.jsx    ← UI controls
│   └── UserList.jsx   ← User display
├── hooks/             ← Custom hooks (logic separation)
│   ├── useWebSocket.js ← WebSocket connection management
│   └── useCanvas.js    ← Canvas drawing logic
├── utils/             ← Pure functions
│   └── drawingUtils.js ← Canvas helper functions
└── App.jsx            ← Main coordinator
```

**Component Hierarchy**:
```
App
├── Canvas (drawing surface)
├── Toolbar (controls)
└── UserList (user presence)
```

## Scaling Considerations

### Current Limitations

1. **Single Server**: All users connect to one server instance
2. **In-Memory State**: State lost on server restart
3. **Single Room**: Only one drawing room supported
4. **No Operation Cleanup**: Operations accumulate indefinitely

### How to Scale to 1000+ Concurrent Users

#### 1. Horizontal Scaling with Redis

**Problem**: Multiple server instances can't share in-memory state.

**Solution**: Use Redis Pub/Sub for inter-server communication.

```javascript
// Pseudo-code
io.on('draw', (data) => {
  redisClient.publish('drawing-channel', JSON.stringify(data));
});

redisClient.subscribe('drawing-channel', (data) => {
  io.to(room).emit('draw-update', JSON.parse(data));
});
```

#### 2. Room-Based Sharding

**Problem**: All users in one namespace.

**Solution**: Distribute rooms across servers.

```javascript
// Route users to servers based on room hash
const serverIndex = hashCode(roomId) % serverCount;
// Connect to server[serverIndex]
```

#### 3. MongoDB Persistence

**Problem**: Canvas state lost on restart.

**Solution**: Periodically save operations to MongoDB (already prepared).

```javascript
// Every 10 seconds or on major changes
setInterval(() => {
  DrawingSession.findOneAndUpdate(
    { roomId },
    { operations, updatedAt: Date.now() },
    { upsert: true }
  );
}, 10000);
```

#### 4. Operation Pruning

**Problem**: Unlimited operations consume memory.

**Solution**: Keep only last N operations, save rest to database.

```javascript
const MAX_OPERATIONS = 1000;
if (operations.length > MAX_OPERATIONS) {
  const toArchive = operations.splice(0, operations.length - MAX_OPERATIONS);
  // Save toArchive to database
}
```

#### 5. WebSocket Optimization

**Problem**: Broadcasting to 1000 clients is slow.

**Solution**: Use Socket.io rooms and namespaces efficiently.

```javascript
// Current: Broadcast to room
socket.to(roomId).emit('draw-update', data);

// Optimized: Use compression
io.compress(true).to(roomId).emit('draw-update', data);
```

## Technology Choices

### Why Socket.io vs Native WebSockets?

**Socket.io Advantages**:
- ✅ Automatic reconnection handling
- ✅ Built-in room support
- ✅ Fallback to HTTP long-polling
- ✅ Broadcast helpers (`socket.to(room).emit()`)
- ✅ Active maintenance and community

**Native WebSocket Advantages**:
- Lighter weight
- More control over protocol

**Decision**: Socket.io for faster development and better reliability.

### Why React Hooks vs Class Components?

**Hooks Advantages**:
- ✅ Cleaner code
- ✅ Better code reuse (custom hooks)
- ✅ No `this` binding issues
- ✅ Modern React pattern

### Why In-Memory State vs Database?

**Current**: In-memory for simplicity and performance.

**Trade-off**:
- ✅ Fast read/write operations
- ✅ No database setup required
- ❌ State lost on restart
- ❌ Cannot scale horizontally without Redis

**Future**: Add MongoDB persistence with TTL (Time To Live) for drawings.

## Testing Strategy

### Manual Testing

1. **Multi-user drawing**: Open 2+ browser windows, draw simultaneously
2. **Network lag simulation**: Use browser DevTools to throttle network
3. **Reconnection**: Disable network, re-enable, verify state sync
4. **Undo/Redo**: Test with multiple users performing operations
5. **Tool switching**: Rapidly change colors/sizes/tools

### Automated Testing (Future)

```javascript
// Example test using Puppeteer
test('Drawing syncs between users', async () => {
  const browser1 = await puppeteer.launch();
  const browser2 = await puppeteer.launch();
  
  const page1 = await browser1.newPage();
  const page2 = await browser2.newPage();
  
  await page1.goto('http://localhost:5173');
  await page2.goto('http://localhost:5173');
  
  // User 1 draws
  await page1.mouse.move(100, 100);
  await page1.mouse.down();
  await page1.mouse.move(200, 200);
  await page1.mouse.up();
  
  // Wait for sync
  await page2.waitForTimeout(100);
  
  // Verify drawing appears on page2
  const imageData = await page2.evaluate(() => {
    const canvas = document.querySelector('canvas');
    return canvas.toDataURL();
  });
  
  expect(imageData).not.toBe(BLANK_CANVAS);
});
```

## Conclusion

This architecture prioritizes:
1. **User Experience**: Zero latency for local drawing
2. **Simplicity**: In-memory state, straightforward undo/redo
3. **Real-time**: WebSocket for instant synchronization
4. **Scalability**: Design allows future Redis/MongoDB integration

The implementation demonstrates understanding of:
- Canvas API manipulation
- WebSocket architecture and event design
- State synchronization across clients
- Performance optimization (batching, client-side prediction)
- Clean code organization and separation of concerns
