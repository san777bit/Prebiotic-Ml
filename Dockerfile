# One image: Express API + built React client + Python simulation worker.
FROM node:24-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
COPY server/package.json server/
COPY client/package.json client/
RUN npm ci
COPY client client
COPY results/summary.json results/
RUN npm run build && npm prune --omit=dev

FROM python:3.11-slim
WORKDIR /app
ENV NODE_ENV=production PYTHON_PATH=/usr/local/bin/python3
COPY worker/requirements.txt worker/
RUN pip install --no-cache-dir -r worker/requirements.txt
COPY --from=build /usr/local/bin/node /usr/local/bin/node
COPY --from=build /app/node_modules node_modules
COPY --from=build /app/client/dist client/dist
COPY src src
COPY worker worker
COPY server server
RUN useradd --create-home app
USER app
# creates the tables on the first start only, then runs the API
CMD ["sh", "-c", "node server/db/setup.js --if-empty && exec node server/src/index.js"]
