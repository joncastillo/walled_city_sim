"""Optional suggestions over a short reviewed list. Preserve literal hits separately."""
from hashlib import sha256
import os
import tempfile
from pathlib import Path


def scores(texts,query,folder):
    import numpy as np
    import captions

    stamp = captions.version()
    folder = Path(folder)
    folder.mkdir(parents=True,exist_ok=True)
    unique = list(dict.fromkeys([*texts,query]))
    values = {}
    missing = []
    width = 1024
    for text in unique:
        name = sha256((stamp+"\0"+text).encode("utf8")).hexdigest()
        path = folder/(name+".vec")
        if path.is_file():
            vector = np.fromfile(path,dtype=np.float32)
            if len(vector)==width and .999 < np.linalg.norm(vector) < 1.001:
                values[text] = vector
                continue
        missing.append((text,path))
    for start in range(0,len(missing),16):
        batch = missing[start:start+16]
        result = captions.embed([text for text,_ in batch])
        for (text,_),vector in zip(batch,result,strict=True):
            if len(vector)!=width or not .999 < np.linalg.norm(vector) < 1.001:
                raise ValueError("Unexpected local embedding")
            values[text] = vector
    if missing and captions.version()!=stamp:
        raise ValueError("Local embedding model changed while indexing")
    for text,path in missing:
        with tempfile.NamedTemporaryFile(dir=folder,delete=False) as tmp:
            tmp.write(values[text].astype(np.float32).tobytes())
        os.replace(tmp.name,path)
    return [float(values[text] @ values[query]) for text in texts]
