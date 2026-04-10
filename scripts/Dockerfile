FROM node:20-alpine

WORKDIR /app

COPY package.json ./
RUN npm install

COPY admin-setup.mjs .

CMD ["node", "admin-setup.mjs"]
