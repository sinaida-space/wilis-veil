"""Build and Cycles-bake the Salle Le Peletier 3D architectural shell.

Deterministic headless Blender 5.2 script deriving 100% original procedural
geometry from public-domain Debret (1821) and Donnet (1840) metrics aligned
to js/peletier.js. Outputs:
  - assets/peletier-shell.glb
  - assets/peletier-shell-lm.webp
  - assets/peletier-shell.meta.json

Run:
  /Applications/Blender.app/Contents/MacOS/Blender -b -P tools/build_peletier_shell.py
"""

from __future__ import annotations

import json
import math
import os
import struct
import time
from pathlib import Path

import bmesh
import bpy
from mathutils import Vector

# ---------------------------------------------------------------------------
# Debret (1821) / Donnet (1840) building metrics in metres (matches js/peletier.js)
# WebGL Y-up convention: x = width, y = height, z = depth (facade -z, stage +z)
# ---------------------------------------------------------------------------
CZ = -4.0
R_IN = 11.35
R_OUT = 16.0
ALPHA = 0.62
ST = {"x": 15.9, "z0": 11.5, "z1": 39.4, "floor": 1.0, "top": 26.3}
FX = 29.25

TIERS = [
    (1.7, R_IN, ALPHA),
    (4.3, R_IN, ALPHA + 0.02),
    (6.9, R_IN, ALPHA + 0.04),
    (10.2, R_IN + 0.6, ALPHA + 0.06),
    (13.3, R_IN + 1.2, ALPHA + 0.08),
]

CHANDELIER_CENTER = [0.0, 12.45, -4.0]
STAGE_APRON_Z = 6.9
PROSCENIUM_Z = 10.5
FOOTLIGHTS_Z = 10.9

HERO_CAMERA = {
    "eye": [0.0, 6.4, -12.5],
    "target": [0.0, 5.0, 22.0],
    "fov": 56.0,
    "fog": 0.011,
}
PORTRAIT_CAMERA = {
    "eye": [0.0, 30.0, -27.0],
    "target": [0.0, 3.0, 7.0],
    "fov": 82.0,
    "fog": 0.009,
}

LIGHTMAP_SIZE = 2048
BAKE_SAMPLES = 40
WEBP_QUALITY = 88

REPO_ROOT = Path(__file__).resolve().parent.parent
OUT_GLB = REPO_ROOT / "assets" / "peletier-shell.glb"
OUT_LM = REPO_ROOT / "assets" / "peletier-shell-lm.webp"
OUT_META = REPO_ROOT / "assets" / "peletier-shell.meta.json"


def to_blender(x: float, y: float, z: float) -> Vector:
    """Convert WebGL Y-up coords (x, y, z) to Blender Z-up (x, -z, y).

    Blender's glTF exporter (export_yup=True) maps (X_b, Y_b, Z_b) -> (X_b, Z_b, -Y_b),
    so placing vertices at (x, -z, y) yields exact peletier.js coordinates in the GLB.
    """
    return Vector((x, -z, y))


def at_arc(r: float, a: float, y: float) -> tuple[float, float, float]:
    """Point on horseshoe circle centred at (0, y, CZ)."""
    return (r * math.sin(a), y, CZ + r * math.cos(a))


