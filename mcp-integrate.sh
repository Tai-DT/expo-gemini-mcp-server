#!/bin/bash
# MCP Integration script cho Docker

set -e

echo "🔧 Thiết lập tích hợp MCP với Docker..."

# Kiểm tra Docker container có chạy không
if ! docker ps | grep -q expo-gemini-mcp; then
    echo "❌ Docker container 'expo-gemini-mcp' không chạy."
    echo "   Vui lòng chạy: docker run --name expo-gemini-mcp --env-file .env -v \"$(pwd)/data:/app/data\" -v \"$(pwd)/logs:/app/logs\" -d expo-gemini-mcp-server:latest"
    exit 1
fi

echo "✅ Docker container đang chạy"

# Kiểm tra container có hoạt động đúng không
echo "🔍 Kiểm tra health của container..."
if docker exec expo-gemini-mcp node -e "console.log('Container is healthy')" > /dev/null 2>&1; then
    echo "✅ Container hoạt động bình thường"
else
    echo "❌ Container có vấn đề. Kiểm tra logs:"
    docker logs expo-gemini-mcp --tail 20
    exit 1
fi

# Tạo MCP config cho Claude Desktop
CLAUDE_CONFIG_DIR="$HOME/.config/claude-desktop"
CLAUDE_CONFIG_FILE="$CLAUDE_CONFIG_DIR/claude_desktop_config.json"

echo "📁 Tạo thư mục cấu hình Claude Desktop..."
mkdir -p "$CLAUDE_CONFIG_DIR"

# Backup config hiện tại nếu có
if [ -f "$CLAUDE_CONFIG_FILE" ]; then
    echo "💾 Backup cấu hình hiện tại..."
    cp "$CLAUDE_CONFIG_FILE" "$CLAUDE_CONFIG_FILE.backup.$(date +%Y%m%d_%H%M%S)"
fi

# Tạo hoặc cập nhật config
if [ -f "$CLAUDE_CONFIG_FILE" ]; then
    echo "🔄 Cập nhật cấu hình Claude Desktop hiện tại..."
    # Sử dụng jq để merge config nếu có
    if command -v jq &> /dev/null; then
        tmp_file=$(mktemp)
        jq --argjson new "$(cat claude-desktop-config-docker.json)" '. * $new' "$CLAUDE_CONFIG_FILE" > "$tmp_file"
        mv "$tmp_file" "$CLAUDE_CONFIG_FILE"
    else
        echo "⚠️  jq không có, sẽ ghi đè config. Backup đã được tạo."
        cp claude-desktop-config-docker.json "$CLAUDE_CONFIG_FILE"
    fi
else
    echo "📝 Tạo cấu hình Claude Desktop mới..."
    cp claude-desktop-config-docker.json "$CLAUDE_CONFIG_FILE"
fi

echo "✅ Cấu hình MCP đã được thiết lập!"
echo ""
echo "📋 Thông tin tích hợp:"
echo "   Container: expo-gemini-mcp-server"
echo "   Config file: $CLAUDE_CONFIG_FILE"
echo "   MCP Server: expo-gemini-mcp"
echo ""
echo "🎯 Các bước tiếp theo:"
echo "   1. Khởi động lại Claude Desktop"
echo "   2. Kiểm tra MCP server trong Claude"
echo "   3. Test với câu lệnh: 'Search Expo Image component'"
echo ""
echo "📊 Kiểm tra logs container:"
echo "   docker logs expo-gemini-mcp-server -f"
echo ""
echo "🔧 Debug MCP connection:"
echo "   docker exec expo-gemini-mcp-server node dist/index.js"
