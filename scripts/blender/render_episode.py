#!/usr/bin/env python3
"""Build a deterministic, Blender-first 3D storyboard using clearly-labelled procedural fallbacks.
Run: blender -b --factory-startup --python scripts/blender/render_episode.py -- --save-project out/episode.blend
Optional render: add --render. Draft render: --render --resolution-scale 0.25 --frame-range 1 240
"""
import argparse
import json
import math
import os
import sys
from pathlib import Path

import bpy
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[2]
STORYBOARD_PATH = ROOT / "storyboard.json"
TOKENS_PATH = ROOT / "design_tokens.json"


def parse_args():
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    parser = argparse.ArgumentParser()
    parser.add_argument("--save-project", default="out/episode.blend")
    parser.add_argument("--render", action="store_true", help="Render Blender base plate; expensive at full resolution")
    parser.add_argument("--resolution-scale", type=float, default=1.0)
    parser.add_argument("--frame-range", nargs=2, type=int, metavar=("START", "END"), default=None)
    parser.add_argument("--engine", choices=["AUTO", "EEVEE", "CYCLES"], default="AUTO")
    parser.add_argument("--cycles-device", choices=["AUTO", "CPU", "GPU"], default="AUTO")
    parser.add_argument("--samples", type=int, default=None, help="Cycles samples per pixel (default: 16 draft, 48 full)")
    parser.add_argument("--output", default="public/renders/blender_base.mp4")
    return parser.parse_args(argv)


def clean_scene():
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.object.delete(use_global=False)
    for collection in list(bpy.data.collections):
        if collection.name != "Collection":
            bpy.data.collections.remove(collection)
    scene = bpy.context.scene
    scene.collection.name = "PBR Documentary Episode"


def collection(name):
    col = bpy.data.collections.new(name)
    bpy.context.scene.collection.children.link(col)
    return col


def link(obj, col):
    for old in list(obj.users_collection):
        old.objects.unlink(obj)
    col.objects.link(obj)
    return obj


def material(name, color, roughness=0.68, metallic=0.0, emission=None, alpha=1.0):
    mat = bpy.data.materials.new(name)
    mat.diffuse_color = (*color, alpha)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    if bsdf:
        bsdf.inputs["Base Color"].default_value = (*color, alpha)
        bsdf.inputs["Roughness"].default_value = roughness
        bsdf.inputs["Metallic"].default_value = metallic
        if emission:
            if "Emission Color" in bsdf.inputs:
                bsdf.inputs["Emission Color"].default_value = (*emission, 1)
            elif "Emission" in bsdf.inputs:
                bsdf.inputs["Emission"].default_value = (*emission, 1)
            if "Emission Strength" in bsdf.inputs:
                bsdf.inputs["Emission Strength"].default_value = 1.6
        if alpha < 1.0:
            # Blender 4.2+ exposes surface_render_method; older releases use blend_method.
            if hasattr(mat, "surface_render_method"):
                prop = mat.bl_rna.properties.get("surface_render_method")
                choices = {item.identifier for item in prop.enum_items} if prop else set()
                method = "BLENDED" if "BLENDED" in choices else ("DITHERED" if "DITHERED" in choices else None)
                if method:
                    mat.surface_render_method = method
            elif hasattr(mat, "blend_method"):
                mat.blend_method = "BLEND"
            bsdf.inputs["Alpha"].default_value = alpha
    return mat


def add_box(name, location, scale, mat, col, bevel=0.0):
    bpy.ops.mesh.primitive_cube_add(size=1, location=location)
    obj = bpy.context.object
    obj.name = name
    obj.dimensions = scale
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    if mat:
        obj.data.materials.append(mat)
    if bevel:
        mod = obj.modifiers.new("Soft edges", "BEVEL")
        mod.width = bevel
        mod.segments = 3
    return link(obj, col)


