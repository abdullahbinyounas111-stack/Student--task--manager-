FROM mongo:7.0
# Scripts in this folder run once, when the data volume is empty
COPY init.js /docker-entrypoint-initdb.d/
EXPOSE 27017
