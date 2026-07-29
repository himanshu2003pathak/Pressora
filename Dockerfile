FROM node:18-bullseye

# Install ghostscript for PDF compression
RUN apt-get update && apt-get install -y ghostscript && rm -rf /var/lib/apt/lists/*

# Set working directory
WORKDIR /usr/src/app

# Copy package.json files
COPY package.json package-lock.json ./
COPY backend/package.json ./backend/
COPY database/package.json ./database/
COPY frontend/package.json ./frontend/

# Install dependencies
RUN npm ci

# Copy the rest of the application
COPY . .

# Generate Prisma Client
WORKDIR /usr/src/app/database
RUN npx prisma generate

# Expose backend port
WORKDIR /usr/src/app/backend
EXPOSE 8080

# Start backend server
CMD ["npm", "run", "start"]
