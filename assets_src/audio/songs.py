import sys; sys.path.insert(0,'/home/claude/musica')
from chip import render, save
OUT='/home/claude/plata-o-lloro/public/assets/audio/aventura'
S={}
S['titulo']=dict(bpm=124,bass='walk',harm='arp',drums=['k.h.s.h.k.h.s.h.','k.h.s.h.kkh.s.hs'],
 chords='C G Am F C G F G F G Em Am Dm G C G7'.split(),
 mel=['E5/4 G5/4 C6/6 B5/2','A5/4 G5/4 D5/8','E5/4 A5/4 C6/4 B5/4','A5/6 G5/2 F5/8','E5/2 F5/2 G5/4 C6/4 E6/4','D6/6 C6/2 B5/8','A5/4 C6/4 F6/4 E6/4','D6/12 -/4',
      'C6/4 A5/4 F5/4 A5/4','B5/4 D6/4 G6/8','G6/4 E6/4 B5/4 E6/4','C6/8 A5/8','F5/4 A5/4 D6/4 F6/4','E6/4 D6/4 B5/8','C6/12 G5/4','D6/4 B5/4 G5/8'])
S['marxalenes']=dict(bpm=100,bass='pump',harm='stab',drums='k...s...k.k.s...',drumvol=0.35,
 chords='F Dm Bb C F Dm Gm C Bb C Am Dm Gm C F F'.split(),
 mel=['A4/2 C5/2 F5/4 E5/2 F5/2 G5/4','A5/6 F5/2 D5/8','D5/2 F5/2 Bb5/4 A5/2 G5/2 F5/4','G5/8 E5/4 C5/4','A4/2 C5/2 F5/4 E5/2 F5/2 A5/4','C6/6 A5/2 F5/8','Bb5/4 A5/4 G5/4 F5/4','E5/8 G5/8',
      'F5/4 D5/4 Bb4/4 D5/4','E5/4 G5/4 C6/8','C6/4 A5/4 E5/4 A5/4','F5/6 E5/2 D5/8','D5/2 E5/2 F5/4 G5/4 Bb5/4','A5/4 G5/4 E5/4 C5/4','F5/12 -/4','C5/4 E5/4 F5/4 G5/4'],
 leads=[('mel',0.25,0.22,0.008,0)])
S['ruta']=dict(bpm=136,bass='walk',harm='arp',drums='k.h.s.h.k.hks.hh',drumvol=0.42,
 chords='G D Em C G D C D Em C G D Em C D D'.split(),
 mel=['D5/2 G5/2 B5/4 A5/2 G5/2 D5/4','F#5/4 A5/4 D6/8','E5/2 G5/2 B5/4 G5/2 B5/2 E6/4','D6/4 C6/4 G5/8','B5/2 C6/2 D6/4 B5/4 G5/4','A5/4 F#5/4 D5/4 F#5/4','G5/4 E5/4 C5/4 E5/4','F#5/8 A5/8',
      'B5/4 G5/4 E5/4 G5/4','C6/4 E6/4 G6/8','D6/4 B5/4 G5/4 B5/4','A5/12 F#5/4','G5/2 A5/2 B5/4 E6/4 D6/4','C6/4 B5/4 G5/4 E5/4','F#5/4 A5/4 D6/4 C6/4','B5/4 A5/4 F#5/4 D5/4'])
S['combate_salvaje']=dict(bpm=164,bass='drive',harm='arp',drums='k.hhs.hhk.hks.hh',
 chords='Am Am F G Am Am F E F G Em Am Dm E Am E'.split(),
 mel=['A5/2 E5/2 A5/2 C6/2 B5/2 A5/2 E5/4','A5/2 B5/2 C6/2 D6/2 E6/4 C6/4','F6/4 E6/2 D6/2 C6/4 A5/4','B5/4 D6/4 G6/4 D6/4','E6/2 D6/2 C6/2 B5/2 A5/4 E5/4','A5/2 C6/2 E6/2 A6/2 G6/4 E6/4','F6/2 E6/2 D6/2 C6/2 A5/4 C6/4','B5/8 G#5/8',
      'A5/4 C6/4 F6/4 C6/4','B5/4 D6/4 G6/4 D6/4','G6/2 F#6/2 E6/2 B5/2 G5/4 B5/4','C6/4 E6/4 A6/8','F6/4 E6/4 D6/4 A5/4','G#5/4 B5/4 E6/4 D6/4','C6/4 B5/4 A5/8','E5/2 F#5/2 G#5/2 A5/2 B5/2 C6/2 D6/2 E6/2'],
 leads=[('mel',0.5,0.2,0.004,-1)])
