import time
import logging
from enum import Enum
from typing import Dict, Any, Optional
from apps.ai_engine.sanitizer import DeterministicDataSanitizer
from apps.ai_engine.providers.gemini_provider import call_gemini_api
from apps.audit.services import AuditService
from apps.core.context import get_correlation_id, get_current_tenant

logger = logging.getLogger(__name__)

class AIProviderStatus(str, Enum):
    SUCCESS = 'SUCCESS'
    TIMEOUT = 'TIMEOUT'
    RATE_LIMIT = 'RATE_LIMIT'
    INVALID_RESPONSE = 'INVALID_RESPONSE'
    PROVIDER_ERROR = 'PROVIDER_ERROR'
    SAFETY_BLOCK = 'SAFETY_BLOCK'

class AIGateway:
    """
    Enterprise AI Gateway mediating all LLM interactions.
    Enforces deterministic PII sanitization, provider fail-safety,
    structured output validation, and compliance audit logging.
    """
    @classmethod
    def execute_prompt(
        cls,
        prompt: str,
        system_instruction: str = "You are an expert enterprise AI procurement assistant. Respond in clean structured JSON.",
        model: str = "gemini-3.6-flash",
        json_mode: bool = True,
        user=None,
        organization=None
    ) -> Dict[str, Any]:
        start_time = time.time()
        org = organization or get_current_tenant()
        cid = get_correlation_id()

        # 1. Deterministic PII & Banking Redaction
        sanitization_result = DeterministicDataSanitizer.sanitize(prompt)
        clean_prompt = sanitization_result["sanitized_text"]

        if sanitization_result["redactions_count"] > 0:
            AuditService.record(
                event_type="AI_PAYLOAD_REDACTED",
                organization=org,
                actor_user=user,
                actor_type="SYSTEM",
                correlation_id=cid,
                metadata={
                    "redactions_count": sanitization_result["redactions_count"],
                    "categories": sanitization_result["categories"]
                }
            )

        # 2. Invoke AI Provider with Fail-Safe Guard
        response_data = None
        status = AIProviderStatus.SUCCESS
        error_msg = None

        try:
            response_data = call_gemini_api(
                prompt=clean_prompt,
                system_instruction=system_instruction,
                model=model,
                json_mode=json_mode
            )

            if response_data is None:
                status = AIProviderStatus.PROVIDER_ERROR
                error_msg = "Provider returned empty or unparseable response."
            elif isinstance(response_data, dict) and "error" in response_data:
                status = AIProviderStatus.PROVIDER_ERROR
                error_msg = str(response_data.get("error"))

        except TimeoutError:
            status = AIProviderStatus.TIMEOUT
            error_msg = "AI Provider request timed out."
        except Exception as exc:
            status = AIProviderStatus.PROVIDER_ERROR
            error_msg = str(exc)

        duration_ms = round((time.time() - start_time) * 1000, 2)

        # 3. Record Audit Event
        AuditService.record(
            event_type="AI_GATEWAY_COMPLETION",
            organization=org,
            actor_user=user,
            actor_type="AI",
            correlation_id=cid,
            metadata={
                "status": status.value,
                "model": model,
                "duration_ms": duration_ms,
                "redactions": sanitization_result["redactions_count"],
                "error": error_msg
            }
        )

        # 4. Safe Return (Zero unvalidated DB mutations on failure)
        return {
            "status": status.value,
            "success": status == AIProviderStatus.SUCCESS,
            "data": response_data if status == AIProviderStatus.SUCCESS else None,
            "error": error_msg,
            "duration_ms": duration_ms,
            "redactions_applied": sanitization_result["redactions_count"]
        }