# ---------------------------------------------------------------------------
# BMesh procedural geometry helpers
# ---------------------------------------------------------------------------
class MeshBuilder:
    """Accumulates watertight procedural architectural primitives into a BMesh."""

    def __init__(self, name: str) -> None:
        self.name = name
        self.bm = bmesh.new()
        self.inward_faces: list[bmesh.types.BMFace] = []

    def _add_face(
        self, verts: list[bmesh.types.BMVert], mat_idx: int, smooth: bool = False
    ) -> bmesh.types.BMFace | None:
        clean: list[bmesh.types.BMVert] = []
        for v in verts:
            if not clean or (v.co - clean[-1].co).length > 1e-6:
                clean.append(v)
        if len(clean) >= 2 and (clean[0].co - clean[-1].co).length <= 1e-6:
            clean.pop()
        if len(clean) < 3:
            return None
        try:
            f = self.bm.faces.new(clean)
        except ValueError:
            return None
        f.material_index = mat_idx
        f.smooth = smooth
        return f

    def add_box(
        self,
        x0: float,
        x1: float,
        y0: float,
        y1: float,
        z0: float,
        z1: float,
        mat_idx: int,
        include_bottom: bool = True,
    ) -> None:
        if x1 <= x0 + 1e-5 or y1 <= y0 + 1e-5 or z1 <= z0 + 1e-5:
            return
        pts = [
            to_blender(x0, y0, z0),
            to_blender(x1, y0, z0),
            to_blender(x1, y0, z1),
            to_blender(x0, y0, z1),
            to_blender(x0, y1, z0),
            to_blender(x1, y1, z0),
            to_blender(x1, y1, z1),
            to_blender(x0, y1, z1),
        ]
        vs = [self.bm.verts.new(p) for p in pts]
        quads = [
            (vs[0], vs[1], vs[5], vs[4]),
            (vs[1], vs[2], vs[6], vs[5]),
            (vs[2], vs[3], vs[7], vs[6]),
            (vs[3], vs[0], vs[4], vs[7]),
            (vs[4], vs[5], vs[6], vs[7]),
        ]
        if include_bottom:
            quads.append((vs[0], vs[3], vs[2], vs[1]))
        for q in quads:
            self._add_face(list(q), mat_idx, smooth=False)

    def add_quad_prism(
        self,
        p0: tuple[float, float, float],
        p1: tuple[float, float, float],
        p2: tuple[float, float, float],
        p3: tuple[float, float, float],
        offset: tuple[float, float, float],
        mat_idx: int,
        cap_sides: bool = True,
    ) -> None:
        """Create a prism by extruding quad (p0..p3) by offset."""
        ox, oy, oz = offset
        a = [self.bm.verts.new(to_blender(*p)) for p in (p0, p1, p2, p3)]
        b = [
            self.bm.verts.new(to_blender(p[0] + ox, p[1] + oy, p[2] + oz))
            for p in (p0, p1, p2, p3)
        ]
        self._add_face([a[0], a[1], a[2], a[3]], mat_idx, False)
        self._add_face([b[3], b[2], b[1], b[0]], mat_idx, False)
        if cap_sides:
            for i in range(4):
                j = (i + 1) % 4
                self._add_face([a[i], a[j], b[j], b[i]], mat_idx, False)
        else:
            # Front edge facing auditorium center only (p0 -> p3)
            self._add_face([a[3], a[0], b[0], b[3]], mat_idx, False)

    def add_arc_ring(
        self,
        r0: float,
        r1: float,
        a0: float,
        a1: float,
        y0: float,
        y1: float,
        n: int,
        mat_idx: int,
        closed_ends: bool = True,
        smooth_cyl: bool = True,
        include_bottom: bool = True,
        include_outer: bool = True,
    ) -> None:
        """Cylindrical arc segment matching peletier.js arc()."""
        full_circle = (not closed_ends) and abs((a1 - a0) - math.tau) < 1e-4
        count = n if full_circle else n + 1
        ring_in_bot, ring_in_top, ring_out_bot, ring_out_top = [], [], [], []
        for i in range(count):
            a = a0 + (a1 - a0) * (i / n)
            ring_in_bot.append(self.bm.verts.new(to_blender(*at_arc(r0, a, y0))))
            ring_in_top.append(self.bm.verts.new(to_blender(*at_arc(r0, a, y1))))
            ring_out_bot.append(self.bm.verts.new(to_blender(*at_arc(r1, a, y0))))
            ring_out_top.append(self.bm.verts.new(to_blender(*at_arc(r1, a, y1))))

        for i in range(n):
            j = (i + 1) % n if full_circle else i + 1
            self._add_face(
                [ring_in_bot[i], ring_in_bot[j], ring_in_top[j], ring_in_top[i]],
                mat_idx,
                smooth=smooth_cyl,
            )
            if include_outer:
                self._add_face(
                    [ring_out_bot[j], ring_out_bot[i], ring_out_top[i], ring_out_top[j]],
                    mat_idx,
                    smooth=smooth_cyl,
                )
            self._add_face(
                [ring_in_top[i], ring_in_top[j], ring_out_top[j], ring_out_top[i]],
                mat_idx,
                smooth=False,
            )
            if include_bottom:
                self._add_face(
                    [ring_out_bot[i], ring_out_bot[j], ring_in_bot[j], ring_in_bot[i]],
                    mat_idx,
                    smooth=False,
                )

        if closed_ends:
            self._add_face(
                [ring_in_bot[0], ring_in_top[0], ring_out_top[0], ring_out_bot[0]],
                mat_idx,
                smooth=False,
            )
            self._add_face(
                [ring_out_bot[n], ring_out_top[n], ring_in_top[n], ring_in_bot[n]],
                mat_idx,
                smooth=False,
            )

    def add_lathe(
        self,
        cx: float,
        cz: float,
        profile: list[tuple[float, float]],
        n: int,
        mat_idx: int,
        smooth: bool = True,
        cap_bottom: bool = True,
        cap_top: bool = True,
    ) -> None:
        """Closed surface of revolution around vertical axis (cx, y, cz)."""
        rings: list[list[bmesh.types.BMVert]] = []
        for r, y in profile:
            ring = []
            for i in range(n):
                a = (i / n) * math.tau
                ring.append(self.bm.verts.new(to_blender(cx + r * math.cos(a), y, cz + r * math.sin(a))))
            rings.append(ring)

        for k in range(len(profile) - 1):
            r_a = rings[k]
            r_b = rings[k + 1]
            for i in range(n):
                j = (i + 1) % n
                self._add_face([r_a[i], r_a[j], r_b[j], r_b[i]], mat_idx, smooth=smooth)

        if cap_bottom and profile[0][0] > 1e-4:
            self._add_face(list(reversed(rings[0])), mat_idx, smooth=False)
        if cap_top and profile[-1][0] > 1e-4:
            self._add_face(list(rings[-1]), mat_idx, smooth=False)

    def add_arch_wall(
        self,
        xc: float,
        half: float,
        spring: float,
        top: float,
        z0: float,
        z1: float,
        n: int,
        mat_idx: int,
        band: float = 0.0,
        band_mat_idx: int | None = None,
    ) -> None:
        """Wall pierced by a semicircular arch with soffit and optional projecting archivolt."""
        front_arch, back_arch, front_top, back_top = [], [], [], []
        for i in range(n + 1):
            a = math.pi * (1.0 - i / n)
            ax = xc + half * math.cos(a)
            ay = spring + half * math.sin(a)
            front_arch.append(self.bm.verts.new(to_blender(ax, ay, z0)))
            back_arch.append(self.bm.verts.new(to_blender(ax, ay, z1)))
            front_top.append(self.bm.verts.new(to_blender(ax, top, z0)))
            back_top.append(self.bm.verts.new(to_blender(ax, top, z1)))

        for i in range(n):
            self._add_face(
                [front_arch[i], front_arch[i + 1], front_top[i + 1], front_top[i]], mat_idx, False
            )
            self._add_face(
                [back_arch[i + 1], back_arch[i], back_top[i], back_top[i + 1]], mat_idx, False
            )
            self._add_face(
                [front_arch[i + 1], front_arch[i], back_arch[i], back_arch[i + 1]], mat_idx, True
            )
            self._add_face(
                [front_top[i], front_top[i + 1], back_top[i + 1], back_top[i]], mat_idx, False
            )

        self._add_face([front_arch[0], front_top[0], back_top[0], back_arch[0]], mat_idx, False)
        self._add_face([front_top[n], front_arch[n], back_arch[n], back_top[n]], mat_idx, False)

        if band > 0:
            bm_idx = band_mat_idx if band_mat_idx is not None else mat_idx
            zb = z0 - 0.16
            in_f, in_b, out_f, out_b = [], [], [], []
            for i in range(n + 1):
                a = math.pi * (1.0 - i / n)
                c, s = math.cos(a), math.sin(a)
                in_f.append(self.bm.verts.new(to_blender(xc + half * c, spring + half * s, zb)))
                in_b.append(self.bm.verts.new(to_blender(xc + half * c, spring + half * s, z0 + 0.02)))
                out_f.append(
                    self.bm.verts.new(to_blender(xc + (half + band) * c, spring + (half + band) * s, zb))
                )
                out_b.append(
                    self.bm.verts.new(to_blender(xc + (half + band) * c, spring + (half + band) * s, z0 + 0.02))
                )
            for i in range(n):
                self._add_face([in_f[i], in_f[i + 1], out_f[i + 1], out_f[i]], bm_idx, False)
                self._add_face([out_b[i], out_b[i + 1], in_b[i + 1], in_b[i]], bm_idx, False)
                self._add_face([in_f[i + 1], in_f[i], in_b[i], in_b[i + 1]], bm_idx, True)
                self._add_face([out_f[i], out_f[i + 1], out_b[i + 1], out_b[i]], bm_idx, True)
            self._add_face([in_f[0], out_f[0], out_b[0], in_b[0]], bm_idx, False)
            self._add_face([out_f[n], in_f[n], in_b[n], out_b[n]], bm_idx, False)

    def add_inward_dome(
        self,
        rings: list[tuple[float, float]],
        n: int,
        mat_idx: int,
        rib_mat_idx: int,
        num_ribs: int = 16,
    ) -> None:
        """Inward-facing coffered/ribbed cupola dome centred at (0, y, CZ)."""
        interior_ref = to_blender(0.0, 9.0, CZ)
        v_rings: list[list[bmesh.types.BMVert]] = []
        for r, y in rings:
            if r <= 1e-4:
                v_rings.append([self.bm.verts.new(to_blender(0.0, y, CZ))])
            else:
                ring = []
                for i in range(n):
                    a = (i / n) * math.tau
                    ring.append(self.bm.verts.new(to_blender(*at_arc(r, a, y))))
                v_rings.append(ring)

        for k in range(len(rings) - 1):
            ra = v_rings[k]
            rb = v_rings[k + 1]
            if len(rb) == 1:
                c = rb[0]
                for i in range(n):
                    j = (i + 1) % n
                    f = self._add_face([ra[j], ra[i], c], mat_idx, smooth=True)
                    if f:
                        self.inward_faces.append(f)
            else:
                for i in range(n):
                    j = (i + 1) % n
                    f = self._add_face([ra[j], ra[i], rb[i], rb[j]], mat_idx, smooth=True)
                    if f:
                        self.inward_faces.append(f)

        self.bm.normal_update()
        for f in self.inward_faces:
            if f.is_valid and f.normal.dot(interior_ref - f.calc_center_median()) < 0:
                f.normal_flip()

        # Radial gilded cupola ribs
        rib_half_w = 0.14
        rib_drop = 0.18
        seg_pts = rings[:-1] if rings[-1][0] < 1.0 else rings
        for m in range(num_ribs):
            a = (m / num_ribs) * math.tau
            nx = -math.cos(a) * rib_half_w
            nz = math.sin(a) * rib_half_w
            prev_pair = None
            for idx, (r, y) in enumerate(seg_pts):
                px, py, pz = at_arc(r, a, y)
                dx = -math.sin(a)
                dz = -math.cos(a)
                p_in = (px + dx * rib_drop, py - rib_drop * 0.7, pz + dz * rib_drop)
                cur = [
                    self.bm.verts.new(to_blender(px - nx, py + 0.04, pz - nz)),
                    self.bm.verts.new(to_blender(px + nx, py + 0.04, pz + nz)),
                    self.bm.verts.new(to_blender(p_in[0] + nx * 0.7, p_in[1], p_in[2] + nz * 0.7)),
                    self.bm.verts.new(to_blender(p_in[0] - nx * 0.7, p_in[1], p_in[2] - nz * 0.7)),
                ]
                if prev_pair is not None:
                    for s in range(4):
                        t = (s + 1) % 4
                        self._add_face([prev_pair[s], prev_pair[t], cur[t], cur[s]], rib_mat_idx, False)
                else:
                    self._add_face([cur[3], cur[2], cur[1], cur[0]], rib_mat_idx, False)
                if idx == len(seg_pts) - 1:
                    self._add_face(cur, rib_mat_idx, False)
                prev_pair = cur

    def finalize_object(self, name: str, materials: list[bpy.types.Material]) -> bpy.types.Object:
        """Recalculate normals on solid shells, split sharp creases, and create object."""
        inward_set = set(self.inward_faces)
        solid_faces = [f for f in self.bm.faces if f not in inward_set]
        if solid_faces:
            bmesh.ops.recalc_face_normals(self.bm, faces=solid_faces)
        self.bm.normal_update()

        split_edges = []
        sharp_angle = math.radians(42.0)
        for e in self.bm.edges:
            if len(e.link_faces) == 2:
                f0, f1 = e.link_faces
                if f0.smooth != f1.smooth:
                    split_edges.append(e)
                elif f0.normal.length > 0 and f1.normal.length > 0:
                    if f0.normal.angle(f1.normal, 0.0) > sharp_angle:
                        split_edges.append(e)
        if split_edges:
            bmesh.ops.split_edges(self.bm, edges=split_edges)

        mesh = bpy.data.meshes.new(name)
        self.bm.to_mesh(mesh)
        self.bm.free()

        for m in materials:
            mesh.materials.append(m)
        mesh.uv_layers.new(name="UVMap")
        obj = bpy.data.objects.new(name, mesh)
        bpy.context.collection.objects.link(obj)
        return obj