S['combate_entrenador']=dict(bpm=170,bass='drive',harm='arp',drums='k.hhs.hhk.hhs.hs',
 chords='Dm Bb C Dm Dm Bb C A Gm A Dm Bb Gm A Dm A'.split(),
 mel=['D6/2 A5/2 D6/2 F6/2 E6/2 D6/2 A5/4','Bb5/2 D6/2 F6/4 E6/2 D6/2 Bb5/4','C6/2 E6/2 G6/4 F6/2 E6/2 C6/4','D6/8 A5/8','F6/2 E6/2 D6/2 C6/2 D6/4 A5/4','Bb5/4 C6/4 D6/4 F6/4','E6/4 G6/4 C6/4 E6/4','C#6/8 E6/8',
      'G5/2 Bb5/2 D6/4 G6/4 F6/4','E6/4 C#6/4 A5/4 C#6/4','D6/2 F6/2 A6/4 G6/4 F6/4','D6/8 F6/8','G6/4 F6/4 D6/4 Bb5/4','C#6/4 E6/4 A6/8','F6/4 E6/4 D6/8','A5/2 B5/2 C#6/2 D6/2 E6/2 F6/2 G6/2 A6/2'],
 leads=[('mel',0.25,0.2,0.004,-1)])
S['combate_lider']=dict(bpm=176,bass='drive',harm='arp',drums='kkhhs.hhk.hks.hs',
 chords='Em C D B Em C Am B C D Em Em C D B B'.split(),
 mel=['E6/2 B5/2 G5/2 B5/2 E6/2 F#6/2 G6/4','E6/4 C6/4 G5/4 C6/4','D6/2 F#6/2 A6/4 F#6/2 D6/2 A5/4','B5/8 D#6/8','G6/2 F#6/2 E6/2 D6/2 E6/4 B5/4','C6/2 E6/2 G6/4 E6/4 C6/4','A5/4 C6/4 E6/4 A6/4','F#6/8 D#6/8',
      'E6/4 G6/4 C7/8','B6/4 A6/4 F#6/8','G6/4 F#6/4 E6/4 B5/4','E6/12 -/4','C6/2 E6/2 G6/2 C7/2 B6/4 G6/4','A6/2 F#6/2 D6/2 A5/2 D6/4 F#6/4','D#6/4 F#6/4 B6/8','B5/2 C#6/2 D#6/2 E6/2 F#6/2 G6/2 A6/2 B6/2'],
 leads=[('mel',0.5,0.19,0.004,-1),('mel',0.125,0.06,0.0,-2)])
S['victoria']=dict(bpm=140,bass='walk',harm='arp',drums='k.h.s.h.k.h.s.h.',drumvol=0.4,
 chords='C F G C Am F G C'.split(),
 mel=['G5/2 C6/2 E6/2 G6/6 E6/4','F6/4 A6/4 F6/4 C6/4','D6/2 B5/2 D6/2 G6/6 F6/4','E6/8 C6/8','C6/4 E6/4 A6/4 E6/4','F6/4 C6/4 A5/4 C6/4','B5/4 D6/4 G6/4 F6/4','E6/4 D6/4 C6/8'],
 leads=[('mel',0.5,0.2,0.005,-1)])
S['centro']=dict(bpm=96,bass='half',harm='arp',harmvol=0.05,drums=None,
 chords='C Em F G C Em F G'.split(),
 mel=['E5/4 G5/4 C6/8','B5/4 G5/4 E5/8','A5/4 C6/4 F6/4 E6/4','D6/12 -/4','E6/4 D6/4 C6/4 G5/4','B5/4 G5/4 E5/4 G5/4','A5/4 G5/4 F5/4 D5/4','C5/12 -/4'],
 leads=[('mel',0.25,0.2,0.01,0)])
