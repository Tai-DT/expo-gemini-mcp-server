#!/usr/bin/env node

// Test MCP Server tools
const { spawn } = require('child_process');

console.log('🧪 Testing MCP Server Tools...\n');

const dockerProcess = spawn('docker', [
  'run', '--rm', '--name', 'expo-gemini-mcp-tools-test',
  '--env-file', '.env',
  '-v', `${process.cwd()}/data:/app/data`,
  '-v', `${process.cwd()}/logs:/app/logs`,
  '-i',
  'expo-gemini-mcp-server:latest'
], {
  stdio: 'pipe'
});

let responseCount = 0;
const tests = [
  // 1. Initialize
  {
    jsonrpc: "2.0",
    id: 1,
    method: "initialize",
    params: {
      protocolVersion: "2024-11-05",
      capabilities: { roots: { listChanged: true } },
      clientInfo: { name: "test-client", version: "1.0.0" }
    }
  },
  // 2. List tools
  {
    jsonrpc: "2.0",
    id: 2,
    method: "tools/list",
    params: {}
  },
  // 3. Search Expo docs
  {
    jsonrpc: "2.0",
    id: 3,
    method: "tools/call",
    params: {
      name: "expo_search",
      arguments: {
        query: "navigation",
        maxResults: 2
      }
    }
  }
];

dockerProcess.stdout.on('data', (data) => {
  const output = data.toString();
  console.log('📤 Server response:', output);
  
  // Gửi test tiếp theo
  responseCount++;
  if (responseCount < tests.length) {
    setTimeout(() => {
      console.log(`\n📨 Sending test ${responseCount + 1}...`);
      dockerProcess.stdin.write(JSON.stringify(tests[responseCount]) + '\n');
    }, 1000);
  } else if (responseCount === tests.length) {
    // Kết thúc test sau khi nhận đủ response
    setTimeout(() => {
      console.log('\n✅ All tests completed! Closing...');
      dockerProcess.stdin.end();
    }, 2000);
  }
});

dockerProcess.stderr.on('data', (data) => {
  console.log('⚠️ Server error:', data.toString());
});

dockerProcess.on('close', (code) => {
  console.log(`\n🏁 Test suite finished with code: ${code}`);
});

// Start first test
setTimeout(() => {
  console.log('📨 Sending test 1 (initialize)...');
  dockerProcess.stdin.write(JSON.stringify(tests[0]) + '\n');
}, 1000);
