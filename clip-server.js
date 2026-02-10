const http = require('http');

const server = http.createServer((req, res) => {
  let body = '';
  req.on('data', chunk => { body += chunk.toString(); });
  req.on('end', () => {
    console.log('\n--- Received at ' + new Date().toLocaleTimeString() + ' ---');
    console.log(body); 
    res.end('Received');
  });
});

server.listen(3000, '0.0.0.0', () => {
  console.log('Clipboard server running on http://localhost:3000');
});