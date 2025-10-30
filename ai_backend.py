import tempfile
import subprocess
import os
import signal

from flask import Flask, request, jsonify
from flask_cors import CORS
import requests
import json

# Gemini (Google AI) support
GEMINI_API_KEY = "AIzaSyBW8rzrdQUqLMn4WBLM0RZ9zc6qNMGdtEk"
GEMINI_API_URL = "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent"

app = Flask(__name__)
CORS(app, supports_credentials=True, origins=["http://localhost:5173", "http://localhost:5174"])  # Allow both possible ports

@app.route('/api/ai/health', methods=['GET'])
def health():
    return jsonify({'status': 'Flask AI backend is running', 'port': 5001})

@app.route('/api/ai/generate', methods=['POST'])
def generate():
    data = request.json
    print(f"Received request data: {data}")
    
    prompt = data.get('prompt')
    language = data.get('language', 'project')
    if not prompt:
        return jsonify({'error': 'Missing prompt'}), 400

    print(f"Processing prompt: {prompt}")

    # System prompt for modern project scaffolding
    system_prompt = (
        "You are an expert full-stack developer specializing in modern, beautiful web applications. "
        "When given a user prompt, create a COMPLETE, PROFESSIONAL full-stack project with both frontend and backend:\n\n"
        "DESIGN REQUIREMENTS:\n"
        "- Use modern CSS with gradients, shadows, and smooth animations\n"
        "- Implement responsive design with mobile-first approach\n"
        "- Use contemporary color schemes (not basic colors)\n"
        "- Include hover effects, transitions, and micro-interactions\n"
        "- Use modern typography and spacing\n"
        "- Implement glassmorphism, neumorphism, or other modern design trends\n"
        "- Add subtle animations and loading states\n\n"
        "TECHNICAL REQUIREMENTS:\n"
        "- Generate complete, production-ready code for both frontend and backend\n"
        "- Use CSS Grid and Flexbox for layouts\n"
        "- Include proper CSS variables and modern selectors\n"
        "- Add JavaScript for interactivity and animations\n"
        "- Ensure accessibility and semantic HTML\n"
        "- For backend, use Python with Flask framework\n"
        "- Include backend files: app.py (main Flask app), models.py (data models), auth.py (authentication), api.py (API routes)\n"
        "- Create proper REST API endpoints for frontend-backend communication\n"
        "- Backend must include CORS configuration to allow requests from http://localhost:5173 and http://localhost:5174\n"
        "- Backend app.py must run on port 5002 (not 5000 or 5001)\n"
        "- Include proper Flask-CORS setup in app.py\n\n"
        "Return a JSON object with an 'actions' array. Each action should have type 'create', 'file', and 'content'. "
        "Example: {\"actions\": [{\"type\": \"create\", \"file\": \"index.html\", \"content\": \"...\"}, {\"type\": \"create\", \"file\": \"app.py\", \"content\": \"...\"}]}\n\n"
        "IMPORTANT: Create both frontend (HTML/CSS/JS) and backend (Python/Flask) files for a complete full-stack application."
    )

    payload = {
        "contents": [
            {"parts": [{"text": f"{system_prompt}\n\nUser prompt: {prompt}"}]}
        ]
    }
    params = {
        'key': GEMINI_API_KEY
    }
    headers = {
        'Content-Type': 'application/json',
    }
    try:
        response = requests.post(GEMINI_API_URL, headers=headers, params=params, json=payload)
        response.raise_for_status()
        result = response.json()
        # Extract the generated text
        text = result.get('candidates', [{}])[0].get('content', {}).get('parts', [{}])[0].get('text', '')
        # Try to parse the JSON from the AI response
        import json, re
        match = re.search(r'\{[\s\S]*\}', text)
        if match:
            actions_json = json.loads(match.group(0))
            return jsonify({"actions": actions_json.get("actions", []), "raw": text})
        else:
            return jsonify({"actions": [], "raw": text, "error": "No JSON found"}), 200
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route('/api/ai/run-backend', methods=['POST'])
def run_backend():
    data = request.json
    files = data.get('files', {})
    if not files or 'app.py' not in files:
        return jsonify({'error': 'No app.py file provided'}), 400
    
    try:
        # Create a temporary directory
        temp_dir = tempfile.mkdtemp()
        
        # Write all files to temp directory
        for filename, file_data in files.items():
            file_path = os.path.join(temp_dir, filename)
            os.makedirs(os.path.dirname(file_path), exist_ok=True)
            with open(file_path, 'w', encoding='utf-8') as f:
                f.write(file_data.get('content', ''))
        
        # Start the Flask app in background
        app_path = os.path.join(temp_dir, 'app.py')
        process = subprocess.Popen(['python', app_path], cwd=temp_dir, stdout=subprocess.PIPE, stderr=subprocess.PIPE)
        
        # Store the process info (in a real app, you'd manage this better)
        # For now, just return success
        return jsonify({'status': 'Backend started', 'port': 5002, 'temp_dir': temp_dir})
        
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route('/api/ai/edit', methods=['POST'])
def edit_code():
    try:
        data = request.get_json()
        prompt = data.get('prompt', '')
        project_files = data.get('project_files', {})
        
        # Enhanced system prompt for better file understanding
        system_prompt = f"""You are an expert web developer AI assistant. Your task is to MODIFY EXISTING FILES based on user requests.

IMPORTANT RULES:
1. **NEVER create new files** - only modify existing ones
2. **Understand file responsibilities**:
   - HTML files (.html): Structure, content, elements
   - CSS files (.css): Styling, colors, layout, backgrounds, fonts
   - JavaScript files (.js): Functionality, interactions, logic
3. **Route changes to correct files**:
   - Background colors, styling, layout → CSS files
   - Content, elements, structure → HTML files  
   - Functionality, interactions → JavaScript files
4. **Preserve existing functionality** - don't break what's already working
5. **Return ONLY the modified file content** - no explanations in the response

CURRENT PROJECT FILES:
{json.dumps(project_files, indent=2)}

USER REQUEST: {prompt}

ANALYZE the request and determine which file(s) need modification:
- If it's about styling, colors, backgrounds, layout → modify CSS files
- If it's about content, elements, structure → modify HTML files
- If it's about functionality, interactions → modify JavaScript files

RETURN the modified file content in this exact format:
{{
  "file": "filename.ext",
  "content": "complete file content after modification"
}}

Example: If user says "change background to blue", modify the CSS file and return the complete CSS content with the blue background."""
        
        # Generate response using Gemini API
        payload = {
            "contents": [
                {"parts": [{"text": system_prompt}]}
            ]
        }
        params = {'key': GEMINI_API_KEY}
        headers = {'Content-Type': 'application/json'}
        
        response = requests.post(GEMINI_API_URL, headers=headers, params=params, json=payload)
        response.raise_for_status()
        result = response.json()
        text = result.get('candidates', [{}])[0].get('content', {}).get('parts', [{}])[0].get('text', '')
        
        try:
            # Try to parse as JSON first
            result = json.loads(text)
            return jsonify(result)
        except json.JSONDecodeError:
            # If not JSON, try to extract file content from the response
            # Look for common patterns in AI responses
            content = text
            
            # Try to identify which file this response is for
            file_to_modify = None
            if any(keyword in prompt.lower() for keyword in ['background', 'bg', 'color', 'style', 'css', 'styling']):
                # Look for CSS files
                for filename in project_files.keys():
                    if filename.endswith('.css'):
                        file_to_modify = filename
                        break
            elif any(keyword in prompt.lower() for keyword in ['content', 'text', 'html', 'element', 'structure']):
                # Look for HTML files
                for filename in project_files.keys():
                    if filename.endswith('.html'):
                        file_to_modify = filename
                        break
            elif any(keyword in prompt.lower() for keyword in ['function', 'script', 'js', 'interaction', 'click']):
                # Look for JavaScript files
                for filename in project_files.keys():
                    if filename.endswith('.js'):
                        file_to_modify = filename
                        break
            
            if file_to_modify:
                # Return the content as if it's the modified file
                return jsonify({
                    "file": file_to_modify,
                    "content": content
                })
            else:
                # Default to the first file if we can't determine
                first_file = list(project_files.keys())[0] if project_files else "index.html"
                return jsonify({
                    "file": first_file,
                    "content": content
                })
                
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route('/api/ai/global-edit', methods=['POST'])
def global_edit():
    data = request.json
    prompt = data.get('prompt')
    codebase = data.get('codebase')
    if not prompt or not codebase:
        return jsonify({'error': 'Missing prompt or codebase'}), 400

    system_prompt = (
        "You are an expert code assistant. Given a user prompt and a codebase (a set of files), "
        "make all necessary edits to implement the user's request. "
        "Return ONLY a JSON object with an 'actions' array. Each action must have type 'update', 'file', and 'content'. "
        "Do NOT create new files unless explicitly asked. Do NOT return explanations or markdown, only the JSON."
    )

    codebase_str = '\n\n'.join([f'File: {fname}\n{content}' for fname, content in codebase.items()])
    payload = {
        "contents": [
            {"parts": [{"text": f"{system_prompt}\n\nUser prompt: {prompt}\n\nCodebase:\n{codebase_str}"}]}
        ]
    }
    params = {'key': GEMINI_API_KEY}
    headers = {'Content-Type': 'application/json'}

    try:
        response = requests.post(GEMINI_API_URL, headers=headers, params=params, json=payload)
        response.raise_for_status()
        result = response.json()
        text = result.get('candidates', [{}])[0].get('content', {}).get('parts', [{}])[0].get('text', '')
        import json, re
        match = re.search(r'\{[\s\S]*\}', text)
        if match:
            actions_json = json.loads(match.group(0))
            return jsonify({"actions": actions_json.get("actions", []), "raw": text})
        else:
            return jsonify({"actions": [], "raw": text, "error": "No JSON found"}), 200
    except Exception as e:
        print("Gemini API error:", e)
        return jsonify({"error": str(e)}), 500

