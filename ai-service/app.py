from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
import re

app = FastAPI(title="LifeSignal AI Service")

class SOSRequest(BaseModel):
    message: str

class SOSResponse(BaseModel):
    injury_detected: bool
    has_critical_injury: bool
    has_vulnerable: bool
    is_trapped: bool
    people_count: int
    situation: str
    urgency_level: str
    priority_score: int
    first_aid_instructions: str

def extract_people_count(text: str) -> int:
    # Look for numbers near words like people, of us, persons, individuals
    match = re.search(r'(\d+)\s*(people|persons|of us|kids|children|adults|injured)', text.lower())
    if match:
        return int(match.group(1))
    
    # Check for text numbers
    words = text.lower().split()
    number_words = {'one':1, 'two':2, 'three':3, 'four':4, 'five':5, 'six':6, 'seven':7, 'eight':8, 'nine':9, 'ten':10}
    for word in words:
        if word in number_words:
            return number_words[word]
            
    # Default to 1 if we can't tell, or if text implies plural but no number, maybe 2
    if 'we are' in text.lower() or 'us ' in text.lower():
        return 2
    return 1

def analyze_message(text: str) -> SOSResponse:
    text_lower = text.lower()
    
    # 1. Critical Injury detection
    injury_keywords = ['injured', 'bleeding', 'hurt', 'broken', 'blood', 'unconscious', 'medical', 'pain', 'heart attack', 'critical']
    injury_detected = any(kw in text_lower for kw in injury_keywords)
    has_critical_injury = injury_detected # Map any injury to the requested critical injury pool for demo purposes
    
    # 2. Kids/Elderly detection
    vulnerable_keywords = ['child', 'children', 'kid', 'kids', 'baby', 'elderly', 'old', 'mother', 'father', 'grandparent']
    has_vulnerable = any(kw in text_lower for kw in vulnerable_keywords)
    
    # 3. Trapped detection
    trapped_keywords = ['trapped', 'stuck', 'under', 'rubble', 'cant move', "can't move", 'collapsed']
    is_trapped = any(kw in text_lower for kw in trapped_keywords)
    
    # General situation categorization
    fire_keywords = ['fire', 'burning', 'smoke', 'flames']
    flood_keywords = ['flood', 'water', 'drowning', 'submerged']
    
    situationList = []
    if is_trapped: situationList.append('Trapped')
    if any(kw in text_lower for kw in fire_keywords): situationList.append('Fire')
    if any(kw in text_lower for kw in flood_keywords): situationList.append('Flood')
    if injury_detected: situationList.append('Medical Emergency')
    
    situation = ", ".join(situationList) if situationList else "General Emergency"
    
    # 4. People Count
    people_count = extract_people_count(text)
    
    # 5. Strict Priority Scoring based on requested rules
    # 1. Critical injury (Massive boost)
    # 2. Children / elderly (High boost)
    # 3. Trapped victims (Medium boost)
    score = 0
    
    if has_critical_injury: score += 60
    if has_vulnerable: score += 30
    if is_trapped: score += 15
    
    # People count minor booster
    score += min(people_count * 2, 10)
    
    # Cap at 100
    score = min(score, 100)
    
    # 6. Urgency Level
    if score >= 60 or has_critical_injury:
        urgency = "CRITICAL"
    elif score >= 30 or has_vulnerable:
        urgency = "HIGH"
    elif score >= 15 or is_trapped:
        urgency = "MEDIUM"
    else:
        urgency = "LOW"
        
    # 7. First Aid Instructions
    first_aid_instructions = ""
    if has_critical_injury:
        if "bleeding" in text_lower or "blood" in text_lower:
            first_aid_instructions = "Apply firm, direct pressure to the wound with a clean cloth. Keep the injured area elevated above the heart if possible. Do not remove the cloth if blood soaks through, add another on top."
        elif "broken" in text_lower or "bone" in text_lower:
            first_aid_instructions = "Do NOT attempt to realign the bone. Immobilize the injured area using a makeshift splint and keep the victim still. Apply ice packs if available."
        elif "burn" in text_lower or "fire" in text_lower:
            first_aid_instructions = "Cool the burn with cool (not ice cold) running water for at least 10 minutes. Cover the burn loosely with sterile, non-fluffy dressing or cling film."
        else:
            first_aid_instructions = "Keep the injured person perfectly still. Do not move them unless they are in immediate, life-threatening danger. Check their breathing and wait for the Rescue Team."
            
    return SOSResponse(
        injury_detected=injury_detected,
        has_critical_injury=has_critical_injury,
        has_vulnerable=has_vulnerable,
        is_trapped=is_trapped,
        people_count=people_count,
        situation=situation,
        urgency_level=urgency,
        priority_score=score,
        first_aid_instructions=first_aid_instructions
    )

@app.post("/analyze", response_model=SOSResponse)
async def analyze_sos(request: SOSRequest):
    try:
        result = analyze_message(request.message)
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/")
def read_root():
    return {"status": "LifeSignal AI Service is running"}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
