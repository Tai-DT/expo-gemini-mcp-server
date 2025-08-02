#!/usr/bin/env node

// Test specific MCP functions
const { spawn } = require('child_process');

console.log('🧪 Testing MCP Tools List...\n');

const dockerProcess = spawn('docker', [
  'run', '--rm', '--name', 'expo-gemini-mcp-list-test',
  '--env-file', '.env',
  '-v', `${process.cwd()}/data:/app/data`,
  '-v', `${process.cwd()}/logs:/app/logs`,
  '-i',
  'expo-gemini-mcp-server:latest'
], {
  stdio: 'pipe'
});

let step = 0;

dockerProcess.stdout.on('data', (data) => {
  const output = data.toString();
  console.log('📤 Response:', output);
  
  if (step === 0 && output.includes('expo-gemini-mcp-server')) {
    // Server started, send initialize
    step = 1;
    setTimeout(() => {
      console.log('\n📨 Step 1: Initialize...');
      const initRequest = {
        jsonrpc: "2.0",
        id: 1,
        method: "initialize",
        params: {
          protocolVersion: "2024-11-05",
          capabilities: {},
          clientInfo: { name: "test", version: "1.0.0" }
        }
      };
      dockerProcess.stdin.write(JSON.stringify(initRequest) + '\n');
    }, 500);
  }
  
  if (step === 1 && output.includes('"result"')) {
    // Initialize successful, list tools
    step = 2;
    setTimeout(() => {
      console.log('\n📨 Step 2: List tools...');
      const listRequest = {
        jsonrpc: "2.0",
        id: 2,
        method: "tools/list",
        params: {}
      };
      dockerProcess.stdin.write(JSON.stringify(listRequest) + '\n');
    }, 500);
  }
  
  if (step === 2 && output.includes('"tools"')) {
    // Tools listed, test search
    step = 3;
    setTimeout(() => {
      console.log('\n📨 Step 3: Test expo search...');
      const searchRequest = {
        jsonrpc: "2.0",
        id: 3,
        method: "tools/call",
        params: {
          name: "expo_search",
          arguments: {
            query: "navigation",
            maxResults: 1
          }
        }
      };
      dockerProcess.stdin.write(JSON.stringify(searchRequest) + '\n');
    }, 500);
  }
  
  if (step === 3 && output.includes('"content"')) {
    // Search completed
    step = 4;
    setTimeout(() => {
      console.log('\n✅ All tests completed successfully!');
      dockerProcess.stdin.end();
    }, 1000);
  }
});

dockerProcess.stderr.on('data', (data) => {
  console.log('⚠️ Error:', data.toString());
});

dockerProcess.on('close', (code) => {
  console.log(`\n🏁 Tests finished with code: ${code}`);
});