def add_sphere(name, location, scale, mat, col, segments=24, rings=16):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=segments, ring_count=rings, radius=1, location=location)
    obj = bpy.context.object
    obj.name = name
    obj.scale = scale
    if mat:
        obj.data.materials.append(mat)
    bpy.ops.object.shade_smooth()
    return link(obj, col)


def add_cylinder(name, location, radius, depth, mat, col, vertices=20):
    bpy.ops.mesh.primitive_cylinder_add(vertices=vertices, radius=radius, depth=depth, location=location)
    obj = bpy.context.object
    obj.name = name
    if mat:
        obj.data.materials.append(mat)
    bevel = obj.modifiers.new("Rounded edge", "BEVEL")
    bevel.width = min(radius * 0.18, depth * 0.04)
    bevel.segments = 2
    return link(obj, col)


def add_rod(name, start, end, radius, mat, col, vertices=12):
    a, b = Vector(start), Vector(end)
    delta = b - a
    obj = add_cylinder(name, (a + b) / 2, radius, delta.length, mat, col, vertices)
    obj.rotation_euler = delta.to_track_quat("Z", "Y").to_euler()
    return obj


def add_torus(name, location, major, minor, mat, col):
    bpy.ops.mesh.primitive_torus_add(major_radius=major, minor_radius=minor, major_segments=48, minor_segments=10, location=location)
    obj = bpy.context.object
    obj.name = name
    if mat:
        obj.data.materials.append(mat)
    return link(obj, col)


def sample_terrain_height(x, y):
    """Shared flat-room height sampler; replace with the same authored height field for terrain shots."""
    return 0.0


def world_min_z(obj):
    bpy.context.view_layer.update()
    return min((obj.matrix_world @ Vector(corner)).z for corner in obj.bound_box)


def snap_to_terrain(obj, x, y):
    obj.location.z += sample_terrain_height(x, y) - world_min_z(obj)
    obj["groundSnapExpected"] = True
    obj["groundX"] = float(x)
    obj["groundY"] = float(y)
    return obj


def action_fcurves(obj):
    try:
        return obj.animation_data.action.fcurves if obj.animation_data and obj.animation_data.action else []
    except (AttributeError, TypeError):
        # Blender's newer layered actions can expose a different curve collection.
        return []


def key_hide(obj, start_frame, end_frame):
    # Blender frame ranges are inclusive. Shot ranges are half-open, and source starts at frame 0.
    obj.hide_render = True
    obj.keyframe_insert(data_path="hide_render", frame=max(1, start_frame - 1))
    obj.hide_render = False
    obj.keyframe_insert(data_path="hide_render", frame=max(1, start_frame))
    obj.hide_render = False
    obj.keyframe_insert(data_path="hide_render", frame=max(1, end_frame))
    obj.hide_render = True
    obj.keyframe_insert(data_path="hide_render", frame=max(1, end_frame + 1))
    if obj.animation_data and obj.animation_data.action:
        for fc in action_fcurves(obj):
            if fc.data_path == "hide_render":
                for point in fc.keyframe_points:
                    point.interpolation = "CONSTANT"


def make_bedroom(col, mats):
    add_box("Room floor fallback", (0, 0, -0.08), (7.5, 7.0, 0.16), mats["floor"], col, .08)
    add_box("Bedroom wall fallback", (0, 2.9, 1.65), (7.5, .16, 3.3), mats["wall"], col, .03)
    bed_base = add_box("Bed base fallback", (0, -.2, .275), (4.3, 2.8, .55), mats["wood"], col, .12)
    snap_to_terrain(bed_base, 0, -.2)
    add_box("Mattress fallback", (0, -.2, .72), (4.15, 2.65, .32), mats["sheet"], col, .14)
    add_box("Headboard fallback", (0, 1.25, 1.05), (4.4, .18, 1.55), mats["wood"], col, .1)
    for x, shirt, face in [(-.95, mats["darkshirt"], mats["skin"]), (.95, mats["lightshirt"], mats["skin2"] )]:
        add_sphere("Pillow fallback", (x, .55, .93), (.52, .52, .17), mats["pillow"], col)
        add_sphere("Sleeper head fallback", (x, .48, 1.11), (.24, .27, .24), face, col)
        add_sphere("Sleeper torso fallback", (x, -.28, 1.02), (.48, .78, .27), shirt, col)
        add_sphere("Sleeper forearm fallback", (x + .47, -.2, .91), (.47, .13, .12), shirt, col)
    add_box("Night stand fallback", (-2.45, 1.05, .48), (.65, .65, .92), mats["wood"], col, .08)
    add_sphere("Warm bedside lamp fallback", (-2.45, 1.05, 1.25), (.19, .19, .28), mats["lamp"], col)


