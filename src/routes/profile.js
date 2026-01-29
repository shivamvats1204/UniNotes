const express = require('express');
const router = express.Router();
const userService = require('../services/userService');
const authenticateToken = require('../middleware/auth');

// Get Profile
router.get('/', authenticateToken, (req, res) => {
    const user = userService.findUserById(req.user.id);
    if (!user) return res.status(404).json({ error: 'User not found' });

    // Return safe data
    const safeUser = { ...user };
    delete safeUser.password_hash;
    delete safeUser.otp;

    res.json(safeUser);
});

// Update Profile
router.put('/', authenticateToken, (req, res) => {
    const { department, year, interests, full_name } = req.body;

    // Whitelist updates
    const updates = {};
    if (department) updates.department = department;
    if (year) updates.year = year;
    if (interests) updates.interests = interests; // Expect array
    if (full_name) updates.full_name = full_name;

    const updatedUser = userService.updateUser(req.user.id, updates);

    const safeUser = { ...updatedUser };
    delete safeUser.password_hash;
    delete safeUser.otp;

    res.json(safeUser);
});

// Get Public Profile
router.get('/:id', async (req, res) => {
    try {
        const publicProfile = await userService.getPublicProfile(req.params.id);
        res.json(publicProfile);
    } catch (error) {
        res.status(404).json({ error: error.message });
    }
});

module.exports = router;
