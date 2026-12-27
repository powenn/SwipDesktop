"""Prints a checksum of everything that goes into web/app.js."""
import hashlib, os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

def checksum():
    h = hashlib.sha256()
    for top in ('web/js', 'web/vendor/novnc'):
        for folder, _, names in sorted(os.walk(os.path.join(ROOT, top))):
            for name in sorted(names):
                if name.endswith('.js'):
                    with open(os.path.join(folder, name), 'rb') as f:
                        h.update(name.encode() + f.read())
    return h.hexdigest()[:16]

def built():
    with open(os.path.join(ROOT, 'web/app.js')) as f:
        return f.readline().strip().endswith('sources: ' + checksum())

if __name__ == '__main__':
    print(checksum())
