#!/usr/bin/env python3
"""The live site switch: is the site on axdflicks.com yet, or still on GitHub Pages?

    python3 tools/live.py          say which
    python3 tools/live.py on       go live on axdflicks.com
    python3 tools/live.py off      back to the GitHub Pages address

On writes the CNAME file, which tells GitHub Pages to serve the site on axdflicks.com and to send the
GitHub Pages address there. Off removes it. Either way, every address the site gives out (canonical link,
share previews, sitemap, robots.txt, llms.txt, structured data, the not-found page) is rewritten to match.

Commit and push the result for it to take effect. Before turning it on, connect the domain's DNS:
see docs/domain-connect.md.
"""
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
CNAME = ROOT / "CNAME"
DOMAIN = "axdflicks.com"


def main():
    arg = sys.argv[1] if len(sys.argv) > 1 else "status"
    if arg == "on":
        CNAME.write_bytes((DOMAIN + "\n").encode("utf-8"))
    elif arg == "off":
        CNAME.unlink(missing_ok=True)
    elif arg != "status":
        raise SystemExit(__doc__)
    if arg == "status":
        print(f"Live on {DOMAIN}." if CNAME.exists() else "Not live: the site is on GitHub Pages (https://ethan0c.github.io/axdflicks/).")
        return
    subprocess.run([sys.executable, str(ROOT / "tools" / "build_seo.py")], check=True)
    print("Now commit and push." + (" Make sure the DNS records in docs/domain-connect.md are in place." if arg == "on" else ""))


if __name__ == "__main__":
    main()
