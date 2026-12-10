"""Base Rig Karakter Manusia 3D BONGKAR LOGIKA dengan sendi lengkap & preset pose."""
import math
from pathlib import Path
import bpy
from mathutils import Euler, Vector
from materials_textures import apply_bevel_smooth, generate_tshirt_texture, make_pbr_material, make_tshirt_material

def _add_part(name, primitive, loc, scale, mat, bevel=0.008):
    if primitive == "CUBE":
        bpy.ops.mesh.primitive_cube_add(size=1.0, location=loc)
    elif primitive == "CYLINDER":
        bpy.ops.mesh.primitive_cylinder_add(vertices=24, radius=0.5, depth=1.0, location=loc)
    elif primitive == "UV_SPHERE":
        bpy.ops.mesh.primitive_uv_sphere_add(segments=28, ring_count=18, radius=0.5, location=loc)
    obj = bpy.context.active_object
    obj.name = name
    obj.scale = scale
    bpy.ops.object.transform_apply(scale=True)
    if obj.data.materials:
        obj.data.materials[0] = mat
    else:
        obj.data.materials.append(mat)
    apply_bevel_smooth(obj, width=bevel, segments=3)
    return obj

def build_host_character(assets_dir: Path, location=(0.0, 0.0, 0.0)):
    """Bangun Base Rig Stylized Semi-Realistis: sawo matang, rambut fade, kaos logo, celana pendek, sandal biru."""
    tex_shirt = generate_tshirt_texture(assets_dir / "tshirt_bongkar_logika.png")

    mat_skin = make_pbr_material("Mat_Skin_SawoMatang", (0.56, 0.34, 0.21, 1.0), roughness=0.48)
    mat_hair = make_pbr_material("Mat_Hair_Fade", (0.04, 0.035, 0.03, 1.0), roughness=0.65)
    mat_shirt = make_tshirt_material(tex_shirt)
    mat_shorts = make_pbr_material("Mat_Shorts_Dark", (0.07, 0.08, 0.11, 1.0), roughness=0.80)
    mat_sandal = make_pbr_material("Mat_Sandal_Blue", (0.07, 0.42, 0.85, 1.0), roughness=0.42)
    mat_eye_w = make_pbr_material("Mat_Eye_White", (0.95, 0.95, 0.95, 1.0), roughness=0.12, coat_weight=0.8)
    mat_eye_p = make_pbr_material("Mat_Eye_Pupil", (0.03, 0.02, 0.02, 1.0), roughness=0.05)

    # 1. Bangun Armature dengan tulang sendi lengkap (Z=0.0 = telapak sandal menapak lantai)
    arm_data = bpy.data.armatures.new("BongkarHost_RigData")
    arm_obj = bpy.data.objects.new("BongkarHost_Rig", arm_data)
    bpy.context.collection.objects.link(arm_obj)
    arm_obj.location = location
    bpy.context.view_layer.objects.active = arm_obj
    bpy.ops.object.mode_set(mode="EDIT")

    bones_spec = {
        "pelvis":       ((0.0, 0.0, 0.92), (0.0, 0.0, 1.04), None),
        "spine":        ((0.0, 0.0, 1.04), (0.0, 0.0, 1.38), "pelvis"),
        "neck":         ((0.0, 0.0, 1.38), (0.0, 0.0, 1.48), "spine"),
        "head":         ((0.0, 0.0, 1.48), (0.0, 0.0, 1.72), "neck"),
        "upper_arm.L":  ((0.23, 0.0, 1.34), (0.28, 0.0, 1.07), "spine"),
        "forearm.L":    ((0.28, 0.0, 1.07), (0.30, -0.02, 0.82), "upper_arm.L"),
        "hand.L":       ((0.30, -0.02, 0.82), (0.30, -0.03, 0.72), "forearm.L"),
        "upper_arm.R":  ((-0.23, 0.0, 1.34), (-0.28, 0.0, 1.07), "spine"),
        "forearm.R":    ((-0.28, 0.0, 1.07), (-0.30, -0.02, 0.82), "upper_arm.R"),
        "hand.R":       ((-0.30, -0.02, 0.82), (-0.30, -0.03, 0.72), "forearm.R"),
        "thigh.L":      ((0.11, 0.0, 0.92), (0.11, 0.0, 0.49), "pelvis"),
        "shin.L":       ((0.11, 0.0, 0.49), (0.11, 0.0, 0.07), "thigh.L"),
        "foot.L":       ((0.11, 0.0, 0.07), (0.11, -0.14, 0.02), "shin.L"),
        "thigh.R":      ((-0.11, 0.0, 0.92), (-0.11, 0.0, 0.49), "pelvis"),
        "shin.R":       ((-0.11, 0.0, 0.49), (-0.11, 0.0, 0.07), "thigh.R"),
        "foot.R":       ((-0.11, 0.0, 0.07), (-0.11, -0.14, 0.02), "shin.R"),
    }
    eb = arm_data.edit_bones
    for bname, (head_co, tail_co, parent_name) in bones_spec.items():
        b = eb.new(bname)
        b.head = Vector(head_co)
        b.tail = Vector(tail_co)
        if parent_name:
            b.parent = eb[parent_name]
    bpy.ops.object.mode_set(mode="OBJECT")

    def bind_to_bone(mesh_obj, bone_name: str):
        mesh_obj.parent = arm_obj
        mesh_obj.parent_type = "BONE"
        mesh_obj.parent_bone = bone_name
        # Pertahankan posisi dunia saat binding
        mesh_obj.matrix_parent_inverse = (arm_obj.matrix_world @ arm_obj.pose.bones[bone_name].matrix).inverted()

    # 2. Geometri Tubuh & Pakaian (semua posisi dalam koordinat rig relatif)
    ox, oy, oz = location
    torso = _add_part("Host_Torso_Tshirt", "CUBE", (ox, oy, oz + 1.18), (0.38, 0.22, 0.46), mat_shirt, bevel=0.035)
    # Proyeksi UV sisi depan (-Y) agar logo "bongkar logika" tampil jelas di dada
    bpy.context.view_layer.objects.active = torso
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.uv.cube_project(cube_size=0.45)
    bpy.ops.object.mode_set(mode="OBJECT")
    bind_to_bone(torso, "spine")

    neck = _add_part("Host_Neck", "CYLINDER", (ox, oy, oz + 1.44), (0.10, 0.10, 0.12), mat_skin, bevel=0.005)
    bind_to_bone(neck, "neck")

    head = _add_part("Host_Head", "UV_SPHERE", (ox, oy, oz + 1.60), (0.21, 0.22, 0.25), mat_skin, bevel=0.004)
    bind_to_bone(head, "head")

    # Rambut fade rapi (top volume + fade samping)
    hair_top = _add_part("Host_Hair_Top", "UV_SPHERE", (ox, oy + 0.01, oz + 1.69), (0.215, 0.225, 0.14), mat_hair, bevel=0.004)
    bind_to_bone(hair_top, "head")

    # Mata kiri & kanan
    for side, sx in (("L", 0.045), ("R", -0.045)):
        ew = _add_part(f"Host_EyeW_{side}", "UV_SPHERE", (ox + sx, oy - 0.095, oz + 1.62), (0.036, 0.022, 0.036), mat_eye_w, bevel=0.002)
        ep = _add_part(f"Host_EyeP_{side}", "UV_SPHERE", (ox + sx, oy - 0.106, oz + 1.62), (0.018, 0.014, 0.018), mat_eye_p, bevel=0.001)
        bind_to_bone(ew, "head")
        bind_to_bone(ep, "head")

    # Celana pendek gelap + pinggul
    pelvis = _add_part("Host_Shorts_Pelvis", "CUBE", (ox, oy, oz + 0.90), (0.36, 0.22, 0.20), mat_shorts, bevel=0.03)
    bind_to_bone(pelvis, "pelvis")

    # Lengan, Tangan, Kaki, & Sandal Jepit Biru (sol menapak tepat di Z = 0.0)
    for side, sgn in (("L", 1), ("R", -1)):
        sleeve = _add_part(f"Host_Sleeve_{side}", "CYLINDER", (ox + sgn * 0.25, oy, oz + 1.24), (0.12, 0.12, 0.20), mat_shirt, bevel=0.01)
        uarm = _add_part(f"Host_UpperArm_{side}", "CYLINDER", (ox + sgn * 0.26, oy, oz + 1.15), (0.09, 0.09, 0.22), mat_skin, bevel=0.008)
        farm = _add_part(f"Host_Forearm_{side}", "CYLINDER", (ox + sgn * 0.29, oy - 0.01, oz + 0.94), (0.08, 0.08, 0.25), mat_skin, bevel=0.008)
        hand = _add_part(f"Host_Hand_{side}", "UV_SPHERE", (ox + sgn * 0.30, oy - 0.02, oz + 0.78), (0.08, 0.05, 0.11), mat_skin, bevel=0.004)
        bind_to_bone(sleeve, f"upper_arm.{side}")
        bind_to_bone(uarm, f"upper_arm.{side}")
        bind_to_bone(farm, f"forearm.{side}")
        bind_to_bone(hand, f"hand.{side}")

        short_leg = _add_part(f"Host_ShortLeg_{side}", "CYLINDER", (ox + sgn * 0.11, oy, oz + 0.73), (0.15, 0.16, 0.32), mat_shorts, bevel=0.015)
        thigh = _add_part(f"Host_Thigh_{side}", "CYLINDER", (ox + sgn * 0.11, oy, oz + 0.57), (0.12, 0.12, 0.24), mat_skin, bevel=0.01)
        shin = _add_part(f"Host_Shin_{side}", "CYLINDER", (ox + sgn * 0.11, oy, oz + 0.28), (0.095, 0.095, 0.42), mat_skin, bevel=0.01)
        foot = _add_part(f"Host_Foot_{side}", "CUBE", (ox + sgn * 0.11, oy - 0.05, oz + 0.045), (0.095, 0.21, 0.055), mat_skin, bevel=0.015)
        sandal_sole = _add_part(f"Host_SandalSole_{side}", "CUBE", (ox + sgn * 0.11, oy - 0.05, oz + 0.011), (0.105, 0.23, 0.022), mat_sandal, bevel=0.006)
        sandal_strap = _add_part(f"Host_SandalStrap_{side}", "CUBE", (ox + sgn * 0.11, oy - 0.07, oz + 0.06), (0.095, 0.03, 0.02), mat_sandal, bevel=0.005)

        bind_to_bone(short_leg, f"thigh.{side}")
        bind_to_bone(thigh, f"thigh.{side}")
        bind_to_bone(shin, f"shin.{side}")
        bind_to_bone(foot, f"foot.{side}")
        bind_to_bone(sandal_sole, f"foot.{side}")
        bind_to_bone(sandal_strap, f"foot.{side}")

    return arm_obj

