const { GoogleGenerativeAI } = require('@google/generative-ai');
require('dotenv').config();

async function testGeminiEmbedding() {
  try {
    console.log('Testing Gemini embedding API...');
    
    const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
    const model = genAI.getGenerativeModel({ model: 'text-embedding-004' });
    
    const text = "This is a test text for embedding";
    console.log('Text to embed:', text);
    
    const result = await model.embedContent(text);
    console.log('Embedding result:', result);
    
    if (result.embedding && result.embedding.values) {
      console.log('✅ Success! Embedding dimensions:', result.embedding.values.length);
      console.log('First 5 values:', result.embedding.values.slice(0, 5));
    } else {
      console.log('❌ No embedding values found');
    }
    
  } catch (error) {
    console.error('❌ Error:', error.message);
    console.error('Full error:', error);
  }
}

testGeminiEmbedding();
