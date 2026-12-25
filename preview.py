# -*- coding: utf-8 -*-
"""本地预览：起一个只监听本机 127.0.0.1 的静态服务器，并自动打开浏览器。

为什么不能直接双击 index.html：file:// 协议下浏览器不允许 fetch 本地 data/news.json，
新闻详情会显示「没找到这条新闻」。用 http://127.0.0.1:8765/ 打开就没这个问题。

用法：双击「更新网站.bat」（会先 build.py 再跑本脚本），或者命令行 python preview.py。
关掉这个窗口 = 停止预览。
"""
import functools
import http.server
import os
import socketserver
import threading
import webbrowser

BASE = os.path.dirname(os.path.abspath(__file__))
PORT = 8765


class Handler(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        # 本地预览别缓存，改完刷新就能看到
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def log_message(self, fmt, *args):
        pass


class Server(socketserver.ThreadingTCPServer):
    allow_reuse_address = True
    daemon_threads = True


def main():
    url = "http://127.0.0.1:%d/index.html" % PORT
    try:
        srv = Server(("127.0.0.1", PORT), functools.partial(Handler, directory=BASE))
    except OSError:
        print("端口 %d 已经被占用（可能本地预览已经开着了），直接打开：%s" % (PORT, url))
        webbrowser.open(url)
        return
    print("本地预览：http://127.0.0.1:%d/" % PORT)
    print("（这个窗口不要关，关掉 = 停止预览；线上地址一直是 https://yukkof.com/ ）")
    threading.Timer(0.5, lambda: webbrowser.open(url)).start()
    try:
        srv.serve_forever()
    except KeyboardInterrupt:
        pass


if __name__ == "__main__":
    main()
