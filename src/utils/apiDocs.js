// API documentation generation utilities for the Noodles RPG game

const fs = require('fs');
const path = require('path');
const { logger } = require('./logger');

/**
 * API documentation generator
 */
class APIDocGenerator {
  constructor() {
    this.routes = [];
    this.schemas = [];
    this.examples = [];
    this.baseUrl = process.env.API_BASE_URL || 'http://localhost:3000';
    this.version = 'v1';
  }

  /**
   * Add route to documentation
   */
  addRoute(route) {
    this.routes.push(route);
  }

  /**
   * Add schema to documentation
   */
  addSchema(schema) {
    this.schemas.push(schema);
  }

  /**
   * Add example to documentation
   */
  addExample(example) {
    this.examples.push(example);
  }

  /**
   * Generate OpenAPI specification
   */
  generateOpenAPISpec() {
    const spec = {
      openapi: '3.0.0',
      info: {
        title: 'Noodles RPG API',
        description: 'A comprehensive API for the Noodles RPG blockchain-based game',
        version: this.version,
        contact: {
          name: 'Noodles RPG Team',
          email: 'support@noodles-rpg.com'
        },
        license: {
          name: 'MIT',
          url: 'https://opensource.org/licenses/MIT'
        }
      },
      servers: [
        {
          url: this.baseUrl,
          description: 'Development server'
        }
      ],
      paths: this.generatePaths(),
      components: {
        schemas: this.generateSchemas(),
        securitySchemes: {
          bearerAuth: {
            type: 'http',
            scheme: 'bearer',
            bearerFormat: 'JWT'
          }
        }
      },
      security: [
        {
          bearerAuth: []
        }
      ],
      tags: this.generateTags()
    };

    return spec;
  }

  /**
   * Generate paths section
   */
  generatePaths() {
    const paths = {};
    
    this.routes.forEach(route => {
      const path = route.path;
      const method = route.method.toLowerCase();
      
      if (!paths[path]) {
        paths[path] = {};
      }
      
      paths[path][method] = {
        summary: route.summary,
        description: route.description,
        tags: route.tags || [],
        parameters: route.parameters || [],
        requestBody: route.requestBody || undefined,
        responses: route.responses || {},
        security: route.security || []
      };
    });
    
    return paths;
  }

  /**
   * Generate schemas section
   */
  generateSchemas() {
    const schemas = {};
    
    this.schemas.forEach(schema => {
      schemas[schema.name] = schema.definition;
    });
    
    return schemas;
  }

  /**
   * Generate tags section
   */
  generateTags() {
    return [
      {
        name: 'Characters',
        description: 'Character management operations'
      },
      {
        name: 'NFTs',
        description: 'NFT asset management operations'
      },
      {
        name: 'Battles',
        description: 'Combat and battle operations'
      },
      {
        name: 'Tokens',
        description: 'Token economy operations'
      },
      {
        name: 'Social',
        description: 'Social features and guild operations'
      },
      {
        name: 'System',
        description: 'System and health check operations'
      }
    ];
  }

