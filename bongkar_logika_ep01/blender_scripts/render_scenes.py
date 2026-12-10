"""Script utama Blender Headless: bangun ruangan utuh, 6 adegan, mode --test + audit geometri, dan mode --full."""
import argparse
import json
import math
import sys
from pathlib import Path

import bpy
from bpy_extras.object_utils import world_to_camera_view
from mathutils import Vector

SCRIPT_DIR = Path(__file__).resolve().parent
ROOT_DIR = SCRIPT_DIR.parent
sys.path.insert(0, str(SCRIPT_DIR))
sys.path.insert(0, str(ROOT_DIR))

from config import ASSETS_DIR, BUILD_DIR, FPS, HEIGHT, OUT_DIR, TEST_DIR, WIDTH
from materials_textures import apply_bevel_smooth, make_pbr_material
from character_rig import apply_pose, build_host_character
from charger_cutaway import build_charger_cutaway

def reset_scene() -> None:
    bpy.ops.wm.read_factory_settings(use_empty=True)

def configure_render_engine(scene) -> None:
    # Pilih BLENDER_EEVEE_NEXT (Blender 4.2+) dengan fallback BLENDER_EEVEE
    engines = {item.identifier for item in scene.render.bl_rna.properties["engine"].enum_items}
    scene.render.engine = "BLENDER_EEVEE_NEXT" if "BLENDER_EEVEE_NEXT" in engines else "BLENDER_EEVEE"

    scene.render.resolution_x = WIDTH
    scene.render.resolution_y = HEIGHT
    scene.render.resolution_percentage = 100
    scene.render.fps = FPS
    scene.render.use_motion_blur = True
    scene.render.motion_blur_shutter = 0.5
    scene.render.image_settings.file_format = "PNG"

    eevee = scene.eevee
    if hasattr(eevee, "use_gtao"):
        eevee.use_gtao = True
    if hasattr(eevee, "use_raytracing"):
        eevee.use_raytracing = True
    if hasattr(eevee, "use_soft_shadows"):
        eevee.use_soft_shadows = True
    if hasattr(eevee, "taa_render_samples"):
        eevee.taa_render_samples = 48

    scene.view_settings.view_transform = "AgX" if "AgX" in {i.identifier for i in scene.view_settings.bl_rna.properties["view_transform"].enum_items} else "Filmic"
    scene.view_settings.look = "None"

def build_enclosed_studio_room():
    """Ruangan tertutup 6 sisi (lantai, plafon, 4 dinding) agar kamera tidak pernah melihat void/dinding bolong."""
    mat_floor = make_pbr_material("Mat_FloorWood", (0.28, 0.19, 0.12, 1.0), roughness=0.45)
    mat_wall = make_pbr_material("Mat_WallWarm", (0.78, 0.79, 0.82, 1.0), roughness=0.72)
    mat_ceiling = make_pbr_material("Mat_Ceiling", (0.88, 0.89, 0.91, 1.0), roughness=0.85)

    walls = [
        ("Room_Floor",      (0.0, 0.0, -0.05), (6.0, 6.0, 0.10), mat_floor),   # Permukaan atas tepat Z = 0.0
        ("Room_Ceiling",    (0.0, 0.0, 3.25),  (6.0, 6.0, 0.10), mat_ceiling),
        ("Room_Wall_Back",  (0.0, 1.48, 1.60), (6.0, 0.12, 3.30), mat_wall),   # Dinding stop kontak
        ("Room_Wall_Front", (0.0, -3.20, 1.60),(6.0, 0.12, 3.30), mat_wall),
        ("Room_Wall_Left",  (-2.80, 0.0, 1.60),(0.12, 6.0, 3.30), mat_wall),
        ("Room_Wall_Right", (2.80, 0.0, 1.60), (0.12, 6.0, 3.30), mat_wall),
    ]
    objs = []
    for name, loc, scl, mat in walls:
        bpy.ops.mesh.primitive_cube_add(size=1.0, location=loc)
        w = bpy.context.active_object
        w.name = name
        w.scale = scl
        bpy.ops.object.transform_apply(scale=True)
        w.data.materials.append(mat)
        apply_bevel_smooth(w, width=0.006, segments=2)
        objs.append(w)
    return objs

def setup_lighting_and_camera(scene):
    # Pencahayaan 3 titik (Key + Fill + Rim) dengan soft shadow
    lights = [
        ("Key_Light",  "AREA", (1.2, -1.6, 2.5),  (55, 0, 28),   260.0, (1.0, 0.96, 0.90), 1.2),
        ("Fill_Light", "AREA", (-1.6, -1.4, 1.8), (65, 0, -45),  110.0, (0.78, 0.88, 1.0), 1.6),
        ("Rim_Light",  "AREA", (0.2, 1.1, 2.4),   (115, 0, 0),   140.0, (0.22, 0.74, 0.97), 0.9),
    ]
    for name, ltype, loc, rot_deg, energy, col, size in lights:
        ldata = bpy.data.lights.new(name=name, type=ltype)
        ldata.energy = energy
        ldata.color = col
        ldata.size = size
        lobj = bpy.data.objects.new(name=name, object_data=ldata)
        scene.collection.objects.link(lobj)
        lobj.location = loc
        lobj.rotation_euler = tuple(math.radians(a) for a in rot_deg)

    # Kamera Vertikal + Depth of Field
    cam_data = bpy.data.cameras.new("MainCamera")
    cam_data.lens = 42.0
    cam_data.dof.use_dof = True
    cam_data.dof.aperture_fstop = 4.0
    cam_obj = bpy.data.objects.new("MainCamera", cam_data)
    scene.collection.objects.link(cam_obj)
    scene.camera = cam_obj
    return cam_obj

