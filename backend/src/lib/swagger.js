/**
 * Swagger API Documentation Setup
 * 
 * Setup Instructions:
 * 1. Install: npm install swagger-jsdoc swagger-ui-express
 * 2. Access docs at: http://localhost:5000/api-docs
 */

export function setupSwagger(app) {
  try {
    const swaggerJsDoc = require('swagger-jsdoc');
    const swaggerUi = require('swagger-ui-express');

    const swaggerOptions = {
      definition: {
        openapi: '3.0.0',
        info: {
          title: 'TALENT-IQ API',
          version: '1.0.0',
          description: 'Collaborative Coding Interview Platform API',
          contact: {
            name: 'API Support',
            email: 'support@talent-iq.com'
          },
        },
        servers: [
          {
            url: 'http://localhost:5000/api',
            description: 'Development server'
          },
          {
            url: 'https://your-backend.onrender.com/api',
            description: 'Production server'
          }
        ],
        components: {
          securitySchemes: {
            BearerAuth: {
              type: 'http',
              scheme: 'bearer',
              bearerFormat: 'JWT'
            }
          }
        },
        security: [{
          BearerAuth: []
        }]
      },
      apis: ['./src/routes/*.js', './src/models/*.js'],
    };

    const swaggerDocs = swaggerJsDoc(swaggerOptions);
    
    app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerDocs, {
      customCss: '.swagger-ui .topbar { display: none }',
      customSiteTitle: 'TALENT-IQ API Docs'
    }));

    console.log('✅ Swagger API documentation available at /api-docs');
  } catch (error) {
    console.warn('⚠️  Swagger not installed:', error.message);
    console.warn('   Install with: npm install swagger-jsdoc swagger-ui-express');
  }
}
