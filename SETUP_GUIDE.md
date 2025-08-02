# 🚀 Hướng dẫn Setup và Sử dụng Expo Gemini MCP Server

## 📋 Tóm tắt

Bạn đã thành công tạo ra một **MCP (Model Context Protocol) Server** hoàn chỉnh cho Expo với tích hợp Gemini AI! Server này cung cấp 3 công cụ chính:

1. **search_expo_docs** - Tìm kiếm tài liệu Expo với AI enhancement
2. **get_expo_examples** - Tạo code examples cho components/APIs
3. **explain_expo_concept** - Giải thích chi tiết các khái niệm Expo

## 🛠 Setup chi tiết

### Bước 1: Cài đặt API Keys

Để sử dụng đầy đủ tính năng, bạn cần có API keys:

```bash
# Mở file .env
nano .env

# Thêm các keys:
OPENAI_API_KEY=sk-your-openai-key-here
GEMINI_API_KEY=your-gemini-key-here
```

**Lấy OpenAI API Key:**
1. Đăng ký tại https://platform.openai.com
2. Tạo API key trong dashboard
3. Cần credits để sử dụng embedding API

**Lấy Gemini API Key:**
1. Truy cập https://makersuite.google.com/app/apikey
2. Tạo API key miễn phí
3. Google Gemini có free tier rộng rãi

### Bước 2: Build Documentation Index

```bash
# Với sample data (test nhanh):
npm run create-sample-data

# Hoặc với tài liệu Expo đầy đủ (cần OpenAI API key):
npm run build-index
```

### Bước 3: Khởi chạy Server

```bash
# Production mode:
npm start

# Development mode (auto-reload):
npm run dev
```

## 🎯 Cách sử dụng với AI Assistants

### Claude Desktop

1. Mở file cấu hình Claude: `~/Library/Application Support/Claude/claude_desktop_config.json`

2. Thêm server configuration:

```json
{
  "mcpServers": {
    "expo-gemini-docs": {
      "command": "node",
      "args": ["/path/to/expo-gemini-mcp-server/dist/index.js"],
      "env": {
        "OPENAI_API_KEY": "your-openai-key",
        "GEMINI_API_KEY": "your-gemini-key"
      }
    }
  }
}
```

3. Restart Claude Desktop

4. Test trong Claude:
```
Hãy tìm kiếm cách sử dụng Image component trong Expo
```

### VS Code với MCP Extension

1. Cài đặt MCP extension
2. Configure server endpoint
3. Sử dụng tools trong VS Code

## 🔧 Các Tool có sẵn

### 1. Search Expo Docs

```javascript
// Tìm kiếm cơ bản
{
  "query": "How to use Camera in Expo",
  "maxResults": 5,
  "useGemini": true
}

// Kết quả sẽ bao gồm:
// - Semantic search results
// - AI-enhanced summaries
// - Related topics
// - Relevance scores
```

### 2. Get Component Examples

```javascript
// Lấy ví dụ cho component
{
  "component": "Image",
  "complexity": "intermediate"
}

// Trả về:
// - Complete working examples
// - Use cases
// - Best practices
// - Common pitfalls
```

### 3. Explain Concepts

```javascript
// Giải thích concept
{
  "concept": "Expo Router",
  "audience": "beginner"
}

// Điều chỉnh theo audience:
// - beginner: Ngôn ngữ đơn giản + setup steps
// - intermediate: Practical usage
// - expert: Advanced details + edge cases
```

## 📊 Test và Debug

### Test Server

```bash
# Kiểm tra setup
npm test

# Test với sample data
npm run create-sample-data
node test-client.cjs
```

### Debug Issues

```bash
# Xem logs
tail -f logs/server.log

# Check TypeScript errors
npx tsc --noEmit

# Rebuild if needed
npm run build
```

### Common Issues

1. **"Missing API keys"**
   - Kiểm tra file `.env` có đúng định dạng
   - Đảm bảo không có spaces thừa

2. **"Vector store empty"**
   - Chạy `npm run create-sample-data` để test
   - Hoặc `npm run build-index` với OpenAI key

3. **"Module not found"**
   - Chạy `npm install` lại
   - Kiểm tra `npm run build` thành công

## 🚀 Advanced Usage

### Custom Expo Documentation

```bash
# Clone custom Expo docs
git clone your-custom-expo-docs docs-source
npm run build-index
```

### Extend với Custom Tools

1. Thêm tool trong `src/index.ts`
2. Implement handler logic
3. Update `mcp-config.json`
4. Rebuild: `npm run build`

### Performance Tuning

```bash
# Tăng Node.js memory cho large datasets
node --max-old-space-size=4096 scripts/build-index.cjs

# Optimize embedding batch size trong VectorStoreService
```

## 🎉 Success! 

Bạn đã có một MCP server hoàn chỉnh cho Expo! Server này có thể:

✅ Tìm kiếm semantic trong tài liệu Expo  
✅ Tạo code examples với Gemini AI  
✅ Giải thích concepts theo level  
✅ Integrate với Claude, VS Code, và các AI assistants khác  
✅ Scale với tài liệu Expo đầy đủ  

## 📚 Next Steps

1. **Setup API keys** để unlock full power
2. **Test với Claude Desktop** để trải nghiệm thực tế
3. **Build full index** với `npm run build-index`
4. **Customize tools** theo nhu cầu của bạn
5. **Share với team** để cùng sử dụng

Happy coding với Expo và AI! 🎯🤖
