"""Portfolio-only, read-only entry point for the upstream UI/UX Pro Max BM25 core."""
import argparse
import json
from core import search

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("query")
parser.add_argument("--domain", choices=("ux", "typography", "landing", "gsap", "style", "product"), required=True)
args = parser.parse_args()
print(json.dumps(search(args.query, domain=args.domain), ensure_ascii=False, indent=2))