@app.route('/api/ai/modern-ui', methods=['POST'])
def modern_ui():
    data = request.json
    prompt = data.get('prompt')
    if not prompt:
        return jsonify({'error': 'Missing prompt'}), 400

    # Enhanced system prompt for modern UI generation
    system_prompt = (
        "You are a world-class UI/UX designer specializing in creating STUNNING, MODERN web interfaces. "
        "Your designs should look like they belong in 2024+ with cutting-edge design trends:\n\n"
        "MANDATORY DESIGN FEATURES:\n"
        "🎨 VISUAL DESIGN:\n"
        "- Use sophisticated color palettes (not basic colors)\n"
        "- Implement glassmorphism, neumorphism, or 3D effects\n"
        "- Add subtle shadows, gradients, and depth\n"
        "- Use modern typography (Inter, Poppins, etc.)\n"
        "- Include micro-animations and smooth transitions\n\n"
        "📱 LAYOUT & RESPONSIVENESS:\n"
        "- Mobile-first responsive design\n"
        "- CSS Grid and Flexbox for modern layouts\n"
        "- Proper spacing using CSS custom properties\n"
        "- Breakpoint-based responsive behavior\n\n"
        "✨ INTERACTIVITY:\n"
        "- Hover effects and state changes\n"
        "- Loading animations and skeleton screens\n"
        "- Smooth page transitions\n"
        "- Interactive form elements\n\n"
        "🔧 TECHNICAL EXCELLENCE:\n"
        "- CSS custom properties for theming\n"
        "- Modern CSS features (clamp, aspect-ratio, etc.)\n"
        "- Semantic HTML5 structure\n"
        "- Accessibility features (ARIA labels, focus states)\n\n"
        "Create a COMPLETE, PROFESSIONAL project that looks like it was designed by a top-tier design agency. "
        "Return a JSON object with an 'actions' array. Each action should have type 'create', 'file', and 'content'."
    )

    payload = {
        "contents": [
            {"parts": [{"text": f"{system_prompt}\n\nUser request: {prompt}\n\nGenerate a modern, beautiful web application with the latest design trends."}]}
        ]
    }
    params = {'key': GEMINI_API_KEY}
    headers = {'Content-Type': 'application/json'}

    try:
        response = requests.post(GEMINI_API_URL, headers=headers, params=params, json=payload)
        response.raise_for_status()
        result = response.json()
        text = result.get('candidates', [{}])[0].get('content', {}).get('parts', [{}])[0].get('text', '')
        import json, re
        match = re.search(r'\{[\s\S]*\}', text)
        if match:
            actions_json = json.loads(match.group(0))
            return jsonify({"actions": actions_json.get("actions", []), "raw": text})
        else:
            return jsonify({"actions": [], "raw": text, "error": "No JSON found"}), 200
    except Exception as e:
        print("Gemini API error:", e)
        return jsonify({"error": str(e)}), 500

