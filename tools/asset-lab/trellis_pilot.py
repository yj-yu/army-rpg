"""Run with the official, reviewed TRELLIS.2 Linux CUDA environment."""
import argparse, hashlib, json, os, re, subprocess, sys, time
from pathlib import Path
PIN = "75fbf0183001ed9876c8dbb35de6b68552ee08bd"
def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--upstream", type=Path, required=True)
    p.add_argument("--image", type=Path, required=True)
    p.add_argument("--output", type=Path, required=True)
    p.add_argument("--weights-revision", required=True)
    p.add_argument("--source-note", required=True)
    a = p.parse_args()
    src, out = a.image.resolve(), a.output.resolve()
    if not src.is_file() or out.suffix != ".glb" or out.exists() or out.with_suffix(".json").exists():
        p.error("Require an existing image and new GLB output")
    if not re.fullmatch(r"[0-9a-f]{40}", a.weights_revision):
        p.error("Supply reviewed HF model revision SHA")
    os.environ.setdefault("PYTORCH_CUDA_ALLOC_CONF", "expandable_segments:True")
    import torch
    if not torch.cuda.is_available() or torch.cuda.get_device_properties(0).total_memory < 23 * 1024**3:
        raise SystemExit("BLOCKED: CUDA 24GB-class GPU required; no inference run")
    actual = subprocess.check_output(["git","-C",str(a.upstream.resolve()),"rev-parse","HEAD"],text=True).strip()
    if actual != PIN:
        raise SystemExit("BLOCKED: upstream revision mismatch")
    sys.path.insert(0,str(a.upstream.resolve()))
    from huggingface_hub import snapshot_download
    from PIL import Image
    from trellis2.pipelines import Trellis2ImageTo3DPipeline
    import o_voxel
    start = time.monotonic()
    weights = snapshot_download("microsoft/TRELLIS.2-4B", revision=a.weights_revision)
    pipeline = Trellis2ImageTo3DPipeline.from_pretrained(weights)
    pipeline.cuda()
    with Image.open(src) as image:
        mesh = pipeline.run(image.convert("RGBA"))[0]
    mesh.simplify(16777216)
    glb = o_voxel.postprocess.to_glb(vertices=mesh.vertices,faces=mesh.faces,
        attr_volume=mesh.attrs,coords=mesh.coords,attr_layout=mesh.layout,
        voxel_size=mesh.voxel_size,aabb=[[-.5,-.5,-.5],[.5,.5,.5]],
        decimation_target=50000,texture_size=1024,remesh=True,remesh_band=1,
        remesh_project=0,verbose=True)
    out.parent.mkdir(parents=True,exist_ok=True)
    glb.export(str(out))
    meta = dict(status="unreviewed-candidate",backend="TRELLIS.2",source_revision=actual,
        weights_revision=a.weights_revision,input_sha256=hashlib.sha256(src.read_bytes()).hexdigest(),
        output_sha256=hashlib.sha256(out.read_bytes()).hexdigest(),source_note=a.source_note,
        seconds=round(time.monotonic()-start,2),gpu=torch.cuda.get_device_name(0),
        units="unverified",license_review="required",visual_review="required",collision_review="required")
    out.with_suffix(".json").write_text(json.dumps(meta,ensure_ascii=False,indent=2)+"\n",encoding="utf8")
if __name__ == "__main__":
    main()
