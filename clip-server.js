const http = require('http');
const { exec } = require('child_process');
const os = require('os');
const fs = require('fs');
const path = require('path');

// --- LOAD SETTINGS ---
const settingsPath = path.join(__dirname, 'settings.json');
let config = { port: 3000, autoOpenImage: true, saveClipboardHistory: true, useTimestampedImages: false };
if (fs.existsSync(settingsPath)) {
    config = JSON.parse(fs.readFileSync(settingsPath, 'utf8'));
}

// --- SMART IP DETECTOR ---
function getLocalIP() {
    const interfaces = os.networkInterfaces();
    let addresses = [];
    for (const name of Object.keys(interfaces)) {
        if (name.toLowerCase().includes('vbox') || name.toLowerCase().includes('virtual') || 
            name.toLowerCase().includes('wsl') || name.toLowerCase().includes('vethernet')) continue;
        for (const iface of interfaces[name]) {
            if (iface.family === 'IPv4' && !iface.internal) addresses.push(iface.address);
        }
    }
    return addresses.find(ip => ip.startsWith('10.') || ip.startsWith('192.')) || addresses[0] || '127.0.0.1';
}

const server = http.createServer((req, res) => {
    // GET: Send PC Clipboard to Phone
    if (req.method === 'GET' && req.url === '/clipboard') {
        exec('powershell.exe -command "Get-Clipboard"', (err, stdout) => {
            const clipText = stdout ? stdout.replace(/\r\n$/, '') : '';
            res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });
            res.end(clipText);
        });
        return;
    }

    // POST: Receive Data from Phone
    const contentType = req.headers['content-type'] || '';
    if (contentType.includes('octet-stream') || req.url === '/upload') {
        const name = config.useTimestampedImages ? `sync_${Date.now()}.jpg` : 'latest_screenshot.jpg';
        const filePath = path.join(__dirname, name);
        const fileStream = fs.createWriteStream(filePath);
        req.pipe(fileStream);
        req.on('end', () => {
            console.log(`📸 [AUTO] Image Received: ${name}`);
            if (config.autoOpenImage) exec(`start "" "${filePath}"`);
            res.end('OK');
        });
    } else {
        let body = '';
        req.on('data', c => body += c);
        req.on('end', () => {
            if (body) {
                const proc = exec('clip');
                proc.stdin.write(body);
                proc.stdin.end();
                if (config.saveClipboardHistory) fs.appendFileSync('history.txt', `[${new Date().toLocaleString()}] ${body}\n---\n`);
                console.log(`📋 [AUTO] Clipboard Updated from Phone.`);
            }
            res.end('OK');
        });
    }
});

const IP = getLocalIP();
server.listen(config.port, '0.0.0.0', () => {
    console.clear();
    console.log('===========================================================');
    console.log('🚀 AMINE SYNC PRO - SERVER ACTIVE');
    console.log(`📍 Network Address: http://${IP}:${config.port}`);
    console.log('===========================================================');
    
    console.log('\n⚙️ ACTIVE SETTINGS:');
    console.table([
        { Feature: 'Auto-Open Images', Status: config.autoOpenImage ? '✅' : '❌' },
        { Feature: 'Clipboard History', Status: config.saveClipboardHistory ? '✅' : '❌' },
        { Feature: 'Passive Sync Mode', Status: 'LISTENING' }
    ]);

    console.log('\n📱 GETTING STARTED:');
    console.log(`1. In Termux, type: setpc`);
    console.log(`2. Enter this IP: \x1b[32m${IP}\x1b[0m`);
    console.log(`3. Type 'autosync' for fully automatic mode.`);
    console.log('\nWaiting for connection...\n');
});