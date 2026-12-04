import random, math
OUT="/home/claude/work/Nouveau dossier (2)/public/assets/backgrounds/"
W,H=1600,1000
def svg(body,defs=""):
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMid slice">{("<defs>"+defs+"</defs>") if defs else ""}{body}</svg>'
def rect(x,y,w,h): return f"M{x:.0f} {y:.0f}h{w:.0f}v{h:.0f}h{-w:.0f}z"
def polar(cx,cy,r,a): return cx+r*math.cos(a), cy+r*math.sin(a)
def wedge(cx,cy,r0,r1,a0,a1):
    x0,y0=polar(cx,cy,r1,a0); x1,y1=polar(cx,cy,r1,a1); x2,y2=polar(cx,cy,r0,a1); x3,y3=polar(cx,cy,r0,a0)
    return f"M{x0:.1f} {y0:.1f}A{r1} {r1} 0 0 1 {x1:.1f} {y1:.1f}L{x2:.1f} {y2:.1f}A{r0} {r0} 0 0 0 {x3:.1f} {y3:.1f}z"

# ───────────────── LIBRARY ─────────────────
def library():
    r=random.Random(7)
    pal=["#6b2f2a","#34493a","#8a6a35","#2f3b52","#b9a77f","#4a3326","#5b4a6b","#7a5a3a","#3e5a58"]
    out=['<path fill="#14110d" d="M0 0h1600v1000H0z"/>']
    # back wall panelling
    out.append('<path fill="#1a1612" d="M0 0h1600v70H0z"/><path stroke="#3a2e20" stroke-width="3" d="M0 70h1600"/>')
    bays=[(0,560),(1040,1600)]
    books={c:[] for c in pal}; bands=[]; boards=[]
    rows=6; rowh=118; top=110
    for (x0,x1) in bays:
        for rw in range(rows):
            y=top+rw*rowh+rowh   # shelf board y
            boards.append(rect(x0,y,x1-x0,10))
            x=x0+6
            while x<x1-30:
                if r.random()<0.07: x+=r.randint(16,44); continue
                w=r.randint(13,30); h=r.randint(70,rowh-14)
                c=r.choice(pal); books[c].append(rect(x,y-h,w,h))
                if r.random()<.6: bands.append(rect(x+1,y-h+14,w-2,3))
                x+=w+1
    for c,p in books.items(): out.append(f'<path fill="{c}" d="{"".join(p)}"/>')
    out.append(f'<path fill="#d1b27a" fill-opacity=".45" d="{"".join(bands)}"/>')
    out.append(f'<path fill="#2b2218" d="{"".join(boards)}"/>')
    # bay uprights
    out.append('<path fill="#2b2218" d="M0 110h14v738H0zM546 110h14v738h-14zM1040 110h14v738h-14zM1586 110h14v738h-14z"/>')
    # arched window
    out.append('<path fill="#2b2218" d="M590 150v700h420V150a210 210 0 0 0-420 0z"/>')
    out.append('<path fill="#1e2a33" d="M612 160v670h376V160a188 188 0 0 0-376 0z"/>')
    out.append('<circle cx="860" cy="250" r="30" fill="#cfd5d6" fill-opacity=".45"/>')
    out.append('<path fill="none" stroke="#2b2218" stroke-width="8" d="M800 -30V830M612 330H988M612 560H988"/>')
    # ladder
    out.append('<path stroke="#4a3624" stroke-width="10" d="M470 150 330 860M520 150 380 860"/><path stroke="#4a3624" stroke-width="6" d="'+"".join(f"M{478-14*i*0.9+ (i*0):.0f} {200+i*72}l54 0" for i in range(0)) +'"/>')
    out.append('<path stroke="#4a3624" stroke-width="7" d="'+"".join(f"M{470-(i*17.6):.0f} {170+i*69}H{520-(i*17.6):.0f}" for i in range(10))+'"/>')
    # floor
    out.append('<path fill="#1b150f" d="M0 848h1600v152H0z"/><path stroke="#2d2318" stroke-width="3" d="M0 848h1600M0 890h1600M0 940h1600"/>')
    out.append('<path stroke="#2d2318" stroke-width="3" d="'+"".join(f"M{x} 848L{int(800+(x-800)*1.9)} 1000" for x in range(0,1700,100))+'"/>')
    # moonlight slab on floor (flat)
    out.append('<path fill="#9fb0b8" fill-opacity=".10" d="M640 860h320l120 140H520z"/>')
    # reading table + lamp (right)
    out.append('<path fill="#3a2a1a" d="M1090 830h420v22h-420z"/><path fill="#2b1f14" d="M1110 852h22v148h-22zM1468 852h22v148h-22z"/>')
    out.append('<path fill="#244a3c" d="M1262 770h60a30 30 0 0 0-30-34 30 30 0 0 0-30 34z"/><path fill="#c9a24a" d="M1288 770h8v60h-8z"/><path fill="#c9a24a" d="M1270 826h44v6h-44z"/>')
    out.append('<path fill="#e5b86f" fill-opacity=".14" d="M1262 772h60l90 90h-240z"/>')
    out.append('<path fill="#6b2f2a" d="M1130 806h90v24h-90z"/><path fill="#2f3b52" d="M1138 788h76v18h-76z"/><path fill="#d8c9a3" d="M1360 812h92l-10 18h-92z"/>')
    return svg("".join(out))

