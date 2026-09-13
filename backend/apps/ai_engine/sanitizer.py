import re
from typing import Dict, Any, List

class DeterministicDataSanitizer:
    """
    Deterministic regex-based PII, banking, and secret sanitizer.
    Scans input payloads before transmitting to external AI providers (Google Gemini).
    """
    PATTERNS = [
        ('CARD_NUMBER', re.compile(r'\b(?:\d{4}[ -]?){3}\d{4}\b')),
        ('BANK_ACCOUNT', re.compile(r'\b\d{9,18}\b')),
        ('GSTIN', re.compile(r'\b[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}\b', re.IGNORECASE)),
        ('PAN_CARD', re.compile(r'\b[A-Z]{5}[0-9]{4}[A-Z]{1}\b', re.IGNORECASE)),
        ('IFSC_CODE', re.compile(r'\b[A-Z]{4}0[A-Z0-9]{6}\b', re.IGNORECASE)),
        ('EMAIL', re.compile(r'\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b')),
        ('PHONE', re.compile(r'\b(?:\+?\d{1,3}[ -]?)?\(?\d{3}\)?[ -]?\d{3}[ -]?\d{4}\b')),
        ('API_SECRET', re.compile(r'\b(?:sk-[a-zA-Z0-9]{20,}|AIza[0-9A-Za-z-_]{35}|bearer\s+[a-zA-Z0-9_\-\.]{20,})\b', re.IGNORECASE)),
    ]

    @classmethod
    def sanitize(cls, text: str) -> Dict[str, Any]:
        if not text or not isinstance(text, str):
            return {"sanitized_text": text, "redactions_count": 0, "categories": []}

        sanitized = text
        redactions_count = 0
        categories_found: List[str] = []

        for category, pattern in cls.PATTERNS:
            matches = list(pattern.finditer(sanitized))
            if matches:
                categories_found.append(category)
                redactions_count += len(matches)
                sanitized = pattern.sub(f'[REDACTED_{category}]', sanitized)

        return {
            "sanitized_text": sanitized,
            "redactions_count": redactions_count,
            "categories": categories_found
        }
