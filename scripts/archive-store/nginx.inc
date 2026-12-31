# nginx serves physical collections first, including the current release.
location ~ "^/downloads/LanGYou-Archive-[0-9]+-full-[0-9a-f]{12}\.zip$" {
    root /opt/langyou;
    try_files $uri @langyou_archive;
    add_header Cache-Control "public, max-age=604800";
    add_header X-Content-Type-Options nosniff always;
    add_header Referrer-Policy strict-origin-when-cross-origin always;
    add_header Strict-Transport-Security "max-age=31536000; includeSubDomains" always;
}
location @langyou_archive {
    proxy_pass http://unix:/run/langyou-archive.sock;
    proxy_http_version 1.1;
    proxy_set_header Connection "";
    proxy_pass_request_body off;
    proxy_set_header Content-Length "";
    proxy_buffering off;
    proxy_read_timeout 180s;
    add_header Cache-Control "public, max-age=604800";
    add_header X-Content-Type-Options nosniff always;
    add_header Referrer-Policy strict-origin-when-cross-origin always;
    add_header Strict-Transport-Security "max-age=31536000; includeSubDomains" always;
}
