import os
from flask import Flask, request, jsonify
import requests

# Set up Gemini API key
GEMINI_API_KEY = os.environ.get('GEMINI_API_KEY') or "AIzaSyA4ICvrwVNjx0lj3y9Z3byUmKFE9pPQj9U"

# Gemini API endpoint for Gemini 2.0 Flash
GEMINI_API_URL = "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent"

def run_crew(prompt):
    headers = {
        "Content-Type": "application/json",
        "X-goog-api-key": GEMINI_API_KEY
    }
    data = {
        "contents": [
            {"parts": [
                {"text": f"Given a user prompt, return ONLY a valid JSON object with an actions array for creating both frontend and backend files. Each action must have type 'create', 'file', and 'content'. Do NOT include any extra text, markdown, or code blocks. The response must be valid JSON only. User prompt: {prompt}"}
            ]}
        ]
    }
    response = requests.post(GEMINI_API_URL, headers=headers, json=data)
    response.raise_for_status()
    result = response.json()
    # Extract the model's text response
    try:
        return result['candidates'][0]['content']['parts'][0]['text']
    except Exception:
        return str(result)

app = Flask(__name__)

@app.route('/api/ai/crew', methods=['POST'])
def crew_generate():
    data = request.get_json()
    prompt = data.get('prompt')
    if not prompt:
        return jsonify({'error': 'Missing prompt'}), 400
    try:
        result = run_crew(prompt)
        # Try to parse the JSON from the agent's response
        import json, re
        match = re.search(r'\{[\s\S]*\}', result)
        if match:
            actions_json = json.loads(match.group(0))
            return jsonify({"actions": actions_json.get("actions", []), "raw": result})
        else:
            return jsonify({"actions": [], "raw": result, "error": "No JSON found"}), 200
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route('/api/ai/gemini', methods=['POST'])
def gemini_generate():
    return crew_generate()

if __name__ == '__main__':
    app.run(port=5002, debug=True) 