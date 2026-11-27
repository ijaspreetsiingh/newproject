/**
 * Netlify Function entry point for the Express backend
 * This wraps the Express app to work with Netlify Functions
 */

const serverless = require('serverless-http');
const path = require('path');

// Path to the built backend netlify entry point
const backendEntryPath = path.join(__dirname, '..', '..', 'backend', 'dist', 'netlify-entry.js');

let handler;

async function loadHandler() {
  if (!handler) {
    try {
      // Import the built backend
      const backendModule = require(backendEntryPath);
      const app = backendModule.default || backendModule;
      
      // Wrap with serverless-http
      handler = serverless(app, {
        binary: false,
        request: (event, context) => {
          // Add Netlify-specific context
          return event;
        },
        response: (response) => {
          return response;
        }
      });
    } catch (error) {
      console.error('Failed to load backend:', error);
      throw error;
    }
  }
  return handler;
}

exports.handler = async (event, context) => {
  try {
    const serverlessHandler = await loadHandler();
    return await serverlessHandler(event, context);
  } catch (error) {
    console.error('Function error:', error);
    return {
      statusCode: 500,
      body: JSON.stringify({ 
        error: 'Internal Server Error', 
        message: error.message,
        stack: process.env.NODE_ENV === 'development' ? error.stack : undefined
      }),
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Requested-With',
        'Access-Control-Allow-Methods': 'GET, POST, PUT, PATCH, DELETE, OPTIONS'
      }
    };
  }
};