"""Local, on-demand status for the fleet page. Reads never start helpers or rent machines."""
import concurrent.futures
import json
import secrets
import threading
import time

import manage


class FleetStatus:
    """Share one provider check and one probe per machine across all open tabs."""

    def __init__(self):
        self.lock = threading.Lock()
        self.pool = concurrent.futures.ThreadPoolExecutor(max_workers=18)
        self.rentals = []
        self.checks, self.probing = {}, {}
        self.inventory_at = self.attempt = self.balance_at = 0
        self.balance = None
        self.fetching = self.reading_credit = False
        self.error = self.credit_error = ''
        self.model = None
        self.actions = []

    def _balance(self):
        try:
            credit = manage.credit()
        except Exception:
            credit = None
        with self.lock:
            self.reading_credit = False
            self.credit_error = 'Credit unavailable' if credit is None else ''
            if credit is not None:
                self.balance = credit

    def _inventory(self, model):
        try:
            rentals = manage.fleet['machines']()
        except Exception:
            with self.lock:
                self.fetching = False
                self.error = 'Vast did not answer. Check the connection. Retrying automatically.'
            return
        with self.lock:
            self.error, self.fetching = '', False
            self.inventory_at = time.time()
            self.rentals = rentals
            # Forget an old result if a server disappeared, stopped, or changed sign-in method.
            active = {str(m['id']) for m in rentals if m.get('actual_status') == 'running' and m.get('ssh_host')}
            for details in (self.checks, self.probing):
                for mid in list(details):
                    if self.model != model or mid not in active:
                        del details[mid]
            self.model = model
            for machine in rentals:
                mid = str(machine['id'])
                if mid in active and mid not in self.probing:
                    marker = self.probing[mid] = object()
                    self.pool.submit(self._probe, machine, model, marker)

    def _probe(self, machine, model, marker):
        mid = str(machine['id'])
        try:
            result = manage.check_machine(machine, model)
        except Exception:
            result = {}
        with self.lock:
            if self.probing.get(mid) is marker:
                self.checks[mid] = dict(result, checked=time.time())
                del self.probing[mid]

    def _actions(self):
        """Read only the small structured receipts. Never infer success from shared log lines."""
        for action, proc, path in self.actions:
            if action.get('ended'):
                continue
            code = proc.poll()
            try:
                action.update(json.loads(path.read_text(encoding='utf-8')))
            except (OSError, ValueError):
                pass
            if code is not None:
                action['ended'] = time.time()
                if code or action['state'] == 'running':
                    action.update(state='attention', message='No final confirmation. Check the machines and log before retrying.')
                try:
                    path.unlink(missing_ok=True)
                except OSError:
                    pass
                self.attempt = 0
        return [dict(a) for a, _, _ in self.actions]

    def cancel_start(self, ids):
        """Withdraw consent for a pending start without sending a remote stop command."""
        with self.lock:
            waiting = {mid for action in self._actions() if not action.get('ended') for mid in action.get('waiting', {})}
            if len(ids) != 1 or ids[0] not in waiting:
                return 409, {'error': 'This machine is no longer waiting for approval. Check its status.'}
            manage.hold_back(ids)
            return 200, {'said': 'Automatic start cancelled. The machine is still rented.'}

    def submit(self, command, words, request_id, launch):
        ids = [item for item in words if item.isdigit()] if command != 'rent' else []
        with self.lock:
            for other in self._actions():
                if request_id and other['key'] == request_id:
                    return 200, {'action': other, 'said': other['message']}
                if other.get('ended'):
                    continue
                ordering = command == other['command'] == 'rent' and not other.get('ids')
                starting = (command == 'start' and other['command'] in ('rent', 'start')
                            and set(ids).intersection(other.get('pending', other['ids'])))
                duplicate = command == other['command'] and command not in ('rent', 'start') and set(ids).intersection(other['ids'])
                if ordering or starting or duplicate:
                    return 409, {'error': 'This request is already in progress. Check Activity for updates.'}
            key = request_id or secrets.token_hex(12)
            path = manage.LOG.with_name('action-' + secrets.token_hex(12) + '.json')
            try:
                proc = launch(command, words, receipt=path)
            except OSError:
                return 503, {'error': 'The controller could not start the command. Check the local fleet service.'}
            action = dict(key=key, command=command, ids=ids, created=time.time(), state='running',
                          message='Request accepted. Contacting Vast.', after_login='--after-login' in words)
            if command == 'rent':
                action['requested'] = int(words[0])
            self.actions.insert(0, (action, proc, path))
            self.actions = [entry for i, entry in enumerate(self.actions) if i < 16 or not entry[0].get('ended')]
            self.attempt = 0
            return 202, {'action': dict(action), 'said': action['message']}

    def snapshot(self, fresh=False):
        config, now = manage.settings(), time.time()
        with self.lock:
            actions = self._actions()
            busy = any(not item.get('ended') for item in actions)
            interval = 2 if fresh else 6 if busy else 15
            if not self.fetching and now - self.attempt >= interval:
                self.fetching, self.attempt = True, now
                self.pool.submit(self._inventory, config['model'])
            if not self.reading_credit and now - self.balance_at >= (10 if fresh else 60):
                self.reading_credit, self.balance_at = True, now
                self.pool.submit(self._balance)
            checks = {mid: dict(data) for mid, data in self.checks.items()} if config['model'] == self.model else {}
            for mid in self.probing:
                checks.setdefault(mid, {})['checking'] = True
            data = dict(inventory_at=self.inventory_at, refreshing=self.fetching, error=self.error, actions=actions,
                        credit=self.balance, credit_error=self.credit_error, settings=config)
            rentals = self.rentals
        machines = manage.cards(rentals, checks, config['model'])
        return dict(data, machines=machines, hourly=round(sum(m['price'] for m in machines), 3))
