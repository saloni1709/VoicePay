#!/bin/bash

# Initial setup script for Hostinger deployment
# Run this on the Hostinger server via SSH

set -e

echo "========================================="
echo "VoicePay Hostinger Setup Script"
echo "========================================="

# Create app directory
mkdir -p ~/public_html/voicepay
cd ~/public_html/voicepay

# Install Node.js globally (if not already installed)
echo "Checking Node.js installation..."
if ! command -v node &> /dev/null; then
    echo "Installing Node.js..."
    curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
    sudo apt-get install -y nodejs
else
    NODE_VERSION=$(node --version)
    echo "Node.js is already installed: $NODE_VERSION"
fi

# Install PM2 globally for process management
echo "Installing PM2..."
npm install -g pm2

# Create .env.production file
echo "Creating .env.production..."
cat > .env.production << 'EOF'
NODE_ENV=production
PORT=3000
VITE_API_BASE_URL=https://voicepayy.in
VITE_APP_URL=https://voicepayy.in
DATABASE_URL=mysql://voicepay_user:YOUR_PASSWORD@localhost:3306/voicepay_db
TWILIO_ACCOUNT_SID=your_twilio_sid
TWILIO_AUTH_TOKEN=your_twilio_token
TWILIO_PHONE_NUMBER=+1234567890
SESSION_SECRET=your-secure-random-secret-here
CORS_ORIGIN=https://voicepayy.in
LOG_LEVEL=info
EOF

echo "========================================="
echo "Setup Complete!"
echo "========================================="
echo ""
echo "Next steps:"
echo "1. Update .env.production with your credentials"
echo "2. Upload dist/, package.json, package-lock.json"
echo "3. Run: npm install --production"
echo "4. Start with: pm2 start dist/index.js --name voicepay"
echo "5. Configure web server proxy to localhost:3000"
echo ""
echo "Commands:"
echo "  pm2 logs voicepay        - View application logs"
echo "  pm2 restart voicepay     - Restart application"
echo "  pm2 stop voicepay        - Stop application"
echo "  pm2 delete voicepay      - Remove from PM2"
