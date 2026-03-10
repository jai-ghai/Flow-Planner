import httpx

from app.core.config import get_settings


class ModelRuntimeError(Exception):
    pass


class ModelRuntimeService:
    _FALLBACK_MODELS = [
        "gemini-2.5-pro",
        "gemini-2.5-flash",
        "gemini-2.0-flash",
        "gemini-1.5-pro",
        "gemini-1.5-flash",
    ]

    @staticmethod
    def _generate_endpoint(model_name: str, api_key: str) -> str:
        return (
            "https://generativelanguage.googleapis.com/v1beta/models/"
            f"{model_name}:generateContent?key={api_key}"
        )

    @staticmethod
    def _list_available_models(client: httpx.Client, api_key: str) -> list[str]:
        endpoint = f"https://generativelanguage.googleapis.com/v1beta/models?key={api_key}"
        response = client.get(endpoint)
        response.raise_for_status()
        payload = response.json()
        available: list[str] = []
        for model in payload.get("models", []):
            methods = model.get("supportedGenerationMethods", [])
            if "generateContent" not in methods:
                continue
            name = str(model.get("name", ""))
            if not name:
                continue
            available.append(name.removeprefix("models/"))
        return sorted(set(available))

    @staticmethod
    def test_provider(provider: str, model_name: str, api_key: str) -> tuple[bool, str]:
        if provider != "gemini":
            return False, f"Provider '{provider}' test not implemented yet"

        endpoint = f"https://generativelanguage.googleapis.com/v1beta/models?key={api_key}"
        try:
            with httpx.Client(timeout=15.0) as client:
                response = client.get(endpoint)
            if response.status_code >= 400:
                return False, f"Gemini API returned {response.status_code}"
            models = response.json().get("models", [])
            available = {
                str(item.get("name", "")).removeprefix("models/")
                for item in models
                if "generateContent" in item.get("supportedGenerationMethods", [])
            }
            if model_name and model_name not in available:
                hint = ", ".join(sorted(list(available))[:8])
                return False, f"Model '{model_name}' unavailable for this key. Try one of: {hint}"
            return True, f"Gemini key valid for model '{model_name}'"
        except httpx.HTTPError as error:
            return False, f"Gemini connectivity failed: {error}"

    @staticmethod
    def generate_text(
        prompt: str,
        model_name: str | None = None,
        api_key: str | None = None,
    ) -> str:
        settings = get_settings()
        chosen_model = model_name or settings.gemini_execution_model
        chosen_key = api_key or settings.gemini_api_key

        if not chosen_key:
            raise ModelRuntimeError("No Gemini API key configured")

        endpoint = (
            f"https://generativelanguage.googleapis.com/v1beta/models/"
            f"{chosen_model}:generateContent?key={chosen_key}"
        )
        payload = {
            "contents": [{"role": "user", "parts": [{"text": prompt}]}],
            "generationConfig": {"temperature": 0.2},
        }
        with httpx.Client(timeout=settings.request_timeout_seconds) as client:
            try:
                response = client.post(endpoint, json=payload)
                response.raise_for_status()
                data = response.json()
            except httpx.HTTPStatusError as error:
                if error.response.status_code != 404:
                    raise ModelRuntimeError(f"Model call failed: {error}") from error

                try:
                    available = ModelRuntimeService._list_available_models(client, chosen_key)
                except httpx.HTTPError as models_error:
                    raise ModelRuntimeError(
                        f"Model '{chosen_model}' unavailable and failed to list alternatives: {models_error}"
                    ) from models_error

                fallback_order = [
                    model for model in ModelRuntimeService._FALLBACK_MODELS if model in available
                ] + [
                    model for model in available if model.startswith("gemini-") and model not in ModelRuntimeService._FALLBACK_MODELS
                ]

                data = None
                for candidate in fallback_order:
                    try:
                        retry = client.post(
                            ModelRuntimeService._generate_endpoint(candidate, chosen_key),
                            json=payload,
                        )
                        retry.raise_for_status()
                        data = retry.json()
                        break
                    except httpx.HTTPError:
                        continue

                if data is None:
                    raise ModelRuntimeError(
                        f"Model '{chosen_model}' unavailable and no fallback Gemini model worked."
                    ) from error
            except httpx.HTTPError as error:
                raise ModelRuntimeError(f"Model call failed: {error}") from error

        try:
            return data["candidates"][0]["content"]["parts"][0]["text"].strip()
        except (KeyError, IndexError, TypeError) as error:
            raise ModelRuntimeError("Unexpected model response format") from error
