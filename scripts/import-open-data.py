#!/usr/bin/env python3
# Gopura · Design & developed by mydesignnexus — https://www.mydesignnexus.in/
"""Normalize the bundled open-data archives into deterministic gzip JSON.

The importer streams archive members in place and never extracts them. It rejects
absolute/path-traversal archive names and tar links before reading data.
"""
from __future__ import annotations

import argparse
import gzip
import hashlib
import json
import os
import re
import tarfile
import zipfile
from pathlib import Path, PurePosixPath
from typing import Any

ROOT = Path(__file__).resolve().parents[1]
DEFAULT_SOURCE_DIR = ROOT / "datasets" / "source"
DEFAULT_OUTPUT_DIR = ROOT / "datasets" / "normalized"

PINCODE_SOURCE = {
    "dataset": "pincode",
    "source": "GeoNames India postal records",
    "sourceUrl": "https://download.geonames.org/export/zip/IN.zip",
    "licence": "CC BY 4.0; attribution to GeoNames (https://www.geonames.org/)",
    "version": "2026-11-20",
    "date": "2026-11-20",
    "coverageNote": "All records from the supplied GeoNames IN.zip IN.txt member; this is not a claim of current national postal completeness.",
}
IFSC_SOURCE = {
    "dataset": "ifsc",
    "source": "Razorpay IFSC by-bank release; RBI update 2026-08-15",
    "sourceUrl": "https://github.com/razorpay/ifsc/releases/tag/v2.0.62",
    "licence": "Dataset public domain; source code MIT (https://github.com/razorpay/ifsc#license)",
    "version": "v2.0.62",
    "date": "2026-08-15",
    "coverageNote": "All JSON records from the supplied v2.0.62 by-bank/ archive members; this is a source-release coverage marker, not a live RBI availability guarantee.",
}


