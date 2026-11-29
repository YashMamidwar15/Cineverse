/**
 * Vercel Serverless Function Entry Point
 * Handles all /api/* requests via the shared Express application.
 */

const { createApp } = require("../backend/server");

const app = createApp();

module.exports = (req, res) => app(req, res);
