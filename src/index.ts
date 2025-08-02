import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from '@modelcontextprotocol/sdk/types.js';
import { GoogleGenerativeAI } from '@google/generative-ai';
import { config } from 'dotenv';
import { createLogger } from 'winston';
import { ExpoDocsService } from './services/ExpoDocsService.js';
import { GeminiService } from './services/GeminiService.js';
import { VectorStoreService } from './services/VectorStoreService.js';
import { logger } from './utils/logger.js';

// Load environment variables
config();

class ExpoGeminiMCPServer {
  private server: Server;
  private expoDocsService!: ExpoDocsService;
  private geminiService!: GeminiService;
  private vectorStoreService!: VectorStoreService;

  constructor() {
    this.server = new Server(
      {
        name: 'expo-gemini-mcp-server',
        version: '1.0.0',
      },
      {
        capabilities: {
          tools: {},
        },
      }
    );

    this.initializeServices();
    this.setupHandlers();
  }

  private async initializeServices() {
    try {
      // Initialize Gemini service
      this.geminiService = new GeminiService(process.env.GEMINI_API_KEY!);
      
      // Initialize vector store service with Gemini API key
      this.vectorStoreService = new VectorStoreService(process.env.GEMINI_API_KEY!);
      
      // Initialize Expo docs service
      this.expoDocsService = new ExpoDocsService(
        this.vectorStoreService,
        this.geminiService
      );

      logger.info('All services initialized successfully');
    } catch (error) {
      logger.error('Failed to initialize services:', error);
      throw error;
    }
  }

  private setupHandlers() {
    this.server.setRequestHandler(ListToolsRequestSchema, async () => {
      return {
        tools: [
          {
            name: 'search_expo_docs',
            description: 'Search through Expo documentation using semantic search with Gemini AI enhancement',
            inputSchema: {
              type: 'object',
              properties: {
                query: {
                  type: 'string',
                  description: 'The search query for Expo documentation',
                },
                maxResults: {
                  type: 'number',
                  description: 'Maximum number of results to return (default: 5)',
                  default: 5,
                },
                useGemini: {
                  type: 'boolean',
                  description: 'Whether to use Gemini AI for enhanced results (default: true)',
                  default: true,
                },
              },
              required: ['query'],
            },
          },
          {
            name: 'get_expo_examples',
            description: 'Get code examples for specific Expo components or APIs using Gemini AI',
            inputSchema: {
              type: 'object',
              properties: {
                component: {
                  type: 'string',
                  description: 'The Expo component or API name',
                },
                complexity: {
                  type: 'string',
                  enum: ['basic', 'intermediate', 'advanced'],
                  description: 'The complexity level of examples',
                  default: 'basic',
                },
              },
              required: ['component'],
            },
          },
          {
            name: 'explain_expo_concept',
            description: 'Get detailed explanations of Expo concepts using Gemini AI',
            inputSchema: {
              type: 'object',
              properties: {
                concept: {
                  type: 'string',
                  description: 'The Expo concept to explain',
                },
                audience: {
                  type: 'string',
                  enum: ['beginner', 'intermediate', 'expert'],
                  description: 'Target audience level',
                  default: 'intermediate',
                },
              },
              required: ['concept'],
            },
          },
        ],
      };
    });

    this.server.setRequestHandler(CallToolRequestSchema, async (request) => {
      const { name, arguments: args } = request.params;

      try {
        switch (name) {
          case 'search_expo_docs':
            return await this.handleSearchExpoDocs(args as any);
          
          case 'get_expo_examples':
            return await this.handleGetExpoExamples(args as any);
          
          case 'explain_expo_concept':
            return await this.handleExplainExpoConcept(args as any);
          
          default:
            throw new Error(`Unknown tool: ${name}`);
        }
      } catch (error) {
        logger.error(`Error handling tool ${name}:`, error);
        return {
          content: [
            {
              type: 'text',
              text: `Error: ${error instanceof Error ? error.message : 'Unknown error'}`,
            },
          ],
        };
      }
    });
  }

  private async handleSearchExpoDocs(args: {
    query: string;
    maxResults?: number;
    useGemini?: boolean;
  }) {
    const { query, maxResults = 5, useGemini = true } = args;
    
    logger.info(`Searching Expo docs for: "${query}"`);
    
    const results = await this.expoDocsService.searchDocs(
      query,
      maxResults,
      useGemini
    );

    return {
      content: [
        {
          type: 'text',
          text: JSON.stringify(results, null, 2),
        },
      ],
    };
  }

  private async handleGetExpoExamples(args: {
    component: string;
    complexity?: string;
  }) {
    const { component, complexity = 'basic' } = args;
    
    logger.info(`Getting examples for component: ${component} (${complexity})`);
    
    const examples = await this.expoDocsService.getComponentExamples(
      component,
      complexity as 'basic' | 'intermediate' | 'advanced'
    );

    return {
      content: [
        {
          type: 'text',
          text: JSON.stringify(examples, null, 2),
        },
      ],
    };
  }

  private async handleExplainExpoConcept(args: {
    concept: string;
    audience?: string;
  }) {
    const { concept, audience = 'intermediate' } = args;
    
    logger.info(`Explaining concept: ${concept} for ${audience} audience`);
    
    const explanation = await this.expoDocsService.explainConcept(
      concept,
      audience as 'beginner' | 'intermediate' | 'expert'
    );

    return {
      content: [
        {
          type: 'text',
          text: explanation,
        },
      ],
    };
  }

  async run() {
    const transport = new StdioServerTransport();
    await this.server.connect(transport);
    logger.info('Expo Gemini MCP Server running on stdio');
  }
}

// Start the server
const server = new ExpoGeminiMCPServer();
server.run().catch((error) => {
  logger.error('Failed to start server:', error);
  process.exit(1);
});