@app.route('/api/ai/gemini', methods=['POST'])
def gemini():
    data = request.json
    prompt = data.get('prompt')
    language = data.get('language', 'project')
    if not prompt:
        return jsonify({'error': 'Missing prompt'}), 400

    # Enhanced system prompt for modern project scaffolding
    system_prompt = (
        "You are an expert UI/UX designer and frontend developer specializing in modern, beautiful web applications. "
        "When given a user prompt, create a COMPLETE, PROFESSIONAL project with modern design principles:\n\n"
        "DESIGN REQUIREMENTS:\n"
        "- Use modern CSS with gradients, shadows, and smooth animations\n"
        "- Implement responsive design with mobile-first approach\n"
        "- Use contemporary color schemes (not basic colors)\n"
        "- Include hover effects, transitions, and micro-interactions\n"
        "- Use modern typography and spacing\n"
        "- Implement glassmorphism, neumorphism, or other modern design trends\n"
        "- Add subtle animations and loading states\n\n"
        "TECHNICAL REQUIREMENTS:\n"
        "- Generate complete, production-ready code\n"
        "- Use CSS Grid and Flexbox for layouts\n"
        "- Include proper CSS variables and modern selectors\n"
        "- Add JavaScript for interactivity and animations\n"
        "- Ensure accessibility and semantic HTML\n\n"
        "Return a JSON object with an 'actions' array. Each action should have type 'create', 'file', and 'content'. "
        "Example: {\"actions\": [{\"type\": \"create\", \"file\": \"index.html\", \"content\": \"...\"}]}\n\n"
        "IMPORTANT: Focus on creating BEAUTIFUL, MODERN designs that look professional and contemporary, not basic or outdated."
    )

    payload = {
        "contents": [
            {"parts": [{"text": f"{system_prompt}\n\nUser prompt: {prompt}"}]}
        ]
    }
    params = {'key': GEMINI_API_KEY}
    headers = {'Content-Type': 'application/json'}

    try:
        response = requests.post(GEMINI_API_URL, headers=headers, params=params, json=payload)
        response.raise_for_status()
        result = response.json()
        text = result.get('candidates', [{}])[0].get('content', {}).get('parts', [{}])[0].get('text', '')
        import json, re
        match = re.search(r'\{[\s\S]*\}', text)
        if match:
            actions_json = json.loads(match.group(0))
            return jsonify({"actions": actions_json.get("actions", []), "raw": text})
        else:
            return jsonify({"actions": [], "raw": text, "error": "No JSON found"}), 200
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route('/api/ai/analyze-project', methods=['POST'])
def analyze_project():
    data = request.json
    project_files = data.get('files', {})
    if not project_files:
        return jsonify({'error': 'No project files provided'}), 400

    # System prompt for project analysis
    system_prompt = (
        "You are an expert software architect and code reviewer. Analyze the provided project structure and files to understand:\n\n"
        "PROJECT ANALYSIS REQUIREMENTS:\n"
        "📁 STRUCTURE ANALYSIS:\n"
        "- File organization and dependencies\n"
        "- Code architecture patterns\n"
        "- Potential structural improvements\n"
        "- Missing files or components\n\n"
        "🔍 CODE QUALITY ASSESSMENT:\n"
        "- Code organization and readability\n"
        "- Potential refactoring opportunities\n"
        "- Performance considerations\n"
        "- Security and best practices\n\n"
        "💡 IMPROVEMENT SUGGESTIONS:\n"
        "- Specific refactoring recommendations\n"
        "- Architecture improvements\n"
        "- Code organization suggestions\n"
        "- Modern best practices to implement\n\n"
        "Return a JSON object with analysis results and suggestions."
    )

    # Create a comprehensive project overview
    project_overview = f"Project contains {len(project_files)} files:\n"
    for filename, content in project_files.items():
        project_overview += f"- {filename}: {len(content)} characters\n"

    payload = {
        "contents": [
            {"parts": [{"text": f"{system_prompt}\n\nProject Overview:\n{project_overview}\n\nAnalyze this project and provide recommendations."}]}
        ]
    }
    params = {'key': GEMINI_API_KEY}
    headers = {'Content-Type': 'application/json'}

    try:
        response = requests.post(GEMINI_API_URL, headers=headers, params=params, json=payload)
        response.raise_for_status()
        result = response.json()
        text = result.get('candidates', [{}])[0].get('content', {}).get('parts', [{}])[0].get('text', '')
        import json, re
        match = re.search(r'\{[\s\S]*\}', text)
        if match:
            analysis = json.loads(match.group(0))
            return jsonify({"analysis": analysis, "raw": text})
        else:
            return jsonify({"analysis": {}, "raw": text, "error": "No JSON found"}), 200
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route('/api/ai/suggest-refactor', methods=['POST'])
def suggest_refactor():
    data = request.json
    project_files = data.get('files', {})
    target_file = data.get('target_file', '')
    refactor_type = data.get('refactor_type', 'general')
    
    if not project_files:
        return jsonify({'error': 'No project files provided'}), 400

    # System prompt for refactoring suggestions
    system_prompt = (
        "You are an expert software engineer specializing in code refactoring and optimization. "
        "Analyze the project and suggest specific refactoring improvements:\n\n"
        "REFACTORING ANALYSIS:\n"
        "🎯 TARGETED IMPROVEMENTS:\n"
        "- Code organization and structure\n"
        "- Performance optimizations\n"
        "- Modern best practices\n"
        "- Code readability and maintainability\n\n"
        "📋 REFACTORING SUGGESTIONS:\n"
        "- Specific code changes needed\n"
        "- File reorganization recommendations\n"
        "- Dependency improvements\n"
        "- Modern syntax and patterns\n\n"
        "Return a JSON object with specific refactoring suggestions and implementation steps."
    )

    # Create context for the AI
    context = f"Project has {len(project_files)} files. "
    if target_file:
        context += f"Focusing on: {target_file}\n"
    context += f"Refactor type: {refactor_type}\n\nFiles:\n"
    for filename, content in project_files.items():
        context += f"- {filename}: {len(content)} chars\n"

    payload = {
        "contents": [
            {"parts": [{"text": f"{system_prompt}\n\nContext:\n{context}\n\nProvide specific refactoring suggestions."}]}
        ]
    }
    params = {'key': GEMINI_API_KEY}
    headers = {'Content-Type': 'application/json'}

    try:
        response = requests.post(GEMINI_API_URL, headers=headers, params=params, json=payload)
        response.raise_for_status()
        result = response.json()
        text = result.get('candidates', [{}])[0].get('content', {}).get('parts', [{}])[0].get('text', '')
        import json, re
        match = re.search(r'\{[\s\S]*\}', text)
        if match:
            suggestions = json.loads(match.group(0))
            return jsonify({"suggestions": suggestions, "raw": text})
        else:
            return jsonify({"suggestions": {}, "raw": text, "error": "No JSON found"}), 200
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route('/api/ai/implement-refactor', methods=['POST'])
def implement_refactor():
    data = request.json
    project_files = data.get('files', {})
    refactor_plan = data.get('refactor_plan', '')
    target_files = data.get('target_files', [])
    
    if not project_files or not refactor_plan:
        return jsonify({'error': 'Missing project files or refactor plan'}), 400

    # System prompt for safe refactoring implementation
    system_prompt = (
        "You are an expert software engineer implementing refactoring changes. "
        "IMPORTANT: Make changes safely without breaking existing functionality.\n\n"
        "REFACTORING IMPLEMENTATION RULES:\n"
        "🛡️ SAFETY FIRST:\n"
        "- Preserve all existing functionality\n"
        "- Maintain backward compatibility\n"
        "- Test logical flow of changes\n"
        "- Avoid breaking existing features\n\n"
        "🔧 IMPLEMENTATION APPROACH:\n"
        "- Apply refactoring changes systematically\n"
        "- Update related files consistently\n"
        "- Maintain code structure and organization\n"
        "- Ensure all changes work together\n\n"
        "Return a JSON object with 'actions' array. Each action should have type 'update', 'file', and 'content'."
    )

    # Create comprehensive project context
    project_context = f"Project has {len(project_files)} files. Refactoring plan: {refactor_plan}\n\n"
    project_context += "Current files:\n"
    for filename, content in project_files.items():
        project_context += f"- {filename}: {len(content)} chars\n"
    
    if target_files:
        project_context += f"\nTarget files for refactoring: {', '.join(target_files)}"

    payload = {
        "contents": [
            {"parts": [{"text": f"{system_prompt}\n\nProject Context:\n{project_context}\n\nImplement the refactoring safely."}]}
        ]
    }
    params = {'key': GEMINI_API_KEY}
    headers = {'Content-Type': 'application/json'}

    try:
        response = requests.post(GEMINI_API_URL, headers=headers, params=params, json=payload)
        response.raise_for_status()
        result = response.json()
        text = result.get('candidates', [{}])[0].get('content', {}).get('parts', [{}])[0].get('text', '')
        import json, re
        match = re.search(r'\{[\s\S]*\}', text)
        if match:
            actions = json.loads(match.group(0))
            return jsonify({"actions": actions.get("actions", []), "raw": text})
        else:
            return jsonify({"actions": [], "raw": text, "error": "No JSON found"}), 200
    except Exception as e:
        return jsonify({"error": str(e)}), 500

if __name__ == '__main__':
    app.run(port=5001, debug=True) 