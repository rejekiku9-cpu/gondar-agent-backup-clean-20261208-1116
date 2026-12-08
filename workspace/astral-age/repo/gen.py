import os, sys, math, wave, struct, subprocess, time
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

BASE = os.path.dirname(os.path.abspath(__file__))
OUT_W, OUT_H = 1080, 1920
W, H = 540, 960
FPS = 24
DUR = 48
NFRAMES = DUR * FPS
LW, LH = W//4, H//4

rng = np.random.default_rng(12345)

xs = np.linspace(-1.0, 1.0, W, dtype=np.float32)
ys = np.linspace(-1.0, 1.0, H, dtype=np.float32)
X, Y = np.meshgrid(xs, ys)
R = np.sqrt(X*X + Y*Y)
base_vig = np.clip(1.0 - (R/1.15)**2.2, 0.0, 1.0).astype(np.float32)
VIGNETTE = np.clip(1.0 - (1.0-base_vig)*0.7, 0.0, 1.0).astype(np.float32)[:,:,None]

lxs = np.linspace(-1.0, 1.0, LW, dtype=np.float32)
lys = np.linspace(-1.0, 1.0, LH, dtype=np.float32)
lX, lY = np.meshgrid(lxs, lys)

stars = []
for layer in range(3):
    n = 400 - layer*100
    sx = rng.uniform(-1,1,n).astype(np.float32)
    sy = rng.uniform(-1,1,n).astype(np.float32)
    sb = rng.uniform(0.4,1.0,n).astype(np.float32)
    par = 0.4 + layer*0.45
    stars.append((sx,sy,sb,par,layer))

SHOT_LEN = 8*FPS
NSHOTS = 6

def shot_of(i):
    s = i // SHOT_LEN
    if s >= NSHOTS: s = NSHOTS-1
    return s

def C(*v):
    return np.array(v, dtype=np.float32)

MAG = C(0.92,0.22,0.72)
TEAL = C(0.08,0.78,0.72)
VIO = C(0.42,0.22,0.88)
GOLD = C(1.0,0.78,0.32)
DEEP = C(0.05,0.02,0.12)
BLUE = C(0.12,0.35,0.85)
PURP = C(0.35,0.15,0.65)
CYAN = C(0.15,0.85,0.95)
NAVY = C(0.05,0.12,0.45)
ICE = C(0.18,0.45,0.75)

