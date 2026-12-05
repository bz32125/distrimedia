FROM node:22-alpine
# FFmpeg is installed inside the worker image (used from Milestone 4)
RUN apk add --no-cache ffmpeg
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev
COPY src ./src
CMD ["node", "src/index.js"]
