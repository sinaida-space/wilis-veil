"""Regenerate the seven archival depth estimates from local v1.0 weights.

This optional offline tool works on the source pixels at their native resolution.
It never changes the prints. See the repository README for the exact model and
versions. Write the results to a scratch directory for comparison before use.
"""
import argparse
import gc
import json
from pathlib import Path
import subprocess

ROOT = Path(__file__).resolve().parents[1]


def inputs():
    # Keep one authoritative list of scan / depth pairs for the browser and CLI.
    records = subprocess.check_output(
        ["node", "--input-type=module", "-e",
         "import {plates} from './js/plates.js'; console.log(JSON.stringify(plates))"],
        cwd=ROOT, text=True,
    )
    return {key: p for key, p in json.loads(records).items()
            if p["depth"].startswith("assets/depth/")}


def main():
    plates = inputs()
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--weights", type=Path, required=True, help="Local Marigold depth v1-0 directory")
    parser.add_argument("--output", type=Path, required=True)
    parser.add_argument("--plate", choices=plates.keys(), action="append", help="Repeat to limit the run")
    parser.add_argument("--legacy-fp32", action="store_true",
                        help="Reproduce the first six maps with untiled FP32 inference (high RAM use)")
    args = parser.parse_args()
    names = args.plate or list(plates)
    if args.legacy_fp32 and "opera" in names:
        parser.error("Use --plate to select earlier prints. The façade requires tiled inference.")
    args.output.mkdir(parents=True, exist_ok=True)

    from diffusers import MarigoldDepthPipeline
    from PIL import Image
    import numpy as np
    import torch

    torch.set_num_threads(2)
    torch.set_num_interop_threads(1)
    dtype = torch.float32 if args.legacy_fp32 else torch.bfloat16
    pipe = MarigoldDepthPipeline.from_pretrained(
        args.weights, variant="fp16", torch_dtype=dtype,
        local_files_only=True, use_safetensors=True,
    )
    pipe.unet.to(memory_format=torch.channels_last)
    pipe.vae.to(memory_format=torch.channels_last)
    if not args.legacy_fp32:
        # Keep the full image in the diffusion step. Overlap tiles only in
        # the autoencoder, where a full-size decode can exhaust system RAM.
        pipe.vae.tile_sample_min_size = 512
        pipe.vae.tile_latent_min_size = 512 // pipe.vae_scale_factor
        pipe.vae.enable_tiling()
        # Marigold conditions every pass on the same empty string.
        with torch.inference_mode():
            tokens = pipe.tokenizer("", return_tensors="pt")
            pipe.empty_text_embedding = pipe.text_encoder(tokens.input_ids)[0]
        pipe.text_encoder = None
        gc.collect()
    for name in names:
        plate = plates[name]
        image = Image.open(ROOT / plate["src"]).convert("RGB")
        with torch.inference_mode():
            result = pipe(
                image, processing_resolution=0, num_inference_steps=10,
                ensemble_size=1, output_type="pt", generator=torch.Generator().manual_seed(1841),
            )
        # The site uses bright near points. Protect the useful range from
        # extreme values while keeping the original image and map aligned.
        near = 1 - result.prediction[0, 0].float().cpu().numpy()
        lo, hi = np.percentile(near, [.5, 99.5])
        if not hi > lo or not np.isfinite(near).all() or near.shape != image.size[::-1]:
            raise ValueError(f"Invalid depth prediction for {name}")
        levels = np.rint(np.clip((near - lo) / (hi - lo), 0, 1) * 255).astype("uint8")
        dest = args.output / Path(plate["depth"]).name
        Image.fromarray(levels).save(dest, lossless=True, method=6)
        print(dest)


if __name__ == "__main__":
    main()
