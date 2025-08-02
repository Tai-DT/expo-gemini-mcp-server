#!/usr/bin/env node

// Test real tool functionality
const { spawn } = require('child_process');

console.log('🧪 Testing Real MCP Tool Functionality...\n');

const dockerProcess = spawn('docker', [
  'run', '--rm', '--name', 'expo-gemini-real-test',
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
  
  if (step === 0 && output.includes('Loaded 3 documents')) {
    // Server ready, initialize
    step = 1;
    setTimeout(() => {
      console.log('\n📨 Initializing MCP connection...');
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
  
  if (step === 1 && output.includes('"serverInfo"')) {
    // Initialized, test search
    step = 2;
    setTimeout(() => {
      console.log('\n📨 Testing search_expo_docs tool...');
      const searchRequest = {
        jsonrpc: "2.0",
        id: 2,
        method: "tools/call",
        params: {
          name: "search_expo_docs",
          arguments: {
            query: "navigation",
            maxResults: 2,
            useGemini: true
          }
        }
      };
      dockerProcess.stdin.write(JSON.stringify(searchRequest) + '\n');
    }, 1000);
  }
  
  if (step === 2 && (output.includes('"content"') || output.includes('"result"'))) {
    // Search completed, test examples
    step = 3;
    setTimeout(() => {
      console.log('\n📨 Testing get_expo_examples tool...');
      const exampleRequest = {
        jsonrpc: "2.0",
        id: 3,
        method: "tools/call",
        params: {
          name: "get_expo_examples",
          arguments: {
            component: "Button",
            complexity: "basic"
          }
        }
      };
      dockerProcess.stdin.write(JSON.stringify(exampleRequest) + '\n');
    }, 2000);
  }
  
  if (step === 3 && (output.includes('"content"') || output.includes('Button'))) {
    // Examples completed
    step = 4;
    setTimeout(() => {
      console.log('\n✅ All functional tests completed!');
      dockerProcess.stdin.end();
    }, 1000);
  }
});

dockerProcess.stderr.on('data', (data) => {
  console.log('⚠️ Error:', data.toString());
});

dockerProcess.on('close', (code) => {
  console.log(`\n🏁 Functional tests finished with code: ${code}`);
});
