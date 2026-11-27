const swaggerJsdoc = require('swagger-jsdoc');

const options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'BugMagnet API — QA Test Automation Sandbox',
      version: '1.0.0',
      description: `
A deliberately flawed REST API built for QA engineers to practice automated API testing, edge-case discovery, and security auditing.

## Authentication
Send a \`POST /login\` request with a valid \`username\` and \`password\` to receive a JWT.
*(Hint: The admin was sloppy and left a debug endpoint open somewhere. Find it to get the credentials!)*

Attach the token as \`Authorization: Bearer <token>\` to access admin endpoints.
      `,
      contact: {
        name: 'BugMagnet Team',
      },
    },
    servers: [
      {
        url: 'http://localhost:3000',
        description: 'Local development server',
      },
    ],
  },
  apis: ['./src/routes/*.js', './src/app.js'],
};

const swaggerSpec = swaggerJsdoc(options);

module.exports = { swaggerSpec };