# ---------------------------------------------------------------------------
# Procedural Cycles materials (100% node-based, zero external textures)
# ---------------------------------------------------------------------------
def create_bake_materials(bake_img: bpy.types.Image) -> dict[str, tuple[int, bpy.types.Material]]:
    """Build procedural Cycles shaders tuned for atmospheric 1841 gaslight + AO."""

    def make_mat(
        name: str,
        base_rgb: tuple[float, float, float],
        roughness: float = 0.74,
        noise_scale: float = 1.6,
        noise_amp: float = 0.08,
        ao_dist: float = 1.5,
        ao_strength: float = 0.36,
        emit_rgb: tuple[float, float, float] | None = None,
        emit_strength: float = 0.0,
    ) -> bpy.types.Material:
        mat = bpy.data.materials.new(name)
        nt = mat.node_tree
        nt.nodes.clear()

        out = nt.nodes.new("ShaderNodeOutputMaterial")
        bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
        bsdf.inputs["Roughness"].default_value = roughness
        bsdf.inputs["Metallic"].default_value = 0.0
        if "Specular IOR Level" in bsdf.inputs:
            bsdf.inputs["Specular IOR Level"].default_value = 0.22

        tex_coord = nt.nodes.new("ShaderNodeTexCoord")
        noise = nt.nodes.new("ShaderNodeTexNoise")
        noise.inputs["Scale"].default_value = noise_scale
        noise.inputs["Detail"].default_value = 4.0
        noise.inputs["Roughness"].default_value = 0.6

        ramp = nt.nodes.new("ShaderNodeValToRGB")
        ramp.color_ramp.elements[0].position = 0.25
        ramp.color_ramp.elements[1].position = 0.75
        c_lo = tuple(max(0.0, v * (1.0 - noise_amp)) for v in base_rgb) + (1.0,)
        c_hi = tuple(min(1.0, v * (1.0 + noise_amp)) for v in base_rgb) + (1.0,)
        ramp.color_ramp.elements[0].color = c_lo
        ramp.color_ramp.elements[1].color = c_hi

        ao = nt.nodes.new("ShaderNodeAmbientOcclusion")
        ao.samples = 2
        ao.inputs["Distance"].default_value = ao_dist

        ao_mix = nt.nodes.new("ShaderNodeMix")
        ao_mix.data_type = "RGBA"
        ao_mix.blend_type = "MULTIPLY"
        ao_mix.inputs["Factor"].default_value = ao_strength

        nt.links.new(tex_coord.outputs["Object"], noise.inputs["Vector"])
        nt.links.new(noise.outputs["Fac"], ramp.inputs["Fac"])
        nt.links.new(ramp.outputs["Color"], ao_mix.inputs[6])
        nt.links.new(ao.outputs["Color"], ao_mix.inputs[7])
        nt.links.new(ao_mix.outputs[2], bsdf.inputs["Base Color"])

        if emit_rgb is not None and emit_strength > 0.0:
            bsdf.inputs["Emission Color"].default_value = (*emit_rgb, 1.0)
            bsdf.inputs["Emission Strength"].default_value = emit_strength

        nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])

        bake_node = nt.nodes.new("ShaderNodeTexImage")
        bake_node.image = bake_img
        bake_node.select = True
        nt.nodes.active = bake_node
        return mat

    def make_backdrop_mat() -> bpy.types.Material:
        """Act II moonlit backdrop with procedural nocturnal radial gradient."""
        mat = bpy.data.materials.new("MatBackdrop")
        nt = mat.node_tree
        nt.nodes.clear()
        out = nt.nodes.new("ShaderNodeOutputMaterial")
        bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
        bsdf.inputs["Roughness"].default_value = 0.92
        bsdf.inputs["Metallic"].default_value = 0.0

        tc = nt.nodes.new("ShaderNodeTexCoord")
        # Map Object coordinates around backdrop centre (0, -38.4, 7.0) to radial glow
        mapping = nt.nodes.new("ShaderNodeMapping")
        mapping.inputs["Location"].default_value = (0.0, 38.4, -7.2)
        mapping.inputs["Scale"].default_value = (0.08, 1.0, 0.14)
        grad = nt.nodes.new("ShaderNodeTexGradient")
        grad.gradient_type = "SPHERICAL"

        ramp = nt.nodes.new("ShaderNodeValToRGB")
        ramp.color_ramp.elements[0].position = 0.0
        ramp.color_ramp.elements[0].color = (0.04, 0.055, 0.09, 1.0)
        ramp.color_ramp.elements[1].position = 1.0
        ramp.color_ramp.elements[1].color = (0.28, 0.36, 0.50, 1.0)

        nt.links.new(tc.outputs["Object"], mapping.inputs["Vector"])
        nt.links.new(mapping.outputs["Vector"], grad.inputs["Vector"])
        nt.links.new(grad.outputs["Fac"], ramp.inputs["Fac"])
        nt.links.new(ramp.outputs["Color"], bsdf.inputs["Base Color"])
        nt.links.new(ramp.outputs["Color"], bsdf.inputs["Emission Color"])
        bsdf.inputs["Emission Strength"].default_value = 0.45
        nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])

        bake_node = nt.nodes.new("ShaderNodeTexImage")
        bake_node.image = bake_img
        bake_node.select = True
        nt.nodes.active = bake_node
        return mat

    specs = [
        ("MatPlaster", (0.58, 0.51, 0.42), 0.78, 1.8, 0.08, 1.5, 0.38, None, 0.0),
        ("MatGilt", (0.70, 0.50, 0.20), 0.45, 3.0, 0.08, 1.0, 0.36, None, 0.0),
        ("MatVelvet", (0.15, 0.048, 0.048), 0.92, 4.0, 0.10, 1.4, 0.42, None, 0.0),
        ("MatTimber", (0.10, 0.070, 0.050), 0.65, 3.5, 0.14, 1.4, 0.36, None, 0.0),
        ("MatScenery", (0.28, 0.23, 0.19), 0.88, 2.2, 0.12, 1.5, 0.34, None, 0.0),
        ("MatChandelierCrystal", (0.98, 0.80, 0.48), 0.35, 6.0, 0.06, 0.6, 0.12, (1.0, 0.74, 0.38), 1.45),
        ("MatChandelierMantle", (1.0, 0.90, 0.66), 0.25, 6.0, 0.04, 0.5, 0.05, (1.0, 0.82, 0.44), 3.2),
        ("MatChandelierBrass", (0.85, 0.64, 0.28), 0.40, 3.0, 0.06, 0.8, 0.20, (1.0, 0.72, 0.34), 0.65),
        ("MatFootlightGlow", (1.0, 0.76, 0.38), 0.45, 4.0, 0.05, 0.5, 0.05, (1.0, 0.66, 0.28), 2.2),
        ("MatMasonry", (0.42, 0.38, 0.33), 0.86, 1.2, 0.10, 2.0, 0.36, None, 0.0),
        ("MatFoyer", (0.46, 0.38, 0.36), 0.74, 2.0, 0.08, 1.5, 0.32, (0.65, 0.52, 0.48), 0.06),
    ]

    result: dict[str, tuple[int, bpy.types.Material]] = {}
    for idx, spec in enumerate(specs):
        result[spec[0]] = (idx, make_mat(*spec))
    result["MatBackdrop"] = (len(specs), make_backdrop_mat())
    return result


