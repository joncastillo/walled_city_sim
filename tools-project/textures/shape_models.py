"""Local ComfyUI graphs for shape drafts and post-UV colour guides."""


def node(kind, **inputs):
    return dict(class_type=kind, inputs=inputs)


def hunyuan(photo, seed, prefix):
    return {
        "1": node("LoadImage", image=photo),
        "2": node("ImageOnlyCheckpointLoader", ckpt_name="hunyuan_3d_v2.1.safetensors"),
        "3": node("CLIPVisionEncode", clip_vision=["2", 1], image=["1", 0], crop="none"),
        "4": node("Hunyuan3Dv2Conditioning", clip_vision_output=["3", 0]),
        "5": node("EmptyLatentHunyuan3Dv2", resolution=3072, batch_size=1),
        "6": node("KSampler", model=["2", 0], seed=seed, steps=30, cfg=5.0,
                  sampler_name="euler", scheduler="simple", positive=["4", 0],
                  negative=["4", 1], latent_image=["5", 0], denoise=1.0),
        "7": node("VAEDecodeHunyuan3D", samples=["6", 0], vae=["2", 2],
                  num_chunks=8000, octree_resolution=256),
        "8": node("VoxelToMesh", voxel=["7", 0], algorithm="surface net", threshold=0.6),
        "9": node("SaveGLB", mesh=["8", 0], filename_prefix=prefix),
    }


def h3_image(clay, photo, subject, seed, prefix, size):
    prompt = (
        "Edit <Picture 1>. Apply the surface colours of <Picture 2> to the "
        "same object at each angle in <Picture 1>. " + subject +
        " Preserve the exact silhouettes, scale, framing, positions, angles "
        "and spacing in <Picture 1>. Flat diffuse albedo in even light. "
        "Keep the neutral background. No shadows, new details, labels or lettering."
    )
    return {
        "1": node("UNETLoader", unet_name="p-h3-image_w4a8.safetensors", weight_dtype="default"),
        "2": node("CLIPLoader", clip_name="p-h3-image_text_encoder_w4a8.safetensors",
                  type="minimax", device="default"),
        "3": node("VAELoader", vae_name="p-h3-image_vae_int8_convrot.safetensors"),
        "4": node("LoadImage", image=clay),
        "5": node("LoadImage", image=photo),
        "6": node("PH3ImageConditioning", clip=["2", 0], vae=["3", 0],
                  width=size[0], height=size[1], prompt=prompt,
                  **{"images.image_1": ["4", 0], "images.image_2": ["5", 0]}),
        "7": node("MiniMaxH3SigmaShift", model=["1", 0], shift_audio=1.0, shift_video=1.0),
        "8": node("BasicGuider", model=["7", 0], conditioning=["6", 0]),
        "9": node("KSamplerSelect", sampler_name="er_sde"),
        "10": node("RandomNoise", noise_seed=seed),
        "11": node("ManualSigmas", sigmas="1.0, 0.984753, 0.967905, 0.951688, 0.925372, 0.881923, 0.810083, 0.528718, 0.0"),
        "12": node("SamplerCustomAdvanced", noise=["10", 0], guider=["8", 0],
                   sampler=["9", 0], sigmas=["11", 0], latent_image=["6", 1]),
        "13": node("VAEDecode", samples=["12", 0], vae=["3", 0]),
        "14": node("SaveImage", images=["13", 0], filename_prefix=prefix),
    }
