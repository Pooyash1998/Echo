import os
import sys

os.environ.setdefault("SCORING_SKIP_MODELS", "1")
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
