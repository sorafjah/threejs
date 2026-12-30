# 使い方: blender -b lemur.blend -P shot.py -- 動き(または rest) "コマ,コマ" "向き,向き" 出力 [大きさ] [中心の高さ]
import bpy,sys,os,math,numpy as np
sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..','trainer','tools'))
from prev import scene,shot
v=sys.argv[sys.argv.index('--')+1:];cam=scene((.83,.85,.89));arm=bpy.data.objects['Rig'];size=float(v[4]) if len(v)>4 else 2.0;tz=float(v[5]) if len(v)>5 else .82
if v[0]!='rest':a=bpy.data.actions[v[0]];arm.animation_data.action=a;arm.animation_data.action_slot=a.slots[0]
R=480;rows=[]
for az in v[2].split(','):
    row=[]
    for f in v[1].split(','):
        bpy.context.scene.frame_set(int(f));p=os.path.abspath(v[3]+'_t.png');shot(cam,float(az),6,(0,0.1,tz),size,p,(R,R));i=bpy.data.images.load(p);x=np.zeros(R*R*4,np.float32);i.pixels.foreach_get(x);row.append(x.reshape(R,R,4));bpy.data.images.remove(i);os.remove(p)
    rows.insert(0,np.concatenate(row,1))
x=np.concatenate(rows,0);i=bpy.data.images.new('o',x.shape[1],x.shape[0]);i.pixels.foreach_set(x.ravel());i.filepath_raw=os.path.abspath(v[3]);i.file_format='PNG';i.save()
