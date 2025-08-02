# 🐳 Docker Setup cho Expo Gemini MCP Server

Hướng dẫn đóng gói và chạy Expo Gemini MCP Server với Docker và tích hợp với Claude Desktop.

## 🚀 Quick Start

### 1. Setup Docker
```bash
# Chạy script setup tự động
./docker-setup.sh

# Hoặc manual
cp .env.example .env
# Chỉnh sửa .env và thêm GEMINI_API_KEY
docker build -t expo-gemini-mcp-server .
```

### 2. Chạy Server với Docker Compose
```bash
# Chạy ở background
docker-compose up -d

# Chạy và xem logs
docker-compose up

# Xem logs
docker-compose logs -f
```

### 3. Tích hợp với Claude Desktop
```bash
# Chạy script tích hợp tự động
./mcp-integrate.sh

# Hoặc manual copy config
cp claude-desktop-config-docker.json ~/.config/claude-desktop/claude_desktop_config.json
```

## 📦 Docker Commands

```bash
# Build image
npm run docker:build

# Chạy container
npm run docker:run

# Dừng container  
npm run docker:stop

# Xem logs
npm run docker:logs

# Setup tự động
npm run docker:setup

# Tích hợp MCP
npm run mcp:integrate
```

## 🔧 Container Management

### Kiểm tra trạng thái
```bash
# Xem containers đang chạy
docker ps

# Xem logs
docker logs expo-gemini-mcp-server

# Exec vào container
docker exec -it expo-gemini-mcp-server sh

# Health check
docker exec expo-gemini-mcp-server node -e "console.log('Health OK')"
```

### Debug
```bash
# Test MCP server trong container
docker exec -i expo-gemini-mcp-server node dist/index.js

# Xem environment variables
docker exec expo-gemini-mcp-server env

# Kiểm tra files
docker exec expo-gemini-mcp-server ls -la /app/data/
```

## 📂 Volume Management

Container sử dụng volumes để persist data:

- `vector_data`: Lưu trữ vector database
- `server_logs`: Lưu trữ logs

```bash
# Xem volumes
docker volume ls

# Backup data
docker run --rm -v expo-gemini-mcp-server_vector_data:/data -v $(pwd):/backup alpine tar czf /backup/vector_data_backup.tar.gz -C /data .

# Restore data
docker run --rm -v expo-gemini-mcp-server_vector_data:/data -v $(pwd):/backup alpine tar xzf /backup/vector_data_backup.tar.gz -C /data
```

## 🔐 Environment Variables

Container cần các environment variables sau:

```bash
GEMINI_API_KEY=your_gemini_api_key_here  # Bắt buộc
NODE_ENV=production
PORT=3000
VECTOR_DB_PATH=/app/data/vector_store.json
INDEX_PATH=/app/data/search_index.json
LOG_LEVEL=info
LOG_FILE=/app/logs/server.log
```

## 🌐 Network

Container chạy trên port 3000 và được expose ra host:

- Container: `http://localhost:3000`
- Health check: Available
- MCP Protocol: STDIO mode

## 🔄 MCP Integration

### Claude Desktop Config

File config được tạo tại: `~/.config/claude-desktop/claude_desktop_config.json`

```json
{
  "mcpServers": {
    "expo-gemini-mcp": {
      "command": "docker",
      "args": [
        "exec",
        "-i", 
        "expo-gemini-mcp-server",
        "node",
        "dist/index.js"
      ],
      "env": {
        "NODE_ENV": "production"
      }
    }
  }
}
```

### Testing MCP Connection

1. Khởi động lại Claude Desktop
2. Kiểm tra MCP server có kết nối được không
3. Test với query: "Search for Expo Image component"

## 🐛 Troubleshooting

### Container không start
```bash
# Kiểm tra logs
docker logs expo-gemini-mcp-server

# Kiểm tra env
docker exec expo-gemini-mcp-server env | grep GEMINI

# Restart container
docker-compose restart
```

### MCP không kết nối được
```bash
# Test MCP server
docker exec -i expo-gemini-mcp-server node dist/index.js

# Kiểm tra Claude config
cat ~/.config/claude-desktop/claude_desktop_config.json

# Restart Claude Desktop
```

### Port conflict
```bash
# Thay đổi port trong docker-compose.yml
ports:
  - "3001:3000"  # Thay 3000 thành port khác
```

## 📊 Monitoring

### Health Checks
Container có built-in health check:
```bash
# Manual health check
docker exec expo-gemini-mcp-server node -e "console.log('Health check passed')"

# Docker health status
docker ps --format "table {{.Names}}\t{{.Status}}\t{{.Ports}}"
```

### Resource Usage
```bash
# CPU và Memory usage
docker stats expo-gemini-mcp-server

# Disk usage
docker exec expo-gemini-mcp-server df -h
```

## 🔧 Development

### Rebuild với thay đổi code
```bash
# Rebuild image
docker-compose build

# Restart với image mới
docker-compose up -d --force-recreate
```

### Mount source code (development)
Thêm vào docker-compose.yml:
```yaml
volumes:
  - ./src:/app/src:ro
  - ./dist:/app/dist
```
