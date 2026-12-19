"""Account isolation tests. No real DB writes or external LLM requests."""

from io import BytesIO
from pathlib import Path
from unittest.mock import MagicMock, patch
from uuid import uuid4

import pytest
from fastapi import FastAPI, HTTPException, UploadFile
from fastapi.testclient import TestClient

from app.api.v1.dependencies import get_current_user, require_trusted_origin
from app.api.v1.endpoints import tasks, task_history, files, chat
from app.agents.automation_agent.agent import create_text_file, get_safe_path, list_files
from app.core import task_workspace
from app.core.task_workspace import TaskWorkspace
from app.database.models.task_model import build_task_document, get_utc_now, serialize_task_document
from app.database.repositories import task_repository
from app.orchestrator import graph
from app.schemas.auth_schema import UserResponse
from app.schemas.task_schema import TaskResponse
from app.services.file_service import save_uploaded_file
from app.services.task_service import (
    build_download_url, collect_generated_files, resolve_generated_file,
)


USER_A = "11111111-1111-4111-8111-111111111111"
USER_B = "22222222-2222-4222-8222-222222222222"
TASK_A = "a" * 32
TASK_B = "b" * 32


@pytest.fixture
def workspaces(tmp_path, monkeypatch):
    monkeypatch.setattr(task_workspace, "UPLOAD_ROOT", tmp_path.resolve() / "uploads")
    monkeypatch.setattr(task_workspace, "OUTPUT_ROOT", tmp_path.resolve() / "outputs")
    first = TaskWorkspace(USER_A, TASK_A)
    second = TaskWorkspace(USER_B, TASK_B)
    first.create()
    second.create()
    return first, second


def sample_response():
    return TaskResponse(
        success=True, task_id=TASK_A, prompt="Test task", status="completed"
    )


def user_response(user_id=USER_A):
    now = get_utc_now()
    return UserResponse(
        user_id=user_id, full_name="Test User", email="test.user@example.com",
        role="user", is_active=True, email_verified=False,
        created_at=now, updated_at=now,
    )


def test_task_workspace_separates_accounts_and_tasks(workspaces):
    first, second = workspaces
    assert first.upload_dir != second.upload_dir
    assert first.output_dir != second.output_dir
    another = TaskWorkspace(USER_A, uuid4().hex)
    another.create()
    assert another.output_dir != first.output_dir


@pytest.mark.parametrize("owner,task", [
    ("../another-user", TASK_A), (USER_A, "../file"),
    ("", TASK_A), (USER_A, "ABC"),
])
def test_invalid_workspace_identity_is_rejected(owner, task):
    with pytest.raises(ValueError):
        TaskWorkspace(owner, task)


def test_workspace_cannot_be_reused(workspaces):
    first, _ = workspaces
    with pytest.raises(FileExistsError):
        first.create()


def test_workspace_denies_cross_account_input_and_output(workspaces):
    first, second = workspaces
    foreign_upload = second.upload_dir / "data.csv"
    foreign_upload.write_text("Sales\n10\n")
    foreign_output = second.output_dir / "report.txt"
    foreign_output.write_text("Private")
    with pytest.raises(ValueError):
        first.input_file(foreign_upload)
    with pytest.raises(ValueError):
        first.output_path(foreign_output)


def test_workspace_denies_traversal(workspaces):
    first, _ = workspaces
    with pytest.raises(ValueError):
        first.output_path(first.output_dir / ".." / "secret.txt")


def test_workspace_denies_symlink_escape_when_supported(workspaces):
    first, second = workspaces
    secret = second.output_dir / "private.txt"
    secret.write_text("Private")
    link = first.output_dir / "link.txt"
    try:
        link.symlink_to(secret)
    except (OSError, NotImplementedError):
        pytest.skip("Windows may require permission to create symbolic links.")
    with pytest.raises(ValueError):
        first.output_path(link)


def test_upload_is_saved_in_current_task_only(workspaces):
    first, second = workspaces
    uploaded = UploadFile(
        filename="sales.csv", file=BytesIO(b"Product,Sales\nA,10\n"),
    )
    info = save_uploaded_file(uploaded, workspace=first)
    target = Path(info["file_path"])
    assert target.parent == first.upload_dir
    assert target.is_file()
    assert not list(second.upload_dir.iterdir())


