#!/usr/bin/env node

const http = require('http');
const fs = require('fs');
const path = require('path');

class HealthChecker {
    constructor() {
        this.port = process.env.HEALTH_PORT || 3001;
        this.checkInterval = process.env.HEALTH_CHECK_INTERVAL || 30000;
        this.metrics = {
            uptime: process.uptime(),
            connections: 0,
            totalConnections: 0,
            errors: 0,
            lastCheck: new Date().toISOString()
        };
    }

    start() {
        // Create HTTP server for health checks
        const server = http.createServer((req, res) => {
            if (req.url === '/health') {
                this.handleHealthCheck(req, res);
            } else if (req.url === '/metrics') {
                this.handleMetrics(req, res);
            } else {
                res.writeHead(404);
                res.end('Not Found');
            }
        });

        server.listen(this.port, () => {
            console.log(`Health check server running on port ${this.port}`);
        });

        // Start periodic health checks
        setInterval(() => {
            this.performHealthCheck();
        }, this.checkInterval);
    }

    handleHealthCheck(req, res) {
        const health = {
            status: 'healthy',
            timestamp: new Date().toISOString(),
            uptime: process.uptime(),
            memory: process.memoryUsage(),
            version: process.version
        };

        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify(health, null, 2));
    }

    handleMetrics(req, res) {
        this.metrics.uptime = process.uptime();
        this.metrics.lastCheck = new Date().toISOString();

        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify(this.metrics, null, 2));
    }

    performHealthCheck() {
        // Check disk space
        try {
            const stats = fs.statSync('./logs');
            if (stats.isDirectory()) {
                // Log directory exists
            }
        } catch (error) {
            console.error('Health check failed:', error.message);
            this.metrics.errors++;
        }

        // Check memory usage
        const memUsage = process.memoryUsage();
        if (memUsage.heapUsed > 500 * 1024 * 1024) { // 500MB
            console.warn('High memory usage detected:', memUsage.heapUsed);
        }

        this.metrics.lastCheck = new Date().toISOString();
    }

    updateMetrics(type, value) {
        switch (type) {
            case 'connection':
                this.metrics.connections = value;
                break;
            case 'total_connections':
                this.metrics.totalConnections++;
                break;
            case 'error':
                this.metrics.errors++;
                break;
        }
    }
}

if (require.main === module) {
    const healthChecker = new HealthChecker();
    healthChecker.start();
}

module.exports = HealthChecker;
