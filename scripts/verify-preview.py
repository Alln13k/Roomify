"""Recheck one Windows validation artifact in read-only mode on Actions."""

import hashlib
import io
import json
import os
import re
import subprocess
import zipfile


def require(condition):
    if not condition:
        raise ValueError("Invalid Windows validation artifact or workflow")


def api(path):
    return subprocess.check_output(
        ["gh", "api", f"repos/{os.environ['GITHUB_REPOSITORY']}/actions/{path}"],
        stderr=subprocess.DEVNULL,
        timeout=120,
    )


def main():
    run_id = os.environ["RUN_NUMBER"]
    require(re.fullmatch(r"[1-9][0-9]{0,18}", run_id))
    run = json.loads(api(f"runs/{run_id}"))
    require(run["path"] == ".github/workflows/preview.yml")
    require(run["head_branch"] == "v1/hardening")
    require(run["event"] == "workflow_dispatch" and run["conclusion"] == "success")
    sha = run["head_sha"]
    require(re.fullmatch("[a-f0-9]{40}", sha))
    assets = json.loads(api(f"runs/{run_id}/artifacts"))["artifacts"]
    require(len(assets) == 1)
    asset = assets[0]
    require(asset["name"] == f"Roomify-validation-{sha}")
    require(not asset["expired"] and asset["size_in_bytes"] < 100_000_000)
    data = api(f"artifacts/{int(asset['id'])}/zip")
    require(asset["digest"] == "sha256:" + hashlib.sha256(data).hexdigest())
    with zipfile.ZipFile(io.BytesIO(data)) as archive:
        exe = "Roomify_1.0.0-validation.1_x64-setup.exe"
        metrics = "roomify-measure.txt"
        require(sorted(archive.namelist()) == sorted([exe, metrics, "SHA256SUMS.txt"]))
        require(0 < archive.getinfo(exe).file_size < 100_000_000)
        require(max(archive.getinfo(p).file_size for p in (metrics, "SHA256SUMS.txt")) < 4096)
        digest = hashlib.sha256(archive.read(exe)).hexdigest()
        require(archive.read("SHA256SUMS.txt").decode("utf-8-sig").strip() == f"{digest.upper()}  {exe}")
        # Allow only numeric measurements into the public Actions annotations.
        lines = archive.read(metrics).decode("utf-8-sig").splitlines()
        patterns = [
            r"Main window observed \(ms\): ([0-9]+)",
            r"Processes including descendants: ([0-9]+), summed working sets \(bytes\): ([0-9]+)",
            r"Sampled processes still present 3s after exit: ([0-9]+)",
        ]
        values = []
        for pattern, line in zip(patterns, lines, strict=True):
            match = re.fullmatch(pattern, line)
            require(match)
            values.extend(map(int, match.groups()))
        ms, count, size, remaining = values
        print(f"::notice::Commit {sha} NSIS SHA256 {digest}")
        print(f"::notice::Window {ms} ms, {count} processes, {size} bytes, {remaining} remaining")


if __name__ == "__main__":
    main()
