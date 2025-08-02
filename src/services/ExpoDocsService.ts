import { VectorStoreService, SearchResult } from './VectorStoreService.js';
import { GeminiService } from './GeminiService.js';
import { logger } from '../utils/logger.js';
import fs from 'fs-extra';
import * as path from 'path';

export interface ExpoSearchResult {
  results: SearchResult[];
  enhancedResults?: any[];
  suggestions?: string[];
  totalFound: number;
  queryTime: number;
}

export interface ComponentExample {
  component: string;
  complexity: string;
  mainExample: {
    title: string;
    description: string;
    code: string;
    explanation: string;
  };
  useCases: Array<{
    title: string;
    description: string;
    code: string;
  }>;
  bestPractices: string[];
  commonPitfalls: string[];
  relatedComponents: string[];
}

export class ExpoDocsService {
  constructor(
    private vectorStoreService: VectorStoreService,
    private geminiService: GeminiService
  ) {}

  async searchDocs(
    query: string,
    maxResults: number = 5,
    useGemini: boolean = true
  ): Promise<ExpoSearchResult> {
    const startTime = Date.now();
    
    try {
      logger.info(`Searching docs for: "${query}" (Gemini: ${useGemini})`);

      // Perform hybrid search
      const searchResults = await this.vectorStoreService.hybridSearch(query, maxResults);
      
      let enhancedResults: any[] | undefined;
      let suggestions: string[] | undefined;

      if (useGemini && searchResults.length > 0) {
        try {
          // Enhance results with Gemini
          enhancedResults = await this.geminiService.enhanceSearchResults(
            query,
            searchResults.map(r => ({
              id: r.chunk.id,
              content: r.chunk.content,
              metadata: r.chunk.metadata,
              score: r.score
            }))
          );

          // Get search suggestions
          suggestions = await this.geminiService.improveSearchQuery(query);
        } catch (geminiError) {
          logger.warn('Gemini enhancement failed, continuing with basic results:', geminiError);
        }
      }

      const queryTime = Date.now() - startTime;

      return {
        results: searchResults,
        enhancedResults,
        suggestions,
        totalFound: searchResults.length,
        queryTime
      };
    } catch (error) {
      logger.error('Error searching docs:', error);
      throw error;
    }
  }

  async getComponentExamples(
    component: string,
    complexity: 'basic' | 'intermediate' | 'advanced' = 'basic'
  ): Promise<ComponentExample> {
    try {
      logger.info(`Getting examples for ${component} (${complexity})`);

      // First, search for existing documentation about the component
      const searchResults = await this.vectorStoreService.searchSimilar(
        `${component} component API usage example`,
        3
      );

      // Get context from search results
      const context = searchResults
        .map(r => r.chunk.content)
        .join('\n\n---\n\n')
        .substring(0, 4000); // Limit context size

      // Generate examples using Gemini
      const examples = await this.geminiService.generateCodeExamples(
        component,
        complexity,
        context
      );

      return examples;
    } catch (error) {
      logger.error(`Error getting examples for ${component}:`, error);
      throw error;
    }
  }

  async explainConcept(
    concept: string,
    audience: 'beginner' | 'intermediate' | 'expert' = 'intermediate'
  ): Promise<string> {
    try {
      logger.info(`Explaining concept: ${concept} for ${audience} audience`);

      // Search for related documentation
      const searchResults = await this.vectorStoreService.hybridSearch(
        concept,
        5
      );

      // Get context from search results
      const context = searchResults
        .map(r => r.chunk.content)
        .join('\n\n---\n\n')
        .substring(0, 6000); // Limit context size

      // Generate explanation using Gemini
      const explanation = await this.geminiService.explainConcept(
        concept,
        audience,
        context
      );

      return explanation;
    } catch (error) {
      logger.error(`Error explaining concept ${concept}:`, error);
      throw error;
    }
  }

  async getDocumentationSummary(documentId: string): Promise<string> {
    try {
      const document = this.findDocumentById(documentId);
      if (!document) {
        throw new Error(`Document with ID ${documentId} not found`);
      }

      return await this.geminiService.summarizeDocumentation(document.content);
    } catch (error) {
      logger.error(`Error getting summary for document ${documentId}:`, error);
      throw error;
    }
  }

  async suggestRelatedTopics(topic: string): Promise<string[]> {
    try {
      // Search for related documents
      const searchResults = await this.vectorStoreService.searchSimilar(topic, 10);
      
      // Extract unique topics from metadata
      const relatedTopics = new Set<string>();
      
      searchResults.forEach(result => {
        const title = result.chunk.metadata.title;
        if (title && title !== topic) {
          relatedTopics.add(title);
        }
      });

      return Array.from(relatedTopics).slice(0, 5);
    } catch (error) {
      logger.error(`Error getting related topics for ${topic}:`, error);
      return [];
    }
  }

  private findDocumentById(id: string): any {
    // This would typically search the vector store for the document
    // For now, we'll implement a simple version
    const stats = this.vectorStoreService.getStoreStats();
    logger.info(`Searching for document ${id} in store with ${stats.totalDocuments} documents`);
    return null; // Placeholder implementation
  }

  async getStoreStatus(): Promise<{
    totalDocuments: number;
    lastUpdated?: string;
    isIndexed: boolean;
  }> {
    const stats = this.vectorStoreService.getStoreStats();
    return {
      ...stats,
      isIndexed: stats.totalDocuments > 0,
    };
  }

  async searchByCategory(
    category: string,
    maxResults: number = 10
  ): Promise<SearchResult[]> {
    try {
      const categoryQueries = {
        'components': 'React Native component Expo UI',
        'api': 'API method function SDK',
        'guides': 'tutorial guide how to setup',
        'examples': 'example code snippet demo',
        'configuration': 'config configuration setup app.json',
        'development': 'development dev tools debugging',
        'deployment': 'build deploy publish EAS',
        'styling': 'style CSS stylesheet design UI'
      };

      const query = categoryQueries[category.toLowerCase() as keyof typeof categoryQueries] || category;
      return await this.vectorStoreService.hybridSearch(query, maxResults);
    } catch (error) {
      logger.error(`Error searching by category ${category}:`, error);
      throw error;
    }
  }
}