def apply_pose(arm_obj, pose_name: str, frame: int) -> None:
    """Terapkan pose natural + keyframe pada tulang sendi karakter."""
    presets = {
        "santai":   {"head": (0, 0, 5), "upper_arm.R": (10, 0, -10), "forearm.R": (-20, 0, 0), "upper_arm.L": (8, 0, 8)},
        "kaget":    {"head": (-12, 0, 6), "upper_arm.R": (-65, 0, -20), "forearm.R": (-70, 0, 0), "upper_arm.L": (-45, 0, 22), "forearm.L": (-55, 0, 0)},
        "berpikir": {"head": (10, 8, -10), "upper_arm.R": (-55, 0, 25), "forearm.R": (-95, 0, 20), "upper_arm.L": (5, 0, 12)},
        "menunjuk": {"head": (4, 0, -14), "upper_arm.R": (-75, 0, -8), "forearm.R": (-15, 0, 0), "upper_arm.L": (10, 0, 12)},
        "panik":    {"head": (-15, 10, 0), "upper_arm.R": (-110, 0, -25), "forearm.R": (-85, 0, 0), "upper_arm.L": (-110, 0, 25), "forearm.L": (-85, 0, 0)},
    }
    rot_map = presets.get(pose_name, presets["santai"])
    for pb in arm_obj.pose.bones:
        pb.rotation_mode = "XYZ"
        deg = rot_map.get(pb.name, (0, 0, 0))
        pb.rotation_euler = Euler(tuple(math.radians(a) for a in deg), "XYZ")
        pb.keyframe_insert(data_path="rotation_euler", frame=frame)
