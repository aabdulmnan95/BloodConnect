# BloodConnect

BloodConnect is a student demonstration project with an HTML/CSS/JavaScript frontend and two backend modes:

- **Local C++ demo:** uses `backend/server.cpp` and saves sample records in `data/donors.txt` and `data/requests.txt`.
- **Online demo:** GitHub Pages hosts the frontend; the Node.js API in `backend/server.js` stores records in a Neon PostgreSQL database.

Use sample data only. This prototype is not a medical service and is not ready for real donor or patient information.

## Run the local C++ demo

Requirements: Windows, MinGW-w64/GCC with C++17, and `backend/httplib.h`.

1. Open PowerShell in the `backend` folder.
2. Build the server:

   ```powershell
   g++ -std=c++17 server.cpp -o bloodconnect.exe -lws2_32
   ```

3. Start it with `.\bloodconnect.exe` or double-click `Start_BloodConnect.bat`.
4. Keep the server window open. Open `frontend/index.html` in Chrome or Edge.

The frontend automatically uses `http://localhost:8080` when opened locally. The C++ server reads/writes the text files in `data/`. The local admin page is a demonstration without authentication; the C++ server binds to localhost and must not be exposed to the internet.

## Online demo deployment

GitHub Actions publishes the `frontend/` folder to GitHub Pages. The frontend selects the Render API automatically when it is opened from the published site.

The Render service should use the Dockerfile in `backend/` with:

- Root directory: `backend`
- Dockerfile path: `Dockerfile`
- Environment variable `ADMIN_PASSWORD`: set a strong secret in the Render dashboard
- Environment variable `NODE_ENV`: `production`
- Environment variable `FRONTEND_ORIGINS`: `https://aabdulmnan95.github.io`
- Environment variable `DATABASE_URL`: the Neon PostgreSQL connection string, stored as a secret in the Render dashboard

Create a Neon PostgreSQL project, copy its connection string into Render's `DATABASE_URL` environment setting, and deploy the service. On startup, the Node API creates the required tables if they do not exist. Keep the connection string private: do not put it in frontend files, commit it, or send it in chat. Neon Free can scale its database to zero while idle, so the first request after inactivity may take longer. Local C++ records and online PostgreSQL records are separate and are not copied automatically. Existing SQLite records are not imported automatically either.

If the Render service was previously configured to run `backend/backend/server.js`, update it to build the `backend/Dockerfile` as described above. That nested file is a legacy in-memory demo and loses records when it restarts.

## Privacy and security

- Use sample information for demonstrations.
- Donor and patient contact details are sensitive. Do not collect real records without a responsible healthcare partner, clear consent, appropriate legal review, and a security review.
- The local C++ admin endpoints have no login. Do not expose the local C++ server publicly.
- For a real service, use a managed database and review authentication, access controls, backups, retention, deletion, monitoring, and applicable privacy requirements with qualified professionals.
