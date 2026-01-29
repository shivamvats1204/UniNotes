const fs = require('fs');
const path = require('path');

const UPLOADS_BASE = path.join(__dirname, '../../uploads');
const USERS_FILE = path.join(UPLOADS_BASE, 'users.json');

// Ensure users file exists
if (!fs.existsSync(USERS_FILE)) {
    fs.writeFileSync(USERS_FILE, JSON.stringify([]));
}

const getUsers = () => {
    try {
        const data = fs.readFileSync(USERS_FILE);
        return JSON.parse(data);
    } catch (err) {
        return [];
    }
};

const saveUsers = (users) => {
    fs.writeFileSync(USERS_FILE, JSON.stringify(users, null, 2));
};

const findUserByEmail = (email) => {
    const users = getUsers();
    return users.find(u => u.email === email);
};

const findUserById = (id) => {
    const users = getUsers();
    return users.find(u => u.id === id);
};

const createUser = (userData) => {
    const users = getUsers();
    users.push(userData);
    saveUsers(users);
    return userData;
};

const updateUser = (id, updates) => {
    const users = getUsers();
    const index = users.findIndex(u => u.id === id);
    if (index !== -1) {
        users[index] = { ...users[index], ...updates };
        if (!users[index].interests) users[index].interests = [];
        if (!users[index].followers) users[index].followers = [];
        if (!users[index].following) users[index].following = [];
        if (users[index].aura_points === undefined) users[index].aura_points = 0;
        saveUsers(users);
        return users[index];
    }
    return null;
};

const getPublicProfile = async (userId) => {
    const users = getUsers(); // Changed loadUsers to getUsers
    const user = users.find(u => u.id === userId);
    if (!user) throw new Error('User not found');

    // Calculate Aura Dynamically (or rely on stored if we updated it correctly)
    // Formula: 10 * uploads + 1 * downloads + 5 * followers
    // We need fileService for uploads/downloads. 
    // To avoid circular dependency, we might need to pass this data in or 
    // have a separate aggregator. 
    // For now, let's assume aura_points is updated lazily or we do a quick recalc here if possible
    // simplified for now: return stored + partial calc

    return {
        id: user.id,
        full_name: user.full_name,
        department: user.department,
        year: user.year,
        interests: user.interests,
        bio: user.bio || '',
        aura_points: user.aura_points || 0,
        followers_count: (user.followers || []).length,
        following_count: (user.following || []).length,
        created_at: user.created_at
    };
};

module.exports = {
    findUserByEmail,
    findUserById,
    createUser,
    updateUser,
    getPublicProfile
};
