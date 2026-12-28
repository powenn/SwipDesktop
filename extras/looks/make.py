#!/usr/bin/python3 -I
"""Turns the basic settings into the ones for a distribution's own look. Usage: make.py <distro> <basic settings> <out>"""
import re, sys, pathlib
distro, base, out = sys.argv[1], pathlib.Path(sys.argv[2]), pathlib.Path(sys.argv[3])
UBUNTU = '#171421;#C01C28;#26A269;#A2734C;#12488B;#A347BA;#2AA1B3;#D0CFCC;#5E5C64;#F66151;#33DA7A;#E9AD0C;#2A7BDE;#C061CB;#33C7DE;#FFFFFF'
LOOK = {
 'ubuntu': dict(theme='Yaru-dark', frame='Yaru-dark', icons='Yaru-dark', font='Ubuntu 11', title='Ubuntu Bold 10', mono='Ubuntu Mono 13',
   wall='/usr/share/backgrounds/warty-final-ubuntu.png', menu='/usr/share/pixmaps/ubuntu-logo.svg', panel='#1D1D1D', bg='#300A24', fg='#FFFFFF', palette=UBUNTU),
 'fedora': dict(theme='adw-gtk3-dark', frame='SwipDesktop-Fedora', icons='Papirus-Dark', font='Cantarell 11', title='Cantarell Bold 10', mono='Fira Code 11',
   wall='/usr/share/backgrounds/f45/default/f45-01-night.jxl', menu='/usr/share/icons/Papirus/48x48/apps/distributor-logo-fedora.svg', panel='#1D1D20', bg='#1D1D20', fg='#FFFFFF',
   palette='#241F31;#C01C28;#2EC27E;#F5C211;#1E78E4;#9841BB;#0AB9DC;#C0BFBC;#5E5C64;#ED333B;#57E389;#F8E45C;#51A1FF;#C061CB;#4FD2FD;#F6F5F4'),
 'arch': dict(theme='Materia-dark', frame='Materia-dark', icons='Tela-circle-blue-dark', font='Cantarell 11', title='Cantarell Bold 10', mono='Fira Code 11',
   wall='/usr/share/backgrounds/archlinux/wave.png', menu='/usr/share/pixmaps/archlinux-logo.svg', panel='#121212', bg='#121212', fg='#E0E0E0',
   palette='#1E1E1E;#F28B82;#81C995;#FDD663;#1793D1;#C58AF9;#78D9EC;#E0E0E0;#5F6368;#F28B82;#81C995;#FDD663;#8AB4F8;#C58AF9;#78D9EC;#FFFFFF'),
  # Kali already has its look and only gets the panel changes
 'kali': dict(menu='kali-panel-menu'),
}[distro]
out.mkdir(parents=True, exist_ok=True)
def put(text, name, value):
    text, n = re.subn(rf'(name="{re.escape(name)}" type="\w+" value=")[^"]*', lambda m: m[1] + value, text)
    assert n, name
    return text
text = {f.name: f.read_text() for f in base.glob('*.xml')}
def edit(file, **values):
    for name, value in values.items():
        text[file] = put(text[file], name.replace('_', '-') if file == 'xfce4-terminal.xml' or name.startswith(('digital', 'last', 'image')) else name, value)
if 'theme' in LOOK:
    edit('xsettings.xml', ThemeName=LOOK['theme'], IconThemeName=LOOK['icons'], FontName=LOOK['font'], MonospaceFontName=LOOK['mono'])
    edit('xfwm4.xml', theme=LOOK['frame'], title_font=LOOK['title'])
    edit('xfce4-desktop.xml', last_image=LOOK['wall'])
    edit('xfce4-terminal.xml', font_name=LOOK['mono'], color_foreground=LOOK['fg'], color_background=LOOK['bg'], color_palette=LOOK['palette'])
    edit('xfce4-panel.xml', digital_time_font=LOOK['font'])
panel = text['xfce4-panel.xml']
def add(after, *lines):
    global panel
    assert panel.count(after) == 1, after
    panel = panel.replace(after, '\n      '.join((after, *lines)))
if 'panel' in LOOK:
    colour = [int(LOOK['panel'][i:i + 2], 16) / 255 for i in (1, 3, 5)] + [1]
    add('<property name="icon-size" type="uint" value="24"/>', '<property name="background-style" type="uint" value="1"/>', '<property name="background-rgba" type="array">',
        *(f'  <value type="double" value="{v:.4f}"/>' for v in colour), '</property>')
add('<property name="show-button-title" type="bool" value="false"/>', f'<property name="button-icon" type="string" value="{LOOK["menu"]}"/>')
add('<property name="grouping" type="uint" value="0"/>', '<property name="show-labels" type="bool" value="false"/>',
    '<property name="flat-buttons" type="bool" value="true"/>', '<property name="show-handle" type="bool" value="false"/>')
text['xfce4-panel.xml'] = panel
for name, content in text.items():
    (out / name).write_text(content)
