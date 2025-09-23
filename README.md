# 🔒 Secure WebSocket SSH Terminal

Enterprise-grade WebSocket SSH terminal with authentication, monitoring, and production-ready security features for Amazon EC2.

## ✨ Features

- **🔐 Authentication**: JWT-based authentication with rate limiting
- **🛡️ Security**: Rate limiting, DDoS protection, input validation
- **📊 Monitoring**: Health checks, metrics, and comprehensive logging
- **🔄 Reliability**: Auto-reconnection, connection management, error handling
- **💻 Modern UI**: xterm.js integration with professional interface
- **⚙️ Production Ready**: Systemd service, log rotation, environment configuration

## 📁 Files

- `websocket-ssh-server.js`: Main Node.js WebSocket SSH server with authentication
- `auth.js`: Authentication and rate limiting module
- `index.html`: Modern web-based terminal client with xterm.js
- `setup_websocket_ssh.sh`: Enhanced installation script for Amazon EC2
- `websocket-ssh.service`: Systemd service configuration
- `health-check.js`: Health monitoring and metrics collection
- `nginx_websocket_proxy.conf`: Nginx SSL proxy configuration
- `package.json`: Node.js dependencies and scripts
- `.env.example`: Environment configuration template

## Installation

### On Amazon EC2 (Amazon Linux 2)

1. Run the setup script:
   ```bash
   chmod +x setup_websocket_ssh.sh
   ./setup_websocket_ssh.sh
   ```

2. Configure the service:
   ```bash
   sudo nano /etc/websocket-ssh/config
   # Change default credentials and configure settings
   ```

3. Start the service:
   ```bash
   sudo systemctl start websocket-ssh
   sudo systemctl status websocket-ssh
   ```

### 🔧 Configuration

Edit `/etc/websocket-ssh/config` to customize:

```bash
# Security Configuration
ADMIN_USERNAME=your_username
ADMIN_PASSWORD=your_secure_password
JWT_SECRET=your-super-secret-jwt-key

# Server Configuration
PORT=8080
NODE_ENV=production

# Rate Limiting
RATE_LIMIT_MAX_ATTEMPTS=5
RATE_LIMIT_WINDOW_MS=900000
```

### 🌐 Nginx SSL Proxy Setup

1. Install Nginx and Certbot:
   ```bash
   sudo yum install -y nginx epel-release
   sudo yum install -y certbot python3-certbot-nginx
   ```

2. Configure Nginx proxy:
   ```bash
   sudo cp nginx_websocket_proxy.conf /etc/nginx/conf.d/websocket_proxy.conf
   sudo nginx -t
   sudo systemctl enable nginx
   sudo systemctl start nginx
   ```

3. Obtain SSL certificate:
   ```bash
   sudo certbot --nginx -d yourdomain.com
   ```

## 🚀 Usage

1. Access the web interface at `https://yourdomain.com` (or `http://your-ec2-ip:8080`)
2. Login with configured credentials
3. Use the full-featured terminal with:
   - Auto-reconnection on connection loss
   - Copy/paste support
   - Resizable terminal
   - Command history

## 📊 Monitoring

### Health Checks
```bash
# Check service status
curl http://localhost:3001/health

# View metrics
curl http://localhost:3001/metrics

# View logs
sudo journalctl -u websocket-ssh -f
```

### Service Management
```bash
# Start/stop/restart
sudo systemctl start websocket-ssh
sudo systemctl stop websocket-ssh
sudo systemctl restart websocket-ssh

# View status and logs
sudo systemctl status websocket-ssh
sudo journalctl -u websocket-ssh --since "1 hour ago"
```

## 🔧 Troubleshooting

### Common Issues

1. **Authentication Failed**
   - Check credentials in `/etc/websocket-ssh/config`
   - Verify service is running: `sudo systemctl status websocket-ssh`

2. **Connection Refused**
   - Check firewall: `sudo firewall-cmd --list-all`
   - Verify port 8080 is open in EC2 Security Groups

3. **SSL Certificate Issues**
   - Renew certificates: `sudo certbot renew`
   - Check Nginx configuration: `sudo nginx -t`

4. **High Memory Usage**
   - Monitor with: `curl http://localhost:3001/metrics`
   - Restart service: `sudo systemctl restart websocket-ssh`

### Log Locations
- Application logs: `/opt/websocket-ssh/logs/`
- System logs: `sudo journalctl -u websocket-ssh`
- Nginx logs: `/var/log/nginx/`

## EC2 Security Group Configuration

Before running the setup, ensure your EC2 Security Group allows the following inbound rules:
- **SSH (Port 22)**: For initial server access
- **HTTP (Port 80)**: For Let's Encrypt certificate validation
- **HTTPS (Port 443)**: For secure WebSocket connections (wss://)
- **Custom TCP (Port 8080)**: For direct WebSocket access (if not using Nginx proxy)

## Notes

- The setup assumes Amazon EC2 with Amazon Linux 2.
- For production, use proper domain and SSL certificates.
- Configure EC2 Security Groups appropriately for your use case.
- Consider using an Elastic IP for consistent access.
- The HTML client is basic; enhance as needed for security and features.
- For better security, always use the Nginx proxy with SSL in production.
