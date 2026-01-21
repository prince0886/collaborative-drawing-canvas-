// User colors for visual distinction
const COLORS = [
    '#FF6B6B', '#4ECDC4', '#45B7D1', '#FFA07A',
    '#98D8C8', '#F7DC6F', '#BB8FCE', '#85C1E2',
    '#F8B739', '#52B788', '#E56B6F', '#6A4C93'
];

let users = [];
let colorIndex = 0;

// Add a new user to a room
const addUser = (id, name, room) => {
    // Check if user already exists
    const existingUser = users.find(user => user.id === id);
    if (existingUser) return existingUser;

    // Assign a color
    const color = COLORS[colorIndex % COLORS.length];
    colorIndex++;

    const user = { id, name, room, color };
    users.push(user);
    return user;
};

// Remove a user
const removeUser = (id) => {
    const index = users.findIndex(user => user.id === id);
    if (index !== -1) {
        return users.splice(index, 1)[0];
    }
};

// Get a specific user
const getUser = (id) => {
    return users.find(user => user.id === id);
};

// Get all users in a specific room
const getUsersInRoom = (room) => {
    return users.filter(user => user.room === room);
};

module.exports = { addUser, removeUser, getUser, getUsersInRoom };
