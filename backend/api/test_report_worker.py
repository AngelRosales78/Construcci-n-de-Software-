from io import StringIO
from unittest.mock import Mock
import pytest
from django.db import OperationalError
from .management.commands import report_worker

pytestmark = pytest.mark.django_db


def test_worker_reconnects_after_a_database_outage_without_disclosing_details(monkeypatch):
    process = Mock(side_effect=[OperationalError('private-connection-detail'), False, KeyboardInterrupt])
    close = Mock()
    sleeps = []
    monkeypatch.setattr(report_worker, 'process_report', process)
    # The worker runs in autocommit; pytest keeps its connection in a transaction.
    monkeypatch.setattr(report_worker, 'close_old_connections', Mock())
    monkeypatch.setattr(report_worker.connections, 'close_all', close)
    monkeypatch.setattr(report_worker.time, 'sleep', sleeps.append)
    out, err = StringIO(), StringIO()
    command = report_worker.Command(stdout=out, stderr=err)
    command.handle(once=False)
    assert process.call_count == 3 and close.call_count == 1
    assert 2 in sleeps and .25 in sleeps
    assert 'restablecida' in out.getvalue()
    assert 'private-connection-detail' not in out.getvalue() + err.getvalue()


def test_worker_does_not_hide_unexpected_application_failures(monkeypatch):
    monkeypatch.setattr(report_worker, 'close_old_connections', Mock())
    monkeypatch.setattr(report_worker, 'process_report', Mock(side_effect=RuntimeError('application defect')))
    command = report_worker.Command(stdout=StringIO(), stderr=StringIO())
    with pytest.raises(RuntimeError, match='application defect'):
        command.handle(once=False)
