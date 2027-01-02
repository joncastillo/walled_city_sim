<!-- tool directory -->

# Fleet administration

Inspect worker queues, machine status, reviews and build handoffs.

Example from the checkout root

    npm run admin

- [admin.py](admin.py) Start and find the local Kowloon tools without exposing them to the network.
- [admin_builds.py](admin_builds.py) Handle build requests and release review from the private administrator.
- [allow_check.py](allow_check.py) Print every built file in dist/ that the release would refuse, one per line as "UNEXPECTED name".
- [build-server.sh](build-server.sh) Prepare the remote build server and its environment.

Review the command before use. This group can change hosted data or infrastructure.

[Browse the group and check its usage](../../../tools/index.html#folder=project/tools/rented-agents).