SHOTS = [
 {
  'name':'opening_hook',
  'nebula':{'colors':[MAG,VIO,GOLD,DEEP],'scale':1.0,'uscale':1.0,'vscale':1.0,'speed':1.0},
  'sigil':{'mode':'subtle','scale':0.45,'center':(0.0,-0.15),'rot_speed':0.35,'colors':[GOLD,TEAL],'intensity':0.55},
  'chrome':[],
  'traveller':{'present':True,'size':1.0,'pos':(0.0,0.55),'orb_flare':1.0,'rim':C(0.35,0.85,1.0)},
  'camera':{'zoom0':1.0,'zoom1':1.16,'pan_amp':0.05},
  'stars':1.0,
  'comet':False,
  'lens_flare':False,
  'fade_end':False,
 },
 {
  'name':'sigil_macro',
  'nebula':{'colors':[TEAL,MAG,VIO,DEEP],'scale':1.1,'uscale':1.0,'vscale':1.0,'speed':1.05},
  'sigil':{'mode':'macro','scale':1.35,'center':(0.0,0.0),'rot_speed':0.55,'colors':[GOLD,MAG],'intensity':1.0},
  'chrome':[
    {'n':3,'cx':-0.78,'cy':-0.62,'r':0.11,'driftx':0.06,'drifty':0.05,'rotspeed':0.9,'rot0':0.0,'fill':(150,160,175),'edge':(220,230,245),'width':3},
    {'n':4,'cx':0.76,'cy':-0.55,'r':0.10,'driftx':-0.05,'drifty':0.06,'rotspeed':-0.7,'rot0':1.2,'fill':(180,150,120),'edge':(240,210,170),'width':3},
    {'n':5,'cx':-0.72,'cy':0.60,'r':0.09,'driftx':0.07,'drifty':-0.04,'rotspeed':0.6,'rot0':2.1,'fill':(130,140,160),'edge':(200,210,230),'width':2},
    {'n':3,'cx':0.74,'cy':0.62,'r':0.12,'driftx':-0.06,'drifty':-0.05,'rotspeed':-0.8,'rot0':0.7,'fill':(160,140,130),'edge':(230,200,180),'width':3},
  ],
  'traveller':{'present':False,'size':1.0,'pos':(0.0,0.55),'orb_flare':1.0,'rim':C(0.35,0.85,1.0)},
  'camera':{'zoom0':1.02,'zoom1':1.08,'pan_amp':0.03},
  'stars':0.9,
  'comet':False,
  'lens_flare':False,
  'fade_end':False,
 },
 {
  'name':'chrome_geometry',
  'nebula':{'colors':[C(0.28,0.10,0.50),C(0.72,0.18,0.55),C(0.95,0.35,0.75),C(0.08,0.03,0.16)],'scale':1.05,'uscale':1.0,'vscale':1.0,'speed':0.9,'gain':0.72,'floor':0.04},
  'sigil':{'mode':'subtle','scale':0.32,'center':(0.45,-0.55),'rot_speed':0.25,'colors':[CYAN,BLUE],'intensity':0.45},
  'chrome':[
    {'n':6,'cx':-0.45,'cy':-0.35,'r':0.20,'driftx':0.55,'drifty':0.45,'rotspeed':0.35,'rot0':0.0,'fill':(150,160,175),'edge':(220,230,245),'width':3},
    {'n':4,'cx':0.10,'cy':0.05,'r':0.17,'driftx':0.40,'drifty':0.50,'rotspeed':-0.42,'rot0':1.0,'fill':(180,150,120),'edge':(240,210,170),'width':3},
    {'n':3,'cx':0.55,'cy':0.35,'r':0.14,'driftx':0.35,'drifty':0.55,'rotspeed':0.28,'rot0':2.0,'fill':(130,140,160),'edge':(200,210,230),'width':2},
  ],
  'traveller':{'present':False,'size':1.0,'pos':(0.0,0.55),'orb_flare':1.0,'rim':C(0.35,0.85,1.0)},
  'camera':{'zoom0':1.0,'zoom1':1.10,'pan_amp':0.04},
  'stars':0.85,
  'comet':False,
  'lens_flare':True,
  'fade_end':False,
 },
 {
  'name':'portal_gate',
  'nebula':{'colors':[GOLD,VIO,MAG,DEEP],'scale':0.95,'uscale':1.0,'vscale':1.0,'speed':1.15},
  'sigil':{'mode':'portal','scale':1.45,'center':(0.0,0.0),'rot_speed':0.6,'colors':[GOLD,VIO],'intensity':1.0},
  'chrome':[],
  'traveller':{'present':False,'size':1.0,'pos':(0.0,0.55),'orb_flare':1.0,'rim':C(0.35,0.85,1.0)},
  'camera':{'zoom0':1.0,'zoom1':1.65,'pan_amp':0.02},
  'stars':0.7,
  'comet':False,
  'lens_flare':False,
  'fade_end':False,
 },
 {
  'name':'deep_space_vista',
  'nebula':{'colors':[NAVY,C(0.06,0.05,0.18),C(0.12,0.30,0.45),C(0.02,0.02,0.06)],'scale':0.85,'uscale':0.6,'vscale':2.4,'speed':0.7,'gain':0.50,'floor':0.02},
  'sigil':{'mode':'constellation','scale':0.22,'center':(0.52,-0.62),'rot_speed':0.2,'colors':[CYAN,GOLD],'intensity':0.6},
  'chrome':[],
  'traveller':{'present':False,'size':1.0,'pos':(0.0,0.55),'orb_flare':1.0,'rim':C(0.35,0.85,1.0)},
  'camera':{'zoom0':1.05,'zoom1':0.98,'pan_amp':0.08},
  'stars':1.6,
  'comet':True,
  'lens_flare':False,
  'fade_end':False,
 },
 {
  'name':'traveller_return',
  'nebula':{'colors':[MAG,VIO,GOLD,DEEP],'scale':1.25,'uscale':1.0,'vscale':1.0,'speed':1.6},
  'sigil':{'mode':'standard','scale':0.72,'center':(0.0,-0.05),'rot_speed':0.5,'colors':[GOLD,MAG],'intensity':0.9},
  'chrome':[],
  'traveller':{'present':True,'size':1.25,'pos':(0.0,0.48),'orb_flare':1.0,'rim':C(1.0,0.7,0.35)},
  'camera':{'zoom0':1.0,'zoom1':1.08,'pan_amp':0.06},
  'stars':1.05,
  'comet':False,
  'lens_flare':False,
  'fade_end':True,
 },
]

