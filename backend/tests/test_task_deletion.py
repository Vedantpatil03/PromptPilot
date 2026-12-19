"""Task deletion regression tests using temporary storage and mocked MongoDB."""

import shutil
from types import SimpleNamespace
from unittest.mock import patch

import pytest
from fastapi import FastAPI, HTTPException
from fastapi.testclient import TestClient

from app.api.v1.dependencies import get_current_user
from app.api.v1.endpoints import task_history
from app.core.auth_config import get_auth_settings
from app.core import task_workspace
from app.core.task_workspace import TaskWorkspace
from app.database.repositories import task_repository
from app.services import task_deletion_service as deletion


OWNER = "11111111-1111-4111-8111-111111111111"
OTHER = "22222222-2222-4222-8222-222222222222"
TASK = "a" * 32
SIBLING = "b" * 32
FOREIGN = "c" * 32
ORIGIN = {"Origin": "http://localhost:5173"}
URL = "/api/v1/tasks/" + TASK


@pytest.fixture
def workspaces(tmp_path, monkeypatch):
    root = tmp_path.resolve()
    monkeypatch.setattr(task_workspace, "UPLOAD_ROOT", root / "uploads")
    monkeypatch.setattr(task_workspace, "OUTPUT_ROOT", root / "outputs")
    workspaces = (
        TaskWorkspace(OWNER, TASK),
        TaskWorkspace(OWNER, SIBLING),
        TaskWorkspace(OTHER, FOREIGN),
    )
    for workspace in workspaces:
        workspace.create()
        (workspace.upload_dir / "data.csv").write_text("x\n1\n")
        nested = workspace.output_dir / "reports"
        nested.mkdir()
        (nested / "report.txt").write_text("Test report")
    return workspaces


def test_delete_only_selected_task(workspaces):
    ours, sibling, foreign = workspaces
    task = {
        "status": "completed",
        # Stored metadata must never determine a deletion path.
        "generated_files": [{"file_path": str(foreign.output_dir)}],
    }
    with patch.object(deletion, "get_task_by_id", return_value=task) as find:
        with patch.object(deletion, "delete_completed_task_record", return_value=True) as delete:
            assert deletion.delete_owned_task(TASK, user_id=OWNER)
    find.assert_called_once_with(TASK, user_id=OWNER)
    delete.assert_called_once_with(TASK, user_id=OWNER)
    assert not ours.upload_dir.exists()
    assert not ours.output_dir.exists()
    for intact in (sibling, foreign):
        assert (intact.upload_dir / "data.csv").is_file()
        assert (intact.output_dir / "reports" / "report.txt").is_file()


def test_foreign_or_missing_task_never_touches_files(workspaces):
    ours, _, foreign = workspaces
    with patch.object(deletion, "get_task_by_id", return_value=None):
        with patch.object(deletion, "_existing_task_directory") as storage_check:
            with patch.object(deletion, "delete_completed_task_record") as delete:
                assert not deletion.delete_owned_task(TASK, user_id=OTHER)
    storage_check.assert_not_called()
    delete.assert_not_called()
    assert ours.output_dir.is_dir()
    assert foreign.output_dir.is_dir()


def test_old_task_with_missing_directories_can_be_deleted(workspaces):
    ours, _, _ = workspaces
    shutil.rmtree(ours.upload_dir)
    shutil.rmtree(ours.output_dir)
    with patch.object(deletion, "get_task_by_id", return_value={"status": "completed"}):
        with patch.object(deletion, "delete_completed_task_record", return_value=True) as delete:
            assert deletion.delete_owned_task(TASK, user_id=OWNER)
    delete.assert_called_once_with(TASK, user_id=OWNER)


def test_missing_storage_roots_are_already_cleaned(workspaces):
    shutil.rmtree(task_workspace.UPLOAD_ROOT)
    shutil.rmtree(task_workspace.OUTPUT_ROOT)
    with patch.object(deletion, "get_task_by_id", return_value={"status": "failed"}):
        with patch.object(deletion, "delete_completed_task_record", return_value=True) as delete:
            assert deletion.delete_owned_task(TASK, user_id=OWNER)
    delete.assert_called_once_with(TASK, user_id=OWNER)


def test_active_task_not_deleted(workspaces):
    ours, _, _ = workspaces
    with patch.object(deletion, "get_task_by_id", return_value={"status": "executing"}):
        with patch.object(deletion, "delete_completed_task_record") as delete:
            with pytest.raises(deletion.TaskDeletionBlocked):
                deletion.delete_owned_task(TASK, user_id=OWNER)
    assert ours.upload_dir.exists() and ours.output_dir.exists()
    delete.assert_not_called()


def test_invalid_id_rejected_before_database():
    with patch.object(deletion, "get_task_by_id") as find:
        with pytest.raises(ValueError):
            deletion.delete_owned_task("../outside", user_id=OWNER)
    find.assert_not_called()


def test_unsafe_directory_not_deleted(workspaces):
    ours, _, _ = workspaces
    shutil.rmtree(ours.output_dir)
    ours.output_dir.write_text("Unexpected regular file")
    with patch.object(deletion, "get_task_by_id", return_value={"status": "completed"}):
        with patch.object(deletion, "delete_completed_task_record") as delete:
            with pytest.raises(deletion.TaskDeletionBlocked):
                deletion.delete_owned_task(TASK, user_id=OWNER)
    assert (ours.upload_dir / "data.csv").is_file()
    assert ours.output_dir.is_file()
    delete.assert_not_called()


