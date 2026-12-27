"""Simulates fingers and keys and compares them with the X events the desktop receives."""
import os, subprocess, sys, time
from browser import Browser, X_ENV, check, finish, wait

LOGGER = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'xlog.py')

# WebDriver only delivers one finger in headless Firefox, so touches are made in the page.
TOUCH = """
const [paths, steps, hold, gap] = arguments, pad = document.getElementById('pad');
const fire = (type, id, [x, y], t) => {
  const e = new PointerEvent(type, { pointerId: id, pointerType: 'touch', clientX: x, clientY: y, bubbles: true, cancelable: true });
  Object.defineProperty(e, 'timeStamp', { value: t });
  pad.dispatchEvent(e);
};
let t = performance.now();
paths.forEach((p, i) => fire('pointerdown', 100 + i, p[0], t));
t += hold;
for (let k = 1; k <= steps; k++) {
  t += gap;
  paths.forEach(([a, b], i) => fire('pointermove', 100 + i, [a[0] + (b[0] - a[0]) * k / steps, a[1] + (b[1] - a[1]) * k / steps], t));
}
paths.forEach((p, i) => fire('pointerup', 100 + i, p[1], t + 5));
"""

with Browser() as b:
    b.resize(450, 850)
    check('connects', b.load())
    check('desktop takes the shape of the screen', wait(lambda: abs(b.state()['fw'] * b.state()['fit'] - b.js('return innerWidth')) < 3, 8), b.state())
    log = subprocess.Popen([sys.executable, '-I', LOGGER, '100'], env=X_ENV, stdout=subprocess.PIPE, text=True)
    log.stdout.readline()
    os.set_blocking(log.stdout.fileno(), False)

    def events():
        """Buttons and keys since the last call, for example ['BD1', 'BU1', 'KDc']."""
        time.sleep(.7)
        found = []
        while line := log.stdout.readline():
            f = line.split()
            if f[0] in ('BD', 'BU'):
                found.append(f[0] + f[3])
            elif f[0] in ('KD', 'KU'):
                found.append(f[0] + f[1])
        return found

    def touch(*paths, steps=12, hold=30, gap=16):
        b.js(TOUCH, paths, steps, hold, gap)
        return events()

    still = lambda x, y: [[x, y], [x, y]]
    click = ['BD1', 'BU1']
    try:
        events()
        x = b.state()['x']
        check('one finger moves', touch([[200, 300], [260, 360]]) == [] and b.state()['x'] > x)
        check('tap clicks', (e := touch(still(200, 300), steps=0)) == click, e)
        time.sleep(.4)
        b.js(TOUCH, [still(200, 300)], 0, 30, 16)
        check('two taps double-click', (e := touch(still(200, 300), steps=0)) == click * 2, e)
        time.sleep(.4)
        b.js(TOUCH, [still(200, 300)], 0, 30, 16)
        x = b.state()['x']
        check('tap and slide drags', (e := touch([[200, 300], [150, 300]])) == click * 2 and b.state()['x'] < x, e)
        check('two-finger tap is a right click', (e := touch(still(200, 300), still(280, 300), steps=0)) == ['BD3', 'BU3'], e)
        e = touch([[200, 400], [200, 300]], [[280, 400], [280, 300]])
        check('swipe up scrolls down', set(e) == {'BD5', 'BU5'} and 6 <= len(e) <= 80, len(e))
        time.sleep(1)
        events()
        e = touch([[200, 300], [130, 300]], [[280, 300], [350, 300]])
        check('spreading fingers zooms', e == [] and b.state()['zoom'] > 1.8, (e, b.state()))
        b.bar('移動')
        old = b.state()
        e = touch([[200, 300], [160, 250]])
        new = b.state()
        check('move mode drags the view', e == [] and new['px'] < old['px'] and new['py'] < old['py'], (e, old, new))
        check('move mode ignores taps', touch(still(200, 300), steps=0) == [])
        b.menu('取消放大')
        s = b.state()
        check('reset zoom', s['zoom'] == 1 and not s['moving'], s)
        width = s['fw']
        for _ in range(5):
            b.menu('內容多一點')
        check('display size 50% fits twice the width', wait(lambda: abs(b.state()['fw'] - 2 * width) < 8, 6), b.state())
        b.menu('隱藏按鍵列')
        old = b.state()
        b.js("document.getElementById('unbar').click()")
        time.sleep(1.2)
        shown = b.state()
        check('showing the keys leaves the desktop alone', all(old[k] == shown[k] for k in ('fw', 'fh', 'fit', 'px', 'py')), (old, shown))
        for _ in range(6):
            b.js(TOUCH, [[[200, 200], [200, 600]]], 12, 30, 16)
        low = b.state()
        bar = b.js("return document.getElementById('bar').getBoundingClientRect().top - document.getElementById('view').getBoundingClientRect().top")
        check('the bottom edge can be reached above the keys', low['y'] == low['fh'] - 1 and low['py'] + low['y'] * low['fit'] <= bar, (low, bar))
        b.bar('⌄')
        time.sleep(.3)
        hidden = b.state()
        check('hiding them does not resize it', (hidden['fw'], hidden['fh'], hidden['fit']) == (old['fw'], old['fh'], old['fit']), hidden)
        spot = "const r = document.getElementById('unbar').getBoundingClientRect(); return [r.left, r.top, r.width]"
        x, y, size = b.js(spot)
        b.js("""const d = document.getElementById('unbar'), [x, y] = arguments;
            const fire = (t, x, y) => d.dispatchEvent(new PointerEvent(t, { pointerId: 9, pointerType: 'touch', clientX: x, clientY: y, bubbles: true }));
            fire('pointerdown', x + 20, y + 20); fire('pointermove', 120, 300); fire('pointerup', 120, 300); d.click();""", x, y)
        left, top, _ = b.js(spot)
        check('round button can be dragged', size > 0 and abs(left - 100) < 2 and abs(top - 280) < 2, (x, y, left, top))
        b.js("const d = document.getElementById('unbar'); d.dispatchEvent(new PointerEvent('pointerdown', { pointerId: 9, clientX: 110, clientY: 290 })); d.dispatchEvent(new PointerEvent('pointerup', { pointerId: 9, clientX: 110, clientY: 290 })); d.click()")
        check('and a tap brings the keys back', b.js("return document.getElementById('bar').offsetHeight") > 0)
        b.js("localStorage.removeItem('SwipDesktop'); location.reload()")
        time.sleep(1)
        wait(lambda: b.state().get('live'))
        check('other system languages get English', b.js("return document.documentElement.lang") == 'en' and 'Right' in b.js("return document.getElementById('bar').textContent"))
        b.load()

        b.js("localStorage.SwipDesktop = JSON.stringify({ mode: 'direct', lang: 'zh' })")
        b.js('location.reload()')
        wait(lambda: (s := b.state()).get('live') and s['mode'] == 'direct')
        b.js("document.getElementById('shade').hidden = true")
        time.sleep(1.5)
        events()
        e = touch(still(100, 200), steps=0)
        s = b.state()
        check('direct mode clicks under the finger', e == click and abs(s['px'] + s['x'] * s['fit'] - 100) < 3, (e, s))
        b.js("localStorage.removeItem('SwipDesktop')")

        b.bar('Ctrl')
        b.js("document.getElementById('txt').focus()")
        b.type('c')
        check('Ctrl applies to one key', (e := events()) == ['KD0xffe3', 'KD0x63', 'KU0x63', 'KU0xffe3'], e)
        b.type('/')
        check('and is then released', (e := events()) == ['KD0x2f', 'KU0x2f'], e)
        b.js("const t = document.getElementById('txt'); t.value = t.value.slice(0, -1); t.dispatchEvent(new InputEvent('input'))")
        check('backspace', (e := events()) == ['KD0xff08', 'KU0xff08'], e)
        b.js("""const t = document.getElementById('txt');
            t.dispatchEvent(new CompositionEvent('compositionstart'));
            t.value += 'ㄓ'; t.dispatchEvent(new InputEvent('input', { isComposing: true }));
            t.value = t.value.slice(0, -1) + '中'; t.dispatchEvent(new CompositionEvent('compositionend'))""")
        check('input methods send only the result', (e := events()) == ['KD0x1004e2d', 'KU0x1004e2d'], e)
    finally:
        log.kill()
finish()