def norm01(a):
    return np.clip(a*0.5 + 0.5, 0.0, 1.0)

def fbm(px, py, t, seed=0, octaves=5):
    val = np.zeros_like(px)
    amp = 1.0
    freq = 1.0
    for o in range(octaves):
        ang = seed + o*1.7
        ca, sa = math.cos(ang), math.sin(ang)
        rx = (px*ca - py*sa)*freq
        ry = (px*sa + py*ca)*freq
        n = (np.sin(rx*2.1 + t*0.12*(o+1) + seed) +
             np.sin(ry*2.9 - t*0.09*(o+1) + seed*0.5) +
             np.sin((rx+ry)*1.6 + t*0.07) ) / 3.0
        val = val + n*amp
        amp *= 0.52
        freq *= 2.05
    return val

def upscale_arr(a):
    mn = a.min(); mx = a.max()
    if mx-mn < 1e-9:
        arr = np.zeros_like(a)
    else:
        arr = (a-mn)/(mx-mn)
    img = Image.fromarray((np.clip(arr,0,1)*255).astype(np.uint8))
    img = img.resize((W,H), Image.BILINEAR)
    return np.asarray(img).astype(np.float32)/255.0

def render_nebula(t, shot, pan_x, pan_y, zoom, sp):
    nc = sp['nebula']
    colors = nc['colors']
    primary, secondary, accent, deep = colors
    scale = nc['scale']
    us = nc['uscale']
    vs = nc['vscale']
    speed = nc['speed']
    u = (lX - pan_x) * zoom * scale * us + t*0.04*speed
    v = (lY - pan_y) * zoom * scale * vs + t*0.025*speed
    n1 = fbm(u, v, t*speed, seed=shot*0.7, octaves=5)
    n2 = fbm(u*1.35 + 3.1, v*1.35 - 2.2, t*0.7*speed, seed=shot*0.7+4.0, octaves=4)
    n3 = fbm(u*0.6, v*0.6, t*0.4*speed, seed=1.0, octaves=3)
    a = norm01(n1)
    b = norm01(n2)
    c = norm01(n3)
    base = a[:,:,None]*primary[None,None,:] + (1-a)[:,:,None]*secondary[None,None,:]
    high = (b*0.7 + c*0.3)
    base = base*(1-0.35*high[:,:,None]) + accent[None,None,:]*0.35*high[:,:,None]
    goldmask = np.clip((a-0.65)* (b-0.6)*4.0, 0,1)
    base = base + GOLD[None,None,:]*0.6*goldmask[:,:,None]
    dens = np.clip(a*0.6 + c*0.4, 0,1)
    base = base * (0.55 + 0.55*dens)[:,:,None]
    base = base * (0.85 + 0.15*c)[:,:,None] + deep[None,None,:]*0.05
    gain = nc.get('gain', 1.0)
    floor = nc.get('floor', 0.06)
    base = np.clip(base*1.4*gain + floor, 0, 1)
    img = Image.fromarray((base*255).astype(np.uint8))
    img = img.resize((W,H), Image.BILINEAR)
    return np.asarray(img).astype(np.float32)/255.0

