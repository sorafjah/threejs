# build.py から呼ばれる：人間の動きを短い脚に合わせ、全部の動きに尻尾を足す
def bag(a):
    return a.layers[0].strips[0].channelbags[0]
def tailkeys(a,cb,nf,sig,amp=1.,cyc=None):
    """sig: 1コマごとの (腰の前傾, 腰の上下の速さ, 腰のひねり)。周期は動きの長さにそろえるので、くり返しても つながる"""
    T=nf/30;n=cyc or max(1,round(T/2.6));m=np.arange(nf+1)
    pit,vz,yaw=[np.asarray(s_,float) for s_ in sig]
    at=lambda s_,lag:np.interp((m-lag)%nf,np.arange(nf+1),s_)
    for i in range(NT):
        u=i/(NT-1);ph=2*np.pi*n*m/nf
        side=amp*(3.2+4.8*u)*np.sin(ph-i*.42)                        # 横にゆったり流れる波
        up=amp*(1.0+3.6*u)*np.sin(2*ph-i*.50+.6)                    # 上下の小さい波（8の字になる）
        up=up+np.clip(at(vz,1+i*1.1),-1.4,1.4)*(-7.5 if i<8 else -5)  # 体が下がると先が遅れて ついてくる
        side=side-np.clip(at(yaw,1+i*.9),-40,40)*.10
        if i<4:up=up+at(pit,1+i)*(-.20)                             # 腰が前に倒れても 尻尾は起こしすぎない
        q=[Quaternion((1,0,0),math.radians(float(p)))@Quaternion((0,0,1),math.radians(float(s_))) for p,s_ in zip(up,side)]
        path=f'pose.bones["tail_{i+1:02d}"].rotation_quaternion'
        for c in range(4):
            fc=cb.fcurves.new(path,index=c,group_name=f'tail_{i+1:02d}');fc.keyframe_points.add(nf+1)
            fc.keyframe_points.foreach_set('co',np.stack([m,[x[c] for x in q]],1).astype(np.float32).ravel())
            fc.keyframe_points.foreach_set('interpolation',[1]*(nf+1));fc.update()
for pb in arm.pose.bones:
    if pb.name.startswith('tail'):pb.rotation_mode='QUATERNION'
def smooth(s_,k):
    s_=np.asarray(s_)[:-1];K=np.exp(-.5*(np.arange(-3*k,3*k+1)/k)**2);K/=K.sum();r=sum(w_*np.roll(s_,j-3*k) for j,w_ in enumerate(K));return np.append(r,r[0])
AMP={'Dance_Loop':1.25,'Stretch':.9,'Walk_Loop':.9,'Jog_Fwd_Loop':.8}
for a in list(bpy.data.actions):
    cb=bag(a)
    for fc in list(cb.fcurves):
        if any(k in fc.data_path for k in('hair_','headphones')):cb.fcurves.remove(fc)
        elif fc.data_path=='pose.bones["pelvis"].location':
            for k in fc.keyframe_points:k.co.y*=LEG;k.handle_left.y*=LEG;k.handle_right.y*=LEG
            fc.update()
    arm.animation_data.action=a;arm.animation_data.action_slot=a.slots[0];nf=int(round(a.frame_range[1]));Z=[];PI=[];YA=[]
    for f_ in range(nf+1):
        sc.frame_set(f_);pb=arm.pose.bones['pelvis'];R=(pb.matrix.to_3x3()@pb.bone.matrix_local.to_3x3().inverted());Z.append(pb.matrix.translation.z)
        back=R@Vector((0,1,0));side_=R@Vector((1,0,0));PI.append(math.degrees(math.asin(max(-1,min(1,back.z)))));YA.append(math.degrees(math.atan2(side_.y,side_.x)))
    Z=smooth(Z,2);vz=np.gradient(np.concatenate([Z[:-1]]*3))[nf:2*nf+1]*30
    tailkeys(a,cb,nf,(smooth(PI,2),vz,np.array(smooth(YA,2))-np.mean(YA)),AMP.get(a.name,1.))
    print('ANIM',a.name,nf,'pelvis z %.2f-%.2f'%(min(Z),max(Z)),'pitch %.0f..%.0f'%(min(PI),max(PI)))
# 尻尾だけの動き（人間用の動きを後から足すときに いっしょに再生する）
arm.animation_data.action=None
a=bpy.data.actions.new('Tail_Loop');a.use_fake_user=True;sl=a.slots.new('OBJECT','Rig');cb=a.layers.new('L').strips.new(type='KEYFRAME').channelbag(sl,ensure=True)
tailkeys(a,cb,90,([0]*91,[0]*91,[0]*91))
