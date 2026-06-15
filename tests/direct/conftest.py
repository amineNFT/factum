import os
import tempfile

# ---------------------------------------------------------------------------
# Windows-only workaround for a POSIX assumption in the `gltest` direct loader.
#
# The loader writes the encoded message to a temp file, maps it onto stdin
# (fd 0) via os.dup2(), then immediately calls os.unlink() on it. On POSIX an
# open file can be unlinked; on Windows a file with an open handle cannot, so
# the cleanup raises PermissionError (WinError 32) and aborts every test.
#
# The unlink is pure cleanup — the data has already been loaded — so we make it
# tolerant of that one specific failure for files living in the system temp
# directory. POSIX behaviour and all other unlink calls are unchanged. This
# touches only the test environment, never the contract.
# ---------------------------------------------------------------------------
_real_unlink = os.unlink
_tmp_dir = os.path.realpath(tempfile.gettempdir())


def _safe_unlink(path, *args, **kwargs):
    try:
        return _real_unlink(path, *args, **kwargs)
    except PermissionError:
        try:
            parent = os.path.realpath(os.path.dirname(str(path)))
        except Exception:
            raise
        if parent == _tmp_dir:
            return None  # leaked temp file is harmless; ignore the lock error
        raise


os.unlink = _safe_unlink
