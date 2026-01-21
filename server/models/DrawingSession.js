const mongoose = require('mongoose');

const DrawingSessionSchema = new mongoose.Schema({
    roomId: {
        type: String,
        required: true,
        unique: true
    },
    operations: [{
        id: Number,
        userId: String,
        userName: String,
        type: String,
        points: [{
            x: Number,
            y: Number
        }],
        color: String,
        width: Number,
        timestamp: Number
    }],
    createdAt: {
        type: Date,
        default: Date.now
    },
    updatedAt: {
        type: Date,
        default: Date.now
    }
});

module.exports = mongoose.model('DrawingSession', DrawingSessionSchema);
