FROM node:22-alpine AS build

WORKDIR /app
COPY package*.json ./
# The production image only contains the compiled static files, but the build
# itself needs devDependencies such as TypeScript and Vite.
RUN npm install --include=dev --legacy-peer-deps
COPY . .
RUN npm run build

FROM nginx:1.27-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
