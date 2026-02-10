Local Clipboard Bridge (Termux to Desktop)
A lightweight, ultra-fast way to sync the Android system clipboard and terminal output to a desktop machine over a local network. Designed specifically for debugging automated agents like reddit_grid.

🚀 Features
Zero-Cloud: Data never leaves your local Wi-Fi network.

Pipe Support: Send any terminal output (logs, errors, file contents) directly to your PC.

Clipboard Integration: Sync the actual Android "Copy" buffer to the desktop.

Minimal Overhead: Uses a tiny Node.js listener and standard curl requests.

🛠 Setup
1. Desktop (Receiver)
The desktop acts as the server, listening for incoming text data.

Requirement: Node.js installed.

Create Server: Save the following as clip-server.js:

JavaScript
const http = require('http');

const server = http.createServer((req, res) => {
  let body = '';
  req.on('data', chunk => { body += chunk.toString(); });
  req.on('end', () => {
    console.log(`\n[${new Date().toLocaleTimeString()}] --- Received ---`);
    console.log(body);
    res.end('OK');
  });
});

server.listen(3000, '0.0.0.0', () => {
  console.log('Clipboard Bridge: http://0.0.0.0:3000');
});
Run: node clip-server.js

2. Termux (Sender)
The phone sends data to the desktop's IP address.

Install API Tools:

Bash
pkg install termux-api
Configure Aliases: Edit your ~/.bashrc and add your Desktop's Local IP:

Bash
# Replace 192.168.X.X with your actual Desktop IP
alias pc="curl -s -d @- http://192.168.X.X:3000"
alias clip="termux-clipboard-get | pc"
Refresh Shell: source ~/.bashrc

📖 Usage
Send Clipboard
Copy text in any Android app (Reddit, Browser, etc.), then type:

Bash
clip
Send Terminal Output
Pipe the output of any command or file to your desktop:

Bash
cat src/brain.js | pc
node src/brain.js 2>&1 | pc
🔍 Troubleshooting
Connection Refused: Ensure your Phone and Desktop are on the same Wi-Fi.

IP Changes: Local IPs can change. Check your desktop IP using ipconfig (Windows) or ifconfig (Mac/Linux).

Firewall: Ensure your Desktop Firewall allows incoming traffic on port 3000.

Termux:API: If clip returns nothing, ensure the Termux:API app is installed from F-Droid and has permission to access the clipboard.