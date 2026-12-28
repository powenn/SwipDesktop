"""The window list and the sharing panel. Only through tests/run.sh, as it switches sharing on and off."""
import json, os, socket, ssl, subprocess, sys, time, urllib.error, urllib.request
from browser import Browser, COMMAND, CONF, PORT, check, finish, wait

if not os.environ.get('TEST_CONF'):
    sys.exit('Use tests/run.sh panels')
SHARE = os.environ['TEST_SHARE']
read = lambda name: open(f'{CONF}/{name}').read().strip()

def api(name, body=None, password=None, base=f'http://localhost:{PORT}'):
    request = urllib.request.Request(f'{base}/api/{name}', json.dumps(body).encode() if body is not None else None,
                                     headers={'X-Password': password or read('secret')})
    try:
        with urllib.request.urlopen(request, timeout=60, context=ssl._create_unverified_context() if base.startswith('https') else None) as r:
            return r.status, json.load(r)
    except urllib.error.HTTPError as e:
        return e.code, None

def own_address():
    with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as probe:
        probe.connect(('192.0.2.1', 9))   # sends nothing; only picks our own address
        return probe.getsockname()[0]

texts = lambda b, what: b.js("return [...document.querySelectorAll('#sheet ' + arguments[0])].filter(e => !e.hidden).map(e => e.textContent)", what)
press = lambda b, text: b.js("[...document.querySelectorAll('#sheet button')].find(b => b.textContent === arguments[0]).click()", text)
names = lambda b: texts(b, '.item button:first-child')

def windows(b):
    # earlier tests leave their terminals open
    for w in api('windows')[1]:
        api('windows', {'id': w['id'], 'do': 'close'})
    check('starts without windows', wait(lambda: api('windows')[1] == [], 10), api('windows'))
    b.menu('終端機')
    check('a terminal opens', wait(lambda: len(api('windows')[1]) == 1, 15), api('windows'))
    b.menu('檔案')
    check('and the file manager', wait(lambda: len(api('windows')[1]) == 2, 20), api('windows'))
    b.menu('切換')
    check('both are listed, the panel is not', wait(lambda: len(names(b)) == 2, 5), names(b))
    b.screenshot(os.environ.get('SHOTS', CONF) + '/windows.png')
    terminal = next(w for w in api('windows')[1] if 'terminal' in w['app'].lower())
    press(b, terminal['title'])
    time.sleep(1)
    b.type('touch ' + CONF + '/switched\n')
    check('a tap goes to that window', wait(lambda: os.path.exists(CONF + '/switched'), 6))
    b.menu('切換')
    wait(lambda: len(names(b)) == 2, 5)
    b.js("[...document.querySelectorAll('#sheet .item')].find(i => i.firstChild.textContent !== arguments[0]).lastChild.click()", terminal['title'])
    check('the cross closes a window', wait(lambda: len(api('windows')[1]) == 1, 8), api('windows'))
    check('and the list follows', wait(lambda: len(names(b)) == 1, 5), names(b))
    check('odd window numbers are refused', api('windows', {'id': '-x', 'do': 'show'})[0] == 400 and api('windows', {'id': '0x1', 'do': 'x'})[0] == 400)
    check('a wrong password is refused', api('windows', password='wrong')[0] == 403 and api('share', {'on': True}, 'wrong')[0] == 403)

def share(b):
    b.menu('分享')
    check('this device is listed', wait(lambda: len(texts(b, '.device')) == 1, 5) and '本機' in texts(b, '.device')[0], texts(b, '.device'))
    press(b, '開 1 小時')
    check('sharing starts from the panel', wait(lambda: '停止分享' in texts(b, 'button'), 40), texts(b, 'button'))
    state = api('share')[1]
    check('and ends after an hour', state['on'] and 3500 < state['until'] - time.time() <= 3600, state)
    limit = subprocess.run(['systemctl', 'show', os.environ['TEST_UNIT'] + '-share', '-p', 'RuntimeMaxUSec'], capture_output=True, text=True).stdout.strip()
    check('systemd enforces it', limit == 'RuntimeMaxUSec=1h', limit)
    address = own_address()
    b.js("const i = document.getElementById('sharehost'); i.value = arguments[0]; i.onchange()", address)
    check('the QR code appears', wait(lambda: b.js("const q = document.getElementById('qr'); return !q.hidden && q.naturalWidth > 0"), 8))
    link = b.js("return document.getElementById('sharelink').value")
    check('the link is right', link == f"https://{address}:{SHARE}/{read('address')}/#password={read('secret')}", link)
    b.js("document.getElementById('sheet').scrollTop = 0")
    b.screenshot(os.environ.get('SHOTS', CONF) + '/share.png')
    far = f'https://{address}:{SHARE}'
    check('guests can list windows', api('windows', base=far)[0] == 200)
    check('but not change the sharing', api('share', {'on': False}, base=far)[0] == 404 and api('share', base=far)[0] == 404)
    b.load(link)
    b.bar('☰')
    check('and do not see the button', '分享' not in texts(b, 'button'))
    guests = [v for v in api('share')[1]['viewers'] if v['shared']]
    check('a guest is listed with the address it used', len(guests) == 1 and guests[0]['host'] == address, guests)
    b.load()
    check('and is gone after leaving', wait(lambda: not any(v['shared'] for v in api('share')[1]['viewers']), 10), api('share'))
    b.menu('分享')
    wait(lambda: '停止分享' in texts(b, 'button'), 5)
    press(b, '停止分享')
    check('sharing stops from the panel', wait(lambda: '開 1 小時' in texts(b, 'button'), 20) and not api('share')[1]['on'])

try:
    with Browser() as b:
        b.resize(450, 850)
        check('connects', b.load())
        windows(b)
        share(b)
finally:
    subprocess.run([COMMAND, 'share', 'off'], capture_output=True)
finish()