  /**
   * Generate Markdown documentation
   */
  generateMarkdown() {
    let markdown = `# Noodles RPG API Documentation\n\n`;
    markdown += `**Version:** ${this.version}\n`;
    markdown += `**Base URL:** ${this.baseUrl}\n\n`;
    
    // Table of contents
    markdown += `## Table of Contents\n\n`;
    markdown += `- [Authentication](#authentication)\n`;
    markdown += `- [Character API](#character-api)\n`;
    markdown += `- [NFT API](#nft-api)\n`;
    markdown += `- [Battle API](#battle-api)\n`;
    markdown += `- [Token API](#token-api)\n`;
    markdown += `- [Social API](#social-api)\n`;
    markdown += `- [Error Handling](#error-handling)\n`;
    markdown += `- [Rate Limiting](#rate-limiting)\n\n`;
    
    // Authentication section
    markdown += `## Authentication\n\n`;
    markdown += `The API uses JWT (JSON Web Token) for authentication. Include the token in the Authorization header:\n\n`;
    markdown += `\`\`\`\n`;
    markdown += `Authorization: Bearer <your-jwt-token>\n`;
    markdown += `\`\`\`\n\n`;
    
    // Group routes by tag
    const groupedRoutes = this.groupRoutesByTag();
    
    // Generate documentation for each group
    Object.keys(groupedRoutes).forEach(tag => {
      markdown += `## ${tag} API\n\n`;
      
      groupedRoutes[tag].forEach(route => {
        markdown += `### ${route.method.toUpperCase()} ${route.path}\n\n`;
        markdown += `${route.description}\n\n`;
        
        if (route.parameters && route.parameters.length > 0) {
          markdown += `**Parameters:**\n\n`;
          markdown += `| Name | Type | Required | Description |\n`;
          markdown += `|------|------|----------|-------------|\n`;
          
          route.parameters.forEach(param => {
            markdown += `| ${param.name} | ${param.schema?.type || 'string'} | ${param.required ? 'Yes' : 'No'} | ${param.description} |\n`;
          });
          
          markdown += `\n`;
        }
        
        if (route.requestBody) {
          markdown += `**Request Body:**\n\n`;
          markdown += `\`\`\`json\n`;
          markdown += `${JSON.stringify(route.requestBody.content['application/json'].example, null, 2)}\n`;
          markdown += `\`\`\`\n\n`;
        }
        
        if (route.responses) {
          markdown += `**Responses:**\n\n`;
          
          Object.keys(route.responses).forEach(statusCode => {
            const response = route.responses[statusCode];
            markdown += `- **${statusCode}**: ${response.description}\n`;
            
            if (response.content && response.content['application/json']) {
              markdown += `\`\`\`json\n`;
              markdown += `${JSON.stringify(response.content['application/json'].example, null, 2)}\n`;
              markdown += `\`\`\`\n\n`;
            }
          });
        }
        
        markdown += `---\n\n`;
      });
    });
    
    // Error handling section
    markdown += `## Error Handling\n\n`;
    markdown += `The API uses standard HTTP status codes and returns error responses in the following format:\n\n`;
    markdown += `\`\`\`json\n`;
    markdown += `{\n`;
    markdown += `  "success": false,\n`;
    markdown += `  "error": "Error message",\n`;
    markdown += `  "code": "ERROR_CODE",\n`;
    markdown += `  "details": {}\n`;
    markdown += `}\n`;
    markdown += `\`\`\`\n\n`;
    
    // Rate limiting section
    markdown += `## Rate Limiting\n\n`;
    markdown += `The API implements rate limiting to ensure fair usage:\n\n`;
    markdown += `- **General requests**: 100 requests per 15 minutes\n`;
    markdown += `- **Authentication**: 5 attempts per 15 minutes\n`;
    markdown += `- **Sensitive operations**: 10 requests per hour\n\n`;
    
    return markdown;
  }

  /**
   * Group routes by tag
   */
  groupRoutesByTag() {
    const grouped = {};
    
    this.routes.forEach(route => {
      const tag = route.tags?.[0] || 'General';
      if (!grouped[tag]) {
        grouped[tag] = [];
      }
      grouped[tag].push(route);
    });
    
    return grouped;
  }

  /**
   * Save documentation to file
   */
  saveToFile(filename, format = 'json') {
    try {
      let content;
      let extension;
      
      if (format === 'json') {
        content = JSON.stringify(this.generateOpenAPISpec(), null, 2);
        extension = 'json';
      } else if (format === 'yaml') {
        content = this.generateYAML();
        extension = 'yaml';
      } else if (format === 'markdown') {
        content = this.generateMarkdown();
        extension = 'md';
      } else {
        throw new Error(`Unsupported format: ${format}`);
      }
      
      const filepath = path.join(process.cwd(), 'docs', 'api', `${filename}.${extension}`);
      
      // Ensure directory exists
      const dir = path.dirname(filepath);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
      
      fs.writeFileSync(filepath, content);
      logger.info(`API documentation saved to ${filepath}`);
      
      return filepath;
    } catch (error) {
      logger.error('Failed to save API documentation', { error: error.message });
      throw error;
    }
  }

  /**
   * Generate YAML documentation
   */
  generateYAML() {
    // Simple YAML generation - in production, use a proper YAML library
    const spec = this.generateOpenAPISpec();
    return JSON.stringify(spec, null, 2);
  }
}

/**
 * Predefined API routes
 */
