#!/usr/bin/python3 -I
"""A phone screen is small: opens normal windows maximized and leaves dialogs alone.
Waits for the window manager to announce new windows, so it costs nothing in between."""
import ctypes as C, subprocess

X = C.CDLL('libX11.so.6')
ID, PTR = C.c_ulong, C.c_void_p
X.XOpenDisplay.restype = PTR
X.XDefaultRootWindow.argtypes, X.XDefaultRootWindow.restype = [PTR], ID
X.XInternAtom.argtypes, X.XInternAtom.restype = [PTR, C.c_char_p, C.c_int], ID
X.XSelectInput.argtypes = [PTR, ID, C.c_long]
X.XNextEvent.argtypes = [PTR, PTR]
X.XPending.argtypes = [PTR]
X.XFree.argtypes = [PTR]
X.XGetGeometry.argtypes = [PTR, ID] + [PTR] * 7
X.XGetWindowProperty.argtypes = [PTR, ID, ID, C.c_long, C.c_long, C.c_int, ID] + [PTR] * 5
HANDLER = C.CFUNCTYPE(C.c_int, PTR, PTR)
ignore = HANDLER(lambda display, error: 0)   # windows can be gone before we look at them
X.XSetErrorHandler.argtypes = [HANDLER]
X.XSetErrorHandler(ignore)

display = X.XOpenDisplay(None)
if not display:
    raise SystemExit('no display')
root = X.XDefaultRootWindow(display)
atom = lambda name: X.XInternAtom(display, name.encode(), 0)
CLIENTS, TYPE, NORMAL, STATE = map(atom, ('_NET_CLIENT_LIST', '_NET_WM_WINDOW_TYPE', '_NET_WM_WINDOW_TYPE_NORMAL', '_NET_WM_STATE'))
MAXIMIZED = atom('_NET_WM_STATE_MAXIMIZED_VERT')
SKIP = 'xfce4-appfinder', 'xfdesktop', 'xfce4-panel'

def get(window, name):
    """A property as a list of numbers, or as bytes for text."""
    kind, form, count, left, data = ID(), C.c_int(), ID(), ID(), PTR()
    failed = X.XGetWindowProperty(display, window, name, 0, 4096, 0, 0, C.byref(kind), C.byref(form), C.byref(count), C.byref(left), C.byref(data))
    if failed or not data.value:
        return []
    try:
        if form.value == 8:
            return C.string_at(data, count.value)
        return list(C.cast(data, C.POINTER(ID))[:count.value]) if form.value == 32 else []
    finally:
        X.XFree(data)

def size(window):
    top, x, y, w, h, border, depth = ID(), C.c_int(), C.c_int(), C.c_uint(), C.c_uint(), C.c_uint(), C.c_uint()
    if not X.XGetGeometry(display, window, *map(C.byref, (top, x, y, w, h, border, depth))):
        return 0, 0
    return w.value, h.value

def wmctrl(window, *action):
    subprocess.run(['wmctrl', '-i', '-r', hex(window), *action], stderr=subprocess.DEVNULL, timeout=10)

def opened(window):
    kinds = get(window, TYPE)
    if kinds[:1] != [NORMAL] if kinds else get(window, atom('WM_TRANSIENT_FOR')):
        return
    if bytes(get(window, atom('WM_CLASS'))).split(b'\0')[0].decode('latin-1').lower() in SKIP:
        return
    # First set a size that fits the screen, for when the window is restored later.
    # A window that opens maximized hides its real size, so it always gets one.
    hidden = MAXIMIZED in get(window, STATE)
    (sw, sh), (w, h) = size(root), size(window)
    if not w:
        return
    if hidden:
        wmctrl(window, '-b', 'remove,maximized_vert,maximized_horz')
    if hidden or w > sw * .92 or h > sh * .7:
        w, h = min(w, int(sw * .92)), min(h, int(sh * .7))
        wmctrl(window, '-e', f'0,{(sw - w) // 2},60,{w},{h}')
    wmctrl(window, '-b', 'add,maximized_vert,maximized_horz')

X.XSelectInput(display, root, 1 << 22)   # PropertyChangeMask
event, known = (C.c_long * 24)(), set()
while True:
    current = get(root, CLIENTS)
    for window in current:
        if window not in known:
            opened(window)
    known = set(current)
    X.XNextEvent(display, event)
    while X.XPending(display):
        X.XNextEvent(display, event)
