#!/usr/bin/env node

// Test script để verify MCP server hoạt động trong Docker
const { spawn } = require('child_process');
const path = require('path');

console.log('🧪 Testing MCP Server in Docker...\n');

// Chạy container trong interactive mode với test input
const dockerProcess = spawn('docker', [
  'run', '--rm', '--name', 'expo-gemini-mcp-test',
  '--env-file', '.env',
  '-v', `${process.cwd()}/data:/app/data`,
  '-v', `${process.cwd()}/logs:/app/logs`,
  '-i',
  'expo-gemini-mcp-server:latest'
], {
  stdio: 'pipe'
});

// Test MCP protocol với initialize request
const testRequest = {
  jsonrpc: "2.0",
  id: 1,
  method: "initialize",
  params: {
    protocolVersion: "2024-11-05",
    capabilities: {
      roots: {
        listChanged: true
      }
    },
    clientInfo: {
      name: "test-client",
      version: "1.0.0"
    }
  }
};

dockerProcess.stdout.on('data', (data) => {
  console.log('📤 Server output:', data.toString());
});

dockerProcess.stderr.on('data', (data) => {
  console.log('⚠️  Server error:', data.toString());
});

dockerProcess.on('close', (code) => {
  console.log(`\n✅ Test completed with code: ${code}`);
});

// Send test request
setTimeout(() => {
  console.log('📨 Sending initialize request...');
  dockerProcess.stdin.write(JSON.stringify(testRequest) + '\n');
  
  // Gracefully close sau 3 giây
  setTimeout(() => {
    console.log('\n🔚 Closing test...');
    dockerProcess.stdin.end();
  }, 3000);
}, 1000);
