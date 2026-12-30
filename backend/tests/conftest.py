import os
import tempfile

# Runs before any test imports the app, so tests never touch the real database
os.environ["DATABASE_URL"] = f"sqlite:///{tempfile.mkdtemp().replace(chr(92), '/')}/tests.db"

