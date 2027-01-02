# 个人网站

这是一个不依赖 Cursor 的个人网站。打开后可以直接阅读、看动画、保存留言。

## 本地运行

```bash
python3 server.py
```

浏览器打开 http://127.0.0.1:8080

留言保存在 `data/messages.sqlite`。

## 以后放到自己的域名

1. 注册个人域名和一台能运行 Python 的服务器。
2. 把 `site/` 目录上传到服务器。
3. 运行 `python3 server.py`，或用 systemd 保持运行。
4. 用 Nginx 把域名反代到 `127.0.0.1:8080`。

本站不使用 Cursor 登录，也不使用 Cursor 托管。

## 图片来源

- `buddha-gandhara.jpg`：Wikimedia Commons，公有领域
- `buddha-seated.jpg`：Wikimedia Commons，CC0
- `buddha-standing.jpg`：Wikimedia Commons，CC0