S['team_visto']=dict(bpm=144,bass='sneak',harm='stab',drums='k..hs..hk.h.s..h',gate=0.6,
 chords='Bm Bm G F# Bm Bm G F# Em F# Bm G Em F# Bm F#'.split(),
 mel=['B4/2 -/2 B4/2 D5/2 -/2 F#5/2 E5/2 D5/2','C#5/2 -/2 D5/2 -/2 B4/8','B4/2 -/2 D5/2 G5/2 -/2 F#5/2 E5/2 D5/2','C#5/4 E5/4 F#5/4 A#4/4','B5/2 -/2 A5/2 -/2 F#5/2 -/2 D5/4','E5/2 F5/2 F#5/2 -/2 B4/8','G5/4 F#5/4 E5/4 D5/4','C#5/2 D5/2 E5/2 F#5/2 A#5/8',
      'E5/2 G5/2 B5/4 A5/2 G5/2 E5/4','F#5/4 A#5/4 C#6/8','D6/2 C#6/2 B5/2 F#5/2 D5/4 B4/4','B4/2 D5/2 G5/4 F#5/4 D5/4','E5/4 G5/4 B5/4 E6/4','C#6/4 A#5/4 F#5/4 E5/4','D5/4 C#5/4 B4/8','A#4/2 B4/2 C#5/2 D5/2 E5/2 F#5/2 G5/2 A#5/2'],
 leads=[('mel',0.125,0.24,0.0,0)])
S['liga']=dict(bpm=152,bass='drive',harm='arp',drums='k.hhs.hhkkhhs.hs',
 chords='D A Bm G D A G A Bm F#m G D Em A D A'.split(),
 mel=['D6/4 A5/4 F#6/6 E6/2','E6/4 C#6/4 A5/8','B5/4 D6/4 F#6/4 B6/4','A6/4 G6/4 D6/8','F#6/2 G6/2 A6/4 F#6/4 D6/4','E6/4 A6/4 C#7/8','D7/4 B6/4 G6/4 D6/4','E6/12 -/4',
      'F#6/4 D6/4 B5/4 D6/4','C#6/4 F#6/4 A6/8','B6/4 G6/4 D6/4 G6/4','F#6/8 A6/8','G6/4 E6/4 B5/4 E6/4','A6/4 G6/4 E6/4 C#6/4','D6/12 -/4','C#6/2 D6/2 E6/2 F#6/2 G6/2 A6/2 B6/2 C#7/2'],
 leads=[('mel',0.5,0.19,0.005,-1),('mel',0.25,0.07,0.0,-2)])
S['crema']=dict(bpm=104,bass='walk',harm='arp',harmvol=0.06,drums='k...s...k.k.s.h.',drumvol=0.4,
 chords='Bb F Gm Eb Bb F Eb F Gm Dm Eb Bb Cm F Bb Bb'.split(),
 mel=['F5/4 Bb5/4 D6/6 C6/2','C6/4 A5/4 F5/8','G5/4 Bb5/4 D6/4 G6/4','F6/6 Eb6/2 Bb5/8','D6/4 F6/4 Bb6/6 A6/2','A6/4 F6/4 C6/8','Bb5/4 Eb6/4 G6/4 F6/4','F6/12 -/4',
      'G6/4 F6/4 D6/4 Bb5/4','A5/4 D6/4 F6/8','G6/4 F6/4 Eb6/4 Bb5/4','D6/8 F6/8','Eb6/4 G6/4 C7/4 Bb6/4','A6/4 F6/4 C6/4 Eb6/4','D6/12 -/4','F5/4 Bb5/4 D6/4 F6/4'],
 leads=[('mel',0.5,0.2,0.008,-1)])
S['evolucion']=dict(bpm=120,bass='half',harm='arp',drums=None,
 chords='C Am F G C Am Dm G'.split(),
 mel=['G5/4 C6/4 E6/4 G6/4','E6/4 C6/4 A5/8','A5/4 C6/4 F6/4 A6/4','G6/12 -/4','G5/4 C6/4 E6/4 G6/4','A6/4 E6/4 C6/8','D6/4 F6/4 A6/4 F6/4','D6/4 B5/4 G5/8'],
 leads=[('mel',0.25,0.2,0.012,0)])
