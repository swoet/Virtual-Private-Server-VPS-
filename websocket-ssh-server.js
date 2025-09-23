#!/usr/bin/env node

const WebSocket = require('ws');
const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');
const AuthManager = require('./auth');

class WebSocketSSHServer {
    constructor(options = {}) {
        this.port = options.port || 8080;
        this.staticDir = options.staticDir || './public';
        this.authManager = new AuthManager();
        this.connections = new Map();
        this.logger = this.createLogger();
    }

    createLogger() {
        const logDir = './logs';
        if (!fs.existsSync(logDir)) {
            fs.mkdirSync(logDir);
        }
        
        const logFile = path.join(logDir, `websocket-ssh-${new Date().toISOString().split('T')[0]}.log`);
        
        return {
            info: (message) => this.log('INFO', message),
            warn: (message) => this.log('WARN', message),
            error: (message) => this.log('ERROR', message),
            logFile
        };
    }

    log(level, message) {
        const timestamp = new Date().toISOString();
        const logEntry = `[${timestamp}] ${level}: ${message}\n`;
        
        console.log(logEntry.trim());
        fs.appendFileSync(this.logger.logFile, logEntry);
    }

    start() {
        const wss = new WebSocket.Server({ 
            port: this.port,
            verifyClient: (info) => {
                const ip = info.req.connection.remoteAddress;
                if (!this.authManager.checkRateLimit(ip)) {
                    this.logger.warn(`Rate limit exceeded for IP: ${ip}`);
                    return false;
                }
                return true;
            }
        });

        this.logger.info(`WebSocket SSH Server starting on port ${this.port}`);

        wss.on('connection', (ws, req) => {
            const connectionId = this.generateConnectionId();
            const clientIP = req.connection.remoteAddress;
            
            this.logger.info(`New connection ${connectionId} from ${clientIP}`);
            
            const connection = {
                id: connectionId,
                ws,
                ip: clientIP,
                authenticated: false,
                sshProcess: null,
                lastActivity: Date.now()
            };

            this.connections.set(connectionId, connection);
            this.setupConnection(connection);
        });

        // Cleanup inactive connections
        setInterval(() => {
            this.cleanupConnections();
        }, 30000); // Every 30 seconds

        this.logger.info(`Server ready on ws://localhost:${this.port}`);
    }

    setupConnection(connection) {
        const { ws, id } = connection;

        ws.on('message', (data) => {
            try {
                const message = JSON.parse(data);
                this.handleMessage(connection, message);
            } catch (error) {
                // Treat as raw command if not JSON
                this.handleCommand(connection, data.toString());
            }
        });

        ws.on('close', () => {
            this.logger.info(`Connection ${id} closed`);
            this.cleanup(connection);
        });

        ws.on('error', (error) => {
            this.logger.error(`Connection ${id} error: ${error.message}`);
            this.cleanup(connection);
        });

        // Send initial message
        this.sendMessage(ws, {
            type: 'system',
            message: 'WebSocket SSH Server - Please authenticate first\n'
        });
    }

    handleMessage(connection, message) {
        connection.lastActivity = Date.now();

        switch (message.type) {
            case 'auth':
                this.handleAuth(connection, message);
                break;
            case 'command':
                if (connection.authenticated) {
                    this.handleCommand(connection, message.data);
                } else {
                    this.sendMessage(connection.ws, {
                        type: 'error',
                        message: 'Not authenticated\n'
                    });
                }
                break;
            case 'ping':
                this.sendMessage(connection.ws, { type: 'pong' });
                break;
            default:
                this.logger.warn(`Unknown message type: ${message.type}`);
        }
    }

    handleAuth(connection, message) {
        // Simple authentication - in production, use proper credentials
        if (message.username && message.password) {
            // Here you would validate against a proper user database
            if (message.username === 'admin' && message.password === 'secure123') {
                const token = this.authManager.generateToken(message.username);
                connection.authenticated = true;
                connection.username = message.username;
                
                this.logger.info(`User ${message.username} authenticated on connection ${connection.id}`);
                
                this.sendMessage(connection.ws, {
                    type: 'auth_success',
                    token,
                    message: 'Authentication successful\n'
                });
                
                this.startSSH(connection);
            } else {
                this.logger.warn(`Failed authentication attempt for ${message.username} from ${connection.ip}`);
                this.sendMessage(connection.ws, {
                    type: 'auth_failed',
                    message: 'Authentication failed\n'
                });
            }
        }
    }

    startSSH(connection) {
        try {
            const sshProcess = spawn('bash', [], {
                stdio: ['pipe', 'pipe', 'pipe'],
                env: { ...process.env, TERM: 'xterm-256color' }
            });

            connection.sshProcess = sshProcess;

            sshProcess.stdout.on('data', (data) => {
                this.sendMessage(connection.ws, {
                    type: 'output',
                    data: data.toString()
                });
            });

            sshProcess.stderr.on('data', (data) => {
                this.sendMessage(connection.ws, {
                    type: 'error',
                    data: data.toString()
                });
            });

            sshProcess.on('close', (code) => {
                this.logger.info(`SSH process closed with code ${code} for connection ${connection.id}`);
                this.sendMessage(connection.ws, {
                    type: 'system',
                    message: `\nSession ended (exit code: ${code})\n`
                });
            });

            this.sendMessage(connection.ws, {
                type: 'system',
                message: 'SSH session started\n'
            });

        } catch (error) {
            this.logger.error(`Failed to start SSH for connection ${connection.id}: ${error.message}`);
            this.sendMessage(connection.ws, {
                type: 'error',
                message: 'Failed to start SSH session\n'
            });
        }
    }

    handleCommand(connection, command) {
        if (connection.sshProcess && !connection.sshProcess.killed) {
            connection.sshProcess.stdin.write(command);
        }
    }

    sendMessage(ws, message) {
        if (ws.readyState === WebSocket.OPEN) {
            ws.send(JSON.stringify(message));
        }
    }

    cleanup(connection) {
        if (connection.sshProcess && !connection.sshProcess.killed) {
            connection.sshProcess.kill();
        }
        this.connections.delete(connection.id);
    }

    cleanupConnections() {
        const now = Date.now();
        const timeout = 30 * 60 * 1000; // 30 minutes

        for (const [id, connection] of this.connections) {
            if (now - connection.lastActivity > timeout) {
                this.logger.info(`Cleaning up inactive connection ${id}`);
                connection.ws.close();
                this.cleanup(connection);
            }
        }
    }

    generateConnectionId() {
        return Math.random().toString(36).substr(2, 9);
    }
}

// Start server if run directly
if (require.main === module) {
    const server = new WebSocketSSHServer({
        port: process.env.PORT || 8080,
        staticDir: process.env.STATIC_DIR || './public'
    });
    
    server.start();
}

module.exports = WebSocketSSHServer;
