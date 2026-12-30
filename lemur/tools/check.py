# 検査: くり返しのつながり、尻尾が床や頭に当たらないか、足がすべらないか
# 使い方: blender -b lemur.blend -P check.py
import bpy,numpy as np
arm=bpy.data.objects['Rig'];ob=bpy.data.objects['Lemur'];sc=bpy.context.scene
nm=[g.name for g in ob.vertex_groups];top=np.array([nm[max(v.groups,key=lambda g:g.weight).group] for v in ob.data.vertices])
tl=np.char.startswith(top,'tail');hd=top=='Head';tr=np.isin(top,['spine_01','spine_02','spine_03']);far=np.isin(top,[f'tail_{i:02d}' for i in range(4,13)]);arms=np.array([t[:5] in('upper','lower','hand_') for t in top])
def pts():
    e=ob.evaluated_get(bpy.context.evaluated_depsgraph_get());m=e.to_mesh();a=np.zeros(len(m.vertices)*3,np.float32);m.vertices.foreach_get('co',a);e.to_mesh_clear();return a.reshape(-1,3)@np.array(e.matrix_world.to_3x3()).T
dist=lambda a,b:np.sqrt(((a[:,None]-b[None,::3])**2).sum(-1)).min()
for a in bpy.data.actions:
    arm.animation_data.action=a;arm.animation_data.action_slot=a.slots[0];nf=int(a.frame_range[1]);r=[];an=[];sp=[];pv=None
    for f in range(0,nf+1,1):
        sc.frame_set(f);p=pts()
        if f==0:p0=p
        if pv is not None:sp.append(np.linalg.norm(p[top=='tail_12'].mean(0)-pv)*30)
        pv=p[top=='tail_12'].mean(0)
        if f%4==0:t=p[far];r.append((p[tl][:,2].min(),dist(t,p[hd]),dist(t,p[tr]),dist(t,p[arms]),p[~tl][:,2].min()))
        an.append(np.array(arm.pose.bones['foot_l'].matrix.translation))
    r=np.array(r);an=np.array(an)
    print('CHK %-18s loop差 %.4f 尻尾:床 %.2f 頭 %.3f 胴 %.3f 腕 %.3f 先の速さ最大 %.2f m/s 体の最下点 %.3f 足首移動 %.3f'%(a.name,np.abs(p-p0).max(),r[:,0].min(),r[:,1].min(),r[:,2].min(),r[:,3].min(),max(sp),r[:,4].min(),np.ptp(an,0).max()))
