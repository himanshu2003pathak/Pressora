FROM node:18-bullseye

# Install ghostscript for PDF compression
RUN apt-get update && apt-get install -y ghostscript && rm -rf /var/lib/apt/lists/*

# Set working directory
WORKDIR /usr/src/app

# Copy package files
COPY package.json package-lock.json ./
COPY backend/package.json ./backend/
COPY database/package.json ./database/
COPY frontend/package.json ./frontend/

# Install dependencies
RUN npm ci

# Copy the application
COPY . .

# Generate Prisma Client
WORKDIR /usr/src/app/database
RUN npx prisma generate

# ✅ ADD THIS LINE
RUN npm run build

# Build the backend
WORKDIR /usr/src/app/backend
RUN npm run build

# Expose backend port
EXPOSE 8080

# Start backend
CMD ["npm", "start"]