def render_stars(img, t, pan_x, pan_y, zoom, sp):
    star_layer = np.zeros((H,W), dtype=np.float32)
    mult = sp.get('stars',1.0)
    for (sx,sy,sb,par,layer) in stars:
        ox = pan_x*par*0.6 + t*0.018*par
        oy = pan_y*par*0.6 + t*0.014*par
        tw = 0.5 + 0.5*np.sin(t*1.6 + sx*9.0 + sy*6.0 + layer)
        px = ((sx + ox)*0.5 + 0.5)*W
        py = ((sy + oy)*0.5 + 0.5)*H
        px = px % W
        py = py % H
        bright = sb*tw*(0.75 + 0.25*layer/2.0)*mult
        ix = np.clip(px.astype(np.int32), 0, W-1)
        iy = np.clip(py.astype(np.int32), 0, H-1)
        np.add.at(star_layer, (iy, ix), bright)
        ix2 = np.clip(ix+1, 0, W-1)
        iy2 = np.clip(iy+1, 0, H-1)
        np.add.at(star_layer, (iy, ix2), bright*0.45)
        np.add.at(star_layer, (iy2, ix), bright*0.45)
        np.add.at(star_layer, (iy2, ix2), bright*0.2)
    si = Image.fromarray((np.clip(star_layer*140,0,255)).astype(np.uint8))
    si_small = si.resize((W//4,H//4), Image.BILINEAR)
    si_small = si_small.filter(ImageFilter.GaussianBlur(1.2))
    si_big = si_small.resize((W,H), Image.BILINEAR)
    g = np.asarray(si_big).astype(np.float32)/255.0
    sl = star_layer[:,:,None]
    gl = g[:,:,None]
    color = sl*np.array([0.85,0.9,1.0],dtype=np.float32) + gl*np.array([0.5,0.6,0.85],dtype=np.float32)*0.5
    img = img + color*0.9
    return np.clip(img,0,1)

def sdf_segment(px, py, ax, ay, bx, by):
    vx, vy = bx-ax, by-ay
    wx, wy = px-ax, py-ay
    c1 = wx*vx + wy*vy
    c2 = vx*vx + vy*vy + 1e-12
    tclip = np.clip(c1/c2, 0.0, 1.0)
    qx = ax + tclip*vx
    qy = ay + tclip*vy
    return np.sqrt((px-qx)**2 + (py-qy)**2)

def render_sigils(img, t, shot, local, sp):
    sig = sp['sigil']
    mode = sig['mode']
    scale = sig['scale']
    cx, cy = sig['center']
    intensity = sig['intensity']
    colors = sig['colors']
    col_a, col_b = colors[0], colors[1]
    rot_speed = sig['rot_speed']
    if mode == 'none':
        return img
    # transform to sigil space
    sx = (lX - cx) / scale
    sy = (lY - cy) / scale
    rr = np.sqrt(sx*sx + sy*sy)
    if mode == 'portal':
        R = 0.62
        rot = t*rot_speed + shot*0.5
        Nticks = 36
        period = 2*math.pi/Nticks
        ang = np.arctan2(sy, sx)
        a_rel = (ang - rot) % period
        tick_dist = np.minimum(a_rel, period - a_rel)
        window = np.exp(-(tick_dist/(period*0.16))**2)
        radial = np.abs(rr - R)
        glow_lr = np.exp(-(radial/0.012)**2) * window
        glow_lr = glow_lr + np.exp(-(np.abs(rr-R*0.78)/0.010)**2)*0.35
        # color shift
        mixc = col_a*(1-local) + col_b*local
        glow = upscale_arr(glow_lr)
        img = img + glow[:,:,None]*mixc[None,None,:]*0.9*intensity
        # outer haze
        haze_lr = np.exp(-((rr-R)**2)/0.02)
        haze = upscale_arr(haze_lr)
        img = img + haze[:,:,None]*col_b[None,None,:]*0.25*intensity
        return np.clip(img,0,1)
    if mode == 'constellation':
        # several small sigils
        positions = [(0.0,0.0), (0.9,0.5), (-0.8,0.7), (0.6,-0.9), (-0.5,-0.6)]
        for (px,py) in positions:
            ss = scale
            lsx = (lX - (cx+px*scale*0.8)) / ss
            lsy = (lY - (cy+py*scale*0.8)) / ss
            lrr = np.sqrt(lsx*lsx+lsy*lsy)
            d1 = np.abs(lrr - 0.30)
            g1 = np.exp(-(d1/0.012)**2)
            g = upscale_arr(g1)
            img = img + g[:,:,None]*col_a[None,None,:]*0.5*intensity
        return np.clip(img,0,1)
    # standard rings/triangle/arcs
    d1 = np.abs(rr - 0.32)
    glow1_lr = np.exp(-(d1/0.012)**2)
    d2 = np.abs(np.sqrt((sx*0.9)**2+(sy*1.1)**2) - 0.48)
    glow2_lr = np.exp(-(d2/0.010)**2)
    tri_rot = -t*rot_speed + shot*1.2
    Rtri = 0.22
    verts = []
    for k in range(3):
        ang = tri_rot + k*2*math.pi/3
        verts.append((Rtri*math.cos(ang), Rtri*math.sin(ang)))
    dtri = np.full_like(lX, 1e9)
    for k in range(3):
        ax,ay = verts[k]
        bx,by = verts[(k+1)%3]
        seg = sdf_segment(sx, sy, ax, ay, bx, by)
        dtri = np.minimum(dtri, seg)
    glow_tri_lr = np.exp(-(dtri/0.011)**2)
    ang = np.arctan2(sy, sx)
    arc_r = 0.62
    darc_r = np.abs(rr - arc_r)
    arc_rot = t*rot_speed*0.5 + shot*0.5
    period = math.pi/3
    a_rel = (ang - arc_rot) % period
    window = np.clip(np.cos((a_rel - period/2)*3.0), 0,1)**2
    glow_arc_lr = np.exp(-(darc_r/0.010)**2) * window
    glow1 = upscale_arr(glow1_lr)
    glow2 = upscale_arr(glow2_lr)
    glow_tri = upscale_arr(glow_tri_lr)
    glow_arc = upscale_arr(glow_arc_lr)
    add = (glow1[:,:,None]*col_a*0.9 +
           glow2[:,:,None]*col_b*0.7 +
           glow_tri[:,:,None]*col_a*0.6 +
           glow_arc[:,:,None]*col_b*0.5)
    pulse = 0.85 + 0.15*np.sin(t*0.8+shot)
    # macro boost
    if mode == 'macro':
        add = add*1.15
    img = img + add*pulse*intensity
    return np.clip(img,0,1)

def render_chrome(img, t, shot, local, sp):
    layer = Image.new('RGB', (W,H), (0,0,0))
    draw = ImageDraw.Draw(layer)
    def poly(cx, cy, r, n, rot):
        pts=[]
        for k in range(n):
            ang = rot + k*2*math.pi/n
            x = cx + r*math.cos(ang)
            y = cy + r*math.sin(ang)
            pts.append((int((x*0.5+0.5)*W), int((y*0.5+0.5)*H)))
        return pts
    for item in sp.get('chrome',[]):
        cx = item['cx'] + item.get('driftx',0)*local
        cy = item['cy'] + item.get('drifty',0)*local
        r = item['r']
        rot = t*item['rotspeed'] + item.get('rot0',0)
        pts = poly(cx, cy, r, item['n'], rot)
        draw.polygon(pts, fill=item['fill'])
        draw.line(pts+[pts[0]], fill=item['edge'], width=item.get('width',3))
    arr = np.asarray(layer).astype(np.float32)/255.0
    img = img + arr*0.55
    # specular glow
    for item in sp.get('chrome',[]):
        cx = item['cx'] + item.get('driftx',0)*local
        cy = item['cy'] + item.get('drifty',0)*local
        gg_lr = np.exp(-(((lX-cx)**2+(lY-cy)**2)/0.04))
        gg = upscale_arr(gg_lr)
        img = img + gg[:,:,None]*np.array([0.6,0.65,0.75],dtype=np.float32)*0.25
    if sp.get('lens_flare'):
        # subtle flare on brightest/first chrome
        if sp.get('chrome'):
            item = sp['chrome'][0]
            cx = item['cx'] + item.get('driftx',0)*local
            cy = item['cy'] + item.get('drifty',0)*local
            gg_lr = np.exp(-(((lX-cx)**2+(lY-cy)**2)/0.015))
            gg = upscale_arr(gg_lr)
            img = img + gg[:,:,None]*np.array([1.0,0.95,0.8],dtype=np.float32)*0.35
            # streak
            segd = sdf_segment(lX,lY,cx-0.4,cy,cx+0.4,cy)
            streak_lr = np.exp(-(segd/0.006)**2)*0.25
            streak = upscale_arr(streak_lr)
            img = img + streak[:,:,None]*np.array([1.0,0.95,0.8],dtype=np.float32)*0.2
    return np.clip(img,0,1)

def render_traveller(img, t, local, shot, sp):
    tr = sp['traveller']
    if not tr.get('present',False):
        return img
    size = tr.get('size',1.0)
    base_x = tr['pos'][0]
    base_y = tr['pos'][1]
    sway = 0.015*math.sin(t*0.6)
    hood_cx = base_x + sway
    hood_cy = -0.05
    def to_px(x,y):
        return (int((x*0.5+0.5)*W), int((y*0.5+0.5)*H))
    # mask image (shape only)
    mask_img = Image.new('L', (W,H), 0)
    mdraw = ImageDraw.Draw(mask_img)
    hr = 0.11*size
    x0,y0 = to_px(hood_cx-hr, hood_cy-hr)
    x1,y1 = to_px(hood_cx+hr, hood_cy+hr)
    mdraw.ellipse([x0,y0,x1,y1], fill=255)
    top = 0.06*size; bot = 0.22*size
    body_pts = [
        to_px(hood_cx-top, hood_cy+0.08),
        to_px(hood_cx+top, hood_cy+0.08),
        to_px(hood_cx+bot, base_y),
        to_px(hood_cx-bot, base_y),
    ]
    mdraw.polygon(body_pts, fill=255)
    # staff is not part of dark silhouette mask (thin line)
    mask_arr = np.asarray(mask_img).astype(np.float32)/255.0
    img = img*(1 - mask_arr[:,:,None]*0.96)
    # rim light along edge
    mb = mask_img.filter(ImageFilter.GaussianBlur(2.0))
    mb_arr = np.asarray(mb).astype(np.float32)/255.0
    edge = np.clip(mb_arr - mask_arr*0.75, 0.0, 1.0)
    rim_color = tr.get('rim', C(0.35,0.85,1.0))
    img = img + edge[:,:,None]*rim_color[None,None,:]*0.9
    # draw dark body into a separate visual layer? The mask already darkened; add subtle shading
    # staff line (dark)
    layer = Image.new('RGB', (W,H), (0,0,0))
    draw = ImageDraw.Draw(layer)
    staff_x = hood_cx + 0.18*size
    staff_top_y = hood_cy - 0.55*size
    staff_bot_y = base_y + 0.05*size
    p0 = to_px(staff_x, staff_top_y)
    p1 = to_px(staff_x, staff_bot_y)
    draw.line([p0,p1], fill=(35,25,18), width=max(2,int(6*size)))
    arr = np.asarray(layer).astype(np.float32)/255.0
    # only darken where staff (nonzero)
    staff_mask = (np.sum(arr,axis=2) > 0.05).astype(np.float32)
    img = img*(1 - staff_mask[:,:,None]*0.85)
    # orb glow
    orb_flare = tr.get('orb_flare',1.0)
    if shot == 5:
        orb_flare = orb_flare*(1.0 + 1.4*local)
    orb_lr = np.exp(-(((lX-staff_x)**2+(lY-staff_top_y)**2)/(0.0025*size*size)))
    orb = upscale_arr(orb_lr)*orb_flare
    img = img + orb[:,:,None]*np.array([1.0,0.85,0.5],dtype=np.float32)*1.2
    # staff glow
    segd_lr = sdf_segment(lX, lY, staff_x, staff_top_y, staff_x, staff_bot_y)
    staffglow_lr = np.exp(-(segd_lr/0.012)**2)*0.35
    staffglow = upscale_arr(staffglow_lr)
    img = img + staffglow[:,:,None]*np.array([0.9,0.7,0.35],dtype=np.float32)*0.6
    return np.clip(img,0,1)

def render_comet(img, t, sp):
    if not sp.get('comet',False):
        return img
    # moving streak
    phase = (t % 8)/8.0
    x0 = -0.9 + 0.3*phase
    y0 = -0.7 + 0.2*phase
    x1 = x0 + 0.6
    y1 = y0 + 0.5
    segd_lr = sdf_segment(lX, lY, x0, y0, x1, y1)
    glow_lr = np.exp(-(segd_lr/0.007)**2)
    glow = upscale_arr(glow_lr)
    img = img + glow[:,:,None]*np.array([0.7,0.85,1.0],dtype=np.float32)*0.7
    head_lr = np.exp(-(((lX-x1)**2+(lY-y1)**2)/0.0012))
    head = upscale_arr(head_lr)
    img = img + head[:,:,None]*np.array([1.0,1.0,1.0],dtype=np.float32)*1.1
    return np.clip(img,0,1)

def synthesize_audio(path):
    sr = 44100
    N = sr*DUR
    t = np.arange(N, dtype=np.float64)/sr
    chords_midi = [
        [45,48,52,55],
        [43,47,50,54],
        [40,43,47,50],
        [47,50,54,57],
        [45,48,52,55],
        [38,42,45,48],
    ]
    seg_len = N // len(chords_midi)
    pad = np.zeros(N, dtype=np.float64)
    for ci, chord in enumerate(chords_midi):
        freqs = [440.0*2**((m-69)/12.0) for m in chord]
        start = ci*seg_len
        end = start+seg_len if ci < len(chords_midi)-1 else N
        L = end-start
        tt = np.arange(L)/sr
        fade = 1.5
        env = np.ones(L)
        fi = int(fade*sr)
        if fi > L//2: fi = L//2
        env[:fi] = 0.5*(1-np.cos(np.pi*np.arange(fi)/fi))
        env[-fi:] = 0.5*(1+np.cos(np.pi*np.arange(fi)/fi))
        sig = np.zeros(L)
        for f in freqs:
            for det in (-0.004, 0.0, 0.004):
                ff = f*(1+det)
                sig += (np.sin(2*np.pi*ff*tt)*0.6 +
                        np.sin(2*np.pi*ff*2*tt)*0.25 +
                        np.sin(2*np.pi*ff*3*tt)*0.12) / len(freqs)
        sig *= env
        pad[start:end] += sig
    bass = np.sin(2*np.pi*55.0*t)*0.25 + np.sin(2*np.pi*110.0*t)*0.08
    bass_env = np.clip(t/3.0,0,1)*np.clip((DUR-t)/3.0,0,1)
    bass = bass*bass_env
    shim = np.sin(2*np.pi*2200.0*t + np.sin(2*np.pi*0.3*t)*2.0)*0.06
    shim += np.sin(2*np.pi*3300.0*t + np.sin(2*np.pi*0.21*t)*1.5)*0.04
    shim_env = np.clip(t/5.0,0,1)*np.clip((DUR-t)/4.0,0,1)
    shim = shim*shim_env*0.5
    mix = pad*0.55 + bass + shim
    delay = int(0.32*sr)
    buf = np.zeros(delay)
    out = np.zeros(N)
    fb = 0.38
    wet = 0.32
    for i in range(N):
        d = buf[i % delay]
        out[i] = mix[i] + wet*d
        buf[i % delay] = mix[i] + fb*d
    fadein = np.clip(t/2.0,0,1)
    fadeout = np.clip((DUR-t)/2.0,0,1)
    out = out*fadein*fadeout
    peak = np.max(np.abs(out))
    if peak>0: out = out/peak*0.85
    with wave.open(path,'w') as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(sr)
        data = (out*32767).astype(np.int16)
        w.writeframes(data.tobytes())

def main():
    video_noaudio = os.path.join(BASE, 'video_noaudio.mp4')
    video_final = os.path.join(BASE, 'video.mp4')
    audio_wav = os.path.join(BASE, 'audio_tmp.wav')
    print('synthesizing audio...', file=sys.stderr, flush=True)
    synthesize_audio(audio_wav)
    cmd = ['ffmpeg','-y','-f','rawvideo','-pix_fmt','rgb24','-s',f'{OUT_W}x{OUT_H}','-r',str(FPS),'-i','pipe:0',
           '-c:v','libx264','-preset','fast','-crf','18','-pix_fmt','yuv420p','-movflags','+faststart',
           video_noaudio]
    proc = subprocess.Popen(cmd, stdin=subprocess.PIPE)
    t0 = time.time()
    for i in range(NFRAMES):
        shot = shot_of(i)
        sp = SHOTS[shot]
        local = (i - shot*SHOT_LEN)/SHOT_LEN
        t = i/FPS
        cam = sp['camera']
        zoom = cam['zoom0'] + (cam['zoom1']-cam['zoom0'])*local
        pan_x = cam['pan_amp']*math.sin(2*math.pi*local + shot*1.2) + 0.02*math.sin(t*0.3)
        pan_y = cam['pan_amp']*0.7*math.cos(2*math.pi*local*0.7 + shot*0.5) + 0.015*math.sin(t*0.25)
        frame = render_nebula(t, shot, pan_x, pan_y, zoom, sp)
        frame = render_stars(frame, t, pan_x, pan_y, zoom, sp)
        frame = render_sigils(frame, t, shot, local, sp)
        frame = render_chrome(frame, t, shot, local, sp)
        frame = render_traveller(frame, t, local, shot, sp)
        frame = render_comet(frame, t, sp)
        grain = np.random.normal(0.0, 0.012, (H,W,1)).astype(np.float32)
        frame = frame + grain
        frame = frame * VIGNETTE
        frame = 0.5 + 0.5*np.tanh((frame - 0.5)*2.6)/np.tanh(1.3)
        frame = np.clip(frame, 0.0, 1.0)
        lum = frame.mean(axis=2, keepdims=True)
        frame = np.clip(lum + (frame - lum)*1.25, 0.0, 1.0)
        bright = np.clip(frame - 0.65, 0, 1)
        bimg = Image.fromarray((bright*255).astype(np.uint8))
        bimg = bimg.resize((W//4,H//4), Image.BILINEAR)
        bimg = bimg.filter(ImageFilter.GaussianBlur(3))
        bimg = bimg.resize((W,H), Image.BILINEAR)
        bloom = np.asarray(bimg).astype(np.float32)/255.0*0.18
        frame = np.clip(frame + bloom, 0, 1)
        if shot == 5 and local > 0.875:
            fade = 1.0 - (local-0.875)/0.125
            frame = frame*fade
        u8 = (frame*255).astype(np.uint8)
        im = Image.fromarray(u8).resize((OUT_W, OUT_H), Image.BILINEAR)
        proc.stdin.write(np.asarray(im).tobytes())
        if i % 60 == 0:
            print(f'frame {i}/{NFRAMES} ({time.time()-t0:.1f}s)', file=sys.stderr, flush=True)
    proc.stdin.close()
    proc.wait()
    if proc.returncode != 0:
        print('ffmpeg video failed', file=sys.stderr); sys.exit(1)
    cmd2 = ['ffmpeg','-y','-i',video_noaudio,'-i',audio_wav,'-c:v','copy','-c:a','aac','-b:a','128k','-shortest',video_final]
    subprocess.run(cmd2, check=True)
    for f in (video_noaudio, audio_wav):
        try: os.remove(f)
        except OSError: pass
    print(video_final, flush=True)

if __name__ == '__main__':
    main()
