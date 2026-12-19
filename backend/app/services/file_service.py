"""File upload and validation service for PromptPilot."""

import re

from pathlib import Path, PureWindowsPath
from uuid import uuid4
from zipfile import ZipFile, BadZipFile

from fastapi import UploadFile, HTTPException
from app.core.task_workspace import TaskWorkspace, confined_path


# --------------------------------------------------
# PROJECT CONFIGURATION
# --------------------------------------------------

BACKEND_DIR = Path(__file__).resolve().parents[2]

UPLOADS_DIR = BACKEND_DIR / "uploads"

OUTPUTS_DIR = BACKEND_DIR / "outputs"

ALLOWED_EXTENSIONS = {
    ".pdf",
    ".csv",
    ".xlsx",
}

MAX_FILE_SIZE = 20 * 1024 * 1024

CHUNK_SIZE = 1024 * 1024


# --------------------------------------------------
# CREATE REQUIRED DIRECTORIES
# --------------------------------------------------

def ensure_directories():

    for directory in [UPLOADS_DIR, OUTPUTS_DIR]:

        directory.mkdir(
            parents=True,
            exist_ok=True
        )

        if directory.resolve() != directory:

            raise RuntimeError(
                "Invalid storage directory."
            )


# --------------------------------------------------
# VALIDATE FILE NAME
# --------------------------------------------------

def validate_filename(filename: str):

    if not filename or not filename.strip():

        raise HTTPException(
            status_code=400,
            detail="File name cannot be empty."
        )

    if (
        "/" in filename
        or "\\" in filename
        or ":" in filename
        or any(ord(char) < 32 for char in filename)
        or filename in {".", ".."}
        or PureWindowsPath(filename).is_reserved()
    ):

        raise HTTPException(
            status_code=400,
            detail="Invalid file name."
        )

    extension = Path(filename).suffix.lower()

    if extension not in ALLOWED_EXTENSIONS:

        raise HTTPException(
            status_code=415,
            detail=(
                "Unsupported file format. "
                "Only PDF, CSV and XLSX files are allowed."
            )
        )

    return extension


# --------------------------------------------------
# GENERATE UNIQUE FILE NAME
# --------------------------------------------------

def generate_unique_filename(filename: str):

    extension = validate_filename(filename)

    original_name = Path(filename).stem

    safe_name = re.sub(
        r"[^a-zA-Z0-9_-]",
        "_",
        original_name
    )

    safe_name = safe_name.strip("_")[:80]

    if not safe_name:

        safe_name = "uploaded_file"

    unique_id = uuid4().hex

    return (
        f"{unique_id}_{safe_name}{extension}"
    )


# --------------------------------------------------
# VALIDATE FILE CONTENT
# --------------------------------------------------

def validate_file_content(
    file_path: Path,
    extension: str
):

    with file_path.open("rb") as file:

        header = file.read(8192)

    if not header:

        raise HTTPException(
            status_code=400,
            detail="Uploaded file is empty."
        )

    # PDF format validation.

    if extension == ".pdf":

        if not header.startswith(b"%PDF-"):

            raise HTTPException(
                status_code=400,
                detail="Invalid PDF file."
            )

    # Excel workbook validation.

    elif extension == ".xlsx":

        try:

            with ZipFile(file_path, "r") as workbook:

                entries = workbook.infolist()

                total_uncompressed_size = sum(
                    entry.file_size
                    for entry in entries
                )

                if (
                    len(entries) > 10000
                    or total_uncompressed_size
                    > 100 * 1024 * 1024
                ):

                    raise HTTPException(
                        status_code=400,
                        detail="Excel workbook is too large to process."
                    )

                required_files = {
                    "[Content_Types].xml",
                    "xl/workbook.xml",
                }

                if not required_files.issubset(
                    workbook.namelist()
                ):

                    raise HTTPException(
                        status_code=400,
                        detail="Invalid Excel workbook."
                    )

        except BadZipFile:

            raise HTTPException(
                status_code=400,
                detail="Invalid XLSX file."
            )

    # Basic CSV text validation.

    elif extension == ".csv":

        if b"\x00" in header:

            raise HTTPException(
                status_code=400,
                detail="Invalid CSV text file."
            )


# --------------------------------------------------
# SAVE UPLOADED FILE
# --------------------------------------------------

def save_uploaded_file(upload_file: UploadFile, *, workspace: TaskWorkspace | None = None):

    file_path = None

    file_created = False

    try:

        if workspace is None:
            ensure_directories()
            upload_root = UPLOADS_DIR
        else:
            upload_root = workspace.directory("uploads")

        original_filename = upload_file.filename or ""

        extension = validate_filename(
            original_filename
        )

        unique_filename = generate_unique_filename(
            original_filename
        )

        file_path = upload_root / unique_filename

        confined_path(upload_root, file_path)

        if not file_path.resolve().is_relative_to(
            upload_root.resolve()
        ):

            raise HTTPException(
                status_code=400,
                detail="Invalid upload path."
            )

        total_size = 0

        upload_file.file.seek(0)

        # Exclusive creation prevents overwriting.

        with file_path.open("xb") as destination:

            file_created = True

            while True:

                chunk = upload_file.file.read(
                    CHUNK_SIZE
                )

                if not chunk:

                    break

                total_size += len(chunk)

                if total_size > MAX_FILE_SIZE:

                    raise HTTPException(
                        status_code=413,
                        detail=(
                            "File size exceeds the "
                            "maximum limit of 20 MB."
                        )
                    )

                destination.write(chunk)

        if total_size == 0:

            raise HTTPException(
                status_code=400,
                detail="Uploaded file is empty."
            )

        validate_file_content(
            file_path,
            extension
        )

        print(
            "[FILE SERVICE] "
            "File uploaded successfully."
        )

        print(
            f"[FILE SERVICE] "
            f"Stored file: {unique_filename}"
        )

        print(
            f"[FILE SERVICE] "
            f"File size: {total_size} bytes"
        )

        return {
            "success": True,
            "original_filename": original_filename,
            "stored_filename": unique_filename,
            "file_path": str(file_path.resolve()),
            "file_type": extension.lstrip("."),
            "file_size_bytes": total_size,
            "content_type": upload_file.content_type,
        }

    except Exception as error:

        # Remove incomplete or invalid uploads.

        if file_created and file_path is not None:

            try:

                file_path.unlink(missing_ok=True)

            except OSError:

                print(
                    "[FILE SERVICE] "
                    "Unable to clean up invalid upload."
                )

        if isinstance(error, HTTPException):

            raise

        print(
            "[FILE SERVICE] "
            f"Upload failed: {error}"
        )

        raise HTTPException(
            status_code=500,
            detail="Unable to save the uploaded file."
        ) from error

    finally:

        try:

            upload_file.file.close()

        except OSError:

            pass
