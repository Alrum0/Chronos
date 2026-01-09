FROM node:20

WORKDIR /app
COPY ./services/shared/package*.json ./shared/
RUN cd ./shared && npm install

WORKDIR /app/services/backend

COPY ./services/backend/package*.json ./

RUN npm install

COPY ./services/shared /app/shared
COPY ./services/backend .

EXPOSE ${PORT}
EXPOSE ${DEBUG_PORT}

CMD ["npm", "run", "dev"]
