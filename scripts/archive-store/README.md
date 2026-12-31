# 作品存储与历史下载

公开地址保持为 `/downloads/<文件名>`。发布目录只增加新版本，作品包以完整 SHA-256 为内容身份。最新合集始终保留独立 ZIP，供 Nginx 直接下载。历史合集保留原 URL、字节、长度、修改时间和 ETag，支持断点续传。

| 目录 | 用途 | 管理者 |
| --- | --- | --- |
| `/opt/langyou/play` | 在线运行文件和审核通过的作品 | 发布流程、网站 |
| `/opt/langyou/downloads` | 最新合集、作品包、运行包、校验文件及用户下载 | Nginx 直接读取 |
| `/var/lib/langyou-archive/objects/前两位/完整哈希` | 只读作品包及 ZIP 其余字节 | 存储管理程序 |
| `/var/lib/langyou-archive/manifests` | 每个合集的有序分段、文件名、长度、时间及校验值 | 存储管理程序 |
| `/var/lib/langyou-archive/pending` | 切换时保留原文件，进程意外终止后可恢复 | 存储管理程序 |
| `/opt/langyou/data`、`data-backups` | 用户数据与备份 | 网站与独立备份任务 |

独立包的公开路径与存储对象通过硬链接共享磁盘空间。新版本使用新文件名，禁止原地写入已发布的包。存储管理程序只处理命名匹配且校验通过的版本化作品包与合集。运行包、投稿、审核文件和用户数据沿用原路径。

## 发布

1. 使用原打包流程，外层 ZIP 以 `ZIP_STORED` 保存各独立包。先发布独立包、最新完整合集和同名 `.sha256`，再切换作品目录。
2. 完成网站、GitHub 和下载验收后，原有 `release_cleanup.py --apply` 钩子会调用已安装的 `store.py migrate <最新合集文件名>`。本机保留最新合集及全部当前独立包。服务器只对旧版本执行切换。
3. 程序核对最新目录、作品包摘要和整包 SHA-256，再测试跨分段读取、长度、ETag 及完整 HTTP 响应。原 ZIP 移入 `pending` 后会再经 Nginx 下载一遍。校验失败时恢复原路径。若进程中断，下次执行管理命令会先恢复待处理原件。命令可重复运行。
4. 存储管理程序通过文件锁串行工作。对象长期保留，不能只按当前目录或日期清理。统计磁盘占用时使用同一条 `du -sB1 /opt/langyou/downloads /var/lib/langyou-archive`，避免重复计入硬链接。

## 安装与维护

在本目录执行 `go test ./...` 和 `python -B test_store.py`。使用与服务器架构匹配的 Go 工具链构建 `reader`，例如 Linux amd64 使用 `CGO_ENABLED=0 GOOS=linux GOARCH=amd64 go build -trimpath -ldflags="-s -w" -o reader .`。管理端需要 Linux、Python 3.11+、curl 和 systemd。下载目录和对象目录须位于同一文件系统。

- 将 `reader` 和 `store.py` 安装到 root 管理的 `/usr/local/lib/langyou-archive/`，权限分别为 0755 和 0644。将两个 systemd 单元安装到 `/etc/systemd/system/`，执行 `systemctl daemon-reload` 和 `systemctl enable --now langyou-archive.socket`。套接字限 Nginx 用户访问，读取服务没有公网监听端口。
- 先运行 `python3 store.py index <最新合集文件名>` 建立索引。将 `nginx.inc` 安装至 Nginx snippets 目录，在主站 HTTP 和 HTTPS 的 server 块中引入。保留原有下载目录映射，使用 `nginx -t` 验证后平滑重载。配置不应用于试玩域名。
- 执行 `python3 store.py migrate <最新合集文件名>`。发布后可用 `python3 store.py audit` 逐份复算并核对摘要。检查服务时查看 `systemctl status langyou-archive.socket langyou-archive.service`。
- 需要恢复独立 ZIP 时，预留对应空间并执行 `python3 store.py restore <历史合集文件名>`。恢复文件校验完成后才进入公开路径。若需停用读取服务，先恢复所有历史合集并验证，再撤销 Nginx 引用、平滑重载并停用套接字与服务。
- 备份需同时覆盖对象、清单、下载目录及校验文件，并保留硬链接关系。硬链接无法替代异地备份。
