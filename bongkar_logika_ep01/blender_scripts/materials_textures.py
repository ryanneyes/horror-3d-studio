"""Helper geometri ber-Bevel, shader Principled BSDF realistis, & tekstur kaos BONGKAR LOGIKA."""
import math
from pathlib import Path
import bpy
from PIL import Image, ImageDraw, ImageFont

def apply_bevel_smooth(obj, width: float = 0.008, segments: int = 3) -> None:
    """Wajib: tidak ada objek tajam polos — semua mesh mendapat Bevel + Shade Smooth."""
    if obj.type != "MESH":
        return
    bev = obj.modifiers.new(name="Bevel", type="BEVEL")
    bev.width = width
    bev.segments = segments
    bev.limit_method = "ANGLE"
    bev.angle_limit = math.radians(30)
    for poly in obj.data.polygons:
        poly.use_smooth = True

def _set_bsdf(bsdf, name: str, value) -> None:
    if name in bsdf.inputs:
        bsdf.inputs[name].default_value = value

def make_pbr_material(
    name: str,
    base_color=(0.8, 0.8, 0.8, 1.0),
    metallic: float = 0.0,
    roughness: float = 0.35,
    transmission: float = 0.0,
    emission_color=None,
    emission_strength: float = 0.0,
    coat_weight: float = 0.0,
):
    mat = bpy.data.materials.get(name) or bpy.data.materials.new(name=name)
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()

    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])

    _set_bsdf(bsdf, "Base Color", base_color)
    _set_bsdf(bsdf, "Metallic", metallic)
    _set_bsdf(bsdf, "Roughness", roughness)
    _set_bsdf(bsdf, "Transmission Weight", transmission)
    _set_bsdf(bsdf, "Transmission", transmission)  # Fallback Blender 3.6
    _set_bsdf(bsdf, "Coat Weight", coat_weight)

    if emission_color is not None:
        _set_bsdf(bsdf, "Emission Color", emission_color)
        _set_bsdf(bsdf, "Emission", emission_color)
        _set_bsdf(bsdf, "Emission Strength", emission_strength)
    return mat

def generate_tshirt_texture(out_path: Path) -> Path:
    """Render tekstur kaos hitam + tulisan 'bongkar' (putih) + 'logika' (#38BDF8) + ikon roda gigi (#FFD43B)."""
    out_path.parent.mkdir(parents=True, exist_ok=True)
    size = 1024
    img = Image.new("RGBA", (size, size), (18, 20, 26, 255))
    draw = ImageDraw.Draw(img)

    # Ikon roda gigi kuning (#FFD43B) di atas teks bagian dada (area UV tengah-depan)
    cx, cy = 512, 370
    r_outer, r_inner = 56, 40
    yellow = (255, 212, 59, 255)
    for i in range(10):
        ang = math.radians(i * 36)
        px = cx + math.cos(ang) * r_outer
        py = cy + math.sin(ang) * r_outer
        draw.ellipse((px - 11, py - 11, px + 11, py + 11), fill=yellow)
    draw.ellipse((cx - r_inner, cy - r_inner, cx + r_inner, cy + r_inner), fill=yellow)
    draw.ellipse((cx - 18, cy - 18, cx + 18, cy + 18), fill=(18, 20, 26, 255))

    def load_font(sz: int):
        for fp in (
            "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
            "/System/Library/Fonts/Supplemental/Arial Bold.ttf",
            "C:/Windows/Fonts/arialbd.ttf",
        ):
            if Path(fp).exists():
                return ImageFont.truetype(fp, sz)
        return ImageFont.load_default()

    font = load_font(74)
    w_bongkar = draw.textbbox((0, 0), "bongkar", font=font)[2]
    w_logika = draw.textbbox((0, 0), "logika", font=font)[2]
    draw.text((512 - w_bongkar / 2, 445), "bongkar", fill=(255, 255, 255, 255), font=font)
    draw.text((512 - w_logika / 2, 520), "logika", fill=(56, 189, 248, 255), font=font)

    img.save(out_path)
    return out_path

def make_tshirt_material(tex_path: Path):
    mat = bpy.data.materials.new("Mat_Tshirt_BongkarLogika")
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()

    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    tex = nt.nodes.new("ShaderNodeTexImage")
    tex.image = bpy.data.images.load(str(tex_path))
    tex.extension = "EXTEND"

    # Mapping proyeksi kotak bagian dada
    tc = nt.nodes.new("ShaderNodeTexCoord")
    mp = nt.nodes.new("ShaderNodeMapping")
    mp.inputs["Location"].default_value = (0.0, 0.0, 0.0)
    nt.links.new(tc.outputs["UV"], mp.inputs["Vector"])
    nt.links.new(mp.outputs["Vector"], tex.inputs["Vector"])
    nt.links.new(tex.outputs["Color"], bsdf.inputs["Base Color"])
    _set_bsdf(bsdf, "Roughness", 0.78)
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
    return mat
