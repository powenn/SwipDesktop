"""Uses real programs: typing, clipboard, screen size and sharing.
Usage: test_apps.py [type|clipboard|size|power|network]   (everything if left out)"""
import os, re, socket, subprocess, sys, time
from browser import Browser, COMMAND, VNC, X_ENV, check, finish, wait

part = sys.argv[1] if len(sys.argv) > 1 else ''
TYPED = '/tmp/SwipDesktop-typed.txt'
OWNER = """
import ctypes as C
g, d = C.CDLL('libgtk-3.so.0'), C.CDLL('libgdk-3.so.0')
g.gtk_init(None, None)
d.gdk_atom_intern.restype = g.gtk_clipboard_get.restype = C.c_void_p
g.gtk_clipboard_get.argtypes = [C.c_void_p]
g.gtk_clipboard_set_text.argtypes = [C.c_void_p, C.c_char_p, C.c_int]
g.gtk_clipboard_set_text(g.gtk_clipboard_get(d.gdk_atom_intern(b'CLIPBOARD', 0)), '從桌面複製'.encode(), -1)
g.gtk_main()
"""

def typed():
    try:
        with open(TYPED) as f:
            return f.read().rstrip('\n')
    except FileNotFoundError:
        return None

def end_of_file(b):
    b.bar('Ctrl')
    b.type('d')

def typing(b):
    text = 'Aa1 ~|{}[]\\"$%^&*()_+ ABCDEFG 中文輸入測試，你好！ é'
    b.js("document.getElementById('txt').focus()")
    b.type(f'cat > {TYPED}\n')
    time.sleep(1)
    b.type(text + '\n')
    time.sleep(2.5)
    before = b.state()['fh']
    b.resize(450, 480)
    small = b.state()
    check('desktop shrinks while the keyboard is open', small['kbOpen'] and small['fh'] < before, small)
    b.resize(450, 850)
    check('and grows back', wait(lambda: b.state()['fh'] == before, 5), b.state())
    end_of_file(b)
    check('text arrives exactly as typed', wait(lambda: typed() == text, 5), repr(typed()))

def clipboard(b):
    b.menu('剪貼簿')
    b.js("document.querySelector('#sheet textarea').value = '貼上OK 123'; document.querySelector('#sheet .main').click()")
    b.type(f'cat > {TYPED}\n')
    time.sleep(1)
    b.menu('終端機貼上')
    time.sleep(2)
    b.type('\n')
    end_of_file(b)
    check('phone to desktop clipboard', wait(lambda: typed() == '貼上OK 123', 5), repr(typed()))
    owner = subprocess.Popen([sys.executable, '-I', '-c', OWNER], env=X_ENV, stderr=subprocess.DEVNULL)
    check('desktop to phone clipboard', wait(lambda: b.state().get('clip') == '從桌面複製', 8), b.state().get('clip'))
    owner.kill()

def size(b):
    # another device changes the size; using this one takes it back
    size = b.state()['fw'], b.state()['fh']
    subprocess.run(['xrandr', '--output', 'VNC-0', '--mode', '1024x768'], env=X_ENV, capture_output=True)
    check('another device can change the size', wait(lambda: b.state()['fw'] == 1024, 5), b.state())
    b.type('a')
    check('using this device takes it back', wait(lambda: (b.state()['fw'], b.state()['fh']) == size, 6), (size, b.state()))
    b.resize(900, 450)
    s = b.state()
    check('landscape fills the screen', s['fw'] > s['fh'], s)

def network(b):
    link = next((w for w in subprocess.run([COMMAND, 'share'], capture_output=True, text=True).stdout.split() if w.startswith('https://')), '')
    with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as probe:
        probe.connect(('192.0.2.1', 9))   # sends nothing; only picks our own address
        address = probe.getsockname()[0]
    try:
        check('HTTPS from another address', bool(link) and b.load(link.replace('PHONE-IP', address)))
    finally:   # never leave the desktop open to the network
        subprocess.run([COMMAND, 'share', 'off'], capture_output=True)
    try:
        socket.create_connection((address, int(os.environ.get('TEST_SHARE', 6443))), 2).close()
        check('port closed after share off', False)
    except OSError:
        check('port closed after share off', True)

def sent():
    """Bytes the VNC server has sent, by connection."""
    lines = subprocess.run(['ss', '-Htin', 'state', 'established', 'sport', '=', ':' + VNC], capture_output=True, text=True).stdout.splitlines()
    return {a.split()[-1]: int(re.search(r'bytes_sent:(\d+)', b)[1]) for a, b in zip(lines[::2], lines[1::2]) if 'bytes_sent' in b}
def rate(seconds=3):
    before = sent()
    time.sleep(seconds)
    after = sent()
    return max([(after[k] - before[k]) / seconds for k in after if k in before] or [0])

# Counts the pictures noVNC puts on the page. Bytes alone say more about how fast this browser draws.
COUNT = """
const script = document.createElement('script');
script.textContent = `{
  const draw = CanvasRenderingContext2D.prototype.drawImage;
  document.body.dataset.pictures = 0;
  CanvasRenderingContext2D.prototype.drawImage = function (...a) {
    if (this.canvas.isConnected) document.body.dataset.pictures++;
    return draw.apply(this, a);
  };
}`;
document.body.append(script);
"""
def speed(b, seconds):
    """Pictures and bytes per second."""
    now = lambda: b.js('return [performance.now() / 1000, +document.body.dataset.pictures]')
    start, before = now()
    data = rate(seconds)
    end, after = now()
    return round((after - before) / (end - start), 2), data

def power(b):
    b.js(COUNT)
    b.type('while :; do date +%N; sleep .04; done\n')
    time.sleep(2)
    busy, busy_data = speed(b, 3)
    check('rests after 10 seconds', wait(lambda: b.state()['resting'], 14))
    time.sleep(1)
    calm, calm_data = speed(b, 7)
    # web/js/power.js waits 0.7 seconds between pictures, so at most 1.43 a second
    check('and gets a picture only now and then', 0 < calm <= 1.6 and calm < busy / 1.5 and 0 < calm_data < busy_data, (busy, calm, busy_data, calm_data))
    b.js("document.getElementById('pad').dispatchEvent(new PointerEvent('pointermove', { pointerType: 'mouse', bubbles: true, clientX: 9, clientY: 9 }))")
    again, _ = speed(b, 3)
    check('a touch brings back full speed', not b.state()['resting'] and again > busy / 2 and again > calm * 1.5, (busy, calm, again))
    b.bar('Ctrl')
    b.type('c')
    print(f'     in use {busy} pictures and {busy_data / 1024:.0f} KB a second, resting {calm} and {calm_data / 1024:.0f} KB')

with Browser() as b:
    b.resize(450, 850)
    check('connects', b.load())
    time.sleep(2)
    if part not in ('size', 'network'):
        if os.path.exists(TYPED):
            os.remove(TYPED)
        b.menu('終端機')
        time.sleep(6)
    if part in ('', 'type'):
        typing(b)
    if part in ('', 'clipboard'):
        clipboard(b)
    if part in ('', 'power'):
        power(b)
    if part in ('', 'size'):
        size(b)
    if part in ('', 'network'):
        network(b)
finish()