def make_mosquito(col, mats, start_frame, end_frame):
    body = add_sphere("Mosquito thorax [FALLBACK_PROCEDURAL]", (.2, -1.3, 2.15), (.16, .23, .17), mats["bug"], col)
    abdomen = add_sphere("Mosquito abdomen [FALLBACK_PROCEDURAL]", (.0, -1.32, 2.1), (.36, .13, .14), mats["bug"], col)
    head = add_sphere("Mosquito head [FALLBACK_PROCEDURAL]", (.42, -1.31, 2.2), (.12, .12, .12), mats["bug"], col)
    proboscis = add_rod("Proboscis fallback", (.51, -1.31, 2.2), (.78, -1.31, 2.2), .018, mats["bug"], col)
    for i, (dx, dz) in enumerate([(-.17,-.35),(-.08,-.52),(.15,-.37)]):
        add_rod(f"Mosquito leg L{i} fallback", (.15, -1.3, 2.12), (.15+dx, -1.32, 2.12+dz), .012, mats["bug"], col)
        add_rod(f"Mosquito leg R{i} fallback", (.15, -1.28, 2.12), (.15-dx, -1.25, 2.12+dz), .012, mats["bug"], col)
    left = add_sphere("Mosquito wing L fallback", (.05, -1.25, 2.32), (.34, .055, .11), mats["wing"], col)
    right = add_sphere("Mosquito wing R fallback", (.14, -1.36, 2.34), (.34, .055, .11), mats["wing"], col)
    for wing in [left, right]:
        wing.rotation_euler[1] = math.radians(28 if wing == left else -28)
    for obj in [body, abdomen, head, proboscis, left, right]:
        key_hide(obj, start_frame, end_frame)
    # Deterministic, absolute frame-authored hover path; no accumulated per-frame offsets.
    flying_parts = [body, abdomen, head, proboscis, left, right]
    base_positions = {obj: obj.location.copy() for obj in flying_parts}
    hover_step = max(1, (end_frame - start_frame) // 24)
    for frame in range(start_frame, end_frame + 1, hover_step):
        phase = (frame - start_frame) / max(1, end_frame - start_frame)
        for obj in flying_parts:
            base = base_positions[obj]
            obj.location = (base.x + math.sin(phase * math.tau) * .22,
                           base.y + math.cos(phase * math.tau) * .06,
                           base.z + math.sin(phase * math.tau * 2) * .12)
            obj.keyframe_insert(data_path="location", frame=frame)
    for obj in flying_parts:
        base = base_positions[obj]
        obj.location = (base.x, base.y, base.z)
        obj.keyframe_insert(data_path="location", frame=end_frame)
    for wing in [left, right]:
        for frame in range(start_frame, end_frame + 1, 2):
            wing.rotation_euler[0] = math.sin((frame / 60.0) * math.tau * 30) * .12
            wing.keyframe_insert(data_path="rotation_euler", frame=frame)
    return [body, abdomen, head, proboscis, left, right]


def make_fan(col, mats, start_frame, end_frame):
    x, y = 1.6, -.4
    foot = add_cylinder("Fan foot fallback", (x,y,.09), .42, .18, mats["metal"], col)
    snap_to_terrain(foot, x, y)
    add_rod("Fan pole fallback", (x,y,.18), (x,y,1.6), .07, mats["metal"], col)
    hub = add_sphere("Fan hub fallback", (x,y,1.72), (.17,.17,.17), mats["metal"], col)
    rotor = bpy.data.objects.new("Fan rotor [PROCEDURAL]", None)
    col.objects.link(rotor)
    rotor.location = (x, y, 1.72)
    bpy.context.view_layer.update()
    blades = []
    for angle in [0, 2*math.pi/3, 4*math.pi/3]:
        blade = add_sphere("Fan blade fallback", (x + math.sin(angle)*.45, y, 1.72 + math.cos(angle)*.45), (.12,.1,.48), mats["metal"], col)
        blade.parent = rotor
        blade.matrix_parent_inverse = rotor.matrix_world.inverted()
        blades.append(blade)
    guard = add_torus("Fan guard fallback", (x,y,1.72), .62, .025, mats["metal"], col)
    guard.rotation_euler[0] = math.radians(90)
    spin_step = 2
    for frame in range(start_frame, end_frame + 1, spin_step):
        rotor.rotation_euler[1] = (frame - start_frame) / 60.0 * math.tau * 18.0
        rotor.keyframe_insert(data_path="rotation_euler", frame=frame)
    rotor.keyframe_insert(data_path="rotation_euler", frame=end_frame)
    for obj in [hub, rotor, *blades, guard]:
        key_hide(obj, start_frame, end_frame)


def make_co2_plume(col, mats, start_frame, end_frame):
    """Stylized 3D CO2 trail particles, explicitly a procedural visualization."""
    step = max(1, (end_frame - start_frame) // 12)
    for i in range(28):
        phase = i / 27.0
        base = Vector((-.55 + math.sin(i * 1.7) * .42, -.55 + math.cos(i * 1.3) * .18, 1.15 + phase * 1.8))
        size = .035 + .035 * (1.0 - phase)
        particle = add_sphere(f"CO2 trail particle {i:02d} [FALLBACK]", base, (size, size, size), mats["co2"], col, 12, 8)
        for frame in range(start_frame, end_frame + 1, step):
            t = (frame - start_frame) / 60.0
            particle.location = (base.x + math.sin(t * 1.2 + i) * .12,
                                 base.y + math.cos(t * .9 + i * .4) * .08,
                                 base.z + t * .035)
            particle.keyframe_insert(data_path="location", frame=frame)
        key_hide(particle, start_frame, end_frame)


def make_antenna_radar(col, mats, start_frame, end_frame):
    """Macro antennae and expanding radar rings around the procedural insect proxy."""
    head = Vector((.42, -1.31, 2.2))
    for side in (-1, 1):
        antenna = add_rod(f"Mosquito antenna {side:+d} [FALLBACK]", head,
                          (head.x + side * .19, head.y - .015, head.z + .25), .012, mats["bug"], col, 8)
        key_hide(antenna, start_frame, end_frame)
    for i in range(3):
        ring = add_torus(f"Antenna radar wave {i+1} [FALLBACK]", (head.x, head.y - .08, head.z), .22 + i * .13, .009, mats["ring"], col)
        ring.rotation_euler[0] = math.radians(90)
        for frame in range(start_frame, end_frame + 1, 6):
            phase = ((frame - start_frame) / max(1, end_frame - start_frame) + i / 3) % 1.0
            ring.scale = (.55 + phase * .9, .55 + phase * .9, .55 + phase * .9)
            ring.keyframe_insert(data_path="scale", frame=frame)
        key_hide(ring, start_frame, end_frame)


def make_airflow_solution(col, mats, start_frame, end_frame):
    """Deterministic airflow particle lanes between the fan and mosquito proxy."""
    step = max(1, (end_frame - start_frame) // 18)
    origin = Vector((1.45, -.48, 1.78))
    target = Vector((.12, -1.22, 2.12))
    for lane in range(5):
        for i in range(5):
            phase = i / 5.0
            particle = add_sphere(f"Airflow lane {lane} particle {i} [FALLBACK]",
                                  origin, (.022, .022, .022), mats["airflow"], col, 10, 6)
            for frame in range(start_frame, end_frame + 1, step):
                t = ((frame - start_frame) / max(1, end_frame - start_frame) + phase) % 1.0
                particle.location = (origin.x + (target.x - origin.x) * t,
                                     origin.y + (target.y - origin.y) * t + math.sin(t * math.pi * 4 + lane) * .08,
                                     origin.z + (target.z - origin.z) * t + (lane - 2) * .09)
                particle.keyframe_insert(data_path="location", frame=frame)
            key_hide(particle, start_frame, end_frame)


def make_scene_shot(shot, mats, qa):
    start_frame, end_frame = shot["frameRange"]
    col = collection(shot["shotId"])
    key = shot["visualKey"]
    assets = set(shot["visibleAssets"])
    if "env_bedroom_set" in assets or "char_human_male_a" in assets or "char_human_male_b" in assets:
        make_bedroom(col, mats)
    if "insect_mosquito_hero" in assets:
        make_mosquito(col, mats, start_frame + 1, end_frame)
    if key == "airflow_dodge":
        hand = add_sphere("Slap hand contact proxy [SAFE]", (.76,-.46,1.25), (.22,.12,.12), mats["skin"], col)
        # Motion intentionally arcs away from chest; conservative clearance proxy recorded below.
        for frame, loc in [(start_frame+1,(.72,-.46,1.2)), (start_frame+(end_frame-start_frame)//2,(.9,-.42,1.72)), (end_frame,(1.15,-.35,1.88))]:
            hand.location = loc
            hand.keyframe_insert(data_path="location", frame=frame)
        chest = Vector((0,-.4,1.05))
        minimum = min((Vector(loc)-chest).length for _,loc in [(start_frame+1,(.72,-.46,1.2)),(start_frame+(end_frame-start_frame)//2,(.9,-.42,1.72)),(end_frame,(1.15,-.35,1.88))])
        qa[shot["shotId"]] = {"handToChestProxyMinM": round(minimum,3), "requiredMinM": .24, "status": "PASS_PROXY_ONLY" if minimum >= .24 else "FAIL"}
        key_hide(hand, start_frame+1, end_frame)
    if key == "co2_plume":
        make_co2_plume(col, mats, start_frame + 1, end_frame)
    if key == "antenna_radar":
        make_antenna_radar(col, mats, start_frame + 1, end_frame)
    if key == "airflow_solution":
        make_airflow_solution(col, mats, start_frame + 1, end_frame)
    if key == "thermal_fresnel":
        add_sphere("Thermal contour proxy", (-.95,-.5,1.1), (.08,.9,.38), mats["heat"], col)
        for i in range(3):
            contour = add_torus(f"Thermal contour ring {i+1} [FALLBACK]", (-.95,-.51,1.1), .38 + i*.12, .012, mats["heat"], col)
            contour.rotation_euler[0] = math.radians(90)
            key_hide(contour, start_frame + 1, end_frame)
    if key == "layered_cutaway":
        for i, (z, h, mat) in enumerate([(1.0,.25,mats["skin_top"]),(.45,.75,mats["skin_mid"]),(-.25,.65,mats["skin_low"])]):
            add_box(f"Skin cross-section layer {i+1}", (0,-.1,z), (3.8,1.2,h), mat, col, .06)
        for i in range(14):
            angle = i * 1.618
            add_sphere(f"Microbiome particle {i:02d}", (math.sin(angle)*1.35,-.85,.62+math.cos(angle*.8)*.15), (.08,.08,.08), mats["microbe"], col, 12, 8)
    if key == "comparison_labels":
        for x, color in [(-1.25,mats["darkshirt"]),(1.25,mats["lightshirt"])]:
            add_sphere("Comparison head fallback", (x,-.5,1.7), (.38,.36,.38), mats["skin"], col)
            add_sphere("Comparison torso fallback", (x,-.42,.92), (.58,.34,.73), color, col)
        add_box("Studio slate backdrop", (0,1.6,1.5), (5.5,.12,4.5), mats["studio"], col)
    if key == "silhouette_compare":
        add_box("Dark silhouette card", (-1.05,-.85,1.1), (.95,.14,1.75), mats["darkshirt"], col, .15)
        add_box("Light silhouette card", (1.05,-.85,1.1), (.95,.14,1.75), mats["lightshirt"], col, .15)
    if key == "xray_abdomen":
        add_sphere("X-ray abdomen inner glow proxy", (.05,-1.3,2.1), (.22,.11,.12), mats["toxin"], col)
    if "prop_fan_standing" in assets:
        make_fan(col, mats, start_frame+1, end_frame)
    if shot.get("rings"):
        for j in range(2 if shot["rings"][0].get("double") else 1):
            ring = add_torus("Target ring fallback", (.2,-1.2,.05+j*.012), .52+j*.16, .018, mats["ring"], col)
            for frame in range(start_frame+1,end_frame+1,12):
                phase=(frame-start_frame)/max(1,end_frame-start_frame)
                ring.scale=(.82+phase*.5, .82+phase*.5, 1)
                ring.keyframe_insert(data_path="scale", frame=frame)
            key_hide(ring,start_frame+1,end_frame)
    # All objects in a shot collection are hidden outside its half-open frame interval.
    for obj in list(col.objects):
        if not any(kp.co.x >= 1 for fc in (obj.animation_data.action.fcurves if obj.animation_data and obj.animation_data.action else []) for kp in fc.keyframe_points):
            key_hide(obj, start_frame+1, end_frame)
    return col


def create_camera(storyboard):
    cam_data = bpy.data.cameras.new("Vertical documentary camera")
    cam = bpy.data.objects.new("Episode camera", cam_data)
    bpy.context.scene.collection.objects.link(cam)
    bpy.context.scene.camera = cam
    cam_data.sensor_fit = "VERTICAL"
    cam_data.lens = 35
    for shot in storyboard["shots"]:
        camera = shot.get("camera") or {}
        if not camera: continue
        start, end = shot["frameRange"]
        start_frame, end_frame = start+1, max(start+2,end)
        target = Vector((0,0,1.0))
        # Storyboard camera coordinates are expressed in Three.js Y-up; convert to Blender Z-up.
        def convert(point): return Vector((point[0], -point[2], point[1]))
        p0, p1 = convert(camera["startPos"]), convert(camera["endPos"])
        target = convert(camera["target"])
        for frame, pos in [(start_frame,p0),(end_frame,p1)]:
            cam.location = pos
            direction = target - cam.location
            cam.rotation_euler = direction.to_track_quat("-Z","Y").to_euler()
            cam.keyframe_insert(data_path="location", frame=frame)
            cam.keyframe_insert(data_path="rotation_euler", frame=frame)
        cam_data.lens = 32.0 / (2.0 * math.tan(math.radians(camera.get("fov",40))/2.0))
        cam_data.keyframe_insert(data_path="lens", frame=start_frame)
        cam_data.keyframe_insert(data_path="lens", frame=end_frame)
    if cam.animation_data and cam.animation_data.action:
        for fc in action_fcurves(cam):
            for point in fc.keyframe_points:
                point.interpolation = "BEZIER"
    return cam


def setup_render(args, storyboard):
    scene = bpy.context.scene
    scene.render.resolution_x = 1080
    scene.render.resolution_y = 1920
    scene.render.resolution_percentage = max(10, min(100, round(args.resolution_scale * 100)))
    scene.render.fps = 60
    scene.render.fps_base = 1.0
    scene.frame_start = 1
    scene.frame_end = storyboard["totalFrames"]
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGBA"
    scene.render.use_motion_blur = True
    scene.render.motion_blur_shutter = .5
    scene.view_settings.view_transform = "AgX" if "AgX" in bpy.types.ColorManagedViewSettings.bl_rna.properties["view_transform"].enum_items.keys() else scene.view_settings.view_transform
    if args.engine in ("AUTO","EEVEE"):
        found = False
        for engine_name in ("BLENDER_EEVEE", "BLENDER_EEVEE_NEXT"):
            try:
                scene.render.engine = engine_name
                found = True
                break
            except TypeError:
                pass
        if not found and args.engine == "EEVEE":
            raise RuntimeError("EEVEE is not available in this Blender build")
    if args.engine == "CYCLES" or scene.render.engine not in ("BLENDER_EEVEE","BLENDER_EEVEE_NEXT"):
        scene.render.engine = "CYCLES"
        scene.cycles.samples = args.samples or (16 if not args.render else 48)
        scene.cycles.use_denoising = True
        scene.cycles.device = "CPU"
        if args.cycles_device in ("AUTO", "GPU"):
            prefs = bpy.context.preferences.addons["cycles"].preferences
            gpu_types = ("OPTIX", "CUDA", "HIP", "ONEAPI")
            gpu_found = False
            for device_type in gpu_types:
                try:
                    prefs.compute_device_type = device_type
                    prefs.get_devices()
                    devices = list(prefs.devices)
                    for device in devices:
                        device.use = device.type != "CPU"
                    if any(device.type != "CPU" for device in devices):
                        scene.cycles.device = "GPU"
                        gpu_found = True
                        print(f"[CYCLES_GPU] Selected {device_type}: {[d.name for d in devices if d.type != 'CPU']}")
                        break
                except (TypeError, RuntimeError):
                    continue
            if args.cycles_device == "GPU" and not gpu_found:
                raise RuntimeError("GPU Cycles was requested, but no supported GPU device was found. Choose --cycles-device CPU or use EEVEE.")
            if not gpu_found:
                print("[CYCLES_CPU] No supported GPU detected; rendering with CPU.")
        elif args.cycles_device == "GPU":
            raise RuntimeError("GPU Cycles was requested but device initialization failed.")
    scene.render.use_motion_blur = bool(args.render and args.resolution_scale >= .5)
    if args.frame_range:
        scene.frame_start, scene.frame_end = args.frame_range
    if args.render:
        output = (ROOT / args.output).resolve()
        output.parent.mkdir(parents=True, exist_ok=True)
        scene.render.image_settings.file_format = "FFMPEG"
        scene.render.ffmpeg.format = "MPEG4"
        scene.render.ffmpeg.codec = "H264"
        scene.render.ffmpeg.constant_rate_factor = "MEDIUM"
        scene.render.ffmpeg.ffmpeg_preset = "GOOD"
        scene.render.filepath = str(output)


def main():
    args = parse_args()
    storyboard = json.loads(STORYBOARD_PATH.read_text(encoding="utf-8"))
    tokens = json.loads(TOKENS_PATH.read_text(encoding="utf-8"))
    clean_scene()
    mats = {
        "floor": material("warm tile",(.28,.25,.22)), "wall": material("muted plaster",(.42,.35,.3)),
        "wood": material("oak wood",(.2,.1,.045)), "sheet": material("cotton",(.76,.75,.69)),
        "pillow": material("pillow",(.85,.82,.73)), "skin": material("warm skin",(.48,.25,.16)), "skin2": material("light skin",(.57,.34,.24)),
        "darkshirt": material("navy shirt",(.025,.045,.09)), "lightshirt": material("cream shirt",(.76,.72,.6)), "lamp": material("warm practical",(1,.58,.17),emission=(1,.34,.07)),
        "bug": material("mosquito dark chitin",(.055,.075,.08),.28,.18), "wing": material("translucent wing fallback",(.62,.83,.88),.25,alpha=.36),
        "metal": material("fan metal",(.28,.39,.45),.24,.75), "ring": material("sonar yellow",(1,.65,.02),.25,.0,emission=(1,.65,.02)),
        "heat": material("thermal orange",(1,.15,.02),.3,emission=(1,.08,.01)), "toxin": material("xray toxin",(1,.92,.07),.2,emission=(1,.8,.01)),
        "skin_top": material("epidermis",(.72,.31,.24)), "skin_mid": material("dermis",(.52,.16,.14)), "skin_low": material("subcutis",(.82,.55,.2)),
        "microbe": material("microbe glow",(.12,.78,.48),.2,emission=(.04,.65,.25)), "studio": material("slate studio",(.07,.11,.22)),
        "co2": material("CO2 visualization cyan",(.08,.56,.82),.32,emission=(.02,.32,.72)),
        "airflow": material("airflow visualization",(.16,.72,.92),.28,emission=(.03,.5,.9))
    }
    world = bpy.data.worlds.new("Night documentary world") if not bpy.data.worlds else bpy.data.worlds[0]
    bpy.context.scene.world = world
    world.use_nodes = True
    world.node_tree.nodes["Background"].inputs["Color"].default_value = (.06,.08,.12,1)
    world.node_tree.nodes["Background"].inputs["Strength"].default_value = .45
    # Soft cinematic key and rim; point-light falloff stays physically plausible.
    light_data = bpy.data.lights.new("Warm key", type="AREA")
    light_data.energy = 900
    light_data.shape = "DISK"
    light_data.size = 5
    light = bpy.data.objects.new("Warm key", light_data)
    bpy.context.scene.collection.objects.link(light)
    light.location = (-3,-4,6)
    light.rotation_euler = (math.radians(25),0,math.radians(-20))
    light_data = bpy.data.lights.new("Cool rim", type="AREA")
    light_data.energy = 450
    light_data.color = (.48,.66,1)
    light_data.size = 3
    rim = bpy.data.objects.new("Cool rim", light_data)
    bpy.context.scene.collection.objects.link(rim)
    rim.location = (3,2,4)
    rim.rotation_euler = (math.radians(20),0,math.radians(150))
    qa = {}
    for shot in storyboard["shots"]:
        make_scene_shot(shot,mats,qa)
    camera = create_camera(storyboard)
    setup_render(args,storyboard)
    scene = bpy.context.scene
    scene.frame_set(1)
    out_path = (ROOT / args.save_project).resolve()
    out_path.parent.mkdir(parents=True,exist_ok=True)
    bpy.ops.wm.save_as_mainfile(filepath=str(out_path))
    grounded = []
    for obj in bpy.data.objects:
        if obj.get("groundSnapExpected"):
            minimum = world_min_z(obj)
            target = sample_terrain_height(obj.get("groundX",0), obj.get("groundY",0))
            delta = abs(minimum-target)
            grounded.append({"object":obj.name,"minZ":round(minimum,5),"groundZ":round(target,5),"deltaM":round(delta,5),"status":"PASS" if delta <= .002 else "FAIL"})
    qa_report = {
        "renderer": "Blender bpy", "blenderVersion": bpy.app.version_string, "fps": 60, "frameRange": [scene.frame_start,scene.frame_end],
        "grounding": grounded, "groundingGate": "PASS" if all(item["status"] == "PASS" for item in grounded) else "FAIL",
        "assetStatus": "PROCEDURAL FALLBACKS ONLY; no external GLB/HDRI/PBR maps installed",
        "shots": qa, "camera": camera.name, "renderRequested": args.render,
        "renderOutput": args.output if args.render else None,
        "note": "Run inside Blender to produce this report. Proxy clearances are not skeletal animation validation."
    }
    (ROOT / "out").mkdir(exist_ok=True)
    (ROOT / "out/blender_build_qa.json").write_text(json.dumps(qa_report,indent=2)+"\n",encoding="utf-8")
    print(f"[PROCEDURAL_FALLBACK] Built scene with {len(storyboard['shots'])} storyboard shots; no external model assets loaded.")
    print(f"Saved Blender project: {out_path}")
    if args.render:
        print("Rendering 3D base plate; full 4440-frame render can be slow.")
        bpy.ops.render.render(animation=True)
        print(f"Rendered Blender base: {(ROOT / args.output).resolve()}")

if __name__ == "__main__":
    main()