# ───────────────── CASINO ─────────────────
def casino():
    r=random.Random(11)
    out=['<path fill="#1c0c0b" d="M0 0h1600v1000H0z"/>']
    out.append('<path fill="#230f0d" d="'+"".join(rect(x,0,40,760) for x in range(0,1600,80))+'"/>')
    # diamond damask
    out.append('<path fill="#d9b25a" fill-opacity=".07" d="'+"".join(f"M{x} {y-14}l10 14-10 14-10-14z" for y in range(70,760,70) for x in range(40,1600,80))+'"/>')
    # marquee
    out.append('<path fill="#120706" d="M0 0h1600v78H0z"/><path stroke="#d9b25a" stroke-opacity=".6" stroke-width="3" d="M0 78h1600"/>')
    b1="";b2=""
    for i,x in enumerate(range(24,1600,48)):
        (b1 if i%2==0 else b2)
        if i%2==0: b1+=f"M{x-7} 39a7 7 0 1 0 14 0a7 7 0 1 0-14 0"
        else: b2+=f"M{x-7} 39a7 7 0 1 0 14 0a7 7 0 1 0-14 0"
    out.append(f'<path fill="#e5c06a" d="{b1}"/><path fill="#6b4a22" d="{b2}"/>')
    # slot machines
    def slot(x,y,w=190,h=420,tint="#5a1b17"):
        o=f'<path fill="{tint}" d="{rect(x,y,w,h)}"/><path fill="#d9b25a" fill-opacity=".5" d="{rect(x,y,w,10)}"/>'
        o+=f'<path fill="#0e0807" d="{rect(x+20,y+50,w-40,120)}"/>'
        rw=(w-60)/3
        for i in range(3):
            rx=x+26+i*(rw+4)
            o+=f'<path fill="#e9dcc0" d="{rect(rx,y+58,rw,104)}"/>'
            k=(i+int(x))%3
            cx,cy=rx+rw/2,y+110
            if k==0: o+=f'<circle cx="{cx:.0f}" cy="{cy}" r="16" fill="#9b2a22"/>'
            elif k==1: o+=f'<path fill="#14110c" d="M{cx:.0f} {cy-18}l16 18-16 18-16-18z"/>'
            else: o+=f'<path fill="#2f6b4a" d="{rect(cx-16,cy-8,32,16)}"/>'
        o+=f'<path fill="#0e0807" d="{rect(x+30,y+210,w-60,16)}"/><path fill="#d9b25a" fill-opacity=".6" d="{rect(x+40,y+260,w-80,70)}"/>'
        o+=f'<path fill="#3a1411" d="{rect(x+w,y+60,14,14)}"/><path stroke="#8a2a22" stroke-width="8" d="M{x+w+7} {y+66}V{y+8}"/><circle cx="{x+w+7}" cy="{y+6}" r="12" fill="#b53a2f"/>'
        return o
    for i,x in enumerate((-60,170)): out.append(slot(x,380,tint=["#4a1714","#3d1311"][i]))
    for i,x in enumerate((1220,1450)): out.append(slot(x,380,tint=["#3d1311","#4a1714"][i]))
    # roulette wheel
    cx,cy=800,400
    out.append(f'<circle cx="{cx}" cy="{cy}" r="262" fill="#2a1a10"/><circle cx="{cx}" cy="{cy}" r="250" fill="#c9a24a" fill-opacity=".85"/><circle cx="{cx}" cy="{cy}" r="238" fill="#1a1008"/>')
    n=37; reds={1,3,5,7,9,12,14,16,18,19,21,23,25,27,30,32,34,36}
    wr="";wb="";wg=""
    for i in range(n):
        a0=-math.pi/2+i*2*math.pi/n; a1=a0+2*math.pi/n
        p=wedge(cx,cy,150,230,a0,a1)
        if i==0: wg+=p
        elif i in reds: wr+=p
        else: wb+=p
    out.append(f'<path fill="#8c2a22" d="{wr}"/><path fill="#0f0d0d" d="{wb}"/><path fill="#2f6b4a" d="{wg}"/>')
    out.append(f'<circle cx="{cx}" cy="{cy}" r="150" fill="#2a1a10"/><circle cx="{cx}" cy="{cy}" r="138" fill="#c9a24a" fill-opacity=".8"/><circle cx="{cx}" cy="{cy}" r="126" fill="#3a2418"/>')
    sp=""
    for k in range(4):
        a=k*math.pi/2+math.pi/4; x,y=polar(cx,cy,120,a); sp+=f"M{cx} {cy}L{x:.0f} {y:.0f}"
    out.append(f'<path stroke="#c9a24a" stroke-width="10" d="{sp}"/><circle cx="{cx}" cy="{cy}" r="26" fill="#c9a24a"/><circle cx="{cx}" cy="{cy}" r="10" fill="#2a1a10"/>')
    # felt table
    out.append('<path fill="#2a1a10" d="M280 760h1040l180 240H100z"/><path fill="#0f3a2a" d="M310 772h980l160 228H150z"/><path stroke="#c9a24a" stroke-opacity=".6" stroke-width="4" d="M330 800h940l130 200H200z" fill="none"/>')
    # chips
    def stack(x,y,col,n):
        o=""
        for i in range(n):
            yy=y-i*12
            o+=f'<ellipse cx="{x}" cy="{yy+8}" rx="38" ry="12" fill="#00000055"/>' if i==0 else ""
            o+=f'<path fill="{col}" d="M{x-38} {yy-12}h76v12a38 12 0 0 1-76 0z"/><ellipse cx="{x}" cy="{yy-12}" rx="38" ry="12" fill="{col}"/><ellipse cx="{x}" cy="{yy-12}" rx="26" ry="8" fill="none" stroke="#efe6d0" stroke-opacity=".7" stroke-width="3" stroke-dasharray="6 6"/>'
        return o
    out.append(stack(560,930,"#9b2a22",6)+stack(640,950,"#14110c",4)+stack(960,940,"#e9dcc0",5)+stack(1050,925,"#c9a24a",7))
    # cards
    def card(x,y,rot,suit):
        o=f'<g transform="translate({x} {y}) rotate({rot})"><path fill="#ece0c6" d="M-46 -64h92v128h-92z"/>'
        col="#9b2a22" if suit in "hd" else "#14110c"
        if suit=="h": o+=f'<path fill="{col}" d="M0 22C-34 -2-26 -30 0 -12 26 -30 34 -2 0 22z"/>'
        if suit=="d": o+=f'<path fill="{col}" d="M0 -24l22 28-22 28-22-28z"/>'
        if suit=="s": o+=f'<path fill="{col}" d="M0 -26C-40 4-24 24-4 10L-10 30h20L4 10C24 24 40 4 0 -26z"/>'
        if suit=="c": o+=f'<circle cx="0" cy="-14" r="13" fill="{col}"/><circle cx="-14" cy="6" r="13" fill="{col}"/><circle cx="14" cy="6" r="13" fill="{col}"/><path fill="{col}" d="M-4 8h8l6 24h-20z"/>'
        return o+'</g>'
    out.append(card(790,880,-14,"s")+card(850,890,10,"h"))
    return svg("".join(out))

