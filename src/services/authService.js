const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const userService = require('./userService');

const JWT_SECRET = 'your-secret-key-change-this-in-prod'; // Simple secret for dev
const DOMAIN_SUFFIX = '@iiitk.ac.in';

const register = async (email, password, fullName) => {
    // 1. Domain Check
    if (!email.endsWith(DOMAIN_SUFFIX)) {
        throw new Error(`Only ${DOMAIN_SUFFIX} emails are allowed.`);
    }

    // 2. Check if user exists
    const existingUser = userService.findUserByEmail(email);
    if (existingUser) {
        throw new Error('User already exists.');
    }

    // 3. Hash Password
    const hashedPassword = await bcrypt.hash(password, 10);

    // 4. Generate OTP
    const otpCode = Math.floor(100000 + Math.random() * 900000).toString();
    const otpExpires = Date.now() + 10 * 60 * 1000; // 10 mins

    // 5. Create User (Unverified)
    const newUser = {
        id: Date.now().toString(), // Simple ID
        email,
        password_hash: hashedPassword,
        full_name: fullName,
        is_verified: false,
        otp: { code: otpCode, expires_at: otpExpires },
        created_at: new Date().toISOString()
    };

    userService.createUser(newUser);

    // Mock Sending Email
    console.log(`[Mock Email] OTP for ${email}: ${otpCode}`);

    return { message: 'OTP sent to email. Please verify.', email };
};

const verifyOTP = (email, code) => {
    const user = userService.findUserByEmail(email);
    if (!user) throw new Error('User not found.');

    if (user.is_verified) return { message: 'User already verified.' };

    if (user.otp.code !== code || Date.now() > user.otp.expires_at) {
        throw new Error('Invalid or expired OTP.');
    }

    // Mark verified
    userService.updateUser(user.id, { is_verified: true, otp: null });

    // Generate Token
    const token = jwt.sign({ id: user.id, email: user.email }, JWT_SECRET, { expiresIn: '1d' });

    return { token, user: { id: user.id, email: user.email, name: user.full_name } };
};

const login = async (email, password) => {
    const user = userService.findUserByEmail(email);
    if (!user) throw new Error('Invalid credentials.');

    if (!user.is_verified) throw new Error('Account not verified. Please verify OTP first.');

    const validPassword = await bcrypt.compare(password, user.password_hash);
    if (!validPassword) throw new Error('Invalid credentials.');

    const token = jwt.sign({ id: user.id, email: user.email }, JWT_SECRET, { expiresIn: '1d' });

    return { token, user: { id: user.id, email: user.email, name: user.full_name } };
};

module.exports = {
    register,
    verifyOTP,
    login,
    JWT_SECRET
};
