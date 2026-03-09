// server/index.js — Wealthwise AI V4 Express API Server
import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import rateLimit from 'express-rate-limit';
import { handleLookup } from './routes/lookup.js';
import { handleChat } from './routes/chat.js';
import { handleToolCall } from './routes/tools.js';

const app = express();
const PORT = process.env.PORT || 3001;

// Support configurable CORS origin for staging / production deployments.
// In development, accept any localhost port so Vite port-bumping (5173→5174+)
// never silently kills API calls.
const ALLOWED_ORIGINS = process.env.ALLOWED_ORIGIN
    ? process.env.ALLOWED_ORIGIN.split(',').map(s => s.trim())
    : null; // null = use the function form below

app.use(cors({
    origin: (origin, cb) => {
        // Allow requests with no origin (curl, Postman, server-to-server)
        if (!origin) return cb(null, true);
        // If an explicit list is configured, enforce it
        if (ALLOWED_ORIGINS) {
            return cb(null, ALLOWED_ORIGINS.includes(origin) ? origin : false);
        }
        // Dev default: allow any localhost / 127.0.0.1 on any port
        const isLocal = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin);
        cb(null, isLocal ? origin : false);
    },
    credentials: true,
}));
app.use(express.json());

// Health check
app.get('/api/health', (_req, res) => {
    const hasGemini = !!process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'your_api_key_here';
    res.json({ status: 'ok', gemini: hasGemini, timestamp: new Date().toISOString() });
});

// Rate limiter: 30 requests per minute per IP on the AI endpoint
const chatLimiter = rateLimit({
    windowMs: 60_000,
    max: 30,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'Too many requests — please wait a moment before asking again.' },
});

// Main data lookup endpoint
app.get('/api/lookup', handleLookup);

// Direct MCP tool call endpoint (no AI inference — raw data only)
app.get('/api/tools/:toolName', handleToolCall);

// Gemini AI chat endpoint (rate limited)
app.post('/api/chat', chatLimiter, handleChat);

app.listen(PORT, () => {
    const hasKey = !!process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'your_api_key_here';
    console.log(`\n🚀 Wealthwise API server running on http://localhost:${PORT}`);
    console.log(`   GET  /api/lookup?career=software+engineer&city=jersey+city+nj`);
    console.log(`   POST /api/chat`);
    console.log(`   🤖 Gemini AI: ${hasKey ? '✅ Enabled' : '❌ No API key — using template messages'}\n`);
});
