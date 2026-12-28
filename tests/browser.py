"""Drives a headless Firefox over Marionette. Needs Firefox and a running SwipDesktop."""
import base64, json, os, shutil, socket, subprocess, sys, tempfile, time
import sources

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
# tests/run.sh sets these to use a desktop of its own; without them it is the running one
CONF = os.environ.get('TEST_CONF') or os.path.expanduser('~/.config/SwipDesktop')
SCREEN, VNC, PORT = (os.environ.get(n, d) for n, d in (('TEST_SCREEN', '11'), ('TEST_VNC', '5911'), ('TEST_PORT', '6080')))
MARIONETTE = int(os.environ.get('TEST_MARIONETTE', 2828))
COMMAND = os.path.join(ROOT, 'bin', 'swipdesktop')
X_ENV = {k: v for k, v in os.environ.items() if k != 'WAYLAND_DISPLAY'}
X_ENV.update(DISPLAY=':' + SCREEN, XAUTHORITY=CONF + '/Xauthority', GDK_BACKEND='x11')

failed = 0
def check(name, ok, info=''):
    global failed
    failed += not ok
    print('PASS' if ok else 'FAIL', name, '' if ok else info, flush=True)

def wait(condition, seconds=15):
    end = time.time() + seconds
    while time.time() < end:
        if condition():
            return True
        time.sleep(.2)
    return False


def watch(seconds=120):
    """Covers the desktop with a window that logs input. Returns its process and a function
    that gives the buttons and keys since the last call, for example ['BD1', 'BU1', 'KD0x63']."""
    log = subprocess.Popen([sys.executable, '-I', os.path.join(ROOT, 'tests', 'xlog.py'), str(seconds)],
                           env=X_ENV, stdout=subprocess.PIPE, text=True)
    log.stdout.readline()
    os.set_blocking(log.stdout.fileno(), False)
    def events():
        time.sleep(.7)
        found = []
        while line := log.stdout.readline():
            f = line.split()
            if f[0] in ('BD', 'BU'):
                found.append(f[0] + f[3])
            elif f[0] in ('KD', 'KU'):
                found.append(f[0] + f[1])
        return found
    return log, events


class Browser:
    def __enter__(self):
        if not sources.built():
            sys.exit('web/app.js is older than web/js. Run tools/build.sh first.')
        self.profile = tempfile.mkdtemp(prefix='SwipDesktop-test-')
        with open(self.profile + '/user.js', 'w') as f:
            f.write(f'user_pref("marionette.port", {MARIONETTE});\n')
        self.process = subprocess.Popen(
            [shutil.which('firefox-esr') or 'firefox', '--headless', '--marionette', '--no-remote', '--profile', self.profile],
            stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        self.count = 0
        try:
            if not wait(self._connect, 40):
                raise RuntimeError('Firefox did not start')
            self._read()
            self.command('WebDriver:NewSession', acceptInsecureCerts=True)
        except BaseException:
            self.__exit__()
            raise
        return self

    def __exit__(self, *_):
        self.process.terminate()
        try:
            self.process.wait(10)
        except subprocess.TimeoutExpired:
            self.process.kill()
        shutil.rmtree(self.profile, ignore_errors=True)

    def _connect(self):
        try:
            self.socket = socket.create_connection(('127.0.0.1', MARIONETTE), 2)
        except OSError:
            return False
        self.socket.settimeout(60)
        return True

    def _read(self):
        size = b''
        while (c := self.socket.recv(1)) != b':':
            if not c:
                raise ConnectionError('Firefox closed the connection')
            size += c
        body = b''
        while len(body) < int(size):
            body += self.socket.recv(int(size) - len(body))
        return json.loads(body)

    def command(self, name, **args):
        self.count += 1
        message = json.dumps([0, self.count, name, args]).encode()
        self.socket.sendall(str(len(message)).encode() + b':' + message)
        _, _, error, result = self._read()
        if error:
            raise RuntimeError(f"{name}: {error['message'][:300]}")
        return result or {}

    def js(self, code, *args):
        return self.command('WebDriver:ExecuteScript', script=code, args=list(args)).get('value')

    def state(self):
        return self.js('return window.touchState && touchState()') or {}

    def load(self, url=None):
        read = lambda name: open(f'{CONF}/{name}').read().strip()
        url = url or f"http://localhost:{PORT}/{read('address')}/#password={read('secret')}&local=1"
        self.command('WebDriver:Navigate', url='about:blank')
        self.command('WebDriver:Navigate', url=url)
        # the tests look for the Chinese labels
        self.js("localStorage.SwipDesktop = JSON.stringify({ ...JSON.parse(localStorage.SwipDesktop || '{}'), lang: 'zh' }); location.reload()")
        time.sleep(1)
        ok = wait(lambda: self.state().get('live') and self.js("return document.getElementById('msg').hidden"), 40)
        self.js("document.getElementById('shade').hidden = true")
        return ok

    def resize(self, width, height):
        self.command('WebDriver:SetWindowRect', width=width, height=height)
        time.sleep(2)

    def bar(self, label):
        self.js("[...document.querySelectorAll('#bar button')].find(b => b.textContent === arguments[0]).click()", label)

    def menu(self, label):
        self.bar('☰')
        self.js("[...document.querySelectorAll('#sheet button')].find(b => b.textContent === arguments[0]).click()", label)
        time.sleep(.3)

    def type(self, text):
        """What the page sees when the phone keyboard enters text."""
        self.js("const t = document.getElementById('txt'); t.value += arguments[0]; t.dispatchEvent(new InputEvent('input'))", text)

    def screenshot(self, path):
        data = self.command('WebDriver:TakeScreenshot', full=False)['value']
        with open(path, 'wb') as f:
            f.write(base64.b64decode(data))


def finish():
    print('all passed' if not failed else f'{failed} failed')
    sys.exit(bool(failed))
