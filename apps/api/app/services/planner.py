import json
import re

import httpx

from app.core.config import get_settings
from app.schemas.goals import PlannerResult


class PlannerServiceError(Exception):
    pass


class PlannerService:
    _FALLBACK_MODELS = [
        "gemini-2.5-pro",
        "gemini-2.5-flash",
        "gemini-2.0-flash",
        "gemini-1.5-pro",
        "gemini-1.5-flash",
    ]

    @staticmethod
    def _planning_instructions() -> str:
        return (
            "You are an execution planning agent. Return only valid JSON with this exact schema: "
            '{"plan":[{"step_index":0,"description":"string","tool_hint":"string|null","expected_output":"string|null"}],'
            '"required_tools":["string"],"recommended_model":"string","risk_level":"low|medium|high"}. '
            "Rules: 4-8 concrete steps, each step actionable and execution-ready. "
            "Use stable snake_case names for tools (example: web_search, figma, google_drive, browser_automation). "
            "recommended_model should be a realistic model id, default to gemini-2.5-pro unless strong reason. "
            "risk_level must be based on operational impact."
        )

    @staticmethod
    def _extract_json(text: str) -> dict:
        text = text.strip()
        if text.startswith("{"):
            return json.loads(text)

        match = re.search(r"\{[\s\S]*\}", text)
        if not match:
            raise PlannerServiceError("Gemini response did not include JSON payload")
        return json.loads(match.group(0))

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
        result: list[str] = []
        for model in payload.get("models", []):
            methods = model.get("supportedGenerationMethods", [])
            if "generateContent" not in methods:
                continue
            name = str(model.get("name", ""))
            if not name:
                continue
            result.append(name.removeprefix("models/"))
        return sorted(set(result))

    @staticmethod
    def _request_plan(
        client: httpx.Client,
        model_name: str,
        api_key: str,
        timeout_seconds: float,
        prompt: str,
    ) -> dict:
        payload = {
            "contents": [
                {
                    "role": "user",
                    "parts": [
                        {
                            "text": f"{PlannerService._planning_instructions()}\n\nUser goal:\n{prompt}"
                        }
                    ],
                }
            ],
            "generationConfig": {
                "temperature": 0.2,
                "responseMimeType": "application/json",
            },
        }
        response = client.post(
            PlannerService._generate_endpoint(model_name, api_key),
            json=payload,
            timeout=timeout_seconds,
        )
        response.raise_for_status()
        return response.json()

    @staticmethod
    def generate(prompt: str) -> PlannerResult:
        settings = get_settings()
        if not settings.gemini_api_key:
            raise PlannerServiceError("GEMINI_API_KEY is not configured")

        selected_model = settings.gemini_planner_model
        data: dict
        with httpx.Client(timeout=settings.request_timeout_seconds) as client:
            try:
                data = PlannerService._request_plan(
                    client=client,
                    model_name=selected_model,
                    api_key=settings.gemini_api_key,
                    timeout_seconds=settings.request_timeout_seconds,
                    prompt=prompt,
                )
            except httpx.HTTPStatusError as error:
                if error.response.status_code != 404:
                    raise PlannerServiceError(f"Gemini planner request failed: {error}") from error

                try:
                    available_models = PlannerService._list_available_models(client, settings.gemini_api_key)
                except httpx.HTTPError as models_error:
                    raise PlannerServiceError(
                        f"Planner model '{selected_model}' unavailable and model discovery failed: {models_error}"
                    ) from models_error

                fallback_order = [
                    model for model in PlannerService._FALLBACK_MODELS if model in available_models
                ] + [
                    model for model in available_models if model.startswith("gemini-") and model not in PlannerService._FALLBACK_MODELS
                ]
                if not fallback_order:
                    raise PlannerServiceError(
                        f"Planner model '{selected_model}' not found and no compatible Gemini generateContent models are available."
                    ) from error

                data = None
                picked_model = None
                for candidate in fallback_order:
                    try:
                        data = PlannerService._request_plan(
                            client=client,
                            model_name=candidate,
                            api_key=settings.gemini_api_key,
                            timeout_seconds=settings.request_timeout_seconds,
                            prompt=prompt,
                        )
                        picked_model = candidate
                        break
                    except httpx.HTTPError:
                        continue

                if data is None:
                    raise PlannerServiceError(
                        "None of the discovered Gemini models worked for planning. "
                        f"Configured='{selected_model}', discovered={available_models[:10]}"
                    ) from error
                selected_model = picked_model or selected_model
            except httpx.HTTPError as error:
                raise PlannerServiceError(f"Gemini planner request failed: {error}") from error

        try:
            text = data["candidates"][0]["content"]["parts"][0]["text"]
        except (KeyError, IndexError, TypeError) as error:
            raise PlannerServiceError("Unexpected Gemini response structure") from error

        parsed = PlannerService._extract_json(text)
        try:
            result = PlannerResult.model_validate(parsed)
        except Exception as error:
            raise PlannerServiceError(f"Planner JSON validation failed: {error}") from error

        ordered_steps = sorted(result.plan, key=lambda step: step.step_index)
        for index, step in enumerate(ordered_steps):
            step.step_index = index
        result.plan = ordered_steps
        if not result.required_tools:
            result.required_tools = ["web_search"]
        if not result.recommended_model:
            result.recommended_model = selected_model
        return result
