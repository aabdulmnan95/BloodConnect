# BloodConnect — C++ Blood Donor Management System

A beginner-friendly university project with a web interface and a C++ backend.

## Features
- Register donors
- Search donors by blood group and city
- Submit blood requests
- View and manage records locally
- Store records in text files so they remain after restarting

## C++ concepts used
1D arrays, functions, loops, if/else, switch, strings, and file handling.

## Requirements
- Windows 10/11
- A C++17 compiler (MinGW-w64 / GCC recommended)
- VS Code (optional)
- The single-header library `httplib.h`

## Add the C++ HTTP library
The web browser needs an HTTP server to communicate with C++. This project uses cpp-httplib.

1. Open the official cpp-httplib repository: https://github.com/yhirose/cpp-httplib
2. Download the single header file `httplib.h` from the repository.
3. Put `httplib.h` inside the `backend` folder, beside `server.cpp`.

No JSON library is needed.

## Run on Windows (MinGW)
Open a terminal in the `backend` folder and run:

```bash
g++ -std=c++17 server.cpp -o bloodconnect.exe -lws2_32
.\bloodconnect.exe
```

If your compiler cannot find `httplib.h`, check that it is in the same folder as `server.cpp`.

Then open `frontend/index.html` in a browser. Keep the C++ server running while using the website.

The server listens on `http://localhost:8080`.

## Important
- This is a local university-project prototype, not a production medical service.
- Donor records are stored locally in `data/donors.txt` and `data/requests.txt`.
- The search page intentionally does not display donor phone numbers publicly.
- Do not enter real people's personal information without their informed permission.
- The admin page is a local demonstration only and has no login/security system. Do not expose this server to the internet.
- A real deployment would need authentication, HTTPS, secure database storage, consent management, and proper donor eligibility checks.
