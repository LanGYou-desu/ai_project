# Shared by the main site's API locations. Only the local tunnel is trusted.
set_real_ip_from 127.0.0.1;
set_real_ip_from ::1;
real_ip_header CF-Connecting-IP;
proxy_pass http://127.0.0.1:3000;
proxy_http_version 1.1;
proxy_set_header Host $host;
proxy_set_header X-Real-IP $remote_addr;
proxy_set_header X-Forwarded-For $remote_addr;
proxy_set_header X-Forwarded-Proto $langyou_proto;
proxy_set_header CF-Connecting-IP "";
client_body_timeout 30s;
proxy_read_timeout 600s;
proxy_send_timeout 600s;
