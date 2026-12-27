from rest_framework.views import exception_handler


def _extract_message(detail):
    if isinstance(detail, dict):
        if 'message' in detail:
            return str(detail['message'])
        if 'detail' in detail:
            return _extract_message(detail['detail'])
        for value in detail.values():
            msg = _extract_message(value)
            if msg:
                return msg
    elif isinstance(detail, list) and detail:
        return _extract_message(detail[0])
    elif detail is not None:
        return str(detail)
    return 'Request failed.'


def custom_exception_handler(exc, context):
    response = exception_handler(exc, context)
    if response is None:
        return response

    data = response.data
    message = _extract_message(data)

    payload = {'message': message}
    if isinstance(data, dict):
        if 'code' in data:
            payload['code'] = data['code']
        payload['errors'] = data

    response.data = payload
    return response
