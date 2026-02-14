const http = require('http');
const { exec } = require('child_process');

const server = http.createServer((req, res) => {
  let body = '';
  req.on('data', chunk => { body += chunk.toString(); });
  req.on('end', () => {
    if (body) {
      // Use Windows built-in 'clip' command
      const proc = exec('clip', (error) => {
        if (error) {
          console.error(`Error copying to clipboard: ${error}`);
        }
      });

      // Pipe the received text into the 'clip' process
      proc.stdin.write(body);
      proc.stdin.end();

      console.log('\n--- Received & Auto-Copied ---');
      console.log(`[${new Date().toLocaleTimeString()}] Content: ${body.substring(0, 50)}${body.length > 50 ? '...' : ''}`);
    }
    res.end('OK');
  });
});

const PORT = 3000;
server.listen(PORT, '0.0.0.0', () => {
  console.log(`Clipboard Server (Native Windows) running on http://0.0.0.0:${PORT}`);
});