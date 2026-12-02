FROM node:22-alpine
ENV NODE_ENV=production
WORKDIR /app
COPY --chown=node:node package.json package-lock.json ./
RUN chown node:node /app
USER node
RUN npm ci --omit=dev
COPY --chown=node:node server.js ./
COPY --chown=node:node public ./public
EXPOSE 3000
CMD ["node", "server.js"]
