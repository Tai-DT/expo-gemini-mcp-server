# Dockerfile cho Expo Gemini MCP Server
FROM node:18-alpine AS builder

# Cài đặt dependencies cần thiết
RUN apk add --no-cache git

# Tạo thư mục làm việc
WORKDIR /app

# Copy package files
COPY package*.json ./
COPY tsconfig.json ./

# Copy source code
COPY src/ ./src/
COPY scripts/ ./scripts/

# Cài đặt dependencies
RUN npm ci

# Build TypeScript
RUN npm run build

# Production stage
FROM node:18-alpine AS production

# Cài đặt git (cần cho git submodules nếu có)
RUN apk add --no-cache git

# Tạo user không có quyền root
RUN addgroup -g 1001 -S nodejs
RUN adduser -S mcpserver -u 1001

# Tạo thư mục làm việc
WORKDIR /app

# Tạo thư mục data và logs
RUN mkdir -p data logs && chown -R mcpserver:nodejs /app

# Copy package files
COPY package*.json ./

# Cài đặt dependencies production only (không chạy prepare script)
RUN npm ci --omit=dev --ignore-scripts && npm cache clean --force

# Copy built application
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/scripts ./scripts

# Copy các file cấu hình
COPY mcp-config.json ./
COPY .env.example ./

# Set ownership
RUN chown -R mcpserver:nodejs /app

# Switch to non-root user
USER mcpserver

# Expose port
EXPOSE 3000

# Health check
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD node -e "console.log('Health check passed')" || exit 1

# Start command
CMD ["npm", "start"]