# ---------------------------------------------------------------------------
# Architectural assembly (exact Debret 1821 / Donnet 1840 geometry)
# ---------------------------------------------------------------------------
def build_geometry(
    mats: dict[str, tuple[int, bpy.types.Material]],
) -> tuple[bpy.types.Object, list[bpy.types.Material]]:
    idx = {k: v[0] for k, v in mats.items()}
    mat_list = [v[1] for v in sorted(mats.values(), key=lambda x: x[0])]

    hero = MeshBuilder("PeletierHero")
    sec = MeshBuilder("PeletierSecondary")

    N_ARC = 40

    # 1. Auditorium floor, parterre & orchestra pit
    hero.add_box(-R_OUT, R_OUT, -0.06, 0.0, CZ, ST["z0"] - 1.0, idx["MatTimber"], include_bottom=False)
    for i in range(N_ARC):
        a0 = math.pi * 0.5 + math.pi * (i / N_ARC)
        a1 = math.pi * 0.5 + math.pi * ((i + 1) / N_ARC)
        v0 = hero.bm.verts.new(to_blender(0.0, 0.0, CZ))
        v1 = hero.bm.verts.new(to_blender(*at_arc(R_OUT, a0, 0.0)))
        v2 = hero.bm.verts.new(to_blender(*at_arc(R_OUT, a1, 0.0)))
        hero._add_face([v0, v2, v1], idx["MatTimber"], False)

    # Stalls seating rows (curved rows with centre aisle)
    r_val = 3.5
    while r_val < 10.2:
        for a0, a1 in [
            (math.pi - 1.12, math.pi - 0.07),
            (math.pi + 0.07, math.pi + 1.12),
        ]:
            hero.add_arc_ring(
                r_val, r_val + 0.14, a0, a1, 0.0, 0.90, 6, idx["MatVelvet"], True, False, False
            )
        r_val += 0.92

    # Orchestra pit rail (x = -7..7, z = 5.6..6.9)
    hero.add_box(-7.0, 7.0, 0.0, 0.92, 5.56, 5.70, idx["MatGilt"], include_bottom=False)
    hero.add_box(-7.05, -6.90, 0.0, 0.92, 5.60, 6.95, idx["MatGilt"], include_bottom=False)
    hero.add_box(6.90, 7.05, 0.0, 0.92, 5.60, 6.95, idx["MatGilt"], include_bottom=False)

    # 2. Five horseshoe tiers (41 boxes per tier + seamless avant-scene loges)
    for y, r0, a0 in TIERS:
        a1 = math.tau - a0
        # Tier floor/soffit slab & gilded cornice lip
        hero.add_arc_ring(r0, 15.1, a0, a1, y - 0.35, y, N_ARC, idx["MatPlaster"], True, True, True, False)
        hero.add_arc_ring(
            r0 - 0.08, r0 + 0.08, a0, a1, y - 0.38, y - 0.24, N_ARC, idx["MatGilt"], True, True, True, True
        )
        # Box front parapet & gilded rail cap
        hero.add_arc_ring(r0, r0 + 0.16, a0, a1, y, y + 0.98, N_ARC, idx["MatPlaster"], True, True, False, True)
        hero.add_arc_ring(
            r0 - 0.12, r0 + 0.20, a0, a1, y + 0.98, y + 1.12, N_ARC, idx["MatGilt"], True, True, True, True
        )

        # Velvet valance hood across upper box opening
        rd = r0 + 0.28
        hero.add_arc_ring(
            rd, rd + 0.08, a0, a1, y + 1.90, y + 2.30, N_ARC, idx["MatVelvet"], True, True, True, False
        )

        # 41 radial box dividers per tier (42 partitions) — omit hidden outer/top/bottom caps
        half_t = 0.0022
        for k in range(42):
            ak = a0 + (a1 - a0) * (k / 41.0)
            p0 = at_arc(r0 + 0.16, ak - half_t, y)
            p1 = at_arc(15.05, ak - half_t, y)
            p2 = at_arc(15.05, ak - half_t, y + 2.28)
            p3 = at_arc(r0 + 0.16, ak - half_t, y + 2.28)
            p_off = (
                at_arc(r0 + 0.16, ak + half_t, y)[0] - p0[0],
                0.0,
                at_arc(r0 + 0.16, ak + half_t, y)[2] - p0[2],
            )
            hero.add_quad_prism(p0, p1, p2, p3, p_off, idx["MatVelvet"], cap_sides=False)

        # Avant-scene loges bridging curved horseshoe end smoothly to proscenium pilasters
        end_x, _, end_z = at_arc(r0, a0, y)
        end_x_out, _, _ = at_arc(15.1, a0, y)
        z_front = min(5.6, end_z)
        z_back = PROSCENIUM_Z
        for sign in (-1.0, 1.0):
            ax_in = sign * end_x
            xa = min(ax_in, sign * 15.1)
            xb = max(ax_in, sign * 15.1)
            hero.add_box(xa, xb, y - 0.35, y, z_front, z_back, idx["MatPlaster"])
            px0 = min(ax_in, sign * (end_x + 0.18))
            px1 = max(ax_in, sign * (end_x + 0.18))
            hero.add_box(px0, px1, y, y + 0.98, z_front, z_back - 0.35, idx["MatPlaster"], False)
            rx0 = min(sign * (end_x - 0.12), sign * (end_x + 0.22))
            rx1 = max(sign * (end_x - 0.12), sign * (end_x + 0.22))
            hero.add_box(rx0, rx1, y + 0.98, y + 1.12, z_front, z_back - 0.35, idx["MatGilt"])
            # Velvet valance & inner recessed wall behind avant-scene box
            vx0 = min(sign * (end_x + 0.28), sign * (end_x + 0.36))
            vx1 = max(sign * (end_x + 0.28), sign * (end_x + 0.36))
            hero.add_box(vx0, vx1, y + 1.90, y + 2.30, z_front, z_back - 0.35, idx["MatVelvet"])
            bx0 = min(sign * 14.9, sign * 15.1)
            bx1 = max(sign * 14.9, sign * 15.1)
            hero.add_box(bx0, bx1, y, y + 2.30, z_front, z_back, idx["MatVelvet"], False)

    # Inner curved velvet drum behind boxes (r = 15.0..15.15, y = 0..16.5)
    hero.add_arc_ring(15.0, 15.15, math.pi * 0.5, math.pi - 0.13, 0.0, 16.5, 20, idx["MatVelvet"], True, True, False, False)
    hero.add_arc_ring(15.0, 15.15, math.pi + 0.13, math.pi * 1.5, 0.0, 16.5, 20, idx["MatVelvet"], True, True, False, False)
    hero.add_arc_ring(15.0, 15.15, math.pi - 0.13, math.pi + 0.13, 4.6, 16.5, 4, idx["MatVelvet"], True, True, False, False)

    # 3. Eight Giant Corinthian Columns (y = 0..8.4, r = R_IN - 0.35 = 11.0) & Entablature
    col_profile = [
        (0.56, 0.0),
        (0.56, 0.28),
        (0.48, 0.38),
        (0.42, 0.55),
        (0.41, 2.8),
        (0.38, 6.2),
        (0.35, 7.65),
        (0.43, 7.80),
        (0.52, 8.20),
        (0.56, 8.40),
    ]
    for k in range(8):
        a = (ALPHA + 0.15) + ((math.tau - 2.0 * (ALPHA + 0.15)) * (k / 7.0))
        cx, _, cz = at_arc(R_IN - 0.35, a, 0.0)
        hero.add_lathe(cx, cz, col_profile, 14, idx["MatPlaster"], smooth=True)
        hero.add_box(cx - 0.58, cx + 0.58, 0.0, 0.24, cz - 0.58, cz + 0.58, idx["MatGilt"], False)
        hero.add_box(cx - 0.55, cx + 0.55, 8.22, 8.40, cz - 0.55, cz + 0.55, idx["MatGilt"])

    # Entablature (architrave + frieze + projecting cornice at y = 8.4..9.7)
    hero.add_arc_ring(R_IN - 0.75, R_IN + 0.25, ALPHA, math.tau - ALPHA, 8.4, 9.42, N_ARC, idx["MatPlaster"], True, True, True)
    hero.add_arc_ring(R_IN - 1.00, R_IN + 0.30, ALPHA, math.tau - ALPHA, 9.42, 9.70, N_ARC, idx["MatGilt"], True, True, True)

    # 4. Dome Cornice & Ribbed Cupola
    hero.add_arc_ring(R_IN - 1.0, 15.4, ALPHA, math.tau - ALPHA, 16.3, 17.0, N_ARC, idx["MatGilt"], True, True, True)
    dome_rings = [
        (12.5, 17.0),
        (11.0, 18.4),
        (9.0, 19.4),
        (6.5, 20.1),
        (3.5, 20.5),
        (0.0, 20.7),
    ]
    hero.add_inward_dome(dome_rings, 32, idx["MatPlaster"], idx["MatGilt"], num_ribs=16)

    # 5. Grand Gaslight Chandelier at (0, 12.45, -4.0)
    hero.add_lathe(0.0, CZ, [(0.09, 12.7), (0.09, 20.5)], 8, idx["MatChandelierBrass"], smooth=True)
    hero.add_arc_ring(0.98, 1.16, 0.0, math.tau, 12.66, 12.84, 20, idx["MatChandelierBrass"], False, True, True)
    hero.add_arc_ring(1.56, 1.78, 0.0, math.tau, 12.14, 12.34, 20, idx["MatChandelierBrass"], False, True, True)
    for r_out, y_bot, y_top in [
        (1.62, 11.75, 12.16),
        (1.18, 11.35, 11.78),
        (0.68, 10.98, 11.38),
    ]:
        hero.add_arc_ring(r_out - 0.14, r_out, 0.0, math.tau, y_bot, y_top, 18, idx["MatChandelierCrystal"], False, True, True)
    for i in range(12):
        a = (i / 12.0) * math.tau
        gx, _, gz = at_arc(1.74, a, 0.0)
        hero.add_lathe(
            gx, gz, [(0.05, 12.26), (0.14, 12.38), (0.14, 12.50), (0.04, 12.60)], 8, idx["MatChandelierMantle"], smooth=True
        )
    hero.add_lathe(0.0, CZ, [(0.05, 10.62), (0.28, 10.82), (0.28, 11.02), (0.08, 11.15)], 10, idx["MatChandelierCrystal"], smooth=True)

    # 6. Proscenium Arch, Pilasters, Capitals & Recessed Footlights (z = 10.5..11.5)
    hero.add_box(-ST["x"], -6.5, 0.0, 21.0, PROSCENIUM_Z, ST["z0"], idx["MatPlaster"])
    hero.add_box(6.5, ST["x"], 0.0, 21.0, PROSCENIUM_Z, ST["z0"], idx["MatPlaster"])
    hero.add_box(-6.5, 6.5, 15.8, 21.0, PROSCENIUM_Z, ST["z0"], idx["MatPlaster"])
    hero.add_arch_wall(
        0.0, 6.5, 8.1, 15.8, PROSCENIUM_Z, ST["z0"], 24, idx["MatPlaster"], band=0.82, band_mat_idx=idx["MatGilt"]
    )
    for sign in (-1.0, 1.0):
        px0 = min(sign * 6.5, sign * 7.6)
        px1 = max(sign * 6.5, sign * 7.6)
        hero.add_box(px0, px1, 0.0, 8.1, PROSCENIUM_Z - 0.5, PROSCENIUM_Z, idx["MatPlaster"], False)
        hero.add_box(px0 - 0.08, px1 + 0.08, 0.0, 0.55, PROSCENIUM_Z - 0.62, PROSCENIUM_Z, idx["MatGilt"], False)
        cx0 = min(sign * 6.35, sign * 7.75)
        cx1 = max(sign * 6.35, sign * 7.75)
        hero.add_box(cx0, cx1, 8.1, 8.75, PROSCENIUM_Z - 0.68, PROSCENIUM_Z, idx["MatGilt"])
        # Avant-scene framing corner pilasters at z = 5.6 and z = 10.0
        fx0 = min(sign * 7.45, sign * 7.95)
        fx1 = max(sign * 7.45, sign * 7.95)
        hero.add_box(fx0, fx1, 0.0, 16.3, 5.4, 5.8, idx["MatPlaster"], False)

    # Forestage Apron (z = 6.9..11.5) & dark brass Footlight Hoods (z = 10.9)
    hero.add_box(-6.9, 6.9, 0.0, ST["floor"], STAGE_APRON_Z, ST["z0"], idx["MatTimber"], include_bottom=False)
    hero.add_box(-7.0, 7.0, ST["floor"] - 0.14, ST["floor"] + 0.02, STAGE_APRON_Z - 0.08, STAGE_APRON_Z + 0.12, idx["MatGilt"])
    hero.add_box(-6.2, 6.2, ST["floor"], ST["floor"] + 0.14, FOOTLIGHTS_Z - 0.18, FOOTLIGHTS_Z - 0.02, idx["MatGilt"], False)
    hero.add_box(-6.0, 6.0, ST["floor"], ST["floor"] + 0.12, FOOTLIGHTS_Z - 0.02, FOOTLIGHTS_Z + 0.08, idx["MatFootlightGlow"], False)

    # 7. Stage Deck, Wings, Borders & Act II Moonlit Backdrop
    hero.add_box(-ST["x"], ST["x"], 0.0, ST["floor"], ST["z0"], ST["z1"], idx["MatTimber"], include_bottom=False)
    for k in range(13):
        z_plane = 13.0 + k * 1.95
        for sign in (-1.0, 1.0):
            wx0 = min(sign * 7.6, sign * 11.2)
            wx1 = max(sign * 7.6, sign * 11.2)
            hero.add_box(wx0, wx1, ST["floor"], 9.4, z_plane - 0.04, z_plane + 0.04, idx["MatScenery"], False)
        hero.add_box(-11.2, 11.2, 9.4, 11.4, z_plane - 0.04, z_plane + 0.04, idx["MatScenery"])

    # Act II Backdrop (z = 38.4)
    hero.add_box(-11.6, 11.6, ST["floor"], 12.5, 38.34, 38.46, idx["MatBackdrop"])

    # 8. Secondary Exterior Shell, Front Arcaded Vestibule, Fly Tower & Foyer
    sec.add_arc_ring(R_OUT - 0.9, R_OUT, math.pi * 0.5, math.pi - 0.13, 0.0, 21.0, 20, idx["MatMasonry"], True, True, False)
    sec.add_arc_ring(R_OUT - 0.9, R_OUT, math.pi + 0.13, math.pi * 1.5, 0.0, 21.0, 20, idx["MatMasonry"], True, True, False)
    sec.add_arc_ring(R_OUT - 0.9, R_OUT, math.pi - 0.13, math.pi + 0.13, 4.6, 21.0, 4, idx["MatMasonry"], True, True, True)
    sec.add_box(-R_OUT, -R_OUT + 0.9, 0.0, 21.0, CZ, PROSCENIUM_Z, idx["MatMasonry"], False)
    sec.add_box(R_OUT - 0.9, R_OUT, 0.0, 21.0, CZ, PROSCENIUM_Z, idx["MatMasonry"], False)

    # Stage cage walls, fly tower (y = 0..26.3), gable roof up to y = 30.3
    for sign in (-1.0, 1.0):
        xa = -ST["x"] - 1.0 if sign < 0 else ST["x"]
        sec.add_box(xa, xa + 1.0, 0.0, ST["top"], PROSCENIUM_Z, ST["z1"] + 1.0, idx["MatMasonry"], False)
    sec.add_box(-ST["x"], -2.5, 0.0, 14.0, ST["z1"], ST["z1"] + 1.0, idx["MatMasonry"], False)
    sec.add_box(2.5, ST["x"], 0.0, 14.0, ST["z1"], ST["z1"] + 1.0, idx["MatMasonry"], False)
    sec.add_box(-2.5, 2.5, 4.6, 14.0, ST["z1"], ST["z1"] + 1.0, idx["MatMasonry"])
    sec.add_box(-ST["x"], ST["x"], 14.0, ST["top"], ST["z1"], ST["z1"] + 1.0, idx["MatMasonry"], False)
    sec.add_box(-ST["x"], ST["x"], 21.0, ST["top"], PROSCENIUM_Z, ST["z0"], idx["MatMasonry"])

    for sign in (-1.0, 1.0):
        p0 = (sign * (ST["x"] + 1.0), ST["top"], PROSCENIUM_Z)
        p1 = (0.0, ST["top"] + 4.0, PROSCENIUM_Z)
        p2 = (0.0, ST["top"] + 4.0, ST["z1"] + 1.0)
        p3 = (sign * (ST["x"] + 1.0), ST["top"], ST["z1"] + 1.0)
        if sign < 0:
            sec.add_quad_prism(p0, p1, p2, p3, (0.0, -0.3, 0.0), idx["MatMasonry"])
        else:
            sec.add_quad_prism(p1, p0, p3, p2, (0.0, -0.3, 0.0), idx["MatMasonry"])

    # Front block: Rue Le Peletier 9-bay arcaded facade (z = -33..-32.2, x = -29.25..29.25)
    FZ0, FZ1 = -33.0, -32.2
    bay = (2.0 * FX) / 9.0
    for i in range(10):
        x = -FX + i * bay
        w = 1.4 if i in (0, 9) else 1.05
        xa = max(-FX, x - w)
        xb = min(FX, x + w)
        sec.add_box(xa, xb, 0.0, 8.6, FZ0, FZ1, idx["MatMasonry"], False)
        sec.add_box(xa, xb, 9.6, 17.2, FZ0, FZ1, idx["MatMasonry"], False)
    h_arch = bay * 0.5 - 1.05
    for i in range(9):
        sec.add_arch_wall(
            -FX + (i + 0.5) * bay, h_arch, 8.6 - h_arch, 8.9, FZ0, FZ1, 8, idx["MatMasonry"], band=0.42
        )
    sec.add_box(-FX, FX, 8.9, 9.6, FZ0, FZ1, idx["MatMasonry"])
    sec.add_box(-FX, FX, 17.2, 20.8, FZ0, FZ1, idx["MatMasonry"])
    sec.add_box(-FX, -FX + 0.8, 0.0, 20.8, FZ1, -20.8, idx["MatMasonry"], False)
    sec.add_box(FX - 0.8, FX, 0.0, 20.8, FZ1, -20.8, idx["MatMasonry"], False)
    sec.add_box(-FX, -3.0, 0.0, 20.8, -21.6, -20.8, idx["MatMasonry"], False)
    sec.add_box(3.0, FX, 0.0, 20.8, -21.6, -20.8, idx["MatMasonry"], False)
    sec.add_box(-3.0, 3.0, 4.6, 20.8, -21.6, -20.8, idx["MatMasonry"])
    sec.add_box(-FX + 0.8, FX - 0.8, 8.4, 8.8, FZ1, -21.6, idx["MatTimber"])
    sec.add_box(-FX, FX, 20.4, 20.8, FZ0, -20.8, idx["MatMasonry"])

    # Foyer de la danse behind the stage (z = 40.4..51.1, x = -11.6..11.6)
    sec.add_box(-11.0, 11.0, 0.0, ST["floor"], ST["z1"] + 1.0, 50.5, idx["MatTimber"], False)
    sec.add_box(-11.6, -11.0, 0.0, 9.5, ST["z1"] + 1.0, 51.1, idx["MatFoyer"], False)
    sec.add_box(-11.6, 11.6, 0.0, 9.5, 50.5, 51.1, idx["MatFoyer"], False)
    for i in range(5):
        zf = ST["z1"] + 1.0 + i * 2.25
        sec.add_box(11.0, 11.6, 0.0, 9.5, zf, zf + 1.1, idx["MatFoyer"], False)
    sec.add_box(11.0, 11.6, 0.0, 2.4, ST["z1"] + 1.0, 50.5, idx["MatFoyer"], False)
    sec.add_box(11.0, 11.6, 7.6, 9.5, ST["z1"] + 1.0, 50.5, idx["MatFoyer"])
    sec.add_box(-11.6, 11.6, 9.3, 9.6, ST["z1"] + 1.0, 51.1, idx["MatFoyer"])

    obj_hero = hero.finalize_object("PeletierHero", mat_list)
    obj_sec = sec.finalize_object("PeletierSecondary", mat_list)

    # Smart UV unwrap separately with strong 6x hero interior texel bias
    bpy.ops.object.select_all(action="DESELECT")
    bpy.context.view_layer.objects.active = obj_hero
    obj_hero.select_set(True)
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.uv.smart_project(
        angle_limit=math.radians(66.0), island_margin=0.004, correct_aspect=True, scale_to_bounds=False
    )
    bpy.ops.object.mode_set(mode="OBJECT")

    for loop_uv in obj_hero.data.uv_layers.active.data:
        loop_uv.uv.x *= 0.88
        loop_uv.uv.y *= 0.88

    bpy.ops.object.select_all(action="DESELECT")
    bpy.context.view_layer.objects.active = obj_sec
    obj_sec.select_set(True)
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.uv.smart_project(
        angle_limit=math.radians(66.0), island_margin=0.004, correct_aspect=True, scale_to_bounds=False
    )
    bpy.ops.object.mode_set(mode="OBJECT")

    for loop_uv in obj_sec.data.uv_layers.active.data:
        loop_uv.uv.x *= 0.36
        loop_uv.uv.y *= 0.36

    bpy.ops.object.select_all(action="DESELECT")
    obj_hero.select_set(True)
    obj_sec.select_set(True)
    bpy.context.view_layer.objects.active = obj_hero
    bpy.ops.object.join()

    shell = bpy.context.active_object
    shell.name = "PeletierShell"
    shell.data.name = "PeletierShell"

    bpy.context.scene.tool_settings.use_uv_select_sync = True
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.uv.select_all(action="SELECT")
    bpy.ops.uv.pack_islands(
        rotate=True,
        scale=False,
        margin_method="ADD",
        margin=0.002,
        shape_method="CONCAVE",
    )
    bpy.ops.object.mode_set(mode="OBJECT")

    # Uniformly fit packed UV bounds strictly into [0.002, 0.998] without distorting or clamping islands
    uv_data = shell.data.uv_layers.active.data
    u_min = min(l.uv.x for l in uv_data)
    v_min = min(l.uv.y for l in uv_data)
    u_max = max(l.uv.x for l in uv_data)
    v_max = max(l.uv.y for l in uv_data)
    span = max(u_max - u_min, v_max - v_min, 1e-6)
    scale_fit = 0.994 / span
    for loop_uv in uv_data:
        loop_uv.uv.x = 0.003 + (loop_uv.uv.x - u_min) * scale_fit
        loop_uv.uv.y = 0.003 + (loop_uv.uv.y - v_min) * scale_fit

    # Verify zero degenerate UV triangles
    degen_uv = 0
    for poly in shell.data.polygons:
        uvs = [uv_data[li].uv for li in poly.loop_indices]
        if len(uvs) >= 3:
            area = abs(
                (uvs[1].x - uvs[0].x) * (uvs[2].y - uvs[0].y)
                - (uvs[2].x - uvs[0].x) * (uvs[1].y - uvs[0].y)
            )
            if area < 1e-10:
                degen_uv += 1
    if degen_uv > 0:
        raise RuntimeError(f"Detected {degen_uv} polygons with degenerate UVs")

    return shell, mat_list


