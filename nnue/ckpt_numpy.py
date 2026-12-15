#!/usr/bin/env python3
"""Doc ckpt.pt (torch.save state_dict) bang numpy thuan, KHONG can cai torch. Chi ho tro tensor float lien tuc (du cho KamiNet)."""
import pickle, zipfile
from collections import OrderedDict
import numpy as np

class _Storage:
    def __init__(self, arr): self.arr = arr

def load_state_dict(path):
    z = zipfile.ZipFile(path)
    names = z.namelist()
    pkl = [n for n in names if n.endswith("data.pkl")][0]
    prefix = pkl[: -len("data.pkl")]
    dtypes = {"FloatStorage": np.float32, "DoubleStorage": np.float64, "HalfStorage": np.float16, "LongStorage": np.int64, "IntStorage": np.int32}
    def rebuild(storage, offset, size, stride, *a, **k):
        n = int(np.prod(size)) if len(size) else 1
        return storage.arr[offset: offset + n].reshape(tuple(size)).copy()
    class U(pickle.Unpickler):
        def find_class(self, module, name):
            if name == "_rebuild_tensor_v2": return rebuild
            if name == "OrderedDict": return OrderedDict
            if name.endswith("Storage"): return name
            return super().find_class(module, name)
        def persistent_load(self, pid):
            _, stype, key, _loc, _n = pid
            stype = stype if isinstance(stype, str) else getattr(stype, "__name__", str(stype))
            dt = dtypes[stype.split(".")[-1]]
            return _Storage(np.frombuffer(z.read(prefix + "data/" + str(key)), dtype=dt))
    sd = U(z.open(pkl)).load()
    return {k: np.asarray(v) for k, v in sd.items()}

if __name__ == "__main__":
    import sys
    sd = load_state_dict(sys.argv[1])
    for k, v in sd.items(): print(k, v.shape, v.dtype, "min %.3f max %.3f" % (v.min(), v.max()))
