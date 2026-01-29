const fs = require('fs');
const path = require('path');
const http = require('http');

// 1. Create a dummy PDF
const dummyPdfPath = path.join(__dirname, 'test_upload.pdf');
fs.writeFileSync(dummyPdfPath, 'Dummy PDF Content for Test');

// 2. Prepare Multipart Request
const boundary = '--------------------------' + Date.now().toString(16);
const fileContent = fs.readFileSync(dummyPdfPath);
const filename = 'test_upload.pdf';

const bodyHeader = `--${boundary}\r\n` +
    `Content-Disposition: form-data; name="note"; filename="${filename}"\r\n` +
    `Content-Type: application/pdf\r\n\r\n`;
const bodyFooter = `\r\n--${boundary}--`;

const body = Buffer.concat([
    Buffer.from(bodyHeader),
    fileContent,
    Buffer.from(bodyFooter)
]);

// 3. Login to get Token
function login() {
    return new Promise((resolve, reject) => {
        const postData = JSON.stringify({
            email: 'test_debug@iiitk.ac.in', // Ensure this user exists or register
            password: 'password123'
        });

        const req = http.request({
            hostname: 'localhost',
            port: 3000,
            path: '/api/auth/login',
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Content-Length': postData.length
            }
        }, (res) => {
            let data = '';
            res.on('data', chunk => data += chunk);
            res.on('end', () => {
                if (res.statusCode === 200) {
                    resolve(JSON.parse(data).token);
                } else {
                    reject('Login failed: ' + data);
                }
            });
        });
        req.write(postData);
        req.end();
    });
}

// 4. Register if needed (Quick hack helper)
function register() {
    return new Promise((resolve, reject) => {
        const postData = JSON.stringify({
            email: 'test_debug@iiitk.ac.in',
            password: 'password123',
            full_name: 'Debug User'
        });

        const req = http.request({
            hostname: 'localhost',
            port: 3000,
            path: '/api/auth/register',
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Content-Length': postData.length }
        }, (res) => {
            // Just resolve, proceed to verify/login
            resolve();
        });
        req.write(postData);
        req.end();
    });
}

// 5. Upload Analyze
async function testUpload() {
    try {
        await register(); // Try creating user
        // We might need to verify OTP manually in DB or assume user exists/verified. 
        // For debugging, let's assume we can login if user exists. 
        // Actually, if register sends OTP, we can't login immediately without verify.
        // Let's rely on an existing user if possible, or manually write to users.json?
        // Let's try to verify via API if register succeeded.

        // Actually, let's just write a pre-verified user to users.json directly if checking login fails
    } catch (e) { }

    try {
        const token = await login();
        console.log('Got Token:', token.substring(0, 20) + '...');

        const req = http.request({
            hostname: 'localhost',
            port: 3000,
            path: '/api/upload/analyze',
            method: 'POST',
            headers: {
                'Content-Type': `multipart/form-data; boundary=${boundary}`,
                'Content-Length': body.length,
                'Authorization': `Bearer ${token}`
            }
        }, (res) => {
            let data = '';
            res.on('data', chunk => data += chunk);
            res.on('end', () => {
                console.log('Upload Status:', res.statusCode);
                console.log('Upload Response:', data);
            });
        });

        req.write(body);
        req.end();

    } catch (err) {
        console.error('Test Failed:', err);
    }
}

function checkConnectivity() {
    http.get('http://localhost:3000/api/ping', (res) => {
        let sc = res.statusCode;
        console.log('Check Connectivity /api/ping Status:', sc);
        let data = '';
        res.on('data', d => data += d);
        res.on('end', () => console.log('Ping Response:', data));
    }).on('error', (e) => console.error('Connectivity Error:', e.message));
}

checkConnectivity();
setTimeout(testUpload, 1000);
