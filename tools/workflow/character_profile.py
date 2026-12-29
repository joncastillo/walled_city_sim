"""Keep one fictional character's identity and physical behaviour together."""


def profile(data):
    if not isinstance(data, dict):
        raise ValueError("Supply a character profile")
    values = dict(gender="unspecified", sexuality="unspecified", disability="none",
                  handedness="unspecified", posture="unspecified", pace="unspecified",
                  relationships="unspecified")
    required = {"role", "goal", "interaction", "movement"}
    if set(data) - required - values.keys() or not required <= data.keys():
        raise ValueError("Include role, goal, interaction and movement")
    values.update(data)
    if any(not isinstance(v, str) or not v.strip() for v in values.values()):
        raise ValueError("Each character trait needs a description")
    return {key: value.strip() for key, value in values.items()}
