#!/bin/bash
npm run build
rsync -avz dist/ tkk@192.168.10.152:/home/tkk/docker/HA_test/nginx/html/radioapp
