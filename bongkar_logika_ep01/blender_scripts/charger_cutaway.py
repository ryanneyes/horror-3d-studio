"""Model 3D Stop Kontak + Kepala Charger + Boolean Cross-Section + Arus Vampire Power."""
import math
import bpy
from materials_textures import apply_bevel_smooth, make_pbr_material

def build_charger_cutaway(origin=(0.65, 1.35, 1.15)):
    """Bangun stop kontak di dinding, kepala charger dengan Boolean Cutaway, PCB, kumparan tembaga, kapasitor, dan aliran listrik."""
    ox, oy, oz = origin
    col = bpy.data.collections.new("ChargerAssembly")
    bpy.context.scene.collection.children.link(col)

    def link_clean(obj):
        for c in list(obj.users_collection):
            c.objects.unlink(obj)
        col.objects.link(obj)
        return obj

    mat_wall_socket = make_pbr_material("Mat_SocketWhite", (0.90, 0.91, 0.93, 1.0), roughness=0.28)
    mat_switch_red = make_pbr_material("Mat_SwitchRed", (0.88, 0.12, 0.12, 1.0), roughness=0.30, emission_color=(1.0, 0.18, 0.1, 1.0), emission_strength=1.5)
    mat_charger_body = make_pbr_material("Mat_ChargerABS", (0.94, 0.95, 0.97, 1.0), roughness=0.22, coat_weight=0.5)
    mat_metal = make_pbr_material("Mat_MetalChrome", (0.85, 0.87, 0.90, 1.0), metallic=0.95, roughness=0.18)
    mat_pcb = make_pbr_material("Mat_PCB_Green", (0.04, 0.34, 0.14, 1.0), roughness=0.35, coat_weight=0.4)
    mat_copper = make_pbr_material("Mat_CopperCoil", (0.85, 0.42, 0.18, 1.0), metallic=0.92, roughness=0.22, emission_color=(1.0, 0.25, 0.02, 1.0), emission_strength=0.0)
    mat_cap = make_pbr_material("Mat_Capacitor", (0.05, 0.08, 0.16, 1.0), metallic=0.25, roughness=0.25, emission_color=(1.0, 0.12, 0.02, 1.0), emission_strength=0.0)
    mat_current = make_pbr_material("Mat_VampireCurrent", (0.22, 0.74, 0.97, 1.0), roughness=0.1, emission_color=(0.22, 0.74, 0.97, 1.0), emission_strength=0.0)

    # 1. Stop Kontak Dinding + Sakelar Merah
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=(ox, oy + 0.08, oz))
    socket = link_clean(bpy.context.active_object)
    socket.name = "Wall_Socket"
    socket.scale = (0.28, 0.06, 0.28)
    bpy.ops.object.transform_apply(scale=True)
    socket.data.materials.append(mat_wall_socket)
    apply_bevel_smooth(socket, width=0.012, segments=4)

    bpy.ops.mesh.primitive_cube_add(size=1.0, location=(ox + 0.09, oy + 0.04, oz + 0.07))
    switch = link_clean(bpy.context.active_object)
    switch.name = "Socket_Switch"
    switch.scale = (0.05, 0.04, 0.07)
    bpy.ops.object.transform_apply(scale=True)
    switch.data.materials.append(mat_switch_red)
    apply_bevel_smooth(switch, width=0.005, segments=3)

    # 2. Casing Charger Berongga (Solidify) + Boolean Cutter untuk 3D Cutaway
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=(ox, oy - 0.11, oz))
    casing = link_clean(bpy.context.active_object)
    casing.name = "Charger_Casing"
    casing.scale = (0.16, 0.24, 0.14)
    bpy.ops.object.transform_apply(scale=True)
    casing.data.materials.append(mat_charger_body)
    apply_bevel_smooth(casing, width=0.016, segments=4)
    solid = casing.modifiers.new("Solidify", "SOLIDIFY")
    solid.thickness = 0.012

    # Cutter objek tak terlihat saat render — dianimasikan masuk saat Scene 03 Cutaway
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=(ox - 0.22, oy - 0.26, oz + 0.03))
    cutter = link_clean(bpy.context.active_object)
    cutter.name = "Cutaway_Boolean_Cutter"
    cutter.scale = (0.24, 0.28, 0.22)
    bpy.ops.object.transform_apply(scale=True)
    cutter.hide_render = True
    cutter.display_type = "WIRE"

    bool_mod = casing.modifiers.new("CutawayBool", "BOOLEAN")
    bool_mod.operation = "DIFFERENCE"
    bool_mod.solver = "EXACT"
    bool_mod.object = cutter

    # Pin Colokan Logam (menancap ke stop kontak)
    for px in (-0.035, 0.035):
        bpy.ops.mesh.primitive_cylinder_add(vertices=20, radius=0.009, depth=0.08, location=(ox + px, oy + 0.03, oz), rotation=(math.radians(90), 0, 0))
        pin = link_clean(bpy.context.active_object)
        pin.name = f"Charger_Pin_{px:+.3f}"
        pin.data.materials.append(mat_metal)
        apply_bevel_smooth(pin, width=0.002, segments=2)

    # 3. Komponen Internal: PCB + Transformator Kumparan Tembaga + Kapasitor Elektrolit
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=(ox, oy - 0.11, oz - 0.035))
    pcb = link_clean(bpy.context.active_object)
    pcb.name = "Internal_PCB"
    pcb.scale = (0.125, 0.195, 0.012)
    bpy.ops.object.transform_apply(scale=True)
    pcb.data.materials.append(mat_pcb)
    apply_bevel_smooth(pcb, width=0.002, segments=2)

    # Kumparan Transformator Tembaga (lilitan torus bertumpuk)
    coils = []
    for k in range(6):
        bpy.ops.mesh.primitive_torus_add(
            major_radius=0.026, minor_radius=0.0055,
            location=(ox - 0.015, oy - 0.09, oz - 0.01 + k * 0.010),
        )
        coil = link_clean(bpy.context.active_object)
        coil.name = f"Copper_Coil_{k}"
        coil.data.materials.append(mat_copper)
        for p in coil.data.polygons:
            p.use_smooth = True
        coils.append(coil)

    # Kapasitor Elektrolit Primer
    bpy.ops.mesh.primitive_cylinder_add(vertices=28, radius=0.022, depth=0.068, location=(ox + 0.032, oy - 0.06, oz + 0.005))
    cap = link_clean(bpy.context.active_object)
    cap.name = "Primary_Capacitor"
    cap.data.materials.append(mat_cap)
    apply_bevel_smooth(cap, width=0.004, segments=3)

    # Jalur Emisi Arus Vampire Power (loop berputar di sirkuit primer)
    bpy.ops.mesh.primitive_torus_add(
        major_radius=0.048, minor_radius=0.0045,
        location=(ox + 0.005, oy - 0.075, oz + 0.012),
    )
    current_ring = link_clean(bpy.context.active_object)
    current_ring.name = "Vampire_Current_Loop"
    current_ring.data.materials.append(mat_current)
    for p in current_ring.data.polygons:
        p.use_smooth = True

    return {
        "casing": casing,
        "cutter": cutter,
        "switch": switch,
        "capacitor": cap,
        "current_ring": current_ring,
        "mat_copper": mat_copper,
        "mat_cap": mat_cap,
        "mat_current": mat_current,
        "mat_switch": mat_switch_red,
        "origin": origin,
    }
