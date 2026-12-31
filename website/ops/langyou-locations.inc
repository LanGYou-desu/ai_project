# Include once in each main server block. Keep the exact audio location.
location ~* ^/api/(submissions|admin/works)/?$ {
    include /etc/nginx/snippets/langyou-api.inc;
    client_max_body_size 613m;
    proxy_request_buffering off;
}
location ~* ^/api/posts(/[^/]+)?/?$ {
    include /etc/nginx/snippets/langyou-api.inc;
    client_max_body_size 73m;
    proxy_request_buffering off;
}
location ^~ /api/transfers/ {
    include /etc/nginx/snippets/langyou-api.inc;
    client_max_body_size 4m;
}
location /api/ {
    include /etc/nginx/snippets/langyou-api.inc;
    client_max_body_size 192k;
}
