import { GoogleGenerativeAI } from '@google/generative-ai';
import fs from 'fs-extra';
import * as path from 'path';
import { GeminiService } from './GeminiService.js';
import { logger } from '../utils/logger.js';

export interface DocumentChunk {
  id: string;
  content: string;
  metadata: {
    source: string;
    path: string;
    type: string;
    title?: string;
    url?: string;
  };
  embedding?: number[];
}

export interface SearchResult {
  chunk: DocumentChunk;
  score: number;
}

export class VectorStoreService {
  private genAI: GoogleGenerativeAI;
  private vectorStore: DocumentChunk[] = [];
  private vectorStorePath: string;

  constructor(geminiApiKey: string) {
    if (!geminiApiKey) {
      throw new Error('Gemini API key is required for embeddings');
    }

    this.genAI = new GoogleGenerativeAI(geminiApiKey);
    this.vectorStorePath = process.env.VECTOR_DB_PATH || './data/vector_store.json';
    this.loadVectorStore();
  }

  private async loadVectorStore() {
    try {
      if (await fs.pathExists(this.vectorStorePath)) {
        const data = await fs.readJSON(this.vectorStorePath);
        this.vectorStore = data.chunks || [];
        logger.info(`Loaded ${this.vectorStore.length} documents from vector store`);
      } else {
        logger.info('Vector store not found, starting with empty store');
      }
    } catch (error) {
      logger.error('Error loading vector store:', error);
      this.vectorStore = [];
    }
  }

  private async saveVectorStore() {
    try {
      await fs.ensureDir(path.dirname(this.vectorStorePath));
      await fs.writeJSON(this.vectorStorePath, {
        chunks: this.vectorStore,
        lastUpdated: new Date().toISOString(),
      });
      logger.info('Vector store saved successfully');
    } catch (error) {
      logger.error('Error saving vector store:', error);
    }
  }

  async addDocuments(documents: Omit<DocumentChunk, 'embedding'>[]): Promise<void> {
    try {
      for (const doc of documents) {
        const embedding = await this.getEmbedding(doc.content);
        this.vectorStore.push({
          ...doc,
          embedding,
        });
      }
      
      await this.saveVectorStore();
      logger.info(`Added ${documents.length} documents to vector store`);
    } catch (error) {
      logger.error('Error adding documents to vector store:', error);
      throw error;
    }
  }

  async searchSimilar(query: string, maxResults: number = 5): Promise<SearchResult[]> {
    try {
      if (this.vectorStore.length === 0) {
        logger.warn('Vector store is empty');
        return [];
      }

      const queryEmbedding = await this.getEmbedding(query);
      
      const results = this.vectorStore
        .map((chunk) => ({
          chunk,
          score: this.cosineSimilarity(queryEmbedding, chunk.embedding || []),
        }))
        .sort((a, b) => b.score - a.score)
        .slice(0, maxResults);

      logger.info(`Found ${results.length} similar documents for query: "${query}"`);
      return results;
    } catch (error) {
      logger.error('Error searching vector store:', error);
      throw error;
    }
  }

  async searchByKeyword(query: string, maxResults: number = 5): Promise<SearchResult[]> {
    try {
      const lowercaseQuery = query.toLowerCase();
      const keywords = lowercaseQuery.split(/\s+/);
      
      const results = this.vectorStore
        .map((chunk) => {
          const content = chunk.content.toLowerCase();
          const title = chunk.metadata.title?.toLowerCase() || '';
          
          let score = 0;
          keywords.forEach((keyword) => {
            // Title matches get higher score
            if (title.includes(keyword)) {
              score += 3;
            }
            // Content matches
            const contentMatches = (content.match(new RegExp(keyword, 'g')) || []).length;
            score += contentMatches;
          });
          
          return { chunk, score };
        })
        .filter((result) => result.score > 0)
        .sort((a, b) => b.score - a.score)
        .slice(0, maxResults);

      logger.info(`Found ${results.length} keyword matches for query: "${query}"`);
      return results;
    } catch (error) {
      logger.error('Error performing keyword search:', error);
      throw error;
    }
  }

  async hybridSearch(query: string, maxResults: number = 5): Promise<SearchResult[]> {
    try {
      // Get both semantic and keyword results
      const [semanticResults, keywordResults] = await Promise.all([
        this.searchSimilar(query, maxResults * 2),
        this.searchByKeyword(query, maxResults * 2),
      ]);

      // Combine and deduplicate results
      const combinedResults = new Map<string, SearchResult>();

      // Add semantic results with weight
      semanticResults.forEach((result) => {
        combinedResults.set(result.chunk.id, {
          ...result,
          score: result.score * 0.7, // 70% weight for semantic
        });
      });

      // Add keyword results with weight, combining scores if already exists
      keywordResults.forEach((result) => {
        const existing = combinedResults.get(result.chunk.id);
        if (existing) {
          existing.score += result.score * 0.3; // 30% weight for keyword
        } else {
          combinedResults.set(result.chunk.id, {
            ...result,
            score: result.score * 0.3,
          });
        }
      });

      // Sort by combined score and return top results
      const finalResults = Array.from(combinedResults.values())
        .sort((a, b) => b.score - a.score)
        .slice(0, maxResults);

      logger.info(`Hybrid search returned ${finalResults.length} results for query: "${query}"`);
      return finalResults;
    } catch (error) {
      logger.error('Error performing hybrid search:', error);
      throw error;
    }
  }

  private async getEmbedding(text: string): Promise<number[]> {
    try {
      const model = this.genAI.getGenerativeModel({ model: 'text-embedding-004' });
      const result = await model.embedContent(text);
      
      if (!result.embedding || !result.embedding.values) {
        throw new Error('Invalid embedding response from Gemini');
      }

      return result.embedding.values;
    } catch (error) {
      logger.error('Error generating embedding with Gemini:', error);
      throw error;
    }
  }

  private cosineSimilarity(a: number[], b: number[]): number {
    if (a.length !== b.length) {
      return 0;
    }

    let dotProduct = 0;
    let normA = 0;
    let normB = 0;

    for (let i = 0; i < a.length; i++) {
      dotProduct += a[i] * b[i];
      normA += a[i] * a[i];
      normB += b[i] * b[i];
    }

    return dotProduct / (Math.sqrt(normA) * Math.sqrt(normB));
  }

  getStoreStats(): { totalDocuments: number; lastUpdated?: string } {
    return {
      totalDocuments: this.vectorStore.length,
      lastUpdated: this.vectorStore.length > 0 ? new Date().toISOString() : undefined,
    };
  }

  async clearStore(): Promise<void> {
    this.vectorStore = [];
    await this.saveVectorStore();
    logger.info('Vector store cleared');
  }
}
