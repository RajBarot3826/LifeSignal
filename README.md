# AI Disaster Response & Victim Locator System

This is a full-stack, AI-powered system designed to categorize and prioritize emergency SOS signals to help rescue teams respond efficiently.

## Prerequisites
- **Node.js**: v18 or later
- **Python**: v3.9 or later
- **MongoDB**: Must be running locally on port `27017`

---

## 🚀 How to Run the Project Locally

You must start **three** separate servers in three different terminal windows.

### 1. Start the React Frontend
This is what the Victims and Admin/Rescuers see.
```bash
cd frontend
npm install
npm run dev
```
It will start on `http://localhost:5173` or `http://localhost:5174`.

### 2. Start the Node.js Backend
This handles the database, User Authentication, and Real-time WebSocket tracking.
```bash
cd backend
npm install
node index.js
```
It will start on `http://localhost:5000`.

### 3. Start the Python AI Service
This analyzes the victim's SOS text to determine injuries, counts, and priority levels.
```bash
cd ai-service
# It is recommended to create a virtual environment first:
# python -m venv venv
# .\venv\Scripts\activate
pip install -r requirements.txt
uvicorn app:app --host 0.0.0.0 --port 8000
```
It will start on `http://localhost:8000`.

---

## 🌐 How to Share this Project With Friends

If you want your friends to connect to your app from their own phones or computers, you cannot just send them `localhost` links. 

### Option A: Let them connect to your Wi-Fi
If your friends are on the **same Wi-Fi network** as your laptop:
1. Find your laptop's IPv4 address (Open Command Prompt and type `ipconfig`. Look for IPv4 Address, e.g., `192.168.1.5`).
2. Run the frontend exposing your IP: 
   `npm run dev -- --host 0.0.0.0`
3. Tell your friends to open their browser and go to your IP address on the frontend port, e.g., `http://192.168.1.5:5174`.
*(Note: You will need to change the API URLs from `localhost` in your React code to your IPv4 address for them to connect to your backend).*

### Option B: Use Ngrok (Easiest for Remote Friends)
If your friends are located entirely somewhere else:
1. Download [Ngrok](https://ngrok.com/).
2. Start your frontend normally.
3. Open a new terminal and run: `ngrok http 5174` (or whatever port your frontend is on).
4. Ngrok will generate a public URL like `https://a1b2c3d4.ngrok.app`.
5. Send that URL to your friends!

### Option C: Zip the Code and send it
If you want them to run it completely on their own machines:
1. Delete the `node_modules` folders in `frontend` and `backend`.
2. Delete the `venv` folder in `ai-service`.
3. Right-click the root `LifeSignal` folder and select "Compress to ZIP file".
4. Send them the ZIP file and ask them to follow the **How to Run** instructions above!
