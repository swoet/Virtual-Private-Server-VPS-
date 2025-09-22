#!/bin/bash

# Script to install websocketd, configure SSH for websockets, and set up basic firewall on Ubuntu VPS

set -e

# Update package list
echo "Updating package list..."
sudo apt update

# Install dependencies
echo "Installing dependencies..."
sudo apt install -y curl wget ufw

# Install websocketd
echo "Installing websocketd..."
WEBSOCKETD_VERSION="0.4.1"
WEBSOCKETD_URL="https://github.com/joewalnes/websocketd/releases/download/v${WEBSOCKETD_VERSION}/websocketd-${WEBSOCKETD_VERSION}-linux_amd64.tar.gz"
wget -q $WEBSOCKETD_URL
tar -xzf websocketd-${WEBSOCKETD_VERSION}-linux_amd64.tar.gz
sudo mv websocketd /usr/local/bin/
rm websocketd-${WEBSOCKETD_VERSION}-linux_amd64.tar.gz

# Verify websocketd installation
websocketd --version

# Configure SSH (ensure SSH service is running and configured for websockets)
echo "Configuring SSH..."
sudo systemctl enable ssh
sudo systemctl start ssh

# Note: For websocketd to proxy SSH, you may need to run: websocketd --port 8080 --staticdir /var/www/html ssh
# This allows web-based SSH access via websockets on port 8080

# Set up basic firewall with ufw
echo "Setting up firewall..."
sudo ufw --force enable
sudo ufw allow ssh
sudo ufw allow 8080/tcp  # Allow websocket port (adjust if using different port)

# Display firewall status
sudo ufw status

echo "Setup complete. Websocketd installed, SSH configured, firewall enabled."
echo "To start websocket SSH proxy: websocketd --port 8080 --staticdir /var/www/html ssh"
echo "Access via websocket on port 8080."