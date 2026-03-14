const http = require('http');

const postData = JSON.stringify({
  Body: "SOS! Name: John Offline, Msg: I have no internet, Loc: 51.5074,-0.1278",
  From: "+19876543210"
});

const options = {
  hostname: 'localhost',
  port: 5000,
  path: '/api/sos/sms-webhook',
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Content-Length': Buffer.byteLength(postData)
  }
};

console.log("🚀 Sending simulated SMS SOS to your backend...");

const req = http.request(options, (res) => {
  console.log(`\n✅ STATUS: ${res.statusCode}`);
  res.setEncoding('utf8');
  res.on('data', (chunk) => {
    console.log(`✅ RESPONSE: ${chunk}`);
  });
  res.on('end', () => {
    console.log('\n🎉 Success! The SOS was received by your backend. Check your LiveMap to see it!');
  });
});

req.on('error', (e) => {
  console.error(`\n❌ ERROR: Could not connect to backend. Is your server running on port 5000?\nDetails: ${e.message}`);
});

req.write(postData);
req.end();
