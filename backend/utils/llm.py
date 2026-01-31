"""
LLM Wrapper for Groq
"""

from groq import Groq
import os
from backend.logger import get_logger

logger = get_logger("LLM")


class GroqLLM:
    """Groq LLM Client"""

    def __init__(self):
        api_key = os.getenv("GROQ_API_KEY")
        if not api_key:
            raise ValueError("GROQ_API_KEY not found in environment")

        self.client = Groq(api_key=api_key)
        logger.info("✅ Groq LLM initialized")

    def generate(self, prompt: str, max_tokens: int = 1024) -> str:
        """Generate response"""
        try:
            response = self.client.chat.completions.create(
                model="mixtral-8x7b-32768",
                messages=[
                    {
                        "role": "system",
                        "content": "You are a helpful healthcare assistant."
                    },
                    {
                        "role": "user",
                        "content": prompt
                    }
                ],
                temperature=0.7,
                max_tokens=max_tokens
            )

            return response.choices[0].message.content

        except Exception as e:
            logger.error(f"Error generating response: {e}")
            raise