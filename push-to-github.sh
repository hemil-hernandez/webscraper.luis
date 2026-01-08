#!/bin/bash
# Script to push changes to GitHub
# This will prompt for your GitHub username and password/token

cd "$(dirname "$0")"

echo "🚀 Pushing to GitHub..."
echo "Repository: https://github.com/hemil-hernandez/webscraper.luis.git"
echo ""
echo "You will be prompted for:"
echo "  - Username: Your GitHub username"
echo "  - Password: Your GitHub Personal Access Token (not your password if you have 2FA enabled)"
echo ""
echo "To create a Personal Access Token:"
echo "  1. Go to: https://github.com/settings/tokens"
echo "  2. Generate new token (classic)"
echo "  3. Select 'repo' scope"
echo "  4. Copy the token and use it as your password"
echo ""

git push -u origin main

if [ $? -eq 0 ]; then
    echo ""
    echo "✅ Successfully pushed to GitHub!"
    echo "View your repository at: https://github.com/hemil-hernandez/webscraper.luis"
else
    echo ""
    echo "❌ Push failed. Please check your credentials and try again."
fi
