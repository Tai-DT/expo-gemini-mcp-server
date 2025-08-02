#!/bin/bash
# MCP Server wrapper để keep container alive trong stdio mode

# Keep stdin open để MCP server có thể nhận input
exec cat | docker run --rm --name expo-gemini-mcp-temp \
  --env-file .env \
  -v "$(pwd)/data:/app/data" \
  -v "$(pwd)/logs:/app/logs" \
  -i \
  expo-gemini-mcp-server:latest
