const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;
const DATA_FILE = path.join(__dirname, 'db.json');

app.use(cors());
app.use(bodyParser.json());
app.use(express.static(__dirname));
app.use((req, res, next) => {
    res.setHeader("Content-Security-Policy", "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; img-src 'self' data:; connect-src 'self';");
    next();
});
app.get('*', (req, res) => {
    if (req.path.startsWith('/api')) return next();
    res.sendFile(path.join(__dirname, 'index.html'));
});

// --- Database Helpers ---
function readDB() {
    if (!fs.existsSync(DATA_FILE)) {
        return { users: {} };
    }
    const data = fs.readFileSync(DATA_FILE);
    return JSON.parse(data);
}

function writeDB(data) {
    fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));
}

// --- API Endpoints ---

// Auth/Sync
app.post('/api/sync', (req, res) => {
    const { email, password, data } = req.body;
    if (!email) return res.status(400).send('Email required');

    const db = readDB();
    const user = db.users[email];

    // Password Check
    if (user && user.password && password && user.password !== password) {
        return res.status(401).json({ error: 'Wrong password' });
    }

    if (data) {
        // Sync Data (Keep password)
        db.users[email] = { ...data, password: (user && user.password) ? user.password : password };
        writeDB(db);
        return res.json({ status: 'synced', data: db.users[email] });
    } else {
        // Fetch/Signup
        if (!user) {
            db.users[email] = { 
                password, 
                salary: 0, salaryPeriod: 'monthly', language: 'ar',
                categories: ["غذاء", "مواصلات", "ترفيه", "بيت"], 
                dailyExpenses: [], archive: [], debts: [],
                savingsBalance: 0, allowanceRemaining: 0, autoSavingsPercent: 0
            };
            writeDB(db);
        }
        return res.json(db.users[email]);
    }
});

// Forgot Password (Mock)
app.post('/api/forgot-password', (req, res) => {
    const { email } = req.body;
    const db = readDB();
    const user = db.users[email];
    if (user) {
        const code = Math.floor(1000 + Math.random() * 9000).toString();
        user.resetCode = code;
        writeDB(db);
        console.log(`[AUTH] Reset Code for ${email}: ${code}`);
        return res.json({ msg: 'Code sent', code: code });
    }
    res.status(404).json({ error: 'User not found' });
});

// Reset Password
app.post('/api/reset-password', (req, res) => {
    const { email, code, newPassword } = req.body;
    const db = readDB();
    const user = db.users[email];
    if (user && user.resetCode === code) {
        user.password = newPassword;
        delete user.resetCode;
        writeDB(db);
        return res.json({ msg: 'Password updated' });
    }
    res.status(400).json({ error: 'Invalid code' });
});

// Simple health check
app.get('/api/status', (req, res) => {
    res.json({ status: 'online', timestamp: new Date() });
});

app.listen(PORT, () => {
    console.log(`Ehsebha Backend running on http://localhost:${PORT}`);
});
