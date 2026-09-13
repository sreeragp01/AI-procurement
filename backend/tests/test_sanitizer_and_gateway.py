from django.test import TestCase
from apps.ai_engine.sanitizer import DeterministicDataSanitizer
from apps.ai_engine.gateway import AIGateway, AIProviderStatus

class SanitizerAndGatewayTestCase(TestCase):
    def test_deterministic_sanitization(self):
        sample_prompt = (
            "Vendor account 123456789012 with email supplier@vendor.com "
            "and phone +91 9876543210 submitted quote under GSTIN 27AAACT1234F1Z5 "
            "with secret sk-1234567890abcdef12345678."
        )
        result = DeterministicDataSanitizer.sanitize(sample_prompt)

        self.assertGreater(result["redactions_count"], 0)
        self.assertIn("BANK_ACCOUNT", result["categories"])
        self.assertIn("EMAIL", result["categories"])
        self.assertIn("GSTIN", result["categories"])
        self.assertIn("API_SECRET", result["categories"])
        
        sanitized_text = result["sanitized_text"]
        self.assertNotIn("supplier@vendor.com", sanitized_text)
        self.assertNotIn("sk-1234567890abcdef12345678", sanitized_text)
        self.assertIn("[REDACTED_EMAIL]", sanitized_text)
        self.assertIn("[REDACTED_API_SECRET]", sanitized_text)

    def test_gateway_fail_safe_on_empty_prompt(self):
        res = AIGateway.execute_prompt("")
        # Empty prompt or dummy provider should return structured status without exception
        self.assertIn("status", res)
        self.assertIn("success", res)