def sha256_file(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as handle:
        for block in iter(lambda: handle.read(1024 * 1024), b""):
            digest.update(block)
    return digest.hexdigest()


def safe_archive_name(name: str) -> bool:
    """Accept only relative POSIX names without traversal or backslash tricks."""
    if not name or "\\" in name:
        return False
    path = PurePosixPath(name)
    return not path.is_absolute() and ".." not in path.parts


def require_safe_zip_member(info: zipfile.ZipInfo) -> None:
    if not safe_archive_name(info.filename):
        raise ValueError(f"unsafe ZIP member path: {info.filename!r}")
    # ZIP symlinks encode a Unix mode in the external attributes.
    mode = (info.external_attr >> 16) & 0o170000
    if mode == 0o120000:
        raise ValueError(f"ZIP symlink is not allowed: {info.filename!r}")


def require_safe_tar_member(member: tarfile.TarInfo) -> None:
    if not safe_archive_name(member.name):
        raise ValueError(f"unsafe TAR member path: {member.name!r}")
    if member.issym() or member.islnk():
        raise ValueError(f"TAR links are not allowed: {member.name!r}")


def text(value: Any) -> str | None:
    if value is None:
        return None
    value = str(value).strip()
    return value or None


def number(value: Any) -> float | None:
    value = text(value)
    if value is None:
        return None
    try:
        parsed = float(value)
    except ValueError:
        return None
    return parsed if parsed == parsed else None


def integer(value: Any) -> int | None:
    value = text(value)
    if value is None:
        return None
    try:
        return int(value)
    except ValueError:
        return None


def read_pincodes(source_path: Path) -> tuple[list[dict[str, Any]], int]:
    records: list[dict[str, Any]] = []
    with zipfile.ZipFile(source_path) as archive:
        for info in archive.infolist():
            require_safe_zip_member(info)
        try:
            info = archive.getinfo("IN.txt")
        except KeyError as exc:
            raise ValueError("IN.zip does not contain the expected IN.txt member") from exc
        if info.is_dir():
            raise ValueError("IN.txt is a directory")
        with archive.open(info) as raw:
            for line_number, raw_line in enumerate(raw, start=1):
                line = raw_line.decode("utf-8").rstrip("\r\n")
                fields = line.split("\t")
                if len(fields) != 12:
                    raise ValueError(f"IN.txt line {line_number} has {len(fields)} fields, expected 12")
                if fields[0] != "IN":
                    raise ValueError(f"IN.txt line {line_number} has country {fields[0]!r}, expected 'IN'")
                pincode = fields[1].strip()
                if not re.fullmatch(r"[1-9][0-9]{5}", pincode):
                    raise ValueError(f"IN.txt line {line_number} has invalid postal code {pincode!r}")
                records.append(
                    {
                        "pincode": pincode,
                        "place": text(fields[2]),
                        "state": text(fields[3]),
                        "stateCode": text(fields[4]),
                        "district": text(fields[5]),
                        "districtCode": text(fields[6]),
                        "community": text(fields[7]),
                        "communityCode": text(fields[8]),
                        "latitude": number(fields[9]),
                        "longitude": number(fields[10]),
                        "accuracy": integer(fields[11]),
                    }
                )
    records.sort(key=lambda row: (row["pincode"], row["place"] or "", row["district"] or "", row["community"] or ""))
    return records, len(records)


def ifsc_record(value: dict[str, Any], member_name: str) -> dict[str, Any]:
    code = text(value.get("IFSC"))
    if not code or not re.fullmatch(r"[A-Z]{4}0[A-Z0-9]{6}", code):
        raise ValueError(f"invalid IFSC in {member_name}: {code!r}")
    services = {name: bool(value.get(name)) for name in ("NEFT", "RTGS", "IMPS", "UPI")}
    return {
        "ifsc": code,
        "bank": text(value.get("BANK")),
        "micr": text(value.get("MICR")),
        "branch": text(value.get("BRANCH")),
        "address": text(value.get("ADDRESS")),
        "state": text(value.get("STATE")),
        "city": text(value.get("CITY")),
        "centre": text(value.get("CENTRE")),
        "district": text(value.get("DISTRICT")),
        "contact": text(value.get("CONTACT")),
        "swift": text(value.get("SWIFT")),
        "iso3166": text(value.get("ISO3166")),
        "services": services,
    }


def read_ifsc(source_path: Path) -> tuple[list[dict[str, Any]], int, int]:
    with tarfile.open(source_path, mode="r:gz") as archive:
        members = archive.getmembers()
        for member in members:
            require_safe_tar_member(member)
        json_members = [
            member
            for member in members
            if member.isfile() and member.name.startswith("by-bank/") and member.name.endswith(".json")
        ]
        if not json_members:
            raise ValueError("IFSC archive has no by-bank/*.json members")
        records: list[dict[str, Any]] = []
        seen: set[str] = set()
        for member in sorted(json_members, key=lambda item: item.name):
            handle = archive.extractfile(member)
            if handle is None:
                raise ValueError(f"cannot read TAR member {member.name!r}")
            try:
                payload = json.load(handle)
            except json.JSONDecodeError as exc:
                raise ValueError(f"invalid JSON in {member.name!r}: {exc}") from exc
            if not isinstance(payload, dict):
                raise ValueError(f"IFSC member {member.name!r} is not a JSON object")
            for key in sorted(payload):
                value = payload[key]
                if not isinstance(value, dict):
                    raise ValueError(f"IFSC record {key!r} in {member.name!r} is not an object")
                record = ifsc_record(value, member.name)
                if record["ifsc"] != key:
                    raise ValueError(f"IFSC key/value mismatch in {member.name!r}: {key!r} != {record['ifsc']!r}")
                if record["ifsc"] in seen:
                    raise ValueError(f"duplicate IFSC record: {record['ifsc']}")
                seen.add(record["ifsc"])
                records.append(record)
    records.sort(key=lambda row: row["ifsc"])
    return records, len(records), len(json_members)


def write_gzip_json(path: Path, payload: dict[str, Any]) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    encoded = (json.dumps(payload, ensure_ascii=False, sort_keys=True, separators=(",", ":")) + "\n").encode("utf-8")
    temporary = path.with_name(f".{path.name}.tmp-{os.getpid()}")
    try:
        with temporary.open("wb") as raw:
            with gzip.GzipFile(fileobj=raw, mode="wb", filename="", mtime=0, compresslevel=9) as compressed:
                compressed.write(encoded)
        os.replace(temporary, path)
    finally:
        temporary.unlink(missing_ok=True)


def envelope(metadata: dict[str, Any], records: list[dict[str, Any]], source_hash: str, source_count: int, **coverage: Any) -> dict[str, Any]:
    return {
        **metadata,
        "sourceSHA256": source_hash,
        "count": len(records),
        "coverage": {
            "marker": "full-source-archive",
            "sourceArchiveComplete": True,
            "sourceRecordCount": source_count,
            "nationalCompleteness": "not claimed",
            **coverage,
        },
        "records": records,
    }


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--source-dir", type=Path, default=DEFAULT_SOURCE_DIR)
    parser.add_argument("--output-dir", type=Path, default=DEFAULT_OUTPUT_DIR)
    return parser.parse_args()


def main() -> None:
    args = parse_args()
    source_dir = args.source_dir.resolve()
    output_dir = args.output_dir.resolve()
    pincode_source = source_dir / "IN.zip"
    ifsc_source = source_dir / "ifsc-v2.0.62.tar.gz"
    if not pincode_source.is_file() or not ifsc_source.is_file():
        raise SystemExit(f"Expected source archives in {source_dir}: IN.zip and ifsc-v2.0.62.tar.gz")

    pincodes, pincode_count = read_pincodes(pincode_source)
    ifsc, ifsc_count, bank_file_count = read_ifsc(ifsc_source)
    pincode_hash = sha256_file(pincode_source)
    ifsc_hash = sha256_file(ifsc_source)
    write_gzip_json(
        output_dir / "pincodes.json.gz",
        envelope(PINCODE_SOURCE, pincodes, pincode_hash, pincode_count, sourceMember="IN.txt", uniquePincodes=len({row["pincode"] for row in pincodes})),
    )
    write_gzip_json(
        output_dir / "ifsc.json.gz",
        envelope(IFSC_SOURCE, ifsc, ifsc_hash, ifsc_count, sourceDirectory="by-bank/", bankFileCount=bank_file_count),
    )
    print(json.dumps({"pincodes": pincode_count, "ifsc": ifsc_count, "ifscBankFiles": bank_file_count, "outputDir": str(output_dir)}, sort_keys=True))


if __name__ == "__main__":
    main()
