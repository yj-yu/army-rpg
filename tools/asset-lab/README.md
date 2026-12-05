# Open-model asset lab / 오픈 모델 에셋 실험
Developer-only pilot. No live game assets changed. The current assistant execution container has no CUDA and GitHub DNS fails. No model inference or generated result claimed. No paid GPU provisioned.

## A. TRELLIS.2 single object
Source https://github.com/microsoft/TRELLIS.2 pinned 75fbf0183001ed9876c8dbb35de6b68552ee08bd; weights https://huggingface.co/microsoft/TRELLIS.2-4B. Follow the reviewed upstream installation guide on Linux with NVIDIA 24GB-class GPU. Keep checkpoints and env on a GPU worker, not in the game repo. Review code, dependencies and weights license separately. Pin source/submodules and model SHA; use a permitted image of a fictional lounge bench or other ordinary prop.

    python tools/asset-lab/trellis_pilot.py --upstream /gpu/TRELLIS.2 --image /gpu/input/bench.png --output /gpu/output/bench.glb --source-note "Original authorized reference" --weights-revision MODEL_COMMIT_SHA
    node tools/asset-lab/audit-glb.mjs /gpu/output/bench.glb
    node tools/asset-lab/audit.test.mjs

Wrapper targets 50k triangles and 1024 texture size, records hashes/provenance, requires GPU. Not GPU-tested. The offline structural check is preliminary only, not a security or licensing audit. It does not fully validate accessor ranges, decoded textures, instances, material maps or geometry. A passing candidate still needs visual, collision, scale/axis, license and browser review. No automatic publish.

## B. WorldSculpt actual scene extraction
Source https://github.com/AlayaLab/WorldSculpt pinned fac6b83282368063a34e648a07c6cff169e05152. It needs RGB images with instance masks and 3D bounding boxes, not arbitrary raw Genie video. Follow the upstream pinned README to install and obtain the checkpoints and prepared Marble demo. Review all third-party terms, including gated DINOv3 weights, Pixal3D and data. Do not assume demo assets can be redistributed. Inspect archive before extraction. Official demo invocation after setup:

    INPUT_ROOT=./input/Marble OUTPUT_ROOT=./output CKPT_ROOT=./pretrained SAMPLER=official SS_STEP=15000 SHAPE_STEP=15000 RENDER=1 FACE_BUDGET=1000000 GPU=0 ./inference.sh marble_serene_living_room_countryside_view

First reconstruct an annotated civilian interior. For arbitrary generated video, camera poses, consistent instance masks and boxes must be prepared; that adapter is not implemented. Optimize individual extracted assets in Blender, keep collision and gameplay meshes separate. Real-world campus assets require factual source imagery; do not reconstruct actual sensitive military facilities. Only approved small game-ready GLBs should be committed after real PC/mobile preview.

Seven synthetic GLB assertions were executed in V8 with an ASCII fixture decoder; actual Node CLI and GPU integration remain unverified. No engine change.
