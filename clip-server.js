const http = require('http');
const { exec } = require('child_process');
const os = require('os');
const fs = require('fs');
const path = require('path');

function getLocalIP() {
    const interfaces = os.networkInterfaces();
    let preferredIP = '127.0.0.1';

    for (const name of Object.keys(interfaces)) {
        if (name.toLowerCase().includes('virtual') || name.toLowerCase().includes('wsl') || name.toLowerCase().includes('vEthernet')) {
            continue;
        }

        for (const iface of interfaces[name]) {
            if (iface.family === 'IPv4' && !iface.internal) {
                if (iface.address.startsWith('10.') || iface.address.startsWith('192.')) {
                    return iface.address;
                }
                preferredIP = iface.address;
            }
        }
    }
    return preferredIP;
}

const server = http.createServer((req, res) => {
    const contentType = req.headers['content-type'] || '';
    
    if (contentType.includes('octet-stream') || req.url === '/upload') {
        // --- FILE HANDLING (OVERWRITE MODE) ---
        // Using a fixed name so only the latest picture is kept
        const fileName = 'latest_screenshot.jpg';
        const filePath = path.join(__dirname, fileName);
        const fileStream = fs.createWriteStream(filePath);
        
        req.pipe(fileStream);
        
        req.on('end', () => {
            console.log(`\n📸 Latest screenshot updated: ${fileName}`);
            res.end('File saved');
        });

        fileStream.on('error', (err) => {
            console.error('File system error:', err);
            res.statusCode = 500;
            res.end('Write Error');
        });
        
    } else {
        // --- TEXT HANDLING ---
        let body = '';
        req.on('data', chunk => { body += chunk.toString(); });
        req.on('end', () => {
            if (body) {
                const proc = exec('clip');
                proc.stdin.write(body);
                proc.stdin.end();
                console.log(`\n📋 Text Copied: ${body.substring(0, 50)}...`);
            }
            res.end('OK');
        });
    }
});

const PORT = 3000;
const IP = getLocalIP();

server.listen(PORT, '0.0.0.0', () => {
    console.log('-------------------------------------------');
    console.log(`🚀 Clipboard & File Server Active`);
    console.log(`📍 Desktop IP: ${IP}`);
    console.log(`📁 Saving to: latest_screenshot.jpg`);
    console.log('-------------------------------------------');
});