def test_automation_lists_only_current_task(workspaces):
    first, second = workspaces
    create_text_file("outputs", "mine.txt", "Mine", workspace=first)
    create_text_file("outputs", "secret.txt", "Private", workspace=second)
    assert list_files("outputs", workspace=first) == ["mine.txt"]
    assert list_files("outputs", workspace=second) == ["secret.txt"]


@pytest.mark.parametrize("target", ["../secret.txt", "/absolute.txt", "C:/secret.txt"])
def test_automation_blocks_untrusted_target(workspaces, target):
    first, _ = workspaces
    with pytest.raises(ValueError):
        get_safe_path("outputs", target, workspace=first)


def test_langgraph_scope_is_explicit_and_foreign_upload_rejected(workspaces):
    first, second = workspaces
    mine = first.upload_dir / "mine.csv"
    mine.write_text("Sales\n10\n")
    foreign = second.upload_dir / "foreign.csv"
    foreign.write_text("Sales\n20\n")
    with patch("app.orchestrator.graph.promptpilot_graph") as mocked_graph:
        invoke = mocked_graph.invoke
        invoke.return_value = {}
        graph.run_planning_workflow("Analyze", str(mine), workspace=first)
        state = invoke.call_args.args[0]
        assert state["workspace_user_id"] == USER_A
        assert state["workspace_task_id"] == TASK_A
        assert graph.workflow_workspace(state) == first
        with pytest.raises(ValueError):
            graph.run_planning_workflow("Analyze", str(foreign), workspace=first)
        assert invoke.call_count == 1


def test_task_model_records_owner_without_exposing_it():
    now = get_utc_now()
    document = build_task_document(sample_response(), now, now, user_id=USER_A)
    assert document["user_id"] == USER_A
    assert "user_id" not in serialize_task_document(document)


@patch("app.database.repositories.task_repository.tasks_collection")
def test_save_requires_and_persists_owner(mock_collection):
    now = get_utc_now()
    task_repository.save_task(sample_response(), now, now, user_id=USER_A)
    document = mock_collection.insert_one.call_args.args[0]
    assert document["user_id"] == USER_A
    with pytest.raises(TypeError):
        task_repository.save_task(sample_response(), now, now)


@patch("app.database.repositories.task_repository.tasks_collection")
def test_task_lookup_filters_by_owner(mock_collection):
    mock_collection.find_one.return_value = None
    assert task_repository.get_task_by_id(TASK_A, user_id=USER_B) is None
    mock_collection.find_one.assert_called_once_with(
        {"task_id": TASK_A, "user_id": USER_B}, {"_id": 0},
    )


@patch("app.database.repositories.task_repository.tasks_collection")
def test_history_count_and_results_share_owner_filter(mock_collection):
    mock_collection.count_documents.return_value = 0
    mock_collection.find.return_value.sort.return_value.skip.return_value.limit.return_value = []
    history = task_repository.get_task_history(user_id=USER_A, status="completed")
    query = {"user_id": USER_A, "status": "completed"}
    mock_collection.count_documents.assert_called_once_with(query)
    assert mock_collection.find.call_args.args[0] == query
    assert history["total_tasks"] == 0
    assert history["tasks"] == []


def test_history_never_allows_unassigned_owner():
    with pytest.raises(ValueError):
        task_repository.build_history_filter(user_id="")
    with pytest.raises(TypeError):
        task_repository.get_task_history()


def test_generated_file_collection_blocks_foreign_results(workspaces):
    first, second = workspaces
    good = first.output_dir / "mine.txt"
    bad = second.output_dir / "private.txt"
    good.write_text("Mine")
    bad.write_text("Private")
    def output(path):
        return {"execution_status": "completed", "output": {
            "success": True, "action": "create_text_file", "file_path": str(path),
        }}
    result = collect_generated_files([output(good), output(bad)], workspace=first)
    assert len(result) == 1
    assert result[0].download_url == f"/api/v1/files/download/{TASK_A}/mine.txt"
    assert resolve_generated_file(bad, workspace=first) is None


