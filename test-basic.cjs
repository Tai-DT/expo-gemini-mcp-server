const fs = require('fs-extra');
require('dotenv').config();

async function testServerBasic() {
  console.log('🧪 Testing MCP Server Basic Functionality...\n');

  try {
    // Test 1: Check environment setup
    console.log('1️⃣ Testing environment setup...');
    const hasGemini = !!process.env.GEMINI_API_KEY;
    
    console.log(`   Gemini API Key: ${hasGemini ? '✅ Configured' : '⚠️  Missing'}`);
    
    if (!hasGemini) {
      console.log('   💡 Add GEMINI_API_KEY to your .env file');
    }
    // Test 2: Check vector store
    console.log('\n2️⃣ Testing vector store...');
    const vectorStorePath = process.env.VECTOR_DB_PATH || './data/vector_store.json';
    
    if (await fs.pathExists(vectorStorePath)) {
      const vectorStore = await fs.readJSON(vectorStorePath);
      const docCount = vectorStore.chunks?.length || 0;
      console.log(`   Vector store: ✅ Found with ${docCount} documents`);
      
      if (docCount > 0) {
        const sampleDoc = vectorStore.chunks[0];
        console.log(`   Sample document: "${sampleDoc.metadata.title}"`);
      }
    } else {
      console.log('   Vector store: ❌ Not found');
      console.log('   💡 Run: npm run create-sample-data');
    }
    
    // Test 3: Check built files
    console.log('\n3️⃣ Testing built files...');
    const distExists = await fs.pathExists('./dist');
    const indexExists = await fs.pathExists('./dist/index.js');
    
    console.log(`   Dist directory: ${distExists ? '✅' : '❌'}`);
    console.log(`   Index.js file: ${indexExists ? '✅' : '❌'}`);
    
    // Test 4: Test MCP config
    console.log('\n4️⃣ Testing MCP configuration...');
    const mcpConfigExists = await fs.pathExists('./mcp-config.json');
    
    if (mcpConfigExists) {
      const mcpConfig = await fs.readJSON('./mcp-config.json');
      const toolCount = mcpConfig.tools?.length || 0;
      console.log(`   MCP config: ✅ Found with ${toolCount} tools`);
      
      if (toolCount > 0) {
        console.log('   Available tools:');
        mcpConfig.tools.forEach(tool => {
          console.log(`     - ${tool.name}: ${tool.description.substring(0, 50)}...`);
        });
      }
    } else {
      console.log('   MCP config: ❌ Not found');
    }
    
    // Test 5: Final readiness check
    console.log('\n5️⃣ Overall readiness check...');
    
    const isReady = distExists && indexExists && (await fs.pathExists(vectorStorePath));
    
    if (isReady && hasGemini) {
      console.log('   Status: ✅ Ready for full operation');
      console.log('\n🎉 Server is ready to use!');
      
      console.log('\n To start the server:');
      console.log('   npm start');
      
      console.log('\n🔗 To connect with Claude Desktop:');
      console.log('   Add server config to claude_desktop_config.json');
      
    } else {
      console.log('   Status: ❌ Not ready');
      console.log('\n🔧 To fix:');
      if (!distExists || !indexExists) {
        console.log('   - Run: npm run build');
      }
      if (!(await fs.pathExists(vectorStorePath))) {
        console.log('   - Run: npm run create-sample-data');
      }
      if (!hasGemini) {
        console.log('   - Add GEMINI_API_KEY to your .env file');
      }
    }
    
  } catch (error) {
    console.error('❌ Test failed:', error.message);
    process.exit(1);
  }
}

testServerBasic();