# ---------------------------------------------------------------------------
# Gaslight lighting rig & Cycles lightmap baking
# ---------------------------------------------------------------------------
def add_point_light(
    name: str,
    x: float,
    y: float,
    z: float,
    energy: float,
    color: tuple[float, float, float],
    radius: float = 1.0,
) -> bpy.types.Object:
    ldata = bpy.data.lights.new(name=name, type="POINT")
    ldata.energy = energy
    ldata.color = color
    ldata.shadow_soft_size = radius
    lobj = bpy.data.objects.new(name=name, object_data=ldata)
    lobj.location = to_blender(x, y, z)
    bpy.context.collection.objects.link(lobj)
    return lobj


def setup_lighting() -> None:
    """Create atmospheric 1841 Parisian gaslight and moonlight rig."""
    world = bpy.data.worlds.new("NightWorld")
    bpy.context.scene.world = world
    nt = world.node_tree
    bg = nt.nodes.get("Background")
    if bg:
        bg.inputs["Color"].default_value = (0.025, 0.032, 0.052, 1.0)
        bg.inputs["Strength"].default_value = 0.08

    # Grand Chandelier (0, 12.45, -4.0) — warm 2300K gaslight heart of the hall
    add_point_light("ChandelierCore", 0.0, 12.2, CZ, 3400.0, (1.0, 0.72, 0.36), radius=1.5)
    add_point_light("ChandelierUpper", 0.0, 15.2, CZ, 1800.0, (1.0, 0.78, 0.46), radius=2.2)
    add_point_light("ChandelierLower", 0.0, 8.2, CZ, 1200.0, (1.0, 0.72, 0.38), radius=2.6)

    # Subtle warm candle/sconce fill deep inside loge horseshoe so velvet recesses stay rich, never dead black
    for a in (math.pi * 0.55, math.pi * 0.85, math.pi * 1.15, math.pi * 1.45):
        lx, _, lz = at_arc(10.6, a, 0.0)
        add_point_light(f"BoxFill_{a:.2f}", lx, 5.0, lz, 95.0, (1.0, 0.68, 0.36), radius=2.0)

    # Footlights row along apron casting upward drama onto proscenium arch & pilasters
    for fx in (-4.2, -2.1, 0.0, 2.1, 4.2):
        add_point_light(f"Footlight_{fx:.1f}", fx, 1.45, FOOTLIGHTS_Z - 0.15, 360.0, (1.0, 0.68, 0.32), radius=0.60)

    # Act I warm overhead stage shaft onto foreground wings & boards
    add_point_light("StageBatten", 0.0, 14.5, 17.5, 2800.0, (1.0, 0.78, 0.48), radius=2.4)
    add_point_light("StageMid", 0.0, 7.5, 23.0, 850.0, (1.0, 0.74, 0.44), radius=2.5)

    # Act II cool moonlit stage depth toward backdrop (z = 34..38.4)
    add_point_light("StageMoon", 0.0, 8.5, 34.8, 950.0, (0.45, 0.60, 0.88), radius=3.2)

    # Foyer de la danse chandelier glow
    add_point_light("FoyerLight", 0.0, 7.2, 45.5, 900.0, (1.0, 0.72, 0.60), radius=2.0)

    # Rue Le Peletier night gas streetlamps
    for sx in (-16.0, 0.0, 16.0):
        add_point_light(f"StreetGas_{sx:.0f}", sx, 5.5, -38.5, 850.0, (0.95, 0.78, 0.50), radius=2.2)


