import os
import sys
import json
from openai import OpenAI

# Try to load environment variables from a local .env file manually to avoid external dependencies
if os.path.exists(".env"):
    with open(".env", "r") as env_file:
        for line in env_file:
            line = line.strip()
            if line and not line.startswith("#"):
                key_value = line.split("=", 1)
                if len(key_value) == 2:
                    os.environ[key_value[0].strip()] = key_value[1].strip().strip('"').strip("'")

# Initialize the OpenAI Client
client = OpenAI(
    api_key=os.environ.get("OPENAI_API_KEY", "your-default-api-key-here")
)

# ==========================================================================
# PHASE 1: DYNAMIC DICTIONARY LOADER
# ==========================================================================

DEFAULT_DICTIONARY = {
  "transitions": ["To be fair", "Truth be told", "Look", "Basically", "As it turns out"],
  "colloquial_verbs": ["tackles", "digs into", "bypasses", "shakes up"],
  "stylistic_rules": [
    "Occasionally start sentences with 'And' or 'But'.",
    "Use em-dashes (—) for parenthetical remarks.",
    "Alternate sentence lengths aggressively."
  ]
}

def load_dictionary(filepath="kamus.json") -> str:
    """
    Reads a local JSON dictionary file and formats it as an instruction string.
    Falls back to a default dictionary if the file is missing or corrupt.
    """
    data = DEFAULT_DICTIONARY
    
    if os.path.exists(filepath):
        try:
            with open(filepath, "r", encoding="utf-8") as f:
                data = json.load(f)
            print(f"[Info] Successfully loaded dictionary from {filepath}")
        except Exception as e:
            print(f"[Warning] Failed to load {filepath} ({e}). Falling back to defaults.", file=sys.stderr)
    else:
        print(f"[Info] {filepath} not found. Using default style rules.", file=sys.stderr)

    # Format the dictionary properties into a structured prompt guide
    transitions_str = ", ".join(data.get("transitions", []))
    verbs_str = ", ".join(data.get("colloquial_verbs", []))
    rules_str = "\n- ".join(data.get("stylistic_rules", []))
    
    dictionary_instructions = (
        "HUMAN VOCABULARY & STYLE GUIDE TO INJECT:\n"
        f"- Preferred Transition Phrases: {transitions_str}\n"
        f"- Colloquial Active Verbs: {verbs_str}\n"
        f"- Stylistic Rules:\n- {rules_str}\n"
    )
    return dictionary_instructions


# ==========================================================================
# SYSTEM PROMPTS
# ==========================================================================

EXTRACTOR_SYSTEM_PROMPT = """You are a structural deconstruction engine. 
Your sole objective is to take the provided text and strip away all style, tone, transition words, narrative structure, and formatting. 
Extract only the core factual assertions, logical arguments, and key concepts.

Output format constraints:
- Return ONLY an unordered bulleted list of raw facts.
- Do NOT use sentences that flow into each other.
- Do NOT use adjectives or stylistic descriptors.
- Do NOT write introductory or concluding remarks.
- Keep the bullets as dry, brief, and isolated as possible.
"""

# ==========================================================================
# CORE PIPELINE FUNCTION
# ==========================================================================

def humanize_text(input_text: str, dictionary_path: str = "kamus.json") -> dict:
    """
    Main entry point for the 2-step AI text humanizer.
    
    Args:
        input_text (str): The raw AI-generated text.
        dictionary_path (str): Path to the JSON vocabulary and transition guide.
        
    Returns:
        dict: A dictionary containing the step-1 extracted bullets, step-2 humanized text,
              and metadata about the run.
    """
    if not input_text.strip():
        raise ValueError("Input text cannot be empty.")
        
    # Phase 1: Load dynamic dictionary instructions
    style_guide = load_dictionary(dictionary_path)
    
    # Phase 2: Step 1 - The Extractor (Deconstruction)
    print("[1/2] Extracting facts (Deconstructing original sentence structure)...")
    extractor_response = client.chat.completions.create(
        model="gpt-4o-mini",
        messages=[
            {"role": "system", "content": EXTRACTOR_SYSTEM_PROMPT},
            {"role": "user", "content": f"Extract facts from this text:\n\n{input_text}"}
        ],
        temperature=0.1
    )
    raw_bullets = extractor_response.choices[0].message.content.strip()
    
    # Phase 3: Step 2 - The Humanizer (Reconstruction & Style Injection)
    print("[2/2] Reconstructing facts into humanized text (applying dictionary rules)...")
    
    # Dynamic Humanizer System Prompt
    humanizer_system_prompt = (
        "You are an elite copywriter and editor. Your task is to take a raw list of facts and "
        "reconstruct them into a cohesive, highly engaging narrative written exactly like a natural human draft.\n\n"
        f"{style_guide}\n"
        "STRICT CONSTRAINTS:\n"
        "1. Prioritize using the preferred transitions and colloquial active verbs listed in the guide above.\n"
        "2. Enforce High Burstiness: Mix your sentence structures. Use ultra-short, punchy sentences (3-7 words) "
        "immediately followed by longer, complex, compound-complex sentences (25-40 words).\n"
        "3. Strictly FORBIDDEN words: Do NOT use any typical AI clichés, including: "
        "delve, testament, tapestry, crucial, foster, moreover, furthermore, realm, meticulously, beacon, vibrant.\n"
        "4. Direct Output: Return ONLY the rewritten humanized text. Do not explain your stylistic choices or add conversational preambles."
    )
    
    humanizer_response = client.chat.completions.create(
        model="gpt-4o",
        messages=[
            {"role": "system", "content": humanizer_system_prompt},
            {"role": "user", "content": f"Reconstruct these facts into human-style writing:\n\n{raw_bullets}"}
        ],
        # Tuned parameters to prevent repetitive tokens and increase randomness
        temperature=0.85,
        presence_penalty=0.6,
        frequency_penalty=0.5
    )
    humanized_text = humanizer_response.choices[0].message.content.strip()
    
    return {
        "original_text": input_text,
        "extracted_facts": raw_bullets,
        "humanized_text": humanized_text,
        "style_guide_used": style_guide
    }

# ==========================================================================
# CLI / TESTING ENTRYPOINT
# ==========================================================================

if __name__ == "__main__":
    sample_ai_text = (
        "Furthermore, it is important to note that artificial intelligence has "
        "demonstrated a multifaceted capacity to transform the modern healthcare landscape. "
        "Through fostering deeper diagnostic precision, clinicians can delve into patient data "
        "with unparalleled efficiency. This is a testament to the tapestry of digital innovation "
        "which remains crucial to the realm of medicine as we navigate future complexities."
    )
    
    print("--- Running Dynamic Vocabulary Chained AI Humanizer Test ---")
    
    try:
        results = humanize_text(sample_ai_text)
        
        print("\n--- Style Guide Injected into Prompt ---")
        print(results["style_guide_used"])
        
        print("\n--- STEP 1 Output (Extracted Facts) ---")
        print(results["extracted_facts"])
        
        print("\n--- STEP 2 Output (Humanized Output) ---")
        print(results["humanized_text"])
        
    except Exception as e:
        print(f"\n[ERROR] Pipeline failed: {e}", file=sys.stderr)