def aim_camera(cam_obj, loc, target, fstop=4.0, frame=1):
    cam_obj.location = Vector(loc)
    direction = Vector(target) - cam_obj.location
    cam_obj.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
    cam_obj.data.dof.focus_distance = direction.length
    cam_obj.data.dof.aperture_fstop = fstop
    cam_obj.keyframe_insert("location", frame=frame)
    cam_obj.keyframe_insert("rotation_euler", frame=frame)
    cam_obj.data.dof.keyframe_insert("focus_distance", frame=frame)

def set_emission(mat, strength: float, frame: int) -> None:
    bsdf = next(n for n in mat.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    inp = bsdf.inputs.get("Emission Strength")
    if inp:
        inp.default_value = strength
        inp.keyframe_insert("default_value", frame=frame)

def run_scene_geometry_audit(scene, cam_obj, host_rig, charger_origin: Vector, scene_id: str) -> dict:
    """Audit anti-bug otomatis: lantai kaki karakter, kamera bebas tembok, dan zona aman layar."""
    deps = bpy.context.evaluated_depsgraph_get()

    # 1. Cek kaki karakter menapak lantai (Z = 0.0)
    min_z = 999.0
    for obj in bpy.data.objects:
        if obj.name.startswith("Host_SandalSole_"):
            eval_obj = obj.evaluated_get(deps)
            for corner in eval_obj.bound_box:
                wz = (eval_obj.matrix_world @ Vector(corner)).z
                min_z = min(min_z, wz)
    feet_ok = abs(min_z) <= 0.015

    # 2. Cek apakah kamera terhalang tembok saat melihat subjek utama
    target = Vector(charger_origin) if scene_id in ("scene_03", "scene_04", "scene_05", "scene_06") else Vector((0.0, 0.25, 1.25))
    direction = (target - cam_obj.location).normalized()
    dist = (target - cam_obj.location).length
    hit, _, _, _, hit_obj, _ = scene.ray_cast(deps, cam_obj.location + direction * 0.05, direction, distance=max(dist - 0.15, 0.05))
    cam_clear = not (hit and hit_obj and hit_obj.name.startswith("Room_"))

    # 3. Cek proyeksi 2D target berada di zona aman (X: 0.12..0.88, Y: 0.22..0.78)
    ndc = world_to_camera_view(scene, cam_obj, target)
    in_safe_zone = (0.12 <= ndc.x <= 0.88) and (0.22 <= ndc.y <= 0.78) and (ndc.z > 0.0)

    # 4. Cek kelengkapan 6 sisi ruangan
    room_walls = sum(1 for o in bpy.data.objects if o.name.startswith("Room_"))
    room_ok = room_walls == 6

    return {
        "scene_id": scene_id,
        "feet_min_z": round(min_z, 4),
        "feet_grounded_ok": feet_ok,
        "camera_clear_of_walls": cam_clear,
        "target_in_safe_zone": in_safe_zone,
        "target_ndc": [round(ndc.x, 3), round(ndc.y, 3)],
        "room_enclosed_ok": room_ok,
        "passed": all([feet_ok, cam_clear, in_safe_zone, room_ok]),
    }

def main():
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    parser = argparse.ArgumentParser()
    parser.add_argument("--mode", choices=["test", "full"], required=True)
    args = parser.parse_args(argv)

    timeline = json.loads((BUILD_DIR / "timeline.json").read_text(encoding="utf-8"))
    reset_scene()
    scene = bpy.context.scene
    configure_render_engine(scene)
    build_enclosed_studio_room()
    cam = setup_lighting_and_camera(scene)

    host = build_host_character(ASSETS_DIR, location=(-0.38, 0.35, 0.0))
    charger = build_charger_cutaway(origin=(0.55, 1.35, 1.15))
    ox, oy, oz = charger["origin"]

    # Animasi keyframe semua 6 adegan sesuai frame eksak audio
    for sc in timeline["scenes"]:
        sid = sc["id"]
        f0, f1 = sc["start_frame"], sc["end_frame"]
        apply_pose(host, sc["pose"], f0)

        if sid == "scene_01":
            aim_camera(cam, (0.05, -2.05, 1.25), (0.0, 0.45, 1.15), fstop=4.0, frame=f0)
            aim_camera(cam, (0.05, -1.85, 1.25), (0.0, 0.45, 1.15), fstop=4.0, frame=f1)
            charger["cutter"].location = (ox - 0.35, oy - 0.35, oz + 0.05)
            charger["cutter"].keyframe_insert("location", frame=f0)
            set_emission(charger["mat_current"], 0.0, f0)
            set_emission(charger["mat_copper"], 0.0, f0)
            set_emission(charger["mat_cap"], 0.0, f0)

        elif sid == "scene_02":
            aim_camera(cam, (0.25, -1.20, 1.20), (ox - 0.15, oy, oz), fstop=3.2, frame=f0)
            aim_camera(cam, (0.40, -0.40, 1.18), (ox, oy - 0.08, oz), fstop=2.8, frame=f1)

        elif sid == "scene_03":
            # Boolean Cross-Section membelah casing charger di tengah adegan
            aim_camera(cam, (ox - 0.25, oy - 0.72, oz + 0.10), (ox, oy - 0.09, oz), fstop=2.8, frame=f0)
            aim_camera(cam, (ox - 0.18, oy - 0.62, oz + 0.06), (ox, oy - 0.09, oz), fstop=2.8, frame=f1)
            charger["cutter"].location = (ox - 0.35, oy - 0.26, oz + 0.03)
            charger["cutter"].keyframe_insert("location", frame=f0)
            charger["cutter"].location = (ox - 0.07, oy - 0.20, oz + 0.02)
            charger["cutter"].keyframe_insert("location", frame=f0 + int((f1 - f0) * 0.45))

        elif sid == "scene_04":
            # Arus vampire power menyala & berputar terus di sirkuit primer
            aim_camera(cam, (ox - 0.16, oy - 0.60, oz + 0.07), (ox, oy - 0.08, oz), fstop=2.8, frame=f0)
            aim_camera(cam, (ox - 0.12, oy - 0.56, oz + 0.04), (ox, oy - 0.08, oz), fstop=2.8, frame=f1)
            set_emission(charger["mat_current"], 6.5, f0)
            charger["current_ring"].rotation_euler = (0, 0, 0)
            charger["current_ring"].keyframe_insert("rotation_euler", frame=f0)
            charger["current_ring"].rotation_euler = (0, 0, math.radians(1440))
            charger["current_ring"].keyframe_insert("rotation_euler", frame=f1)

        elif sid == "scene_05":
            # Efek overheating: kumparan & kapasitor membara merah-oranye
            aim_camera(cam, (ox - 0.12, oy - 0.58, oz + 0.05), (ox + 0.01, oy - 0.08, oz), fstop=2.5, frame=f0)
            aim_camera(cam, (ox - 0.20, oy - 0.68, oz + 0.08), (ox, oy - 0.08, oz), fstop=2.8, frame=f1)
            set_emission(charger["mat_copper"], 5.5, f0 + 15)
            set_emission(charger["mat_cap"], 4.0, f0 + 25)
            charger["capacitor"].scale = (1.0, 1.0, 1.0)
            charger["capacitor"].keyframe_insert("scale", frame=f0)
            charger["capacitor"].scale = (1.14, 1.14, 1.08)
            charger["capacitor"].keyframe_insert("scale", frame=f1)

        elif sid == "scene_06":
            # Sakelar dimatikan ("KLEK!"), aliran & panas padam, kamera mundur ke host
            aim_camera(cam, (ox - 0.18, oy - 0.65, oz + 0.06), (ox + 0.04, oy, oz + 0.03), fstop=3.2, frame=f0)
            aim_camera(cam, (0.0, -1.95, 1.25), (-0.15, 0.45, 1.20), fstop=4.0, frame=f1)
            set_emission(charger["mat_current"], 0.0, f0 + 20)
            set_emission(charger["mat_copper"], 0.0, f0 + 25)
            set_emission(charger["mat_cap"], 0.0, f0 + 25)
            set_emission(charger["mat_switch"], 0.0, f0 + 18)
            charger["capacitor"].scale = (1.0, 1.0, 1.0)
            charger["capacitor"].keyframe_insert("scale", frame=f0 + 25)

    scene.frame_start = 1
    scene.frame_end = timeline["total_frames"]

    if args.mode == "test":
        TEST_DIR.mkdir(parents=True, exist_ok=True)
        audit_report = []
        for sc in timeline["scenes"]:
            mid_frame = (sc["start_frame"] + sc["end_frame"]) // 2
            scene.frame_set(mid_frame)
            audit_report.append(run_scene_geometry_audit(scene, cam, host, Vector(charger["origin"]), sc["id"]))
            scene.render.filepath = str(TEST_DIR / f"{sc['id']}_test.png")
            bpy.ops.render.render(write_still=True)

        report_path = BUILD_DIR / "audit_geometry.json"
        report_path.write_text(json.dumps(audit_report, indent=2), encoding="utf-8")
        print(f"[TEST RENDER OK] 6 still frame & laporan geometri tersimpan di {report_path}")

    elif args.mode == "full":
        frames_dir = BUILD_DIR / "frames_3d"
        frames_dir.mkdir(parents=True, exist_ok=True)
        scene.render.filepath = str(frames_dir / "frame_")
        bpy.ops.render.render(animation=True)
        print(f"[FULL 3D RENDER OK] {timeline['total_frames']} frame PNG bersih selesai dirender.")

if __name__ == "__main__":
    main()
