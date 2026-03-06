const http = require('http');
const { exec } = require('child_process');
const os = require('os');
const fs = require('fs');
const path = require('path');

function getLocalIP() {
    const interfaces = os.networkInterfaces();
    let preferredIP = '127.0.0.1';
    for (const name of Object.keys(interfaces)) {
        if (name.toLowerCase().includes('virtual') || name.toLowerCase().includes('wsl') || name.toLowerCase().includes('vEthernet')) continue;
        for (const iface of interfaces[name]) {
            if (iface.family === 'IPv4' && !iface.internal) {
                if (iface.address.startsWith('10.') || iface.address.startsWith('192.')) return iface.address;
                preferredIP = iface.address;
            }
        }
    }
    return preferredIP;
}

const server = http.createServer((req, res) => {
    // --- PC -> PHONE (Read Clipboard) ---
    if (req.method === 'GET' && req.url === '/clipboard') {
        exec('powershell.exe -command "Get-Clipboard"', (error, stdout) => {
            if (error) {
                res.writeHead(500);
                return res.end('Error reading PC clipboard');
            }
            res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });
            const clipText = stdout.replace(/\r\n$/, '');
            res.end(clipText);
            console.log(`\n📤 [GET] PC -> Phone: Sent clipboard content.`);
        });
        return;
    }

    // --- PHONE -> PC (Files/Images) ---
    const contentType = req.headers['content-type'] || '';
    if (contentType.includes('octet-stream') || req.url === '/upload') {
        const fileName = 'latest_screenshot.jpg';
        const filePath = path.join(__dirname, fileName);
        const fileStream = fs.createWriteStream(filePath);
        req.pipe(fileStream);
        req.on('end', () => {
            console.log(`\n📸 [POST] Phone -> PC: Image updated (latest_screenshot.jpg)`);
            res.end('File saved');
        });
    } 
    // --- PHONE -> PC (Text/Clipboard) ---
    else {
        let body = '';
        req.on('data', chunk => { body += chunk.toString(); });
        req.on('end', () => {
            if (body) {
                const proc = exec('clip');
                proc.stdin.write(body);
                proc.stdin.end();
                console.log(`\n📋 [POST] Phone -> PC: Text copied to Windows clipboard.`);
            }
            res.end('OK');
        });
    }
});

const PORT = 3000;
const IP = getLocalIP();

server.listen(PORT, '0.0.0.0', () => {
    console.clear(); // Clears old junk for a clean look
    console.log('===========================================================');
    console.log('🚀 AMINE SYNC SERVER - ACTIVE');
    console.log(`📍 Network Address: http://${IP}:${PORT}`);
    console.log('===========================================================');
    console.log('\n📱 TERMUX COMMANDS YOU CAN USE:');
    console.log('-----------------------------------------------------------');
    console.table([
        { Command: 'sendpic', Description: 'Finds your latest screenshot and saves it to the desktop.' },
        { Command: 'clip',    Description: 'Takes your phone\'s clipboard and pastes it into Windows.' },
        { Command: 'getclip', Description: 'Grabs whatever is copied on Windows and puts it in your phone.' },
        { Command: 'pc',      Description: 'Usage: echo "text" | pc. Sends custom text to Windows.' }
    ]);
    console.log('-----------------------------------------------------------');
    console.log('Waiting for requests...\n');
});