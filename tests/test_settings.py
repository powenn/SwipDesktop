"""Settings kept on the desktop's side, the key bar editor, sending files, and typing sideways."""
import json, os, time, urllib.error, urllib.request
from browser import Browser, CONF, PORT, check, finish, wait, watch

SETTINGS = CONF + '/settings.json'
NAME = f'SwipDesktop-test-{os.getpid()}.txt'
FILE = os.path.expanduser('~/Downloads/' + NAME)
read = lambda name: open(f'{CONF}/{name}').read().strip()
saved = lambda: json.load(open(SETTINGS)) if os.path.exists(SETTINGS) else {}

def request(path, method='GET', body=None, password=None):
    try:
        with urllib.request.urlopen(urllib.request.Request(f'http://localhost:{PORT}' + path, body, method=method,
                                    headers={'X-Password': password or read('secret')}), timeout=15) as r:
            return r.status
    except urllib.error.HTTPError as e:
        return e.code

def chips(b):
    return b.js("return [...document.querySelectorAll('#sheet .sort button')].map(b => b.textContent)")
def bar(b):
    return b.js("return [...document.querySelectorAll('#bar button')].slice(3).map(b => b.textContent)")
def press(b, text):
    b.js("[...document.querySelectorAll('#sheet button')].filter(b => b.textContent === arguments[0]).at(-1).click()", text)
def finger(b, text, onto=None):
    """Taps a key in the editor, or drags it onto the middle of another one."""
    b.js("""const box = document.querySelector('#sheet .sort'), find = t => [...box.children].find(c => c.textContent === t);
        const middle = c => { const r = c.getBoundingClientRect(); return { clientX: r.left + r.width / 2, clientY: r.top + r.height / 2, bubbles: true, pointerId: 7 }; };
        const from = find(arguments[0]), to = arguments[1] && find(arguments[1]);
        from.dispatchEvent(new PointerEvent('pointerdown', middle(from)));
        if (to) box.dispatchEvent(new PointerEvent('pointermove', middle(to)));
        box.dispatchEvent(new PointerEvent('pointerup', middle(to || from)));""", text, onto)

def editor(b):
    b.menu('編輯按鍵列')
    first = bar(b)
    check('the editor shows the bar', chips(b) == first and first[0] == 'Esc', chips(b))
    finger(b, 'F12')
    check('tap removes a key', 'F12' not in bar(b) and len(bar(b)) == len(first) - 1, bar(b))
    finger(b, 'Tab', 'Esc')
    check('dragging sorts', bar(b)[:2] == ['Tab', 'Esc'], bar(b)[:3])
    press(b, 'Ctrl')
    b.js("document.getElementById('combochar').value = 'c'")
    b.js("[...document.querySelectorAll('#sheet button.main')].find(b => b.textContent === '加入').click()")
    b.js("document.getElementById('keytext').value = 'ab'; document.getElementById('keyname').value = '測試'; document.getElementById('keyenter').checked = true")
    press(b, '加入')
    check('own keys are added', bar(b)[-2:] == ['Ctrl+C', '測試'], bar(b)[-3:])
    press(b, '完成')

def main(b):
    log, events = watch()
    try:
        events()
        b.bar('Ctrl+C')
        check('a combination is sent', (e := events()) == ['KD0xffe3', 'KD0x63', 'KU0x63', 'KU0xffe3'], e)
        b.bar('測試')
        check('a text key types its text', (e := events()) == ['KD0x61', 'KU0x61', 'KD0x62', 'KU0x62', 'KD0xff0d', 'KU0xff0d'], e)
    finally:
        log.kill()
    b.menu('編輯按鍵列')
    press(b, '恢復預設')
    check('reset brings back the usual keys', bar(b)[0] == 'Esc' and bar(b)[-1] == 'F12', bar(b))
    press(b, '完成')

    b.js("import(new URL('js/upload.js', location.href)).then(m => m.upload([new File(['哈囉'], arguments[0])]))", NAME)
    check('files arrive in Downloads', wait(lambda: os.path.exists(FILE) and open(FILE).read() == '哈囉', 8))
    check('a wrong password is refused', request('/api/settings', password='wrong') == 403 and request('/api/files/x', 'PUT', b'x', 'wrong') == 403)

    b.resize(900, 450)
    wide = b.state()
    b.js("document.getElementById('txt').focus()")
    b.resize(900, 290)
    s = b.state()
    height = b.js("return document.getElementById('bar').getBoundingClientRect().top - document.getElementById('view').getBoundingClientRect().top")
    y = s['py'] + s['y'] * s['fit']
    check('sideways the desktop keeps its size while typing', s['kbOpen'] and (s['fw'], s['fh']) == (wide['fw'], wide['fh']) and abs(s['fit'] - wide['fit']) < .02, (wide, s))
    check('and the pointer stays in sight', 0 < y < height, (y, height))
    b.js("document.getElementById('txt').blur()")
    b.resize(450, 850)

    # without &local=1 the settings are read from and written to the desktop's side
    b.command('WebDriver:Navigate', url='about:blank')
    b.command('WebDriver:Navigate', url=f"http://localhost:{PORT}/{read('address')}/#password={read('secret')}")
    wait(lambda: b.state().get('live'))
    b.js("import(new URL('js/state.js', location.href)).then(m => { m.set('lang', 'zh'); m.set('size', 85); })")
    kind = lambda: next((k for k in ('computer', 'touch') if saved().get(k, {}).get('size') == 85), None)
    check('settings are saved', wait(lambda: kind() and saved().get('all', {}).get('lang') == 'zh', 6), saved())
    b.js("localStorage.clear(); location.reload()")
    time.sleep(1)
    check('and come back in a browser that forgot them', wait(lambda: b.state().get('size') == 85 and b.js("return document.documentElement.lang") == 'zh-Hant', 15), b.state())

before = open(SETTINGS).read() if os.path.exists(SETTINGS) else None
try:
    with Browser() as b:
        b.resize(450, 850)
        check('connects', b.load())
        editor(b)
        main(b)
finally:   # the user's own settings
    if before is not None:
        with open(SETTINGS, 'w') as f:
            f.write(before)
    elif os.path.exists(SETTINGS):
        os.remove(SETTINGS)
    if os.path.exists(FILE):
        os.remove(FILE)
finish()
