# WebSocket SSH Setup

This project provides a setup for running SSH over WebSockets using websocketd, with an optional secure Nginx proxy.

## Files

- `setup_websocket_ssh.sh`: Bash script to install websocketd, configure SSH, and set up basic firewall on Ubuntu.
- `index.html`: Simple HTML/JavaScript client for connecting to the WebSocket SSH terminal.
- `nginx_websocket_proxy.conf`: Nginx configuration for proxying secure WebSocket connections (wss) to unsecured WebSocket server on port 8080, with SSL via Let's Encrypt.

## Installation

### On Ubuntu VPS

1. Run the setup script:
   ```bash
   chmod +x setup_websocket_ssh.sh
   ./setup_websocket_ssh.sh
   ```

2. Start websocketd:
   ```bash
   websocketd --port 8080 --staticdir /usr/share/nginx/html ssh
   ```

### Nginx Proxy Setup

1. Install Nginx and Certbot:
   ```bash
   sudo apt install nginx certbot python3-certbot-nginx
   ```

2. Copy the nginx config to sites-available and enable:
   ```bash
   sudo cp nginx_websocket_proxy.conf /etc/nginx/sites-available/websocket_proxy
   sudo ln -s /etc/nginx/sites-available/websocket_proxy /etc/nginx/sites-enabled/
   sudo nginx -t
   sudo nginx -s reload
   ```

3. Obtain SSL certificate:
   ```bash
   sudo certbot --nginx -d yourdomain.com
   ```

## Usage

1. Open `index.html` in a web browser.
2. Update the `wsUrl` in the script to match your server (e.g., `wss://yourdomain.com` for secure connection).
3. Connect to access the SSH terminal via WebSocket.

## Troubleshooting

- Ensure websocketd is running and accessible on port 8080.
- For secure connections, use wss:// and ensure Nginx is proxying correctly.
- Check firewall settings to allow necessary ports.
- Verify SSL certificates are valid.

## Notes

- The setup assumes Ubuntu Linux.
- For production, use proper domain and SSL.
- The HTML client is basic; enhance as needed for security and features.