# ───────────────── CYBERPUNK ─────────────────
def city(seed,lit,colors,sign_cols,train,sky):
    r=random.Random(seed)
    out=[f'<path fill="url(#sky)" d="M0 0h1600v1000H0z"/>']
    defs=f'<linearGradient id="sky" x2="0" y2="1"><stop stop-color="{sky[0]}"/><stop offset="1" stop-color="{sky[1]}"/></linearGradient>'
    out.append(f'<circle cx="1180" cy="250" r="190" fill="{sky[2]}"/>')
    layers=[("#10131f",300,620,0.55),("#0d101a",380,700,0.8),("#080a12",460,880,1.0)]
    wins={c:[] for c in colors}
    for li,(fill,tmin,base,wf) in enumerate(layers):
        x=-20; path=""
        while x<1620:
            w=r.randint(90,190); top=r.randint(tmin-160,tmin+120)
            if li==2: top=r.randint(260,560)
            path+=rect(x,top,w,H-top)
            if r.random()<.35: path+=rect(x+w*0.3,top-r.randint(20,60),w*0.4,60)  # roof block
            if r.random()<.5: path+=f"M{x+w/2:.0f} {top}v-{r.randint(40,110)}h3v{r.randint(40,110)}z"  # antenna
            # windows
            if li>0:
                for wy in range(top+22,880 if li==2 else 760,26):
                    for wx in range(int(x+12),int(x+w-14),20):
                        if r.random()<lit*wf:
                            wins[r.choice(colors)].append(rect(wx,wy,8,12))
            x+=w+r.randint(0,14)
        out.append(f'<path fill="{fill}" d="{path}"/>')
        if li==1: out.append(f'<path fill="none" d="" />')
        for c,p in wins.items():
            if p: out.append(f'<path fill="{c}" fill-opacity="{0.55+0.15*li:.2f}" d="{"".join(p)}"/>'); wins[c]=[]
    # signs
    sx=[(210,330,150,230),(980,300,210,150),(1360,420,120,260)]
    for (x,y,w,h) in sx:
        out.append(f'<path fill="#05060b" d="{rect(x,y,w,h)}"/>')
        for k,c in enumerate(sign_cols):
            out.append(f'<path fill="{c}" d="{rect(x+10,y+14+k*(h//3),w-20,(h//3)-26)}"/>')
    # rail / overpass
    out.append('<path fill="#05060b" d="M0 868h1600v22H0z"/><path fill="#05060b" d="'+"".join(rect(x,890,16,110) for x in range(40,1600,260))+'"/>')
    if train:
        t="";l=""
        for i in range(8):
            x=300+i*128; t+=rect(x,826,120,42)
            for j in range(4): l+=rect(x+10+j*28,836,18,14)
        out.append(f'<path fill="#14172a" d="{t}"/><path fill="{colors[0]}" fill-opacity=".8" d="{l}"/>')
    # street
    out.append('<path fill="#05060b" d="M0 890h1600v110H0z"/>')
    refl="".join(rect(x,900,6,r.randint(30,90)) for x in range(10,1600,r.randint(46,70)))
    out.append(f'<path fill="{colors[0]}" fill-opacity=".12" d="{refl}"/>')
    return svg("".join(out),defs)

open(OUT+"library-archive.svg","w").write(library())
open(OUT+"casino-present.svg","w").write(casino())
open(OUT+"cyberpunk-city.svg","w").write(city(5,0.16,["#4fd1c5","#4fd1c5","#d6409f","#e5a94a"],["#4fd1c5","#d6409f","#e5a94a"],True,("#0a0c16","#151a2c","#161c34")))
open(OUT+"cyberpunk-empty.svg","w").write(city(5,0.012,["#ef6a5a","#ef6a5a","#4fd1c5"],["#14172a","#14172a","#ef6a5a"],False,("#0b0c12","#14161f","#1a1c26")))
import os
for f in sorted(os.listdir(OUT)):
    if f.endswith(".svg"): print(f, os.path.getsize(OUT+f)//1024,"KB")