def configure_cycles(samples: int = BAKE_SAMPLES) -> None:
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = samples
    scene.cycles.use_adaptive_sampling = True
    scene.cycles.adaptive_threshold = 0.025
    scene.cycles.use_denoising = True
    scene.cycles.max_bounces = 6
    scene.cycles.diffuse_bounces = 4
    scene.cycles.glossy_bounces = 1
    scene.cycles.transmission_bounces = 0
    scene.cycles.transparent_max_bounces = 2
    scene.view_settings.view_transform = "AgX"
    scene.view_settings.exposure = 0.0


def render_verification_preview(preview_path: Path, shell: bpy.types.Object) -> None:
    """Render an unlit Cycles verification image directly from the saved WebP lightmap."""
    scene = bpy.context.scene
    preview_path.parent.mkdir(parents=True, exist_ok=True)

    # Swap shell to single unlit Emission shader reading OUT_LM to verify baked UV mapping 1:1
    lm_img = bpy.data.images.load(str(OUT_LM))
    lm_img.colorspace_settings.name = "sRGB"
    unlit_mat = bpy.data.materials.new("VerifyLightmap")
    nt = unlit_mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    emit = nt.nodes.new("ShaderNodeEmission")
    tex = nt.nodes.new("ShaderNodeTexImage")
    tex.image = lm_img
    nt.links.new(tex.outputs["Color"], emit.inputs["Color"])
    nt.links.new(emit.outputs["Emission"], out.inputs["Surface"])
    shell.data.materials.clear()
    shell.data.materials.append(unlit_mat)

    cam_data = bpy.data.cameras.new("PreviewCam")
    cam_data.lens_unit = "FOV"
    cam_data.sensor_fit = "VERTICAL"
    cam_data.angle = math.radians(60.0)
    cam_data.clip_start = 0.2
    cam_data.clip_end = 300.0
    cam_obj = bpy.data.objects.new("PreviewCam", cam_data)
    bpy.context.collection.objects.link(cam_obj)

    eye = to_blender(0.0, 5.4, -14.2)
    target = to_blender(0.0, 8.6, 12.0)
    cam_obj.location = eye
    cam_obj.rotation_euler = (target - eye).to_track_quat("-Z", "Y").to_euler()

    scene.camera = cam_obj
    scene.render.resolution_x = 1280
    scene.render.resolution_y = 720
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = "PNG"
    scene.render.filepath = str(preview_path)
    scene.view_settings.view_transform = "Standard"
    scene.view_settings.exposure = 0.0
    scene.cycles.samples = 4
    bpy.ops.render.render(write_still=True)


