# Sentient Agent v2

AI-powered chat interface built with vanilla JavaScript and modern CSS.

## Features

- Beautiful glassmorphism UI
- Mobile-responsive design
- Real-time AI chat interface
- Markdown rendering support
- Ukrainian and English interface

## Development

```bash
npm install
npm run dev
```

## Deployment

The application is a static site that can be deployed to multiple platforms:

### 🚀 Quick Deploy

**Vercel:**
```bash
npx vercel --prod
```

**Netlify:**
```bash
npx netlify deploy --prod --dir .
```

### 📋 Manual Deployment Options

1. **Vercel** - Connect your GitHub repo and deploy automatically
2. **Netlify** - Drag & drop the entire folder or connect via Git
3. **GitHub Pages** - Push to main branch (workflow configured)
4. **AWS S3** - Upload files to S3 bucket and enable static hosting
5. **Docker** - Use included Dockerfile for containerized deployment

### 🐳 Docker Deployment

```bash
# Build and run locally
docker build -t sentient-agent .
docker run -p 3000:80 sentient-agent

# Or use docker-compose
docker-compose up -d
```

### 🔧 Environment Setup

No additional environment variables needed - all configuration is in the code.

## Structure

- `index.html` - Main application page
- `styles.css` - All styling with glassmorphism effects
- `script.js` - Application logic and API integration
- `logo.svg` - Application logo
- `favicon.ico` - Site favicon

## API Configuration

The application connects to the ROMA API through:
- Endpoint: `https://api.izieroma.xyz/api/v1/executions`
- API Key configured in `script.js`
- Uses X-API-Key header for authentication

## Browser Support

- Modern browsers with ES6+ support
- CSS Grid and Flexbox
- Backdrop-filter support for glassmorphism effects
