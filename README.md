# Room Chat

Enter a name and a room code. Anyone using the same code chats live.

## Run it on your computer
1. Install Node.js 18 or newer.
2. In this folder run: `npm install` then `npm start`
3. Open http://localhost:3000 in two browser tabs, use the same room code, and chat.

## Put it online (example: Render)
1. Create a free GitHub account and upload this folder as a new repository.
2. On render.com choose New > Web Service and connect that repository.
3. Build command: `npm install`   Start command: `npm start`
4. Deploy. Render gives you a public web address anyone can open.

Railway and Fly.io work the same way. The server uses the PORT the host provides.

## Notes
- Messages are not saved. People only see messages sent while they are in the room.
- Limits built in: 500 characters per message, 5 messages per 5 seconds, 50 people per room.
- Anyone can join any room code, so use hard-to-guess codes for private chats.