@patch("app.api.v1.endpoints.files.get_task_by_id")
def test_download_requires_owned_and_registered_file(mock_task, workspaces):
    first, _ = workspaces
    path = first.output_dir / "mine.txt"
    path.write_text("Mine")
    mock_task.return_value = {"generated_files": [
        {"download_url": build_download_url(path, first)}
    ]}
    assert files.validate_download_path(f"{TASK_A}/mine.txt", user_id=USER_A) == path
    mock_task.assert_called_once_with(task_id=TASK_A, user_id=USER_A)


@patch("app.api.v1.endpoints.files.get_task_by_id")
def test_foreign_download_denied_before_storage_lookup(mock_task, workspaces):
    first, _ = workspaces
    (first.output_dir / "mine.txt").write_text("Private")
    mock_task.return_value = None
    with pytest.raises(HTTPException) as error:
        files.validate_download_path(f"{TASK_A}/mine.txt", user_id=USER_B)
    assert error.value.status_code == 404
    mock_task.assert_called_once_with(task_id=TASK_A, user_id=USER_B)


@patch("app.api.v1.endpoints.files.get_task_by_id")
def test_unregistered_file_is_not_downloadable(mock_task, workspaces):
    first, _ = workspaces
    (first.output_dir / "private.txt").write_text("Private")
    mock_task.return_value = {"generated_files": []}
    with pytest.raises(HTTPException) as error:
        files.validate_download_path(f"{TASK_A}/private.txt", user_id=USER_A)
    assert error.value.status_code == 404


@patch("app.api.v1.endpoints.files.get_task_by_id")
def test_legacy_or_traversal_download_denied(mock_task):
    for path in ("legacy.txt", f"{TASK_A}/../secret.txt", f"{TASK_A}/C:/secret.txt"):
        with pytest.raises(HTTPException) as error:
            files.validate_download_path(path, user_id=USER_A)
        assert error.value.status_code == 404
    mock_task.assert_not_called()


@pytest.fixture
def api_client():
    app = FastAPI()
    for router in (tasks.router, task_history.router, files.router, chat.router):
        app.include_router(router, prefix="/api/v1")
    app.dependency_overrides[get_current_user] = lambda: user_response()
    app.dependency_overrides[require_trusted_origin] = lambda: None
    with TestClient(app) as client:
        yield app, client


@patch("app.api.v1.endpoints.tasks.execute_task")
def test_task_endpoint_ignores_client_owner_identifier(mock_execute, api_client):
    _, client = api_client
    mock_execute.return_value = sample_response()
    response = client.post("/api/v1/tasks/execute", data={
        "prompt": "Test task", "user_id": USER_B,
    })
    assert response.status_code == 200
    assert mock_execute.call_args.kwargs["user_id"] == USER_A


@patch("app.database.repositories.task_repository.get_task_history")
def test_history_endpoint_uses_verified_user(mock_history, api_client):
    _, client = api_client
    mock_history.return_value = {
        "page": 1, "page_size": 10, "total_tasks": 0, "total_pages": 0,
        "has_next_page": False, "has_previous_page": False, "tasks": [],
    }
    response = client.get("/api/v1/tasks/history", params={"user_id": USER_B})
    assert response.status_code == 200
    assert mock_history.call_args.kwargs["user_id"] == USER_A


@patch("app.database.repositories.task_repository.get_task_by_id")
def test_foreign_task_details_return_404(mock_task, api_client):
    _, client = api_client
    mock_task.return_value = None
    response = client.get(f"/api/v1/tasks/{TASK_B}")
    assert response.status_code == 404
    assert mock_task.call_args.kwargs["user_id"] == USER_A


@pytest.mark.parametrize("method,path,data", [
    ("GET", "/api/v1/tasks/history", None),
    ("GET", f"/api/v1/tasks/{TASK_A}", None),
    ("GET", f"/api/v1/files/download/{TASK_A}/mine.txt", None),
    ("POST", "/api/v1/tasks/execute", {"prompt": "Test"}),
    ("POST", "/api/v1/chat", {"prompt": "Test"}),
])
def test_private_endpoints_reject_missing_auth(api_client, method, path, data):
    app, client = api_client

    def deny():
        raise HTTPException(status_code=401, detail="Authentication required.")

    app.dependency_overrides[get_current_user] = deny
    if method == "POST" and path.endswith("/chat"):
        response = client.request(method, path, json=data)
    else:
        response = client.request(method, path, data=data)
    assert response.status_code == 401