# jingles (sin bucle)
J={}
J['jingle_medalla']=dict(bpm=132,bass='half',harm='arp',drums=['k.h.s.h.k.h.s.h.','k...............'],loop=False,
 chords='C F G C'.split(),mel=['C6/2 E6/2 G6/4 C7/8','A6/4 F6/4 C6/8','B5/2 D6/2 G6/4 B6/8','C7/16'])
J['jingle_objeto']=dict(bpm=150,bass='half',harm='arp',drums=None,loop=False,
 chords='C G C'.split(),mel=['E6/2 G6/2 C7/4 G6/4 E6/4','D6/4 G6/4 B6/8','C7/16'])
J['jingle_curar']=dict(bpm=120,bass='half',harm='pad',drums=None,loop=False,
 chords='C F C'.split(),mel=['C6/4 E6/4 G6/8','A6/4 F6/4 C6/8','E6/4 G6/4 C7/8'])
J['jingle_subir_nivel']=dict(bpm=160,bass='half',harm='arp',drums=None,loop=False,
 chords='C G'.split(),mel=['C6/2 D6/2 E6/2 G6/2 C7/8','B6/4 D7/4 C7/8'])
J['jingle_captura']=dict(bpm=140,bass='half',harm='arp',drums=['k.h.s.h.k.h.s.h.','k...............'],loop=False,
 chords='G C G C'.split(),mel=['D6/2 G6/2 B6/4 A6/4 G6/4','E6/4 C6/4 G5/8','B5/2 D6/2 G6/4 F#6/4 D6/4','C6/16'])
J['jingle_derrota']=dict(bpm=90,bass='half',harm='pad',drums=None,loop=False,
 chords='Am F E Am'.split(),mel=['E5/4 C5/4 A4/8','F5/4 C5/4 A4/8','G#4/8 B4/8','A4/16'])
S['villa_ritmo']=dict(bpm=100,bass='sneak',harm='stab',drums='k...k.h.k...k.hs',drumvol=0.55,
 chords='Am Am F G Am Am Dm E'.split(),
 mel=['A5/2 -/2 C6/2 -/2 E6/2 -/2 D6/4','C6/2 -/2 A5/2 -/2 G5/8','F5/2 -/2 A5/2 -/2 C6/4 A5/4','B5/2 -/2 D6/2 -/2 G6/8','E6/2 -/2 E6/2 D6/2 C6/2 -/2 A5/4','C6/2 -/2 E6/2 -/2 A6/8','F6/4 D6/4 A5/4 D6/4','E6/4 B5/4 G#5/8'],
 leads=[('mel',0.25,0.18,0.004,0)])
S['albufera']=dict(bpm=88,bass='half',harm='pad',harmvol=0.08,drums='k.......h.......',drumvol=0.2,
 chords='D Bm G A D Bm Em A'.split(),
 mel=['F#5/6 A5/2 D6/8','B5/6 A5/2 F#5/8','G5/4 B5/4 D6/4 B5/4','A5/12 -/4','F#5/4 A5/4 D6/4 F#6/4','E6/6 D6/2 B5/8','G5/4 B5/4 E6/4 D6/4','C#6/12 -/4'],
 leads=[('mel',0.5,0.2,0.012,0)])
S['mascleta']=dict(bpm=152,bass='drive',harm='arp',drums='kkhskkhskkhskshs',drumvol=0.55,
 chords='Cm Cm Ab Bb Cm Cm Ab G'.split(),
 mel=['C6/2 G5/2 C6/2 Eb6/2 G6/4 Eb6/4','C6/2 D6/2 Eb6/2 F6/2 G6/8','Ab6/4 G6/4 F6/4 Eb6/4','D6/4 F6/4 Bb6/8','C6/2 G5/2 C6/2 Eb6/2 G6/4 C7/4','Bb6/4 G6/4 Eb6/8','Ab6/2 G6/2 F6/2 Eb6/2 F6/4 Ab6/4','G6/2 F6/2 Eb6/2 D6/2 B5/8'],
 leads=[('mel',0.5,0.19,0.004,-1)])
import sys
which=sys.argv[1:] or list(S)+list(J)
for n in which:
    d=S.get(n) or J.get(n); x=render(d); save(x,n,OUT); print(n,round(len(x)/32000,1),'s')
