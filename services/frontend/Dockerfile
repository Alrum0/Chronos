FROM node:20

WORKDIR /app
COPY ./services/shared/package*.json ./shared/
RUN cd ./shared && npm install

WORKDIR /app/services/frontend
COPY ./services/frontend/package*.json ./
RUN npm install

COPY ./services/shared /app/services/shared
COPY ./services/frontend /app/services/frontend

EXPOSE ${PORT}

CMD ["npm", "run", "dev"]
