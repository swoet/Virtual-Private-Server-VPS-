// Simple JWT-based authentication for WebSocket SSH
const crypto = require('crypto');

class AuthManager {
    constructor(secretKey = null) {
        this.secretKey = secretKey || crypto.randomBytes(32).toString('hex');
        this.sessions = new Map();
        this.rateLimiter = new Map();
    }

    // Rate limiting
    checkRateLimit(ip) {
        const now = Date.now();
        const windowMs = 15 * 60 * 1000; // 15 minutes
        const maxAttempts = 5;

        if (!this.rateLimiter.has(ip)) {
            this.rateLimiter.set(ip, { count: 1, resetTime: now + windowMs });
            return true;
        }

        const limit = this.rateLimiter.get(ip);
        if (now > limit.resetTime) {
            this.rateLimiter.set(ip, { count: 1, resetTime: now + windowMs });
            return true;
        }

        if (limit.count >= maxAttempts) {
            return false;
        }

        limit.count++;
        return true;
    }

    // Simple token generation
    generateToken(username) {
        const payload = {
            username,
            timestamp: Date.now(),
            sessionId: crypto.randomUUID()
        };
        
        const token = Buffer.from(JSON.stringify(payload)).toString('base64');
        this.sessions.set(token, payload);
        
        // Auto-expire sessions after 24 hours
        setTimeout(() => {
            this.sessions.delete(token);
        }, 24 * 60 * 60 * 1000);
        
        return token;
    }

    validateToken(token) {
        return this.sessions.has(token);
    }

    revokeToken(token) {
        this.sessions.delete(token);
    }
}

module.exports = AuthManager;
