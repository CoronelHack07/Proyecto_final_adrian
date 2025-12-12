FROM node:18-alpine
WORKDIR /app
COPY package*.json ./
RUN npm install
COPY . .
# Create data directory and ensure permissions
RUN mkdir -p data && chmod 777 data
EXPOSE 3000
CMD ["node", "app.js"]
