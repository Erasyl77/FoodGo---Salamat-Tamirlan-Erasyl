FROM node:20-alpine
WORKDIR /app
COPY package.json .
RUN npm install
COPY . .
ARG NEXT_PUBLIC_API=http://localhost:8000
ENV NEXT_PUBLIC_API=$NEXT_PUBLIC_API
RUN npm run build
CMD ["npm","start"]
