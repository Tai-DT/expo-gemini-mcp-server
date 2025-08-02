#!/bin/bash
# Docker setup script cho Expo Gemini MCP Server

set -e

echo "🐳 Setting up Docker for Expo Gemini MCP Server..."

# Kiểm tra Docker có được cài đặt không
if ! command -v docker &> /dev/null; then
    echo "❌ Docker chưa được cài đặt. Vui lòng cài đặt Docker trước."
    exit 1
fi

if ! command -v docker-compose &> /dev/null && ! command -v docker compose &> /dev/null; then
    echo "❌ Docker Compose chưa được cài đặt. Vui lòng cài đặt Docker Compose trước."
    exit 1
fi

# Kiểm tra file .env
if [ ! -f .env ]; then
    echo "⚠️  File .env không tồn tại. Tạo từ .env.example..."
    cp .env.example .env
    echo "📝 Vui lòng chỉnh sửa file .env và thêm GEMINI_API_KEY trước khi tiếp tục."
    echo "   Sau đó chạy lại script này."
    exit 1
fi

# Kiểm tra GEMINI_API_KEY
source .env
if [ -z "$GEMINI_API_KEY" ] || [ "$GEMINI_API_KEY" = "your_gemini_api_key_here" ]; then
    echo "❌ GEMINI_API_KEY chưa được cấu hình trong file .env"
    echo "   Vui lòng thêm API key hợp lệ và chạy lại script."
    exit 1
fi

echo "✅ Environment đã được cấu hình"

# Build image
echo "🔨 Building Docker image..."
docker build -t expo-gemini-mcp-server .

echo "✅ Docker image đã được build thành công!"

# Tạo sample data nếu chưa có
if [ ! -f ./data/vector_store.json ]; then
    echo "📊 Tạo sample data..."
    mkdir -p ./data
    npm run create-sample-data
fi

echo "🚀 Docker setup hoàn tất!"
echo ""
echo "Để chạy server:"
echo "  docker-compose up -d    # Chạy ở background"
echo "  docker-compose up       # Chạy và xem logs"
echo ""
echo "Để xem logs:"
echo "  docker-compose logs -f"
echo ""
echo "Để dừng server:"
echo "  docker-compose down"
echo ""
echo "Server sẽ chạy tại: http://localhost:3000"