def test_symlink_rejected_before_any_cleanup(workspaces):
    ours, _, foreign = workspaces
    try:
        (ours.output_dir / "outside").symlink_to(foreign.output_dir, target_is_directory=True)
    except (OSError, NotImplementedError):
        pytest.skip("Windows may require permission to create symbolic links.")
    with patch.object(deletion, "get_task_by_id", return_value={"status": "completed"}):
        with patch.object(deletion, "delete_completed_task_record") as delete:
            with pytest.raises(deletion.TaskDeletionBlocked):
                deletion.delete_owned_task(TASK, user_id=OWNER)
    assert (ours.upload_dir / "data.csv").is_file()
    assert (foreign.output_dir / "reports" / "report.txt").is_file()
    delete.assert_not_called()


def test_cleanup_failure_keeps_record_for_retry(workspaces):
    with patch.object(deletion, "get_task_by_id", return_value={"status": "completed"}):
        with patch.object(deletion.shutil, "rmtree", side_effect=PermissionError):
            with patch.object(deletion, "delete_completed_task_record") as delete:
                with pytest.raises(deletion.TaskDeletionUnavailable):
                    deletion.delete_owned_task(TASK, user_id=OWNER)
    delete.assert_not_called()


def test_database_failure_after_cleanup_can_be_retried(workspaces):
    ours, _, _ = workspaces
    with patch.object(deletion, "get_task_by_id", return_value={"status": "completed"}):
        with patch.object(
            deletion, "delete_completed_task_record",
            side_effect=[task_repository.TaskRepositoryError(), True],
        ):
            with pytest.raises(task_repository.TaskRepositoryError):
                deletion.delete_owned_task(TASK, user_id=OWNER)
            assert not ours.upload_dir.exists() and not ours.output_dir.exists()
            assert deletion.delete_owned_task(TASK, user_id=OWNER)


def test_repository_delete_filter_requires_owner_and_terminal_status():
    with patch.object(task_repository, "tasks_collection") as collection:
        collection.delete_one.return_value.deleted_count = 1
        assert task_repository.delete_completed_task_record(TASK, user_id=OWNER)
    collection.delete_one.assert_called_once_with({
        "task_id": TASK,
        "user_id": OWNER,
        "status": {"$in": sorted(task_repository.VALID_TASK_STATUSES)},
    })


@pytest.fixture
def client(monkeypatch):
    monkeypatch.setenv("AUTH_COOKIE_SECURE", "false")
    monkeypatch.setenv("AUTH_REGISTRATION_ENABLED", "true")
    monkeypatch.setenv("AUTH_ALLOWED_ORIGINS", "http://localhost:5173,http://localhost:8000")
    get_auth_settings.cache_clear()
    app = FastAPI()
    app.include_router(task_history.router, prefix="/api/v1")
    app.dependency_overrides[get_current_user] = lambda: SimpleNamespace(user_id=OWNER)
    try:
        with TestClient(app, base_url="http://localhost:8000") as http:
            yield app, http
    finally:
        get_auth_settings.cache_clear()


def test_delete_endpoint_uses_authenticated_owner(client):
    _, http = client
    with patch.object(deletion, "delete_owned_task", return_value=True) as delete:
        response = http.delete(URL, params={"user_id": OTHER}, headers=ORIGIN)
    assert response.status_code == 204
    assert not response.content
    delete.assert_called_once_with(TASK, user_id=OWNER)


@pytest.mark.parametrize("headers", [{}, {"Origin": "https://foreign.example"}])
def test_delete_requires_trusted_origin(client, headers):
    _, http = client
    with patch.object(deletion, "delete_owned_task") as delete:
        assert http.delete(URL, headers=headers).status_code == 403
    delete.assert_not_called()


def test_delete_requires_authentication(client):
    app, http = client

    def deny():
        raise HTTPException(status_code=401, detail="Authentication required.")

    app.dependency_overrides[get_current_user] = deny
    with patch.object(deletion, "delete_owned_task") as delete:
        assert http.delete(URL, headers=ORIGIN).status_code == 401
    delete.assert_not_called()


def test_invalid_task_id_returns_400(client):
    _, http = client
    with patch.object(deletion, "delete_owned_task") as delete:
        assert http.delete("/api/v1/tasks/invalid", headers=ORIGIN).status_code == 400
    delete.assert_not_called()


def test_foreign_and_missing_task_return_same_404(client):
    _, http = client
    with patch.object(deletion, "delete_owned_task", return_value=False):
        first = http.delete(URL, headers=ORIGIN)
        second = http.delete("/api/v1/tasks/" + FOREIGN, headers=ORIGIN)
    assert first.status_code == second.status_code == 404
    assert first.json() == second.json() == {"detail": "Task not found."}


@pytest.mark.parametrize("failure,expected", [
    (deletion.TaskDeletionBlocked("Unsafe task storage."), 409),
    (deletion.TaskDeletionUnavailable("Please retry."), 503),
    (task_repository.TaskRepositoryError("Private diagnostic."), 503),
])
def test_deletion_failure_is_not_reported_as_success(client, failure, expected):
    _, http = client
    with patch.object(deletion, "delete_owned_task", side_effect=failure):
        response = http.delete(URL, headers=ORIGIN)
    assert response.status_code == expected
    assert "Private diagnostic." not in response.text
