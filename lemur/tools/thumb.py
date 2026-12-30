# 一覧の写真（480x360）: blender -b lemur.blend -P thumb.py
import bpy,sys,os
H=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,os.path.join(H,'..','..','trainer','tools'))
from prev import scene,shot
cam=scene((.815/.75,.831/.75,.880/.75));a=bpy.data.actions['Squat'];arm=bpy.data.objects['Rig'];arm.animation_data.action=a;arm.animation_data.action_slot=a.slots[0]
s=bpy.context.scene;s.frame_set(27);s.render.image_settings.file_format='JPEG';s.render.image_settings.quality=85
shot(cam,38,6,(0,.12,.80),2.35,os.path.join(H,'..','..','thumbs','lemur.jpg'),(480,360))
