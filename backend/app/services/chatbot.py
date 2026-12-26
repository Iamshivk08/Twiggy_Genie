import os
import time

from dotenv import load_dotenv
from google import genai

load_dotenv()

API_KEY = os.getenv("GEMINI_API_KEY")

if not API_KEY:
    raise ValueError("GEMINI_API_KEY is missing from .env")

client = genai.Client(api_key=API_KEY)


def chat_with_gemini(message: str):

    for attempt in range(3):

        try:
            response = client.models.generate_content(
                model="gemini-3.5-flash-lite",
                contents=f"""
                You are Twiggy Genie, an intelligent food ordering assistant.

                Help users with:
                - Indian food recommendations
                - Restaurant discovery
                - Dietary preferences
                - Food ordering questions

                Be friendly and concise.

                User message: {message}
                """
            )

            return response.text

        except Exception as error:

            error_message = str(error)

            if (
                ("503" in error_message or "UNAVAILABLE" in error_message)
                and attempt < 2
            ):
                time.sleep(2 ** (attempt + 1))
                continue

            return f"AI service error: {error_message}"