# ---------------------------------------------------------------------------
# Export & verification metadata
# ---------------------------------------------------------------------------
def inspect_glb(glb_path: Path) -> dict:
    raw = glb_path.read_bytes()
    magic, version, total_len = struct.unpack_from("<III", raw, 0)
    if magic != 0x46546C67 or version != 2 or total_len != len(raw):
        raise RuntimeError(f"Invalid GLB header: magic={hex(magic)} ver={version} len={total_len}/{len(raw)}")
    json_len, json_type = struct.unpack_from("<II", raw, 12)
    if json_type != 0x4E4F534A:
        raise RuntimeError("First GLB chunk is not JSON")
    gltf = json.loads(raw[20 : 20 + json_len])
    bin_off = 20 + json_len
    _, bin_type = struct.unpack_from("<II", raw, bin_off)
    if bin_type != 0x004E4942:
        raise RuntimeError("Second GLB chunk is not BIN")
    bin_data_start = bin_off + 8

    ext_used = gltf.get("extensionsUsed", [])
    ext_req = gltf.get("extensionsRequired", [])
    forbidden = {"KHR_draco_mesh_compression", "EXT_meshopt_compression", "KHR_texture_basisu"}
    if forbidden.intersection(ext_used) or forbidden.intersection(ext_req):
        raise RuntimeError(f"Forbidden GLB extensions present: {ext_used} / {ext_req}")

    tri_count = 0
    vert_count = 0
    bbox_min = [float("inf"), float("inf"), float("inf")]
    bbox_max = [float("-inf"), float("-inf"), float("-inf")]
    uv_min = [float("inf"), float("inf")]
    uv_max = [float("-inf"), float("-inf")]

    accessors = gltf["accessors"]
    buffer_views = gltf["bufferViews"]
    for mesh in gltf["meshes"]:
        for prim in mesh["primitives"]:
            attrs = prim["attributes"]
            for req_attr in ("POSITION", "NORMAL", "TEXCOORD_0"):
                if req_attr not in attrs:
                    raise RuntimeError(f"Missing required attribute {req_attr}")
            if "indices" not in prim:
                raise RuntimeError("Primitive is not indexed")
            idx_acc = accessors[prim["indices"]]
            tri_count += idx_acc["count"] // 3
            pos_acc = accessors[attrs["POSITION"]]
            vert_count += pos_acc["count"]
            for k in range(3):
                bbox_min[k] = min(bbox_min[k], pos_acc["min"][k])
                bbox_max[k] = max(bbox_max[k], pos_acc["max"][k])

            uv_acc = accessors[attrs["TEXCOORD_0"]]
            uv_bv = buffer_views[uv_acc["bufferView"]]
            uv_off = bin_data_start + uv_bv.get("byteOffset", 0) + uv_acc.get("byteOffset", 0)
            uv_stride = uv_bv.get("byteStride", 8)
            for i in range(uv_acc["count"]):
                u, v = struct.unpack_from("<ff", raw, uv_off + i * uv_stride)
                uv_min[0] = min(uv_min[0], u)
                uv_min[1] = min(uv_min[1], v)
                uv_max[0] = max(uv_max[0], u)
                uv_max[1] = max(uv_max[1], v)

    return {
        "glbBytes": len(raw),
        "triangleCount": tri_count,
        "vertexCount": vert_count,
        "extensionsUsed": ext_used,
        "extensionsRequired": ext_req,
        "bboxMin": [round(v, 4) for v in bbox_min],
        "bboxMax": [round(v, 4) for v in bbox_max],
        "uvMin": [round(v, 6) for v in uv_min],
        "uvMax": [round(v, 6) for v in uv_max],
    }


