#!/usr/bin/python3 -I
"""The web server: the page, the VNC connection, saved settings and file transfer.
Usage: server.py <web dir> <config dir> <listen host:port> <VNC port> [cert key]"""
import fcntl, hmac, json, multiprocessing, os, shutil, sys, tempfile, urllib.parse
from websockify.websocketproxy import ProxyRequestHandler, WebSocketProxy

SETTINGS_LIMIT = 64 * 1024


class Handler(ProxyRequestHandler):
    conf = files = ''

    # Everything under /api/ needs the desktop's password. Other web pages cannot send
    # this header, because browsers ask first and the answer here is no.
    def allowed(self):
        with open(self.conf + '/secret') as f:
            secret = f.read().strip()
        given = self.headers.get('X-Password', '')
        return bool(secret) and hmac.compare_digest(secret.encode(), given.encode('utf-8', 'replace'))

    def reply(self, code, data):
        body = json.dumps(data).encode()
        self.send_response(code)
        self.send_header('Content-Type', 'application/json')
        self.send_header('Content-Length', str(len(body)))
        self.send_header('Cache-Control', 'no-store')
        self.end_headers()
        self.wfile.write(body)

    def refuse(self, code):
        self.close_connection = True   # the request body has not been read
        self.reply(code, {})

    def length(self):
        try:
            return max(-1, int(self.headers.get('Content-Length', '')))
        except ValueError:
            return -1

    def do_GET(self):
        if not self.path.startswith('/api/'):
            return super().do_GET()
        if not self.allowed():
            return self.refuse(403)
        if self.path == '/api/settings':
            return self.reply(200, self.load())
        self.refuse(404)

    def do_PUT(self):
        if not self.allowed():
            return self.refuse(403)
        if self.path == '/api/settings':
            return self.save()
        if self.path.startswith('/api/files/'):
            return self.receive(urllib.parse.unquote(self.path[len('/api/files/'):]))
        self.refuse(404)

    # settings.json has one part for all devices and one for each kind of device
    def load(self):
        try:
            with open(self.conf + '/settings.json') as f:
                data = json.load(f)
            return data if isinstance(data, dict) else {}
        except (OSError, ValueError):
            return {}

    def save(self):
        size = self.length()
        if not 0 <= size <= SETTINGS_LIMIT:
            return self.refuse(413)
        try:
            changes = json.loads(self.rfile.read(size))
            assert isinstance(changes, dict) and all(isinstance(v, dict) for v in changes.values())
        except (ValueError, AssertionError):
            return self.reply(400, {})
        with open(self.conf + '/settings.lock', 'w') as lock:
            fcntl.flock(lock, fcntl.LOCK_EX)
            data = self.load()
            for part, values in changes.items():
                old = data.get(part)
                data[part] = {**(old if isinstance(old, dict) else {}), **values}
            new = self.conf + '/settings.json.new'
            with open(new, 'w') as f:
                json.dump(data, f, ensure_ascii=False, indent=2)
            os.replace(new, self.conf + '/settings.json')
        self.reply(200, {})

    # Files from the phone go to the downloads folder and never replace an existing one.
    def receive(self, name):
        name = ''.join(c for c in name.replace('\\', '/').split('/')[-1] if c.isprintable()).lstrip('.') or 'file'
        stem, ext = os.path.splitext(name)
        stem, ext = stem.encode()[:200].decode('utf-8', 'ignore'), ext.encode()[:30].decode('utf-8', 'ignore')
        size = self.length()
        if size < 0:
            return self.refuse(411)
        os.makedirs(self.files, exist_ok=True)
        if size > shutil.disk_usage(self.files).free - 200 * 1024 * 1024:
            return self.refuse(507)
        fd, part = tempfile.mkstemp(prefix='.upload-', dir=self.files)
        try:
            with os.fdopen(fd, 'wb') as f:
                left = size
                while left:
                    data = self.rfile.read(min(left, 1 << 18))
                    if not data:
                        raise ConnectionError('upload ended early')
                    f.write(data)
                    left -= len(data)
            os.chmod(part, 0o644)
            for n in range(1000):
                name = f'{stem} ({n}){ext}' if n else stem + ext
                try:
                    os.link(part, os.path.join(self.files, name))   # fails if the name is taken
                    break
                except FileExistsError:
                    continue
            else:
                return self.reply(409, {})
        finally:
            os.unlink(part)
        self.reply(200, {'name': name})


def main():
    web, Handler.conf, listen, vnc, *tls = sys.argv[1:]
    Handler.files = os.path.expanduser('~/Downloads')
    host, port = listen.rsplit(':', 1)
    options = dict(cert=tls[0], key=tls[1], ssl_only=True) if tls else {}
    os.umask(0o077)
    # websockify handles each connection in a child process that needs the values set above
    multiprocessing.set_start_method('fork')
    WebSocketProxy(Handler, listen_host=host, listen_port=int(port), web=web, file_only=True,
                   target_host='127.0.0.1', target_port=int(vnc), **options).start_server()

if __name__ == '__main__':
    main()
