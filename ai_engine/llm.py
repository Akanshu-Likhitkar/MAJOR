import urllib.request
import json
import logging

logger = logging.getLogger(__name__)

def ollama(prompt):
    try:
        payload = {
            "model": "gemma3:4b",
            "prompt": prompt,
            "stream": False,
            "options": {
                "num_predict": 300,
                "temperature": 0.3
            }
        }

        req = urllib.request.Request(
            "http://127.0.0.1:11434/api/generate",
            data=json.dumps(payload).encode(),
            headers={"Content-Type": "application/json"}
        )

        with urllib.request.urlopen(req, timeout=180) as response:
            result = json.load(response)

        return result.get("response", "").strip()

    except Exception as e:
        logger.warning("Ollama error: %s", e)
        return None