def main() -> None:
    t0 = time.time()
    bpy.ops.wm.read_factory_settings(use_empty=True)

    bake_img = bpy.data.images.new(
        "PeletierLightmap",
        width=LIGHTMAP_SIZE,
        height=LIGHTMAP_SIZE,
        alpha=False,
        float_buffer=True,
    )
    bake_img.colorspace_settings.name = "Linear Rec.709"

    mats = create_bake_materials(bake_img)
    shell, _ = build_geometry(mats)
    setup_lighting()
    configure_cycles(BAKE_SAMPLES)

    bpy.ops.object.select_all(action="DESELECT")
    bpy.context.view_layer.objects.active = shell
    shell.select_set(True)
    t_bake0 = time.time()
    bpy.ops.object.bake(
        type="COMBINED",
        pass_filter={"DIRECT", "INDIRECT", "DIFFUSE", "EMIT"},
        margin=4,
        use_clear=True,
    )
    print(f"[peletier] Cycles bake ({LIGHTMAP_SIZE}px, {BAKE_SAMPLES} spp) took {time.time() - t_bake0:.2f}s")

    OUT_LM.parent.mkdir(parents=True, exist_ok=True)
    scene = bpy.context.scene
    scene.render.image_settings.file_format = "WEBP"
    scene.render.image_settings.quality = WEBP_QUALITY
    bake_img.save_render(str(OUT_LM))

    bpy.ops.object.select_all(action="DESELECT")
    shell.select_set(True)
    bpy.context.view_layer.objects.active = shell
    bpy.ops.export_scene.gltf(
        filepath=str(OUT_GLB),
        export_format="GLB",
        use_selection=True,
        export_materials="NONE",
        export_texcoords=True,
        export_normals=True,
        export_yup=True,
        export_apply=True,
        export_draco_mesh_compression_enable=False,
        export_meshopt_compression_enable=False,
    )

    stats = inspect_glb(OUT_GLB)
    lm_bytes = OUT_LM.stat().st_size
    combined_bytes = stats["glbBytes"] + lm_bytes

    meta = {
        "schemaVersion": 1,
        "provenance": (
            "100% original procedural geometry from Debret (1821) and Donnet (1840) "
            "public-domain architectural plans; procedural Cycles gaslight baking only."
        ),
        "coordinateSystem": "webgl_yup_meters",
        "transformFromBlender": {
            "x": "X",
            "y": "Z",
            "z": "-Y",
            "bakedIntoGlb": True,
        },
        "metrics": {
            "CZ": CZ,
            "R_IN": R_IN,
            "R_OUT": R_OUT,
            "ALPHA": ALPHA,
            "ST": ST,
            "FX": FX,
        },
        "bbox": {
            "min": stats["bboxMin"],
            "max": stats["bboxMax"],
        },
        "triangleCount": stats["triangleCount"],
        "vertexCount": stats["vertexCount"],
        "stageApronZ": STAGE_APRON_Z,
        "prosceniumZ": PROSCENIUM_Z,
        "footlightsZ": FOOTLIGHTS_Z,
        "chandelierCenter": CHANDELIER_CENTER,
        "heroCamera": HERO_CAMERA,
        "portraitCamera": PORTRAIT_CAMERA,
        "assets": {
            "glb": "assets/peletier-shell.glb",
            "lightmap": "assets/peletier-shell-lm.webp",
            "glbBytes": stats["glbBytes"],
            "lightmapBytes": lm_bytes,
            "combinedBytes": combined_bytes,
            "lightmapResolution": [LIGHTMAP_SIZE, LIGHTMAP_SIZE],
            "uvOrigin": "top-left",
            "uvBounds": {"min": stats["uvMin"], "max": stats["uvMax"]},
            "colorSpace": "sRGB",
        },
    }
    OUT_META.write_text(json.dumps(meta, indent=2) + "\n", encoding="utf-8")

    preview_env = os.environ.get("PELETIER_PREVIEW_PATH")
    if preview_env:
        render_verification_preview(Path(preview_env), shell)

    print(
        f"[peletier] Done in {time.time() - t0:.2f}s | "
        f"tris={stats['triangleCount']} verts={stats['vertexCount']} | "
        f"glb={stats['glbBytes']}B lm={lm_bytes}B total={combined_bytes}B ({combined_bytes / (1024 * 1024):.3f} MB)"
    )


if __name__ == "__main__":
    main()
