"""Domain errors raised by services and repositories; routers turn them into HTTP responses."""


class NotFoundError(Exception):
    """Raised when something doesn't exist OR belongs to another user.

    We deliberately don't tell the two apart, so users can't probe for
    other people's task/project ids.
    """


class EmailAlreadyRegisteredError(Exception):
    pass


class InvalidCredentialsError(Exception):
    pass
