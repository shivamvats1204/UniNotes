const fs = require('fs');
const path = require('path');

const API_BASE = 'http://localhost:3000/api';
const USERS_FILE = path.join(__dirname, 'uploads/users.json');

async function run() {
    try {
        // 1. Register
        console.log('Registering...');
        const email = `test_debug_${Date.now()}@iiitk.ac.in`;
        const regRes = await fetch(`${API_BASE}/auth/register`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password: 'password', full_name: 'Debug User' })
        });
        const regData = await regRes.json();
        console.log('Register Response:', regData);
        if (!regRes.ok) throw new Error(regData.error);

        // 2. Get OTP from users.json
        console.log('Reading OTP...');
        // Wait a bit for file write
        await new Promise(r => setTimeout(r, 1000));
        const users = JSON.parse(fs.readFileSync(USERS_FILE, 'utf8'));
        const user = users.find(u => u.email === email);
        if (!user || !user.otp) throw new Error('OTP not found');

        const otp = user.otp.code;
        console.log(`OTP for ${email}: ${otp}`);

        // 3. Verify
        console.log('Verifying...');
        const verRes = await fetch(`${API_BASE}/auth/verify`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, otp })
        });
        const verData = await verRes.json();
        console.log('Verify Response:', verData);
        if (!verRes.ok) throw new Error(verData.error);

        const token = verData.token;

        // 4. Upload
        console.log('Uploading...');
        const formData = new FormData();
        const blob = new Blob([fs.readFileSync('dummy.pdf')], { type: 'application/pdf' });
        formData.append('note', blob, 'dummy.pdf');

        const upRes = await fetch(`${API_BASE}/upload`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${token}`
            },
            body: formData
        });

        console.log('Upload Status:', upRes.status);
        const upData = await upRes.json();
        console.log('Upload Response:', upData);

    } catch (e) {
        console.error('ERROR:', e);
    }
}

run();
