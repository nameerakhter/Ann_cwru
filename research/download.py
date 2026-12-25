"""Download the 48 CWRU recordings into research/data."""

import shutil
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

from data import CONDITIONS, DATA

URL = "https://engineering.case.edu/sites/default/files/{}.mat"
ATTEMPTS = 8  # the CWRU server often stops in the middle of a file


def main():
    DATA.mkdir(exist_ok=True)
    numbers = [number for condition in CONDITIONS for number in condition.files]
    with ThreadPoolExecutor(max_workers=4) as pool:
        failed = [number for number in pool.map(download, numbers) if number]
    if failed:
        raise SystemExit(f"These files did not download: {failed}. Run the script again.")


def download(number: int) -> int | None:
    """Return the file number when every attempt failed."""
    target = DATA / f"{number}.mat"
    if target.exists():
        return None
    partial: Path = target.with_suffix(".part")
    for attempt in range(1, ATTEMPTS + 1):
        try:
            with urllib.request.urlopen(URL.format(number), timeout=60) as response:
                expected = int(response.headers["Content-Length"])
                with partial.open("wb") as file:
                    shutil.copyfileobj(response, file)
            if partial.stat().st_size == expected:
                partial.rename(target)
                print(f"{target.name} ready", flush=True)
                return None
        except OSError as error:
            print(f"{target.name}, attempt {attempt}: {error}", flush=True)
    return number


if __name__ == "__main__":
    main()
