#!/bin/bash

# VoicePay Deployment Script for Hostinger
# This script automates the deployment process

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

echo -e "${GREEN}========================================${NC}"
echo -e "${GREEN}VoicePay Hostinger Deployment Script${NC}"
echo -e "${GREEN}========================================${NC}"

# Configuration
read -p "Enter your Hostinger SSH username: " SSH_USER
read -p "Enter your Hostinger domain or IP: " SSH_HOST
read -p "Enter your deployment path (default: ~/public_html/voicepay): " DEPLOY_PATH
DEPLOY_PATH=${DEPLOY_PATH:-~/public_html/voicepay}

echo -e "\n${YELLOW}Configuration:${NC}"
echo "SSH User: $SSH_USER"
echo "SSH Host: $SSH_HOST"
echo "Deploy Path: $DEPLOY_PATH"

read -p "Continue with deployment? (y/n) " -n 1 -r
echo
if [[ ! $REPLY =~ ^[Yy]$ ]]; then
    echo "Deployment cancelled."
    exit 1
fi

# Step 1: Build
echo -e "\n${YELLOW}[1/4] Building application...${NC}"
npm run build
if [ $? -eq 0 ]; then
    echo -e "${GREEN}✓ Build successful${NC}"
else
    echo -e "${RED}✗ Build failed${NC}"
    exit 1
fi

# Step 2: Upload files
echo -e "\n${YELLOW}[2/4] Uploading files to server...${NC}"
scp -r dist/ package.json package-lock.json "$SSH_USER@$SSH_HOST:$DEPLOY_PATH/"
if [ $? -eq 0 ]; then
    echo -e "${GREEN}✓ Files uploaded successfully${NC}"
else
    echo -e "${RED}✗ File upload failed${NC}"
    exit 1
fi

# Step 3: Install dependencies
echo -e "\n${YELLOW}[3/4] Installing dependencies on server...${NC}"
ssh "$SSH_USER@$SSH_HOST" "cd $DEPLOY_PATH && npm install --production"
if [ $? -eq 0 ]; then
    echo -e "${GREEN}✓ Dependencies installed${NC}"
else
    echo -e "${RED}✗ Dependency installation failed${NC}"
    exit 1
fi

# Step 4: Restart application
echo -e "\n${YELLOW}[4/4] Restarting application...${NC}"
ssh "$SSH_USER@$SSH_HOST" "cd $DEPLOY_PATH && pm2 restart voicepay || pm2 start dist/index.js --name voicepay"
if [ $? -eq 0 ]; then
    echo -e "${GREEN}✓ Application restarted${NC}"
else
    echo -e "${YELLOW}! Could not restart with PM2, check manual restart${NC}"
fi

echo -e "\n${GREEN}========================================${NC}"
echo -e "${GREEN}Deployment Complete!${NC}"
echo -e "${GREEN}========================================${NC}"
echo "Application is now live at: https://voicepayy.in"
echo ""
echo "Next steps:"
echo "1. Visit https://voicepayy.in to verify deployment"
echo "2. Check application logs: pm2 logs voicepay"
echo "3. Monitor performance via Hostinger dashboard"
