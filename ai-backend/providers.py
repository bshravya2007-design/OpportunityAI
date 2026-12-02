
import os
from google import genai


class GeminiProvider:
    def __init__(self):
        self.model_name = os.getenv(
            "GEMINI_MODEL",
            "gemini-3.5-flash-lite"
        )
        self.temperature = float(
            os.getenv("AI_TEMPERATURE", "0.7")
        )

        api_key = os.getenv("GEMINI_API_KEY")
        self.client = genai.Client(api_key=api_key)

    def generate(self, prompt):
        response = self.client.models.generate_content(
            model=self.model_name,
            contents=prompt,
            config={"temperature": self.temperature}
        )

        return response.text


def get_provider():
    provider_name = os.getenv("AI_PROVIDER", "gemini").lower()

    if provider_name == "gemini":
        return GeminiProvider()

    raise ValueError(f"Unsupported AI provider: {provider_name}")
