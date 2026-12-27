# full-screen window that logs the real X events the desktop receives
import ctypes as C,struct,sys,time
X=C.CDLL('libX11.so.6');V=C.c_void_p;L=C.c_ulong
X.XOpenDisplay.restype=V;X.XDefaultRootWindow.restype=L;X.XDefaultRootWindow.argtypes=[V]
X.XCreateSimpleWindow.restype=L;X.XCreateSimpleWindow.argtypes=[V,L]+[C.c_int]*2+[C.c_uint]*3+[L,L]
d=X.XOpenDisplay(None);r=X.XDefaultRootWindow(d);w=X.XCreateSimpleWindow(d,r,0,0,3000,3000,0,0,0x203040)
a=(C.c_char*112)();struct.pack_into('i',a,88,1)
X.XChangeWindowAttributes.argtypes=[V,L,L,V];X.XChangeWindowAttributes(d,w,1<<9,a)
X.XSelectInput.argtypes=[V,L,C.c_long];X.XSelectInput(d,w,1|2|4|8|64)
X.XMapRaised.argtypes=[V,L];X.XMapRaised(d,w);X.XSync.argtypes=[V,C.c_int];X.XSync(d,0);time.sleep(.5)
X.XGrabKeyboard.argtypes=[V,L]+[C.c_int]*3+[L];print('grab',X.XGrabKeyboard(d,w,1,1,1,0),flush=True)
X.XPending.argtypes=[V];X.XNextEvent.argtypes=[V,V];X.XLookupString.argtypes=[V,C.c_char_p,C.c_int,V,V]
X.XRefreshKeyboardMapping.argtypes=[V]
e=(C.c_char*192)();end=time.time()+float(sys.argv[1])
while time.time()<end:
    if not X.XPending(d): time.sleep(.01);continue
    X.XNextEvent(d,e);t=struct.unpack_from('i',e,0)[0]
    if t==34: X.XRefreshKeyboardMapping(e);continue
    if t not in(2,3,4,5,6):continue
    x,y,_,_,st,b=struct.unpack_from('iiiiII',e,64)
    if t in(2,3):
        k=C.c_ulong();X.XLookupString(e,None,0,C.byref(k),None);print({2:'KD',3:'KU'}[t],hex(k.value),st&0x4d,flush=True)
    else: print({4:'BD',5:'BU',6:'MV'}[t],x,y,b if t<6 else '',st&0x100,flush=True)