const predefinedRoutes = [
  // Character routes
  {
    method: 'POST',
    path: '/api/characters',
    summary: 'Create a new character',
    description: 'Create a new character for the authenticated player',
    tags: ['Characters'],
    requestBody: {
      content: {
        'application/json': {
          example: {
            name: 'Hero123',
            class: 'warrior',
            attributes: {
              strength: 10,
              dexterity: 8,
              intelligence: 6,
              vitality: 12,
              luck: 5
            }
          }
        }
      }
    },
    responses: {
      '201': {
        description: 'Character created successfully',
        content: {
          'application/json': {
            example: {
              success: true,
              data: {
                characterId: 'char_123456789',
                name: 'Hero123',
                class: 'warrior',
                level: 1,
                experience: 0
              }
            }
          }
        }
      }
    }
  },
  
  // NFT routes
  {
    method: 'POST',
    path: '/api/nfts/mint',
    summary: 'Mint a new NFT',
    description: 'Mint a new NFT asset for the authenticated player',
    tags: ['NFTs'],
    requestBody: {
      content: {
        'application/json': {
          example: {
            itemId: 'item_123',
            assetType: 'weapon',
            metadataURI: 'ipfs://QmHash...'
          }
        }
      }
    },
    responses: {
      '201': {
        description: 'NFT minted successfully',
        content: {
          'application/json': {
            example: {
              success: true,
              data: {
                nftId: 'nft_123456789',
                tokenId: 1,
                assetType: 'weapon',
                ownerId: 'player_123'
              }
            }
          }
        }
      }
    }
  },
  
  // Battle routes
  {
    method: 'POST',
    path: '/api/battles/start',
    summary: 'Start a new battle',
    description: 'Start a new battle instance',
    tags: ['Battles'],
    requestBody: {
      content: {
        'application/json': {
          example: {
            type: 'pvp',
            participants: ['char_123', 'char_456']
          }
        }
      }
    },
    responses: {
      '201': {
        description: 'Battle started successfully',
        content: {
          'application/json': {
            example: {
              success: true,
              data: {
                battleId: 'battle_123456789',
                type: 'pvp',
                status: 'active',
                participants: ['char_123', 'char_456']
              }
            }
          }
        }
      }
    }
  }
];

/**
 * Predefined schemas
 */
const predefinedSchemas = [
  {
    name: 'Character',
    definition: {
      type: 'object',
      properties: {
        characterId: { type: 'string' },
        playerId: { type: 'string' },
        name: { type: 'string' },
        class: { type: 'string', enum: ['warrior', 'mage', 'archer', 'rogue'] },
        level: { type: 'integer', minimum: 1, maximum: 100 },
        experience: { type: 'integer', minimum: 0 },
        attributes: {
          type: 'object',
          properties: {
            strength: { type: 'integer', minimum: 1, maximum: 100 },
            dexterity: { type: 'integer', minimum: 1, maximum: 100 },
            intelligence: { type: 'integer', minimum: 1, maximum: 100 },
            vitality: { type: 'integer', minimum: 1, maximum: 100 },
            luck: { type: 'integer', minimum: 1, maximum: 100 }
          }
        }
      }
    }
  },
  {
    name: 'NFT',
    definition: {
      type: 'object',
      properties: {
        nftId: { type: 'string' },
        itemId: { type: 'string' },
        ownerId: { type: 'string' },
        assetType: { type: 'string', enum: ['weapon', 'armor', 'accessory', 'pet', 'land'] },
        metadataURI: { type: 'string' },
        tokenId: { type: 'integer' },
        currentDurability: { type: 'integer', minimum: 0, maximum: 100 },
        maxDurability: { type: 'integer', minimum: 1, maximum: 100 },
        enhancementLevel: { type: 'integer', minimum: 0, maximum: 20 }
      }
    }
  }
];

/**
 * Create API documentation generator instance
 */
const apiDocGenerator = new APIDocGenerator();

// Add predefined routes and schemas
predefinedRoutes.forEach(route => apiDocGenerator.addRoute(route));
predefinedSchemas.forEach(schema => apiDocGenerator.addSchema(schema));

/**
 * API documentation utilities
 */
const apiDocUtils = {
  /**
   * Generate and save all documentation formats
   */
  generateAll: () => {
    try {
      // Generate JSON (OpenAPI)
      apiDocGenerator.saveToFile('openapi', 'json');
      
      // Generate Markdown
      apiDocGenerator.saveToFile('README', 'markdown');
      
      // Generate YAML
      apiDocGenerator.saveToFile('openapi', 'yaml');
      
      logger.info('All API documentation generated successfully');
    } catch (error) {
      logger.error('Failed to generate API documentation', { error: error.message });
      throw error;
    }
  },

  /**
   * Add route to documentation
   */
  addRoute: (route) => {
    apiDocGenerator.addRoute(route);
  },

  /**
   * Add schema to documentation
   */
  addSchema: (schema) => {
    apiDocGenerator.addSchema(schema);
  },

  /**
   * Get OpenAPI specification
   */
  getOpenAPISpec: () => {
    return apiDocGenerator.generateOpenAPISpec();
  },

  /**
   * Get Markdown documentation
   */
  getMarkdown: () => {
    return apiDocGenerator.generateMarkdown();
  }
};

module.exports = {
  APIDocGenerator,
  apiDocGenerator,
  apiDocUtils,
  predefinedRoutes,
  predefinedSchemas
};
