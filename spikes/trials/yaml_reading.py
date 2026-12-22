#!/usr/bin/env python3
"""Trial, thrown away later: which YAML library reads the settings without losing a key? No token.

Needs a virtual environment with pyyaml and ruamel.yaml.
"""
import yaml
from ruamel.yaml import YAML

for name, load in (("PyYAML", yaml.safe_load), ("ruamel.yaml", YAML(typ="safe", pure=True).load)):
    print(name, "| key on:", load("never: {on: production}"), "| 1.10:", load("v: 1.10"), end=" | key given twice: ")
    try: print(load("profile: LOW\nprofile: HIGH\n"))
    except Exception as e: print("refused,", type(e).__name__)
