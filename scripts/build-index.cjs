const { GoogleGenerativeAI } = require('@google/generative-ai');
const fs = require('fs-extra');
const path = require('path');
const matter = require('gray-matter');
require('dotenv').config();

class ExpoDocsIndexBuilder {
  constructor() {
    if (!process.env.GEMINI_API_KEY) {
      throw new Error('GEMINI_API_KEY is required');
    }

    this.genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
    this.docsPath = './docs-source';
    this.outputPath = process.env.VECTOR_DB_PATH || './data/vector_store.json';
  }

  async buildIndex() {
    console.log('🚀 Starting Expo documentation index build...');

    try {
      // Check if docs-source exists
      if (!(await fs.pathExists(this.docsPath))) {
        console.log('📥 Cloning Expo documentation...');
        await this.cloneExpoDocs();
      }

      // Process all markdown files
      console.log('📖 Processing documentation files...');
      const documents = await this.processDocuments();
      
      console.log(`📊 Found ${documents.length} documents`);

      // Generate embeddings
      console.log('🧠 Generating embeddings...');
      const chunksWithEmbeddings = await this.generateEmbeddings(documents);

      // Save to vector store
      console.log('💾 Saving to vector store...');
      await this.saveVectorStore(chunksWithEmbeddings);

      console.log('✅ Index build completed successfully!');
      console.log(`📈 Processed ${chunksWithEmbeddings.length} document chunks`);
    } catch (error) {
      console.error('❌ Error building index:', error);
      process.exit(1);
    }
  }

  async cloneExpoDocs() {
    const { execSync } = require('child_process');
    
    try {
      // Clone Expo repository
      execSync('git clone --depth 1 https://github.com/expo/expo.git temp-expo', {
        stdio: 'inherit'
      });

      // Copy docs to docs-source
      await fs.ensureDir(this.docsPath);
      await fs.copy('./temp-expo/docs', this.docsPath);

      // Clean up
      await fs.remove('./temp-expo');
      
      console.log('✅ Expo documentation cloned successfully');
    } catch (error) {
      console.error('❌ Error cloning Expo docs:', error);
      throw error;
    }
  }

  async processDocuments() {
    const documents = [];
    
    try {
      // Find all markdown files
      const markdownFiles = await this.findMarkdownFiles(this.docsPath);
      
      for (const filePath of markdownFiles) {
        try {
          const relativePath = path.relative(this.docsPath, filePath);
          const content = await fs.readFile(filePath, 'utf-8');
          
          // Parse frontmatter
          const { data: frontmatter, content: markdownContent } = matter(content);
          
          // Split into chunks if content is too long
          const chunks = this.splitIntoChunks(markdownContent, 1000);
          
          chunks.forEach((chunk, index) => {
            const chunkId = `${relativePath}_chunk_${index}`;
            
            documents.push({
              id: chunkId,
              content: chunk,
              metadata: {
                source: 'expo-repository',
                path: relativePath,
                type: 'markdown',
                title: frontmatter.title || path.basename(filePath, '.md'),
                url: `https://github.com/expo/expo/blob/main/docs/${relativePath}`
              }
            });
          });
        } catch (fileError) {
          console.warn(`⚠️  Skipping file ${filePath}:`, fileError.message);
        }
      }
      
      return documents;
    } catch (error) {
      console.error('❌ Error processing documents:', error);
      throw error;
    }
  }

  async findMarkdownFiles(dir) {
    const files = [];
    
    try {
      const entries = await fs.readdir(dir, { withFileTypes: true });
      
      for (const entry of entries) {
        const fullPath = path.join(dir, entry.name);
        
        if (entry.isDirectory()) {
          // Skip certain directories
          if (!['node_modules', '.git', 'build', 'dist'].includes(entry.name)) {
            const subFiles = await this.findMarkdownFiles(fullPath);
            files.push(...subFiles);
          }
        } else if (entry.isFile() && entry.name.endsWith('.md')) {
          files.push(fullPath);
        }
      }
      
      return files;
    } catch (error) {
      console.error(`❌ Error reading directory ${dir}:`, error);
      return [];
    }
  }

  splitIntoChunks(text, maxChunkSize) {
    const chunks = [];
    const paragraphs = text.split('\n\n');
    
    let currentChunk = '';
    
    for (const paragraph of paragraphs) {
      if (currentChunk.length + paragraph.length > maxChunkSize && currentChunk.length > 0) {
        chunks.push(currentChunk.trim());
        currentChunk = paragraph;
      } else {
        currentChunk += (currentChunk.length > 0 ? '\n\n' : '') + paragraph;
      }
    }
    
    if (currentChunk.trim().length > 0) {
      chunks.push(currentChunk.trim());
    }
    
    return chunks.filter(chunk => chunk.length > 50); // Filter out very short chunks
  }

  async generateEmbeddings(documents) {
    const chunksWithEmbeddings = [];
    
    for (let i = 0; i < documents.length; i++) {
      const doc = documents[i];
      
      try {
        console.log(`🔄 Processing ${i + 1}/${documents.length}: ${doc.metadata.title}`);
        
        const model = this.genAI.getGenerativeModel({ model: 'text-embedding-004' });
        const result = await model.embedContent(doc.content);
        
        if (!result.embedding || !result.embedding.values) {
          throw new Error('Invalid embedding response from Gemini');
        }

        chunksWithEmbeddings.push({
          ...doc,
          embedding: result.embedding.values
        });
        
        // Rate limiting
        if (i > 0 && i % 50 === 0) {
          console.log('⏳ Pausing to respect rate limits...');
          await new Promise(resolve => setTimeout(resolve, 2000));
        }
      } catch (error) {
        console.warn(`⚠️  Failed to generate embedding for ${doc.id}:`, error.message);
      }
    }
    
    return chunksWithEmbeddings;
  }

  async saveVectorStore(chunks) {
    try {
      await fs.ensureDir(path.dirname(this.outputPath));
      
      const vectorStore = {
        chunks,
        metadata: {
          createdAt: new Date().toISOString(),
          totalDocuments: chunks.length,
          version: '1.0.0'
        }
      };
      
      await fs.writeJSON(this.outputPath, vectorStore, { spaces: 2 });
      
      console.log(`✅ Vector store saved to ${this.outputPath}`);
    } catch (error) {
      console.error('❌ Error saving vector store:', error);
      throw error;
    }
  }
}

// Run the index builder
const builder = new ExpoDocsIndexBuilder();
builder.buildIndex();
