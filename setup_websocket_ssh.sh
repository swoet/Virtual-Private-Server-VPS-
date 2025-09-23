#!/bin/bash

# Enhanced script to install Node.js WebSocket SSH server on Amazon EC2 (Amazon Linux 2)
# Includes security hardening, monitoring, and production-ready configuration

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Logging function
log() {
    echo -e "${BLUE}[$(date +'%Y-%m-%d %H:%M:%S')]${NC} $1"
}

log_success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1"
}

log_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

log_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# Check if running as root
if [[ $EUID -eq 0 ]]; then
   log_error "This script should not be run as root for security reasons"
   exit 1
fi

# Update package list
log "Updating package list..."
sudo yum update -y

# Install dependencies
log "Installing dependencies..."
sudo yum install -y curl wget firewalld git

# Install Node.js
log "Installing Node.js..."
curl -fsSL https://rpm.nodesource.com/setup_18.x | sudo bash -
sudo yum install -y nodejs

# Verify Node.js installation
node --version
npm --version

# Create application directory
log "Setting up application directory..."
sudo mkdir -p /opt/websocket-ssh
sudo mkdir -p /opt/websocket-ssh/logs
sudo mkdir -p /etc/websocket-ssh

# Create webssh user
log "Creating webssh user..."
sudo useradd -r -s /bin/false -d /opt/websocket-ssh webssh || log_warning "User webssh already exists"

# Copy application files
log "Copying application files..."
sudo cp websocket-ssh-server.js /opt/websocket-ssh/
sudo cp auth.js /opt/websocket-ssh/
sudo cp package.json /opt/websocket-ssh/
sudo cp .env.example /opt/websocket-ssh/

# Install Node.js dependencies
log "Installing Node.js dependencies..."
cd /opt/websocket-ssh
sudo npm install --production

# Set up environment configuration
log "Setting up environment configuration..."
sudo cp .env.example /etc/websocket-ssh/config
sudo chown webssh:webssh /etc/websocket-ssh/config
sudo chmod 600 /etc/websocket-ssh/config

# Set proper permissions
log "Setting permissions..."
sudo chown -R webssh:webssh /opt/websocket-ssh
sudo chmod +x /opt/websocket-ssh/websocket-ssh-server.js

# Configure SSH (ensure SSH service is running and configured for websockets)
echo "Configuring SSH..."
sudo systemctl enable sshd
sudo systemctl start sshd

# Note: For websocketd to proxy SSH, you may need to run: websocketd --port 8080 --staticdir /var/www/html ssh
# This allows web-based SSH access via websockets on port 8080

# Set up basic firewall with firewalld (Amazon Linux 2 default)
echo "Setting up firewall..."
sudo systemctl enable firewalld
sudo systemctl start firewalld
sudo firewall-cmd --permanent --add-service=ssh
sudo firewall-cmd --permanent --add-port=8080/tcp  # Allow websocket port
sudo firewall-cmd --reload

# Display firewall status
sudo firewall-cmd --list-all

# Install systemd service
log "Installing systemd service..."
sudo cp websocket-ssh.service /etc/systemd/system/
sudo systemctl daemon-reload
sudo systemctl enable websocket-ssh

# Set up log rotation
log "Setting up log rotation..."
sudo tee /etc/logrotate.d/websocket-ssh > /dev/null <<EOF
/opt/websocket-ssh/logs/*.log {
    daily
    missingok
    rotate 30
    compress
    delaycompress
    notifempty
    copytruncate
    su webssh webssh
}
EOF

# Create startup script
log "Creating startup script..."
sudo tee /usr/local/bin/websocket-ssh-start > /dev/null <<'EOF'
#!/bin/bash
# Start WebSocket SSH Server
sudo systemctl start websocket-ssh
sudo systemctl status websocket-ssh
EOF

sudo chmod +x /usr/local/bin/websocket-ssh-start

log_success "Setup complete!"
log "Configuration file: /etc/websocket-ssh/config"
log "Service management:"
log "  Start: sudo systemctl start websocket-ssh"
log "  Stop: sudo systemctl stop websocket-ssh"
log "  Status: sudo systemctl status websocket-ssh"
log "  Logs: sudo journalctl -u websocket-ssh -f"
log ""
log_warning "IMPORTANT: Edit /etc/websocket-ssh/config before starting the service!"
log_warning "Change default credentials and configure SSL certificates."
log ""
log "To start the service now: sudo systemctl start websocket-ssh"